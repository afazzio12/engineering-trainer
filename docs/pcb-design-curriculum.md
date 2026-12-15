# PCB Design Curriculum

The complete lesson plan for **PCB Design**, the craft of turning a working circuit into a printed circuit board: 10 chapters, 28 sections, 89 lessons. Each lesson teaches one idea in about 3 to 5 minutes, so the whole subject is roughly 6 to 7 hours of lessons plus review. It ends where Electronics ended, with the battery night-light from lesson 10.1.5, but this time as a real board you could order, solder and switch on.

**Assumed starting point:** all of Electronics. You can read a schematic, use a multimeter, size an LED resistor and explain what a comparator does. No programming is needed. Embedded Systems is helpful but not required: a few lessons mention microcontrollers as an example of a chip with many power pins, and say so when they do.

**Where you end up:** able to draw a schematic a computer can check, choose and verify footprints, place and route a small two-layer board that follows sensible rules for current, ground, decoupling and heat, produce the files a factory needs, solder the board, and bring it up safely when it arrives.

---

## Why this order

| Choice | Reason |
|---|---|
| **The physical board first** (Chapter 1), before any software | Every later rule (trace width, clearance, vias, solder mask) is a fact about copper and glass fiber. Seeing the object first makes the rules make sense. |
| **Parts and packages before schematics** (Chapter 2) | A schematic for a board is a promise about real parts. Knowing that one "transistor" comes in several shapes and pinouts makes the symbol-to-footprint link (Chapter 4) obvious rather than fussy. |
| **Placement as its own chapter** (Chapter 5), ahead of routing | Beginners rush to draw traces. Most of a good layout is decided by where the parts sit, so it gets its own lessons. |
| **Power, noise and heat after routing** (Chapter 7) | These ideas need traces, vias and a ground plane to talk about. Taught first, they would be abstract. |
| **Checking and review before manufacturing** (Chapter 8) | Mistakes are free on screen and cost money and weeks once ordered. |
| **Bring-up and the capstone together** (Chapter 10) | The capstone ends at "switch it on", so the bring-up method is taught just before it is needed. |

---

## Chapter overview

| # | Chapter | Sections | Lessons | About |
|---|---|---|---|---|
| 1 | What a PCB Is | 3 | 9 | Layers, copper, FR-4, vias, mask, silkscreen, how boards are made |
| 2 | Parts and Packages | 3 | 7 | Through-hole and surface-mount, size codes, pin 1, pinouts |
| 3 | Schematic Capture | 3 | 9 | Nets, labels, power symbols, designators, ERC, the netlist |
| 4 | Footprints | 2 | 7 | The symbol-to-footprint link, package drawings, pads and holes |
| 5 | Outline and Placement | 2 | 7 | Board shape, mounting holes, ratsnest, placing by block |
| 6 | Routing | 4 | 12 | Trace width and current, clearance, vias, ground and return paths |
| 7 | Power, Noise and Heat | 4 | 10 | Power paths, decoupling, loop area, crosstalk, copper as a heatsink |
| 8 | Rules, Mechanics and Review | 3 | 9 | Fab limits, DRC, connectors, enclosures, silkscreen, review |
| 9 | Manufacturing and Assembly | 2 | 11 | Gerbers, drill files, BOM, ordering, soldering safely and well |
| 10 | Bring-up and Capstone | 2 | 8 | Testing a new board; designing the night-light board |

Each chapter ends with a **checkpoint** (a mixed set of 10 to 15 questions from the whole chapter) and a list of **optional bench tasks**.

---

## The analogy toolkit

The Electronics water loop and height analogies still apply and are recalled where useful. Four new pictures carry most of this subject.

| Analogy | Mapping | Best for | Where it breaks |
|---|---|---|---|
| **Parking garage** | Each floor = a copper layer. The concrete slab between floors = the FR-4 insulation. Ramps and stairwells = vias. Painted lane markings = silkscreen. | Layers, vias, why traces can cross on different layers but never on the same one | Cars pick a route; current does not choose, it simply flows wherever the circuit connects. And a real via is not free: it adds a little resistance and inductance. |
| **Out-and-back trail** | Every current walks out along a trace and must walk home along ground. Slow (DC) walkers spread across any open ground. Fast walkers come home right alongside the path they went out on. A slot in the ground plane is a river they must detour around. | Return paths, ground planes, loop area, why you never slice a plane | Walkers decide where to go. Current has no preference; it divides by resistance at low speed and by inductance at high speed. The "crossover" speed is a gradual change, not a switch. |
| **Furnishing a room before running cables** | Parts = furniture. The ratsnest = strings stretched between the items that must be connected. Placement = arranging the furniture. Routing = running the real cables along the walls. | Placement, the ratsnest, grouping by block, why placement decides how hard routing will be | Strings can cross each other freely; traces on the same layer cannot. |
| **Water loop, with momentum** (from Electronics) | Trace = pipe (wider pipe, less squeeze). Decoupling capacitor = a small tank right beside the tap. Long pipe to a distant tank = long trace to a distant capacitor, slow to respond because the water has momentum (the inductor as a flywheel, lesson 8.2.2). | Trace resistance and voltage drop, decoupling, why "close" matters | Water does not radiate. Electrical loops act as antennas and couple to their neighbors through fields, which the pipes cannot show. |

---

## How to read a lesson entry

- **Goal:** what you can do after the lesson, in one sentence.
- **Key concept:** the idea and any terms, numbers or formulas introduced.
- **Analogy:** the everyday picture the lesson uses.
- **Interaction:** the main activity. Types are defined in [product-plan.md](product-plan.md), section 2. Two additions for this subject are described below and flagged **(new)** where used.
- **Misconception:** the common wrong belief the lesson is built to correct.

"Recalls 6.2.3" means the lesson leans on that Electronics lesson and opens with a one-screen refresher rather than re-teaching it. A bare number in brackets, such as "(3.2.2)", is a lesson in this PCB course.

---

## New interaction types proposed

The Electronics interaction types cover most of this subject: multiple choice, categorize, match pairs, spot the fault, simulation with sliders, numeric entry and estimate all carry over unchanged. Two additions are needed. Both are flagged for your approval in "Decisions for you".

**1. Board editor (new).** A small, phone-sized PCB editor the app draws itself. Boards are tiny (at most about 10 parts) on a coarse grid, so everything is reachable with a thumb. It has four modes, and each lesson unlocks only the modes it needs:

| Mode | What you do | Graded on |
|---|---|---|
| **View** | Toggle layers on and off (top copper, bottom copper, mask, silkscreen, drill); tap a spot to see a side-on cross-section of the stack. | Questions about what you see |
| **Place** | Tap a part from a tray, tap the board to drop it, tap again to rotate. Ratsnest lines update live as you move parts. | Rules (inside the outline, courtyards not overlapping, connectors at an edge) and a "tangle score": total ratsnest length and crossings |
| **Route** | Drag from pad to pad; traces snap to the grid and to 45° angles. A layer button switches sides and drops a via. A width picker sets the trace width. | Every connection made, no shorts, widths and clearances within the lesson's rules. Never on matching a single "correct" layout |
| **Check** | Press "Check" to run a simplified design rule check. Each error is highlighted and has its own "why" explanation, written to the same feedback standard as every other answer. | Finding and fixing each error |

**2. Schematic builder, extended.** The existing schematic builder gains net labels, power symbols, reference designators and an **ERC button** that runs a simplified electrical rule check with explained errors. It is an extension of an existing type rather than a new one.

Until the board editor is built, lessons that need it can fall back to static drawings with spot-the-fault and multiple choice. That is noted as a build-order option, not a plan.

---

## Bench tasks: three ways

Bench tasks are open-ended and always optional. In this subject the "bench" is mostly a design tool, so the two Electronics modes become three:

- **In the app**, in the board editor or the extended schematic builder. The app checks the result. Boards are deliberately small.
- **In KiCad**, the free, open-source design suite, on the Mac. KiCad does not run on iPhone or iPad. You report how it went ("done", "skipped", or "stuck, show me why").
- **For real**: ordering a board from a factory, soldering it, testing it. Costs money and has safety rules (lesson 9.2.1).

Markers:

