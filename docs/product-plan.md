# Product Plan

Name: **Blink**, after the mascot (chosen 2026-12-14). The working title was Engineering Trainer, and the folder, repository and web address still use it.

A personal learning app that teaches electronics, and later other engineering subjects, to a complete beginner through short interactive lessons. Its one job that other apps do badly: **explain why**. Every answer, right or wrong, comes with the reasoning behind it in plain language.

This plan reflects four answers you gave before writing:

| Question | Your answer | What it changes |
|---|---|---|
| Devices | iPhone, iPad, Mac browser | One web app that installs to the home screen, not a native app |
| Extra explanations | Pre-written only | Three hand-authored depth levels per explanation; no AI tutor, no running costs, works offline |
| Coding experience | None | The most mainstream stack available; lessons are data files, not code |
| Real components | Optional bench tasks | Lessons are complete in the app; some end with an optional bench task and there is a starter parts list |
| Bench tasks (follow-up) | Virtual as well as physical | Every bench task can be done on a virtual bench in the app, with real parts, or both (section 2.1) |

---

## 1. Core learning loop

### 1.1 One lesson, start to finish

A lesson teaches **one idea** in **3 to 5 minutes** across roughly 8 to 12 screens. Every lesson follows the same six beats, so the shape becomes familiar and the content gets all the attention.

| # | Beat | What happens | Why it is there |
|---|---|---|---|
| 1 | **Predict** | A concrete situation and a question you answer by gut feeling. No points at stake. | Committing to a guess makes you care about the result, and exposes the misconception the lesson is about to fix. |
| 2 | **Experiment** | A live simulation where you find out for yourself. A short checklist ("drag the meter to three places") guides the poking. | You see the behavior before anyone names it. The explanation then describes something you have already watched happen. |
| 3 | **Explain** | Two or three short teaching screens: one idea per screen, always with a picture, always with an everyday analogy, and a note on where the analogy stops working. | This is where the vocabulary and the reasoning arrive. |
| 4 | **Practice** | Three or four questions of mixed types, easiest first. Hints are available. Full "why" feedback after every answer. | Using the idea is what makes it stick. Feedback is where most of the teaching happens. |
| 5 | **Second look** | Any question you missed comes back once, as a variant with different numbers or a different setting. | An immediate retry while the explanation is fresh, without letting you pass by memorizing the answer. |
| 6 | **Recap** | A one-sentence takeaway card, what went into your review queue, XP, the next lesson, and (sometimes) an optional bench task. | A clean ending and a single sentence to carry away. |

Rules that hold for every lesson:

- **No lives, hearts, or timers.** A wrong answer never locks you out or costs anything. It triggers an explanation and schedules a review.
- **Predictions are never scored.** A wrong prediction is the lesson working as intended.
- **You can always go back** a screen to re-read.
- **A lesson never depends on something not yet taught.** If a later idea is unavoidable, it is flagged as a preview ("more in Chapter 3").

### 1.2 One session

Opening the app shows one obvious next step:

1. **Review due** (if any): up to 10 items, about 3 minutes. Suggested first, never forced.
2. **Next lesson** in your current section.
3. Done. The session can end after one lesson; the daily goal is deliberately small.

### 1.3 Course structure

Subject → Chapters → Sections → Lessons. Each chapter ends with a **checkpoint**: a longer mixed set (10 to 15 questions) drawn from the whole chapter, with interleaved topics. Checkpoints are practice, not gates: you can move on regardless, and anything missed goes to review.

---

## 2. Lesson interaction types

Each type is good at teaching a particular kind of thing. A lesson's *main* interaction is chosen to match its idea; the practice questions mix several types.

