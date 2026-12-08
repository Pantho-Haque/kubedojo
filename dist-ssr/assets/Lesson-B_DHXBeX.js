import { A as courseBySlug, C as setStep, D as useProgress, E as tryKey, L as require_dist, M as lessonHref, N as useCourseLessons, O as winChallenge, S as setLast, b as getProgress, d as academyMeta, f as NotFound, j as lessonById, p as usePageMeta, w as setTask, x as markDone, y as answer } from "../entry-server.js";
import { n as TOOLS, r as useStudio } from "./Academy-CSQRQWD4.js";
import { t as fitZoom } from "./fit-DZeddI4d.js";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { event } from "@pantho075/trackima";
//#region src/academy/CourseNav.jsx
var import_dist = require_dist();
function CourseNav({ course, slug, done, unit = "Stage", children }) {
	const ref = useRef(null);
	const cur = course.lessons.find((l) => l.slug === slug);
	const total = course.lessons.filter((l) => done[l.id]).length;
	useEffect(() => {
		const box = ref.current?.closest(".post-side"), el = ref.current?.querySelector("[aria-current]");
		if (box && el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 3;
	}, [slug]);
	return /* @__PURE__ */ jsxs("nav", {
		ref,
		className: "cnav",
		"aria-label": `The ${course.title} course`,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "cnav-head",
				children: [
					/* @__PURE__ */ jsx(import_dist.Link, {
						to: `/academy/${course.slug}`,
						className: "cnav-title",
						children: course.title
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "cnav-count",
						children: [
							total,
							" / ",
							course.lessons.length,
							" done"
						]
					}),
					/* @__PURE__ */ jsx("span", {
						className: "cnav-bar",
						"aria-hidden": "true",
						children: /* @__PURE__ */ jsx("i", { style: { width: `${100 * total / course.lessons.length}%` } })
					})
				]
			}),
			course.stages.map((st, si) => {
				const ls = course.lessons.filter((l) => l.stage === si), k = ls.filter((l) => done[l.id]).length;
				return /* @__PURE__ */ jsxs("details", {
					className: "cnav-stage",
					open: si === cur?.stage,
					children: [/* @__PURE__ */ jsxs("summary", { children: [/* @__PURE__ */ jsxs("span", {
						className: "cnav-st",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "cnav-unit",
							children: [
								unit,
								" ",
								si + 1
							]
						}), st]
					}), /* @__PURE__ */ jsxs("span", {
						className: "cnav-k",
						children: [
							k,
							"/",
							ls.length
						]
					})] }), /* @__PURE__ */ jsx("ol", { children: ls.map((l) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(import_dist.Link, {
						to: lessonHref(course.slug, l.slug),
						className: done[l.id] ? "done" : void 0,
						"aria-current": l.slug === slug ? "page" : void 0,
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "cnav-dot",
								"aria-hidden": "true"
							}),
							l.title,
							done[l.id] ? /* @__PURE__ */ jsx("span", {
								className: "sr-only",
								children: " (done)"
							}) : null
						]
					}) }, l.slug)) })]
				}, st);
			}),
			children && /* @__PURE__ */ jsx("div", {
				className: "cnav-foot",
				children
			})
		]
	});
}
//#endregion
//#region src/academy/studio/StudioLesson.jsx
function StudioLesson({ course, slug }) {
	const lesson = useCourseLessons(course.slug)?.lessons[slug];
	const meta = course.lessons.find((l) => l.slug === slug);
	const i = course.lessons.indexOf(meta);
	const p = useProgress();
	const navigate = (0, import_dist.useNavigate)();
	const { hash } = (0, import_dist.useLocation)();
	const host = useRef(null);
	const studio = useStudio(course.slug);
	usePageMeta(academyMeta(`/academy/${course.slug}/${slug}`));
	useEffect(() => {
		setLast({
			course: course.slug,
			slug,
			href: lessonHref(course.slug, slug),
			title: meta.title,
			courseTitle: course.title,
			n: i + 1,
			total: course.lessons.length
		});
		window.scrollTo(0, 0);
	}, [course, slug]);
	useEffect(() => {
		if (!studio) return;
		const route = studio.lessonHash(meta.id, hash);
		if (!hash) {
			navigate(studio.url(route), { replace: true });
			return;
		}
		return studio.show(host.current, route, {
			nav: navigate,
			done: markDone
		});
	}, [
		studio,
		hash,
		meta.id,
		navigate
	]);
	const prev = course.lessons[i - 1], next = course.lessons[i + 1];
	return /* @__PURE__ */ jsxs("div", {
		className: "wrap post-layout ac-lesson ac-studio",
		children: [/* @__PURE__ */ jsxs("article", {
			className: "post",
			children: [
				/* @__PURE__ */ jsxs("p", {
					className: "crumbs",
					children: [
						"Module ",
						meta.stage + 1,
						" · lesson ",
						i + 1,
						" of ",
						course.lessons.length
					]
				}),
				/* @__PURE__ */ jsxs("header", {
					className: "post-head",
					children: [/* @__PURE__ */ jsx("h1", { children: meta.title }), /* @__PURE__ */ jsxs("p", {
						className: "post-meta",
						children: [/* @__PURE__ */ jsx("span", { children: course.stages[meta.stage] }), p.done[meta.id] ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ jsx("span", {
							className: "ac-done",
							children: "✓ Done"
						})] }) : null]
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "ac-studio-host",
					ref: host,
					children: /* @__PURE__ */ jsx("div", {
						className: "prose ac-prose",
						dangerouslySetInnerHTML: { __html: lesson?.html || "" }
					})
				}),
				/* @__PURE__ */ jsxs("nav", {
					className: "pager",
					"aria-label": "Previous and next lesson",
					children: [prev ? /* @__PURE__ */ jsxs(import_dist.Link, {
						className: "prev",
						to: lessonHref(course.slug, prev.slug),
						children: [/* @__PURE__ */ jsx("span", { children: "Previous" }), prev.title]
					}) : /* @__PURE__ */ jsx("span", {}), next ? /* @__PURE__ */ jsxs(import_dist.Link, {
						className: "next",
						to: lessonHref(course.slug, next.slug),
						children: [/* @__PURE__ */ jsx("span", { children: "Next" }), next.title]
					}) : /* @__PURE__ */ jsxs(import_dist.Link, {
						className: "next",
						to: `/academy/${course.slug}`,
						children: [
							/* @__PURE__ */ jsx("span", { children: "Finished" }),
							"Back to the ",
							course.title,
							" course"
						]
					})]
				})
			]
		}), /* @__PURE__ */ jsx("aside", {
			className: "post-side",
			children: /* @__PURE__ */ jsx(CourseNav, {
				course,
				slug,
				done: p.done,
				unit: "Module",
				children: TOOLS.map(([t, label]) => /* @__PURE__ */ jsx(import_dist.Link, {
					to: `/academy/${course.slug}/${t}`,
					children: label
				}, t))
			})
		})]
	});
}
//#endregion
//#region src/academy/Quiz.jsx
function Quiz({ lesson, picked, only }) {
	if (!lesson.quiz.length) return null;
	const list = lesson.quiz.map((q, qi) => [q, qi]).filter(([, qi]) => only == null || qi === only).map(([q, qi]) => {
		const got = picked?.[qi];
		const right = got === q.answer;
		return /* @__PURE__ */ jsxs("div", {
			className: "ac-q" + (right ? " ok" : ""),
			children: [
				/* @__PURE__ */ jsx("p", { dangerouslySetInnerHTML: { __html: q.q } }),
				/* @__PURE__ */ jsx("div", {
					className: "ac-opts",
					role: "group",
					"aria-label": `Question ${qi + 1}`,
					children: q.options.map((o, oi) => /* @__PURE__ */ jsx("button", {
						type: "button",
						className: got === oi ? oi === q.answer ? "right" : "wrong" : "",
						"aria-pressed": got === oi,
						onClick: () => {
							event("quiz_answer", {
								lesson: lesson.id,
								q: qi + 1,
								correct: oi === q.answer
							});
							answer(lesson.id, qi, oi);
						},
						dangerouslySetInnerHTML: { __html: o }
					}, oi))
				}),
				/* @__PURE__ */ jsx("p", {
					className: "ac-why",
					"aria-live": "polite",
					children: got == null ? "" : right ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "Right." }),
						" ",
						/* @__PURE__ */ jsx("span", { dangerouslySetInnerHTML: { __html: q.why } })
					] }) : q.whyNot?.[got] ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "Not quite." }),
						" ",
						/* @__PURE__ */ jsx("span", { dangerouslySetInnerHTML: { __html: q.whyNot[got] } })
					] }) : "Not quite. Try another answer."
				})
			]
		}, qi);
	});
	if (only != null) return list;
	return /* @__PURE__ */ jsxs("section", {
		className: "ac-quiz",
		id: "quiz",
		"aria-labelledby": "quiz-h",
		children: [/* @__PURE__ */ jsx("h2", {
			id: "quiz-h",
			children: "Check yourself"
		}), list]
	});
}
//#endregion
//#region src/academy/dojo/checks.js
var matches = (check, e) => (check.ran == null || new RegExp(check.ran).test(e.line)) && (check.ok == null || e.ok === check.ok) && (check.out == null || new RegExp(check.out).test(e.out));
var tickNext = (tasks, done, e) => {
	const j = tasks.findIndex((_, k) => !done(k));
	return j >= 0 && matches(tasks[j].check, e) ? j : -1;
};
//#endregion
//#region src/academy/dojo/DojoLesson.jsx
var AppPlayground = lazy(() => import("./AppPlayground-CxCb4HG_.js"));
var ExplorerPlayground = lazy(() => import("./ExplorerPlayground-BjRsooNn.js"));
var LinuxPlayground = lazy(() => import("./LinuxPlayground-islg7SaX.js"));
var SPLIT = "kd.dojo.split.v1";
var [MIN, MAX] = [25, 70];
var KICKER = {
	scene: "Watch it happen",
	idea: "The idea",
	turn: "Your turn · in the terminal",
	check: "Quick check",
	recap: "Recap"
};
var code = (s) => s.split("`").map((t, i) => i % 2 ? /* @__PURE__ */ jsx("code", { children: t }, i) : t);
function DojoLesson({ course, slug }) {
	const lesson = useCourseLessons(course.slug)?.lessons[slug];
	const i = course.lessons.findIndex((l) => l.slug === slug);
	const p = useProgress();
	const navigate = (0, import_dist.useNavigate)();
	const { hash } = (0, import_dist.useLocation)();
	const [mounted, setMounted] = useState(false);
	const [pane, setPane] = useState("lesson");
	const [left, setLeft] = useState(44);
	const [sure, setSure] = useState(false);
	const api = useRef(null);
	const nav = useRef(null);
	const root = useRef(null);
	const body = useRef(null);
	const scroll = useRef(null);
	const right = useRef(null);
	usePageMeta(academyMeta(`/academy/${course.slug}/${slug}`));
	const tasks = lesson?.tasks || [], quiz = lesson?.quiz || [];
	const dataKeys = lesson ? [...lesson.html.matchAll(/data-task="([^"]+)"/g)].map((m) => m[1]) : [];
	const steps = !lesson ? [] : lesson.cards || [
		{ k: "idea" },
		...tasks.length ? [{ k: "turn" }] : [],
		...quiz.map((_, qi) => ({
			k: "check",
			qi
		})),
		...lesson.recap || tasks.length ? [{ k: "recap" }] : []
	];
	const at = (() => {
		const m = /^#s(\d+)$/.exec(hash);
		return m ? +m[1] - 1 : steps.findIndex((s) => s.k === (hash === "#quiz" ? "check" : hash === "#practice" ? "turn" : ""));
	})();
	const step = !mounted ? 0 : Math.max(0, Math.min(steps.length - 1, at >= 0 ? at : p.step?.[lesson?.id] ?? 0));
	const tick = (j) => !!p.tasks[lesson.id + ":t" + j];
	useEffect(() => {
		setMounted(true);
		try {
			const v = Number(localStorage.getItem(SPLIT));
			if (v >= MIN && v <= MAX) setLeft(v);
		} catch {}
	}, []);
	useEffect(() => {
		if (lesson) setLast({
			course: course.slug,
			slug,
			href: lessonHref(course.slug, slug),
			title: lesson.title,
			courseTitle: course.title,
			n: i + 1,
			total: course.lessons.length
		});
	}, [
		course,
		slug,
		lesson
	]);
	useEffect(() => {
		setSure(false);
		setPane("lesson");
		scroll.current?.scrollTo(0, 0);
	}, [slug]);
	useEffect(() => {
		if (!lesson || p.done[lesson.id]) return;
		const q = lesson.quiz.every((x, qi) => p.quiz[lesson.id]?.[qi] === x.answer), t = (lesson.tasks || []).every((_, j) => p.tasks[lesson.id + ":t" + j]);
		if (lesson.quiz.length || lesson.tasks?.length ? q && t : dataKeys.length && dataKeys.every((k) => p.tasks[lesson.id + ":" + k])) markDone(lesson.id);
	}, [p, lesson]);
	useEffect(() => {
		const el = body.current;
		if (!el) return;
		el.querySelectorAll("[data-task]").forEach((x) => {
			x.checked = !!p.tasks[lesson.id + ":" + x.dataset.task];
		});
		el.querySelectorAll(".cmd pre").forEach((pre) => {
			if (pre.dataset.lines) return;
			pre.dataset.lines = "1";
			const lines = pre.textContent.split("\n");
			pre.textContent = "";
			lines.forEach((l, k) => {
				if (k) pre.append("\n");
				if (!l.trim()) {
					pre.append(l);
					return;
				}
				const s = document.createElement("span");
				s.className = "dj-l";
				s.tabIndex = 0;
				s.setAttribute("role", "button");
				s.title = "Put this line on the terminal prompt";
				s.textContent = l;
				pre.append(s);
			});
		});
	}, [
		p.tasks,
		lesson,
		step
	]);
	const onCommand = useCallback((e) => {
		if (!lesson?.tasks) return;
		if (e.ticks) {
			e.ticks.forEach((j) => {
				if (!getProgress().tasks[lesson.id + ":t" + j]) setTask(lesson.id, "t" + j, true);
			});
			return;
		}
		const j = tickNext(lesson.tasks, (k) => !!getProgress().tasks[lesson.id + ":t" + k], e);
		if (j >= 0) setTask(lesson.id, "t" + j, true);
	}, [lesson]);
	useEffect(() => {
		if (!mounted) return;
		const fits = /* @__PURE__ */ new Map();
		const scan = () => right.current?.querySelectorAll(".ex-diagram, .ex-inspector, #vizbody, .vbody").forEach((el) => {
			if (!fits.has(el)) fits.set(el, fitZoom(el));
		});
		const mo = new MutationObserver(scan);
		mo.observe(right.current, {
			childList: true,
			subtree: true
		});
		scan();
		return () => {
			mo.disconnect();
			fits.forEach((f) => f.destroy());
		};
	}, [mounted]);
	const put = (text) => {
		api.current?.setValue(text);
		setPane("term");
		setTimeout(() => api.current?.focus(), 0);
	};
	const go = (n) => {
		const k = Math.max(0, Math.min(steps.length - 1, n));
		setStep(lesson.id, k);
		navigate({ hash: "#s" + (k + 1) }, { replace: true });
	};
	const setSplit = (v) => {
		const n = Math.max(MIN, Math.min(MAX, Math.round(v)));
		setLeft(n);
		try {
			localStorage.setItem(SPLIT, String(n));
		} catch {}
	};
	const reset = () => {
		if (!sure) {
			setSure(true);
			setTimeout(() => setSure(false), 3e3);
		} else {
			setSure(false);
			event("dojo_reset", { course: course.slug });
			api.current?.reset();
		}
	};
	const drag = (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		const g = e.currentTarget, box = root.current.getBoundingClientRect();
		g.setPointerCapture(e.pointerId);
		document.body.style.userSelect = "none";
		const move = (ev) => setSplit((ev.clientX - box.left) / box.width * 100);
		const up = () => {
			g.removeEventListener("pointermove", move);
			g.removeEventListener("pointerup", up);
			document.body.style.userSelect = "";
		};
		g.addEventListener("pointermove", move);
		g.addEventListener("pointerup", up);
	};
	const splitKey = (e) => {
		const d = e.shiftKey ? 8 : 2;
		if (e.key === "ArrowLeft") setSplit(left - d);
		else if (e.key === "ArrowRight") setSplit(left + d);
		else if (e.key === "Home") setSplit(MIN);
		else if (e.key === "End") setSplit(MAX);
		else return;
		e.preventDefault();
	};
	if (!lesson) return /* @__PURE__ */ jsx(NotFound, {});
	const prev = course.lessons[i - 1], next = course.lessons[i + 1];
	const cur = steps[step];
	const last = step === steps.length - 1;
	const onNext = () => {
		if (!last) return go(step + 1);
		if (!quiz.length && !tasks.length && !dataKeys.length) markDone(lesson.id);
		navigate(next ? lessonHref(course.slug, next.slug) + "#s1" : `/academy/${course.slug}`);
	};
	const onBack = () => {
		if (step > 0) go(step - 1);
		else if (prev) navigate(lessonHref(course.slug, prev.slug) + "#s999");
	};
	const span = (s) => s.k === "turn" && s.from != null ? [s.from, s.to] : [0, tasks.length];
	const dotDone = (s) => s.k === "turn" ? tasks.slice(...span(s)).every((_, j) => tick(span(s)[0] + j)) : s.k === "check" && p.quiz[lesson.id]?.[s.qi] === quiz[s.qi].answer;
	const doneN = course.lessons.filter((l) => p.done[l.id]).length;
	const [from, to] = span(cur);
	const allTicked = to > from && tasks.slice(from, to).every((_, j) => tick(from + j));
	const onClick = (e) => {
		const t = e.target;
		const line = t.closest(".dj-l");
		if (line) {
			put(line.textContent);
			return;
		}
		const inline = t.closest("code.put");
		if (inline) {
			put(inline.dataset.cmd);
			return;
		}
		const copy = t.closest(".copy");
		if (copy) {
			event("code_copy", { page: lesson.id });
			const text = copy.parentElement.querySelector("pre").textContent;
			const done = () => {
				copy.textContent = "Copied";
				setTimeout(() => {
					copy.textContent = "Copy";
				}, 1500);
			};
			if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done);
			return;
		}
		const ref = t.closest("[data-go]");
		if (ref) {
			const hit = lessonById(ref.dataset.go);
			if (hit) navigate(lessonHref(hit.course.slug, hit.lesson.slug));
			return;
		}
		const a = t.closest("a");
		if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
		const href = a.getAttribute("href") || "";
		if (href.startsWith("/") && !href.startsWith("//")) {
			e.preventDefault();
			navigate(href);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dojo",
		ref: root,
		"data-pane": pane,
		style: { "--dj-left": left + "%" },
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "dj-bar",
				children: [
					/* @__PURE__ */ jsxs("p", {
						className: "dj-crumb",
						children: [
							/* @__PURE__ */ jsx(import_dist.Link, {
								to: `/academy/${course.slug}`,
								children: course.title
							}),
							/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								children: " ▸ "
							}),
							/* @__PURE__ */ jsx("b", { children: lesson.title }),
							p.done[lesson.id] ? /* @__PURE__ */ jsx("span", {
								className: "ac-done",
								children: " ✓ Done"
							}) : null
						]
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "dj-prog",
						children: [/* @__PURE__ */ jsx("span", {
							className: "cnav-bar",
							"aria-hidden": "true",
							children: /* @__PURE__ */ jsx("i", { style: { width: `${100 * doneN / course.lessons.length}%` } })
						}), /* @__PURE__ */ jsxs("span", {
							className: "cnav-count",
							children: [
								doneN,
								" / ",
								course.lessons.length
							]
						})]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dj-btn",
						onClick: () => nav.current.showModal(),
						children: "☰ Lessons"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dj-btn",
						onClick: reset,
						title: "Start the playground over. Your progress stays.",
						children: sure ? "Click again to reset" : "↺ Reset"
					})
				]
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "dj-left",
				"aria-label": "Lesson",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dj-scroll",
					ref: scroll,
					children: [
						/* @__PURE__ */ jsxs("p", {
							className: "ac-label",
							children: [
								"Stage ",
								lesson.stage + 1,
								" · ",
								course.stages[lesson.stage]
							]
						}),
						/* @__PURE__ */ jsxs("h1", { children: [/* @__PURE__ */ jsxs("span", {
							"aria-hidden": "true",
							children: [lesson.emoji, " "]
						}), lesson.title] }),
						/* @__PURE__ */ jsx("div", {
							className: "dj-dots",
							role: "group",
							"aria-label": "Steps",
							children: steps.map((s, k) => /* @__PURE__ */ jsx("button", {
								type: "button",
								"aria-current": k === step ? "step" : void 0,
								"aria-label": `${k + 1}: ${KICKER[s.k]}${dotDone(s) ? " (done)" : ""}`,
								className: dotDone(s) ? "done" : "",
								onClick: () => go(k)
							}, k))
						}),
						/* @__PURE__ */ jsxs("article", {
							className: "dj-card",
							"aria-label": KICKER[cur.k],
							onClick: cur.k === "idea" ? void 0 : onClick,
							children: [
								/* @__PURE__ */ jsx("p", {
									className: "ac-label",
									children: KICKER[cur.k]
								}),
								cur.k === "idea" && /* @__PURE__ */ jsx("div", {
									className: "prose ac-prose",
									ref: body,
									onClick,
									onKeyDown: (e) => {
										if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("dj-l")) {
											e.preventDefault();
											put(e.target.textContent);
										}
									},
									onChange: (e) => {
										const k = e.target.dataset?.task;
										if (k) setTask(lesson.id, k, e.target.checked);
									},
									dangerouslySetInnerHTML: { __html: cur.html ?? lesson.html }
								}),
								cur.k === "scene" && /* @__PURE__ */ jsx(SceneCard, { card: cur }, lesson.id + step),
								cur.k === "turn" && /* @__PURE__ */ jsxs(Fragment$1, { children: [
									cur.html && /* @__PURE__ */ jsx("div", {
										className: "prose ac-prose",
										dangerouslySetInnerHTML: { __html: cur.html }
									}),
									/* @__PURE__ */ jsx("ul", {
										className: "dj-tasks",
										children: tasks.map((t, j) => j < from || j >= to ? null : /* @__PURE__ */ jsxs("li", {
											className: tick(j) ? "on" : "",
											children: [/* @__PURE__ */ jsx("span", {
												className: "dj-box",
												"aria-hidden": "true",
												children: tick(j) ? "☑" : "☐"
											}), /* @__PURE__ */ jsxs("div", { children: [
												/* @__PURE__ */ jsxs("p", { children: [code(t.text), tick(j) ? /* @__PURE__ */ jsx("span", {
													className: "sr-only",
													children: " (done)"
												}) : null] }),
												/* @__PURE__ */ jsx("button", {
													type: "button",
													className: "dj-btn",
													onClick: () => put(t.cmd),
													children: "Show me"
												}),
												t.hint && /* @__PURE__ */ jsxs("details", { children: [/* @__PURE__ */ jsx("summary", { children: "Hint" }), /* @__PURE__ */ jsx("p", { children: code(t.hint) })] })
											] })]
										}, j))
									}),
									/* @__PURE__ */ jsx("p", {
										className: "dj-all",
										"aria-live": "polite",
										children: allTicked ? "✓ All done. Press Next when you are ready." : ""
									})
								] }),
								cur.k === "check" && /* @__PURE__ */ jsx(Quiz, {
									lesson,
									picked: p.quiz[lesson.id],
									only: cur.qi
								}),
								cur.k === "recap" && /* @__PURE__ */ jsxs(Fragment$1, { children: [lesson.recap && /* @__PURE__ */ jsx("div", {
									className: "prose ac-prose",
									dangerouslySetInnerHTML: { __html: lesson.recap }
								}), tasks.length > 0 && !lesson.cards && /* @__PURE__ */ jsx("table", {
									className: "dj-cheat",
									children: /* @__PURE__ */ jsx("tbody", { children: tasks.map((t, j) => /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "dj-cmd",
										onClick: () => put(t.cmd),
										children: /* @__PURE__ */ jsx("code", { children: t.cmd })
									}) }), /* @__PURE__ */ jsx("td", { children: code(t.text) })] }, j)) })
								})] })
							]
						})
					]
				}), /* @__PURE__ */ jsxs("footer", {
					className: "dj-foot",
					children: [
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dj-btn",
							onClick: onBack,
							disabled: step === 0 && !prev,
							children: "‹ Back"
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "cnav-count",
							children: [
								step + 1,
								" of ",
								steps.length,
								" · ",
								KICKER[cur.k].split(" · ")[0]
							]
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dj-btn dj-next",
							onClick: onNext,
							children: last ? next ? "Next lesson ›" : "Finish" : "Next ›"
						})
					]
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dj-gutter",
				role: "separator",
				"aria-orientation": "vertical",
				"aria-label": "Resize the lesson",
				"aria-valuemin": MIN,
				"aria-valuemax": MAX,
				"aria-valuenow": left,
				tabIndex: 0,
				title: "Drag to resize",
				onPointerDown: drag,
				onKeyDown: splitKey
			}),
			/* @__PURE__ */ jsx("section", {
				className: "dj-right",
				"aria-label": "Playground",
				ref: right,
				children: mounted ? /* @__PURE__ */ jsx(Suspense, {
					fallback: /* @__PURE__ */ jsx("div", {
						className: "dj-boot",
						role: "status",
						children: "Loading the playground…"
					}),
					children: course.playground === "app" ? /* @__PURE__ */ jsx(AppPlayground, {
						course: course.slug,
						onCommand,
						apiRef: api,
						pane
					}) : course.playground === "linux" ? /* @__PURE__ */ jsx(LinuxPlayground, {
						lessonId: lesson.id,
						onCommand,
						apiRef: api
					}) : /* @__PURE__ */ jsx(ExplorerPlayground, {
						course: course.slug,
						onCommand,
						apiRef: api
					})
				}) : /* @__PURE__ */ jsx("div", {
					className: "dj-boot",
					role: "status",
					children: "Loading the playground…"
				})
			}),
			/* @__PURE__ */ jsx("nav", {
				className: "dj-tabs",
				"aria-label": "Panes",
				children: [
					["lesson", "Lesson"],
					["term", "Terminal"],
					["viz", "Visual"]
				].map(([id, label]) => /* @__PURE__ */ jsx("button", {
					type: "button",
					className: pane === id ? "on" : "",
					"aria-current": pane === id ? "page" : void 0,
					onClick: () => setPane(id),
					children: label
				}, id))
			}),
			/* @__PURE__ */ jsxs("dialog", {
				ref: nav,
				className: "dj-nav",
				"aria-label": "Lessons",
				onClick: (e) => {
					if (e.target === nav.current || e.target.closest("a")) nav.current.close();
				},
				children: [/* @__PURE__ */ jsx(CourseNav, {
					course,
					slug,
					done: p.done
				}), /* @__PURE__ */ jsx("form", {
					method: "dialog",
					children: /* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "dj-btn",
						children: "Close"
					})
				})]
			})
		]
	});
}
function SceneCard({ card }) {
	const el = useRef(null);
	useEffect(() => {
		let scene, live = true;
		Promise.all([import("./engine-EJyEUFKm.js"), Promise.resolve({          })]).then(([{ Scene }]) => {
			if (live && el.current) scene = Scene(el.current, card.scene);
		});
		return () => {
			live = false;
			scene?.stop();
		};
	}, [card]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "prose ac-prose",
		dangerouslySetInnerHTML: { __html: card.html }
	}), /* @__PURE__ */ jsx("div", {
		className: "lx dj-scene",
		ref: el,
		children: /* @__PURE__ */ jsx("p", {
			className: "dj-boot",
			role: "status",
			children: "Loading the animation…"
		})
	})] });
}
//#endregion
//#region src/go/GoLesson.jsx
var Bench = lazy(() => import("./GoLessonBench-Gx6AVvqr.js"));
function GoLesson({ course, slug }) {
	const lesson = useCourseLessons(course.slug)?.lessons[slug];
	const i = course.lessons.findIndex((l) => l.slug === slug), meta = course.lessons[i];
	const prev = course.lessons[i - 1], next = course.lessons[i + 1];
	const p = useProgress();
	const [client, setClient] = useState(false);
	usePageMeta(academyMeta(`/academy/${course.slug}/${slug}`));
	useEffect(() => setClient(true), []);
	useEffect(() => {
		setLast({
			course: course.slug,
			slug,
			href: lessonHref(course.slug, slug),
			title: meta.title,
			courseTitle: course.title,
			n: i + 1,
			total: course.lessons.length
		});
	}, [course, slug]);
	const text = /* @__PURE__ */ jsxs("div", {
		className: "wrap ac-go-text",
		children: [/* @__PURE__ */ jsx("h1", { children: meta.title }), /* @__PURE__ */ jsx("div", {
			className: "prose",
			dangerouslySetInnerHTML: { __html: lesson?.html || "" }
		})]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "ac-go",
		children: [/* @__PURE__ */ jsxs("nav", {
			className: "ac-go-bar",
			"aria-label": "Lesson",
			children: [/* @__PURE__ */ jsx("span", {
				className: "crumbs",
				children: /* @__PURE__ */ jsxs("span", { children: [
					"Stage ",
					meta.stage + 1,
					" · lesson ",
					i + 1,
					" of ",
					course.lessons.length,
					p.done[meta.id] ? /* @__PURE__ */ jsx("b", {
						className: "ac-done",
						children: " · ✓ Done"
					}) : null
				] })
			}), /* @__PURE__ */ jsxs("span", {
				className: "ac-go-pager",
				children: [prev && /* @__PURE__ */ jsx(import_dist.Link, {
					to: lessonHref(course.slug, prev.slug),
					title: prev.title,
					children: "← Previous"
				}), next ? /* @__PURE__ */ jsx(import_dist.Link, {
					to: lessonHref(course.slug, next.slug),
					title: next.title,
					children: "Next →"
				}) : /* @__PURE__ */ jsx(import_dist.Link, {
					to: `/academy/${course.slug}`,
					children: "Back to the course"
				})]
			})]
		}), /* @__PURE__ */ jsx("div", {
			className: "ac-go-bench",
			children: client ? /* @__PURE__ */ jsx(Suspense, {
				fallback: text,
				children: /* @__PURE__ */ jsx(Bench, { id: meta.id })
			}) : text
		})]
	});
}
//#endregion
//#region src/academy/Lesson.jsx
async function mountPractice(slot, lesson, onWin) {
	const { Sim } = await import("./sims-NVVpThQu.js").then((n) => n.a);
	return Sim(slot, {
		...lesson.practice.config,
		id: lesson.id
	}, onWin);
}
function TryDrawer({ course, lesson, request, onClose }) {
	const host = useRef(null);
	const api = useRef(null);
	const [info, setInfo] = useState("");
	const key = tryKey(course.slug, lesson.slug);
	const blockKey = key + ".block";
	const setUp = (i) => {
		const t = lesson.tries[i];
		api.current.setUp(t.setup, t.cmds);
		try {
			localStorage.setItem(blockKey, String(i));
		} catch {}
		setInfo(t.skipped ? `Ready. The lab runs the first ${t.cmds.length} line${t.cmds.length === 1 ? "" : "s"} of this block; the other ${t.skipped} need a real cluster.` : "Ready. Press Enter to run the command on the prompt.");
	};
	useEffect(() => {
		let alive = true;
		import("./k8slab-DM4qsWcZ.js").then(({ mountK8sLab }) => {
			if (alive) api.current = mountK8sLab(host.current, {
				storageKey: key,
				hash: "#play",
				compact: true
			});
		});
		return () => {
			alive = false;
			api.current?.stop();
			api.current = null;
		};
	}, [key]);
	useEffect(() => {
		const go = () => {
			if (!api.current) return setTimeout(go, 50);
			let last = null;
			try {
				last = localStorage.getItem(blockKey);
			} catch {}
			if (request.n === 1 && api.current.restored && last === String(request.i)) {
				setInfo(`Restored your cluster from ${new Date(api.current.savedAt).toLocaleString([], {
					dateStyle: "medium",
					timeStyle: "short"
				})}. Start over sets this block up again.`);
				return;
			}
			setUp(request.i);
		};
		go();
	}, [request.n]);
	return /* @__PURE__ */ jsxs("section", {
		className: "ac-try ac-product",
		"aria-label": "Try it: this lesson’s own practice cluster",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "ac-try-bar",
			children: [
				/* @__PURE__ */ jsx("b", { children: "Try it · this lesson’s own cluster" }),
				/* @__PURE__ */ jsx("span", {
					className: "ac-try-info",
					role: "status",
					children: info
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => api.current && setUp(request.i),
					children: "↺ Start over"
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: onClose,
					"aria-label": "Close the practice terminal",
					children: "✕"
				})
			]
		}), /* @__PURE__ */ jsx("div", {
			className: "ac-try-lab",
			ref: host
		})]
	});
}
function LessonBody({ course, slug }) {
	const lesson = useCourseLessons(course.slug)?.lessons[slug];
	const meta = course.lessons.find((l) => l.slug === slug);
	const i = course.lessons.indexOf(meta);
	const p = useProgress();
	const body = useRef(null);
	const navigate = (0, import_dist.useNavigate)();
	const { hash } = (0, import_dist.useLocation)();
	const [tryReq, setTryReq] = useState(null);
	usePageMeta(academyMeta(`/academy/${course.slug}/${slug}`));
	const hasTasks = !!lesson && /data-task=/.test(lesson.html);
	useEffect(() => {
		if (!lesson) return;
		setLast({
			course: course.slug,
			slug,
			href: lessonHref(course.slug, slug),
			title: lesson.title,
			courseTitle: course.title,
			n: i + 1,
			total: course.lessons.length
		});
		if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
		else window.scrollTo(0, 0);
	}, [
		course,
		slug,
		lesson
	]);
	useEffect(() => {
		const el = body.current;
		if (!el || !lesson) return;
		let sim = null, alive = true;
		const slot = lesson.practice && el.querySelector("[data-sim]");
		if (slot) {
			slot.classList.add("ac-product", "ac-practice");
			slot.id = "practice";
			mountPractice(slot, lesson, () => winChallenge(lesson.id)).then((s) => {
				if (alive) sim = s;
				else s.stop();
			});
		}
		el.querySelectorAll(".cmd[data-try]").forEach((c) => {
			if (!c.querySelector(".try")) {
				const b = document.createElement("button");
				b.type = "button";
				b.className = "try";
				b.textContent = "▶ Set up and try";
				c.append(b);
			}
		});
		return () => {
			alive = false;
			sim?.stop();
			if (slot) slot.innerHTML = "";
		};
	}, [lesson]);
	useEffect(() => {
		body.current?.querySelectorAll("[data-task]").forEach((x) => {
			x.checked = !!p.tasks[lesson.id + ":" + x.dataset.task];
		});
	}, [p.tasks, lesson]);
	useEffect(() => {
		if (!lesson || p.done[lesson.id]) return;
		if (lesson.quiz.length && lesson.quiz.every((q, qi) => p.quiz[lesson.id]?.[qi] === q.answer)) markDone(lesson.id);
		else if (!lesson.quiz.length && hasTasks) {
			if ([...body.current.querySelectorAll("[data-task]")].map((x) => x.dataset.task).every((k) => p.tasks[lesson.id + ":" + k])) markDone(lesson.id);
		}
	}, [
		p,
		lesson,
		hasTasks
	]);
	if (!lesson) return /* @__PURE__ */ jsx(NotFound, {});
	const prev = course.lessons[i - 1], next = course.lessons[i + 1];
	const onClick = (e) => {
		const t = e.target;
		const copy = t.closest(".copy");
		if (copy) {
			event("code_copy", { page: lesson.id });
			const text = copy.parentElement.querySelector("pre").textContent;
			const done = () => {
				copy.textContent = "Copied";
				setTimeout(() => {
					copy.textContent = "Copy";
				}, 1500);
			};
			if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done);
			return;
		}
		const tryBtn = t.closest(".try");
		if (tryBtn) {
			event("try_open", { lesson: lesson.id });
			setTryReq((r) => ({
				i: Number(tryBtn.parentElement.dataset.try),
				n: (r?.n || 0) + 1
			}));
			return;
		}
		const go = t.closest("[data-go]");
		if (go) {
			const hit = lessonById(go.dataset.go);
			if (hit) navigate(lessonHref(hit.course.slug, hit.lesson.slug));
			return;
		}
		if (t.closest(".open-lab")) {
			navigate("/academy/kubernetes/simulate");
			return;
		}
		const a = t.closest("a");
		if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
		const href = a.getAttribute("href") || "";
		if (href.startsWith("/") && !href.startsWith("//")) {
			e.preventDefault();
			navigate(href);
		}
	};
	const onChange = (e) => {
		const k = e.target.dataset?.task;
		if (k) setTask(lesson.id, k, e.target.checked);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "wrap post-layout ac-lesson" + (tryReq ? " has-try" : ""),
		children: [
			/* @__PURE__ */ jsxs("article", {
				className: "post",
				children: [
					/* @__PURE__ */ jsxs("p", {
						className: "crumbs",
						children: [
							"Stage ",
							lesson.stage + 1,
							" · lesson ",
							i + 1,
							" of ",
							course.lessons.length
						]
					}),
					/* @__PURE__ */ jsxs("header", {
						className: "post-head",
						children: [/* @__PURE__ */ jsxs("h1", { children: [/* @__PURE__ */ jsxs("span", {
							"aria-hidden": "true",
							children: [lesson.emoji, " "]
						}), lesson.title] }), /* @__PURE__ */ jsxs("p", {
							className: "post-meta",
							children: [
								/* @__PURE__ */ jsx("span", { children: course.stages[lesson.stage] }),
								p.done[lesson.id] ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
									"aria-hidden": "true",
									children: "·"
								}), /* @__PURE__ */ jsx("span", {
									className: "ac-done",
									children: "✓ Done"
								})] }) : null,
								p.ch[lesson.id] ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
									"aria-hidden": "true",
									children: "·"
								}), /* @__PURE__ */ jsx("span", {
									className: "ac-done",
									children: "⭐ Challenge complete"
								})] }) : null
							]
						})]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "prose ac-prose",
						ref: body,
						onClick,
						onChange,
						dangerouslySetInnerHTML: { __html: lesson.html }
					}),
					/* @__PURE__ */ jsx(Quiz, {
						lesson,
						picked: p.quiz[lesson.id]
					}),
					/* @__PURE__ */ jsxs("nav", {
						className: "pager",
						"aria-label": "Previous and next lesson",
						children: [prev ? /* @__PURE__ */ jsxs(import_dist.Link, {
							className: "prev",
							to: lessonHref(course.slug, prev.slug),
							children: [/* @__PURE__ */ jsx("span", { children: "Previous" }), prev.title]
						}) : /* @__PURE__ */ jsx("span", {}), next ? /* @__PURE__ */ jsxs(import_dist.Link, {
							className: "next",
							to: lessonHref(course.slug, next.slug),
							onClick: () => {
								if (!lesson.quiz.length && !hasTasks) markDone(lesson.id);
							},
							children: [/* @__PURE__ */ jsx("span", { children: "Next" }), next.title]
						}) : /* @__PURE__ */ jsxs(import_dist.Link, {
							className: "next",
							to: `/academy/${course.slug}`,
							onClick: () => {
								if (!lesson.quiz.length && !hasTasks) markDone(lesson.id);
							},
							children: [
								/* @__PURE__ */ jsx("span", { children: "Finished" }),
								"Back to the ",
								course.title,
								" course"
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ jsx("aside", {
				className: "post-side",
				children: /* @__PURE__ */ jsx(CourseNav, {
					course,
					slug,
					done: p.done,
					children: course.simulate && /* @__PURE__ */ jsx(import_dist.Link, {
						to: `/academy/${course.slug}/simulate`,
						children: "Practice in the playground →"
					})
				})
			}),
			tryReq && /* @__PURE__ */ jsx(TryDrawer, {
				course,
				lesson,
				request: tryReq,
				onClose: () => setTryReq(null)
			})
		]
	});
}
function Skeleton() {
	return /* @__PURE__ */ jsx("div", {
		className: "wrap post-layout",
		children: /* @__PURE__ */ jsxs("article", {
			className: "post",
			children: [
				/* @__PURE__ */ jsx("div", { className: "skeleton h1" }),
				/* @__PURE__ */ jsx("div", { className: "skeleton p" }),
				/* @__PURE__ */ jsx("div", { className: "skeleton p" })
			]
		})
	});
}
var BODY = {
	md: LessonBody,
	dojo: DojoLesson,
	studio: StudioLesson,
	go: GoLesson
};
function Lesson() {
	const { course: slug, lesson } = (0, import_dist.useParams)();
	const course = courseBySlug(slug);
	if (!course || !course.lessons.some((l) => l.slug === lesson)) return /* @__PURE__ */ jsx(NotFound, {});
	const Body = BODY[course.engine] || LessonBody;
	return /* @__PURE__ */ jsx(Suspense, {
		fallback: /* @__PURE__ */ jsx(Skeleton, {}),
		children: /* @__PURE__ */ jsx(Body, {
			course,
			slug: lesson
		}, course.engine === "dojo" ? slug : slug + "/" + lesson)
	});
}
//#endregion
export { Lesson as default };
