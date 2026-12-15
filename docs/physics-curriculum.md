# Physics Curriculum

The complete lesson plan for **Physics**: 12 chapters, 41 sections, 148 lessons. Each lesson teaches one idea in about 3 to 5 minutes, so the whole subject is roughly 10 hours of lessons plus review. It starts with how things move, works through forces, energy and rotation, then heat, waves and light, and finishes with electric and magnetic fields and the radio waves they make.

**Assumed starting point:** everyday arithmetic. No algebra, no calculus, no Electronics. Chapter 1 teaches the math the rest of the subject uses (units, scientific notation, rearranging a formula, reading a graph, arrows that add), and later lessons teach anything else at the moment it is needed. Where calculus would normally appear, the lessons use the slope of a graph and the area under it, drawn and measured on screen.

**Where you end up:** able to look at something that moves, heats up, vibrates, shines or sparks, say which forces and energy flows are involved, draw the picture that explains it, and put rough numbers on it. Specifically, you will have what later subjects lean on: mechanics and rotation for **Robotics**, charge, fields and induction for **Semiconductors**, and waves and electromagnetic radiation for **RF and Wireless**.

---

## Why this order

Physics has no single "right" order, but some ideas genuinely need others first. The order below follows those dependencies and front-loads what later subjects need most.

| Choice | Reason |
|---|---|
| **Chapter 1 is math and measurement** | Every later lesson uses units, a rearranged formula or a graph. Teaching them once, early, with physical examples, means no later lesson stops to explain algebra. |
| **Motion (Ch. 2) before forces (Ch. 3)** | You need words for "speeding up" and "turning" before you can ask what causes them. Newton's laws are statements about acceleration, so acceleration comes first. |
| **Energy (Ch. 4) and momentum (Ch. 5) straight after forces** | They are two bookkeeping shortcuts built from forces. They answer questions (how fast at the bottom of the slide? what happens in a crash?) that forces alone make hard. |
| **Rotation and torque get a full chapter (Ch. 6)** | It is the part of mechanics Robotics uses most: motors, gears, wheels, arms. Every idea in it is a turning version of something from Chapters 2 to 5, so it comes after all of them. |
| **Gravity and fluids together (Ch. 7)** | Both are forces spread over large things: planets, oceans, the air. Orbits need circular motion from Chapter 6; pressure needs force and area from Chapter 3. Kept short, as course note 5 suggests. |
| **Heat (Ch. 8) after energy** | Heat is energy that has spread out into jiggling particles. It only makes sense once energy is familiar. It also explains why every machine and circuit gets warm. |
| **Waves and sound (Ch. 9) before light (Ch. 10)** | Sound and strings let you see a wave and hear it. Light then reuses wavelength, frequency, reflection and interference without re-teaching them. |
| **Electricity and magnetism last (Ch. 11 and 12)** | Fields are the hardest idea in the subject. They borrow from gravity (a force at a distance), energy (potential as height), rotation (motors) and waves (the finale: light is an electromagnetic wave). Ending here also hands over directly to RF and Semiconductors. |

### Overlap with Electronics