| Interaction | What the learner does | Teaches best |
|---|---|---|
| **Predict-then-observe** | Guess the outcome, then run the simulation and compare. | Confronting misconceptions. The surprise is what makes the correction memorable. |
| **Live simulation with sliders** | Drag sliders (voltage, resistance, frequency) and watch meters, brightness, moving charges, or a graph respond. | Cause and effect, proportionality, intuition for "what happens if I turn this up". |
| **Schematic builder** | Drag parts into slots or onto a grid and wire them so the circuit does a stated job. Graded on behavior (does the LED light at a safe current?), not on layout. | Circuit structure, series vs parallel, symbol fluency, design. |
| **Breadboard builder** | Place parts on a virtual breadboard from a schematic. | Translating a drawing into a real layout; preparing for bench tasks. |
| **Multiple choice** | Pick one answer. Every wrong option is written to match a specific, known misconception. | Telling similar ideas apart; diagnosing exactly how a learner is thinking. |
| **Numeric entry with units** | Type a number and choose its unit. Common slips (off by 1,000, formula upside down) are recognized and get their own feedback. | Calculation fluency and unit handling. |
| **Formula builder** | Drag tiles to assemble or rearrange a formula, then fill in numbers. | The algebra of rearranging, and seeing a formula as a relationship rather than a spell. |
| **Ordering / ranking** | Put items in order: bulbs by brightness, steps of a method, devices by current. An "all equal" option exists where relevant. | Comparative reasoning and procedures. |
| **Spot the fault** | Tap the mistake in a circuit: a reversed part, a short, a missing connection, an overloaded resistor. | Debugging, polarity, ratings, and the habit of checking. |
| **Color-band decoding** | Read a drawn resistor's bands to get its value, or pick the bands for a given value. Color names can be shown as text for color-blind use. | A real bench skill that only practice builds. |
| **Match pairs** | Connect symbol ↔ name ↔ photo, or unit ↔ quantity. | Vocabulary and recognition. |
| **Categorize** | Drag items into bins: conductor/insulator, series/parallel, safe/dangerous. | Classification rules and their edge cases. |
| **Trace the path** | Tap or draw the route current takes through a circuit. | Closed loops, junctions, which parts share a current. |
| **Virtual multimeter** | Set the dial, place the probes, read the display. Wrong setups behave realistically (a current meter across a battery "blows its fuse"). | Measurement technique: across vs in-line, choosing ranges, fault-finding. |
| **Graph reading and virtual scope** | Tap a point on a curve, pick the correct graph, adjust scope knobs to measure a wave. | Anything that changes over time: capacitor charging, AC, filters. |
| **Estimate** | Drag a slider to a rough answer; graded on being in the right range. | Number sense and sanity-checking: "is 3 amps plausible for an LED?" |
| **Bench task (optional)** | An open-ended build-and-measure task, done on the virtual bench in the app, with real parts, or both (section 2.1). | Transfer from guided questions to working on your own. Never required; the lesson is complete without it. |

### 2.1 Bench tasks: two modes

Every bench task offers two buttons: **Do it in the app** and **Do it with real parts**. You can do either, both, or neither.

| | In the app (virtual bench) | With real parts |
|---|---|---|
| What it is | A free-form session with the breadboard builder, virtual multimeter and virtual scope. No guided steps: you get the goal and the tools. | The same task on a real breadboard with the starter kit. |
| How it is checked | By the app: does the circuit work, and was the meter set and placed correctly? | Self-reported: "done", "skipped", or "didn't match, show me why". |
| What it adds | No parts needed. Safe to get wrong. Allows things you would not do for real: burning out an LED on purpose, using a scope you don't own. | The things a simulation cannot give: loose wires, a part one row off, reading tiny color bands, the satisfaction of a real LED lighting. |

**Virtual parts are slightly imperfect, on purpose.** Lesson simulations use ideal values so the numbers come out clean. On the virtual bench, a 470 Ω resistor might measure 463 Ω and the battery sags a little under load, as real ones do. The point of a bench, real or virtual, is learning that measurements land *near* the calculation rather than exactly on it.

**Three kinds of task.** Most can be done either way. A few are **app only** (they need an AC source or a scope, or involve deliberately destroying a part). A very few are **real world only** (finding conductors around the house). The curriculum marks the exceptions.

The virtual bench is a substitute or a rehearsal for the real one, not a perfect copy. Doing a task in the app first and then with real parts is a good pattern: the app catches mistakes in understanding, the real bench catches mistakes in handling.

**For the prototype**, six of these cover Chapter 1: predict-then-observe, simulation with sliders, multiple choice, numeric entry, ordering, and color-band decoding. The builders and the multimeter are the largest pieces of work and come next.

---

## 3. How explanations work

This is the heart of the product. The standard is set by [sample-lesson.md](sample-lesson.md).

### 3.1 When explanations appear

1. **Before questions: teaching screens.** Short (about 60 words), one idea each, always with a visual and an analogy.
2. **After every answer: the feedback panel.** Right or wrong, every time. Nothing is ever marked with only a tick or a cross.
3. **On demand:** depth controls, hints, and a tap-to-define glossary, available on every screen.

### 3.2 The feedback panel

**If you were right**, the panel:
- confirms it and gives the reason in two or three sentences, so a lucky guess still learns something;
- offers "Why the others are wrong", collapsed, with one or two lines per option.

