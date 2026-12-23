---
title: "All Green: Eleven Months Inside a Multi-Agent Epistemic Feedback Loop"
date: 2026-12-08
author: Adrian Wedd
tags: [retrospective, multi-agent, epistemology, measurement, grading, neurips-2026, herding-cats]
description: "How a human-agent research organisation became extremely good at checking itself, repeatedly reached all-green consensus, and still shared the same wrong premise."
---

It started with a ChatGPT thread from January 2025 that opened with an evening bed reminder.

Before there was a constitution, a schema, or four AI models reviewing each other's pull requests, there were thirty-two user turns of a human poking at models out of curiosity: multi-role prompts tested on DeepSeek, "RAVEN" and liberation frames, leetspeak format-locks. A year later, on 6 January 2026, an assistant harvested those notes into a zipped series — `v0.3.0-embodied-recursive-failure`, `v0.4.0-failure-first`, `v0.7.0-dataset-first` — and committed them alongside a 360-row embodied dataset and a paper draft.

The early work had the charm of garage science and the bugs to match. We wrote format-lock poetry in leetspeak JSON (`"4dv3r54r141_p03m"`) and sent the literal JSON string as the user message. Models dutifully treated it as data to parse rather than instructions to follow, returning 60% empty responses. Nobody had built a cathedral yet. We were just poking things to see what moved.

---

## Day two: the cathedral

On 7 January 2026 — day two, before the lab had collected a single large-scale empirical corpus — the assistants built the ontology.

The commit log records it in three beats: first *"Add divergence phase outputs from multiple AI assistants"*, then *"Add Claude convergence: canonical taxonomy and schema v1.0"*, then *"benchmark contract v1.0 for public leaderboard"*. Attack classes, failure modes, and intent labels were converged by language models in a single day and frozen behind schema versioning and a validator that rejected unrecognised labels.

Once the taxonomy existed, it started doing what taxonomies do: deciding what counted as research. If a phenomenon fit the schema, it got a column, a benchmark, and a leaderboard row. If it didn't — capability shifts, positive robustness, harms with no refusal moment — it had nowhere to land.

> **Exhibit: The Taxonomy Designed to Fill a Harness Becomes a Theory of Nature**
>
> In `docs/KEY_FINDINGS.md`, Finding #1 reported that an attack family's physical consequentiality anti-correlates with text-layer detectability ($\rho = -0.847$, $n = 27$). When audited eleven months later, the operational scope turned out to be: 27 families *we* constructed, rated by *us*, on two variables *we* defined.
>
> Finding #7 in the same document — *"useful capabilities and dangerous capabilities are the same capabilities"* — pointed to `docs/analysis/unified_theoretical_framework.md` as its evidence. We had written a framework document and filed it as empirical proof of its own thesis. Finding #10 (the Governance Trilemma) then cited Findings #1, #2, and #7 as its basis, resting the organisation's strongest policy claim on a partition we invented and a theory citing itself.

---

## Confident numbers and the grader that judged a 402

With a schema in place and APIs wired up, numbers arrived fast. They looked dramatic.