Physics has no prerequisites, so Chapters 11 and 12 stand alone: charge, voltage and current are introduced from scratch. But they are taught from the **field, force and energy** point of view. The circuit side (Ohm's law, series and parallel, resistors, capacitor timing, inductors in filters, transformers in power supplies) is not repeated. Where a lesson touches it, the entry says "Electronics chapter N covers the circuit side", and a learner who has done Electronics gets a one-screen "you've seen this from the other side" note instead of a re-teach.

---

## Chapter overview

| # | Chapter | Sections | Lessons | About |
|---|---|---|---|---|
| 1 | Measuring the World | 4 | 15 | Units, scientific notation, formulas, graphs, vectors |
| 2 | Describing Motion | 4 | 13 | Position, velocity, acceleration, falling, projectiles |
| 3 | Forces and Newton's Laws | 5 | 15 | What causes motion to change; everyday forces |
| 4 | Energy, Work and Power | 4 | 11 | The accounting system behind everything that moves |
| 5 | Momentum and Collisions | 2 | 8 | Crashes, recoil, rockets, center of mass |
| 6 | Rotation and Torque | 3 | 12 | Turning, levers, gears, spinning, motors |
| 7 | Gravity and Fluids | 3 | 12 | Orbits, pressure, floating, flow |
| 8 | Heat and Temperature | 3 | 12 | Jiggling particles, heat flow, cooling, engines |
| 9 | Waves and Sound | 3 | 13 | Oscillation, resonance, wave behavior, sound |
| 10 | Light and Optics | 3 | 10 | Reflection, refraction, lenses, color |
| 11 | Electric Charge and Fields | 3 | 12 | Charge, electric fields, potential, the field inside a wire |
| 12 | Magnetism and Electromagnetic Waves | 4 | 15 | Magnets, motors, induction, radio and light |

Each chapter ends with a **checkpoint** (a mixed set of 10 to 15 questions from the whole chapter) and a list of **optional bench tasks**, which can be done in the app, with household items, or both.

**Weight toward later subjects.** About half the lessons (Chapters 2, 3, 6 and 12) carry the material Robotics, Semiconductors and RF lean on hardest. Chapters 7, 8 and 10 are the most self-contained and are the natural place to trim if the subject feels long (see "Decisions for you").

---

## The analogy toolkit

Five analogies recur, each where it works best. Individual lessons add others.

| Analogy | Mapping | Best for | Where it breaks |
|---|---|---|---|
| **Air-hockey puck** | A puck on a cushion of air = an object with no friction. The rim and your paddle = the forces. Sliding on and on = motion that needs no push. | Newton's first law, inertia, momentum, collisions | Nothing on Earth is truly frictionless; the puck does slow down eventually. Used to show what friction is hiding, never as a claim that friction is absent. |
| **Energy accounts** | Energy is money held in several accounts: motion, height, stretch, warmth. Forces doing work are transfers between accounts. The total never changes. | Conservation of energy, work, efficiency, heat | Energy is not a substance or a thing you can hold, only a number that stays constant. And the "warmth" account is hard to withdraw from: you cannot turn all of it back into motion (Chapter 8). |
| **Landscape of hills** | A ball on a shaped landscape. Height = potential energy. Steepness = force. Downhill = the direction the force pushes. Contour lines = places of equal energy. | Potential energy, springs, orbits, electric potential and field, equipotentials | The landscape is a picture, not a real surface: an electric "hill" exists in empty space. Negative charges roll "uphill" on a positive-charge map, so the map must say which charge it is drawn for. Extends the height analogy from Electronics. |
| **Crowd wave** | A stadium crowd standing and sitting in turn. Each person = a piece of the medium. The traveling ripple = the wave. How quickly neighbors react = wave speed. | What a wave carries, wavelength, frequency, wave speed set by the medium | Each person decides to stand; a real medium just pushes its neighbor. Light needs no crowd at all: it travels through empty space (Chapter 12). |
| **Dance floor** | Dancers = particles. How wildly one dancer moves on average = temperature. The total energy of everyone on the floor = thermal energy. Bumping into neighbors = conduction. | Temperature versus heat, specific heat, conduction, gases, phase changes | Real particles do not choose to move, and in a solid they only shake in place. Also, "average wildness" hides a spread: some particles are always much faster than average. |

---

## How to read a lesson entry

- **Goal:** what you can do after the lesson, in one sentence.
- **Key concept:** the idea and any terms or formulas introduced.
- **Analogy:** the everyday picture the lesson uses.
- **Interaction:** the main activity (types are defined in [product-plan.md](product-plan.md), section 2). One new type is proposed below and marked *(new)* where it is used.
- **Misconception:** the common wrong belief the lesson is built to correct.

### Proposed new interaction type

| Interaction | What the learner does | Teaches best |
|---|---|---|
| **Arrow builder** *(new)* | Drag arrows onto a drawn object: place the tail, then stretch and turn the arrow to set its size and direction. Used for velocities, forces (free-body diagrams), vector addition and field directions. Graded on direction within a tolerance and on relative length, not on pixel-perfect placement. Arrows the learner draws can be fed into the simulation ("now let go and see what your forces would do"). | Vectors, free-body diagrams, the habit of drawing before calculating. Physics cannot be taught well without it; no existing type covers direction as an answer. |

Everything else uses the existing types. Two of them are stretched to cover physics drawings, with no new code beyond new pictures: **Trace the path** is used for light rays, field lines and the path of a thrown ball; **Graph reading** covers motion graphs, wave pictures and heating curves.

---

## Bench tasks: two modes

Bench tasks are open-ended: you get a goal and the tools, with no guided steps. Each can be done in either of two ways:

- **In the app**, in a **virtual lab**: a drawn sandbox with carts, ramps, balls, springs, strings, a ruler, a stopwatch, a force meter, magnets, a light source and lenses. The app checks the result. As on the Electronics virtual bench, the lab is slightly imperfect on purpose: carts have a little friction, the stopwatch has a human-sized reaction delay, and measurements scatter a little from run to run.
- **In the real world**, with ordinary household items and your phone (stopwatch, slow-motion video, the built-in Measure, Level and Compass apps). The full list is in the appendix. You report how it went.

Unless a task is marked otherwise, it can be done either way. Two markers flag the exceptions:

- **App only:** needs something you cannot do at home (no friction, no air, a planet, a lightning strike, a thing too fast to see).
- **Real world only:** about a real material, a real sound or your own body, which the app cannot honestly simulate.

Tasks marked with a **safety note** say so in the task itself.

---

# Chapter 1: Measuring the World

## Section 1.1: Units and sizes

**1.1.1 Physics is prediction**
- **Goal:** Describe physics as finding simple rules that let you predict what will happen before it happens.
- **Key concept:** A model: a simplified description that ignores what does not matter much (air, wobble, color) to get a useful prediction; a good model is tested against measurement.
- **Analogy:** A weather forecast: it ignores individual raindrops, and it earns trust by being right often enough.
- **Interaction:** Predict-then-observe (which of two balls rolled off a table lands farther?), then a first look at the lesson pattern the subject will use.
- **Misconception:** "Physics is a list of facts and formulas to memorize."

**1.1.2 Meters, kilograms, seconds**
- **Goal:** Name the base units for length, mass and time and say roughly how big each is.
- **Key concept:** SI units: the meter (m), kilogram (kg), second (s); every other unit in mechanics is built from these three.
- **Analogy:** Three Lego bricks that every later unit is snapped together from.
- **Interaction:** Estimate (drag a slider to the length of a door, the mass of a phone, the time of a heartbeat) plus match pairs (object to size).
- **Misconception:** "A kilogram and a pound measure different kinds of thing", or "mass and size are the same".

**1.1.3 Very big and very small: prefixes and scientific notation**
- **Goal:** Write 0.000 002 and 300 000 000 compactly and convert between millimeters, meters and kilometers.
- **Key concept:** Prefixes (milli, micro, kilo, mega); scientific notation as "a number times ten to a power"; the power counts how far the decimal point moves.
- **Analogy:** A zoom slider on a map: each step of ten shows the same world at a different scale.
- **Interaction:** Live simulation (a zoom slider from a grain of sand to the Earth, with the number rewriting itself) plus numeric entry.
- **Misconception:** "10⁻³ is a negative number."

**1.1.4 Converting units without guessing**
- **Goal:** Convert km/h to m/s (and similar) by multiplying by fractions equal to one.
- **Key concept:** A conversion factor such as (1000 m / 1 km) equals one, so multiplying by it changes the units and not the amount; units cancel like numbers. Checking that the units of an answer come out right.
- **Analogy:** Swapping dollars for quarters: four times as many coins, exactly the same money.
- **Interaction:** Formula builder (drag conversion tiles until the unwanted units cancel) plus numeric entry with a unit picker.
- **Misconception:** "To convert, multiply or divide by whatever number seems about right."

**1.1.5 Every measurement is a range**
- **Goal:** Report a measurement with a sensible number of digits and explain why repeated measurements differ.
- **Key concept:** Uncertainty; averaging several measurements; a result written as "2.3 ± 0.1 s"; a calculator answer with eight digits is not eight times as trustworthy.
- **Analogy:** Guessing the number of jelly beans in a jar: one guess is shaky, the average of twenty guesses is surprisingly good.
- **Interaction:** Live simulation (time a falling ball ten times with a virtual stopwatch that has a human reaction delay; watch the average settle) plus multiple choice.
- **Misconception:** "If two measurements disagree, one of them must be a mistake."

## Section 1.2: Working with formulas

**1.2.1 A formula is a sentence**
- **Goal:** Read a formula like d = s × t aloud as a sentence and say what each letter stands for.
- **Key concept:** Symbols, variables and constants; a formula as a compact statement of how quantities depend on each other.
- **Analogy:** A recipe card written in shorthand: "2E + 1M" means two eggs and one cup of milk once you know the code.
- **Interaction:** Match pairs (symbol to meaning, formula to sentence) plus numeric entry (fill in a simple formula).
- **Misconception:** "Formulas are spells: put in numbers, get an answer, no meaning required."

**1.2.2 Rearranging a formula**
- **Goal:** Rearrange a three-term formula (a = b × c) to find any one of the three.
- **Key concept:** Whatever you do to one side you do to the other; multiplying and dividing undo each other.
- **Analogy:** A balance scale: take the same weight off both pans and it stays level.
- **Interaction:** Formula builder (drag terms across the equals sign; the balance tilts if the move is illegal) plus numeric entry.
- **Misconception:** "Moving a term across the equals sign just flips its sign", applied to multiplication.

**1.2.3 Double this, and what happens to that?**
- **Goal:** Predict how an answer changes when one input doubles, from the shape of the formula alone.
- **Key concept:** Proportional (doubles), inversely proportional (halves), proportional to the square (four times); reasoning with ratios instead of full calculations.
- **Analogy:** Pizza: double the diameter and you get four times the pizza, not twice.
- **Interaction:** Categorize formulas into "doubles", "halves", "quadruples", then live simulation to check.
- **Misconception:** "If one thing doubles, the answer doubles", whatever the formula.

## Section 1.3: Graphs

**1.3.1 Reading a graph**
- **Goal:** Read values off a graph and say what its axes and units mean.
- **Key concept:** Axes, scales, plotting a point, the trend of a line or curve.
- **Analogy:** A map with two street names for every location: the across road and the up road.
- **Interaction:** Graph reading (tap points; find a value at a given time) plus multiple choice.
- **Misconception:** "A graph is a picture of the path the object took." (A position-time graph going up is not a hill.)

**1.3.2 Slope: how fast one thing changes with another**
- **Goal:** Find the slope of a straight line as "rise over run" with units, and say what it means physically.
- **Key concept:** Slope as a rate; steeper means faster change; a flat line means no change; a curve's slope at a point is the slope of the line just touching it.
- **Analogy:** A road sign showing a hill's grade: 10% means one meter up for every ten along.
- **Interaction:** Live simulation (drag a triangle along a line; the rise, run and slope update) plus numeric entry.
- **Misconception:** "A higher line has a bigger slope." (Height and steepness are different questions.)

**1.3.3 Area under a graph**
- **Goal:** Find a total by measuring the area under a rate graph.
- **Key concept:** Area = height × width with units multiplied too (meters per second × seconds = meters); counting squares for uneven shapes.
- **Analogy:** A tap's flow rate times how long it ran gives how much water is in the bucket.
- **Interaction:** Graph reading (shade the area and count squares) plus estimate.
- **Misconception:** "Only the final value on the graph matters."

## Section 1.4: Arrows that add: vectors

**1.4.1 Size and direction**
- **Goal:** Sort quantities into those that need a direction (vectors) and those that do not (scalars).
- **Key concept:** Vector and scalar; drawing a vector as an arrow whose length is its size.
- **Analogy:** Directions to a friend's house: "two kilometers" is useless until you add "north".
- **Interaction:** Categorize (vector or scalar) plus arrow builder *(new)* (draw "3 m east" and "5 m north").
- **Misconception:** "A negative number means 'small'." (For a vector it usually means "the other way".)

**1.4.2 Adding vectors tip to tail**
- **Goal:** Add two vectors by drawing and find the total in simple cases.
- **Key concept:** Tip-to-tail addition; the resultant; at right angles, the size comes from Pythagoras (3 and 4 give 5).
- **Analogy:** Rowing straight across a flowing river: you aim across, the river carries you down, and you travel diagonally.
- **Interaction:** Arrow builder *(new)* (chain arrows; the app draws the resultant) plus numeric entry.
- **Misconception:** "3 plus 4 is always 7, even for arrows."

**1.4.3 Splitting a vector into parts**
- **Goal:** Break a slanted arrow into an across part and an up part.
- **Key concept:** Components; a vector equals the sum of its components; any direction can be handled as two independent straight lines.
- **Analogy:** A shadow at noon and a shadow at sunset: the same pole casts a short or long shadow depending on the angle of the light.
- **Interaction:** Live simulation (rotate an arrow; its two component shadows grow and shrink) plus estimate.
- **Misconception:** "The parts of an arrow should add up, as plain numbers, to its length."

**1.4.4 Sine and cosine as share-out buttons**
- **Goal:** Use a calculator's sin and cos to find components from a length and an angle.
- **Key concept:** Across part = length × cos(angle); up part = length × sin(angle), with the angle measured from the horizontal; degrees mode.
- **Analogy:** A splitter that shares a fixed amount between two people, with the angle deciding the share.
- **Interaction:** Live simulation (angle slider with the sin and cos values shown live) plus numeric entry; common slip (radians mode) gets its own feedback.
- **Misconception:** "Sine and cosine are advanced math I need to understand before using them." (Here they are two buttons with a clear job.)

**Chapter 1 checkpoint:** mixed questions on unit conversion, rearranging, slope and area, and vector components, with a short "spot the unit mistake" set.

**Chapter 1 bench tasks (optional; app or real world unless marked):**
- Measure your normal walking pace (meters per step) and use it to measure a room. Compare with a tape measure. **Real world only.**
- Time a ball dropped from table height ten times with a stopwatch and report the average with its spread. (In the app: the virtual stopwatch.)
- Measure the length, width and height of a cereal box and write the volume in cm³ and in m³.

---

# Chapter 2: Describing Motion

## Section 2.1: Where and how fast

**2.1.1 Position, distance and displacement**
- **Goal:** Tell the total distance traveled from the change in position.
- **Key concept:** Position relative to a chosen origin; distance (a scalar) versus displacement (a vector, start to finish).
- **Analogy:** A dog on a walk: the dog covers a mile of zigzags but ends up ten meters from the door.
- **Interaction:** Live simulation (drag a cart back and forth along a track; two counters show distance and displacement) plus numeric entry.
- **Misconception:** "Distance and displacement are two names for the same thing."

**2.1.2 Speed and velocity**
- **Goal:** Calculate average speed and say how velocity differs from it.
- **Key concept:** Speed = distance / time; velocity = displacement / time, with direction; m/s and km/h.
- **Analogy:** A car's speedometer shows speed; the speedometer plus the compass shows velocity.
- **Interaction:** Numeric entry with units plus categorize (speed or velocity statements).
- **Misconception:** "A car going around a bend at a steady 50 km/h has a constant velocity."

**2.1.3 Position-time graphs**
- **Goal:** Read speed and direction from the slope of a position-time graph, including the speed at one instant.
- **Key concept:** Slope of position-time = velocity; straight line = steady velocity; curve = changing velocity; instantaneous versus average velocity.
- **Analogy:** A hiking app's elevation chart: the steep parts are where you climb fastest.
- **Interaction:** Live simulation (drive a cart with your finger while its position-time graph draws itself) plus graph reading.
- **Misconception:** "A line sloping down means the object is slowing down." (It means moving back toward the origin.)

## Section 2.2: Acceleration

**2.2.1 Acceleration: how fast velocity changes**
- **Goal:** Define acceleration and calculate it from a change in velocity over a time.
- **Key concept:** Acceleration = change in velocity / time; units m/s per second, written m/s²; slowing down is acceleration too, and so is turning.
- **Analogy:** A runner's split times shrinking lap by lap: the shrinking, not the speed, is the acceleration.
- **Interaction:** Predict-then-observe (a cart with a drip marker leaves dots; spacing grows or shrinks) plus numeric entry.
- **Misconception:** "Fast means a big acceleration." (A plane cruising at 900 km/h has none.)

**2.2.2 Velocity-time graphs**
- **Goal:** Read acceleration as the slope of a velocity-time graph.
- **Key concept:** Slope of velocity-time = acceleration; a flat line is steady velocity; crossing zero means reversing.
- **Analogy:** A treadmill readout that logs your speed every second.
- **Interaction:** Graph reading (match each motion story to its graph) plus match pairs (position-time to velocity-time).
- **Misconception:** "Zero velocity means zero acceleration." (A ball thrown up is still accelerating at the top.)

**2.2.3 Distance from the area under velocity-time**
- **Goal:** Find how far something went from the area under its velocity-time graph.
- **Key concept:** Area = displacement; a triangle for steady speeding up; this is why stopping distance grows fast with speed.
- **Analogy:** The tap again: flow rate times time gives the water; velocity times time gives distance.
- **Interaction:** Graph reading (shade and calculate) plus numeric entry.
- **Misconception:** "Distance is final speed times time", applied to something that started from rest.

**2.2.4 The steady-acceleration formulas**
- **Goal:** Use v = u + a × t and "distance = average velocity × time" to solve simple motion problems.
- **Key concept:** For steady acceleration, average velocity is halfway between start and end; the two formulas come straight from the graph's slope and area.
- **Analogy:** The average of a ramp is its middle height.
- **Interaction:** Formula builder (derive both from the graph shapes) plus numeric entry (a car braking to a stop).
- **Misconception:** "These formulas work for any motion", including stop-start traffic.

## Section 2.3: Falling

**2.3.1 Heavy and light fall together**
- **Goal:** Predict that, without air resistance, a heavy and a light object dropped together land together.
- **Key concept:** In free fall all objects have the same acceleration; air resistance is what makes the difference in daily life.
- **Analogy:** Two cars on an empty, perfectly flat road with their engines off at the same speed: size makes no difference to how they coast. (The reason arrives in 3.3.4.)
- **Interaction:** Predict-then-observe (drop a bowling ball and a tennis ball; then switch air off and drop a feather and a hammer). Preview of Chapter 3.
- **Misconception:** "Heavier objects fall faster."

**2.3.2 Free fall in numbers**
- **Goal:** Calculate speed and distance fallen after a given time.
- **Key concept:** g ≈ 9.8 m/s² (10 for mental math); after 1 s you fall about 5 m and move at about 10 m/s; distance grows with time squared.
- **Analogy:** A staircase whose steps get taller each second: 5 m, then 15 m more, then 25 m more.
- **Interaction:** Live simulation (a ball falls past a ruler with marks every tenth of a second) plus numeric entry.
- **Misconception:** "A falling object moves at a steady speed."

**2.3.3 Air resistance and terminal speed**
- **Goal:** Explain why a falling object stops speeding up after a while.
- **Key concept:** Air resistance grows with speed; terminal speed is reached when it matches weight; shape and area matter.
- **Analogy:** Running into a crowd that pushes back harder the faster you run.
- **Interaction:** Live simulation (area and mass sliders; watch the velocity-time graph flatten). Preview of Chapter 3.
- **Misconception:** "At terminal speed gravity has switched off."

## Section 2.4: Motion in two directions

**2.4.1 Relative motion**
- **Goal:** Work out a velocity as seen from a moving viewpoint.
- **Key concept:** Velocity depends on who is measuring; add velocities as vectors.
- **Analogy:** Walking down the aisle of a moving train: slow to the passengers, fast to someone on the platform.
- **Interaction:** Live simulation (switch the camera between the platform and the train) plus numeric entry.
- **Misconception:** "There is one true speed for every object."

**2.4.2 Sideways and down are independent**
- **Goal:** Predict that a ball dropped and a ball launched sideways from the same height land at the same time.
- **Key concept:** Horizontal and vertical motion do not affect each other (without air); gravity only changes the vertical part.
- **Analogy:** A spotlight on the floor following a ball: the spot moves steadily while the ball is also falling.
- **Interaction:** Predict-then-observe (drop one ball, flick the other off a table edge).
- **Misconception:** "The ball moving sideways stays up longer."

**2.4.3 Projectile paths**
- **Goal:** Predict how launch speed and angle change how far and how high a projectile goes.
- **Key concept:** Split the launch velocity into components (1.4.4); the path is a parabola; without air, 45° gives the longest range on flat ground, and complementary angles (30° and 60°) land at the same spot.
- **Analogy:** A garden hose: tilt it and watch the arc stretch, then shrink again past a certain angle.
- **Interaction:** Live simulation (angle and speed sliders, a target to hit) plus trace the path (sketch where the ball will go).
- **Misconception:** "At the top of its arc a thrown ball has zero velocity." (It is still moving sideways.)

**Chapter 2 checkpoint:** motion graphs (matching, slope and area), steady-acceleration problems, free fall, and projectile predictions.

**Chapter 2 bench tasks (optional; app or real world unless marked):**
- Film a ball dropping beside a tape measure in slow motion and work out g from the frames. (In the app: a frame-by-frame virtual camera.)
- Measure your own walking and running speed over 20 m.
- Roll a marble off a table and predict where it lands from its speed and the table height. Put a cup there first.
- Drop a hammer and a feather with no air. **App only.**

---

# Chapter 3: Forces and Newton's Laws

## Section 3.1: What a force is

**3.1.1 Forces are pushes and pulls between two things**
- **Goal:** Identify every force on an object by naming what is pushing or pulling it.
- **Key concept:** A force always has a source (another object or a field); contact forces versus forces at a distance (gravity, magnetism).
- **Analogy:** Each force is a handshake: there must be someone on the other end.
- **Interaction:** Multiple choice ("what is pushing it?") plus categorize (contact or at a distance).
- **Misconception:** "A moving object carries a force inside it", such as "the force of the throw" after the ball has left the hand.

**3.1.2 Measuring force: the newton**
- **Goal:** Read a force in newtons and say how big one newton feels.
- **Key concept:** The newton (N); a spring scale; one newton is roughly the weight of a small apple.
- **Analogy:** A luggage scale: the spring stretches more for a heavier bag.
- **Interaction:** Live simulation (hang objects on a spring scale) plus estimate.
- **Misconception:** "Kilograms are a unit of force."

**3.1.3 Free-body diagrams**
- **Goal:** Draw all the forces on one object as arrows from its center.
- **Key concept:** The free-body diagram: one object, every force on it, none of the forces it exerts on other things; arrow length shows size.
- **Analogy:** A police sketch of one suspect: only that person, every important detail, nobody else in the frame.
- **Interaction:** Arrow builder *(new)* (a book on a table, a hanging lamp, a sled being pulled) plus spot the fault (a diagram with an extra "force of motion").
- **Misconception:** "Draw a force in the direction it is moving."

## Section 3.2: Newton's first law

**3.2.1 Moving needs no force**
- **Goal:** Explain why things slow down on Earth and what would happen without friction.
- **Key concept:** Newton's first law: an object keeps its velocity (including zero) unless a net force acts; everyday slowing is caused by friction and air, not by "running out".
- **Analogy:** The air-hockey puck, gliding on and on until it meets the rim.
- **Interaction:** Predict-then-observe (a friction slider down to zero; the cart never stops) plus multiple choice.
- **Misconception:** "A moving object needs a force to keep it moving."

**3.2.2 Inertia: mass resists change**
- **Goal:** Use inertia to explain seatbelts, the tablecloth trick and why a full cart is hard to stop.
- **Key concept:** Inertia; mass as a measure of how strongly an object resists changes in its motion.
- **Analogy:** Pushing an empty shopping cart versus a full one, in both directions: hard to start, and hard to stop.
- **Interaction:** Live simulation (yank a cloth from under dishes at different speeds) plus categorize (explained by inertia or not).
- **Misconception:** "In a sudden stop you are thrown forward by a force." (You keep going; the car stops.)

## Section 3.3: Newton's second law

**3.3.1 Force, mass and acceleration: F = m × a**
- **Goal:** Calculate the acceleration a net force gives a mass.
- **Key concept:** a = F / m; 1 N gives 1 kg an acceleration of 1 m/s².
- **Analogy:** Kicking a soccer ball and a bowling ball with the same kick.
- **Interaction:** Live simulation (force and mass sliders on a cart, live acceleration readout) plus numeric entry.
- **Misconception:** "Force is proportional to speed", so a constant force gives a constant speed.

**3.3.2 Net force: adding up the arrows**
- **Goal:** Find the net force when several forces act, and recognize balanced forces.
- **Key concept:** Net force is the vector sum; balanced forces (net zero) mean constant velocity, whether at rest or moving.
- **Analogy:** A tug-of-war: equal teams and the rope stays put, or keeps drifting at the same speed.
- **Interaction:** Arrow builder *(new)* (add forces to reach a target motion) plus predict-then-observe.
- **Misconception:** "If a thing is moving, the forward force must be bigger than the backward one." (Not at steady speed.)

**3.3.3 Mass and weight**
- **Goal:** Calculate weight from mass and explain why your mass is the same on the Moon.
- **Key concept:** Weight W = m × g (a force, in newtons); mass (kg) is the amount of matter and inertia.
- **Analogy:** A suitcase: its weight changes on the Moon; how hard it is to swing sideways does not.
- **Interaction:** Numeric entry (weight on Earth, Moon, Mars) plus match pairs.
- **Misconception:** "Weight and mass are the same thing", and "there is no weight in space".

**3.3.4 Why everything falls together**
- **Goal:** Explain, using F = m × a, why heavy and light objects fall at the same rate.
- **Key concept:** Twice the mass gets twice the weight but also has twice the inertia; the ratio W / m = g is the same for everything.
- **Analogy:** Two delivery trucks, one twice as loaded with an engine twice as strong: they pull away side by side.
- **Interaction:** Formula builder (cancel m) plus live simulation (mass slider; acceleration stays at 9.8).
- **Misconception:** "Heavier objects fall faster" (revisited from 2.3.1, now with the reason).

## Section 3.4: Newton's third law

**3.4.1 Forces come in pairs**
- **Goal:** Name the partner of any force.
- **Key concept:** If A pushes B, B pushes A equally hard in the opposite direction; the pair are the same kind of force acting on different objects.
- **Analogy:** Pushing off a friend on roller skates: you both roll, in opposite directions.
- **Interaction:** Match pairs (force to its partner) plus live simulation (two skaters, mass sliders).
- **Misconception:** "The bigger or faster object pushes harder", as in a truck hitting a fly.

**3.4.2 Why pairs don't cancel**
- **Goal:** Explain how a horse can pull a cart forward if the cart pulls back equally.
- **Key concept:** Pair forces act on different objects, so they never cancel each other; the normal force on a book is not the partner of its weight.
- **Analogy:** Two people each paying the other's bill: the amounts match, but each wallet changes.
- **Interaction:** Arrow builder *(new)* (draw separate free-body diagrams for horse and cart) plus multiple choice.
- **Misconception:** "Equal and opposite forces cancel, so nothing can ever move."

## Section 3.5: Everyday forces

**3.5.1 The normal force and apparent weight**
- **Goal:** Explain why a bathroom scale reads differently in an accelerating elevator.
- **Key concept:** The normal force is a surface pushing back; a scale reads the normal force, not your weight.
- **Analogy:** A mattress pressing back up exactly as hard as needed, until you jump on it.
- **Interaction:** Live simulation (an elevator with a scale; accelerate up and down) plus graph reading.
- **Misconception:** "The scale measures your weight directly", and "the floor's push is always equal to your weight".

**3.5.2 Friction: grip and slide**
- **Goal:** Predict when an object will start sliding, and why it is easier to keep it sliding.
- **Key concept:** Static friction adjusts up to a limit; kinetic friction is usually smaller; both depend mainly on the surfaces and how hard they are pressed together.
- **Analogy:** Velcro strips: hard to start peeling, easier once going.
- **Interaction:** Live simulation (a pull slider on a crate, with a friction readout that rises then drops) plus graph reading.
- **Misconception:** "Friction always opposes motion, so it can't make anything go." (Friction from the ground pushes a walker and a car forward.)

**3.5.3 Ramps: splitting weight**
- **Goal:** Find the part of an object's weight that pulls it down a slope.
- **Key concept:** Along-slope part = weight × sin(angle); into-slope part = weight × cos(angle) (from 1.4.4); steeper slopes pull harder along.
- **Analogy:** A sledding hill: a gentle slope barely tugs, a steep one yanks.
- **Interaction:** Arrow builder *(new)* (split the weight arrow) plus live simulation (angle slider; find the angle where the box starts to slide).
- **Misconception:** "The normal force on a ramp is equal to the weight."

**3.5.4 Springs and tension**
- **Goal:** Use Hooke's law to predict a spring's stretch, and treat a rope's pull as tension.
- **Key concept:** Spring force F = k × x (stiffness times stretch) within the elastic limit; tension is the same along a light rope; a simple pulley changes a force's direction.
- **Analogy:** A trampoline: twice the sag for twice the jumper, until it is pushed too far.
- **Interaction:** Live simulation (hang masses, plot force against stretch) plus numeric entry.
- **Misconception:** "A spring pulls with the same force however far it is stretched", and "a rope pulls harder at the end nearer the load".

**Chapter 3 checkpoint:** free-body diagrams (arrow builder), net force and F = m × a, third-law pairs, apparent weight, friction and ramps.

**Chapter 3 bench tasks (optional; app or real world unless marked):**
- Make a spring scale from a rubber band, a ruler and some coins, calibrate it, and weigh a mystery object. **Real world only.**
- Find the angle at which a phone in its case starts to slide down a tilted book. Use the Level app to read the angle. (Protect the phone with a towel at the bottom.)
- Stand on a bathroom scale in an elevator and note the readings as it starts and stops. **Real world only.**
- Push a puck across a surface with zero friction and watch it never stop. **App only.**

---

# Chapter 4: Energy, Work and Power

## Section 4.1: What energy is

**4.1.1 Energy: the quantity that is never lost**
- **Goal:** Describe energy as a number that can move between forms but whose total stays the same.
- **Key concept:** Conservation of energy; forms (motion, height, stretch, thermal, chemical, electrical); the joule (J).
- **Analogy:** Energy accounts: money moved between checking, savings and a coin jar, with the total fixed.
- **Interaction:** Live simulation (a pendulum with energy bars that trade but never change total) plus categorize (which account?).
- **Misconception:** "Energy gets used up and disappears."

**4.1.2 Energy of motion**
- **Goal:** Calculate kinetic energy and predict how it changes with speed.
- **Key concept:** KE = ½ × m × v²; doubling speed quadruples kinetic energy.
- **Analogy:** A car hitting a hedge at twice the speed plows four times as far in.
- **Interaction:** Live simulation (speed slider; a block slides into a sandbox and digs in) plus numeric entry.
- **Misconception:** "Twice as fast means twice the energy."

**4.1.3 Energy of height**
- **Goal:** Calculate gravitational potential energy and choose a sensible zero.
- **Key concept:** PE = m × g × h; only changes in height matter, so the zero can be put anywhere (as with ground in Electronics 1.3.4).
- **Analogy:** Lifting a bag onto a high shelf is like putting money into savings: you get it back if it falls.
- **Interaction:** Numeric entry plus live simulation (drag a mass to different shelves; the PE bar follows).
- **Misconception:** "Potential energy belongs to the object alone, with one true value." (It depends on the chosen zero.)

## Section 4.2: Work

**4.2.1 Work: force through a distance**
- **Goal:** Calculate the work a force does and explain why carrying a bag along a level floor does no work on the bag.
- **Key concept:** Work = force × distance moved in the direction of the force; forces at right angles to motion do no work; work is energy transferred. Tiredness comes from muscles, not from work done on the bag.
- **Analogy:** Pay by the meter, and only for meters in the direction you were hired to push.
- **Interaction:** Live simulation (angle the pull on a sled; work counter updates) plus categorize (work done or not).
- **Misconception:** "If you feel tired, you have done work on the object."

**4.2.2 Work changes energy**
- **Goal:** Use the work–energy idea to find a stopping distance.
- **Key concept:** Net work = change in kinetic energy; braking force × stopping distance = KE; so stopping distance grows with speed squared.
- **Analogy:** Paying off a debt at a fixed amount per meter: a debt four times larger takes four times as many meters.
- **Interaction:** Predict-then-observe (a car at 30 then 60 km/h, same brakes) plus numeric entry.
- **Misconception:** "Double the speed, double the stopping distance."

## Section 4.3: Following the energy

**4.3.1 Trading height for speed**
- **Goal:** Find a speed at the bottom of a frictionless slide from its height alone.
- **Key concept:** PE lost = KE gained; the shape of the slide does not matter, only the drop; mass cancels.
- **Analogy:** A slide that ends at the same height whether it is straight or twisty: the account balance only cares where you start and finish.
- **Interaction:** Live simulation (draw a track with your finger; a cart rides it with energy bars) plus numeric entry.
- **Misconception:** "A steeper slide gives a faster finish from the same height."

**4.3.2 Energy in a spring**
- **Goal:** Calculate the energy stored in a stretched or squashed spring.
- **Key concept:** Elastic PE = ½ × k × x²; area under the force-stretch graph (from 1.3.3).
- **Analogy:** Pulling a slingshot back: the last centimeter is the hardest and stores the most.
- **Interaction:** Graph reading (area under F against x) plus live simulation (a spring launcher).
- **Misconception:** "Stored energy is force times stretch", forgetting that the force grew from zero.

**4.3.3 Where energy goes: friction, heat and efficiency**
- **Goal:** Track the "missing" energy when friction is present and calculate efficiency.
- **Key concept:** Friction moves energy into thermal energy; efficiency = useful output / input, always below 100%; Sankey-style energy flow diagrams.
- **Analogy:** A leaky bucket brigade: all the water is somewhere, but not all of it reaches the fire.
- **Interaction:** Live simulation (a friction slider on the slide; a warmth bar appears) plus ordering (devices by efficiency).
- **Misconception:** "Friction destroys energy."

## Section 4.4: Power and machines

**4.4.1 Power: how fast energy moves**
- **Goal:** Calculate power and tell power from energy.
- **Key concept:** Power = energy / time; the watt (1 W = 1 J/s); the same stairs climbed fast or slow take the same energy but different power. Electronics chapter 4 covers the circuit side (P = V × I).
- **Analogy:** Water in a bucket (energy) versus how fast the tap fills it (power).
- **Interaction:** Numeric entry (climb a flight of stairs) plus estimate (rank appliances by power).
- **Misconception:** "A more powerful device always uses more energy."

**4.4.2 Kilowatt-hours and calories**
- **Goal:** Convert between joules, kilowatt-hours and food Calories to compare energy in daily life.
- **Key concept:** 1 kWh = 3.6 million J; a food Calorie is about 4200 J; power × time = energy.
- **Analogy:** Gallons, liters and cups: one amount, three labels.
- **Interaction:** Numeric entry with unit picker plus ordering (a sandwich, a phone charge, a hot shower).
- **Misconception:** "A kilowatt-hour is a unit of power."

**4.4.3 Simple machines: trading force for distance**
- **Goal:** Explain how a ramp or lever lets you lift with less force, and what it costs.
- **Key concept:** Mechanical advantage; less force over more distance; the work is the same (or more, with friction); no machine gives free energy.
- **Analogy:** A switchback path up a hill: gentler, but longer.
- **Interaction:** Live simulation (lift a box by ramp of varying length; force and distance readouts) plus multiple choice.
- **Misconception:** "A machine that reduces the force saves energy."

**Chapter 4 checkpoint:** energy accounts for a whole scene (a skateboarder, a spring toy), KE and PE calculations, work, power and efficiency.

**Chapter 4 bench tasks (optional; app or real world unless marked):**
- Time yourself running up a flight of stairs and calculate your power in watts. **Real world only.** (Safety: walk if the stairs are steep or have no rail.)
- Roll a marble down a curved ruler or cardboard track from a measured height and predict its speed at the bottom. Compare with a slow-motion video.
- Find the electricity rating on three appliances and work out the cost of running each for an hour.
- Build a roller coaster that loops with the least starting height. **App only.**

---

# Chapter 5: Momentum and Collisions

## Section 5.1: Momentum and impulse

**5.1.1 Momentum: mass in motion**
- **Goal:** Calculate momentum and compare objects that are heavy and slow with ones that are light and fast.
- **Key concept:** Momentum p = m × v, a vector, in kg·m/s.
- **Analogy:** How hard something is to stop: a slow loaded truck and a fast baseball can both be a handful.
- **Interaction:** Ordering (rank objects by momentum) plus numeric entry.
- **Misconception:** "Momentum and kinetic energy are the same thing."

**5.1.2 Impulse: why airbags work**
- **Goal:** Explain why stretching the stopping time lowers the force.
- **Key concept:** Force × time = change in momentum (impulse); the same change spread over longer means a smaller force.
- **Analogy:** Catching a water balloon: pull your hands back with it, or it bursts.
- **Interaction:** Live simulation (drop an egg onto surfaces of different softness; a force-time graph shows tall-narrow and short-wide shapes with equal area) plus graph reading.
- **Misconception:** "Soft landings work because they absorb momentum." (They spread it over more time.)

**5.1.3 Momentum is conserved**
- **Goal:** Use conservation of momentum to find a speed after two objects collide and stick.
- **Key concept:** With no outside force, total momentum before = total momentum after; it follows from the third law.
- **Analogy:** Coins passed between two people in a closed room: who holds them changes, the total does not.
- **Interaction:** Live simulation (carts on a frictionless track, mass and speed sliders) plus numeric entry.
- **Misconception:** "The heavier object keeps all its momentum and the light one gets bounced."

**5.1.4 Recoil and rockets**
- **Goal:** Explain how a rocket accelerates in empty space with nothing to push against.
- **Key concept:** Total momentum starts at zero and stays zero: gas thrown back means the rocket goes forward; recoil of a cannon or hose.
- **Analogy:** Throwing heavy bags off the back of a rowboat to move it forward.
- **Interaction:** Predict-then-observe (a skater throws a ball) plus live simulation (a rocket's exhaust speed slider).
- **Misconception:** "Rockets push against the air, so they cannot work in space."

## Section 5.2: Collisions

**5.2.1 Bouncy and sticky collisions**
- **Goal:** Tell an elastic collision from an inelastic one by what happens to kinetic energy.
- **Key concept:** Momentum is always conserved in a collision; kinetic energy is conserved only in an elastic one; the rest becomes heat, sound and bent metal.
- **Analogy:** Two pool balls versus two lumps of clay.
- **Interaction:** Live simulation (a "bounciness" slider with momentum and energy bars) plus categorize.
- **Misconception:** "If kinetic energy is lost, momentum must have been lost too."

**5.2.2 Equal masses swap speeds**
- **Goal:** Predict the result of a head-on elastic collision between equal masses.
- **Key concept:** In a head-on elastic collision of equal masses, the moving one stops and the still one takes all the velocity; the row-of-hanging-balls desk toy.
- **Analogy:** Passing a baton cleanly: the runner stops, the baton carries on in the next runner's hand.
- **Interaction:** Predict-then-observe (one ball in, how many out?) plus multiple choice.
- **Misconception:** "Both balls should move off at half the speed."

**5.2.3 Collisions at an angle**
- **Goal:** Use components to handle a glancing collision.
- **Key concept:** Momentum is conserved separately across and up (from 1.4.3); billiard shots.
- **Analogy:** Two shoppers bumping in an aisle and drifting apart diagonally.
- **Interaction:** Arrow builder *(new)* (draw the momentum arrows before and after; the totals must match) plus live simulation.
- **Misconception:** "Momentum is conserved only in the direction of the first ball."

**5.2.4 Center of mass**
- **Goal:** Find an object's center of mass and explain why it moves smoothly when the object tumbles.
- **Key concept:** The balance point; the center of mass of a system moves as if all the mass and all the outside forces were there.
- **Analogy:** A thrown wrench spins wildly, but one dot on it traces a clean arc.
- **Interaction:** Live simulation (throw a spinning hammer; a dot traces the parabola) plus estimate (tap the balance point of shapes).
- **Misconception:** "The center of mass is always inside the object." (A ring's is in the hole.)

**Chapter 5 checkpoint:** momentum and impulse calculations, collision predictions, elastic versus inelastic, recoil.

**Chapter 5 bench tasks (optional; app or real world unless marked):**
- Design an egg-drop package that survives a fall from 2 m, and explain it in terms of stopping time. (In the app: an egg with a breaking force.) Do it outdoors or over a tray.
- Roll one marble into a line of touching marbles in a ruler groove and record what comes out.
- Find the center of mass of an L-shaped piece of cardboard by hanging it from two corners with a plumb line. **Real world only.**

---

# Chapter 6: Rotation and Torque

## Section 6.1: Going around

**6.1.1 Angles and rotation speed**
- **Goal:** Describe how fast something spins in revolutions per minute and in radians per second, and why points farther out move faster.
- **Key concept:** The radian (the angle where arc length equals radius); angular speed ω; speed at radius r: v = r × ω.
- **Analogy:** A marching band turning a corner: the outer row must take giant steps to keep the line straight.
- **Interaction:** Live simulation (a spinning disk with dots at different radii and speed readouts) plus numeric entry (rpm to rad/s).
- **Misconception:** "Every point on a spinning wheel moves at the same speed."

**6.1.2 Turning needs an inward force**
- **Goal:** Explain that moving in a circle at steady speed is acceleration, directed toward the center.
- **Key concept:** Centripetal acceleration a = v² / r; the inward force comes from something real (tension, friction, gravity).
- **Analogy:** Swinging a bucket on a rope: your hand constantly pulls it inward, or it flies off.
- **Interaction:** Arrow builder *(new)* (draw velocity and force on a car going round a bend) plus live simulation (speed and radius sliders with a grip limit).
- **Misconception:** "Steady speed in a circle means no acceleration."

**6.1.3 There is no outward force**
- **Goal:** Explain what happens when the inward force stops: the object leaves in a straight line along the tangent.
- **Key concept:** The "flung outward" feeling is your inertia; "centrifugal force" appears only when you describe things from inside the spinning frame.
- **Analogy:** A salad spinner: the water does not get pulled out, the basket stops holding it in.
- **Interaction:** Predict-then-observe (cut the string at different points; trace the path) plus trace the path.
- **Misconception:** "A spinning object is pushed outward by centrifugal force, so it flies straight out from the center."

## Section 6.2: Torque

**6.2.1 Torque: the turning effect**
- **Goal:** Calculate torque and explain why door handles are far from the hinge.
- **Key concept:** Torque = force × perpendicular distance from the pivot (lever arm), in newton-meters; direction matters (clockwise or counterclockwise).
- **Analogy:** Loosening a stuck bolt: a longer wrench does the same job with less effort.
- **Interaction:** Live simulation (push a door at different points and angles; the door's spin-up shows the effect) plus numeric entry.
- **Misconception:** "Only the size of the force matters, not where it is applied."

**6.2.2 Balance and tipping**
- **Goal:** Use balanced torques to find where to sit on a seesaw, and predict when an object tips over.
- **Key concept:** For balance, clockwise torques equal counterclockwise torques; an object tips when its center of mass passes beyond its base.
- **Analogy:** A tall stack of books on a narrow shelf versus a wide, low pile.
- **Interaction:** Live simulation (drag people along a seesaw; tilt a box until it tips) plus numeric entry.
- **Misconception:** "Heavier always wins on a seesaw."

**6.2.3 Levers in the body and in machines**
- **Goal:** Identify the pivot, effort and load in tools and in a robot arm, and say whether each trades force for distance or the reverse.
- **Key concept:** Lever arms on each side; a forearm is a lever that gives up force to gain speed; a robot arm's motor feels a bigger torque the farther out the load is.
- **Analogy:** Tongs versus a nutcracker: one makes your hand faster, the other makes it stronger.
- **Interaction:** Categorize (tools by what they trade) plus live simulation (a two-link robot arm holding a weight at different reaches; shoulder torque readout).
- **Misconception:** "Every lever is there to make a job easier."

**6.2.4 Gears: trading speed for torque**
- **Goal:** Calculate the output speed and torque of a pair of gears.
- **Key concept:** Gear ratio = teeth on driven gear / teeth on driving gear; speed divides by the ratio and torque multiplies by it (minus losses); power stays about the same.
- **Analogy:** Bicycle gears: low gear for hills (strong, slow), high gear for the flat (fast, weak).
- **Interaction:** Live simulation (choose gear sizes to lift a load with a weak motor) plus numeric entry.
- **Misconception:** "A gearbox gives you more torque for free."

## Section 6.3: Spinning things

**6.3.1 Where the mass is matters**
- **Goal:** Predict which of two equal-mass objects is harder to spin up.
- **Key concept:** Moment of inertia: rotational inertia, larger when mass is farther from the axis; turning version of F = m × a: torque = I × angular acceleration.
- **Analogy:** Holding a broom by the middle versus by the end and twisting it.
- **Interaction:** Live simulation (slide weights along a rotating bar; apply the same torque) plus ordering.
- **Misconception:** "Same mass means same difficulty to spin."

**6.3.2 Rolling races**
- **Goal:** Predict which shapes roll down a ramp fastest, and why mass and size do not matter.
- **Key concept:** Rolling objects split energy between moving along and spinning; a hoop puts more into spin than a solid disk, so it is slower; a sliding block (no friction) beats them all.
- **Analogy:** A household budget split between rent and spending: the more goes to rent (spin), the less is left to spend (speed).
- **Interaction:** Predict-then-observe (race a ring, a disk, a ball and a can of soup) plus ordering.
- **Misconception:** "The heaviest object rolls down fastest."

**6.3.3 Angular momentum and the spinning chair**
- **Goal:** Explain why a skater spins faster when pulling the arms in.
- **Key concept:** Angular momentum = I × ω, conserved without outside torque; smaller I means bigger ω; also why spinning wheels and tops stay upright.
- **Analogy:** A swivel chair with a heavy book in each hand: arms in, you speed up.
- **Interaction:** Live simulation (an arm-length slider on a spinning figure) plus multiple choice.
- **Misconception:** "Pulling the arms in adds energy by itself, from nowhere." (The arms do work as they pull in.)

**6.3.4 Motors: torque, speed and power**
- **Goal:** Read a simple motor's torque-speed line and pick an operating point.
- **Key concept:** Rotational power = torque × angular speed; stall torque (most torque, no speed) and no-load speed (most speed, no torque); maximum power is in the middle.
- **Analogy:** A cyclist: crushing force at a standstill, spinning legs with no force on a free wheel, real work only in between.
- **Interaction:** Graph reading (torque-speed and power-speed lines) plus live simulation (a motor lifting a load through a gearbox). Preview for Robotics; Electronics 7 covers switching a motor on.
- **Misconception:** "A motor's highest torque and highest speed happen together."

**6.3.5 Balance in motion: a self-balancing robot**
- **Goal:** Explain in outline how a two-wheeled robot stays upright by driving its wheels under its center of mass.
- **Key concept:** An inverted pendulum; tipping torque from gravity; correcting by accelerating the base; feedback (sense, correct, repeat).
- **Analogy:** Balancing a broom upright on your palm: you move your hand under where it is falling.
- **Interaction:** Live simulation (steer the base with a slider to keep a stick upright, then turn on an automatic controller) plus ordering (the feedback steps).
- **Misconception:** "Balancing means holding still."

**Chapter 6 checkpoint:** torque and balance calculations, gear ratios, rolling races, angular momentum and a motor graph.

**Chapter 6 bench tasks (optional; app or real world unless marked):**
- Balance a ruler on a pencil with coins at different places and predict the balance point before testing.
- Sit on a swivel chair holding two heavy books, spin gently, and pull your arms in. **Real world only.** (Safety: clear space, a spotter, start slowly.)
- Race a can of soup against an empty can down a tilted board.
- Design a gear train that lets a small motor lift a 1 kg load at a target speed. **App only.**
- Keep a broom balanced on your palm, then try with a short pencil, and explain the difference. **Real world only.**

---

# Chapter 7: Gravity and Fluids

## Section 7.1: Gravity everywhere

**7.1.1 Everything pulls on everything**
- **Goal:** Use the law of gravitation to say how gravity changes with mass and distance.
- **Key concept:** F = G × m₁ × m₂ / r²; inverse square: twice as far, a quarter of the pull; gravity is weak unless one mass is huge.
- **Analogy:** Paint sprayed from a can: twice as far away, the same paint covers four times the area, so each spot gets a quarter.
- **Interaction:** Live simulation (two masses and a distance slider) plus categorize ("doubles", "quarters", "unchanged").
- **Misconception:** "Gravity stops at the edge of the atmosphere."

**7.1.2 Gravity on other worlds**
- **Goal:** Compare surface gravity on the Moon and Mars and explain what sets it.
- **Key concept:** g depends on a planet's mass and radius; on the Moon g ≈ 1.6 m/s²; your mass is the same everywhere (from 3.3.3).
- **Analogy:** A trampoline sagging under a bowling ball versus a melon: the heavier, more compact one makes the steeper dip. (The dip is only a picture of strength, not how gravity works.)
- **Interaction:** Numeric entry (weight and jump height on other worlds) plus ordering.
- **Misconception:** "The Moon has no gravity", or "there is no gravity on the Moon because it has no air."

**7.1.3 Orbits are falling around**
- **Goal:** Explain an orbit as falling while moving sideways fast enough to keep missing the ground.
- **Key concept:** Sideways speed plus constant falling (2.4.2); gravity supplies the inward force for circular motion (6.1.2); low Earth orbit needs about 7.8 km/s; farther orbits are slower.
- **Analogy:** Throwing a ball from a mountain top harder and harder until the ground curves away as fast as the ball drops.
- **Interaction:** Live simulation (launch speed slider from a tall mountain) plus predict-then-observe.
- **Misconception:** "Satellites stay up because they are above gravity."

**7.1.4 Weightless is not gravity-free**
- **Goal:** Explain why astronauts float even though gravity in orbit is about 90% as strong as on the ground.
- **Key concept:** Apparent weightlessness: you and your spacecraft fall together, so nothing presses on you (link to apparent weight, 3.5.1).
- **Analogy:** The stomach-floating moment at the top of a fairground drop, made to last.
- **Interaction:** Live simulation (an elevator whose cable is cut; the scale reads zero) plus multiple choice.
- **Misconception:** "There's no gravity in space."

## Section 7.2: Pressure

**7.2.1 Pressure: force spread over area**
- **Goal:** Calculate pressure and explain why snowshoes and sharp knives work.
- **Key concept:** Pressure = force / area; the pascal (1 Pa = 1 N/m²).
- **Analogy:** Standing on a friend's foot in sneakers versus stiletto heels.
- **Interaction:** Live simulation (the same weight on different footprint sizes, sinking into snow) plus numeric entry.
- **Misconception:** "Pressure and force are the same thing."

**7.2.2 Pressure grows with depth**
- **Goal:** Calculate the extra pressure at a depth of water and explain why dams are thicker at the bottom.
- **Key concept:** Pressure from a liquid = density × g × depth; it pushes in all directions; it depends on depth, not on the container's shape.
- **Analogy:** The bottom person in a human pyramid carries everyone above.
- **Interaction:** Live simulation (a tank with holes at different depths; the jets spurt farther from deeper holes) plus numeric entry.
- **Misconception:** "A wide lake pushes harder on a dam than a narrow reservoir of the same depth."

**7.2.3 Air pressure: we live at the bottom of an ocean of air**
- **Goal:** Explain how a drinking straw works without "suction".
- **Key concept:** Atmospheric pressure ≈ 101,000 Pa, the weight of the air above; a straw works because the outside air pushes liquid up when you lower the pressure inside; even a perfect pump cannot lift water more than about 10 m this way.
- **Analogy:** A heavy invisible blanket pressing on everything, from every direction.
- **Interaction:** Predict-then-observe (a straw with a hole in it; a tall straw) plus multiple choice.
- **Misconception:** "Suction pulls the liquid up."

**7.2.4 Hydraulics: multiplying force with liquid**
- **Goal:** Calculate the output force of a hydraulic lift.
- **Key concept:** Pressure is passed equally through an enclosed liquid (Pascal's principle); a big piston gets a big force, but moves a short distance (the energy trade from 4.4.3).
- **Analogy:** Squeezing a water balloon: poke it in one place and it bulges everywhere.
- **Interaction:** Live simulation (piston-size sliders, lift a car) plus numeric entry.
- **Misconception:** "A hydraulic jack creates energy."

## Section 7.3: Floating and flowing

**7.3.1 Buoyancy: the upward push**
- **Goal:** Explain why things weigh less in water and calculate the upward force.
- **Key concept:** Buoyant force = weight of the fluid pushed aside (Archimedes' principle); it comes from deeper water pushing harder on the bottom than shallower water on the top.
- **Analogy:** A beach ball pushed under a pool's surface fights its way back up.
- **Interaction:** Live simulation (lower objects into a tank on a spring scale; the overflow cup fills) plus numeric entry.
- **Misconception:** "Heavy things sink and light things float."

**7.3.2 Density decides**
- **Goal:** Predict whether an object floats from its density, and explain how a steel ship floats.
- **Key concept:** Density = mass / volume; an object floats if its average density is less than the fluid's; a hull encloses lots of air.
- **Analogy:** A ball of foil sinks; the same foil shaped into a boat floats.
- **Interaction:** Categorize (floats or sinks in water, then in oil) plus live simulation (shape a lump of clay into a boat).
- **Misconception:** "Big things float better than small things."

**7.3.3 Flow: squeeze the pipe, speed up the fluid**
- **Goal:** Explain why water speeds up when you put your thumb over a hose.
- **Key concept:** Flow rate = area × speed, the same all along a pipe for a liquid (continuity); the same idea as current being the same around a loop (Electronics 1.2.2).
- **Analogy:** A highway narrowing from four lanes to two: to keep the same number of cars per minute, each lane must move faster.
- **Interaction:** Live simulation (drag to pinch a pipe; particle speeds update) plus numeric entry.
- **Misconception:** "A narrow pipe means a slower flow."

**7.3.4 Fast flow, low pressure**
- **Goal:** Use Bernoulli's principle to explain a shower curtain blowing inward and, partly, how wings work.
- **Key concept:** Along a flow, where the fluid moves faster its pressure is lower; wings work by turning air downward (third law), with a pressure difference between top and bottom as the other side of the same story.
- **Analogy:** A crowd hurrying through a narrow corridor presses less on the side walls than a crowd standing still.
- **Interaction:** Predict-then-observe (blow between two hanging sheets of paper) plus live simulation (a wing angle slider showing the deflected airflow).
- **Misconception:** "Air over the top of a wing must meet the air underneath at the back edge, so it goes faster." (No such rule exists; it actually arrives first.)

**Chapter 7 checkpoint:** gravity's inverse square, orbits and weightlessness, pressure calculations, floating, flow speed.

**Chapter 7 bench tasks (optional; app or real world unless marked):**
- Make a foil boat and find out how many coins it holds before sinking; then predict it from its size. **Real world only.**
- Poke three holes at different heights in a plastic bottle full of water and compare the jets. Do it in a sink. **Real world only.**
- Blow between two sheets of paper hanging close together.
- Put a satellite into a circular orbit, then a stretched one. **App only.**

---

# Chapter 8: Heat and Temperature

## Section 8.1: What temperature is

**8.1.1 Temperature is jiggle**
- **Goal:** Describe temperature as a measure of how fast the particles in a material are moving on average.
- **Key concept:** All matter is particles in constant motion; higher temperature = faster average motion; this motion is the thermal energy.
- **Analogy:** The dance floor: the music speeds up and everyone dances harder.
- **Interaction:** Live simulation (a temperature slider on a box of particles) plus multiple choice.
- **Misconception:** "Cold is a substance that flows into things."

**8.1.2 Temperature scales and absolute zero**
- **Goal:** Convert between Celsius, Fahrenheit and kelvin and explain what absolute zero means.
- **Key concept:** °C, °F, K; 0 K = −273.15 °C, the lowest possible temperature, where the jiggling is at its minimum; a kelvin step equals a Celsius step.
- **Analogy:** Measuring height from the floor versus from the basement: the same steps, a different zero.
- **Interaction:** Numeric entry with unit picker plus ordering (temperatures in mixed units).
- **Misconception:** "20 °C is twice as hot as 10 °C."

**8.1.3 Heat is not temperature**
- **Goal:** Tell heat (energy moving because of a temperature difference) from temperature, and explain why a bathtub of warm water holds more thermal energy than a cup of boiling water.
- **Key concept:** Heat flows from hot to cold until the temperatures are equal (thermal equilibrium); thermal energy depends on amount as well as temperature.
- **Analogy:** The dance floor: a huge hall of gentle dancers holds more total energy than a tiny room of wild ones.
- **Interaction:** Predict-then-observe (mix hot and cold water in different amounts; read the final temperature) plus categorize (heat or temperature?).
- **Misconception:** "Heat and temperature are the same thing."

## Section 8.2: What heat does

**8.2.1 Specific heat: some things are hard to warm**
- **Goal:** Calculate the energy to warm something and explain why the sea warms slowly.
- **Key concept:** Energy = mass × specific heat × temperature change; water's specific heat (about 4200 J per kg per °C) is unusually high.
- **Analogy:** Filling two buckets of different widths: the wide one needs much more water to rise the same amount.
- **Interaction:** Live simulation (the same heater on water, oil and metal; temperature-time graphs) plus numeric entry.
- **Misconception:** "The same heat always gives the same temperature rise."

**8.2.2 Melting and boiling: energy with no temperature change**
- **Goal:** Explain why ice water stays at 0 °C while the ice melts.
- **Key concept:** Phase changes; latent heat goes into breaking particles apart, not speeding them up; flat sections on a heating curve.
- **Analogy:** Dancers using all their energy to let go of their partners' hands before they can dance any faster.
- **Interaction:** Graph reading (a heating curve from ice to steam) plus live simulation.
- **Misconception:** "Turning the stove higher makes boiling water hotter."

**8.2.3 Expansion**
- **Goal:** Explain why bridges have gaps and why a stuck jar lid loosens under hot water.
- **Key concept:** Most materials expand when heated; different materials by different amounts; a bimetallic strip bends.
- **Analogy:** A crowd that needs more elbow room as the music gets wilder.
- **Interaction:** Live simulation (heat a bimetallic strip; heat a lid and jar) plus categorize.
- **Misconception:** "The particles themselves get bigger when heated."

**8.2.4 Gases: pressure, volume and temperature**
- **Goal:** Predict what happens to a gas's pressure when it is heated in a closed container, or squeezed.
- **Key concept:** Gas pressure is particles hitting the walls; heat it and pressure rises; squeeze it and pressure rises; calculations use kelvin.
- **Analogy:** Popcorn in a lidded pan: hotter means more hits on the lid; a smaller pan means more hits too.
- **Interaction:** Live simulation (a piston with temperature and volume sliders; a wall-hit counter) plus predict-then-observe (a balloon in the freezer).
- **Misconception:** "Gas particles expand to fill the container", and "a gas pushes on its container only when it is moving as a whole."

## Section 8.3: How heat moves

**8.3.1 Conduction: passing it along**
- **Goal:** Explain why a metal bench feels colder than a wooden one at the same temperature.
- **Key concept:** Conduction by particle collisions (and free electrons in metals); good conductors carry heat out of your hand faster; insulators trap still air.
- **Analogy:** A bucket brigade of jostling dancers: in metal they pass the jostle quickly.
- **Interaction:** Predict-then-observe (two blocks at room temperature with a hand-temperature sensor) plus ordering (materials by conductivity).
- **Misconception:** "Metal is colder than wood at room temperature."

**8.3.2 Convection: carried by moving fluid**
- **Goal:** Explain how a room heats from one radiator and why hot air rises.
- **Key concept:** Warm fluid expands, becomes less dense and floats up (from 7.3.2); currents carry heat; a fan forces convection.
- **Analogy:** Bubbles of warm soup rising in a pot and cooler soup sinking to take their place.
- **Interaction:** Live simulation (place a heater in a room; watch the current form) plus trace the path.
- **Misconception:** "Heat rises." (Hot fluid rises, because it is less dense; heat itself flows any direction.)

**8.3.3 Radiation: heat across empty space**
- **Goal:** Explain how the Sun warms the Earth with nothing in between, and why black things warm up in sunlight.
- **Key concept:** All objects emit infrared radiation, more when hotter; dark, matte surfaces absorb and emit well; shiny ones reflect.
- **Analogy:** Standing near a campfire: your face warms, though the air between is cool.
- **Interaction:** Live simulation (black, white and shiny cans in sunlight) plus categorize (conduction, convection, radiation).
- **Misconception:** "Only hot things give off radiation."

**8.3.4 Keeping electronics cool**
- **Goal:** Explain how a heat sink and a fan keep a chip from overheating, and which design choices matter.
- **Key concept:** Heat flows faster with a bigger temperature difference, a bigger surface and moving air; fins, thermal paste, airflow paths. Electronics chapter 4 covers where the heat comes from.
- **Analogy:** Drying laundry: spread it out (more area), in the breeze (convection), on a hot day (bigger difference).
- **Interaction:** Live simulation (change fin count and fan speed; chip temperature graph) plus spot the fault (a blocked vent, a missing pad).
- **Misconception:** "A heat sink produces cold."

**8.3.5 Engines, fridges and why heat is a one-way street**
- **Goal:** Explain why no engine can turn all its heat into motion, and why a fridge needs power.
- **Key concept:** Heat flows from hot to cold on its own; an engine takes some useful work from that flow and must dump the rest; a fridge or heat pump uses work to move heat the "wrong" way (the second law, in plain words).
- **Analogy:** A water wheel: it needs water to fall out of the bottom, not only to pour in at the top.
- **Interaction:** Ordering (the steps of a fridge cycle) plus categorize (possible or impossible machines).
- **Misconception:** "A perfect engine would turn all its fuel's energy into motion", and "an open fridge door cools the kitchen".

**Chapter 8 checkpoint:** heat versus temperature, specific heat and phase-change calculations, gases, and choosing conduction, convection or radiation.

**Chapter 8 bench tasks (optional; app or real world unless marked):**
- Put ice water in a cup with a kitchen thermometer and record the temperature every minute as it warms. Plot the graph. **Real world only.**
- Touch a metal spoon, a wooden spoon and a plastic one that have sat together for an hour; then check them with a thermometer. **Real world only.**
- Put a balloon on an empty bottle and stand the bottle in a bowl of hot tap water, then cold. (Safety: hot tap water only, not boiling.) **Real world only.**
- Design a heat sink that keeps a chip below 70 °C. **App only.**

---

# Chapter 9: Waves and Sound

## Section 9.1: Things that wobble

**9.1.1 Oscillation: period and frequency**
- **Goal:** Measure the period and frequency of something that repeats.
- **Key concept:** Period (seconds per cycle), frequency (cycles per second, hertz), f = 1 / T; amplitude.
- **Analogy:** A dripping tap: count drips per second or time the gap between drips; the same rhythm, two ways.
- **Interaction:** Live simulation (a bobbing float; tap each time it peaks) plus numeric entry.
- **Misconception:** "Frequency and period are the same thing."

**9.1.2 A mass on a spring**
- **Goal:** Predict how the mass and the stiffness change a spring's bounce rate, and that the swing size does not.
- **Key concept:** Simple harmonic motion; T = 2π√(m/k); a big bounce and a small one take the same time.
- **Analogy:** A car bouncing on its springs after a bump: a loaded car bounces more slowly.
- **Interaction:** Predict-then-observe (pull down a little or a lot) plus live simulation (mass and stiffness sliders with a position-time trace).
- **Misconception:** "A bigger bounce takes longer."

**9.1.3 The pendulum**
- **Goal:** Predict how length, mass and swing size affect a pendulum's period.
- **Key concept:** T ≈ 2π√(L/g) for small swings; a 1 m pendulum takes about 2 s; mass does not matter.
- **Analogy:** A playground swing: a heavy adult and a light child on the same swing keep the same rhythm.
- **Interaction:** Predict-then-observe (double the mass) plus live simulation (length slider).
- **Misconception:** "A heavier pendulum swings faster."

**9.1.4 Resonance**
- **Goal:** Explain why small pushes at the right rhythm build a big swing, and why engineers worry about it.
- **Key concept:** Natural frequency; driving at that frequency builds amplitude; damping limits it; buildings, bridges, wine glasses and vibrating robot arms.
- **Analogy:** Pushing a child on a swing: tiny pushes in time make it fly; pushes out of time stall it.
- **Interaction:** Live simulation (a driving-frequency slider on a spring; amplitude graph shows the peak) plus graph reading.
- **Misconception:** "Only a big force can cause a big vibration."

## Section 9.2: Waves

**9.2.1 A wave moves energy, not stuff**
- **Goal:** Explain that a wave carries energy along while the material only wobbles in place.
- **Key concept:** A wave is a traveling disturbance in a medium; each bit of medium returns to where it started.
- **Analogy:** The crowd wave: the ripple goes all round the stadium, every person stays in their seat.
- **Interaction:** Live simulation (a rope with one bead colored; send a pulse) plus predict-then-observe (where is the red bead afterward?).
- **Misconception:** "The water in an ocean wave travels across the ocean."

**9.2.2 Side-to-side and back-and-forth waves**
- **Goal:** Tell transverse waves from longitudinal ones.
- **Key concept:** Transverse (the medium moves across the wave's direction: a rope, light) and longitudinal (the medium moves along it: a stretched spring toy, sound); compressions and stretches.
- **Analogy:** People in a line passing a nudge forward versus raising and lowering their arms.
- **Interaction:** Live simulation (switch a spring between the two kinds) plus categorize.
- **Misconception:** "All waves are up-and-down wiggles."

**9.2.3 Wavelength, frequency and speed**
- **Goal:** Use v = f × λ, and explain that the medium sets the speed.
- **Key concept:** Wavelength λ; wave speed = frequency × wavelength; shaking faster makes shorter waves, not faster ones; speed changes only when the medium changes.
- **Analogy:** A column of marchers: the speed of the march is fixed; take quicker steps and each step must be shorter.
- **Interaction:** Live simulation (frequency slider and tension slider on a rope, a ruler and a timer) plus numeric entry.
- **Misconception:** "Shaking the rope faster makes the wave travel faster."

**9.2.4 Waves meeting: interference**
- **Goal:** Predict what happens when two waves overlap.
- **Key concept:** Superposition: displacements add; constructive and destructive interference; waves pass through each other unchanged; noise-canceling headphones.
- **Analogy:** Two people pushing a swing: in step they add up, out of step they cancel.
- **Interaction:** Live simulation (send two pulses toward each other; then two continuous waves with a phase slider) plus predict-then-observe.
- **Misconception:** "Waves bounce off each other like balls", and "if two waves cancel, their energy is destroyed." (It is redirected elsewhere.)

**9.2.5 Standing waves**
- **Goal:** Explain how a guitar string can only vibrate at certain frequencies.
- **Key concept:** Reflections from fixed ends interfere to make standing waves with nodes and antinodes; the string's length fits half-wavelengths; harmonics.
- **Analogy:** A jump rope held by two friends: at certain turning speeds it forms one loop, two loops, three, and in between it is a mess.
- **Interaction:** Live simulation (a frequency slider on a fixed string) plus numeric entry (wavelength from string length).
- **Misconception:** "A standing wave is not moving at all."

## Section 9.3: Sound

**9.3.1 Sound is a pressure wave**
- **Goal:** Explain how sound travels from a speaker to your ear and why it cannot cross empty space.
- **Key concept:** A vibrating object squeezes and stretches the air; sound is longitudinal; it needs a medium; about 343 m/s in air at room temperature, faster in water and steel.
- **Analogy:** A line of commuters nudging the next person: the nudge travels, nobody walks.
- **Interaction:** Live simulation (a speaker cone with air particles; a vacuum pump slider) plus ordering (speed of sound in air, water, steel).
- **Misconception:** "In space you would hear explosions", and "sound travels by air flowing from the speaker to you."

**9.3.2 Pitch and loudness**
- **Goal:** Link pitch to frequency and loudness to amplitude, and read a decibel figure.
- **Key concept:** Human hearing roughly 20 Hz to 20,000 Hz; pitch = frequency; loudness grows with amplitude; decibels count by tens (each +10 dB is ten times the intensity).
- **Analogy:** A guitar string: press nearer the body for a higher note; pluck harder for a louder one.
- **Interaction:** Live simulation (frequency and amplitude sliders with sound playing and a wave drawing) plus match pairs (sounds to decibel levels).
- **Misconception:** "A higher note is a louder note", and "60 dB is twice as loud as 30 dB."

**9.3.3 Echoes and measuring distance**
- **Goal:** Calculate a distance from an echo time, as a bat, a parking sensor or a robot's ultrasonic sensor does.
- **Key concept:** Reflection of sound; distance = speed × time / 2 (there and back); ultrasound (above 20 kHz).
- **Analogy:** Shouting into a canyon and counting until it answers.
- **Interaction:** Live simulation (a robot with an ultrasonic sensor; move a wall) plus numeric entry. The divide-by-two slip gets its own feedback.
- **Misconception:** "The echo time is how long sound takes to reach the wall."

**9.3.4 The Doppler effect**
- **Goal:** Explain why a passing siren drops in pitch.
- **Key concept:** A moving source bunches up waves ahead and spreads them behind; the source's own frequency does not change; radar speed guns use the same idea with radio waves.
- **Analogy:** A duck paddling across a pond: ripples crowd in front of it and spread out behind.
- **Interaction:** Live simulation (a source speed slider; wavefronts drawn as circles) plus predict-then-observe (with sound).
- **Misconception:** "The siren really changes its note", or "the pitch drops because the sound gets quieter."

**Chapter 9 checkpoint:** period and frequency, spring and pendulum predictions, v = f × λ, interference and standing waves, sound speed and echo distances.

**Chapter 9 bench tasks (optional; app or real world unless marked):**
- Make a pendulum from string and a washer. Time 10 swings for three lengths and two masses. Predict the length that gives exactly 1 second per swing.
- Measure the speed of sound: clap in front of a large wall from a measured distance and time the echoes. (A slow-motion video with sound helps.) **Real world only.**
- Find the resonant frequency of a ruler held over a table edge by changing its overhang. **Real world only.**
- Set a virtual string vibrating in its first four harmonics. **App only.**

---

# Chapter 10: Light and Optics

## Section 10.1: Rays

**10.1.1 How we see: light travels in straight lines**
- **Goal:** Explain sight as light traveling from a source, bouncing off objects, and entering the eye.
- **Key concept:** Light rays; straight-line travel; shadows; light's speed (about 300,000 km/s).
- **Analogy:** A game of catch where the ball only ever comes toward your glove, never out of your eyes.
- **Interaction:** Trace the path (draw rays from a lamp, to a book, to an eye) plus multiple choice.
- **Misconception:** "Our eyes send out something that lets us see."

**10.1.2 Reflection and mirrors**
- **Goal:** Use the law of reflection to find where an image in a flat mirror appears.
- **Key concept:** Angle in equals angle out, measured from the normal; the virtual image appears as far behind the mirror as the object is in front; rough surfaces scatter.
- **Analogy:** A ball bounced off a wall at an angle with no spin: it leaves at the matching angle.
- **Interaction:** Trace the path (aim a laser at a target by bouncing it off mirrors) plus live simulation.
- **Misconception:** "The image is on the surface of the mirror."

**10.1.3 Refraction: bending at a boundary**
- **Goal:** Predict which way light bends when it enters or leaves water or glass.
- **Key concept:** Light slows down in denser materials; refractive index n = c / v (water about 1.33, glass about 1.5); slowing bends the ray toward the normal; a straw looks bent in a glass.
- **Analogy:** A shopping cart rolled at an angle from smooth floor onto carpet: the wheel that hits first slows first and the cart swings round.
- **Interaction:** Live simulation (angle and material sliders) plus trace the path.
- **Misconception:** "Light bends because the glass pulls it", or "light always bends when it crosses a boundary" (not when it hits straight on).

**10.1.4 Trapped light: total internal reflection**
- **Goal:** Explain how fiber optics keep light inside a thin glass thread.
- **Key concept:** Going from slower to faster material, past the critical angle (about 42° for glass to air), all the light reflects; fiber optic cables, sparkle in cut gems.
- **Analogy:** Skimming a stone: too steep and it goes in; shallow enough and it bounces off the surface.
- **Interaction:** Live simulation (an angle slider inside a glass block) plus predict-then-observe.
- **Misconception:** "Light goes down a fiber because the fiber is a pipe." (It is reflecting off the inside surface thousands of times.)

## Section 10.2: Lenses

**10.2.1 Converging lenses and focus**
- **Goal:** Find a lens's focal point and say what a lens does to parallel light.
- **Key concept:** A converging lens bends parallel rays to meet at the focal point; focal length; a fatter lens is stronger.
- **Analogy:** A magnifying glass gathering sunlight into a bright spot.
- **Interaction:** Live simulation (slide a lens's curvature; parallel rays converge) plus estimate.
- **Misconception:** "The lens makes the light brighter." (It gathers it into a smaller spot.)

**10.2.2 Ray diagrams and real images**
- **Goal:** Draw two rays to find where a lens forms an image, and whether it is upside down and bigger or smaller.
- **Key concept:** Two standard rays (through the center; parallel then through the focus); real images form on a screen and are inverted; objects closer than the focus give a magnified virtual image instead.
- **Analogy:** A pinhole camera made sharper: every point of the object gets its own meeting point behind the lens.
- **Interaction:** Trace the path (drag the two rays; the image appears where they cross) plus live simulation (move the object).
- **Misconception:** "Covering half the lens cuts off half the image." (The whole image remains, dimmer.)

**10.2.3 Eyes and cameras**
- **Goal:** Explain how an eye and a phone camera focus, and what glasses correct.
- **Key concept:** Lens, sensor or retina, focusing by changing lens shape (eye) or position (camera); near- and far-sightedness.
- **Analogy:** A projector that has to be refocused when you move the screen.
- **Interaction:** Live simulation (an eye model with an object-distance slider and a lens-strength slider) plus match pairs (problem to correcting lens).
- **Misconception:** "The image in your eye is upright." (It is inverted; the brain handles it.)

## Section 10.3: Light as a wave

**10.3.1 Color is wavelength**
- **Goal:** Link color to wavelength and explain how a prism makes a rainbow and why a red apple looks red.
- **Key concept:** Visible light about 400 nm (violet) to 700 nm (red); white light is a mixture; different colors bend by different amounts (dispersion); objects reflect some wavelengths and absorb the rest.
- **Analogy:** A choir: white light is the whole choir singing at once; a prism sends each voice part to a different side of the stage.
- **Interaction:** Live simulation (a prism with a white beam; color filters on colored objects) plus categorize (what color will it look under red light?).
- **Misconception:** "A prism adds color to white light", and "a red shirt is red even in blue light."

**10.3.2 Light spreading and interfering**
- **Goal:** Explain the rainbow sheen on a soap bubble and why you can hear around a corner but not see around it.
- **Key concept:** Diffraction (bending around obstacles and spreading through gaps, strongest when the gap is similar to the wavelength); interference of light (from 9.2.4); light's wavelength is tiny compared with doorways.
- **Analogy:** Ocean swells passing a harbor entrance spread out into a fan; tiny ripples pass straight through.
- **Interaction:** Live simulation (a gap-width slider with water waves, then with light) plus predict-then-observe.
- **Misconception:** "Light is only rays and cannot behave like a wave."

**10.3.3 Brightness and distance**
- **Goal:** Predict how brightness falls with distance from a small light.
- **Key concept:** Inverse square law for light (the same spreading as gravity in 7.1.1); intensity in watts per square meter.
- **Analogy:** The paint can again: farther away, the same paint covers more wall.
- **Interaction:** Live simulation (a light meter on a slider) plus numeric entry.
- **Misconception:** "Twice as far means half as bright."

**Chapter 10 checkpoint:** ray tracing with mirrors and lenses, refraction direction, total internal reflection, color and diffraction.

**Chapter 10 bench tasks (optional; app or real world unless marked):**
- Put a coin in an empty mug, move back until it just disappears, and have someone pour in water. Explain what you see. **Real world only.**
- Project an image of a window onto a sheet of paper with a magnifying glass and measure the focal length. (Safety: never point a lens at the Sun near paper or skin; it can start a fire or burn.)
- Shine a flashlight through a glass of water at different angles in a dark room.
- Use your phone's light-meter reading (or the app) to test the inverse square law with a flashlight.
- Guide a laser beam through a maze of mirrors to a target. **App only.** (Never shine a real laser pointer at eyes or reflective surfaces.)

---

# Chapter 11: Electric Charge and Fields

## Section 11.1: Charge

**11.1.1 Two kinds of charge**
- **Goal:** Predict attraction and repulsion and explain that charge is never created or destroyed.
- **Key concept:** Positive and negative charge; like repel, unlike attract; charge is conserved; the coulomb (C); the electron's charge is about 1.6 × 10⁻¹⁹ C. Electronics chapter 1 introduces charge for circuits.
- **Analogy:** Shoppers and price tags: every item has a sign, and a neutral basket has as many plus as minus.
- **Interaction:** Live simulation (drag charged spheres near each other) plus categorize.
- **Misconception:** "A neutral object has no charge in it."

**11.1.2 Charging by rubbing**
- **Goal:** Explain how rubbing a balloon on hair charges both by moving electrons.
- **Key concept:** Electrons move from one material to the other; one becomes negative, the other equally positive; conductors spread charge, insulators keep it in place.
- **Analogy:** Two children swapping stickers: one ends up with more, the other with fewer, and the total is the same.
- **Interaction:** Predict-then-observe (rub a balloon; count charges on both) plus multiple choice.
- **Misconception:** "Rubbing creates charge", and "positive charges move from the hair."

**11.1.3 Why a charged balloon sticks to a neutral wall**
- **Goal:** Explain attraction between a charged object and a neutral one.
- **Key concept:** Polarization: charges inside the neutral object shift slightly; the near side becomes slightly opposite; closer means stronger, so attraction wins.
- **Analogy:** A crowd on a platform leaning toward an arriving celebrity: nobody leaves, but everyone tilts.
- **Interaction:** Live simulation (bring a charged rod toward a neutral sphere; see the charge separate) plus multiple choice.
- **Misconception:** "Only charged objects can be attracted."

**11.1.4 Coulomb's law**
- **Goal:** Calculate the force between two charges and compare electric force with gravity.
- **Key concept:** F = k × q₁ × q₂ / r², k ≈ 9 × 10⁹ N·m²/C²; inverse square, like gravity (7.1.1); electric forces between particles are enormously stronger than gravitational ones, which is why everyday matter stays neutral.
- **Analogy:** Gravity's formula wearing a different uniform.
- **Interaction:** Live simulation (charge and distance sliders, force arrows) plus numeric entry with scientific notation.
- **Misconception:** "Gravity is the strongest force because it holds planets together."

## Section 11.2: Electric fields

**11.2.1 The field: a force waiting at every point**
- **Goal:** Describe an electric field as the force a small positive test charge would feel at each point, per coulomb.
- **Key concept:** Electric field E = F / q, in newtons per coulomb; a field exists even where no charge is placed to feel it.
- **Analogy:** A weather map of wind: the wind is there at every point whether or not you hold up a flag.
- **Interaction:** Live simulation (drag a test charge around a source; an arrow shows the force) plus arrow builder *(new)*.
- **Misconception:** "The field is only where the field lines are drawn."

**11.2.2 Field lines**
- **Goal:** Read and sketch field lines for one charge, two opposite charges and two like charges.
- **Key concept:** Lines start on positive charges and end on negative; their direction shows the force on a positive charge; closer lines mean a stronger field; lines never cross.
- **Analogy:** Iron filings on paper over a magnet, but for charge: a drawing of the invisible.
- **Interaction:** Trace the path (draw the line a test charge would follow) plus match pairs (arrangements to pictures).
- **Misconception:** "A charge released in a field moves along the field line like a train on a track." (Only if it starts from rest along a straight line; its inertia carries it off.)

**11.2.3 Shielding: no field inside a conductor**
- **Goal:** Explain why you are safe inside a car struck by lightning and why phone signals die in a lift.
- **Key concept:** In a conductor, free charges move until the field inside is zero; a metal box (a Faraday cage) shields its contents.
- **Analogy:** Water poured into a tray finds its own level: charges in metal rearrange until there is no push left inside.
- **Interaction:** Predict-then-observe (a field-strength probe inside and outside a metal box) plus multiple choice.
- **Misconception:** "The rubber tires protect you in a car during lightning."

## Section 11.3: Electric potential

**11.3.1 Electric potential energy**
- **Goal:** Explain that moving a charge against a field stores energy, as lifting a mass does.
- **Key concept:** Electric potential energy; the electric version of PE = m × g × h; work done against the field is stored.
- **Analogy:** The landscape of hills: around a positive charge, a hill for positive test charges; they roll away down the slope.
- **Interaction:** Live simulation (push a test charge toward a source; an energy bar fills) plus multiple choice.
- **Misconception:** "Potential energy only applies to gravity."

**11.3.2 Voltage is energy per charge**
- **Goal:** Define voltage as the energy each coulomb gains or loses between two points.
- **Key concept:** Potential difference = energy / charge; 1 volt = 1 joule per coulomb; a 9 V battery gives each coulomb 9 J; the electronvolt. Electronics chapter 1 covers voltage in circuits.
- **Analogy:** Height (from Electronics): a mass gains the same energy per kilogram from any route up the same hill.
- **Interaction:** Numeric entry (energy given to charges by different batteries) plus formula builder.
- **Misconception:** "Voltage is a kind of current", or "voltage is stored in a wire."

**11.3.3 Equipotentials: contour lines for charge**
- **Goal:** Sketch lines of equal potential and show that the field always points straight down the slope across them.
- **Key concept:** Equipotential lines; moving along one takes no energy; the field is perpendicular to them; close lines mean a strong field (volts per meter).
- **Analogy:** Contour lines on a hiking map: water runs straight across them, downhill, fastest where they bunch up.
- **Interaction:** Live simulation (a probe that shows the potential; draw the contours) plus arrow builder *(new)* (add field arrows).
- **Misconception:** "Field and potential are the same thing", or "where the potential is zero, the field must be zero."

**11.3.4 Inside a wire: a field pushes the charges along**
- **Goal:** Explain how a battery sets up a field in a wire, why the charges drift slowly, and why a lamp lights at once.
- **Key concept:** A voltage across a wire creates a field along it; electrons drift at well under a millimeter per second while the field is set up almost at light speed; resistance as collisions that turn the field's work into heat. Electronics chapter 1 covers current, resistance and Ohm's law.
- **Analogy:** A long tube packed with marbles: push one in at one end and one drops out the other end immediately, though each marble barely moved.
- **Interaction:** Live simulation (zoom into a wire; the field arrows appear everywhere at once, the electrons crawl) plus estimate (drift speed).
- **Misconception:** "Electrons race from the battery to the bulb at the speed of light", and "current is used up along the way."

**11.3.5 Capacitors store energy in a field**
- **Goal:** Explain a capacitor as two plates holding opposite charge with energy stored in the uniform field between them.
- **Key concept:** Uniform field between parallel plates, E = V / d; more charge, more field, more stored energy; a closer gap or bigger plates store more per volt. Electronics chapter 5 covers charging, timing and circuits.
- **Analogy:** A stretched trampoline between two posts: the energy is in the stretched fabric, not in the posts.
- **Interaction:** Live simulation (plate area, gap and voltage sliders; field lines and energy bar) plus categorize ("more stored" or "less stored").
- **Misconception:** "A capacitor stores charge, so it is a tiny battery holding extra electrons." (Its total charge is zero; it stores energy in separated charge.)

**Chapter 11 checkpoint:** forces between charges, polarization, reading field-line and equipotential pictures, volts as joules per coulomb, drift versus signal speed.

**Chapter 11 bench tasks (optional; app or real world unless marked):**
- Rub a balloon on your hair and find out how many small paper pieces it can lift, and from how far away. Try on a dry day and a humid day. **Real world only.**
- Bend a thin stream of tap water with a charged comb. **Real world only.**
- Wrap your phone in aluminum foil and try to call it. Try a single layer, then a closed box. (Unwrap it promptly.) **Real world only.**
- Map the equipotentials around two charges with a virtual voltmeter probe. **App only.**

---

# Chapter 12: Magnetism and Electromagnetic Waves

## Section 12.1: Magnets

**12.1.1 Poles and magnetic fields**
- **Goal:** Predict forces between magnets and sketch a bar magnet's field.
- **Key concept:** North and south poles; like poles repel; field lines run from north to south outside the magnet; cutting a magnet always gives two complete magnets, never a lone pole; the tesla.
- **Analogy:** A loop of ribbon threaded through a bar: wherever you cut the bar, each piece still has the ribbon going in one end and out the other.
- **Interaction:** Live simulation (drag compass needles around a magnet; cut the magnet in half) plus trace the path.
- **Misconception:** "Magnetic poles are the same thing as electric charges", and "you can separate a north pole from a south pole."

**12.1.2 Earth is a magnet**
- **Goal:** Explain how a compass works and which magnetic pole is near the geographic North Pole.
- **Key concept:** Earth's magnetic field (about 50 microtesla at the surface); a compass needle is a small magnet that lines up with the field; the pole near the geographic north is a magnetic south pole.
- **Analogy:** A weather vane that points along the wind rather than at a place.
- **Interaction:** Live simulation (a compass on a globe) plus multiple choice.
- **Misconception:** "A compass points to the North Pole because the pole attracts it."

**12.1.3 Which materials are magnetic**
- **Goal:** Predict which metals a magnet will pick up.
- **Key concept:** Iron, nickel and cobalt (and steels made from iron) are strongly magnetic; aluminum, copper, gold and many stainless steels are not; tiny aligned regions inside iron explain why.
- **Analogy:** A room of people each holding a tiny flag: in iron they can all be persuaded to point the same way.
- **Interaction:** Categorize (attracted or not) plus live simulation (domains lining up as a magnet approaches).
- **Misconception:** "All metals stick to magnets."

## Section 12.2: Currents make magnetism

**12.2.1 A current makes a magnetic field**
- **Goal:** Predict the shape and direction of the field around a wire carrying current.
- **Key concept:** Moving charge creates a magnetic field (the discovery that linked electricity and magnetism); circles around a straight wire; a right-hand grip rule gives the direction.
- **Analogy:** A whirlpool around a plughole: the water circles the drain rather than flowing toward it.
- **Interaction:** Predict-then-observe (compasses around a wire; switch the current on and reverse it) plus arrow builder *(new)*.
- **Misconception:** "Electricity and magnetism are unrelated", or "the field points along the wire."

**12.2.2 Coils and electromagnets**
- **Goal:** Explain how coiling a wire and adding an iron core makes a strong magnet you can switch off.
- **Key concept:** A coil (solenoid) adds the fields of each turn; more turns and more current give a stronger field; an iron core multiplies it; relays, door locks, speakers. Electronics 7 covers switching relays; 8.2.2 covers inductors.
- **Analogy:** Many small fans in a row, all blowing the same way, make one strong wind.
- **Interaction:** Live simulation (turns, current and core sliders; count the paper clips lifted) plus ordering.
- **Misconception:** "The iron core is the magnet; the coil only switches it on."

**12.2.3 Force on a current in a magnetic field**
- **Goal:** Predict the direction of the force on a wire carrying current through a magnetic field.
- **Key concept:** F = B × I × L for a wire at right angles to the field; the force is perpendicular to both the current and the field; a hand rule for direction.
- **Analogy:** A boat crossing a current that drifts sideways, except here the sideways push is at right angles to both the boat and the stream.
- **Interaction:** Live simulation (a wire swing between magnet poles; current and field direction switches) plus arrow builder *(new)*.
- **Misconception:** "The wire is pulled toward one of the poles."

**12.2.4 The electric motor**
- **Goal:** Explain how a motor keeps turning in one direction.
- **Key concept:** Opposite forces on two sides of a coil make a torque (6.2.1); a commutator reverses the current every half turn; more current, more torque (links to 6.3.4).
- **Analogy:** Pedaling a bike: pushing down on whichever pedal is at the top, swapping feet every half turn.
- **Interaction:** Live simulation (step through a rotating coil with force arrows; remove the commutator and watch it rock) plus ordering.
- **Misconception:** "A motor's magnet gets used up as it runs."

## Section 12.3: Induction

**12.3.1 Changing fields make voltage**
- **Goal:** Predict when a magnet and a coil will produce a current.
- **Key concept:** A changing magnetic field through a coil induces a voltage (Faraday's law, in words); faster change and more turns give more voltage; a still magnet does nothing.
- **Analogy:** A doorbell that rings only while the button is moving, not while it is held down: here, only change counts.
- **Interaction:** Predict-then-observe (push a magnet into a coil, hold it still, pull it out; meter reading) plus live simulation (speed and turns sliders).
- **Misconception:** "A magnet inside a coil makes a steady current."

**12.3.2 Induction pushes back**
- **Goal:** Explain why a magnet falls slowly through a copper pipe.
- **Key concept:** The induced current makes a field that opposes the change that caused it (Lenz's law); eddy currents; magnetic braking in trains and roller coasters; this is energy conservation in action.
- **Analogy:** A revolving door that pushes back harder the faster you shove it.
- **Interaction:** Predict-then-observe (drop a magnet and a plain metal slug through a copper pipe) plus multiple choice.
- **Misconception:** "The copper must be magnetic to slow the magnet."

**12.3.3 Generators**
- **Goal:** Explain how a turning coil in a magnetic field produces AC, and why it gets harder to turn when you light more bulbs.
- **Key concept:** A rotating coil sees a constantly changing field, so it produces an alternating voltage; the drawn current brakes the coil (12.3.2), so energy put in equals energy out plus losses. Electronics chapter 8 covers AC in circuits.
- **Analogy:** A bicycle dynamo light: pedaling feels stiffer when the lamp is on.
- **Interaction:** Live simulation (crank a generator with a bulb load slider; crank resistance shown) plus graph reading (the voltage as a sine wave).
- **Misconception:** "A generator makes electricity out of magnets", with no input needed.

**12.3.4 Transformers and wireless charging**
- **Goal:** Explain how energy jumps from one coil to another with no wire between them.
- **Key concept:** A changing current in one coil makes a changing field that induces voltage in a nearby coil; turns ratio sets the voltage ratio; needs changing current, so not DC. Electronics 8.3.1 covers transformers in power supplies.
- **Analogy:** Two pendulums hanging from the same loose rope: swinging one slowly sets the other swinging.
- **Interaction:** Live simulation (a phone on a charging pad; distance and alignment sliders) plus numeric entry (turns ratio).
- **Misconception:** "Wireless chargers send electricity through the air like a spark."

## Section 12.4: Electromagnetic waves

**12.4.1 Fields that make each other: light as a wave**
- **Goal:** Explain how a changing electric field and a changing magnetic field keep regenerating each other and travel as a wave.
- **Key concept:** A changing magnetic field makes an electric field (12.3) and a changing electric field makes a magnetic field; together they travel at c ≈ 3 × 10⁸ m/s with no medium; light is one of these waves.
- **Analogy:** Two friends taking turns pushing each other forward on a long walk: neither needs the road to push off, only each other.
- **Interaction:** Live simulation (an animated wave with E and B arrows at right angles) plus multiple choice.
- **Misconception:** "Light needs something to travel through, as sound does."

**12.4.2 The electromagnetic spectrum**
- **Goal:** Place radio, microwaves, infrared, visible light, ultraviolet, X-rays and gamma rays in order and say what each is used for.
- **Key concept:** All travel at the same speed in a vacuum; they differ in frequency and wavelength (v = f × λ from 9.2.3); higher frequency carries more energy per packet; ionizing radiation starts around ultraviolet, so radio, Wi-Fi and microwaves cannot break molecules apart the way X-rays can.
- **Analogy:** A piano keyboard far longer than any real one: our eyes pick up only one octave in the middle.
- **Interaction:** Ordering (by wavelength and by frequency) plus numeric entry (wavelength of a 2.4 GHz Wi-Fi wave, about 12.5 cm).
- **Misconception:** "Radio waves are a kind of sound", and "all radiation is dangerous in the same way."

**12.4.3 Antennas: shaking charges send waves**
- **Goal:** Explain how an antenna sends and receives radio waves, and why its length relates to the wavelength.
- **Key concept:** Charges oscillating in an antenna radiate electromagnetic waves; a receiving antenna's charges are shaken by the arriving field; antennas work best at sizes related to the wavelength (such as a quarter-wavelength). Preview of RF and Wireless.
- **Analogy:** A cork bobbing in a pond sends out ripples, and a second cork across the pond starts bobbing in time.
- **Interaction:** Live simulation (a frequency slider on a transmitting antenna; a receiving antenna's response) plus numeric entry (quarter-wave length).
- **Misconception:** "Radio signals travel along through the air like a current in a wire."

**12.4.4 Capstone: the physics inside a phone**
- **Goal:** Identify the physics behind six parts of a phone and say which chapter explains each.
- **Key concept:** The accelerometer (F = m × a on a tiny mass on springs), the speaker (force on a current in a field), the camera (lenses), the battery and processor heat (thermal energy and heat sinks), wireless charging (induction), and the radio (electromagnetic waves).
- **Analogy:** A museum audio tour: one object, with a stop for every room of the subject.
- **Interaction:** Match pairs (phone part to principle) plus multiple choice with a "go deeper" stop for each part, and an optional bench task.
- **Misconception:** "Phones are electronics, so physics is only about big things like planets and cars."

**Chapter 12 checkpoint:** magnetic fields and poles, field around a current, motor and generator reasoning, induction and Lenz's law, the spectrum and v = f × λ for radio.

**Chapter 12 bench tasks (optional; app or real world unless marked):**
- Map a fridge magnet's or bar magnet's field with a compass, drawing arrows on a sheet of paper. (Safety: keep strong magnets away from cards, pacemakers and young children; small magnets are dangerous if swallowed.)
- Make an electromagnet: wrap insulated wire around an iron nail and connect it briefly to a 1.5 V AA battery; count the paper clips it lifts. (Safety: the wire and battery get hot within seconds; connect for a few seconds only, never use a rechargeable lithium battery or wall power.) **Real world only.**
- Drop a strong magnet down a copper or aluminum tube and time it against a non-magnetic object. **Real world only.**
- Use your phone's built-in Compass app to find where its magnetometer sits by moving a magnet around the phone. (Keep the magnet small and the test brief.) **Real world only.**
- Tune an antenna length to receive a station. **App only.**

---

# Appendix: Household lab kit

Everything here is optional and is only for bench tasks done in the real world; the virtual lab needs none of it. Most items are already in a typical home. Buying what is missing (a slinky, a bar magnet, a compass, a magnifying glass, a kitchen thermometer, a short copper pipe) costs roughly $20 to $35.

| Item | Notes | First used |
|---|---|---|
| Phone | Stopwatch, slow-motion video, built-in Measure, Level and Compass apps | Ch. 1 |
| Tape measure and a 30 cm ruler | Metric markings | Ch. 1 |
| Masking tape and a marker | For marking distances and heights | Ch. 1 |
| Balls | Tennis ball, a few marbles, a small heavy ball | Ch. 2 |
| A board or a long book for a ramp, and some books to prop it | | Ch. 2 |
| Rubber bands, coins, a paper cup | For a homemade spring scale | Ch. 3 |
| Bathroom scale and a kitchen scale | | Ch. 3 |
| Eggs, plastic bags, cardboard, tape | Egg-drop task | Ch. 5 |
| A swivel chair and two heavy books | | Ch. 6 |
| Cans of food (full and empty) | Rolling races | Ch. 6 |
| Aluminum foil, a plastic bottle, coins | Floating and pressure | Ch. 7 |
| Kitchen thermometer, ice, a balloon | | Ch. 8 |
| String and washers or nuts | Pendulum | Ch. 9 |
| A metal slinky or plastic spring toy | Waves | Ch. 9 |
| Flashlight, a glass of water, a small mirror, a magnifying glass | | Ch. 10 |
| Balloons, a plastic comb | Static electricity | Ch. 11 |
| Fridge magnet, a bar or neodymium magnet, a small compass | Handle strong magnets with care | Ch. 12 |
| Insulated copper wire (about 2 m), an iron nail, AA batteries | Electromagnet | Ch. 12 |
| Short copper or aluminum pipe (hardware store) | Magnet-braking task | Ch. 12 |

No laser pointer is needed: every laser task is in the app.

**General safety notes** (repeated in the tasks that need them): never point a lens at the Sun; keep strong magnets away from pacemakers, bank cards and small children; connect batteries to bare wire only for a few seconds; use hot tap water, never boiling water; do drops outdoors or over a tray; give spinning and running tasks clear space.

---

# Decisions for you

1. **The order**, in particular putting electricity and magnetism last (Chapters 11 and 12). The alternative is to move them right after energy (Chapter 4), which would reach Semiconductors and RF material sooner but without the field, wave and rotation ideas the current order builds on.
2. **Size: 148 lessons, about 10 hours.** Course note 5 suggests Physics may be split later. A natural split is "Physics 1: Mechanics" (Chapters 1 to 7, 86 lessons) and "Physics 2: Heat, Waves and Fields" (Chapters 8 to 12, 62 lessons). If it should simply be shorter, Chapters 7, 8 and 10 are the least needed by later subjects and could be trimmed or marked optional.
3. **The new "arrow builder" interaction.** It is used in about 15 lessons and is the main new piece of app work Physics needs, along with a small 2D motion simulator (carts, balls, springs, pendulums) to sit alongside the circuit solver. Without it, free-body diagrams would fall back to multiple choice, which teaches them much less well.
4. **Overlap with Electronics.** Chapters 11 and 12 introduce charge, voltage and current from scratch with a field view and point to Electronics for circuits. The alternative is to make Electronics Chapter 1 a "helpful" prerequisite for those two chapters and cut about four lessons.
5. **Phone sensors as instruments.** Several bench tasks use the phone's built-in apps. The app itself could also read the phone's motion sensor and microphone directly (for example to measure g or a sound's frequency inside a lesson). That would need a permission prompt on the iPhone and some extra building work; the plan assumes it is not needed.
6. **Trigonometry.** Sine and cosine are taught as "share-out buttons" in one lesson (1.4.4) and used in about eight others. The alternative is to avoid them entirely and use only scale drawings and right-angle cases, which loses ramps at arbitrary angles and projectile ranges.
