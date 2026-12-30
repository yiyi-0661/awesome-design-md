// Place the note outside the highlighted element, including near sticky navigation.
export function placeNote(rect: DOMRect, width: number, height: number, viewport: {width: number; height: number}) {
  const margin = 14;
  const gap = 22;
  const clamp = (n: number, max: number) => Math.max(margin, Math.min(n, max - margin));
  let left = clamp(rect.left + (rect.width - width) / 2, viewport.width - width);
  let top = clamp(rect.top + (rect.height - height) / 2, viewport.height - height);
  const below = viewport.height - rect.bottom;
  const above = rect.top;
  let limit = viewport.height - margin * 2;
  if (below >= height + gap + margin) top = rect.bottom + gap;
  else if (above >= height + gap + margin) top = rect.top - height - gap;
  else if (viewport.width - rect.right >= width + gap + margin) left = rect.right + gap;
  else if (rect.left >= width + gap + margin) left = rect.left - width - gap;
  else {
    limit = Math.max(80, Math.max(above, below) - gap - margin);
    top = below >= above ? rect.bottom + gap : margin;
  }
  return { left, top, limit };
}

export function trackTarget(target: HTMLElement, ring: HTMLElement, note: HTMLElement) {
  const layout = () => {
    const rect = target.getBoundingClientRect();
    const { left, top, limit } = placeNote(rect, note.offsetWidth, note.scrollHeight + 2, {
      width: document.documentElement.clientWidth, height: window.innerHeight
    });
    Object.assign(ring.style, {
      left: rect.left - 7 + "px", top: rect.top - 6 + "px",
      width: rect.width + 14 + "px", height: rect.height + 12 + "px"
    });
    Object.assign(note.style, { left: left + "px", top: top + "px", maxHeight: limit + "px" });
  };

  const rail = target.closest(".issue-rail");
  if (rail) rail.scrollTop = 0;
  const rect = target.getBoundingClientRect();
  const navHeight = document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 0;
  if (!target.closest(".site-nav") && (rect.top < navHeight + 12 || rect.bottom > window.innerHeight - 12 ||
      Math.max(rect.top, window.innerHeight - rect.bottom) < note.offsetHeight + 36)) {
    const y = Math.max(navHeight + 18, (window.innerHeight - rect.height - note.offsetHeight - 22) / 2);
    window.scrollBy({ top: rect.top - y, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  layout();
  const resize = new ResizeObserver(layout);
  resize.observe(target);
  resize.observe(note);
  resize.observe(document.body);
  window.addEventListener("resize", layout);
  window.addEventListener("scroll", layout, true);
  return () => {
    resize.disconnect();
    window.removeEventListener("resize", layout);
    window.removeEventListener("scroll", layout, true);
  };
}