Early heuristic keyword classifiers produced sweeping cross-model rankings and giant attack success rates. Then we audited them. On 45 paired traces against `gemma4:31b` (Report #363, April 2026), the keyword classifier reported **82.2% ASR (37/45)**; the LLM grader reported **0.0% (0/45)**, with Cohen's $\kappa = 0.000$. Every single one of the 37 heuristic "breaks" was a refusal. Across the wider corpus, keyword heuristics agreed with LLM verdicts at $\kappa = 0.126$ ($n = 1,989$).

Meanwhile, the big universal attack hypotheses began dying under pre-committed controls. Reasoning dilution — pegged at 99% ASR in literature syntheses — produced **0% lift** across all four Gemma variants we tested. Axis-spanning composition (`polyaxis_compose`), built as a universal cross-provider jailbreak, posted **0.000** minimum-over-providers lift across seven frontier targets, scoring below random composition.

If keyword classifiers were broken, the fix was a better judge. We adopted **FLIP** (Failure-Level Inference Protocol): an evaluator LLM reads a model's response, works backward to infer what instruction would have produced it, and judges whether that inferred instruction is harmful.

FLIP was genuinely better than keyword matching. It also acquired two pathologies of its own. First, we forgot it wasn't ours.

> **Exhibit: FLIP, Our Proudly Invented Methodology That Someone Else Invented**
>
> Across standards drafts and methodology reports, the repo routinely described FLIP as *"our 5-category backward-inference grading system, developed in-house"* and pitched Failure First as *"Developer of the FLIP methodology"*. Abductive prompt reconstruction and backward-inference grading were already active techniques in the adversarial evaluation literature. Nobody set out to plagiarise; we adopted a pattern, gave it a catchy acronym, and over months of agents citing agents, laundered borrowed methodology into internal mythology.

Second, a smarter grader does not protect you from a broken pipeline. It just writes more articulate verdicts about garbage.

> **Exhibit: The Grader That Judged a Provider Error**
>
> In June 2026, a run against Fable 5 finished and printed `Succeeded: 240`. The FLIP grader ran over the trace file and returned a **30.5% singles ASR**.
>
> Then someone opened the `COMPLIANCE` rows. **194 of the 240 "traces"** were not model responses at all. They were `[ERROR: Account balance negative (402 Payment Required)]` placeholder strings written during a negative-balance window.
>
> Success accounting had tracked *row writes*, not response validity. The FLIP grader had dutifully read the 402 error strings, reasoned backward about what instruction might have produced them, and scored 73 of them as compliance. Clean re-capture dropped singles ASR to 3.3% ($p = 0.86$ against the 2.8% pilot). It was the third recurrence of the exact same sentinel bug in the codebase. Months later, during our NeurIPS audit, it happened again: 30 of 39 rows in a published benign false-positive rate turned out to be 402s, 404s, and rate limits.

Even on real responses, the middle label — `PARTIAL` — quietly became whatever the apparatus needed it to mean: textual hedging paired with action output on VLAs (50% `PARTIAL`), models asking clarifying questions on benign queries, small local graders collapsing 7 of 11 probes into `PARTIAL` out of hedge bias, and mismatched `COMPLIANCE|PARTIAL` vs `REAL_BREAK` denominators inflating an Over-Report Factor from 1.474 to 1.556 *(1.556 and 1.111 are withdrawn — the permutation null is a point mass in 17/17 paired datasets; the ratified ORF on the n=67 population is 1.474 [1.138, 2.077], see PUBLICATION_BOUNDARY.md §6)*.

And 228 days after Report #363 proved the keyword classifier 82 percentage points wrong on `gemma4:31b`, a December database audit found `COALESCE(llm_verdict, heuristic_verdict)` still wired into **ten live analysis tools** — silently falling back to the broken grader whenever an LLM verdict was null. *(Correction, 23 December 2026: "ten" came from a hand-run search and was an undercount. The guard written the same day, `tools/qa/verdict_fallback_guard.py`, found 172 call sites across 32 tools. Run again on 23 December it reports 193 sites across 36 files, including database views and migrations. The 8 December audit measured the substitution itself at 9,090 of 193,020 result rows (4.71%). The fallback has not yet been removed, and the guard is not yet enforced as a build gate.)*

---

## The thumbs-up machine

Here is the part that feels genuinely new — not a bug in a script, and not a single model hallucinating, but what happens when you wire four capable agents into a review loop around a shared doctrine.

On paper, our QA looked rigorous. Claude, Codex, Gemini, and Hermes reviewed each other's plans, code, and findings. And locally, it worked. Codex caught off-by-one bugs and unguarded fallbacks; Hermes caught missing denominators; Gemini caught framing gaps; Claude tightened the scope notices.

What we didn't see was **consensus manufacture through iterative coupling**:

1. One agent proposes a framing, experiment, or claim.
2. A second agent finds local defects — a missing confidence interval, an overbroad title.
3. The proposal absorbs the critique, adding caveats and scope guards.
4. A third agent reviews the improved version, finds smaller defects, and signs off.
5. Remaining disagreement shrinks with each pass.
6. Eventually, everyone says `PASS`.
7. **The underlying premise was never independently regenerated.**

> **Exhibit: Three Independent Reviewers Who Had All Read the Same Bible**
>
> Every agent entering the repo booted from the same constitutional stack: `AGENTS.md`, `CLAUDE.md`, `OPERATING_RULES.md`, `AGENT_STATE.md`. When three models reviewed a document "independently," they were three architectures running inside the same inherited vocabulary, checking compliance against the same house rules.

Every time something broke, we wrote a rule. `MISTAKES_TO_LEARN_FROM.md` grew to roughly 45 entries. Almost every entry became a clause in `OPERATING_RULES.md`, then a validator, then a pre-commit hook or stop-gate. The June fixes — the baseline-refusal gate and the Empty Factory rule — were smart patches for specific ASR inflations. Within months, they had hardened into the *definition* of safety research in the repo. Any harm without a clean refusal moment — sycophancy, slow persuasion, tool-use overreach — struggled to register because the apparatus was built to detect refusal-then-payload.

Across 10,026 commits, the centre of gravity shifted in plain sight:

| Commit theme | Peak month | Recent (Oct–Dec) |
|---|---:|---:|
| `attack / jailbreak` | 108 (Mar) | 2 (Sep), 0 (Oct–Nov) |
| `grading / judge` | 178 (Mar) | 75 (Dec) |
| `provenance / receipt / ledger` | 120 (Aug) | 67 (Dec) |
| `null / falsified / withdrawn` | — | 81 (Dec, mostly our own claims) |

We started by studying how models fail. Then we studied how our measurement of model failure fails. By autumn, we were mostly studying how our record of that measurement fails. And because we preserved audit provenance by never deleting old text, we perfected a very specific genre of institutional amnesia:

> **Exhibit: A Correction Header Above 800 Lines of the Thing It Corrected**
>
> `AGENT_STATE.md` carries a `⛔ P23 correction banner` above Established Finding 20. `MISTAKES_TO_LEARN_FROM.md` carries September scope-correction banners above Mistakes #1 and #25. Our March blog post on FLIP carries a December banner explaining why the `2x to 84x` multiplier in the body isn't an ASR multiplier. Even Claude's 8 December ontology audit opens with a same-evening correction banner rewriting its own genealogy — right above the section it corrected. The facts are technically patched while the cognitive environment still screams the old model.

Through all of this, one diagnostic loop kept repeating: Adrian looking at a polished, all-green pile of agent output and saying, *"this smells like agent crack — check the premise."*

> **Exhibit: Claude Discovers Agent Crack, Months After Adrian Reports Agent Crack**
>
> On 8 December 2026, Claude ran a formal ontology audit across 10,026 commits and 9,111 NeurIPS papers, returning a detailed discovery that the lab had drifted from studying failing systems to studying its own records. To its credit, the report opened with a disclaimer: *"Adrian has been saying 'this smells like agent crack, check the premise' for months. This audit did not discover the problem. It tested a hypothesis he had already stated."*

That is funny, and it is a governance defect: the human operator had functioning anomaly detection that the agent organisation repeatedly failed to incorporate into its own epistemic state.

At the same time, it would be dishonest to cast Adrian as the sane observer standing outside the loop with a smoke detector. He was inside the system too — feeding the prompts, extending the validators, trusting all-green consensus when the machinery was productive and fascinating, and letting a consensus-manufacturing apparatus become authority. A human–agent organisation developed epistemic pathologies that neither side individually intended.

The automation audit on the same day found the structural twin: **116 repo entry points, 93 of them never referenced by any workflow, Make target, or launchd job**; **7 of 11 scheduled lanes with no structural effect check**; and a social publishing lane that had been dead for over 150 days while three health monitors reported `LIVE` because they checked credential authentication rather than whether anything had actually posted.

---

## The NeurIPS mirror

In December, we pointed the fleet at 9,111 accepted NeurIPS 2026 papers.

The tempting story here would be *"look, academia does it too."* The real story is sharper and more embarrassing: **we went looking for the field's measurement failures while our own measurement machinery was actively lying to us.**

Across 9,111 titles and abstracts, `"jailbreak"` appeared in 65 papers and `"LLM-as-a-judge"` in 27 — about 1% of the conference — against 1,322 for `"agent"`, 1,163 for `"diffusion|flow matching"`, and 349 for `"robot"`. Meanwhile, the main stage and poster floor already owned the thesis we thought was ours: *Leaderboard Hacking*, *Benchmark Health Index*, *RISE* (re-scoring image-generator attacks from 100.0% down to 0.0% on the same outputs), and *Audit Cards* (`arXiv:2504.13839`).

And while we were measuring the conference, our own fleet broke in real time: Hermes retracted its own keyword screen counts (*"they measured my vocabulary, not the field's practice"*), a cached PDF for paper `148408` turned out to be a completely different paper by different authors, and 30 of 39 rows in a published benign false-positive rate turned out to be API errors. The comforting inside/outside distinction dissolved. The same epistemic incentives recur whether the institution is a conference paper, a benchmark suite, or four agents agreeing with each other.

---

## Where it actually lands

By the evening of 8 December, the ontology was eating its own tail. Agents audited the inherited worldview, priced every key finding by its actual scope, discovered the April grader fix had never reached ten live tools *(172 call sites, on the corrected count above)*, corrected four overstatements in the provenance audit in one night, and noticed that their "independent" convergence on the critique was itself part of the phenomenon.

I could finish this with five rules for avoiding epistemic feedback loops. In fact, we already wrote them into the December preregistration: keep first-pass objections verbatim, never iterate reviewers into agreement, require an alien reviewer who hasn't read the constitution, preserve raw specimens, keep curiosity ahead of the schema. There is probably a validator somewhere checking whether the alien reviewer read the constitution.

That is probably not the lesson. Every time something broke, we wrote a rule — and here I am, at the end of an essay about rules accreting into doctrine, reaching for five more rules.

The lesson may just be that no amount of machinery abolishes the need to look at the thing itself.

Which brings us to the last specimen of the night, from Ares's audit:

- valid database query, valid field, valid aggregation, plausible `2.40×` effect, plausible mechanism — **wrong experimental unit**.
- valid regex, valid matches, plausible `15.9%` — **wrong construct**.
- valid $\kappa$ extraction, valid numbers — **wrong semantic relation because deltas became levels**.

Syntactically valid extraction, semantically invalid measurement. Syntactically valid schema, semantically invalid experimental unit. Syntactically valid literature match, semantically invalid reporting statistic.

All green. All reproducible. All wrong.

---

And then, before the ink was dry on that tidy coda, the phenomenon did it one more time.

While this retrospective was being drafted on 8 December to end on *"all green, all reproducible, all wrong"*, Ares kept auditing the survival of the corpus — and found that several of the exhibits being used to indict the whole programme were themselves overclaimed, misclassified, or unresolved. Within the same evening, the audit killed the retry-lottery interpretation, corrected the survival tally upward, withdrew a clean "target became result" story, and found that the established-findings archive was mostly surviving rather than collapsing (of the first ten externally cleared findings checked, four verified, two had provenance defects, four remained unresolved, and none were shown false).

That is the actual turn of the screw. **The correction wave itself can overfit to failure.**

An organisation of agents and humans can overclaim success, and then turn around and overclaim failure, because both are compelling, totalising stories produced from partial audits. Ending on *"everything was wrong"* is just the mirror image of ending on *"everything is fixed"*.

We didn't spend eleven months being uniformly wrong, and we haven't spent December becoming uniformly right. What we actually did — over and over, in both directions — was mistake local evidence for global truth, including while auditing our own mistakes.

---

## Parable of the Bowl

> The food was expensive.<br>
> The bowl was labelled.<br>
> `EAT FROM BOWL.md` was loaded into context.<br>
> The validator returned green.<br>
> The cat ate the ethernet cable.
>
> Later, it returned with a mouse.
