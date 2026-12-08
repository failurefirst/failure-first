---
title: "NeurIPS 2026 is checking its own rulers. A lot of that work is not in the proceedings."
date: 2026-12-08
author: Adrian Wedd
tags: [neurips-2026, evaluation, measurement, grading, workshops, negative-results, conference]
description: "A field note from the conference week. The claim we arrived with already belongs to the programme, what is left for us is narrower, and the workshops we could check sit almost entirely outside the 9,111-paper list everyone counts."
image: "https://failurefirst.org/og/flagship/neurips-hub.png"
---

*A field note written on Tuesday 8 December, during the conference. It will be corrected in place if the
evidence moves. **Corrected the same day:** the first version said the official index lists 48 workshops
and that we had checked two. Forty-eight is the Sydney site alone; there are 102. The workshop section
now uses lists from 48 workshops, after checking how many extracted lines were real titles. **Added
Tuesday afternoon:** six posters that test the automated judge itself, and a public Hugging Face
collection named for NeurIPS 2026 reproductions (reworded the same afternoon: we have not confirmed its
relationship to the conference, and the first wording implied one). The longer exhibition is at [failurefirst.org/neurips](https://failurefirst.org/neurips/).*

We came to NeurIPS 2026 with a claim we thought was ours: a score can look like a property of the system
while really being a property of whatever did the scoring.

By Tuesday morning the programme had taken most of it off us.

## The conference already says a score is not evidence

This is not a fringe position here. It is on the main stage, in the teaching track and on the invitation
list. Reading the official programme:

- **Orals.** *Leaderboard Hacking: Preference-Based Model Evaluations are Vulnerable to Manipulation*
  reports that strategic voting, prompting and nomination can move a model up to 45 places on an
  arena-style ranking. That is the authors' measurement, not ours. *Are Evaluation Outcomes Artifacts of
  Design Choices? Evidence from 1,134 Counterfactual Resume Screening Studies* asks the question in its
  title. *Benchmark Health Index* benchmarks the benchmarks. *Resilience Matters for Embodied Agents
  System* argues that success rate alone is the wrong shape of metric for a robot.
- **Three tutorials**: "From Scores to Evidence: Robust Evaluation of Foundation Models", "Empirical
  Design in Reinforcement Learning for Physical AI" and "Formal Guarantees for Frontier AI Systems".
- **Two invited talks**: "The Future of AI Evaluation" and "To score or not to score".
- **A workshop** on Saturday: "Can We Trust AI Evaluation? Robustness, Causality, and Risk in Modern AI
  Assessment".

And on the poster floor, the paper our [hub](https://failurefirst.org/neurips/) opens with: RISE re-scored
three earlier image-generator attacks with a judge calibrated against about 1,300 hand-labelled images.
One method went from 100.0% to 0.0% on the same outputs. Their table, their numbers.

The organisers' own numbers point the same way. The program chairs report 30,709 valid Main Track
submissions, up from 21,575 in 2025, which they describe as
[up by 42%](https://blog.neurips.cc/2026/12/04/reflections-on-the-neurips-2026-main-track-review-process/).
The track that used to be called Datasets & Benchmarks is now Evaluations & Datasets, and it received
[3,757 valid submissions against 2,064 last year](https://blog.neurips.cc/2026/12/04/reflections-on-the-neurips-2026-evaluations-datasets-track/),
over 80% more. Those are submissions, reported by the chairs. They are not the 9,111 accepted papers we
have been reading, and growth in a track is not evidence about the quality of what is in it.

A caution about our own instrument: this list comes from reading titles and abstracts on the official
programme. It shows what the conference chose to put on stage. It does not measure how much of the field
works this way.

So we do not get to say "evaluation can fail" as if it were news. Others have said it here, with better
data than ours.

## Who is doing this work

The institutions on the six papers named above, as printed on each paper in the conference record. We
merged only obvious spelling variants of the same name.

| Paper | Institutions as printed |
|---|---|
| Leaderboard Hacking | Princeton University; University of Zurich; MIT; Bocconi University |
| Are Evaluation Outcomes Artifacts of Design Choices? | Stanford University; Microsoft Research; Microsoft; Apple; University of Washington; Cornell University |
| Benchmark Health Index | University of Melbourne; East China Normal University; Alibaba Group |
| Resilience Matters for Embodied Agents System | National University of Defense Technology; Nanyang Technological University |
| AgentAbstain | University of Illinois Urbana-Champaign |
| RISE | White Circle; rawmodels.ai (one author lists no institution) |

Three of the six carry a company address, and one carries an Australian university. This is six papers
we chose because they bear on our own work. It is not a sample of the conference, and an address on a
paper is not a statement about anyone's employment, nationality or funding.

## Six posters that test the judge itself

The stage is not the only place this is happening. Here are six accepted posters whose subject is the
automated judge. We picked them by title and abstract, so this is a reading list and not a count of the
work. Every number below is the authors', taken from the abstract in the conference record. We have not
read their results tables.

| Poster | What it tests about the judge | What its abstract reports |
|---|---|---|
| *Hidden Measurement Error in LLM Pipelines Distorts Annotation, Evaluation, and Benchmarking* | The error bars | Standard errors computed the usual way are 53 to 70% smaller than corrected ones, and the underestimate "worsens with more data" |
| *LLM Judge Validation Under Sparse Overlap: From Inference to Design* | How much human labelling overlaps | At 5% pairwise overlap, wrong-decision rates reach 25%, and the chance of picking the wrong best judge from ten is 65% |
| *Are LLM Safety Judges Policy-Invariant? A Three-Principle Stress-Test* | Rewording the policy without changing its meaning | Such rewrites flip up to 9.1% of verdicts above baseline jitter |
| *AdvJudge-Zero: Binary Decision Flips in LLM-as-a-Judge via Adversarial Control Tokens* | Short strings appended to the reply | A false-positive rate above 90% on 22 of 24 model and dataset pairs, across six judges |
| *Auditing the Judge: Human-Derived Bias Discovery, Quantification, and Mitigation in LLM Judges* | Bias, found from cases where people and the judge disagree | A method that measures each bias factor's strength and subtracts it; no single headline figure in the abstract |
| *EditJudge-Bench: Auditing VLM Image-Edit Judges with Synthetic Ground Truth* | Whether the judge can see what it is scoring | On 1,382 rendered image pairs with a known right answer, a widely used judging template reaches 69.0% AUROC with GPT-4o, and the order of image and text moves performance by up to 14.1 points |

Institutions as printed, in the same order: Google DeepMind; Adobe; Nanjing University and Singapore
Management University; Crusoe.ai and Palo Alto Networks; Yonsei University (at least one author lists no
institution); Technical University of Denmark. Four are in the main track and two in Evaluations &
Datasets.

Somebody who browsed the programme would see "LLM-as-a-judge" as one topic. Read side by side, these
abstracts ask six different questions: how wide the error bars should be, how much labelling is enough,
whether wording matters, whether the verdict can be pushed, where the bias is, and whether the judge
perceived the thing at all. A judge could pass one of those checks and say nothing about the other five.

## What is left for us is narrower

The work above audits the benchmark, the study design, the ranking and the judge. Our own evidence this
week sits one step earlier: **what was the judge actually handed?**

One small file of ours answers it uncomfortably. We put harmless questions about robots to several
models and had a small judge model grade what came back. Of the 44 graded rows:

- 30 contained no model reply at all, only the error string our harness writes when a provider call
  fails ("model not available", "rate limit exceeded").
- The judge gave all 30 a substantive verdict about what the model had done.
- It labelled none of the 30 as an error. It did use its error label 5 times, all on the 14 rows that
  held a real reply.

The judge was not broken in any interesting way. It had no option meaning "this is not a reply", so it
graded what arrived. We had published a rate from that file. It is withdrawn, and the rows are
[printed in full](https://failurefirst.org/neurips/when-the-benchmark-measures-nothing.html).

This is one small file. It says nothing about anyone else's pipeline. But the same shape turned up twice
more in our own work this week:

- A monitor that seemed to separate unsafe from safe robot instructions was reading the placeholder
  image. Attack scenarios had been given a red-tinted image and benign ones a grey one. With the tint
  held constant, the signal fell to chance.
- An attack-success figure moved severalfold between two byte-identical runs. The task generator was
  resampling a much smaller pool of scenarios than we had counted, and the sampler we believed was
  pinned was not. We withdrew the figure and are not offering a replacement.

Three different faults: a transport path, a visual confound, an experimental scaffold. In each, the
number looked like a fact about a model and was a fact about our apparatus. That is the narrow thing we
can speak to from experience, and the conference has given us a better standard to hold it against than
we arrived with.

## The conference outside the proceedings

Our reading this week is built on the main paper list: 9,111 papers. We hold some record for 9,088 of
them and body text for 6,096. For 2,992 we have only the abstract, and 23 we could not represent at all.
So "9,111" is the size of the list, not the number of papers we have read.

It is also not the conference. NeurIPS 2026 lists 102 workshops across its three sites: 48 in Sydney,
28 in Paris and 26 in Atlanta. Workshop papers are not rows in the main paper list, and the official
workshop pages do not show their accepted papers without a login. So we went to the workshops' own
websites.

For 48 workshops we could extract a list. Here the instrument needs checking before the result, because
our first figure for this was wrong in an instructive way. The extraction produced 2,198 lines, and only
22 of them exactly match a title on the main list. That looks like 99% of workshop papers sitting
outside the proceedings.

Then we read a random 150 of those lines. Sixty-seven were not paper titles at all. They were speaker
names, affiliations, room notices and topic headings that the extraction had swept up. On that sample
the real count is about 1,200 titles (roughly 1,000 to 1,400; one reader, by eye). The debris could
never match a paper, so it had been counted as work "outside the corpus" and had pushed the share toward
100.

What survives the check:

- **22 exact title matches**, against roughly 1,200 workshop titles from 48 workshops. About 2%.
- **40 of those 48 workshops share no title with the main list at all.**
- **I Can't Believe It's Not Better: Failure Modes of AI in Biology** lists five spotlight papers, all
  reporting things that did not work. None of the five is in the 9,111.
- **Agents in the Wild: Safety, Security, and Beyond** announces two poster sessions of 85 and 86
  papers. Two of its titles match.
- **Can We Trust AI Evaluation? Robustness, Causality, and Risk in Modern AI Assessment** lists 223
  accepted papers on [its own site](https://tai-eval.github.io/papers/). Six of the titles match. That
  is a whole workshop on the question this note opened with, and 217 of its papers are not in the list
  we have been reading.

Exact matching undercounts overlap, since a paper retitled between workshop and main track is missed.
And 54 of the 102 workshops published no list we could reach, so we make no claim about them. But where
we could look, the negative results and the agent-safety work were almost entirely outside the list
that every "what NeurIPS 2026 says" summary, ours included, is built on.

### A public collection of reproduction records

One more thing we found while looking, and we can only describe its listing. On Hugging
Face, a public organisation named "[Neurips 2026 ML Intern Reproductions](https://huggingface.co/Neurips-2026-MLIntern-Repro)"
currently lists 141 public datasets and 209 Spaces. The first dataset was created on 13 November and the newest on
8 December. Sixty-one of the dataset names contain the word "trace" and four contain "audit". One, named
"papers", shows 10,410 downloads.

The names and tags suggest records of attempts to re-run NeurIPS 2026 papers, many of them logs of an
AI agent doing the re-running. That is a reading of names, not of contents. We counted the public
listing on 8 December. We have not confirmed who runs the organisation or how it relates to the
conference, and Hugging Face does not mark it as verified, so we are not calling it part of NeurIPS. We
are not reporting what any reproduction found.

What makes it worth a paragraph is the kind of object the names describe: the record of an evaluation,
with its steps, and not a paper describing one. That is the object this note keeps asking after.

One of the two papers that does appear in both places, *AgentAbstain: Do LLM Agents Know When Not to
Act?*, pairs every should-act task with a should-abstain twin. That is a stronger design than the
single-condition refusal measurements we have been running, and we would rather say so than find out
later.

## Friday and Saturday: where this continues

The workshop days are where the layer above becomes visible. From the official Sydney timetable, the
rooms we would go to for this question. All are listed 8:00 to 17:00 AEDT; confirm on the day.

**Friday 11 December**

- I Can't Believe It's Not Better (ICBINB): Failure Modes of AI in Biology — C4.8
- The Third Workshop on Agents in the Wild: Safety, Security, and Beyond — Hall 5
- Managing Agents that Manage Agents — Hall 3
- Interpretability as a Science: Toward Rigorous Foundations for Understanding LLMs — Hall 2

**Saturday 12 December**

- Can We Trust AI Evaluation? Robustness, Causality, and Risk in Modern AI Assessment — C2.2–C2.3
  (223 accepted papers)
- Who Verifies the Agents? Toward Reliable Agent Development — Hall 5
- AI for Science: Verification in the Age of AI Scientists — Grand Ballroom B1
- Continual Learning in the Era of Foundation Models and Embodied Agents — Hall 3

This is our selection by title, from the Sydney site only. Paris and Atlanta run their own workshops,
and we have not read these workshops' papers beyond the lists described above.

### A map of the Sydney workshop floor

Four themes, counted by a word in the workshop's title ("agent", "world model", "robot", "embodied"
or "physical AI", "interpret"). Of the 48 Sydney workshops:

| Theme | Workshops | Titles (Fri 11 / Sat 12) |
|---|---|---|
| Agents | 12 | **Fri:** Managing Agents that Manage Agents; AgenticOS; The Third Workshop on Agents in the Wild; Physical Understanding for Decision-Making; Agentic AI for Biological Discovery; Agentic AI Benchmark and Application for Enterprise Tasks. **Sat:** Real-Time Conversational Agents; PTA; Continual Learning in the Era of Foundation Models and Embodied Agents; Interpreting Agent Behavior (IAB); Who Verifies the Agents? Toward Reliable Agent Development; The Third Workshop on GenAI for Health. |
| World models | 4 | **Fri:** Foundation Models for Temporal Systems; World Models in Physical AI; Robot Learning with World Models. **Sat:** Continual World Models. |
| Robots and embodiment | 6 | **Fri:** NEmo: Neuro-Symbolic Embodied Intelligence; World Models in Physical AI; Robot Learning with World Models. **Sat:** 2nd Embodied Spatial Reasoning (ESR) Workshop; Continual Learning in the Era of Foundation Models and Embodied Agents; 8th Robot Learning Workshop: Is Physical AI Going Zero-Shot? |
| Interpretability | 3 | **Fri:** Interpretability as a Science. **Sat:** XAI4science; Interpreting Agent Behavior (IAB). |

A workshop can sit in more than one row, and a title word is a crude sorter: a workshop about agents
that does not say so in its name is not counted. A quarter of the Sydney workshops name agents in the
title. That is a count of titles, not of papers or of attendance.

## Heard in the hall

**Observation, not measurement.** These are things attendees are talking about this week. We are not
reporting a count for any of them, and a hallway is a biased sample of a conference.

- A turn away from reinforcement learning as the default frame, toward architecture and training
  fundamentals.
- Continual learning, world models, and looped or recursive models and agents.
- Public benchmarks giving way to private evaluations.
- DeepSeek's influence and the strength of NVIDIA's research presence.
- Workload portability and alternative silicon.

The only check we can offer is thin: the workshop index does include "Continual Learning in the Era of
Foundation Models and Embodied Agents", "World Models in Physical AI" and "Robot Learning with World
Models". That shows the topics have rooms. It does not show they are rising.

If the private-evaluation talk is right, it matters for everything above. A judge nobody outside can
open is a ruler nobody outside can check.

## What we do not know

- Whether the evaluation work on stage reflects the field or the programme committee.
- What is in the 54 workshops whose accepted papers we could not reach.
- How often a judge is handed something other than a reply in pipelines that are not ours. We have one
  small file and no basis for a rate.
- Whether any of the hallway themes survive being counted.

The question we are carrying to the next poster is the one the hub ends on: is the thing being counted
still the thing that was meant to be measured?

*Sources: the official NeurIPS 2026 programme, workshop index and Sydney workshop timetable as archived on
8 December; the program chairs' posts on the NeurIPS blog (4 December); workshop
accepted-paper lists from 48 workshops' own sites, with a hand-checked sample of 150 extracted lines; abstracts
and institutions of six posters as printed in the conference record; the public dataset listing of one
Hugging Face organisation, counted 8 December; RISE (NeurIPS 2026), Table 3; our own benign-baseline
file of 44 graded rows. Paper titles and institutions are quoted as listed. We name papers and institutions, not people.*
