import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getSignedCookie, setCookie, setSignedCookie } from "hono/cookie";
import { verifyWithJwks } from "hono/jwt";
import type { HonoJsonWebKey } from "hono/utils/jwt/jws";

// Google sign-in: the redirect flow (with PKCE) and One Tap both end in a Google ID token, which is
// verified here (signature, audience, issuer, expiry) and turned into a signed session cookie.

export type WorkerEnv = Omit<Env, "DEV_LOGIN" | "GOOGLE_CLIENT_ID" | "PUBLIC_URL"> & {
  DEV_LOGIN: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET?: string;
  PUBLIC_URL: string;
  SESSION_SECRET?: string;
};
export type AppEnv = { Bindings: WorkerEnv; Variables: { userId: string } };
type Ctx = Context<AppEnv>;
export type GoogleClaims = { sub: string; email: string; email_verified?: boolean; name?: string; picture?: string };

const SESSION_COOKIE = "session";           // sent as __Host-session
const OAUTH_COOKIE = "oauth";               // __Host-oauth: state + PKCE verifier for one sign-in
// Readable by the page (not secret, no access): "1" while a session cookie exists, so the page only calls /api/sync
// for signed-in people. Anonymous visitors cost the Worker no requests at all.
const HINT_COOKIE = "kd_in";
// __Host- cookies must be Secure, and browsers only keep Secure cookies over https. Production is always https.
// Local development over plain http (wrangler dev behind Vite) gets the same cookies without the prefix, because
// Safari drops Secure cookies on http://localhost.
const secure = (c: Ctx) => new URL(c.req.url).protocol === "https:";
const prefix = (c: Ctx) => (secure(c) ? ("host" as const) : undefined);
const SESSION_DAYS = 30;
const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
const GOOGLE_CERTS = "https://www.googleapis.com/oauth2/v3/certs";

export class AuthError extends Error {
  constructor(message: string, readonly status: 400 | 401 | 403 | 409 = 401) { super(message); }
}

const b64url = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const randomToken = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s: string) => b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

function secret(env: WorkerEnv) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return env.SESSION_SECRET;
}

/** Only same-site paths, so `next` can't send people to another site. */
export const safeNext = (next: string | undefined) => (next && /^\/(?![/\\])/.test(next) ? next : "/");

// Google's signing keys rotate; cache them in this isolate for as long as Google says.
let certs: { keys: HonoJsonWebKey[]; until: number } | null = null;
async function googleKeys(now: number) {
  if (certs && now < certs.until) return certs.keys;
  const res = await fetch(GOOGLE_CERTS);
  if (!res.ok) throw new Error(`Google certs: ${res.status}`);
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get("Cache-Control") ?? "")?.[1] ?? 3600);
  certs = { keys: (await res.json<{ keys: HonoJsonWebKey[] }>()).keys, until: now + maxAge * 1000 };
  return certs.keys;
}

export async function verifyGoogleIdToken(token: string, clientId: string, now = Date.now()): Promise<GoogleClaims> {
  if (!clientId) throw new AuthError("Google sign-in isn't configured", 400);
  let claims;
  try {
    claims = await verifyWithJwks(token, {
      keys: await googleKeys(now),
      allowedAlgorithms: ["RS256"],
      verification: { iss: /^(https:\/\/)?accounts\.google\.com$/, aud: clientId },
    });
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Google certs")) throw e;
    throw new AuthError("Google sign-in could not be verified");
  }
  if (typeof claims.sub !== "string" || typeof claims.email !== "string") throw new AuthError("Google sign-in is missing the account id or email");
  if (claims.email_verified !== true) throw new AuthError("Verify your Google email address first", 403);
  return claims as unknown as GoogleClaims;
}

/** Create the user on first sign-in, refresh name/email/picture after that. */
export async function upsertUser(db: D1Database, g: GoogleClaims, now: number) {
  let row;
  try {
    row = await db.prepare(
      `INSERT INTO users (id, google_sub, email, name, avatar_url, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (google_sub) DO UPDATE SET email = excluded.email, name = excluded.name, avatar_url = excluded.avatar_url, last_login_at = excluded.last_login_at
       RETURNING id, created_at, deleted_at`,
    ).bind("u_" + randomToken(12), g.sub, g.email, g.name ?? null, g.picture ?? null, now, now).first<{ id: string; created_at: number; deleted_at: number | null }>();
  } catch (e) {
    if (String(e).includes("users.email")) throw new AuthError("This email is already used by a different Google account", 409);
    throw e;
  }
  if (!row) throw new Error("user upsert returned nothing");
  if (row.deleted_at) throw new AuthError("This account was deleted", 403);
  const isNew = row.created_at === now;
  if (isNew) await db.prepare("INSERT INTO audit_log (at, actor, action) VALUES (?, ?, 'user.signup')").bind(now, row.id).run();
  return { id: row.id, isNew };
}

