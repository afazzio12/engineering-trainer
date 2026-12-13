# Electronics Curriculum (Pilot Subject)

The complete lesson plan for **Electronics**: 10 chapters, 29 sections, 136 lessons. Each lesson teaches one idea in about 3 to 5 minutes, so the whole subject is roughly 9 hours of lessons plus review.

**Assumed starting point:** everyday arithmetic. No physics, no algebra beyond what the lessons teach as they go.

**Where you end up:** able to read a simple schematic, build it on a breadboard, measure it with a multimeter, calculate what it should do, and find out why it doesn't.

---

## How this differs from your outline

Your outline was: basics, circuit analysis, capacitors, diodes, power, analog, AC. Five changes, each for a beginner's benefit:

| Change | Reason |
|---|---|
| **Added Chapter 2: reading, building and measuring** | Schematics, breadboards and the multimeter are needed for everything after, and for the optional bench tasks. Taught early, every later chapter can use them. |
| **Moved power earlier** (Chapter 4, before capacitors) | Power needs only voltage, current and resistance. It explains heat, ratings and battery life, which you need the moment you choose a real resistor for an LED. |
| **Split "analog" in two**: transistors as switches (Chapter 7), then amplifiers and op-amps (Chapter 9) | Switching is the easier and more useful half, and needs only DC. Amplifying needs the idea of a changing signal. |
| **Moved AC before amplifiers** (Chapter 8) | An amplifier makes a signal bigger. That only means something once you know what a signal is. |
| **Added Chapter 10: putting it together** | Datasheets, debugging and one complete design, so the course ends with something built rather than a last topic. |

---

## Chapter overview

| # | Chapter | Sections | Lessons | About |
|---|---|---|---|---|
| 1 | The Four Big Ideas | 5 | 23 | Charge, current, voltage, resistance, Ohm's law |
| 2 | Reading, Building and Measuring | 2 | 11 | Schematics, breadboards, the multimeter, safety |
| 3 | Series and Parallel | 4 | 19 | Circuit analysis: how parts share voltage and current |
| 4 | Power and Energy | 3 | 12 | Watts, heat, ratings, battery life |
| 5 | Capacitors | 2 | 11 | Storing charge, timing, smoothing |
| 6 | Diodes and LEDs | 3 | 11 | One-way parts and how to light an LED properly |
| 7 | Transistors as Switches | 3 | 13 | Controlling big things with small signals |
| 8 | AC and Signals | 3 | 16 | Waves, inductors, filters, turning AC into DC |
| 9 | Amplifiers and Sensors | 3 | 15 | Gain, op-amps, connecting to the real world |
| 10 | Putting It Together | 1 | 5 | Datasheets, debugging, a complete design |

Each chapter ends with a **checkpoint** (a mixed set of 10 to 15 questions from the whole chapter) and a list of **optional bench tasks**, which can be done in the app, with real parts, or both.

---

## The analogy toolkit

Three analogies recur, each where it works best. Individual lessons add others.

| Analogy | Mapping | Best for | Where it breaks |
|---|---|---|---|
| **Water loop** | Pump = battery. Pressure difference = voltage. Flow = current. Narrow pipe = resistance. | Current, resistance, capacitors, diodes | Water spills out of an open pipe; charge does not leave an open wire. Always drawn as a closed, already-full loop. |
| **Height** | Height difference = voltage. Ski lift = battery. Slopes = resistors. Sea level = ground. | Voltage as a difference, voltage drops, Kirchhoff's voltage law, dividers | Says nothing about how much flows. |
| **Bicycle chain** | Pedals = battery. Chain = charges in the wire. Back wheel = load. | Current being the same all round a loop; energy delivered without charge being used up; everything starting at once | One path only. Cannot show branching. |

---

## How to read a lesson entry

- **Goal:** what you can do after the lesson, in one sentence.
- **Key concept:** the idea and any terms or formulas introduced.
- **Analogy:** the everyday picture the lesson uses.
- **Interaction:** the main activity (types are defined in [product-plan.md](product-plan.md), section 2).
- **Misconception:** the common wrong belief the lesson is built to correct.

---

## Bench tasks: two modes

Bench tasks are open-ended: you get a goal and the tools, with no guided steps. Each one can be done in either of two ways (details in [product-plan.md](product-plan.md), section 2.1):

- **In the app**, on a virtual bench with a breadboard, multimeter and scope. The app checks the result. Virtual parts are slightly off their labeled values, as real parts are.
- **With real parts**, using the starter kit in the appendix. You report how it went.

Unless a task is marked otherwise, it can be done either way. Two markers flag the exceptions:

- **App only:** needs an AC source or a scope, or involves destroying a part on purpose.
- **Real world only:** cannot be simulated.

Tasks that need the breadboard or the multimeter unlock once Chapter 2 has taught them. Where such a task belongs to an earlier lesson, it is shown from the start and becomes available then.

---

# Chapter 1: The Four Big Ideas

## Section 1.1: What is electricity?

**1.1.1 Electricity is charge on the move**
- **Goal:** Explain that electricity is tiny charged particles moving through a material, not a substance made at the battery.
- **Key concept:** Electric charge; electrons as the movable charges in metal; a wire is already full of them.
- **Analogy:** A garden hose that is already full of water: open the tap and water comes out the far end at once.
- **Interaction:** Simulation (zoom into a wire, switch the battery on, watch the charges drift) plus multiple choice.
- **Misconception:** "Wires are empty pipes that electricity pours into from the battery."

**1.1.2 Push and pull: positive and negative**
- **Goal:** Predict whether two charges will attract or repel.
- **Key concept:** Two kinds of charge; like charges repel, opposite charges attract; most objects are neutral because they hold equal amounts of both.
- **Analogy:** The ends of two magnets: same ends push apart, different ends pull together. (Charge is not magnetism; the lesson says so.)
- **Interaction:** Simulation (drag charges near each other) plus categorize (attract or repel).
- **Misconception:** "A neutral object has no charge in it."

**1.1.3 Conductors and insulators**
- **Goal:** Say which everyday materials let charge move and which do not.
- **Key concept:** Conductors have electrons that are free to move; insulators hold theirs in place.
- **Analogy:** A corridor where people can walk freely, versus a hall where everyone is belted into a seat.
- **Interaction:** Categorize materials into bins, then test each in a simulated circuit.
- **Misconception:** "Insulators have no electrons, so there is nothing to flow."

**1.1.4 A circuit is a loop**
- **Goal:** Recognize that charge flows only around a complete, closed path.
- **Key concept:** Closed circuit and open circuit.
- **Analogy:** A bicycle chain: remove one link and nothing moves anywhere.
- **Interaction:** Schematic builder (wire a battery and bulb so it lights, then break the loop) plus "which of these will light?".
- **Misconception:** "One wire from the battery to the bulb is enough: electricity travels to the bulb and is absorbed there."

## Section 1.2: Current

**1.2.1 Current: how much flows each second**
- **Goal:** Define current as the amount of charge passing a point each second, measured in amperes.
- **Key concept:** Current (symbol I), the ampere (A), the current meter.
- **Analogy:** Counting cars past a checkpoint each minute: it is about how many pass, not how fast each one is driving.
- **Interaction:** Simulation with a counting gate on the wire, plus estimate.
- **Misconception:** "Current is how fast the electrons are moving."

**1.2.2 Current isn't used up** *(written out in full in [sample-lesson.md](sample-lesson.md))*
- **Goal:** Explain why the current is the same on both sides of a bulb, and what the bulb uses instead.
- **Key concept:** Current is the same all the way round a single loop; components take energy, not charge.
- **Analogy:** A bicycle chain: the back wheel takes energy from the chain without eating any links.
- **Interaction:** Predict-then-observe with a movable current meter.
- **Misconception:** "The bulb uses up current, so less comes out than went in."

**1.2.3 Which way does it flow?**
- **Goal:** Draw current in the conventional direction (positive to negative) and know that electrons actually drift the other way.
- **Key concept:** Conventional current versus electron flow; why either gives the same answers.
- **Analogy:** A row of seats with one empty: as each person shuffles left, the empty seat travels right. Two descriptions of one event.
- **Interaction:** Trace the path (draw the direction arrows on a circuit) plus multiple choice.
- **Misconception:** "One direction is wrong, so calculations that use it must be wrong too."

**1.2.4 Amps, milliamps and microamps**
- **Goal:** Convert between A, mA and µA and judge whether a current is large or small.
- **Key concept:** Metric prefixes; typical currents (an LED about 10 to 20 mA, a phone charger 1 to 2 A, a kettle about 10 A).
- **Analogy:** Meters and millimeters: the same quantity, in a size that suits what you are measuring.
- **Interaction:** Match pairs and ordering (rank devices by current), with numeric conversions.
- **Misconception:** "Milliamps and amps are different kinds of thing."

## Section 1.3: Voltage

