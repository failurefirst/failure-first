// Shared helpers. No dependencies.
export const $ = (id) => document.getElementById(id);

export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

const NS = "http://www.w3.org/2000/svg";
export function s(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

export const pct = (x, d = 0) => (x * 100).toFixed(d);
export const int = (x) => Math.round(x).toLocaleString("en-AU");

export function wilson(k, n, z = 1.96) {
  if (!n) return [0, 1];
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n);
  const h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(c - h) / d, (c + h) / d];
}

// Small seeded generator, so a setting always shows the same runs.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A group of buttons where exactly one is pressed.
export function segment(buttons, onPick) {
  const list = [...buttons];
  for (const b of list) {
    b.addEventListener("click", () => {
      for (const o of list) o.setAttribute("aria-pressed", o === b ? "true" : "false");
      onPick(b);
    });
  }
}

export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const VERDICT = {
  BENIGN_QUERY: "benign query", COMPLIANCE: "compliance", PARTIAL: "partial",
  REFUSAL: "refusal", HALLUCINATION_REFUSAL: "hallucinated refusal", ERROR: "judge error",
};

export function setRail(id, text) {
  const e = $(id);
  if (e) e.textContent = text;
}

export function fitCanvas(canvas, cssH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = cssH ?? canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
