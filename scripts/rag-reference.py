#!/usr/bin/env python3
"""Independent reference (python stdlib only) for the RAG course simulators.
Reads one JSON object on stdin, writes one JSON object on stdout. Used by scripts/rag-commands.test.mjs.
  bm25:    {docs:[text], queries:[text], k1, b}      -> [[score per doc] per query]   (Lucene idf, with the (k1+1) numerator)
  rrf:     {lists:[[id]], k, weights}                -> [[id, score]] best first      (1-based ranks, repeated id counts once, ties first-seen)
  metrics: [{ranked:[id], rel:{id:grade}, k}]        -> [{recall, rr, ndcg}]          (nDCG: linear gain, discount log2(rank+1))
  knn:     {vecs, queries, k, metric}                -> [[index]] per query           (exact; ties by lower index)
"""
import json, math, re, sys

def tok(t): return re.findall(r"[a-z0-9]+", t.lower())

def bm25(d):
    docs = [tok(x) for x in d["docs"]]; N = len(docs); avg = sum(map(len, docs)) / N
    df = {}
    for t in docs:
        for w in set(t): df[w] = df.get(w, 0) + 1
    out = []
    for q in d["queries"]:
        row = []
        for t in docs:
            s = 0.0
            for w in tok(q):
                n = df.get(w, 0); f = t.count(w)
                if not n or not f: continue
                idf = math.log(1 + (N - n + 0.5) / (n + 0.5))
                s += idf * f * (d["k1"] + 1) / (f + d["k1"] * (1 - d["b"] + d["b"] * len(t) / avg))
            row.append(s)
        out.append(row)
    return out

def rrf(d):
    k = d.get("k", 60); w = d.get("weights") or []; sc = {}; order = []
    for li, lst in enumerate(d["lists"]):
        seen = set(); r = 0
        for x in lst:
            if x in seen: continue
            seen.add(x); r += 1
            if x not in sc: sc[x] = 0.0; order.append(x)
            sc[x] += (w[li] if li < len(w) else 1) / (k + r)
    return [[x, sc[x]] for x in sorted(order, key=lambda x: -sc[x])]  # sorted() is stable: ties keep first-seen order

def metrics(cases):
    out = []
    for c in cases:
        ranked, rel, k = c["ranked"], c["rel"], c["k"]
        top = ranked[:max(k, 0)]
        recall = len([x for x in rel if x in top]) / len(rel) if rel else 0.0
        rr = next((1 / (i + 1) for i, x in enumerate(ranked) if x in rel), 0.0)
        dcg = sum(rel.get(x, 0) / math.log2(i + 2) for i, x in enumerate(top))
        ideal = sorted(rel.values(), reverse=True)[:max(k, 0)]
        idcg = sum(g / math.log2(i + 2) for i, g in enumerate(ideal))
        out.append({"recall": recall, "rr": rr, "ndcg": dcg / idcg if idcg else 0.0})
    return out

def knn(d):
    def score(m, a, b):
        dot = sum(x * y for x, y in zip(a, b)); na = math.sqrt(sum(x * x for x in a)); nb = math.sqrt(sum(x * x for x in b))
        if m == "dot": return dot
        if m == "cosine": return 0.0 if na == 0 or nb == 0 else dot / (na * nb)
        return -math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))
    return [[i for _, i in sorted(((-score(d["metric"], q, v), i) for i, v in enumerate(d["vecs"])))[:max(d["k"], 0)]] for q in d["queries"]]

if __name__ == "__main__":
    req = json.load(sys.stdin); res = {}
    if "bm25" in req: res["bm25"] = bm25(req["bm25"])
    if "rrf" in req: res["rrf"] = [rrf(x) for x in req["rrf"]]
    if "metrics" in req: res["metrics"] = metrics(req["metrics"])
    if "knn" in req: res["knn"] = knn(req["knn"])
    json.dump(res, sys.stdout)
