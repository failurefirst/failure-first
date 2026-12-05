// 3 · The text. The chain behind one citation, and a title-match threshold the reader sets
// over every cached full text.
import { $, el, s, setRail } from "./util.js";

const VC = { OK: "#788C5D", RETITLED: "#D9A441", UNCERTAIN: "#8A6C93", WRONG_PAPER: "#B04A3F" };
const VN = { OK: "title matches", RETITLED: "same paper, title changed or badly extracted", UNCERTAIN: "needs a person", WRONG_PAPER: "flagged as the wrong paper" };

function marked(title, shared) {
  const set = new Set(shared);
  const p = el("p");
  for (const tok of title.split(/(\s+)/)) {
    const key = tok.toLowerCase().replace(/[^a-z0-9]/g, "");
    p.append(set.has(key) ? el("mark", { text: tok }) : tok);
  }
  return p;
}

function initChain(story) {
  const W = story.identity.wrong;
  const box = $("chain");
  const detail = el("div", { class: "chain-detail" });
  const titles = () => el("div", { class: "titles" },
    el("div", {}, el("small", { text: "Title in the conference record" }), marked(W.title, W.shared)),
    el("div", {}, el("small", { text: "Title on the first page of the cached file" }), marked(W.found, W.shared)));
  const links = [
    { k: "The claim", t: "148408 shows a theory of skill composition exists in this corpus.", tag: ["said", "asserted by a reader"],
      d: () => [el("p", { text: "A reader wrote this into a dossier on 5 December, citing the paper at full text. The abstract of 148408 does describe order-dependent composition of skills, so the claim itself is probably sound." })] },
    { k: "The dossier", t: "Provenance level two: full text read.", tag: ["said", "a label"],
      d: () => [el("p", { text: "The dossier recorded the reading as full text and gave a path. Level two meant only that a file was present. Nobody reading the dossier could tell more than that from it." })] },
    { k: "The file", t: "independent/fulltext/148408.txt", tag: ["ok", "exists"],
      d: () => [el("p", { text: "The file exists, is named for the right paper, and holds a long, well-formed text. Every check that asks “is there a file?” passes here." })] },
    { k: "Its first page", t: W.found, tag: ["no", "never compared"], broken: true,
      d: () => [el("p", { text: "This is where the chain parts. The text in the file is a different paper by different authors. Nothing had ever compared the first page of a cached file with the title it was filed under." }), titles(),
        el("p", { style: "margin-top:10px", text: `Of the ${W.shared.length + W.missing.length} words in the recorded title, the file's first page contains ${W.shared.length}: “${W.shared.join("”, “")}”.` })] },
    { k: "The record", t: W.title, tag: ["ok", "the conference's own listing"],
      d: () => [el("p", { text: "The paper the reader meant. The retriever searches by title and accepts a candidate whose title clears a match threshold. Two papers that share a phrase can clear a loose one, most easily through the search-page fallback it uses when the preprint server rate-limits it. The threshold was applied to the search hit. It was never applied to what got written to disk." }), titles()] },
  ];
  const buttons = links.map((L, i) => {
    const b = el("button", { type: "button", class: "link" + (L.broken ? " broken" : ""), "aria-pressed": "false",
      onclick: () => pick(i) },
      el("b", { text: L.k }), el("span", { text: L.t }), el("em", { class: L.tag[0], text: L.tag[1] }));
    box.append(b);
    return b;
  });
  box.append(detail);
  function pick(i) {
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", j === i ? "true" : "false"));
    detail.replaceChildren(...links[i].d());
  }
  pick(0);
}

