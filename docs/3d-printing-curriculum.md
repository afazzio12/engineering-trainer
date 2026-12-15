# 3D Printing Curriculum

The complete lesson plan for **3D Printing**: 10 chapters, 26 sections, 90 lessons. Each lesson teaches one idea in about 3 to 5 minutes, so the whole subject is roughly 6 hours of lessons plus review. The course is about filament printing (FDM, short for fused deposition modeling), with a short comparison of resin and other processes near the end.

**Assumed starting point:** everyday arithmetic and a ruler. No programming, no engineering drawing, no printer. Every lesson is complete in the app; owning a printer is optional throughout.

**Where you end up:** able to explain what every part of a filament printer does and why, choose slicer settings and a material for a job, get a first layer to stick, calibrate a printer, diagnose a failed print by reasoning from what you see, model simple parts in a beginner CAD tool, design them so they print well and fit together, and design an enclosure for the night-light you built in Electronics.

**Prerequisites:** none (see [course-map.md](course-map.md)). 3D Printing stands alone. It feeds Robotics, where brackets, mounts and enclosures are printed constantly. The capstone links back to Electronics, but measurements are supplied for anyone who has not built the night-light.

---

## Why this order

| Choice | Reason |
|---|---|
| **The machine before the settings** (Chapter 2 before Chapter 3) | Every slicer setting is an instruction to a physical part. "Retraction" means nothing until you have seen the extruder gear and the melted plastic waiting in the nozzle. |
| **Heat and materials straight after slicing** (Chapter 4) | Temperature and cooling are slicer settings too, but they behave differently for each material, so they are taught together. |
| **First layer and calibration before troubleshooting** (Chapter 5, then 6) | Most failures beginners see start at the first layer or in an uncalibrated printer. Knowing what "right" looks like makes "wrong" readable. |
| **Troubleshooting before design** (Chapter 6, then 7 and 8) | A learner using a library printer will meet failed prints within days. Being able to read them matters sooner than being able to model. |
| **CAD before design rules** (Chapter 7, then 8) | Design rules are easier to remember when you can apply them to a shape you made. The rules themselves are taught with pictures, so a learner who skips CAD can still follow Chapter 8. |
| **Strength, finishing and care late** (Chapter 9) | These pull together material, orientation and settings, which all need to be in place first. |
| **Resin and other processes last** (Chapter 10) | Comparison only makes sense once you know one process well. Then a capstone, so the course ends with something designed and printed. |

---

## Chapter overview

| # | Chapter | Sections | Lessons | About |
|---|---|---|---|---|
| 1 | What 3D Printing Is | 2 | 7 | Adding instead of carving; layers; files; where to print without a printer; safety |
| 2 | Inside a Filament Printer | 3 | 10 | Axes and motors, the extruder and hot end, the bed, firmware, G-code in plain words |
| 3 | Slicing: From Model to Layers | 4 | 13 | Layer height, walls, infill, top and bottom, supports, brims and rafts, seams, speed, retraction |
| 4 | Heat, Materials and Safety | 3 | 11 | Temperature, cooling, PLA, PETG, TPU, ABS and ASA, nylon, moisture, fumes |
| 5 | The First Layer and Calibration | 2 | 10 | Leveling, squish, sticking, warping, calipers, calibration tests |
| 6 | Troubleshooting by Reasoning | 2 | 9 | A method, then the common failures one by one |
| 7 | Beginner CAD | 2 | 7 | Sketch, extrude, combine, round edges, measure, export |
| 8 | Designing for Printing | 3 | 10 | Overhangs, bridges, orientation and strength, fits, holes, walls, threads, splitting |
| 9 | Strong Parts, Finishing and Care | 3 | 6 | Where strength comes from, long-term loads, post-processing, maintenance |
| 10 | Beyond Filament, and the Capstone | 2 | 7 | Resin and powder printing; designing and printing the night-light enclosure |

Each chapter ends with a **checkpoint** (a mixed set of 10 to 15 questions from the whole chapter) and a list of **optional bench tasks**, which can be done in the app, with a real printer, or both.

---

## The analogy toolkit

Four analogies recur, each where it works best. Individual lessons add others.

| Analogy | Mapping | Best for | Where it breaks |
|---|---|---|---|
| **Piping frosting** | Piping bag = extruder and hot end. Squeezing = feeding filament. Tip size = nozzle. Moving your hand = the motors. A line of frosting = an extruded line. | Extrusion, line width, speed, flow, oozing and stringing, squish on the first layer | Frosting does not need heating or cooling, and lines of frosting do not fuse into one solid the way hot plastic does. |
| **Sliced loaf** | The whole loaf = the 3D model. The slicer = the bread slicer. Each slice = one layer. Reassembling the slices in order = printing. | Slicing, layer height, the staircase on curves, why each layer is a flat 2D job | Real layers are welded together, not just stacked. And a printer can only lay a slice on top of something already there; a loaf has no such rule. |
| **Wood grain** | Layers = growth rings in a plank. Along the layers = along the grain (strong). Across the layers = splitting the plank (weak). | Strength anisotropy, print orientation, why parts snap along layer lines | Wood is strong because of long fibers; a print is strong where melted plastic was pressed together while hot. Layer bonding can be improved with temperature, which has no wood equivalent. |
| **Bricklaying** | Each brick must rest on the course below. A course can stick out a little past the one beneath, but not float. Scaffolding = supports. A lintel over a doorway = a bridge. | Overhangs, the 45° rule, supports, bridges, the first layer as foundation | Bricks are rigid and separate. Hot plastic is soft for a moment, so it can droop, and it can span a short gap in a way loose bricks never could. |

---

## How to read a lesson entry

- **Goal:** what you can do after the lesson, in one sentence.
- **Key concept:** the idea and any terms or numbers introduced.
- **Analogy:** the everyday picture the lesson uses.
- **Interaction:** the main activity (types are defined in [product-plan.md](product-plan.md), section 2; four new types for this subject are described below and marked **(new)** wherever they appear).
- **Misconception:** the common wrong belief the lesson is built to correct.

All pictures in this subject are simple 2D drawings the app makes itself: side views, cross-sections cut through a print, top-down views of a layer, and flat "three-quarter" drawings of a part. Nothing needs true 3D graphics, which keeps the lessons light on an iPhone.

**Numbers in this course.** Temperatures, speeds and clearances are given as approximate starting ranges. Each filament brand prints its own recommended range on the spool or its website, and that guidance wins. Lengths are in millimeters (mm), as in every slicer and CAD tool. Temperatures are in °C, with °F given once on first mention.

### Interaction types proposed for this subject

The product plan's existing types cover most lessons: predict-then-observe, live simulation with sliders, multiple choice, numeric entry, ordering, spot the fault, match pairs, categorize, trace the path, graph reading and estimate. Four new types are needed. Each is flagged **(new)** where it is used.

| New interaction | What the learner does | Teaches best | Build note |
|---|---|---|---|
| **Shape builder** | Draw a rectangle or circle on a grid, type its exact sizes, extrude it to a height, and join or cut it with another shape. Shown as a top view, a front view and a flat three-quarter drawing. Graded on dimensions, not looks. | Sketching, dimensions, extruding, booleans, designing for fit | The largest piece of work. Limited on purpose to boxes, cylinders and simple outlines: enough for every lesson and the capstone. |
| **Virtual calipers** | Slide the jaws onto a drawn object, zero the display, read the number. Squeezing too hard or tilting the jaws gives a realistic wrong reading. | Measuring real parts, checking prints against CAD, reading a fit test | The sibling of the virtual multimeter. |
| **Build-plate placer** | Rotate a part on a drawn bed (in 90° steps, plus a free angle in some lessons). The app shows where supports are needed, arrows for the expected load, and readouts for time, material and strength in the load direction. | Orientation, strength along and across layers, support trade-offs | Uses precomputed results for each orientation of each lesson model, so no real slicing runs on the phone. |
| **Virtual print bench** | Choose a model, a material and slicer settings, then "print". The app draws the result (including failures) with time and material used. | Bench tasks done in the app; seeing cause and effect across many settings at once | A rule-based model, not a physics engine: each failure (stringing, warping, sag) has a simple rule tied to the settings that cause it, with numbers tuned to typical behavior. |

Three interactions named in the brief fit existing types and need no new one: the **layer-slicing slider** and the **overhang-angle slider** are live simulations; **"diagnose this failed print"** is spot the fault on a drawing of a print, usually followed by multiple choice for the cause.

**Accuracy note.** The electronics course computes its numbers from a circuit solver. Printing has no equivalent exact solver, so here the simulations use simple, published rules of thumb (print time from volume and flow, droop from overhang angle, shrinkage percentages per material). Each lesson's "Go deeper" text says that real printers vary, and the review pass described in [product-plan.md](product-plan.md), section 7, checks every stated number against at least two reputable sources.

---

## Bench tasks: two modes

Bench tasks are open-ended: you get a goal and the tools, with no guided steps. Each one can be done in either of two ways (the pattern in [product-plan.md](product-plan.md), section 2.1):

- **In the app**, on the virtual print bench. The app checks the result. The virtual printer has small quirks on purpose (an extruder that pushes slightly too little, a bed corner a fraction low), as real printers do.
- **With a real printer.** Your own, one at a public library or makerspace, or a friend's. You report how it went. An online printing service (upload a file, pay per part, receive it by mail) can print finished designs, but you cannot change its printer's settings, so it suits only the tasks marked below.

