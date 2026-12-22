# Kubernetes security course report (December 2026)

## What was added
`content/academy/k8s-security/` ("Kubernetes security", slug `k8s-security`, category `devops`, order 11, engine studio): 4 modules, 13 lessons, 109 cards (101 after the build strips `cmds` cards for the validator), 26 in-lesson quiz cards, 27 dictionary entries (`commands.js`), 47 glossary terms, prefixes `KS1_`..`KS4_` for the modules, `KS0_` for the shared kubectl simulator (`kssim.js`) and `KSC_` for commands.

| Module | Lessons (id, play kind) |
|---|---|
| 1 Who is calling | `ks-threat` (controls: the 4Cs, toggle defences, two attack buttons), `ks-authn` (terminal: CSR flow, certificates, `create token`), `ks-rbac` (terminal: roles, bindings, `can-i`), `ks-escalate` (terminal: `bind`, `escalate`, `impersonate`, create pods; starts as the `ci-bot` ServiceAccount) |
| 2 What may run | `ks-psa` (terminal: Pod Security Admission labels and messages), `ks-vap` (terminal: ValidatingAdmissionPolicy and binding, Deny/Warn), `ks-context` (code: write `violations(pod)` for securityContext) |
| 3 Traffic, secrets and the supply chain | `ks-netpol` (terminal: default deny, DNS egress, AND vs OR), `ks-secrets` (terminal: base64, encryption at rest, KMS v2), `ks-supply` (terminal: digests, `cosign verify/sign/attest`, `syft`) |
| 4 Detect and ship | `ks-audit` (code: write an audit `policy()`, first match wins), `ks-runtime` (controls: Falco-style rules, tuning exceptions), `ks-checklist` (controls: attack day with admission, network and detection layers, plus a 8-item check card) |

Plus `content/quiz/k8s-security.json`: 60 arena questions (4 or 5 per lesson; mcq, one multi, one order; every wrong mcq option has a `whyNot`). Six carry a `try` command, all of them run in the lesson terminal (unit test): `create token default -n dev --duration=10m`, `auth can-i delete pods --as=system:serviceaccount:dev:app -n dev`, PSA `enforce=restricted` and `enforce=strict`, `get secret db ... | base64 -d`, `cosign verify registry.k8s.io/kube-apiserver:v1.37.0`.

Other edits: `scripts/academy.test.mjs` (24 courses, devops 11), `README.md` (24 courses), `scripts/e2e-edge.mjs` (10 `/academy/k8s-security/...` terminal and code lessons in the `extra` list), `content/academy/paths.json` (`k8s-security` added to the Platform engineer path after `kubernetes`, because the paths test requires every course on a path). Generated files under `src/academy/generated/` come from `node scripts/build-academy.mjs` (coordinator commits them).

## Sources and version
- Latest Kubernetes at writing: v1.38.0 (released 2026-12-16). Version and month are at the top of `glossary.js`, `commands.js` and `course.js`.
- Ground truth was a real cluster: kind v0.33.0 with `kindest/node:v1.37.0` (no 1.38 node image existed yet; kindnet enforces NetworkPolicy), kubectl 1.36.1, cosign 3.1.7 with a local registry, plus the public images `registry.k8s.io/kube-apiserver:v1.37.0` (signed keyless by `krel-trust@k8s-releng-prod.iam.gserviceaccount.com`, issuer `https://accounts.google.com`).
- kubernetes.io docs: RBAC, authentication, TokenRequest and bound tokens, Pod Security Admission and Standards, ValidatingAdmissionPolicy (stable 1.30), NetworkPolicy, encrypting data at rest (KMS v2 stable in 1.29, KMS v1 deprecated 1.28), auditing; sigstore.dev / cosign docs; falco.org.

## Tests
- `node --test scripts/k8s-security-commands.test.mjs`: 20 pass. Covers `checkCommands` (every dictionary entry complete, every terminal command and flag explained), card shape and whyNot, every goal solution in order for terminal and controls plays, code-play checks reject the starter and half answers, simulator edge cases (unknown flags, missing arguments, forbidden wording, escalation guard, impersonation, PSA messages, VAP, token limits, base64, NetworkPolicy AND/OR, cosign errors, audit first match), lab files, and the quiz bank `try` commands.
- `node scripts/k8s-security-vs-real.mjs` (needs a kind cluster; creates its own `ks-vs` unless `KS_VS_KUBECONFIG` and `KS_VS_CONTEXT` are given; refuses servers that are not 127.0.0.1): replays the lesson commands in the simulator and in a real cluster and compares after normalising ages, timestamps, uids and JWTs. Final run: 176 of 176 lines match, 0 differences. Two documented known differences are mapped in the script (`--duration=abc` wording, `apply` of a placeholder file).
- `node scripts/build-academy.mjs`: no problems (24 courses, 308 lessons, 1736 quiz questions). learn-studio validator: 13 lessons, 101 cards, 0 warnings. `node --test scripts/quiz-bank.test.mjs` and `scripts/academy.test.mjs`: pass. `npm test`: 185 pass, 0 fail. `npm run lint`: 0 errors, 0 warnings. `npm run typecheck`: passes.
- Not run (the coordinator's job): `npm run build`, browser suites (`e2e-edge`, qa).

## Differences found against the real tool, and fixed in the simulator
- `create role --resource=podz` message has no `error:` prefix; a RoleBinding to a missing role is accepted; every namespace has a `default` ServiceAccount; `logs nope` wording; `apply` into a missing namespace wording; VAP policy re-apply always prints `configured`; no `vap` short name; `users` and `groups` resources and aliases; `bind` is honoured when granted in the binding's namespace; 1.37 impersonation wording `cannot impersonate-on:user-info:list`; lists are sorted by name and new objects have age `0s`; `describe networkpolicy` prints `To Port: <any> (traffic allowed to all ports)` and repeats `From:` for each peer.
- Engine bugs in `src/`: none found.

## Open points (not verified against the real tool)
- Audit: "a request that matches no rule is not logged" (default level None) comes from the API server source, not from the docs page.
- Falco: rule field names vary by version (k8smeta plugin); the lesson text is hedged. Falco 0.45.2 was the latest at writing. Nothing was run against a real Falco.
- `kubectl create token --duration=abc` error wording, `cosign verify-attestation` on an unsigned image, the `spdxjson` predicate URI, and `syft` output and errors (only `syft <image> -o spdx-json=file` from the README) are from docs or memory.
- The warning for signing by tag instead of digest, and the full `kubectl auth can-i --list` row set for non-admin identities, are approximated.
- The simulator's kind node is 1.37; messages were checked on 1.37 and may differ in 1.38.
- Side effect of testing: signing and attesting with a throwaway key uploaded entries for a localhost image to the public Rekor log (harmless).
- The user's default kubectl context is a real GKE staging cluster. Every command in this work used an explicit kubeconfig and the `kind-ks-lab` context. The kind cluster and registry container created for it were removed.
