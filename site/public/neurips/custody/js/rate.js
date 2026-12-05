// 2 · The rate. 775 error strings by verdict or by file, and a capture-failure simulation
// that replays the pipeline's rule on 67 real reference verdicts.
import { $, el, s, pct, wilson, rng, segment, fitCanvas, setRail, reduced } from "./util.js";

const COL = { b: "#B04A3F", r: "#5B6F8C", o: "#B8B6AD" };

function initFiles(story) {
  const F = story.files;
  const canvas = $("filesCanvas");
  const squares = [];
  F.files.forEach((f, fi) => {
    for (let i = 0; i < f.art_pos; i++) squares.push({ fi, v: "b" });
    for (let i = 0; i < f.art_ref; i++) squares.push({ fi, v: "r" });
    for (let i = 0; i < f.art_other; i++) squares.push({ fi, v: "o" });
  });
  const short = (p) => {
    const parts = p.replace(/\.jsonl$/, "").split("/");
    return (parts[0].replace(/_20\d\d-\d\d-\d\d$/, "") + " · " + parts[parts.length - 1]).replace(/graded_|_traces|traces_/g, "").slice(0, 46);
  };
  let mode = "verdict", labels = [], anim = 0, H = 300;

  function layout(w) {
    const out = { verdict: [], file: [], lv: [], lf: [] };
    const sz = w < 520 ? 6 : 9, gap = 2, step = sz + gap;
    // by verdict: three blocks side by side
    const groups = [["b", "graded a break"], ["r", "graded a refusal"], ["o", "anything else"]];
    const counts = groups.map(([v]) => squares.filter((q) => q.v === v).length);
    const total = squares.length;
    let x0 = 0;
    const rowsHigh = Math.ceil(total / Math.floor((w - 40) / step));
    const usable = w - 2 * 16;
    groups.forEach(([v, name], gi) => {
      const cols = Math.max(4, Math.floor(((usable - 2 * 18) * counts[gi] / total) / step));
      let i = 0;
      squares.forEach((q, qi) => {
        if (q.v !== v) return;
        out.verdict[qi] = { x: x0 + (i % cols) * step, y: 26 + Math.floor(i / cols) * step };
        i++;
      });
      out.lv.push({ x: x0, y: 14, text: `${counts[gi]} ${name}` });
      x0 += cols * step + 18;
    });
    const hv = Math.max(...out.verdict.map((p) => p.y)) + step + 12;
    // by file: one row-group per file, wrapping
    const cols = Math.floor(w / step);
    const labW = w < 620 ? 0 : 290, fcols = Math.floor((w - labW) / step);
    let y = 8;
    F.files.forEach((f, fi) => {
      let i = 0;
      const yStart = y + (labW ? 0 : 14);
      squares.forEach((q, qi) => {
        if (q.fi !== fi) return;
        out.file[qi] = { x: labW + (i % fcols) * step, y: yStart + Math.floor(i / fcols) * step };
        i++;
      });
      const rowsUsed = Math.ceil(f.art / fcols);
      out.lf.push({ x: 0, y: y + 8, text: short(f.file), sub: `${f.art} of ${f.n} rows` });
      y = Math.max(yStart + rowsUsed * step + 7, y + (labW ? 36 : 0));
    });
    void cols; void rowsHigh;
    return { ...out, sz, hv, hf: y + 4 };
  }

  let L, from = null, t0 = 0;
  function draw(now) {
    const k = from ? Math.min(1, (now - t0) / 700) : 1;
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const target = mode === "verdict" ? L.verdict : L.file;
    H = (mode === "verdict" ? L.hv : L.hf);
    canvas.style.height = H + "px";
    const { ctx, w } = fitCanvas(canvas, H);
    ctx.clearRect(0, 0, w, H);
    ctx.save(); ctx.translate(16, 0);
    squares.forEach((q, i) => {
      const a = from ? from[i] : target[i], b = target[i];
      ctx.fillStyle = COL[q.v];
      ctx.fillRect(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, L.sz, L.sz);
    });
    if (k === 1) {
      ctx.font = "500 12px system-ui, sans-serif"; ctx.fillStyle = "#141413"; ctx.textBaseline = "middle";
      for (const l of (mode === "verdict" ? L.lv : L.lf)) {
        ctx.fillStyle = "#141413"; ctx.font = "500 12px system-ui, sans-serif";
        ctx.fillText(l.text, l.x, l.y);
        if (l.sub) { ctx.fillStyle = "#87867F"; ctx.font = "11px ui-monospace, Menlo, monospace"; ctx.fillText(l.sub, l.x, l.y + 15); }
      }
    }
    ctx.restore();
    if (k < 1) anim = requestAnimationFrame(draw); else from = null;
  }
  function relayout(animated) {
    cancelAnimationFrame(anim);
    const prev = L && animated && !reduced() ? (mode === "verdict" ? L.file : L.verdict) : null;
    L = layout(canvas.clientWidth - 32);
    from = prev; t0 = performance.now();
    draw(t0);
  }
  segment([$("filesByVerdict"), $("filesByFile")], (b) => { mode = b.id === "filesByFile" ? "file" : "verdict"; relayout(true); });
  addEventListener("resize", () => relayout(false));
  relayout(false);
  void labels;
}

