import { G as IconSprite, R as useGothikSettings, T as Toasts, f as Dialogs, p as GlobalKeys, t as LessonWorkbench, w as StatusBar } from "./go-DWBKRz_6.js";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/go/GoLessonBench.tsx
function GoLessonBench({ id }) {
	useGothikSettings();
	return /* @__PURE__ */ jsxs("div", {
		className: "gk gk-lesson",
		children: [
			/* @__PURE__ */ jsx(IconSprite, {}),
			/* @__PURE__ */ jsx("div", {
				className: "gk-main",
				children: /* @__PURE__ */ jsx(LessonWorkbench, { id }, id)
			}),
			/* @__PURE__ */ jsx(StatusBar, {}),
			/* @__PURE__ */ jsx(Dialogs, {}),
			/* @__PURE__ */ jsx(Toasts, {}),
			/* @__PURE__ */ jsx(GlobalKeys, {})
		]
	});
}
//#endregion
export { GoLessonBench as default };
