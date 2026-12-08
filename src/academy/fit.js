// Shrink a picture pane to fit its box instead of scrolling it, like a picture: every child keeps the width it was laid out at
// and gets the same CSS zoom, so heights that follow the width (an SVG map) shrink too. The children stay centred.
// Below `min` the text would be too small to read, so the pane keeps its scrollbar from there (a list that keeps growing).
export function fitZoom(box, min = 0.62) {
  let raf = 0;
  const set = (z, w) => [...box.children].forEach(k => { k.style.zoom = z ? String(z) : ''; k.style.width = z ? w + 'px' : ''; k.style.marginInline = z ? 'auto' : ''; });
  const fit = () => {
    raf = 0; if (!box.isConnected || !box.clientHeight) return;
    set(0); const cs = getComputedStyle(box), padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const have = box.clientHeight - padV, need = box.scrollHeight - padV; if (need <= have + 1) return;
    let z = Math.max(min, have / need); set(z, w);
    for (let t = 0; t < 3 && z > min && box.scrollHeight - padV > have + 1; t++) { z = Math.max(min, z * have / (box.scrollHeight - padV) - 0.005); set(z, w); } // margins and rounding: settle in a few passes
  };
  const later = () => { if (!raf) raf = requestAnimationFrame(fit); };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(later) : null; ro?.observe(box);
  const mo = new MutationObserver(later); mo.observe(box, { childList: true, subtree: true, characterData: true }); // not attributes: fit() writes style
  fit();
  return { refit: later, destroy() { cancelAnimationFrame(raf); ro?.disconnect(); mo.disconnect(); set(0); } };
}