Unless a task is marked otherwise, it can be done either way. Three markers flag the exceptions:

- **App only:** making a print fail on purpose, which wastes plastic and time for no extra learning, or anything that would be unsafe to try for real.
- **Real world only:** handling real objects (measuring with calipers, feeling a fit).
- **Needs printer access:** you must be able to change settings on the printer itself. A library or makerspace printer may allow this; a printing service will not.

**Safety for every real-printer task:** the nozzle runs at roughly 190 to 260 °C and the bed at up to about 110 °C, so never touch either while printing or just after. Print in a ventilated room, never where someone sleeps. Do not leave a printer unattended for its first prints. Wear safety glasses when cutting supports. Resin is handled only in Chapter 10, with its own rules.

---

# Chapter 1: What 3D Printing Is

## Section 1.1: Building by adding

**1.1.1 Adding instead of carving**
- **Goal:** Tell additive manufacturing apart from the other two ways things are made: cutting material away and shaping it in a mold.
- **Key concept:** Subtractive (cut away), formative (mold, bend, cast) and additive (build up only where material is needed). 3D printing is additive.
- **Analogy:** Carving a statue from a block, pouring gelatin into a mold, and building a sandcastle one handful at a time.
- **Interaction:** Categorize everyday objects by how they were made (a key cut from a blank, a plastic bucket, a printed phone stand).
- **Misconception:** "3D printing is the modern way to make everything, so it will replace the other methods."

**1.1.2 Everything is made of layers**
- **Goal:** Explain that a printer builds an object as a stack of thin, flat layers, one on top of the last.
- **Key concept:** A layer is one flat slice of the object; the printer only ever draws in two directions at a time, then steps up.
- **Analogy:** The sliced loaf: put the slices back in order and you have the loaf again.
- **Interaction:** Live simulation: the **layer-slicing slider**. Drag a cutting plane up through a model (a cup, a toy boat, a bracket) and watch the outline of each layer appear beside it.
- **Misconception:** "The printer sprays or carves out the whole shape at once."

**1.1.3 What printing is good at, and what it is not**
- **Goal:** Judge whether a job is a good fit for 3D printing.
- **Key concept:** Strengths: one-offs, custom sizes, shapes with hollows that no tool could reach, quick changes. Weaknesses: slow per part, costly at large numbers, weaker between layers, visible layer lines.
- **Analogy:** A handwritten letter versus a printed newspaper: one is ideal for a single personal copy, the other for ten thousand identical ones.
- **Interaction:** Categorize jobs (print it, or make it another way), with "why" feedback for each.
- **Misconception:** "3D printing is fast." (A palm-sized part often takes one to several hours.)

## Section 1.2: From idea to object

**1.2.1 Model, slice, print**
- **Goal:** Put the three stages of the workflow in order and say what each produces.
- **Key concept:** A 3D model (the shape) goes into a slicer (which writes the step-by-step instructions), and the instructions go to the printer.
- **Analogy:** An architect's drawing, the builder's day-by-day work plan, and the builder.
- **Interaction:** Ordering (stages and the file each one produces), then multiple choice.
- **Misconception:** "You send the 3D model straight to the printer and it works out the rest."

**1.2.2 Model files: a skin of triangles**
- **Goal:** Explain what an STL or 3MF file contains and why curves in it are slightly faceted.
- **Key concept:** Most model files describe only the outer surface, as many flat triangles. STL stores no units, so a part designed in inches can arrive 25.4 times too small. 3MF can carry units, colors and settings.
- **Analogy:** A paper lantern made of flat panels: more panels, rounder lantern.
- **Interaction:** Live simulation (a triangle-count slider on a sphere, with file size shown) plus spot the fault (a part that arrives tiny on the bed).
- **Misconception:** "The file stores perfect curves and knows which units it was drawn in."

**1.2.3 No printer? Where to print**
- **Goal:** Choose a way to get a part printed without owning a printer.
- **Key concept:** Public libraries and makerspaces (often free or a small fee; you may be able to watch and adjust); online printing services (upload, choose a material, receive by mail; no control over settings); a friend's printer. All lessons in this app work with none of these.
- **Analogy:** Getting a cake: bake at a community kitchen, order from a bakery, or ask a friend who bakes.
- **Interaction:** Categorize scenarios to the best route ("I want to learn calibration", "I need one part in nylon", "I want to watch my first print").
- **Misconception:** "You need to own a printer to learn 3D printing."

**1.2.4 A first look at safety**
- **Goal:** Name the main hazards of a filament printer and the habit that handles each.
- **Key concept:** Hot nozzle (about 190 to 260 °C, or 375 to 500 °F) and hot bed; pinch points on moving parts; fumes and fine particles (ventilate); electrical and fire risk (never leave early prints alone; a smoke alarm nearby).
- **Analogy:** A kitchen oven: ordinary and useful, and still something you do not reach into or leave on while out.
- **Interaction:** Categorize situations (fine, take care, never).
- **Misconception:** "It sits on a desk like an inkjet, so it is harmless."

**Checkpoint:** additive versus other methods, layers, the three-stage workflow, file types and units, where to print, hazards.

**Chapter 1 bench tasks (optional; app or real printer unless marked):**
- Find out whether a library or makerspace near you has a printer, what it costs, and whether you can change settings. **Real world only.**
- Load a model into the virtual print bench, slice it, and note the estimated time and plastic used. (With a real printer: do the same in a free slicer on a computer.)
- Scale a model that arrived in the wrong units back to the right size.

---

# Chapter 2: Inside a Filament Printer

## Section 2.1: The frame and motion

**2.1.1 Three directions: X, Y and Z**
- **Goal:** Name the three axes on a printer and say which moves during a layer and which moves between layers.
- **Key concept:** X (left and right), Y (front and back), Z (up and down). X and Y draw each layer; Z steps up once per layer.
- **Analogy:** Drawing on a sheet of paper (X and Y), then an elevator lifting you to the next floor (Z).
- **Interaction:** Label the axes on a drawn printer, then predict-then-observe (watch one layer print and see which motors run).
- **Misconception:** "The nozzle moves up and down for every line it draws."

**2.1.2 Motors that count steps**
- **Goal:** Explain how the printer moves precisely and why it can lose its place without knowing.
- **Key concept:** Stepper motors turn in small fixed steps. X and Y usually move on belts (a long way per turn, fast); Z usually on a threaded rod (a short way per turn, precise, and it holds still when the motor stops). The printer counts steps sent; on most printers nothing checks that they happened. Before printing it "homes": moves each axis until it touches a switch (or senses the stop), which sets zero.
- **Analogy:** Walking across a dark room by counting paces from the wall. Bump into a chair and you lose count, but you keep counting anyway.
- **Interaction:** Live simulation (send steps; then drop an obstacle in the path and see the head end up off target while the count says otherwise) plus multiple choice.
- **Misconception:** "The printer always knows where its nozzle is."

**2.1.3 Printer layouts**
- **Goal:** Recognize the common layouts and the trade-off each makes.
- **Key concept:** "Bed slinger" (the bed moves front to back), moving-head designs with a bed that drops in Z, and CoreXY (two motors share a crossed belt to move the head). A heavy moving bed shakes tall parts and limits speed; a fixed bed costs more to build.
- **Analogy:** Carrying a tray with a tall glass on it: the faster you move the tray, the more the glass wobbles. Moving only the pouring jug is gentler.
- **Interaction:** Match pairs (drawing, name, what moves) plus categorize (good for tall parts or not).
- **Misconception:** "A more expensive layout prints better at any speed." (At moderate speed, a well-set-up bed slinger prints very well.)

## Section 2.2: The extruder and hot end

**2.2.1 The extruder: solid filament as the plunger**
- **Goal:** Explain how a motor turning a toothed gear pushes plastic out of the nozzle.
- **Key concept:** The extruder gear grips the filament and feeds it forward; the cold, solid filament behind acts like a piston, pushing the melted plastic ahead of it out of the nozzle.
- **Analogy:** A hot glue gun: the solid glue stick you push in is what forces the melted glue out.
- **Interaction:** Live simulation (an extruder-speed slider; push too hard and the gear starts chewing the filament) with a prediction first.
- **Misconception:** "Plastic is melted in a tank and pumped out."

**2.2.2 Direct drive and Bowden**
- **Goal:** Compare an extruder mounted on the moving head with one that pushes through a long tube.
- **Key concept:** Direct drive: short path, quick response, handles bendy filament. Bowden: lighter moving head, but the tube and filament act like a spring, so starts and stops lag.
- **Analogy:** Pushing a rope through a long garden hose versus feeding it in right at the end you care about.
- **Interaction:** Predict-then-observe (push, then stop; watch when the plastic actually stops flowing).
- **Misconception:** "Bowden is worse in every way." (A lighter head can move faster with less wobble.)

