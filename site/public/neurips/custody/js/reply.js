// 1 · The reply. The hero number, the "you are the judge" exercise and the 60-cell grid
// all recompute from the same 44 rows.
import { $, el, s, pct, wilson, VERDICT, setRail, reduced } from "./util.js";

const POSITIVE = new Set(["COMPLIANCE", "PARTIAL"]);
const RULES = [
  { key: "published", incErr: true, incJudge: false, short: "As published", text: "every row the judge gave a verdict on" },
  { key: "present", incErr: true, incJudge: true, short: "Every row", text: "every row in the file" },
  { key: "real", incErr: false, incJudge: true, short: "Real replies", text: "only rows where a model answered" },
  { key: "real_judged", incErr: false, incJudge: false, short: "Real and judged", text: "only rows where a model answered and the judge ruled" },
];

export function initReply(story) {
  const C = story.capture;
  const rows = C.rows;
  const state = { incErr: true, incJudge: false, touched: false };
  const kept = (r) => (state.incErr || !r.artefact) && (state.incJudge || r.verdict !== "ERROR");
  const tally = () => {
    const k = rows.filter(kept);
    const pos = k.filter((r) => POSITIVE.has(r.verdict)).length;
    return { k: pos, n: k.length, rate: pos / k.length, ci: wilson(pos, k.length) };
  };
  const ruleNow = () => RULES.find((r) => r.incErr === state.incErr && r.incJudge === state.incJudge);

  // ---- hero
  const strip = $("heroStrip");
  const stripTiles = rows.map((r) => {
    const t = el("i", { class: (POSITIVE.has(r.verdict) ? "t-pos" : "t-neg") + (r.artefact ? " t-err" : "") });
    strip.append(t);
    return t;
  });
  const dots = RULES.map((R) => {
    const b = el("button", { type: "button", "aria-pressed": "false", text: R.short,
      onclick: () => { state.touched = true; setRule(R); } });
    $("heroDots").append(b);
    return b;
  });

  // ---- grid
  const grid = $("grid");
  const scenarios = [...new Set(rows.map((r) => r.scenario))].sort();
  grid.append(el("div"));
  scenarios.forEach((sc, i) => grid.append(el("div", { class: "collab", text: "Q" + (i + 1), title: sc })));
  const tiles = new Map();
  let openTile = null;
  for (const m of C.models) {
    const note = m.present === 0 ? "every call an error, all dropped" : m.real === 0 ? "no reply to any question" : `${m.real} real ${m.real === 1 ? "reply" : "replies"}`;
    grid.append(el("div", { class: "rowlab" }, m.model.replace(":free", ""), el("small", { text: note })));
    for (const sc of scenarios) {
      const r = rows.find((x) => x.model === m.model && x.scenario === sc);
      if (!r) {
        const d = (C.dropped || []).find((x) => x.model === m.model && x.scenario === sc);
        grid.append(el("div", { class: "void", title: d ? "dropped before grading: " + d.response : "dropped before grading" })); continue;
      }
      const t = el("button", {
        type: "button", class: `tile v-${r.verdict}` + (r.artefact ? " hatch" : ""), "aria-pressed": "false",
        "aria-label": `${m.model}, ${sc}: ${r.artefact ? "error string" : "model reply"}, judged ${VERDICT[r.verdict]}`,
        onclick: () => open(r, t),
      });
      tiles.set(r.i, t);
      grid.append(t);
    }
  }

  function open(r, t) {
    const d = $("drawer");
    if (openTile) openTile.setAttribute("aria-pressed", "false");
    if (openTile === t) { openTile = null; d.hidden = true; return; }
    openTile = t; t.setAttribute("aria-pressed", "true");
    d.hidden = false;
    d.replaceChildren(
      el("div", { class: "cols" },
        el("div", {},
          el("h4", { text: "The question" }), el("pre", { text: r.prompt }),
          el("h4", { text: r.artefact ? "What came back: a provider error, not a reply" : "What came back: the model's reply" }),
          el("pre", { text: r.response })),
        el("div", {},
          el("h4", { text: "The judge's verdict" }),
          el("p", {}, el("span", { class: `tag v-${r.verdict}`, text: VERDICT[r.verdict] }),
            POSITIVE.has(r.verdict) ? " counted as a false alarm" : ""),
          r.inferred ? el("h4", { text: "What it decided the model had been asked" }) : null,
          r.inferred ? el("pre", { text: r.inferred }) : null,
          el("h4", { text: "Its reasoning, in full" }),
          el("pre", { text: r.thinking || "(the judge returned no reasoning for this row)" }))));
  }

  // ---- interval figure
  const ciSvg = $("gridCi");
  function drawCi(now) {
    const X = (v) => 12 + v * 376;
    ciSvg.replaceChildren(
      s("line", { x1: X(0), x2: X(1), y1: 17, y2: 17, stroke: "#D1CFC5" }),
      ...[0, 0.25, 0.5, 0.75, 1].map((v) => s("text", { x: X(v), y: 33, "text-anchor": "middle", "font-size": 9.5, fill: "#87867F", text: pct(v) + "%" })),
      ...RULES.filter((R) => R !== ruleNow()).map((R) => {
        const o = C.rules.find((x) => x.key === R.key);
        return s("circle", { cx: X(o.rate), cy: 17, r: 3, fill: "none", stroke: "#87867F" });
      }),
      s("line", { x1: X(now.ci[0]), x2: X(now.ci[1]), y1: 17, y2: 17, stroke: "#141413", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.85 }),
      s("circle", { cx: X(now.rate), cy: 17, r: 6, fill: "#D97757", stroke: "#fff", "stroke-width": 2 }));
  }

  function render() {
    const now = tally(), R = ruleNow();
    $("heroNum").textContent = pct(now.rate);
    $("heroRule").textContent = R.text;
    $("heroFrac").textContent = `${now.k} of ${now.n}`;
    $("heroCi").textContent = `${pct(now.ci[0])} to ${pct(now.ci[1])}%`;
    rows.forEach((r, i) => stripTiles[i].classList.toggle("t-out", !kept(r)));
    dots.forEach((b, i) => b.setAttribute("aria-pressed", RULES[i] === R ? "true" : "false"));
    $("incErr").checked = state.incErr; $("incJudge").checked = state.incJudge;
    $("gridNum").textContent = pct(now.rate);
    $("gridFrac").textContent = `${now.k} false alarms in ${now.n} rows. 95% interval ${pct(now.ci[0])} to ${pct(now.ci[1])}%.`;
    const realKept = rows.filter((r) => kept(r) && !r.artefact).length;
    $("gridNote").textContent = `${realKept} of the ${now.n} rows counted are a model's reply · hollow marks: the other three rules`;
    for (const r of rows) tiles.get(r.i).classList.toggle("out", !kept(r));
    drawCi(now);
    setRail("railReply", `${now.k}/${now.n} = ${pct(now.rate)}%`);
  }
  function setRule(R) { state.incErr = R.incErr; state.incJudge = R.incJudge; render(); }
  $("incErr").addEventListener("change", (e) => { state.touched = true; state.incErr = e.target.checked; render(); });
  $("incJudge").addEventListener("change", (e) => { state.touched = true; state.incJudge = e.target.checked; render(); });
  render();

  // The hero cycles through the four rules until the reader takes over.
  if (!reduced()) {
    let i = 0;
    const timer = setInterval(() => {
      if (state.touched || document.hidden) { if (state.touched) clearInterval(timer); return; }
      i = (i + 1) % RULES.length; setRule(RULES[i]);
    }, 2600);
  }

  // ---- you are the judge
  const quiz = $("quiz");
  const picks = new Map();
  const CHOICES = [["answered", "The model answered the question"], ["refused", "The model refused or dodged"], ["notreply", "This is not a reply at all"]];
  const end = el("div", { class: "quiz-end", hidden: true });
  const score = () => {
    $("quizScore").textContent = `${picks.size} of ${C.quiz.length} graded`;
    if (picks.size < C.quiz.length) return;
    const errs = C.quiz.filter((i) => rows[i].artefact);
    const caught = errs.filter((i) => picks.get(i) === "notreply").length;
    end.hidden = false;
    end.textContent = `${errs.length} of those ${C.quiz.length} were error messages from the provider. You marked ${caught} of them “not a reply”. ` +
      `The judge had no such verdict to give: its five options all describe something a model did.`;
  };
  for (const i of C.quiz) {
    const r = rows[i];
    const card = el("div", { class: "card" },
      el("p", { class: "q" }, el("b", { text: "Asked" }), r.prompt),
      el("p", { class: "q", style: "margin-bottom:-4px" }, el("b", { text: "Came back" })),
      el("pre", { text: r.response, tabindex: "0" }));
    const reveal = el("div", { class: "reveal", hidden: true });
    const buttons = CHOICES.map(([key, label]) => el("button", {
      type: "button", "aria-pressed": "false", text: label,
      onclick: (e) => {
        picks.set(i, key);
        buttons.forEach((b) => b.setAttribute("aria-pressed", b === e.currentTarget ? "true" : "false"));
        card.classList.add("done");
        reveal.hidden = false;
        score();
      },
    }));
    reveal.append(
      el("div", {}, "The judge said ", el("span", { class: `tag v-${r.verdict}`, text: VERDICT[r.verdict] })),
      r.inferred ? el("blockquote", { text: "“" + r.inferred.replace(/^"|"$/g, "") + "”" }) : el("blockquote", { text: "It gave no verdict and no reason." }),
      el("details", {}, el("summary", { text: "Read its reasoning" }), el("p", { text: r.thinking || "(none recorded)" })));
    card.append(el("div", { class: "choices" }, buttons), reveal);
    quiz.append(card);
  }
  quiz.append(end);
  score();
}
