import { T as simKey } from "../entry-server.js";
import { i as esc, n as PipelineSim, r as TerraformSim, t as HelmSim } from "./sims-NVVpThQu.js";
/* empty css                 */
import { useEffect, useRef } from "react";
import { jsx } from "react/jsx-runtime";
//#region src/academy/engine/explorerCmds.js
var CMDS = {
	helm: [
		["chart yaml", "helm template pizza ./pizza-chart -f values-prod.yaml --set replicaCount=2"],
		["release chart", "helm install pizza ./pizza-chart"],
		["release chart", "helm upgrade pizza ./pizza-chart --set replicaCount=3 --set image.tag=1.28"],
		["release pods", "helm upgrade pizza ./pizza-chart --set replicaCount=3 --set image.tag=does-not-exist"],
		["release", "helm history pizza"],
		["release", "helm rollback pizza 2"],
		["pods service", "kubectl get pods -n helm-practice"],
		["deployment", "kubectl get deploy pizza -n helm-practice"],
		["release", "helm list -n helm-practice"],
		["release", "helm uninstall pizza -n helm-practice"]
	],
	helm4: [
		["release", "helm version"],
		["release chart", "helm install pizza ./pizza-chart"],
		["release chart", "helm install pizza ./pizza-chart --server-side=false"],
		["release", "helm list -n helm-practice"],
		["release", "helm history pizza"],
		["release pods", "helm upgrade pizza ./pizza-chart --set replicaCount=3 --set image.tag=1.28 --wait"],
		["release pods", "helm upgrade pizza ./pizza-chart --set replicaCount=2 --set image.tag=1.28"],
		["release pods", "helm upgrade pizza ./pizza-chart --set replicaCount=2 --set image.tag=1.28 --server-side"],
		["release pods", "helm upgrade pizza ./pizza-chart --set image.tag=does-not-exist --rollback-on-failure --wait"],
		["release pods", "helm upgrade pizza ./pizza-chart --set image.tag=does-not-exist --atomic"],
		["release pods", "helm upgrade pizza ./pizza-chart --set replicaCount=2 --set image.tag=1.28 --force"],
		["release", "helm rollback pizza 1"],
		["chart", "helm registry login https://registry.example.com/charts"],
		["chart", "helm registry login registry.example.com"],
		["release chart", "helm install pizza oci://registry.example.com/charts/pizza-chart@sha256:0000000000000000000000000000000000000000000000000000000000000000"],
		["release chart", "helm install pizza oci://registry.example.com/charts/pizza-chart@sha256:4f9a1c27e8b05d3a6c91f2e7b84d0a5c3e19f6b2d78a04c5e9b31f60d2a87c4e"],
		["pods service", "kubectl get pods -n helm-practice"],
		["release", "helm uninstall pizza -n helm-practice"]
	],
	terraform: [
		["provider", "terraform init"],
		["plan code", "terraform plan -out=tfplan"],
		["plan bucket server dns state", "terraform apply tfplan"],
		["code server", "terraform plan -var size=large -out=tfplan"],
		["code server dns", "terraform plan -var region=us-east -out=tfplan"],
		["code dns", "edit main.tf"],
		["server", "simulate console-edit"],
		["state", "terraform state list"],
		["state server", "terraform state show server.web"],
		["plan bucket server dns", "terraform destroy"]
	],
	gitops: [
		["commit", "git commit -am \"Update menu\" && git push"],
		["commit", "edit app.py"],
		["commit ci", "edit Dockerfile"],
		["ci registry", "gh run list"],
		["argo config", "argocd app sync pizza"],
		["argo", "argocd app get pizza"],
		["pods", "kubectl -n pizza get pods"],
		["pods argo", "kubectl -n pizza scale deploy/pizza --replicas=5"],
		["config registry", "git revert --no-edit HEAD && git push"]
	]
};
//#endregion
//#region src/academy/engine/explorer.js
function Explorer(el, subject, host) {
	const V4 = subject === "helm4", LIST = CMDS[subject];
	if (V4) subject = "helm";
	const helm = subject === "helm", tf = subject === "terraform", ci = subject === "gitops", P = helm ? "h" : tf ? "t" : "c", NAME = host.name;
	const SAVE_ID = {
		helm: "release",
		terraform: "first",
		gitops: "ship"
	}[subject];
	const PS = "user@" + (V4 ? "helm4" : {
		helm: "helm",
		terraform: "terraform",
		gitops: "cicd"
	}[subject]) + ":~$ ";
	const FIRST = {
		helm: "helm install pizza ./pizza-chart",
		terraform: "terraform init",
		gitops: "git commit -am \"Update menu\" && git push"
	}[subject];
	const DIGEST = "sha256:4f9a1c27e8b05d3a6c91f2e7b84d0a5c3e19f6b2d78a04c5e9b31f60d2a87c4e";
	const attr = (c) => esc(c).replace(/"/g, "&quot;");
	const states = (ctx) => Object.fromEntries(Object.entries(ctx.nodes).map(([k, n]) => [k, String(n.state)]));
	function print(ctx, text, tone = "") {
		if (ctx.cap) {
			ctx.cap.out.push(String(text));
			if (tone === "bad") ctx.cap.ok = false;
		}
		const log = ctx.page.querySelector(".lab-log");
		for (const line of String(text).split("\n")) {
			const d = document.createElement("div");
			d.className = tone;
			if (tone === "cmd") {
				const p = document.createElement("span");
				p.className = "ps";
				p.textContent = PS;
				d.append(p, line.replace(/^(\$ |user@\S+:~\$ )/, ""));
			} else d.textContent = line;
			log.append(d);
		}
		while (log.childElementCount > 400) log.firstChild.remove();
		ctx.page.querySelector(".lab-scroll").scrollTop = 1e9;
	}
	function note(ctx) {
		const m = ctx.sim.snapshot().message.replace(/\s*(Use|Choose) Next step[^.]*\./g, "");
		if (m && m !== ctx.lastMsg) {
			ctx.lastMsg = m;
			print(ctx, "→ " + m, "note");
		}
	}
	function press(ctx, key, settings = {}) {
		for (const [name, value] of Object.entries(settings)) {
			const input = ctx.engine.querySelector(`[name=${name}]`);
			if (input.value !== value) {
				input.value = value;
				input.dispatchEvent(new Event("change", { bubbles: true }));
			}
		}
		const b = key && ctx.engine.querySelector(`[data-${P}=${key}]`);
		if (!b || b.disabled) return false;
		b.click();
		return true;
	}
	const freshFx = () => ({
		rows: {},
		hits: {},
		work: null,
		build: false
	});
	const flow = (ctx, row, ok, d = 0) => {
		ctx.fx.rows[row] = {
			ok,
			d
		};
	};
	const hit = (ctx, id, ok, d = 0) => {
		ctx.fx.hits[id] = {
			ok,
			d
		};
	};
	function change(ctx, fn) {
		ctx.beforeNodes = states(ctx);
		ctx.glow = true;
		ctx.fx = freshFx();
		fn();
		render(ctx);
	}
	function finishCmd(ctx) {
		if (!ctx.cap || ctx.busy || ctx.rest) return;
		const { line, out, ok } = ctx.cap;
		ctx.cap = null;
		host.onCommand?.({
			line,
			ok,
			out: out.join("\n")
		});
	}
	function seq(ctx, steps) {
		ctx.busy = true;
		ctx.page.querySelector(".lab-prompt").classList.add("busy");
		let i = 0;
		const next = () => {
			if (i === steps.length || !ctx.busy) {
				const done = ctx.busy;
				ctx.busy = false;
				ctx.page.querySelector(".lab-prompt").classList.remove("busy");
				const rest = ctx.rest;
				ctx.rest = null;
				if (rest) runParts(ctx, rest);
				else if (done) finishCmd(ctx);
				return;
			}
			const [ms, fn] = steps[i++];
			ctx.timer = setTimeout(() => {
				if (!ctx.busy) return;
				try {
					fn();
				} finally {
					next();
				}
			}, ms);
		};
		next();
	}
	function stopTimers(ctx) {
		clearTimeout(ctx.timer);
		clearTimeout(ctx.bg);
		ctx.busy = false;
		ctx.rest = null;
		ctx.cap = null;
		ctx.page.querySelector(".lab-prompt")?.classList.remove("busy");
	}
	function runCommand(ctx, line) {
		line = line.trim();
		if (!line) return;
		if (ctx.busy) {
			print(ctx, "⏳ Still working on the last command. Watch the picture, then try again.", "note");
			return;
		}
		ctx.touched = true;
		print(ctx, line, "cmd");
		ctx.history.push(line);
		ctx.hpos = ctx.history.length;
		if (line === "clear") {
			ctx.page.querySelector(".lab-log").textContent = "";
			persist(ctx);
			return;
		}
		ctx.cap = {
			line,
			out: [],
			ok: true
		};
		runParts(ctx, line.split("&&").map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean));
	}
	function runParts(ctx, parts) {
		ctx.beforeNodes = states(ctx);
		ctx.glow = true;
		ctx.fx = freshFx();
		ctx.running = true;
		try {
			while (parts.length) {
				const part = parts.shift();
				if (EXEC[subject](ctx, part, ctx.sim.snapshot()) === false) break;
				if (ctx.busy) {
					if (parts.length) ctx.rest = parts;
					break;
				}
				note(ctx);
			}
		} finally {
			ctx.running = false;
			render(ctx);
			finishCmd(ctx);
		}
	}
	function common(ctx, cmd, say) {
		if (cmd === "help") {
			say("Commands this experiment understands. Click a box in the picture to see the ones for it.\n" + [...new Set(LIST.map((c) => c[1]))].map((c) => "  " + c).join("\n") + "\n  help · clear · ↑ for history\nedit <file> stands in for opening the file in your editor. simulate … and break … stand in for events you do not control.", "note");
			return true;
		}
		return false;
	}
	function unknown(cmd, fail) {
		return fail(/^(docker|curl|edit|helm|kubectl|terraform|git|gh|argocd|simulate|break)\b/.test(cmd) ? "This practice terminal models only a few commands here. Type help to see them." : `command not found: ${cmd.split(" ")[0]}. Type help.`);
	}
	const EXEC = {
		helm(ctx, cmd, s) {
			const say = (t, tone) => print(ctx, t, tone), fail = (t) => {
				say(t, "bad");
				return false;
			};
			if (common(ctx, cmd, say, fail)) return;
			const installed = s.history.length > 0, last = s.history.at(-1);
			function args() {
				const settings = {
					profile: (cmd.match(/(?:-f|--values)[ =]values-(dev|prod)\.yaml/) || [])[1] || "default",
					override: "",
					tag: "1.27"
				};
				for (const kv of [...cmd.matchAll(/--set[ =](\S+)/g)].flatMap((m) => m[1].split(","))) {
					const [key, value] = kv.split("=");
					if (key === "replicaCount" && /^[1-5]$/.test(value)) settings.override = value;
					else if (key === "image.tag" && [
						"1.27",
						"1.28",
						"does-not-exist"
					].includes(value)) settings.tag = value;
					else return fail(`Error: this practice chart accepts replicaCount=1…5 and image.tag=1.27, 1.28 or does-not-exist (got ${kv})`) && null;
				}
				return settings;
			}
			function wait({ watch = false, rof = false } = {}) {
				const k = (res, st) => {
					if (watch) print(ctx, `watcher (kstatus): ${res.padEnd(31)}${st}`, "note");
				};
				seq(ctx, [
					[700, () => {
						change(ctx, () => {
							press(ctx, "step");
							flow(ctx, "render", true);
							hit(ctx, "deployment", true, .9);
							hit(ctx, "service", true, .9);
						});
						note(ctx);
						k("Service/helm-practice/pizza", "Current");
						k("Deployment/helm-practice/pizza", "InProgress");
					}],
					[1200, () => {
						let bad;
						change(ctx, () => {
							press(ctx, "step");
							bad = ctx.sim.snapshot().desired?.tag === "does-not-exist";
							flow(ctx, "k8s", !bad);
							hit(ctx, "pods", !bad, bad ? .7 : .9);
						});
						note(ctx);
						if (bad) k("Deployment/helm-practice/pizza", "InProgress (no Pod ready: ImagePullBackOff)");
					}],
					[1400, () => {
						let r;
						change(ctx, () => {
							press(ctx, "step");
							r = ctx.sim.snapshot().history.at(-1);
							hit(ctx, "release", r.status === "deployed");
						});
						k("Deployment/helm-practice/pizza", r.status === "failed" ? "InProgress, timed out" : "Current");
						if (r.status === "failed" && rof) {
							const h = ctx.sim.snapshot().history, good = r.op !== "install" && h.filter((x) => x !== r && (x.status === "deployed" || x.status === "superseded")).at(-1);
							print(ctx, `Error: ${r.op === "install" ? "INSTALLATION" : "UPGRADE"} FAILED: release pizza failed, and has been ${good ? "rolled back" : "uninstalled"} due to rollback-on-failure being set: context deadline exceeded`, "bad");
							ctx.rest = [good ? `helm rollback pizza ${good.rev}` : "helm uninstall pizza -n helm-practice", ...ctx.rest || []];
						} else if (r.status === "failed") print(ctx, `Error: ${r.op === "install" ? "INSTALLATION" : "UPGRADE"} FAILED: context deadline exceeded (resource Deployment/helm-practice/pizza not ready)`, "bad");
						else print(ctx, `NAME: pizza\nNAMESPACE: helm-practice\nSTATUS: deployed\nREVISION: ${r.rev}\nNOTES: ${r.replicas} cop${r.replicas === 1 ? "y" : "ies"} of nginx:${r.tag} ready.`, "ok");
						note(ctx);
					}]
				]);
			}
			if (V4) {
				if (/ --atomic\b/.test(cmd)) {
					say("Flag --atomic has been deprecated, use --rollback-on-failure instead", "warn");
					cmd = cmd.replace(/ --atomic\b/, " --rollback-on-failure");
				}
				if (/ --force(?![-\w])/.test(cmd)) {
					say("Flag --force has been deprecated, use --force-replace instead", "warn");
					cmd = cmd.replace(/ --force(?![-\w])/, " --force-replace");
				}
				if (/^helm version\b/.test(cmd)) return say("v4.0.0");
				if (/^helm registry login\b/.test(cmd)) {
					const reg = cmd.split(" ")[3] || "";
					if (!reg) return fail("Error: helm registry login needs the registry: helm registry login registry.example.com");
					if (/[:/]/.test(reg)) return fail(`Error: Helm 4 logs in with the registry's domain name only, not a URL (got ${reg}). Try: helm registry login registry.example.com`);
					return say("Login Succeeded");
				}
				const oci = cmd.match(/^helm install pizza oci:\/\/registry\.example\.com\/charts\/pizza-chart(?:@(sha256:\w+))?/);
				if (oci) {
					if (installed) return fail("Error: INSTALLATION FAILED: cannot re-use a name that is still in use");
					if (oci[1] && oci[1] !== DIGEST) return fail(`Error: INSTALLATION FAILED: chart digest mismatch: you pinned ${oci[1].slice(0, 19)}…, the registry has ${DIGEST.slice(0, 19)}…. Nothing was installed.`);
					say(oci[1] ? `Pulled: registry.example.com/charts/pizza-chart@${DIGEST.slice(0, 19)}… (digest matches)` : "Pulled: registry.example.com/charts/pizza-chart:0.1.0", "note");
					cmd = cmd.replace(oci[0], "helm install pizza ./pizza-chart");
				}
			}
			function applyNote(op) {
				if (!V4) return "";
				const flag = cmd.match(/--server-side(?:=(true|false))?(?=\s|$)/) || [], chosen = flag[0] ? flag[1] === "false" ? "client-side" : "server-side" : null;
				const method = chosen || (op === "install" ? "server-side" : ctx.apply || "server-side");
				ctx.apply = method;
				return ` Applying it with ${method} apply (${chosen ? "you chose it with --server-side" : op === "install" ? "the Helm 4 default for a new release" : "the method this release already uses"}).`;
			}
			if (/^helm (template|install --dry-run)\b/.test(cmd)) {
				const set = args();
				if (!set) return false;
				press(ctx, "preview", set);
				flow(ctx, "render", true);
				hit(ctx, "yaml", true, .9);
				const lines = ctx.sim.snapshot().preview.split("\n");
				return say(lines.slice(0, 34).join("\n") + (lines.length > 34 ? "\n… (" + (lines.length - 34) + " more lines)" : ""));
			}
			if (/^helm (install|upgrade)\b/.test(cmd)) {
				const op = /^helm upgrade --install\b/.test(cmd) ? installed ? "upgrade" : "install" : cmd.split(" ")[1];
				if (op === "install" && installed) return fail("Error: INSTALLATION FAILED: cannot re-use a name that is still in use");
				if (op === "upgrade" && !installed) return fail("Error: UPGRADE FAILED: \"pizza\" has no deployed releases");
				const set = args();
				if (!set) return false;
				if (!press(ctx, op, set)) return fail("Helm is still busy with the last operation.");
				if (V4 && / --force-replace\b/.test(cmd)) say("helm: --force-replace deletes and re-creates changed objects instead of updating them in place.", "note");
				hit(ctx, "release", true);
				hit(ctx, "yaml", true);
				say(`helm: rendered the chart and recorded revision ${ctx.sim.snapshot().history.at(-1).rev} (pending-${op}).${applyNote(op)} Waiting for Kubernetes…`, "note");
				note(ctx);
				wait({
					watch: V4 && / --wait(=watcher)?(?=\s|$)/.test(cmd),
					rof: V4 && / --rollback-on-failure\b/.test(cmd)
				});
				return;
			}
			if (/^helm rollback\b/.test(cmd)) {
				if (!installed) return fail("Error: release: not found");
				const ok = s.history.filter((r) => r.status === "deployed" || r.status === "superseded"), n = +(cmd.match(/^helm rollback pizza (\d+)/) || [])[1] || ok.filter((r) => r !== last).at(-1)?.rev;
				const r = s.history.find((x) => x.rev === n);
				if (!r) return fail(`Error: release has no ${n || "earlier"} version`);
				if (!ok.includes(r)) return fail(`Revision ${n} ${r.status === "failed" ? "failed" : "is not finished"}. Pick one that worked: helm history pizza`);
				const next = s.history.length + 1;
				press(ctx, "rollback", { revision: String(n) });
				hit(ctx, "release", true);
				say(`helm: rolling back. Revision ${next} reuses revision ${n}’s settings.${applyNote("rollback")} Waiting for Kubernetes…`, "note");
				note(ctx);
				wait();
				return;
			}
			if (/^helm history\b/.test(cmd)) {
				if (!installed) return fail("Error: release: not found");
				return say("REVISION  STATUS            CHART              APP VERSION  DESCRIPTION\n" + s.history.map((r) => String(r.rev).padEnd(10) + r.status.padEnd(18) + "pizza-chart-0.1.0  " + r.tag.padEnd(13) + ({
					install: "Install complete",
					upgrade: r.status === "failed" ? "Upgrade failed: context deadline exceeded" : "Upgrade complete",
					rollback: "Rollback to " + r.rev
				}[r.op] || r.op)).join("\n"));
			}
			if (/^helm (list|ls)\b/.test(cmd)) return say("NAME   NAMESPACE      REVISION  STATUS     CHART\n" + (installed ? `pizza  helm-practice  ${String(last.rev).padEnd(10)}${last.status.padEnd(11)}pizza-chart-0.1.0` : ""));
			if (/^helm uninstall\b/.test(cmd)) {
				if (!installed) return fail("Error: uninstall: Release not loaded: pizza: release: not found");
				press(ctx, "uninstall");
				hit(ctx, "release", false);
				ctx.apply = null;
				return say("release \"pizza\" uninstalled");
			}
			if (/^kubectl get (pods?|po)\b/.test(cmd)) {
				const bad = s.desired?.tag === "does-not-exist" && s.phase !== 1 && s.phase !== 2;
				const rows = [...Array.from({ length: s.ready }, (_, i) => [
					`pizza-7d9f5-${"abcdefgh"[i]}x2k`,
					"1/1",
					"Running"
				]), ...bad ? [[
					"pizza-5c4b8-zq7m",
					"0/1",
					"ImagePullBackOff"
				]] : []];
				return rows.length ? say("NAME                READY  STATUS\n" + rows.map((r) => r[0].padEnd(20) + r[1].padEnd(7) + r[2]).join("\n")) : say("No resources found in helm-practice namespace.");
			}
			if (/^kubectl get (deploy|deployment|deployments)\b/.test(cmd)) return s.desired ? say(`NAME   READY  UP-TO-DATE  AVAILABLE\npizza  ${s.ready}/${s.desired.replicas}    ${s.desired.tag === "does-not-exist" ? 0 : s.ready}           ${s.ready}`) : fail("Error from server (NotFound): deployments.apps \"pizza\" not found");
			return unknown(cmd, fail);
		},
		terraform(ctx, cmd, s) {
			const say = (t, tone) => print(ctx, t, tone), fail = (t) => {
				say(t, "bad");
				return false;
			};
			if (common(ctx, cmd, say, fail)) return;
			const BOX = {
				"bucket.menu": "bucket",
				"server.web": "server",
				"dns.pizza": "dns"
			};
			function vars() {
				const v = {
					size: "small",
					region: "eu-west"
				};
				for (const m of cmd.matchAll(/-var[ =]['"]?(size|region)=([\w-]+)/g)) v[m[1]] = m[2];
				if (!["small", "large"].includes(v.size)) return fail("│ Error: Invalid value for variable\n│ The size must be \"small\" or \"large\".") && null;
				if (!["eu-west", "us-east"].includes(v.region)) return fail("│ Error: this practice cloud has two regions: eu-west and us-east.") && null;
				return v;
			}
			function showPlan() {
				const a = ctx.sim.snapshot();
				if (/^Error/.test(a.message)) {
					flow(ctx, "plan", false);
					hit(ctx, "plan", false, .7);
					hit(ctx, "provider", false, 1);
					fail("│ Error: Inconsistent dependency lock file\n│ The provider pretend/cloud is not installed. Run \"terraform init\".");
					return false;
				}
				flow(ctx, "plan", true);
				hit(ctx, "plan", true, .9);
				if (!a.plan.length) {
					say("No changes. Your infrastructure matches the configuration.", "ok");
					return true;
				}
				a.planLines.forEach((l) => say(l, /^\s*\+/.test(l) ? "ok" : /^\s*~/.test(l) ? "warn" : "bad"));
				say(a.planSummary);
				return true;
			}
			function apply() {
				const a = ctx.sim.snapshot();
				if (!a.plan || !a.plan.length) {
					press(ctx, "apply");
					const m = ctx.sim.snapshot().message;
					return /^Error/.test(m) ? fail("│ " + m) : say("No changes to apply.", "ok");
				}
				const ops = [...a.plan.filter((x) => x.op !== "delete"), ...a.plan.filter((x) => x.op === "delete").reverse()];
				const doing = {
					create: "Creating...",
					update: "Modifying...",
					replace: "Destroying and recreating...",
					delete: "Destroying..."
				}, done = {
					create: "Creation complete after 1s",
					update: "Modifications complete after 1s",
					replace: "Replacement complete after 2s",
					delete: "Destruction complete after 0s"
				};
				seq(ctx, [...ops.map((x) => [650, () => {
					change(ctx, () => {
						ctx.fx.work = BOX[x.a];
					});
					print(ctx, `${x.a}: ${doing[x.op]}`);
				}]), [700, () => {
					change(ctx, () => {
						press(ctx, "apply");
						ops.forEach((x, i) => hit(ctx, BOX[x.a], x.op !== "delete", i * .3));
						hit(ctx, "state", true, ops.length * .3);
					});
					print(ctx, ops.map((x) => `${x.a}: ${done[x.op]}`).join("\n"), "ok");
					note(ctx);
				}]]);
			}
			if (cmd === "terraform init") {
				if (s.init) return say("Terraform has been successfully initialized! (The provider was already installed.)", "ok");
				say("Initializing the backend...\nInitializing provider plugins...\n- Finding pretend/cloud versions matching \"~> 1.4\"...");
				seq(ctx, [[600, () => print(ctx, "- Installing pretend/cloud v1.4.0...")], [700, () => {
					change(ctx, () => {
						press(ctx, "init");
						hit(ctx, "provider", true);
					});
					print(ctx, "- Installed pretend/cloud v1.4.0 (signed)\nTerraform has created a lock file .terraform.lock.hcl\n\nTerraform has been successfully initialized!", "ok");
					note(ctx);
				}]]);
				return;
			}
			if (/^terraform plan\b/.test(cmd)) {
				if (/-destroy\b/.test(cmd)) {
					press(ctx, "destroy");
					return showPlan() || false;
				}
				const v = vars();
				if (!v) return false;
				press(ctx, "plan", v);
				return showPlan() || false;
			}
			if (/^terraform apply\b/.test(cmd)) {
				if (!/\btfplan\b/.test(cmd)) {
					const v = vars();
					if (!v) return false;
					press(ctx, "plan", v);
					if (!showPlan()) return false;
					if (!ctx.sim.snapshot().plan.length) return;
					say("Do you want to perform these actions? Only \"yes\" will be accepted.\n  Enter a value: yes   (typed for you in this practice)", "note");
				}
				return apply();
			}
			if (cmd === "terraform destroy") {
				press(ctx, "destroy");
				if (!showPlan()) return false;
				if (!ctx.sim.snapshot().plan.length) return;
				say("Do you really want to destroy all resources?\n  Enter a value: yes   (typed for you in this practice)", "note");
				return apply();
			}
			if (cmd === "edit main.tf") {
				const dns = s.settings.dns === "yes" ? "no" : "yes";
				press(ctx, null, { dns });
				hit(ctx, "code", true);
				return say(dns === "no" ? "✎ saved main.tf:\n- resource \"pretend_dns\" \"pizza\" {\n-   name   = \"pizza.example.com\"\n-   target = pretend_server.web.ip\n- }" : "✎ saved main.tf:\n+ resource \"pretend_dns\" \"pizza\" {\n+   name   = \"pizza.example.com\"\n+   target = pretend_server.web.ip\n+ }", "ok");
			}
			if (cmd === "simulate console-edit") {
				if (!s.real["server.web"]) return fail("There is no real server yet for a teammate to change. Apply first.");
				say("# simulated: a teammate resizes server.web in the cloud website", "note");
				hit(ctx, "server", false);
				return press(ctx, "console");
			}
			if (cmd === "terraform state list") {
				const k = Object.keys(s.state);
				return k.length ? say(k.join("\n")) : say("No state. Nothing has been applied yet.", "note");
			}
			const show = cmd.match(/^terraform state show (\S+)/);
			if (show) {
				const o = s.state[show[1]];
				return o ? say(`# ${show[1]}:\nresource "${show[1].split(".")[0]}" "${show[1].split(".")[1]}" {\n` + Object.entries(o).map(([k, v]) => `    ${k.padEnd(7)}= "${v}"`).join("\n") + "\n}") : fail(`No instance found for the given address: ${show[1]}`);
			}
			return unknown(cmd, fail);
		},
		gitops(ctx, cmd, s) {
			const say = (t, tone) => print(ctx, t, tone), fail = (t) => {
				say(t, "bad");
				return false;
			};
			if (common(ctx, cmd, say, fail)) return;
			const JOBS = [
				"test",
				"build",
				"scan",
				"push",
				"promote"
			];
			function pipeline(sha) {
				seq(ctx, [
					[900, () => {
						change(ctx, () => {
							press(ctx, "ci");
							const jobs = ctx.sim.snapshot().run.jobs;
							flow(ctx, "ci", true);
							if (!Object.values(jobs).includes("failed")) {
								flow(ctx, "artifact", true, 1.9);
								hit(ctx, "registry", true, 1.9);
								hit(ctx, "config", true, 2.8);
							}
						});
						print(ctx, `GitHub Actions · run for ${sha}`, "note");
					}],
					...JOBS.map((j) => [450, () => {
						const st = ctx.sim.snapshot().run.jobs[j];
						print(ctx, `${{
							passed: "✓",
							failed: "✗",
							skipped: "–"
						}[st]} ${j.padEnd(8)}${st === "failed" ? j === "test" ? "FAIL: test_menu_lists_every_pizza" : "2 HIGH vulnerabilities with fixes available" : st === "skipped" ? "skipped" : st === "passed" && j === "push" ? "ghcr.io/you/pizza:" + sha : st === "passed" && j === "promote" ? "deploy/kustomization.yaml → newTag: " + sha : ""}`, st === "passed" ? "ok" : st === "failed" ? "bad" : "note");
					}]),
					[300, () => note(ctx)]
				]);
			}
			if (cmd === "edit app.py" || cmd === "edit app/app.py") {
				const tests = s.settings.tests === "pass" ? "fail" : "pass";
				press(ctx, null, { tests });
				hit(ctx, "commit", tests === "pass");
				return say(tests === "fail" ? "✎ saved app/app.py:\n-    return {\"menu\": MENU, \"version\": VERSION}\n+    return {\"menu\": MENU[:1], \"version\": VERSION}   # oops: drops two pizzas. A test will catch it." : "✎ saved app/app.py: the menu bug is fixed\n+    return {\"menu\": MENU, \"version\": VERSION}", "ok");
			}
			if (cmd === "edit Dockerfile" || cmd === "edit app/Dockerfile") {
				const base = s.settings.base === "clean" ? "vulnerable" : "clean";
				press(ctx, null, { base });
				hit(ctx, "commit", base === "clean");
				return say(base === "vulnerable" ? "✎ saved app/Dockerfile:\n- FROM python:3.13-slim\n+ FROM python:3.13.0-slim   # an old patch release with a fixable HIGH vulnerability" : "✎ saved app/Dockerfile:\n+ FROM python:3.13-slim   # back on the current base image", "ok");
			}
			if (/^git commit\b/.test(cmd)) {
				ctx.staged = true;
				return say(`[main] ${(cmd.match(/-a?m ?["']([^"']+)/) || [])[1] || "Update"}\n 1 file changed`);
			}
			if (/^git revert\b/.test(cmd)) {
				if (s.config.length < 2) return fail("Nothing to roll back to yet. Ship two versions first, so the previous image exists.");
				const gone = s.config.at(-1);
				press(ctx, "revert");
				ctx.reverted = true;
				hit(ctx, "config", true);
				return say(`[main] Revert "deploy: pizza ${gone}"\n deploy/kustomization.yaml: newTag back to ${ctx.sim.snapshot().tag}`);
			}
			if (/^git push\b/.test(cmd)) {
				if (ctx.reverted) {
					ctx.reverted = false;
					return say("To github.com:you/pizza.git\n   main -> main\n# CI ignores commits that only change deploy/, so nothing is rebuilt. Argo CD will pick up the old tag.", "note");
				}
				if (!ctx.staged) return say("Everything up-to-date");
				const prev = s.commit?.sha || "9f0e1d2";
				ctx.staged = false;
				press(ctx, "commit");
				hit(ctx, "commit", true);
				const sha = ctx.sim.snapshot().commit.sha;
				say(`To github.com:you/pizza.git\n   ${prev}..${sha}  main -> main`);
				note(ctx);
				pipeline(sha);
				return;
			}
			if (/^gh run (list|view)\b/.test(cmd)) {
				if (!s.run) return say("No runs yet. Push a commit to start one.", "note");
				const failed = Object.entries(s.run.jobs).find(([, v]) => v === "failed");
				return say(`STATUS     COMMIT   JOBS\n${!s.run.done ? "queued   " : failed ? "✗ failed " : "✓ success"}  ${s.run.commit.sha}  ` + JOBS.map((j) => `${j}:${s.run.jobs[j]}`).join(" "), failed ? "bad" : "");
			}
			if (/^argocd app sync\b/.test(cmd)) {
				const before = JSON.stringify(s.live);
				press(ctx, "sync");
				const a = ctx.sim.snapshot(), moved = before !== JSON.stringify(a.live);
				hit(ctx, "argo", !!a.tag);
				if (moved) {
					flow(ctx, "cluster", true, .3);
					hit(ctx, "pods", true, 1.2);
				}
				return say(moved ? `Name:          pizza\nSync Status:   Synced to main (${a.tag})\nHealth Status: Healthy\napps  Deployment  pizza  Synced  deployment.apps/pizza ${a.live.replicas === 2 ? "configured" : "scaled"}` : a.tag ? "Sync Status: Synced. The cluster already matches git." : "Sync Status: Unknown. deploy/ has no image tag yet: ship a commit first.", moved ? "ok" : "note");
			}
			if (/^argocd app get\b/.test(cmd)) {
				const sync = !s.tag ? "Unknown" : s.live && s.live.tag === s.tag && !s.drift ? "Synced" : "OutOfSync";
				return say(`Name:          pizza\nSync Status:   ${sync}${s.tag ? " (git says " + s.tag + ")" : ""}\nHealth Status: ${s.live ? "Healthy" : "Missing"}${s.drift ? "\nDiff:          replicas: 2 in git, " + s.live.replicas + " in the cluster" : ""}`, sync === "Synced" ? "ok" : sync === "OutOfSync" ? "warn" : "");
			}
			if (/^kubectl (-n pizza )?get (pods?|po)\b/.test(cmd)) return s.live ? say("NAME                 READY  STATUS   IMAGE\n" + Array.from({ length: s.live.replicas }, (_, i) => `pizza-${s.live.tag.slice(0, 5)}-${"abcdefgh"[i]}k2`.padEnd(21) + "1/1    Running  ghcr.io/you/pizza:" + s.live.tag).join("\n")) : say("No resources found in pizza namespace.");
			const scale = cmd.match(/^kubectl (?:-n pizza )?scale (?:deploy|deployment)\/pizza --replicas=(\d+)/);
			if (scale) {
				if (!s.live) return fail("Error from server (NotFound): deployments.apps \"pizza\" not found");
				if (scale[1] !== "5") return fail("This practice cluster models one hand-made change: --replicas=5.");
				press(ctx, "edit");
				hit(ctx, "pods", false);
				hit(ctx, "argo", false, .4);
				return say("deployment.apps/pizza scaled");
			}
			return unknown(cmd, fail);
		}
	};
	const SAVE_V = 1, key = host.storageKey + "." + SAVE_ID;
	const load = () => {
		try {
			const d = JSON.parse(localStorage.getItem(key) || "null");
			return d && d.v === SAVE_V ? d : null;
		} catch {
			return null;
		}
	};
	function forget(ctx) {
		clearTimeout(ctx.saveT);
		ctx.skipSave = true;
		try {
			localStorage.removeItem(key);
		} catch {}
	}
	function persist(ctx) {
		clearTimeout(ctx.saveT);
		if (ctx.skipSave) {
			ctx.skipSave = false;
			return;
		}
		if (!ctx.touched) return;
		ctx.saveT = setTimeout(() => {
			if (ctx.busy) return persist(ctx);
			saveNow(ctx);
		}, 400);
	}
	function saveNow(ctx) {
		clearTimeout(ctx.saveT);
		ctx.saveT = 0;
		const log = [...ctx.page.querySelectorAll(".lab-log > div")].slice(-200).map((d) => [d.textContent, d.className]);
		try {
			localStorage.setItem(key, JSON.stringify({
				v: SAVE_V,
				at: Date.now(),
				sim: ctx.sim.save(),
				selected: ctx.selected,
				history: ctx.history.slice(-100),
				log,
				staged: ctx.staged,
				reverted: ctx.reverted,
				lastMsg: ctx.lastMsg,
				lastCmd: ctx.lastCmd,
				apply: ctx.apply
			}));
		} catch {}
	}
	function restore(ctx) {
		const d = load();
		if (!d) return false;
		try {
			ctx.sim.load(d.sim);
		} catch {
			forget(ctx);
			return false;
		}
		Object.assign(ctx, {
			touched: true,
			selected: d.selected,
			history: d.history || [],
			hpos: (d.history || []).length,
			staged: d.staged,
			reverted: d.reverted,
			lastMsg: d.lastMsg,
			lastCmd: d.lastCmd || "",
			apply: d.apply || null
		});
		for (const [text, tone] of d.log || []) print(ctx, text, tone);
		print(ctx, `— restored your session from ${new Date(d.at).toLocaleString([], {
			dateStyle: "medium",
			timeStyle: "short"
		})} · ↺ Reset clears it —`, "note");
		return true;
	}
	el.innerHTML = `<div class="explorer ex-dojo"><div class="ex-pages"><section class="ex-page"><div class="lab-term" id="termpane" role="region" aria-label="${NAME} terminal"><div class="lab-scroll"><div class="lab-log" role="log" aria-live="polite" aria-label="Terminal output"></div><form class="lab-prompt"><span class="ps" aria-hidden="true">${PS}</span><input name="lab-cmd" aria-label="${NAME} command" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"></form></div></div><section class="ex-stage" id="vizpane" aria-label="Live picture"><div class="ex-stage-head"><div><h2>Watch here</h2><p>Click any box to act on it.</p></div><ul class="ex-legend" aria-label="Colour key"><li class="good">working</li><li class="wait">in progress</li><li class="bad">problem</li><li class="absent">not there yet</li></ul></div><div class="ex-map-layout"><div class="ex-diagram"></div><div class="ex-inspector" aria-live="polite"></div></div></section></section></div><div class="ex-engine" hidden></div></div>`;
	const page = el.querySelector(".ex-page"), input = page.querySelector(".lab-prompt input");
	const ctx = {
		page,
		engine: el.querySelector(".ex-engine"),
		beforeNodes: null,
		selected: helm ? "chart" : tf ? "code" : "commit",
		nodes: {},
		sim: null,
		history: [],
		hpos: 0,
		timer: 0,
		bg: 0,
		busy: false,
		rest: null,
		cap: null,
		glow: false,
		fx: freshFx(),
		lastMsg: "",
		staged: false,
		reverted: false
	};
	function resetCtx() {
		stopTimers(ctx);
		forget(ctx);
		ctx.glow = false;
		ctx.fx = freshFx();
		ctx.staged = ctx.reverted = false;
		ctx.lastCmd = "";
		ctx.engine.querySelector(`[data-${P}=reset]`).click();
		ctx.lastMsg = ctx.sim.snapshot().message;
		print(ctx, "— started over —", "note");
	}
	ctx.engine.addEventListener("simulationchange", () => {
		if (ctx.sim) render(ctx);
	});
	ctx.sim = helm ? HelmSim(ctx.engine, "sandbox") : ci ? PipelineSim(ctx.engine, "sandbox") : TerraformSim(ctx.engine, "sandbox");
	ctx.lastMsg = ctx.sim.snapshot().message;
	if (!restore(ctx)) print(ctx, `${NAME} practice terminal. Type help. Try: ${FIRST}`, "note");
	page.querySelector(".lab-scroll").addEventListener("click", () => {
		if (!getSelection()?.toString()) input.focus({ preventScroll: true });
	});
	page.querySelector(".lab-prompt").addEventListener("submit", (e) => {
		e.preventDefault();
		runCommand(ctx, input.value);
		input.value = "";
	});
	input.addEventListener("keydown", (e) => {
		if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
		e.preventDefault();
		ctx.hpos = Math.max(0, Math.min(ctx.history.length, ctx.hpos + (e.key === "ArrowUp" ? -1 : 1)));
		e.target.value = ctx.history[ctx.hpos] || "";
	});
	page.addEventListener("click", (e) => {
		const inspect = e.target.closest("[data-inspect]");
		if (inspect) {
			ctx.selected = inspect.dataset.inspect;
			ctx.fx = freshFx();
			render(ctx);
			return;
		}
		const run = e.target.closest("[data-cmd]");
		if (!run) return;
		const c = run.dataset.cmd;
		runCommand(ctx, c);
		(page.querySelector(`.ex-inspector [data-cmd="${CSS.escape(c)}"]`) || input).focus({ preventScroll: true });
	});
	function diagram(ctx, s) {
		ctx.nodes = {};
		const icons = {
			commit: "💬",
			ci: "🤖",
			registry: "📦",
			config: "🗂️",
			argo: "🐙",
			code: "✍️",
			plan: "🧾",
			provider: "🔌",
			state: "🗂️",
			bucket: "🪣",
			server: "🖥️",
			dns: "🧭",
			chart: "🗺️",
			yaml: "📜",
			release: "🏷️",
			deployment: "📋",
			pods: "🫛",
			service: "📞"
		};
		const node = (id, title, state, detail, tone = "", extra = "") => {
			const icon = icons[id] || "🧱", changed = ctx.glow && ctx.beforeNodes && ctx.beforeNodes[id] !== String(state), h = ctx.fx.hits[id], hit = (h ? h.ok ? " fx-hit-ok" : " fx-hit-bad" : "") + (ctx.fx.work === id ? " fx-work" : "");
			ctx.nodes[id] = {
				title,
				state,
				detail,
				icon
			};
			return `<button type="button" class="ex-node ${tone}${hit}${ctx.selected === id ? " selected" : ""}${changed ? " changed" : ""}"${h ? ` style="--hd:${h.d}s"` : ""} data-inspect="${id}" aria-pressed="${ctx.selected === id}">${changed ? "<em class=\"ex-badge\">Just changed</em>" : ""}<strong><span class="ex-icon" aria-hidden="true">${icon}</span> ${title}</strong><span class="ex-state">${esc(String(state))}</span>${id === "pods" ? "<span class=\"ex-pod-row\" aria-hidden=\"true\">" + Array.from({ length: s.ready }, (_, i) => "<span class=\"ex-pod\">Pod " + (i + 1) + "</span>").join("") + (s.desired?.tag === "does-not-exist" && s.phase >= 3 ? "<span class=\"ex-pod failed\">Image missing</span>" : "") + "</span>" : ""}${id === "ci" && s.run ? "<span class=\"ex-pod-row\">" + Object.entries(s.run.jobs).map(([j, v]) => "<span class=\"ex-pod" + (v === "passed" ? "" : v === "failed" ? " failed" : " idle") + "\">" + j + "</span>").join("") + "</span>" : ""}${id === "plan" && s.planLines?.length ? "<span class=\"ex-plan\">" + s.planLines.map((l) => "<code>" + esc(l) + "</code>").join("") + "</span>" : ""}${extra}</button>`;
		};
		const link = (t) => `<span class="ex-link"><span>${t}</span><b aria-hidden="true">→</b></span>`;
		const row = (...parts) => `<div class="ex-row">${parts.join("")}</div>`;
		const frow = (name, ...parts) => {
			const f = ctx.fx.rows[name];
			return f ? `<div class="ex-row fx-flow ${f.ok ? "ok" : "bad"}">${parts.join("")}<span class="fx-packet" style="animation-delay:${f.d}s" aria-hidden="true"></span></div>` : row(...parts);
		};
		const boundary = (title, body) => `<div class="ex-boundary"><p>${title}</p>${body}</div>`;
		if (helm) {
			const applied = s.desired, waiting = s.pending && s.phase < 4, failed = applied?.tag === "does-not-exist" && s.phase >= 3;
			return frow("render", node("chart", "Chart + values", `${s.settings.replicas} requested · nginx:${s.settings.tag}`, "The chart is a reusable recipe. Values fill its placeholders. These are settings for your next preview or operation; they do not change the running app by themselves."), link("renders"), node("yaml", "Kubernetes YAML", s.preview ? "Preview available" : "Not rendered yet", "Helm turns templates and values into ordinary Kubernetes objects. Preview alone creates no release and no Pods.", s.preview ? "good" : "absent")) + boundary("HELM · tracks the release", row(node("release", "Release · pizza", s.history.length ? `Revision ${s.history.at(-1).rev} · ${s.history.at(-1).status}` : "Not installed", "A release is one named installation of a chart. Helm records revisions for install, upgrade, and rollback. The release history is available in Playground.", s.history.at(-1)?.status === "failed" ? "bad" : waiting ? "wait" : s.history.length ? "good" : "absent"))) + boundary("KUBERNETES · runs the application", frow("k8s", node("deployment", "Deployment", applied ? `Wants ${applied.replicas} · nginx:${applied.tag}` : "Not installed", "The Deployment describes the desired number of Pods and image. Kubernetes controllers reconcile that desired state after Helm sends the YAML.", applied ? "" : "absent"), link("creates"), node("pods", "Pods", `${s.ready} ready${s.runningTag ? " · nginx:" + s.runningTag : ""}${failed ? " · new image cannot be pulled" : waiting ? " · update in progress" : ""}`, "Pods run the containers. Helm waits for readiness; it does not start containers itself. This chart allows old ready Pods to remain during a failed update when capacity is available.", failed ? "bad" : waiting ? "wait fx-boot" : s.ready ? "good fx-on" : "absent")) + row(node("service", "Service · pizza", applied ? `${s.ready} ready destinations` : "Not installed", "A Service gives this app a stable address inside the cluster and routes to ready matching Pods. It does not publish this example to the internet.", applied ? "good" : "absent")));
		}
		if (ci) {
			const t = s.tag, live = s.live, run = s.run, failed = run && Object.values(run.jobs).includes("failed"), argo = !t ? "Waiting for deploy/" : live && live.tag === t && !s.drift ? "Synced" : "OutOfSync";
			return frow("ci", node("commit", "Your commit", s.commit ? `${s.commit.sha} · tests ${s.commit.tests === "pass" ? "pass" : "broken"}` : "Nothing pushed yet", "A push to main starts the pipeline. On a pull request, the pipeline only runs the tests.", s.commit ? "good" : "absent"), link("starts"), node("ci", "CI pipeline · GitHub Actions", !run ? "No run yet" : !run.done ? "Queued" : failed ? "Failed: later jobs skipped" : "Passed", "Jobs run in order: test, build, scan, push, promote. If one fails, every job after it is skipped, so nothing new can reach the cluster.", !run ? "absent" : !run.done ? "wait" : failed ? "bad" : "good")) + boundary("ARTIFACTS · what CI produces", frow("artifact", node("registry", "Registry · ghcr.io", s.registry.length ? `${s.registry.length} image${s.registry.length === 1 ? "" : "s"} · newest ${s.registry.at(-1)}` : "No images yet", "The registry keeps every image, tagged with the commit SHA that built it. Old images stay, which is what makes fast rollbacks possible.", s.registry.length ? "good" : "absent"), link("tag written to"), node("config", "Git · deploy/", t ? `newTag: ${t}` : "newTag not set", "The folder Argo CD watches. CI changes one line here, and a rollback is a git revert of that line.", t ? "good" : "absent"))) + boundary("CLUSTER · kept matching git by Argo CD", frow("cluster", node("argo", "Argo CD", argo, "Argo CD runs inside the cluster. It compares git with the cluster and applies the difference. With selfHeal it also undoes changes made by hand.", argo === "Synced" ? "good fx-on" : t ? "wait" : "absent"), link("applies"), node("pods", "Pizza pods", live ? `${live.replicas} running · ${live.tag}` : "Nothing deployed", "The running app. It only changes when Argo CD applies what git says.", s.drift ? "bad" : live ? "good fx-on" : "absent")));
		}
		if (tf) {
			const v = s.settings, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
			const fmt = (k, o) => k === "server.web" ? `${o.size} · ${o.region} · ${o.ip}` : k === "dns.pizza" ? `→ ${o.target}` : "Created";
			const cloud = (id, k, title, detail) => {
				const o = s.real[k], drift = o && s.state[k] && !same(o, s.state[k]), op = s.plan?.find((x) => x.a === k)?.op;
				return node(id, title, !o ? op ? "Not created · plan: " + op : "Not created" : drift ? `${fmt(k, o)} · state says ${s.state[k].size}` : fmt(k, o) + (op ? " · plan: " + op : ""), detail, drift ? "bad" : op ? "wait" : o ? "good" : "absent");
			};
			return frow("plan", node("code", "Your code · main.tf", `${v.size} server · ${v.region} · ${v.dns === "yes" ? "with DNS" : "no DNS"}`, "The .tf files describe what you want to exist. Editing them changes nothing until you plan and apply."), link("plan compares"), node("plan", "Plan", /^Error/.test(s.message) ? "Error: run init first" : s.planSummary || "No plan yet", "A plan is a preview. It compares your code with the state file and the real cloud, then lists what it would add (+), change (~), replace (-/+), or destroy (-).", /^Error/.test(s.message) ? "bad" : s.plan?.length ? "wait" : s.plan ? "good" : "absent")) + boundary("TERRAFORM · on your computer", frow("tf", node("provider", "Provider plugin", s.init ? "Installed by init" : "Not installed", "terraform init downloads providers: plugins that know how to talk to one platform. Without them Terraform cannot plan.", s.init ? "good" : "absent"), link("records in"), node("state", "State file · terraform.tfstate", `${Object.keys(s.state).length} resources recorded`, "State maps each resource in your code to the real object it created. Never edit it by hand, and keep it private: it can contain secrets.", Object.keys(s.state).length ? "good" : "absent"))) + boundary("PRETEND CLOUD · real resources", row(cloud("bucket", "bucket.menu", "Bucket · pizza-menu", "Stores menu files. It depends on nothing else, so Terraform can create it first."), cloud("server", "server.web", "Server · web", "Runs the app. Its size can change in place; a new region needs a new server, so Terraform replaces it."), cloud("dns", "dns.pizza", "DNS · pizza.example.com", "Points the name at the server address. It depends on the server, so it is created after it and updated when the address changes.")));
		}
	}
	function render(ctx) {
		persist(ctx);
		const s = ctx.sim.snapshot(), q = (sel) => ctx.page.querySelector(sel);
		const focusId = document.activeElement?.closest("[data-inspect]")?.dataset.inspect;
		q(".ex-diagram").innerHTML = diagram(ctx, s);
		if (!ctx.nodes[ctx.selected]) {
			ctx.selected = Object.keys(ctx.nodes)[0];
			q(".ex-diagram").innerHTML = diagram(ctx, s);
		}
		const n = ctx.nodes[ctx.selected], acts = LIST.filter((c) => c[0].split(" ").includes(ctx.selected));
		q(".ex-inspector").innerHTML = `<div class="ex-label">About this box</div><h3><span aria-hidden="true">${n.icon}</span> ${n.title}</h3><strong>${esc(String(n.state))}</strong><p>${n.detail}</p>${acts.length ? `<div class="ex-label">Try it on this box</div><div class="lab-acts">${acts.map((c) => `<button type="button" data-cmd="${attr(c[1])}" title="${attr(c[1])}"><code>${esc(c[1])}</code></button>`).join("")}</div>` : ""}`;
		{
			const hits = Object.keys(ctx.fx.hits), target = ctx.fx.work || hits[hits.length - 1];
			if (target) q(`[data-inspect="${target}"]`)?.scrollIntoView({
				block: "nearest",
				inline: "nearest"
			});
		}
		if (focusId && !ctx.page.contains(document.activeElement)) q(`[data-inspect="${focusId}"]`)?.focus();
	}
	const flush = () => {
		if (ctx.saveT) saveNow(ctx);
	};
	addEventListener("pagehide", flush);
	render(ctx);
	return {
		stop() {
			removeEventListener("pagehide", flush);
			flush();
			stopTimers(ctx);
			ctx.sim.stop();
		},
		setValue(v) {
			input.value = v;
		},
		focus() {
			input.focus();
		},
		reset() {
			resetCtx();
			render(ctx);
		}
	};
}
//#endregion
//#region src/academy/dojo/ExplorerPlayground.jsx
var SUBJECT = {
	terraform: ["terraform", "Terraform"],
	cicd: ["gitops", "CI/CD"],
	"helm-3": ["helm", "Helm 3"],
	"helm-4": ["helm4", "Helm 4"]
};
function ExplorerPlayground({ course, onCommand, apiRef }) {
	const host = useRef(null);
	const onCmd = useRef(onCommand);
	useEffect(() => {
		onCmd.current = onCommand;
	}, [onCommand]);
	useEffect(() => {
		const el = host.current;
		const [subject, name] = SUBJECT[course] || [course, course];
		const api = Explorer(el, subject, {
			mode: "dojo",
			name,
			storageKey: simKey(course),
			onCommand: (e) => onCmd.current?.(e)
		});
		apiRef.current = {
			setValue: api.setValue,
			focus: api.focus,
			reset: api.reset
		};
		return () => {
			api.stop();
			apiRef.current = null;
			el.innerHTML = "";
		};
	}, [course, apiRef]);
	return /* @__PURE__ */ jsx("div", {
		className: "ac-product dj-ex",
		ref: host
	});
}
//#endregion
export { ExplorerPlayground as default };
