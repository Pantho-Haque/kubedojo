import { r as __exportAll } from "./rolldown-runtime-D54tKNsQ.js";
import { A as courseBySlug, D as useProgress, I as lazySync, L as require_dist, d as academyMeta, f as NotFound, g as Footer, k as tracks, p as usePageMeta, v as TopBar, x as markDone } from "../entry-server.js";
import { Suspense, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/academy/studio/useStudio.js
var import_dist = require_dist();
var courses = /* #__PURE__ */ Object.assign({
	"../generated/studio/ai-engineering.js": () => import("./ai-engineering-C4u_optP.js"),
	"../generated/studio/ml-foundations.js": () => import("./ml-foundations-7Ez3zjK5.js")
});
function useStudio(slug) {
	const [api, setApi] = useState(null);
	useEffect(() => {
		let alive = true;
		const load = courses[`../generated/studio/${slug}.js`];
		if (!load) return;
		Promise.all([load(), import("./engine-M8lChlMJ.js")]).then(([c, e]) => {
			if (alive) setApi(e.studio(c.default, slug));
		});
		return () => {
			alive = false;
		};
	}, [slug]);
	return api;
}
var TOOLS = [
	["glossary", "Glossary"],
	["review", "Review"],
	["cheatsheet", "Cheat sheet"],
	["certificate", "Certificate"]
];
//#endregion
//#region src/academy/studio/StudioPanel.jsx
function StudioPanel({ course }) {
	const host = useRef(null);
	const navigate = (0, import_dist.useNavigate)();
	const studio = useStudio(course.slug);
	useEffect(() => {
		if (studio) return studio.show(host.current, "#/panel", {
			nav: navigate,
			done: markDone
		});
	}, [studio, navigate]);
	return /* @__PURE__ */ jsx("div", {
		className: "ac-studio-host ac-studio-panel",
		ref: host
	});
}
//#endregion
//#region src/academy/Course.jsx
var GUIDES = [
	"kubernetes",
	"docker",
	"helm-2"
];
function Side({ c }) {
	const t = tracks.find((x) => x.id === c.category);
	const play = c.simulate && c.engine !== "dojo" ? `/academy/${c.slug}/simulate` : c.engine === "go" ? t.playgrounds[0].href : null;
	const more = c.engine === "go" ? [
		...t.playgrounds.slice(1),
		...t.practice,
		...t.reference
	] : GUIDES.includes(c.slug) ? t.reference : [];
	const helm = /^helm-[234]$/.test(c.slug);
	if (!play && !more.length && !helm) return null;
	return /* @__PURE__ */ jsxs("aside", {
		className: "ac-side",
		children: [
			play && /* @__PURE__ */ jsxs("div", {
				className: "ac-side-card",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "ac-label",
						children: "Playground · optional"
					}),
					/* @__PURE__ */ jsx("p", { children: c.engine === "go" ? "Write your own Go and watch the stack, heap and goroutines move." : `Experiment with ${c.title} in a simulator you can safely break.` }),
					/* @__PURE__ */ jsx(import_dist.Link, {
						className: "btn btn-sm",
						to: play,
						children: "Open the playground"
					})
				]
			}),
			helm && /* @__PURE__ */ jsxs("div", {
				className: "ac-side-card",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "ac-label",
						children: "Which Helm?"
					}),
					/* @__PURE__ */ jsx("p", { children: "Helm 2, 3 and 4 side by side: Tiller, apply method, waiting, renamed flags, plugins and support dates." }),
					/* @__PURE__ */ jsx(import_dist.Link, {
						className: "btn btn-sm",
						to: "/academy/helm-4/compare",
						children: "Compare Helm 2 · 3 · 4"
					})
				]
			}),
			more.length > 0 && /* @__PURE__ */ jsxs("div", {
				className: "ac-side-card",
				children: [/* @__PURE__ */ jsx("p", {
					className: "ac-label",
					children: c.engine === "go" ? "More practice" : "Read more"
				}), /* @__PURE__ */ jsx("ul", { children: more.map((x) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(import_dist.Link, {
					to: x.href,
					children: x.title
				}) }, x.href)) })]
			})
		]
	});
}
function Course() {
	const { course } = (0, import_dist.useParams)();
	const c = courseBySlug(course);
	const p = useProgress();
	usePageMeta(academyMeta("/academy/" + course));
	useEffect(() => {
		window.scrollTo(0, 0);
	}, [course]);
	if (!c) return /* @__PURE__ */ jsx(NotFound, {});
	const done = c.lessons.filter((l) => p.done[l.id]).length;
	const next = c.lessons.find((l) => !p.done[l.id]) || c.lessons[0];
	return /* @__PURE__ */ jsxs("div", {
		className: "wrap ac-course-page",
		"data-cat": c.category,
		children: [/* @__PURE__ */ jsxs("header", {
			className: "ac-hero",
			children: [
				/* @__PURE__ */ jsx("h1", { children: c.title }),
				/* @__PURE__ */ jsxs("p", {
					className: "lede",
					children: [
						c.subtitle,
						". ",
						c.description
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "ac-progress-line",
					children: [/* @__PURE__ */ jsx("span", {
						className: "ac-bar",
						"aria-hidden": "true",
						children: /* @__PURE__ */ jsx("i", { style: { width: `${100 * done / c.lessons.length}%` } })
					}), /* @__PURE__ */ jsxs("span", { children: [
						done,
						" of ",
						c.lessons.length,
						" lessons done"
					] })]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "ac-actions",
					children: /* @__PURE__ */ jsxs(import_dist.Link, {
						className: "btn btn-primary",
						to: `/academy/${c.slug}/${next.slug}`,
						children: [
							done ? "Continue" : "Start",
							": ",
							next.title,
							" →"
						]
					})
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			className: "ac-topic",
			children: [/* @__PURE__ */ jsxs("div", { children: [c.engine === "studio" && /* @__PURE__ */ jsx(StudioPanel, { course: c }), /* @__PURE__ */ jsx("ol", {
				className: "ac-stages",
				children: c.stages.map((st, si) => {
					const ls = c.lessons.filter((l) => l.stage === si), k = ls.filter((l) => p.done[l.id]).length;
					return /* @__PURE__ */ jsxs("li", {
						className: "ac-stage",
						children: [/* @__PURE__ */ jsxs("h2", { children: [
							/* @__PURE__ */ jsxs("span", {
								className: "ac-label",
								children: ["Stage ", String(si + 1).padStart(2, "0")]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "ac-stage-t",
								children: st
							}),
							/* @__PURE__ */ jsx("span", {
								className: "ac-stage-n",
								children: k ? `${k} of ${ls.length} done` : `${ls.length} lesson${ls.length === 1 ? "" : "s"}`
							})
						] }), /* @__PURE__ */ jsx("ol", {
							className: "ac-lessons",
							children: ls.map((l) => /* @__PURE__ */ jsx("li", {
								className: p.done[l.id] ? "done" : "",
								children: /* @__PURE__ */ jsxs(import_dist.Link, {
									to: `/academy/${c.slug}/${l.slug}`,
									children: [
										/* @__PURE__ */ jsx("span", {
											className: "ac-num",
											"aria-hidden": "true",
											children: String(c.lessons.indexOf(l) + 1).padStart(2, "0")
										}),
										/* @__PURE__ */ jsx("span", {
											className: "ac-tick",
											"aria-hidden": "true",
											children: p.done[l.id] ? "✓" : ""
										}),
										/* @__PURE__ */ jsx("span", {
											className: "ac-emoji",
											"aria-hidden": "true",
											children: l.emoji
										}),
										/* @__PURE__ */ jsxs("span", {
											className: "ac-ltitle",
											children: [l.title, p.done[l.id] ? /* @__PURE__ */ jsx("span", {
												className: "sr-only",
												children: " (done)"
											}) : null]
										}),
										/* @__PURE__ */ jsxs("span", {
											className: "ac-ltags",
											children: [
												l.practice ? /* @__PURE__ */ jsx("i", { children: "practice" }) : null,
												l.quiz ? /* @__PURE__ */ jsxs("i", { children: [
													l.quiz,
													" question",
													l.quiz === 1 ? "" : "s"
												] }) : null,
												l.tries || l.tasks ? /* @__PURE__ */ jsx("i", { children: "try it" }) : null
											]
										})
									]
								})
							}, l.slug))
						})]
					}, st);
				})
			})] }), /* @__PURE__ */ jsx(Side, { c })]
		})]
	});
}
//#endregion
//#region src/academy/Academy.jsx
var Academy_exports = /* @__PURE__ */ __exportAll({
	STUDIO_TOOLS: () => STUDIO_TOOLS,
	default: () => Academy,
	preloadAll: () => preloadAll,
	preloadRoute: () => preloadRoute
});
var [Lesson, loadLesson] = lazySync(() => import("./Lesson-B_DHXBeX.js"));
var [Simulate, loadSimulate] = lazySync(() => import("./Simulate-DUxzRibR.js"));
var [StudioTools, loadStudioTools] = lazySync(() => import("./StudioTools-Bv5Bc8Lw.js"));
function preloadRoute(path) {
	const m = /^\/academy(?:\/([\w-]+))?(?:\/([\w-]+))?\/?$/.exec(path) || [];
	return m[1] === "progress" ? Promise.resolve() : m[2] === "simulate" ? loadSimulate() : STUDIO_TOOLS.includes(m[2]) ? loadStudioTools() : m[2] ? loadLesson() : Promise.resolve();
}
var preloadAll = () => Promise.all([
	loadLesson(),
	loadSimulate(),
	loadStudioTools()
]);
var STUDIO_TOOLS = [
	"glossary",
	"review",
	"cheatsheet",
	"certificate",
	"project"
];
function AcademyLayout() {
	const [, c, rest] = /^\/academy\/([\w-]+)\/([\w-]+)/.exec((0, import_dist.useLocation)().pathname) || [];
	const full = rest === "simulate" || ["go", "dojo"].includes(courseBySlug(c)?.engine) && !STUDIO_TOOLS.includes(rest);
	return /* @__PURE__ */ jsxs("div", {
		className: "site academy" + (full ? " ac-full" : ""),
		children: [
			/* @__PURE__ */ jsx("a", {
				className: "skip-link",
				href: "#main",
				children: "Skip to content"
			}),
			/* @__PURE__ */ jsx(TopBar, {}),
			/* @__PURE__ */ jsx("main", {
				id: "main",
				tabIndex: -1,
				children: /* @__PURE__ */ jsx(Suspense, {
					fallback: /* @__PURE__ */ jsx("div", {
						className: "wrap boot",
						role: "status",
						children: "Loading…"
					}),
					children: /* @__PURE__ */ jsx(import_dist.Outlet, {})
				})
			}),
			!full && /* @__PURE__ */ jsx(Footer, {})
		]
	});
}
function Academy() {
	return /* @__PURE__ */ jsx(import_dist.Routes, { children: /* @__PURE__ */ jsxs(import_dist.Route, {
		element: /* @__PURE__ */ jsx(AcademyLayout, {}),
		children: [
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "progress",
				element: /* @__PURE__ */ jsx(import_dist.Navigate, {
					to: "/profile",
					replace: true
				})
			}),
			" ",
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: ":course",
				element: /* @__PURE__ */ jsx(Course, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: ":course/simulate",
				element: /* @__PURE__ */ jsx(Simulate, {})
			}),
			STUDIO_TOOLS.map((t) => /* @__PURE__ */ jsx(import_dist.Route, {
				path: `:course/${t}`,
				element: /* @__PURE__ */ jsx(StudioTools, { tool: t })
			}, t)),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: ":course/:lesson",
				element: /* @__PURE__ */ jsx(Lesson, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "*",
				element: /* @__PURE__ */ jsx(NotFound, {})
			})
		]
	}) });
}
//#endregion
export { STUDIO_TOOLS, Academy as default, TOOLS as n, preloadAll, preloadRoute, useStudio as r, Academy_exports as t };
