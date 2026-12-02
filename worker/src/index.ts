import { Hono } from "hono";
import { authRoutes, type AppEnv, type WorkerEnv } from "./auth";
import { progressRoutes } from "./progress";

const app = new Hono<AppEnv>();

app.get("/api/health", (c) => c.json({ ok: true }));
authRoutes(app);
progressRoutes(app);

export default { fetch: app.fetch } satisfies ExportedHandler<WorkerEnv>;
