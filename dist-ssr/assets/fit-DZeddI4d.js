//#region src/academy/fit.js
function fitZoom(box, min = .62) {
	let raf = 0;
	const set = (z, w) => [...box.children].forEach((k) => {
		k.style.zoom = z ? String(z) : "";
		k.style.width = z ? w + "px" : "";
		k.style.marginInline = z ? "auto" : "";
	});
	const fit = () => {
		raf = 0;
		if (!box.isConnected || !box.clientHeight) return;
		set(0);
		const cs = getComputedStyle(box), padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
		const have = box.clientHeight - padV, need = box.scrollHeight - padV;
		if (need <= have + 1) return;
		let z = Math.max(min, have / need);
		set(z, w);
		for (let t = 0; t < 3 && z > min && box.scrollHeight - padV > have + 1; t++) {
			z = Math.max(min, z * have / (box.scrollHeight - padV) - .005);
			set(z, w);
		}
	};
	const later = () => {
		if (!raf) raf = requestAnimationFrame(fit);
	};
	const ro = typeof ResizeObserver === "function" ? new ResizeObserver(later) : null;
	ro?.observe(box);
	const mo = new MutationObserver(later);
	mo.observe(box, {
		childList: true,
		subtree: true,
		characterData: true
	});
	fit();
	return {
		refit: later,
		destroy() {
			cancelAnimationFrame(raf);
			ro?.disconnect();
			mo.disconnect();
			set(0);
		}
	};
}
//#endregion
export { fitZoom as t };
