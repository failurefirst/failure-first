// Which papers are Australian? One rule, chosen by the reader, drives three views.
import { $, el, s, int, pct, rng, segment } from "./util.js";

const story = await (await fetch("data/story.json")).json();
const I = story.insts, P = story.papers;
const isAu = (i) => i >= 0 && I[i].au;

for (const p of P) {
  const au = p.a.map(isAu);
  p.k = au.filter(Boolean).length;
  p.share = p.k / p.a.length;
  p.first = au[0];
  p.pass = { any: p.k > 0, first: au[0], last: au[au.length - 1], half: 2 * p.k >= p.a.length, all: p.k === p.a.length };
  p.auSet = [...new Set([...p.a.filter(isAu), ...p.x])];
  p.fSet = [...new Set(p.a.filter((i) => i >= 0 && !I[i].au))];
}
const RULE = Object.fromEntries(story.rules.map((r) => [r.key, r]));
const state = { rule: "any", ties: "all", sel: null, paper: null };

function countBy(rule) {
  const c = new Map();
  for (const p of P) if (p.pass[rule]) for (const i of [...p.auSet, ...p.fSet]) c.set(i, (c.get(i) || 0) + 1);
  return c;
}
const anyCount = countBy("any");

// ---------------------------------------------------------------- bars
const order = [...P].sort((a, b) => b.share - a.share || a.a.length - b.a.length);
const barEls = order.map((p) => {
  const b = el("button", { type: "button", "aria-pressed": "false", title: p.title,
    "aria-label": `${p.title}: ${p.k} of ${p.a.length} authors Australian`,
    onclick: () => { state.paper = state.paper === p ? null : p; drawBars(); } },
    el("i", { style: `height:${(p.share * 100).toFixed(1)}%` }), p.first ? el("b") : null);
  $("bars").append(b);
  return b;
});

function drawBars() {
  order.forEach((p, i) => {
    barEls[i].classList.toggle("out", !p.pass[state.rule]);
    barEls[i].setAttribute("aria-pressed", state.paper === p ? "true" : "false");
  });
  const n = P.filter((p) => p.pass[state.rule]).length;
  $("stripNote").textContent = `${int(n)} of ${int(P.length)} pass the current rule`;
  const card = $("paperCard");
  const p = state.paper;
  card.hidden = !p;
  if (!p) return;
  card.replaceChildren(
    el("h4", { text: `Paper ${p.id} · ${p.topic}` }),
    el("p", { style: "margin:0;font-size:15px;color:var(--slate)", text: p.title }),
    el("ul", { class: "authors" }, p.a.map((i, j) =>
      el("li", { class: isAu(i) ? "au" : "", text: `${j + 1}. ${i < 0 ? "no institution given" : I[i].name}` }))),
    el("p", { style: "margin:10px 0 0;font-size:13px;color:var(--g500)",
      text: `${p.k} of ${p.a.length} authors Australian. Counts as Australian under: ` +
        story.rules.filter((r) => p.pass[r.key]).map((r) => r.label.toLowerCase()).join(", ") + "." }));
}

// ---------------------------------------------------------------- ranking
const auIdx = I.map((x, i) => (x.au ? i : -1)).filter((i) => i >= 0);
const anyRank = [...auIdx].sort((a, b) => (anyCount.get(b) || 0) - (anyCount.get(a) || 0));
const shown = anyRank.slice(0, 12);
const maxAny = anyCount.get(anyRank[0]);
const rankBox = $("rankRows");
rankBox.style.height = shown.length * 34 + 12 + "px";
const rows = new Map(shown.map((i) => {
  const fill = el("div", { class: "fill" }, el("em"));
  const row = el("div", { class: "row" }, el("span", { text: I[i].name, title: I[i].name }),
    el("div", { class: "track" }, el("div", { class: "ghost", style: `width:${(anyCount.get(i) / maxAny) * 88}%` }), fill),
    el("div", { class: "was", text: "#" + (anyRank.indexOf(i) + 1) }));
  rankBox.append(row);
  return [i, { row, fill }];
}));

