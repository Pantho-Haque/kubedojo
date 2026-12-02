import type { Hono } from "hono";
import { requireUser, sameOrigin, type AppEnv } from "./auth";

const SCOPES = new Set(["academy", "blog", "go", "playground"]);
const MAX_PROGRESS_BYTES = 512 * 1024;

type ProgressRow = { scope: string; data: string; updated_at: number };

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

  app.put("/api/progress/:scope", requireUser, async (c) => {
    if (!sameOrigin(c)) return c.json({ error: "cross-site request refused" }, 403);
    const scope = c.req.param("scope");
    if (!SCOPES.has(scope)) return c.json({ error: "unknown progress scope" }, 400);

    const raw = await c.req.text();
    if (raw.length > MAX_PROGRESS_BYTES) return c.json({ error: "progress payload too large" }, 413);

    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return c.json({ error: "invalid JSON" }, 400); }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return c.json({ error: "progress must be a JSON object" }, 400);
    }

    const now = Date.now();
    await c.env.DB.prepare(
      `INSERT INTO user_progress (user_id, scope, data, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (user_id, scope) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    ).bind(c.get("userId"), scope, JSON.stringify(parsed), now).run();

    return c.json({ scope, updatedAt: now });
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