async function startSession(c: Ctx, userId: string, now: number) {
  const exp = now + SESSION_DAYS * 86_400_000;
  await setSignedCookie(c, SESSION_COOKIE, `${userId}.${exp}`, secret(c.env), {
    prefix: prefix(c), httpOnly: true, sameSite: "Lax", maxAge: SESSION_DAYS * 86_400,
  });
  setCookie(c, HINT_COOKIE, "1", { path: "/", sameSite: "Lax", maxAge: SESSION_DAYS * 86_400, secure: secure(c) });
}

/** Sign this browser out: drop the session and the hint. */
export function signOutCookies(c: Ctx) {
  deleteCookie(c, SESSION_COOKIE, { prefix: prefix(c) });
  deleteCookie(c, HINT_COOKIE, { path: "/" });
}

export type Me = { id: string; email: string; name: string | null; display_name: string | null; avatar_url: string | null; created_at: number; last_login_at: number | null };
export const meRow = (db: D1Database, id: string) =>
  db.prepare("SELECT id, email, name, display_name, avatar_url, created_at, last_login_at FROM users WHERE id = ? AND deleted_at IS NULL").bind(id).first<Me>();

export async function sessionUser(c: Ctx, now = Date.now()): Promise<string | null> {
  const v = await getSignedCookie(c, secret(c.env), SESSION_COOKIE, prefix(c));
  if (!v) return null;
  const [id, exp] = v.split(".");
  return id && Number(exp) > now ? id : null;
}

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  const id = await sessionUser(c);
  if (!id) return c.json({ error: "sign in required" }, 401);
  c.set("userId", id);
  await next();
};

async function login(c: Ctx, g: GoogleClaims) {
  const now = Date.now();
  const user = await upsertUser(c.env.DB, g, now);
  await startSession(c, user.id, now);
  return user;
}

/** Where people see the app: PUBLIC_URL (the Vercel site that proxies /api and /auth here), else this request's origin. */
export const publicOrigin = (c: Ctx) => { const p: string = c.env.PUBLIC_URL; return p ? new URL(p).origin : new URL(c.req.url).origin; };
const isLocal = (url: string) => ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
/** Our JSON endpoints only accept calls from our own pages (stops cross-site form posts). */
export const sameOrigin = (c: Ctx) => [publicOrigin(c), new URL(c.req.url).origin].includes(c.req.header("Origin") ?? "");

function fail(c: Ctx, e: unknown) {
  if (e instanceof AuthError) return c.json({ error: e.message }, e.status);
  throw e;
}