**1.3.1 Voltage: the push**
- **Goal:** Describe voltage as the push that drives charge around a circuit, measured in volts.
- **Key concept:** Voltage (symbol V), the volt; more push gives more flow through the same circuit.
- **Analogy:** The pressure difference a pump creates in a closed loop of pipe.
- **Interaction:** Simulation (a voltage slider changes the flow and the bulb's brightness) with a prediction first.
- **Misconception:** "Voltage and current are the same thing", or "voltage flows through the wire".

**1.3.2 Voltage is always between two points**
- **Goal:** State any voltage as a difference between two places, never as a property of one.
- **Key concept:** Potential difference; a voltmeter has two probes for a reason.
- **Analogy:** Height: "three meters up" means nothing until you say above what.
- **Interaction:** Virtual multimeter (place two probes in different spots and compare readings).
- **Misconception:** "This wire has 9 volts in it."

**1.3.3 Batteries are pumps, not tanks**
- **Goal:** Explain that a battery holds a steady voltage, and the current depends on what you connect to it.
- **Key concept:** A battery as a voltage source; the circuit decides the current.
- **Analogy:** A pump that keeps a constant pressure difference: how much water flows depends on the pipes.
- **Interaction:** Simulation (swap different loads onto the same battery; voltage holds, current changes).
- **Misconception:** "A battery pushes out a fixed amount of current."

**1.3.4 Ground: choosing where zero is**
- **Goal:** Use a reference point called ground to give the voltage "at" any point in a circuit.
- **Key concept:** Ground as the agreed 0 V reference; the ground symbol.
- **Analogy:** Sea level: mountain heights are all measured from one agreed zero.
- **Interaction:** Virtual multimeter with the black probe fixed on ground; label the voltage at each point.
- **Misconception:** "Ground is where electricity drains away", or "ground must be connected to the actual earth".

## Section 1.4: Resistance

**1.4.1 Resistance: how hard it is to push through**
- **Goal:** Describe resistance as opposition to current, measured in ohms.
- **Key concept:** Resistance (symbol R), the ohm (Ω); for the same push, more resistance means less current everywhere in the loop.
- **Analogy:** Pinching a hose: the flow drops along the whole hose, not only past the pinch.
- **Interaction:** Simulation (a resistance slider with a fixed battery) with a prediction first.
- **Misconception:** "A resistor only slows the current after it; before it, the current is still full."

**1.4.2 What gives a wire its resistance**
- **Goal:** Predict how length, thickness and material change resistance.
- **Key concept:** Longer means more resistance; thicker means less; material matters.
- **Analogy:** Drinking through a straw: a long thin one is hard work, a short fat one is easy.
- **Interaction:** Simulation (sliders for length, thickness, material) plus ranking.
- **Misconception:** "A thicker wire has more resistance because there is more metal to get through."

**1.4.3 Resistors: resistance on purpose**
- **Goal:** Recognize a resistor and its symbol, and say why circuits include them.
- **Key concept:** The resistor as a part with a chosen fixed resistance; its schematic symbols; kΩ and MΩ.
- **Analogy:** A tap left partly closed to set the flow you want.
- **Interaction:** Match pairs (photo, symbol, value) plus simulation (add a resistor to protect a bulb).
- **Misconception:** "Resistors just waste electricity; a good circuit would have none."

**1.4.4 Reading resistor color bands**
- **Goal:** Read the value of a four-band resistor.
- **Key concept:** First digit, second digit, multiplier, tolerance; which end to start from.
- **Analogy:** A number read aloud as "four, seven, then add two zeros".
- **Interaction:** Color-band decoding, both directions (bands to value, value to bands).
- **Misconception:** "The third band is a third digit."

**1.4.5 Tolerance and standard values**
- **Goal:** Explain why a real resistor is only close to its marked value, and why only certain values are sold.
- **Key concept:** Tolerance as a percentage; the standard value series; picking the nearest.
- **Analogy:** Shoe sizes: you buy the nearest size, and a "size 9" varies a little between makers.
- **Interaction:** Estimate (is this measured value within tolerance?) plus choose the nearest standard value.
- **Misconception:** "A 470 Ω resistor that measures 465 Ω is faulty."

## Section 1.5: Ohm's law

**1.5.1 Three dials, one rule**
- **Goal:** Find by experiment that current rises with voltage and falls with resistance.
- **Key concept:** Current depends on both voltage and resistance; you choose two and the third follows.
- **Analogy:** Water again: more pressure, more flow; narrower pipe, less flow.
- **Interaction:** Simulation with two sliders and a live graph, predict-then-observe.
- **Misconception:** "Voltage, current and resistance can each be set to whatever I like."

**1.5.2 Ohm's law: I = V ÷ R**
- **Goal:** Calculate the current from a voltage and a resistance.
- **Key concept:** I = V / R.
- **Analogy:** Flow equals push divided by squeeze.
- **Interaction:** Formula builder, then numeric entry, each answer checked live against the simulation.
- **Misconception:** Putting the numbers in upside down (R ÷ V), from not asking "should the answer get bigger or smaller?".

**1.5.3 Rearranging: finding V or R**
- **Goal:** Rearrange Ohm's law to find whichever of the three is missing.
- **Key concept:** V = I × R and R = V / I as the same relationship viewed from different sides.
- **Analogy:** 12 = 3 × 4: know any two numbers and you can find the third.
- **Interaction:** Formula builder (drag tiles to rearrange) plus numeric entry.
- **Misconception:** "These are three separate laws to memorize."

**1.5.4 Ohm's law with real-world units**
- **Goal:** Use milliamps and kilohms in a calculation without slipping by a factor of a thousand.
- **Key concept:** Convert before calculating; the shortcut "volts ÷ kilohms = milliamps".
- **Analogy:** Adding meters to centimeters: convert first or the sum is nonsense.
- **Interaction:** Numeric entry with a unit picker, plus spot the error in worked solutions.
- **Misconception:** "5 V across 1 kΩ gives 5 A."

**1.5.5 Short circuits and open circuits**
- **Goal:** Predict what happens when resistance is almost zero, or effectively infinite.
- **Key concept:** Short circuit (very large current, heat, danger); open circuit (no current).
- **Analogy:** A short is a hole in the dam: everything rushes through the easy gap and nothing turns the mill wheel. An open is a raised drawbridge.
- **Interaction:** Spot the fault, plus simulation (put a wire across a bulb and watch).
- **Misconception:** "A short circuit is a shorter, more efficient path, so things work better."

**1.5.6 When Ohm's law bends**
- **Goal:** Know that Ohm's law describes resistors, and that some parts do not have one fixed resistance.
- **Key concept:** Ohmic and non-ohmic parts; a bulb filament's resistance rises as it heats.
- **Analogy:** A crowd pushing through a door that narrows the harder they push.
- **Interaction:** Graph reading (compare a resistor's straight line with a bulb's curve).
- **Misconception:** "Everything has one fixed resistance, so V = I × R works the same way for every part."

**Chapter 1 bench tasks (optional; app or real parts unless marked):**
- Sort a handful of resistors by their color bands. (In the app: a tray of drawn resistors.)
- Find three conductors and three insulators around the house, to test once you reach Chapter 2. **Real world only.**
- Measure the current on the way into an LED and on the way out (from lesson 1.2.2; available after lesson 2.2.5).

---

# Chapter 2: Reading, Building and Measuring

## Section 2.1: Schematics

**2.1.1 Symbols: the alphabet of circuits**
- **Goal:** Recognize the symbols for a battery, resistor, lamp, switch, LED and ground.
- **Key concept:** A schematic shows what is connected to what, using standard symbols.
- **Analogy:** The legend on a map: a small set of symbols you learn once and read everywhere.
- **Interaction:** Match pairs (symbol, name, photo).
- **Misconception:** "A schematic is a picture of what the circuit looks like."

**2.1.2 Wires, junctions and crossings**
- **Goal:** Tell wires that are joined from wires that merely cross, and treat everything joined by wire as one point.
- **Key concept:** The junction dot; a node (every place connected by plain wire is electrically the same place).
- **Analogy:** A subway map: lines that cross on the page versus an interchange station.
- **Interaction:** Tap a point and highlight everything connected to it.
- **Misconception:** "Lines that cross are always connected", and "the two ends of a wire are at different voltages".

**2.1.3 Same circuit, different drawing**
- **Goal:** Recognize two differently drawn schematics as the same circuit by tracing connections.
- **Key concept:** Connections matter; layout on the page does not.
- **Analogy:** A subway map versus the real streets: different shapes, same stations in the same order.
- **Interaction:** Match equivalent schematics; drag parts around and see that the meters do not change.
- **Misconception:** "If it is drawn differently, it behaves differently."

**2.1.4 Switches and push-buttons**
- **Goal:** Read switch symbols and predict which lamps light for a given switch position.
- **Key concept:** Open and closed; a toggle stays put, a push-button springs back.
- **Analogy:** A drawbridge: down, traffic crosses; up, nothing does.
- **Interaction:** Simulation (tap switches) with a prediction first.
- **Misconception:** "A switch has to come before the lamp to control it."

## Section 2.2: At the bench

**2.2.1 Breadboards: what is connected underneath**
- **Goal:** Say which holes on a breadboard are connected to each other.
- **Key concept:** Rows of five joined holes; power rails along the edges; the gap down the middle.
- **Analogy:** Short power strips hidden under the plastic: every hole in a row is a socket on the same strip.
- **Interaction:** Tap-to-reveal "x-ray" view, then "are these two holes connected?".
- **Misconception:** "Parts sitting next to each other on the board are connected."

**2.2.2 From schematic to breadboard**
- **Goal:** Lay out a battery, resistor and LED on a breadboard from a schematic.
- **Key concept:** Each node in the schematic becomes one row on the board.
- **Analogy:** A recipe: it tells you what goes together, and you choose which bowl.
- **Interaction:** Breadboard builder.
- **Misconception:** Putting both legs of a part in the same row, which connects the part to itself.

**2.2.3 Meet the multimeter**
- **Goal:** Choose the right dial position and sockets to measure voltage, current or resistance.
- **Key concept:** One instrument, three jobs; the common socket and the others.
- **Analogy:** A pocket multi-tool: pick the right blade before you cut.
- **Interaction:** Virtual multimeter (dial and sockets) plus match pairs.
- **Misconception:** "The meter works out what I am trying to measure."

**2.2.4 Measuring voltage: across**
- **Goal:** Measure the voltage across a part without disturbing the circuit.
- **Key concept:** A voltmeter connects in parallel and takes almost no current.
- **Analogy:** Holding a tape measure between two steps of a staircase: you do not rebuild the stairs to do it.
- **Interaction:** Virtual multimeter (place the probes).
- **Misconception:** "To measure voltage, break the circuit and put the meter in the gap."

**2.2.5 Measuring current: in line**
- **Goal:** Measure current by putting the meter into the path, and explain why putting it across a part is a mistake.
- **Key concept:** An ammeter connects in series and has almost no resistance, so across a battery it is a short circuit.
- **Analogy:** A water meter: it has to be plumbed into the pipe so all the water passes through it.
- **Interaction:** Virtual multimeter (open the circuit and insert the meter) plus spot the fault.
- **Misconception:** "Current is measured like voltage, by touching the probes to both ends of the part."

**2.2.6 Measuring resistance and checking continuity**
- **Goal:** Measure a resistor and test whether two points are connected.
- **Key concept:** The meter supplies its own small test current, so the circuit must be unpowered; the continuity beep.
- **Analogy:** Checking a hose for a blockage by blowing through it yourself, with the tap turned off.
- **Interaction:** Virtual multimeter, then a fault hunt for a broken wire.
- **Misconception:** "Resistance can be measured while the circuit is running."

**2.2.7 Staying safe**
- **Goal:** Judge which situations are harmless, which need care and which are never for beginners.
- **Key concept:** Battery-level voltages are low risk to touch; shorted batteries (lithium especially) burn; wall power can kill.
- **Analogy:** A paddling pool and a river in flood: the same water, a very different push behind it.
- **Interaction:** Categorize scenarios (fine, take care, never).
- **Misconception:** "Only voltage matters" or "only current matters". (A static spark is thousands of volts and harmless; a car battery is 12 V and can melt a wrench.)

**Chapter 2 bench tasks (optional; app or real parts unless marked):**
- Build the battery, resistor and LED circuit.
- Measure the battery's voltage.
- Measure the circuit's current.
- Measure five resistors and compare each with its color bands. (None will match exactly, in either mode.)
- Use continuity to map which breadboard holes are joined.
- Put the meter across the battery on its current setting and see what happens. **App only.**

---

# Chapter 3: Series and Parallel

## Section 3.1: Series circuits

**3.1.1 One path: series circuits**
- **Goal:** Identify parts in series and state that the same current flows through each.
- **Key concept:** Series means one path with no junctions between the parts.
- **Analogy:** A single-lane road with toll booths: every car passes every booth.
- **Interaction:** Trace the path, plus categorize (series or not).
- **Misconception:** "Parts drawn in a row are in series."

**3.1.2 Resistances in series add up**
- **Goal:** Find the total resistance of resistors in series.
- **Key concept:** R total = R1 + R2 + ...; the order makes no difference.
- **Analogy:** Two narrow sections in one hose: the squeezes add.
- **Interaction:** Simulation (add resistors, watch the current fall) plus numeric entry.
- **Misconception:** "The first resistor in line matters most because the current reaches it first."

**3.1.3 Sharing the voltage**
- **Goal:** Find the voltage across each resistor in a series circuit.
- **Key concept:** Voltage drop; each resistor drops V = I × R; the larger resistor takes the larger share.
- **Analogy:** Skiing down a hill in stages: the total height lost is split between the slopes, and the bigger slope takes more of it.
- **Interaction:** Virtual multimeter with a prediction first.
- **Misconception:** "Every part gets the full battery voltage", or "the voltage always splits equally".

**3.1.4 Kirchhoff's voltage law**
- **Goal:** Check that the voltage drops around a loop add up to the supply voltage.
- **Key concept:** Kirchhoff's voltage law: rises and drops around any closed loop sum to zero.
- **Analogy:** A round walk in the hills: back at the start, total climb equals total descent.
- **Interaction:** Numeric entry (fill in the missing voltage).
- **Misconception:** "Some voltage is left over and returns to the battery."

**3.1.5 The voltage divider**
- **Goal:** Calculate the output of a two-resistor voltage divider.
- **Key concept:** V out = V in × R2 / (R1 + R2); the output depends on the ratio.
- **Analogy:** Standing partway down a ramp: your height is the fraction of the ramp still below you.
- **Interaction:** Simulation (slide the ratio) plus formula builder and numeric entry.
- **Misconception:** "Bigger resistors give a different output." (1 kΩ over 1 kΩ and 10 kΩ over 10 kΩ give the same voltage.)

**3.1.6 Potentiometers: the adjustable divider**
- **Goal:** Explain how a three-terminal potentiometer produces an adjustable voltage.
- **Key concept:** A resistive track with a sliding contact (the wiper); a divider whose ratio you turn by hand.
- **Analogy:** Sliding up and down the same ramp.
- **Interaction:** Simulation (turn the knob, read the wiper voltage) plus label the terminals.
- **Misconception:** "A potentiometer is a two-terminal part that just adds resistance."

## Section 3.2: Parallel circuits

**3.2.1 Side by side: parallel circuits**
- **Goal:** Identify parts in parallel and state that each has the same voltage across it.
- **Key concept:** Parallel means connected between the same two nodes.
- **Analogy:** Several checkout lanes between the same entrance and the same exit.
- **Interaction:** Trace the path, plus virtual multimeter across each branch.
- **Misconception:** "The voltage is split between the branches, the way current is."

**3.2.2 Kirchhoff's current law**
- **Goal:** Find a missing current at a junction.
- **Key concept:** Kirchhoff's current law: current into a junction equals current out.
- **Analogy:** A river forking around an island and rejoining: no water is lost or gained.
- **Interaction:** Numeric entry (fill in the missing branch current) plus simulation.
- **Misconception:** "Current always splits equally at a junction."

**3.2.3 More paths, less resistance**
- **Goal:** Predict that adding a parallel branch lowers total resistance and raises total current.
- **Key concept:** Each new branch is one more way through.
- **Analogy:** Opening another checkout lane: more shoppers get through per minute, though no lane is faster.
- **Interaction:** Predict-then-observe (add branches, watch the battery current).
- **Misconception:** "Adding a resistor always adds resistance."

**3.2.4 Calculating parallel resistance**
- **Goal:** Calculate the combined resistance of resistors in parallel.
- **Key concept:** 1/R total = 1/R1 + 1/R2; product over sum for two; two equal resistors give half; the answer is always below the smallest.
- **Analogy:** Two pipes side by side behave like one wider pipe.
- **Interaction:** Numeric entry plus estimate (a sanity check before calculating).
- **Misconception:** "The total is the average of the two", or "the total is their sum".

**3.2.5 The "path of least resistance" myth**
- **Goal:** Explain that current takes every available path, with more going through the easier ones.
- **Key concept:** Current divides in inverse proportion to resistance.
- **Analogy:** Traffic choosing between a highway and a back road: most take the highway, but some still take the back road.
- **Interaction:** Simulation (two branches with sliders) plus ranking.
- **Misconception:** "Electricity only takes the path of least resistance."

## Section 3.3: Mixed circuits and real batteries

**3.3.1 Spotting series and parallel in a mixed circuit**
- **Goal:** Pick out which parts of a mixed circuit are in series and which are in parallel.
- **Key concept:** Series: same current, no junction between. Parallel: same two nodes. Some pairs are neither.
- **Analogy:** Reading a road map: stretches with no turn-offs between them, versus alternative routes between the same two towns.
- **Interaction:** Tap to highlight groups, plus categorize pairs (series, parallel, neither).
- **Misconception:** "Any two resistors are either in series or in parallel."

**3.3.2 Simplify, step by step**
- **Goal:** Reduce a mixed network to a single equivalent resistance.
- **Key concept:** Replace one series or parallel group at a time, innermost first.
- **Analogy:** Working out a long sum by doing the brackets first.
- **Interaction:** Ordering (the steps), then a guided simulation where tapping a group merges it.
- **Misconception:** "Start at the battery and work along left to right."

**3.3.3 Working back out**
- **Goal:** From the total current, find the voltage and current for every resistor.
- **Key concept:** Expand the simplified circuit back one step at a time, using Ohm's law at each.
- **Analogy:** Knowing the total journey time, then zooming back into the map to time each leg.
- **Interaction:** Multi-step numeric entry, checked against the simulation.
- **Misconception:** "The total current flows through every resistor."

**3.3.4 Loading: why a divider sags**
- **Goal:** Predict that a divider's output falls when something is connected to it.
- **Key concept:** A load sits in parallel with the lower resistor and changes the ratio.
- **Analogy:** A tap that holds good pressure until you actually draw water from it.
- **Interaction:** Predict-then-observe (connect a load; slide its resistance).
- **Misconception:** "A voltage divider is a power supply: it gives the same voltage whatever I connect."

**3.3.5 Batteries in series and parallel**
- **Goal:** Combine cells to get a target voltage, and say what parallel cells are for.
- **Key concept:** Series adds voltage; parallel keeps the voltage and shares the load, so the pack lasts longer.
- **Analogy:** Pumps one after another add pressure; pumps side by side share the work at the same pressure.
- **Interaction:** Schematic builder (reach a target voltage) plus spot the fault (a cell in backward).
- **Misconception:** "Two batteries in parallel give double the voltage."

**3.3.6 Real batteries sag: internal resistance**
- **Goal:** Explain why a battery's voltage drops when it is working hard.
- **Key concept:** Internal resistance: a small resistor effectively in series inside every battery.
- **Analogy:** A pump with a narrow outlet built into it.
- **Interaction:** Simulation (load slider) plus numeric entry.
- **Misconception:** "A battery always delivers the voltage printed on it", and "a flat battery reads 0 V".

## Section 3.4: Troubleshooting

**3.4.1 Opens and shorts in series and parallel**
- **Goal:** Predict what a broken or shorted part does to the rest of a circuit.
- **Key concept:** A break in series stops everything; a break in parallel stops only its branch; a short in parallel takes everything down.
- **Analogy:** Old holiday lights (one bulb out and the string goes dark) versus the lights in a house.
- **Interaction:** Spot the fault.
- **Misconception:** "One failed part always kills the whole circuit", or "it never affects anything else".

**3.4.2 Finding a fault with a voltmeter**
- **Goal:** Find a break in a series circuit by measuring voltages.
- **Key concept:** With no current, good parts drop no voltage, so the full supply voltage appears across the break.
- **Analogy:** A blocked pipe: the whole pressure difference sits across the blockage.
- **Interaction:** Virtual multimeter fault hunt.
- **Misconception:** "The broken part will read 0 V, because nothing is happening there."

**Chapter 3 bench tasks (optional; app or real parts):**
- Build a voltage divider and measure its output.
- Turn a potentiometer and watch the voltage follow.
- Put two LEDs, each with its own resistor, in parallel, then pull one out.
- Connect a load to your divider and watch the output sag.

---

# Chapter 4: Power and Energy

## Section 4.1: Power

**4.1.1 Energy and power are different things**
- **Goal:** Tell energy (a total) from power (a rate).
- **Key concept:** The joule; the watt as joules per second.
- **Analogy:** Distance and speed: one is how far, the other is how fast you are covering it.
- **Interaction:** Categorize statements (energy or power) plus match units.
- **Misconception:** "A higher-watt device always uses more energy." (It depends how long it runs.)

**4.1.2 Power = voltage × current**
- **Goal:** Calculate the power a part uses from its voltage and current.
- **Key concept:** P = V × I.
- **Analogy:** A water wheel: its power depends on both how hard the water pushes and how much of it flows.
- **Interaction:** Simulation (two sliders, a power readout) plus numeric entry.
- **Misconception:** "High voltage means high power." (A static spark: thousands of volts, almost no current.)

**4.1.3 Power in a resistor**
- **Goal:** Calculate a resistor's power from whichever two of V, I and R you know.
- **Key concept:** P = I² × R and P = V² / R, both from combining P = V × I with Ohm's law.
- **Analogy:** Rubbing your hands together: go a little faster and the heat climbs steeply.
- **Interaction:** Formula builder plus numeric entry.
- **Misconception:** "More resistance always means more heat." (At fixed voltage, more resistance means less.)

**4.1.4 Where the power goes**
- **Goal:** Account for all the power a battery supplies.
- **Key concept:** Power supplied equals the sum of power used; it leaves as heat, light or motion.
- **Analogy:** A household budget: every dollar coming in is spent somewhere.
- **Interaction:** Simulation (a bar chart of power per part) plus numeric entry (fill in the missing power).
- **Misconception:** "Power just gets used up and disappears."

**4.1.5 Power ratings: don't cook your parts**
- **Goal:** Check that a resistor can survive the power it must handle.
- **Key concept:** The power rating (¼ W is typical); leaving a safety margin.
- **Analogy:** The load limit printed on a ladder.
- **Interaction:** Spot the fault (which resistor overheats?) plus choose a suitable part.
- **Misconception:** "Any resistor with the right ohms will do; the size is cosmetic."

**4.1.6 Which bulb is brighter?**
- **Goal:** Predict the relative brightness of identical bulbs wired in series and in parallel.
- **Key concept:** Brightness follows power; series bulbs share the voltage, parallel bulbs each get all of it.
- **Analogy:** Two workers splitting one wage versus each earning a full wage.
- **Interaction:** Ranking, then the simulation to check.
- **Misconception:** "The bulb nearest the battery is the brightest."

## Section 4.2: Batteries and energy

**4.2.1 Battery capacity: milliamp-hours**
- **Goal:** Read a battery's mAh rating as "this much current for this long".
- **Key concept:** Capacity = current × time.
- **Analogy:** The size of a fuel tank.
- **Interaction:** Numeric entry plus ordering (rank batteries by capacity).
- **Misconception:** "mAh says how much current the battery pushes out."

**4.2.2 How long will it run?**
- **Goal:** Estimate how long a battery will power a circuit.
- **Key concept:** Run time ≈ capacity ÷ current, with a margin because real batteries fall short.
- **Analogy:** Tank size divided by fuel use gives hours of driving.
- **Interaction:** Estimate, then numeric entry.
- **Misconception:** "A bigger-capacity battery makes the device run harder or brighter."

**4.2.3 Watt-hours and the electricity bill**
- **Goal:** Compare the energy in different batteries, and work out what an appliance costs to run.
- **Key concept:** Wh = V × Ah; the kilowatt-hour as the unit on a bill.
- **Analogy:** Comparing fuel tanks by how far they take you, not by liters, when the fuels differ.
- **Interaction:** Numeric entry (cost of running a heater) plus compare batteries of different voltage.
- **Misconception:** "Two batteries with the same mAh hold the same energy." (Voltage matters too.)

## Section 4.3: Protection and efficiency

**4.3.1 Fuses: the deliberate weak link**
- **Goal:** Explain what a fuse does and choose a sensible rating.
- **Key concept:** A fuse melts and opens the circuit when the current is too high, protecting the wiring.
- **Analogy:** The weakest link in a chain, put there on purpose where it is cheap to replace.
- **Interaction:** Simulation (overload until the fuse blows) plus choose a rating.
- **Misconception:** "A bigger fuse is safer", and "a fuse protects me from electric shock".

**4.3.2 Why wires get warm**
- **Goal:** Explain why high current needs thick wire.
- **Key concept:** Wires have a little resistance; the heat in them rises with the square of the current.
- **Analogy:** Too many people pushing through a narrow corridor.
- **Interaction:** Simulation (current and thickness sliders, a temperature readout) plus ranking.
- **Misconception:** "Wires have no resistance, so their thickness never matters."

**4.3.3 Efficiency**
- **Goal:** Calculate efficiency as useful output divided by total input.
- **Key concept:** Efficiency as a percentage; the remainder is nearly always heat.
- **Analogy:** Take-home pay as a share of salary.
- **Interaction:** Numeric entry plus ordering (rank devices by efficiency).
- **Misconception:** "Wasted power is gone." (It is all still there, as heat you did not want.)

**Chapter 4 bench tasks (optional; app or real parts unless marked):**
- Measure an LED circuit's voltage and current and calculate its power.
- Estimate how long your battery pack would run it.
- Work out the power in every resistor you have used so far and confirm each is comfortably under ¼ W.
- Overload a ¼ W resistor on purpose and watch what happens. **App only.**

---

# Chapter 5: Capacitors

## Section 5.1: What a capacitor does

**5.1.1 Capacitors: a small reservoir**
- **Goal:** Describe a capacitor as a part that stores charge and hands it back.
- **Key concept:** Two plates separated by an insulator; charge builds on the plates and nothing crosses the gap.
- **Analogy:** A tank divided by a stretchy rubber sheet: push water in one side and the sheet stretches, pushing the same amount out of the other side, then springs back when you let go.
- **Interaction:** Simulation (charge a capacitor, then discharge it through a bulb) with a prediction first.
- **Misconception:** "A capacitor is a small battery", and "charge flows through a capacitor".

**5.1.2 Capacitance and the farad**
- **Goal:** Relate the charge stored to capacitance and voltage, and read µF, nF and pF.
- **Key concept:** Q = C × V; the farad and its small prefixes.
- **Analogy:** The width of a bucket: a wide bucket holds more water for the same water level.
- **Interaction:** Simulation (capacitance slider) plus match pairs for unit conversion.
- **Misconception:** "A bigger capacitor gives a higher voltage."

**5.1.3 Charging through a resistor**
- **Goal:** Sketch how a capacitor's voltage rises: fast at first, then ever slower.
- **Key concept:** As the capacitor's voltage rises, less voltage is left to drive current, so charging slows.
- **Analogy:** Pumping up a tire: easy at first, harder the fuller it gets.
- **Interaction:** Graph reading (pick the right curve as a prediction), then simulation with a live graph.
- **Misconception:** "It charges at a steady rate and then stops."

**5.1.4 The time constant**
- **Goal:** Use R × C to estimate how long charging takes.
- **Key concept:** τ = R × C; about 63% after one time constant; effectively full after five.
- **Analogy:** Paying off the same fraction of what is left of a debt every month: big payments early, tiny ones at the end.
- **Interaction:** Simulation (R and C sliders) plus numeric entry and graph reading.
- **Misconception:** "After one time constant it is fully charged", and "a bigger battery charges it faster".

**5.1.5 Discharging**
- **Goal:** Describe how voltage and current fall as a capacitor empties through a resistor.
- **Key concept:** The same curve, mirrored; the same time constant.
- **Analogy:** A bucket with a hole near the bottom: a strong jet when full, a dribble when nearly empty.
- **Interaction:** Graph reading, numeric entry, simulation.
- **Misconception:** "A capacitor dumps all its charge in an instant."

**5.1.6 Blocks steady, passes changes**
- **Goal:** Predict what a capacitor does at switch-on and what it does once things settle.
- **Key concept:** At the first instant, an empty capacitor lets current flow freely; once charged, it stops steady current.
- **Analogy:** The rubber sheet again: water cannot flow through it steadily, but a wiggle on one side makes a wiggle on the other.
- **Interaction:** Predict-then-observe (a bulb in series flashes at switch-on, then fades out).
- **Misconception:** "A capacitor is a gap in the circuit, so current can never flow."

## Section 5.2: Using capacitors

**5.2.1 Capacitors in parallel and in series**
- **Goal:** Find the total capacitance of capacitors combined either way.
- **Key concept:** Parallel adds; series gives less than the smallest. The reverse of resistors.
- **Analogy:** Two buckets side by side make one wider bucket.
- **Interaction:** Numeric entry plus categorize.
- **Misconception:** "Capacitors combine the same way resistors do."

**5.2.2 Smoothing a bumpy supply**
- **Goal:** Explain why a capacitor is placed across a power supply.
- **Key concept:** The capacitor supplies charge during dips and absorbs it during peaks.
- **Analogy:** A water tower: it keeps pressure steady when the whole town showers at once.
- **Interaction:** Simulation (a scope trace with and without the capacitor; a slider for its size).
- **Misconception:** "A capacitor boosts the voltage."

**5.2.3 Timing with R and C**
- **Goal:** Choose a resistor and capacitor to produce a wanted delay.
- **Key concept:** The time to reach a threshold voltage is set by R × C.
- **Analogy:** A sand timer: the time depends on both the amount of sand and the width of the neck.
- **Interaction:** Design task in the simulation (hit a target delay) plus numeric entry.
- **Misconception:** "Only the capacitor sets the timing."

**5.2.4 Real capacitors: types, polarity and codes**
- **Goal:** Tell ceramic from electrolytic capacitors, fit polarized ones the right way round, and read a value code such as "104".
- **Key concept:** Polarity markings; voltage rating; the three-digit code.
- **Analogy:** A tire's maximum pressure rating, plus a "this way up" label.
- **Interaction:** Spot the fault (reversed or under-rated capacitor) plus code decoding.
- **Misconception:** "Any capacitor can go in either way round."

**5.2.5 Stored energy and staying safe**
- **Goal:** Explain that a capacitor can hold energy after the power is removed.
- **Key concept:** Energy = ½ × C × V²; large or high-voltage capacitors stay charged; bleed resistors.
- **Analogy:** A compressed spring: it holds its energy with nobody touching it.
- **Interaction:** Categorize scenarios plus numeric entry.
- **Misconception:** "Unplugged means safe."

**Chapter 5 bench tasks (optional; app or real parts unless marked):**
- Charge a large capacitor and run an LED from it.
- Time the fade with two different resistors.
- Build an RC delay and compare it with your calculation.
- Fit an electrolytic capacitor backward and see how it fails. **App only.**

---

# Chapter 6: Diodes and LEDs

## Section 6.1: The diode

**6.1.1 The one-way valve**
- **Goal:** Predict whether a diode will conduct from the way it faces.
- **Key concept:** Forward (conducts) and reverse (blocks).
- **Analogy:** A one-way valve in a pipe, or a turnstile.
- **Interaction:** Predict-then-observe (flip the diode in the simulation).
- **Misconception:** "A reversed diode lets a reduced current through, like a resistor."

**6.1.2 Anode, cathode and the stripe**
- **Goal:** Identify a diode's two ends on the symbol and on the real part.
- **Key concept:** Anode and cathode; the symbol's arrow points the way conventional current flows; the stripe marks the cathode.
- **Analogy:** The arrow on a one-way street sign.
- **Interaction:** Match pairs plus spot the fault (which of these diodes conduct?).
- **Misconception:** "The arrow shows which way the electrons go."

**6.1.3 Forward voltage: the toll**
- **Goal:** Account for the roughly 0.7 V a conducting silicon diode keeps for itself.
- **Key concept:** Forward voltage; subtract it from the supply to find what the rest of the circuit gets.
- **Analogy:** A spring-loaded valve: it needs a certain pressure to open, and that pressure is lost across it.
- **Interaction:** Virtual multimeter plus numeric entry.
- **Misconception:** "A conducting diode is like a plain wire, with no voltage across it."

**6.1.4 The diode's curve**
- **Goal:** Read a diode's current-versus-voltage graph and contrast it with a resistor's.
- **Key concept:** Almost nothing below the forward voltage, then a steep rise; a diode has no single resistance.
- **Analogy:** A floodgate: nothing, nothing, then suddenly a great deal.
- **Interaction:** Graph reading (drag the operating point; compare with a resistor's straight line).
- **Misconception:** "A diode has a fixed resistance, so Ohm's law applies to it directly."

**6.1.5 Limits: too much current, too much reverse voltage**
- **Goal:** Pick a diode whose ratings suit a circuit.
- **Key concept:** Maximum forward current; maximum reverse voltage.
- **Analogy:** A valve flap that tears if the backward pressure is too great.
- **Interaction:** Choose a part from short datasheet extracts, plus spot the fault.
- **Misconception:** "A diode blocks any reverse voltage, however large."

## Section 6.2: LEDs

**6.2.1 LEDs: diodes that glow**
- **Goal:** Treat an LED as a diode with a higher forward voltage that depends on its color, and identify its legs.
- **Key concept:** About 2 V for red, about 3 V for blue and white; the longer leg is the anode.
- **Analogy:** A turnstile that flashes each time someone passes, and charges a higher toll.
- **Interaction:** Match pairs (color to forward voltage) plus identify the legs.
- **Misconception:** "An LED is a tiny bulb: it works either way round and on any voltage."

**6.2.2 The current-limiting resistor**
- **Goal:** Calculate the resistor an LED needs.
- **Key concept:** R = (V supply − V forward) ÷ I; the resistor sets the current because the LED will not.
- **Analogy:** Once the valve is open it does nothing to hold the flow back, so a tap in line has to.
- **Interaction:** Numeric design task, plus simulation (see the LED burn out with no resistor).
- **Misconception:** "A 2 V LED on a 2 V supply needs no resistor", and "the resistor is there to lower the voltage".

**6.2.3 Choosing a real resistor for an LED**
- **Goal:** Turn a calculated value into a part you can buy, and check its power.
- **Key concept:** Round up to the next standard value; check the power rating; brightness is not proportional to current.
- **Analogy:** Buying the next shoe size up, never the one too small.
- **Interaction:** Choose a part, plus estimate.
- **Misconception:** "Round to the nearest value, even if that is lower", and "double the current gives double the brightness".

**6.2.4 Several LEDs: series or parallel?**
- **Goal:** Wire more than one LED correctly.
- **Key concept:** In series, forward voltages add and one resistor serves all; in parallel, each LED needs its own resistor.
- **Analogy:** Side-by-side turnstiles where one is slightly easier: the whole crowd piles through that one.
- **Interaction:** Schematic builder plus spot the fault.
- **Misconception:** "Parallel LEDs can share one resistor."

## Section 6.3: Diodes at work

**6.3.1 Protecting against a backward battery**
- **Goal:** Add a diode so a reversed battery does no harm, and count the cost.
- **Key concept:** A series protection diode; it costs its forward voltage.
- **Analogy:** A one-way valve fitted at the inlet.
- **Interaction:** Schematic builder with a prediction first.
- **Misconception:** "Protection is free: the circuit still gets the full battery voltage."

**6.3.2 Zener diodes: holding a voltage steady**
- **Goal:** Explain how a Zener diode with a resistor gives a roughly fixed voltage.
- **Key concept:** Reverse breakdown used on purpose; the series resistor is essential.
- **Analogy:** An overflow weir: however much water arrives, the level behind it stays about the same.
- **Interaction:** Simulation (slide the input voltage; the output holds) plus numeric entry.
- **Misconception:** "A Zener goes in the same way round as an ordinary diode."

**Chapter 6 bench tasks (optional; app or real parts unless marked):**
- Light a red and a blue LED and measure each one's forward voltage.
- Try three resistor values and compare brightness.
- Wire two LEDs in series from 9 V.
- Run an LED with no resistor and watch it burn out. **App only.**

---

# Chapter 7: Transistors as Switches

## Section 7.1: The bipolar transistor

**7.1.1 A switch flipped by electricity**
- **Goal:** Explain why you would want one circuit to switch another.
- **Key concept:** A small signal controlling a large current; the power comes from the supply.
- **Analogy:** Power steering: a light touch produces a heavy result, and the muscle comes from the engine.
- **Interaction:** Simulation (a tiny control current switches a motor).
- **Misconception:** "A transistor creates extra power."

**7.1.2 Meet the NPN transistor**
- **Goal:** Name the three terminals and find them on the symbol.
- **Key concept:** Base, collector, emitter; the arrow on the emitter.
- **Analogy:** A tap: collector is the inlet, emitter is the outlet, base is the handle.
- **Interaction:** Match pairs and labeling.
- **Misconception:** "The three legs are interchangeable."

**7.1.3 Small current in, big current through**
- **Goal:** Estimate the collector current from the base current and the gain.
- **Key concept:** Gain; collector current ≈ gain × base current, up to what the rest of the circuit allows.
- **Analogy:** The tap handle: a small turn of the handle makes a big change in the flow.
- **Interaction:** Simulation (base current slider) plus numeric entry.
- **Misconception:** "The base current becomes the collector current."

**7.1.4 The base needs a resistor**
- **Goal:** Calculate a base resistor that turns a transistor fully on.
- **Key concept:** The base-emitter junction behaves like a diode (about 0.7 V); the resistor sets the base current.
- **Analogy:** The handle is delicate: turn it with a finger, not a hammer.
- **Interaction:** Numeric design task plus spot the fault (base wired straight to the supply).
- **Misconception:** "Connect the base directly to the supply to turn it on properly."

**7.1.5 Off, fully on and in between**
- **Goal:** Tell the three states apart and say why a switch should avoid the middle one.
- **Key concept:** Cutoff, saturation, and the active region; a half-on transistor carrying a large current gets hot.
- **Analogy:** A tap that is shut, wide open, or half open and hissing.
- **Interaction:** Simulation (with a bar showing power in the transistor) plus categorize.
- **Misconception:** "Half on is a fine way to run a big load at half power."

**7.1.6 PNP: the mirror image**
- **Goal:** Recognize a PNP transistor and say how it differs in use.
- **Key concept:** Turns on when its base is pulled below its emitter; used to switch the positive side.
- **Analogy:** A door that opens when you pull rather than push.
- **Interaction:** Predict-then-observe (the same control signal on NPN and PNP).
- **Misconception:** "A PNP is wired exactly like an NPN."

## Section 7.2: MOSFETs

**7.2.1 MOSFETs: switched by voltage**
- **Goal:** Explain how a MOSFET differs from a bipolar transistor.
- **Key concept:** Gate, drain, source; the gate is controlled by voltage and takes almost no steady current.
- **Analogy:** A valve opened by pressure on a diaphragm: no water flows into the control port.
- **Interaction:** Simulation (gate voltage slider) with a side-by-side comparison.
- **Misconception:** "A MOSFET needs a steady gate current, like a base."

**7.2.2 Threshold voltage and "logic level"**
- **Goal:** Choose a MOSFET that turns fully on from the control voltage available.
- **Key concept:** At the threshold voltage it is barely on; "on" resistance; logic-level parts.
- **Analogy:** A door on a stiff spring: a nudge opens a crack, a firm push opens it wide.
- **Interaction:** Choose a part from datasheet extracts, plus simulation.
- **Misconception:** "At the threshold voltage, the MOSFET is fully on."

**7.2.3 Floating gates and pull-down resistors**
- **Goal:** Explain why an unconnected gate misbehaves, and fix it.
- **Key concept:** A gate left unconnected holds stray charge; a pull-down resistor gives it a definite "off".
- **Analogy:** A door left ajar that swings in any draft; a weak spring holds it shut.
- **Interaction:** Predict-then-observe (the load flickers as a finger comes near), then add the resistor in the builder.
- **Misconception:** "Nothing connected means off."

## Section 7.3: Switching real loads

**7.3.1 Driving a motor: the low-side switch**
- **Goal:** Wire a transistor to switch a load from a small control signal.
- **Key concept:** The load sits between the supply and the transistor; the transistor connects it to ground.
- **Analogy:** A valve at the drain end of the pipe.
- **Interaction:** Schematic builder.
- **Misconception:** "The transistor powers the load from its control signal."

**7.3.2 Inductive kick and the flyback diode**
- **Goal:** Explain why switching off a motor or relay coil makes a voltage spike, and prevent it.
- **Key concept:** A coil resists a sudden stop in its current; a diode across the coil gives that current a path.
- **Analogy:** Water hammer: slam a valve shut and the moving water bangs the pipe. The diode is a bypass loop that lets it coast to a stop.
- **Interaction:** Simulation (the spike on a scope, with and without the diode) plus placing the diode the right way round.
- **Misconception:** "Switching off just stops the current, and nothing else happens."

**7.3.3 Relays: a switch worked by an electromagnet**
- **Goal:** Explain how a relay lets one circuit switch another with no electrical connection between them.
- **Key concept:** Coil and contacts; normally-open and normally-closed; isolation.
- **Analogy:** A remotely operated drawbridge: the control line and the road never touch.
- **Interaction:** Simulation plus trace the path (the two separate circuits).
- **Misconception:** "The coil circuit and the switched circuit are joined inside the relay."

**7.3.4 Buttons, pull-ups and pull-downs**
- **Goal:** Wire a button so it always gives a definite high or low voltage.
- **Key concept:** Pull-up and pull-down resistors set the resting state.
- **Analogy:** A door on a return spring: it has a definite position whenever nobody is pushing.
- **Interaction:** Schematic builder plus virtual multimeter.
- **Misconception:** "An unpressed button reads 0 V on its own."

**Chapter 7 bench tasks (optional; app or real parts unless marked):**
- Switch an LED with a transistor and a button.
- Drive a small motor with a MOSFET and a flyback diode.
- Bring a finger near a floating gate and watch the load misbehave, then add the pull-down. (In the app: an on-screen finger.)
- Take the flyback diode out and look at the voltage spike on the scope. **App only.**

---

# Chapter 8: AC and Signals

All real-parts bench work in this chapter stays at battery voltages. Anything that needs an AC source or a scope is done on the virtual bench. Nothing in this course involves working on wall power.

## Section 8.1: Voltages that change

**8.1.1 DC and AC**
- **Goal:** Tell a steady one-way supply from one that alternates.
- **Key concept:** Direct current and alternating current.
- **Analogy:** A saw: the blade only goes back and forth and never travels anywhere, yet it still cuts.
- **Interaction:** Simulation (switch between DC and AC and watch the charges) plus categorize sources.
- **Misconception:** "With AC, electrons travel from the power station to my house", and "if the charges only jiggle, no energy arrives".

**8.1.2 Anatomy of a wave**
- **Goal:** Read amplitude, period and frequency from a waveform.
- **Key concept:** Amplitude; period (T); frequency (f = 1 / T), in hertz.
- **Analogy:** A playground swing: how high it goes, how long one swing takes, how many swings a minute.
- **Interaction:** Simulation (sliders) plus graph reading (mark one full cycle).
- **Misconception:** "A higher frequency means a taller wave."

**8.1.3 Peak, peak-to-peak and RMS**
- **Goal:** Convert between the peak value of a sine wave and its RMS value.
- **Key concept:** RMS as the steady voltage that would heat a resistor equally; V rms = V peak ÷ √2. Wall power quoted as 120 V or 230 V is RMS.
- **Analogy:** The single steady speed that would use the same fuel as a stop-start journey.
- **Interaction:** Numeric entry plus labeling a graph.
- **Misconception:** "The '120 V' at the wall is the highest the voltage gets."

**8.1.4 Reading an oscilloscope**
- **Goal:** Measure a signal's amplitude and frequency from a scope screen.
- **Key concept:** Volts per division; time per division.
- **Analogy:** Graph paper drawn live, with one zoom knob for each direction.
- **Interaction:** Virtual scope.
- **Misconception:** "Turning the scope's knobs changes the signal."

## Section 8.2: Capacitors, inductors and filters

**8.2.1 Capacitors meet AC**
- **Goal:** Predict that a capacitor passes high frequencies more easily than low ones.
- **Key concept:** Reactance: opposition that depends on frequency; a capacitor's falls as frequency rises.
- **Analogy:** The rubber sheet: fast wiggles pass easily; a slow steady push stretches it until it stops.
- **Interaction:** Simulation (frequency slider) plus ranking.
- **Misconception:** "A capacitor has a fixed resistance", or "a capacitor blocks AC as well as DC".

**8.2.2 Inductors: flywheels for current**
- **Goal:** Describe an inductor as a coil that resists changes in current.
- **Key concept:** Inductance, in henries; energy stored in a magnetic field.
- **Analogy:** A heavy paddle wheel in the pipe: hard to get turning, hard to stop.
- **Interaction:** Predict-then-observe (at switch-on, the current ramps up rather than jumping).
- **Misconception:** "An inductor is just coiled wire, so it does nothing."

**8.2.3 Inductors meet AC**
- **Goal:** Predict that an inductor passes low frequencies more easily than high ones.
- **Key concept:** An inductor's reactance rises with frequency: the opposite of a capacitor.
- **Analogy:** Trying to shake a heavy flywheel back and forth quickly: it barely moves.
- **Interaction:** Simulation (frequency slider) plus categorize (capacitor behavior or inductor behavior).
- **Misconception:** "Inductors and capacitors do the same job."

**8.2.4 The low-pass filter**
- **Goal:** Explain how a resistor and a capacitor together reduce high frequencies.
- **Key concept:** A voltage divider whose lower part shrinks as frequency rises.
- **Analogy:** A car's suspension: it soaks up fast bumps and follows slow hills.
- **Interaction:** Simulation (sweep the frequency; watch the output shrink) with a graph.
- **Misconception:** "A filter removes everything above one sharp line."

**8.2.5 The high-pass filter**
- **Goal:** Rearrange the same two parts to reduce low frequencies instead.
- **Key concept:** Swap the resistor and the capacitor; steady voltage is blocked and changes pass.
- **Analogy:** The rubber sheet in the main pipe: a steady level cannot get through, wiggles can.
- **Interaction:** Schematic builder (turn a low-pass into a high-pass) plus simulation.
- **Misconception:** "High-pass means a higher voltage comes out."

**8.2.6 Cutoff frequency**
- **Goal:** Calculate where a filter starts to take effect.
- **Key concept:** f = 1 ÷ (2π × R × C); at that frequency the output is about 70% of the input.
- **Analogy:** A dimmer, not a switch: the fade is gradual, and "cutoff" just marks a point along it.
- **Interaction:** Design task (choose R and C for a target frequency) plus numeric entry.
- **Misconception:** "At the cutoff frequency, the signal is cut off."

## Section 8.3: From AC to DC

**8.3.1 Transformers**
- **Goal:** Explain how a transformer changes AC voltage and what it costs.
- **Key concept:** Turns ratio; voltage up means current down; AC only.
- **Analogy:** Gears: trade speed for force, but never get more power out than you put in.
- **Interaction:** Simulation (turns slider) plus numeric entry.
- **Misconception:** "A step-up transformer gives you more power", and "transformers work on DC".

**8.3.2 The half-wave rectifier**
- **Goal:** Predict the output when AC passes through one diode.
- **Key concept:** The diode passes one half of each cycle and blocks the other.
- **Analogy:** A turnstile facing a crowd that surges back and forth: only the forward surges get through.
- **Interaction:** Graph reading (choose the output waveform as a prediction), then the virtual scope.
- **Misconception:** "The diode flips the negative half the right way up."

**8.3.3 The bridge rectifier**
- **Goal:** Trace how four diodes use both halves of the cycle.
- **Key concept:** Two diodes conduct on each half; the output always has the same polarity; two forward voltages are lost.
- **Analogy:** One-way doors arranged so that whichever way the crowd surges, it leaves by the same exit.
- **Interaction:** Trace the path for each half-cycle, then schematic builder.
- **Misconception:** "All four diodes conduct at the same time."

**8.3.4 Smoothing and ripple**
- **Goal:** Explain how a capacitor turns rectified bumps into nearly steady DC.
- **Key concept:** The reservoir capacitor; ripple grows with load and shrinks with capacitance.
- **Analogy:** A leaking bucket topped up a hundred times a second: the level wobbles only a little.
- **Interaction:** Simulation (capacitance and load sliders) plus graph reading.
- **Misconception:** "What comes out of a rectifier is already smooth DC."

**8.3.5 Voltage regulators**
- **Goal:** Use a regulator to get a steady voltage, and work out how hot it will run.
- **Key concept:** A linear regulator holds its output steady and turns the excess into heat: (V in − V out) × I. It needs some spare voltage to work with.
- **Analogy:** A self-adjusting tap that keeps the outlet pressure constant whatever the inlet is doing.
- **Interaction:** Numeric entry (heat) plus simulation (wobbly input, flat output).
- **Misconception:** "The regulator turns the spare voltage into extra current", and "it can give 5 V out from 5 V in".

**8.3.6 Wall power: respect it**
- **Goal:** Explain why beginners use sealed low-voltage adapters and never open wall-powered equipment.
- **Key concept:** Live, neutral and earth; isolation; charged capacitors inside unplugged equipment.
- **Analogy:** Bench work at battery voltage is the paddling pool. Wall power is open sea.
- **Interaction:** Categorize scenarios.
- **Misconception:** "The neutral wire is safe to touch", and "switched off means safe inside".

**Chapter 8 bench tasks (optional; app or real parts unless marked):**
- Feed an RC low-pass filter from a push-button and watch the output voltage rise and fall gradually on the multimeter instead of jumping.
- Run a 9 V battery through a 5 V regulator and measure both sides.
- Measure a sine wave's amplitude and frequency on the scope. **App only.**
- Build a bridge rectifier with a smoothing capacitor and watch the ripple change as you change the load. **App only.**

---

# Chapter 9: Amplifiers and Sensors

## Section 9.1: Signals and gain

**9.1.1 Analog and digital signals**
- **Goal:** Tell a signal that can take any value from one that has only two.
- **Key concept:** Analog (continuous) and digital (two levels).
- **Analogy:** A dimmer knob and a light switch.
- **Interaction:** Categorize signals plus simulation.
- **Misconception:** "Digital is simply the better, modern kind; analog is obsolete."

**9.1.2 Gain**
- **Goal:** Calculate gain as output divided by input.
- **Key concept:** Voltage gain as a multiplying factor.
- **Analogy:** The zoom setting on a photocopier.
- **Interaction:** Simulation (gain slider with a scope) plus numeric entry.
- **Misconception:** "An amplifier makes energy from nothing." (The extra comes from its power supply.)

**9.1.3 The transistor as an amplifier**
- **Goal:** Explain in outline how a transistor held partly on can amplify.
- **Key concept:** The active region; setting a resting point so the signal can swing both ways.
- **Analogy:** A half-open tap: small wiggles of the handle make large wiggles in the flow.
- **Interaction:** Simulation (move the resting point and watch the output).
- **Misconception:** "An amplifying transistor is switching on and off very fast."

**9.1.4 Clipping: hitting the rails**
- **Goal:** Predict when an amplifier's output will flatten.
- **Key concept:** The output cannot go beyond the supply voltages.
- **Analogy:** Jumping in a room with a low ceiling.
- **Interaction:** Simulation (raise the gain until it clips) plus graph reading.
- **Misconception:** "More gain always means a bigger output."

## Section 9.2: Op-amps

**9.2.1 The op-amp: a ready-made amplifier**
- **Goal:** Identify an op-amp's inputs, output and supply pins and say what it amplifies.
- **Key concept:** It amplifies the difference between its two inputs, by an enormous factor.
- **Analogy:** An extremely sensitive balance: the smallest difference tips it right over.
- **Interaction:** Labeling plus simulation (a tiny input difference).
- **Misconception:** "The + and − inputs are the power connections."

**9.2.2 The comparator**
- **Goal:** Use an op-amp to report which of two voltages is higher.
- **Key concept:** With no feedback, the output sits at one supply rail or the other.
- **Analogy:** The balance again: it thumps down on whichever side is heavier.
- **Interaction:** Simulation (slider) with a prediction first, then build a threshold detector.
- **Misconception:** "The output equals the difference between the inputs."

**9.2.3 Negative feedback**
- **Goal:** Explain how feeding the output back to the inverting input makes an op-amp controllable.
- **Key concept:** Negative feedback: the output keeps correcting itself.
- **Analogy:** Adjusting a shower: you feel the temperature and keep nudging the tap until it is right.
- **Interaction:** Step-through simulation of the feedback loop, plus ordering (the chain of cause and effect).
- **Misconception:** "Negative feedback is a bad thing."

**9.2.4 The two golden rules**
- **Goal:** Analyze an op-amp circuit with two simple rules.
- **Key concept:** (1) No current flows into the inputs. (2) With negative feedback, the output does whatever makes the two inputs equal.
- **Analogy:** A tireless assistant turning a knob until two gauges read the same.
- **Interaction:** Multiple choice plus numeric entry (fill in the voltages on a circuit).
- **Misconception:** "The two inputs are wired together inside", and "the rules hold without feedback".

**9.2.5 The voltage follower**
- **Goal:** Explain what a gain-of-one amplifier is good for.
- **Key concept:** A buffer copies a voltage while taking almost no current from its source. The cure for the loading seen in 3.3.4.
- **Analogy:** An assistant who reads a delicate gauge without touching it, then calls the number out loudly.
- **Interaction:** Predict-then-observe (a loaded divider with and without the buffer).
- **Misconception:** "An amplifier with a gain of one is pointless."

**9.2.6 The non-inverting amplifier**
- **Goal:** Set a gain with two resistors.
- **Key concept:** Gain = 1 + Rf / Rg.
- **Analogy:** The assistant is shown only a fraction of the output (through a divider), so must push the output higher to make the gauges match.
- **Interaction:** Design task (choose resistors for a target gain) plus numeric entry.
- **Misconception:** "The gain is fixed by the chip."

**9.2.7 The inverting amplifier**
- **Goal:** Calculate the gain of an inverting amplifier and explain the upside-down output.
- **Key concept:** Gain = −Rf / Rin; the inverting input is held at 0 V (a "virtual ground").
- **Analogy:** A seesaw: the pivot stays put, one end goes down as the other goes up, in proportion to the arm lengths.
- **Interaction:** Simulation, numeric entry and graph reading.
- **Misconception:** "A negative gain means the signal gets smaller."

**9.2.8 Real op-amp limits**
- **Goal:** Spot when a real op-amp cannot do what the rules promise.
- **Key concept:** Output and input ranges; running from a single supply; limited speed.
- **Analogy:** Even the best assistant has a limited reach and a reaction time.
- **Interaction:** Spot the fault (output stuck at a rail; input out of range).
- **Misconception:** "The golden rules always hold."

## Section 9.3: Sensors and a complete circuit

**9.3.1 Sensors turn the world into voltage**
- **Goal:** Use a light or temperature sensor in a voltage divider.
- **Key concept:** Light-dependent resistors and thermistors change resistance; a divider turns that into a voltage.
- **Analogy:** A hose with a pinch that tightens or loosens with the light.
- **Interaction:** Simulation (drag a "sun" slider, read the voltage) plus schematic builder.
- **Misconception:** "The sensor produces a voltage by itself."

**9.3.2 Build: a light-activated switch**
- **Goal:** Combine a sensor divider, a comparator and a transistor to switch an LED on in the dark.
- **Key concept:** Stages: sense, decide, drive.
- **Analogy:** A relay team: each runner does one job and hands over.
- **Interaction:** Schematic builder.
- **Misconception:** "A comparator's output can drive any load directly."

**9.3.3 Hysteresis: stopping the flicker**
- **Goal:** Explain why a single threshold causes flicker and how two thresholds cure it.
- **Key concept:** Hysteresis: a small amount of positive feedback gives separate on and off points.
- **Analogy:** A thermostat: it does not click on and off at exactly the same temperature.
- **Interaction:** Simulation (a noisy input; a hysteresis slider).
- **Misconception:** "One threshold is always enough."

**Chapter 9 bench tasks (optional; app or real parts):**
- Read a light sensor's divider voltage in light and in dark. (In the app: a brightness slider.)
- Build the light-activated switch.
- Add hysteresis and watch the flicker stop.

---

# Chapter 10: Putting It Together

## Section 10.1: From parts to projects

**10.1.1 Reading a datasheet**
- **Goal:** Find the handful of numbers that matter on a component's datasheet.
- **Key concept:** Absolute maximum ratings versus typical operating values; pin diagrams.
- **Analogy:** A nutrition label: mostly detail, with three lines you actually check.
- **Interaction:** Tap the right figure on a mock datasheet.
- **Misconception:** "The absolute maximum ratings are the values to run it at."

**10.1.2 Reading a real schematic in blocks**
- **Goal:** Break an unfamiliar schematic into power, input, decision and output sections.
- **Key concept:** Functional blocks.
- **Analogy:** Reading a recipe by its stages before reading every step.
- **Interaction:** Outline the blocks, plus match pairs (block to job).
- **Misconception:** "I must understand every part before I can understand any of it."

**10.1.3 A method for debugging**
- **Goal:** Find a fault by method rather than by luck.
- **Key concept:** Check power first, then follow the signal stage by stage, halving the search each time.
- **Analogy:** Finding a leak: check the tap is on, then test the pipe section by section.
- **Interaction:** Ordering (the steps), then a virtual multimeter fault hunt.
- **Misconception:** "Start by swapping parts until it works."

**10.1.4 A power budget**
- **Goal:** Add up a project's current, choose a battery and check that nothing overheats.
- **Key concept:** Total current; battery life; regulator heat.
- **Analogy:** A household budget, again.
- **Interaction:** Multi-step numeric entry.
- **Misconception:** "If the voltage matches, the supply is good enough."

**10.1.5 Capstone: design a battery night-light**
- **Goal:** Design, simulate and (optionally) build a light that switches itself on in the dark and runs for a target time on batteries.
- **Key concept:** Everything so far: divider, sensor, comparator, transistor, LED resistor, power budget.
- **Analogy:** Cooking a whole meal after learning the individual dishes.
- **Interaction:** Schematic builder, numeric entry, and a bench task.
- **Misconception:** "Design means finding the one right answer." (It means choosing trade-offs.)

**Chapter 10 bench task (optional; app or real parts):**
- Build the night-light.

---

# Appendix: Starter bench kit

This kit is only for doing bench tasks with real parts; the virtual bench needs none of it. Everything is optional. All of it runs at battery voltages. Expect roughly $40 to $60 in total; the multimeter is the largest single item.

| Item | Notes | First used |
|---|---|---|
| Digital multimeter | Any basic model with voltage, current, resistance and a continuity beep | Ch. 2 |
| Solderless breadboard and jumper wires | Full size (about 830 holes) | Ch. 2 |
| Battery holder for 4 × AA, with batteries | 6 V; also a 9 V battery with a clip | Ch. 2 |
| Resistor assortment | ¼ W, a range from 100 Ω to 1 MΩ | Ch. 1 |
| LEDs | Mixed colors, standard 5 mm | Ch. 2 |
| Push-buttons and a slide switch | Breadboard-friendly | Ch. 2 |
| Potentiometer | 10 kΩ | Ch. 3 |
| Capacitor assortment | Ceramic 100 nF; electrolytic 10 µF, 100 µF, 1000 µF | Ch. 5 |
| Diodes | 1N4148, 1N4007, one 5.1 V Zener | Ch. 6 |
| Transistors | NPN (2N2222 or BC547); small logic-level MOSFET (2N7000) | Ch. 7 |
| Small DC motor and a 5 V relay | | Ch. 7 |
| 5 V regulator | 7805 | Ch. 8 |
| Op-amp | LM358 (works from a single battery supply) | Ch. 9 |
| Light-dependent resistor and a 10 kΩ thermistor | | Ch. 9 |

An oscilloscope is **not** needed. Lessons that use one use the virtual scope in the app.

---

# Decisions to review

1. **The reordering** described at the top: bench skills added as Chapter 2, power moved to Chapter 4, transistors split from amplifiers, AC moved ahead of amplifiers, a final project chapter added.
2. **Size:** 136 lessons. If that feels like too much before moving on to other subjects, Chapters 8 and 9 are the natural place to trim or to mark as an "advanced" second half.
3. **Three recurring analogies** (water loop, height, bicycle chain) rather than one. Each is used where it fits; none is stretched to cover everything.
4. **Chapter 2 so early.** It delays series and parallel circuits by eleven lessons, in exchange for being able to measure and build from then on.
5. **The bench kit** and its rough cost.
6. **Spelling and units:** US spelling; wall-power examples give both 120 V and 230 V.
7. **Bench tasks in two modes** (app or real parts), plus the seven "app only" tasks added so you can break things safely and use a scope. Tell me if any of those should go.
