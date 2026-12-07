import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { deepMerge, mergeScope } from "../src/merge";

const BASE = "https://kubedojo.test";
const call = (path: string, init: RequestInit = {}) =>
  exports.default.fetch(new Request(BASE + path, { redirect: "manual", ...init }));
const cookieFrom = (res: Response, name: string) =>
  res.headers.getSetCookie().find((c) => c.startsWith(name + "="))?.split(";")[0];

async function signIn(email: string) {
  const res = await exports.default.fetch(new Request(`https://localhost/auth/dev?email=${encodeURIComponent(email)}`, { redirect: "manual" }));
  return cookieFrom(res, "__Host-session")!;
}
type SyncBody = { me: { email: string; display_name: string | null }; updatedAt: number; scopes: Record<string, any> };
const sync = async (cookie: string, body: unknown, origin = BASE) => {
  const res = await call("/api/sync", { method: "POST", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, json: res.status === 200 ? ((await res.json()) as SyncBody) : null };
};

describe("merge rules", () => {
  it("unions progress, keeps the larger counter, the newer `last`, and the latest quiz answer", () => {
    const server = { done: { a: 1 }, quiz: { a: { 0: 2 } }, step: { a: 3 }, last: { course: "x", at: 200 }, ls: { ai: { xp: 40, days: ["d1"] } } };
    const browser = { done: { b: 1 }, quiz: { a: { 0: 1 } }, step: { a: 1 }, last: { course: "y", at: 100 }, ls: { ai: { xp: 10, days: ["d2"] } } };
    expect(deepMerge(server, browser)).toEqual({
      done: { a: 1, b: 1 }, quiz: { a: { 0: 1 } }, step: { a: 3 }, last: { course: "x", at: 200 }, ls: { ai: { xp: 40, days: ["d1", "d2"] } },
    });
  });

  it("a new reset clears the server's copy; a known reset clears an older browser copy", () => {
    const server = { done: { "tf-plan": 1, "k-pod": 1 }, tasks: { "tf-plan:t0": 1 } };
    // This browser reset terraform (lesson tf-plan) while offline.
    const fresh = mergeScope(server, { done: {}, resets: { terraform: { id: "r1", ids: ["tf-plan"] } } }, 50, 1000);
    expect(fresh.done).toEqual({ "k-pod": 1 });
    expect(fresh.tasks).toEqual({});
    expect(fresh.resets).toEqual({ terraform: { id: "r1", ids: ["tf-plan"], at: 1000 } });
    // Another browser last synced at 900, before the reset, and still has the old tick: it is dropped.
    const stale = mergeScope(fresh, { done: { "tf-plan": 1, "k-svc": 1 } }, 900, 2000);
    expect(stale.done).toEqual({ "k-pod": 1, "k-svc": 1 });
    // The same browser that reset sends it again (its save on leaving never got an answer): nothing more is cleared.
    const again = mergeScope({ ...fresh, done: { "k-pod": 1, "k-svc": 1 } }, { done: { "tf-plan": 1 }, resets: { terraform: { id: "r1", ids: ["tf-plan"] } } }, 900, 3000);
    expect(again.done).toEqual({ "k-pod": 1, "k-svc": 1, "tf-plan": 1 });
    // A browser that synced after the reset keeps what it did since.
    expect(mergeScope(fresh, { done: { "tf-plan": 1 } }, 1500, 4000).done).toEqual({ "k-pod": 1, "tf-plan": 1 });
  });

  it("resetting everything ('*') keeps only the reset itself", () => {
    const m = mergeScope({ v: 1, done: { a: 1 }, last: { course: "x", at: 1 } }, { v: 1, resets: { "*": { id: "all", ids: "*" } } }, 0, 10);
    expect(m).toEqual({ v: 1, resets: { "*": { id: "all", ids: "*", at: 10 } } });
  });
});

describe("/api/sync", () => {
  it("requires a session and our own origin", async () => {
    expect((await call("/api/sync", { method: "POST", headers: { Origin: BASE }, body: "{}" })).status).toBe(401);
    const cookie = await signIn("origin@example.com");
    expect((await sync(cookie, {}, "https://evil.example")).status).toBe(403);
  });

  it("merges two browsers into one copy, writes only on change, and answers with the profile", async () => {
    const alice = await signIn("alice@example.com");
    const first = await sync(alice, { base: 0, scopes: { academy: { v: 1, done: { "k8s-pods": 1 } }, blog: { read: ["a"] } } });
    expect(first.status).toBe(200);
    expect(first.json!.me.email).toBe("alice@example.com");
    expect(first.json!.scopes.academy).toEqual({ v: 1, done: { "k8s-pods": 1 } });

    // A second browser with different progress: the answer has both.
    const second = await sync(alice, { base: 0, scopes: { academy: { v: 1, done: { "d-life": 1 } } } });
    expect(second.json!.scopes.academy.done).toEqual({ "k8s-pods": 1, "d-life": 1 });
    expect(second.json!.scopes.blog).toEqual({ read: ["a"] });

    // Sending what the server already has changes nothing, so updatedAt stays.
    const same = await sync(alice, { base: second.json!.updatedAt, scopes: { academy: { v: 1, done: { "d-life": 1 } } } });
    expect(same.json!.updatedAt).toBe(second.json!.updatedAt);

    // Other people never see it.
    const bob = await signIn("bob@example.com");
    expect((await sync(bob, {})).json!.scopes).toEqual({});

    // GET still lists it; DELETE removes a scope.
    expect(await (await call("/api/progress", { headers: { Cookie: alice } })).json()).toMatchObject({ scopes: { blog: { data: { read: ["a"] } } } });
    expect((await call("/api/progress/blog", { method: "DELETE", headers: { Origin: BASE, Cookie: alice } })).status).toBe(204);
    expect((await sync(alice, {})).json!.scopes.blog).toBeUndefined();
  });

  it("refuses unknown scopes, non-objects, bad JSON and oversized bodies", async () => {
    const cookie = await signIn("valid@example.com");
    expect((await sync(cookie, { scopes: { nope: {} } })).status).toBe(400);
    expect((await sync(cookie, { scopes: { academy: [] } })).status).toBe(400);
    const bad = await call("/api/sync", { method: "POST", headers: { Origin: BASE, Cookie: cookie }, body: "{" });
    expect(bad.status).toBe(400);
    const big = await call("/api/sync", { method: "POST", headers: { Origin: BASE, Cookie: cookie }, body: JSON.stringify({ scopes: { academy: { x: "a".repeat(140_000) } } }) });
    expect(big.status).toBe(413);
  });
});

describe("profile", () => {
  it("sets and clears the display name, and validates it", async () => {
    const cookie = await signIn("ada@example.com");
    const patch = (body: unknown, origin = BASE) => call("/api/me", { method: "PATCH", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const set = await patch({ displayName: "  Ada   Lovelace " });
    expect(set.status).toBe(200);
    expect(await set.json()).toMatchObject({ display_name: "Ada Lovelace", name: "ada" });
    expect((await patch({ displayName: "" })).status).toBe(400);
    expect((await patch({ displayName: "x".repeat(61) })).status).toBe(400);
    expect((await patch({ displayName: "Eve" }, "https://evil.example")).status).toBe(403);
    expect(await (await patch({ displayName: null })).json()).toMatchObject({ display_name: null });
    // Signing in again refreshes the Google name but keeps a chosen display name.
    await patch({ displayName: "Countess" });
    const again = await signIn("ada@example.com");
    expect(await (await call("/api/me", { headers: { Cookie: again } })).json()).toMatchObject({ display_name: "Countess" });
  });

  it("sets the readable signed-in hint with the session and clears both on sign-out", async () => {
    const res = await exports.default.fetch(new Request("https://localhost/auth/dev?email=hint@example.com", { redirect: "manual" }));
    expect(cookieFrom(res, "kd_in")).toBe("kd_in=1");
    const out = await call("/auth/logout", { method: "POST", headers: { Origin: BASE, Cookie: cookieFrom(res, "__Host-session")! } });
    expect(out.headers.getSetCookie().some((c) => c.startsWith("kd_in=;"))).toBe(true);
  });

  it("over plain http (local dev) uses the session cookie without __Host- and Secure, which Safari would drop", async () => {
    const res = await exports.default.fetch(new Request("http://localhost/auth/dev?email=http@example.com", { redirect: "manual" }));
    const set = res.headers.getSetCookie().find((c) => c.startsWith("session="))!;
    expect(set).toBeTruthy();
    expect(set).not.toMatch(/Secure/);
    const me = await exports.default.fetch(new Request("http://localhost/api/me", { headers: { Cookie: set.split(";")[0] } }));
    expect(me.status).toBe(200);
  });

  it("deletes the account and its progress only when the email is repeated", async () => {
    const cookie = await signIn("gone@example.com");
    await sync(cookie, { scopes: { academy: { done: { a: 1 } } } });
    const del = (confirm: string) => call("/api/me", { method: "DELETE", headers: { Origin: BASE, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ confirm }) });
    expect((await del("someone@else.com")).status).toBe(400);
    const ok = await del("GONE@example.com");
    expect(ok.status).toBe(204);
    expect(ok.headers.getSetCookie().some((c) => c.startsWith("__Host-session=;"))).toBe(true);
    expect((await call("/api/me", { headers: { Cookie: cookie } })).status).toBe(401);
    // Signing in again is a brand-new, empty account.
    const fresh = await signIn("gone@example.com");
    expect((await sync(fresh, {})).json!.scopes).toEqual({});
  });
});
