import { E as TinkerMark, O as require_dist, _ as Crumbs, a as INTERNALS_TABS, c as clip, i as D, l as esc, n as ACADEMY_URL, p as usePageMeta, r as ALIAS, s as TRACK_HUE, t as goMeta, u as md } from "../entry-server.js";
import { A as href, B as useT, C as useCatalog, D as useRouter, E as Link$1, F as getSettings, G as IconSprite, H as useHydrated, I as reduced, L as setSetting, M as openPalette, N as openSettings, O as useSearchParams, P as toast, R as useGothikSettings, S as lessons, T as Toasts, U as useStored, V as store, W as Icon, _ as pack, a as createPlayer, b as P, c as loadLabs, d as View, f as Dialogs, g as hashParams, h as download, i as HighlightedCode, j as openKeys, k as fromLegacyHash, l as loadStage, m as copyText, n as Workbench, o as execute, p as GlobalKeys, r as Quiz, s as loadEditor, t as LessonWorkbench, u as traceOf, v as svgToPNG, w as StatusBar, x as useProgress, y as unpack, z as useSettings } from "./go-BTxD2oy5.js";
import { Suspense, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/go/components/shell/TopBar.tsx
var import_dist = require_dist();
function TopBar() {
	const path = (0, import_dist.useLocation)().pathname, t = useT();
	useSettings();
	const dark = useHydrated() ? document.documentElement.dataset.theme !== "light" : true;
	return /* @__PURE__ */ jsxs("header", {
		className: "topbar",
		children: [
			/* @__PURE__ */ jsxs(import_dist.Link, {
				className: "brand",
				to: "/",
				"aria-label": "Tinkerlab home",
				children: [/* @__PURE__ */ jsx(TinkerMark, { size: 22 }), /* @__PURE__ */ jsx("span", {
					className: "word",
					children: "Tinkerlab"
				})]
			}),
			/* @__PURE__ */ jsx(Crumbs, { path }),
			/* @__PURE__ */ jsxs("div", {
				className: "top-actions",
				children: [
					/* @__PURE__ */ jsxs("button", {
						className: "cmdk",
						type: "button",
						"aria-haspopup": "dialog",
						title: "Command palette (⌘K / Ctrl+K)",
						onClick: () => openPalette(),
						children: [
							/* @__PURE__ */ jsx(Icon, { name: "search" }),
							/* @__PURE__ */ jsx("span", { children: t("Search lessons, run commands…") }),
							/* @__PURE__ */ jsx("kbd", { children: "⌘K" })
						]
					}),
					/* @__PURE__ */ jsx("button", {
						className: "icon-btn",
						id: "theme-toggle",
						type: "button",
						"aria-label": t(dark ? "Switch to light theme" : "Switch to dark theme"),
						title: "Toggle theme",
						onClick: () => setSetting("theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark"),
						children: /* @__PURE__ */ jsx(Icon, { name: dark ? "sun" : "moon" })
					}),
					/* @__PURE__ */ jsx("button", {
						className: "icon-btn",
						type: "button",
						"aria-label": t("Settings"),
						title: "Settings",
						onClick: openSettings,
						children: /* @__PURE__ */ jsx(Icon, { name: "settings" })
					})
				]
			})
		]
	});
}
//#endregion
//#region src/go/components/shell/LegacyRedirect.tsx
function LegacyRedirect() {
	const router = useRouter();
	useEffect(() => {
		if (location.pathname !== "/go" || !location.hash) return;
		const to = fromLegacyHash(location.hash);
		if (to) router.replace(to);
	}, [router]);
	return null;
}
//#endregion
//#region src/go/pages/LessonPage.tsx
function LessonPage() {
	const { id = "" } = (0, import_dist.useParams)(), to = ACADEMY_URL[ALIAS[id] || id];
	if (to) return /* @__PURE__ */ jsx(import_dist.Navigate, {
		to,
		replace: true
	});
	return /* @__PURE__ */ jsx(LessonWorkbench, { id }, id);
}
//#endregion
//#region src/go/pages/Playground.tsx
function PlaygroundPage() {
	return /* @__PURE__ */ jsx(Workbench, { mode: "play" });
}
//#endregion
//#region src/go/components/learn/ArticleGrid.tsx
function ArticleGrid({ children }) {
	useProgress();
	const { lessons, tracks } = useCatalog(), h = useHydrated(), [query, setQuery] = useState("");
	const q = query.trim().toLowerCase();
	const groups = tracks.map((t) => ({
		t,
		ls: lessons.filter((l) => l.track === t.id && (!q || (l.title + " " + l.hook + " " + l.id).toLowerCase().includes(q)))
	})).filter((g) => g.ls.length);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("header", {
		className: "page-head",
		children: [children, /* @__PURE__ */ jsx("input", {
			className: "input",
			type: "search",
			placeholder: "Search articles…",
			value: query,
			onChange: (e) => setQuery(e.target.value),
			style: { maxWidth: 360 },
			"aria-label": "Search articles"
		})]
	}), /* @__PURE__ */ jsx("div", { children: groups.length ? groups.map(({ t, ls }) => /* @__PURE__ */ jsxs("section", {
		className: "acad-track",
		style: { ["--hue"]: TRACK_HUE[t.id] },
		children: [/* @__PURE__ */ jsxs("h2", {
			className: "mono",
			children: [/* @__PURE__ */ jsx("span", { className: "track-dot" }), t.title]
		}), /* @__PURE__ */ jsx("div", {
			className: "acad-grid stagger",
			children: ls.map((l) => /* @__PURE__ */ jsxs(Link$1, {
				className: "acad-card",
				href: href.article(l.id),
				children: [
					/* @__PURE__ */ jsxs("span", {
						className: "mono faint",
						children: [
							l.id,
							" · ",
							l.estimatedMinutes || 5,
							" min"
						]
					}),
					/* @__PURE__ */ jsx("strong", { children: l.title }),
					/* @__PURE__ */ jsx("span", {
						className: "dim",
						children: clip(l.hook, 130)
					}),
					h && P.done(l.id) && /* @__PURE__ */ jsx("span", {
						className: "acad-done",
						children: /* @__PURE__ */ jsx(Icon, { name: "check" })
					})
				]
			}, l.id))
		})]
	}, t.id)) : /* @__PURE__ */ jsx("div", {
		className: "empty",
		children: /* @__PURE__ */ jsx("h3", { children: "No articles match." })
	}) })] });
}
//#endregion
//#region src/go/pages/Articles.tsx
function AcademyPage() {
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsx("div", {
		className: "page",
		children: /* @__PURE__ */ jsxs(ArticleGrid, { children: [
			/* @__PURE__ */ jsxs("p", {
				className: "mono faint",
				children: [/* @__PURE__ */ jsx(Link$1, {
					href: href.learn,
					children: "learn"
				}), " / articles"]
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "mono",
				children: "read it, then run it."
			}),
			/* @__PURE__ */ jsx("p", { children: "One article per lesson, each with a live example you can edit, the claims it rests on, and the original sources to read offline." })
		] })
	}) });
}
//#endregion
//#region src/go/components/MiniPlayer.tsx
var seq = 0;
function MiniPlayer({ source, editor = true, autoplay = true, loop = false, delay = 1e3, speed = 1, startAt, at, output = false, open, onShow, onReady, className = "", style }) {
	const host = useRef(null), codeRef = useRef(null), stageRef = useRef(null);
	const [cap, setCap] = useState(null), [pos, setPos] = useState({
		i: 0,
		n: 0
	}), [playing, setPlaying] = useState(false), [out, setOut] = useState("");
	const api = useRef(null), cbs = useRef({
		onShow,
		onReady
	});
	useEffect(() => {
		cbs.current = {
			onShow,
			onReady
		};
	});
	useEffect(() => {
		let dead = false, visible = false, loopTimer, typeTimer, lastSrc = null;
		let io = null, stage = null;
		const owner = "mini" + ++seq, codeHost = codeRef.current;
		(async () => {
			const [{ GothikStage: S }, { GothikEditor }] = await Promise.all([loadStage(), loadEditor()]);
			if (dead || !stageRef.current) return;
			stage = S.create(stageRef.current, {
				compact: true,
				speed: () => getSettings().speed * speed
			});
			let ed = null;
			const scheduleLoop = () => {
				clearTimeout(loopTimer);
				loopTimer = setTimeout(() => {
					if (visible && !reduced()) {
						player.show(0, false);
						player.play();
					}
				}, 2600);
			};
			const player = createPlayer({
				stage,
				delay,
				onShow: (s, i, prev) => {
					if (ed) {
						ed.update({ now: s.line >= 0 ? s.line + 1 : 0 });
						if (s.line >= 0) ed.setNow(s.line + 1, true);
					}
					const n = S.narrate(s, prev, getSettings().depth);
					setCap({
						color: n.color,
						label: n.label || n.kind,
						html: n.html
					});
					setPos({
						i,
						n: player.len
					});
					if (output) setOut((s.stdout ?? s.output ?? "") || (i === 0 ? "Press play: printed lines appear here." : ""));
					cbs.current.onShow?.(s, i, api.current);
					if (i === player.len - 1 && loop && !player.playing) scheduleLoop();
				}
			});
			player.onState((p) => {
				setPlaying(p);
				if (!p && loop && player.idx === player.len - 1) scheduleLoop();
			});
			const run = async (src, play = false) => {
				if (src === lastSrc && player.trace) {
					if (play) player.play();
					return;
				}
				lastSrc = src;
				const r = await execute(src, { owner });
				if (dead) return;
				const t = traceOf(r);
				if (!t) {
					setCap({
						color: "var(--bad)",
						label: "error",
						html: String(r.error || "Could not run").replace(/^main\.go:/, "line ").replace(/[&<>]/g, (c) => ({
							"&": "&amp;",
							"<": "&lt;",
							">": "&gt;"
						})[c]),
						bad: true
					});
					return;
				}
				let start = 0;
				if (startAt === "end" || reduced()) {
					start = t.length - 1;
					while (start > 0 && !S.goroutinesOf(t[start]).some((g) => g.frames?.length)) start--;
				}
				if (at && at > 0) start = Math.min(at, t.length - 1);
				player.setTrace(t, start);
				if (play && visible && !reduced()) player.play();
			};
			if (editor && codeRef.current) {
				ed = GothikEditor.mount(codeRef.current, {
					onRun: () => run(ed.value, true),
					onChange: () => {
						clearTimeout(typeTimer);
						typeTimer = setTimeout(() => run(ed.value, false).then(() => player.show(player.len - 1, false)), 500);
					},
					tabs: () => getSettings().tabs
				});
				ed.value = source;
			}
			api.current = {
				player,
				stage,
				editor: ed,
				run
			};
			cbs.current.onReady?.(api.current);
			io = new IntersectionObserver(([e]) => {
				visible = e.isIntersecting;
				if (visible && !player.trace) run(ed ? ed.value : source, autoplay);
				else if (visible && autoplay && !player.playing && player.idx < player.len - 1 && !reduced()) player.play();
				else if (!visible) player.pause();
			}, { threshold: .25 });
			if (host.current) io.observe(host.current);
		})();
		return () => {
			dead = true;
			io?.disconnect();
			api.current?.player.pause();
			clearTimeout(loopTimer);
			clearTimeout(typeTimer);
			stage?.destroy();
			api.current = null;
			if (codeHost) codeHost.innerHTML = "";
		};
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		ref: host,
		className: "mini " + className,
		style,
		children: [
			editor && /* @__PURE__ */ jsx("div", {
				className: "mini-code",
				ref: codeRef
			}),
			/* @__PURE__ */ jsx("div", {
				className: "mini-stage",
				ref: stageRef,
				children: cap && /* @__PURE__ */ jsxs("div", {
					className: "caption mini-cap swap",
					children: [/* @__PURE__ */ jsxs("span", {
						className: "chip kind" + (cap.bad ? " bad" : ""),
						style: { color: cap.color },
						children: [/* @__PURE__ */ jsx("span", { className: "dot" }), cap.label]
					}), /* @__PURE__ */ jsx("span", {
						className: "text",
						dangerouslySetInnerHTML: { __html: cap.html }
					})]
				}, pos.i + cap.html)
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mini-bar",
				children: [
					/* @__PURE__ */ jsx("button", {
						className: "mini-play",
						type: "button",
						"aria-label": playing ? "Pause" : "Play",
						onClick: () => {
							const a = api.current;
							if (a?.player.trace) a.player.toggle();
							else a?.run(a.editor?.value ?? source, true);
						},
						children: /* @__PURE__ */ jsx(Icon, { name: playing ? "pause" : "play" })
					}),
					/* @__PURE__ */ jsx("input", {
						type: "range",
						min: 0,
						max: Math.max(0, pos.n - 1),
						value: pos.i,
						"aria-label": "Timeline position",
						style: { ["--p"]: (pos.n > 1 ? pos.i / (pos.n - 1) * 100 : 0) + "%" },
						onChange: (e) => {
							const pl = api.current?.player;
							pl?.pause();
							pl?.show(Number(e.target.value), false);
						}
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "mini-pos mono",
						children: [
							pos.n ? pos.i + 1 : 0,
							"/",
							pos.n
						]
					}),
					open && /* @__PURE__ */ jsxs(Link$1, {
						className: "btn sm ghost",
						href: open.href,
						target: open.target,
						rel: open.target ? "noopener" : void 0,
						children: [
							open.label || "Open in lab",
							" ",
							/* @__PURE__ */ jsx(Icon, { name: "arrow" })
						]
					})
				]
			}),
			output && /* @__PURE__ */ jsxs("div", {
				className: "mini-out",
				children: [/* @__PURE__ */ jsx("span", {
					className: "eyebrow",
					children: "Output"
				}), /* @__PURE__ */ jsx("pre", {
					className: "mono",
					"aria-live": "polite",
					children: out
				})]
			})
		]
	});
}
//#endregion
//#region src/go/lib/reading.ts
var DOCS = /* #__PURE__ */ Object.assign({
	"../generated/reading/03739aa1c927e0fa1191708e4ca848bcd31e677b36f18df85fda979309d51ffb.json": () => import("./03739aa1c927e0fa1191708e4ca848bcd31e677b36f18df85fda979309d51ffb-Bz7fP7t1.js"),
	"../generated/reading/05c9d83b02941112494d9253ed66bc74eb7df3907f3165047b292d1365bd7211.json": () => import("./05c9d83b02941112494d9253ed66bc74eb7df3907f3165047b292d1365bd7211-D043Wtq6.js"),
	"../generated/reading/09b65fd0415dd2d147ec539edbba37849f54428b74880cae63fafa34831e3266.json": () => import("./09b65fd0415dd2d147ec539edbba37849f54428b74880cae63fafa34831e3266-CWtXEjdU.js"),
	"../generated/reading/0a90b8d4e9d31fd1f7e632671b992542f73e9067d482475fc6e7b9c958993135.json": () => import("./0a90b8d4e9d31fd1f7e632671b992542f73e9067d482475fc6e7b9c958993135-MTYWcvDt.js"),
	"../generated/reading/12010fce7a1f19ca6c0edad087f8db8af1a0cdf9ff3686494d7d552c8b7953bd.json": () => import("./12010fce7a1f19ca6c0edad087f8db8af1a0cdf9ff3686494d7d552c8b7953bd-B7Vt8_pb.js"),
	"../generated/reading/144d01ea007c26b83beb2bd9e1efd5e00d55019b795a1675c7f048a12f5a85c3.json": () => import("./144d01ea007c26b83beb2bd9e1efd5e00d55019b795a1675c7f048a12f5a85c3-BhogtxF0.js"),
	"../generated/reading/1cec616fa27b940e422797c1a4948950540144aea13c49d61505c582469e7e1a.json": () => import("./1cec616fa27b940e422797c1a4948950540144aea13c49d61505c582469e7e1a-gXIRQVRJ.js"),
	"../generated/reading/1effa1f849fe552bf2021fa9408233e6b0a346fc32fccc1e846b00dc55afeff5.json": () => import("./1effa1f849fe552bf2021fa9408233e6b0a346fc32fccc1e846b00dc55afeff5-BEcpK1Pz.js"),
	"../generated/reading/21843e7b1307e4e086d5e0e1ee5b7380a4d48232e46d21427ca2452fdc318b26.json": () => import("./21843e7b1307e4e086d5e0e1ee5b7380a4d48232e46d21427ca2452fdc318b26-9RaAZtiY.js"),
	"../generated/reading/23ccf3e7b18dcfd2b3a26d7455ce1a6f1ca92341975290f93c0db4296be9a457.json": () => import("./23ccf3e7b18dcfd2b3a26d7455ce1a6f1ca92341975290f93c0db4296be9a457-BzGcHMM9.js"),
	"../generated/reading/2416526eb0966d7434b382bd60d3f463ea632dbe3f79ad6808eca49150160a70.json": () => import("./2416526eb0966d7434b382bd60d3f463ea632dbe3f79ad6808eca49150160a70-BEzTgeot.js"),
	"../generated/reading/299a75a93a7c63939178d4bed5f043961f99b3d6b0dfd0ac97251b9a1b6e7dc6.json": () => import("./299a75a93a7c63939178d4bed5f043961f99b3d6b0dfd0ac97251b9a1b6e7dc6-BUHYKVxD.js"),
	"../generated/reading/2bb07954d3697aca388a68e7ad5d4f9f4b96c61bc4ef83232315f6d56e2cf409.json": () => import("./2bb07954d3697aca388a68e7ad5d4f9f4b96c61bc4ef83232315f6d56e2cf409-DL4OJd1H.js"),
	"../generated/reading/301d2890b83f8516088e6ab88599575cf9056d5496948025ae12486bc4c8df44.json": () => import("./301d2890b83f8516088e6ab88599575cf9056d5496948025ae12486bc4c8df44-BbSguYA9.js"),
	"../generated/reading/302d71f1a1d354ef23c2991487e284ebf2d0f36ff86d6c554d9391570d01bb7f.json": () => import("./302d71f1a1d354ef23c2991487e284ebf2d0f36ff86d6c554d9391570d01bb7f-CHhMAqAM.js"),
	"../generated/reading/304965e19e88109330fc352d47c8f1b416a1d5354c88cab77a4310229f43c04d.json": () => import("./304965e19e88109330fc352d47c8f1b416a1d5354c88cab77a4310229f43c04d-DINPsS-L.js"),
	"../generated/reading/31c1467b521cc27a8c9970469b7b73bfba6af751c3f20c1edcf2bf8def456282.json": () => import("./31c1467b521cc27a8c9970469b7b73bfba6af751c3f20c1edcf2bf8def456282-CycdD5vv.js"),
	"../generated/reading/31d1e93b24d6d9ab2a850460bfaaba91c5dfdcb340781446f391d2fb86dbc829.json": () => import("./31d1e93b24d6d9ab2a850460bfaaba91c5dfdcb340781446f391d2fb86dbc829-ERxRixo2.js"),
	"../generated/reading/33950ec24a74f0b1e87692d44d00d60dbbff5a1300842059c548e61e4e5ef839.json": () => import("./33950ec24a74f0b1e87692d44d00d60dbbff5a1300842059c548e61e4e5ef839-BSI9Y9aG.js"),
	"../generated/reading/356174ba8c83327803502e73ca19f2d9391d941a28188f0065f2bfc5a1bc49ef.json": () => import("./356174ba8c83327803502e73ca19f2d9391d941a28188f0065f2bfc5a1bc49ef-DdvWqRhF.js"),
	"../generated/reading/378837cb0986a8201c82508a1deaee3f18e21093cbc360dce28dfb68128107a7.json": () => import("./378837cb0986a8201c82508a1deaee3f18e21093cbc360dce28dfb68128107a7-DQNsG_iV.js"),
	"../generated/reading/3b0a17f86b28053b891e5685b1f4e3038f2ee857d332bd5d72543f43cc713bcc.json": () => import("./3b0a17f86b28053b891e5685b1f4e3038f2ee857d332bd5d72543f43cc713bcc-DDsOhmfG.js"),
	"../generated/reading/47d81c943b6228d7deee1099619f6d70b64cee641d3f1839665c69ea4548c008.json": () => import("./47d81c943b6228d7deee1099619f6d70b64cee641d3f1839665c69ea4548c008-DhoN6I_9.js"),
	"../generated/reading/49dd45412f637210441dee3b759371f11b1ae74940a7185b25d089fdedd18489.json": () => import("./49dd45412f637210441dee3b759371f11b1ae74940a7185b25d089fdedd18489-D5cFsHUE.js"),
	"../generated/reading/535143acbe448e111ebbbc577988759db8e381123b32811eeae0df5bf91f124a.json": () => import("./535143acbe448e111ebbbc577988759db8e381123b32811eeae0df5bf91f124a-Bf2S4h1g.js"),
	"../generated/reading/53a85f3a7e1c5059572b487efc8f96636e7d19a1546469135a0542774ea14d16.json": () => import("./53a85f3a7e1c5059572b487efc8f96636e7d19a1546469135a0542774ea14d16-CUUAzfM8.js"),
	"../generated/reading/58463a5d448869117b9e46e9b0a7d4e3bbf6a18e4b93db2d23bc1f930c0c1a7c.json": () => import("./58463a5d448869117b9e46e9b0a7d4e3bbf6a18e4b93db2d23bc1f930c0c1a7c-B3wlXXLA.js"),
	"../generated/reading/5865cacbf1cb75545cfb6af716489877b51152cfca5d14a10cd05c00cab3506f.json": () => import("./5865cacbf1cb75545cfb6af716489877b51152cfca5d14a10cd05c00cab3506f-BE8QZwWU.js"),
	"../generated/reading/5a926b7c4af87f198d0ae09f89e2b38cce7bbcbd41d808998f76ba0f7eca5979.json": () => import("./5a926b7c4af87f198d0ae09f89e2b38cce7bbcbd41d808998f76ba0f7eca5979-BHaQ3D8x.js"),
	"../generated/reading/5b65438e4a735868bd3ccf64bcc2c5e91d9be1acd212d834c888d3ce59f26fb8.json": () => import("./5b65438e4a735868bd3ccf64bcc2c5e91d9be1acd212d834c888d3ce59f26fb8--7aU3R1Q.js"),
	"../generated/reading/5c8b79111adad867cc187731c19cabec8fae4a5860977ce0b09f9fa255511730.json": () => import("./5c8b79111adad867cc187731c19cabec8fae4a5860977ce0b09f9fa255511730-B2pzyz5a.js"),
	"../generated/reading/5eb2ede0eb4cf3850c422f5b32a067bd92dbd664ca35c540beb948d01c8c0feb.json": () => import("./5eb2ede0eb4cf3850c422f5b32a067bd92dbd664ca35c540beb948d01c8c0feb-D_7vQW9S.js"),
	"../generated/reading/6103c2146bceb215cb7c45c1e1f96c9358c8eb82bd8ee446b4882c052a5f63b1.json": () => import("./6103c2146bceb215cb7c45c1e1f96c9358c8eb82bd8ee446b4882c052a5f63b1-E1r5Um9z.js"),
	"../generated/reading/610f2eb8ce4c63a8abeb75fa3496be1adb34093e0688177ac35c03144e5af1a7.json": () => import("./610f2eb8ce4c63a8abeb75fa3496be1adb34093e0688177ac35c03144e5af1a7-CeQOiV1B.js"),
	"../generated/reading/645e1ab7cf203997300c76093558a4c5ea570034f2362f8cbd9f36acc48d0ad9.json": () => import("./645e1ab7cf203997300c76093558a4c5ea570034f2362f8cbd9f36acc48d0ad9-C6wcf4C5.js"),
	"../generated/reading/664c90f5347abf520ccd06980e4c6a90d61a34f483e260eaccb74ea72fcf9e56.json": () => import("./664c90f5347abf520ccd06980e4c6a90d61a34f483e260eaccb74ea72fcf9e56-BpSHCm3C.js"),
	"../generated/reading/775defeb16bebbf09a4949cda24b0b4ae40c10b9b61b1a21795dfd7477a5c534.json": () => import("./775defeb16bebbf09a4949cda24b0b4ae40c10b9b61b1a21795dfd7477a5c534-CTpXJymi.js"),
	"../generated/reading/77b9b9c7fb6c24aec31e6570d7d85a6087b704bf6879ef9e479e4c5940a80e2a.json": () => import("./77b9b9c7fb6c24aec31e6570d7d85a6087b704bf6879ef9e479e4c5940a80e2a-CgcEv6V6.js"),
	"../generated/reading/791a41894b8736d3f4ffea59800cccfc03442c4f8fd272876a3fc50412840956.json": () => import("./791a41894b8736d3f4ffea59800cccfc03442c4f8fd272876a3fc50412840956-CovdF8il.js"),
	"../generated/reading/79ed87e89467d1cda9e16e63c4728b97540dc286c1b8267810512eb8122a2951.json": () => import("./79ed87e89467d1cda9e16e63c4728b97540dc286c1b8267810512eb8122a2951-Nls3Hb7q.js"),
	"../generated/reading/80fad4e2051ee1fd462f2af7f5b5fb286fefa863134d66d0f703f87ae1e3c792.json": () => import("./80fad4e2051ee1fd462f2af7f5b5fb286fefa863134d66d0f703f87ae1e3c792-C94rnQKZ.js"),
	"../generated/reading/82238bc1907a24c1fe90916ef65a22cdd5b4ff6ce4f748bae9effb4f2e61fe18.json": () => import("./82238bc1907a24c1fe90916ef65a22cdd5b4ff6ce4f748bae9effb4f2e61fe18-BWSSvfES.js"),
	"../generated/reading/8361336551ddb12a4fc8abe436d8af2e6bf7237d974fe1c62a23120bea707cc4.json": () => import("./8361336551ddb12a4fc8abe436d8af2e6bf7237d974fe1c62a23120bea707cc4-BBraDdn4.js"),
	"../generated/reading/87b4aafe17f0df03319bfb76f080ea6f5a896d705805d232760a10e77126e196.json": () => import("./87b4aafe17f0df03319bfb76f080ea6f5a896d705805d232760a10e77126e196-BXMXpHLA.js"),
	"../generated/reading/8851786bc2ceb97a856b73a7f937f046a07152d9000fa50fa03669de17a9cd48.json": () => import("./8851786bc2ceb97a856b73a7f937f046a07152d9000fa50fa03669de17a9cd48-B9pPCmMY.js"),
	"../generated/reading/8b8cc00c77a8e5c0333933dc23a6cb690f5997b38fc74b30f6f5a339b202c43b.json": () => import("./8b8cc00c77a8e5c0333933dc23a6cb690f5997b38fc74b30f6f5a339b202c43b-C7uqx1Br.js"),
	"../generated/reading/9295eba10359d7ad53c90222a16246b645f47575709cbc509ea4a972bdbece76.json": () => import("./9295eba10359d7ad53c90222a16246b645f47575709cbc509ea4a972bdbece76-CNGgPzSw.js"),
	"../generated/reading/92f43744c8e3adc4a0596176dac4edc41479c2ab88dfabd01bffff71b75835c7.json": () => import("./92f43744c8e3adc4a0596176dac4edc41479c2ab88dfabd01bffff71b75835c7-C6tk8MiK.js"),
	"../generated/reading/96571aa1908d5d25520d184c1e20b75f9379e64d2ea0940acc13cc388746c078.json": () => import("./96571aa1908d5d25520d184c1e20b75f9379e64d2ea0940acc13cc388746c078-BgglfqBq.js"),
	"../generated/reading/97ddfe79bca071923d8b691803f8dd22fa0dc830e3105907eb2006684cc5e810.json": () => import("./97ddfe79bca071923d8b691803f8dd22fa0dc830e3105907eb2006684cc5e810-JMO1Z5Mb.js"),
	"../generated/reading/9d8815b547958e4717980937f2abe05945641663170b2c685a8f17e64d27a9e9.json": () => import("./9d8815b547958e4717980937f2abe05945641663170b2c685a8f17e64d27a9e9-Dw7JC-LC.js"),
	"../generated/reading/a10b3c62a3dc78cce69e9a42392e9af8bcad9013b5385fa7683d2c86cc499c8d.json": () => import("./a10b3c62a3dc78cce69e9a42392e9af8bcad9013b5385fa7683d2c86cc499c8d-E5wyyzLB.js"),
	"../generated/reading/a21ce1e7199acd17f76e0ba59ac4af9996729b7d2f01c1640825740ced1b0da2.json": () => import("./a21ce1e7199acd17f76e0ba59ac4af9996729b7d2f01c1640825740ced1b0da2-B6FAB6PR.js"),
	"../generated/reading/a39fba1c00ebe7aa44bcad4847e72979db70db06c5a85ec8c327037d97b06260.json": () => import("./a39fba1c00ebe7aa44bcad4847e72979db70db06c5a85ec8c327037d97b06260-DNRymjut.js"),
	"../generated/reading/aaf697044e8ba72374be29f33acb82ea58f83316b049f46679afa128e25ebd4f.json": () => import("./aaf697044e8ba72374be29f33acb82ea58f83316b049f46679afa128e25ebd4f-BJSxMD9z.js"),
	"../generated/reading/af6a06200f6ba19b537236a7a5f42542857d6a536f2f9279540e0096ced8695a.json": () => import("./af6a06200f6ba19b537236a7a5f42542857d6a536f2f9279540e0096ced8695a-CMzoo8_O.js"),
	"../generated/reading/af6b90034dd5775b8f6cd6f901ea63e32a3bc2127327c24b3a37856d57d807c1.json": () => import("./af6b90034dd5775b8f6cd6f901ea63e32a3bc2127327c24b3a37856d57d807c1-DmrYpJqJ.js"),
	"../generated/reading/b0fd5a8cf2536473ea165a00f52cc6845cd3bba51c33dc978898aae99fde1ebc.json": () => import("./b0fd5a8cf2536473ea165a00f52cc6845cd3bba51c33dc978898aae99fde1ebc-B5hoijWJ.js"),
	"../generated/reading/b2ed163218665ce145de41f4eb4aaa602466c645a2fe6a5f583095ffd88b2e92.json": () => import("./b2ed163218665ce145de41f4eb4aaa602466c645a2fe6a5f583095ffd88b2e92-DAlYBkyh.js"),
	"../generated/reading/bc07f2dbbb18f2fc125e6291f849f44694ad3c47d1cc06f09f28a208cbbbc5cb.json": () => import("./bc07f2dbbb18f2fc125e6291f849f44694ad3c47d1cc06f09f28a208cbbbc5cb-CdUllhEs.js"),
	"../generated/reading/bda32282bc8a0d23b43660944b0cebfc825209d202e389410537e7fe5da8a99c.json": () => import("./bda32282bc8a0d23b43660944b0cebfc825209d202e389410537e7fe5da8a99c-qKfW8VMQ.js"),
	"../generated/reading/bf2e2540f24590545d043af41761749e1c94da0c366fd74cc5dc7ed637be553f.json": () => import("./bf2e2540f24590545d043af41761749e1c94da0c366fd74cc5dc7ed637be553f-D4HAolqB.js"),
	"../generated/reading/c070e2209b04cd2d70332f76817acc3242687a5b3303d96c20345c0bf7db9710.json": () => import("./c070e2209b04cd2d70332f76817acc3242687a5b3303d96c20345c0bf7db9710-Cq1g-UQi.js"),
	"../generated/reading/c3133fbc066fedf3151026c920088fc889fe7fff7900e4ef0c6c89a45d85fa55.json": () => import("./c3133fbc066fedf3151026c920088fc889fe7fff7900e4ef0c6c89a45d85fa55-UOYnFfTB.js"),
	"../generated/reading/c80bce6b54f90a494b89d66e1578b771af71f2377785c8fd8fd520993ef21ae4.json": () => import("./c80bce6b54f90a494b89d66e1578b771af71f2377785c8fd8fd520993ef21ae4-pd_3i2mn.js"),
	"../generated/reading/ce2387841089ab52b026fbd760af3b91471c83e46f959f9eeae028979408d03c.json": () => import("./ce2387841089ab52b026fbd760af3b91471c83e46f959f9eeae028979408d03c-CLB4x0II.js"),
	"../generated/reading/d089f22f06a109abb1939c05e1f9ea9ffccece1104c4e675931a1d0ba634ddfb.json": () => import("./d089f22f06a109abb1939c05e1f9ea9ffccece1104c4e675931a1d0ba634ddfb-Cr7JD8rI.js"),
	"../generated/reading/d38183d5bb4c768acf4cef4bfb4282539f1a78d1a4eee834b150a564939c8ffe.json": () => import("./d38183d5bb4c768acf4cef4bfb4282539f1a78d1a4eee834b150a564939c8ffe-BuElHfOD.js"),
	"../generated/reading/d502d64277e26b1a2878146de9263946ebff6bfc6c2d4af520bc8f7d910d1bd6.json": () => import("./d502d64277e26b1a2878146de9263946ebff6bfc6c2d4af520bc8f7d910d1bd6-6cbRzt7H.js"),
	"../generated/reading/d5edb73286c797b32531033d5f55d484f21646bee663d1b8b535cd7814efe7cd.json": () => import("./d5edb73286c797b32531033d5f55d484f21646bee663d1b8b535cd7814efe7cd-Y3MAYT-m.js"),
	"../generated/reading/d8e9f5634a9c4735f3ec036f417173c7067064ce0dccec046a2ce2aee018cad1.json": () => import("./d8e9f5634a9c4735f3ec036f417173c7067064ce0dccec046a2ce2aee018cad1-CScxBeRT.js"),
	"../generated/reading/d9232df3bfdd0abb9781e85125d90cd57bb493bbb00a4e0838efa81e88faf799.json": () => import("./d9232df3bfdd0abb9781e85125d90cd57bb493bbb00a4e0838efa81e88faf799-CTUolS2P.js"),
	"../generated/reading/e7703e3c5aa7c9c6ca3fd908f897d9de8714842ee0701c360bfac53a3fe2dd01.json": () => import("./e7703e3c5aa7c9c6ca3fd908f897d9de8714842ee0701c360bfac53a3fe2dd01-BNg9ot7s.js"),
	"../generated/reading/ec7f7f47fbc6689cbb608315fe221af28daaf872e7fce062a18174ef7b5492c9.json": () => import("./ec7f7f47fbc6689cbb608315fe221af28daaf872e7fce062a18174ef7b5492c9-CfQtJ5Ac.js"),
	"../generated/reading/ecb8c18a7d471da42f9c3cf414be97b06836fa8015861e95d76e5e8e2d34b070.json": () => import("./ecb8c18a7d471da42f9c3cf414be97b06836fa8015861e95d76e5e8e2d34b070-_22pWn1B.js"),
	"../generated/reading/ef8354967971975a9357c90958e9749359630f2c3b5a168450d12800de7dd1d9.json": () => import("./ef8354967971975a9357c90958e9749359630f2c3b5a168450d12800de7dd1d9-D9QV3kvA.js"),
	"../generated/reading/f3d05d6476c9e2bda562adde5a5f5e5fab11349a5c07cf51033b635f64e5c33f.json": () => import("./f3d05d6476c9e2bda562adde5a5f5e5fab11349a5c07cf51033b635f64e5c33f-0AvRQuUm.js"),
	"../generated/reading/f46e58f26a75fd4babdc1693d24759e99618cba80b6013d2b90794f1713a4c98.json": () => import("./f46e58f26a75fd4babdc1693d24759e99618cba80b6013d2b90794f1713a4c98-B4Q4YbE7.js"),
	"../generated/reading/f55b70f6548ae11c92c444d609360f4510e9a0cc96873ed941f2aa531c6c18be.json": () => import("./f55b70f6548ae11c92c444d609360f4510e9a0cc96873ed941f2aa531c6c18be-BKVnJeKJ.js"),
	"../generated/reading/f81943e5b48dc31b339a65dd0398a378b88f094e17c44535746726dfe5a2fa5d.json": () => import("./f81943e5b48dc31b339a65dd0398a378b88f094e17c44535746726dfe5a2fa5d-Bz2zhVNM.js"),
	"../generated/reading/fd39fc53ea6fe8ae661d74f70ad840052fc5826f669d55e8e41f8545ea1bc11e.json": () => import("./fd39fc53ea6fe8ae661d74f70ad840052fc5826f669d55e8e41f8545ea1bc11e-BIMncu_V.js")
});
/**
* The HTML to show for one document. The Go spec is cited by section, so by default that
* section is shown (heading to the next heading of the same level); other long documents show
* their first 10 blocks. `more` is true when there is more to show with full=true.
*/
async function readingOf(doc, full = false) {
	const load = DOCS[`../generated/reading/${doc.sha256}.json`];
	if (!load) return null;
	const all = (await load()).default;
	const head = (b) => /^<h(\d)/.exec(b.html)?.[1];
	const at = doc.section && !full ? all.findIndex((b) => head(b) && b.html.replace(/<[^>]+>/g, "").trim() === doc.section) : -1;
	let blocks = full ? all : all.slice(0, 10);
	if (at >= 0) {
		const end = all.findIndex((b, i) => i > at && head(b) && head(b) <= head(all[at]));
		blocks = all.slice(at, end < 0 ? void 0 : end);
	}
	return {
		html: blocks.map((b) => b.html).join(""),
		total: all.length,
		more: !full && all.length > blocks.length
	};
}
/** Full-text search over the shelf: matching docs with a snippet around the first hit. The index loads on first use. */
async function searchShelf(q, corpus) {
	q = q.trim().toLowerCase();
	if (q.length < 3) return [];
	const index = (await import("./reading-search-B70GYd8x.js")).default;
	const out = [];
	for (const d of corpus) {
		const text = index[d.sha256];
		const at = text ? text.indexOf(q) : -1;
		if (at >= 0) out.push({
			id: d.id,
			snip: "…" + text.slice(Math.max(0, at - 60), at + 90).replace(/\s+/g, " ") + "…"
		});
	}
	return out;
}
//#endregion
//#region src/go/components/learn/ArticleParts.tsx
function DoneChip({ id }) {
	useProgress();
	return useHydrated() && P.done(id) ? /* @__PURE__ */ jsxs("span", {
		className: "chip accent",
		children: [/* @__PURE__ */ jsx(Icon, { name: "check" }), " complete"]
	}) : null;
}
function ArticleQuiz({ lesson }) {
	return /* @__PURE__ */ jsx(Quiz, {
		lesson,
		onComplete: () => {
			if (!P.done(lesson.id)) {
				P.mark(lesson.id, "completed");
				toast("Lesson " + lesson.id + " complete.");
			}
		}
	});
}
/** ?reading=<docId>(&full=1): one cited document, loaded on demand and shown inline. */
function ReadingPanel({ lessonId }) {
	const sp = useSearchParams(), id = sp.get("reading"), full = sp.get("full") === "1", doc = id ? D.doc(id) : void 0;
	const [r, setR] = useState(null), panel = useRef(null);
	const key = doc ? doc.id + (full ? "/full" : "") : "";
	useEffect(() => {
		if (!key) return;
		let on = true;
		readingOf(doc, full).catch(() => null).then((data) => {
			if (on) setR({
				key,
				data
			});
		});
		return () => {
			on = false;
		};
	}, [
		key,
		doc,
		full
	]);
	const loaded = r?.key === key;
	useEffect(() => {
		if (loaded) panel.current?.scrollIntoView({
			behavior: reduced() ? "auto" : "smooth",
			block: "start"
		});
	}, [loaded, key]);
	if (!doc) return null;
	const data = loaded ? r.data : null;
	return /* @__PURE__ */ jsxs("section", {
		className: "reading-panel",
		id: "reading-panel",
		ref: panel,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "row",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "eyebrow",
						children: "Reading inside gothik"
					}),
					/* @__PURE__ */ jsx("span", { className: "spacer" }),
					/* @__PURE__ */ jsx("a", {
						className: "btn sm ghost",
						href: doc.url,
						target: "_blank",
						rel: "noopener",
						children: "Original ↗"
					}),
					/* @__PURE__ */ jsx(Link$1, {
						className: "btn sm ghost",
						href: href.article(lessonId),
						scroll: false,
						children: "Close"
					})
				]
			}),
			/* @__PURE__ */ jsx("h3", { children: doc.title }),
			/* @__PURE__ */ jsx("div", {
				className: "reading-body",
				children: !loaded ? /* @__PURE__ */ jsx("p", {
					className: "dim",
					children: "Loading…"
				}) : !data?.html ? /* @__PURE__ */ jsxs("p", {
					className: "dim",
					children: ["This document is not bundled. ", /* @__PURE__ */ jsx("a", {
						href: doc.url,
						rel: "noopener",
						target: "_blank",
						children: "Open the original ↗"
					})]
				}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", { dangerouslySetInnerHTML: { __html: data.html } }), data.more && /* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsxs(Link$1, {
					className: "btn sm",
					href: href.article(lessonId, doc.id) + "&full=1",
					scroll: false,
					children: [
						"Show the whole document (",
						data.total,
						" sections)"
					]
				}) })] })
			})
		]
	});
}
//#endregion
//#region src/go/components/learn/Article.tsx
var html = (s) => ({ dangerouslySetInnerHTML: { __html: md(s) } });
function Article({ lesson: l, prog, prev, next }) {
	const explain = l.steps.find((s) => s.type === "explain");
	const deeper = l.deeper || [];
	const docChip = (s) => {
		const d = D.doc(s);
		return d && /* @__PURE__ */ jsx(Link$1, {
			className: "chip",
			href: href.article(l.id, s),
			title: d.title,
			scroll: false,
			children: clip(d.title.split(" — ")[0], 34)
		}, s);
	};
	return /* @__PURE__ */ jsxs("article", {
		className: "article",
		children: [
			/* @__PURE__ */ jsxs("nav", {
				className: "crumbs mono",
				children: [
					/* @__PURE__ */ jsx(Link$1, {
						href: href.articles,
						children: "academy"
					}),
					" / ",
					/* @__PURE__ */ jsx("span", {
						style: { color: TRACK_HUE[l.track] },
						children: (D.track(l.track)?.title || (l.track === "X" ? "Imported lessons" : "")).toLowerCase()
					}),
					" / ",
					l.id.toLowerCase()
				]
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "mono",
				children: l.title.toLowerCase()
			}),
			/* @__PURE__ */ jsx("p", {
				className: "lead",
				...html(l.hook)
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "row",
				style: {
					flexWrap: "wrap",
					marginBottom: 24
				},
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "badge " + l.level.toLowerCase(),
						children: l.level
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "chip",
						children: [l.estimatedMinutes || 5, " min"]
					}),
					/* @__PURE__ */ jsx(DoneChip, { id: l.id }),
					/* @__PURE__ */ jsx("span", { className: "spacer" }),
					/* @__PURE__ */ jsxs(Link$1, {
						className: "btn sm primary",
						href: href.lesson(l.id),
						children: ["Open in the lab ", /* @__PURE__ */ jsx(Icon, { name: "arrow" })]
					})
				]
			}),
			prog && /* @__PURE__ */ jsxs("figure", {
				className: "art-fig",
				children: [/* @__PURE__ */ jsx(MiniPlayer, {
					source: prog.source,
					autoplay: false,
					startAt: "end",
					open: {
						href: href.lesson(l.id),
						label: "Full lab"
					}
				}), /* @__PURE__ */ jsxs("figcaption", {
					className: "dim",
					children: [
						prog.goal || "",
						prog.watch && /* @__PURE__ */ jsxs(Fragment$1, { children: [
							" ",
							/* @__PURE__ */ jsx("b", { children: "Watch for:" }),
							" ",
							/* @__PURE__ */ jsx("span", { ...html(prog.watch) })
						] }),
						" Edit the code and it re-runs."
					]
				})]
			}),
			/* @__PURE__ */ jsx("h2", { children: "The idea" }),
			/* @__PURE__ */ jsx("p", { ...html(explain?.text || "") }),
			!!l.goals?.length && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("h2", { children: "What you will be able to do" }), /* @__PURE__ */ jsx("ul", { children: l.goals.map((g, i) => /* @__PURE__ */ jsx("li", { ...html(g) }, i)) })] }),
			!!l.pitfalls?.length && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("h2", { children: "Looks right, but…" }), l.pitfalls.map((p, i) => /* @__PURE__ */ jsxs("div", {
				className: "callout",
				children: [/* @__PURE__ */ jsxs("strong", { children: [
					"“",
					/* @__PURE__ */ jsx("span", { ...html(p.claim) }),
					"”"
				] }), /* @__PURE__ */ jsx("p", { ...html(p.explanation) })]
			}, i))] }),
			!!l.claims?.length && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("h2", { children: "What the sources say" }), l.claims.map((c, i) => /* @__PURE__ */ jsxs("div", {
				className: "claim" + (c.model ? " model" : ""),
				children: [/* @__PURE__ */ jsx("p", { children: c.text }), /* @__PURE__ */ jsxs("div", {
					className: "sources",
					children: [c.model && /* @__PURE__ */ jsx("span", {
						className: "chip model",
						children: "simplified model"
					}), (c.sources || []).map(docChip)]
				})]
			}, i))] }),
			/* @__PURE__ */ jsx("h2", { children: "Check yourself" }),
			/* @__PURE__ */ jsx(ArticleQuiz, { lesson: l }),
			/* @__PURE__ */ jsx("h2", { children: "Go deeper" }),
			/* @__PURE__ */ jsx("ul", {
				className: "deeper",
				children: deeper.map((d) => {
					const doc = D.doc(d.source);
					return doc && /* @__PURE__ */ jsxs("li", { children: [
						/* @__PURE__ */ jsx(Link$1, {
							href: href.article(l.id, doc.id),
							scroll: false,
							children: doc.title
						}),
						" ",
						/* @__PURE__ */ jsx("span", {
							className: "faint mono",
							children: new URL(doc.url).hostname
						})
					] }, doc.id);
				})
			}),
			/* @__PURE__ */ jsx(Suspense, { children: /* @__PURE__ */ jsx(ReadingPanel, { lessonId: l.id }) }),
			/* @__PURE__ */ jsxs("nav", {
				className: "art-nav",
				children: [prev ? /* @__PURE__ */ jsxs(Link$1, {
					className: "card",
					href: href.article(prev.id),
					children: [/* @__PURE__ */ jsxs("span", {
						className: "faint mono",
						children: ["← ", prev.id]
					}), /* @__PURE__ */ jsx("strong", { children: prev.title })]
				}) : /* @__PURE__ */ jsx("span", {}), next && /* @__PURE__ */ jsxs(Link$1, {
					className: "card",
					href: href.article(next.id),
					style: { textAlign: "right" },
					children: [/* @__PURE__ */ jsxs("span", {
						className: "faint mono",
						children: [next.id, " →"]
					}), /* @__PURE__ */ jsx("strong", { children: next.title })]
				})]
			})
		]
	});
}
//#endregion
//#region src/go/components/learn/ImportedArticle.tsx
function ImportedArticle({ id }) {
	const { lessons, programs } = useCatalog(), i = lessons.findIndex((l) => l.id === id);
	if (!useHydrated()) return null;
	if (i < 0) return /* @__PURE__ */ jsxs("div", {
		className: "page empty",
		children: [
			/* @__PURE__ */ jsx("h3", { children: "No such article." }),
			/* @__PURE__ */ jsx("p", { children: "It may belong to a lesson pack that is not installed in this browser." }),
			/* @__PURE__ */ jsx(Link$1, {
				className: "btn primary",
				href: href.articles,
				children: "All articles"
			})
		]
	});
	const l = lessons[i];
	return /* @__PURE__ */ jsx(Article, {
		lesson: l,
		prog: programs.find((p) => p.id === l.examples?.[0]),
		prev: lessons[i - 1],
		next: lessons[i + 1]
	});
}
//#endregion
//#region src/go/pages/ArticlePage.tsx
function ArticlePage() {
	const { id = "" } = (0, import_dist.useParams)(), i = D.lessonIndex(id), l = D.lessons[i];
	if (!l) return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsx(ImportedArticle, { id }) });
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsx(Article, {
		lesson: l,
		prog: D.program(l.examples?.[0]),
		prev: D.lessons[i - 1],
		next: D.lessons[i + 1]
	}) });
}
//#endregion
//#region src/go/components/practice/SectionTabs.tsx
var SECTIONS = {
	practice: [
		[
			"gotchas",
			href.gotchas,
			"Gotchas"
		],
		[
			"interview",
			href.interview,
			"Interview questions"
		],
		[
			"puzzle",
			href.puzzle,
			"Daily puzzle"
		]
	],
	reference: [
		[
			"glossary",
			href.glossary,
			"Glossary"
		],
		[
			"reading",
			href.reading,
			"Reading"
		],
		[
			"internals",
			href.internals(),
			"Internals labs"
		]
	]
};
function SectionTabs({ section, active }) {
	return /* @__PURE__ */ jsx("nav", {
		className: "seg lab-tabs section-tabs",
		"aria-label": section === "practice" ? "Practice" : "Reference",
		children: SECTIONS[section].map(([k, to, label]) => /* @__PURE__ */ jsx(Link$1, {
			href: to,
			"aria-current": k === active ? "page" : void 0,
			children: label
		}, k))
	});
}
//#endregion
//#region src/go/components/reference/Shelf.tsx
var lastQuery$1 = "";
function Shelf() {
	const [q, setQ] = useState(lastQuery$1), [hits, setHits] = useState({
		q: "",
		map: /* @__PURE__ */ new Map()
	});
	const s = q.trim().toLowerCase();
	useEffect(() => {
		lastQuery$1 = q;
		if (s.length < 3) return;
		let on = true;
		const t = setTimeout(() => {
			searchShelf(s, D.corpus).then((list) => {
				if (on) setHits({
					q: s,
					map: new Map(list.map((x) => [x.id, x.snip]))
				});
			}).catch(() => {});
		}, 160);
		return () => {
			on = false;
			clearTimeout(t);
		};
	}, [q, s]);
	const full = s.length >= 3 && hits.q === s ? hits.map : null;
	const groups = /* @__PURE__ */ new Map();
	for (const d of D.corpus) {
		const hitTitle = !s || d.title.toLowerCase().includes(s) || (d.topic + "/" + d.subtag).includes(s);
		const snip = full?.get(d.id);
		if (!hitTitle && snip == null) continue;
		const k = d.topic + " / " + d.subtag;
		if (!groups.has(k)) groups.set(k, []);
		groups.get(k).push({
			d,
			snip: !hitTitle && snip ? snip : ""
		});
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "page",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "page-head",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "mono faint",
						children: "// reading"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "mono",
						children: "the sources, in one place."
					}),
					/* @__PURE__ */ jsxs("p", { children: [D.corpus.length, " documents from go.dev, the Go source tree and long-form articles that the lessons cite. Search titles and full text."] }),
					/* @__PURE__ */ jsx("input", {
						className: "input",
						id: "read-search",
						type: "search",
						placeholder: "Search all documents (e.g. mcache, work stealing)…",
						value: q,
						onChange: (e) => setQ(e.target.value),
						style: { maxWidth: 420 },
						"aria-label": "Search documents"
					})
				]
			}),
			/* @__PURE__ */ jsx(SectionTabs, {
				section: "reference",
				active: "reading"
			}),
			/* @__PURE__ */ jsx("div", {
				id: "read-list",
				children: groups.size ? [...groups].map(([k, ds]) => /* @__PURE__ */ jsxs("section", {
					className: "read-group",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "mono",
						children: k
					}), ds.map(({ d, snip }) => /* @__PURE__ */ jsxs(Link$1, {
						className: "read-row",
						href: href.doc(d.id),
						children: [
							/* @__PURE__ */ jsx("strong", { children: d.title }),
							/* @__PURE__ */ jsx("span", {
								className: "faint mono",
								children: new URL(d.url).hostname
							}),
							snip && /* @__PURE__ */ jsx("span", {
								className: "dim snip",
								children: snip
							})
						]
					}, d.id))]
				}, k)) : /* @__PURE__ */ jsxs("div", {
					className: "empty",
					children: [/* @__PURE__ */ jsx("h3", { children: "Nothing found." }), /* @__PURE__ */ jsx("p", { children: "Try a shorter word." })]
				})
			})
		]
	});
}
//#endregion
//#region src/go/pages/Reading.tsx
function Reading() {
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsx(Shelf, {}) });
}
//#endregion
//#region src/go/components/reference/FullRedirect.tsx
function FullRedirect({ to }) {
	const router = useRouter();
	useEffect(() => {
		if (new URLSearchParams(location.search).get("full") === "1") router.replace(to);
	}, [router, to]);
	return null;
}
//#endregion
//#region src/go/components/reference/DocPage.tsx
function DocPage({ doc, full }) {
	const lesson = D.lessons.find((l) => (l.sources || []).includes(doc.id));
	const key = doc.id + (full ? "/full" : "");
	const [got, setGot] = useState(null);
	useEffect(() => {
		let on = true;
		readingOf(doc, !doc.section || full).catch(() => null).then((r) => {
			if (on) setGot({
				key,
				r
			});
		});
		return () => {
			on = false;
		};
	}, [
		doc,
		full,
		key
	]);
	const r = got?.key === key ? got.r : void 0;
	return /* @__PURE__ */ jsxs(View, { children: [!full && doc.section && /* @__PURE__ */ jsx(FullRedirect, { to: href.doc(doc.id, true) }), /* @__PURE__ */ jsxs("article", {
		className: "article",
		children: [
			/* @__PURE__ */ jsxs("nav", {
				className: "crumbs mono",
				children: [
					/* @__PURE__ */ jsx(Link$1, {
						href: href.reading,
						children: "reading"
					}),
					" / ",
					doc.topic + "/" + doc.subtag
				]
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "mono",
				style: { fontSize: 24 },
				children: doc.title
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "row",
				style: {
					margin: "12px 0 24px",
					flexWrap: "wrap"
				},
				children: [
					/* @__PURE__ */ jsx("a", {
						className: "btn sm",
						href: doc.url,
						target: "_blank",
						rel: "noopener",
						children: "Original ↗"
					}),
					lesson && /* @__PURE__ */ jsxs(Link$1, {
						className: "btn sm ghost",
						href: href.article(lesson.id),
						children: ["Related: ", lesson.title]
					}),
					/* @__PURE__ */ jsx("span", {
						className: "faint",
						style: { fontSize: 12 },
						children: doc.licenceNote || ""
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "reading-body",
				children: r === void 0 ? /* @__PURE__ */ jsx("p", {
					className: "dim",
					children: "Loading…"
				}) : r ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
					style: { display: "contents" },
					dangerouslySetInnerHTML: { __html: r.html }
				}), r.more && /* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsxs(Link$1, {
					className: "btn sm",
					href: href.doc(doc.id, true),
					children: [
						"Show the whole document (",
						r.total,
						" sections)"
					]
				}) })] }) : /* @__PURE__ */ jsxs("p", {
					className: "dim",
					children: ["This document is not bundled. ", /* @__PURE__ */ jsx("a", {
						href: doc.url,
						rel: "noopener",
						target: "_blank",
						children: "Open the original ↗"
					})]
				})
			})
		]
	})] });
}
//#endregion
//#region src/go/pages/NotFound.tsx
function NotFound() {
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("div", {
		className: "page empty",
		children: [
			/* @__PURE__ */ jsx("h3", { children: "That page doesn't exist." }),
			/* @__PURE__ */ jsx("p", { children: "The link may be old or mistyped." }),
			/* @__PURE__ */ jsx(Link$1, {
				className: "btn primary",
				href: href.learn,
				children: "Go to Learn"
			})
		]
	}) });
}
//#endregion
//#region src/go/pages/DocumentPage.tsx
function DocumentPage({ full = false }) {
	const doc = D.doc((0, import_dist.useParams)().id || "");
	if (!doc || full && !doc.section) return /* @__PURE__ */ jsx(NotFound, {});
	return /* @__PURE__ */ jsx(DocPage, {
		doc,
		full
	});
}
//#endregion
//#region src/go/components/reference/Glossary.tsx
var termId = (term) => "term-" + term.replace(/\W+/g, "-");
var terms = [...D.glossary].sort((a, b) => a.term.localeCompare(b.term));
var lastQuery = "";
function focusTerm() {
	let term = "";
	try {
		term = decodeURIComponent(location.hash.slice(1));
	} catch {
		return;
	}
	const n = term && document.getElementById(termId(term));
	if (!n) return;
	n.scrollIntoView({ block: "center" });
	n.classList.add("flash");
	setTimeout(() => n.classList.remove("flash"), 1400);
}
function Glossary() {
	const hood = useSettings().depth === "hood";
	const [q, setQ] = useState(lastQuery);
	useEffect(() => {
		lastQuery = q;
	}, [q]);
	useEffect(() => {
		focusTerm();
		const nav = globalThis.navigation;
		const later = () => setTimeout(focusTerm, 60);
		addEventListener("hashchange", later);
		nav?.addEventListener("navigatesuccess", later);
		return () => {
			removeEventListener("hashchange", later);
			nav?.removeEventListener("navigatesuccess", later);
		};
	}, []);
	const s = q.trim().toLowerCase();
	const list = terms.filter((g) => !s || g.term.toLowerCase().includes(s) || String(g.beginner || "").toLowerCase().includes(s));
	return /* @__PURE__ */ jsxs("div", {
		className: "page",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "page-head",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "mono faint",
						children: "// glossary"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "mono",
						children: "words, plainly."
					}),
					/* @__PURE__ */ jsxs("p", { children: [
						D.glossary.length,
						" terms. The wording follows the ",
						/* @__PURE__ */ jsx("b", { children: hood ? "under the hood" : "simple words" }),
						" setting."
					] }),
					/* @__PURE__ */ jsxs("div", {
						className: "row",
						children: [/* @__PURE__ */ jsx("input", {
							className: "input",
							id: "gloss-search",
							type: "search",
							placeholder: "Find a term…",
							value: q,
							onChange: (e) => setQ(e.target.value),
							style: {
								maxWidth: 320,
								flex: 1
							},
							"aria-label": "Find a term"
						}), /* @__PURE__ */ jsxs("div", {
							className: "seg",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								"aria-pressed": !hood,
								onClick: () => setSetting("depth", "simple"),
								children: "Simple"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								"aria-pressed": hood,
								onClick: () => setSetting("depth", "hood"),
								children: "Precise"
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ jsx(SectionTabs, {
				section: "reference",
				active: "glossary"
			}),
			/* @__PURE__ */ jsx("dl", {
				className: "gloss",
				id: "gloss",
				children: list.length ? list.map((g) => {
					const l = D.lesson(String(g.firstLesson || ""));
					return /* @__PURE__ */ jsxs("div", {
						className: "gloss-item",
						id: termId(g.term),
						children: [/* @__PURE__ */ jsx("dt", {
							className: "mono",
							children: g.term
						}), /* @__PURE__ */ jsxs("dd", { children: [String((hood ? g.precise : g.beginner) ?? ""), l && /* @__PURE__ */ jsxs(Fragment$1, { children: [" ", /* @__PURE__ */ jsxs(Link$1, {
							href: href.lesson(l.id),
							className: "faint",
							children: [
								"first in ",
								l.id,
								" →"
							]
						})] })] })]
					}, g.term);
				}) : /* @__PURE__ */ jsx("div", {
					className: "empty",
					children: /* @__PURE__ */ jsx("h3", { children: "No such term yet." })
				})
			})
		]
	});
}
//#endregion
//#region src/go/pages/GlossaryPage.tsx
function GlossaryPage() {
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsx(Glossary, {}) });
}
//#endregion
//#region src/go/components/practice/LabLink.tsx
var SEENKEY = "gothik-gotchas-seen-v1";
function LabLink({ source, seen }) {
	const [to, setTo] = useState(href.playground);
	useEffect(() => {
		let on = true;
		pack(source).then((c) => {
			if (on) setTo(href.shared(c));
		});
		if (seen) {
			const s = new Set(store.get(SEENKEY, null) || []);
			if (!s.has(seen)) store.set(SEENKEY, [...s, seen]);
		}
		return () => {
			on = false;
		};
	}, [source, seen]);
	return /* @__PURE__ */ jsxs(Link$1, {
		className: "btn sm",
		id: "gotcha-lab",
		href: to,
		children: ["Open in the lab ", /* @__PURE__ */ jsx(Icon, { name: "arrow" })]
	});
}
//#endregion
//#region src/go/components/practice/Practice.tsx
var hue = (lesson) => TRACK_HUE[D.lesson(lesson)?.track || ""] || "var(--accent)";
function PracticeGrid({ tab, title, intro, cards }) {
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("div", {
		className: "page",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "page-head",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "mono faint",
						children: "// " + tab
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "mono",
						children: title
					}),
					/* @__PURE__ */ jsx("p", { children: intro })
				]
			}),
			/* @__PURE__ */ jsx(SectionTabs, {
				section: "practice",
				active: tab
			}),
			/* @__PURE__ */ jsx("div", {
				className: "acad-grid stagger",
				children: cards.map((c) => /* @__PURE__ */ jsxs(Link$1, {
					className: "acad-card",
					href: c.href,
					style: { ["--hue"]: hue(c.lesson) },
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "mono faint",
							children: c.meta
						}),
						/* @__PURE__ */ jsx("strong", { children: c.title }),
						/* @__PURE__ */ jsx("span", {
							className: "dim",
							children: c.text
						})
					]
				}, c.href))
			})
		]
	}) });
}
function PracticeDetail({ crumb, crumbHref, item, lead, intro, summary, answer, prints, crash, prev, next, seen }) {
	const l = D.lesson(item.lesson);
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("article", {
		className: "article",
		children: [
			/* @__PURE__ */ jsxs("nav", {
				className: "crumbs mono",
				children: [
					/* @__PURE__ */ jsx(Link$1, {
						href: crumbHref,
						children: crumb
					}),
					" / ",
					item.id.replace(/^iq-/, "")
				]
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "mono",
				children: item.title.toLowerCase()
			}),
			/* @__PURE__ */ jsx("p", {
				className: "lead gotcha-claim",
				children: lead
			}),
			/* @__PURE__ */ jsx("p", { children: intro }),
			/* @__PURE__ */ jsx("figure", {
				className: "art-fig",
				children: /* @__PURE__ */ jsx(MiniPlayer, {
					source: item.source,
					autoplay: false,
					output: true
				}, item.id)
			}),
			/* @__PURE__ */ jsxs("details", {
				className: "why",
				children: [
					/* @__PURE__ */ jsx("summary", { children: summary }),
					/* @__PURE__ */ jsx("p", { children: answer }),
					/* @__PURE__ */ jsx("p", { children: prints }),
					/* @__PURE__ */ jsx("pre", {
						className: "code-block",
						children: item.expected || "(nothing)"
					}),
					item.panics && /* @__PURE__ */ jsx("p", { children: crash })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "row",
				style: {
					marginTop: 20,
					flexWrap: "wrap"
				},
				children: [/* @__PURE__ */ jsx(LabLink, {
					source: item.source,
					seen: seen ? item.id : void 0
				}), l && /* @__PURE__ */ jsxs(Link$1, {
					className: "btn sm ghost",
					href: href.lesson(l.id),
					children: [
						"Lesson ",
						l.id,
						": ",
						l.title
					]
				})]
			}),
			/* @__PURE__ */ jsxs("nav", {
				className: "art-nav",
				children: [prev ? /* @__PURE__ */ jsxs(Link$1, {
					className: "card",
					href: prev.href,
					children: [/* @__PURE__ */ jsx("span", {
						className: "faint mono",
						children: "← previous"
					}), /* @__PURE__ */ jsx("strong", { children: prev.title })]
				}) : /* @__PURE__ */ jsx("span", {}), next && /* @__PURE__ */ jsxs(Link$1, {
					className: "card",
					href: next.href,
					style: { textAlign: "right" },
					children: [/* @__PURE__ */ jsx("span", {
						className: "faint mono",
						children: "next →"
					}), /* @__PURE__ */ jsx("strong", { children: next.title })]
				})]
			})
		]
	}) });
}
//#endregion
//#region src/go/pages/Gotchas.tsx
function Gotchas() {
	return /* @__PURE__ */ jsx(PracticeGrid, {
		tab: "gotchas",
		title: "looks right, runs wrong.",
		intro: D.gotchas.length + " Go surprises that catch beginners and experienced developers alike. Each one runs on the stage, so you can watch why. Every output was checked against real Go.",
		cards: D.gotchas.map((g) => ({
			href: href.gotcha(g.id),
			lesson: g.lesson,
			meta: g.lesson + (g.panics ? " · crashes" : ""),
			title: g.title,
			text: "“" + g.claim + "”"
		}))
	});
}
//#endregion
//#region src/go/pages/Gotcha.tsx
function Gotcha() {
	const { id } = (0, import_dist.useParams)(), G = D.gotchas, i = G.findIndex((g) => g.id === id), g = G[i];
	if (!g) return /* @__PURE__ */ jsx(NotFound, {});
	const prev = G[i - 1], next = G[i + 1];
	return /* @__PURE__ */ jsx(PracticeDetail, {
		crumb: "gotchas",
		crumbHref: href.gotchas,
		item: g,
		seen: true,
		lead: "You might think: “" + g.claim + "”",
		intro: "Guess what it prints, then press play and step through it.",
		summary: "Why it happens",
		answer: g.why,
		prints: "Go prints:",
		crash: "…and then the program crashes.",
		prev: prev && {
			href: href.gotcha(prev.id),
			title: prev.title
		},
		next: next && {
			href: href.gotcha(next.id),
			title: next.title
		}
	}, g.id);
}
//#endregion
//#region src/go/pages/Interview.tsx
function Interview() {
	return /* @__PURE__ */ jsx(PracticeGrid, {
		tab: "interview",
		title: "go interview questions, answered on the stage.",
		intro: D.interview.length + " questions that come up in Go interviews. Try to answer first, then run the program and watch the answer happen. Every output was checked against real Go.",
		cards: D.interview.map((q) => ({
			href: href.question(q.id),
			lesson: q.lesson,
			meta: q.lesson,
			title: q.title,
			text: q.question
		}))
	});
}
//#endregion
//#region src/go/pages/Question.tsx
function Question() {
	const { id } = (0, import_dist.useParams)(), Q = D.interview, i = Q.findIndex((q) => q.id === id), q = Q[i];
	if (!q) return /* @__PURE__ */ jsx(NotFound, {});
	const prev = Q[i - 1], next = Q[i + 1];
	return /* @__PURE__ */ jsx(PracticeDetail, {
		crumb: "interview",
		crumbHref: href.interview,
		item: {
			...q,
			panics: !!q.panics
		},
		lead: q.question,
		intro: "Say your answer out loud first. Then run the program: " + q.watch.charAt(0).toLowerCase() + q.watch.slice(1),
		summary: "A strong answer",
		answer: q.answer,
		prints: "The program prints:",
		crash: "…and then it crashes, on purpose.",
		prev: prev && {
			href: href.question(prev.id),
			title: prev.title
		},
		next: next && {
			href: href.question(next.id),
			title: next.title
		}
	}, q.id);
}
//#endregion
//#region src/go/components/practice/Puzzle.tsx
var PZKEY = "gothik-puzzle-v1";
var dayNo = (d = /* @__PURE__ */ new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
var PUZZLE_EPOCH = dayNo(new Date(2026, 9, 23));
var norm = (s) => String(s ?? "").replace(/\r/g, "").split("\n").map((x) => x.trim()).join("\n").trim();
function puzzlePool() {
	const gotchas = D.gotchas.filter((g) => !g.panics).map((g) => ({
		source: g.source,
		out: g.expected,
		why: g.why,
		link: href.gotcha(g.id)
	}));
	const programs = D.programs.filter((p) => {
		const o = p.expected?.stdout;
		return o && !p.expected.model && o.length <= 160 && o.split("\n").length <= 6;
	}).map((p) => ({
		source: p.source,
		out: p.expected.stdout,
		why: p.goal || D.lesson(p.lesson)?.steps.find((s) => s.type === "explain")?.text || "",
		link: href.program(p.id)
	}));
	return [...gotchas, ...programs];
}
function streakOf(rec, today) {
	let d = rec.days[today] ? today : today - 1, n = 0;
	while (rec.days[d]?.ok) {
		n++;
		d--;
	}
	return n;
}
function Puzzle() {
	const hydrated = useHydrated();
	const rec = useStored(PZKEY, null) || {
		days: {},
		best: 0
	};
	const [guess, setGuess] = useState("");
	if (!hydrated) return /* @__PURE__ */ jsx("p", {
		className: "mono faint",
		children: "// daily puzzle"
	});
	const pool = puzzlePool(), today = dayNo(), num = today - PUZZLE_EPOCH + 1;
	const pz = pool[(today * 7919 % pool.length + pool.length) % pool.length];
	const mine = rec.days[today], streak = streakOf(rec, today);
	const lock = () => {
		if (!guess.trim()) {
			toast("Type what you think it prints first.");
			return;
		}
		const next = {
			days: {
				...rec.days,
				[today]: {
					ok: norm(guess) === norm(pz.out),
					guess
				}
			},
			best: rec.best || 0
		};
		next.best = Math.max(next.best, streakOf(next, today));
		store.set(PZKEY, next);
	};
	const share = () => copyText("gothik daily #" + num + " " + (mine.ok ? "✅" : "❌") + (streak > 1 ? " 🔥" + streak : "") + "\nWhat does this Go program print? " + location.origin + "/go" + href.puzzle);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("p", {
			className: "mono faint",
			children: "// daily puzzle #" + num
		}),
		/* @__PURE__ */ jsx("h1", {
			className: "mono",
			children: "what does it print?"
		}),
		/* @__PURE__ */ jsx("p", {
			className: "lead",
			children: "One small program a day. Read it, type the exact output, then watch it run."
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "streak",
			id: "pz-stats",
			children: [
				/* @__PURE__ */ jsxs("span", { children: ["streak ", /* @__PURE__ */ jsx("b", { children: streak })] }),
				/* @__PURE__ */ jsxs("span", { children: ["best ", /* @__PURE__ */ jsx("b", { children: rec.best || 0 })] }),
				/* @__PURE__ */ jsxs("span", { children: ["played ", /* @__PURE__ */ jsx("b", { children: Object.keys(rec.days).length })] })
			]
		}),
		!mine && /* @__PURE__ */ jsx(HighlightedCode, {
			source: pz.source,
			className: "code-block",
			style: { marginTop: 16 }
		}),
		/* @__PURE__ */ jsxs("label", {
			className: "field",
			style: { marginTop: 16 },
			children: [/* @__PURE__ */ jsx("span", { children: "Your answer, one line per printed line" }), /* @__PURE__ */ jsx("textarea", {
				className: "input mono",
				id: "pz-guess",
				rows: 4,
				style: {
					height: "auto",
					padding: "8px 10px",
					fontSize: 13
				},
				readOnly: !!mine,
				value: mine ? mine.guess : guess,
				onChange: (e) => setGuess(e.target.value)
			})]
		}),
		!mine && /* @__PURE__ */ jsx("div", {
			className: "row",
			style: { marginTop: 10 },
			children: /* @__PURE__ */ jsx("button", {
				className: "btn primary",
				type: "button",
				id: "pz-lock",
				onClick: lock,
				children: "Lock in"
			})
		}),
		mine && /* @__PURE__ */ jsxs("div", {
			id: "pz-result",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "puzzle-result " + (mine.ok ? "right" : "wrong"),
				children: [
					/* @__PURE__ */ jsx("strong", { children: mine.ok ? "Exactly right." : "Not this time." }),
					/* @__PURE__ */ jsx("span", {
						className: "dim",
						children: "Go prints:"
					}),
					/* @__PURE__ */ jsx("pre", { children: pz.out }),
					pz.why && /* @__PURE__ */ jsx("p", {
						className: "dim",
						children: pz.why
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "row",
						style: { flexWrap: "wrap" },
						children: [
							/* @__PURE__ */ jsxs("button", {
								className: "btn sm primary",
								type: "button",
								id: "pz-share",
								onClick: share,
								children: [/* @__PURE__ */ jsx(Icon, { name: "share" }), "Share result"]
							}),
							/* @__PURE__ */ jsx(Link$1, {
								className: "btn sm ghost",
								href: pz.link,
								children: "Open it in the lab"
							}),
							/* @__PURE__ */ jsx("span", {
								className: "faint",
								style: { fontSize: 12 },
								children: "A new puzzle every day."
							})
						]
					})
				]
			}), /* @__PURE__ */ jsx("figure", {
				className: "art-fig",
				style: { marginTop: 20 },
				children: /* @__PURE__ */ jsx(MiniPlayer, {
					source: pz.source,
					autoplay: false,
					output: true
				})
			})]
		})
	] });
}
//#endregion
//#region src/go/pages/PuzzlePage.tsx
function PuzzlePage() {
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("article", {
		className: "article",
		children: [/* @__PURE__ */ jsx(SectionTabs, {
			section: "practice",
			active: "puzzle"
		}), /* @__PURE__ */ jsx(Puzzle, {})]
	}) });
}
//#endregion
//#region src/go/data/trace-sample.txt?raw
var trace_sample_default = "M=-1 P=-1 G=-1 Sync Time=187032947283136 N=1 Trace=187032947289024 Mono=187032947289041 Wall=2026-10-23T23:44:31.544268+06:00\nM=8607252352 P=-1 G=-1 StateTransition Time=187032947290688 ProcID=0 Undetermined->Running Reason=\"\"\nM=8607252352 P=0 G=-1 StateTransition Time=187032947290944 GoID=1 Undetermined->Running Reason=\"\"\nM=8607252352 P=0 G=1 Metric Time=187032947292416 Name=\"/sched/gomaxprocs:threads\" Value=Value{Uint64(4)}\nM=8607252352 P=0 G=1 RangeBegin Time=187032947292608 Name=\"stop-the-world (start trace)\" Scope=Goroutine(1)\nM=8607252352 P=0 G=1 Metric Time=187032947292736 Name=\"/gc/heap/goal:bytes\" Value=Value{Uint64(4194304)}\nM=8607252352 P=0 G=1 Metric Time=187032947292928 Name=\"/sched/gomaxprocs:threads\" Value=Value{Uint64(4)}\nM=8607252352 P=0 G=1 RangeEnd Time=187032947293312 Name=\"stop-the-world (start trace)\" Scope=Goroutine(1) Attributes=[]\nM=8607252352 P=0 G=1 StateTransition Time=187032947297280 GoID=5 NotExist->Runnable Reason=\"\"\nM=8607252352 P=0 G=1 StateTransition Time=187032947297920 GoID=6 NotExist->Runnable Reason=\"\"\nM=6171897856 P=-1 G=-1 StateTransition Time=187032947298240 ProcID=3 Undetermined->Idle Reason=\"\"\nM=6171897856 P=-1 G=-1 StateTransition Time=187032947298368 ProcID=3 Idle->Running Reason=\"\"\nM=8607252352 P=0 G=1 Metric Time=187032947298816 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2741184)}\nM=6171897856 P=3 G=-1 StateTransition Time=187032947299520 GoID=5 Runnable->Running Reason=\"\"\nM=8607252352 P=0 G=1 StateTransition Time=187032947300608 GoID=7 NotExist->Runnable Reason=\"\"\nM=8607252352 P=0 G=1 StateTransition Time=187032947301120 GoID=8 NotExist->Runnable Reason=\"\"\nM=8607252352 P=0 G=1 StateTransition Time=187032947301376 GoID=9 NotExist->Runnable Reason=\"\"\nM=6171897856 P=3 G=5 Metric Time=187032947302656 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2749360)}\nM=8607252352 P=0 G=1 StateTransition Time=187032947302912 GoID=1 Running->Waiting Reason=\"sync\"\nM=8607252352 P=0 G=-1 StateTransition Time=187032947303232 GoID=9 Runnable->Running Reason=\"\"\nM=6171324416 P=-1 G=-1 StateTransition Time=187032947303424 ProcID=2 Undetermined->Idle Reason=\"\"\nM=6171324416 P=-1 G=-1 StateTransition Time=187032947303488 ProcID=2 Idle->Running Reason=\"\"\nM=8607252352 P=0 G=9 StateTransition Time=187032947303616 GoID=9 Running->Waiting Reason=\"chan receive\"\nM=8607252352 P=0 G=-1 StateTransition Time=187032947303808 GoID=6 Runnable->Running Reason=\"\"\nM=8607252352 P=0 G=6 StateTransition Time=187032947304384 GoID=6 Running->Waiting Reason=\"chan receive\"\nM=8607252352 P=0 G=-1 StateTransition Time=187032947304512 GoID=8 Runnable->Running Reason=\"\"\nM=6171324416 P=2 G=-1 StateTransition Time=187032947305024 GoID=7 Runnable->Running Reason=\"\"\nM=6171324416 P=2 G=7 Metric Time=187032947305728 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2757520)}\nM=8607252352 P=0 G=8 StateTransition Time=187032947305729 GoID=9 Waiting->Runnable Reason=\"\"\nM=8607252352 P=0 G=8 StateTransition Time=187032947305984 GoID=8 Running->Waiting Reason=\"sleep\"\nM=8607252352 P=0 G=-1 StateTransition Time=187032947306240 GoID=9 Runnable->Running Reason=\"\"\nM=6171897856 P=3 G=5 Metric Time=187032947306432 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2765712)}\nM=8607252352 P=0 G=9 StateTransition Time=187032947306496 GoID=9 Running->Waiting Reason=\"chan receive\"\nM=8607252352 P=0 G=-1 StateTransition Time=187032947307072 ProcID=0 Running->Idle Reason=\"\"\nM=6171897856 P=3 G=5 StateTransition Time=187032947307073 GoID=5 Running->Waiting Reason=\"chan receive\"\nM=6171324416 P=2 G=7 StateTransition Time=187032947307074 GoID=7 Running->Syscall Reason=\"\"\nM=6171897856 P=3 G=-1 StateTransition Time=187032947307392 ProcID=3 Running->Idle Reason=\"\"\nM=6170750976 P=-1 G=-1 StateTransition Time=187032947311104 ProcID=1 Undetermined->Idle Reason=\"\"\nM=6170750976 P=-1 G=-1 StateTransition Time=187032947311168 ProcID=1 Idle->Running Reason=\"\"\nM=6170750976 P=1 G=-1 StateTransition Time=187032947311872 ProcID=1 Running->Idle Reason=\"\"\nM=6171324416 P=2 G=7 StateTransition Time=187032947328448 GoID=7 Syscall->Running Reason=\"\"\nM=6171324416 P=2 G=7 StateTransition Time=187032947329216 GoID=7 Running->Syscall Reason=\"\"\nM=6171324416 P=2 G=7 StateTransition Time=187032947334336 GoID=7 Syscall->Running Reason=\"\"\nM=6171324416 P=2 G=7 StateTransition Time=187032947334656 GoID=7 Running->Waiting Reason=\"system goroutine wait\"\nM=6171324416 P=2 G=-1 StateTransition Time=187032947335360 ProcID=2 Running->Idle Reason=\"\"\nM=8607252352 P=-1 G=-1 StateTransition Time=187032947434816 ProcID=2 Idle->Running Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947435520 GoID=8 Waiting->Runnable Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947436800 GoID=8 Runnable->Running Reason=\"\"\nM=8607252352 P=2 G=8 StateTransition Time=187032947437056 GoID=9 Waiting->Runnable Reason=\"\"\nM=8607252352 P=2 G=8 StateTransition Time=187032947437184 GoID=8 Running->Waiting Reason=\"sleep\"\nM=6171324416 P=-1 G=-1 StateTransition Time=187032947438272 ProcID=1 Idle->Running Reason=\"\"\nM=8607252352 P=2 G=-1 Metric Time=187032947440448 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2773904)}\nM=8607252352 P=2 G=-1 StateTransition Time=187032947440832 GoID=9 Runnable->Running Reason=\"\"\nM=8607252352 P=2 G=9 StateTransition Time=187032947441024 GoID=9 Running->Waiting Reason=\"chan receive\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947441088 ProcID=2 Running->Idle Reason=\"\"\nM=6171324416 P=1 G=-1 StateTransition Time=187032947445248 ProcID=1 Running->Idle Reason=\"\"\nM=8607252352 P=-1 G=-1 StateTransition Time=187032947564032 ProcID=1 Idle->Running Reason=\"\"\nM=8607252352 P=1 G=-1 StateTransition Time=187032947564672 GoID=8 Waiting->Runnable Reason=\"\"\nM=8607252352 P=1 G=-1 StateTransition Time=187032947565952 GoID=8 Runnable->Running Reason=\"\"\nM=8607252352 P=1 G=8 StateTransition Time=187032947566400 GoID=9 Waiting->Runnable Reason=\"\"\nM=8607252352 P=1 G=8 StateTransition Time=187032947566592 GoID=8 Running->Waiting Reason=\"sleep\"\nM=6171324416 P=-1 G=-1 StateTransition Time=187032947567616 ProcID=2 Idle->Running Reason=\"\"\nM=8607252352 P=1 G=-1 Metric Time=187032947569408 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2782096)}\nM=8607252352 P=1 G=-1 StateTransition Time=187032947569664 GoID=9 Runnable->Running Reason=\"\"\nM=8607252352 P=1 G=9 StateTransition Time=187032947569920 GoID=9 Running->Waiting Reason=\"chan receive\"\nM=8607252352 P=1 G=-1 StateTransition Time=187032947570048 ProcID=1 Running->Idle Reason=\"\"\nM=6171324416 P=2 G=-1 StateTransition Time=187032947575552 ProcID=2 Running->Idle Reason=\"\"\nM=8607252352 P=-1 G=-1 StateTransition Time=187032947692800 ProcID=2 Idle->Running Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947693248 GoID=8 Waiting->Runnable Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947693952 GoID=8 Runnable->Running Reason=\"\"\nM=8607252352 P=2 G=8 StateTransition Time=187032947694144 GoID=9 Waiting->Runnable Reason=\"\"\nM=8607252352 P=2 G=8 StateTransition Time=187032947694272 GoID=8 Running->Waiting Reason=\"sleep\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947694528 GoID=9 Runnable->Running Reason=\"\"\nM=8607252352 P=2 G=9 StateTransition Time=187032947694656 GoID=9 Running->Waiting Reason=\"chan receive\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947694720 ProcID=2 Running->Idle Reason=\"\"\nM=6171324416 P=-1 G=-1 StateTransition Time=187032947695488 ProcID=1 Idle->Running Reason=\"\"\nM=6171324416 P=1 G=-1 StateTransition Time=187032947695872 ProcID=1 Running->Idle Reason=\"\"\nM=8607252352 P=-1 G=-1 StateTransition Time=187032947822208 ProcID=1 Idle->Running Reason=\"\"\nM=8607252352 P=1 G=-1 StateTransition Time=187032947822528 GoID=8 Waiting->Runnable Reason=\"\"\nM=8607252352 P=1 G=-1 StateTransition Time=187032947823488 GoID=8 Runnable->Running Reason=\"\"\nM=8607252352 P=1 G=8 StateTransition Time=187032947823680 GoID=9 Waiting->Runnable Reason=\"\"\nM=8607252352 P=1 G=8 StateTransition Time=187032947823744 GoID=8 Running->Waiting Reason=\"sleep\"\nM=8607252352 P=1 G=-1 StateTransition Time=187032947823872 GoID=9 Runnable->Running Reason=\"\"\nM=8607252352 P=1 G=9 StateTransition Time=187032947824000 GoID=9 Running->Waiting Reason=\"chan receive\"\nM=8607252352 P=1 G=-1 StateTransition Time=187032947824064 ProcID=1 Running->Idle Reason=\"\"\nM=6171324416 P=-1 G=-1 StateTransition Time=187032947825856 ProcID=2 Idle->Running Reason=\"\"\nM=6171324416 P=2 G=-1 StateTransition Time=187032947826176 ProcID=2 Running->Idle Reason=\"\"\nM=8607252352 P=-1 G=-1 StateTransition Time=187032947952448 ProcID=2 Idle->Running Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947952832 GoID=8 Waiting->Runnable Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947954816 GoID=8 Runnable->Running Reason=\"\"\nM=8607252352 P=2 G=8 StateTransition Time=187032947955200 GoID=9 Waiting->Runnable Reason=\"\"\nM=8607252352 P=2 G=8 StateTransition Time=187032947955328 GoID=8 Running->NotExist Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947955712 GoID=9 Runnable->Running Reason=\"\"\nM=8607252352 P=2 G=9 StateTransition Time=187032947956224 GoID=1 Waiting->Runnable Reason=\"\"\nM=8607252352 P=2 G=9 StateTransition Time=187032947956288 GoID=9 Running->NotExist Reason=\"\"\nM=8607252352 P=2 G=-1 StateTransition Time=187032947956352 GoID=1 Runnable->Running Reason=\"\"\nM=6171324416 P=-1 G=-1 StateTransition Time=187032947956864 ProcID=1 Idle->Running Reason=\"\"\nM=6171324416 P=1 G=-1 StateTransition Time=187032947957312 ProcID=1 Running->Idle Reason=\"\"\nM=8607252352 P=2 G=1 Metric Time=187032947957313 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2790048)}\nM=8607252352 P=2 G=1 Metric Time=187032947958464 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2798240)}\nM=8607252352 P=2 G=1 Metric Time=187032947960320 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2806432)}\nM=8607252352 P=2 G=1 Metric Time=187032947961152 Name=\"/memory/classes/heap/objects:bytes\" Value=Value{Uint64(2814624)}\nM=-1 P=-1 G=-1 StateTransition Time=187032947962560 GoID=2 Undetermined->Waiting Reason=\"\"\nM=-1 P=-1 G=-1 StateTransition Time=187032947962624 GoID=3 Undetermined->Waiting Reason=\"\"\nM=-1 P=-1 G=-1 StateTransition Time=187032947962688 GoID=4 Undetermined->Waiting Reason=\"\"\nM=-1 P=-1 G=-1 StateTransition Time=187032947962752 GoID=17 Undetermined->Waiting Reason=\"\"\nM=-1 P=-1 G=-1 StateTransition Time=187032947962816 GoID=18 Undetermined->Waiting Reason=\"\"\nM=-1 P=-1 G=-1 Sync Time=187032947962817 N=2";
//#endregion
//#region src/go/components/labs/Labs.tsx
function useLabs() {
	const [m, setM] = useState(null);
	useEffect(() => {
		let on = true;
		loadLabs().then((x) => {
			if (on) setM(x);
		});
		return () => {
			on = false;
		};
	}, []);
	return m;
}
var ModelNote = ({ children }) => /* @__PURE__ */ jsxs("p", {
	className: "callout model",
	style: { marginTop: 16 },
	children: [/* @__PURE__ */ jsx("strong", { children: "Simplified model" }), children]
});
/** A step slider shared by the step-based models. Remount it (key) when the steps change. */
function Stepper({ steps, start = 0, draw }) {
	const [i, setI] = useState(start);
	const show = (n) => setI(Math.max(0, Math.min(steps.length - 1, n)));
	const { cap, fig } = draw(steps[i], i);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "row lab-steps",
			children: [
				/* @__PURE__ */ jsx("button", {
					className: "icon-btn",
					type: "button",
					"aria-label": "Previous step",
					onClick: () => show(i - 1),
					children: /* @__PURE__ */ jsx(Icon, { name: "prev" })
				}),
				/* @__PURE__ */ jsx("input", {
					type: "range",
					min: 0,
					max: Math.max(0, steps.length - 1),
					value: i,
					"aria-label": "Step",
					style: {
						flex: 1,
						accentColor: "var(--accent)"
					},
					onChange: (e) => show(Number(e.target.value))
				}),
				/* @__PURE__ */ jsx("button", {
					className: "icon-btn",
					type: "button",
					"aria-label": "Next step",
					onClick: () => show(i + 1),
					children: /* @__PURE__ */ jsx(Icon, { name: "next" })
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "mono faint lab-pos",
					children: [
						i + 1,
						"/",
						steps.length
					]
				})
			]
		}),
		/* @__PURE__ */ jsx("div", {
			className: "lab-cap",
			"aria-live": "polite",
			children: cap
		}),
		/* @__PURE__ */ jsx("div", {
			className: "lab-fig",
			children: fig
		})
	] });
}
function LabStrings() {
	const L = useLabs(), [text, setText] = useState("héllo, 世界 🙂");
	const u = L?.GothikLabModels.utf8(text);
	const bytesOf = (k) => u.bytes.filter((b) => b.rune === k);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("label", {
			className: "field",
			children: [/* @__PURE__ */ jsx("span", { children: "A Go string" }), /* @__PURE__ */ jsx("input", {
				className: "input mono",
				id: "lab-str",
				value: text,
				maxLength: 120,
				"aria-label": "Text to encode",
				onChange: (e) => setText(e.target.value)
			})]
		}),
		/* @__PURE__ */ jsx("div", {
			id: "lab-str-out",
			"aria-live": "polite",
			children: u && /* @__PURE__ */ jsxs(Fragment$1, { children: [
				/* @__PURE__ */ jsxs("p", {
					className: "lab-stats mono",
					children: [/* @__PURE__ */ jsxs("span", { children: ["len(s) = ", /* @__PURE__ */ jsx("b", { children: u.len })] }), /* @__PURE__ */ jsxs("span", { children: ["utf8.RuneCountInString(s) = ", /* @__PURE__ */ jsx("b", { children: u.runeCount })] })]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "utf8-row",
					children: u.runes.map((r, k) => /* @__PURE__ */ jsxs("div", {
						className: "utf8-rune" + (r.size > 1 ? " multi" : ""),
						title: "rune " + k + " · " + r.code + " · " + r.size + " byte" + (r.size > 1 ? "s" : ""),
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "ch",
								children: r.char === " " ? "␠" : r.char
							}),
							/* @__PURE__ */ jsx("span", {
								className: "cp mono",
								children: r.code
							}),
							/* @__PURE__ */ jsx("span", {
								className: "bytes",
								children: bytesOf(k).map((b) => /* @__PURE__ */ jsxs("span", {
									className: "b mono",
									children: [/* @__PURE__ */ jsx("i", { children: b.i }), b.hex]
								}, b.i))
							})
						]
					}, k))
				}),
				/* @__PURE__ */ jsxs("details", {
					className: "lab-table",
					children: [/* @__PURE__ */ jsx("summary", { children: "As a table" }), /* @__PURE__ */ jsxs("table", {
						className: "feat",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Rune" }),
							/* @__PURE__ */ jsx("th", { children: "Code point" }),
							/* @__PURE__ */ jsx("th", { children: "Starts at byte" }),
							/* @__PURE__ */ jsx("th", { children: "Bytes" })
						] }) }), /* @__PURE__ */ jsx("tbody", { children: u.runes.map((r, k) => /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("td", { children: r.char }),
							/* @__PURE__ */ jsx("td", {
								className: "mono",
								children: r.code
							}),
							/* @__PURE__ */ jsx("td", {
								className: "mono",
								children: r.i
							}),
							/* @__PURE__ */ jsx("td", {
								className: "mono",
								children: bytesOf(k).map((b) => b.hex).join(" ")
							})
						] }, k)) })]
					})]
				}),
				/* @__PURE__ */ jsxs("p", {
					className: "dim",
					style: {
						fontSize: 13,
						marginTop: 12
					},
					children: [
						/* @__PURE__ */ jsx("code", { children: "s[i]" }),
						" reads one byte. ",
						/* @__PURE__ */ jsx("code", { children: "for i, r := range s" }),
						" jumps from rune to rune, so ",
						/* @__PURE__ */ jsx("code", { children: "i" }),
						" takes the values ",
						u.runes.map((r) => r.i).join(", ") || "(none)",
						"."
					]
				})
			] })
		}),
		/* @__PURE__ */ jsx(ModelNote, { children: "This one is exact: Go strings are UTF-8 bytes. Text that JavaScript cannot represent as valid Unicode (lone surrogates) is shown as U+FFFD, as Go would." })
	] });
}
var IFACE_CASES = [
	{
		code: "var a any",
		kind: "eface",
		w1: "nil",
		w2: "nil",
		isNil: true,
		note: "No type and no value: this is the only interface value equal to nil."
	},
	{
		code: "var a any = 42",
		kind: "eface",
		w1: "*_type → int",
		w2: "→ 42 (a boxed copy)",
		note: "A non-pointer value is copied into separate storage and the data word points at it. The runtime keeps ready-made copies of small integers, so 42 needs no allocation."
	},
	{
		code: "var a any = &p   // p is a Point",
		kind: "eface",
		w1: "*_type → *Point",
		w2: "→ p itself",
		note: "A pointer fits in the data word directly, so nothing is copied: the interface points at the same p."
	},
	{
		code: "var s fmt.Stringer = Point{1, 2}",
		kind: "iface",
		w1: "*itab → (Stringer, Point)",
		w2: "→ copy of Point{1, 2}",
		itab: [
			"inter: fmt.Stringer",
			"_type: Point",
			"fun[0]: Point.String"
		],
		note: "An interface with methods points at an itab: the pair (interface type, concrete type) plus the method table. s.String() is a call through fun[0]."
	},
	{
		code: "var p *MyErr = nil\nvar e error = p",
		kind: "iface",
		w1: "*itab → (error, *MyErr)",
		w2: "nil",
		itab: [
			"inter: error",
			"_type: *MyErr",
			"fun[0]: (*MyErr).Error"
		],
		isNil: false,
		note: "The type word is set even though the pointer is nil, so e != nil. This is the nil-error gotcha."
	}
];
function LabIface() {
	const [k, setK] = useState(0), c = IFACE_CASES[k];
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("p", {
			className: "dim",
			children: [
				"An interface value is two machine words. An empty interface (",
				/* @__PURE__ */ jsx("code", { children: "any" }),
				") stores a type and a pointer to the data (",
				/* @__PURE__ */ jsx("i", { children: "eface" }),
				"). An interface with methods stores a pointer to an ",
				/* @__PURE__ */ jsx("i", { children: "itab" }),
				" and a pointer to the data (",
				/* @__PURE__ */ jsx("i", { children: "iface" }),
				"). Pick a line to see both words."
			]
		}),
		/* @__PURE__ */ jsx("div", {
			className: "iface-cases",
			role: "radiogroup",
			"aria-label": "Examples",
			children: IFACE_CASES.map((x, j) => /* @__PURE__ */ jsx("button", {
				type: "button",
				role: "radio",
				"aria-checked": j === k,
				onClick: () => setK(j),
				children: /* @__PURE__ */ jsx("code", { children: x.code.split("\n").pop() })
			}, j))
		}),
		/* @__PURE__ */ jsxs("div", {
			id: "iface-out",
			"aria-live": "polite",
			children: [
				/* @__PURE__ */ jsx(HighlightedCode, {
					source: c.code,
					className: "code-block"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "iface-words",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "mono faint",
							children: c.kind
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "iface-word",
							children: [/* @__PURE__ */ jsx("i", { children: c.kind === "eface" ? "type" : "tab" }), /* @__PURE__ */ jsx("b", {
								className: "mono",
								children: c.w1
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "iface-word",
							children: [/* @__PURE__ */ jsx("i", { children: "data" }), /* @__PURE__ */ jsx("b", {
								className: "mono",
								children: c.w2
							})]
						})
					]
				}),
				c.itab && /* @__PURE__ */ jsxs("div", {
					className: "iface-itab",
					children: [/* @__PURE__ */ jsx("span", {
						className: "mono faint",
						children: "itab"
					}), c.itab.map((x) => /* @__PURE__ */ jsx("span", {
						className: "mono",
						children: x
					}, x))]
				}),
				/* @__PURE__ */ jsxs("p", {
					style: { marginTop: 10 },
					children: [c.note, c.isNil !== void 0 && /* @__PURE__ */ jsxs(Fragment$1, { children: [" ", /* @__PURE__ */ jsx("b", { children: c.isNil ? "== nil" : "!= nil" })] })]
				})
			]
		}),
		/* @__PURE__ */ jsxs("p", {
			className: "dim",
			style: {
				fontSize: 13,
				marginTop: 12
			},
			children: [
				"Try it on the stage: the ",
				/* @__PURE__ */ jsx(Link$1, {
					href: href.gotcha("nil-error"),
					children: "nil-error gotcha"
				}),
				" and the ",
				/* @__PURE__ */ jsx(Link$1, {
					href: href.question("iq-interface-pair"),
					children: "interface interview question"
				}),
				"."
			]
		}),
		/* @__PURE__ */ jsx(ModelNote, { children: "Described from runtime/runtime2.go (eface, iface, itab). Real type descriptors and itabs carry more fields (hash, size, GC data), itabs are cached in a global table, and whether a boxed copy needs an allocation depends on escape analysis." })
	] });
}
/** Text input state plus a copy that settles after `ms`, for models that rebuild on input. */
function useDebounced(initial, ms) {
	const [v, setV] = useState(initial), [settled, setSettled] = useState(initial);
	useEffect(() => {
		const t = setTimeout(() => setSettled(v), ms);
		return () => clearTimeout(t);
	}, [v, ms]);
	return [
		v,
		setV,
		settled
	];
}
function LabMaps() {
	const L = useLabs();
	const [text, setText, settled] = useDebounced("apple\nbanana\ncherry\ndate\nelder\nfig\ngrape\n-banana\nhoneydew\nkiwi", 250);
	const all = settled.split("\n").map((x) => x.trim()).filter(Boolean);
	const ops = all.slice(0, 200).map((x) => x.startsWith("-") && x.length > 1 ? {
		op: "delete",
		key: x.slice(1)
	} : x);
	const steps = L ? L.GothikLabModels.swissMap(ops, { groupSize: 8 }).steps : [];
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("label", {
			className: "field",
			children: [/* @__PURE__ */ jsxs("span", { children: [
				"Operations, one per line: a key inserts it, ",
				/* @__PURE__ */ jsx("code", { children: "-key" }),
				" deletes it"
			] }), /* @__PURE__ */ jsx("textarea", {
				className: "input mono",
				id: "lab-ops",
				rows: 5,
				style: {
					height: "auto",
					padding: "8px 10px"
				},
				value: text,
				onChange: (e) => setText(e.target.value)
			})]
		}),
		all.length > 200 && /* @__PURE__ */ jsx("p", {
			className: "faint",
			id: "lab-ops-note",
			style: { fontSize: 12 },
			children: "Only the first 200 operations are used."
		}),
		/* @__PURE__ */ jsx("div", {
			id: "lab-map",
			children: L && (!steps.length ? /* @__PURE__ */ jsx("p", {
				className: "dim",
				children: "Add a key to see where it lands."
			}) : /* @__PURE__ */ jsx(Stepper, {
				steps,
				start: steps.length - 1,
				draw: (st) => ({
					cap: st.event === "grow" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "grow:" }),
						" the table was 7/8 full, so it doubled from ",
						st.from,
						" to ",
						st.to,
						" group",
						st.to > 1 ? "s" : "",
						" and re-inserted every key."
					] }) : st.event === "delete" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsxs("b", { children: [
							"delete ",
							st.key,
							":"
						] }),
						" ",
						st.found ? st.slot && st.groups[st.slot.group].slots[st.slot.slot].ctrl === "deleted" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
							"its group is full, so the slot becomes a ",
							/* @__PURE__ */ jsx("i", { children: "tombstone" }),
							": probes for other keys keep going past it."
						] }) : "its group has an empty slot, so the slot simply becomes empty." : "not in the map; nothing changes."
					] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsxs("b", { children: [
							"insert ",
							st.key,
							":"
						] }),
						" hash ",
						st.hash,
						", control byte h2 = ",
						st.h2,
						". Probing starts at group ",
						st.start,
						st.probe.length > 1 ? " and moves on to group " + st.probe.slice(1).join(", ") : "",
						st.found ? "; the key is already there." : "; it lands in group " + st.slot.group + ", slot " + st.slot.slot + "."
					] }),
					fig: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("p", {
						className: "lab-stats mono",
						children: [
							/* @__PURE__ */ jsxs("span", { children: [st.used, " keys"] }),
							/* @__PURE__ */ jsxs("span", { children: [st.tombstones, " tombstones"] }),
							/* @__PURE__ */ jsxs("span", { children: [st.capacity, " slots"] })
						]
					}), st.groups.map((g, gi) => /* @__PURE__ */ jsxs("div", {
						className: "sw-group" + (st.probe.includes(gi) ? " probed" : ""),
						children: [/* @__PURE__ */ jsxs("span", {
							className: "mono faint",
							children: ["group ", gi]
						}), /* @__PURE__ */ jsx("div", {
							className: "sw-slots",
							children: g.slots.map((sl, si) => /* @__PURE__ */ jsxs("span", {
								className: "sw-slot " + (sl.ctrl === "empty" ? "empty" : sl.ctrl === "deleted" ? "tomb" : "full") + (st.slot && st.slot.group === gi && st.slot.slot === si ? " hit" : ""),
								children: [/* @__PURE__ */ jsx("b", {
									className: "mono",
									children: sl.ctrl === "empty" ? "·" : sl.ctrl === "deleted" ? "✕" : sl.ctrl
								}), /* @__PURE__ */ jsx("span", { children: sl.key ?? "" })]
							}, si))
						})]
					}, gi))] })
				})
			}, settled))
		}),
		/* @__PURE__ */ jsx(ModelNote, { children: "Go 1.24 maps are Swiss tables: groups of 8 slots, each with a 7-bit control byte from the hash (h2), and the rest of the hash (h1) picks where probing starts. Here the hash is FNV-1a, not Go's seeded hash; probing is linear (Go probes quadratically); and there is one table, where Go splits big maps into several." })
	] });
}
var kb = (n) => (n / 1024).toFixed(n % 1024 ? 1 : 0) + " KiB";
function LabStack() {
	const L = useLabs(), [text, setText] = useState("2, 5, 9, 3, gc, 1, gc, 6");
	const depths = text.split(/[\s,]+/).filter(Boolean).slice(0, 60).map((x) => x.toLowerCase() === "gc" ? "gc" : Math.min(64, Math.max(0, parseInt(x, 10) || 0)));
	const res = L?.GothikLabModels.stackGrowth(depths);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("label", {
			className: "field",
			children: [/* @__PURE__ */ jsxs("span", { children: [
				"Call depths to reach in turn (a recursion going deeper and back), and ",
				/* @__PURE__ */ jsx("code", { children: "gc" }),
				" for a garbage collection"
			] }), /* @__PURE__ */ jsx("input", {
				className: "input mono",
				id: "lab-depths",
				value: text,
				"aria-label": "Call depths",
				onChange: (e) => setText(e.target.value)
			})]
		}),
		/* @__PURE__ */ jsx("div", {
			id: "lab-stack",
			children: res && (!res.steps.length ? /* @__PURE__ */ jsx("p", {
				className: "dim",
				children: "Enter call depths from 1 to 64, such as 5 or 20 3 gc. Depth 0 means no frames, so there is nothing to draw."
			}) : /* @__PURE__ */ jsx(Stepper, {
				steps: res.steps,
				draw: (st, i) => ({
					cap: st.event === "grow" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "grow:" }),
						" the next frame would not fit, so the stack moves to a new ",
						kb(st.size),
						" block and ",
						kb(st.copied),
						" is copied. Pointers into the old stack are adjusted."
					] }) : st.event === "shrink" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "shrink:" }),
						" at this GC the stack used less than a quarter of its space, so it was halved to ",
						kb(st.size),
						"."
					] }) : st.event === "gc" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("b", { children: "gc:" }), " the stack is busy enough to keep its size."] }) : st.event === "call" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "call:" }),
						" a new frame; depth ",
						st.depth,
						"."
					] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "return:" }),
						" a frame is popped; depth ",
						st.depth,
						"."
					] }),
					fig: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("p", {
						className: "lab-stats mono",
						children: [
							/* @__PURE__ */ jsxs("span", { children: ["size ", kb(st.size)] }),
							/* @__PURE__ */ jsxs("span", { children: ["used ", kb(st.used)] }),
							/* @__PURE__ */ jsxs("span", { children: ["copied so far ", kb(res.steps.slice(0, i + 1).reduce((n, x) => n + (x.event === "grow" ? x.copied : 0), 0))] })
						]
					}), /* @__PURE__ */ jsx("div", {
						className: "stack-bar",
						style: { ["--w"]: (st.size / res.maxSize * 100).toFixed(1) + "%" },
						children: /* @__PURE__ */ jsx("div", {
							className: "stack-used",
							style: { width: (st.used / st.size * 100).toFixed(1) + "%" },
							children: Array.from({ length: st.depth }, (_, k) => /* @__PURE__ */ jsx("i", { title: "frame " + (k + 1) }, k))
						})
					})] })
				})
			}, depths.join()))
		}),
		/* @__PURE__ */ jsx(ModelNote, { children: "Modelled on runtime/stack.go: a goroutine stack starts at 2 KiB; a call that would overflow it gets a stack twice as big and the used part is copied over; at a GC a stack using under a quarter of its size is halved. Here every frame is 512 bytes and there is no guard area." })
	] });
}
var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, parseInt(v, 10) || lo));
function LabSched() {
	const L = useLabs();
	const [o, setO] = useState({
		procs: 2,
		G: 8,
		work: 3,
		seed: 1
	});
	const num = (k, label, lo, hi, id, title) => /* @__PURE__ */ jsxs("label", {
		className: "field",
		title,
		children: [/* @__PURE__ */ jsx("span", { children: label }), /* @__PURE__ */ jsx("input", {
			className: "input",
			type: "number",
			id,
			min: lo,
			max: hi,
			value: o[k],
			style: { width: 90 },
			onChange: (e) => setO({
				...o,
				[k]: clamp(e.target.value, lo, hi)
			})
		})]
	});
	const res = L?.GothikLabModels.gmp({
		goroutines: Array.from({ length: o.G }, () => ({ work: o.work })),
		procs: o.procs,
		seed: o.seed,
		slice: 2
	});
	const steals = res ? res.steps.filter((x) => x.event === "steal").length : 0;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "row",
			style: {
				flexWrap: "wrap",
				gap: 16
			},
			children: [
				num("procs", "Ps (GOMAXPROCS)", 1, 8, "lab-p"),
				num("G", "Goroutines", 1, 40, "lab-g"),
				num("work", "Work each (ticks)", 1, 12, "lab-w", "How many time slices each goroutine needs before it finishes"),
				num("seed", "Seed (random choices)", 1, 999, "lab-seed", "Changes the random choices, such as which P a thief steals from first")
			]
		}),
		/* @__PURE__ */ jsx("div", {
			id: "lab-sched",
			children: res && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("p", {
				className: "lab-stats mono",
				children: [
					/* @__PURE__ */ jsxs("span", { children: [res.ticks, " ticks"] }),
					/* @__PURE__ */ jsxs("span", { children: [
						steals,
						" steal",
						steals === 1 ? "" : "s"
					] }),
					/* @__PURE__ */ jsxs("span", { children: [res.steps.filter((x) => x.event === "preempt").length, " preemptions"] })
				]
			}), /* @__PURE__ */ jsx(Stepper, {
				steps: res.steps,
				draw: (st) => {
					const say = {
						start: "Every goroutine starts on P0's local queue.",
						run: /* @__PURE__ */ jsxs(Fragment$1, { children: [
							"P",
							st.to,
							" runs ",
							/* @__PURE__ */ jsx("b", { children: st.g }),
							" from its own queue."
						] }),
						global: /* @__PURE__ */ jsxs(Fragment$1, { children: [
							"P",
							st.to,
							" takes ",
							/* @__PURE__ */ jsx("b", { children: st.g }),
							" from the global queue."
						] }),
						steal: /* @__PURE__ */ jsxs(Fragment$1, { children: [
							"P",
							st.to,
							" had nothing to do, so it stole ",
							st.stolen,
							" goroutine",
							st.stolen > 1 ? "s" : "",
							" from P",
							st.from,
							" and runs ",
							/* @__PURE__ */ jsx("b", { children: st.g }),
							"."
						] }),
						preempt: /* @__PURE__ */ jsxs(Fragment$1, { children: [
							/* @__PURE__ */ jsx("b", { children: st.g }),
							" used up its time slice on P",
							st.from,
							" and goes to the global queue."
						] }),
						done: /* @__PURE__ */ jsxs(Fragment$1, { children: [
							/* @__PURE__ */ jsx("b", { children: st.g }),
							" finished on P",
							st.from,
							"."
						] })
					};
					const chip = (g, cls = "") => /* @__PURE__ */ jsx("span", {
						className: "g-chip " + cls + (g === st.g ? " hot" : ""),
						children: g
					}, g);
					return {
						cap: /* @__PURE__ */ jsxs(Fragment$1, { children: [
							/* @__PURE__ */ jsxs("span", {
								className: "mono faint",
								children: ["tick ", st.t]
							}),
							" ",
							say[st.event] || st.event
						] }),
						fig: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
							className: "gmp",
							children: st.ps.map((p) => /* @__PURE__ */ jsxs("div", {
								className: "gmp-p",
								children: [
									/* @__PURE__ */ jsxs("span", {
										className: "mono faint",
										children: ["P", p.id]
									}),
									/* @__PURE__ */ jsx("div", {
										className: "gmp-run",
										children: p.running ? chip(p.running, "run") : /* @__PURE__ */ jsx("span", {
											className: "faint",
											children: "idle"
										})
									}),
									/* @__PURE__ */ jsx("div", {
										className: "gmp-q",
										"aria-label": "P" + p.id + " local queue",
										children: p.local.length ? p.local.map((g) => chip(g)) : /* @__PURE__ */ jsx("span", {
											className: "faint",
											children: "empty queue"
										})
									})
								]
							}, p.id))
						}), /* @__PURE__ */ jsxs("div", {
							className: "gmp-global",
							children: [/* @__PURE__ */ jsx("span", {
								className: "mono faint",
								children: "global queue"
							}), st.global.length ? st.global.map((g) => chip(g)) : /* @__PURE__ */ jsx("span", {
								className: "faint",
								children: "empty"
							})]
						})] })
					};
				}
			}, JSON.stringify(o))] })
		}),
		/* @__PURE__ */ jsx(ModelNote, { children: "Modelled on runtime/proc.go: main starts every goroutine on P0's local run queue; an idle P takes from its own queue, every 61st time checks the global queue first, then takes a batch from the global queue, then steals half of another P's queue. A goroutine that uses up its time slice goes to the global queue. There is no runnext slot, no Ms, syscalls or network poller, and victims are picked in a seeded order." })
	] });
}
var fmtNs = (ns) => ns >= 1e6 ? (ns / 1e6).toFixed(2) + " ms" : (ns / 1e3).toFixed(1) + " µs";
function LabTrace({ sample }) {
	const L = useLabs(), outRef = useRef(null);
	const [res, setRes] = useState(null);
	const load = async (file, text) => {
		if (!file && text == null) return;
		if (file && file.size > 3e8) {
			toast("That file is too big (300 MB max).");
			return;
		}
		const T = (L || await loadLabs()).GothikTraceImport;
		const parsed = T.parse(text ?? await file.text());
		setRes({
			parsed,
			sample: text != null,
			svg: parsed.error ? "" : T.toGantt(parsed, Math.max(640, outRef.current?.clientWidth || 900))
		});
	};
	const p = res?.parsed;
	return /* @__PURE__ */ jsxs("div", {
		onDragOver: (e) => e.preventDefault(),
		onDrop: (e) => {
			e.preventDefault();
			load(e.dataTransfer.files[0]);
		},
		children: [
			/* @__PURE__ */ jsxs("p", { children: [
				"See when the goroutines of a ",
				/* @__PURE__ */ jsx("b", { children: "real" }),
				" Go program ran, waited and blocked. Record a trace, turn it into text, and open the text here. Nothing is uploaded."
			] }),
			/* @__PURE__ */ jsx("pre", {
				className: "code-block",
				children: "// in your program\nf, _ := os.Create(\"trace.out\")\ntrace.Start(f)   // import \"runtime/trace\"\ndefer trace.Stop()\n\n$ go run .\n$ go tool trace -d=parsed trace.out > trace.txt"
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "row",
				style: {
					flexWrap: "wrap",
					marginTop: 12
				},
				children: [
					/* @__PURE__ */ jsxs("label", {
						className: "btn sm primary",
						style: { cursor: "pointer" },
						children: ["Open trace.txt…", /* @__PURE__ */ jsx("input", {
							type: "file",
							id: "trace-file",
							accept: ".txt,text/plain",
							hidden: true,
							onChange: (e) => {
								load(e.target.files?.[0]);
								e.target.value = "";
							}
						})]
					}),
					/* @__PURE__ */ jsx("button", {
						className: "btn sm",
						type: "button",
						id: "trace-sample-btn",
						title: "A real trace recorded with Go 1.27 and GOMAXPROCS=4",
						onClick: () => load(null, sample),
						children: "No Go installed? Load a sample trace"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "faint",
						style: { fontSize: 12 },
						children: "or drop the file on this page"
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				id: "trace-out",
				"aria-live": "polite",
				ref: outRef,
				children: p?.error ? /* @__PURE__ */ jsx("p", {
					style: { color: "var(--bad)" },
					children: p.error
				}) : p && /* @__PURE__ */ jsxs(Fragment$1, { children: [
					res.sample && /* @__PURE__ */ jsx("p", {
						className: "dim",
						style: {
							fontSize: 13,
							marginTop: 12
						},
						children: "Sample: one goroutine sends 5 values on an unbuffered channel, sleeping 100 µs between sends, while another receives them; GOMAXPROCS=4. Notice how little time each goroutine spends running."
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "lab-stats mono",
						children: [
							/* @__PURE__ */ jsxs("span", { children: [p.goroutines.length, " goroutines"] }),
							/* @__PURE__ */ jsxs("span", { children: [p.procs || "?", " Ps"] }),
							/* @__PURE__ */ jsxs("span", { children: [fmtNs(p.t1), " traced"] })
						]
					}),
					p.warnings?.length > 0 && /* @__PURE__ */ jsx("p", {
						className: "faint",
						style: { fontSize: 12 },
						children: p.warnings.slice(0, 3).map((w, k) => /* @__PURE__ */ jsxs("span", { children: [k > 0 && /* @__PURE__ */ jsx("br", {}), w] }, k))
					}),
					/* @__PURE__ */ jsx("div", {
						className: "trace-fig",
						dangerouslySetInnerHTML: { __html: res.svg }
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "gantt-legend",
						children: [
							/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "var(--c-gor)" } }), "running"] }),
							/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "color-mix(in srgb, var(--c-gor) 32%, transparent)" } }), "runnable"] }),
							/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "var(--signal)" } }), "waiting"] }),
							/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "var(--c-chan)" } }), "syscall"] }),
							/* @__PURE__ */ jsx("span", {
								className: "faint",
								children: "hover a bar for details"
							})
						]
					})
				] })
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "callout",
				style: { marginTop: 16 },
				children: [/* @__PURE__ */ jsx("strong", { children: "Real data, different view" }), "This view shows a real program's goroutine states over time. It has no memory picture, because a trace records scheduling, not values."]
			})
		]
	});
}
function Lab({ tab, sample = "" }) {
	switch (tab) {
		case "iface": return /* @__PURE__ */ jsx(LabIface, {});
		case "maps": return /* @__PURE__ */ jsx(LabMaps, {});
		case "stack": return /* @__PURE__ */ jsx(LabStack, {});
		case "sched": return /* @__PURE__ */ jsx(LabSched, {});
		case "trace": return /* @__PURE__ */ jsx(LabTrace, { sample });
		default: return /* @__PURE__ */ jsx(LabStrings, {});
	}
}
//#endregion
//#region src/go/pages/Internals.tsx
var TABS = INTERNALS_TABS;
function InternalsTab() {
	const { tab = "" } = (0, import_dist.useParams)();
	if (!TABS[tab]) return /* @__PURE__ */ jsx(import_dist.Navigate, {
		to: href.internals("strings"),
		replace: true
	});
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("div", {
		className: "page lab",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "page-head",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "mono faint",
						children: "// internals"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "mono",
						children: "look inside the runtime."
					}),
					/* @__PURE__ */ jsx("p", { children: "Small interactive models of what Go does underneath: how strings store text, how maps find keys, how stacks grow, and how the scheduler shares CPUs. Each one is a simplified teaching model and says where it differs from the real runtime. The last tab reads a trace from a real Go program." })
				]
			}),
			/* @__PURE__ */ jsx(SectionTabs, {
				section: "reference",
				active: "internals"
			}),
			/* @__PURE__ */ jsx("div", {
				className: "seg lab-tabs",
				role: "tablist",
				"aria-label": "Models",
				children: Object.entries(TABS).map(([k, label]) => /* @__PURE__ */ jsx(Link$1, {
					role: "tab",
					href: href.internals(k),
					"aria-selected": k === tab,
					children: label
				}, k))
			}),
			/* @__PURE__ */ jsx("div", {
				id: "lab-body",
				className: "lab-body",
				children: /* @__PURE__ */ jsx(Lab, {
					tab,
					sample: tab === "trace" ? trace_sample_default : ""
				}, tab)
			})
		]
	}) });
}
//#endregion
//#region src/go/components/compare/Compare.tsx
function metrics(t, S) {
	const ids = /* @__PURE__ */ new Set();
	for (const st of t) for (const o of st.objects || []) {
		const ln = typeof o.site === "object" ? o.site?.line : o.site;
		if (ln > 0) ids.add(ln + ":" + o.id);
	}
	const last = t.at(-1);
	return {
		steps: t.length,
		objects: ids.size,
		moved: (last.escape || []).length,
		goroutines: new Set(t.flatMap((st) => S.goroutinesOf(st).map((g) => g.id))).size,
		out: last.output ?? "",
		crashed: !!last.exitStatus
	};
}
function Compare() {
	const router = useRouter(), presetId = useSearchParams().get("preset");
	const list = D.comparisons, preset = presetId ? list.find((x) => x.id === presetId) : list[0];
	const [custom, setCustom] = useState(null);
	const [table, setTable] = useState({});
	const sides = useRef({});
	useEffect(() => {
		const read = async () => {
			const h = hashParams(), a = h.get("a"), b = h.get("b");
			if (!a || !b) return;
			try {
				const [x, y] = await Promise.all([unpack(a), unpack(b)]);
				setTable({});
				setCustom({
					a: x,
					b: y
				});
			} catch {
				toast("This compare link is damaged; showing an example instead.", 4e3);
			}
		};
		read();
		addEventListener("hashchange", read);
		return () => removeEventListener("hashchange", read);
	}, []);
	if (!preset) return /* @__PURE__ */ jsx(NotFound, {});
	const src = custom ? {
		A: custom.a,
		B: custom.b
	} : {
		A: preset.A,
		B: preset.B
	};
	const runKey = custom ? "custom:" + custom.a + "\0" + custom.b : preset.id;
	const update = async (k, api) => {
		const t = api.player.trace;
		if (!t) return;
		const { GothikStage } = await loadStage();
		setTable((x) => ({
			...x,
			[k]: metrics(t, GothikStage)
		}));
	};
	const each = (f) => {
		for (const m of [sides.current.A, sides.current.B]) if (m) f(m);
	};
	const playBoth = () => each((m) => {
		if (m.player.trace) {
			m.player.show(0, false);
			m.player.play();
		} else m.run(m.editor?.value ?? "", true);
	});
	const scrub = (f) => each((m) => {
		if (m.player.trace) {
			m.player.pause();
			m.player.show(Math.round(f * (m.player.len - 1)), false);
		}
	});
	const copyLink = async () => {
		const [a, b] = await Promise.all([pack(sides.current.A?.editor?.value ?? src.A), pack(sides.current.B?.editor?.value ?? src.B)]);
		copyText(location.origin + "/go/compare#a=" + a + "&b=" + b);
	};
	const choose = (id) => {
		setCustom(null);
		setTable({});
		router.push(href.compare(id));
	};
	const { A: a, B: b } = table;
	const row = (label, x, y, fmt = (z) => String(z)) => /* @__PURE__ */ jsxs("tr", { children: [
		/* @__PURE__ */ jsx("th", {
			scope: "row",
			children: label
		}),
		/* @__PURE__ */ jsx("td", {
			className: "mono",
			children: fmt(x)
		}),
		/* @__PURE__ */ jsx("td", {
			className: "mono",
			children: fmt(y)
		}),
		/* @__PURE__ */ jsx("td", { children: x === y ? /* @__PURE__ */ jsx("span", {
			className: "faint",
			children: "same"
		}) : /* @__PURE__ */ jsx("b", {
			style: { color: "var(--signal)" },
			children: "differs"
		}) })
	] }, label);
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("div", {
		className: "page compare-page",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "page-head",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "mono faint",
						children: "// compare"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "mono",
						children: "two programs, one timeline."
					}),
					/* @__PURE__ */ jsx("p", { children: "Run two versions side by side and see what changes: steps, objects on the heap, variables that escape, and the output. Edit either side and both summaries update." }),
					/* @__PURE__ */ jsx("div", {
						className: "path-chips",
						role: "group",
						"aria-label": "Examples",
						children: list.map((x) => /* @__PURE__ */ jsx("button", {
							className: "chip-btn",
							type: "button",
							"aria-pressed": !custom && x.id === preset.id,
							onClick: () => choose(x.id),
							children: x.title
						}, x.id))
					})
				]
			}),
			!custom && /* @__PURE__ */ jsx("p", {
				className: "dim",
				id: "cmp-note",
				style: { margin: "-12px 0 16px" },
				children: preset.note
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "cmp-bar row",
				children: [
					/* @__PURE__ */ jsxs("button", {
						className: "btn sm primary",
						type: "button",
						id: "cmp-play",
						onClick: playBoth,
						children: [/* @__PURE__ */ jsx(Icon, { name: "play" }), "Play both"]
					}),
					/* @__PURE__ */ jsx("input", {
						type: "range",
						id: "cmp-scrub",
						min: 0,
						max: 1e3,
						defaultValue: 0,
						"aria-label": "Both timelines",
						style: {
							flex: 1,
							accentColor: "var(--accent)"
						},
						onChange: (e) => scrub(Number(e.target.value) / 1e3)
					}, runKey),
					/* @__PURE__ */ jsx("button", {
						className: "btn sm",
						type: "button",
						id: "cmp-link",
						onClick: copyLink,
						children: "Copy link"
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "compare-grid",
				children: ["A", "B"].map((k) => /* @__PURE__ */ jsxs("section", {
					"aria-label": "Program " + k,
					children: [/* @__PURE__ */ jsxs("h2", {
						className: "mono cmp-h",
						children: [/* @__PURE__ */ jsx("span", {
							className: "cmp-tag",
							children: k
						}), custom ? k === "A" ? "your first program" : "your second program" : k === "A" ? preset.a : preset.b]
					}), /* @__PURE__ */ jsx(MiniPlayer, {
						className: "cmp-box",
						source: src[k],
						autoplay: false,
						onReady: (api) => {
							sides.current[k] = api;
						},
						onShow: (_s, i, api) => {
							if (i === 0 || i === api.player.len - 1) update(k, api);
						}
					}, runKey + k)]
				}, k))
			}),
			/* @__PURE__ */ jsx("div", {
				id: "cmp-table",
				"aria-live": "polite",
				children: a && b && /* @__PURE__ */ jsxs("table", {
					className: "feat cmp-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Simplified model" }),
						/* @__PURE__ */ jsx("th", { children: "A" }),
						/* @__PURE__ */ jsx("th", { children: "B" }),
						/* @__PURE__ */ jsx("th", {})
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
						row("Steps", a.steps, b.steps),
						row("Objects on the heap", a.objects, b.objects),
						row("Variables moved to the heap", a.moved, b.moved),
						row("Goroutines", a.goroutines, b.goroutines),
						row("Output", a.out + (a.crashed ? " (crashed)" : ""), b.out + (b.crashed ? " (crashed)" : ""), (z) => String(z).trim() || "(nothing)")
					] })]
				})
			})
		]
	}) });
}
//#endregion
//#region src/go/pages/ComparePage.tsx
function ComparePage() {
	return /* @__PURE__ */ jsx(Suspense, {
		fallback: null,
		children: /* @__PURE__ */ jsx(Compare, {})
	});
}
//#endregion
//#region src/go/components/learn/stats.ts
/** Pass hydrated=false on the server and the first client render: everything reads as empty. */
function stats(hydrated = true) {
	const get = (k, fb) => hydrated ? store.get(k, null) ?? fb : fb;
	const done = (id) => hydrated && P.done(id);
	const ls = (hydrated ? lessons() : D.lessons).filter((l) => l.track !== "X"), finished = ls.filter((l) => done(l.id));
	let correct = 0;
	if (hydrated) for (const l of lessons()) correct += Object.values(P.answers(l.id)).filter((a) => a.correct).length;
	const pz = get("gothik-puzzle-v1", {
		days: {},
		best: 0
	});
	const wins = Object.values(pz.days || {}).filter((d) => d.ok).length;
	const seen = get("gothik-gotchas-seen-v1", []).length;
	const shares = get("gothik-stats-v1", {}).shares || 0;
	const saved = get("gothik-programs-v1", []).length;
	const tracks = D.tracks.map((t) => {
		const tl = ls.filter((l) => l.track === t.id);
		return {
			t,
			total: tl.length,
			done: tl.filter((l) => done(l.id)).length,
			last: hydrated ? Math.max(0, ...tl.map((l) => P.updated(l.id))) : 0
		};
	});
	const xp = finished.length * 100 + correct * 10 + wins * 25 + seen * 5 + Math.min(10, shares) * 15;
	const level = Math.floor((Math.sqrt(1 + 8 * xp / 100) - 1) / 2) + 1, at = (n) => 100 * n * (n - 1) / 2;
	return {
		done: finished.length,
		total: ls.length,
		correct,
		wins,
		best: pz.best || 0,
		seen,
		gotchas: D.gotchas.length,
		shares,
		saved,
		tracks,
		xp,
		level,
		from: at(level),
		to: at(level + 1)
	};
}
[...[
	"A",
	"B",
	"C",
	"D",
	"E",
	"F"
].map((id) => [
	"track-" + id,
	"Track " + id,
	"Finish every lesson in track " + id,
	(x) => {
		const t = x.tracks.find((r) => r.t.id === id);
		return !!t && t.total > 0 && t.done === t.total;
	}
])];
//#endregion
//#region src/go/components/learn/Certificate.tsx
var W = 1100;
var H = 760;
function certificateSVG(track, name, date, count) {
	const C = {
		bg: "#fbfaf6",
		ink: "#1d2a27",
		dim: "#55645f",
		accent: "#0f5c55"
	};
	const t = (x, y, size, text, o = {}) => "<text x=\"" + x + "\" y=\"" + y + "\" text-anchor=\"middle\" font-family=\"" + (o.mono ? "ui-monospace,Menlo,Consolas,monospace" : "Georgia,serif") + "\" font-size=\"" + size + "\" font-weight=\"" + (o.bold ? 700 : 400) + "\" fill=\"" + (o.fill || C.ink) + "\"" + (o.ls ? " letter-spacing=\"" + o.ls + "\"" : "") + ">" + esc(text) + "</text>";
	return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1100 760\" width=\"1100\" height=\"760\" role=\"img\" aria-label=\"Certificate: " + esc(name || "A learner") + " completed " + esc(track.title) + "\"><rect width=\"1100\" height=\"760\" fill=\"" + C.bg + "\"/><rect x=\"28\" y=\"28\" width=\"1044\" height=\"704\" fill=\"none\" stroke=\"" + C.accent + "\" stroke-width=\"3\"/><rect x=\"40\" y=\"40\" width=\"1020\" height=\"680\" fill=\"none\" stroke=\"" + C.accent + "\" stroke-width=\"1\"/><rect x=\"520\" y=\"86\" width=\"60\" height=\"60\" rx=\"16\" fill=\"" + C.accent + "\"/>" + t(W / 2, 128, 30, "g.", {
		mono: true,
		bold: true,
		fill: "#fbfaf6"
	}) + t(W / 2, 200, 18, "CERTIFICATE OF COMPLETION", {
		mono: true,
		ls: 6,
		fill: C.dim
	}) + t(W / 2, 300, 58, name || "Your name here", { bold: true }) + t(W / 2, 370, 24, "completed every lesson in the", { fill: C.dim }) + t(W / 2, 430, 40, track.title + " track", {
		bold: true,
		fill: C.accent
	}) + t(W / 2, 490, 22, count + " lessons · finished " + date, { fill: C.dim }) + t(W / 2, 600, 22, "gothik · watch your Go run", { mono: true }) + t(W / 2, 680, 14, "Self-issued by gothik on the learner's device. It records their own progress; it is not an accredited credential.", { fill: C.dim }) + "</svg>";
}
function Certificate({ track }) {
	useProgress();
	const h = useHydrated(), name = useStored("gothik-name", "") || "";
	const row = stats(h).tracks.find((r) => r.t.id === track);
	if (!h) return /* @__PURE__ */ jsx("div", { className: "page" });
	if (!row || row.done < row.total) return /* @__PURE__ */ jsxs("div", {
		className: "page empty",
		children: [
			/* @__PURE__ */ jsx("h3", { children: "Not unlocked yet" }),
			/* @__PURE__ */ jsxs("p", { children: [
				D.track(track)?.title,
				": ",
				row ? row.done : 0,
				" of ",
				row ? row.total : 0,
				" lessons done."
			] }),
			/* @__PURE__ */ jsx(Link$1, {
				className: "btn primary",
				href: href.learn,
				children: "Back to Learn"
			})
		]
	});
	const date = new Date(row.last || Date.now()).toLocaleDateString(void 0, {
		year: "numeric",
		month: "long",
		day: "numeric"
	});
	const svg = certificateSVG(row.t, name.trim(), date, row.total), file = "gothik-certificate-" + row.t.id;
	return /* @__PURE__ */ jsxs("div", {
		className: "page cert-page",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "row no-print",
			style: {
				flexWrap: "wrap",
				marginBottom: 16
			},
			children: [
				/* @__PURE__ */ jsx(Link$1, {
					className: "btn sm ghost",
					href: href.learn,
					children: "← Learn"
				}),
				/* @__PURE__ */ jsx("span", { className: "spacer" }),
				/* @__PURE__ */ jsxs("label", {
					className: "row",
					style: { gap: 6 },
					children: ["Name ", /* @__PURE__ */ jsx("input", {
						className: "input",
						maxLength: 60,
						value: name,
						onChange: (e) => store.set("gothik-name", e.target.value),
						"aria-label": "Name on the certificate"
					})]
				}),
				/* @__PURE__ */ jsx("button", {
					className: "btn sm",
					type: "button",
					onClick: () => print(),
					children: "Print"
				}),
				/* @__PURE__ */ jsx("button", {
					className: "btn sm",
					type: "button",
					onClick: () => download(new Blob([svg], { type: "image/svg+xml" }), file + ".svg"),
					children: "Download SVG"
				}),
				/* @__PURE__ */ jsx("button", {
					className: "btn sm primary",
					type: "button",
					onClick: async () => {
						const b = await svgToPNG(svg, W, H);
						if (b) download(b, file + ".png");
					},
					children: "Download PNG"
				})
			]
		}), /* @__PURE__ */ jsx("div", {
			className: "cert-fig",
			dangerouslySetInnerHTML: { __html: svg }
		})]
	});
}
//#endregion
//#region src/go/pages/CertificatePage.tsx
function CertificatePage() {
	const { track = "" } = (0, import_dist.useParams)();
	if (!D.track(track)) return /* @__PURE__ */ jsx(NotFound, {});
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsx(Certificate, { track }) });
}
//#endregion
//#region src/go/components/reference/Bookmarklet.tsx
var CODE = String.raw`function (BASE) {
  var t = String(getSelection());
  if (!/package\s+main/.test(t)) {
    var gbe = [].map.call(document.querySelectorAll('td.code'), function (e) { return e.innerText; }).join('\n');
    var all = [gbe].concat([].map.call(document.querySelectorAll('textarea, pre, .cm-content, .CodeMirror-code'), function (e) { return e.value || e.innerText || ''; }));
    t = all.filter(function (x) { return /package\s+main/.test(x); }).sort(function (a, b) { return b.length - a.length; })[0] || t;
  }
  if (!t.trim()) { alert('gothik: select a Go program first.'); return; }
  new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function (buf) {
    var b = '', u = new Uint8Array(buf); for (var i = 0; i < u.length; i++) b += String.fromCharCode(u[i]);
    open(BASE + '/playground#src=' + btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), '_blank');
  });
}`;
var bookmarklet = (base) => "javascript:(" + encodeURIComponent(CODE) + ")(" + encodeURIComponent(JSON.stringify(base)) + ")";
function Bookmarklet() {
	const base = useHydrated() ? location.origin + "/go" : "", link = useRef(null);
	useEffect(() => {
		link.current?.setAttribute("href", bookmarklet(location.origin + "/go"));
	}, []);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("p", {
			className: "row",
			style: { flexWrap: "wrap" },
			children: [/* @__PURE__ */ jsx("a", {
				className: "btn primary sm",
				id: "bookmarklet",
				href: "#",
				ref: link,
				onClick: (e) => {
					e.preventDefault();
					toast("Drag the button to your bookmarks bar, then use it on a Go page.");
				},
				children: "Open in gothik"
			}), /* @__PURE__ */ jsx("span", {
				className: "faint",
				style: { fontSize: 12 },
				children: base && "Opens " + base + "/playground"
			})]
		}),
		/* @__PURE__ */ jsx("h2", { children: "Keyboard" }),
		/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("button", {
			className: "btn sm",
			type: "button",
			id: "about-keys",
			onClick: openKeys,
			children: "Show all shortcuts"
		}) })
	] });
}
//#endregion
//#region src/go/pages/About.tsx
function About() {
	const reg = D.registry, m = D.meta;
	const topics = {};
	for (const d of D.corpus) topics[d.topic] = (topics[d.topic] || 0) + 1;
	const spec = [
		["version", m.version || ""],
		["semantics", String(reg.semantics || m.semanticsLabel || "")],
		["lessons", D.lessons.length],
		["programs", D.programs.length],
		["documents", D.corpus.length],
		["glossary", D.glossary.length]
	];
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("div", {
		className: "page article",
		style: { maxWidth: 860 },
		children: [
			/* @__PURE__ */ jsx("p", {
				className: "mono faint",
				children: "// about"
			}),
			/* @__PURE__ */ jsx("h1", {
				className: "mono",
				children: "gothik, honestly."
			}),
			/* @__PURE__ */ jsx("p", {
				className: "lead",
				children: "gothik teaches Go by running it. The interpreter runs in your browser, so your code and progress stay on your device."
			}),
			/* @__PURE__ */ jsx("div", {
				className: "spec-grid mono",
				children: spec.map(([k, v]) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
					className: "faint",
					children: k
				}), /* @__PURE__ */ jsx("b", { children: v })] }, k))
			}),
			/* @__PURE__ */ jsx("h2", { children: "What the interpreter supports" }),
			/* @__PURE__ */ jsxs("table", {
				className: "feat",
				children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", { children: "Feature" }),
					/* @__PURE__ */ jsx("th", { children: "Status" }),
					/* @__PURE__ */ jsx("th", { children: "Notes" })
				] }) }), /* @__PURE__ */ jsx("tbody", { children: reg.features.map((f) => /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("td", { children: f.title }),
					/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
						className: "chip " + (f.status === "supported" ? "accent" : "signal"),
						children: f.status
					}) }),
					/* @__PURE__ */ jsx("td", {
						className: "dim",
						children: f.description
					})
				] }, f.id)) })]
			}),
			/* @__PURE__ */ jsx("h2", { children: "The model, and its limits" }),
			/* @__PURE__ */ jsxs("ul", { children: [
				/* @__PURE__ */ jsx("li", { children: "Execution is deterministic: goroutines are scheduled by a seeded, single-threaded model, so a replay is always identical." }),
				/* @__PURE__ */ jsx("li", { children: "Addresses and byte sizes are synthetic model values on a 64-bit layout. Escape decisions use a small set of labelled rules, not the compiler's real output." }),
				/* @__PURE__ */ jsxs("li", { children: [
					"Garbage collection is a tri-colour teaching model; it runs on ",
					/* @__PURE__ */ jsx("code", { children: "runtime.GC()" }),
					" and when the model heap passes its goal."
				] }),
				/* @__PURE__ */ jsx("li", { children: "Anything outside the subset fails with a clear message rather than guessing." })
			] }),
			/* @__PURE__ */ jsx("h2", { children: "Sources" }),
			/* @__PURE__ */ jsx("p", { children: Object.entries(topics).map(([k, n], i) => /* @__PURE__ */ jsxs("span", { children: [i > 0 && " ", /* @__PURE__ */ jsxs("span", {
				className: "chip",
				children: [
					k,
					" · ",
					n
				]
			})] }, k)) }),
			/* @__PURE__ */ jsxs("p", {
				className: "dim",
				children: [
					"Browse them on the ",
					/* @__PURE__ */ jsx(Link$1, {
						href: href.reading,
						children: "reading shelf"
					}),
					". Each document links to its original."
				]
			}),
			/* @__PURE__ */ jsx("h2", { children: "Open any Go snippet in gothik" }),
			/* @__PURE__ */ jsx("p", { children: "Drag this button to your bookmarks bar. On Go by Example, the Go Tour, the Go Playground or pkg.go.dev, click it to open the program on that page here. Select some code first to send just that." }),
			/* @__PURE__ */ jsx(Bookmarklet, {})
		]
	}) });
}
//#endregion
//#region src/go/components/reference/Embed.tsx
function Embed() {
	const [prog, setProg] = useState(null);
	const box = useRef(null);
	useEffect(() => {
		document.documentElement.classList.add("embed");
		const read = () => {
			const h = hashParams(), code = h.get("src") || "", at = Number(h.get("at")) || 0;
			unpack(code).then((src) => setProg({
				src,
				code,
				at
			}), () => setProg("bad"));
		};
		read();
		addEventListener("hashchange", read);
		return () => {
			removeEventListener("hashchange", read);
			document.documentElement.classList.remove("embed");
		};
	}, []);
	if (prog === "bad") return /* @__PURE__ */ jsxs("div", {
		className: "empty",
		children: [/* @__PURE__ */ jsx("h3", { children: "This embed link is damaged." }), /* @__PURE__ */ jsx("p", { children: "Copy the embed code again from gothik." })]
	});
	return /* @__PURE__ */ jsx("div", {
		ref: box,
		style: { display: "contents" },
		children: prog && /* @__PURE__ */ jsx(MiniPlayer, {
			className: "embed-box",
			source: prog.src,
			autoplay: false,
			at: prog.at,
			open: {
				href: href.shared(prog.code, prog.at),
				label: "Open in gothik",
				target: "_blank"
			}
		}, prog.code + "&" + prog.at)
	});
}
//#endregion
//#region src/go/pages/EmbedPage.tsx
function EmbedPage() {
	return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsx(Embed, {}) });
}
//#endregion
//#region src/go/Go.tsx
function GoLayout() {
	usePageMeta(goMeta((0, import_dist.useLocation)().pathname));
	useGothikSettings();
	return /* @__PURE__ */ jsxs("div", {
		className: "gk gk-app",
		children: [
			/* @__PURE__ */ jsx("a", {
				className: "skip",
				href: "#main",
				children: "Skip to content"
			}),
			/* @__PURE__ */ jsx(IconSprite, {}),
			/* @__PURE__ */ jsx(TopBar, {}),
			/* @__PURE__ */ jsx("main", {
				id: "main",
				tabIndex: -1,
				children: /* @__PURE__ */ jsx(import_dist.Outlet, {})
			}),
			/* @__PURE__ */ jsx(StatusBar, {}),
			/* @__PURE__ */ jsx(Dialogs, {}),
			/* @__PURE__ */ jsx(Toasts, {}),
			/* @__PURE__ */ jsx(GlobalKeys, {}),
			/* @__PURE__ */ jsx(LegacyRedirect, {})
		]
	});
}
function Go() {
	return /* @__PURE__ */ jsx(import_dist.Routes, { children: /* @__PURE__ */ jsxs(import_dist.Route, {
		element: /* @__PURE__ */ jsx(GoLayout, {}),
		children: [
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "learn/:id",
				element: /* @__PURE__ */ jsx(LessonPage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "playground",
				element: /* @__PURE__ */ jsx(PlaygroundPage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "articles",
				element: /* @__PURE__ */ jsx(AcademyPage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "articles/:id",
				element: /* @__PURE__ */ jsx(ArticlePage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "reading",
				element: /* @__PURE__ */ jsx(Reading, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "reading/:id",
				element: /* @__PURE__ */ jsx(DocumentPage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "reading/:id/full",
				element: /* @__PURE__ */ jsx(DocumentPage, { full: true })
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "glossary",
				element: /* @__PURE__ */ jsx(GlossaryPage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "gotchas",
				element: /* @__PURE__ */ jsx(Gotchas, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "gotchas/:id",
				element: /* @__PURE__ */ jsx(Gotcha, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "interview",
				element: /* @__PURE__ */ jsx(Interview, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "interview/:id",
				element: /* @__PURE__ */ jsx(Question, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "puzzle",
				element: /* @__PURE__ */ jsx(PuzzlePage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "internals",
				element: /* @__PURE__ */ jsx(import_dist.Navigate, {
					to: href.internals("strings"),
					replace: true
				})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "internals/:tab",
				element: /* @__PURE__ */ jsx(InternalsTab, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "compare",
				element: /* @__PURE__ */ jsx(ComparePage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "certificate/:track",
				element: /* @__PURE__ */ jsx(CertificatePage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "about",
				element: /* @__PURE__ */ jsx(About, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "embed",
				element: /* @__PURE__ */ jsx(EmbedPage, {})
			}),
			/* @__PURE__ */ jsx(import_dist.Route, {
				path: "*",
				element: /* @__PURE__ */ jsx(NotFound, {})
			})
		]
	}) });
}
//#endregion
export { Go as default };
