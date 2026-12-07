import { A as courseBySlug, D as useProgress, L as require_dist, M as lessonHref, T as simKey, d as academyMeta, f as NotFound, p as usePageMeta } from "../entry-server.js";
import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/academy/Simulate.jsx
var import_dist = require_dist();
function K8sSimulate() {
	const host = useRef(null);
	const api = useRef(null);
	const [restored, setRestored] = useState(null);
	useEffect(() => {
		let alive = true;
		import("./k8slab-DM4qsWcZ.js").then(({ mountK8sLab }) => {
			if (!alive) return;
			api.current = mountK8sLab(host.current, { storageKey: simKey("kubernetes") + ".lab" });
			if (api.current.restored) setRestored(api.current.savedAt);
		});
		return () => {
			alive = false;
			api.current?.stop();
			api.current = null;
		};
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		className: "ac-product ac-k8s",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "ac-k8s-bar",
			children: [
				/* @__PURE__ */ jsx("b", { children: "Kubernetes Simulate" }),
				/* @__PURE__ */ jsx("span", {
					role: "status",
					children: restored ? `Restored your session from ${new Date(restored).toLocaleString([], {
						dateStyle: "medium",
						timeStyle: "short"
					})}.` : "Its own cluster: separate from the lessons and from the playground."
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => {
						api.current?.reset();
						setRestored(null);
					},
					children: "↺ Start over"
				}),
				/* @__PURE__ */ jsx(import_dist.Link, {
					to: "/app?from=/academy/kubernetes/simulate",
					title: "kind, k3d, docker, kubectl and Helm 2 in a free-play terminal",
					children: "Free cluster playground →"
				})
			]
		}), /* @__PURE__ */ jsx("div", {
			className: "ac-k8s-lab",
			ref: host
		})]
	});
}
function Simulate() {
	const { course: slug } = (0, import_dist.useParams)();
	const course = courseBySlug(slug);
	const p = useProgress();
	usePageMeta(academyMeta(`/academy/${slug}/simulate`));
	if (!course) return /* @__PURE__ */ jsx(NotFound, {});
	if (course.engine === "dojo") {
		const next = course.lessons.find((l) => !p.done[l.id]) || course.lessons[0];
		return /* @__PURE__ */ jsx(import_dist.Navigate, {
			to: lessonHref(course.slug, next.slug) + "#s1",
			replace: true
		});
	}
	return course.simulate === "k8s" ? /* @__PURE__ */ jsx(K8sSimulate, {}) : /* @__PURE__ */ jsx(NotFound, {});
}
//#endregion
export { Simulate as default };