- Unmarked tasks can be done in the app **or** in KiCad.
- **KiCad only:** needs a full design tool (for example, a 3D view or a real factory's rule set).
- **Real world only:** needs physical parts, a soldering iron or an order.
- **Costs money:** involves buying boards or parts. Prices given are rough and change often.

The lessons themselves never require KiCad. They teach ideas that apply in any tool (KiCad, Altium, EasyEDA, Fusion's electronics workspace and others), and name the KiCad term only where it differs from the general one.

---

# Chapter 1: What a PCB Is

## Section 1.1: From breadboard to board

**1.1.1 Why breadboards don't last**
- **Goal:** Explain what a printed circuit board gives you that a breadboard cannot.
- **Key concept:** A PCB replaces loose jumper wires and spring contacts with copper paths fixed to a rigid sheet. Gains: reliability, small size, repeatability (a hundred identical copies), and parts too small for a breadboard. Recalls 2.2.1.
- **Analogy:** A camping trip's tent and guy ropes versus a house: the tent goes up fast and moves easily; the house is planned once and then stays exactly as built.
- **Interaction:** Predict-then-observe: a breadboard night-light is "carried in a bag"; predict which faults appear (loose wire, leg pulled from a row), then compare with the same circuit on a board.
- **Misconception:** "A PCB is just a tidier breadboard; the circuit design has to change completely to go on one." (The circuit is the same. The connections become copper.)

**1.1.2 A tour of a finished board**
- **Goal:** Name the visible features of a real board: pads, traces, vias, solder mask, silkscreen, mounting holes and the board edge.
- **Key concept:** Pads are where parts are soldered; traces are the copper "wires"; the colored coating is solder mask; the printed white text is silkscreen.
- **Analogy:** A town seen from the air: roads (traces), driveways (pads), road paint (silkscreen), and the green fields between (mask over bare board).
- **Interaction:** Board editor **(new)**, View mode: tap each feature on a drawn board to name it, then match pairs (feature, job).
- **Misconception:** "The green color is the board itself." (It is a thin coating; underneath is a yellowish glass-fiber sheet.)

## Section 1.2: What a board is made of

**1.2.1 Copper on a sheet of glass fiber: FR-4**
- **Goal:** Describe a basic board as copper foil bonded to an insulating core, and say why the core material matters.
- **Key concept:** FR-4: woven glass fiber in epoxy, flame-retardant (the "FR"); a standard total thickness of 1.6 mm; it must insulate, stay flat and survive soldering heat. Recalls 1.1.3 (conductors and insulators).
- **Analogy:** The parking garage: each concrete floor slab keeps one level's traffic from falling into the level below.
- **Interaction:** Board editor **(new)**, View mode: tap to see the cross-section, then categorize materials (conductor, insulator) by layer.
- **Misconception:** "The board conducts a little, so traces need to be far apart to stop leakage." (At these voltages FR-4 is an excellent insulator; spacing rules come from manufacturing limits and, at high voltage, from safety.)

**1.2.2 Copper weight: how thick is "1 ounce"?**
- **Goal:** Translate a copper weight into a thickness and explain why thickness matters.
- **Key concept:** Copper is specified by weight per square foot. 1 oz ≈ 35 µm (about 1.4 thousandths of an inch); 2 oz ≈ 70 µm. Thicker copper carries more current for the same trace width. Recalls 1.4.2 (thicker means less resistance).
- **Analogy:** Buying paint by "enough to cover a wall": the amount per area tells you how thick the coat is.
- **Interaction:** Match pairs (weight, thickness), then estimate: how many sheets of paper thick is 1 oz copper? (Roughly a third of one typical sheet.)
- **Misconception:** "1 oz copper means the board has one ounce of copper on it."

**1.2.3 One, two or four layers**
- **Goal:** Say what extra copper layers buy you, and why two layers is the usual starting point.
- **Key concept:** Layer count; top and bottom copper; inner layers in a four-layer board, often used as whole sheets of ground and power. Cost rises with layer count.
- **Analogy:** The parking garage: a one-floor lot runs out of room for crossing lanes quickly; a second floor lets lanes pass over each other.
- **Interaction:** Board editor **(new)**, Route mode: try to connect a small circuit on one layer (impossible without a crossing), then switch on the second layer.
- **Misconception:** "More layers is always better, so a beginner should start with four."

**1.2.4 Vias: holes that join layers**
- **Goal:** Explain how a trace moves from one layer to another.
- **Key concept:** A via is a small drilled hole whose wall is plated with copper, joining the layers it passes through. Through vias go all the way; other kinds exist on advanced boards.
- **Analogy:** The garage's stairwell: the only way between floors, and it takes up space on every floor it passes.
- **Interaction:** Trace the path through a two-layer drawing, tapping each via the current passes through.
- **Misconception:** "A via is just a hole; the connection is made later when you solder." (The plating is the connection, made at the factory.)

**1.2.5 Solder mask, silkscreen and surface finish**
- **Goal:** Say what each outer coating does and why bare copper pads are coated with something else.
- **Key concept:** Solder mask covers copper you do not want solder on and leaves pads open; silkscreen is printed labels; surface finish (such as HASL, a solder coating, or ENIG, a thin gold layer) protects exposed pads from oxidizing.
- **Analogy:** Masking tape when painting a room: it keeps paint (solder) only where you want it.
- **Interaction:** Board editor **(new)**, View mode with layer toggles: turn the mask off and on and predict where solder would flow, then multiple choice.
- **Misconception:** "Solder mask is decoration", or "solder mask insulates well enough to let traces touch." (It is thin and can have pinholes; never rely on it to separate copper.)

## Section 1.3: How a design becomes a board

**1.3.1 How a factory makes a board**
- **Goal:** Put the main manufacturing steps in order and link each to a design rule you will meet later.
- **Key concept:** Copper-clad sheet; drilling; plating the holes; imaging and etching away unwanted copper (subtractive); mask; silkscreen; finish; routing the outline; electrical test. Each step has limits, which become design rules (Chapter 8).
- **Analogy:** Making a stencil print: cover what you want to keep, wash away the rest.
- **Interaction:** Ordering (the steps), then match pairs (step, the rule it creates: etching → minimum trace gap; drilling → minimum hole).
- **Misconception:** "Traces are printed onto the board with conductive ink." (Copper is removed, not added, on most boards.)

**1.3.2 The design flow, end to end**
- **Goal:** Describe the whole path from idea to working board, and say which stage each later chapter covers.
- **Key concept:** Schematic → footprints → outline and placement → routing → checks → output files → fabrication → assembly → bring-up. KiCad's names for the main editors: Schematic Editor and PCB Editor.
- **Analogy:** Building a house: plans, choosing fixtures, laying out rooms, running pipes and wires, inspection, then moving in.
- **Interaction:** Ordering, with a "which chapter?" match pairs follow-up.
- **Misconception:** "You start by drawing copper on the board." (The schematic comes first and drives everything after it.)

**Chapter 1 checkpoint:** 12 questions mixing layer names, copper weight, vias, coatings and the manufacturing steps.

**Chapter 1 bench tasks (optional):**
- Explore a two-layer board in the board editor's View mode and find every via. (In the app.)
- Find a discarded electronic gadget (an old remote, toy or router), make sure batteries are out and it has not been plugged in, open it, and identify pads, traces, vias, mask and silkscreen. **Real world only.** Leave anything that ran from wall power and has large capacitors alone (recalls 5.2.5).
- Install KiCad on the Mac and open one of its bundled demo projects. Toggle the layers. **KiCad only.**

---

# Chapter 2: Parts and Packages

## Section 2.1: Through-hole

**2.1.1 Parts with legs: through-hole**
- **Goal:** Recognize through-hole parts and say why beginners like them.
- **Key concept:** Through-hole (THT) parts have leads that pass through plated holes and are soldered on the far side. Strong, easy to hand solder, larger.
- **Analogy:** Fence posts sunk through the ground: they stay put when pushed.
- **Interaction:** Categorize photos-style drawings (through-hole, not through-hole), then multiple choice on trade-offs.
- **Misconception:** "Through-hole is obsolete, so it is never used." (Connectors, big capacitors and parts that get pulled or heated still use it.)

**2.1.2 Pitch and the common through-hole packages**
- **Goal:** Identify axial, radial, DIP and TO-92 packages and read a pin pitch.
- **Key concept:** Pitch: the center-to-center spacing of leads; 2.54 mm (0.1 inch) is the classic one, matching breadboard holes. Axial (resistor), radial (electrolytic capacitor, LED), DIP (the LM358 in its 8-pin dual in-line package), TO-92 (small transistor).
- **Analogy:** The spacing of teeth on a comb: a different spacing will not slide into the same slots.
- **Interaction:** Match pairs (package drawing, name, an example part from the Electronics kit).
- **Misconception:** "Pitch is the distance between the two outermost pins."

## Section 2.2: Surface-mount

**2.2.1 Parts that sit on top: surface-mount**
- **Goal:** Explain how surface-mount parts attach and why most modern boards use them.
- **Key concept:** Surface-mount devices (SMD) have flat contacts soldered to pads on the surface; no holes needed, both sides usable, far smaller, and easy for machines to place.
- **Analogy:** Stick-on hooks versus screws through the wall.
- **Interaction:** Predict-then-observe: the same circuit drawn in through-hole and in surface-mount; predict the size ratio, then see both boards side by side.
- **Misconception:** "Surface-mount parts are too fragile to be reliable." (Soldered properly, they are very reliable; it is the solder joints, not the parts, that need care.)

**2.2.2 Size codes: 0805 is not what you think**
- **Goal:** Read a chip resistor or capacitor size code and avoid the imperial-versus-metric trap.
- **Key concept:** Codes such as 0805 give length and width. Imperial 0805 is about 2.0 × 1.25 mm (metric 2012). Imperial 0603 equals metric 1608, and a metric "0603" is the much smaller imperial 0201. 0805 is a comfortable hand-soldering size; 0603 is possible; 0402 and below are hard.
- **Analogy:** Shoe sizes in two countries: "size 8" means different feet in different systems.
- **Interaction:** Match pairs (code, real size drawn to scale beside a grain of rice), then categorize (comfortable, tricky, not by hand).
- **Misconception:** "The number tells you the value of the part." (It is only the size; the value is printed on the part or, for capacitors, often not at all.)

**2.2.3 Chip packages and how hard they are to solder**
- **Goal:** Recognize SOT-23, SOIC, TSSOP and QFN, and rank them for hand soldering.
- **Key concept:** Packages for transistors and chips; legs you can see (SOT-23, SOIC at 1.27 mm pitch) versus fine-pitch (TSSOP) versus no visible legs (QFN, with a pad underneath). The LM358 comes in both DIP-8 and SOIC-8.
- **Analogy:** Shoelaces you can see and tie versus a buckle hidden inside the shoe.
- **Interaction:** Ordering (easiest to hardest to hand solder), then multiple choice: pick a package for a first board.
- **Misconception:** "The same chip always comes in one package, so the part name is enough to order it."

## Section 2.3: Which way round

**2.3.1 Pin 1 and polarity marks**
- **Goal:** Find pin 1 on a chip and the polarity of diodes, LEDs and electrolytic capacitors on a board.
- **Key concept:** A dot, notch or bevel marks pin 1; pins count counter-clockwise when viewed from the top. Diode stripe = cathode; electrolytic stripe = negative (recalls 6.1.2, 5.2.4). The board's silkscreen must show the same marks.
- **Analogy:** The dot on a pill blister pack telling you where Monday starts.
- **Interaction:** Spot the fault: boards with a chip turned around, an LED reversed, a capacitor backwards.
- **Misconception:** "Pins are numbered across the chip, like reading a book: 1 to 4 on top, 5 to 8 on the bottom, both left to right."

**2.3.2 Same name, different pins**
- **Goal:** Check a part's pinout on its own datasheet before trusting a drawing.
- **Key concept:** Parts that do the same job can have different pin orders in the same package: the 2N2222 and BC547 from the Electronics kit are both NPN transistors in TO-92, but their emitter and collector are on opposite sides. SOT-23 parts vary too. Recalls 7.1.2 and 10.1.1.
- **Analogy:** Two cars with the gas cap on opposite sides: both have one, so check before you pull up to the pump.
- **Interaction:** Tap the right pin on two mock datasheets, then spot the fault on a board drawn for the wrong one.
- **Misconception:** "All transistors of the same type have the same pins in the same places."

**Chapter 2 checkpoint:** 12 questions on packages, pitch, size codes, pin 1 and pinouts.

**Chapter 2 bench tasks (optional):**
- From the Electronics kit, sort every part by package type and write down each one's pitch. **Real world only.**
- Look up the pinouts of your actual transistor and LM358 on their datasheets and sketch them seen from above. **Real world only.**

---

# Chapter 3: Schematic Capture

## Section 3.1: Drawing for a computer

**3.1.1 A schematic that a computer can read**
- **Goal:** Explain why a schematic for a PCB must be drawn in a design tool, not just sketched.
- **Key concept:** Schematic capture: the drawing becomes data. The tool records which pin connects to which pin and passes that to the board. Recalls 2.1.1 and 2.1.3 (connections matter, layout on the page does not).
- **Analogy:** A contact list in a phone versus names scribbled on paper: the phone can actually dial them.
- **Interaction:** Schematic builder, extended: wire a battery, resistor and LED; tap a wire and see the tool highlight every pin it joins.
- **Misconception:** "A line that looks connected is connected." (A wire end that stops a hair short of a pin looks fine and is not joined; the tool knows, the eye does not.)

**3.1.2 Nets and net labels**
- **Goal:** Use a label to connect points without drawing a wire between them.
- **Key concept:** A net is everything joined together (recalls 2.1.2's "node"). Giving two wires the same label puts them on the same net. Labels are case-sensitive in most tools; a typo makes two separate nets.
- **Analogy:** Two rooms in a hotel with the same room number would get each other's mail: the name is what joins them.
- **Interaction:** Schematic builder, extended: replace long crossing wires with labels; then spot the fault ("SENSE" vs "SENSE_IN").
- **Misconception:** "Labels are just notes for humans; the tool ignores them."

**3.1.3 Power symbols: ground is a net, not a drain**
- **Goal:** Use power and ground symbols correctly and explain that every ground symbol is the same connection.
- **Key concept:** Power symbols (GND, +5V, VBAT) are global labels: every one with the same name is one net. Recalls 1.3.4.
- **Analogy:** Sea level is one level for every coastline on the map, not a separate puddle at each beach.
- **Interaction:** Trace the path: tap a ground symbol and watch every ground pin in the circuit light up; then multiple choice.
- **Misconception:** "Ground is just a symbol; each one goes off to some ground somewhere." (On the board, every ground symbol becomes real copper that must actually be joined.)

**3.1.4 Reference designators and values**
- **Goal:** Read and assign reference designators and keep them separate from values.
- **Key concept:** R1, C3, D2, Q1, U1, J1: a letter for the kind of part and a number for which one. The designator names the part; the value (10 kΩ) describes it. Annotation numbers them automatically.
- **Analogy:** Seat numbers at a theater: "row R, seat 1" tells you which seat, not who is sitting in it.
- **Interaction:** Match pairs (letter, kind of part), then categorize (designator or value).
- **Misconception:** "R1 must be the most important resistor" or "parts with the same value share a designator."

## Section 3.2: Readable schematics

**3.2.1 Drawing so others can follow**
- **Goal:** Lay out a schematic so its signal flow and blocks can be read at a glance.
- **Key concept:** Inputs on the left, outputs on the right; higher voltages near the top, ground toward the bottom; blocks grouped and boxed (recalls 10.1.2); junction dots; few crossings; notes for anything non-obvious.
- **Analogy:** A recipe card written in the order you cook, not the order you bought the ingredients.
- **Interaction:** Ordering (rearrange a tangled schematic's blocks into a readable order), then multiple choice: which of two drawings is easier to debug, and why?
- **Misconception:** "Neatness on the schematic does not matter because the computer reads the connections anyway." (The computer does; you, six months later, do not.)

**3.2.2 Chips with several parts inside**
- **Goal:** Place a multi-unit part such as the LM358 and deal with its unused half and its power pins.
- **Key concept:** Multi-unit symbols (op-amp A, op-amp B, and a power unit); power pins can be shown on a separate unit or hidden, and must still be connected. An unused op-amp should be tied off (for example, as a follower with its input at a fixed voltage within its input range) rather than left floating. Recalls 9.2.5.
- **Analogy:** A duplex house with two front doors and one shared water main: you still have to connect the main.
- **Interaction:** Schematic builder, extended: place both halves of an LM358, connect its supply, and tie off the spare; the ERC flags what is missing.
- **Misconception:** "If I only draw the op-amp I am using, the chip's power pins are taken care of."

## Section 3.3: Checking the drawing

**3.3.1 ERC: a spell checker for connections**
- **Goal:** Run an electrical rule check and fix what it reports.
- **Key concept:** ERC: the tool checks every net against simple rules using each pin's type (input, output, power input, passive). Typical errors: unconnected pins, two outputs fighting on one net, a power input with nothing feeding it.
- **Analogy:** A spell checker: it finds misspellings, not a story that makes no sense.
- **Interaction:** Spot the fault: run the check on a flawed schematic, then fix each flagged item.
- **Misconception:** "A clean ERC means the circuit works." (It means nothing obviously disconnected; a wrong resistor value passes happily.)

**3.3.2 Telling the checker where power comes from**
- **Goal:** Clear the "power input not driven" type of error honestly, and mark pins left open on purpose.
- **Key concept:** A battery connector's pins are "passive", so the checker cannot tell that power arrives there. A power flag says "this net is supplied". A no-connect marker says "this pin is meant to be open". Both are statements you must make truthfully.
- **Analogy:** Telling the post office a house is occupied even though the mailbox is new.
- **Interaction:** Schematic builder, extended: get an error-free ERC on the night-light schematic; categorize which errors to fix and which to mark.
- **Misconception:** "Add no-connect flags until the errors go away." (Silencing a real error ships the mistake.)

**3.3.3 The netlist: what gets handed to the board**
- **Goal:** Explain what information passes from the schematic to the board, and what does not.
- **Key concept:** The netlist: each part, its designator, its footprint (Chapter 4) and which of its pins is on which net. Page position does not cross over; nor does anything only written in a note. Changes flow from schematic to board, not the other way.
- **Analogy:** A seating chart sent to a wedding venue: guest names and table numbers, not how the planner doodled them.
- **Interaction:** Categorize (goes to the board, stays on the schematic).
- **Misconception:** "I can fix a wrong connection by drawing a trace on the board and leave the schematic as it is."

**Chapter 3 checkpoint:** 14 questions on nets, labels, power symbols, designators, multi-unit parts and ERC results.

**Chapter 3 bench tasks (optional):**
- Draw the night-light schematic from lesson 10.1.5 (as built in its bench task) with labels, power symbols and designators, and reach a clean ERC without silencing any real error.
- Do the same in KiCad, using its built-in symbol library. **KiCad only.**

---

# Chapter 4: Footprints

## Section 4.1: From symbol to footprint

**4.1.1 A symbol is a name, a footprint is a seat**
- **Goal:** Explain the difference between a symbol and a footprint and why one symbol can have several footprints.
- **Key concept:** The symbol says what a part does and which pins it has; the footprint is the copper pattern (pads, holes) it is soldered onto. A 10 kΩ resistor symbol could become an axial through-hole footprint or an 0805 pad pair.
- **Analogy:** A guest's name on the list versus the actual chair at the table: the same guest needs a high chair or an armchair depending on who they are.
- **Interaction:** Match pairs (symbol, possible footprints), then multiple choice: what goes wrong if the footprint is too small?
- **Misconception:** "The symbol already decides the part's physical size."

**4.1.2 Reading a package drawing**
- **Goal:** Find the numbers in a datasheet's package drawing that a footprint must match.
- **Key concept:** Mechanical drawing: body size, lead pitch, lead width, lead length or diameter, and the recommended land pattern ("land" is another word for pad). Units: millimeters, sometimes inches; minimum, typical and maximum. Recalls 10.1.1.
- **Analogy:** A tailor's measurement card: you cut the cloth to the measurements, not to how the person looks from across the room.
- **Interaction:** Tap the right dimension on a mock package drawing; numeric entry for pitch.
- **Misconception:** "The body outline is what the pads must match." (Pads match the leads, which stick out beyond the body.)

**4.1.3 Pin numbers must agree**
- **Goal:** Check that the symbol's pin numbers map to the right footprint pads.
- **Key concept:** The link is made by pin number: symbol pin 1 lands on pad 1. If the symbol thinks pin 1 is the base and the footprint's pad 1 is the emitter, the board is wired wrong even though everything "matches". Recalls 2.3.2.
- **Analogy:** Mailbox numbers in an apartment lobby: if the boxes were numbered in a different order from the apartments, every letter arrives somewhere real, just the wrong place.
- **Interaction:** Spot the fault: an SOT-23 transistor whose symbol and footprint disagree; trace the path to show the LED would never switch on.
- **Misconception:** "If the tool accepted the footprint, the pins must line up."

**4.1.4 Libraries: trust, then check**
- **Goal:** Use library footprints sensibly and verify them against the datasheet.
- **Key concept:** Built-in libraries are good and save time; downloaded ones vary. Check pitch, pad size, pin 1 and pin mapping for every part, especially transistors, connectors and anything downloaded.
- **Analogy:** A friend's directions to their house: usually right, still worth a glance at the map.
- **Interaction:** Categorize parts by risk (check closely, quick check), then spot the fault in a library footprint.
- **Misconception:** "Library parts are always correct."

## Section 4.2: Inside a footprint

**4.2.1 Anatomy: pads, courtyard, silkscreen and fab outline**
- **Goal:** Name each layer of a footprint and say what it is for.
- **Key concept:** Copper pads; mask openings; silkscreen outline and pin 1 mark (visible on the board); courtyard (the keep-out space the part needs, used to stop parts overlapping); fabrication outline (the true body, for documents).
- **Analogy:** A parked car: the car itself, the painted bay lines, and the space you need around it to open the doors.
- **Interaction:** Board editor **(new)**, View mode with layer toggles on a single footprint; match pairs (layer, job).
- **Misconception:** "The silkscreen outline is the part's exact size."

**4.2.2 Sizing holes and pads**
- **Goal:** Choose a hole and pad size for a through-hole lead.
- **Key concept:** Finished hole is larger than the lead: roughly lead diameter plus 0.2 to 0.4 mm, so the lead slides in and solder can flow. Pad (annular ring) wide enough to solder and to survive drilling tolerance. SMD pads extend beyond the lead to form a visible fillet.
- **Analogy:** A key and a keyhole: too tight and it will not go in; far too loose and it rattles.
- **Interaction:** Live simulation with sliders: hole diameter versus a drawn lead; feedback on "won't fit", "good", "too loose to solder well"; then numeric entry.
- **Misconception:** "The hole should be exactly the lead's size."

**4.2.3 Check it at full size**
- **Goal:** Verify footprints by printing the board at 1:1 and placing real parts on the paper.
- **Key concept:** A full-scale paper print catches wrong pitch, swapped units and connectors that do not fit, before any money is spent.
- **Analogy:** Holding a paper template of a sofa on the living-room floor before you buy it.
- **Interaction:** Spot the fault: a printed-to-scale drawing where one part's legs do not line up with its holes; multiple choice on which check would have caught it.
- **Misconception:** "If it looks right on screen, it will fit." (On screen, everything can be zoomed to look right.)

**Chapter 4 checkpoint:** 12 questions on symbols versus footprints, package drawings, pin mapping and pad and hole sizes.

**Chapter 4 bench tasks (optional):**
- Assign a footprint to every part of the night-light schematic and justify each choice.
- Draw a custom footprint for the light-dependent resistor from its datasheet (or from caliper measurements of your own). **KiCad only.**
- Print your board at 100% scale and push the real parts through the paper. **Real world only.**

---

# Chapter 5: Outline and Placement

## Section 5.1: The board's shape

**5.1.1 Start from the box: the outline first**
- **Goal:** Set the board outline from where the board must fit, before placing any parts.
- **Key concept:** The board outline (KiCad's "Edge.Cuts" layer) is a closed shape the factory cuts along. Size is set by the enclosure, connectors and cost. Units and grids: millimeters, or thousandths of an inch ("mils", 1 mil = 0.0254 mm); pick one and a sensible grid.
- **Analogy:** Measuring the alcove before buying the bookcase.
- **Interaction:** Board editor **(new)**, Place mode: draw an outline to fit a drawn enclosure; numeric entry for mm/mil conversions.
- **Misconception:** "Place everything first, then draw the smallest outline around it." (Fine for a bare board, useless when it must fit a box.)

**5.1.2 Mounting holes and keep-outs**
- **Goal:** Place mounting holes and their keep-out areas.
- **Key concept:** Mounting holes for screws (an M3 screw uses a hole of about 3.2 mm) with a clear zone around them for the screw head and washer; keep copper back from the board edge (often 0.3 to 0.5 mm, check your factory). Keep-out zones forbid copper or parts in an area.
- **Analogy:** Leaving space around a door so it can swing open.
- **Interaction:** Spot the fault: a trace running under a screw head, a part touching a standoff, copper at the edge.
- **Misconception:** "Mounting holes can be added at the end wherever there is room."

## Section 5.2: Placing the parts

**5.2.1 The ratsnest: a to-do list of connections**
- **Goal:** Read the ratsnest and use it to judge a placement.
- **Key concept:** Ratsnest (airwires): straight lines showing connections still to be routed, recalculated as parts move. Many long, crossing lines mean hard routing.
- **Analogy:** Furnishing a room: strings tied between each lamp and its outlet show at once which arrangement needs the least cable.
- **Interaction:** Board editor **(new)**, Place mode: untangle a deliberately scrambled ratsnest by moving and rotating parts; the tangle score drops as you go.
- **Misconception:** "Ratsnest lines are the traces." (They are reminders, not copper.)

**5.2.2 Placement is most of the job**
- **Goal:** Explain why careful placement makes routing easy and a good board likely.
- **Key concept:** Place connectors and fixed-position parts first, then the main chips, then the parts that serve them (resistors, capacitors) close to the pins they connect to. Rotate parts so their pins face where they need to go.
- **Analogy:** Arranging furniture before running cables: get the room right and the cables almost lay themselves.
- **Interaction:** Predict-then-observe: two placements of the same circuit; predict which routes with fewer vias, then route both.
- **Misconception:** "Placement does not matter much; routing is the real work."

**5.2.3 Group by block**
- **Goal:** Place parts in functional groups that match the schematic's blocks.
- **Key concept:** Power, input, decision, output (recalls 10.1.2) become physical neighborhoods. Signals flow across the board in one direction, like on the schematic.
- **Analogy:** Organizing a kitchen into stations: everything for chopping in one place, everything for washing in another.
- **Interaction:** Board editor **(new)**, Place mode: drag each block into a zone; categorize parts by block.
- **Misconception:** "Parts should be sorted by type: all resistors in a row, all capacitors in another." (Tidy-looking, terrible for routing.)

**5.2.4 Edges for connectors, front for people**
- **Goal:** Place connectors, switches, LEDs, sensors and adjustable parts where they can be used.
- **Key concept:** Connectors and switches at the edge; LEDs where they will be seen; the light sensor where light can reach it and the LED's own light cannot fool it; a trim potentiometer where a screwdriver can reach.
- **Analogy:** A kitchen designer puts the sink under the window and the outlets above the counter, not behind the fridge.
- **Interaction:** Spot the fault: a night-light board with the sensor facing the LED, the battery connector in the middle, the pot hidden under a tall part.
- **Misconception:** "Only the electrical connections matter; where things sit is a matter of taste."

**5.2.5 Room for hands and tools**
- **Goal:** Space and orient parts so they can be soldered, inspected and reworked.
- **Key concept:** Respect courtyards; leave room for the soldering iron tip; turn polarized parts the same way where you can so mistakes stand out; keep parts off the underside on a hand-built first board.
- **Analogy:** Leaving space behind a washing machine to reach the hoses.
- **Interaction:** Board editor **(new)**, Check mode: fix courtyard overlaps and too-tight spacing, each with an explanation.
- **Misconception:** "Smallest possible board is always best."

**Chapter 5 checkpoint:** 12 questions on outlines, mounting holes, ratsnest reading and placement choices.

**Chapter 5 bench tasks (optional):**
- Place the night-light parts on a 50 × 35 mm board with two mounting holes, minimizing the tangle score.
- Do the same in KiCad, with the outline drawn first. **KiCad only.**

---

# Chapter 6: Routing

## Section 6.1: Traces are real wires

**6.1.1 A trace is not a perfect wire**
- **Goal:** Estimate a trace's resistance and the voltage it loses.
- **Key concept:** A trace is a thin, flat copper strip with real resistance. 1 oz copper is about 0.5 mΩ for each square of trace (a length equal to its width); a 0.25 mm wide, 100 mm long trace is about 0.2 Ω, so 1 A through it loses about 0.2 V. Recalls 1.4.2, 1.5.2.
- **Analogy:** The water loop: a long, narrow pipe costs pressure even though it looks like "just a pipe".
- **Interaction:** Live simulation with sliders (width, length, current; meters show resistance and voltage drop), then numeric entry.
- **Misconception:** "A trace is a perfect wire with zero resistance."

**6.1.2 Width for current: temperature rise**
- **Goal:** Choose a trace width for a current using a chart or calculator, and explain why the answer is about heat.
- **Key concept:** Current through resistance makes heat (recalls 4.3.2). Width is chosen for an acceptable temperature rise. The classic reference is the IPC-2221 chart; as an approximate example, an outer-layer 1 oz trace about 0.3 mm wide carries 1 A for roughly a 10 °C rise. Inner layers run hotter for the same width. A newer standard, IPC-2152, gives refined numbers. For the night-light's 20 mA, almost any width works.
- **Analogy:** A highway's number of lanes: more traffic needs more lanes, or it jams and overheats.
- **Interaction:** Live simulation with sliders (current, width, copper weight; a temperature-rise gauge and color change), predict-then-observe first.
- **Misconception:** "There is a maximum current a trace can carry, and below it nothing happens." (Every trace warms; the rule is about how much warming you accept.)

**6.1.3 Clearance: the gap between copper**
- **Goal:** Explain why traces and pads need a minimum gap and what sets it.
- **Key concept:** Clearance: the minimum distance between copper on different nets. Set by what the factory can reliably etch (often around 0.15 mm on budget services) and, at high voltages, by safety distances. Beginners do well with roomier gaps of 0.2 to 0.25 mm.
- **Analogy:** Gaps between parked cars: too close and doors (and paint) get scraped.
- **Interaction:** Board editor **(new)**, Check mode: find and fix clearance errors; categorize which gaps are tight, fine or wasteful.
- **Misconception:** "If they are not touching on screen, they cannot short." (Small factory variations close tiny gaps.)

**6.1.4 Corners and neatness**
- **Goal:** Route tidy traces and judge the 90° corner rule on its real merits.
- **Key concept:** 45° bends are standard practice: shorter paths and neat boards. At hobby speeds a 90° corner causes no measurable electrical harm; the old manufacturing worry was mainly about very sharp acute angles trapping etchant. Avoid acute angles and needless wiggles.
- **Analogy:** Cutting across a corner of a park on a diagonal path: a bit shorter and looks deliberate, though the square path still gets you there.
- **Interaction:** Multiple choice with "why" feedback, then spot the fault (an acute angle, a pointless detour).
- **Misconception:** "90° corners make signals reflect and ruin the circuit."

## Section 6.2: Using both sides

**6.2.1 Crossing over: the second layer**
- **Goal:** Route crossing connections using the bottom layer and vias.
- **Key concept:** When two connections must cross, one drops to the other layer through a via and comes back up. A common habit: run mostly left-right on one side and mostly up-down on the other.
- **Analogy:** The parking garage: one floor's lanes run east-west, the next floor's north-south, and stairwells join them.
- **Interaction:** Board editor **(new)**, Route mode: route a small circuit that cannot be done on one layer.
- **Misconception:** "Traces on the top and bottom at the same spot are connected." (Only a via joins them; the FR-4 keeps them apart.)

**6.2.2 Vias in practice**
- **Goal:** Choose sensible via sizes and use more than one where current is large.
- **Key concept:** A typical small via: about 0.3 mm drill with a 0.6 mm pad. Each via adds a little resistance and inductance; one small via handles roughly half an amp to an amp, so use several for power. Keep vias out of SMD pads on hand-built boards (solder runs down them).
- **Analogy:** One stairwell is fine for a few people; a stadium needs many.
- **Interaction:** Estimate (how many vias for 2 A?), then spot the fault (a via inside a pad, a single via on a power path).
- **Misconception:** "A via is just a dot of copper and costs nothing electrically."

## Section 6.3: Ground and return paths

**6.3.1 Every current goes home**
- **Goal:** Trace the return path of a signal and explain why it matters where it runs.
- **Key concept:** Every current flows in a loop (recalls 1.1.4); the return path is the ground half. At DC it spreads out according to resistance. For fast-changing currents (from roughly tens of kilohertz upward, and for every sharp edge) it crowds directly under or beside the outgoing trace, because that loop has the least inductance.
- **Analogy:** The out-and-back trail: a slow walker strolls home across the open field; a sprinter comes straight back along the path they went out on.
- **Interaction:** Simulation with a frequency slider: watch return current spread wide at low frequency and gather under the trace at high frequency; predict first.
- **Misconception:** "Current goes out to the load and the ground side takes care of itself."

**6.3.2 Ground pours and planes**
- **Goal:** Add a ground pour and explain what it does better than ground traces.
- **Key concept:** A pour (copper zone) fills unused area with copper on one net. A ground plane is a large unbroken pour, often the whole bottom layer on a two-layer board. It gives every return current a short, wide path directly beneath its signal and lowers ground's resistance and inductance.
- **Analogy:** Replacing a web of narrow footpaths with an open town square: every walker can go straight home.
- **Interaction:** Board editor **(new)**, Route mode: pour ground on the bottom layer and compare the ground resistance meter before and after.
- **Misconception:** "A ground pour is just for saving the factory's etching chemicals." (It may help there too, but the electrical benefit is the point.)

**6.3.3 Don't cut the plane**
- **Goal:** Spot slots and islands in a ground plane and fix them.
- **Key concept:** A long trace on the ground layer cuts a slot in the plane; return currents must detour around it, making a big loop (Chapter 7 shows why that is bad). Small isolated islands of ground copper with no connection do nothing useful.
- **Analogy:** The out-and-back trail meets a river with no bridge: the walk home becomes a long detour.
- **Interaction:** Board editor **(new)**, View mode: tap a signal and see its return path animate; find the slot that doubles the loop; reroute to fix it.
- **Misconception:** "A ground plane with a few cuts through it is still a ground plane, so it is fine."

**6.3.4 Thermal reliefs: connected, but solderable**
- **Goal:** Explain the spokes that join pads to a pour.
- **Key concept:** A pad fully merged into a big pour pulls heat away so fast that solder will not melt properly. Thermal relief spokes keep the electrical connection while limiting heat flow. High-current pads may need wider spokes or a solid connection.
- **Analogy:** Trying to boil a small pan of water bolted to a cold iron table: the table soaks up the heat.
- **Interaction:** Predict-then-observe: a soldering simulation with and without spokes, showing pad temperature over time.
- **Misconception:** "Thermal reliefs are weak connections and should be removed for a better ground."

## Section 6.4: How to route

**6.4.1 A routing order**
- **Goal:** Route a board in a sensible order and use net classes to set widths.
- **Key concept:** Order: plan the ground plane; route power with wider traces; then sensitive or short-must-be-short connections (the comparator input, decoupling); then everything else. Net classes give groups of nets their own width and clearance automatically.
- **Analogy:** Planning a city: main water and power lines first, then the side streets.
- **Interaction:** Ordering (the steps), then board editor **(new)**, Route mode on a small board with two net classes.
- **Misconception:** "Route the easiest connections first to get them out of the way." (They then block the important ones.)

**6.4.2 Why not the autorouter?**
- **Goal:** Explain what an automatic router can and cannot do on a beginner's board.
- **Key concept:** Autorouters connect everything that can be connected; they do not know which loops must be small, which traces carry current, where heat goes or what is sensitive. They work best on a placement a human has already planned, with rules set. Learning to route by hand first builds the judgment to check their output.
- **Analogy:** A satellite navigator that finds a legal route but does not know you are towing a trailer.
- **Interaction:** Spot the fault on an "autorouted" board: a decoupling capacitor reached by a long detour, a thin power trace, a slotted ground plane.
- **Misconception:** "The autorouter will do it."

**Chapter 6 checkpoint:** 15 questions on trace resistance, width and temperature, clearance, vias, return paths, planes and routing order.

**Chapter 6 bench tasks (optional):**
- Route the night-light board on two layers with a ground pour on the bottom, using no more than four vias.
- Use KiCad's built-in calculator to find the width for 1 A and 2 A at a 10 °C rise, and compare with the app's slider. **KiCad only.**

---

# Chapter 7: Power, Noise and Heat

## Section 7.1: Delivering power

**7.1.1 Power paths: wide, short and shared carefully**
- **Goal:** Route power so that each part gets the voltage it should.
- **Key concept:** Current through a shared ground or supply trace raises the "zero" or lowers the supply for everyone downstream (recalls 3.1.4 and 6.1.1 here). Keep heavy currents (motors, LEDs) on their own path back to the supply; keep sensitive parts' ground short and quiet. Star versus daisy-chain power.
- **Analogy:** Height: if the floor tilts because of a heavy load at one end, every "height above the floor" measured there is off.
- **Interaction:** Live simulation with sliders: an LED driver's current changes the comparator's ground; watch its threshold shift. Then spot the fault.
- **Misconception:** "Ground is 0 V everywhere on the board." (It is only 0 V where you measure from; elsewhere it is 0 V plus the drop along the copper.)

**7.1.2 Laying out a regulator**
- **Goal:** Place a regulator and its capacitors according to its datasheet.
- **Key concept:** Input and output capacitors close to the regulator's pins, with short ground returns, are part of how it stays stable. The datasheet's "layout guidelines" section says what matters. Recalls 8.3.5 and 10.1.1.
- **Analogy:** Shock absorbers bolted next to the wheel they steady, not in the trunk.
- **Interaction:** Board editor **(new)**, Place mode: place a regulator and two capacitors; the app compares loop lengths and explains.
- **Misconception:** "The capacitors on a regulator are optional extras." (Many regulators oscillate without them.)

## Section 7.2: Decoupling capacitors

**7.2.1 A reservoir at every chip**
- **Goal:** Explain why chips need a capacitor right beside their power pins.
- **Key concept:** Chips draw current in sudden bursts as they switch. The supply is far away along traces that resist sudden changes. A local capacitor (recalls 5.1.1, 5.2.2) supplies the burst and refills between them, so the chip's supply does not dip.
- **Analogy:** The water loop, with momentum: a small tank beside the tap supplies a sudden demand while water in the long pipe from the main is still getting moving.
- **Interaction:** Predict-then-observe on a virtual scope (recalls 8.1.4): the supply pin's voltage during switching, with and without the capacitor.
- **Misconception:** "The battery is already a big store of energy, so a tiny capacitor cannot add anything."

**7.2.2 Close means close: loop inductance**
- **Goal:** Explain why a decoupling capacitor's distance from the pin matters.
- **Key concept:** The path from capacitor to power pin and back through ground forms a loop with inductance (roughly 1 nH per millimeter of thin trace, as a rough guide; recalls 8.2.2). Long paths slow the capacitor's help to a trickle. Put it right at the pin, with short connections and a via straight to the ground plane.
- **Analogy:** A fire extinguisher bolted by the stove versus one in the garage: both are "in the house".
- **Interaction:** Live simulation with sliders (distance from pin); scope shows the dip growing. Then spot the fault.
- **Misconception:** "Decoupling capacitors can go anywhere on the same net; electrically it's all one point." (That is true on the schematic and only roughly true on the board.)

**7.2.3 Choosing values and placing them**
- **Goal:** Pick the usual decoupling values and lay them out.
- **Key concept:** A common starting point: one 100 nF ceramic capacitor per power pin, placed closest, plus one larger (around 10 µF) bulk capacitor per board area or supply entry. The datasheet's recommendation wins over the rule of thumb. Route power through the capacitor's pad on the way to the pin where you can.
- **Analogy:** A small water glass on the desk and a jug on the shelf: one for instant sips, one for refills.
- **Interaction:** Board editor **(new)**, Place mode: decouple the LM358 and a microcontroller-style chip with several power pins (an Embedded Systems preview, flagged); categorize capacitors (decoupling, bulk).
- **Misconception:** "One big capacitor does the job of many small ones."

## Section 7.3: Noise in plain terms

**7.3.1 Loops are antennas: keep loop area small**
- **Goal:** Reduce noise by keeping current loops small.
- **Key concept:** A loop of changing current sends out a field and picks up fields from others; the bigger the loop's area, the stronger both effects. A signal trace over a solid ground plane makes the smallest loop automatically (recalls 6.3.1). This is the root of most electromagnetic interference (EMI) advice.
- **Analogy:** A wide fishing net catches more than a narrow one, and a bigger loop "catches" more interference.
- **Interaction:** Board editor **(new)**, View mode: tap traces to show loop areas shaded; rank three layouts by loop area.
- **Misconception:** "Noise comes from long wires, so shorter traces always fix it." (Loop area matters more than length.)

**7.3.2 Edges, neighbors and crosstalk**
- **Goal:** Explain crosstalk and why fast edges cause it, whatever the signal's frequency.
- **Key concept:** Neighboring traces couple through their fields; the faster a voltage or current changes, the stronger the coupling. A slowly blinking signal with very fast edges still causes trouble at its edges. Spacing (a rough rule: about three trace widths apart) and a ground plane underneath reduce it. Recalls 8.1.2.
- **Analogy:** Two people talking quietly at a table are fine; one person suddenly slamming a door is heard in the next room, however rarely they do it.
- **Interaction:** Simulation with sliders (edge speed, spacing) and a scope showing the neighbor's induced blip; predict first.
- **Misconception:** "My signal only changes once a second, so it is too slow to cause noise."

**7.3.3 Quiet parts away from noisy ones**
- **Goal:** Place and route sensitive high-impedance inputs away from noisy, heavy-current paths.
- **Key concept:** High-impedance nodes (like the light-sensor divider feeding the comparator, with tens of kilohms) are easy to disturb. Keep them short, away from switching currents and LED or motor paths, and over solid ground. Hysteresis (recalls 9.3.3) helps, but layout comes first.
- **Analogy:** Seating the person who reads lips well away from the noisy coffee machine.
- **Interaction:** Spot the fault: a night-light board where the sensor trace runs alongside the LED current path; reroute to fix it.
- **Misconception:** "Noise only matters on fast digital or radio boards."

## Section 7.4: Heat

**7.4.1 Copper as a heatsink**
- **Goal:** Use copper area and thermal vias to spread heat from a hot part.
- **Key concept:** Power turns into heat in parts (recalls 4.1.4, 4.1.5). Copper conducts heat far better than FR-4, so a pour attached to a part's tab spreads it out. Thermal vias carry heat to the other side. Many datasheets give the copper area assumed for their temperature figures.
- **Analogy:** Spreading a hot pan's handle across a wide metal trivet instead of a single nail.
- **Interaction:** Live simulation with sliders (copper area, number of thermal vias; part temperature gauge), then estimate.
- **Misconception:** "The board itself is a good heatsink." (FR-4 is a poor heat conductor; only the copper does the spreading.)

**7.4.2 Keep heat away from what it can upset**
- **Goal:** Place heat sources away from temperature-sensitive parts and from each other.
- **Key concept:** Regulators, power resistors and LEDs warm their neighbors. Sensors (a thermistor, recalls 9.3.1), electrolytic capacitors (which age faster when hot) and reference parts should sit away from them, and not directly above them in an enclosure.
- **Analogy:** Not putting the butter dish next to the oven.
- **Interaction:** Board editor **(new)**, Place mode with a heat overlay; rearrange to keep a thermistor's reading honest.
- **Misconception:** "Heat only matters for the part that makes it."

**Chapter 7 checkpoint:** 15 questions on power paths, regulator layout, decoupling, loop area, crosstalk, sensitive nodes and heat.

**Chapter 7 bench tasks (optional):**
- Rearrange a supplied board so every decoupling capacitor is within 3 mm of its pin and the sensor path avoids the LED path. (In the app.)
- Take the night-light board from Chapter 6 and add a 100 nF capacitor at the LM358's supply pin. **KiCad only** for the 3D check that nothing blocks it.

---

# Chapter 8: Rules, Mechanics and Review

## Section 8.1: Design rules

**8.1.1 What the factory can make**
- **Goal:** Read a board factory's capability list and turn it into design rules.
- **Key concept:** Minimum trace width and spacing; minimum drill size; minimum annular ring (copper left around a hole); copper-to-edge distance; silkscreen minimum text size. Budget services commonly offer around 0.13 to 0.15 mm traces and gaps and 0.3 mm holes. Setting your rules a little looser than the minimum improves yield. Recalls 1.3.1.
- **Analogy:** A bakery's order form: "minimum lettering size on cakes: 1 cm". Ask for smaller and it smudges.
- **Interaction:** Tap the right figures on a mock capability table, then numeric entry to set rules in a rules panel.
- **Misconception:** "Smaller is more professional, so use the minimums everywhere."

**8.1.2 DRC: let the computer check the rules**
- **Goal:** Run a design rule check and fix every result.
- **Key concept:** DRC checks the board against your rules: clearances, widths, drill sizes, unconnected nets, courtyard overlaps, copper too near the edge. Run it often, not only at the end. Every waived error needs a reason.
- **Analogy:** A building inspector with a tape measure: checks every gap and every rule, the same way every time.
- **Interaction:** Board editor **(new)**, Check mode: a board with a dozen faults to find and fix, each with its own "why" explanation.
- **Misconception:** "Zero DRC errors means the board will work."

**8.1.3 What DRC cannot see**
- **Goal:** List the mistakes no rule check can catch.
- **Key concept:** DRC checks the board against the netlist and the rules, so it cannot see: a wrong footprint, a wrong pin mapping, a wrong part value, a reversed polarity mark, a connector that will not fit the box, a decoupling capacitor 30 mm from its pin, or a schematic that was wrong to begin with.
- **Analogy:** A spell checker passes "the cat sat on the hat" when you meant "mat".
- **Interaction:** Categorize faults (DRC catches it, ERC catches it, only a human catches it).
- **Misconception:** "The checkers will catch my mistakes."

## Section 8.2: Fitting the real world

**8.2.1 Connectors: choosing and keying**
- **Goal:** Choose a connector that cannot be plugged in backwards and fits the current.
- **Key concept:** Keyed (polarized) connectors such as small latching wire-to-board types; screw terminals; pin headers (not keyed, easy to reverse). Check current rating, pitch and pin 1 against the mating cable. Recalls 6.3.1 for what a reversed battery does.
- **Analogy:** A USB-C plug that goes in either way safely versus a plug that only fits one way: both avoid damage, by different routes. A bare header is neither.
- **Interaction:** Multiple choice per scenario, then spot the fault (a battery on an unkeyed two-pin header with no protection).
- **Misconception:** "Any connector with two pins is fine for a battery."

**8.2.2 Heights, enclosures and the 3D view**
- **Goal:** Check that the assembled board fits its enclosure.
- **Key concept:** Part heights, a lid's clearance, connector openings lining up with holes, mounting holes on the enclosure's posts. Design tools show a 3D view of the assembled board, and can export it for mechanical design (relates to the 3D Printing subject).
- **Analogy:** Checking the new fridge's height against the cupboard above, and that the door can open.
- **Interaction:** Spot the fault on a side view: a capacitor too tall for the lid, a connector set back from the box wall.
- **Misconception:** "If the board outline fits, the board fits."

**8.2.3 Silkscreen that helps**
- **Goal:** Write silkscreen that makes assembly and debugging easy.
- **Key concept:** Designators beside (not under) parts; polarity and pin 1 marks visible after assembly; labels on connectors ("+", "−", "BAT"); board name, version and date; nothing printed on pads; text large enough for the factory (often about 1 mm tall or more).
- **Analogy:** Labels on a breaker panel: useless if they are hidden behind the breakers.
- **Interaction:** Spot the fault: a silkscreen with a designator under its own part, text over a pad, no version number.
- **Misconception:** "Silkscreen is optional decoration."

## Section 8.3: Before you order

**8.3.1 Test points: places to put a probe**
- **Goal:** Add test points to the nets you will want to measure.
- **Key concept:** Test points are small labeled pads (or loops) on important nets: every supply, ground, key signals such as the comparator input and output. They make bring-up and debugging far easier (recalls 10.1.3).
- **Analogy:** Inspection hatches built into a wall so you do not have to knock it down to check a pipe.
- **Interaction:** Tap the nets that deserve a test point on the night-light schematic; multiple choice on why each.
- **Misconception:** "I can always probe a part's leg instead." (On a small surface-mount part, a slipped probe can short two pins.)

**8.3.2 A design review checklist**
- **Goal:** Review a board methodically before ordering.
- **Key concept:** A checklist in order: schematic (values, ERC, datasheet checks); footprints (pitch, pin mapping, polarity); placement (connectors, user parts, heat); routing (power widths, decoupling, return paths, sensitive nodes); rules (DRC clean); mechanics (fit, holes); silkscreen; outputs. Review on a different day from when you designed it.
- **Analogy:** A pilot's pre-flight checklist: experts use one precisely because they are confident.
- **Interaction:** Ordering (the checklist), then a timed-free review of a board with five planted faults.
- **Misconception:** "I designed it carefully, so a review is a formality."

**8.3.3 Gallery of classic mistakes**
- **Goal:** Recognize the most common first-board mistakes on sight.
- **Key concept:** A mirrored footprint (part placed on the wrong side), a wrong transistor pinout, a reversed connector, an unconnected ground pour, a slotted plane, missing decoupling, no mounting holes, a hole too small for the leads, a part with no footprint at all.
- **Analogy:** The "spot the difference" puzzle, with ten famous differences you learn to look for first.
- **Interaction:** Spot the fault, across a series of short boards; misses go to review as myth-busters.
- **Misconception:** "My first board will work if I am careful." (First boards often need a fix; plan for it, Chapter 10.)

**Chapter 8 checkpoint:** 14 questions on fab capabilities, DRC, its blind spots, connectors, enclosures, silkscreen, test points and review.

**Chapter 8 bench tasks (optional):**
- Set your design rules from a real factory's published capabilities and run DRC on your night-light board until it is clean. **KiCad only.**
- Review a supplied board with ten planted faults and find at least eight. (In the app.)
- Swap boards with yourself: review your Chapter 6 board a day later using the checklist, and list what you would change.

---

# Chapter 9: Manufacturing and Assembly

## Section 9.1: Outputs and ordering

**9.1.1 Gerbers: one picture per layer**
- **Goal:** Explain what Gerber files are and which layers a two-layer board needs.
- **Key concept:** Gerber files (the RS-274X format, and its newer X2 form): one 2D picture per layer, describing exactly where copper, mask, silkscreen and the outline are. A two-layer board typically needs top and bottom copper, top and bottom mask, top and bottom silkscreen, and the outline. Paste layers are for stencils (machine or stencil assembly).
- **Analogy:** A stack of transparent overhead sheets, one per color, that line up to make the whole picture.
- **Interaction:** Match pairs (file, layer), then categorize (needed, optional).
- **Misconception:** "I send the factory my design file and they work it out." (Some factories accept design files; the universal language is Gerbers.)

**9.1.2 Drill files**
- **Goal:** Say why holes are in a separate file and check it matches the board.
- **Key concept:** Drill files (commonly the Excellon format) list each hole's position and size, often separating plated from unplated holes. A missing drill file means a board with no holes.
- **Analogy:** The hole-punch template sent separately from the printed page.
- **Interaction:** Spot the fault: a viewer showing copper pads with no holes in them; multiple choice on the cause.
- **Misconception:** "Holes are part of the copper layers."

**9.1.3 Check what you send**
- **Goal:** Inspect output files in a Gerber viewer before ordering.
- **Key concept:** Open the actual files you will upload in a viewer (KiCad includes one; most factories show a preview). Check every layer is present, aligned, the right way round, with holes, outline and text where expected.
- **Analogy:** Reading the printed proof of a wedding invitation, not the design on your screen.
- **Interaction:** Board editor **(new)**, View mode loaded with "output files": find the missing layer, the mirrored silkscreen and the absent outline.
- **Misconception:** "If the design passed DRC, the exported files must be right."

**9.1.4 BOM and placement files**
- **Goal:** Write a bill of materials and know what a placement file is for.
- **Key concept:** Bill of materials (BOM): every part, its designators, value, footprint, quantity and an exact orderable part number. Placement files (pick-and-place, or centroid) give each part's position and rotation for assembly machines, needed only if the factory assembles.
- **Analogy:** A recipe's shopping list with exact brands, and a seating plan for the robot doing the cooking.
- **Interaction:** Spot the fault in a BOM (a missing part, a value without a part number, a quantity that does not match the designators).
- **Misconception:** "The schematic is the BOM." (A schematic says "10 kΩ"; a supplier needs the size, tolerance, power rating and exact part.)

**9.1.5 Placing an order**
- **Goal:** Choose order options sensibly and know what drives cost and time.
- **Key concept:** Common options: layer count, thickness (1.6 mm default), copper weight, mask color, surface finish, quantity (often five minimum). Cost drivers: size, layer count, unusual options, fast shipping. Budget factories often charge only a few dollars for five small two-layer boards, with shipping costing more than the boards; typical waits are one to three weeks. Prices and import charges change.
- **Analogy:** Ordering business cards: standard paper and color are cheap; unusual ones cost more and take longer.
- **Interaction:** Estimate (rank order options by cost impact), then multiple choice on the right settings for the night-light board.
- **Misconception:** "Green is the cheapest color because it's the standard, so other colors are lower quality." (Color is mostly cosmetic; some colors cost more or take longer, but quality is the same.)

## Section 9.2: Soldering and assembly

**9.2.1 Soldering safely**
- **Goal:** Set up a safe soldering space and follow the basic rules.
- **Key concept:** The iron tip is roughly 300 to 400 °C: always return it to its stand, keep the cord clear, and never catch a falling iron. Flux smoke irritates the lungs and can cause asthma: ventilate and use a fan or extractor to pull smoke away from your face. Lead-free solder (such as SAC305) is the safer default; leaded solder is easier to use, but wash hands afterwards and never eat at the bench. Wear safety glasses (clipped leads fly). Unplug the iron when you leave it.
- **Analogy:** A hot stove: you learn the few habits once and keep them every time.
- **Interaction:** Categorize scenarios (fine, take care, stop), then multiple choice.
- **Misconception:** "The smoke is vaporized lead." (It is mostly flux; lead does not boil off at iron temperatures, but it does get on your hands.)

**9.2.2 How solder actually joins**
- **Goal:** Explain why the pad and lead must both be heated for solder to bond.
- **Key concept:** Solder bonds by wetting: molten solder alloys with clean, hot metal. Flux cleans oxide off so it can wet. Heat the joint (pad and lead together), then feed solder into the joint, not onto the iron. Leaded 63/37 melts at 183 °C; lead-free SAC305 around 217 to 220 °C.
- **Analogy:** Glue that only sticks to a clean, warm surface: smear it on cold, dusty wood and it sits on top in a blob.
- **Interaction:** Predict-then-observe with a soldering simulation (heat the lead only, the pad only, or both), then multiple choice.
- **Misconception:** "Solder is glue: melt it on the iron and drip it onto the joint."

**9.2.3 Through-hole joints step by step**
- **Goal:** Make a good through-hole joint.
- **Key concept:** Insert, bend leads slightly to hold the part; touch the iron to pad and lead together for one to two seconds; feed solder into the joint until it forms a small cone; remove solder, then iron; trim the lead. A good joint is shiny (dull for lead-free) and concave.
- **Analogy:** Filling a tiny funnel: pour into the gap until it is just full, then stop.
- **Interaction:** Ordering (the steps), then spot the fault on drawn joints.
- **Misconception:** "More solder makes a stronger joint."

**9.2.4 Surface-mount by hand**
- **Goal:** Solder a two-pad part and an SOIC chip by hand.
- **Key concept:** Tin one pad; hold the part with tweezers and reflow that pad to tack it; check alignment; solder the other side; go back and reflow the first. For SOICs, tack two opposite corners first. Flux generously; solder bridges between pins come off with braid.
- **Analogy:** Hanging a picture: one nail first, straighten it, then the second nail.
- **Interaction:** Ordering (the steps), then categorize drawn results (good, bridged, tombstoned, misaligned).
- **Misconception:** "Surface-mount soldering needs special equipment." (A fine tip, tweezers, flux and 0805 parts are enough.)

**9.2.5 Good joints, bad joints, and fixing them**
- **Goal:** Recognize bad joints and repair them.
- **Key concept:** Cold joint (grainy, lumpy, poorly wetted), bridge (solder joining two pins), insufficient solder, lifted pad (from too much heat or force). Fixes: add flux and reheat; remove excess with desoldering braid or a solder sucker; for a lifted pad, a short wire to the next point on the net.
- **Analogy:** A doctor's chart of what healthy looks like, so the unhealthy stands out.
- **Interaction:** Spot the fault across a gallery of joints, then match pairs (fault, fix).
- **Misconception:** "If it holds the part in place, it is a good joint." (A cold joint can hold mechanically and still conduct intermittently.)

**9.2.6 Assembly order**
- **Goal:** Plan the order to solder parts on a board.
- **Key concept:** Smallest and lowest parts first (SMD, then resistors and diodes, then sockets, capacitors, connectors and tall parts); polarized parts checked before soldering; chips in sockets last, or soldered after a visual check. Check each stage before the next.
- **Analogy:** Packing a suitcase: flat things first, bulky things last.
- **Interaction:** Ordering (the night-light's parts), then multiple choice on why.
- **Misconception:** "Order does not matter; solder them as they come out of the bag."

**Chapter 9 checkpoint:** 15 questions on output files, BOMs, ordering options, soldering safety, how solder wets, joint quality and assembly order.

**Chapter 9 bench tasks (optional):**
- Export Gerbers and drill files for your night-light board and inspect them in KiCad's Gerber viewer. **KiCad only.**
- Write a BOM with real orderable part numbers. **KiCad only.**
- Practice soldering on a cheap practice kit or a piece of perforated board before your real board. **Real world only. Costs money** (roughly $5 to $15).

---

# Chapter 10: Bring-up and Capstone

## Section 10.1: Bringing up a new board

**10.1.1 Before power: look, then beep**
- **Goal:** Check a freshly built board for faults before applying any power.
- **Key concept:** Visual check with a magnifier (bridges, polarity, missing parts, pin 1); then measure resistance from supply to ground with the meter (recalls 2.2.6): near zero ohms means a short to find before anything else. Continuity checks on suspicious nets.
- **Analogy:** Walking around a car before driving it: tires, lights, nothing hanging off.
- **Interaction:** Virtual multimeter on a virtual board: find the solder bridge between supply and ground.
- **Misconception:** "Plug it in and see what happens; if it is wrong, it will just not work." (A short can burn traces, parts or a battery.)

**10.1.2 First power, with a limit**
- **Goal:** Power a new board for the first time in a way that limits damage.
- **Key concept:** Limit the current: a bench supply with a current limit set a little above the expected draw, or the meter in series on its current setting (recalls 2.2.5) so you see the draw at once. Compare with the power budget (recalls 10.1.4). Touch-test for hot parts carefully, with the back of a finger near (not on) each part. Remove power at once if anything is far off.
- **Analogy:** Opening a tap slowly the first time after a plumbing job, watching for drips.
- **Interaction:** Live simulation: power up three virtual boards; judge each by its current draw (normal, too high, zero) and choose the next step.
- **Misconception:** "If the battery voltage is right, the board is safe to connect."

**10.1.3 Rails first, then block by block**
- **Goal:** Test a board's sections in order using its test points.
- **Key concept:** Check every supply rail first, then follow the signal block by block (recalls 10.1.3's method: power, then input, decision, output), comparing each measured voltage with what the design predicts.
- **Analogy:** Checking the main water valve before blaming the kitchen tap.
- **Interaction:** Virtual multimeter fault hunt on a night-light board with a hidden fault (a wrong-pinout transistor).
- **Misconception:** "Start by checking the part that is not working." (It may be fine, starved of power or input by something upstream.)

**10.1.4 Fixing it: bodges and revision B**
- **Goal:** Repair a board fault with a cut and a jumper wire, and record it for the next version.
- **Key concept:** A bodge: cut a trace with a craft knife, add a fine insulated wire, or tack a part across pads. Record every fault and fix in a revision log, update the schematic and board, and increase the version number on the silkscreen. Most real boards go through at least one revision.
- **Analogy:** Patching a hole in a jacket so you can wear it, and noting to buy the next one a size up.
- **Interaction:** Spot the fault on the board, choose the bodge from options, then order the steps of a revision.
- **Misconception:** "A board that needs a bodge is a failure." (It is normal; the failure would be not recording it.)

## Section 10.2: Capstone: the night-light board

The capstone takes the night-light from lesson 10.1.5 (in its bench-task form: an LM358 comparator, light-dependent resistor, 47 kΩ and 10 kΩ resistors, a 10 kΩ threshold potentiometer, an NPN transistor with a 4.7 kΩ base resistor, an LED with a 330 Ω resistor, on a 4 × AA pack) and turns it into a two-layer board about 50 × 35 mm. Each lesson is one stage, completed in the board editor, with an optional KiCad version.

**10.2.1 From breadboard circuit to board schematic**
- **Goal:** Turn the breadboard circuit into a schematic ready for a board.
- **Key concept:** What a board adds that a breadboard left out: a keyed battery connector, a power switch, reverse-battery protection (a series Schottky diode, recalls 6.3.1), a 100 nF decoupling capacitor at the LM358's supply pin, a hysteresis resistor (recalls 9.3.3), the spare op-amp tied off (3.2.2), test points (8.3.1), mounting holes, and a clean ERC.
- **Analogy:** Turning a home recipe into one a restaurant kitchen can follow every night: same dish, with every step written down.
- **Interaction:** Schematic builder, extended, with ERC; numeric entry to recheck the LED current with the diode's drop included.
- **Misconception:** "The breadboard circuit worked, so the board schematic can be copied as it is."

**10.2.2 Footprints, outline and placement**
- **Goal:** Assign footprints, draw the outline and place the parts.
- **Key concept:** Choose between an all-through-hole build and a mixed build with 0805 parts and an SOIC LM358 (your decision). Outline first with two M3 mounting holes; battery connector and switch at one edge; LED and light sensor at the opposite edge, facing out and apart so the LED does not trigger its own sensor; pot reachable; blocks grouped. Check the transistor's pinout against its datasheet.
- **Analogy:** Furnishing a room: fixed things (door, window) first, then the furniture that must face them.
- **Interaction:** Board editor **(new)**, Place mode, graded on the rules and the tangle score.
- **Misconception:** "Place the LED right next to the sensor so it is easy to see both working." (The light will switch itself off as soon as it turns on.)

**10.2.3 Routing and the ground pour**
- **Goal:** Route the night-light board on two layers.
- **Key concept:** Ground pour on the bottom layer, unbroken; power traces wider (for example 0.5 mm) even though currents are small, for robustness; the decoupling capacitor's loop short; the sensor and threshold nodes short and away from the LED's current path; few vias.
- **Analogy:** The out-and-back trail, with every return path kept short and unblocked.
- **Interaction:** Board editor **(new)**, Route mode, graded on connectivity, rules, plane continuity and a short-loop check on the decoupling capacitor.
- **Misconception:** "Low-current boards do not need a ground plane." (It is not about current; it is about short return paths and easy routing.)

**10.2.4 Check, review and outputs**
- **Goal:** Finish the board: DRC, review, outputs and (optionally) order it.
- **Key concept:** Clean DRC; the review checklist (8.3.2); silkscreen with polarity marks, labels and a version number; Gerbers, drill file and BOM checked in a viewer. Then the optional real-world path: order, solder (9.2), bring up (10.1).
- **Analogy:** The final walk-through before handing over the keys to a new house.
- **Interaction:** Board editor **(new)**, Check mode, then the review checklist as an ordering-and-tick interaction, then the bench task.
- **Misconception:** "Design is finished when the last trace is routed." (Checking, documenting and outputs are part of design.)

**Chapter 10 checkpoint:** 12 questions on bring-up order, current-limited power, debugging by blocks, revisions and the capstone's design choices.

**Chapter 10 bench tasks (optional):**
- Complete the night-light board in the board editor. (In the app.)
- Complete it in KiCad, including the 3D view and output files. **KiCad only.**
- Order five boards, solder one, bring it up with the method in Section 10.1, and record a revision log. **Real world only. Costs money** (boards roughly $5 to $30 including shipping; parts roughly $5 to $10 beyond the Electronics kit).

---

# Appendix: Tools and costs

Everything here is optional. The lessons need only the app; the KiCad tasks need only a Mac. Prices are rough, in US dollars, as of late 2026, and change often (shipping and import charges especially).

**Software**

| Item | Notes | Cost |
|---|---|---|
| KiCad | Free, open source, runs on macOS. Schematic editor, PCB editor, 3D viewer, Gerber viewer and calculators included. | Free |

**Soldering kit** (first used in Chapter 9)

| Item | Notes | Rough cost |
|---|---|---|
| Temperature-controlled soldering iron | A basic station or a pen-style iron with a stand; a fine conical or small chisel tip | $30 to $90 |
| Solder | Lead-free (SAC305) recommended; rosin flux core; 0.5 to 0.8 mm diameter | $10 to $25 |
| Flux pen or paste | "No-clean" type | $5 to $12 |
| Desoldering braid and a solder sucker | For removing solder | $10 to $15 |
| Fine tweezers | For surface-mount parts | $5 to $10 |
| Flush cutters | For trimming leads | $5 to $10 |
| Brass-wool tip cleaner | Kinder to tips than a wet sponge | $5 to $10 |
| Safety glasses | Clipped leads fly | $5 to $10 |
| Fan or fume extractor | Pulls flux smoke away from your face; an open window helps too | $20 to $60 |
| Magnifier or loupe | For inspecting joints | $5 to $15 |
| Isopropyl alcohol and an old toothbrush | Cleaning flux residue | $5 to $10 |
| Heat-resistant silicone mat | Protects the table | $10 to $20 |

**Bench** (first used in Chapter 10)

| Item | Notes | Rough cost |
|---|---|---|
| Multimeter | Already in the Electronics kit | |
| Bench power supply with current limit | Optional; the meter in series does the job for the night-light | $40 to $100 |

**Boards and parts**

| Item | Notes | Rough cost |
|---|---|---|
| Five small two-layer boards | Up to about 100 × 100 mm from a budget factory; standard options | $2 to $10, plus $10 to $25 shipping |
| Night-light board parts | Battery connector, switch, Schottky diode, capacitors, through-hole or 0805 versions of the resistors; the rest is in the Electronics kit | $5 to $10 |

**Soldering safety summary** (taught in full in lesson 9.2.1): iron always in its stand; ventilate and move smoke away from your face; prefer lead-free solder; wash hands after soldering, especially with leaded solder; no food or drink at the bench; safety glasses; unplug the iron when you walk away.

---

# Decisions for you

1. **The capstone is the night-light as a real board.** It reuses a circuit you already understand, so every new idea is about the board, not the circuit. The alternative is a fresh project (for example, a small LED flasher or a sensor board for Embedded Systems), which would add new circuit ideas on top of the board ones.
2. **Through-hole only, or mixed with 0805 surface-mount** for the capstone. Through-hole is easier to solder; 0805 and SOIC teach the skills most modern boards need. Lesson 10.2.2 can offer both, or you can pick one.
3. **The board editor is a new interaction type** (and the schematic builder gets labels and an ERC button). It is the largest build item for this subject. About 22 lessons use it; until it exists they could fall back to static drawings with spot-the-fault and multiple choice.
4. **KiCad as the real-world tool.** It is free and runs on the Mac. The lessons stay tool-neutral, so another tool (EasyEDA in a browser, for example) could replace it in the bench tasks only.
5. **Size and depth:** 89 lessons, roughly 6 to 7 hours. Chapter 7 (noise and heat) is the natural place to trim or mark as advanced if you want to reach the capstone sooner.
6. **Real-world steps cost money and need care.** Ordering boards and soldering are optional and marked. Lead-free solder is the recommended default; say if you would rather the course use leaded solder, which is easier for beginners and needs stricter hand-washing.
