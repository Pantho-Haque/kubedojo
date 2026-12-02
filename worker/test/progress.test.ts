import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

const BASE = "https://kubedojo.test";
const call = (path: string, init: RequestInit = {}) =>
  exports.default.fetch(new Request(BASE + path, { redirect: "manual", ...init }));
const cookieFrom = (res: Response, name: string) =>
  res.headers.getSetCookie().find((c) => c.startsWith(name + "="))?.split(";")[0];

async function signIn(email: string) {
  const res = await exports.default.fetch(new Request(`http://localhost/auth/dev?email=${encodeURIComponent(email)}`, { redirect: "manual" }));
  return cookieFrom(res, "__Host-session")!;
}

describe("user_progress", () => {
  it("requires authentication", async () => {
    expect((await call("/api/progress")).status).toBe(401);
    expect((await call("/api/progress/academy", { method: "PUT", headers: { Origin: BASE }, body: "{}" })).status).toBe(401);
  });

  it("saves, reads, updates, isolates per user, and deletes scopes", async () => {
    const alice = await signIn("alice@example.com");
    const bob = await signIn("bob@example.com");

    const put = await call("/api/progress/academy", {
      method: "PUT",
      headers: { Origin: BASE, Cookie: alice, "Content-Type": "application/json" },
      body: JSON.stringify({ v: 1, done: { "k8s-pods": 1 } }),
    });
    expect(put.status).toBe(200);
    expect(await put.json()).toMatchObject({ scope: "academy" });

    const aliceList = await call("/api/progress", { headers: { Cookie: alice } });
    expect(aliceList.status).toBe(200);
    expect(await aliceList.json()).toMatchObject({
      scopes: { academy: { data: { v: 1, done: { "k8s-pods": 1 } } } },
    });

    const bobList = await call("/api/progress", { headers: { Cookie: bob } });
    expect(await bobList.json()).toEqual({ scopes: {} });

    const del = await call("/api/progress/academy", {
      method: "DELETE",
      headers: { Origin: BASE, Cookie: alice },
    });
    expect(del.status).toBe(204);
    expect(await (await call("/api/progress", { headers: { Cookie: alice } })).json()).toEqual({ scopes: {} });
  });

  it("validates scope, origin, and payload format", async () => {
    const cookie = await signIn("valid@example.com");
    expect((await call("/api/progress/unknown", {
      method: "PUT",
      headers: { Origin: BASE, Cookie: cookie },
      body: "{}",
    })).status).toBe(400);

    expect((await call("/api/progress/academy", {
      method: "PUT",
      headers: { Origin: "https://evil.example", Cookie: cookie },
      body: "{}",
    })).status).toBe(403);

    expect((await call("/api/progress/academy", {
      method: "PUT",
      headers: { Origin: BASE, Cookie: cookie },
      body: "[]",
    })).status).toBe(400);
  });
});
