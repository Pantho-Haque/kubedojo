import type { Hono } from "hono";
import { meRow, requireUser, sameOrigin, signOutCookies, type AppEnv } from "./auth";
import { depthOf, mergeScope } from "./merge";

const SCOPES = new Set(["academy", "blog", "go", "playground"]);
// Progress is small (≈20 KB with every course done); the cap keeps parsing well inside the free plan's 10 ms of CPU.
const MAX_SYNC_BYTES = 128 * 1024;
// Real progress nests about 6 levels deep; anything far deeper is hostile and would overflow the stack in mergeScope.
const MAX_DEPTH = 32;

type ProgressRow = { scope: string; data: string; updated_at: number };
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

export function progressRoutes(app: Hono<AppEnv>) {
  app.get("/api/progress", requireUser, async (c) => {
    const { results } = await c.env.DB.prepare(
      "SELECT scope, data, updated_at FROM user_progress WHERE user_id = ?",
    ).bind(c.get("userId")).all<ProgressRow>();

    const scopes: Record<string, { data: unknown; updatedAt: number }> = {};
    for (const row of results) {
      scopes[row.scope] = { data: JSON.parse(row.data), updatedAt: row.updated_at };
    }
    return c.json({ scopes });
  });

  // The browser's whole sync in one request: it sends its copy of each scope it changed (all of them on page load),
  // the server merges each into its own copy (see merge.ts), saves what changed, and answers with every scope
  // plus the profile. Called on page load and when the tab is hidden or closed (fetch keepalive).
  //   body: { base?: number (updatedAt of the last sync this browser saw), scopes: { academy?: {...}, blog?: {...}, ... } }
  app.post("/api/sync", requireUser, async (c) => {
    if (!sameOrigin(c)) return c.json({ error: "cross-site request refused" }, 403);
    const raw = await c.req.text();
    if (raw.length > MAX_SYNC_BYTES) return c.json({ error: "progress payload too large" }, 413);
    let body: unknown;
    try { body = JSON.parse(raw || "{}"); } catch { return c.json({ error: "invalid JSON" }, 400); }
    if (!isObj(body) || (body.scopes !== undefined && !isObj(body.scopes))) return c.json({ error: "expected { base, scopes }" }, 400);
    const incoming = (body.scopes ?? {}) as Obj, base = typeof body.base === "number" ? body.base : 0;
    for (const [scope, data] of Object.entries(incoming)) {
      if (!SCOPES.has(scope)) return c.json({ error: `unknown progress scope: ${scope}` }, 400);
      if (!isObj(data)) return c.json({ error: `progress for ${scope} must be a JSON object` }, 400);
      if (depthOf(data, MAX_DEPTH) > MAX_DEPTH) return c.json({ error: `progress for ${scope} is nested too deeply` }, 400);
    }

    const userId = c.get("userId"), db = c.env.DB;
    const [me, rows] = await Promise.all([
      meRow(db, userId),
      db.prepare("SELECT scope, data, updated_at FROM user_progress WHERE user_id = ?").bind(userId).all<ProgressRow>(),
    ]);
    if (!me) { signOutCookies(c); return c.json({ error: "sign in required" }, 401); }

    const now = Date.now(), out: Record<string, Obj> = {}, writes: D1PreparedStatement[] = [];
    let updatedAt = 0;
    for (const row of rows.results) { out[row.scope] = JSON.parse(row.data); updatedAt = Math.max(updatedAt, row.updated_at); }
    for (const [scope, data] of Object.entries(incoming)) {
      const before = out[scope] ? JSON.stringify(out[scope]) : "";
      const merged = mergeScope(out[scope] ?? {}, data as Obj, base, now), after = JSON.stringify(merged);
      out[scope] = merged;
      if (after === before) continue; // nothing new: no write (the free plan counts rows written)
      writes.push(db.prepare(
        `INSERT INTO user_progress (user_id, scope, data, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (user_id, scope) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      ).bind(userId, scope, after, now));
    }
    if (writes.length) { await db.batch(writes); updatedAt = now; }
    return c.json({ me, updatedAt, scopes: out });
  });

  app.delete("/api/progress/:scope", requireUser, async (c) => {
    if (!sameOrigin(c)) return c.json({ error: "cross-site request refused" }, 403);
    const scope = c.req.param("scope");
    if (!SCOPES.has(scope)) return c.json({ error: "unknown progress scope" }, 400);

    await c.env.DB.prepare("DELETE FROM user_progress WHERE user_id = ? AND scope = ?")
      .bind(c.get("userId"), scope).run();
    return c.body(null, 204);
  });
}
