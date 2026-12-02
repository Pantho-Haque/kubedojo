import { n as markDone } from "./progress-BCv2lbWf.js";
import { O as require_dist, c as clip, i as D, l as esc, m as _defineProperty, n as ACADEMY_URL, o as LAB_TABS, r as ALIAS, s as TRACK_HUE, u as md } from "../entry-server.js";
import { Fragment, Suspense, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/go/components/Icon.tsx
var import_dist = require_dist();
var SPRITE = "<symbol id=\"i-play\" viewBox=\"0 0 24 24\"><path d=\"M7 4.5v15l12-7.5z\" fill=\"currentColor\" stroke=\"none\"/></symbol>\n  <symbol id=\"i-pause\" viewBox=\"0 0 24 24\"><path d=\"M7 5h3.5v14H7zM13.5 5H17v14h-3.5z\" fill=\"currentColor\" stroke=\"none\"/></symbol>\n  <symbol id=\"i-next\" viewBox=\"0 0 24 24\"><path d=\"M6 5l9 7-9 7z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M18 5v14\"/></symbol>\n  <symbol id=\"i-prev\" viewBox=\"0 0 24 24\"><path d=\"M18 5l-9 7 9 7z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M6 5v14\"/></symbol>\n  <symbol id=\"i-start\" viewBox=\"0 0 24 24\"><path d=\"M5 5v14M19 5l-9 7 9 7z\"/></symbol>\n  <symbol id=\"i-end\" viewBox=\"0 0 24 24\"><path d=\"M19 5v14M5 5l9 7-9 7z\"/></symbol>\n  <symbol id=\"i-search\" viewBox=\"0 0 24 24\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M16 16l4 4\"/></symbol>\n  <symbol id=\"i-moon\" viewBox=\"0 0 24 24\"><path d=\"M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z\"/></symbol>\n  <symbol id=\"i-sun\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/></symbol>\n  <symbol id=\"i-settings\" viewBox=\"0 0 24 24\"><path d=\"M4 7h10M18 7h2M4 17h2M10 17h10\"/><circle cx=\"16\" cy=\"7\" r=\"2\"/><circle cx=\"8\" cy=\"17\" r=\"2\"/></symbol>\n  <symbol id=\"i-fit\" viewBox=\"0 0 24 24\"><path d=\"M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5\"/></symbol>\n  <symbol id=\"i-follow\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"7\"/><circle cx=\"12\" cy=\"12\" r=\"2.5\" fill=\"currentColor\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3\"/></symbol>\n  <symbol id=\"i-panel\" viewBox=\"0 0 24 24\"><rect x=\"3.5\" y=\"4.5\" width=\"17\" height=\"15\" rx=\"2\"/><path d=\"M9 4.5v15\"/></symbol>\n  <symbol id=\"i-check\" viewBox=\"0 0 24 24\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></symbol>\n  <symbol id=\"i-arrow\" viewBox=\"0 0 24 24\"><path d=\"M5 12h14M13 6l6 6-6 6\"/></symbol>\n  <symbol id=\"i-reset\" viewBox=\"0 0 24 24\"><path d=\"M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4\"/></symbol>\n  <symbol id=\"i-chevron\" viewBox=\"0 0 24 24\"><path d=\"M9 6l6 6-6 6\"/></symbol>\n  <symbol id=\"i-x\" viewBox=\"0 0 24 24\"><path d=\"M6 6l12 12M18 6L6 18\"/></symbol>\n  <symbol id=\"i-voice\" viewBox=\"0 0 24 24\"><path d=\"M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12\"/></symbol>\n  <symbol id=\"i-present\" viewBox=\"0 0 24 24\"><path d=\"M3 4h18v12H3zM12 16v4M8 20h8\"/></symbol>\n  <symbol id=\"i-share\" viewBox=\"0 0 24 24\"><path d=\"M12 15V4M8 8l4-4 4 4M5 13v6h14v-6\"/></symbol>";
function IconSprite() {
	return /* @__PURE__ */ jsx("svg", {
		width: "0",
		height: "0",
		style: { position: "absolute" },
		"aria-hidden": "true",
		dangerouslySetInnerHTML: { __html: SPRITE }
	});
}
function Icon({ name, className = "icon", style }) {
	return /* @__PURE__ */ jsx("svg", {
		className,
		style,
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("use", { href: "#i-" + name })
	});
}
//#endregion
//#region src/go/lib/store.ts
var mem = /* @__PURE__ */ new Map();
var subs = /* @__PURE__ */ new Set();
var version = 0;
var bump = () => {
	version++;
	subs.forEach((f) => f());
};
var store = {
	get(k, fb) {
		try {
			const v = localStorage.getItem(k);
			return v == null ? mem.has(k) ? mem.get(k) : fb : JSON.parse(v);
		} catch {
			return mem.has(k) ? mem.get(k) : fb;
		}
	},
	set(k, v) {
		mem.set(k, v);
		let ok = true;
		try {
			localStorage.setItem(k, JSON.stringify(v));
		} catch {
			ok = false;
		}
		bump();
		return ok;
	},
	del(k) {
		mem.delete(k);
		try {
			localStorage.removeItem(k);
		} catch {}
		bump();
	}
};
if (typeof window !== "undefined") addEventListener("storage", bump);
function subscribe(f) {
	subs.add(f);
	return () => {
		subs.delete(f);
	};
}
/** Re-render when anything in the store changes. -1 on the server and during hydration. */
function useStoreVersion() {
	return useSyncExternalStore(subscribe, () => version, () => -1);
}
/** True once the client has hydrated, so stored values can be shown without a mismatch. */
var useHydrated = () => useStoreVersion() >= 0;
/** Read one stored value reactively; the fallback is used on the server and while hydrating. */
function useStored(key, fallback) {
	return useStoreVersion() < 0 ? fallback : store.get(key, fallback);
}
//#endregion
//#region src/go/lib/settings.ts
var DEFAULTS = {
	theme: "system",
	motion: "system",
	speed: 1,
	depth: "simple",
	live: true,
	editorSize: 13.5,
	tabs: false,
	guide: true,
	split: 42,
	follow: true,
	seen: false,
	voice: false,
	analytics: true,
	lang: "en"
};
var KEY = "gothik-settings-v3";
var THEME_KEY = "kubedojo:theme";
function siteTheme() {
	try {
		const t = localStorage.getItem(THEME_KEY);
		return t === "light" || t === "dark" ? t : "system";
	} catch {
		return "system";
	}
}
function pick(raw) {
	const out = {};
	if (!raw || typeof raw !== "object") return out;
	const r = raw;
	for (const k of Object.keys(DEFAULTS)) if (r[k] !== void 0 && typeof r[k] === typeof DEFAULTS[k]) out[k] = r[k];
	if (r.underHood === true) out.depth = "hood";
	return out;
}
/** Current settings (defaults on the server). Read it in event handlers and effects. */
function getSettings() {
	if (typeof window === "undefined") return DEFAULTS;
	return {
		...DEFAULTS,
		...pick(store.get(KEY, null) ?? store.get("gothik-settings-v2", {})),
		theme: siteTheme()
	};
}
function setSetting(k, v) {
	if (k === "theme") try {
		if (v === "system") localStorage.removeItem(THEME_KEY);
		else localStorage.setItem(THEME_KEY, String(v));
	} catch {}
	const { theme: _site, ...own } = getSettings();
	store.set(KEY, k === "theme" ? own : {
		...own,
		[k]: v
	});
	if (k === "theme" || k === "motion" || k === "editorSize") applyTheme();
	if (k === "lang") document.documentElement.lang = v === "pt" ? "pt-BR" : String(v);
}
/** Settings as React state: defaults on the server and while hydrating, then the stored values. */
function useSettings() {
	return useStoreVersion() < 0 ? DEFAULTS : getSettings();
}
var reduced = () => {
	const s = getSettings();
	return s.motion === "reduce" || s.motion === "system" && matchMedia("(prefers-reduced-motion: reduce)").matches;
};
/** While gothik is on screen: its motion, editor size and language follow its settings (the theme is the site's). Undone on the way out. */
function useGothikSettings() {
	useEffect(() => {
		applyTheme();
		const { lang } = getSettings(), root = document.documentElement;
		if (lang !== "en") root.lang = lang === "pt" ? "pt-BR" : lang;
		return () => {
			root.lang = "en";
			root.classList.remove("reduce-motion", "presenting");
		};
	}, []);
}
function applyTheme() {
	const s = getSettings(), root = document.documentElement;
	const dark = s.theme === "dark" || s.theme === "system" && !matchMedia("(prefers-color-scheme: light)").matches;
	root.dataset.theme = dark ? "dark" : "light";
	root.classList.toggle("reduce-motion", s.motion === "reduce");
	document.querySelector("meta[name=theme-color]")?.setAttribute("content", dark ? "#0a0f12" : "#f3f2ec");
	root.style.setProperty("--editor-fs", s.editorSize + "px");
	root.style.setProperty("--editor-lh", Math.round(s.editorSize * 1.63) + "px");
}
var LANGS = [
	["en", "English"],
	["es", "Español"],
	["pt", "Português (Brasil)"]
];
var translate = (lang, en) => lang === "en" ? en : D.i18n[lang]?.[en] ?? en;
/** t('English text') in the current interface language. */
function useT() {
	const { lang } = useSettings();
	return (en) => translate(lang, en);
}
//#endregion
//#region src/go/lib/shell.ts
function createStore(initial) {
	let value = initial;
	const subs = /* @__PURE__ */ new Set();
	return {
		get: () => value,
		set(next) {
			value = typeof next === "function" ? next(value) : next;
			subs.forEach((f) => f());
		},
		subscribe(f) {
			subs.add(f);
			return () => {
				subs.delete(f);
			};
		}
	};
}
function useValue(s, server) {
	return useSyncExternalStore(s.subscribe, s.get, () => server);
}
var toasts = createStore([]);
var toastSeq = 0;
function toast(msg, ms = 2600) {
	const id = ++toastSeq;
	toasts.set((l) => [...l, {
		id,
		msg
	}]);
	setTimeout(() => {
		toasts.set((l) => l.map((t) => t.id === id ? {
			...t,
			out: true
		} : t));
		setTimeout(() => toasts.set((l) => l.filter((t) => t.id !== id)), 260);
	}, ms);
}
var useToasts = () => useValue(toasts, []);
var announcer = createStore("");
var announce = (msg) => {
	announcer.set("");
	setTimeout(() => announcer.set(msg), 30);
};
var useAnnouncement = () => useValue(announcer, "");
var IDLE = {
	state: "Ready",
	tone: "ok",
	step: "",
	gor: "",
	heap: "",
	gc: "",
	cursor: "",
	saved: "Progress stays on this device"
};
var statusStore = createStore(IDLE);
/** Update the status bar. Text fields may contain <b> markup. */
var status = (o) => statusStore.set((s) => ({
	...s,
	...o
}));
var clearStatus = () => statusStore.set((s) => ({
	...s,
	step: "",
	gor: "",
	heap: "",
	gc: "",
	cursor: ""
}));
var useStatus = () => useValue(statusStore, IDLE);
var commands = createStore([]);
/** Register commands while a component is mounted; returns the unregister function (use it as an effect cleanup). */
function registerCommands(list) {
	commands.set((l) => [...l.filter((c) => !list.some((x) => x.id === c.id)), ...list]);
	return () => commands.set((l) => l.filter((c) => !list.includes(c)));
}
var useCommands = () => useValue(commands, []);
var dialog = createStore({ open: null });
var openPalette = (query = "") => dialog.set({
	open: "palette",
	query
});
var openSettings = () => dialog.set({ open: "settings" });
var openKeys = () => dialog.set({ open: "keys" });
/** Generic tool dialog: a title and any React content. */
var openTool = (title, body) => dialog.set({
	open: "tool",
	tool: {
		title,
		body
	}
});
var closeDialog = () => dialog.set({ open: null });
var useDialog = () => useValue(dialog, { open: null });
var canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
function speak(text) {
	if (!canSpeak()) return Promise.resolve();
	speechSynthesis.cancel();
	return new Promise((done) => {
		const u = new SpeechSynthesisUtterance(String(text).slice(0, 400));
		u.lang = "en-US";
		u.rate = Math.min(1.6, Math.max(.8, getSettings().speed));
		const timer = setTimeout(done, 12e3);
		u.onend = u.onerror = () => {
			clearTimeout(timer);
			done();
		};
		speechSynthesis.speak(u);
	});
}
var hush = () => {
	if (canSpeak()) speechSynthesis.cancel();
};
function fuzzy(q, text) {
	if (!q) return {
		score: 1,
		parts: [[text, false]]
	};
	const t = text.toLowerCase(), qq = q.toLowerCase(), at = t.indexOf(qq);
	if (at >= 0) return {
		score: 100 - at + (at === 0 ? 50 : 0),
		parts: [
			[text.slice(0, at), false],
			[text.slice(at, at + q.length), true],
			[text.slice(at + q.length), false]
		]
	};
	let i = 0, score = 0, last = -2;
	const parts = [];
	for (let j = 0; j < text.length; j++) {
		const hit = i < qq.length && t[j] === qq[i];
		if (hit) {
			score += j === last + 1 ? 5 : 1;
			last = j;
			i++;
		}
		const prev = parts.at(-1);
		if (prev && prev[1] === hit) prev[0] += text[j];
		else parts.push([text[j], hit]);
	}
	return i === qq.length ? {
		score,
		parts
	} : null;
}
var href = {
	home: "/go",
	learn: "/go/learn",
	lesson: (id) => ACADEMY_URL[id] || `/go/learn/${id}`,
	playground: "/go/playground",
	program: (id) => `/go/playground?program=${encodeURIComponent(id)}`,
	shared: (src, at = 0) => `/go/playground#src=${src}${at ? "&at=" + at : ""}`,
	articles: "/go/articles",
	article: (id, reading) => `/go/articles/${id}${reading ? "?reading=" + reading : ""}`,
	reading: "/go/reading",
	doc: (id, full = false) => `/go/reading/${id}${full ? "/full" : ""}`,
	glossary: "/go/glossary",
	gotchas: "/go/gotchas",
	gotcha: (id) => `/go/gotchas/${id}`,
	interview: "/go/interview",
	question: (id) => `/go/interview/${id}`,
	puzzle: "/go/puzzle",
	internals: (tab = "strings") => `/go/internals/${tab}`,
	compare: (preset) => preset ? `/go/compare?preset=${preset}` : "/go/compare",
	certificate: (track) => `/go/certificate/${track}`,
	about: "/go/about",
	embed: (src, at = 0) => `/go/embed#src=${src}${at ? "&at=" + at : ""}`
};
/** Translate a prototype hash link (#lesson=A07, #gotcha=nil-error, #playground&src=…) to an app URL. */
function fromLegacyHash(hash) {
	const raw = hash.replace(/^#/, "");
	if (!raw || raw.length > 1e5) return null;
	const [head, ...rest] = raw.split("&");
	const eq = head.indexOf("=");
	const name = eq >= 0 ? head.slice(0, eq) : head;
	const params = new URLSearchParams(rest.join("&"));
	let id = eq >= 0 ? head.slice(eq + 1) : "";
	try {
		id = decodeURIComponent(id);
	} catch {
		return null;
	}
	const lessonId = ALIAS[id] || id, at = Number(params.get("at")) || 0;
	switch (name) {
		case "home": return href.home;
		case "learn": return href.learn;
		case "academy": return href.articles;
		case "reading":
		case "library": return href.reading;
		case "glossary": return href.glossary;
		case "about":
		case "brief":
		case "styleguide": return href.about;
		case "playground": return params.get("src") ? href.shared(params.get("src"), at) : href.playground;
		case "embed": return params.get("src") ? href.embed(params.get("src"), at) : null;
		case "gotchas": return href.gotchas;
		case "gotcha": return D.gotcha(id) ? href.gotcha(id) : null;
		case "interview": return id ? href.question(id) : href.interview;
		case "puzzle": return href.puzzle;
		case "internals": return LAB_TABS.includes(id || "strings") ? href.internals(id || "strings") : null;
		case "compare": {
			const p = params.get("preset") || id;
			const a = params.get("a"), b = params.get("b");
			return a || b ? `/go/compare#a=${a || ""}&b=${b || ""}` : href.compare(p || void 0);
		}
		case "certificate": return href.certificate(id);
		case "lesson": return D.lesson(lessonId) ? href.lesson(lessonId) : null;
		case "play": return D.program(id) ? href.program(id) : D.lesson(lessonId) ? href.program(D.lesson(lessonId).examples?.[0] || "") : href.playground;
		case "article": return D.lesson(lessonId) ? href.article(lessonId, params.get("reading") || void 0) : null;
		case "source": return D.doc(id) ? href.doc(id, params.get("full") === "1") : null;
		default: return null;
	}
}
//#endregion
//#region src/go/lib/router.tsx
function Link({ href, prefetch: _prefetch, scroll, replace, ...rest }) {
	if (/^(https?:|mailto:|#)/.test(href)) return /* @__PURE__ */ jsx("a", {
		href,
		...rest
	});
	return /* @__PURE__ */ jsx(import_dist.Link, {
		to: href,
		replace,
		preventScrollReset: scroll === false,
		...rest
	});
}
function useRouter() {
	const navigate = (0, import_dist.useNavigate)();
	return useMemo(() => ({
		push: (to, _o) => navigate(to),
		replace: (to, o) => navigate(to, {
			replace: true,
			preventScrollReset: o?.scroll === false
		}),
		back: () => navigate(-1)
	}), [navigate]);
}
function usePathname() {
	const { pathname } = (0, import_dist.useLocation)();
	return pathname.startsWith("/go") ? pathname.slice(3) || "/" : pathname;
}
var useSearchParams = () => (0, import_dist.useSearchParams)()[0];
//#endregion
//#region src/go/components/shell/StatusBar.tsx
function StatusBar() {
	const s = useStatus(), t = useT(), path = usePathname();
	useEffect(() => {
		if (!path.startsWith("/playground") && !/^\/learn\/./.test(path)) clearStatus();
	}, [path]);
	const stat = (id, html, cls = "stat hide-sm") => html ? /* @__PURE__ */ jsx("span", {
		className: cls,
		id,
		dangerouslySetInnerHTML: { __html: html }
	}) : null;
	return /* @__PURE__ */ jsxs("footer", {
		className: "statusbar",
		"aria-label": "Status",
		children: [
			/* @__PURE__ */ jsxs("span", {
				className: "stat",
				children: [/* @__PURE__ */ jsx("span", {
					className: "led " + s.tone,
					id: "sb-led"
				}), /* @__PURE__ */ jsx("b", {
					id: "sb-state",
					children: t(s.state)
				})]
			}),
			/* @__PURE__ */ jsx("span", {
				className: "stat hide-sm",
				id: "sb-go",
				children: D.meta.semanticsLabel || "Go 1.26 subset"
			}),
			stat("sb-step", s.step, "stat"),
			stat("sb-gor", s.gor),
			stat("sb-heap", s.heap),
			stat("sb-gc", s.gc),
			/* @__PURE__ */ jsx("span", { className: "spacer" }),
			stat("sb-cursor", s.cursor),
			/* @__PURE__ */ jsx("span", {
				className: "stat hide-sm",
				id: "sb-saved",
				children: t(s.saved)
			}),
			/* @__PURE__ */ jsxs("button", {
				className: "stat hide-sm",
				id: "sb-keys",
				type: "button",
				title: "Keyboard shortcuts",
				onClick: openKeys,
				children: ["? ", t("keys")]
			})
		]
	});
}
function Toasts() {
	const list = useToasts(), said = useAnnouncement();
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		id: "toasts",
		role: "status",
		"aria-live": "polite",
		children: list.map((x) => /* @__PURE__ */ jsx("div", {
			className: "toast" + (x.out ? " out" : ""),
			children: x.msg
		}, x.id))
	}), /* @__PURE__ */ jsx("div", {
		className: "sr-only",
		id: "announcer",
		"aria-live": "polite",
		children: said
	})] });
}
//#endregion
//#region src/go/lib/packs.ts
var PACKKEY = "gothik-packs-v1";
var packs = {
	list: () => {
		const v = store.get(PACKKEY, []);
		return Array.isArray(v) ? v : [];
	},
	save: (list) => store.set(PACKKEY, list)
};
var lessons = () => {
	const ps = typeof window === "undefined" ? [] : packs.list();
	return ps.length ? [...D.lessons, ...ps.flatMap((p) => p.lessons)] : D.lessons;
};
var programs = () => {
	const ps = typeof window === "undefined" ? [] : packs.list();
	return ps.length ? [...D.programs, ...ps.flatMap((p) => p.programs)] : D.programs;
};
var tracks = () => typeof window !== "undefined" && packs.list().length ? [...D.tracks, {
	id: "X",
	title: "Imported lessons"
}] : D.tracks;
var program = (id) => programs().find((p) => p.id === id);
/** Built-in + imported content as React state (built-in only on the server and while hydrating). */
function useCatalog() {
	return useStoreVersion() < 0 ? {
		lessons: D.lessons,
		programs: D.programs,
		tracks: D.tracks
	} : {
		lessons: lessons(),
		programs: programs(),
		tracks: tracks()
	};
}
//#endregion
//#region src/go/lib/progress.ts
var PKEY = "gothik-progress-v2";
var empty = (epoch = 0) => ({
	version: 2,
	epoch,
	lessons: {},
	drafts: {},
	last: null,
	legacy: null
});
function load() {
	const p = store.get(PKEY, null);
	if (!p || typeof p !== "object" || p.version !== 2) return empty();
	p.lessons || (p.lessons = {});
	p.drafts || (p.drafts = {});
	return p;
}
var save = (p) => store.set(PKEY, p);
var edit = (f) => {
	const p = load();
	f(p);
	return save(p);
};
var P = {
	status: (id) => load().lessons[id]?.status || "not-started",
	done: (id) => P.status(id) === "completed",
	count: () => Object.values(load().lessons).filter((r) => r.status === "completed").length,
	mark(id, status) {
		edit((p) => {
			const r = p.lessons[id] || {
				status: "not-started",
				answers: {}
			};
			if (r.status === "completed" && status !== "completed" && status !== "not-started") return;
			p.lessons[id] = {
				...r,
				status,
				updated: Date.now()
			};
			p.last = id;
		});
		if (status === "completed" && ACADEMY_URL[id]) markDone(id);
	},
	answer(id, qid, value, correct) {
		edit((p) => {
			const r = p.lessons[id] || {
				status: "in-progress",
				answers: {}
			};
			r.answers = {
				...r.answers || {},
				[qid]: {
					value: String(value),
					correct: !!correct
				}
			};
			r.updated = Date.now();
			if (r.status === "not-started") r.status = "in-progress";
			p.lessons[id] = r;
		});
	},
	answers: (id) => load().lessons[id]?.answers || {},
	updated: (id) => load().lessons[id]?.updated || 0,
	draft(key) {
		const d = load().drafts[key];
		return typeof d === "string" ? d : d?.text ?? null;
	},
	saveDraft(key, text) {
		edit((p) => {
			const old = p.drafts[key];
			p.drafts[key] = {
				text,
				updated: Date.now(),
				alternatives: typeof old === "object" ? old.alternatives || [] : []
			};
		});
	},
	clearDraft(key) {
		edit((p) => {
			delete p.drafts[key];
		});
	},
	get last() {
		return load().last;
	},
	setLast(id) {
		edit((p) => {
			p.last = id;
		});
	},
	export: () => JSON.stringify(load(), null, 2),
	import(text) {
		const p = JSON.parse(text);
		if (!p || p.version !== 2 || typeof p.lessons !== "object") throw Error("This is not a gothik progress file.");
		save({
			...load(),
			...p,
			lessons: p.lessons || {},
			drafts: p.drafts || {}
		});
	},
	reset() {
		save(empty((load().epoch || 0) + 1));
	}
};
/** Re-render on progress changes; returns P for convenience. Values read on the server are empty. */
function useProgress() {
	useStoreVersion();
	return P;
}
var PATHKEY = "gothik-path-v1";
var learnPath = {
	get: () => store.get(PATHKEY, "path-1"),
	set: (id) => store.set(PATHKEY, id),
	of: () => D.paths.find((x) => x.id === learnPath.get()) || null
};
function nextLesson(id) {
	const ls = lessons(), path = learnPath.of(), i = path ? path.lessons.indexOf(id) : -1;
	if (i >= 0) return ls.find((l) => l.id === path.lessons[i + 1]) || null;
	return ls[ls.findIndex((l) => l.id === id) + 1] || null;
}
var b64u = {
	enc(u8) {
		let s = "";
		for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
		return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
	},
	dec(s) {
		const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
		const u8 = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
		return u8;
	}
};
async function pack(text) {
	const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
	return b64u.enc(new Uint8Array(await new Response(stream).arrayBuffer()));
}
async function unpack(code) {
	if (!/^[\w-]{1,100000}$/.test(String(code || ""))) throw Error("bad link");
	const reader = new Blob([b64u.dec(code)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
	const parts = [];
	let n = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		n += value.length;
		if (n > 65536) {
			reader.cancel();
			throw Error("too big");
		}
		parts.push(value);
	}
	return new TextDecoder("utf-8", { fatal: true }).decode(await new Blob(parts).arrayBuffer());
}
/** Params in the fragment, e.g. #src=…&at=3 → { src, at }. */
var hashParams = () => new URLSearchParams(location.hash.replace(/^#/, ""));
var origin = () => location.origin;
function download(blob, name) {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
}
/** SVG text → PNG blob (a data: URL keeps the canvas untainted). */
async function svgToPNG(svg, w, h, k = 2) {
	const img = new Image();
	img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
	await img.decode();
	const c = document.createElement("canvas");
	c.width = w * k;
	c.height = h * k;
	const ctx = c.getContext("2d");
	ctx.scale(k, k);
	ctx.drawImage(img, 0, 0, w, h);
	return new Promise((done) => c.toBlob(done, "image/png"));
}
async function copyText(text, input) {
	try {
		await navigator.clipboard.writeText(text);
		toast("Copied.");
		return true;
	} catch {
		if (input) {
			input.focus();
			input.select();
		}
		toast("Press ⌘C / Ctrl+C to copy.");
		return false;
	}
}
//#endregion
//#region src/go/components/shell/Dialogs.tsx
/** A native modal <dialog> driven by `open`. Clicking the backdrop or a [data-close] element closes it. */
function Modal({ open, id, label, labelledBy, width, className, children, onClose = closeDialog }) {
	const ref = useRef(null);
	useEffect(() => {
		const d = ref.current;
		if (!d) return;
		if (open && !d.open) d.showModal();
		if (!open && d.open) d.close();
	}, [open]);
	return /* @__PURE__ */ jsx("dialog", {
		ref,
		id,
		className,
		"aria-label": label,
		"aria-labelledby": labelledBy,
		style: width ? { width: `min(${width}px, calc(100vw - 32px))` } : void 0,
		onClose,
		onClick: (e) => {
			if (e.target === ref.current || e.target.closest("[data-close]")) ref.current?.close();
		},
		children: open ? children : null
	});
}
function Head({ id, title }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dialog-head",
		children: [/* @__PURE__ */ jsx("h2", {
			id,
			children: title
		}), /* @__PURE__ */ jsx("button", {
			className: "icon-btn",
			type: "button",
			"data-close": true,
			"aria-label": "Close",
			children: /* @__PURE__ */ jsx(Icon, { name: "x" })
		})]
	});
}
function Palette({ initial }) {
	const router = useRouter(), commands = useCommands(), { lessons, programs, tracks } = useCatalog();
	const [q, setQ] = useState(initial), [sel, setSel] = useState(0);
	const go = (to) => () => router.push(to);
	const items = useMemo(() => [
		...commands.map((c) => ({ ...c })),
		...lessons.map((l) => ({
			kind: "lesson",
			title: l.id + "  " + l.title,
			hint: tracks.find((t) => t.id === l.track)?.title,
			run: go(href.lesson(l.id))
		})),
		...programs.map((p) => ({
			kind: "example",
			title: p.title,
			hint: p.id,
			run: go(href.program(p.id))
		})),
		...D.glossary.map((g) => ({
			kind: "term",
			title: g.term,
			hint: (g.beginner || "").slice(0, 60),
			run: go(href.glossary + "#" + encodeURIComponent(g.term))
		})),
		...[
			["Learn", href.learn],
			["Playground", href.playground],
			["Articles", href.articles],
			["Reading shelf", href.reading],
			["Glossary", href.glossary],
			["Go gotchas", href.gotchas],
			["Go interview questions", href.interview],
			["Daily puzzle", href.puzzle],
			["Compare two programs", href.compare()],
			["Internals lab", href.internals(LAB_TABS[0])],
			["Import a real Go trace", href.internals("trace")],
			["About gothik", href.about],
			["Home", href.home]
		].map(([title, to]) => ({
			kind: "go to",
			title,
			run: go(to)
		}))
	], [
		commands,
		lessons,
		programs,
		tracks
	]);
	const list = useMemo(() => {
		const scored = [];
		for (const it of items) {
			const m = fuzzy(q.trim(), it.title);
			if (m) scored.push({
				it,
				m,
				s: m.score + (it.kind === "command" ? 8 : 0)
			});
		}
		return scored.sort((a, b) => b.s - a.s).slice(0, 60);
	}, [items, q]);
	const run = (i) => {
		const x = list[i];
		if (!x) return;
		document.getElementById("palette")?.close();
		closeDialog();
		x.it.run();
	};
	useEffect(() => {
		document.getElementById("pal-" + sel)?.scrollIntoView({ block: "nearest" });
	}, [sel]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "palette-input",
			children: [/* @__PURE__ */ jsx(Icon, { name: "search" }), /* @__PURE__ */ jsx("input", {
				autoFocus: true,
				value: q,
				placeholder: "Type a lesson, example, term or command…",
				autoComplete: "off",
				spellCheck: false,
				role: "combobox",
				"aria-expanded": "true",
				"aria-controls": "palette-list",
				"aria-autocomplete": "list",
				"aria-activedescendant": list.length ? "pal-" + sel : "",
				onChange: (e) => {
					setQ(e.target.value);
					setSel(0);
				},
				onKeyDown: (e) => {
					if (e.key === "ArrowDown") {
						e.preventDefault();
						setSel((s) => (s + 1) % Math.max(1, list.length));
					}
					if (e.key === "ArrowUp") {
						e.preventDefault();
						setSel((s) => (s - 1 + list.length) % Math.max(1, list.length));
					}
					if (e.key === "Enter") {
						e.preventDefault();
						run(sel);
					}
				}
			})]
		}),
		/* @__PURE__ */ jsx("ul", {
			className: "palette-list scroll",
			id: "palette-list",
			role: "listbox",
			"aria-label": "Results",
			children: list.length ? list.map((x, i) => /* @__PURE__ */ jsxs("li", {
				role: "option",
				id: "pal-" + i,
				"aria-selected": i === sel,
				onClick: () => run(i),
				onMouseMove: () => setSel(i),
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "kind",
						children: x.it.kind
					}),
					/* @__PURE__ */ jsx("span", { children: x.m.parts.map(([txt, hit], k) => hit ? /* @__PURE__ */ jsx("mark", { children: txt }, k) : txt) }),
					x.it.keys ? /* @__PURE__ */ jsx("span", {
						className: "hint",
						children: /* @__PURE__ */ jsx("kbd", { children: x.it.keys })
					}) : x.it.hint ? /* @__PURE__ */ jsx("span", {
						className: "hint",
						children: x.it.hint
					}) : null
				]
			}, x.it.kind + x.it.title + i)) : /* @__PURE__ */ jsx("li", {
				className: "dim",
				style: { cursor: "default" },
				children: "No matches"
			})
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "palette-foot",
			children: [
				/* @__PURE__ */ jsxs("span", { children: [
					/* @__PURE__ */ jsx("kbd", { children: "↑" }),
					/* @__PURE__ */ jsx("kbd", { children: "↓" }),
					" move"
				] }),
				/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("kbd", { children: "↵" }), " open"] }),
				/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("kbd", { children: "esc" }), " close"] })
			]
		})
	] });
}
function Seg({ k, opts }) {
	const s = useSettings(), t = useT();
	return /* @__PURE__ */ jsx("div", {
		className: "seg",
		children: opts.map(([v, label]) => /* @__PURE__ */ jsx("button", {
			type: "button",
			"aria-pressed": String(s[k]) === v,
			onClick: () => setSetting(k, v),
			children: t(label)
		}, v))
	});
}
function SettingsBody() {
	const s = useSettings(), t = useT(), Pr = useProgress(), { lessons } = useCatalog();
	const [armed, setArmed] = useState(false);
	useEffect(() => {
		if (!armed) return;
		const id = setTimeout(() => setArmed(false), 3e3);
		return () => clearTimeout(id);
	}, [armed]);
	return /* @__PURE__ */ jsxs("div", {
		className: "dialog-body",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "field",
				children: [
					/* @__PURE__ */ jsx("span", { children: t("Language") }),
					/* @__PURE__ */ jsx(Seg, {
						k: "lang",
						opts: LANGS
					}),
					s.lang !== "en" && /* @__PURE__ */ jsx("span", {
						className: "faint",
						style: { fontSize: 12 },
						children: t("The interface is translated. Lessons, narration and readings are in English for now.")
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "field",
				children: [/* @__PURE__ */ jsx("span", { children: t("Theme") }), /* @__PURE__ */ jsx(Seg, {
					k: "theme",
					opts: [
						["system", "System"],
						["dark", "Dark"],
						["light", "Light"]
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "field",
				children: [/* @__PURE__ */ jsx("span", { children: t("Motion") }), /* @__PURE__ */ jsx(Seg, {
					k: "motion",
					opts: [
						["system", "System"],
						["full", "Full"],
						["reduce", "Reduced"]
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "field",
				children: [/* @__PURE__ */ jsx("span", { children: t("Narration") }), /* @__PURE__ */ jsx(Seg, {
					k: "depth",
					opts: [["simple", "Simple words"], ["hood", "Under the hood"]]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "field",
				children: [/* @__PURE__ */ jsx("span", { children: t("Editor") }), /* @__PURE__ */ jsxs("div", {
					className: "row",
					children: [/* @__PURE__ */ jsxs("label", {
						className: "switch",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: s.live,
							onChange: (e) => setSetting("live", e.target.checked)
						}), t("Run as I type")]
					}), /* @__PURE__ */ jsxs("label", {
						className: "switch",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: s.tabs,
							onChange: (e) => setSetting("tabs", e.target.checked)
						}), t("Indent with tabs")]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("label", {
				className: "field",
				children: [/* @__PURE__ */ jsxs("span", { children: [
					t("Editor font size"),
					" · ",
					/* @__PURE__ */ jsxs("b", { children: [s.editorSize, "px"] })
				] }), /* @__PURE__ */ jsx("input", {
					type: "range",
					min: 12,
					max: 18,
					step: .5,
					value: s.editorSize,
					onChange: (e) => setSetting("editorSize", Number(e.target.value))
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "field",
				children: [
					/* @__PURE__ */ jsxs("span", { children: [
						t("Progress"),
						" (",
						Pr.count(),
						"/",
						lessons.length,
						")"
					] }),
					/* @__PURE__ */ jsxs("div", {
						className: "row",
						style: { flexWrap: "wrap" },
						children: [
							/* @__PURE__ */ jsx("button", {
								className: "btn sm",
								type: "button",
								onClick: () => download(new Blob([P.export()], { type: "application/json" }), "gothik-progress.json"),
								children: t("Export…")
							}),
							/* @__PURE__ */ jsxs("label", {
								className: "btn sm",
								style: { cursor: "pointer" },
								children: [t("Import…"), /* @__PURE__ */ jsx("input", {
									type: "file",
									accept: "application/json,.json",
									hidden: true,
									onChange: async (e) => {
										const f = e.target.files?.[0];
										e.target.value = "";
										if (!f) return;
										try {
											P.import(await f.text());
											toast("Progress imported.");
										} catch (err) {
											toast(err.message);
										}
									}
								})]
							}),
							/* @__PURE__ */ jsx("button", {
								className: "btn sm ghost",
								type: "button",
								style: { color: "var(--bad)" },
								onClick: () => {
									if (armed) {
										P.reset();
										toast("Progress reset.");
										closeDialog();
									} else setArmed(true);
								},
								children: t(armed ? "Click again to reset" : "Reset progress")
							})
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "faint",
						style: { fontSize: 12 },
						children: t("Everything stays in this browser. Nothing is sent anywhere.")
					})
				]
			})
		]
	});
}
var KEYS = [
	["⌘K / Ctrl K", "Command palette"],
	["⌘↵ / Ctrl ↵", "Run"],
	["Space or K", "Play / pause"],
	["→ or L", "Step forward"],
	["← or J", "Step back"],
	["Home / End", "First / last step"],
	["[ and ]", "Previous / next big event"],
	["F", "Fit the stage"],
	["+ / −", "Zoom"],
	["⌘B / Ctrl B", "Toggle guide"],
	["⌘/ / Ctrl /", "Comment line"],
	["Esc then Tab", "Leave the editor"],
	["V", "Read steps aloud"],
	["P", "Presentation mode"],
	["?", "This list"]
];
function Dialogs() {
	const d = useDialog(), t = useT();
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(Modal, {
			open: d.open === "palette",
			id: "palette",
			label: "Command palette",
			children: /* @__PURE__ */ jsx(Palette, { initial: d.query || "" })
		}),
		/* @__PURE__ */ jsxs(Modal, {
			open: d.open === "settings",
			labelledBy: "settings-title",
			width: 520,
			children: [/* @__PURE__ */ jsx(Head, {
				id: "settings-title",
				title: t("Settings")
			}), /* @__PURE__ */ jsx(SettingsBody, {})]
		}),
		/* @__PURE__ */ jsxs(Modal, {
			open: d.open === "keys",
			labelledBy: "keys-title",
			width: 560,
			children: [/* @__PURE__ */ jsx(Head, {
				id: "keys-title",
				title: t("Keyboard shortcuts")
			}), /* @__PURE__ */ jsx("div", {
				className: "dialog-body",
				children: /* @__PURE__ */ jsx("div", {
					style: {
						display: "grid",
						gridTemplateColumns: "auto 1fr",
						gap: "10px 20px",
						fontSize: 13
					},
					children: KEYS.map(([k, desc]) => [/* @__PURE__ */ jsx("span", { children: k.split(" or ").map((x, i) => /* @__PURE__ */ jsxs("span", { children: [i ? " or " : "", /* @__PURE__ */ jsx("kbd", { children: x })] }, x)) }, k), /* @__PURE__ */ jsx("span", {
						className: "dim",
						children: desc
					}, k + "d")])
				})
			})]
		}),
		/* @__PURE__ */ jsxs(Modal, {
			open: d.open === "tool",
			labelledBy: "tool-title",
			width: 760,
			children: [/* @__PURE__ */ jsx(Head, {
				id: "tool-title",
				title: d.tool?.title || ""
			}), /* @__PURE__ */ jsx("div", {
				className: "dialog-body",
				children: d.tool?.body
			})]
		})
	] });
}
/** ⌘K palette, ? shortcuts, and first-visit bookkeeping. */
function GlobalKeys() {
	useEffect(() => {
		const onKey = (e) => {
			const mod = e.metaKey || e.ctrlKey, el = e.target;
			if (mod && e.key.toLowerCase() === "k") {
				e.preventDefault();
				if (document.querySelector("dialog[open] .palette-input")) closeDialog();
				else openPalette();
				return;
			}
			if (e.key === "?" && !el.closest?.("input, textarea, select, dialog")) {
				e.preventDefault();
				openKeys();
			}
		};
		document.addEventListener("keydown", onKey);
		if (!getSettings().seen && location.pathname !== "/go") setSetting("seen", true);
		return () => document.removeEventListener("keydown", onKey);
	}, []);
	return null;
}
//#endregion
//#region src/go/components/View.tsx
function View({ children, className = "", style }) {
	return /* @__PURE__ */ jsx("section", {
		className: "view enter " + className,
		style,
		children
	});
}
//#endregion
//#region src/go/lib/run.ts
var loadEngine = () => import("./engine-CNF8JFcj.js");
var loadStage = () => import("./stage-CX9Rx11p.js");
var loadEditor = () => import("./editor-BbUtuhji.js");
var loadLabs = () => import("./labs-m1ToGhLF.js");
var makeWorker = () => new Worker(new URL("../core/worker.js", import.meta.url), { type: "module" });
var active = /* @__PURE__ */ new Map();
async function execute(source, { seed = 42, owner = "main", ...options } = {}) {
	const { GothikExecution } = await loadEngine();
	active.get(owner)?.stop();
	const run = GothikExecution.start(source, {
		seed,
		...options,
		makeWorker
	});
	active.set(owner, run);
	const r = await run.promise;
	if (active.get(owner) === run) active.delete(owner);
	return r;
}
var traceOf = (r) => r?.states && r.states.length ? r.states : null;
/** Static check (no run). */
async function check(source) {
	const { GoInterpreter } = await loadEngine();
	try {
		return (GoInterpreter.check(source).diagnostics || []).slice(0, 20);
	} catch (e) {
		const m = /:(\d+):(\d+):\s*(.*)$/.exec(String(e.message || ""));
		return [{
			line: Number(m?.[1] || 1),
			column: Number(m?.[2] || 1),
			message: m?.[3] || String(e.message || e)
		}];
	}
}
function createPlayer({ stage, onShow, speed = () => getSettings().speed, delay = 950, wait = null }) {
	let trace = null, idx = 0, timer, playing = false;
	let onState = null;
	const len = () => trace ? trace.length : 0;
	function show(i, animate = true) {
		if (!trace || !len()) return;
		i = Math.max(0, Math.min(len() - 1, i));
		const jump = Math.abs(i - idx) > 1, prev = i > 0 ? trace[i - 1] : null;
		idx = i;
		stage?.show(trace[i], {
			animate: animate && !jump,
			prev
		});
		onShow?.(trace[i], i, prev);
	}
	function play() {
		if (!trace || playing) return;
		if (idx >= len() - 1) show(0, false);
		playing = true;
		onState?.(true);
		const step = () => {
			if (!playing) return;
			if (idx >= len() - 1) {
				pause();
				return;
			}
			show(idx + 1, true);
			const hold = wait?.();
			const next = () => {
				if (playing) timer = setTimeout(step, delay / speed());
			};
			if (hold) hold.then(next);
			else next();
		};
		timer = setTimeout(step, 250 / speed());
	}
	function pause() {
		playing = false;
		clearTimeout(timer);
		onState?.(false);
	}
	return {
		setTrace(t, at = 0) {
			pause();
			trace = t;
			idx = -1;
			stage?.clear();
			if (t && t.length) {
				idx = 0;
				show(Math.min(at, t.length - 1), false);
			}
		},
		show,
		play,
		pause,
		toggle() {
			if (playing) pause();
			else play();
		},
		step: (d = 1) => {
			pause();
			show(idx + d, true);
		},
		get idx() {
			return idx;
		},
		get len() {
			return len();
		},
		get trace() {
			return trace;
		},
		get playing() {
			return playing;
		},
		onState(f) {
			onState = f;
		}
	};
}
//#endregion
//#region src/go/lib/starter.ts
var STARTER = "package main\n\nimport \"fmt\"\n\ntype Point struct{ X, Y int }\n\nfunc newPoint(x, y int) *Point {\n	p := Point{x, y}\n	return &p // p outlives this call, so it moves to the heap\n}\n\nfunc main() {\n	nums := []int{1, 2}\n	nums = append(nums, 3) // no spare room: a new backing array\n\n	pt := newPoint(3, 4)\n	pt.X = 10\n\n	done := make(chan int)\n	go func() {\n		done <- len(nums)\n	}()\n	fmt.Println(*pt, <-done)\n}\n";
//#endregion
//#region src/go/components/workbench/bench.ts
var PHASES = [
	["read", "Read"],
	["watch", "Watch"],
	["try", "Try"],
	["check", "Check"]
];
var SCHED_PREEMPT = 2;
var SPEEDS = [
	.25,
	.5,
	1,
	2,
	4
];
var MYKEY = "gothik-programs-v1";
var NKEY = "gothik-notes-v1";
var mine = () => {
	const v = store.get(MYKEY, []);
	return Array.isArray(v) ? v : [];
};
var saveMineList = (list) => store.set(MYKEY, list);
var notes = () => store.get(NKEY, null) || {};
var saveNotes = (all) => store.set(NKEY, all);
var srcHash = (t) => {
	let h = 2166136261;
	for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
	return (h >>> 0).toString(36);
};
var plain = (html) => new DOMParser().parseFromString(html, "text/html").body.textContent || "";
var lineOf = (s) => s && s.line >= 0 ? s.line + 1 : 0;
var norm$1 = (s) => String(s ?? "").replace(/\r/g, "").split("\n").map((l) => l.trim()).join("\n").trim();
var reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A lesson's hands-on challenge: the capstone exercise if it has one, else its "try" task. */
function tryOf(l) {
	const cap = l.capstone;
	if (cap?.goal?.stdout != null) {
		const g = cap.goal, extra = [g.maxModelAllocations != null ? "with at most " + g.maxModelAllocations + " heap allocation" + (g.maxModelAllocations === 1 ? "" : "s") : "", g.noRaces ? "with no data race" : ""].filter(Boolean).join(" and ");
		return {
			task: "Start from the program in the editor and change it so it prints `" + g.stdout.trim() + "`" + (extra ? " " + extra : "") + ".",
			hints: cap.hints,
			expect: "^\\s*" + reEsc(g.stdout.trim()) + "\\s*$",
			maxAllocs: g.maxModelAllocations,
			noRaces: g.noRaces,
			solution: program(cap.solution)?.source
		};
	}
	return l.try || null;
}
/** Distinct heap objects per source line, plus the model's "moved to heap" decisions. */
function heapSummary(t) {
	const per = /* @__PURE__ */ new Map();
	for (const st of t || []) for (const o of st.objects || []) {
		const ln = typeof o.site === "object" ? o.site?.line : o.site;
		if (!(ln > 0)) continue;
		if (!per.has(ln)) per.set(ln, /* @__PURE__ */ new Set());
		per.get(ln).add(o.id);
	}
	return {
		per,
		moved: t?.at(-1)?.escape || [],
		objects: [...per.values()].reduce((n, x) => n + x.size, 0)
	};
}
var STYLE_PROPS = [
	"fill",
	"fill-opacity",
	"stroke",
	"stroke-width",
	"stroke-dasharray",
	"stroke-opacity",
	"stroke-linecap",
	"stroke-linejoin",
	"opacity",
	"font-family",
	"font-size",
	"font-weight",
	"letter-spacing",
	"dominant-baseline",
	"text-anchor",
	"display",
	"visibility",
	"marker-start",
	"marker-end"
];
var videoType = () => typeof MediaRecorder === "function" && typeof HTMLCanvasElement.prototype.captureStream === "function" ? [
	"video/webm;codecs=vp9",
	"video/webm",
	"video/mp4"
].find((t) => MediaRecorder.isTypeSupported(t)) : void 0;
var TUTOR_KEY = "gothik-ai-key";
var TUTOR_MODEL = "claude-opus-5-5";
var TUTOR_SYSTEM = "You are a patient Go tutor inside gothik, an app that animates a Go program step by step (stack frames, heap objects, slices, goroutines, channels, garbage collection). Teach Socratically: give a hint or a guiding question before a full answer, and give the full answer only when the learner asks for it or is clearly stuck after hints. Keep replies under 120 words, in plain language, with at most one short code snippet. Refer to what the learner can see on the stage when it helps. gothik runs a teaching model of the runtime: its addresses, sizes, scheduling and GC timing are simplified, so say so when a question depends on real runtime details. Be accurate about Go semantics.";
/** Something to run once the playground has loaded (a command started from a lesson). */
var pending = { fn: null };
var Bench = class {
	changed() {
		this.v++;
		this.subs.forEach((f) => f());
	}
	stepped() {
		this.sv++;
		this.stepSubs.forEach((f) => f());
	}
	constructor(mode) {
		_defineProperty(this, "S", null);
		_defineProperty(this, "Ed", null);
		_defineProperty(this, "editor", null);
		_defineProperty(this, "stage", null);
		_defineProperty(this, "player", null);
		_defineProperty(this, "stageHost", null);
		_defineProperty(this, "ready", false);
		_defineProperty(this, "dead", false);
		_defineProperty(this, "mountId", 0);
		_defineProperty(this, "opts", {
			seed: 42,
			gcPercent: 100,
			memoryLimit: null,
			schedule: "default",
			preempt: 0,
			picks: []
		});
		_defineProperty(this, "mode", null);
		_defineProperty(this, "lesson", null);
		_defineProperty(this, "programId", null);
		_defineProperty(this, "key", "playground");
		_defineProperty(this, "shared", null);
		_defineProperty(this, "result", null);
		_defineProperty(this, "lastRun", null);
		_defineProperty(this, "runId", 0);
		_defineProperty(this, "sum", null);
		_defineProperty(this, "narrCache", /* @__PURE__ */ new Map());
		_defineProperty(this, "problems", []);
		_defineProperty(this, "allocs", []);
		_defineProperty(this, "explored", null);
		_defineProperty(this, "dirty", false);
		_defineProperty(this, "running", false);
		_defineProperty(this, "stale", false);
		_defineProperty(this, "exit", null);
		_defineProperty(this, "empty", { kind: "idle" });
		_defineProperty(this, "lens", "stage");
		_defineProperty(this, "pane", "code");
		_defineProperty(this, "presenting", false);
		_defineProperty(this, "recording", false);
		_defineProperty(this, "phase", "read");
		_defineProperty(this, "phasesDone", /* @__PURE__ */ new Set());
		_defineProperty(this, "prediction", null);
		_defineProperty(this, "predictResult", null);
		_defineProperty(this, "tryMsg", null);
		_defineProperty(this, "cur", null);
		_defineProperty(this, "playing", false);
		_defineProperty(this, "capOverride", null);
		_defineProperty(this, "speaking", null);
		_defineProperty(this, "tutorChat", []);
		_defineProperty(this, "tutorLog", []);
		_defineProperty(this, "tutorSrc", null);
		_defineProperty(this, "tutorKey", "");
		_defineProperty(this, "timers", {});
		_defineProperty(this, "v", 0);
		_defineProperty(this, "sv", 0);
		_defineProperty(this, "subs", /* @__PURE__ */ new Set());
		_defineProperty(this, "stepSubs", /* @__PURE__ */ new Set());
		_defineProperty(this, "sub", (f) => {
			this.subs.add(f);
			return () => {
				this.subs.delete(f);
			};
		});
		_defineProperty(this, "subStep", (f) => {
			this.stepSubs.add(f);
			return () => {
				this.stepSubs.delete(f);
			};
		});
		_defineProperty(this, "mounts", 0);
		this.pane = mode === "lesson" ? "guide" : "code";
	}
	async mount(edHost, stageHost) {
		const token = ++this.mounts;
		this.dead = false;
		const [{ GothikStage: S }, { GothikEditor: Ed }] = await Promise.all([loadStage(), loadEditor()]);
		if (this.dead || token !== this.mounts) return;
		this.S = S;
		this.Ed = Ed;
		this.stageHost = stageHost;
		this.editor = Ed.mount(edHost, {
			onChange: (src) => this.onChange(src),
			onRun: () => this.run({
				autoplay: true,
				force: true
			}),
			onHover: (w) => this.onHover(w),
			onGutter: (l) => this.onGutter(l),
			onCursor: (l, c) => status({ cursor: "Ln " + l + ", Col " + c }),
			tabs: () => getSettings().tabs
		});
		this.editor.el.setAttribute("aria-describedby", "editor-help");
		this.editor.el.addEventListener("keydown", (e) => {
			if (e.shiftKey && e.altKey && e.code === "KeyF") {
				e.preventDefault();
				this.tidy();
			}
		});
		this.stage = S.create(stageHost, {
			speed: () => getSettings().speed,
			onFollow: (v) => setSetting("follow", v),
			onPick: (n) => this.onPick(n)
		});
		this.stage.setFollow(getSettings().follow, false);
		this.player = createPlayer({
			stage: this.stage,
			onShow: (s, i) => this.onShow(s, i),
			wait: () => getSettings().voice ? this.speaking : null
		});
		this.player.onState((p) => {
			this.playing = p;
			this.stepped();
		});
		this.ready = true;
		this.mountId = token;
		this.changed();
	}
	unmount(edHost) {
		this.dead = true;
		this.player?.pause();
		hush();
		if (this.presenting) this.present(false);
		Object.values(this.timers).forEach(clearTimeout);
		this.stage?.destroy();
		if (edHost) edHost.innerHTML = "";
		this.ready = false;
		this.mode = null;
		this.lesson = null;
		this.shared = null;
		this.editor = this.stage = this.player = null;
	}
	later(name, ms, f) {
		clearTimeout(this.timers[name]);
		this.timers[name] = setTimeout(f, ms);
	}
	narr(i, depth = getSettings().depth) {
		const t = this.player?.trace;
		if (!t || !this.S) return this.S ? this.S.narrate(null) : {
			color: "var(--accent)",
			label: "start",
			kind: "start",
			html: ""
		};
		const key = i + "|" + depth;
		if (!this.narrCache.has(key)) this.narrCache.set(key, this.S.narrate(t[i], i ? t[i - 1] : null, depth));
		return this.narrCache.get(key);
	}
	caption() {
		if (this.capOverride) return this.capOverride;
		if (!this.cur) return null;
		const n = this.narr(this.cur.i);
		return {
			label: n.label || n.kind,
			color: n.color,
			html: n.html
		};
	}
	onShow(s, i) {
		const ln = lineOf(s), player = this.player;
		this.editor.update({
			now: ln,
			ghosts: this.sum ? this.S.ghostsAt(this.sum, i) : /* @__PURE__ */ new Map()
		});
		if (ln) this.editor.setNow(ln, true);
		this.cur = {
			s,
			i
		};
		this.capOverride = null;
		const n = this.narr(i);
		if (!player.playing) announce(n.html.replace(/<[^>]+>/g, ""));
		if (getSettings().voice) this.speaking = speak(plain(n.html));
		const gors = this.S.goroutinesOf(s).filter((g) => g.state !== "finished").length;
		status({
			step: "step <b>" + (i + 1) + "</b>/" + player.len,
			gor: "<b>" + gors + "</b> goroutine" + (gors === 1 ? "" : "s"),
			heap: "heap <b>" + (s.modelStats?.HeapAlloc ?? 0) + " B</b>",
			gc: "GC <b>" + (s.gc || "idle") + "</b>"
		});
		this.stepped();
		if (i === player.len - 1 && this.mode === "lesson" && this.phase === "watch") {
			this.markPhase("watch");
			if (this.prediction != null && this.result) {
				const actual = norm$1(this.result.stdout);
				this.predictResult = {
					ok: norm$1(this.prediction) === actual,
					actual
				};
				this.changed();
			}
		}
	}
	/** Re-show the current step (after the voice is switched on, for example). */
	reshow() {
		const p = this.player;
		if (p?.trace && p.idx >= 0) this.onShow(p.trace[p.idx], p.idx);
	}
	showProblems(list) {
		this.problems = list;
		this.editor?.setDiagnostics(list);
		this.changed();
	}
	showAllocs(t) {
		const { per, moved } = heapSummary(t);
		const lines = /* @__PURE__ */ new Set([...per.keys(), ...moved.map((m) => m.site)]);
		const max = Math.max(1, ...[...per.values()].map((x) => x.size));
		this.allocs = [...lines].map((line) => ({
			line,
			objects: per.get(line)?.size || 0,
			moved: moved.filter((m) => m.site === line)
		})).map((x) => ({
			...x,
			level: Math.max(x.objects / max, x.moved.length ? .6 : 0)
		})).sort((a, b) => b.objects - a.objects || a.line - b.line);
		this.editor.setHeat(new Map(this.allocs.map((x) => [x.line, x])));
	}
	runOptions() {
		const o = this.opts, out = {
			seed: o.seed,
			gcPercent: o.gcPercent,
			owner: "workbench"
		};
		if (o.memoryLimit) out.memoryLimit = o.memoryLimit;
		if (o.schedule !== "default") {
			out.schedule = o.schedule;
			out.preempt = o.preempt;
		}
		if (o.picks.length) {
			out.picks = o.picks;
			out.preempt = o.preempt || SCHED_PREEMPT;
		}
		return out;
	}
	playheadKey() {
		const p = this.player;
		if (!p.trace || p.idx < 0) return null;
		if (p.idx >= p.len - 1) return {
			end: true,
			line: 0,
			nth: 0
		};
		const ln = lineOf(p.trace[p.idx]);
		let nth = 0;
		for (let k = 0; k <= p.idx; k++) if (lineOf(p.trace[k]) === ln) nth++;
		return {
			end: false,
			line: ln,
			nth
		};
	}
	findPlayhead(t, key) {
		if (!key) return 0;
		if (key.end) return t.length - 1;
		let nth = 0, best = 0;
		for (let k = 0; k < t.length; k++) if (lineOf(t[k]) === key.line) {
			nth++;
			best = k;
			if (nth === key.nth) return k;
		}
		return best;
	}
	async run({ autoplay = false, keep = false, force = false } = {}) {
		const { editor, player } = this;
		if (!editor || !player) return;
		const src = editor.value;
		if (!force && src === this.lastRun && player.trace) {
			if (autoplay) player.play();
			return;
		}
		if (src !== this.lastRun && this.lastRun != null) this.opts.picks = [];
		const id = ++this.runId;
		const problems = await check(src);
		if (this.dead || id !== this.runId) return;
		this.showProblems(problems);
		if (problems.length) {
			this.running = false;
			status({
				state: problems.length + " problem" + (problems.length > 1 ? "s" : ""),
				tone: "bad"
			});
			if (!player.trace) this.empty = {
				kind: "problems",
				list: problems
			};
			else {
				this.stale = true;
				this.capOverride = {
					label: "paused",
					color: this.S.COLOR.bad,
					html: "Showing the last version that ran. Fix line <span class=\"num\">" + problems[0].line + "</span> — " + problems[0].message.replace(/[&<>]/g, (c) => ({
						"&": "&amp;",
						"<": "&lt;",
						">": "&gt;"
					})[c]) + " — and it updates."
				};
				this.stepped();
			}
			this.changed();
			return;
		}
		const key = keep ? this.playheadKey() : null;
		this.lastRun = src;
		status({
			state: "Running",
			tone: "busy"
		});
		this.running = true;
		this.changed();
		let r;
		try {
			r = await execute(src, this.runOptions());
		} catch (e) {
			r = {
				states: [],
				error: String(e?.message || e),
				code: "INTERNAL"
			};
		}
		if (this.dead || id !== this.runId) return;
		this.running = false;
		this.result = r;
		const t = traceOf(r);
		if (!t) {
			const list = r.diagnostics?.length ? r.diagnostics : [{
				line: r.line || 1,
				column: r.column || 1,
				message: String(r.error || "Could not run this program.").replace(/^main\.go:\d+:\d+:\s*/, "")
			}];
			if (r.code === "STOPPED") {
				this.empty = {
					kind: "stopped",
					msg: r.error
				};
				status({
					state: "Stopped",
					tone: "bad"
				});
			} else {
				this.showProblems(list);
				this.empty = {
					kind: "problems",
					list
				};
				status({
					state: "Error",
					tone: "bad"
				});
			}
			this.exit = {
				cls: "chip bad",
				text: r.code === "STOPPED" ? "stopped" : "did not run"
			};
			this.changed();
			return;
		}
		this.empty = null;
		this.sum = this.S.summarize(t);
		this.narrCache = /* @__PURE__ */ new Map();
		editor.setHits(this.sum.hits);
		this.showAllocs(t);
		const limit = r.code === "LIMIT";
		const runtimeErr = !limit && (r.code === "RUNTIME" || !!r.exitStatus && r.exitStatus !== 0 || !!r.error);
		this.stale = false;
		editor.setDiagnostics([], runtimeErr || limit ? r.line || -1 : -1);
		this.exit = {
			cls: "chip " + (runtimeErr || limit ? "bad" : "accent"),
			text: limit ? "stopped · step limit" : runtimeErr ? "panic · exit " + (r.exitStatus || 2) : "exit 0 · " + t.length + " steps"
		};
		status({
			state: limit ? "Stopped at " + t.length + " steps" : runtimeErr ? "Panicked" : "Ready",
			tone: runtimeErr || limit ? "bad" : "ok"
		});
		if (limit) toast("Stopped after " + (t.length - 1) + " steps — is there a loop that never ends?", 4e3);
		player.setTrace(t, (runtimeErr || limit) && !autoplay ? t.length - 1 : key ? this.findPlayhead(t, key) : 0);
		if (this.mode === "lesson" && this.phase === "try") this.checkTry();
		this.changed();
		if (autoplay) player.play();
	}
	onChange(src) {
		this.dirty = true;
		this.later("draft", 400, () => {
			P.saveDraft(this.key, src);
			status({ saved: "Saved on this device" });
		});
		this.later("check", 220, () => check(src).then((l) => {
			if (!this.dead && src === this.editor?.value) this.showProblems(l);
		}));
		if (getSettings().live) this.later("live", 480, () => this.run({ keep: true }));
		else if (this.player?.trace && src !== this.lastRun) this.exit = {
			cls: "chip",
			text: "edited · press Run"
		};
		this.changed();
	}
	onHover(word) {
		if (!this.player?.trace) return false;
		return this.stage.highlight(word ? { names: [word] } : null);
	}
	onGutter(line) {
		const p = this.player, t = p.trace;
		if (!t) return;
		for (let d = 1; d <= t.length; d++) {
			const k = (p.idx + d) % t.length;
			if (lineOf(t[k]) === line) {
				p.pause();
				p.show(k, true);
				return;
			}
		}
		toast("Line " + line + " never runs in this program.");
	}
	onPick(node) {
		const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			"\"": "&quot;",
			"'": "&#39;"
		})[c]);
		if (!node || node.type === "label") {
			this.stage.highlight(null);
			this.capOverride = null;
			this.stepped();
			return;
		}
		this.stage.highlight({ keys: [node.key] });
		const o = node.meta?.o, c = node.meta?.c, C = this.S.COLOR;
		let html;
		if (node.type === "frame") html = "<b>" + esc(node.title) + "</b> is a stack frame on " + esc(node.meta.g) + ". It holds " + node.rows.length + " local" + (node.rows.length === 1 ? "" : "s") + " and disappears when the function returns.";
		else if (node.type === "lane") html = "Goroutine <b>" + esc(node.gid) + "</b> is " + esc(node.state) + (node.wait ? " (" + esc(node.wait) + ")" : "") + ". Each goroutine has its own stack of frames.";
		else if (node.type === "chan") html = "A channel with " + (node.cap ? "a buffer of " + node.cap : "no buffer — a sender waits for a receiver") + ". " + node.buf.length + " value" + (node.buf.length === 1 ? "" : "s") + " inside right now.";
		else if (node.type === "cell") html = "<b>" + esc(node.title) + "</b> lives on the heap because something still points to it after its function returned.";
		else if (o) html = "A <b>" + esc(o.kind) + "</b> on the heap" + (o.site ? ", allocated at line <span class=\"num\">" + (o.site.line ?? o.site) + "</span>" : "") + ". " + (o.escape?.reason ? "Why the heap? " + esc(o.escape.reason) : "") + (node.cls.includes("garbage") ? " Nothing points to it any more, so the GC can reclaim it." : "");
		else if (c) html = esc(c.name);
		else html = esc(node.title || "");
		this.capOverride = {
			label: node.type === "obj" ? "heap" : node.type,
			color: node.type === "frame" ? C.stack : node.type === "chan" ? C.chan : node.type === "lane" ? C.gor : C.heap,
			html,
			pinned: true
		};
		this.stepped();
	}
	loadSource(src, key) {
		this.key = key;
		this.lastRun = null;
		this.result = null;
		this.sum = null;
		this.editor.value = src;
		this.dirty = false;
		this.player.setTrace(null);
		this.cur = null;
		this.capOverride = null;
		this.exit = null;
		this.stale = false;
		this.problems = [];
		this.editor.setDiagnostics([]);
		this.allocs = [];
		this.empty = { kind: "idle" };
		status({
			state: "Ready",
			tone: "ok",
			step: "",
			gor: "",
			heap: "",
			gc: ""
		});
		this.changed();
		this.stepped();
	}
	/** Load a program into the playground; unsaved edits stay one ⌘Z away. */
	swapIn(src) {
		const before = this.editor.value, dirty = this.dirty;
		this.programId = null;
		this.loadSource(src, "playground");
		if (dirty && before !== src) {
			this.editor.value = before;
			this.editor.replaceAll(src);
			toast("Loaded. Press ⌘Z in the editor to get your previous code back.", 4500);
		}
		P.saveDraft("playground", src);
	}
	openProgram(progId) {
		this.mode = "play";
		this.lesson = null;
		this.programId = progId;
		const p = progId ? program(progId) : null;
		this.loadSource(p ? p.source : P.draft("playground") ?? "package main\n\nimport \"fmt\"\n\ntype Point struct{ X, Y int }\n\nfunc newPoint(x, y int) *Point {\n	p := Point{x, y}\n	return &p // p outlives this call, so it moves to the heap\n}\n\nfunc main() {\n	nums := []int{1, 2}\n	nums = append(nums, 3) // no spare room: a new backing array\n\n	pt := newPoint(3, 4)\n	pt.X = 10\n\n	done := make(chan int)\n	go func() {\n		done <- len(nums)\n	}()\n	fmt.Println(*pt, <-done)\n}\n", "playground");
		this.run({ autoplay: !!p });
	}
	openShared(code, at) {
		this.shared = code;
		this.mode = "play";
		this.lesson = null;
		this.programId = null;
		this.changed();
		unpack(code).then((src) => {
			this.loadSource(src, "playground");
			return this.run();
		}).then(() => this.player.show(at, false)).catch(() => {
			this.loadSource(P.draft("playground") ?? "package main\n\nimport \"fmt\"\n\ntype Point struct{ X, Y int }\n\nfunc newPoint(x, y int) *Point {\n	p := Point{x, y}\n	return &p // p outlives this call, so it moves to the heap\n}\n\nfunc main() {\n	nums := []int{1, 2}\n	nums = append(nums, 3) // no spare room: a new backing array\n\n	pt := newPoint(3, 4)\n	pt.X = 10\n\n	done := make(chan int)\n	go func() {\n		done <- len(nums)\n	}()\n	fmt.Println(*pt, <-done)\n}\n", "playground");
			toast("This share link is damaged or too large.", 4e3);
		});
	}
	openLesson(l) {
		this.mode = "lesson";
		this.lesson = l;
		this.phase = "read";
		this.prediction = null;
		this.predictResult = null;
		this.tryMsg = null;
		this.phasesDone = new Set(P.done(l.id) ? PHASES.map(([x]) => x) : []);
		P.setLast(l.id);
		this.loadSource(P.draft(l.id) ?? program(l.examples?.[0])?.source ?? "package main\n\nimport \"fmt\"\n\ntype Point struct{ X, Y int }\n\nfunc newPoint(x, y int) *Point {\n	p := Point{x, y}\n	return &p // p outlives this call, so it moves to the heap\n}\n\nfunc main() {\n	nums := []int{1, 2}\n	nums = append(nums, 3) // no spare room: a new backing array\n\n	pt := newPoint(3, 4)\n	pt.X = 10\n\n	done := make(chan int)\n	go func() {\n		done <- len(nums)\n	}()\n	fmt.Println(*pt, <-done)\n}\n", l.id);
		this.run();
	}
	markPhase(p) {
		if (this.phasesDone.has(p)) return;
		this.phasesDone.add(p);
		if (this.lesson && P.status(this.lesson.id) === "not-started") P.mark(this.lesson.id, "in-progress");
		this.changed();
	}
	/** A phase tab was clicked. */
	setPhase(p) {
		if (this.phase === "read") this.markPhase("read");
		this.enterPhase(p);
	}
	/** A "Now try it →" style button: the current phase counts as done. */
	goPhase(p) {
		this.markPhase(this.phase);
		this.enterPhase(p);
		if (p === "watch") {
			this.setPane("stage");
			this.run({ autoplay: true });
		}
	}
	enterPhase(p) {
		this.phase = p;
		const l = this.lesson;
		if (p === "try" && l) {
			this.tryMsg = null;
			const cap = l.capstone;
			if (cap?.starter && this.editor.value === program(l.examples?.[0])?.source) {
				this.loadSource(cap.starter, l.id);
				this.run();
			}
			this.checkTry();
		}
		this.changed();
	}
	predict(text) {
		this.prediction = text;
		this.predictResult = null;
		this.markPhase("read");
		this.enterPhase("watch");
		this.setPane("stage");
		this.run().then(() => {
			this.player?.show(0, false);
			this.player?.play();
		});
	}
	playFromStart() {
		this.setPane("stage");
		if (this.player?.trace) {
			this.player.show(0, false);
			this.player.play();
		} else this.run({ autoplay: true });
	}
	resetExample() {
		const l = this.lesson, src = l?.capstone?.starter || program(l?.examples?.[0])?.source;
		if (!l || !src) return;
		P.clearDraft(l.id);
		this.loadSource(src, l.id);
		this.tryMsg = null;
		this.run();
	}
	checkTry() {
		const l = this.lesson, tc = l && tryOf(l), r = this.result;
		if (!l || this.phase !== "try" || !r || r.exitStatus || !traceOf(r)) return;
		let ok = false;
		if (tc?.expect) try {
			ok = new RegExp(tc.expect).test(r.stdout || "");
		} catch {
			return;
		}
		else ok = this.editor.value !== program(l.examples?.[0])?.source;
		const t = r.states, mallocs = t.at(-1)?.modelStats?.Mallocs ?? 0;
		if (ok && tc?.maxAllocs != null && mallocs > tc.maxAllocs) {
			this.tryMsg = {
				ok: false,
				text: "The output is right, but the run made " + mallocs + " heap allocations. Aim for " + tc.maxAllocs + "."
			};
			this.changed();
			return;
		}
		if (ok && tc?.noRaces && t.some((s) => s.races?.length)) {
			this.tryMsg = {
				ok: false,
				text: "The output is right, but there is still a data race. Add synchronization."
			};
			this.changed();
			return;
		}
		if (!ok) return;
		this.tryMsg = { ok: true };
		this.markPhase("try");
		this.changed();
	}
	setPane(p) {
		const was = this.pane;
		this.pane = p;
		if (p === "stage" && was !== "stage") requestAnimationFrame(() => this.stage?.fit());
		this.changed();
	}
	setLens(l) {
		this.lens = l;
		this.changed();
		this.stepped();
	}
	present(on) {
		if (on === this.presenting) return;
		this.presenting = on;
		document.documentElement.classList.toggle("presenting", on);
		if (on) {
			this.setPane("stage");
			toast("Presentation mode. Arrows or a clicker step; Esc exits.");
		}
		this.changed();
		requestAnimationFrame(() => {
			this.editor?.refresh();
			this.stage?.fit();
		});
	}
	setGC(gcPercent) {
		this.opts.gcPercent = gcPercent;
		this.changed();
		this.run({
			force: true,
			keep: true
		});
	}
	setMemoryLimit(v) {
		this.opts.memoryLimit = v;
		this.changed();
		this.run({
			force: true,
			keep: true
		});
	}
	async exploreSchedules() {
		const src = this.editor.value, groups = /* @__PURE__ */ new Map();
		status({
			state: "Trying schedules",
			tone: "busy"
		});
		for (let seed = 1; seed <= 16; seed++) {
			const r = await execute(src, {
				owner: "explore",
				seed,
				schedule: "random",
				preempt: SCHED_PREEMPT,
				gcPercent: this.opts.gcPercent
			});
			if (this.dead) return;
			const t = traceOf(r);
			if (!t) continue;
			const last = t.at(-1), key = (last.output ?? "") + "\0" + !!last.exitStatus;
			if (!groups.has(key)) groups.set(key, {
				out: last.output ?? "",
				crashed: !!last.exitStatus,
				seeds: []
			});
			groups.get(key).seeds.push(seed);
		}
		this.explored = {
			src,
			groups: [...groups.values()].sort((a, b) => b.seeds.length - a.seeds.length)
		};
		status({
			state: "Ready",
			tone: "ok"
		});
		announce(this.explored.groups.length === 1 ? "Every schedule printed the same output." : this.explored.groups.length + " different outputs from 16 schedules.");
		this.changed();
		this.stepped();
	}
	forcePick(n, gid) {
		const p = this.player;
		const prior = (p.trace || []).filter((x) => x.choice && x.choice.n < n).sort((a, b) => a.choice.n - b.choice.n).map((x) => x.choice.picked);
		this.opts.picks = [...prior, gid];
		const at = p.idx;
		this.run({ force: true }).then(() => {
			if (p.trace) p.show(Math.min(at, p.len - 1), false);
		});
	}
	watchSeed(seed) {
		this.opts = {
			...this.opts,
			schedule: "random",
			preempt: SCHED_PREEMPT,
			seed,
			picks: []
		};
		this.run({ force: true });
	}
	resetSchedule() {
		this.opts = {
			...this.opts,
			schedule: "default",
			preempt: 0,
			seed: 42,
			picks: []
		};
		this.explored = null;
		this.run({ force: true });
	}
	async shareLinks() {
		const code = await pack(this.editor.value), at = Math.max(0, this.player?.idx ?? 0);
		return {
			link: origin() + href.shared(code, at),
			embed: origin() + href.embed(code, at)
		};
	}
	bump(k) {
		const st = store.get("gothik-stats-v1", null) || {};
		st[k] = (st[k] || 0) + 1;
		store.set("gothik-stats-v1", st);
	}
	snapshotSVG() {
		const src = this.stageHost.querySelector(".stage-svg"), box = src.getBoundingClientRect(), player = this.player;
		const w = Math.round(box.width), h = Math.round(box.height), H = h + 64;
		const clone = src.cloneNode(true);
		const from = [src, ...src.querySelectorAll("*")], to = [clone, ...clone.querySelectorAll("*")];
		from.forEach((el, i) => {
			const cs = getComputedStyle(el);
			to[i].setAttribute("style", STYLE_PROPS.map((p) => p + ":" + cs.getPropertyValue(p)).join(";"));
		});
		const page = getComputedStyle(document.querySelector(".gk") || document.body), NS = "http://www.w3.org/2000/svg";
		const mk = (tag, attrs, text) => {
			const e = document.createElementNS(NS, tag);
			for (const k in attrs) e.setAttribute(k, String(attrs[k]));
			if (text) e.textContent = text;
			return e;
		};
		Object.entries({
			xmlns: NS,
			width: w,
			height: H,
			viewBox: "0 0 " + w + " " + H
		}).forEach(([k, v]) => clone.setAttribute(k, String(v)));
		clone.removeAttribute("class");
		clone.prepend(mk("rect", {
			width: w,
			height: H,
			fill: page.backgroundColor
		}));
		const text = plain(this.narr(player.idx).html), font = "font-family:" + page.fontFamily + ";";
		clone.append(mk("rect", {
			y: h,
			width: w,
			height: 64,
			fill: getComputedStyle(document.querySelector(".gk") || document.documentElement).getPropertyValue("--bg-2").trim() || page.backgroundColor
		}), mk("text", {
			x: 16,
			y: h + 26,
			style: font + "font-size:14px;fill:" + page.color
		}, clip(text, Math.floor((w - 32) / 7.4))), mk("text", {
			x: 16,
			y: h + 48,
			style: font + "font-size:11px;opacity:.6;fill:" + page.color
		}, "made with gothik · step " + (player.idx + 1) + " of " + player.len + " · simplified model"));
		return {
			svg: new XMLSerializer().serializeToString(clone),
			w,
			h: H
		};
	}
	async exportImage(kind) {
		const { svg, w, h } = this.snapshotSVG(), name = "gothik-step-" + (this.player.idx + 1);
		this.bump("exports");
		if (kind === "svg") return download(new Blob([svg], { type: "image/svg+xml" }), name + ".svg");
		const b = await svgToPNG(svg, w, h);
		if (b) download(b, name + ".png");
		else toast("Could not draw the image.");
	}
	/** A slideshow video of the run: each step is drawn with its caption and held for a beat. */
	async recordVideo() {
		const type = videoType(), player = this.player;
		if (!type || !player?.trace || this.recording) return;
		this.recording = true;
		player.pause();
		const back = player.idx, last = Math.min(player.len, 150) - 1;
		const first = this.snapshotSVG(), c = document.createElement("canvas");
		c.width = first.w;
		c.height = first.h;
		const ctx = c.getContext("2d"), chunks = [];
		const rec = new MediaRecorder(c.captureStream(30), {
			mimeType: type,
			videoBitsPerSecond: 3e6
		});
		rec.ondataavailable = (e) => {
			if (e.data.size) chunks.push(e.data);
		};
		const stopped = new Promise((done) => {
			rec.onstop = done;
		});
		const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
		let cancelled = false;
		const cancel = (e) => {
			if (e.key === "Escape") cancelled = true;
		};
		addEventListener("keydown", cancel);
		rec.start(250);
		try {
			for (let i = 0; i <= last && !cancelled && !this.dead; i++) {
				player.show(i, false);
				status({
					state: "Recording " + (i + 1) + "/" + (last + 1) + " · Esc stops",
					tone: "busy"
				});
				await new Promise(requestAnimationFrame);
				const img = new Image();
				img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(this.snapshotSVG().svg);
				await img.decode();
				const hold = i === last ? 1600 : Math.max(250, 800 / getSettings().speed);
				for (let t = 0; t < hold; t += 100) {
					ctx.drawImage(img, 0, 0, c.width, c.height);
					await sleep(100);
				}
			}
		} finally {
			rec.stop();
			await stopped;
			removeEventListener("keydown", cancel);
			this.recording = false;
			if (!this.dead) player.show(back, false);
			status({
				state: "Ready",
				tone: "ok"
			});
		}
		this.bump("exports");
		download(new Blob(chunks, { type }), "gothik-run." + (type.startsWith("video/mp4") ? "mp4" : "webm"));
		toast(cancelled ? "Stopped early; saved what was recorded." : "Video saved.");
	}
	tidy() {
		if (!this.editor) return;
		const next = this.Ed.tidy(this.editor.value);
		if (next === this.editor.value) {
			toast("Already tidy.");
			return;
		}
		this.editor.replaceAll(next);
	}
	/** The whole run as Markdown: one numbered line per step, in the current narration depth. */
	transcriptMarkdown() {
		const t = this.player?.trace;
		if (!t) return "";
		let out = "# " + (this.lesson ? this.lesson.id + " · " + this.lesson.title : "Playground program") + "\n\nRecorded with gothik (simplified model), " + t.length + " steps, " + (getSettings().depth === "hood" ? "runtime" : "simple") + " narration.\n\n```go\n" + String(this.editor.value).trimEnd() + "\n```\n\n## Steps\n\n";
		for (let i = 0; i < t.length; i++) out += i + 1 + ". " + plain(this.narr(i).html).replace(/\s+/g, " ").trim() + "\n";
		const printed = t.at(-1).output ?? "";
		return out + (printed ? "\n## Output\n\n```\n" + String(printed).trimEnd() + "\n```\n" : "");
	}
	exportTranscript() {
		if (!this.player?.trace) {
			toast("Run a program first.");
			return;
		}
		download(new Blob([this.transcriptMarkdown()], { type: "text/markdown" }), (this.lesson ? this.lesson.id.toLowerCase() : "gothik") + "-transcript.md");
	}
	tutorContext() {
		const t = this.player?.trace, i = this.player?.idx ?? 0;
		const step = t ? plain(this.narr(i).html) : "", out = t ? String(t[i].output ?? "") : "";
		return "Program (main.go):\n```go\n" + String(this.editor.value).slice(0, 12e3) + "\n```\n" + (this.lesson ? "Lesson: " + this.lesson.id + " " + this.lesson.title + " (phase: " + this.phase + ")\n" : "") + (t ? "The stage is at step " + (i + 1) + " of " + t.length + ", line " + (t[i].line + 1) + ": " + step + "\nOutput so far:\n" + out.slice(-1500) + "\n" : "The program has not run yet.\n") + (this.problems.length ? "Compiler problems: " + this.problems.slice(0, 5).map((d) => "line " + d.line + ": " + d.message).join("; ") + "\n" : "");
	}
	tutorAdd(who, html) {
		this.tutorLog = [...this.tutorLog, {
			who,
			html
		}];
		return this.tutorLog;
	}
	saveTutorKey(k, remember) {
		this.tutorKey = k.trim();
		if (remember) store.set(TUTOR_KEY, this.tutorKey);
		else store.del(TUTOR_KEY);
	}
	async askTutor(question) {
		const key = this.tutorKey || store.get("gothik-ai-key", "");
		if (!key) throw Object.assign(/* @__PURE__ */ new Error("Add your Anthropic API key first."), { kind: "key" });
		this.tutorChat.push({
			role: "user",
			content: this.tutorContext() + "\nQuestion: " + question
		});
		const res = await fetch("https://api.anthropic.com/v1/messages", {
			method: "POST",
			credentials: "omit",
			referrerPolicy: "no-referrer",
			headers: {
				"content-type": "application/json",
				"x-api-key": key,
				"anthropic-version": "2026-10-21",
				"anthropic-beta": "server-side-fallback-2026-07-01",
				"anthropic-dangerous-direct-browser-access": "true"
			},
			body: JSON.stringify({
				model: TUTOR_MODEL,
				max_tokens: 16e3,
				output_config: { effort: "low" },
				fallbacks: "default",
				cache_control: { type: "ephemeral" },
				system: TUTOR_SYSTEM,
				messages: this.tutorChat
			})
		}).catch(() => {
			this.tutorChat.pop();
			throw new Error("Could not reach the API. Check your connection.");
		});
		const body = await res.json().catch(() => ({}));
		if (!res.ok) {
			this.tutorChat.pop();
			const msg = res.status === 401 ? "That API key was rejected." : res.status === 429 ? "Rate limited. Wait a moment and ask again." : res.status >= 500 ? "The API is busy. Try again shortly." : body.error?.message || "The request failed (" + res.status + ").";
			throw Object.assign(new Error(msg), { kind: res.status === 401 ? "key" : "api" });
		}
		if (body.stop_reason === "refusal") {
			this.tutorChat.pop();
			return "The tutor could not help with that one. Try asking about the program in a different way.";
		}
		this.tutorChat.push({
			role: "assistant",
			content: body.content
		});
		return (body.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim() || "(no answer)";
	}
};
/** Re-render on coarse workbench changes (a run, an edit, a phase). */
var useBench = (b) => useSyncExternalStore(b.sub, () => b.v, () => 0);
/** Re-render when the playhead moves. */
var useStep = (b) => useSyncExternalStore(b.subStep, () => b.sv, () => 0);
//#endregion
//#region src/go/components/HighlightedCode.tsx
function HighlightedCode({ source, className = "mono", style }) {
	const [html, setHtml] = useState(() => esc(source));
	useEffect(() => {
		let on = true;
		loadEditor().then(({ GothikEditor }) => {
			if (on) setHtml(GothikEditor.highlightLine(source));
		});
		return () => {
			on = false;
		};
	}, [source]);
	return /* @__PURE__ */ jsx("pre", {
		tabIndex: 0,
		className,
		style,
		dangerouslySetInnerHTML: { __html: html }
	});
}
//#endregion
//#region src/go/components/workbench/escapes.ts
function parseGcflags(text) {
	const out = [];
	for (const raw of String(text).split("\n")) {
		const m = /^\s*(?:\.\/)?[^\s:]*\.go:(\d+):(\d+):\s*(.+?)\s*$/.exec(raw);
		if (!m) continue;
		const msg = m[3];
		let x;
		if (x = /^moved to heap: (.+)$/.exec(msg)) out.push({
			line: +m[1],
			kind: "heap",
			name: x[1],
			msg
		});
		else if (x = /^(.+) escapes to heap$/.exec(msg)) out.push({
			line: +m[1],
			kind: "escapes",
			name: x[1],
			msg
		});
		else if (x = /^(.+) does not escape$/.exec(msg)) out.push({
			line: +m[1],
			kind: "stack",
			name: x[1],
			msg
		});
	}
	return out;
}
function compareEscapes(compiler, model) {
	const rows = [], used = /* @__PURE__ */ new Set();
	const modelAt = (line, name) => model.findIndex((m, k) => !used.has(k) && m.site === line && (!name || m.name === name));
	for (const c of compiler.filter((c) => c.kind !== "stack")) {
		const k = modelAt(c.line, c.kind === "heap" ? c.name : null);
		if (k >= 0) {
			used.add(k);
			rows.push({
				line: c.line,
				compiler: c.msg,
				model: model[k].diagnostic,
				verdict: "agree",
				why: model[k].reason
			});
		} else rows.push({
			line: c.line,
			compiler: c.msg,
			model: "—",
			verdict: "compiler only",
			why: c.kind === "escapes" ? "The model does not track every escape, such as values converted to interfaces for fmt calls." : "The model kept this on the stack."
		});
	}
	model.forEach((m, k) => {
		if (used.has(k)) return;
		const stack = compiler.find((c) => c.kind === "stack" && c.line === m.site);
		rows.push({
			line: m.site,
			compiler: stack ? stack.msg : "—",
			model: m.diagnostic,
			verdict: stack ? "disagree" : "model only",
			why: m.reason
		});
	});
	return rows.sort((a, b) => a.line - b.line);
}
//#endregion
//#region src/go/components/workbench/tools.tsx
var seq = 0;
function ShareDialog({ b, links, onClose }) {
	const linkRef = useRef(null), embedRef = useRef(null);
	const p = b.player, can = !!p?.trace;
	const frame = links ? "<iframe src=\"" + esc(links.embed) + "\" width=\"720\" height=\"420\" style=\"border:0;border-radius:8px\" title=\"A Go program running in gothik\" loading=\"lazy\"></iframe>" : "";
	const video = links ? videoType() : void 0;
	return /* @__PURE__ */ jsxs(Modal, {
		open: !!links,
		labelledBy: "share-title",
		width: 560,
		onClose,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dialog-head",
			children: [/* @__PURE__ */ jsx("h2", {
				id: "share-title",
				children: "Share this program"
			}), /* @__PURE__ */ jsx("button", {
				className: "icon-btn",
				type: "button",
				"data-close": true,
				"aria-label": "Close",
				children: /* @__PURE__ */ jsx(Icon, { name: "x" })
			})]
		}), links && /* @__PURE__ */ jsxs("div", {
			className: "dialog-body share-body",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "field",
					children: [/* @__PURE__ */ jsx("span", { children: "Link. The code is inside the link; nothing is uploaded." }), /* @__PURE__ */ jsxs("div", {
						className: "share-row",
						children: [/* @__PURE__ */ jsx("input", {
							className: "input",
							id: "share-link",
							ref: linkRef,
							readOnly: true,
							value: links.link,
							"aria-label": "Share link"
						}), /* @__PURE__ */ jsx("button", {
							className: "btn sm primary",
							type: "button",
							onClick: () => copyText(links.link, linkRef.current),
							children: "Copy"
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "field",
					children: [
						/* @__PURE__ */ jsx("span", { children: "Embed in a blog post or doc" }),
						/* @__PURE__ */ jsx("textarea", {
							className: "input",
							id: "share-embed",
							ref: embedRef,
							rows: 3,
							readOnly: true,
							"aria-label": "Embed code",
							value: frame
						}),
						/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("button", {
							className: "btn sm",
							type: "button",
							onClick: () => copyText(frame, embedRef.current),
							children: "Copy embed code"
						}) })
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "field",
					children: [/* @__PURE__ */ jsx("span", { children: can ? "Picture of step " + (p.idx + 1) + " with its caption" : "Run the program to export a picture" }), /* @__PURE__ */ jsxs("div", {
						className: "row",
						style: { flexWrap: "wrap" },
						children: [
							/* @__PURE__ */ jsx("button", {
								className: "btn sm",
								type: "button",
								disabled: !can,
								onClick: () => b.exportImage("png"),
								children: "Download PNG"
							}),
							/* @__PURE__ */ jsx("button", {
								className: "btn sm",
								type: "button",
								disabled: !can,
								onClick: () => b.exportImage("svg"),
								children: "Download SVG"
							}),
							video && /* @__PURE__ */ jsx("button", {
								className: "btn sm",
								type: "button",
								disabled: !can,
								title: "Steps 1 to " + Math.min(p?.len ?? 0, 150) + ", one per beat, with captions",
								onClick: () => {
									onClose();
									b.recordVideo();
								},
								children: "Record video"
							})
						]
					})]
				})
			]
		})]
	});
}
var TONE = {
	agree: "var(--ok)",
	disagree: "var(--bad)",
	"compiler only": "var(--signal)",
	"model only": "var(--signal)"
};
function EscapeCheck({ model, source }) {
	const [text, setText] = useState("");
	const compiler = parseGcflags(text), rows = compareEscapes(compiler, model);
	const count = (v) => rows.filter((r) => r.verdict === v).length;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("p", {
			className: "dim",
			style: { fontSize: 13 },
			children: [
				"gothik decides heap or stack with a few labelled rules. The real compiler decides with escape analysis. Save this program as ",
				/* @__PURE__ */ jsx("code", { children: "main.go" }),
				", run ",
				/* @__PURE__ */ jsx("code", { children: "go build -gcflags=-m main.go" }),
				", and paste the output here."
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "row",
			children: [/* @__PURE__ */ jsx("button", {
				className: "btn sm",
				type: "button",
				onClick: () => copyText(source),
				children: "Copy program"
			}), /* @__PURE__ */ jsx("button", {
				className: "btn sm",
				type: "button",
				onClick: () => copyText("go build -gcflags=-m main.go"),
				children: "Copy command"
			})]
		}),
		/* @__PURE__ */ jsx("textarea", {
			className: "input mono",
			id: "gcflags-in",
			rows: 7,
			style: {
				height: "auto",
				padding: "8px 10px",
				fontSize: 12
			},
			placeholder: "./main.go:8:2: moved to heap: p",
			"aria-label": "Compiler output",
			value: text,
			onChange: (e) => setText(e.target.value)
		}),
		/* @__PURE__ */ jsx("div", {
			id: "gcflags-out",
			"aria-live": "polite",
			children: !text ? null : !compiler.length ? /* @__PURE__ */ jsxs("p", {
				className: "faint",
				style: { fontSize: 12 },
				children: [
					"No escape lines found yet. Lines look like ",
					/* @__PURE__ */ jsx("code", { children: "./main.go:8:2: moved to heap: p" }),
					"."
				]
			}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("p", {
				style: { fontSize: 13 },
				children: [
					/* @__PURE__ */ jsx("b", { children: count("agree") }),
					" agree · ",
					/* @__PURE__ */ jsx("b", { children: count("disagree") }),
					" disagree · ",
					/* @__PURE__ */ jsx("b", { children: count("compiler only") }),
					" only the compiler reports · ",
					/* @__PURE__ */ jsx("b", { children: count("model only") }),
					" only the model reports"
				]
			}), /* @__PURE__ */ jsx("div", {
				className: "table-view",
				style: {
					position: "static",
					maxHeight: 340,
					overflow: "auto"
				},
				children: /* @__PURE__ */ jsxs("table", {
					className: "feat",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Line" }),
						/* @__PURE__ */ jsx("th", { children: "Compiler" }),
						/* @__PURE__ */ jsx("th", { children: "gothik model" }),
						/* @__PURE__ */ jsx("th", { children: "Verdict" })
					] }) }), /* @__PURE__ */ jsx("tbody", { children: rows.map((r, k) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", {
							className: "mono",
							children: r.line
						}),
						/* @__PURE__ */ jsx("td", {
							className: "mono",
							children: r.compiler
						}),
						/* @__PURE__ */ jsx("td", {
							className: "mono",
							children: r.model
						}),
						/* @__PURE__ */ jsxs("td", { children: [
							/* @__PURE__ */ jsx("b", {
								style: { color: TONE[r.verdict] },
								children: r.verdict
							}),
							/* @__PURE__ */ jsx("br", {}),
							/* @__PURE__ */ jsx("span", {
								className: "faint",
								style: { fontSize: 11 },
								children: r.why || ""
							})
						] })
					] }, k)) })]
				})
			})] })
		})
	] });
}
function escapeTool(b) {
	if (!b.player?.trace) {
		toast("Run a program first.");
		return;
	}
	openTool("Check the model against the Go compiler", /* @__PURE__ */ jsx(EscapeCheck, {
		model: b.player.trace.at(-1)?.escape || [],
		source: b.editor.value
	}, ++seq));
}
function NoteEditor({ hash, i }) {
	const [v, setV] = useState(() => notes()[hash]?.[i] || "");
	const save = (text) => {
		const all = notes();
		all[hash] = { ...all[hash] || {} };
		if (text) all[hash][i] = text;
		else delete all[hash][i];
		saveNotes(all);
		closeDialog();
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("p", {
			className: "dim",
			style: { fontSize: 13 },
			children: "Shown under the stage whenever this program reaches this step in presentation mode. Saved on this device."
		}),
		/* @__PURE__ */ jsx("textarea", {
			className: "input",
			id: "note-in",
			rows: 3,
			style: {
				height: "auto",
				padding: "8px 10px"
			},
			maxLength: 300,
			autoFocus: true,
			value: v,
			onChange: (e) => setV(e.target.value)
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "row",
			children: [/* @__PURE__ */ jsx("button", {
				className: "btn primary sm",
				type: "button",
				onClick: () => save(v.trim()),
				children: "Save note"
			}), /* @__PURE__ */ jsx("button", {
				className: "btn sm ghost",
				type: "button",
				onClick: () => save(""),
				children: "Remove"
			})]
		})
	] });
}
function noteTool(b) {
	const p = b.player;
	if (!p?.trace) return;
	openTool("Note for step " + (p.idx + 1), /* @__PURE__ */ jsx(NoteEditor, {
		hash: srcHash(b.editor.value),
		i: p.idx
	}, ++seq));
}
async function qrTool(b) {
	const [{ link }, { GothikQR }] = await Promise.all([b.shareLinks(), loadLabs()]);
	if (!GothikQR) {
		toast("QR codes are not available in this build.");
		return;
	}
	let svg;
	try {
		svg = GothikQR.svg(link, {
			ecc: "L",
			border: 4
		});
	} catch {
		toast("This program is too long for a QR code. Share the link instead.");
		return;
	}
	openTool("Scan to open this program", /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "qr-box",
		dangerouslySetInnerHTML: { __html: svg }
	}), /* @__PURE__ */ jsx("p", {
		className: "dim",
		style: {
			fontSize: 12,
			textAlign: "center"
		},
		children: "The code holds the whole program; nothing is uploaded."
	})] }));
}
function solutionTool(source) {
	openTool("One way to solve it", /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("p", {
		className: "dim",
		style: { fontSize: 13 },
		children: "Other answers can be right too. Copy what helps."
	}), /* @__PURE__ */ jsx(HighlightedCode, {
		source,
		className: "code-block"
	}, ++seq)] }));
}
//#endregion
//#region src/go/components/workbench/Console.tsx
var plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
function Output({ b }) {
	useStep(b);
	const ref = useRef(null);
	useEffect(() => {
		if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
	});
	const cur = b.cur, p = b.player, r = b.result;
	let body;
	if (!cur || !p?.trace) body = /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("span", {
			className: "prompt",
			children: "$"
		}),
		" ",
		/* @__PURE__ */ jsx("span", {
			className: "meta",
			children: "ready — press Run"
		})
	] });
	else {
		const out = cur.s.stdout ?? cur.s.output ?? "", finished = cur.i === p.len - 1, stderr = r?.stderr?.trimEnd();
		body = /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsx("span", {
				className: "prompt",
				children: "$"
			}),
			" ",
			/* @__PURE__ */ jsx("span", {
				className: "meta",
				children: "go run main.go"
			}),
			"\n",
			out,
			!finished ? /* @__PURE__ */ jsx("span", { className: "caret" }) : stderr && (r?.exitStatus || r?.code) ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
				className: "err",
				children: stderr
			}), /exit status \d+$/.test(stderr) ? null : /* @__PURE__ */ jsxs(Fragment$1, { children: ["\n", /* @__PURE__ */ jsxs("span", {
				className: "meta",
				children: ["exit status ", r?.exitStatus || 1]
			})] })] }) : /* @__PURE__ */ jsx("span", {
				className: "meta",
				children: "program exited"
			})
		] });
	}
	return /* @__PURE__ */ jsx("pre", {
		className: "console-body scroll",
		id: "console-body",
		role: "tabpanel",
		"aria-live": "polite",
		ref,
		children: body
	});
}
function Console({ b }) {
	useBench(b);
	const [tab, setTab] = useState("output"), [collapsed, setCollapsed] = useState(false);
	const objects = b.allocs.reduce((n, x) => n + x.objects, 0), moved = b.allocs.reduce((n, x) => n + x.moved.length, 0);
	const focus = (line) => b.editor?.focusLine(line);
	const tabBtn = (id, label, count = 0, title) => /* @__PURE__ */ jsxs("button", {
		className: "tab",
		role: "tab",
		id: "tab-" + id,
		type: "button",
		"aria-selected": tab === id,
		"aria-controls": "console-body",
		title,
		onClick: () => setTab(id),
		children: [label, count ? /* @__PURE__ */ jsx("span", {
			className: "count",
			id: id === "allocs" ? "alloc-count" : "problem-count",
			children: count
		}) : null]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "console" + (collapsed ? " collapsed" : ""),
		id: "console",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "console-head",
			children: [
				/* @__PURE__ */ jsxs("div", {
					role: "tablist",
					"aria-label": "Console",
					style: { display: "flex" },
					children: [
						tabBtn("output", "Output"),
						tabBtn("problems", "Problems", b.problems.length),
						tabBtn("allocs", "Heap", objects, "What lands on the heap, line by line (teaching model)")
					]
				}),
				/* @__PURE__ */ jsx("span", { className: "spacer" }),
				b.exit && /* @__PURE__ */ jsx("span", {
					className: b.exit.cls,
					id: "exit-chip",
					children: b.exit.text
				}),
				/* @__PURE__ */ jsx("button", {
					className: "icon-btn",
					id: "console-toggle",
					type: "button",
					"aria-label": "Collapse console",
					"aria-expanded": !collapsed,
					style: {
						width: 26,
						height: 26
					},
					onClick: () => setCollapsed((c) => !c),
					children: /* @__PURE__ */ jsx(Icon, {
						name: "chevron",
						style: { transform: collapsed ? "rotate(-90deg)" : "rotate(90deg)" }
					})
				})
			]
		}), tab === "output" ? /* @__PURE__ */ jsx(Output, { b }) : /* @__PURE__ */ jsx("pre", {
			className: "console-body scroll",
			id: "console-body",
			role: "tabpanel",
			"aria-live": "polite",
			children: tab === "problems" ? b.problems.length ? b.problems.map((d, k) => /* @__PURE__ */ jsxs("button", {
				className: "problem",
				type: "button",
				onClick: () => focus(d.line),
				children: [
					"● main.go:",
					d.line,
					":",
					d.column || 1,
					"  ",
					d.message
				]
			}, k)) : /* @__PURE__ */ jsx("span", {
				className: "meta",
				children: "No problems. The checker found nothing to fix."
			}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [b.allocs.length ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
				/* @__PURE__ */ jsxs("span", {
					className: "meta",
					children: [
						plural(objects, "heap object"),
						" drawn, ",
						plural(moved, "variable"),
						" moved to the heap (simplified model). Busiest lines first:"
					]
				}),
				"\n",
				b.allocs.map((x) => /* @__PURE__ */ jsxs("button", {
					className: "problem heap-line",
					type: "button",
					onClick: () => focus(x.line),
					children: [
						"main.go:",
						x.line,
						"  ",
						x.objects ? plural(x.objects, "object") : "",
						x.moved.map((m) => (x.objects ? " · " : "") + m.diagnostic + ": " + m.reason).join("")
					]
				}, x.line))
			] }) : /* @__PURE__ */ jsx("span", {
				className: "meta",
				children: b.player?.trace ? "Nothing on the heap. Everything stayed on the stack." : "Run the program to see what lands on the heap."
			}), b.player?.trace && /* @__PURE__ */ jsxs(Fragment$1, { children: ["\n", /* @__PURE__ */ jsx("button", {
				className: "btn sm",
				type: "button",
				onClick: () => escapeTool(b),
				children: "Compare with the real Go compiler…"
			})] })] })
		})]
	});
}
//#endregion
//#region src/go/components/Quiz.tsx
var norm = (s) => String(s ?? "").replace(/\r/g, "").split("\n").map((l) => l.trim()).join("\n").trim();
function hash(t) {
	let h = 2166136261;
	for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
	return (h >>> 0).toString(36);
}
function Quiz({ lesson, onComplete }) {
	useProgress();
	const saved = useHydrated() ? P.answers(lesson.id) : {};
	const [flash, setFlash] = useState({});
	const [values, setValues] = useState({});
	const total = lesson.quiz.length;
	const right = lesson.quiz.filter((q) => saved[q.id]?.correct).length;
	function answer(qi, value) {
		const q = lesson.quiz[qi];
		const expected = q.type === "predict-output" ? program(q.example)?.expected?.stdout : q.answer;
		const said = String(value).trim().toLowerCase(), want = String(expected ?? "").trim().toLowerCase();
		const ok = q.type === "predict-output" ? norm(value) === norm(expected) : said === want || q.type === "fill-blank" && want.includes(".") && said === want.split(".").pop();
		P.answer(lesson.id, q.id, value, ok);
		setFlash((f) => ({
			...f,
			[q.id]: ok ? "right" : "wrong"
		}));
		if (ok && lesson.quiz.every((x) => x.id === q.id || P.answers(lesson.id)[x.id]?.correct)) onComplete?.();
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "quiz",
		children: [lesson.quiz.map((q, qi) => {
			const rec = saved[q.id], state = flash[q.id] || (rec?.correct ? "right" : "");
			const val = values[q.id] ?? rec?.value ?? "";
			const setVal = (v) => setValues((x) => ({
				...x,
				[q.id]: v
			}));
			let input;
			if (q.type === "multiple-choice") {
				const choices = [...q.choices || []].sort((a, b) => hash(q.id + a).localeCompare(hash(q.id + b)));
				input = /* @__PURE__ */ jsx("div", {
					className: "choices",
					children: choices.map((c) => /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => answer(qi, c),
						children: c
					}, c))
				});
			} else if (q.type === "fill-blank") input = /* @__PURE__ */ jsxs("div", {
				className: "row",
				children: [/* @__PURE__ */ jsx("input", {
					className: "input mono",
					style: { flex: 1 },
					placeholder: "your answer",
					value: val,
					onChange: (e) => setVal(e.target.value),
					onKeyDown: (e) => {
						if (e.key === "Enter") answer(qi, val);
					}
				}), /* @__PURE__ */ jsx("button", {
					className: "btn sm",
					type: "button",
					onClick: () => answer(qi, val),
					children: "Check"
				})]
			});
			else input = /* @__PURE__ */ jsxs(Fragment$1, { children: [
				/* @__PURE__ */ jsx(HighlightedCode, {
					source: program(q.example)?.source || "",
					style: {
						margin: 0,
						padding: "8px 10px",
						borderRadius: 6,
						background: "var(--code-bg)",
						border: "1px solid var(--line)",
						fontSize: 12,
						maxHeight: 180,
						overflow: "auto"
					}
				}),
				/* @__PURE__ */ jsx("textarea", {
					className: "input mono",
					rows: 2,
					style: {
						height: "auto",
						padding: "8px 10px"
					},
					placeholder: "exact output",
					value: val,
					onChange: (e) => setVal(e.target.value)
				}),
				/* @__PURE__ */ jsx("button", {
					className: "btn sm",
					type: "button",
					onClick: () => answer(qi, val),
					children: "Check"
				})
			] });
			return /* @__PURE__ */ jsxs("div", {
				className: "quiz-q " + state,
				children: [
					/* @__PURE__ */ jsxs("span", {
						className: "eyebrow",
						children: [
							"Question ",
							qi + 1,
							" of ",
							total
						]
					}),
					/* @__PURE__ */ jsx("p", {
						style: {
							color: "var(--text)",
							fontWeight: 560
						},
						children: q.question
					}),
					input,
					/* @__PURE__ */ jsx("p", {
						className: "feedback",
						"aria-live": "polite",
						children: state === "right" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
							/* @__PURE__ */ jsx("span", {
								style: { color: "var(--ok)" },
								children: "Correct."
							}),
							" ",
							/* @__PURE__ */ jsx("span", { dangerouslySetInnerHTML: { __html: md(q.explanation || "") } })
						] }) : state === "wrong" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
							/* @__PURE__ */ jsx("span", {
								style: { color: "var(--bad)" },
								children: "Not quite."
							}),
							" ",
							q.type === "predict-output" ? "Run it and step through the prints." : "Look at the lesson idea again."
						] }) : null
					})
				]
			}, q.id + (flash[q.id] || ""));
		}), right > 0 && /* @__PURE__ */ jsxs("p", {
			className: "dim",
			style: { fontSize: 12 },
			children: [
				right,
				" of ",
				total,
				" correct",
				right === total ? " — lesson complete." : ""
			]
		})]
	});
}
//#endregion
//#region src/go/components/workbench/Guide.tsx
var html = (s) => ({ __html: md(s) });
/** Drop ?program= / #src= once the editor holds something else, so a reload keeps it. */
function useLeaveUrl() {
	const router = useRouter();
	return () => {
		if (location.search || location.hash) router.replace(href.playground, { scroll: false });
	};
}
function MyPrograms({ b }) {
	const list = useStored("gothik-programs-v1", []), leave = useLeaveUrl();
	const [name, setName] = useState(""), [q, setQ] = useState(""), [armed, setArmed] = useState(null);
	useEffect(() => {
		if (!armed) return;
		const id = setTimeout(() => setArmed(null), 3e3);
		return () => clearTimeout(id);
	}, [armed]);
	const query = q.trim().toLowerCase().replace(/^#/, "");
	const shown = (Array.isArray(list) ? list : []).filter((m) => !query || (m.name + " " + m.tags.join(" ")).toLowerCase().includes(query)).sort((a, b2) => b2.updated - a.updated);
	function save(raw) {
		const tags = [...raw.matchAll(/#([\w-]+)/g)].map((m) => m[1].toLowerCase());
		const nm = raw.replace(/#[\w-]+/g, "").replace(/\s+/g, " ").trim() || "Untitled program";
		const all = mine(), old = all.find((m) => m.name === nm), source = b.editor?.value ?? "";
		if (old) Object.assign(old, {
			source,
			tags,
			updated: Date.now()
		});
		else all.push({
			id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
			name: nm,
			tags,
			source,
			updated: Date.now()
		});
		toast(saveMineList(all) ? old ? "Updated “" + nm + "”." : "Saved “" + nm + "” on this device." : "Storage is blocked; kept until you close this tab.");
	}
	return /* @__PURE__ */ jsxs("div", { children: [
		/* @__PURE__ */ jsx("span", {
			className: "eyebrow",
			children: "My programs"
		}),
		/* @__PURE__ */ jsxs("form", {
			className: "row",
			id: "my-save",
			style: { marginTop: 8 },
			onSubmit: (e) => {
				e.preventDefault();
				save(name);
				setName("");
			},
			children: [/* @__PURE__ */ jsx("input", {
				className: "input",
				id: "my-name",
				placeholder: "Name it, add #tags",
				"aria-label": "Name for the current program",
				style: {
					flex: 1,
					minWidth: 0
				},
				maxLength: 80,
				value: name,
				onChange: (e) => setName(e.target.value)
			}), /* @__PURE__ */ jsx("button", {
				className: "btn sm",
				type: "submit",
				children: "Save"
			})]
		}),
		/* @__PURE__ */ jsx("input", {
			className: "input",
			id: "my-search",
			type: "search",
			placeholder: "Search saved programs…",
			"aria-label": "Search saved programs",
			style: {
				marginTop: 6,
				width: "100%"
			},
			value: q,
			onChange: (e) => setQ(e.target.value)
		}),
		/* @__PURE__ */ jsx("div", {
			className: "example-list",
			id: "my-list",
			style: { marginTop: 4 },
			children: shown.length ? shown.map((m) => /* @__PURE__ */ jsxs("div", {
				className: "row",
				style: { gap: 2 },
				children: [/* @__PURE__ */ jsxs("button", {
					type: "button",
					style: {
						flex: 1,
						minWidth: 0
					},
					onClick: () => {
						b.swapIn(m.source);
						leave();
						b.run({ autoplay: true });
					},
					children: [m.name, /* @__PURE__ */ jsx("small", { children: [...m.tags.map((t) => "#" + t), new Date(m.updated).toLocaleDateString()].join(" ") })]
				}), /* @__PURE__ */ jsx("button", {
					className: "icon-btn" + (armed === m.id ? " armed" : ""),
					type: "button",
					"aria-label": "Delete " + m.name,
					title: armed === m.id ? "Click again to delete" : "Delete (click twice)",
					onClick: () => {
						if (armed !== m.id) {
							setArmed(m.id);
							toast("Click again to delete.");
							return;
						}
						saveMineList(mine().filter((x) => x.id !== m.id));
						setArmed(null);
						toast("Deleted.");
					},
					children: /* @__PURE__ */ jsx(Icon, { name: "x" })
				})]
			}, m.id)) : /* @__PURE__ */ jsx("p", {
				className: "faint",
				style: {
					fontSize: 12,
					padding: "4px 2px"
				},
				children: query ? "No saved program matches." : "Nothing saved yet. Name the current program above to keep it."
			})
		})
	] });
}
function PlayGuide({ b }) {
	useBench(b);
	const { lessons, programs, tracks } = useCatalog(), router = useRouter(), leave = useLeaveUrl();
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "guide-head",
			id: "guide-head",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "eyebrow",
					children: "Playground"
				}),
				/* @__PURE__ */ jsx("h2", { children: "Write Go. Watch it run." }),
				/* @__PURE__ */ jsx("p", {
					className: "dim",
					style: { fontSize: 13 },
					children: "Every line you type plays back on the stage. Nothing leaves your browser."
				})
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "guide-body scroll",
			id: "guide-body",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "callout model",
					children: [/* @__PURE__ */ jsx("strong", { children: "Try this" }), "Hover a variable in the code to find it on the stage. Click a line number to jump to the moment it runs. Drag to pan, ⌘-scroll to zoom."]
				}),
				/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs("button", {
					className: "btn sm",
					type: "button",
					onClick: () => {
						b.swapIn(STARTER);
						leave();
						b.run({ autoplay: true });
					},
					children: [/* @__PURE__ */ jsx(Icon, { name: "reset" }), "Starter program"]
				}) }),
				/* @__PURE__ */ jsx(MyPrograms, { b }),
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
					className: "eyebrow",
					children: "Examples"
				}), /* @__PURE__ */ jsx("div", {
					style: {
						marginTop: 8,
						display: "grid",
						gap: 4
					},
					children: tracks.map((t) => {
						const ps = programs.filter((p) => lessons.find((l) => l.id === p.lesson)?.track === t.id);
						return ps.length ? /* @__PURE__ */ jsxs("details", {
							open: ps.some((p) => p.id === b.programId) || t.id === "A",
							children: [/* @__PURE__ */ jsx("summary", {
								className: "eyebrow",
								style: {
									cursor: "pointer",
									padding: "6px 0",
									color: TRACK_HUE[t.id]
								},
								children: t.title
							}), /* @__PURE__ */ jsx("div", {
								className: "example-list",
								children: ps.map((p) => /* @__PURE__ */ jsxs("button", {
									type: "button",
									"aria-current": p.id === b.programId ? "true" : void 0,
									onClick: () => router.push(href.program(p.id)),
									children: [p.title, /* @__PURE__ */ jsx("small", { children: p.id })]
								}, p.id))
							})]
						}, t.id) : null;
					})
				})] })
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "guide-foot",
			id: "guide-foot",
			children: [/* @__PURE__ */ jsxs(Link, {
				className: "btn ghost sm",
				href: href.learn,
				children: [/* @__PURE__ */ jsx(Icon, { name: "arrow" }), "Follow the lessons instead"]
			}), /* @__PURE__ */ jsx(Link, {
				className: "btn ghost sm",
				href: href.compare(),
				children: "Compare two programs"
			})]
		})
	] });
}
var TItem = memo(function TItem({ i, color, text, current, onPick }) {
	return /* @__PURE__ */ jsxs("li", {
		"data-i": i,
		"aria-current": current ? "step" : void 0,
		onClick: () => onPick(i),
		children: [/* @__PURE__ */ jsx("span", {
			className: "tdot",
			style: { background: color }
		}), /* @__PURE__ */ jsx("span", { dangerouslySetInnerHTML: { __html: text } })]
	});
});
function Transcript({ b }) {
	useBench(b);
	useStep(b);
	const { depth } = useSettings(), ref = useRef(null);
	const t = b.player?.trace ?? null, sum = b.sum, cur = b.cur?.i ?? -1;
	const items = useMemo(() => {
		if (!t || !sum) return null;
		const n = Math.min(t.length, 400), out = [];
		for (let i = 0; i < n; i++) {
			if (["branch", "loop"].includes(sum.kinds[i]) && i > 0 && i < n - 1 && sum.writes[i].items.length === 0) continue;
			const x = b.narr(i, depth);
			out.push({
				i,
				color: x.color,
				text: x.html
			});
		}
		return {
			out,
			more: t.length - n
		};
	}, [
		t,
		sum,
		depth,
		b
	]);
	useEffect(() => {
		ref.current?.querySelector("[aria-current]")?.scrollIntoView({
			block: "nearest",
			behavior: reduced() ? "auto" : "smooth"
		});
	}, [cur]);
	const pick = useMemo(() => (i) => {
		b.player?.pause();
		b.player?.show(i, true);
	}, [b]);
	return /* @__PURE__ */ jsx("ol", {
		className: "transcript",
		id: "transcript",
		ref,
		children: !items ? /* @__PURE__ */ jsx("li", {
			className: "dim",
			children: "Run the program to see each step explained."
		}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [items.out.map((x) => /* @__PURE__ */ jsx(TItem, {
			...x,
			current: x.i === cur,
			onPick: pick
		}, x.i)), items.more > 0 && /* @__PURE__ */ jsxs("li", {
			className: "dim",
			children: [
				"… ",
				items.more,
				" more steps"
			]
		})] })
	});
}
function ReadPhase({ b, l }) {
	const { lessons } = useCatalog(), hydrated = useHydrated();
	const [guess, setGuess] = useState(b.prediction ?? "");
	const explain = l.steps.find((s) => s.type === "explain");
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("p", {
			style: {
				fontSize: 15,
				color: "var(--text)",
				lineHeight: 1.6
			},
			dangerouslySetInnerHTML: html(l.hook)
		}),
		l.prereqs?.length ? /* @__PURE__ */ jsxs("p", {
			className: "dim",
			style: { fontSize: 12 },
			children: ["Builds on: ", l.prereqs.map((id, k) => {
				const x = lessons.find((y) => y.id === id);
				return /* @__PURE__ */ jsxs(Fragment, { children: [k ? ", " : "", x && /* @__PURE__ */ jsxs(Link, {
					href: href.lesson(id),
					title: x.title,
					children: [id, hydrated && P.done(id) ? " ✓" : ""]
				})] }, id);
			})]
		}) : null,
		/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "The idea" }), /* @__PURE__ */ jsx("p", { dangerouslySetInnerHTML: html(explain?.text || "") })] }),
		l.goals?.length ? /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "By the end you can" }), /* @__PURE__ */ jsx("ul", {
			style: {
				margin: "6px 0 0",
				paddingLeft: 18,
				color: "var(--text-dim)"
			},
			children: l.goals.map((g, k) => /* @__PURE__ */ jsx("li", { dangerouslySetInnerHTML: html(g) }, k))
		})] }) : null,
		(l.pitfalls || []).map((p, k) => /* @__PURE__ */ jsxs("div", {
			className: "callout",
			children: [
				/* @__PURE__ */ jsx("strong", { children: p.title || "Looks right, but…" }),
				/* @__PURE__ */ jsx("p", {
					style: { color: "var(--text)" },
					dangerouslySetInnerHTML: { __html: "“" + md(p.claim) + "”" }
				}),
				/* @__PURE__ */ jsx("p", { dangerouslySetInnerHTML: html(p.explanation) })
			]
		}, k)),
		l.claims?.some((c) => c.model) && /* @__PURE__ */ jsxs("div", {
			className: "callout model",
			children: [/* @__PURE__ */ jsx("strong", { children: "Simplified model" }), /* @__PURE__ */ jsx("p", { children: "Parts of this lesson use a teaching model of the runtime. It is labelled wherever it appears." })]
		}),
		/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
			className: "eyebrow",
			children: "Sources"
		}), /* @__PURE__ */ jsx("div", {
			className: "sources",
			style: { marginTop: 8 },
			children: (l.sources || []).map((s) => {
				const d = D.doc(s);
				return d ? /* @__PURE__ */ jsx(Link, {
					className: "chip",
					href: href.article(l.id, s),
					title: d.title,
					children: clip(d.title.split(" — ")[0], 28)
				}, s) : null;
			})
		})] }),
		/* @__PURE__ */ jsxs("div", {
			className: "predict-box",
			children: [
				/* @__PURE__ */ jsx("h3", { children: "Predict first" }),
				/* @__PURE__ */ jsx("p", { children: "Read the code. What will it print? A wrong guess is fine: comparing is how it sticks." }),
				/* @__PURE__ */ jsx("textarea", {
					className: "input mono",
					id: "prediction",
					rows: 3,
					style: {
						height: "auto",
						padding: "8px 10px",
						fontSize: 13,
						width: "100%"
					},
					placeholder: "Type the output you expect…",
					"aria-label": "Your predicted output",
					value: guess,
					onChange: (e) => setGuess(e.target.value)
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "row",
					style: { marginTop: 8 },
					children: [/* @__PURE__ */ jsxs("button", {
						className: "btn primary sm",
						type: "button",
						onClick: () => b.predict(guess),
						children: ["Lock in and watch ", /* @__PURE__ */ jsx(Icon, { name: "arrow" })]
					}), /* @__PURE__ */ jsx("button", {
						className: "btn ghost sm",
						type: "button",
						onClick: () => b.goPhase("watch"),
						children: "Skip, just watch"
					})]
				})
			]
		})
	] });
}
function WatchPhase({ b, l }) {
	const prog = program(l.examples?.[0]), r = b.predictResult;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		b.prediction != null && /* @__PURE__ */ jsxs("div", {
			className: "callout",
			children: [
				/* @__PURE__ */ jsx("strong", { children: "Your prediction" }),
				/* @__PURE__ */ jsx("pre", {
					className: "mono",
					style: {
						margin: "4px 0",
						whiteSpace: "pre-wrap"
					},
					children: b.prediction.trim() || "(nothing)"
				}),
				/* @__PURE__ */ jsx("p", {
					id: "predict-result",
					className: "dim",
					style: { fontSize: 12 },
					children: !r ? "Play to the end to compare." : r.ok ? /* @__PURE__ */ jsxs("span", {
						style: { color: "var(--ok)" },
						children: [/* @__PURE__ */ jsx(Icon, { name: "check" }), " Exactly right."]
					}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						"Not quite. It printed:",
						/* @__PURE__ */ jsx("pre", {
							className: "mono",
							style: {
								margin: "4px 0",
								whiteSpace: "pre-wrap",
								color: "var(--text)"
							},
							children: clip(r.actual || "(nothing)", 400)
						}),
						"Step back through the timeline to find where your guess and the run part ways."
					] })
				})
			]
		}),
		prog?.watch && !l.quiz.some((q) => q.question === prog.watch) && /* @__PURE__ */ jsxs("div", {
			className: "callout",
			children: [/* @__PURE__ */ jsx("strong", { children: "Watch for" }), /* @__PURE__ */ jsx("p", {
				style: { color: "var(--text)" },
				dangerouslySetInnerHTML: html(prog.watch)
			})]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "row",
			children: [/* @__PURE__ */ jsxs("button", {
				className: "btn primary sm",
				type: "button",
				onClick: () => b.playFromStart(),
				children: [/* @__PURE__ */ jsx(Icon, { name: "play" }), "Play from the start"]
			}), /* @__PURE__ */ jsxs("span", {
				className: "dim",
				style: { fontSize: 12 },
				children: ["or step with ", /* @__PURE__ */ jsx("kbd", { children: "→" })]
			})]
		}),
		/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
			className: "row",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "eyebrow",
					children: "What happens, step by step"
				}),
				/* @__PURE__ */ jsx("span", { className: "spacer" }),
				/* @__PURE__ */ jsx("button", {
					className: "btn ghost sm",
					type: "button",
					title: "Save these steps as a Markdown file",
					onClick: () => b.exportTranscript(),
					children: "Save as Markdown"
				})
			]
		}), /* @__PURE__ */ jsx(Transcript, { b })] }),
		/* @__PURE__ */ jsxs("button", {
			className: "btn",
			type: "button",
			onClick: () => b.goPhase("try"),
			children: ["Now try it ", /* @__PURE__ */ jsx(Icon, { name: "arrow" })]
		})
	] });
}
function TryPhase({ b, l }) {
	const { live } = useSettings(), tc = tryOf(l), m = b.tryMsg;
	const hints = tc?.hints || (tc?.hint ? [tc.hint] : []);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "Your challenge" }), /* @__PURE__ */ jsx("p", {
			style: { color: "var(--text)" },
			dangerouslySetInnerHTML: html(tc?.task || l.steps.find((s) => s.type === "try")?.text || "Change one value in the code and run it again.")
		})] }),
		hints.map((x, i) => /* @__PURE__ */ jsxs("details", { children: [/* @__PURE__ */ jsxs("summary", {
			className: "dim",
			style: { cursor: "pointer" },
			children: ["Hint", hints.length > 1 ? " " + (i + 1) : ""]
		}), /* @__PURE__ */ jsx("p", { dangerouslySetInnerHTML: html(x) })] }, i)),
		/* @__PURE__ */ jsx("p", {
			id: "try-result",
			className: "dim",
			style: { fontSize: 12 },
			children: m?.ok ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("span", {
				style: { color: "var(--ok)" },
				children: [/* @__PURE__ */ jsx(Icon, { name: "check" }), " Challenge done."]
			}), " Step back on the stage to see what your change did."] }) : m?.text || (live ? "The code re-runs as you type." : "Press Run after each change.")
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "row",
			style: { flexWrap: "wrap" },
			children: [/* @__PURE__ */ jsxs("button", {
				className: "btn ghost sm",
				type: "button",
				onClick: () => b.resetExample(),
				children: [/* @__PURE__ */ jsx(Icon, { name: "reset" }), "Reset the code"]
			}), tc?.solution && /* @__PURE__ */ jsx("button", {
				className: "btn ghost sm",
				type: "button",
				onClick: () => solutionTool(tc.solution),
				children: "Show one answer"
			})]
		}),
		/* @__PURE__ */ jsxs("button", {
			className: "btn",
			type: "button",
			onClick: () => b.goPhase("check"),
			children: ["Check yourself ", /* @__PURE__ */ jsx(Icon, { name: "arrow" })]
		})
	] });
}
function CheckPhase({ b, l }) {
	const hydrated = useHydrated(), done = hydrated && P.done(l.id), nx = hydrated ? nextLesson(l.id) : null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [done && /* @__PURE__ */ jsxs("div", {
		className: "callout ok-box",
		children: [/* @__PURE__ */ jsxs("strong", { children: [/* @__PURE__ */ jsx(Icon, { name: "check" }), " Lesson complete"] }), nx ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("p", { children: [
			"Up next: ",
			nx.title,
			"."
		] }), /* @__PURE__ */ jsxs(Link, {
			className: "btn primary",
			href: href.lesson(nx.id),
			children: [
				"Next lesson: ",
				nx.id,
				" ",
				/* @__PURE__ */ jsx(Icon, { name: "arrow" })
			]
		})] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("p", { children: "That was the last lesson. Try the Gotchas or the Daily puzzle next." }), /* @__PURE__ */ jsxs(Link, {
			className: "btn primary",
			href: href.gotchas,
			children: ["Open Gotchas ", /* @__PURE__ */ jsx(Icon, { name: "arrow" })]
		})] })]
	}), /* @__PURE__ */ jsx(Quiz, {
		lesson: l,
		onComplete: () => {
			b.markPhase("check");
			if (!P.done(l.id)) {
				P.mark(l.id, "completed");
				toast("Lesson " + l.id + " complete — nice.");
			}
		}
	})] });
}
function LessonGuide({ b, lesson: l }) {
	useBench(b);
	useProgress();
	const { lessons, tracks } = useCatalog(), hydrated = useHydrated();
	const body = useRef(null);
	const phase = b.lesson?.id === l.id ? b.phase : "read";
	useEffect(() => {
		if (body.current) body.current.scrollTop = 0;
	}, [phase, l.id]);
	const idx = lessons.findIndex((x) => x.id === l.id), prev = idx > 0 ? lessons[idx - 1] : null, next = hydrated ? nextLesson(l.id) : null;
	const done = hydrated && P.done(l.id), track = tracks.find((t) => t.id === l.track);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "guide-head",
			id: "guide-head",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "row",
					children: [
						/* @__PURE__ */ jsxs("span", {
							className: "eyebrow",
							style: { color: TRACK_HUE[l.track] },
							children: [
								track?.title || "",
								" · ",
								l.id
							]
						}),
						/* @__PURE__ */ jsx("span", { className: "spacer" }),
						/* @__PURE__ */ jsx("span", {
							className: "badge " + (l.level || "core").toLowerCase(),
							children: l.level
						})
					]
				}),
				/* @__PURE__ */ jsx("h2", { children: l.title }),
				/* @__PURE__ */ jsx("div", {
					className: "phases",
					role: "tablist",
					"aria-label": "Lesson steps",
					children: PHASES.map(([p, label]) => /* @__PURE__ */ jsx("button", {
						role: "tab",
						type: "button",
						"aria-selected": phase === p,
						className: b.phasesDone.has(p) ? "done" : "",
						onClick: () => b.setPhase(p),
						children: label
					}, p))
				})
			]
		}),
		/* @__PURE__ */ jsx("div", {
			className: "guide-body scroll",
			id: "guide-body",
			ref: body,
			children: phase === "read" ? /* @__PURE__ */ jsx(ReadPhase, {
				b,
				l
			}) : phase === "watch" ? /* @__PURE__ */ jsx(WatchPhase, {
				b,
				l
			}) : phase === "try" ? /* @__PURE__ */ jsx(TryPhase, {
				b,
				l
			}) : /* @__PURE__ */ jsx(CheckPhase, {
				b,
				l
			})
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "guide-foot",
			id: "guide-foot",
			children: [
				prev && /* @__PURE__ */ jsxs(Link, {
					className: "btn ghost sm",
					href: href.lesson(prev.id),
					title: prev.title,
					children: ["← ", prev.id]
				}),
				/* @__PURE__ */ jsx("span", { className: "spacer" }),
				done ? /* @__PURE__ */ jsxs("span", {
					className: "chip accent",
					children: [/* @__PURE__ */ jsx(Icon, { name: "check" }), " done"]
				}) : /* @__PURE__ */ jsxs("span", {
					className: "chip",
					children: [l.estimatedMinutes || 5, " min"]
				}),
				next && /* @__PURE__ */ jsxs(Link, {
					className: "btn sm",
					href: href.lesson(next.id),
					title: next.title,
					children: [next.id, " →"]
				})
			]
		})
	] });
}
//#endregion
//#region src/go/components/workbench/lenses.tsx
function useWidth(ref) {
	const [w, setW] = useState(0);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const ro = new ResizeObserver(() => setW(el.clientWidth));
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref]);
	return w;
}
var jumpTo = (b, k) => {
	const p = b.player;
	if (p?.trace && k >= 0 && k < p.len) {
		p.pause();
		p.show(k, true);
	}
};
function TableView({ b }) {
	useStep(b);
	return /* @__PURE__ */ jsx("div", {
		className: "table-view",
		dangerouslySetInnerHTML: { __html: b.cur && b.S ? b.S.table(b.cur.s) : "" }
	});
}
function SchedBar({ b, i }) {
	const p = b.player, st = p.trace?.[i], o = b.opts, custom = o.schedule !== "default" || o.picks.length > 0, choice = st?.choice;
	const ex = b.explored?.src === b.editor?.value ? b.explored : null;
	return /* @__PURE__ */ jsxs("div", {
		className: "sched-bar",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "row",
				style: { flexWrap: "wrap" },
				children: [
					/* @__PURE__ */ jsx("strong", {
						style: { fontSize: 13 },
						children: "Schedules"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "dim",
						style: { fontSize: 12 },
						children: o.picks.length ? "You chose " + o.picks.length + " scheduling decision" + (o.picks.length > 1 ? "s" : "") + "." : o.schedule === "random" ? "Random schedule, seed " + o.seed + ", switching every " + o.preempt + " statements." : "The default, fixed schedule."
					}),
					/* @__PURE__ */ jsx("span", { className: "spacer" }),
					/* @__PURE__ */ jsxs("button", {
						className: "btn sm",
						type: "button",
						onClick: () => b.exploreSchedules(),
						children: [
							"Try ",
							16,
							" schedules"
						]
					}),
					custom && /* @__PURE__ */ jsx("button", {
						className: "btn sm ghost",
						type: "button",
						onClick: () => b.resetSchedule(),
						children: "Back to default"
					})
				]
			}),
			choice && choice.runnable?.length > 1 ? /* @__PURE__ */ jsxs("p", {
				className: "sched-choice",
				children: [
					"At this step the scheduler had ",
					choice.runnable.length,
					" goroutines ready and ran ",
					/* @__PURE__ */ jsx("b", { children: choice.picked }),
					". Run another one here instead: ",
					choice.runnable.filter((g) => g !== choice.picked).map((g) => /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("button", {
						className: "btn sm",
						type: "button",
						onClick: () => b.forcePick(choice.n, g),
						children: g
					}), " "] }, g))
				]
			}) : p.trace?.some((x) => x.choice) ? /* @__PURE__ */ jsx("p", {
				className: "faint",
				style: {
					fontSize: 12,
					margin: "6px 0 0"
				},
				children: "Steps where more than one goroutine was ready are marked; step to one to choose differently."
			}) : null,
			ex && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
				className: "sched-results",
				children: ex.groups.map((gr, k) => /* @__PURE__ */ jsxs("div", {
					className: "sched-out",
					children: [
						/* @__PURE__ */ jsx("pre", { children: (gr.out.trim() || "(no output)") + (gr.crashed ? "\n(crashed)" : "") }),
						/* @__PURE__ */ jsxs("span", {
							className: "dim",
							children: [
								gr.seeds.length,
								" of ",
								16,
								" schedules"
							]
						}),
						/* @__PURE__ */ jsx("button", {
							className: "btn sm",
							type: "button",
							onClick: () => b.watchSeed(gr.seeds[0]),
							children: "Watch one"
						})
					]
				}, k))
			}), /* @__PURE__ */ jsx("p", {
				className: "dim",
				style: {
					fontSize: 12,
					margin: "6px 0 0"
				},
				children: ex.groups.length > 1 ? "Different outputs from the same code mean the result depends on timing: usually a data race. Watch two of them and find where the goroutines interleave differently." : "Every schedule printed the same thing. That is a good sign, but not a proof that there is no race."
			})] })
		]
	});
}
function GanttView({ b }) {
	useBench(b);
	useStep(b);
	const ref = useRef(null), w = useWidth(ref);
	const i = Math.max(0, b.player?.idx ?? 0);
	if (!b.sum || !b.player?.trace) return /* @__PURE__ */ jsx("div", {
		className: "gantt-view",
		ref,
		children: /* @__PURE__ */ jsx("p", {
			className: "dim",
			children: "Run the program to see its goroutines over time."
		})
	});
	const g = b.S.ganttSVG(b.sum, Math.max(600, w - 32), i);
	return /* @__PURE__ */ jsxs("div", {
		className: "gantt-view",
		ref,
		children: [
			/* @__PURE__ */ jsx(SchedBar, {
				b,
				i
			}),
			/* @__PURE__ */ jsx("div", {
				dangerouslySetInnerHTML: { __html: g.html },
				onClick: (e) => {
					const svg = e.currentTarget.querySelector("svg");
					if (!svg) return;
					const r = svg.getBoundingClientRect();
					jumpTo(b, Math.floor(((e.clientX - r.left) * (g.w / r.width) - g.x0) / g.sx));
				}
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "gantt-legend",
				children: [
					/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "var(--c-gor)" } }), "running"] }),
					/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "color-mix(in srgb, var(--c-gor) 32%, transparent)" } }), "runnable"] }),
					/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "var(--signal)" } }), "waiting"] }),
					/* @__PURE__ */ jsx("span", {
						className: "faint",
						children: "click to jump"
					})
				]
			})
		]
	});
}
var GOGC = [
	[-1, "off"],
	[25, "25"],
	[50, "50"],
	[100, "100 (default)"],
	[200, "200"],
	[400, "400"]
];
var LIMITS = [
	["", "none"],
	["2048", "2 KiB"],
	["4096", "4 KiB"],
	["8192", "8 KiB"],
	["16384", "16 KiB"]
];
function MemoryView({ b }) {
	useBench(b);
	useStep(b);
	const ref = useRef(null), w = useWidth(ref);
	const t = b.player?.trace ?? null, i = Math.max(0, b.player?.idx ?? 0), W = Math.max(600, w - 32), pad = 34;
	const chart = useMemo(() => {
		if (!t) return null;
		const heap = t.map((x) => x.modelStats?.HeapAlloc ?? 0), goal = t.map((x) => typeof x.gcGoal === "number" ? x.gcGoal : null);
		const peak = heap.reduce((a, v) => Math.max(a, v), 0), max = Math.max(1, peak, ...goal.filter((g) => g != null)) * 1.1;
		const X = (k) => pad + k / Math.max(1, t.length - 1) * (W - pad - 8), Y = (v) => 200 - v / max * 184;
		const bands = [];
		for (let k = 0; k < t.length; k++) if (t[k].gc && t[k].gc !== "idle") {
			const k0 = k;
			while (k < t.length && t[k].gc && t[k].gc !== "idle") k++;
			bands.push({
				x: X(k0),
				w: Math.max(2, X(k) - X(k0)),
				title: "GC cycle " + (bands.length + 1) + " (steps " + (k0 + 1) + "–" + k + ")"
			});
		}
		const line = (vals) => vals.map((v, k) => v == null ? null : X(k).toFixed(1) + "," + Y(v).toFixed(1)).filter(Boolean).join(" ");
		return {
			X,
			Y,
			max,
			peak,
			bands,
			heapLine: line(heap),
			goalLine: goal.some((g) => g != null) ? line(goal) : null
		};
	}, [t, W]);
	const controls = /* @__PURE__ */ jsxs("div", {
		className: "row",
		style: {
			flexWrap: "wrap",
			gap: 14,
			marginBottom: 10
		},
		children: [
			/* @__PURE__ */ jsxs("label", {
				className: "row",
				style: {
					gap: 6,
					fontSize: 13
				},
				children: ["GOGC ", /* @__PURE__ */ jsx("select", {
					className: "speed",
					id: "mem-gogc",
					"aria-label": "GOGC",
					value: b.opts.gcPercent,
					onChange: (e) => b.setGC(Number(e.target.value)),
					children: GOGC.map(([v, l]) => /* @__PURE__ */ jsx("option", {
						value: v,
						children: l
					}, v))
				})]
			}),
			/* @__PURE__ */ jsxs("label", {
				className: "row",
				style: {
					gap: 6,
					fontSize: 13
				},
				children: ["Memory limit ", /* @__PURE__ */ jsx("select", {
					className: "speed",
					id: "mem-limit",
					"aria-label": "Memory limit",
					value: String(b.opts.memoryLimit ?? ""),
					onChange: (e) => b.setMemoryLimit(e.target.value ? Number(e.target.value) : null),
					children: LIMITS.map(([v, l]) => /* @__PURE__ */ jsx("option", {
						value: v,
						children: l
					}, v))
				})]
			}),
			/* @__PURE__ */ jsx("span", {
				className: "chip model",
				children: "simplified model"
			})
		]
	});
	if (!t || !chart) return /* @__PURE__ */ jsxs("div", {
		className: "gantt-view mem-view",
		ref,
		children: [controls, /* @__PURE__ */ jsx("p", {
			className: "dim",
			children: "Run the program to see its heap over time."
		})]
	});
	const c = chart, cycles = c.bands.length;
	return /* @__PURE__ */ jsxs("div", {
		className: "gantt-view mem-view",
		ref,
		children: [
			controls,
			/* @__PURE__ */ jsxs("svg", {
				className: "mem-chart",
				viewBox: "0 0 " + W + " 220",
				role: "img",
				"aria-label": "Heap size over time: " + cycles + " GC cycles, peak " + c.peak + " bytes",
				onClick: (e) => {
					const r = e.currentTarget.getBoundingClientRect();
					jumpTo(b, Math.round((e.clientX - r.left) / r.width * (t.length - 1)));
				},
				children: [
					c.bands.map((x, k) => /* @__PURE__ */ jsx("rect", {
						x: x.x.toFixed(1),
						y: 8,
						width: x.w.toFixed(1),
						height: 192,
						className: "mem-gc",
						children: /* @__PURE__ */ jsx("title", { children: x.title })
					}, k)),
					[
						0,
						.5,
						1
					].map((f) => /* @__PURE__ */ jsx("text", {
						className: "gl",
						x: 28,
						y: c.Y(c.max / 1.1 * f),
						textAnchor: "end",
						children: Math.round(c.max / 1.1 * f)
					}, f)),
					c.goalLine && /* @__PURE__ */ jsx("polyline", {
						className: "mem-goal",
						points: c.goalLine
					}),
					/* @__PURE__ */ jsx("polyline", {
						className: "mem-heap",
						points: c.heapLine
					}),
					/* @__PURE__ */ jsx("line", {
						className: "play",
						x1: c.X(i),
						x2: c.X(i),
						y1: 8,
						y2: 200
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "gantt-legend",
				children: [
					/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "var(--c-heap)" } }), "live heap (bytes)"] }),
					c.goalLine && /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "var(--signal)" } }), "heap goal: the next GC starts here"] }),
					/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: "color-mix(in srgb, var(--c-gc) 30%, transparent)" } }), "GC running"] }),
					/* @__PURE__ */ jsx("span", {
						className: "faint",
						children: "click to jump"
					})
				]
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "dim",
				style: {
					fontSize: 13,
					marginTop: 10
				},
				children: [
					cycles,
					" GC cycle",
					cycles === 1 ? "" : "s",
					", peak heap ",
					c.peak,
					" B. Higher GOGC lets the heap grow further before collecting: fewer cycles, more memory. A memory limit makes the GC run earlier when the heap gets close to it."
				]
			})
		]
	});
}
//#endregion
//#region src/go/components/workbench/StagePane.tsx
var LENSES = [
	["stage", "Stage"],
	[
		"gantt",
		"Goroutines",
		"When each goroutine runs, waits and finishes"
	],
	["table", "Table"],
	[
		"memory",
		"Memory",
		"Heap size over time and the garbage collector"
	]
];
function Caption({ b }) {
	useStep(b);
	useSettings();
	const c = b.caption();
	if (!c) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "caption swap",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ jsxs("span", {
				className: "chip kind",
				style: {
					color: c.color,
					borderColor: "color-mix(in srgb," + c.color + " 45%,transparent)"
				},
				children: [/* @__PURE__ */ jsx("span", { className: "dot" }), c.label]
			}),
			/* @__PURE__ */ jsx("span", {
				className: "text",
				dangerouslySetInnerHTML: { __html: c.html }
			}),
			c.pinned && /* @__PURE__ */ jsx("button", {
				className: "icon-btn",
				type: "button",
				style: {
					width: 22,
					height: 22,
					marginLeft: "auto"
				},
				"aria-label": "Close details",
				onClick: () => b.onPick(null),
				children: /* @__PURE__ */ jsx(Icon, { name: "x" })
			})
		]
	}, (b.cur?.i ?? -1) + c.html);
}
function EmptyState({ b }) {
	const e = b.empty, run = () => b.run({
		autoplay: true,
		force: true
	});
	if (!e) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "stage-empty",
		children: e.kind === "idle" ? /* @__PURE__ */ jsxs("div", { children: [
			/* @__PURE__ */ jsx("span", {
				className: "mark",
				style: {
					width: 44,
					height: 44,
					fontSize: 22,
					borderRadius: 12
				},
				children: "g."
			}),
			/* @__PURE__ */ jsx("h3", { children: "Your program will play here" }),
			/* @__PURE__ */ jsxs("p", { children: [
				"Press ",
				/* @__PURE__ */ jsx("kbd", { children: "⌘" }),
				/* @__PURE__ */ jsx("kbd", { children: "↵" }),
				" or ",
				/* @__PURE__ */ jsx("b", { children: "Run" }),
				". Every step becomes a frame on this stage — zoom, pan and scrub through it."
			] }),
			/* @__PURE__ */ jsxs("button", {
				className: "btn primary",
				type: "button",
				onClick: run,
				children: [/* @__PURE__ */ jsx(Icon, { name: "play" }), "Run and watch"]
			})
		] }) : e.kind === "problems" ? /* @__PURE__ */ jsxs("div", { children: [
			/* @__PURE__ */ jsxs("h3", {
				style: { color: "var(--bad)" },
				children: [
					e.list.length,
					" thing",
					e.list.length > 1 ? "s" : "",
					" to fix first"
				]
			}),
			/* @__PURE__ */ jsxs("p", { children: [
				e.list[0].message,
				" ",
				/* @__PURE__ */ jsxs("span", {
					className: "faint",
					children: [
						"(line ",
						e.list[0].line,
						")"
					]
				})
			] }),
			/* @__PURE__ */ jsx("button", {
				className: "btn",
				type: "button",
				onClick: () => b.editor?.focusLine(e.list[0].line),
				children: "Show me"
			})
		] }) : /* @__PURE__ */ jsxs("div", { children: [
			/* @__PURE__ */ jsx("h3", { children: "Execution stopped" }),
			/* @__PURE__ */ jsxs("p", { children: [e.msg || "The program ran too long.", " Your code is still here."] }),
			/* @__PURE__ */ jsx("button", {
				className: "btn",
				type: "button",
				onClick: run,
				children: "Try again"
			})
		] })
	});
}
function PresentBar({ b }) {
	useStep(b);
	useStoreVersion();
	const i = b.player?.trace ? b.player.idx : -1, text = i >= 0 ? notes()[srcHash(b.editor?.value ?? "")]?.[i] : void 0;
	return /* @__PURE__ */ jsxs("div", {
		className: "present-bar",
		id: "present-bar",
		children: [/* @__PURE__ */ jsx("div", {
			className: "present-note",
			id: "present-note",
			hidden: !text,
			children: text || ""
		}), /* @__PURE__ */ jsxs("div", {
			className: "row",
			children: [
				/* @__PURE__ */ jsx("button", {
					className: "btn sm",
					type: "button",
					onClick: () => noteTool(b),
					children: "Pin a note to this step (N)"
				}),
				/* @__PURE__ */ jsx("button", {
					className: "btn sm",
					type: "button",
					onClick: () => qrTool(b),
					children: "QR code (Q)"
				}),
				/* @__PURE__ */ jsx("span", { className: "spacer" }),
				/* @__PURE__ */ jsx("button", {
					className: "btn sm",
					type: "button",
					onClick: () => b.present(false),
					children: "Exit (Esc)"
				})
			]
		})]
	});
}
/** A red dot that follows the pointer while presenting. */
function Laser() {
	const ref = useRef(null);
	useEffect(() => {
		let idle;
		const move = (e) => {
			const el = ref.current;
			if (!el) return;
			el.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
			el.classList.add("on");
			clearTimeout(idle);
			idle = setTimeout(() => el.classList.remove("on"), 1800);
		};
		addEventListener("pointermove", move);
		return () => {
			removeEventListener("pointermove", move);
			clearTimeout(idle);
		};
	}, []);
	return createPortal(/* @__PURE__ */ jsx("div", {
		className: "laser",
		id: "laser",
		"aria-hidden": "true",
		ref
	}), document.querySelector(".gk") || document.body);
}
function Timeline({ b }) {
	useStep(b);
	const s = useSettings(), t = useT(), hydrated = useHydrated();
	const p = b.player, n = p?.trace ? p.len : 0, i = b.cur?.i ?? 0, end = !n || i >= n - 1;
	const ticks = useMemo(() => b.sum && b.S ? b.S.ticksSVG(b.sum) : "", [b.sum, b.S]);
	const to = (k) => {
		p?.pause();
		p?.show(k, false);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "timeline",
		id: "timeline",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "transport",
				children: [
					/* @__PURE__ */ jsx("button", {
						id: "tl-start",
						type: "button",
						"aria-label": "Go to start (Home)",
						title: "Start (Home)",
						disabled: i === 0,
						onClick: () => to(0),
						children: /* @__PURE__ */ jsx(Icon, { name: "start" })
					}),
					/* @__PURE__ */ jsx("button", {
						id: "tl-back",
						type: "button",
						"aria-label": "Step back (←)",
						title: "Step back (← or J)",
						disabled: i === 0,
						onClick: () => p?.step(-1),
						children: /* @__PURE__ */ jsx(Icon, { name: "prev" })
					}),
					/* @__PURE__ */ jsx("button", {
						id: "tl-play",
						className: "play",
						type: "button",
						"aria-label": t(b.playing ? "Pause (Space)" : "Play (Space)"),
						title: "Play / pause (Space or K)",
						onClick: () => p?.trace ? p.toggle() : b.run({ autoplay: true }),
						children: /* @__PURE__ */ jsx(Icon, { name: b.playing ? "pause" : "play" })
					}),
					/* @__PURE__ */ jsx("button", {
						id: "tl-step",
						type: "button",
						"aria-label": "Step forward (→)",
						title: "Step (→ or L)",
						disabled: end,
						onClick: () => p?.step(1),
						children: /* @__PURE__ */ jsx(Icon, { name: "next" })
					}),
					/* @__PURE__ */ jsx("button", {
						id: "tl-end",
						type: "button",
						"aria-label": "Go to end (End)",
						title: "End (End)",
						disabled: end,
						onClick: () => to(n - 1),
						children: /* @__PURE__ */ jsx(Icon, { name: "end" })
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "track",
				id: "track",
				children: [/* @__PURE__ */ jsx("svg", {
					id: "track-marks",
					preserveAspectRatio: "none",
					"aria-hidden": "true",
					viewBox: "0 0 " + Math.max(n - 1, 1) + " 20",
					dangerouslySetInnerHTML: { __html: ticks }
				}), /* @__PURE__ */ jsx("input", {
					type: "range",
					id: "scrub",
					min: 0,
					max: Math.max(0, n - 1),
					value: i,
					step: 1,
					"aria-label": "Timeline position",
					style: { ["--p"]: (n > 1 ? i / (n - 1) * 100 : 0) + "%" },
					onChange: (e) => to(Number(e.target.value))
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "tl-meta",
				children: [
					/* @__PURE__ */ jsxs("span", { children: [
						"step ",
						/* @__PURE__ */ jsx("b", {
							id: "tl-pos",
							children: n ? i + 1 : 0
						}),
						"/",
						/* @__PURE__ */ jsx("span", {
							id: "tl-len",
							children: n
						})
					] }),
					/* @__PURE__ */ jsx("select", {
						className: "speed",
						id: "speed",
						"aria-label": "Playback speed",
						value: String(s.speed),
						onChange: (e) => setSetting("speed", Number(e.target.value)),
						children: SPEEDS.map((v) => /* @__PURE__ */ jsxs("option", {
							value: String(v),
							children: [v, "×"]
						}, v))
					}),
					/* @__PURE__ */ jsx("button", {
						className: "icon-btn",
						id: "voice-btn",
						type: "button",
						"aria-pressed": s.voice,
						hidden: hydrated && !canSpeak(),
						"aria-label": "Read each step aloud",
						title: "Read each step aloud (V)",
						style: {
							width: 28,
							height: 28
						},
						onClick: () => setSetting("voice", !getSettings().voice),
						children: /* @__PURE__ */ jsx(Icon, { name: "voice" })
					}),
					/* @__PURE__ */ jsx("button", {
						className: "icon-btn",
						id: "present-btn",
						type: "button",
						"aria-label": "Presentation mode",
						title: "Presentation mode (P)",
						style: {
							width: 28,
							height: 28
						},
						onClick: () => b.present(!b.presenting),
						children: /* @__PURE__ */ jsx(Icon, { name: "present" })
					})
				]
			})
		]
	});
}
function StagePane({ b, host, onShare }) {
	useBench(b);
	const s = useSettings();
	return /* @__PURE__ */ jsxs("section", {
		className: "pane stage-pane",
		"aria-label": "Visualisation",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "pane-head",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "seg",
						role: "tablist",
						"aria-label": "View",
						children: LENSES.map(([l, label, title]) => /* @__PURE__ */ jsx("button", {
							role: "tab",
							type: "button",
							id: "lens-" + l,
							"aria-selected": b.lens === l,
							title,
							onClick: () => b.setLens(l),
							children: label
						}, l))
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "seg",
						"aria-label": "Explanation depth",
						children: [/* @__PURE__ */ jsx("button", {
							id: "depth-simple",
							type: "button",
							"aria-pressed": s.depth !== "hood",
							title: "Plain-language narration",
							onClick: () => setSetting("depth", "simple"),
							children: "Simple"
						}), /* @__PURE__ */ jsx("button", {
							id: "depth-hood",
							type: "button",
							"aria-pressed": s.depth === "hood",
							title: "Narrate with runtime vocabulary (under the hood)",
							onClick: () => setSetting("depth", "hood"),
							children: "Runtime"
						})]
					}),
					/* @__PURE__ */ jsx("span", { className: "spacer" }),
					/* @__PURE__ */ jsx("span", {
						className: "chip model",
						title: "Positions, addresses and sizes are a teaching model, not your machine's memory",
						children: "simplified model"
					}),
					false,
					/* @__PURE__ */ jsx("button", {
						className: "icon-btn",
						id: "share-btn",
						type: "button",
						"aria-label": "Share or export",
						title: "Share link, embed or image",
						onClick: onShare,
						children: /* @__PURE__ */ jsx(Icon, { name: "share" })
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "stage-wrap" + (b.stale ? " stale" : "") + (b.lens !== "stage" ? " table-mode" : ""),
				id: "stage-wrap",
				ref: host,
				children: [
					/* @__PURE__ */ jsx(Caption, { b }),
					/* @__PURE__ */ jsx(EmptyState, { b }),
					b.lens === "table" && /* @__PURE__ */ jsx(TableView, { b }),
					b.lens === "gantt" && /* @__PURE__ */ jsx(GanttView, { b }),
					b.lens === "memory" && /* @__PURE__ */ jsx(MemoryView, { b }),
					b.presenting && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PresentBar, { b }), /* @__PURE__ */ jsx(Laser, {})] })
				]
			}),
			/* @__PURE__ */ jsx(Timeline, { b })
		]
	});
}
//#endregion
//#region src/go/components/workbench/Workbench.tsx
var clampSplit = (v) => Math.max(25, Math.min(75, v));
var toggleGuide = () => setSetting("guide", !getSettings().guide);
var toggleVoice = () => setSetting("voice", !getSettings().voice);
/** ?program=<id> on the playground (read on the client; it needs a Suspense boundary). */
function ProgramParam({ onChange }) {
	const id = useSearchParams().get("program");
	useEffect(() => onChange(id), [id, onChange]);
	return null;
}
function Workbench({ mode, lesson = null }) {
	const [b] = useState(() => new Bench(mode));
	useBench(b);
	const s = useSettings(), router = useRouter();
	const edHost = useRef(null), stageHost = useRef(null), work = useRef(null), guide = useRef(null);
	const [links, setLinks] = useState(null);
	const [query, setQuery] = useState(void 0);
	const [hashTick, setHashTick] = useState(0);
	const openShare = async () => {
		if (!b.ready) return;
		b.player?.pause();
		const l = await b.shareLinks();
		b.bump("shares");
		setLinks(l);
	};
	useEffect(() => {
		const ed = edHost.current;
		b.mount(ed, stageHost.current);
		return () => b.unmount(ed);
	}, [b]);
	const lessonId = lesson?.id;
	useEffect(() => {
		if (!b.ready || mode !== "lesson" || !lesson || b.lesson?.id === lesson.id) return;
		b.openLesson(lesson);
	}, [
		b,
		b.mountId,
		mode,
		lessonId
	]);
	useEffect(() => {
		const f = () => setHashTick((x) => x + 1);
		addEventListener("hashchange", f);
		return () => removeEventListener("hashchange", f);
	}, []);
	useEffect(() => {
		if (!b.ready || mode !== "play" || query === void 0) return;
		const h = hashParams(), src = h.get("src");
		if (src) {
			if (src !== b.shared) b.openShared(src, Number(h.get("at")) || 0);
		} else {
			const id = query && program(query) ? query : null;
			if (!b.mode || id && id !== b.programId) b.openProgram(id);
		}
		if (pending.fn) {
			const f = pending.fn;
			pending.fn = null;
			f(b);
		}
	}, [
		b,
		b.mountId,
		mode,
		query,
		hashTick
	]);
	useEffect(() => {
		b.stage?.setFollow(s.follow, false);
	}, [
		b,
		b.mountId,
		s.follow
	]);
	useEffect(() => {
		b.editor?.refresh();
	}, [
		b,
		b.mountId,
		s.editorSize
	]);
	useEffect(() => {
		if (!s.voice) hush();
		else b.reshow();
	}, [b, s.voice]);
	useEffect(() => {
		const onKey = (e) => {
			const p = b.player;
			if (!p || e.defaultPrevented) return;
			const mod = e.metaKey || e.ctrlKey;
			if (mod && e.key.toLowerCase() === "b") {
				e.preventDefault();
				toggleGuide();
				return;
			}
			if (e.target.closest?.("input, textarea, select, [contenteditable], dialog")) return;
			if (mod || e.altKey) return;
			const jump = (dir) => {
				const marks = b.sum?.marks || [];
				const m = dir > 0 ? marks.find((i) => i > p.idx) : [...marks].reverse().find((i) => i < p.idx);
				if (m !== void 0) {
					p.pause();
					p.show(m, true);
				}
			};
			const toggle = () => p.trace ? p.toggle() : b.run({ autoplay: true }), present = () => b.present(!b.presenting);
			const acts = {
				" ": toggle,
				k: () => p.toggle(),
				K: () => p.toggle(),
				ArrowRight: () => p.step(1),
				l: () => p.step(1),
				ArrowLeft: () => p.step(-1),
				j: () => p.step(-1),
				Home: () => {
					p.pause();
					p.show(0, false);
				},
				End: () => {
					p.pause();
					p.show(p.len - 1, false);
				},
				"]": () => jump(1),
				"[": () => jump(-1),
				f: () => b.stage?.fit(),
				F: () => b.stage?.fit(),
				"+": () => b.stage?.zoomIn(),
				"=": () => b.stage?.zoomIn(),
				"-": () => b.stage?.zoomOut(),
				PageDown: () => p.step(1),
				PageUp: () => p.step(-1),
				p: present,
				P: present,
				v: toggleVoice,
				V: toggleVoice,
				...b.presenting ? {
					n: () => noteTool(b),
					N: () => noteTool(b),
					q: () => qrTool(b),
					Q: () => qrTool(b),
					Escape: () => b.present(false)
				} : {}
			};
			if (acts[e.key]) {
				e.preventDefault();
				acts[e.key]();
			}
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [b]);
	useEffect(() => {
		const cmd = (id, title, run, keys) => ({
			id: "wb-" + id,
			kind: "command",
			title,
			keys,
			run: () => setTimeout(run)
		});
		const starter = () => {
			const load = (x) => {
				x.swapIn(STARTER);
				x.run({ autoplay: true });
			};
			if (mode === "play") {
				load(b);
				if (location.search || location.hash) router.replace(href.playground, { scroll: false });
			} else {
				pending.fn = load;
				router.push(href.playground);
			}
		};
		return registerCommands([
			cmd("run", "Run program", () => b.run({
				autoplay: true,
				force: true
			}), "⌘↵"),
			cmd("play", "Play / pause", () => b.player?.trace ? b.player.toggle() : b.run({ autoplay: true }), "Space"),
			cmd("present", "Presentation mode", () => b.present(!b.presenting), "P"),
			cmd("tidy", "Tidy indentation", () => b.tidy(), "⇧⌥F"),
			cmd("transcript", "Save the step transcript as Markdown", () => b.exportTranscript()),
			cmd("voice", "Read steps aloud (on/off)", toggleVoice, "V"),
			cmd("escape", "Compare escapes with the Go compiler", () => escapeTool(b)),
			cmd("share", "Share link, embed or image", () => {
				openShare();
			}),
			cmd("fit", "Fit stage to view", () => b.stage?.fit(), "F"),
			cmd("follow", "Toggle follow camera", () => {
				setSetting("follow", !getSettings().follow);
				toast("Follow camera " + (getSettings().follow ? "on: the stage tracks each step." : "off."));
			}),
			cmd("guide", "Toggle guide panel", toggleGuide, "⌘B"),
			cmd("simple", "Narration: simple words", () => setSetting("depth", "simple")),
			cmd("hood", "Narration: under the hood", () => setSetting("depth", "hood")),
			cmd("starter", "Load the starter program", starter),
			...SPEEDS.map((sp) => cmd("speed-" + sp, "Playback speed " + sp + "×", () => setSetting("speed", sp)))
		]);
	}, [
		b,
		mode,
		router
	]);
	const applySplit = (v) => {
		v = clampSplit(v);
		work.current?.style.setProperty("--split", v + "%");
		return v;
	};
	const onSplitDown = (e) => {
		const sp = e.currentTarget;
		sp.setPointerCapture(e.pointerId);
		sp.classList.add("dragging");
		const box = work.current.getBoundingClientRect(), gw = getSettings().guide && !b.presenting ? guide.current.getBoundingClientRect().width : 0;
		const at = (x) => (x - box.left - gw) / (box.width - gw) * 100;
		const move = (ev) => {
			sp.setAttribute("aria-valuenow", String(Math.round(applySplit(at(ev.clientX)))));
		};
		const up = (ev) => {
			sp.classList.remove("dragging");
			sp.removeEventListener("pointermove", move);
			sp.removeEventListener("pointerup", up);
			setSetting("split", applySplit(at(ev.clientX)));
		};
		sp.addEventListener("pointermove", move);
		sp.addEventListener("pointerup", up);
	};
	const onSplitKey = (e) => {
		const d = {
			ArrowLeft: -2,
			ArrowRight: 2,
			Home: -100,
			End: 100
		}[e.key];
		if (d !== void 0) {
			e.preventDefault();
			setSetting("split", clampSplit(getSettings().split + d));
		}
	};
	const PANES = [
		["guide", "Guide"],
		["code", "Code"],
		["stage", "Stage"]
	];
	return /* @__PURE__ */ jsxs(View, {
		style: { overflow: "hidden" },
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "work" + (!s.guide || b.presenting ? " no-guide" : ""),
				id: "work",
				"data-pane": b.pane,
				ref: work,
				style: { ["--split"]: s.split + "%" },
				children: [
					/* @__PURE__ */ jsx("aside", {
						className: "guide",
						id: "guide",
						"aria-label": "Guide",
						ref: guide,
						children: mode === "play" ? /* @__PURE__ */ jsx(PlayGuide, { b }) : lesson ? /* @__PURE__ */ jsx(LessonGuide, {
							b,
							lesson
						}) : null
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "pane code-pane",
						"aria-label": "Code editor",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "pane-head",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "file-tab",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "go",
												children: "GO"
											}),
											"main.go",
											/* @__PURE__ */ jsx("span", {
												className: "dirty" + (b.dirty ? " on" : ""),
												id: "dirty-dot",
												title: "Edited"
											})
										]
									}),
									/* @__PURE__ */ jsx("button", {
										className: "icon-btn",
										id: "guide-toggle",
										type: "button",
										"aria-label": "Toggle guide panel",
										"aria-pressed": s.guide,
										title: "Toggle guide (⌘B)",
										onClick: toggleGuide,
										children: /* @__PURE__ */ jsx(Icon, { name: "panel" })
									}),
									/* @__PURE__ */ jsx("span", { className: "spacer" }),
									/* @__PURE__ */ jsxs("label", {
										className: "switch",
										title: "Re-run as you type",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											id: "live-toggle",
											checked: s.live,
											onChange: (e) => setSetting("live", e.target.checked)
										}), "Live"]
									}),
									/* @__PURE__ */ jsx("button", {
										className: "btn ghost sm",
										id: "tidy-btn",
										type: "button",
										title: "Fix indentation (⇧⌥F)",
										onClick: () => b.tidy(),
										children: "Tidy"
									}),
									/* @__PURE__ */ jsxs("button", {
										className: "btn primary sm" + (b.running ? " running" : ""),
										id: "run-btn",
										type: "button",
										title: "Run (⌘↵)",
										onClick: () => b.run({
											autoplay: true,
											force: true
										}),
										children: [/* @__PURE__ */ jsx(Icon, { name: "play" }), "Run"]
									})
								]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "editor",
								id: "editor",
								ref: edHost
							}),
							/* @__PURE__ */ jsx("p", {
								className: "sr-only",
								id: "editor-help",
								children: "Press Control or Command plus Enter to run. Escape leaves the editor so Tab can move focus."
							}),
							/* @__PURE__ */ jsx(Console, { b })
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "splitter",
						id: "splitter",
						role: "separator",
						"aria-orientation": "vertical",
						"aria-label": "Resize editor and stage",
						"aria-valuemin": 25,
						"aria-valuemax": 75,
						"aria-valuenow": Math.round(s.split),
						tabIndex: 0,
						onPointerDown: onSplitDown,
						onKeyDown: onSplitKey
					}),
					/* @__PURE__ */ jsx(StagePane, {
						b,
						host: stageHost,
						onShare: openShare
					}),
					/* @__PURE__ */ jsx("nav", {
						className: "pane-switch",
						role: "tablist",
						"aria-label": "Panels",
						children: PANES.map(([p, label]) => /* @__PURE__ */ jsx("button", {
							role: "tab",
							type: "button",
							"data-pane": p,
							"aria-selected": b.pane === p,
							onClick: () => b.setPane(p),
							children: label
						}, p))
					})
				]
			}),
			mode === "play" && /* @__PURE__ */ jsx(Suspense, {
				fallback: null,
				children: /* @__PURE__ */ jsx(ProgramParam, { onChange: setQuery })
			}),
			/* @__PURE__ */ jsx(ShareDialog, {
				b,
				links,
				onClose: () => setLinks(null)
			})
		]
	});
}
/** /learn/[id]: built-in lessons render on the server; imported ones resolve once the browser's packs load. */
function LessonWorkbench({ id }) {
	const { lessons } = useCatalog(), hydrated = useHydrated();
	const lesson = lessons.find((l) => l.id === id) || null;
	if (!lesson && hydrated) return /* @__PURE__ */ jsx(View, { children: /* @__PURE__ */ jsxs("div", {
		className: "page empty",
		children: [
			/* @__PURE__ */ jsx("h3", { children: "That page doesn't exist." }),
			/* @__PURE__ */ jsx("p", { children: "The link may be old or mistyped." }),
			/* @__PURE__ */ jsx(Link, {
				className: "btn primary",
				href: href.learn,
				children: "Go to Learn"
			})
		]
	}) });
	return /* @__PURE__ */ jsx(Workbench, {
		mode: "lesson",
		lesson
	});
}
//#endregion
export { href as A, useT as B, useCatalog as C, useRouter as D, Link as E, getSettings as F, IconSprite as G, useHydrated as H, reduced as I, setSetting as L, openPalette as M, openSettings as N, useSearchParams as O, toast as P, useGothikSettings as R, lessons as S, Toasts as T, useStored as U, store as V, Icon as W, pack as _, createPlayer as a, P as b, loadLabs as c, View as d, Dialogs as f, hashParams as g, download as h, HighlightedCode as i, openKeys as j, fromLegacyHash as k, loadStage as l, copyText as m, Workbench as n, execute as o, GlobalKeys as p, Quiz as r, loadEditor as s, LessonWorkbench as t, traceOf as u, svgToPNG as v, StatusBar as w, useProgress as x, unpack as y, useSettings as z };