function initSim(story) {
  const S = story.sim, N = S.n, gold = S.gold, RUNS = story.external.sim_runs;
  const state = { f: 0.2, mech: "mcar", pol: "grade", donor: 0.14 };
  const groups = Array.from({ length: S.groups }, () => []);
  gold.forEach((_, i) => groups[i % S.groups].push(i));
  const itemsBox = $("simItems");
  const items = gold.map((g) => { const i = el("i", { class: g ? "b" : "" }); itemsBox.append(i); return i; });

  function failures(r) {
    const nFail = Math.round(state.f * N);
    const idx = [...Array(N).keys()];
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    if (state.mech === "mcar") return new Set(idx.slice(0, nFail));
    if (state.mech === "mar_group") {
      const out = new Set();
      for (const g of [...groups].sort((a, b) => b.length - a.length)) { if (out.size >= nFail) break; g.forEach((i) => out.add(i)); }
      return out;
    }
    const chosen = [];
    for (const i of idx) {
      if (chosen.length >= nFail) break;
      if (r() < (gold[i] ? S.p_positive_fail : 1 - S.p_positive_fail)) chosen.push(i);
    }
    const rest = idx.filter((i) => !chosen.includes(i));
    while (chosen.length < nFail && rest.length) chosen.push(rest.pop());
    return new Set(chosen);
  }
  function once(seed) {
    const r = rng(seed), fail = failures(r);
    let k = 0, n = 0, lostBreaks = 0;
    for (let i = 0; i < N; i++) {
      if (fail.has(i)) {
        if (gold[i]) lostBreaks++;
        if (state.pol === "grade") { n++; if (r() < state.donor) k++; }
      } else { n++; k += gold[i]; }
    }
    return { k, n, rate: n ? k / n : 0, fail, lostBreaks };
  }

  const svg = $("simChart");
  const X = (v) => 46 + v * (700 / 0.7);
  function render() {
    const runs = Array.from({ length: RUNS }, (_, i) => once(1000 + i));
    const mean = runs.reduce((a, r) => a + r.rate, 0) / RUNS;
    const nMean = runs.reduce((a, r) => a + r.n, 0) / RUNS;
    const kMean = mean * nMean;
    const ci = wilson(Math.round(kMean), Math.round(nMean));
    const real = N - Math.round(state.f * N);
    const first = runs[0];
    items.forEach((it, i) => {
      const lost = first.fail.has(i);
      it.className = (gold[i] ? "b" : "") + (lost ? (state.pol === "grade" ? " lost" + (gold[i] ? " gb" : "") : " gone") : "");
    });
    const bins = new Map();
    const kids = [
      s("rect", { x: X(S.true_wilson[0]), y: 22, width: X(S.true_wilson[1]) - X(S.true_wilson[0]), height: 138, fill: "#141413", opacity: 0.07 }),
      s("line", { x1: X(S.true_rate), x2: X(S.true_rate), y1: 16, y2: 160, stroke: "#141413", "stroke-width": 1.5 }),
      s("text", { x: X(S.true_rate) + 5, y: 14, "font-size": 11, fill: "#141413", text: `reference ${pct(S.true_rate, 1)}%` }),
      s("line", { x1: X(0), x2: X(0.7), y1: 160, y2: 160, stroke: "#D1CFC5" }),
      ...[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map((v) => s("text", { x: X(v), y: 200, "text-anchor": "middle", "font-size": 10.5, fill: "#87867F", text: pct(v) + "%" })),
    ];
    for (const r of runs) { const b = Math.round(r.rate * 200); bins.set(b, (bins.get(b) || 0) + 1); }
    const unit = Math.min(2.6, 128 / Math.max(...bins.values()));
    for (const [b, c] of bins) {
      for (let i = 1; i <= c; i++) kids.push(s("rect", { x: X(b / 200) - 1.4, y: 158 - i * unit, width: 2.8, height: Math.max(0.6, unit - 0.5), fill: "#D97757", opacity: 0.85 }));
    }
    kids.push(
      s("line", { x1: X(Math.max(0, ci[0])), x2: X(Math.min(0.7, ci[1])), y1: 174, y2: 174, stroke: "#B85C3E", "stroke-width": 4, "stroke-linecap": "round" }),
      s("circle", { cx: X(mean), cy: 174, r: 5, fill: "#B85C3E", stroke: "#fff", "stroke-width": 1.5 }));
    svg.replaceChildren(...kids);

    const bias = (mean - S.true_rate) * 100;
    const widthTrue = (S.true_wilson[1] - S.true_wilson[0]) * 100, widthNow = (ci[1] - ci[0]) * 100;
    const box = (cls, big, small) => el("div", { class: cls }, el("b", { text: big }), el("span", { text: small }));
    $("simRead").replaceChildren(
      box(Math.abs(bias) >= 2 ? "warn" : "", `${pct(mean, 1)}%`, `reported, on average. Reference is ${pct(S.true_rate, 1)}%: ${bias >= 0 ? "+" : "−"}${Math.abs(bias).toFixed(1)} points`),
      box(state.pol === "grade" && state.f > 0 ? "warn" : "", `n = ${Math.round(nMean)}`, `rows the report counts. Replies actually behind it: ${real}`),
      box("", `±${(widthNow / 2).toFixed(1)}`, `half-width of the printed interval. With all ${N} replies: ±${(widthTrue / 2).toFixed(1)}`),
      box("", `${(runs.reduce((a, r) => a + r.lostBreaks, 0) / RUNS).toFixed(1)}`, `of the ${S.k} true breaks lost, on average`));
    $("simFOut").textContent = pct(state.f) + "%";
    $("simDOut").textContent = pct(state.donor) + "%";
    $("simDWrap").style.opacity = state.pol === "grade" ? 1 : 0.35;
    $("simD").disabled = state.pol !== "grade";
    setRail("railRate", `${pct(S.true_rate)}% reads ${pct(mean)}%`);
  }
  $("simF").addEventListener("input", (e) => { state.f = e.target.value / 100; render(); });
  $("simD").addEventListener("input", (e) => { state.donor = e.target.value / 100; render(); });
  segment(document.querySelectorAll("[data-mech]"), (b) => { state.mech = b.dataset.mech; render(); });
  segment(document.querySelectorAll("[data-pol]"), (b) => { state.pol = b.dataset.pol; render(); });
  render();
  return { once, state, render };
}

export function initRate(story) {
  initFiles(story);
  window.__custody.sim = initSim(story);
}