function drawRank() {
  const c = countBy(state.rule);
  const sorted = [...shown].sort((a, b) => (c.get(b) || 0) - (c.get(a) || 0) || anyRank.indexOf(a) - anyRank.indexOf(b));
  sorted.forEach((i, pos) => {
    const { row, fill } = rows.get(i);
    row.style.top = 6 + pos * 34 + "px";
    row.classList.toggle("lead", pos === 0);
    fill.style.width = ((c.get(i) || 0) / maxAny) * 88 + "%";
    fill.firstChild.textContent = c.get(i) || 0;
  });
  $("rankTitle").textContent = `Australian institutions by papers where ${RULE[state.rule].text}`;
  return I[sorted[0]].name;
}

// ---------------------------------------------------------------- network
const nodes = [...auIdx.filter((i) => anyCount.get(i) >= 2),
  ...I.map((x, i) => (!x.au && (anyCount.get(i) || 0) >= 5 ? i : -1)).filter((i) => i >= 0)];
const nodeSet = new Set(nodes);

function edgesFor(rule) {
  const m = new Map();
  for (const p of P) {
    if (!p.pass[rule]) continue;
    const ids = [...p.auSet, ...p.fSet].filter((i) => nodeSet.has(i)).sort((a, b) => a - b);
    for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
      if (!I[ids[x]].au && !I[ids[y]].au) continue; // ties between two partners abroad are not Australia's
      const k = ids[x] + "-" + ids[y];
      m.set(k, (m.get(k) || 0) + 1);
    }
  }
  return m;
}
const allEdges = edgesFor("any");

// Force layout, computed once from all ties with a fixed seed, then frozen.
const W = 1000, H = 640, pos = new Map();
{
  const r = rng(20261205);
  for (const i of nodes) {
    const a = r() * Math.PI * 2, d = I[i].au ? 60 + r() * 140 : 250 + r() * 60;
    pos.set(i, { x: W / 2 + Math.cos(a) * d * 1.4, y: H / 2 + Math.sin(a) * d, vx: 0, vy: 0 });
  }
  const E = [...allEdges].map(([k, w]) => [...k.split("-").map(Number), w]);
  for (let it = 0; it < 420; it++) {
    const cool = 1 - it / 420;
    for (const a of nodes) for (const b of nodes) {
      if (a >= b) continue;
      const A = pos.get(a), B = pos.get(b);
      let dx = A.x - B.x, dy = A.y - B.y; const d2 = dx * dx + dy * dy + 1; const f = 11000 / d2;
      dx *= f / Math.sqrt(d2); dy *= f / Math.sqrt(d2);
      A.vx += dx; A.vy += dy; B.vx -= dx; B.vy -= dy;
    }
    for (const [a, b, w] of E) {
      const A = pos.get(a), B = pos.get(b);
      const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) + 1;
      const f = 0.004 * Math.min(w, 6) * (d - 190) / d;
      A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f;
    }
    for (const i of nodes) {
      const p = pos.get(i), g = I[i].au ? 0.006 : 0.003;
      p.vx += (W / 2 - p.x) * g * 0.72; p.vy += (H / 2 - p.y) * g * 1.25;
      p.x += Math.max(-14, Math.min(14, p.vx)) * cool; p.y += Math.max(-14, Math.min(14, p.vy)) * cool;
      p.vx *= 0.55; p.vy *= 0.55;
      p.x = Math.max(46, Math.min(W - 46, p.x)); p.y = Math.max(26, Math.min(H - 26, p.y));
    }
  }
}

const svg = $("netSvg");
const gE = s("g"), gN = s("g"), gT = s("g");
svg.append(gE, gN, gT);
const lineEls = new Map([...allEdges.keys()].map((k) => {
  const [a, b] = k.split("-").map(Number), A = pos.get(a), B = pos.get(b);
  const l = s("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y });
  gE.append(l);
  return [k, l];
}));
const circEls = new Map(nodes.map((i) => {
  const p = pos.get(i);
  const c = s("circle", { cx: p.x, cy: p.y, r: 4, fill: I[i].au ? "#788C5D" : "#B8B5A9", stroke: "#141413", "stroke-width": 0,
    tabindex: 0, role: "button", "aria-label": I[i].name,
    onclick: () => pick(i), onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(i); } } });
  c.append(s("title", { text: I[i].name }));
  gN.append(c);
  return [i, c];
}));
const textEls = new Map(nodes.map((i) => {
  const p = pos.get(i);
  const t = s("text", { x: p.x, y: p.y - 12, "text-anchor": "middle", text: I[i].name.replace("University of ", "U ").replace(" University", " U").replace(" (2026 merged entity)", "") });
  gT.append(t);
  return [i, t];
}));
svg.addEventListener("click", (e) => { if (e.target === svg) pick(null); });
function pick(i) { state.sel = state.sel === i ? null : i; drawNet(); }