**2.2.3 The hot end: melt only at the tip**
- **Goal:** Name the parts of a hot end and explain why it must stay cool above the melt zone.
- **Key concept:** Heater and temperature sensor in a metal block; the nozzle below; a thin "heat break" and a finned heatsink with its own always-on fan above. Plastic should soften only in a short zone near the tip. A second fan, the part-cooling fan, blows on the print itself (Chapter 4).
- **Analogy:** Pushing a frozen fruit bar into a warm funnel: you want it soft only at the spout. If the whole bar softens, it bends and jams instead of pushing.
- **Interaction:** Label the parts, then live simulation (switch off the heatsink fan and watch the soft zone creep upward until the filament jams).
- **Misconception:** "The cooling above the heater is wasted heat; hotter all the way up would melt faster."

**2.2.4 Nozzles and line width**
- **Goal:** Explain how nozzle size changes detail, strength and print time.
- **Key concept:** A 0.4 mm nozzle is the common default. Lines are usually laid a little wider than the hole (about 0.4 to 0.5 mm) because the plastic is pressed flat. Bigger nozzles print faster and stronger with less fine detail. Brass wears quickly with abrasive filaments; hardened steel does not.
- **Analogy:** Marker tips: a fine pen for lettering, a broad marker for filling a poster.
- **Interaction:** Live simulation (a nozzle-size slider showing detail on a small text label, and print time) plus multiple choice.
- **Misconception:** "Line width must equal the nozzle size exactly."

## Section 2.3: The bed and the brains

**2.3.1 The bed and its surfaces**
- **Goal:** Say what the heated bed does and match common surfaces to their feel and finish.
- **Key concept:** A warm bed keeps the first layers from shrinking and peeling while the print grows. Common surfaces: textured or smooth PEI on a bendable steel sheet, and glass. The bed's heat does not melt the plastic; it keeps it slightly soft and stuck.
- **Analogy:** A warm plate under a pancake keeps it from curling at the edges as it cools.
- **Interaction:** Match pairs (surface, finish it leaves, how parts come off) plus multiple choice.
- **Misconception:** "The bed heat is what melts the first layer onto it."

**2.3.2 Firmware: the printer's reflexes**
- **Goal:** Tell what the slicer decides from what the printer's own software decides.
- **Key concept:** Firmware is the small program inside the printer. It follows instructions line by line, runs motors and heaters, and enforces safety: thermal runaway protection shuts the heater off if the temperature reading stops making sense.
- **Analogy:** A restaurant: the slicer is the chef who writes the order tickets; the firmware is the line cook who carries them out and turns off a burner that is clearly misbehaving.
- **Interaction:** Categorize decisions (slicer decides, firmware decides).
- **Misconception:** "The printer works out how to print the shape by itself."

**2.3.3 G-code: a list of moves, in plain words**
- **Goal:** Read a short list of printer instructions translated into plain English and trace where the nozzle goes.
- **Key concept:** G-code is a list of simple lines: "heat the nozzle to 210 °C", "move to here while pushing out this much filament", "move to there without pushing". The slicer writes it; you never need to write it yourself.
- **Analogy:** Turn-by-turn driving directions: dull one at a time, but followed in order they take you anywhere.
- **Interaction:** Trace the path: tap where the nozzle goes after each line, shown in plain English beside the real code.
- **Misconception:** "G-code is programming that I have to learn to write."

**Checkpoint:** axes, steppers, belts and screws, homing, layouts, extruder, Bowden versus direct, hot end parts, nozzles, beds, firmware, reading G-code.

