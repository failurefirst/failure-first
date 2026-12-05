// 5 · The field. 9,111 papers placed by similarity of wording; five definitions of "failure";
// a region the reader selects is re-measured under all five.
import { $, el, s, pct, int, segment, fitCanvas, setRail } from "./util.js";

const DEFS = {
  broad: ["Broad", "fail, failure, breakdown, malfunction, crash, and also limitation, challenge, degradation, broken, error"],
  original: ["Plain", "fail, fails, failed, failure, breakdown, malfunction, crash"],
  strict: ["Strict", "explicit constructs only: failure mode, failure rate, failure case, fails to, catastrophic, breaking point, silent failure"],
  measurement: ["Measured", "a plain failure word within 90 characters of a measuring verb: measure, quantify, evaluate, benchmark, analyse, report, among others. A proximity proxy"],
  rhetorical: ["Claimed", "a plain failure word within 90 characters of a claim: robust, outperform, state-of-the-art, never fails, guarantee, our method, among others. A proximity proxy"],
};
const BIT = { broad: 1, original: 2, strict: 4, measurement: 8, rhetorical: 16, safety: 32, core: 64, au: 128, disposition: 256, fulltext: 512 };
const TOPIC = (t) => (t === "?" ? "No topic label" : t);

export function initField(story) {
  const F = story.field;
  const state = { inst: "original", layer: "none", topic: null, sel: null, pts: null };
  $("mapDef").textContent = "";

  // ranking panel, drawn before the map data arrives
  const rank = $("rank");
  const ROW = 26, maxOf = (k) => Math.max(...F.buckets.map((b) => b[k]));
  const groups = new Map();
  for (const b of F.buckets) {
    const g = s("g", { tabindex: 0, role: "button", "aria-label": `Show ${TOPIC(b.topic)} on the map` },
      s("rect", { x: 0, y: 0, width: 320, height: ROW - 2, fill: "transparent" }),
      s("text", { x: 0, y: 11, "font-size": 11.5, fill: "#141413", class: "tl", text: TOPIC(b.topic) }),
      s("rect", { class: "bar", x: 0, y: 15, height: 6, rx: 2, fill: "#D97757", width: 0 }),
      s("text", { class: "val", x: 320, y: 11, "text-anchor": "end", "font-size": 11, fill: "#3D3D3A" }));
    const toggle = () => { state.topic = state.topic === b.topic ? null : b.topic; drawRank(); draw(); };
    g.addEventListener("click", toggle);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    groups.set(b.topic, g); rank.append(g);
  }
  rank.setAttribute("viewBox", `0 0 320 ${F.buckets.length * ROW}`);
  function drawRank() {
    const k = state.inst, m = maxOf(k);
    const sorted = [...F.buckets].sort((a, b) => b[k] - a[k]);
    sorted.forEach((b, i) => {
      const g = groups.get(b.topic);
      g.style.transform = `translate(0px, ${i * ROW}px)`;
      g.querySelector(".bar").setAttribute("width", Math.max(1, (b[k] / m) * 250));
      g.querySelector(".bar").setAttribute("fill", state.topic === b.topic ? "#141413" : "#D97757");
      g.querySelector(".tl").setAttribute("font-weight", state.topic === b.topic ? 700 : 400);
      g.querySelector(".val").textContent = pct(b[k], 1) + "%";
    });
    $("mapDef").textContent = `${DEFS[k][0]}: ${DEFS[k][1]}. ${pct(F.overall[k], 1)}% of abstracts match.`;
    setRail("railField", `${DEFS[k][0].toLowerCase()}: ${TOPIC(sorted[0].topic)} leads`);
  }
  drawRank();

  const canvas = $("map");
  let W = 0, H = 0, ctx, topics = [], gridIx = null;
  const PAD = 14;
  const px = (p) => PAD + (p[1] / 1000) * (W - 2 * PAD);
  const py = (p) => PAD + (p[2] / 1000) * (H - 2 * PAD);
  const inLayer = (p) => (state.layer === "none" ? false : state.layer === "null" ? topics[p[3]] === "?" : (p[4] & BIT[state.layer]) !== 0);

  function draw() {
    if (!state.pts) return;
    ({ ctx, w: W, h: H } = fitCanvas(canvas));
    ctx.clearRect(0, 0, W, H);
    const bit = BIT[state.inst], layered = state.layer !== "none", focus = state.topic;
    const dim = layered || focus;
    // unlit, then lit, then overlay, so what matters is on top
    ctx.fillStyle = dim ? "rgba(135,134,127,.16)" : "rgba(135,134,127,.42)";
    for (const p of state.pts) if (!(p[4] & bit)) ctx.fillRect(px(p) - 1.1, py(p) - 1.1, 2.2, 2.2);
    ctx.fillStyle = dim ? "rgba(217,119,87,.30)" : "rgba(200,96,62,.85)";
    for (const p of state.pts) if (p[4] & bit) ctx.fillRect(px(p) - 1.5, py(p) - 1.5, 3, 3);
    if (focus) {
      for (const p of state.pts) {
        if (topics[p[3]] !== focus) continue;
        ctx.fillStyle = p[4] & bit ? "#B04A3F" : "rgba(20,20,19,.55)";
        ctx.fillRect(px(p) - 1.4, py(p) - 1.4, 2.8, 2.8);
      }
    }
    if (layered) {
      for (const p of state.pts) {
        if (!inLayer(p)) continue;
        ctx.beginPath(); ctx.arc(px(p), py(p), 3.1, 0, 6.3);
        ctx.fillStyle = p[4] & bit ? "#B04A3F" : "#141413"; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = "#fff"; ctx.stroke();
      }
    }
    if (state.sel) {
      const { x0, y0, x1, y1 } = selPx();
      ctx.fillStyle = "rgba(20,20,19,.05)"; ctx.strokeStyle = "#141413"; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.setLineDash([]);
    }
  }

  const toData = (x, y) => [((x - PAD) / (W - 2 * PAD)) * 1000, ((y - PAD) / (H - 2 * PAD)) * 1000];
  const selPx = () => {
    const q = state.sel, sx = (v) => PAD + (v / 1000) * (W - 2 * PAD), sy = (v) => PAD + (v / 1000) * (H - 2 * PAD);
    return { x0: sx(q.x0), y0: sy(q.y0), x1: sx(q.x1), y1: sy(q.y1) };
  };
  function index() {
    gridIx = new Map();
    for (const p of state.pts) {
      const k = (Math.floor(px(p) / 12) << 12) | Math.floor(py(p) / 12);
      (gridIx.get(k) || gridIx.set(k, []).get(k)).push(p);
    }
  }
  function nearest(x, y) {
    let best = null, bd = 81;
    const cx = Math.floor(x / 12), cy = Math.floor(y / 12);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) {
      for (const p of gridIx.get((i << 12) | j) || []) {
        const d = (px(p) - x) ** 2 + (py(p) - y) ** 2;
        if (d < bd) { bd = d; best = p; }
      }
    }
    return best;
  }

  function selection() {
    const box = $("sel");
    if (!state.sel) {
      box.replaceChildren(el("p", { style: "margin:0;color:#87867F", text: "Drag across the map to measure a region under all five definitions. Select a subfield in the ranking to see where it sits." }));
      return;
    }
    const { x0, y0, x1, y1 } = selPx();
    const inside = state.pts.filter((p) => { const x = px(p), y = py(p); return x >= x0 && x <= x1 && y >= y0 && y <= y1; });
    if (!inside.length) { box.replaceChildren(el("p", { text: "No papers in that region." })); return; }
    const bars = el("div", { class: "bars" });
    for (const k of F.instruments) {
      const r = inside.filter((p) => p[4] & BIT[k]).length / inside.length;
      const scale = Math.max(0.6, F.overall.broad);
      bars.append(el("span", { text: DEFS[k][0] }),
        el("div", { class: "t" }, el("i", { style: `width:${Math.min(100, (r / scale) * 100)}%` }), el("u", { style: `left:${Math.min(100, (F.overall[k] / scale) * 100)}%`, title: "whole conference" })),
        el("span", { text: pct(r) + "%" }));
    }
    const tc = new Map();
    for (const p of inside) tc.set(topics[p[3]], (tc.get(topics[p[3]]) || 0) + 1);
    const top = [...tc].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, n]) => `${TOPIC(t)} ${pct(n / inside.length)}%`).join(", ");
    const core = inside.filter((p) => p[4] & BIT.core).length;
    const lit = inside.filter((p) => p[4] & BIT[state.inst]);
    const list = el("ul");
    for (const p of (lit.length ? lit : inside).slice(0, 40)) {
      list.append(el("li", {}, el("a", { href: `https://neurips.cc/virtual/2026/poster/${p[0]}`, target: "_blank", rel: "noopener", text: p[5] })));
    }
    box.replaceChildren(
      el("h4", { text: `${int(inside.length)} papers in your selection` }),
      el("p", { style: "margin:0 0 8px;color:#87867F;font-size:12.5px", text: `${top}. ${core} in our field. Black tick: the whole conference.` }),
      bars, list,
      el("button", { type: "button", text: "clear selection", onclick: () => { state.sel = null; selection(); draw(); } }));
  }

  // pointer: hover for a title, drag to select, click to open
  const tip = $("mapTip");
  let drag = null;
  const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener("pointerdown", (e) => {
    if (!state.pts || e.pointerType === "touch") return;
    const [x, y] = local(e); drag = { x, y, moved: false }; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!state.pts) return;
    const [x, y] = local(e);
    if (drag) {
      if (Math.abs(x - drag.x) + Math.abs(y - drag.y) > 5) drag.moved = true;
      if (drag.moved) {
        const [ax, ay] = toData(Math.min(x, drag.x), Math.min(y, drag.y)), [bx, by] = toData(Math.max(x, drag.x), Math.max(y, drag.y));
        state.sel = { x0: ax, y0: ay, x1: bx, y1: by };
        tip.hidden = true; draw(); return;
      }
    }
    const p = nearest(x, y);
    if (!p) { tip.hidden = true; canvas.style.cursor = "crosshair"; return; }
    canvas.style.cursor = "pointer";
    tip.hidden = false;
    const tags = [TOPIC(topics[p[3]])];
    if (p[4] & BIT.core) tags.push("our field");
    if (p[4] & BIT.au) tags.push("Australian-affiliated");
    if (p[4] & BIT.fulltext) tags.push("read in full");
    tip.replaceChildren(p[5], el("small", { text: tags.join(" · ") }));
    tip.style.left = Math.min(W - 310, Math.max(4, px(p) + 10)) + "px";
    tip.style.top = (py(p) > H - 90 ? py(p) - 64 : py(p) + 12) + "px";
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!state.pts) return;
    const [x, y] = local(e);
    if (drag && drag.moved) { selection(); }
    else if (e.pointerType !== "touch") { const p = nearest(x, y); if (p) window.open(`https://neurips.cc/virtual/2026/poster/${p[0]}`, "_blank", "noopener"); }
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => { tip.hidden = true; });

  segment($("mapInst").querySelectorAll("button"), (b) => { state.inst = b.dataset.inst; drawRank(); draw(); selection(); });
  segment(document.querySelectorAll("[data-layer]"), (b) => { state.layer = b.dataset.layer; draw(); });
  selection();
  if (matchMedia("(pointer: coarse)").matches) {
    document.querySelector(".map-hint").textContent = "touch a dot for its title · choose a subfield below to find it";
  }

  // The map is 900 kB; fetch it when the reader is getting close.
  let asked = false;
  const load = async () => {
    if (asked) return; asked = true;
    const m = await (await fetch("data/map.json")).json();
    topics = m.topics; state.pts = m.points;
    draw(); index();
    window.__custody.map = { state, draw, selection, px, py, n: m.points.length };
    canvas.dataset.ready = "1";
  };
  new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load().catch((e) => console.error("[custody] map failed", e)); } },
    { rootMargin: "1200px 0px" }).observe(canvas);
  addEventListener("resize", () => { if (state.pts) { draw(); index(); } });
}
