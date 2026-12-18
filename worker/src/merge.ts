// Merging two copies of one progress scope: the server's and a browser's. Every browser keeps working offline
// and sends its copy now and then, so no copy may wipe out another: progress only grows, except through resets.
//
//   objects       merged key by key
//   arrays        union (lists of finished posts, active days)
//   numbers       the larger one (flags, XP, counters, the furthest card), except quiz answers: the incoming one
//   objects with a numeric `at` (e.g. `last`, the lesson you were on): the newer one, whole
//   anything else the incoming copy
//
// Resets are the one way to remove progress. A browser that resets a course (while signed in) records
// `resets[course] = { id, ids }`: a random id plus the lesson ids it cleared ('*' = everything).
//   - A reset the server has not seen (new id) clears those lessons from the server's copy, and the server stamps
//     it with its own clock (`at`).
//   - A reset the server already has, stamped after `base` (when that browser last synced), clears those lessons
//     from the incoming copy: they are older than the reset.

type Obj = Record<string, unknown>;
export type Reset = { id: string; at?: number; ids: string[] | "*" };

const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const own = (o: Obj, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** How deeply `v` nests (iterative, so a hostile body cannot overflow the stack while we measure it). */
export function depthOf(v: unknown, limit = Infinity): number {
  let max = 0; const stack: [unknown, number][] = [[v, 0]];
  while (stack.length) {
    const [x, d] = stack.pop()!; if (d > max) { max = d; if (max > limit) return max; }
    if (x && typeof x === "object") for (const y of Object.values(x as Obj)) if (y && typeof y === "object") stack.push([y, d + 1]);
  }
  return max;
}
const scalar = (v: unknown) => v === null || typeof v !== "object";

export function deepMerge(a: unknown, b: unknown, inQuiz = false): unknown {
  if (b === undefined) return a;
  if (isObj(a) && isObj(b)) {
    if (typeof a.at === "number" && typeof b.at === "number") return b.at >= a.at ? b : a;
    const out: Obj = { ...a };
    for (const [k, v] of Object.entries(b)) {
      if (k === "__proto__") continue; // never app data; assigning it would swap the object's prototype
      out[k] = own(a, k) ? deepMerge(a[k], v, inQuiz || k === "quiz") : v; // own keys only: "constructor" or "toString" are data here
    }
    return out;
  }
  if (Array.isArray(a) && Array.isArray(b) && a.every(scalar) && b.every(scalar)) return [...new Set([...a, ...b])];
  if (typeof a === "number" && typeof b === "number" && !inQuiz) return Math.max(a, b);
  return b;
}

/** Remove what a reset cleared: per-lesson entries (`done[id]`, `quiz[id]`, `tasks["id:t0"]`, …) and `last` if it pointed there. */
export function strip(data: Obj, r: Reset, course: string): Obj {
  const out: Obj = { ...data };
  if (r.ids === "*") {
    for (const k of Object.keys(out)) if (k !== "resets" && k !== "v" && k !== "ls") delete out[k];
    return out;
  }
  const ids = new Set(r.ids);
  for (const [k, v] of Object.entries(out)) {
    if (k === "resets" || k === "last" || !isObj(v)) continue;
    out[k] = Object.fromEntries(Object.entries(v).filter(([key]) => !ids.has(key.split(":")[0])));
  }
  if (isObj(out.last) && (out.last.course === course || ids.has(String(out.last.lesson ?? "")))) delete out.last;
  return out;
}

const resetsOf = (d: Obj) => (isObj(d.resets) ? (d.resets as Record<string, Reset>) : {});

export function mergeScope(stored: Obj, incoming: Obj, base: number, now: number): Obj {
  const sr = resetsOf(stored), ir = resetsOf(incoming), resets: Record<string, Reset> = { ...sr };
  let s = stored, i = incoming;
  for (const [course, r] of Object.entries(ir)) {
    if (!r || typeof r.id !== "string" || (r.ids !== "*" && !Array.isArray(r.ids))) continue;
    if (sr[course]?.id === r.id) continue;
    s = strip(s, r, course);
    resets[course] = { id: r.id, ids: r.ids, at: now };
  }
  for (const [course, r] of Object.entries(sr)) {
    if ((r.at ?? 0) > base && ir[course]?.id !== r.id) i = strip(i, r, course);
  }
  const { resets: _s, ...sRest } = s, { resets: _i, ...iRest } = i;
  const merged = deepMerge(sRest, iRest) as Obj;
  return Object.keys(resets).length ? { ...merged, resets } : merged;
}