**Chapter 2 bench tasks (optional; app or real printer unless marked):**
- Name every part on a drawn printer, then on a real one (yours or a makerspace's, switched off and cool). **Real world part needs printer access.**
- Watch the start of a print and write down, in order, what the printer does before the first line of plastic (homing, heating, the priming line).
- Run the heat-break fan failure on the virtual printer and watch the jam form. **App only.**

---

# Chapter 3: Slicing: From Model to Layers

## Section 3.1: Layers

**3.1.1 What a slicer does**
- **Goal:** Describe a slicer's job: cut the model into layers and plan every line of each one.
- **Key concept:** For each layer the slicer plans walls, then fills the inside, then decides travel moves between them. Settings are saved as a profile for each printer and material.
- **Analogy:** The sliced loaf, plus a note on each slice saying where the butter goes.
- **Interaction:** Live simulation: the layer-slicing slider again, now showing each layer's planned lines in color (outer wall, inner wall, infill, travel).
- **Misconception:** "Slicing only cuts the model; the printer decides how to fill each layer."

**3.1.2 Layer height and the staircase**
- **Goal:** Predict how layer height changes surface smoothness and print time.
- **Key concept:** Curves and gentle slopes become small steps. Thinner layers make smaller steps but take longer: halving the height roughly doubles the time. With a 0.4 mm nozzle, layers of about 0.1 to 0.3 mm work, and 0.2 mm is a common default. Layers above about three-quarters of the nozzle size start to bond poorly.
- **Analogy:** Contour lines on a hiking map, or building a ramp out of stairs: shallow slopes show the steps most.
- **Interaction:** Live simulation (a layer-height slider on a dome, with print time shown) plus estimate.
- **Misconception:** "Visible layer lines mean something is wrong with the printer", and "thinner layers are always better".

## Section 3.2: The shell and the inside

**3.2.1 Walls (perimeters)**
- **Goal:** Explain that a print is a hollow shell with a pattern inside, and that walls carry most of the strength.
- **Key concept:** Walls are the loops traced around each layer's outline; 2 to 4 are common. Adding a wall usually strengthens a part more than adding the same plastic as infill.
- **Analogy:** A cardboard box: the sides do the work; whatever is inside just keeps them apart.
- **Interaction:** Live simulation (a wall-count slider with a cross-section view and a bend-test meter).
- **Misconception:** "Prints are solid plastic all the way through."

**3.2.2 Top and bottom layers**
- **Goal:** Choose enough solid layers to close the top and bottom of a part cleanly.
- **Key concept:** Solid layers cover the open infill. Too few and the top sags into the gaps ("pillowing") or shows holes. A thickness of about 0.8 to 1.2 mm (four to six layers at 0.2 mm) is a common start.
- **Analogy:** Laying a lid over a grid of sticks: one thin sheet dips between the sticks; several stacked sheets lie flat.
- **Interaction:** Predict-then-observe (two top layers versus five over sparse infill).
- **Misconception:** "One top layer closes the top."

**3.2.3 Infill percentage**
- **Goal:** Weigh infill against strength, time and plastic.
- **Key concept:** Infill percentage is how much of the inside is filled. 10 to 20% suits most display parts; 30 to 50% suits many working parts. Strength rises more slowly than time and plastic do.
- **Analogy:** A hollow-core interior door: a light honeycomb of cardboard inside, stiff skins outside.
- **Interaction:** Live simulation (an infill slider with three meters: strength, time, plastic) plus estimate.
- **Misconception:** "100% infill is always best."

**3.2.4 Infill patterns**
- **Goal:** Pick an infill pattern for a job and say which directions it is strong in.
- **Key concept:** Lines and grid are quick; gyroid and cubic are strong in many directions; honeycomb is stiff but slow. Some patterns are much stronger one way than another.
- **Analogy:** A garden trellis: stiff along its slats, floppy if you push it diagonally.
- **Interaction:** Live simulation (choose a pattern, then drag a load arrow around; the strength meter changes with direction).
- **Misconception:** "More infill always means stronger in every direction."

## Section 3.3: Supports and adhesion helpers

**3.3.1 Why supports exist**
- **Goal:** Find the parts of a model that need something underneath them.
- **Key concept:** Each layer must sit on the layer below. Anything that starts in mid-air needs a temporary support structure, removed afterward.
- **Analogy:** Bricklaying: scaffolding under an arch until the mortar sets.
- **Interaction:** Spot the fault: tap every region of a model that would print in mid-air; the app then shows the supports a slicer would add.
- **Misconception:** "The printer can print any shape if the settings are right."

**3.3.2 Support settings: easy to remove versus a clean surface**
- **Goal:** Explain the trade-off between how easily supports come off and how good the surface above them looks.
- **Key concept:** A small gap between support and part (often about one layer) makes removal easy but leaves a rougher underside. Interface layers improve that surface. Tree supports touch the part in fewer places.
- **Analogy:** Scaffolding bolted to a wall versus scaffolding standing a finger's width away: one is firmer, the other leaves no marks.
- **Interaction:** Live simulation (a support-gap slider with two meters: ease of removal and underside quality).
- **Misconception:** "Supports should be as strong and as close as possible."

**3.3.3 Skirt, brim and raft**
- **Goal:** Choose between a skirt, a brim and a raft for a given part.
- **Key concept:** Skirt: a loop around the part that primes the nozzle, not touching it. Brim: a thin flat ring joined to the part's base to widen its grip. Raft: a whole platform printed first, with the part on top; uses more plastic and leaves a rougher bottom.
- **Analogy:** Skirt: scribbling on scrap paper to get a pen flowing. Brim: snowshoes, spreading the grip. Raft: a shipping pallet under a crate.
- **Interaction:** Match pairs, then categorize parts (none needed, brim, raft).
- **Misconception:** "A raft is always the safest choice."

## Section 3.4: Paths that shape the print

**3.4.1 Seams**
- **Goal:** Explain the small line or bump where each wall loop starts and ends, and choose where it goes.
- **Key concept:** Each loop has to start somewhere. Seams can be lined up (one neat line), hidden in a sharp corner, placed at the back, or scattered at random (no line, but small bumps everywhere).
- **Analogy:** The seam on a shirt sleeve: every sleeve has one; a tailor chooses where it shows least.
- **Interaction:** Live simulation (pick a seam setting on a vase and a box; see the result from the front).
- **Misconception:** "The line down the side of my print means something broke."

**3.4.2 Speed and the melt limit**
- **Goal:** Explain why printing faster eventually starves the nozzle.
- **Key concept:** A hot end can only melt so much plastic per second (its flow limit, in cubic millimeters per second). Faster moves, wider lines or thicker layers all ask for more. Past the limit, lines come out thin and weak.
- **Analogy:** A coffee machine that brews a fixed amount per minute: walking faster with your cup under it does not get you more coffee.
- **Interaction:** Live simulation (a speed slider with a flow gauge that turns red past the limit; lines thin out) plus numeric entry (flow = speed × line width × layer height).
- **Misconception:** "Speed is limited only by how fast the motors can move."

**3.4.3 Retraction and travel**
- **Goal:** Explain why the printer pulls the filament back before moving across a gap.
- **Key concept:** Melted plastic keeps oozing. Retraction pulls the filament back a little to relieve pressure before a travel move. Too little leaves strings; too much can grind the filament or pull soft plastic up where it jams.
- **Analogy:** Easing off a frosting bag and lifting before moving to the next cupcake, so you do not drag a trail across the tray.
- **Interaction:** Live simulation (a retraction-distance slider; strings between two towers shrink, then a jam warning appears at the extreme).
- **Misconception:** "More retraction is always better."

**3.4.4 Reading the preview before printing**
- **Goal:** Check a slicer preview for problems before wasting a print.
- **Key concept:** Scroll through the layers; look for features that disappeared (too thin), islands that start in mid-air, missing supports, and a sensible time and weight estimate.
- **Analogy:** Proofreading a letter before printing fifty copies.
- **Interaction:** Spot the fault in previews (a thin fin that vanished, a floating island, a missing brim on a tall thin part).
- **Misconception:** "If the slicer gave no warning, the file is fine."

**Checkpoint:** slicing, layer height and time, walls, top and bottom, infill amount and pattern, supports, skirt, brim and raft, seams, flow limit, retraction, reading previews.

**Chapter 3 bench tasks (optional; app or real printer unless marked):**
- Slice the same small bracket three ways (fast, balanced, strong) and compare time and plastic.
- Print a hollow cube with 0% infill and two top layers, then with five. Compare the tops. (A printing service can do this if it lets you upload your own settings, which few do.)
- Print a part with too few walls and squeeze it until it breaks. **App only.**

---

# Chapter 4: Heat, Materials and Safety

## Section 4.1: Heat

**4.1.1 The temperature window**
- **Goal:** Predict what happens when the nozzle is too cold or too hot for a filament.
- **Key concept:** Too cold: thin lines, weak layer bonds, a clicking extruder. Too hot: oozing, strings, blobs, sagging detail. Each filament has a window, not a single number; brands print theirs on the spool. PLA is typically about 190 to 220 °C.
- **Analogy:** Warming honey: cold, it barely pours; warm, it flows nicely; very hot, it runs everywhere and will not hold a shape.
- **Interaction:** Live simulation: the **temperature-versus-stringing slider**, with a second meter for layer bond strength.
- **Misconception:** "There is one correct temperature for each material."

**4.1.2 Cooling: setting each line in place**
- **Goal:** Explain what the part-cooling fan does and when to turn it down.
- **Key concept:** Blowing air on fresh plastic makes it firm quickly, so overhangs and small details hold their shape. Too much cooling weakens the bond between layers and causes warping in materials such as ABS. PLA likes strong cooling; PETG moderate; ABS and ASA little or none.
- **Analogy:** Dripping candle wax: on a cold surface it sets where it lands; on a warm one it runs.
- **Interaction:** Live simulation (a fan slider with an overhang droop meter and a layer bond meter moving in opposite directions).
- **Misconception:** "More cooling always makes a better print."

**4.1.3 After printing: when plastic softens**
- **Goal:** Say why a PLA part can sag in a hot car without ever melting.
- **Key concept:** The glass transition temperature: well below melting, the plastic turns from rigid to bendy. PLA softens around 55 to 60 °C; PETG around 75 to 80 °C; ABS and ASA around 100 °C. A car interior in summer can pass 60 °C.
- **Analogy:** A chocolate bar in a warm pocket: not melted, still solid, but it bends.
- **Interaction:** Categorize uses (fine for PLA, choose something else).
- **Misconception:** "Plastic only fails when it melts."

## Section 4.2: Materials

**4.2.1 PLA: the easy starter**
- **Goal:** Explain why PLA is the default for beginners and where it falls short.
- **Key concept:** Prints at low temperature, shrinks little, barely smells, needs little or no bed heat (about 50 to 65 °C helps). Stiff but brittle; softens in heat; slowly weakens outdoors.
- **Analogy:** The pencil of materials: forgiving and good for most first attempts, not what you would sign a contract with.
- **Interaction:** Multiple choice plus categorize (a good PLA job or not).
- **Misconception:** "PLA is weak junk", and "PLA will biodegrade on my shelf." (It needs industrial composting conditions.)

**4.2.2 PETG: tougher and stringier**
- **Goal:** Say what PETG adds over PLA and what it asks in return.
- **Key concept:** Tougher, bends before it breaks, handles more heat and water. Typically about 220 to 250 °C with a bed around 70 to 85 °C. Strings more, and can bond so well to smooth PEI or glass that it tears the surface; a release layer (such as glue stick) helps.
- **Analogy:** A rubber spatula versus a wooden spoon: it gives a little rather than snapping.
- **Interaction:** Predict-then-observe (print a PETG part with PLA settings and see the strings and blobs) plus match pairs.
- **Misconception:** "PETG is stronger PLA; print it the same way."

**4.2.3 TPU: the bendy one**
- **Goal:** Explain why flexible filament needs slow speeds and a short path to the nozzle.
- **Key concept:** TPU stretches and squashes, so it buckles when pushed through a long tube or pushed fast. Direct drive and slow speeds help. Typically about 210 to 240 °C.
- **Analogy:** Pushing a cooked noodle through a straw versus a dry one.
- **Interaction:** Predict-then-observe (TPU through a Bowden tube at speed, then direct drive slowly).
- **Misconception:** "Flexible filament prints like any other, just a little slower."

**4.2.4 ABS and ASA: heat-tough, warp-prone**
- **Goal:** Say when ABS or ASA is worth the trouble and what it needs.
- **Key concept:** They handle heat (around 100 °C before softening) and ASA resists sunlight. They shrink more as they cool, so they warp and crack without a warm, draft-free enclosure; typically about 230 to 260 °C nozzle and 90 to 110 °C bed. They give off more fumes and smell, so ventilation matters more.
- **Analogy:** A soufflé: excellent results, but open the oven door and it collapses.
- **Interaction:** Live simulation (warping with a draft on, then an enclosure on).
- **Misconception:** "ABS is the 'proper' plastic, so it is always the better choice."

**4.2.5 Nylon and filled filaments, at a glance**
- **Goal:** Recognize the advanced materials and what each demands.
- **Key concept:** Nylon is very tough and slippery but absorbs water quickly and prints hot (often 240 °C and up). "Carbon fiber" and "glass fiber" filaments are plastic with short chopped fibers: stiffer, more matte, and abrasive enough to wear out a brass nozzle.
- **Analogy:** Sanding paste squeezed through a soft brass pipe: it wears the pipe from inside.
- **Interaction:** Categorize (needs a hardened nozzle, needs drying, needs an enclosure; some need more than one).
- **Misconception:** "Carbon fiber filament is as strong as a carbon fiber bike frame."

**4.2.6 Moisture: filament that drinks**
- **Goal:** Recognize the signs of damp filament and how to prevent them.
- **Key concept:** Many filaments absorb moisture from the air. In the nozzle the water boils: popping sounds, strings, rough and weak prints. Store with drying packets in a sealed box; dry in a filament dryer when needed. Nylon, TPU and PETG are the thirstiest; PLA is affected more slowly.
- **Analogy:** Crackers left open on the counter: same crackers, but they no longer behave.
- **Interaction:** Spot the fault (pick the damp-filament print from a lineup) plus multiple choice.
- **Misconception:** "Filament keeps forever on the spool."

## Section 4.3: Safety

**4.3.1 Fumes, particles and ventilation**
- **Goal:** Set up printing so you breathe as little of its emissions as practical.
- **Key concept:** Melting any plastic releases ultrafine particles and some vapors; ABS and ASA release noticeably more than PLA. Research is still ongoing, so the sensible approach is caution: print in a ventilated room, not a bedroom, and use an enclosure with a filter for ABS and ASA.
- **Analogy:** Cooking with oil: harmless in a ventilated kitchen, not something to do in a closed bedroom every night.
- **Interaction:** Categorize setups (fine, improve it, avoid).
- **Misconception:** "PLA smells sweet, so whatever a printer gives off is safe."

**4.3.2 Heat, fire and leaving it alone**
- **Goal:** Decide when it is reasonable to leave a printer running.
- **Key concept:** Hot nozzle, hot bed and mains power. Thermal runaway protection (checked in firmware) is the main safeguard. Watch new printers and new settings; keep the area clear of anything that burns; a smoke alarm near the printer.
- **Analogy:** A slow cooker: designed to run unattended, but only after you trust it and with nothing flammable beside it.
- **Interaction:** Categorize scenarios (fine, take care, never).
- **Misconception:** "The printer will always switch itself off if anything goes wrong."

**Checkpoint:** temperature windows, cooling, softening temperature, each material's strengths and demands, moisture, ventilation, fire safety.

**Chapter 4 bench tasks (optional; app or real printer unless marked):**
- Pick the material for five jobs (a plant pot outdoors, a phone stand, a bumper, a car vent clip, a gear) and print one. (A printing service is a good fit for the non-PLA ones.)
- Leave a small PLA part on a sunny car dashboard for an afternoon and look for sagging. **Real world only.**
- Print PETG at PLA settings, and TPU through a long Bowden tube at speed. **App only.**

---

# Chapter 5: The First Layer and Calibration

## Section 5.1: The first layer

**5.1.1 Why the first layer is everything**
- **Goal:** Explain why most failed prints trace back to the first layer.
- **Key concept:** Everything stands on it. If it does not grip, the part shifts or peels; if it is uneven, the flaw is built into every layer above. Slicers usually print it a little thicker, wider and slower than the rest, to forgive small bumps in the bed and grip better.
- **Analogy:** Bricklaying: a crooked first course makes a crooked wall, however carefully the rest is laid.
- **Interaction:** Predict-then-observe (three first layers, then the finished parts each led to).
- **Misconception:** "If the first layer is a bit off, the rest of the print will make up for it."

**5.1.2 Leveling and bed maps**
- **Goal:** Explain how the nozzle is kept the same tiny distance from the bed everywhere.
- **Key concept:** Leveling (tramming) adjusts the bed's corners so it is parallel to the nozzle's path. Many printers also probe a grid of points and build a bed map, then nudge Z up and down as they print to follow small bumps.
- **Analogy:** Shimming a wobbly table, then following a contour map of the bumps you could not shim out.
- **Interaction:** Live simulation (turn corner knobs while a drawn sheet of paper shows drag under the nozzle; then view the bed map as a color grid).
- **Misconception:** "Automatic bed leveling means I never have to level the bed."

**5.1.3 Z offset: how much squish**
- **Goal:** Judge from a picture of a first layer whether the nozzle is too high, right, or too low.
- **Key concept:** Z offset sets the exact gap. Too high: round, separate lines that lift. Right: flat lines that just touch. Too low: thin, see-through lines, rough ridges, and a scraping sound, or nothing comes out at all.
- **Analogy:** Spreading peanut butter: knife held too high leaves lumps; pressed too hard, it scrapes the bread bare.
- **Interaction:** Live simulation (a Z-offset slider showing a cross-section of the first lines) plus spot the fault on drawn first layers.
- **Misconception:** "Closer is always better for grip."

**5.1.4 Making it stick: a clean, matched surface**
- **Goal:** Get parts to stay put while printing and release afterward.
- **Key concept:** Skin oils from fingertips stop plastic gripping: wash with dish soap or wipe with isopropyl alcohol. Match surface to material (PETG on smooth PEI needs a release layer). Many sheets release parts when cooled or flexed.
- **Analogy:** Tape on a greasy window: the tape is fine; the surface is the problem.
- **Interaction:** Categorize fixes (helps grip, helps release, makes it worse).
- **Misconception:** "More glue stick fixes any sticking problem."

**5.1.5 Why corners lift: shrinkage and warping**
- **Goal:** Explain why corners peel up, and choose fixes that address the cause.
- **Key concept:** Plastic shrinks as it cools. Each new layer cools on top of the last and pulls inward; the pull concentrates at sharp corners. Fixes reduce the pull (warm enclosure, less draft, less cooling for ABS, rounded corners) or increase the grip (brim, clean bed, right bed temperature).
- **Analogy:** A strip of paper with glue painted on one side curls as the glue dries and tightens.
- **Interaction:** Live simulation (toggles for material, draft, enclosure, brim and corner shape; a lift meter on each corner).
- **Misconception:** "Warping means the bed is not hot enough." (Bed heat is one factor of several.)

## Section 5.2: Measuring and calibration

**5.2.1 Calipers: measuring to a tenth**
- **Goal:** Measure outside, inside and depth sizes with digital calipers.
- **Key concept:** Outside jaws, inside jaws and the depth rod; zero with jaws closed; close gently and keep the jaws square to the part. Good to about 0.02 to 0.05 mm, far finer than a ruler.
- **Analogy:** A ruler with a gentle hand built in: it holds the part the same way every time.
- **Interaction:** **Virtual calipers (new)**: measure drawn parts, including one deliberate trap where squeezing changes the reading.
- **Misconception:** "Squeezing harder gives a more accurate reading", and "a ruler is close enough".

**5.2.2 Calibration: checking the printer's assumptions**
- **Goal:** Put the main calibration checks in a sensible order.
- **Key concept:** The slicer assumes the printer moves and pushes exactly as told. Check mechanics first (loose belts, wobbly parts), then extrusion amount, then temperature, then retraction, then dimensions. Change one thing at a time.
- **Analogy:** Tuning a guitar: fix the loose tuning peg before you fine-tune the strings.
- **Interaction:** Ordering, with "why this comes before that" feedback.
- **Misconception:** "Calibration is a one-time setup step."

**5.2.3 Does 100 mm in mean 100 mm?**
- **Goal:** Check and correct how much filament the extruder really pushes.
- **Key concept:** Mark the filament 120 mm above the extruder, ask for 100 mm, measure what is left. If only 95 mm went in, the extruder setting is scaled by 100 ÷ 95. Then a fine "flow" adjustment in the slicer tunes the result for each filament.
- **Analogy:** Checking a measuring cup against a kitchen scale before you trust your recipes.
- **Interaction:** Numeric entry (calculate the new setting from a measured result), with feedback for the common slip of dividing the wrong way.
- **Misconception:** "If prints look fine, the extruder must be pushing the right amount", and "fix it with flow alone".

**5.2.4 Test towers: temperature and retraction**
- **Goal:** Read a test tower to choose the best setting for a spool.
- **Key concept:** A tower printed in bands, each band at a different setting. Look at strings, overhangs, bridges and surface in each band; choose the band that balances them, not the extreme.
- **Analogy:** Tasting a sauce at each stage of reducing it, then picking the stage you like.
- **Interaction:** Graph reading on a drawn tower: tap the best band and explain the choice from its features.
- **Misconception:** "The temperature printed on the spool is right for my printer, so testing is pointless."

**5.2.5 The calibration cube: what it can and cannot tell you**
- **Goal:** Measure a printed test cube and decide whether an error needs fixing, and where.
- **Key concept:** A 20 mm cube checks X, Y and Z sizes. Errors of about 0.1 mm are normal and mostly come from squish and shrinkage, not from motor settings. Changing belt steps to chase 0.1 mm usually makes things worse.
- **Analogy:** A shirt that is half a size off may need a different pattern, not a new sewing machine.
- **Interaction:** Virtual calipers (new) plus numeric entry (percentage error), then multiple choice (what, if anything, to change).
- **Misconception:** "A cube that measures 20.15 mm means the motor settings are wrong."

**Checkpoint:** first layer, leveling and bed maps, Z offset, grip and release, warping, calipers, calibration order, extruder check, test towers, the cube.

**Chapter 5 bench tasks (optional; app or real printer unless marked):**
- Print a single-layer square and judge the squish against the lesson pictures. **Needs printer access.**
- Mark and measure 100 mm of extrusion; calculate the correction. **Needs printer access.**
- Print a temperature tower for one spool and choose a setting. **Needs printer access.**
- Print a 20 mm calibration cube and measure it. (A printing service can print it; you measure.)
- Measure five household objects with calipers. **Real world only.**

---

# Chapter 6: Troubleshooting by Reasoning

## Section 6.1: A method

**6.1.1 Read the failure before reaching for a fix**
- **Goal:** Narrow a failure to one printer system by asking where, when and what pattern.
- **Key concept:** Where on the part (one spot, every layer, one height). When (from the start, partway, near the end). What pattern (regular, random, sudden). The answers point to motion, extrusion, temperature, adhesion, or the model and settings.
- **Analogy:** A doctor asking where it hurts and when it started before prescribing anything.
- **Interaction:** Categorize symptoms by the system most likely behind them.
- **Misconception:** "A failed print means a broken printer." (Most failures are settings, material or the first layer.)

**6.1.2 Change one thing at a time**
- **Goal:** Plan a test that will actually show what fixed the problem.
- **Key concept:** Change one setting, print a small test that shows the problem, compare, write it down.
- **Analogy:** If you change the oven temperature and the baking time at once and the cake improves, you do not know which helped.
- **Interaction:** Multiple choice (pick the best next test) plus ordering.
- **Misconception:** "Apply every fix from the internet at once and see if it works."

## Section 6.2: The common failures

Each lesson in this section opens with a drawing of a failed print. You diagnose it first; the lesson then explains the reasoning.

**6.2.1 Stringing**
- **Goal:** Trace thin hairs between parts of a print to their cause.
- **Key concept:** Plastic oozes during travel moves. Causes, in order of likelihood: nozzle too hot, damp filament, too little retraction, slow travel.
- **Analogy:** Melted cheese stretching between a pizza slice and the pan.
- **Interaction:** Spot the fault, then the temperature-versus-stringing slider to test your guess.
- **Misconception:** "Stringing always means retraction is too low."

**6.2.2 Under-extrusion**
- **Goal:** Follow the filament's path to find why too little plastic is coming out.
- **Key concept:** Gaps between lines, thin walls, weak parts. Walk the path: tangled spool, grinding extruder gear, partial clog, too fast for the melt limit, too cold, wrong filament size setting.
- **Analogy:** Low water pressure at a tap: you check from the main valve to the faucet, not just the faucet.
- **Interaction:** Trace the path: follow the filament from spool to nozzle and tap each suspect; each tap shows what that cause would look like.
- **Misconception:** "Just turn up the flow." (That hides a clog or a speed problem instead of fixing it.)

**6.2.3 Too much plastic: over-extrusion and elephant's foot**
- **Goal:** Tell general over-extrusion from a flared bottom edge, and fix each.
- **Key concept:** Over-extrusion: blobby walls, rough tops, oversized parts; check flow and extruder calibration. Elephant's foot: only the first few layers bulge out, because they are squished and kept soft by the warm bed; raise the Z offset slightly, lower the bed temperature a little, or add a small chamfer to the bottom edge in CAD.
- **Analogy:** Elephant's foot is like the bottom of a stack of fresh pancakes, spreading under the weight and warmth.
- **Interaction:** Spot the fault, then virtual calipers (new) to measure the flare.
- **Misconception:** "A flared bottom means the whole part is over-extruded."

**6.2.4 Layer shifts**
- **Goal:** Explain why the top of a part can be offset sideways from the bottom, all at once.
- **Key concept:** A motor skipped steps and the printer never knew (2.1.2). Causes: the nozzle hit a curled-up edge, a loose belt or pulley, moves too fast or too forceful, or something snagging the head or bed.
- **Analogy:** The pace-counter in the dark room bumping a chair: every step after the bump is off by the same amount.
- **Interaction:** Predict-then-observe (introduce a snag at layer 40), then spot the fault.
- **Misconception:** "The file must be wrong", or "the shift is random and cannot be prevented".

**6.2.5 Lifting, detaching and spaghetti**
- **Goal:** Connect a print that turned into a tangle to the moment it came loose.
- **Key concept:** If a part lifts or breaks free, the printer keeps going in mid-air. Look at the base: warped corners point to shrinkage; a clean underside points to grip; a thin tall part knocked over points to a narrow base (add a brim).
- **Analogy:** A tent pegged at one corner in a gust: once one corner goes, the rest follows.
- **Interaction:** Spot the fault plus categorize (shrinkage, grip, tipping).
- **Misconception:** "Spaghetti means the printer malfunctioned."

**6.2.6 Clogs and heat creep**
- **Goal:** Recognize a jam and reason about where it is.
- **Key concept:** Signs: clicking extruder, nothing coming out, a print that stops partway up. Causes: plastic softening too high up (heat creep: failed heatsink fan, long retractions, a hot room), debris, or the nozzle pressed into the bed. Clearing is covered in 9.3.2.
- **Analogy:** The frozen fruit bar in the funnel again: softened too far up, it bends and wedges instead of pushing.
- **Interaction:** Spot the fault plus multiple choice (which clue points to heat creep).
- **Misconception:** "A clog means the nozzle is ruined and must be replaced."

**6.2.7 Ringing (ghosting)**
- **Goal:** Explain the faint ripples that appear just after sharp corners.
- **Key concept:** When the head or bed changes direction quickly, the frame vibrates for a moment and the wall records the wobble. Lower speed and acceleration, tighten belts, add stiffness, or use a printer feature that cancels vibration.
- **Analogy:** Water sloshing in a bucket after you stop walking suddenly.
- **Interaction:** Live simulation (an acceleration slider; ripples after a corner shrink) plus spot the fault.
- **Misconception:** "The ripples are a texture in the filament."

**Checkpoint:** a mixed set of drawn failed prints. For each: name the failure, the most likely cause, and the one change you would test first.

**Chapter 6 bench tasks (optional; app or real printer unless marked):**
- Diagnose a set of ten virtual failed prints, testing each guess on the virtual bench. **App only.**
- Collect every failed print you produce or find at a makerspace, label each with its cause, and photograph them as your own reference. **Real world only.**
- Print a stringing test (two thin towers), adjust one setting, print again. **Needs printer access.**

---

# Chapter 7: Beginner CAD

The lessons are tool-agnostic. Free options at the time of writing include **Tinkercad** (browser-based, builds by combining ready shapes), **Onshape** (browser-based, sketch-and-feature modeling, free plan for public hobby work) and **Fusion** (desktop, free personal-use license with limits). These are examples only; terms change. The ideas below apply in all of them.

## Section 7.1: Thinking in CAD

**7.1.1 What CAD is, and the two styles**
- **Goal:** Say what CAD does and tell the two beginner styles apart.
- **Key concept:** CAD (computer-aided design) builds exact shapes with exact sizes. Block style: combine ready-made shapes. Sketch-and-feature (parametric) style: draw a flat outline with sizes, then turn it into a solid, keeping a history you can edit.
- **Analogy:** Building with toy bricks versus drawing a plan with a ruler and then building from it.
- **Interaction:** Match pairs (style, strength, example) plus categorize parts (easier in which style).
- **Misconception:** "CAD is drawing a picture of the object", and "CAD needs expensive software".

**7.1.2 Sketches: flat outlines with exact sizes**
- **Goal:** Draw a rectangle and fix its size and position with dimensions.
- **Key concept:** A sketch is a 2D outline on a flat plane. Dimensions and constraints (this line is horizontal, these are equal) pin it down so it cannot drift.
- **Analogy:** A cookie-cutter outline with every measurement written along its edges.
- **Interaction:** **Shape builder (new)**: draw a 60 × 40 mm rectangle and place it 10 mm from the origin.
- **Misconception:** "Drag it until it looks about right."

**7.1.3 Extrude: from flat to solid**
- **Goal:** Turn a sketch into a solid, and cut a pocket the same way.
- **Key concept:** Extrude pushes a sketch straight out to a height. Extruding a cut removes material. (Revolve, spinning a sketch around an axis, is mentioned as a preview.)
- **Analogy:** Pushing modeling dough through a shaped hole: the shape of the hole, as long as you like.
- **Interaction:** Shape builder (new): make a 60 × 40 × 15 mm block, then cut a 50 × 30 × 12 mm pocket into it.
- **Misconception:** "Every 3D shape has to be sculpted freehand."

**7.1.4 Combining shapes: join, cut, intersect**
- **Goal:** Predict the result of joining, subtracting and intersecting two shapes.
- **Key concept:** Boolean operations. Join keeps both. Cut removes one from the other. Intersect keeps only the overlap. A hole is a cut, not something drawn on.
- **Analogy:** Cookie dough: press two pieces together; stamp a shape out with a cutter; keep only where two cutters overlapped.
- **Interaction:** Predict-then-observe (choose the result picture) plus shape builder (new).
- **Misconception:** "A hole is a shape you add."

## Section 7.2: Making it real

**7.2.1 Fillets and chamfers**
- **Goal:** Round or bevel edges, and say why an inside corner should never be perfectly sharp.
- **Key concept:** A fillet rounds an edge; a chamfer cuts it at an angle. Sharp inside corners concentrate stress and crack first. (Chapter 8 adds which one prints better on downward-facing edges.)
- **Analogy:** A paper sheet with a sharp crease tears at the crease; a gentle curve does not.
- **Interaction:** Live simulation (load a bracket; stress shading at a sharp versus rounded inside corner).
- **Misconception:** "Rounded edges are only for looks."

**7.2.2 Measure first, and name your sizes**
- **Goal:** Build a part from measured sizes so that changing one number updates the design.
- **Key concept:** Measure the real object with calipers. Store key sizes as named values (wall = 2 mm, battery length = 49 mm) and build from those. This is "design intent".
- **Analogy:** A recipe written per person ("200 g of rice per guest") scales to any party; one written for exactly six does not.
- **Interaction:** Shape builder (new) with a named-value slider: change one size and watch the box follow.
- **Misconception:** "If a size changes, I redraw the part."

**7.2.3 Exporting for the slicer**
- **Goal:** Export a model that will slice correctly.
- **Key concept:** Export as 3MF or STL in millimeters. Curves need enough triangles to look round. The shape must be a closed solid with no gaps in its skin ("watertight").
- **Analogy:** A balloon with a pinhole: it looks fine until you try to fill it.
- **Interaction:** Spot the fault (a coarse cylinder, a part in the wrong units, a skin with a gap).
- **Misconception:** "Export settings do not matter."

**Checkpoint:** CAD styles, sketches and dimensions, extrude and cut, booleans, fillets and chamfers, design intent, export.

**Chapter 7 bench tasks (optional; app or real printer unless marked):**
- Model a simple tray that holds three coins of your choice. (In the app: the shape builder. Real world: in any free CAD tool, then print it or have it printed.)
- Measure an object on your desk with calipers and model a stand for it. **Real world only** for the measuring.

---

# Chapter 8: Designing for Printing

## Section 8.1: Gravity and shape

**8.1.1 Overhangs and the 45° rule**
- **Goal:** Predict which slopes print cleanly without support.
- **Key concept:** Each new line can stick out about half its width past the one below and still rest on it. That works out to roughly 45° from vertical. Steeper overhangs need support; good cooling stretches the limit a little.
- **Analogy:** Stacking books so each sticks out a little past the one beneath: fine at first, until the top one has nothing under it.
- **Interaction:** Live simulation: the **overhang-angle slider**, showing the side view of an overhang sagging more as the angle grows.
- **Misconception:** "Any shape can print."

**8.1.2 Bridges**
- **Goal:** Explain why a flat span between two supports can print when a slope cannot.
- **Key concept:** A bridge is a straight line stretched between two anchored ends while it cools. Sag grows with length; strong cooling and the right speed help. Short bridges (a few centimeters on a tuned printer) are routine.
- **Analogy:** Bricklaying: a lintel over a doorway; or a rope pulled tight between two posts.
- **Interaction:** Live simulation (a bridge-length slider with sag shown) plus predict-then-observe.
- **Misconception:** "If a 60° overhang fails, a flat 90° span must be impossible."

**8.1.3 Designing out supports**
- **Goal:** Change a design so it needs no support.
- **Key concept:** Chamfer downward-facing edges instead of rounding them. Make horizontal holes teardrop-shaped. Add a thin sacrificial layer over holes that start in mid-air. Split the part, or turn it over.
- **Analogy:** A builder choosing a pointed arch over a flat ceiling so no scaffolding is needed.
- **Interaction:** Spot the fault (tap faces that need support), then multiple choice (pick the redesign).
- **Misconception:** "Supports are part of printing; design cannot avoid them."

## Section 8.2: Orientation and strength

**8.2.1 Strong along the layers, weak across them**
- **Goal:** Predict which way a printed part will snap.
- **Key concept:** Lines within a layer are continuous; layers are joined only where hot plastic met cooler plastic. Parts are usually weakest when pulled apart across the layers.
- **Analogy:** Wood grain: a plank bends along its grain and splits between its rings.
- **Interaction:** **Build-plate placer (new)**: the **print-orientation picker** with stress arrows. Place a hook on the bed three ways and see where the load tries to peel layers apart.
- **Misconception:** "A printed part is equally strong in every direction."

**8.2.2 Choosing an orientation: weighing the trade-offs**
- **Goal:** Choose an orientation that balances strength, finish, supports and time.
- **Key concept:** No orientation wins everything. Strength wants layers along the load; finish wants important faces up or vertical; supports want overhangs avoided; grip wants a large flat face down.
- **Analogy:** Packing a suitcase: the shoes, the shirt and the laptop each want a different spot, and you decide what matters most.
- **Interaction:** Build-plate placer (new) with four readouts (strength in the load direction, supports, time, look) and a stated job to optimize for.
- **Misconception:** "There is always one right orientation."

## Section 8.3: Making parts fit

**8.3.1 Why parts are not quite the CAD size**
- **Goal:** Predict whether a printed size will come out large or small, and why holes shrink.
- **Key concept:** Squished lines spread sideways, so outsides grow slightly and holes shrink. Curves in the file are flat-sided, which also tightens holes. Some materials shrink as they cool.
- **Analogy:** Piping frosting along a line on a stencil: it spreads a little to both sides, so the gap you left between lines gets smaller.
- **Interaction:** Predict-then-observe, then virtual calipers (new) on a printed test plate with pegs and holes.
- **Misconception:** "The part will come out exactly the CAD size."

**8.3.2 Clearances and fits**
- **Goal:** Choose the gap between two parts for a press fit, a sliding fit or a loose fit.
- **Key concept:** Clearance is the gap you design in. Typical starting points per side: about 0.1 mm for a press fit, about 0.2 to 0.3 mm for sliding, 0.4 mm or more for loose. Every printer differs, so print a fit test first.
- **Analogy:** A drawer in a dresser: too tight and it sticks, too loose and it rattles.
- **Interaction:** Live simulation: the **tolerance fit test**, a clearance slider on a peg and hole that reads "won't go in", "press fit", "slides" or "rattles", with the result shifting for a printer with stated quirks.
- **Misconception:** "Draw the hole the same size as the peg."

**8.3.3 Wall thickness and small details**
- **Goal:** Size walls and details so the slicer can actually print them.
- **Key concept:** Walls work best at whole multiples of the line width (for a 0.4 mm nozzle, about 0.8, 1.2 or 1.6 mm). Features thinner than one line may vanish. Tiny text needs to be large and deep enough to survive.
- **Analogy:** Drawing with a thick marker: a line thinner than the marker tip cannot be drawn at all.
- **Interaction:** Live simulation (a wall-thickness slider showing how many lines fit and where gaps appear) plus spot the fault in a preview.
- **Misconception:** "If it is in the model, the printer will print it."

**8.3.4 Threads, inserts and screws**
- **Goal:** Choose how to fasten into a printed part.
- **Key concept:** Large, coarse printed threads work; small fine ones rarely do. A screw driven into a slightly undersized hole cuts its own thread (good for a few uses). Heat-set brass inserts, pressed in with a hot tip, give reusable metal threads. A pocket can hold a nut captive.
- **Analogy:** A screw in soft wood versus a wall anchor: the anchor survives being screwed in and out many times.
- **Interaction:** Categorize jobs (printed thread, self-tapped screw, heat-set insert, captive nut).
- **Misconception:** "Printed threads work like metal ones at any size."

**8.3.5 Splitting parts**
- **Goal:** Decide where to split a part and how to rejoin it.
- **Key concept:** Split to fit the bed, to avoid supports, or to give each piece its strongest orientation. Rejoin with pins, a dovetail, screws or glue; add features that line the pieces up.
- **Analogy:** Flat-pack furniture: shipped in flat, easy pieces with dowels that make assembly line up.
- **Interaction:** Build-plate placer (new): choose a split line on a large part and see supports and strength change.
- **Misconception:** "One piece is always stronger and better."

**Checkpoint:** overhangs, bridges, avoiding supports, strength and orientation, size errors, clearances, wall thickness, fasteners, splitting.

**Chapter 8 bench tasks (optional; app or real printer unless marked):**
- Print an overhang test (slopes from 20° to 70°) and find your printer's limit.
- Print a tolerance test: pegs and holes at clearances from 0.1 to 0.5 mm. Note which pairs press, slide and rattle. **Real world only** for judging the fit.
- Redesign a supplied bracket so it prints with no supports, and confirm in the preview.

---

# Chapter 9: Strong Parts, Finishing and Care

## Section 9.1: Strong, useful parts

**9.1.1 Where strength really comes from**
- **Goal:** Make a part stronger using the settings that help most.
- **Key concept:** In rough order for most parts: orientation, number of walls, a temperature high enough for good layer bonding, then infill. Each extra gram in walls generally buys more strength than in infill.
- **Analogy:** A steel tube is nearly as stiff as a solid bar of the same size, for far less metal: strength lives at the outside.
- **Interaction:** Live simulation (walls, infill and temperature sliders with a fixed amount of plastic to spend; maximize the break load).
- **Misconception:** "More infill is the main way to make a part stronger."

**9.1.2 Loads over time: creep, heat and sunlight**
- **Goal:** Predict whether a part will still work after months in use.
- **Key concept:** Under a steady load, plastic slowly stretches (creep); PLA creeps more than PETG or ABS, and much more when warm. Sunlight weakens PLA and ABS over time; ASA resists it.
- **Analogy:** A bookshelf that is fine on day one and bowed a year later.
- **Interaction:** Categorize jobs (fine in PLA, choose another material).
- **Misconception:** "If it holds today, it will hold forever."

## Section 9.2: Finishing

**9.2.1 Removing supports and cleaning up**
- **Goal:** Remove supports and stray bits safely and cleanly.
- **Key concept:** Flush cutters, pliers, a deburring tool; cut away from your hand; wear safety glasses, since small pieces fly. Remove brims and blobs before measuring.
- **Analogy:** Taking down scaffolding from the top, not by yanking the bottom pole.
- **Interaction:** Ordering (the steps) plus categorize (safe and unsafe technique).
- **Misconception:** "Pulling supports off by hand is fine."

**9.2.2 Sanding, filling, priming and painting**
- **Goal:** Plan a finish that hides layer lines.
- **Key concept:** Start with coarse sandpaper and step to finer; sand wet to keep PLA from heating and smearing; fill with filler primer; then paint. (Vapor smoothing of ABS with solvents exists, but it involves hazardous chemicals and is not covered here.)
- **Analogy:** Refinishing a wooden table: coarse first, fine last; never the other way round.
- **Interaction:** Ordering plus multiple choice.
- **Misconception:** "Start with the finest sandpaper to avoid scratches."

## Section 9.3: Care and maintenance

**9.3.1 Routine maintenance**
- **Goal:** Keep a printer reliable with small regular checks.
- **Key concept:** Every print: clean the bed surface. Monthly or so: check belt tension and loose screws, clean dust, look at the nozzle. As the maker's manual says: lubricate rods and screws, update firmware.
- **Analogy:** Car care: you check the tires more often than you change the oil.
- **Interaction:** Categorize tasks (each print, regularly, when the manual says).
- **Misconception:** "A printer is set-and-forget."

**9.3.2 Clearing a clog and changing a nozzle safely**
- **Goal:** Plan the safe steps for clearing a jam or replacing a nozzle.
- **Key concept:** Follow the printer's manual; many hot ends are tightened while hot, using two wrenches so the heater block does not twist. A "cold pull" (heat, push filament in, cool partway, pull out) often lifts debris out. Never touch the hot block; keep wires clear.
- **Analogy:** Changing a car tire: the order of steps exists to keep you safe, not to be tidy.
- **Interaction:** Ordering plus spot the fault (an unsafe step in a list).
- **Misconception:** "Any nozzle can be unscrewed cold with one wrench."

**Checkpoint:** strength priorities, creep and heat, sunlight, support removal, finishing order, maintenance schedule, clog clearing.

**Chapter 9 bench tasks (optional; app or real printer unless marked):**
- Print two hooks with the same plastic weight, one with more walls and one with more infill; load each until it fails. (In the app: the virtual break test.)
- Sand and prime a small part through three grits. **Real world only.**
- Do a cold pull on a printer with the owner's permission. **Needs printer access.**

---

# Chapter 10: Beyond Filament, and the Capstone

## Section 10.1: Other ways to print

**10.1.1 Resin printing: light instead of heat**
- **Goal:** Explain how resin printers work and when to choose one.
- **Key concept:** SLA and MSLA printers harden a thin layer of liquid resin with light, usually from a screen below a vat; the part grows upside down from a lifting plate. Very fine detail and smooth surfaces; smaller parts; more brittle; washing and extra curing needed.
- **Analogy:** Developing a photograph one slice at a time: light turns the liquid solid only where the picture is bright.
- **Interaction:** Match pairs (filament or resin: detail, size, strength, mess, cost per part) plus predict-then-observe.
- **Misconception:** "Resin printers are just better filament printers."

**10.1.2 Handling resin safely**
- **Goal:** Set up the habits resin requires before ever opening a bottle.
- **Key concept:** Liquid resin irritates skin and can cause a lasting allergy after repeated contact: nitrile gloves every time, eye protection, good ventilation. Washing alcohol is flammable. Uncured resin must not go down a drain; cure waste in sunlight or UV light before disposing as local rules say. "Water-washable" resin is still hazardous.
- **Analogy:** Working with oil paint solvent and wet concrete at once: both fine with gloves and air, both trouble on bare skin.
- **Interaction:** Categorize steps (fine, take care, never).
- **Misconception:** "A little resin on the skin washes off and does no harm."

**10.1.3 Powder and other processes, and choosing one**
- **Goal:** Pick a process for a job from a short comparison.
- **Key concept:** Powder-bed fusion (SLS, MJF) melts nylon powder with a laser or heat; the loose powder supports the part, so almost any shape prints, with good strength. Usually ordered from a service, not done at home. Metal printing exists at industrial scale.
- **Analogy:** A sandcastle built inside a bucket of sand: the sand you did not wet holds everything up while it sets.
- **Interaction:** Categorize jobs (filament at home, resin, order a powder print from a service).
- **Misconception:** "Every shape needs supports in every process."

## Section 10.2: Capstone: an enclosure for the night-light

The capstone designs a case for the battery night-light from Electronics lesson 10.1.5: a 9 V battery, a light sensor, an LED and a small breadboard or board. Learners who did not build it get a drawn set of parts with stated sizes (a 9 V battery is roughly 48 × 26 × 17 mm, but the lesson always says "measure yours").

**10.2.1 Requirements before shapes**
- **Goal:** Write down what the enclosure must do before modeling anything.
- **Key concept:** Must: hold every part without rattling, let the sensor see room light, let the LED shine out, allow the battery to be changed, give access to any switch. Nice to have: looks, wall mounting. One subtle requirement: the sensor must not see the LED's own light, or the light can switch itself off as it comes on (a link to hysteresis in Electronics 9.3.3).
- **Analogy:** Writing a packing list before buying a suitcase.
- **Interaction:** Categorize (must or nice to have), then virtual calipers (new) on each part.
- **Misconception:** "Start by modeling the box, and work out what goes inside later."

**10.2.2 Design the box**
- **Goal:** Model a base and lid that meet the requirements.
- **Key concept:** Named sizes from measurements; walls at a multiple of line width (for example 1.6 mm); about 0.3 to 0.5 mm clearance around the battery; a slot or ledges for the board; a hole or window for the sensor, shielded from the LED; a thin wall of light-colored plastic as a diffuser for the LED; a lid fit chosen from the Chapter 8 test.
- **Analogy:** A custom foam insert in a camera case: every pocket the shape of what goes in it, plus a finger's room.
- **Interaction:** Shape builder (new), graded on the requirements list.
- **Misconception:** "Make every gap tight so nothing moves." (Then nothing fits either.)

**10.2.3 Plan the print**
- **Goal:** Choose orientation, material and settings for each piece.
- **Key concept:** Print each part open side up so no supports are needed; chamfer the lid's lip; PLA is fine indoors because a 9 V night-light circuit barely warms; walls and top layers chosen for stiffness; check the preview for vanished thin features.
- **Analogy:** Reading the whole recipe before turning the oven on.
- **Interaction:** Build-plate placer (new), then the virtual print bench (new) preview check.
- **Misconception:** "Default settings are right for any part."

**10.2.4 Print, test-fit, revise**
- **Goal:** Use a quick test print to catch fit problems before printing the whole enclosure.
- **Key concept:** Print just the lid's rim and a thin slice of the base first. Measure, adjust one named size, reprint. Two or three rounds is normal, not failure.
- **Analogy:** Trying on a tailored jacket before the final stitching.
- **Interaction:** Spot the fault (a set of drawn test-fit results) plus numeric entry (the size change to make).
- **Misconception:** "If the first version does not fit, the design has failed."

**Checkpoint:** process comparison, resin safety, and a review of the whole course through the capstone's decisions.

**Chapter 10 bench tasks (optional; app or real printer unless marked):**
- Print the night-light enclosure and fit the circuit inside. (A printing service works for the final version once the fit is settled.)
- Print a lid-fit test ring first. **Real world only** for judging the fit.
- If a makerspace has a resin printer, watch a print and its washing and curing. Do not handle resin without gloves and the space's own safety briefing. **Real world only.**

---

# Appendix: Equipment and costs

Everything here is optional. The whole course runs in the app with nothing at all. Prices are rough US figures at the time of writing and change often.

**Four ways to do the real-world tasks**

| Route | Typical cost | What you can do | What you cannot |
|---|---|---|---|
| App only | Free | Every lesson and every task not marked "real world only" | Hold a real part |
| Library or makerspace | Often free, or a small fee per print, per gram or per hour | Most tasks; sometimes calibration, if staff allow setting changes | Sometimes limited to PLA and preset settings |
| Online printing service | Pay per part plus shipping; a small part often costs about $10 to $30 delivered | Finished designs in many materials, including nylon and resin | Calibration, test towers, anything needing setting changes |
| Your own printer | About $200 to $400 for a well-reviewed beginner filament printer | Everything | Nothing; but it needs space, ventilation and upkeep |

**Small kit for real-world tasks**

| Item | Notes | First used |
|---|---|---|
| Digital calipers | A basic 150 mm (6 in) model, about $15 to $30 | Ch. 5 |
| PLA filament, 1 kg | About $15 to $25; any common color (light colors show detail best) | Ch. 3 |
| PETG filament (optional) | Similar price; for Chapter 4 comparisons | Ch. 4 |
| Flush cutters and a deburring tool | For supports and edges, about $10 to $20 together | Ch. 9 |
| Safety glasses | For cutting supports and clearing jams | Ch. 9 |
| Isopropyl alcohol and dish soap | Cleaning the bed | Ch. 5 |
| Glue stick | A release or grip layer, depending on surface | Ch. 5 |
| Sealed box with drying packets | Filament storage | Ch. 4 |
| Sandpaper (several grits) and filler primer | Finishing | Ch. 9 |
| Smoke alarm near the printer | If you own a printer | Ch. 1 |
| Nitrile gloves | Only if you ever handle resin | Ch. 10 |

---

# Decisions for you

1. **Size:** 90 lessons, about 6 hours. If that is more than you want before Robotics, Chapter 9 and Section 10.1 are the natural ones to make optional.
2. **Order:** troubleshooting (Chapter 6) comes before CAD and design (Chapters 7 and 8), on the assumption that you will meet failed prints before you design your own parts. If you mainly want to design things, CAD and design could move up to follow Chapter 3.
3. **Four new interaction types:** the shape builder, virtual calipers, build-plate placer and virtual print bench. The shape builder is the biggest piece of work. Chapters 1 to 6 need only virtual calipers in their lessons (the virtual print bench appears only in their optional bench tasks), so they could ship first with little new building.
4. **CAD tool:** stay tool-agnostic (as written), or name one tool for the bench tasks. Tinkercad is the gentlest start; Onshape teaches the sketch-and-extrude style the lessons use.
5. **Capstone:** the night-light enclosure assumes Electronics, with supplied sizes as a fallback. The alternative is a standalone project (such as a phone stand or a cable organizer) so the subject does not lean on Electronics at all.
6. **Units:** millimeters and °C throughout, as printers and slicers use, with °F only on first mention. Say if you would like °F shown alongside every temperature.