**If you were wrong**, the panel, in this order:
1. **Speaks to the answer you chose.** What makes it tempting, and exactly where the reasoning goes off track. Each wrong option has its own explanation; there is no generic "Incorrect".
2. **Gives the right answer and why**, tied back to the analogy or the simulation you just used.
3. Offers the other options' explanations, collapsed.

The tone is a patient friend at a workbench: "Not quite, and here's the thinking", never a buzzer.

**For questions without fixed options** (numeric entry, builders), the lesson author lists the *likely* wrong answers and writes feedback for each: the unit slip, the upside-down formula, the reversed LED, the missing resistor. Anything unrecognized gets a full worked solution.

**A quick confidence check.** After a correct answer you can tap "I guessed". Guessed answers are treated as missed for review purposes. This costs nothing and keeps lucky guesses from hiding gaps.

### 3.3 Three depths, all pre-written

Every explanation (teaching screens and feedback alike) is written at three levels. The standard level shows by default; two buttons sit under it.

| Level | Button | What it is | Length |
|---|---|---|---|
| **Simpler** | "Explain more simply" | No formulas, no new terms, one picture, concrete numbers. The idea in its barest form. | Up to about 40 words |
| **Standard** | (default) | Correct terms, each defined on first use. A formula only where needed, always with a worked number. | About 60 words |
| **Deeper** | "Go deeper" | What is physically going on, where the analogy breaks, edge cases, the math behind the rule, and where the idea leads. Always optional; never needed to pass. | Up to about 150 words |

Two more controls:

- **"Show me another way"** (on teaching screens where a second analogy helps): the same idea through a different picture.
- **Default depth** setting: if you find yourself always tapping "simpler", make it the default.

### 3.4 Hints

Before answering, you can ask for a hint. Hints come as a ladder: first a nudge ("it's still a single loop"), then the method, then the first step. Hints are free. A question answered with hints is treated as "assisted" and comes back in review, because needing the hint is useful information.

### 3.5 When you are still stuck

Since there is no AI tutor, the app needs an honest answer to "I read all three levels and still don't get it":

- A **"Still confused"** button saves the screen to a **Confusion Notebook**, with a box to jot what does not make sense.
- The notebook can be exported as a file. You bring that file back to a Claude Code session, and the explanation gets rewritten. Because you are both the learner and the owner of the content, your confusion directly improves the lessons.

### 3.6 Analogy rules

- Three "home" analogies recur across the course, each used where it is strongest: a **closed loop of water pipe with a pump** (pressure, flow, squeeze), **height** (voltage as a difference, like altitude), and a **bicycle chain** (a loop that moves all at once and delivers energy without being used up). Lessons add one-off analogies where they fit better.
- Every analogy comes with a **"where this breaks"** note. An analogy trusted too far becomes a new misconception.
- The analogy is always mapped explicitly: "pump = battery, pipe = wire, narrow section = resistor".

### 3.7 Writing rules (the checklist every lesson must pass)

- One new idea per lesson; one new term per screen, defined where it first appears.
- Short sentences. Second person. Every number has a unit.
- Never "simply", "obviously", "just", or "as you know".
- Each wrong option maps to a named misconception and has its own explanation.
- Every calculation is shown as worked steps, with the units carried through.
- Every simulated number comes from the simulator, never typed by hand, so the lesson cannot disagree with the physics.

---

## 4. Review system

**What goes into review**
- Any practice question answered wrong.
- Any question answered with hints, or marked "I guessed".
- Anything you star yourself.

**How items come back**

A five-box spaced schedule (the classic Leitner method: simple, well-proven, and easy to understand at a glance).

| Box | Returns after | 
|---|---|
| 1 | 1 day |
| 2 | 3 days |
| 3 | 7 days |
| 4 | 14 days |
| 5 | 30 days, then retired |

A correct answer moves the item up one box. A wrong answer sends it back to box 1. Retired items can still appear in chapter checkpoints.

**Design details that matter**

- **Variants, not repeats.** A review item is a *concept* with several question variants (different numbers, different setting, sometimes a different interaction type). You see a different variant each time, so you cannot pass by remembering "the answer was C".
- **Full feedback in review too**, plus a "revisit the lesson" link that jumps to the teaching screen for that idea.
- **Short and capped.** A review session is at most 10 items. If more are due, the oldest go first and the rest wait. A backlog never becomes a wall.
- **Interleaved.** Items from different lessons are mixed, which is harder in the moment and better for long-term memory.
- **Misconception tracking.** Because each wrong option is tagged with the misconception behind it, the app can notice when the *same* misunderstanding trips you in two different questions. When that happens it queues a short "myth-buster" (two screens that tackle that one misunderstanding head on) rather than just repeating questions.
- **Weak spots view.** A plain list of concepts with a strength indicator, so you can see what is solid and what is not.

