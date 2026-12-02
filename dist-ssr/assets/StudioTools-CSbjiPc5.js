import { n as markDone } from "./progress-BCv2lbWf.js";
import { O as require_dist, b as courseBySlug, f as NotFound, m as SITE, p as usePageMeta } from "../entry-server.js";
import { n as TOOLS, r as useStudio } from "./Academy-dRZMEX3n.js";
import { useEffect, useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/academy/studio/StudioTools.jsx
var import_dist = require_dist();
var NAMES = {
	...Object.fromEntries(TOOLS),
	project: "Project board"
};
var ABOUT = {
	glossary: "Every term in plain words, with deep dives: the formula, an animated figure, a worked example and a live lab.",
	review: "Questions you answered in lessons come back here for spaced review, right before you would forget them.",
	cheatsheet: "The key points and commands from every lesson on one page.",
	certificate: "Your certificate of completion, once every lesson is done.",
	project: "The capstone app, growing one build step at a time."
};
function Tool({ c, tool }) {
	const { hash } = (0, import_dist.useLocation)();
	const navigate = (0, import_dist.useNavigate)();
	const host = useRef(null);
	const studio = useStudio(c.slug);
	const path = `/academy/${c.slug}/${tool}`;
	usePageMeta({
		path,
		type: "website",
		title: `${NAMES[tool]} · ${c.title} · ${SITE.name} Academy`,
		description: ABOUT[tool],
		noindex: tool === "review" || tool === "certificate"
	});
	useEffect(() => {
		window.scrollTo(0, 0);
	}, [tool]);
	useEffect(() => {
		if (studio) return studio.show(host.current, studio.toolHash(tool, hash), {
			nav: navigate,
			done: markDone
		});
	}, [
		studio,
		tool,
		hash,
		navigate
	]);
	return /* @__PURE__ */ jsx("div", {
		className: "wrap ac-studio-tool",
		children: /* @__PURE__ */ jsxs("div", {
			className: "ac-studio-host",
			ref: host,
			children: [/* @__PURE__ */ jsx("h1", { children: NAMES[tool] }), /* @__PURE__ */ jsx("p", { children: ABOUT[tool] })]
		})
	});
}
function StudioTools({ tool }) {
	const c = courseBySlug((0, import_dist.useParams)().course);
	if (c?.engine !== "studio" || !NAMES[tool]) return /* @__PURE__ */ jsx(NotFound, {});
	return /* @__PURE__ */ jsx(Tool, {
		c,
		tool
	}, c.slug + tool);
}
//#endregion
export { StudioTools as default };
