// Chain of custody. One results file; every module reads from it.
import { $, setRail } from "./util.js";
import { initReply } from "./reply.js";
import { initRate } from "./rate.js";
import { initText } from "./text.js";
import { initReader } from "./reader.js";
import { initField } from "./field.js";

function safely(name, fn) {
  try { fn(); } catch (err) { console.error(`[custody] ${name} failed`, err); }
}

function rail() {
  const items = [...document.querySelectorAll("#rail li")];
  const byId = new Map(items.map((li) => [li.querySelector("a").getAttribute("href").slice(1), li]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      for (const li of items) li.classList.remove("on");
      const li = byId.get(e.target.id);
      if (li) { li.classList.add("on", "seen"); }
    }
  }, { rootMargin: "-40% 0px -55% 0px" });
  for (const id of byId.keys()) { const sec = $(id); if (sec) io.observe(sec); }
}

function inputs(story) {
  const box = $("inputs");
  for (const i of story.inputs) {
    const row = document.createElement("div");
    row.append(i.path + " ");
    const h = document.createElement("span");
    h.textContent = i.sha256.slice(0, 16) + "…";
    h.title = i.sha256;
    row.append(h);
    box.append(row);
  }
}

async function start() {
  const story = await (await fetch("data/story.json")).json();
  window.__custody = { story };
  safely("rail", rail);
  safely("inputs", () => inputs(story));
  safely("reply", () => initReply(story));
  safely("rate", () => initRate(story));
  safely("text", () => initText(story));
  safely("reader", () => initReader(story));
  safely("field", () => initField(story));
  document.documentElement.dataset.ready = "1";
}

start().catch((err) => { console.error("[custody] could not start", err); setRail("railReply", ""); });