function drawNet() {
  const c = countBy(state.rule), E = edgesFor(state.rule);
  const want = (a, b) => state.ties === "all" || (state.ties === "home") === (I[a].au && I[b].au);
  const linked = new Set();
  let drawn = 0;
  for (const [k, l] of lineEls) {
    const [a, b] = k.split("-").map(Number), w = E.get(k) || 0;
    const on = w > 0 && want(a, b), mine = state.sel == null || a === state.sel || b === state.sel;
    if (on) drawn++;
    if (on && state.sel != null && mine) { linked.add(a); linked.add(b); }
    l.setAttribute("stroke-width", on ? Math.min(7, 0.6 + w * 0.7) : 0);
    l.setAttribute("stroke-opacity", !on ? 0 : state.sel == null ? Math.min(0.4, 0.05 + w * 0.04) : mine ? 0.75 : 0.03);
  }
  for (const i of nodes) {
    const n = c.get(i) || 0, lit = state.sel == null || i === state.sel || linked.has(i);
    circEls.get(i).setAttribute("r", n ? 3 + Math.sqrt(n) * 2.6 : 2);
    circEls.get(i).setAttribute("fill-opacity", !n ? 0.15 : lit ? 1 : 0.2);
    circEls.get(i).setAttribute("stroke-width", i === state.sel ? 2.5 : 0);
    const label = n > 0 && (state.sel == null ? (I[i].au ? n >= 8 : n >= 10) : lit);
    textEls.get(i).setAttribute("opacity", label ? 1 : 0);
    textEls.get(i).setAttribute("y", pos.get(i).y - (6 + Math.sqrt(n || 1) * 2.6));
  }
  $("netTitle").textContent = `Institutions joined by shared papers where ${RULE[state.rule].text}`;
  const side = $("netSide");
  if (state.sel == null) {
    const sel = P.filter((p) => p.pass[state.rule]);
    const abroad = sel.filter((p) => p.fSet.length).length, multi = sel.filter((p) => p.auSet.length >= 2).length;
    side.replaceChildren(el("h4", { text: RULE[state.rule].label }),
      el("p", { text: `${int(sel.length)} papers pass this rule.` }),
      el("ol", {}, el("li", {}, "also name an institution abroad", el("em", { text: `${int(abroad)} · ${sel.length ? pct(abroad / sel.length) : 0}%` })),
        el("li", {}, "name two or more Australian institutions", el("em", { text: int(multi) })),
        el("li", {}, "ties drawn", el("em", { text: int(drawn) }))),
      el("p", { text: "Select a circle to see one institution's ties." }));
    return;
  }
  const i = state.sel, partners = [];
  for (const [k, w] of E) {
    const [a, b] = k.split("-").map(Number);
    if ((a === i || b === i) && want(a, b)) partners.push([a === i ? b : a, w]);
  }
  partners.sort((x, y) => y[1] - x[1]);
  const home = partners.filter(([j]) => I[j].au).length;
  side.replaceChildren(el("h4", { text: I[i].name }),
    el("p", { text: `${int(c.get(i) || 0)} papers under this rule (${int(anyCount.get(i))} under "any author"). ${partners.length} ties drawn, ${home} within Australia.` }),
    el("ol", {}, partners.slice(0, 14).map(([j, w]) => el("li", {}, el("span", { text: I[j].name, style: I[j].au ? "color:#566b3f;font-weight:500" : "" }), el("em", { text: w })))),
    partners.length > 14 ? el("p", { text: `and ${partners.length - 14} more.` }) : null);
}

// ---------------------------------------------------------------- wiring
function draw() {
  const r = RULE[state.rule];
  $("ruleText").textContent = r.text;
  $("bigN").textContent = int(r.n);
  $("bigShare").textContent = pct(r.share, 1);
  for (const b of document.querySelectorAll("[data-rule]")) b.setAttribute("aria-pressed", b.dataset.rule === state.rule ? "true" : "false");
  drawBars();
  $("bigLead").textContent = drawRank();
  drawNet();
}
for (const b of document.querySelectorAll("[data-rule]")) b.addEventListener("click", () => { state.rule = b.dataset.rule; draw(); });
segment(document.querySelectorAll("[data-ties]"), (b) => { state.ties = b.dataset.ties; drawNet(); });
draw();