export function authRoutes(app: import("hono").Hono<AppEnv>) {
  // 1. Redirect flow: "Sign in with Google" button.
  app.get("/auth/google", async (c) => {
    if (!c.env.GOOGLE_CLIENT_ID) return c.text("Google sign-in isn't configured: set GOOGLE_CLIENT_ID", 500);
    const state = randomToken(), verifier = randomToken(48), next = safeNext(c.req.query("next"));
    await setSignedCookie(c, OAUTH_COOKIE, JSON.stringify({ state, verifier, next }), secret(c.env), {
      prefix: prefix(c), httpOnly: true, sameSite: "Lax", maxAge: 600,
    });
    const url = new URL(GOOGLE_AUTH);
    url.search = new URLSearchParams({
      client_id: c.env.GOOGLE_CLIENT_ID, redirect_uri: `${publicOrigin(c)}/auth/google/callback`,
      response_type: "code", scope: "openid email profile", state,
      code_challenge: await sha256(verifier), code_challenge_method: "S256", prompt: "select_account",
    }).toString();
    return c.redirect(url.href);
  });

  app.get("/auth/google/callback", async (c) => {
    const raw = await getSignedCookie(c, secret(c.env), OAUTH_COOKIE, prefix(c));
    deleteCookie(c, OAUTH_COOKIE, { prefix: prefix(c) });
    const saved = raw ? (JSON.parse(raw) as { state: string; verifier: string; next: string }) : null;
    if (c.req.query("error")) return c.redirect("/profile?signin=cancelled");
    if (!saved || saved.state !== c.req.query("state") || !c.req.query("code")) return c.redirect("/profile?signin=expired");
    const res = await fetch(GOOGLE_TOKEN, {
      method: "POST",
      body: new URLSearchParams({
        code: c.req.query("code")!, client_id: c.env.GOOGLE_CLIENT_ID, client_secret: c.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: `${publicOrigin(c)}/auth/google/callback`, grant_type: "authorization_code", code_verifier: saved.verifier,
      }),
    });
    if (!res.ok) return c.redirect("/profile?signin=failed");
    try {
      await login(c, await verifyGoogleIdToken((await res.json<{ id_token: string }>()).id_token, c.env.GOOGLE_CLIENT_ID));
      return c.redirect(saved.next);
    } catch (e) {
      if (e instanceof AuthError) return c.redirect(`/profile?signin=failed&reason=${encodeURIComponent(e.message)}`);
      throw e;
    }
  });

  // 2. One Tap / "Continue as …": the page posts Google's credential here.
  app.post("/auth/one-tap", async (c) => {
    if (!sameOrigin(c)) return c.json({ error: "cross-site request refused" }, 403);
    const body: unknown = await c.req.json().catch(() => null);
    const credential = body && typeof body === "object" ? (body as { credential?: unknown }).credential : undefined; // the body may be null, a string, a number
    if (typeof credential !== "string" || !credential) return c.json({ error: "missing credential" }, 400);
    try {
      const user = await login(c, await verifyGoogleIdToken(credential, c.env.GOOGLE_CLIENT_ID));
      return c.json({ isNew: user.isNew });
    } catch (e) { return fail(c, e); }
  });

  app.post("/auth/logout", (c) => {
    if (!sameOrigin(c)) return c.json({ error: "cross-site request refused" }, 403);
    signOutCookies(c);
    return c.body(null, 204);
  });

  // Local development without Google: /auth/dev?email=you@example.com (localhost + DEV_LOGIN=true only).
  app.get("/auth/dev", async (c) => {
    if (c.env.DEV_LOGIN !== "true" || !isLocal(c.req.url)) return c.notFound();
    const email = (c.req.query("email") ?? "dev@localhost").toLowerCase();
    await login(c, { sub: "dev:" + email, email, name: email.split("@")[0], email_verified: true });
    return c.redirect(safeNext(c.req.query("next")));
  });

  // What the client needs to offer sign-in (the client id is public).
  app.get("/api/config", (c) => {
    return c.json({ googleClientId: c.env.GOOGLE_CLIENT_ID || null, devLogin: c.env.DEV_LOGIN === "true" && isLocal(c.req.url) });
  });

  app.get("/api/me", requireUser, async (c) => {
    const me = await meRow(c.env.DB, c.get("userId"));
    if (!me) { signOutCookies(c); return c.json({ error: "sign in required" }, 401); }
    return c.json(me);
  });

  // Edit the profile. Only the display name is ours to change: email and picture come from the Google account.
  //   { displayName: "Ada" } sets it; { displayName: null } goes back to the Google name.
  app.patch("/api/me", requireUser, async (c) => {
    if (!sameOrigin(c)) return c.json({ error: "cross-site request refused" }, 403);
    const body: unknown = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body) || !("displayName" in body)) return c.json({ error: "expected { displayName }" }, 400);
    const v = (body as { displayName: unknown }).displayName;
    const name = v === null ? null : typeof v === "string" ? v.replace(/\s+/g, " ").trim() : undefined;
    if (name === undefined || (name !== null && (name.length < 1 || name.length > 60))) return c.json({ error: "a display name is 1 to 60 characters" }, 400);
    // control characters, and direction overrides that can make a name read backwards ("abc\u202Egnp.exe")
    if (name !== null && /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/.test(name)) return c.json({ error: "a display name cannot contain control or direction characters" }, 400);
    await c.env.DB.prepare("UPDATE users SET display_name = ? WHERE id = ?").bind(name, c.get("userId")).run();
    const me = await meRow(c.env.DB, c.get("userId"));
    if (!me) { signOutCookies(c); return c.json({ error: "sign in required" }, 401); }
    return c.json(me);
  });

  // Delete the account for good: the user row goes, and its progress with it (ON DELETE CASCADE).
  // The body must repeat the account's email, so a stray request can't do it. Signing in again starts a new account.
  app.delete("/api/me", requireUser, async (c) => {
    if (!sameOrigin(c)) return c.json({ error: "cross-site request refused" }, 403);
    const me = await meRow(c.env.DB, c.get("userId"));
    if (!me) { signOutCookies(c); return c.json({ error: "sign in required" }, 401); }
    const body = await c.req.json<{ confirm?: unknown }>().catch(() => null);
    if (typeof body?.confirm !== "string" || body.confirm.trim().toLowerCase() !== me.email.toLowerCase()) return c.json({ error: "type your email to confirm" }, 400);
    await c.env.DB.batch([
      c.env.DB.prepare("DELETE FROM users WHERE id = ?").bind(me.id),
      c.env.DB.prepare("INSERT INTO audit_log (at, actor, action, detail) VALUES (?, NULL, 'user.delete', ?)").bind(Date.now(), JSON.stringify({ id: me.id })),
    ]);
    signOutCookies(c);
    return c.body(null, 204);
  });
}