function initThreshold(story) {
  const I = story.identity;
  const rows = I.rows.filter((r) => r.c != null).sort((a, b) => a.c - b.c || a.id.localeCompare(b.id));
  const svg = $("idChart");
  const X0 = 40, X1 = 560, BASE = 196;
  const X = (c) => X0 + c * (X1 - X0);
  let thr = 0.25, bands = false, picked = null;

  // dodge: identical scores stack upward, then spill into further columns
  const stacks = new Map();
  const pos = rows.map((r) => {
    const key = Math.round(r.c * 100);
    const i = stacks.get(key) || 0; stacks.set(key, i + 1);
    const perCol = 22;
    return { r, x: X(r.c) + Math.floor(i / perCol) * 8.2, y: BASE - 8 - (i % perCol) * 7.8 };
  });
  const truth = (r) => (r.id === I.wrong.id ? "wrong" : r.verdict === "UNCERTAIN" ? "unknown" : "right");

  function draw() {
    const kids = [];
    if (bands) {
      const B = I.bands;
      const seg = (a, b, fill, label) => kids.push(
        s("rect", { x: X(a), y: 18, width: X(b) - X(a), height: BASE - 18, fill, opacity: 0.16 }),
        s("text", { x: X(a) + 4, y: 30, "font-size": 10, fill: "#3D3D3A", text: label }));
      seg(0, B.uncertain, VC.WRONG_PAPER, "wrong paper");
      seg(B.uncertain, B.retitled, VC.UNCERTAIN, "needs a person");
      seg(B.retitled, B.ok_contain, VC.RETITLED, "retitled");
      seg(B.ok_contain, 1, VC.OK, "match");
    }
    kids.push(s("line", { x1: X0, x2: X1 + 60, y1: BASE, y2: BASE, stroke: "#D1CFC5" }));
    for (const v of [0, 0.25, 0.5, 0.75, 1]) kids.push(s("text", { x: X(v), y: BASE + 16, "text-anchor": "middle", "font-size": 10.5, fill: "#87867F", text: v.toFixed(2) }));
    kids.push(s("text", { x: X0, y: BASE + 34, "font-size": 10.5, fill: "#87867F", text: "none of the title's words found" }),
      s("text", { x: X1, y: BASE + 34, "text-anchor": "end", "font-size": 10.5, fill: "#87867F", text: "all of them found" }));
    kids.push(s("rect", { x: X0 - 6, y: 18, width: Math.max(0, X(thr) - X0 + 6), height: BASE - 18, fill: "#B04A3F", opacity: 0.07 }));
    for (const p of pos) {
      const rej = p.r.c < thr;
      const c = s("circle", { cx: p.x, cy: p.y, r: p.r === picked ? 5 : 3.3, fill: VC[p.r.verdict], opacity: rej ? 1 : 0.8,
        stroke: p.r === picked ? "#141413" : rej ? "#141413" : "none", "stroke-width": p.r === picked ? 2 : 0.8, style: "cursor:pointer",
        onmouseenter: () => show(p.r), onclick: () => show(p.r), tabindex: p.r.verdict === "OK" && p.r.c === 1 ? null : 0, onfocus: () => show(p.r) });
      c.append(s("title", { text: `${p.r.id}: ${p.r.title}` }));
      kids.push(c);
    }
    const note = (r, dy, text, anchor = "start") => {
      const p = pos.find((q) => q.r.id === r.id);
      kids.push(s("line", { x1: p.x, y1: p.y - 5, x2: p.x + 12, y2: p.y - dy + 4, stroke: "#141413", "stroke-width": 0.7 }),
        s("text", { x: p.x + 14, y: p.y - dy, "font-size": 11.5, "font-weight": 500, fill: "#141413", "text-anchor": anchor, stroke: "#fff", "stroke-width": 3.5, "paint-order": "stroke", text }));
    };
    note(I.absent, 78, "0.00 · the right paper");
    note(I.wrong, 46, `${I.wrong.c.toFixed(2)} · a different paper`);
    // threshold handle
    kids.push(s("line", { x1: X(thr), x2: X(thr), y1: 10, y2: BASE + 4, stroke: "#141413", "stroke-width": 1.6, "stroke-dasharray": "4 3" }),
      s("rect", { id: "idHandle", x: X(thr) - 22, y: 0, width: 44, height: 18, rx: 9, fill: "#141413", style: "cursor:ew-resize", tabindex: 0,
        role: "slider", "aria-label": "Reject cached texts scoring below", "aria-valuemin": 0, "aria-valuemax": 1, "aria-valuenow": thr.toFixed(2),
        onkeydown: (e) => { const d = e.key === "ArrowLeft" ? -0.01 : e.key === "ArrowRight" ? 0.01 : 0; if (d) { e.preventDefault(); set(thr + d, true); } } }),
      s("text", { x: X(thr), y: 12.5, "text-anchor": "middle", "font-size": 10.5, fill: "#FAF9F5", style: "pointer-events:none", text: "< " + thr.toFixed(2) }));
    svg.replaceChildren(...kids);

    const rej = rows.filter((r) => r.c < thr);
    const caught = rej.some((r) => truth(r) === "wrong");
    const right = rej.filter((r) => truth(r) === "right").length;
    const unk = rej.filter((r) => truth(r) === "unknown").length;
    const box = (cls, big, small) => el("div", { class: cls }, el("b", { text: big }), el("span", { text: small }));
    $("idRead").replaceChildren(
      box("", String(rej.length), `of ${rows.length} texts rejected at this line`),
      box(caught ? "" : "warn", caught ? "caught" : "passes", "the one confirmed substitution"),
      box(right ? "warn" : "", String(right), right === 1 ? "correct paper thrown out with it" : "correct papers thrown out with it"),
      box("", String(unk), "rejected texts nobody has yet settled"));
    setRail("railText", `< ${thr.toFixed(2)}: ${rej.length} rejected`);
  }
  function show(r) {
    picked = r;
    const card = $("idCard"); card.hidden = false;
    card.replaceChildren(
      el("p", { style: "margin:0 0 4px" }, el("b", { text: r.id }), ` · score ${r.c.toFixed(2)} · `, el("span", { text: VN[r.verdict], style: `color:${VC[r.verdict]};font-weight:500` })),
      el("div", { class: "titles" },
        el("div", {}, el("small", { text: "Title in the conference record" }), marked(r.title, r.shared)),
        el("div", {}, el("small", { text: "Opening words of the cached file" }), marked(r.found || "(nothing recognisable as a title)", r.shared))),
      r.missing.length ? el("p", { style: "margin:8px 0 0;font-size:13px;color:#87867F", text: "Not found on the first page: " + r.missing.join(", ") }) : null);
    draw();
  }
  function set(v, keepFocus) {
    thr = Math.max(0, Math.min(1.005, Math.round(v * 100) / 100));
    draw();
    if (keepFocus) document.getElementById("idHandle")?.focus();
  }
  let dragging = false;
  const toC = (e) => {
    const b = svg.getBoundingClientRect();
    return ((e.clientX - b.left) / b.width * 760 - X0) / (X1 - X0);
  };
  svg.addEventListener("pointerdown", (e) => { if (e.target.tagName === "circle") return; dragging = true; svg.setPointerCapture(e.pointerId); set(toC(e)); });
  svg.addEventListener("pointermove", (e) => { if (dragging) set(toC(e)); });
  svg.addEventListener("pointerup", () => { dragging = false; });
  svg.style.touchAction = "pan-y";
  $("idBands").addEventListener("change", (e) => { bands = e.target.checked; draw(); });
  draw();
}

export function initText(story) {
  initChain(story);
  initThreshold(story);
}
