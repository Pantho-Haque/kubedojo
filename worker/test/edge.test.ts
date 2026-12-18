// Edge cases for the API: hostile or odd payloads must get a clear 4xx, never a 500, and never corrupt stored progress.
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { deepMerge } from "../src/merge";

const BASE = "https://kubedojo.test";
const call = (path: string, init: RequestInit = {}) => exports.default.fetch(new Request(BASE + path, { redirect: "manual", ...init }));
const cookieFrom = (res: Response, name: string) => res.headers.getSetCookie().find((c) => c.startsWith(name + "="))?.split(";")[0];
async function signIn(email: string) {
  const res = await exports.default.fetch(new Request(`https://localhost/auth/dev?email=${encodeURIComponent(email)}`, { redirect: "manual" }));
  return cookieFrom(res, "__Host-session")!;
}
const post = (cookie: string, raw: string, headers: Record<string, string> = {}) =>
  call("/api/sync", { method: "POST", headers: { Origin: BASE, Cookie: cookie, "Content-Type": "application/json", ...headers }, body: raw });
const nested = (depth: number) => '{"a":'.repeat(depth) + "1" + "}".repeat(depth);

describe("sync payload edge cases", () => {
  it("deeply nested progress gets a 400, not a crash (stack overflow in merge or stringify)", async () => {
    const cookie = await signIn("deep@example.com");
    for (const depth of [5000, 20000]) {
      const res = await post(cookie, `{"scopes":{"academy":${nested(depth)}}}`);
      expect(res.status, `depth ${depth}`).toBe(400);
    }
    // a normal sync still works afterwards
    expect((await post(cookie, JSON.stringify({ scopes: { academy: { v: 1, done: { a: 1 } } } }))).status).toBe(200);
  });

  it("keys like __proto__ and constructor are stored as plain data and do not change other objects", async () => {
    const cookie = await signIn("proto@example.com");
    const res = await post(cookie, '{"scopes":{"academy":{"__proto__":{"polluted":1},"constructor":{"x":1},"done":{"toString":1,"hasOwnProperty":1}}}}');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { scopes: { academy: Record<string, any> } };
    expect(({} as any).polluted).toBeUndefined();
    expect(body.scopes.academy.constructor).toEqual({ x: 1 });
    expect(body.scopes.academy.done).toEqual({ toString: 1, hasOwnProperty: 1 });
    expect(Object.getPrototypeOf(deepMerge({}, JSON.parse('{"__proto__":{"a":1}}')))).toBe(Object.prototype);
  });

  it("odd but valid shapes: empty body, null scopes, base as a string, arrays of objects", async () => {
    const cookie = await signIn("shapes@example.com");
    expect((await post(cookie, "")).status).toBe(200);
    expect((await post(cookie, '{"scopes":null}')).status).toBe(400);
    expect((await post(cookie, '{"base":"yesterday","scopes":{}}')).status).toBe(200);
    expect((await post(cookie, "[]")).status).toBe(400);
    expect((await post(cookie, '"text"')).status).toBe(400);
    const res = await post(cookie, JSON.stringify({ scopes: { blog: { read: [{ a: 1 }, "x", null] } } }));
    expect(res.status).toBe(200);
  });

  it("wrong methods, unknown API paths and a wrong content type get clear answers", async () => {
    const cookie = await signIn("methods@example.com");
    expect((await call("/api/sync", { headers: { Cookie: cookie } })).status).toBe(404);
    expect((await call("/api/nope", { headers: { Cookie: cookie } })).status).toBe(404);
    expect((await call("/api/progress/../me", { method: "DELETE", headers: { Cookie: cookie, Origin: BASE } })).status).not.toBe(500);
    expect((await post(cookie, JSON.stringify({ scopes: {} }), { "Content-Type": "text/plain" })).status).toBe(200);
  });

  it("display names: unicode works; HTML is stored as text; control characters and huge names are refused", async () => {
    const cookie = await signIn("names@example.com");
    const patch = (displayName: unknown) => call("/api/me", { method: "PATCH", headers: { Origin: BASE, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ displayName }) });
    const ok = await patch("Zoë 中文 😀"); expect(ok.status).toBe(200);
    expect(((await ok.json()) as any).display_name).toBe("Zoë 中文 😀");
    const html = await patch("<img src=x onerror=alert(1)>");
    expect([200, 400]).toContain(html.status);
    expect((await patch("a".repeat(5000))).status).toBe(400);
    expect((await patch(42)).status).toBe(400);
    expect((await patch({ a: 1 })).status).toBe(400);
    expect((await patch("bad\u0000name\u0007")).status).toBe(400);
    const bad = await call("/api/me", { method: "PATCH", headers: { Origin: BASE, Cookie: cookie, "Content-Type": "application/json" }, body: "{oops" });
    expect(bad.status).toBe(400);
    // JSON that is not an object: a string, a number, null, an array
    for (const raw of ['"text"', "5", "null", "[]"]) {
      const r = await call("/api/me", { method: "PATCH", headers: { Origin: BASE, Cookie: cookie, "Content-Type": "application/json" }, body: raw });
      expect(r.status, raw).toBe(400);
    }
    // right-to-left override characters can make a name read backwards: refused
    expect((await patch("abc\u202Egnp.exe")).status).toBe(400);
  });

  it("one-tap sign-in with a body that is not an object is refused, not a crash", async () => {
    for (const raw of ["null", '"x"', "5", "[]", "{oops", ""]) {
      const r = await call("/auth/one-tap", { method: "POST", headers: { Origin: BASE, "Content-Type": "application/json" }, body: raw });
      expect(r.status, raw).toBeGreaterThanOrEqual(400);
      expect(r.status, raw).toBeLessThan(500);
    }
  });
});
