// 4 · The reader. Three readings of the same reviews, and a fourth row for the visitor.
import { $, el, s, pct, segment, setRail } from "./util.js";

export function initReader(story) {
  const G = story.gate;
  const order = (r) => {
    const key = `${r.o}${r.a}${r.b}`;
    return ["111", "null11", "011", "110", "010", "100", "null00", "000"].indexOf(key);
  };
  const rows = [...G.rows].sort((x, y) => order(x) - order(y) || x.id.localeCompare(y.id));
  const disputed = (r) => new Set([r.o, r.a, r.b].filter((v) => v != null)).size > 1;
  const you = new Map();
  let unread = "drop";

  const grid = $("gateGrid");
  const cells = { o: [], a: [], b: [], y: [] };
  const line = (label, key, cls) => {
    grid.append(el("div", { class: "rl", text: label }));
    for (const r of rows) {
      const c = el("i", { class: cls || "", title: `${r.id} · ${r.title}` });
      cells[key].push(c); grid.append(c);
    }
  };
  line("First reading", "o"); line("Blind reader A", "a"); line("Blind reader B", "b");
  grid.append(el("div", { class: "gap" }));
  line("You", "y", "you");

  const yourCall = (r) => (disputed(r) ? you.get(r.id) : r.a);
  function rates() {
    const oYes = rows.filter((r) => r.o === 1).length;
    const first = unread === "no" ? oYes / rows.length : oYes / rows.filter((r) => r.o != null).length;
    const sure = rows.filter((r) => yourCall(r) === 1).length;
    const open = rows.filter((r) => disputed(r) && !you.has(r.id)).length;
    return { first, a: G.a_rate, b: G.b_rate, lo: sure / rows.length, hi: (sure + open) / rows.length, open };
  }

  const svg = $("gateLine");
  function draw() {
    rows.forEach((r, i) => {
      cells.o[i].className = r.o == null ? "u" + (unread === "drop" ? " drop" : "") : r.o ? "y" : "";
      cells.a[i].className = r.a ? "y" : "";
      cells.b[i].className = r.b ? "y" : "";
      const y = yourCall(r);
      cells.y[i].className = "you " + (y == null ? "q" : y ? "y" : "");
    });
    const R = rates();
    const X = (v) => 40 + v * 680, Y = 92;
    const mark = (v, label, up, color = "#141413", strike = false, lift = 0) => [
      lift ? s("line", { x1: X(v), x2: X(v), y1: Y - lift, y2: Y, stroke: color, "stroke-width": 1.5 }) : null,
      s("line", { x1: X(v), x2: X(v), y1: Y - (up ? 16 : 0), y2: Y + (up ? 0 : 16), stroke: color, "stroke-width": 1.5 }),
      s("circle", { cx: X(v), cy: Y, r: 5, fill: color, stroke: "#fff", "stroke-width": 1.5 }),
      s("text", { x: X(v), y: up ? Y - 32 - lift : Y + 30, "text-anchor": "middle", "font-size": 11, fill: color,
        "text-decoration": strike ? "line-through" : null, text: label }),
      s("text", { x: X(v), y: up ? Y - 20 - lift : Y + 43, "text-anchor": "middle", "font-size": 12.5, "font-weight": 600, fill: color,
        "text-decoration": strike ? "line-through" : null, text: pct(v) + "%" }),
    ];
    svg.replaceChildren(
      s("line", { x1: X(0), x2: X(1), y1: Y, y2: Y, stroke: "#D1CFC5", "stroke-width": 2 }),
      ...[0, 0.25, 0.5, 0.75, 1].map((v) => s("text", { x: X(v), y: 146, "text-anchor": "middle", "font-size": 10, fill: "#87867F", text: pct(v) + "%" })),
      s("rect", { x: X(R.lo), y: Y - 5, width: Math.max(0, X(R.hi) - X(R.lo)), height: 10, rx: 5, fill: "#D97757", opacity: 0.45 }),
      ...mark(R.first, "first reading", false),
      ...mark(G.published_rate, "published", true, "#B04A3F", true),
      ...mark(R.b, "B", true), ...mark(R.a, "A", false),
      ...(R.open === 0 ? mark(R.lo, "you", true, "#B85C3E", false, 30) : [
        s("text", { x: (X(R.lo) + X(R.hi)) / 2, y: Y - 50, "text-anchor": "middle", "font-size": 11.5, "font-weight": 600, fill: "#B85C3E", text: `you: ${pct(R.lo)} to ${pct(R.hi)}%` })]));
    $("youScore").textContent = R.open ? `${you.size} of ${G.disputed_n} answered` : `your reading: ${pct(R.lo)}%`;
    setRail("railReader", R.open ? `${pct(R.lo)}–${pct(R.hi)}%` : `you: ${pct(R.lo)}%`);
  }

  const box = $("youCards");
  const say = (v) => (v == null ? "not read" : v ? "asked" : "did not ask");
  for (const r of rows.filter(disputed)) {
    const others = el("div", { class: "others", hidden: true },
      `First reading: ${say(r.o)} · A: ${say(r.a)} · B: ${say(r.b)}`,
      r.doubt ? el("p", { text: "Reader A's own doubt: " + r.doubt }) : null);
    const btn = (label, v) => el("button", { type: "button", "aria-pressed": "false", text: label, onclick: (e) => {
      you.set(r.id, v);
      for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", b === e.currentTarget ? "true" : "false");
      others.hidden = false; draw();
    } });
    box.append(el("div", { class: "ycard" },
      el("small", { text: `${r.id} · ${r.title}` }),
      el("blockquote", { text: "“" + (r.quote_b && r.quote_b.length > r.excerpt.length && r.quote_b.includes(r.excerpt.slice(0, 40)) ? r.quote_b : r.excerpt) + "”" }),
      el("div", { class: "yn" }, btn("Asks for a check", 1), btn("Does not", 0)), others));
  }
  segment(document.querySelectorAll("[data-unread]"), (b) => { unread = b.dataset.unread; draw(); });
  draw();
}