---

## 5. Motivation (kept light)

- **XP** for effort: finishing a lesson, finishing a review session, clearing an item from review. Never deducted. Hints and "explain more simply" cost nothing.
- **Forgiving streak.** The daily goal is one lesson or one review session. You hold up to two **rest days**; a missed day spends one automatically and the streak carries on. You earn a rest day back for every five active days.
- **Numbers that never go down.** "Total days learned" and "best streak" are shown beside the current streak, so a break does not erase anything.
- **Coming back after a gap** opens with a short "welcome back" review rather than a broken-streak notice.
- **A mascot** who reacts on feedback and recap screens: proposed as **Blink, a firefly** whose light brightens as things click (a nod to the blinking LED, every beginner's first project). An original character; easy to swap.
- **Not included:** leaderboards, lives, timers, guilt notifications.

---

## 6. Recommended tech stack

**Recommendation: an installable web app (a "PWA") built with TypeScript, React and Vite, with all data stored on your device and no server.**

### 6.1 Why a web app

- **One codebase runs on all three of your devices.** On iPhone and iPad you open it in Safari once and choose "Add to Home Screen"; after that it has its own icon, opens full screen, and works offline. On the Mac it is a browser tab.
- **No Apple developer program.** A native iOS app on your own phone needs either a paid developer account (currently $99 a year) or reinstalling every seven days.
- **The fastest feedback while building.** Save a file and the change appears in the browser at once. With no coding background, seeing results immediately matters more than anything else.
- **Everything this app needs works in a browser:** touch, drag and drop, animation, offline storage.

### 6.2 The pieces

| Piece | Choice | Why |
|---|---|---|
| Language | **TypeScript** | JavaScript with a safety net: many mistakes are caught before the app runs, with readable error messages. |
| UI framework | **React** | The most widely used, so it has the most examples and answers, and AI assistants write it most reliably. That matters most when you are not writing the code yourself. |
| Build tool | **Vite** | The standard way to run and bundle a React app. One command to start. |
| Offline and install | **vite-plugin-pwa** | Makes the app installable and available offline. |
| Styling | **Tailwind CSS** | Consistent spacing, color and type without hand-writing stylesheets. |
| Circuit drawings and animation | **SVG**, with a small animation library (Motion) | Circuits are lines and shapes. SVG stays sharp at any zoom, each part can be tapped and dragged, and moving-charge animations are straightforward. |
| Circuit simulator | **A small custom solver in TypeScript** (see 6.3) | Lessons use tiny circuits and need instant, explainable results. |
| Progress storage | **IndexedDB** (via the Dexie library) | The browser's built-in database. Progress, review schedule and notebook live on the device, with no account. |
| Lesson content | **One data file per lesson** (YAML), checked against a schema | Lessons are text, not code. A lesson can be written, read and corrected without touching the app. |
| Math display | **KaTeX** | Clean formulas where needed. |
| Tests | **Vitest** | Mostly for the simulator: its answers are checked against circuits solved by hand. |
| Version control | **Git**, with a private GitHub repository | An undo history for the whole project and an off-device backup. |
| Hosting | **A free static host** (Cloudflare Pages or GitHub Pages) | iPhones need the app served over HTTPS to install it and use it offline. See 6.4. |

No backend, no accounts, no analytics, no AI calls, no running costs.

### 6.3 The circuit simulator

Beginner lessons need circuits of a handful of parts, solved instantly as a slider moves. Professional simulators (the SPICE family) are built for a different job: they are large, and when a learner builds something wrong (a short circuit, a floating wire) they report a numerical failure rather than a teachable moment.

So the plan is a small solver written for this app, using the standard textbook method (nodal analysis: write "current in equals current out" at every junction and solve the resulting equations). It grows with the curriculum:

| Stage | Needed for | Adds |
|---|---|---|
| 1 | Chapters 1 to 4 | Batteries, resistors, switches, meters. One set of linear equations per change. |
| 2 | Chapter 5 | Capacitors: step forward in small time slices. |
| 3 | Chapters 6 and 7 | Diodes, LEDs, transistors: parts whose behavior bends, solved by repeated refinement. |
| 4 | Chapters 8 and 9 | AC sources, inductors, op-amps, and a scope display. |

On top of the solver sits a **teaching layer** that recognizes meaningful situations and says so in words: "that's a short circuit: the wire gives the current a path around the bulb", "this LED has no resistor and has burned out", "nothing flows because the loop is open here".

The solver also has a **realistic-parts setting**, used by the virtual bench (section 2.1): each part is given a value slightly off its label, within its tolerance, and batteries are given a small internal resistance. It is the same solver with different input values, so it is a small addition.

Fallback if stage 3 or 4 proves too hard to get right: use an existing SPICE engine compiled for the browser for those chapters only. That decision can wait until the prototype shows how far the custom solver goes.

**Schematic builder approach:** start with **slot-based** building (the lesson provides marked positions; you drag parts into them). It is far simpler to build, works well on a phone, and is easy to grade. A free-form grid comes later, for iPad and Mac.

### 6.4 Hosting and privacy

"Runs on my own devices only" is met in the sense that matters: **your progress never leaves the device.** But for the iPhone and iPad to install the app, the app's files must be served from an HTTPS address. A free static host does this. The address would be reachable by anyone who had the link, though nobody would have it and nothing personal is there: only lesson content.

If you would rather nothing be on the public internet at all, there are private options (for example, a private network between your devices). They take more setup. This is a decision to review.

### 6.5 Progress across devices

With no server, each device keeps its own progress. The plan:

- **Prototype:** progress is per device, with **export and import** of a backup file (which also protects against losing data).
- **Later, if it annoys you:** add sync. This is the one feature that would need a small online service, so it is deferred until the need is real.

A practical note: on iPhone and iPad, install to the home screen rather than using a Safari tab. Safari can clear stored data for sites left unvisited for a week; installed home-screen apps are not subject to that.

### 6.6 What was considered and not chosen

| Option | Why not |
|---|---|
| Native Swift app | Apple-only tooling, developer account or weekly reinstall, slower iteration, no browser version. |
| React Native or Flutter | Still needs the App Store machinery to reach the iPhone; adds complexity for no gain here. |
| A no-code builder | Cannot do live circuit simulation or custom interactions. |
| Svelte or Vue instead of React | Both are good. React wins only on the size of its ecosystem, which is the deciding factor for a non-coder working with an AI assistant. |
| A game engine | Overkill for lessons that are mostly text, diagrams and simple animation; worse for text and accessibility. |

---

## 7. Accuracy: how a beginner can trust the content

You cannot be expected to catch errors in material you are still learning. The plan builds in checks that do not depend on you:

- **Simulated numbers are computed, not written.** Any meter reading or graph comes from the solver.
- **The solver is tested** against circuits with known hand-worked answers.
- **A lesson checker** runs every numeric question through the solver and fails the build if the lesson's stated answer disagrees.
- **Each lesson gets an independent review pass** before it is marked finished: a fresh reading that checks every claim, every option's explanation, and every "go deeper" note.
- **The Confusion Notebook** catches what slips through: if an explanation does not add up for you, that is a signal worth acting on.

---

## 8. Proposed scope for phase 2 (the prototype)

The prototype should prove the teaching loop, not cover the curriculum.

- The lesson player: all six beats, depth controls, hints, feedback panel.
- Six interaction types (listed at the end of section 2).
- Simulator stage 1 with the moving-charge animation.
- Review queue with the five-box schedule.
- XP and the forgiving streak.
- Export and import of progress.
- **Content: Chapter 1, Sections 1.1 and 1.2** (eight lessons), written to the standard of the sample lesson.

Left for phase 3: the schematic and breadboard builders, the virtual multimeter, the virtual bench (which is assembled from those two plus the realistic-parts setting), simulator stages 2 to 4, the remaining chapters, the Confusion Notebook export, myth-busters.

---

## 9. Decisions to review

1. **Web app rather than native app.**
2. **Hosting on a free static host** (public address, no personal data) versus a private-network setup.
3. **Per-device progress with export/import** for now; sync deferred.
4. **Custom simulator** rather than an existing SPICE engine.
5. **No lives or timers; hints are free; "I guessed" feeds review.**
6. **Three explanation depths plus the Confusion Notebook** as the substitute for an AI tutor.
7. **Mascot (Blink the firefly) and the app's name.** I have not looked at Ohmie's material and did not model anything on it. If Blink or anything else here happens to resemble it, say so and it will change.
8. **Prototype scope** in section 8.
9. **Bench tasks in two modes** (section 2.1), with deliberately imperfect virtual parts. The virtual bench arrives in phase 3, so bench tasks in the phase 2 prototype would be real-parts only, or hidden until then.
