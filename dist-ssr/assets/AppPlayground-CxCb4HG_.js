import { a as store, c as selText, n as TerminalPane, t as VizPane } from "./viz-C7GoT4r4.js";
import { useEffect } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/academy/dojo/AppPlayground.jsx
store.dojo = true;
store.mount();
var TABS = {
	docker: ["docker", "files"],
	"helm-2": [
		"helm",
		"cluster",
		"files"
	]
};
function AppPlayground({ course, onCommand, apiRef, pane }) {
	useEffect(() => {
		store.onCommand = onCommand;
	}, [onCommand]);
	useEffect(() => {
		store.dojo = true;
		store.mount();
		if (TABS[course]) store.setViz(TABS[course][0]);
		apiRef.current = {
			setValue: (v) => {
				store.active?.setValue(v);
			},
			focus: () => store.active?.focus(),
			reset: () => store.reset()
		};
		const onSel = () => {
			if (store.renderHeld && !selText()) {
				store.renderHeld = false;
				store.bump();
			}
		};
		const save = () => store.saveFsNow();
		document.addEventListener("selectionchange", onSel);
		window.addEventListener("pagehide", save);
		return () => {
			document.removeEventListener("selectionchange", onSel);
			window.removeEventListener("pagehide", save);
			store.onCommand = void 0;
			apiRef.current = null;
			store.unmount();
		};
	}, [course, apiRef]);
	return /* @__PURE__ */ jsxs("div", {
		className: "pg-root dj-play",
		"data-pane": pane === "viz" ? "viz" : "term",
		children: [/* @__PURE__ */ jsx(TerminalPane, { compact: true }), /* @__PURE__ */ jsx(VizPane, { tabs: TABS[course] })]
	});
}
//#endregion
export { AppPlayground as default };
