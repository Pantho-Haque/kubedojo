import { exports } from "cloudflare:workers";
import { sign } from "hono/jwt";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { safeNext } from "../src/auth";

const BASE = "https://kubedojo.test";
const CLIENT = "test-client.apps.googleusercontent.com";
let privateJwk: JsonWebKey & { kid: string }, publicJwk: JsonWebKey & { kid: string };

beforeAll(async () => {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  ) as CryptoKeyPair;
  privateJwk = { ...(await crypto.subtle.exportKey("jwk", pair.privateKey)) as JsonWebKey, kid: "k1", alg: "RS256" };
  publicJwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey, kid: "k1", alg: "RS256" };
});
afterEach(() => vi.restoreAllMocks());

function fakeGoogle(idToken?: string) {
  const real = globalThis.fetch;
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith("https://www.googleapis.com/oauth2/v3/certs")) return Response.json({ keys: [publicJwk] }, { headers: { "Cache-Control": "max-age=60" } });
    if (url.startsWith("https://oauth2.googleapis.com/token")) return Response.json({ id_token: idToken });
    return real(input, init);
  });
}

const googleToken = (over: Record<string, unknown> = {}) => sign({
  iss: "https://accounts.google.com",
  aud: CLIENT,
  sub: "g-" + crypto.randomUUID(),
  email: `${crypto.randomUUID().slice(0, 8)}@gmail.com`,
  email_verified: true,
  name: "Test Learner",
  i: Math.floor(Date.now() / 1000),
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 3600,
  ...over,
}, privateJwk as JsonWebKey, "RS256");

const call = (path: string, init: RequestInit = {}) =>
  exports.default.fetch(new Request(BASE + path, { redirect: "manual", ...init }));
const cookieFrom = (res: Response, name: string) =>
  res.headers.getSetCookie().find((c) => c.startsWith(name + "="))?.split(";")[0];
const oneTap = (credential: string, origin = BASE) =>
  call("/auth/one-tap", { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });

describe("One Tap", () => {
  it("verifies Google's token, creates the user once, and signs them in", async () => {
    fakeGoogle();
    const token = await googleToken();
    const first = await oneTap(token);
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ isNew: true });

    const cookie = cookieFrom(first, "__Host-session")!;
    expect(first.headers.getSetCookie()[0]).toMatch(/HttpOnly.*Secure|Secure.*HttpOnly/);

    const me = await call("/api/me", { headers: { Cookie: cookie } });
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ name: "Test Learner" });

    expect(await (await oneTap(token)).json()).toEqual({ isNew: false });
  });

  it.each([
    ["for another app", { aud: "someone-else" }, 401],
    ["expired", { exp: Math.floor(Date.now() / 1000) - 10 }, 401],
    ["from another issuer", { iss: "https://evil.example" }, 401],
    ["with an unverified email", { email_verified: false }, 403],
  ])("refuses a token %s", async (_, over, status) => {
    fakeGoogle();
    expect((await oneTap(await googleToken(over))).status).toBe(status);
  });

  it("refuses a forged signature and cross-site posts", async () => {
    fakeGoogle();
    const [h, p] = (await googleToken()).split(".");
    expect((await oneTap(`${h}.${p}.${"A".repeat(342)}`)).status).toBe(401);
    expect((await oneTap(await googleToken(), "https://evil.example")).status).toBe(403);
  });
});

describe("redirect flow", () => {
  it("sends the browser to Google with PKCE and signs in on the way back", async () => {
    const start = await call("/auth/google?next=/academy");
    const to = new URL(start.headers.get("Location")!);
    expect(to.host).toBe("accounts.google.com");
    expect(to.searchParams.get("code_challenge_method")).toBe("S256");
    expect(to.searchParams.get("redirect_uri")).toBe(`${BASE}/auth/google/callback`);
    const oauth = cookieFrom(start, "__Host-oauth")!;

    const exchange = fakeGoogle(await googleToken());
    const back = await call(`/auth/google/callback?code=abc&state=${to.searchParams.get("state")}`, { headers: { Cookie: oauth } });
    expect(back.headers.get("Location")).toBe("/academy");
    expect(cookieFrom(back, "__Host-session")).toBeTruthy();

    const body = exchange.mock.calls.find(([u]) => String(u).includes("/token"))![1]!.body as URLSearchParams;
    expect(body.get("code_verifier")).toHaveLength(64);
  });

  it("rejects a callback whose state doesn't match", async () => {
    const start = await call("/auth/google");
    const back = await call("/auth/google/callback?code=abc&state=wrong", { headers: { Cookie: cookieFrom(start, "__Host-oauth")! } });
    expect(back.headers.get("Location")).toBe("/profile?signin=expired");
    expect(cookieFrom(back, "__Host-session")).toBeUndefined();
  });

  it("only follows same-site next paths", () => {
    expect(safeNext("/academy/kubernetes")).toBe("/academy/kubernetes");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
  });
});

describe("sessions and dev login", () => {
  it("rejects missing, tampered and logged-out sessions", async () => {
    expect((await call("/api/me")).status).toBe(401);
    const login = await exports.default.fetch(new Request("https://localhost/auth/dev?email=tamper@example.com&next=/app", { redirect: "manual" }));
    expect(login.headers.get("Location")).toBe("/app");
    const cookie = cookieFrom(login, "__Host-session")!;
    const [name, value] = cookie.split("=");
    const tampered = `${name}=${decodeURIComponent(value).replace(/^u_[^.]+/, "u_someoneelse")}`;
    expect((await call("/api/me", { headers: { Cookie: tampered } })).status).toBe(401);

    const out = await call("/auth/logout", { method: "POST", headers: { Origin: BASE, Cookie: cookie } });
    expect(out.status).toBe(204);
    expect(out.headers.getSetCookie()[0]).toMatch(/Max-Age=0/);
  });

  it("refuses dev login on non-localhost origins", async () => {
    const res = await call("/auth/dev?email=dev@example.com");
    expect(res.status).toBe(404);
  });
});
