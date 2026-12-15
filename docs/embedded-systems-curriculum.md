# Embedded Systems Curriculum

The complete lesson plan for **Embedded Systems**, built around the **ESP32** microcontroller: 12 chapters, 32 sections, 129 lessons. Each lesson teaches one idea in about 3 to 5 minutes, so the whole subject is roughly 8 to 9 hours of lessons plus review. It teaches programming from zero as it goes, always tied to something physical happening: an LED, a button, a sensor. It ends where Electronics ended, with the battery night-light from lesson 10.1.5, rebuilt as a **smart night-light**: the light sensor read by the ESP32, the LED dimmed smoothly, a timer, and a small web page so your phone can see the light level and change the threshold.

**Assumed starting point:** all of Electronics. Chapters 1 to 7 are used constantly (Ohm's law, dividers, LED resistors, power, transistors, pull-up resistors); Chapters 9 and 10 return for sensors, the comparator and the capstone. **No programming at all.** Every piece of code is introduced as if you have never seen code, because you haven't. The lessons run on the phone; the optional real-world tasks need a Mac with a USB port.

**Where you end up:** able to wire sensors, buttons, LEDs and small loads to an ESP32 without damaging it; write, upload and fix short Arduino-style C++ programs that read inputs, make decisions, keep time without freezing, and talk to sensors and displays; serve a small web page to your phone over Wi-Fi; estimate battery life; and find out, by method, why a project isn't working.

---

## Why this order

| Choice | Reason |
|---|---|
| **The board and the 3.3 V rule before any code** (Chapter 1) | The most expensive beginner mistake isn't a bug, it's wiring a 6 V or 9 V circuit from Electronics straight to a pin. The warning comes first and returns in every chapter that touches wiring. |
| **The tools as small, separate steps** (Chapter 2) | Installing software, choosing a port and uploading are where real beginners get stuck before writing a line. Each step gets its own lesson, and the first program (a blinking LED) is the reward. |
| **Code in three short doses, each tied to hardware** (Chapters 3, 6 and 10) | Programming is taught only when a physical job needs it: variables to change a blink speed, if/else to react to a button, functions and arrays to run a row of LEDs, states to organize the night-light. Never a long block of code with nothing to see. |
| **Digital pins before time, time before analog** (Chapters 4, 5, 7) | A button and an LED are the simplest input and output. Then "why did my button stop working?" motivates millis(), which every later chapter needs. Analog reading comes after, once the program can sample without freezing. |
| **PWM and loads together** (Chapter 8) | Dimming an LED and running a motor are the same trick at different sizes. The transistor lessons from Electronics come back exactly when the pin's limits bite. |
| **Buses before Wi-Fi** (Chapters 9 and 11) | Addresses, agreed speeds and "one bit at a time" are easier to learn on two wires and a sensor than on a home network. Wi-Fi then reuses those ideas. |
| **Debugging before Wi-Fi** (Section 10.3) | Network projects fail in more ways. The debugging method is in place before it's needed most. |
| **Power and sleep just before the capstone** (Chapter 12) | Battery life is the last trade-off the night-light needs, and it only makes sense once Wi-Fi's appetite for current is known. |

---

## Chapter overview

| # | Chapter | Sections | Lessons | About |
|---|---|---|---|---|
| 1 | Meet the Microcontroller | 2 | 8 | What a microcontroller is, the ESP32 board, powering it, the 3.3 V rule |
| 2 | Tools and Your First Program | 2 | 8 | Arduino IDE on the Mac, cables and ports, uploading, setup and loop, Blink, the Serial Monitor |
| 3 | Code From Zero | 3 | 14 | Variables and types, if/else, comparisons, loops, reading errors, tracing |
| 4 | Digital Outputs and Inputs | 3 | 12 | HIGH and LOW, LEDs on pins, pin current limits, buttons, pull-ups, pins to avoid |
| 5 | Keeping Time | 3 | 9 | delay versus millis(), doing two things at once, edges, debouncing |
| 6 | Organizing Your Code | 2 | 9 | Functions, parameters, return values, arrays, libraries, text |
| 7 | Analog In: Measuring the World | 3 | 11 | The ADC, its quirks, ADC1 and ADC2, averaging, sensor dividers, the comparator as an if |
| 8 | PWM and Driving Real Loads | 3 | 12 | Duty cycle, dimming, transistors and MOSFETs at 3.3 V, motors, flyback diodes, relays |
| 9 | Talking to Chips: Sensors and Buses | 3 | 11 | UART, I²C, an I²C sensor and an OLED display, a little SPI |
| 10 | Bigger Programs: States, Interrupts and Debugging | 3 | 11 | State machines, interrupts in brief, a debugging method |
| 11 | Wi-Fi and Bluetooth | 3 | 12 | Joining a network, a web page served to your phone, the time from the internet, saving settings, BLE in brief |
| 12 | Batteries, Sleep and the Smart Night-Light | 2 | 12 | Current budgets, brownouts, deep sleep, battery life; the capstone |

Each chapter ends with a **checkpoint** (a mixed set of 10 to 15 questions from the whole chapter) and a list of **optional bench tasks**.

---

## The analogy toolkit

The Electronics water loop and height pictures still apply to the wiring and are recalled where useful. Five new pictures carry most of this subject. Every lesson that uses one maps it explicitly and gives its "where this breaks" note.

| Analogy | Mapping | Best for | Where it breaks |
|---|---|---|---|
| **A recipe card and a very literal cook** | The program = a recipe card. The microcontroller = a cook who follows it one line at a time, top to bottom, with no judgment. setup() = the "before you start" steps, done once. loop() = the steps the cook repeats until the kitchen closes. Compiling = translating the card into the cook's own language. Uploading = handing over the card. | Statements in order, setup and loop, why a typo stops everything, why the card stays in the kitchen after you leave (flash memory) | A real cook would spot a silly instruction ("add 400 cups of salt") and query it. The chip does exactly what's written, even nonsense, and very fast: millions of steps a second. |
| **Labeled storage boxes** | A variable = a box with a name on the label. Its type = what kind of thing the box is built to hold (whole numbers, decimals, yes/no). Assigning = putting a new value in, which throws the old one out. | Variables, types, assignment, scope (boxes kept in one room versus the hallway everyone shares) | Copying a value from one box to another doesn't empty the first box; both now hold the same value. And a box always holds something, even before you put anything in it, unless the language clears it for you. |
| **Glancing at the kitchen clock** | delay() = standing and staring at the oven until the time is up, ignoring the doorbell and the phone. millis() = a wall clock that keeps running; you glance at it between other jobs and act when enough time has passed. | Blocking versus non-blocking code, timers, doing several things at once, debouncing | A real cook can be interrupted mid-stare. delay() really does stop the main program dead (although the chip's own background work, such as Wi-Fi, carries on). |
| **A light switch flicked very fast** | PWM = flicking a lamp on and off faster than the eye can follow. Duty cycle = the share of each moment the switch spends on. The eye, a motor's weight, or a capacitor averages the flicker into "half bright", "half speed". | PWM, dimming, motor speed, average power | Some things don't average: a camera can catch the flicker, a relay clicks on and off, and the pin is still only ever fully on (3.3 V) or fully off (0 V), never in between. |
| **A mail room with addresses** | A bus = a shared mail chute. Each device has an address; the controller writes the address on every message, and only that device answers. The agreed speed = how fast everyone reads the mail. | I²C addresses, UART speeds, IP addresses on Wi-Fi, why two devices with the same address clash | Mail can wait in a pigeonhole; most bus messages can't. If a device isn't listening at that exact moment, the message is simply missed, and the controller must ask again. |

---

## How to read a lesson entry

- **Goal:** what you can do after the lesson, in one sentence.
- **Key concept:** the idea and any terms, numbers, code or formulas introduced.
- **Analogy:** the everyday picture the lesson uses.
- **Interaction:** the main activity. Types are defined in [product-plan.md](product-plan.md), section 2. Three additions for this subject are described below and flagged **(new)** where used.
- **Misconception:** the common wrong belief the lesson is built to correct.

"Recalls 6.2.3" means the lesson leans on that Electronics lesson and opens with a one-screen refresher rather than re-teaching it. A bare number in brackets, such as "(4.2.3)", is a lesson in this Embedded Systems course.

Code in this plan is written in the Arduino style of C++, using the ESP32 board package from Espressif, version 3 or later. Where an older version names something differently, the lesson says so in its "Go deeper" level.

---

## New interaction types proposed

The Electronics interaction types still apply: predict-then-observe, simulation with sliders, multiple choice, numeric entry, ordering, spot the fault, match pairs, categorize, the schematic and breadboard builders, the virtual multimeter, graph reading and estimate. **Ordering** is used for putting lines of code in order, and **graph reading** is extended with **timing diagrams** (a pin's HIGH and LOW drawn against time, with a draggable time cursor); that is an extension of an existing type, not a new one. The **schematic builder** is likewise adapted to draw state diagrams (bubbles and labeled arrows) in Chapter 10 and the capstone.

Three additions are needed. All three are flagged for your approval in "Decisions for you". None of them asks you to type code on the phone.

**1. ESP32 simulator (new).** A drawn ESP32 board the app animates itself, with parts attached to its pins: LEDs, push-buttons, a potentiometer, a light sensor with a brightness slider, a small motor behind a transistor, an I²C temperature sensor and a small OLED screen. Below the board is a **Serial Monitor** panel showing what the program prints, and, in the Wi-Fi chapter, a drawn **phone** showing the page the board serves. It runs short programs (up to about 40 lines) written in a small, honest subset of Arduino C++. It has four modes, and each lesson unlocks only the ones it needs:

| Mode | What you do | Graded on |
|---|---|---|
| **Run** | Press Run, Pause or Step. Step highlights the current line and shows every variable's value in a side panel. Tap buttons and drag sliders while it runs. | Questions about what you saw |
| **Tweak** | The code is fixed, but numbers, pin names and words in it are tappable chips (for example `delay(500)` or `HIGH`). Tap one and pick or drag a new value. | Reaching a stated goal ("blink twice as fast", "light only in the dark") |
| **Blocks** | Build a program by dragging whole lines (each a block of real code text, not cartoon puzzle pieces) from a tray into setup() or loop(), with nesting for if and for. Blank spots inside a line are filled with chips. | Behavior, not matching one answer: does the LED do what was asked? |
| **Wire** | Tap a part, then tap the pin it connects to. The pin-safety layer (below) warns about bad choices. | Correct, safe connections |

The simulator models the ESP32 behaviors the lessons teach, including the awkward ones: buttons that bounce, an ADC that flattens near its ends, ADC2 pins that stop working once Wi-Fi starts, boards that refuse to boot with a strapping pin held the wrong way, and the brownout reset when the supply sags. It's a teaching model, not a full emulator: it doesn't compile real C++, and each lesson says where a real board differs. **App-only** bench tasks use it to break things safely (5 V on a pin, an LED with no resistor, a motor straight on a pin), which "damages" the virtual board with an explanation instead of smoke.

**2. Code reader (new).** A read-only view of a short program (3 to 20 lines), with tappable lines. It's the workhorse of the programming lessons and comes in four question formats:

- **Predict the output:** read the program and choose (or order) what the LED does or what the Serial Monitor prints. Then it runs in the simulator for comparison.
- **Spot the bug:** tap the line that's wrong. Each tempting-but-innocent line has its own feedback.
- **Fill the blank:** tap a gap in the code and choose from three to five chips. Each wrong chip maps to a named misconception.
- **Trace:** step through line by line and fill in a small table of variable values.

**3. Pin picker (new).** A drawn pinout of the dev board. A lesson gives a job ("a button", "an analog sensor while Wi-Fi is on", "an LED") and you tap a pin. Bad choices are explained, never just refused: flash pins, strapping pins, input-only pins, the USB serial pins, ADC2 with Wi-Fi, and 5 V and ground mix-ups. The same pinout is the reference card you can open from any lesson.

Until the simulator exists, lessons that need it can fall back to the code reader plus a recorded animation of the result. That's noted as a build-order option, not a plan.

---

## Bench tasks: two ways

Bench tasks are open-ended and always optional: a goal and the tools, with no guided steps.

- **In the app**, in the ESP32 simulator, in free-form mode: all four modes unlocked, a parts tray and the Serial Monitor. The app checks the result.
- **With a real ESP32**, on a breadboard, with the program written and uploaded from the Arduino IDE on the Mac. You report how it went ("done", "skipped", or "didn't work, show me why"). The "show me why" button opens a short checklist built from the chapter's debugging lessons.

Doing a task in the app first and then for real is a good pattern: the app catches mistakes in understanding, the real board catches mistakes in wiring, cables and settings.

Markers:

- Unmarked tasks can be done either way.
- **App only:** deliberately damaging something, or a situation that would cost a real part.
- **Real world only:** installing and uploading, the real Wi-Fi network and phone, real batteries, or anything a drawn board can't fake.

The finished program for every task is available after you try it, so a stuck real-world task never blocks the next lesson.

---

# Chapter 1: Meet the Microcontroller

## Section 1.1: What a microcontroller is

**1.1.1 A tiny computer that does one job**
- **Goal:** Explain what a microcontroller is and how it differs from a laptop or phone.
- **Key concept:** A microcontroller is a whole small computer on one chip: a processor, memory to store a program, memory to work in, and pins that connect to the outside world. It runs one program, starts in a fraction of a second, has no screen or keyboard of its own, and costs a few dollars. Washing machines, microwaves, TV remotes and thermostats each have one.
- **Analogy:** A laptop is a whole office, with staff who can take on any job you give them. A microcontroller is one dedicated worker at one machine, doing the same job all day.
- **Interaction:** Categorize everyday objects (has a microcontroller inside, has a full computer, has neither), then multiple choice.
- **Misconception:** "A microcontroller is a weaker version of a laptop processor and needs a computer attached to do anything."

**1.1.2 Inputs, decisions, outputs**
- **Goal:** Split any embedded device into what it senses, what it decides and what it does.
- **Key concept:** Inputs (buttons, sensors), the decision (the program), outputs (LEDs, motors, screens), plus power. These are the same blocks as lesson 10.1.2's schematic reading; the difference is that the decision block is now a program you can change without rewiring. Recalls 10.1.2.
- **Analogy:** A thermostat at home: it feels the room (input), compares with the setting (decision), and switches the heater (output).
- **Interaction:** Drag labels onto drawings of three gadgets (input, decision, output, power), then match the Electronics night-light's parts to the same blocks.
- **Misconception:** "The microcontroller does the sensing and the switching itself." (It reads and decides; sensors sense and transistors switch.)

**1.1.3 The program stays when the cable comes out**
- **Goal:** Explain where a microcontroller keeps its program and why it runs on its own.
- **Key concept:** The program is stored in flash memory, which keeps its contents with the power off, like a USB stick. At power-up the chip starts the program from the beginning. The computer is only needed to change the program.
- **Analogy:** The recipe card handed to the cook: once it's in the kitchen, you can go home and the cooking still happens.
- **Interaction:** Predict-then-observe: a drawn board blinks while plugged into a laptop; predict what happens when the laptop is unplugged and a battery is connected instead.
- **Misconception:** "The computer must stay connected; it runs the program and the board just follows."

**1.1.4 Meet the ESP32**
- **Goal:** Say what makes the ESP32 a good first microcontroller and how its family members differ.
- **Key concept:** The ESP32, made by Espressif: two processor cores at up to 240 MHz, built-in Wi-Fi and Bluetooth, many pins, low cost. This course uses the **original ESP32** on a common dev board. Variants exist (ESP32-S3, ESP32-C3, ESP32-C6 and others) with different pin numbers, pin limits and features; their own pinouts, not this course's, apply to them.
- **Analogy:** A car model with several trims: same family name, but the buttons and the engine are not in the same places on every trim.
- **Interaction:** Match pairs (feature, what it lets you build), then multiple choice: "your friend's board says ESP32-C3. Can you use this course's pin numbers on it?"
- **Misconception:** "Every board with ESP32 in the name has the same pins."

## Section 1.2: The board tour

**1.2.1 A walk around the dev board**
- **Goal:** Name the main parts of an ESP32 dev board and say what each one does.
- **Key concept:** The chip, a module (the metal can with the chip and its memory inside, plus a printed antenna that must not be covered), a USB connector, a USB-to-serial chip that lets the Mac talk to the ESP32, a 3.3 V regulator, two buttons (EN, which restarts the board, and BOOT), a power LED, and two rows of pins. Some boards add an LED you can control; many, including the original DevKitC design, have only the power LED.
- **Analogy:** A games console: the processor is buried inside; the box around it adds the power supply, the sockets and the buttons that make it usable.
- **Interaction:** Tap each feature on a drawn board to name it, then match pairs (feature, job).
- **Misconception:** "The dev board is the microcontroller." (The microcontroller is one chip under the metal can; the rest of the board helps you use it.)

**1.2.2 Pin names and pin numbers**
- **Goal:** Find a pin by its GPIO number and not by its position on the board.
- **Key concept:** GPIO means general-purpose input/output. Code refers to pins by GPIO number (GPIO 25 is "25" in code). The printed labels vary between board makers (for example "D25", "IO25" or "25"), and the numbers are not in order along the edge. Power and ground pins have names (3V3, GND, 5V or VIN), not GPIO numbers.
- **Analogy:** Apartment numbers: flat 25 might sit beside flat 33 and above flat 26. The number is an address, not a count from the door.
- **Interaction:** Pin picker **(new)**: find a list of GPIO numbers on a drawn board, then spot the fault in a wiring photo where "pin 2" was taken to mean "the second pin from the corner".
- **Misconception:** "Pin 2 is the second pin along the edge."

**1.2.3 Powering the board**
- **Goal:** Power the board safely and say where its 3.3 V comes from.
- **Key concept:** The usual way: a USB cable from the Mac or a USB charger, giving 5 V. A regulator on the board turns 5 V into the 3.3 V the chip needs. Recalls 8.3.5. The **5V** (sometimes labeled **VIN**) pin connects to the regulator's input: you can feed it about 5 V instead of USB, or take a little 5 V from it when USB powers the board. The **3V3** pin is the regulator's output: it can power small sensors, but its spare current is limited (a few hundred milliamps at most, less with Wi-Fi on). Use one power source at a time unless you know your board's design. Never feed anything into the 3V3 pin while USB is connected.
- **Analogy:** A house's water supply: mains pressure comes in (5 V), a pressure-reducing valve brings it down for the delicate fittings (3.3 V), and you can borrow a little from either side, but not run a fire hose from the low-pressure side.
- **Interaction:** Trace the path from the USB socket to the chip on a drawn board, then categorize power setups (fine, take care, never), including "USB plugged in and a 9 V battery on the 5V pin".
- **Misconception:** "The 5V pin and the 3V3 pin are both outputs, so I can connect any battery to either one."

**1.2.4 The 3.3 V world**
- **Goal:** State the ESP32's logic voltage and the three wiring rules that protect it.
- **Key concept:** The ESP32's pins work at 3.3 V: HIGH is about 3.3 V, LOW is about 0 V. **The pins are not 5 V tolerant**: more than about 3.6 V on a pin can damage it. Three rules: (1) never connect a 5 V, 6 V or 9 V circuit straight to a pin, including the Electronics circuits you built; (2) every pin's voltage is measured from the board's GND, so anything connected must share that ground; (3) when in doubt, measure first with the multimeter. Recalls 9.1.1 and 2.2.4.
- **Analogy:** A shower mixer rated for warm water: connect it straight to the boiler's hottest pipe and the seals fail, even though "it's only water".
- **Interaction:** Categorize connections (safe for a pin, needs a fix, never), then predict-then-observe in the ESP32 simulator **(new)**, Wire mode: the night-light's 6 V comparator output connected straight to a pin "damages" the virtual pin.
- **Misconception:** "5 V on a pin is fine; it's only a little more than 3.3 V."

**Chapter 1 checkpoint:** 12 questions mixing the microcontroller-versus-computer idea, the board's parts, pin numbering, the power pins and the 3.3 V rules.

**Chapter 1 bench tasks (optional):**
- Using the pin picker, find GPIO 2, 4, 21, 22, 25, 34, GND, 3V3 and 5V on the drawn board. (In the app.)
- Find the same pins on your real board, and its EN and BOOT buttons. Check whether it has a controllable LED and on which pin. Look up whether it's the original ESP32 or a variant. **Real world only.**
- With the board on USB, measure 3V3 to GND and 5V to GND with the multimeter. Compare with the labels. **Real world only.**

---

# Chapter 2: Tools and Your First Program

## Section 2.1: Setting up on the Mac

**2.1.1 From words to a working board**
- **Goal:** Describe the four steps between writing a program and seeing it run.
- **Key concept:** Write (the program, called a **sketch** in the Arduino world), **compile** (a program called a compiler checks the sketch and translates it into the chip's own machine code), **upload** (send it down the USB cable into flash), **run** (the board restarts and starts the program). Errors can appear at the compile step (the words are wrong) or at the run step (the words are fine but do the wrong thing).
- **Analogy:** The recipe card again: you write it in English, a translator rewrites it in the cook's language, a courier delivers it, the cook starts cooking.
- **Interaction:** Ordering (the four steps), then categorize problems by the step they happen at ("misspelled word", "cable unplugged", "LED blinks too slowly").
- **Misconception:** "The board reads the text I wrote, line by line, as it runs." (It runs the translated version; the text stays on the Mac.)

**2.1.2 Installing the Arduino IDE and the ESP32 package**
- **Goal:** Know what needs installing on the Mac, and why there are two pieces.
- **Key concept:** The Arduino IDE (a free app for writing, compiling and uploading) knows about many boards but not all. The ESP32 support comes as a separate **board package** from Espressif, added through the IDE's Boards Manager. The IDE is the workshop; the board package is the set of tools for this particular kind of board.
- **Analogy:** A word processor plus a language pack: the program is the same, but it needs the pack before it can spell-check in a new language.
- **Interaction:** Ordering (installation steps, shown as drawn screens of the IDE), then multiple choice: "the board list has no ESP32 in it. What's missing?"
- **Misconception:** "The Arduino IDE only works with boards called Arduino."

**2.1.3 The cable that carries data**
- **Goal:** Make the Mac see the board, and fix the usual reasons it doesn't.
- **Key concept:** Many USB cables are **charge-only**: they have power wires but no data wires. The board's light comes on, but the Mac never sees it. A working connection shows up as a **port** (on a Mac, a name such as `/dev/cu.usbserial-…` or `/dev/cu.SLAB_USBtoUART`). Order of suspects: the cable, then the USB hub or adapter, then the driver for the board's USB-to-serial chip (recent versions of macOS include drivers for the common chips).
- **Analogy:** A phone line with the microphone wire cut: the phone lights up when it rings, but nobody can hear you.
- **Interaction:** Spot the fault from three symptoms ("power LED on, no port in the list"), then ordering (what to check first).
- **Misconception:** "If the power light is on, the cable is fine."

**2.1.4 Board, port, upload**
- **Goal:** Choose the right board and port, upload, and read what the IDE reports.
- **Key concept:** Choose a matching board in the IDE (for a DevKitC-style board, "ESP32 Dev Module") and the port from 2.1.3. Press Upload. The messages go: compiling, "Connecting…", writing at a percentage, then a restart. If it stops at "Connecting…", some boards need the BOOT button held down until writing starts (this puts the chip in its download mode).
- **Analogy:** Posting a parcel: the right address (port), the right kind of parcel for that carrier (board), and sometimes someone has to be home to sign (BOOT).
- **Interaction:** Ordering (the upload messages), then match pairs (message, what it means, what to do).
- **Misconception:** "A red message in the IDE always means my program is wrong." (Many upload errors are about the cable, the port or the BOOT button.)

## Section 2.2: The first program

**2.2.1 setup() and loop()**
- **Goal:** Explain which part of a sketch runs once and which part runs forever.
- **Key concept:** Every Arduino sketch has two required parts. Code between `setup() {` and its closing `}` runs once at power-up or restart. Code inside `loop() {` … `}` then runs, and when it reaches the end it starts again at the top of loop, forever. The curly braces mark where each part begins and ends.
- **Analogy:** The recipe card: "before you start" steps (preheat the oven) done once, then the repeated steps (stir, taste, adjust) done until the kitchen closes.
- **Interaction:** Code reader **(new)**, predict the output: a sketch prints "hello" in setup and "tick" in loop. Predict what the Serial Monitor shows after a few seconds, then watch it in the ESP32 simulator **(new)**, Run mode.
- **Misconception:** "The code runs once, from top to bottom, and then stops."

**2.2.2 Statements, semicolons and order**
- **Goal:** Read a short block of code as a list of instructions done in order.
- **Key concept:** A **statement** is one instruction. Statements end with a semicolon, like sentences end with a full stop. They run strictly in order, one after another. **Comments** (text after `//`) are notes for humans that the compiler ignores; they explain *why*.
- **Analogy:** Steps on a recipe card done in order: "crack the egg, then whisk" is not the same as "whisk, then crack the egg".
- **Interaction:** Ordering (put the lines of a short sketch in order so the LED turns on and then the message prints), then code reader **(new)**, spot the bug: a missing semicolon.
- **Misconception:** "The board does all the lines at the same time" or "the order doesn't matter as long as every line is there".

**2.2.3 Blink: your first program**
- **Goal:** Make an LED blink, and say what each of the three commands does.
- **Key concept:** `pinMode(25, OUTPUT);` in setup tells pin 25 it will drive things. `digitalWrite(25, HIGH);` sets it to 3.3 V; `LOW` sets it to 0 V. `delay(500);` waits 500 milliseconds. Four lines in loop make one blink. The LED needs its resistor, as always (more in 4.1.2). Recalls 6.2.2.
- **Analogy:** Flicking a light switch on, counting to five, flicking it off, counting to five, and repeating.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: assemble Blink from four blocks, then Tweak mode: change it to a fast blink, then to "long on, short off".
- **Misconception:** "digitalWrite(25, HIGH) turns the LED on for a moment and then it goes off by itself."

**2.2.4 The Serial Monitor: the board talks back**
- **Goal:** Print messages and numbers from the board to the Mac, and fix garbled text.
- **Key concept:** `Serial.begin(115200);` in setup opens a text connection over the USB cable at 115,200 bits per second (the **baud rate**). `Serial.println("text");` sends a line. The Serial Monitor window in the IDE shows it, but only if it's set to the same baud rate; a mismatch shows nonsense characters. This is the board's only voice; you'll use it for every program after this.
- **Analogy:** Two people talking through a pipe: if one speaks at double speed, the other hears only gabble.
- **Interaction:** ESP32 simulator **(new)**, Run mode with the Serial Monitor; then spot the fault: garbled text, with the baud rate menu showing 9600.
- **Misconception:** "Garbage characters mean the board is broken."

**Chapter 2 checkpoint:** 12 questions on the write-compile-upload-run steps, cables and ports, setup versus loop, statement order and the Serial Monitor.

**Chapter 2 bench tasks (optional):**
- Install the Arduino IDE and the ESP32 board package on the Mac. **Real world only.**
- Connect the board, find its port, and upload an empty sketch (just setup and loop). If a charge-only cable turns up, label it. **Real world only.**
- Blink an LED on GPIO 25 through a 330 Ω resistor. (If your board has a built-in LED on GPIO 2, blink that too.)
- Print "hello" once and then a counting message every second to the Serial Monitor.
- Unplug the board from the Mac, power it from a USB phone charger, and watch it keep blinking. **Real world only.**

---

# Chapter 3: Code From Zero

## Section 3.1: Variables

**3.1.1 Variables: named boxes**
- **Goal:** Store a number in a named variable and use the name instead of the number.
- **Key concept:** `int waitTime = 500;` makes a box called `waitTime` holding 500. Writing `delay(waitTime);` uses whatever is in the box. Change the value in one place and every line that uses the box follows. Names have no spaces, can't start with a digit, and are case-sensitive: `waitTime` and `waittime` are two different boxes.
- **Analogy:** Labeled storage boxes: the label stays the same while the contents change.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: change the blink speed by editing one variable instead of two delay numbers, then code reader **(new)**, spot the bug: `WaitTime` used where `waitTime` was made.
- **Misconception:** "The variable's name tells the board what it's for." (`waitTime` could hold anything; the name is for humans.)

**3.1.2 Types: what kind of thing is in the box**
- **Goal:** Pick a sensible type for a value: whole number, decimal or true/false.
- **Key concept:** `int` holds whole numbers (on the ESP32, from about minus 2.1 billion to plus 2.1 billion). `float` holds decimals, to about 7 significant digits. `bool` holds `true` or `false`. Whole-number division drops the remainder: `7 / 2` is 3. Write `7.0 / 2` to get 3.5.
- **Analogy:** Egg cartons and measuring jugs: a carton holds whole eggs only; a jug holds any amount.
- **Interaction:** Categorize values (int, float, bool: "number of button presses", "temperature", "is it dark?"), then code reader **(new)**, predict the output of `7 / 2` and `7.0 / 2`.
- **Misconception:** "The computer always does exact maths, so 7 / 2 gives 3.5."

**3.1.3 Changing a value: = means "put into"**
- **Goal:** Read `count = count + 1;` correctly and use it to count.
- **Key concept:** A single `=` is **assignment**: work out the right-hand side, then put the result in the box on the left. `count = count + 1;` means "take what's in count, add 1, put it back". Shorthand: `count++;`. Arithmetic: `+ - * /` and `%` (the remainder).
- **Analogy:** Taking a jar of coins down, adding one, and putting it back on the shelf.
- **Interaction:** Code reader **(new)**, trace: step through a loop that counts blinks and fill in the value of `count` after each pass. Then the simulator prints it.
- **Misconception:** "= means 'is equal to', like in maths, so count = count + 1 is impossible."

**3.1.4 Constants and good names**
- **Goal:** Name pins and settings so a program reads like a description of the circuit.
- **Key concept:** `const int LED_PIN = 25;` makes a value that can't change by accident; the compiler refuses if you try. Good names say what a thing *is* (`LED_PIN`, `darkThreshold`), not what it was at first (`pin25`, `x`). Moving the LED to another pin then means changing one line.
- **Analogy:** Writing "spice drawer" on a drawer instead of "drawer 3": when you rearrange the kitchen, the label still makes sense.
- **Interaction:** Code reader **(new)**, fill the blank: choose the clearest names for a sketch, then ESP32 simulator **(new)**, Wire mode: move the LED to another pin and change one constant to match.
- **Misconception:** "Constants and names are decoration; short names make code faster." (The compiled program is identical either way.)

**3.1.5 Where a variable lives**
- **Goal:** Predict whether a variable keeps its value between passes of loop.
- **Key concept:** **Scope.** A variable made inside loop is created fresh, with its starting value, every pass, and thrown away at the closing brace. A variable made outside any function, near the top (a **global**), lives for as long as the program runs and keeps its value. Counting presses needs a global (or `static`, mentioned in "Go deeper").
- **Analogy:** A note on a whiteboard in a meeting room that's wiped after every meeting, versus a note on the noticeboard in the corridor that stays up.
- **Interaction:** Code reader **(new)**, predict the output: two versions of a counter, one inside loop (prints 1, 1, 1…) and one global (prints 1, 2, 3…); then run both in the simulator.
- **Misconception:** "A variable remembers its value no matter where I made it."

## Section 3.2: Decisions

**3.2.1 if: doing something only sometimes**
- **Goal:** Make code run only when a condition is true.
- **Key concept:** `if (condition) { … }`: the lines inside the braces run only when the condition is true; otherwise they're skipped and the program carries on after the closing brace. The condition goes in round brackets.
- **Analogy:** "If it's raining, take an umbrella." On a dry day you skip that step and still leave the house.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: light the LED only when `count` passes 10, then Tweak mode: change the number.
- **Misconception:** "If the condition is false, the program stops."

**3.2.2 Comparisons: == is not =**
- **Goal:** Write a comparison correctly, and recognize the classic = bug.
- **Key concept:** Comparisons give true or false: `==` (equal), `!=` (not equal), `<`, `>`, `<=`, `>=`. A single `=` inside an if *assigns* instead of compares, and the condition is then usually treated as true. The compiler may only warn about it, not stop.
- **Analogy:** Asking "is the jar full?" versus filling the jar. One question looks, the other changes things.
- **Interaction:** Code reader **(new)**, spot the bug: `if (count = 5)` makes the LED light every time; tap the line, choose the fix. Then categorize ten snippets (asks, assigns).
- **Misconception:** "= and == are the same; the double one is just a stricter version."

**3.2.3 else and else if**
- **Goal:** Choose between two or more actions.
- **Key concept:** `else { … }` runs when the if's condition is false: exactly one of the two branches runs. `else if` chains more questions; the first true one wins and the rest are skipped, so order matters.
- **Analogy:** A sorting machine for parcels: small goes left, medium goes middle, everything else goes right. A parcel is checked against each chute in turn and drops through the first one that fits.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: a "too cold, OK, too hot" indicator with three LEDs and a slider for the number; then code reader **(new)**, predict the output of a chain with the checks in the wrong order.
- **Misconception:** "Every else-if that is true runs."

**3.2.4 And, or, not**
- **Goal:** Combine conditions.
- **Key concept:** `&&` (and: both must be true), `||` (or: at least one), `!` (not: flips true and false). Brackets make long conditions clear.
- **Analogy:** A door that opens with a key *and* a code, versus one that opens with a key *or* a code.
- **Interaction:** Code reader **(new)**, fill the blank: "light only if it's dark *and* the switch is on", then a truth table filled in by tapping.
- **Misconception:** "'Or' means one or the other but not both." (In code, || is true when both are true, too.)

## Section 3.3: Repeating, and reading errors

**3.3.1 for loops: do it this many times**
- **Goal:** Repeat a block a set number of times.
- **Key concept:** `for (int i = 0; i < 3; i++) { … }`: start i at 0, keep going while i is under 3, add 1 after each pass. That runs 3 times, with i = 0, 1, 2. Counting from 0 is normal in C++.
- **Analogy:** Doing three laps of a track and touching a marker post as you pass it each time.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: change the loop so the LED blinks 3 times, pauses, then 5 times; code reader **(new)**, trace: fill in i on each pass.
- **Misconception:** "for (int i = 0; i < 3; i++) runs 4 times, because it counts 0, 1, 2 and 3."

**3.3.2 while, and the loop you're already in**
- **Goal:** Use a while loop, and avoid one that never ends.
- **Key concept:** `while (condition) { … }` repeats as long as the condition is true. If nothing inside ever makes it false, it runs forever and nothing after it happens. loop() is already a forever loop, so most sketches need fewer extra loops than beginners expect.
- **Analogy:** "Keep stirring while the sauce is lumpy": fine, unless you forget to look at the sauce.
- **Interaction:** Code reader **(new)**, spot the bug: a while loop waiting for a button that the code never re-reads, so it never ends. The simulator shows the frozen board.
- **Misconception:** "A while loop checks its condition in the background while the rest of the program carries on."

**3.3.3 Reading compiler errors**
- **Goal:** Find and fix a compile error from the message the IDE gives.
- **Key concept:** The compiler names a line number and a complaint. Read the **first** error first: one missing semicolon or brace can cause a cascade of later ones. The real mistake is often on the line *before* the one named. Common ones: a missing `;`, a missing `}`, a misspelled name ("was not declared in this scope"), a capital letter wrong.
- **Analogy:** A spelling checker that only notices a sentence is broken when it reaches the next word that makes no sense.
- **Interaction:** Match pairs (error message, the actual mistake), then code reader **(new)**, spot the bug with the IDE's message shown above the code.
- **Misconception:** "Twenty errors means twenty mistakes" and "the error is always on the line it names."

**3.3.4 Bugs that compile**
- **Goal:** Track down a program that runs but does the wrong thing.
- **Key concept:** A **logic bug** passes the compiler because the words are valid; they just say the wrong thing. Method: predict what each line should do, then add `Serial.println` lines to see what the program actually thinks (the values of variables, which branch ran), and look for the first place they differ.
- **Analogy:** A recipe that tells you to add salt instead of sugar. It's a perfectly good sentence and a terrible cake.
- **Interaction:** ESP32 simulator **(new)**, Run mode with Step: a counter that should light the LED at 10 never does; add print blocks to find the reset-every-pass bug from 3.1.5.
- **Misconception:** "If it compiles, it's correct."

**3.3.5 Thinking like the cook**
- **Goal:** Read a short program by acting it out, line by line, the way the chip will.
- **Key concept:** Tracing by hand: keep a small table of every variable, go line by line, update the table, never skip ahead to what the program "obviously" means. This is the most useful programming skill in the course.
- **Analogy:** The very literal cook again: follow the card exactly, even when you think you know what the author meant.
- **Interaction:** Code reader **(new)**, trace: a 10-line program with an if inside a for loop; fill in the table, then predict the Serial Monitor output, then run it.
- **Misconception:** "Programmers read code like a story, all at once."

**Chapter 3 checkpoint:** 15 questions on variables and types, assignment, scope, if/else chains, comparisons, loops and error messages, with code reader questions throughout.

**Chapter 3 bench tasks (optional):**
- Blink an LED a number of times set by a variable, then pause for two seconds, then repeat.
- Count loop passes and print a message every tenth pass, using `%`.
- Write a sketch with three deliberate compile errors, then fix them by reading the messages in order. **Real world only.**
- Make an LED blink faster and faster until it reaches a limit, then start again slowly.

---

# Chapter 4: Digital Outputs and Inputs

## Section 4.1: Outputs

**4.1.1 HIGH and LOW are voltages**
- **Goal:** Explain what a pin physically does when it's set HIGH or LOW.
- **Key concept:** An output pin is connected inside the chip either to 3.3 V (HIGH) or to ground (LOW), through two tiny transistor switches. It actively pushes in both states. Measured with a multimeter, HIGH reads about 3.3 V and LOW about 0 V. Recalls 7.1.1 and 1.3.4.
- **Analogy:** A two-way light switch that connects a wire to either the top rail or the bottom rail, never both, never neither.
- **Interaction:** Virtual multimeter on a simulator pin: set it HIGH and LOW with a Tweak chip and read the voltage.
- **Misconception:** "LOW means the pin is switched off and disconnected." (It's connected to ground.)

**4.1.2 An LED on a pin**
- **Goal:** Choose a resistor for an LED driven from a 3.3 V pin.
- **Key concept:** The same calculation as Electronics, with 3.3 V instead of the battery: (3.3 − 2.0) ÷ 330 Ω ≈ 4 mA for a red LED, which is plenty for an indicator. A blue or white LED needs about 3 V, leaving only about 0.3 V for the resistor, so it's dim and varies a lot between LEDs. Recalls 6.2.2 and 6.2.3.
- **Analogy:** The water loop with a lower pump: the same pipes and narrow section give a smaller flow.
- **Interaction:** Numeric entry with units (resistor for a red LED at about 5 mA), then predict-then-observe: a blue LED with the same resistor.
- **Misconception:** "A pin is only 3.3 V, so an LED on it doesn't need a resistor."

**4.1.3 How much a pin can give**
- **Goal:** Say how much current a pin can safely supply, and what to do when a load needs more.
- **Key concept:** Espressif rates an ESP32 pin to supply roughly 20 mA in its default setting (up to about 40 mA at the strongest), and the chip has an overall limit across all pins too. A comfortable design target is about 10 mA or less per pin. A small motor needs hundreds of milliamps, and a relay coil tens of milliamps from a higher voltage. Anything bigger than an indicator LED goes through a transistor (Chapter 8). Recalls 1.2.4 and 4.1.5.
- **Analogy:** A pin is a doorbell wire, not a power cable: it can tell something to happen, not do heavy work itself.
- **Interaction:** Categorize loads (fine on a pin, needs a transistor): an LED at 5 mA, a buzzer at 30 mA, a small motor, a relay, a strip of 30 LEDs. Then an app-only simulation: a motor straight on a pin.
- **Misconception:** "A pin can power a motor if the motor is small."

**4.1.4 Sourcing and sinking**
- **Goal:** Wire an LED either way round and predict which code turns it on.
- **Key concept:** **Sourcing**: pin → resistor → LED → ground; HIGH lights it. **Sinking**: 3.3 V → resistor → LED → pin; LOW lights it. The second is called **active low**, and many boards' built-in LEDs and modules work this way.
- **Analogy:** A seesaw: push one end down and the other goes up. Which end you sit on decides which push lifts you.
- **Interaction:** Schematic builder (wire both versions), then code reader **(new)**, predict the output: the same `digitalWrite(pin, HIGH)` on both circuits.
- **Misconception:** "HIGH always means on."

## Section 4.2: Inputs

**4.2.1 Reading a pin**
- **Goal:** Read a pin as HIGH or LOW and say which voltages count as which.
- **Key concept:** `pinMode(pin, INPUT);` then `digitalRead(pin)` gives HIGH or LOW. Roughly: above about 2.5 V reads HIGH, below about 0.8 V reads LOW. In between is not guaranteed either way. An input pin takes almost no current; it only looks. Recalls 9.1.1.
- **Analogy:** A voltmeter that only has two answers: "high" or "low". Like a voltmeter, it doesn't disturb what it measures.
- **Interaction:** ESP32 simulator **(new)**: drag a voltage slider on a pin and watch what digitalRead prints, including the uncertain middle band.
- **Misconception:** "An input reads exactly 3.3 V as HIGH and everything else as LOW."

**4.2.2 Floating inputs**
- **Goal:** Explain why a pin with nothing connected reads random values.
- **Key concept:** An input pin connected to nothing is **floating**: it takes almost no current, so stray charge from your hand, nearby wires or the last reading can push it either way. A button wired from the pin to ground has the same problem whenever it isn't pressed. Recalls 7.3.4 and 7.2.3.
- **Analogy:** A weathervane on a still day: it points wherever the last breeze left it, and a breath can swing it.
- **Interaction:** Predict-then-observe: the simulator prints an unconnected pin's readings while a drawn hand moves nearby.
- **Misconception:** "An unpressed button reads LOW on its own." (The same wrong belief as lesson 7.3.4, now on a microcontroller.)

**4.2.3 Built-in pull-ups**
- **Goal:** Wire a button with the internal pull-up and read it the right way round.
- **Key concept:** `pinMode(pin, INPUT_PULLUP);` connects a resistor of roughly 45 kΩ inside the chip from the pin to 3.3 V. Wire the button from the pin to GND. Not pressed: reads HIGH. Pressed: reads LOW. (`INPUT_PULLDOWN` also exists on the ESP32.) No external resistor is needed. Exception: GPIO 34 to 39 have no internal pull-ups or pull-downs. Recalls 7.3.4.
- **Analogy:** The door on a return spring from Electronics: the spring now comes built into the frame.
- **Interaction:** ESP32 simulator **(new)**, Wire then Run mode: a button with INPUT and with INPUT_PULLUP, printing readings; then code reader **(new)**, fill the blank: `if (digitalRead(BUTTON_PIN) == ___)` to detect a press.
- **Misconception:** "Pressed means HIGH."

**4.2.4 A button controls an LED**
- **Goal:** Combine an input, a decision and an output in one program.
- **Key concept:** In loop: read the button, use if/else to set the LED. This is the whole inputs, decision, outputs pattern from 1.1.2 in four lines. It runs thousands of times a second, so the LED follows the button with no visible delay.
- **Analogy:** A doorbell: press, and it rings for exactly as long as you hold it.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: build it; then Tweak mode: make the LED light when the button is *not* pressed.
- **Misconception:** "The program waits for the button to be pressed." (It checks again and again, very fast.)

## Section 4.3: Choosing pins safely

**4.3.1 Pins to avoid**
- **Goal:** Pick pins that are safe for a given job on the original ESP32.
- **Key concept:** **GPIO 6 to 11** connect to the board's flash memory: never use them. **Strapping pins** (GPIO 0, 2, 5, 12 and 15) are read at power-up to decide how the chip starts; something pulling them the wrong way can stop the board booting or uploading (GPIO 12 held high at start-up is a common cause). **GPIO 34, 35, 36 and 39** are input only, with no pull resistors. **GPIO 1 and 3** carry the USB serial connection. Good first choices: 4, 13, 16 to 19, 21 to 23, 25 to 27, 32 and 33.
- **Analogy:** A building with some doors marked "staff only" and "fire exit": they're real doors, but using them for everyday traffic causes trouble.
- **Interaction:** Pin picker **(new)**: place an LED, two buttons and a sensor; each bad choice is explained.
- **Misconception:** "Any pin with a number is a general-purpose pin."

**4.3.2 Never 5 V on a pin**
- **Goal:** Connect a 5 V signal safely to a 3.3 V input.
- **Key concept:** A 5 V sensor or module's output can be brought down with a voltage divider (for example 10 kΩ over 20 kΩ gives about 3.3 V from 5 V), or a ready-made **level shifter**. Many modules sold as "3.3 V and 5 V" are safe when powered from 3.3 V, because their outputs then only reach 3.3 V. Recalls 3.1.5.
- **Analogy:** A step stool between two floors that aren't level: it doesn't change where you're going, only how big the step is.
- **Interaction:** Numeric entry (choose divider resistors for 5 V to under 3.3 V), then spot the fault: three wiring photos, one with a 5 V module output straight to a pin.
- **Misconception:** "If the module is powered from 5 V but the ESP32 is 3.3 V, the pin will just read the 5 V as a strong HIGH."

**4.3.3 Fights and shorts**
- **Goal:** Recognize wiring that makes a pin fight its own circuit.
- **Key concept:** An output set HIGH wired straight to ground is a short through the pin's internal switch. Two outputs joined together, one HIGH and one LOW, fight each other. A button from an *output* pin to ground shorts it on every press. Inputs are the safe place for buttons. Recalls 1.5.5.
- **Analogy:** Two people pulling one rope in opposite directions: lots of effort, nothing good happens, and the rope may break.
- **Interaction:** Spot the fault in four wiring drawings, then app-only simulation: an output set HIGH wired to GND, showing the current far over the pin's limit.
- **Misconception:** "The chip protects itself from wiring mistakes."

**4.3.4 A pin plan**
- **Goal:** Write a pin plan before wiring a project.
- **Key concept:** A table of every connection: GPIO number, direction (in or out), what it connects to, pull-up or not, and any warnings. It becomes the `const int` lines at the top of the sketch, so the wiring and the code agree.
- **Analogy:** A seating plan for a dinner party, drawn before anybody sits down.
- **Interaction:** Pin picker **(new)** to fill in a plan for a three-LED, two-button project, then code reader **(new)**, fill the blank: the matching constants.
- **Misconception:** "I'll work out the pins as I wire it."

**Chapter 4 checkpoint:** 14 questions on output voltages, LED resistors at 3.3 V, pin current limits, active low, floating inputs, pull-ups and pin choice.

**Chapter 4 bench tasks (optional):**
- Measure a pin's voltage when HIGH and LOW with the multimeter.
- Wire a button with INPUT_PULLUP and print its state to the Serial Monitor. Then remove the pull-up and watch the floating readings.
- A button that lights one LED while held, and another LED when it is not.
- Read the board's own BOOT button (GPIO 0) as an input once the program is running. (In the app: the drawn BOOT button.)
- Put 5 V on a pin, and drive a motor straight from a pin, to see the explanations. **App only.**

---

# Chapter 5: Keeping Time

## Section 5.1: Waiting

**5.1.1 delay() stops everything**
- **Goal:** Explain what the program can and can't do during a delay.
- **Key concept:** `delay(1000);` makes the program do nothing else for a full second: no reading buttons, no updating LEDs, no printing. This is called **blocking**. A loop with long delays can only react between them.
- **Analogy:** Staring at the oven for ten minutes while the doorbell rings.
- **Interaction:** Predict-then-observe in the ESP32 simulator **(new)**: a sketch that blinks slowly with delay and also lights a second LED when a button is pressed. Tap the button at different moments and see which presses are missed.
- **Misconception:** "delay() is harmless; it only affects the line it's on."

**5.1.2 millis(): a clock that keeps running**
- **Goal:** Read the time since start-up and use it to measure how long something took.
- **Key concept:** `millis()` gives the number of milliseconds since the board started, as an `unsigned long` (a whole number that can't be negative and goes up to about 4.3 billion). Reading it takes almost no time and never stops the program.
- **Analogy:** The kitchen clock on the wall: it runs whether you look at it or not.
- **Interaction:** ESP32 simulator **(new)**, Run mode: print millis() every pass and see how fast loop runs; then estimate how many times loop runs in a second.
- **Misconception:** "millis() is a timer that I have to start and stop."

**5.1.3 "Has enough time passed?"**
- **Goal:** Write the standard non-blocking timer pattern.
- **Key concept:** Keep a global `lastTime`. Each pass: `if (millis() - lastTime >= interval) { lastTime = millis(); … do the job … }`. The program flies through loop, checking the clock each time, and only does the job when it's due. It must be a global (3.1.5).
- **Analogy:** Glancing at the clock between jobs: "has it been ten minutes since I last stirred? No? Then I'll chop onions."
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: rebuild Blink without delay; then code reader **(new)**, spot the bug: `lastTime` made inside loop.
- **Misconception:** "Without delay, the LED will blink as fast as the loop runs."

## Section 5.2: Doing several things at once

**5.2.1 Two LEDs, two speeds**
- **Goal:** Run two independent timed jobs in one loop.
- **Key concept:** Each job gets its own `lastTime` and interval. Neither waits for the other. This is how one program does many things "at once": by taking turns very quickly.
- **Analogy:** A cook with two timers on two pans, glancing at both.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: set one LED to 300 ms and the other to 700 ms, then add a button that responds instantly; compare with a delay version.
- **Misconception:** "To do two things at the same time I need two processors." (The ESP32 has two cores, but the Wi-Fi work uses one; this course's programs use one and take turns.)

**5.2.2 Press to toggle: noticing a change**
- **Goal:** Make one press switch an LED on, and the next switch it off.
- **Key concept:** Reading "is the button down?" fires thousands of times per press. Instead, detect the **edge**: remember the last reading in a global, and act only when it changes from HIGH to LOW. Toggle with `ledOn = !ledOn;`.
- **Analogy:** Counting people entering a room by the door opening, not by checking whether the door is open every second.
- **Interaction:** Code reader **(new)**, predict the output: a toggle that checks the level, not the edge (the LED flickers madly while held); then the simulator.
- **Misconception:** "If I check whether the button is pressed, I'll get one action per press."

**5.2.3 After 49 days: rollover**
- **Goal:** Explain why the subtraction pattern keeps working when millis() wraps round to zero.
- **Key concept:** After about 49.7 days, millis() runs out of numbers and restarts from 0. Because `unsigned long` subtraction wraps the same way, `millis() - lastTime` still gives the right gap. Comparisons such as `if (millis() > nextTime)` break at rollover.
- **Analogy:** A car's trip counter that rolls from 999 back to 000: "how far since the last fill-up" still works if you count forward from the old reading.
- **Interaction:** Code reader **(new)**, trace, with numbers just before and after rollover, then multiple choice: which of two timer styles survives.
- **Misconception:** "A project that runs for months will break when the clock fills up."

## Section 5.3: Bouncy buttons

**5.3.1 Contact bounce**
- **Goal:** Explain why one press can register as several.
- **Key concept:** Inside a button, metal contacts slap together and spring apart several times in the first few milliseconds. The ESP32 is fast enough to see every bounce as a separate press.
- **Analogy:** A ball dropped on a hard floor: one drop, several quick bounces before it settles.
- **Interaction:** Graph reading, extended with a timing diagram: a pin's voltage for one press, zoomed in; count the edges. Then predict-then-observe: a press counter that jumps by 3.
- **Misconception:** "A button press is one clean on-off."

**5.3.2 Debouncing in code**
- **Goal:** Count each press once.
- **Key concept:** After an edge, ignore further changes for a short settling time (about 20 to 50 ms), using the millis() pattern, never delay. Then accept the new state.
- **Analogy:** Waiting for the ball to stop bouncing before you say where it landed.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: set the settling time; too short still double-counts, too long misses fast presses. Find a good range.
- **Misconception:** "Debouncing means adding delay(50) after every read."

**5.3.3 Hardware or software?**
- **Goal:** Compare debouncing with a capacitor against debouncing in code.
- **Key concept:** A resistor and capacitor smooth the bounces before the pin sees them, using the time constant from Electronics. Code costs nothing and is easy to change; hardware also helps with interrupts (Chapter 10) and noisy long wires. Recalls 5.2.3 and 5.1.4.
- **Analogy:** A shock absorber on a car versus driving more carefully: both smooth the ride.
- **Interaction:** Graph reading, extended with a timing diagram: the pin voltage with and without the capacitor; then categorize situations (code is enough, hardware helps).
- **Misconception:** "Debouncing must always be done in hardware, or it's cheating."

**Chapter 5 checkpoint:** 12 questions on blocking, millis(), the timer pattern, edges, rollover and debouncing, including timing diagrams.

**Chapter 5 bench tasks (optional):**
- Blink two LEDs at different speeds while a button lights a third instantly.
- A press counter that prints the count on every press, first without debouncing and then with it. (In the app, the button bounces; real buttons vary.)
- A button that toggles an LED on and off.
- Measure how many times loop runs per second, and how that changes when a delay(1) is added.

---

# Chapter 6: Organizing Your Code

## Section 6.1: Functions

**6.1.1 Functions: giving a job a name**
- **Goal:** Write a function and call it.
- **Key concept:** `void flash() { … }` bundles lines under a name; `flash();` runs them. `void` means it gives nothing back. setup and loop are functions too; the board calls them for you. Functions go outside setup and loop.
- **Analogy:** A recipe card that says "make the sauce (see card 4)": one short line stands for a whole set of steps written elsewhere.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: move three repeated blinking lines into a function and call it three times.
- **Misconception:** "Writing a function runs it." (Only calling it does.)

**6.1.2 Parameters: what the function needs to know**
- **Goal:** Pass values into a function.
- **Key concept:** `void flash(int pin, int times) { … }` takes two values. `flash(25, 3);` fills them in for that call. The same function can now blink any LED any number of times.
- **Analogy:** An order at a café: "coffee" is the job; "large, oat milk" are the details that change each time.
- **Interaction:** Code reader **(new)**, fill the blank: complete calls that blink the red LED twice and the green LED five times; then predict the output when the two numbers are swapped.
- **Misconception:** "The names in the brackets must match the names of the variables I pass in."

**6.1.3 Return values: getting an answer back**
- **Goal:** Write a function that works something out and gives back the answer.
- **Key concept:** `bool isPressed() { return digitalRead(BUTTON_PIN) == LOW; }`. The type before the name says what kind of value comes back; `return` sends it and ends the function. Now `if (isPressed())` reads like a sentence and hides the active-low detail (4.2.3).
- **Analogy:** Asking someone to check the weather: they go, look, and come back with one word.
- **Interaction:** Code reader **(new)**, trace through a function call and return, then spot the bug: a function that forgets to return.
- **Misconception:** "A function's answer is printed automatically" or "return just means stop".

**6.1.4 Small jobs, readable loops**
- **Goal:** Split a long loop into named jobs.
- **Key concept:** A loop that reads `readButtons(); updateLeds(); printStatus();` tells you what the program does at a glance; each function can be tested alone. A rule of thumb: if you can't name it in a few words, it's doing too much.
- **Analogy:** A table of contents: you see the shape of the book before reading any chapter.
- **Interaction:** Ordering (sort 15 lines of a long loop into three named functions), then multiple choice on the best name for each.
- **Misconception:** "Splitting code into functions makes it slower or harder to follow."

## Section 6.2: Lists, libraries and text

**6.2.1 Arrays: a row of numbered boxes**
- **Goal:** Store several pin numbers in one array.
- **Key concept:** `const int LEDS[4] = {16, 17, 18, 19};` makes four boxes under one name. `LEDS[0]` is the first, `LEDS[3]` the last. The number in square brackets is the **index**, counting from 0.
- **Analogy:** A row of mailboxes in an apartment lobby: one wall, one name, a number on each box.
- **Interaction:** Match pairs (index, pin number), then ESP32 simulator **(new)**, Tweak mode: light LEDS[2].
- **Misconception:** "LEDS[4] is the fourth LED."

**6.2.2 Running off the end**
- **Goal:** Explain why reading past the end of an array is a serious bug.
- **Key concept:** An array of 4 has indexes 0 to 3. C++ doesn't stop you using `LEDS[4]`: it reads whatever happens to be in memory next, which is usually nonsense and can crash the board. The fix is to loop with `i < 4`, not `i <= 4`.
- **Analogy:** Reaching for mailbox number 5 in a row of four and putting your hand into the neighbor's letterbox.
- **Interaction:** Code reader **(new)**, spot the bug in three loops, one with `<=`.
- **Misconception:** "The program will tell me if I go past the end."

**6.2.3 Loops over arrays: an LED bar**
- **Goal:** Use a for loop with an array to control several LEDs.
- **Key concept:** `for (int i = 0; i < 4; i++) { pinMode(LEDS[i], OUTPUT); }` sets up every LED in one line. The same pattern makes a chaser or a bar graph that lights the first n LEDs.
- **Analogy:** Walking along the row of mailboxes and putting a flyer in each.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: build a four-LED chaser, then a bar that shows a number from 0 to 4.
- **Misconception:** "Each LED needs its own copy of the code."

**6.2.4 Libraries: borrowing tested code**
- **Goal:** Install and use a library.
- **Key concept:** A **library** is code someone else wrote and shared for a job: driving a display, reading a sensor, running a web server. `#include <Name.h>` at the top brings it in; the IDE's Library Manager installs it. Some come with the ESP32 package already (WiFi, WebServer, Preferences). Check that a library supports the ESP32 and is maintained.
- **Analogy:** Buying a ready-made pastry case instead of making your own: someone else did the tricky part, and you still have to read the instructions on the box.
- **Interaction:** Ordering (find, install, include, use the example), then categorize clues that a library is trustworthy or not.
- **Misconception:** "Using a library is cheating; real programmers write everything."

**6.2.5 Text and labeled output**
- **Goal:** Build readable messages from text and numbers.
- **Key concept:** Text in double quotes is a **string**. `Serial.print("Light: "); Serial.println(level);` prints a label and a value on one line. The `String` type can join text with `+`, which the web page in Chapter 11 will need. Single quotes are for single characters, not text.
- **Analogy:** Filling in a form: a printed label, then the value written beside it.
- **Interaction:** Code reader **(new)**, predict the output of print versus println, then fill the blank to produce "Temp: 21.5 C".
- **Misconception:** "println and print are the same."

**Chapter 6 checkpoint:** 12 questions on defining and calling functions, parameters, return values, arrays and indexes, libraries and printing.

**Chapter 6 bench tasks (optional):**
- A `flash(pin, times)` function used for three LEDs.
- A four-LED chaser using an array and a for loop, timed with millis().
- An `isPressed()` function with debouncing inside it, used to step the chaser one LED per press.
- Install a library from the Library Manager and run one of its examples. **Real world only.**

---

# Chapter 7: Analog In: Measuring the World

## Section 7.1: The ADC

**7.1.1 From voltage to number**
- **Goal:** Explain what an analog-to-digital converter does.
- **Key concept:** A digital pin only answers HIGH or LOW. An **ADC** (analog-to-digital converter) measures a voltage and gives a number. The ESP32's ADC gives 0 to 4095 (12 bits): roughly 0 for 0 V up to 4095 near the top of its range. `analogRead(pin)` does it. Recalls 9.1.1.
- **Analogy:** A two-answer question ("is it hot?") versus a thermometer with 4,096 marks.
- **Interaction:** ESP32 simulator **(new)**: drag a voltage slider on an analog pin and watch both digitalRead and analogRead in the Serial Monitor.
- **Misconception:** "analogRead gives the voltage in volts."

**7.1.2 Steps and resolution**
- **Goal:** Work out how big one ADC step is.
- **Key concept:** 4,096 steps across about 3.3 V is roughly 0.8 mV a step, in theory. **Resolution** is the size of a step; it says nothing on its own about how *accurate* each reading is (7.2.1). Changes smaller than one step can't be seen.
- **Analogy:** A ruler marked in millimeters: you can read to the nearest millimeter, but that doesn't mean the ruler was printed perfectly.
- **Interaction:** Numeric entry (volts per step), then estimate: which of these changes can the ADC see?
- **Misconception:** "12 bits means the reading is accurate to 12 decimal places" or "more bits means more accurate".

**7.1.3 Reading a potentiometer**
- **Goal:** Read a knob's position as a number.
- **Key concept:** A potentiometer's ends go to 3V3 and GND; its wiper goes to an ADC pin. Turning it slides the wiper voltage from 0 V to 3.3 V, and analogRead follows. Always from 3V3, never from 5V. Recalls 3.1.6.
- **Analogy:** The adjustable divider from Electronics, with the ESP32 as the voltmeter.
- **Interaction:** ESP32 simulator **(new)**, Wire then Run mode: wire a pot, print its readings, then Tweak mode: make the blink speed follow the knob.
- **Misconception:** "The pot needs a resistor in series to protect the pin." (The pin takes almost no current; the pot's own resistance limits the current between 3V3 and GND.)

**7.1.4 Counts to volts**
- **Goal:** Turn an ADC reading into volts in code.
- **Key concept:** In theory, volts = reading × 3.3 ÷ 4095, done with floats (3.1.2). On the ESP32, `analogReadMilliVolts(pin)` is better: it uses calibration data stored in the chip at the factory. Recalls 1.5.4 (units).
- **Analogy:** Converting a recipe from cups to milliliters: a fixed factor, but you need the right factor.
- **Interaction:** Code reader **(new)**, spot the bug: `reading / 4095 * 3.3`, where `reading / 4095` divides two whole numbers first and so gives only 0 or 1, making the answer always 0 or 3.3 (the fix: put the 3.3 first, or use `4095.0`); then numeric entry.
- **Misconception:** "reading / 4095 * 3.3 in whole numbers gives the voltage."

## Section 7.2: The ESP32's ADC, honestly

**7.2.1 Not straight at the ends**
- **Goal:** Keep sensor voltages in the range where the ESP32's ADC is trustworthy.
- **Key concept:** In its default setting the ESP32's ADC reads up to about 3.1 V, not 3.3 V. It is **non-linear** near the ends: anything below about 0.1 V reads as 0, and readings bend over near the top. It is most trustworthy roughly between 0.15 V and 2.5 V. Design sensor circuits so the interesting part of the signal sits in the middle.
- **Analogy:** A bathroom scale that reads 0 for anything under a kilogram and gets vague near its maximum: fine for people, useless for letters and sumo wrestlers.
- **Interaction:** Graph reading: the ADC's real response curve against a perfect straight line; tap the regions where readings can't be trusted.
- **Misconception:** "The ADC is a perfect straight line from 0 V to 3.3 V."

**7.2.2 ADC1, ADC2 and Wi-Fi**
- **Goal:** Pick an analog pin that keeps working when Wi-Fi is on.
- **Key concept:** The ESP32 has two ADCs. **ADC2** (on GPIO 0, 2, 4, 12 to 15, 25 to 27) is used by the Wi-Fi radio and can't be read while Wi-Fi is running. **ADC1** (on GPIO 32 to 39) always works. Any project that might use Wi-Fi later should put analog inputs on ADC1 from the start.
- **Analogy:** A meeting room the radio team books all day: free in the morning, but as soon as they arrive you can't get in.
- **Interaction:** Pin picker **(new)**: place a light sensor and a pot "for a Wi-Fi project"; then predict-then-observe in the simulator: a sensor on GPIO 26 stops reading when Wi-Fi starts.
- **Misconception:** "Any pin marked ADC works for analog at any time."

**7.2.3 Noise and averaging**
- **Goal:** Smooth jittery readings.
- **Key concept:** Readings wobble by several counts even with a steady voltage. Taking several readings and averaging them (for example 16) reduces the wobble. A 100 nF capacitor from the pin to GND helps too. Recalls 5.2.2.
- **Analogy:** Asking ten people to estimate a crowd and taking the average: each guess is rough, the average is steadier.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: set how many readings to average and watch a live graph of raw and averaged values; then a function `readAverage(pin, count)` in Blocks mode (6.1.3).
- **Misconception:** "A wobbling reading means the sensor is broken."

## Section 7.3: Sensors through a divider

**7.3.1 The light sensor at 3.3 V**
- **Goal:** Read a light-dependent resistor and choose its fixed resistor.
- **Key concept:** The same divider as the Electronics night-light, now from 3V3: a 10 kΩ resistor from 3V3 to the middle, the light sensor from the middle to GND, and the middle to an ADC1 pin. In the dark the sensor's resistance rises and so does the voltage. With 10 kΩ, dusk (about 10 kΩ) gives about 1.65 V, the middle of the trustworthy range. Recalls 3.1.5 and 9.3.1.
- **Analogy:** The height picture: the middle point sits higher when the bottom slope gets longer.
- **Interaction:** Simulation with sliders (light level and fixed resistor) showing the voltage and the ADC reading; then choose the resistor that puts dusk mid-range.
- **Misconception:** "The fixed resistor doesn't matter; the ADC will see whatever the sensor does."

**7.3.2 Measuring a bigger voltage**
- **Goal:** Measure a battery above 3.3 V by scaling it down.
- **Key concept:** A divider brings, say, a 6 V battery under the ADC's limit: two 100 kΩ resistors halve it. Large resistors waste little battery but are more sensitive to noise; a 100 nF capacitor across the bottom resistor steadies it. Multiply back in code. Recalls 3.1.5 and 3.3.4.
- **Analogy:** Measuring a tall tree from its shadow: measure something smaller that has a fixed relationship to it.
- **Interaction:** Numeric entry (resistor pair, then the code multiplier), then predict-then-observe: a 9 V battery wired straight to a pin. **App only** in the bench version.
- **Misconception:** "The ADC can measure the battery directly, because the reading just tops out at 4095."

**7.3.3 Calibrating: dark and bright**
- **Goal:** Map raw readings to a scale that means something.
- **Key concept:** Every light sensor is different. Measure two points (fully dark, bright room), then `map(reading, darkReading, brightReading, 0, 100)` turns any reading into a 0 to 100 light level. `constrain` keeps the result inside the range. map() works in whole numbers.
- **Analogy:** Marking a new thermometer at freezing and boiling water, then dividing the gap evenly.
- **Interaction:** ESP32 simulator **(new)**, Run mode: record dark and bright readings with a slider, then Tweak mode: fill in the map() numbers and check against a light-level display.
- **Misconception:** "Two light sensors of the same type give the same readings."

**7.3.4 The comparator becomes an if**
- **Goal:** Replace the Electronics night-light's comparator with two lines of code, including hysteresis.
- **Key concept:** `if (light < threshold)` is the comparator from Electronics; the threshold is a variable instead of a potentiometer. To stop flicker near the threshold, use two thresholds: turn on below one, turn off only above a higher one. That's hysteresis, in code. Recalls 9.2.2 and 9.3.3.
- **Analogy:** A thermostat that turns the heating on at 19 °C and off at 21 °C, so it doesn't click every few seconds.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: with one threshold the LED flickers as a slider wobbles at dusk; add the second threshold and watch it settle. Then a timing diagram.
- **Misconception:** "Hysteresis needs extra parts."

**Chapter 7 checkpoint:** 14 questions on ADC readings, resolution versus accuracy, the ESP32 ADC's range and non-linearity, ADC1 versus ADC2, averaging, dividers and thresholds.

**Chapter 7 bench tasks (optional):**
- Print a potentiometer's reading and millivolts, and compare with the multimeter across its range. Note where they disagree most.
- Wire the light sensor divider to GPIO 34, calibrate it, and print a 0 to 100 light level.
- Light an LED in the dark, with hysteresis.
- Measure a 4 × AA pack (about 6 V) through a divider and print its voltage.
- Connect a 9 V battery straight to an ADC pin. **App only.**

---

# Chapter 8: PWM and Driving Real Loads

## Section 8.1: PWM

**8.1.1 Faking a voltage by switching fast**
- **Goal:** Explain how a pin that can only be on or off can make an LED half bright.
- **Key concept:** **PWM** (pulse-width modulation): switch the pin on and off many times a second. The **duty cycle** is the share of each cycle it's on. 50% on looks half as bright to the eye, because the eye averages fast flicker.
- **Analogy:** A light switch flicked very fast.
- **Interaction:** Graph reading, extended with a timing diagram: drag the duty cycle and watch the waveform and the LED's brightness; then slow the frequency until the flicker shows.
- **Misconception:** "PWM makes the pin output a lower voltage."

**8.1.2 Duty cycle and average power**
- **Goal:** Calculate the average power a PWM load receives.
- **Key concept:** Average power ≈ full power × duty cycle. A heater at 25% duty gets about a quarter of its full power. Recalls 4.1.2 and 4.1.4.
- **Analogy:** Running a tap at full flow for 15 seconds of every minute: a quarter of the water of leaving it on.
- **Interaction:** Numeric entry, then ranking (loads by average power at different duty cycles).
- **Misconception:** "At 50% duty, the load gets 50% of the voltage all the time."

**8.1.3 Dimming an LED in code**
- **Goal:** Dim and fade an LED.
- **Key concept:** `analogWrite(pin, value);` with value 0 (off) to 255 (fully on) sets the duty cycle on the ESP32. A for loop from 0 to 255 with a short pause fades it up. Despite the name, it is not analog: it is PWM.
- **Analogy:** A dimmer knob with 256 clicks.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: build a fade-up and fade-down; Tweak mode: link brightness to a pot (7.1.3).
- **Misconception:** "analogWrite and analogRead are a matching pair on the same pin."

**8.1.4 Frequency and steps**
- **Goal:** Choose a PWM frequency and resolution for a job.
- **Key concept:** The ESP32's PWM hardware (called LEDC) lets you choose both: `ledcAttach(pin, 5000, 8);` means 5,000 cycles a second with 8 bits (256 steps). Too slow and LEDs flicker or motors whine; higher frequencies leave fewer steps available. For LEDs, a few kilohertz with 8 to 12 bits is comfortable. Older versions of the ESP32 package used different function names (ledcSetup and ledcAttachPin).
- **Analogy:** A flip-book: more pages per second looks smoother, but if the book can only hold so many pages, a faster flip leaves fewer pages for each second.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: change frequency and resolution and watch a slow-motion "camera" view of the LED; then match pairs (job, sensible setting).
- **Misconception:** "A higher frequency is always better."

**8.1.5 Eyes aren't straight lines either**
- **Goal:** Make a fade that looks even.
- **Key concept:** The eye notices changes at low brightness much more than at high brightness. A straight fade from 0 to 255 seems to rush up and then sit near full. Squaring the step (or using a small lookup array, 6.2.1) gives a fade that looks smooth.
- **Analogy:** Turning on one candle in a dark room is dramatic; adding one candle to a hundred is barely noticed.
- **Interaction:** Predict-then-observe: a straight fade and a squared fade side by side; choose which looks even, then fill the blank in the code.
- **Misconception:** "Duty 128 looks half as bright as duty 255."

## Section 8.2: Bigger loads

**8.2.1 The pin is a signal, not a power source**
- **Goal:** Decide when a transistor is needed and sketch the arrangement.
- **Key concept:** The pin tells a transistor when to switch; the transistor connects the load to its own supply. The pin's few milliamps control hundreds. Recalls 7.1.1 and 7.1.3; builds on (4.1.3).
- **Analogy:** A pin is a doorbell wire; the transistor is the door attendant who actually opens the heavy door.
- **Interaction:** Schematic builder: add a transistor between a pin and a load; categorize loads by whether they need one.
- **Misconception:** "The transistor makes the pin stronger." (The current comes from the load's supply, not the pin.)

**8.2.2 An NPN from 3.3 V**
- **Goal:** Choose a base resistor for an NPN switched by a 3.3 V pin.
- **Key concept:** Base current = (3.3 − 0.7) ÷ base resistor. With 1 kΩ that's about 2.6 mA, enough to switch a load of tens of milliamps fully on, and comfortably within the pin's limit. The 0.7 V is the base-emitter drop. Recalls 7.1.4 and 7.1.5.
- **Analogy:** A small tap that controls a big valve: open the tap enough to swing the valve fully, and no more.
- **Interaction:** Numeric entry (base current), then simulation with sliders: base resistor against "fully on or not" for a 100 mA load.
- **Misconception:** "The base can go straight to the pin with no resistor."

**8.2.3 A MOSFET at 3.3 V**
- **Goal:** Pick a MOSFET that switches properly from a 3.3 V pin.
- **Key concept:** A MOSFET needs enough gate voltage to turn fully on. Many "logic-level" parts are specified at 4.5 V or 5 V, which is more than the pin gives. Check the datasheet for the on-resistance at a gate voltage of 2.5 V or 3.3 V. Add a 10 kΩ pull-down from gate to source: during start-up and uploading the pin floats, and without it the load can switch on briefly. Recalls 7.2.2, 7.2.3 and 10.1.1.
- **Analogy:** A heavy gate that a child can push open only if its hinges are oiled for a child's push: check the hinges before you hire the child.
- **Interaction:** Tap the right figure on a mock datasheet (on-resistance at 2.5 V), then predict-then-observe: a motor twitches at power-up without the pull-down.
- **Misconception:** "Any MOSFET labeled logic-level works from 3.3 V."

**8.2.4 Separate supply, shared ground**
- **Goal:** Power a load from its own supply while controlling it from the ESP32.
- **Key concept:** The load gets its own supply (for example 5 V or a battery pack). The ESP32's GND and the load supply's negative are joined, so the pin's voltage means something to the transistor. The load's supply never connects to a pin. Recalls 1.3.4; builds on (1.2.4).
- **Analogy:** Two buildings on different water mains: to compare pressures, you need a shared reference level.
- **Interaction:** Spot the fault in three wiring drawings (missing common ground; load supply wired to a pin; motor powered from 3V3).
- **Misconception:** "Joining the grounds connects the two supplies together and is dangerous."

## Section 8.3: Motors and relays

**8.3.1 Motor speed with PWM**
- **Goal:** Control a small DC motor's speed.
- **Key concept:** A logic-level MOSFET (or NPN for a small motor) switched by PWM; the motor's inertia averages the pulses into a speed. Below some duty, the motor stalls and hums. Recalls 7.3.1.
- **Analogy:** Pushing a playground roundabout in short shoves: the heavier it is, the smoother it spins.
- **Interaction:** ESP32 simulator **(new)**: a duty slider and a spinning motor; find the stall point; then Tweak mode: pot controls speed.
- **Misconception:** "PWM speed control works by lowering the motor's voltage."

**8.3.2 The flyback diode, again**
- **Goal:** Protect the transistor (and the ESP32) when switching a motor or relay.
- **Key concept:** Switching off an inductive load produces a voltage spike. A diode across the load, pointing back to the supply, gives the current a safe loop. With PWM this happens thousands of times a second, so a fast diode helps. Recalls 7.3.2 and 8.2.2.
- **Analogy:** The water hammer from Electronics, with a relief pipe that lets the moving water loop round instead of slamming.
- **Interaction:** Schematic builder: add the diode the right way round; then app-only predict-then-observe without it.
- **Misconception:** "The flyback diode is only needed for big motors."

**8.3.3 Relays and relay modules**
- **Goal:** Use a relay module safely and know why mains is off-limits.
- **Key concept:** A relay lets a small signal switch a separate circuit. Most hobby relay modules have a 5 V coil, a transistor and a flyback diode built in; check whether the module's input works from 3.3 V and whether it is active low. **This course never switches mains**: wall power can kill, and safe mains wiring needs training and approved enclosures. Recalls 7.3.3 and 8.3.6.
- **Analogy:** A light switch you flip by remote control: the remote never touches the house wiring.
- **Interaction:** Categorize (fine for this course, never): a relay switching a 12 V fan, a desk lamp plugged into the wall, a 6 V pump; then code reader **(new)**, predict the output for an active-low module.
- **Misconception:** "The relay isolates mains, so wiring a lamp to it is safe for a beginner."

**Chapter 8 checkpoint:** 14 questions on duty cycle, average power, analogWrite and LEDC settings, perceived brightness, transistor and MOSFET choice at 3.3 V, common ground, flyback diodes and relays.

**Chapter 8 bench tasks (optional):**
- Fade an LED up and down smoothly, with an even-looking fade.
- A pot that sets LED brightness.
- An NPN transistor switching a brighter LED from the 5V pin, with the current measured.
- A small motor's speed from a pot, through a MOSFET, with a flyback diode and a separate 4 × AA supply. **Real world:** the motor supply must not be the 3V3 pin.
- Run the motor without the flyback diode. **App only.**

---

# Chapter 9: Talking to Chips: Sensors and Buses

## Section 9.1: Why send numbers?

**9.1.1 Digital sensors**
- **Goal:** Explain why many sensors send numbers instead of a voltage.
- **Key concept:** A digital sensor has its own tiny ADC and processor, and sends a finished reading (for example "21.4 °C, 48% humidity") as a message. Benefits: no ADC quirks (7.2.1), little noise, several values from one part, and many sensors on the same two wires.
- **Analogy:** A weather station that phones in its readings, instead of you reading every dial yourself through a window.
- **Interaction:** Categorize sensors (analog voltage, digital message), then multiple choice on the benefits.
- **Misconception:** "Digital sensors are more accurate because they're digital." (The accuracy comes from the sensor itself; the message just avoids adding errors on the way.)

**9.1.2 One bit at a time**
- **Goal:** Describe how a number travels down a single wire.
- **Key concept:** **Serial** communication sends a number as a string of HIGH and LOW bits, one after another. Both ends must agree on when to look at the wire: either an agreed speed (the baud rate, as in 2.2.4) or a separate **clock** wire that ticks each time a bit is ready.
- **Analogy:** Morse code by flashlight: either both sides agree on how long a dot lasts, or someone taps the table each time a new symbol starts.
- **Interaction:** Graph reading, extended with a timing diagram: decode an 8-bit number from a drawn waveform with a clock line.
- **Misconception:** "A number needs one wire for each digit."

**9.1.3 UART: TX to RX**
- **Goal:** Wire two serial devices and pick matching settings.
- **Key concept:** **UART** uses two signal wires plus a shared GND: each side's TX (transmit) goes to the other's RX (receive). No clock wire, so both sides need the same baud rate. The Serial Monitor uses the ESP32's first UART through the USB chip; `Serial2` is a second one (by default on GPIO 16 and 17) for a GPS module or another board.
- **Analogy:** Two people on phones: your mouthpiece talks into their earpiece, and theirs into yours.
- **Interaction:** Schematic builder: connect two boards (spot TX-to-TX), then match pairs (symptom, cause: crossed, uncrossed, wrong speed, no shared ground).
- **Misconception:** "TX connects to TX, like everything else connects to its namesake."

## Section 9.2: I²C

**9.2.1 Two wires, many devices**
- **Goal:** Explain how several devices share the same two I²C wires.
- **Key concept:** **I²C** uses SDA (data) and SCL (clock). The ESP32 is the **controller**; each device has a 7-bit **address** (often written in hexadecimal, such as 0x3C). The controller starts every message with an address and only that device replies. Two devices with the same address on one bus clash.
- **Analogy:** The mail room with addresses.
- **Interaction:** Simulation: a bus with three devices; tap to send messages to addresses, including one nobody has, and one two devices share.
- **Misconception:** "Each I²C device needs its own pair of pins."

**9.2.2 Wiring I²C**
- **Goal:** Wire an I²C module to the ESP32 correctly.
- **Key concept:** On the original ESP32's usual setup, SDA is GPIO 21 and SCL is GPIO 22. Both lines need pull-up resistors (typically 4.7 kΩ to 10 kΩ); most breakout modules already include them. Power the module from **3V3**: if it's powered from 5 V its pull-ups can lift the lines to 5 V (4.3.2). Recalls 7.3.4.
- **Analogy:** Door return springs again: each line rests HIGH, and devices pull it LOW to signal.
- **Interaction:** ESP32 simulator **(new)**, Wire mode: connect a sensor module; the pin-safety layer warns about 5 V power and swapped lines.
- **Misconception:** "SDA and SCL can be swapped; it's just two wires."

**9.2.3 Is anybody there? The scanner**
- **Goal:** Find a module's address and diagnose "nothing found".
- **Key concept:** An I²C scanner sketch tries every address and prints those that answer. Nothing found usually means wiring (swapped or loose lines, no power, missing ground); a different address from the one expected means a jumper or solder pad on the module chose another, or it's a different chip than the listing said.
- **Analogy:** Calling a roll in a classroom and noting who says "here".
- **Interaction:** Spot the fault: four scanner outputs with four wiring drawings; match each to its cause.
- **Misconception:** "If the scanner finds nothing, the module is dead."

**9.2.4 Reading a temperature and humidity sensor**
- **Goal:** Read a real I²C sensor with a library and print its values.
- **Key concept:** A common example is an AHT20 or SHT31 module. Include the library (6.2.4), start the sensor in setup, read it in loop on a millis() timer (once every second or two is plenty; most of these sensors are slow). Check that `begin()` succeeded and print a clear message if not.
- **Analogy:** Phoning the weather station every few minutes instead of every second: it hasn't changed much, and it's busy measuring.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: build the sketch, then Tweak mode: change the reading interval and see what a too-fast interval does.
- **Misconception:** "Reading the sensor faster makes it more accurate."

**9.2.5 Drawing on an OLED screen**
- **Goal:** Show text and a number on a small OLED display.
- **Key concept:** A 0.96-inch, 128 × 64 pixel OLED with an SSD1306 controller, usually at address 0x3C. Drawing commands paint a picture in the ESP32's memory; `display()` sends the whole picture to the screen. Forgetting `display()` shows nothing; forgetting to clear first draws on top of the old picture. Coordinates start at the top-left corner, with y counting downward.
- **Analogy:** Drawing on a sketchpad, then holding it up to the window: people outside see nothing until you hold it up.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: move text with x and y chips; code reader **(new)**, spot the bug: missing display() and missing clear.
- **Misconception:** "y = 0 is the bottom of the screen" and "each drawing command appears immediately".

## Section 9.3: SPI and choosing a bus

**9.3.1 SPI in brief**
- **Goal:** Describe SPI and when it's used instead of I²C.
- **Key concept:** **SPI** uses a clock, a data-out line, a data-in line and one **chip select** wire per device instead of addresses. It's much faster than I²C, so it suits larger displays and SD cards. On the original ESP32 a common set of pins is GPIO 18 (clock), 23 (data out), 19 (data in) and 5 (chip select).
- **Analogy:** A teacher who taps one student on the shoulder before speaking, instead of calling a name to the room.
- **Interaction:** Match pairs (line, job), then a timing diagram showing chip select picking one device.
- **Misconception:** "SPI devices have addresses like I²C devices."

**9.3.2 Choosing a bus**
- **Goal:** Pick UART, I²C or SPI for a given module.
- **Key concept:** Usually the module decides. In general: I²C for several slow sensors on two wires; SPI for speed; UART for one device that talks in text or long messages (GPS, another board). Comparison by wires, speed, number of devices and setup effort.
- **Analogy:** Choosing between a group chat, a phone call and a letter.
- **Interaction:** Categorize ten modules by their bus, then multiple choice for three project scenarios.
- **Misconception:** "One bus is best for everything."

**9.3.3 Reading a module's listing**
- **Goal:** Check a module's voltage, bus, address and pull-ups before buying or wiring it.
- **Key concept:** The numbers that matter: supply voltage range, logic voltage (does it output 5 V?), bus and address (and how to change it), whether pull-ups are fitted, and current draw. A seller's listing can be wrong; the chip's datasheet is the authority. Recalls 10.1.1.
- **Analogy:** Reading the label on an appliance before plugging it in abroad.
- **Interaction:** Tap the right figure on a mock module listing and its chip's datasheet; spot where they disagree.
- **Misconception:** "If a module says Arduino-compatible, it's safe with the ESP32."

**Chapter 9 checkpoint:** 13 questions on serial communication, UART wiring, I²C addresses, wiring and pull-ups, scanner results, sensor timing, OLED drawing and choosing a bus.

**Chapter 9 bench tasks (optional):**
- Run an I²C scanner and find your sensor's and display's addresses.
- Print temperature and humidity every two seconds.
- Show the temperature, and the light level from Chapter 7, on the OLED.
- Swap SDA and SCL and see what the scanner reports, then fix it.
- Power a module with 5 V pull-ups from the 5V pin and connect it to the bus. **App only.**

---

# Chapter 10: Bigger Programs: States, Interrupts and Debugging

## Section 10.1: State machines

**10.1.1 Programs that remember what they're doing**
- **Goal:** Describe a device's behavior as a small set of states.
- **Key concept:** A **state** is a mode the device can be in (for a traffic light: green, yellow, red). The device is always in exactly one state. Each state has its own behavior and its own rules for moving to the next state.
- **Analogy:** A washing machine dial's stages: wash, rinse, spin. It's always in one stage and knows what moves it on.
- **Interaction:** Categorize behaviors into states for a pedestrian crossing, then ordering (the cycle).
- **Misconception:** "A program is one long list of steps, so a device can only do one sequence."

**10.1.2 Drawing a state diagram**
- **Goal:** Draw states as bubbles and changes as labeled arrows.
- **Key concept:** Each arrow carries the event that causes it ("button pressed", "30 seconds passed", "light below threshold"). Every state must have a way out unless it's meant to be the end. Diagrams catch missing cases before any code is written.
- **Analogy:** A board game's map: squares, and arrows saying when you may move.
- **Interaction:** Schematic builder, adapted for state diagrams (bubbles and labeled arrows instead of parts and wires); spot the fault (a state with no way out).
- **Misconception:** "I can work out the states while I write the code."

**10.1.3 From diagram to code**
- **Goal:** Turn a state diagram into a switch statement.
- **Key concept:** `enum State { GREEN, YELLOW, RED };` names the states; a global variable holds the current one. In loop, `switch (state) { case GREEN: … break; … }` runs only the current state's code. Each case checks its arrows and changes `state` when an event happens. Forgetting `break` runs into the next case.
- **Analogy:** A receptionist with one folder per stage of a process, who only opens the folder for the stage you're at.
- **Interaction:** Code reader **(new)**, fill the blank (each case's event and next state), then spot the bug: a missing break.
- **Misconception:** "A switch statement is a physical switch" and "break means the program stops".

**10.1.4 States plus timers**
- **Goal:** Combine states with the millis() pattern.
- **Key concept:** Record `stateStart = millis()` on entering a state; timeouts become arrows such as `millis() - stateStart >= 30000`. Nothing blocks, so buttons still work in every state. This is the shape of the capstone's program.
- **Analogy:** The washing machine's stage timer resets each time a new stage begins.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: a pedestrian crossing with a button and timed lights; test it with fast and slow presses.
- **Misconception:** "States and timers need delay() to wait in each state."

## Section 10.2: Interrupts, briefly

**10.2.1 Interrupts: the doorbell**
- **Goal:** Explain what an interrupt is and how it differs from checking a pin in loop.
- **Key concept:** Checking a pin in loop is **polling**. An **interrupt** makes the chip stop what it's doing the instant a pin changes, run a short function, and then carry on where it left off. It catches very short events that loop might miss.
- **Analogy:** Checking the front door every minute versus having a doorbell.
- **Interaction:** Predict-then-observe in the simulator: a 1 ms pulse that loop (with a slow sensor read) misses and an interrupt catches.
- **Misconception:** "Interrupts make the whole program faster."

**10.2.2 Writing an interrupt safely**
- **Goal:** Attach an interrupt and keep its function short and safe.
- **Key concept:** `attachInterrupt(digitalPinToInterrupt(pin), onPulse, FALLING);`. The function does as little as possible (set a flag or add to a count) and loop does the rest. On the ESP32 it's marked `IRAM_ATTR`; variables it shares with loop are marked `volatile`. No Serial printing and no delay inside it.
- **Analogy:** Answering the doorbell to take a parcel and shutting the door, not inviting the courier in for dinner.
- **Interaction:** Code reader **(new)**, spot the bug: an interrupt function with Serial.println and delay; fill the blank: volatile.
- **Misconception:** "The interrupt function can do anything loop can."

**10.2.3 When not to use one**
- **Goal:** Choose polling or an interrupt for a job.
- **Key concept:** For buttons pressed by people, polling with millis() and debouncing is usually simpler and safer: bounce triggers an interrupt many times. Interrupts suit fast pulses (a wheel sensor, a rain gauge, a wake-up signal).
- **Analogy:** You don't fit a doorbell to the fridge: you open it when you want something.
- **Interaction:** Categorize jobs (polling is fine, interrupt helps), with a timing diagram of a bouncing button firing an interrupt five times.
- **Misconception:** "Interrupts are the professional way, so every input should use one."

## Section 10.3: A debugging method

**10.3.1 Print what the program thinks**
- **Goal:** Use Serial prints to see inside a running program.
- **Key concept:** Print the inputs it read, the decisions it made and the outputs it set, each with a label (6.2.5). Print on a timer, not every pass, or the flood hides the answer. Remove or switch off the prints when done (a `DEBUG` constant).
- **Analogy:** A flashlight in a dark attic: point it where you think the problem is.
- **Interaction:** ESP32 simulator **(new)**, Run mode: a night-light that never turns on; add prints to discover the threshold is compared the wrong way round.
- **Misconception:** "Printing everything every pass is the most thorough way."

**10.3.2 Code or circuit?**
- **Goal:** Decide whether a fault is in the wiring or the program.
- **Key concept:** Measure the pin with the multimeter while the program says what it should be. Program says HIGH, pin reads 3.3 V, LED dark: the problem is after the pin (LED backwards, resistor in the wrong row). Pin reads 0 V: the program, the pin choice, or a short. A tiny test sketch that only blinks the pin settles it. Recalls 2.2.4 and 10.1.3.
- **Analogy:** A lamp that won't light: try the bulb in another lamp before rewiring the house.
- **Interaction:** Virtual multimeter fault hunt with Serial Monitor output alongside; three faults, three different answers.
- **Misconception:** "If the LED doesn't light, the code is wrong."

**10.3.3 Divide and conquer**
- **Goal:** Find a fault in a bigger project by halving the search.
- **Key concept:** Test each block alone with the smallest possible sketch (the sensor only; the LED only; the display only), then add blocks back one at a time. Change one thing at a time. Keep a working copy before each change. Recalls 10.1.3.
- **Analogy:** Finding the blown bulb in a string of fairy lights by testing half the string, then half of that.
- **Interaction:** Ordering (a debugging plan for a four-block project), then a fault hunt in the simulator with blocks that can be switched off.
- **Misconception:** "Rewriting the whole program is quicker than finding the bug."

**10.3.4 Reading a reboot**
- **Goal:** Read the messages the ESP32 prints when it restarts unexpectedly.
- **Key concept:** At every start-up the ESP32 prints a reset reason to the Serial Monitor at 115200 baud. Three common ones: a power-on reset (normal); "Brownout detector was triggered" (the supply sagged, often a poor cable or a Wi-Fi current surge, see 12.1.3); a crash report ("Guru Meditation Error") with a list of addresses, often caused by reading past an array (6.2.2) or a long blocking job. A board that restarts over and over is telling you which.
- **Analogy:** A car's warning lights: different symbols point to different systems.
- **Interaction:** Match pairs (message, likely cause, first thing to try).
- **Misconception:** "A board that keeps restarting is faulty and needs replacing."

**Chapter 10 checkpoint:** 14 questions on states and diagrams, switch and enum, states with timers, polling versus interrupts, interrupt rules, and the debugging method.

**Chapter 10 bench tasks (optional):**
- A pedestrian crossing: three LEDs, a button, timed states, no delay.
- Count pulses from a button with an interrupt, then see what bounce does to the count.
- A deliberately broken three-block project (sensor, display, LED) from the app; find all three faults. (In the app, the faults are set for you; for real, a friend can add them, or the app lists faults to add.)

---

# Chapter 11: Wi-Fi and Bluetooth

## Section 11.1: Networks in plain words

**11.1.1 What Wi-Fi does**
- **Goal:** Describe a home network and where the ESP32 fits in it.
- **Key concept:** Wi-Fi is a radio link to a **router**. The router gives every device on the network an **IP address** (such as 192.168.1.42) and passes messages between them, and out to the internet. Your phone and the ESP32 can talk to each other directly as long as they're on the same network.
- **Analogy:** The mail room with addresses, now for a whole building: the router is the mail room, each flat has a number.
- **Interaction:** Trace the path a message takes from the phone to the ESP32 on a drawn home network; then categorize (same network, different network).
- **Misconception:** "The phone talks to the ESP32 through the internet."

**11.1.2 Joining a network or making one**
- **Goal:** Choose between station mode and access point mode.
- **Key concept:** **Station mode**: the ESP32 joins your existing network like a phone does. **Access point mode**: the ESP32 makes its own small network that the phone joins directly (no internet on it). This course uses station mode by default; access point mode suits places with no Wi-Fi.
- **Analogy:** Joining an existing club versus starting a club in your garden.
- **Interaction:** Categorize scenarios (station, access point): a night-light at home, a sensor in a field, a demo at a friend's house.
- **Misconception:** "The ESP32 has to create its own network to talk to a phone."

**11.1.3 Connecting and finding the address**
- **Goal:** Connect to Wi-Fi without freezing the program, and find the board's IP address.
- **Key concept:** `WiFi.begin(name, password);` starts connecting. `WiFi.status() == WL_CONNECTED` says when it has. `WiFi.localIP()` gives the address to print. The original ESP32 uses only the **2.4 GHz** band; if a router offers only 5 GHz, it won't connect. The router may give a different address next time.
- **Analogy:** Checking in at a hotel: wait at the desk until you're given a room number, then tell your friends which room.
- **Interaction:** ESP32 simulator **(new)**, Run mode with a drawn router: connect, print the address; spot the fault for three failures (wrong password, 5 GHz network, out of range).
- **Misconception:** "Wi-Fi connects instantly at the start of setup."

## Section 11.2: A tiny web server

**11.2.1 Browsers and servers**
- **Goal:** Explain what happens when the phone opens a page from the ESP32.
- **Key concept:** The phone's browser sends a **request** ("give me the page at /"); the **server** (the ESP32) replies with the page, written in **HTML**, a text format with tags that the browser draws. Each tap that loads a page is a new request. The address looks like `http://192.168.1.42/`.
- **Analogy:** A waiter: you order, the kitchen prepares, the waiter brings it. Nothing arrives that you didn't order.
- **Interaction:** Ordering (the steps of one request), then match pairs (URL part, meaning).
- **Misconception:** "The page stays connected and updates itself." (It shows what was true when it was sent, unless it asks again.)

**11.2.2 Serving a page**
- **Goal:** Serve a simple page from the ESP32 to the phone.
- **Key concept:** `WebServer server(80);`. `server.on("/", handleRoot);` says which function answers each address. Inside it, `server.send(200, "text/html", page);`. In loop, `server.handleClient();` must run often, which is why blocking code (5.1.1) breaks web pages. The board can also be found by name, such as `http://nightlight.local`, using a feature called mDNS.
- **Analogy:** The waiter must keep walking past the tables; a waiter stuck in the kitchen for a minute leaves orders unheard.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode with the drawn phone: serve a "Hello from Blink" page; then predict-then-observe: add delay(5000) to loop and see the phone wait.
- **Misconception:** "The web server runs by itself in the background, whatever loop does."

**11.2.3 Showing live values**
- **Goal:** Put sensor readings into the page.
- **Key concept:** Build the page as a String (6.2.5) that includes the latest reading: `"Light: " + String(level) + "%"`. Refreshing the page fetches a new reading. A small HTML instruction can make the browser refresh itself every few seconds.
- **Analogy:** A shop window with a chalkboard: what the passer-by sees is whatever was last written.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode with the phone panel: add the light level and temperature to the page; drag the light slider and refresh.
- **Misconception:** "The phone reads the sensor itself."

**11.2.4 Control from the phone**
- **Goal:** Change a setting on the ESP32 from the phone.
- **Key concept:** A link or a small form sends a value in the address, such as `/set?threshold=40`. `server.arg("threshold")` reads it as text; `.toInt()` turns it into a number. Always check the value is sensible before using it (ignore 9000 or "banana").
- **Analogy:** A suggestion box with a rule: only notes in the right format, within range, are acted on.
- **Interaction:** Code reader **(new)**, fill the blank (read, convert, check range), then the phone panel: send good and bad values.
- **Misconception:** "Values from the phone will always be valid numbers."

**11.2.5 Who else can reach it?**
- **Goal:** Keep a home project safe on the network.
- **Key concept:** Anyone on your Wi-Fi can open the page and change the settings: there is no password unless you add one. Keep it on your home network: never set up the router to let the internet in (port forwarding). The Wi-Fi password in the sketch is a secret: keep it in a separate tab or file and don't share or upload it with the rest of the code. The phone will say the page is "not secure" because it isn't encrypted; that's expected for a local project and is another reason to keep it local.
- **Analogy:** A note on your fridge: fine for the household, not something to tape to the front door.
- **Interaction:** Categorize practices (sensible, risky), then spot the fault: a sketch shared online with the password in it.
- **Misconception:** "A tiny gadget isn't worth anyone's attention, so security doesn't matter."

## Section 11.3: Time, memory and Bluetooth

**11.3.1 Getting the time from the internet**
- **Goal:** Get the real time of day for a schedule.
- **Key concept:** millis() knows only time since start-up. With Wi-Fi, `configTime` asks a time server (NTP) for the real time; `getLocalTime` reads it, using a time zone setting that also handles daylight saving. The board keeps the time running between checks. If there's no network, it doesn't know the time.
- **Analogy:** Setting your watch by the radio's time signal.
- **Interaction:** ESP32 simulator **(new)**, Tweak mode: a schedule ("lights allowed between 19:00 and 07:00") with a fast-forward clock; spot the bug: a schedule that fails across midnight.
- **Misconception:** "The ESP32 has a clock that knows the date as soon as it's switched on."

**11.3.2 When Wi-Fi drops**
- **Goal:** Keep a project working through network outages.
- **Key concept:** Routers restart and signals fade. Check the connection on a millis() timer and reconnect if needed, never with a loop that waits forever. The device's main job (the light) must not depend on the network being up.
- **Analogy:** A shop that keeps trading when the card machine goes down: it takes cash and tries the card line again later.
- **Interaction:** Predict-then-observe: unplug the drawn router; compare a sketch that freezes with one that carries on and reconnects.
- **Misconception:** "Once connected, Wi-Fi stays connected."

**11.3.3 Remembering settings after power-off**
- **Goal:** Save a setting so it survives a restart.
- **Key concept:** Variables are lost when the power goes. The Preferences library saves small values in flash: `prefs.putInt("threshold", 40);` and `prefs.getInt("threshold", 50);` (the 50 is a default for the first run). Flash wears out after very many writes, so save only when a value changes, never every pass of loop.
- **Analogy:** Writing a phone number in a notebook instead of just remembering it, but not rewriting the page every minute.
- **Interaction:** Code reader **(new)**, spot the bug: a putInt inside loop that runs thousands of times a minute; then the simulator's "pull the plug" button.
- **Misconception:** "Variables keep their values when the board is switched off."

**11.3.4 Bluetooth in brief**
- **Goal:** Say what Bluetooth Low Energy is good for and how it differs from Wi-Fi.
- **Key concept:** **BLE** is a short-range, low-power link for small amounts of data, directly between phone and device with no router. The original ESP32 has both classic Bluetooth and BLE; the S3 and C3 have BLE only. iPhones talk to gadgets through BLE, usually via an app; a free BLE scanner app can read simple values. For the night-light, Wi-Fi plus a web page is simpler, since Safari needs no app.
- **Analogy:** A walkie-talkie conversation with someone in the room, versus posting a letter through the building's mail room.
- **Interaction:** Categorize projects (BLE suits, Wi-Fi suits), then multiple choice.
- **Misconception:** "Bluetooth and Wi-Fi are the same thing at different ranges."

**Chapter 11 checkpoint:** 13 questions on networks and addresses, station and access point modes, requests and responses, handleClient and blocking, reading values safely, home-network safety, NTP, reconnection, saving settings and BLE.

**Chapter 11 bench tasks (optional):**
- Connect to your home Wi-Fi and print the board's IP address. **Real world only.**
- Serve a page to your phone showing the light level and temperature, refreshing every five seconds. (In the app: the drawn phone. For real: Safari on your iPhone.)
- Add a page link that toggles an LED.
- Print the real time every minute.
- Save an LED brightness set from the phone so it survives unplugging.
- Restart your router while the project runs and check it recovers. **Real world only.**

---

# Chapter 12: Batteries, Sleep and the Smart Night-Light

## Section 12.1: Power and sleep

**12.1.1 Where the current goes**
- **Goal:** Build a current budget for an ESP32 project.
- **Key concept:** As planning figures: the ESP32 running without Wi-Fi draws roughly 30 to 50 mA; with Wi-Fi connected the average is often around 80 to 120 mA, with short peaks of over 200 mA when it transmits. The dev board adds a few milliamps more (regulator, USB chip, power LED). Then add LEDs, sensors and displays. Figures vary with settings; measure if it matters. Recalls 10.1.4.
- **Analogy:** The household budget from Electronics: the rent (Wi-Fi) dwarfs the coffee (an LED).
- **Interaction:** Multi-step numeric entry: total the night-light's current with and without Wi-Fi.
- **Misconception:** "The LED is the biggest user of power in my project."

**12.1.2 Choosing a battery**
- **Goal:** Pick a sensible battery setup for a dev-board project.
- **Key concept:** Easiest: a **USB power bank** into the USB socket; some switch themselves off when the current is low (often under about 50 to 100 mA), so a sleeping project may be cut off. **4 × AA** into the 5V pin: workable only if your board's regulator accepts about 6.5 V there (check its documentation). **3 × AA** (4.5 V) is too little for many boards' regulators to give a steady 3.3 V. **Lithium cells** need a proper charger and protection board; never short or puncture them. Recalls 2.2.7, 3.3.5 and 8.3.5.
- **Analogy:** Choosing a fuel can: the right fuel, the right nozzle, and one that doesn't leak.
- **Interaction:** Categorize setups (good, take care, never), then multiple choice: "the power bank turns off after 30 seconds. Why?"
- **Misconception:** "Any battery that adds up to more than 3.3 V will do."

**12.1.3 Brownouts**
- **Goal:** Explain and prevent resets when Wi-Fi starts.
- **Key concept:** Wi-Fi's current peaks make a weak supply sag, because every source and cable has some resistance. If the 3.3 V supply dips too low, the brownout detector restarts the chip on purpose (10.3.4). Fixes: a short, decent USB cable; a better supply; a capacitor of a few hundred microfarads across 3V3 and GND near the board; fresh batteries. Recalls 3.3.6 and 5.2.2.
- **Analogy:** The shower going cold when someone flushes the toilet: the pipe can't supply both at once.
- **Interaction:** Simulation with sliders (cable resistance, capacitor size) against the supply dip during a Wi-Fi burst; find the reset line.
- **Misconception:** "A brownout means the board is broken."

**12.1.4 Deep sleep**
- **Goal:** Put the ESP32 into deep sleep and wake it on a timer or a pin.
- **Key concept:** In **deep sleep** almost everything switches off; the chip itself draws around 10 µA. `esp_sleep_enable_timer_wakeup(60 * 1000000ULL); esp_deep_sleep_start();` sleeps for a minute (the time is in microseconds). Waking is a **restart**: setup runs again from the top, and ordinary variables are lost. Variables marked `RTC_DATA_ATTR` survive. A pin can also wake it (for example a button). Wi-Fi must reconnect on every wake, which takes time and energy.
- **Analogy:** Not a nap in a chair, but going to bed: you wake up and start your morning routine again from the beginning.
- **Interaction:** Code reader **(new)**, predict the output of a sketch that counts wakes with and without RTC_DATA_ATTR; then a timing diagram of current over several wake cycles.
- **Misconception:** "After deep sleep, the program continues from the line after the sleep command."

**12.1.5 The chip sleeps, the board doesn't**
- **Goal:** Explain why a dev board in deep sleep still drains a battery.
- **Key concept:** The chip may drop to microamps, but a dev board's regulator, USB-to-serial chip and power LED can still draw several milliamps. Long battery projects use a bare module or a board designed for low power. For this course, deep sleep still helps, just less than the chip's datasheet suggests. Measure it with the multimeter in series. Recalls 2.2.5.
- **Analogy:** Switching off the TV with the remote: the screen is dark, but the standby light and the power brick still draw.
- **Interaction:** Estimate the board's sleeping current, then predict-then-observe with the virtual multimeter.
- **Misconception:** "Deep sleep makes the whole board use 10 µA."

**12.1.6 Battery life with sleep**
- **Goal:** Estimate battery life when a project spends part of its time asleep.
- **Key concept:** Average current = (awake current × awake time + sleep current × sleep time) ÷ total time. Battery life ≈ capacity ÷ average current, then allow about 80% for real-world losses. Example: awake at 100 mA for 5 seconds each minute, asleep at 8 mA the rest: average ≈ 15.7 mA. Recalls 4.2.1 and 4.2.2.
- **Analogy:** Working out a car's average speed over a journey with traffic lights.
- **Interaction:** Formula builder, then numeric entry for three duty patterns.
- **Misconception:** "Battery life is capacity divided by the awake current."

## Section 12.2: Capstone: the smart night-light

The capstone rebuilds the Electronics night-light (lesson 10.1.5: a light sensor divider, an LM358 comparator with a threshold potentiometer, an NPN transistor and an LED on batteries) around the ESP32. The comparator and its potentiometer become code; everything else returns, upgraded. Suggested pin plan: the light sensor divider (10 kΩ from 3V3, sensor to GND) on **GPIO 34** (ADC1, so Wi-Fi can stay on); the NPN transistor's base through 1 kΩ from **GPIO 25** (PWM); the LED with a 220 Ω resistor from the **5V** pin to the transistor's collector (about 12 to 13 mA at full brightness); an optional override button on **GPIO 4** to GND with INPUT_PULLUP; an optional OLED on GPIO 21 and 22. Each lesson is one stage, done in the simulator, with the real build as an optional bench task.

**12.2.1 The plan: what moves into code**
- **Goal:** Plan the smart night-light's blocks, pins and states.
- **Key concept:** Blocks (1.1.2): power, sense, decide, drive, connect. The comparator, threshold pot and hysteresis move into code; the divider and transistor stay. A pin plan (4.3.4) and a state diagram (10.1.2): DAY, NIGHT (light on, fading in), and TIMED OUT (on for the set time, then off until morning), plus a manual override.
- **Analogy:** Renovating a house: keep the walls that work, and replace the old fuse box with a smart one.
- **Interaction:** Pin picker **(new)** for the pin plan, then the schematic builder, adapted for state diagrams, graded on every state having its events and a way out.
- **Misconception:** "A smart version means starting again from nothing."

**12.2.2 Sense: reading the light properly**
- **Goal:** Read a steady, calibrated light level on an ADC1 pin.
- **Key concept:** analogReadMilliVolts on GPIO 34, averaged (7.2.3), mapped from calibrated dark and bright readings to 0 to 100 (7.3.3), with the divider chosen so dusk sits mid-range (7.3.1). Read every half second on a millis() timer.
- **Analogy:** The Electronics divider, with a thermometer's two calibration marks.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode: a `readLight()` function; then calibrate with the light slider.
- **Misconception:** "The raw reading is good enough to compare with a threshold." (It works on one sensor and fails on the next.)

**12.2.3 Drive: a light that fades**
- **Goal:** Drive the LED through the transistor with a smooth fade.
- **Key concept:** The NPN from 8.2.2, switched by PWM (8.1.4), with a perceptual fade (8.1.5) over a few seconds when night falls, done in small millis() steps, not a delay loop. Check the LED current and the base current against their limits. Recalls 6.2.3 and 7.1.4.
- **Analogy:** A theater's house lights dimming slowly before a show instead of snapping off.
- **Interaction:** Numeric entry (LED current from the 5V pin, base current), then ESP32 simulator **(new)**, Tweak mode: set the fade time and maximum brightness.
- **Misconception:** "Fading needs delay, so the night-light can't do anything else while it fades."

**12.2.4 Decide: states, hysteresis and a timer**
- **Goal:** Write the night-light's decision logic.
- **Key concept:** The state machine (10.1.4) with two thresholds (7.3.4), an "on for N hours" timer, and optionally a schedule from the internet time (11.3.1) that keeps it off during set hours. The override button (debounced, 5.3.2) forces the light on or off until the next change of state.
- **Analogy:** A careful house-sitter with written rules: lights on at dusk, off at midnight, and do what the owner says if they phone.
- **Interaction:** ESP32 simulator **(new)**, Blocks mode with a fast-forward clock and light slider; graded on behavior across a simulated day, night and button presses.
- **Misconception:** "One if statement is enough for a real night-light."

**12.2.5 Connect: the phone page**
- **Goal:** Show the light level on the phone and let the phone change the threshold.
- **Key concept:** Wi-Fi in station mode (11.1.3), a page showing the light level, the state and the threshold (11.2.3), a small form that sets the threshold with range checking (11.2.4), saved with Preferences (11.3.3), found at a `.local` name (11.2.2). The light keeps working if Wi-Fi drops (11.3.2). Home network only (11.2.5).
- **Analogy:** Adding an intercom to the house-sitter: you can ask how dark it is and change the rules from another room.
- **Interaction:** ESP32 simulator **(new)** with the phone panel: complete the handler functions; test with good and bad values and a router restart.
- **Misconception:** "Adding Wi-Fi means the night-light now depends on the internet."

**12.2.6 Power it, test it, choose the trade-offs**
- **Goal:** Finish the design: budget, battery, test plan and the trade-offs you chose.
- **Key concept:** The power budget (12.1.1): about 100 mA with Wi-Fi on, against about 16 mA for the Electronics version, so a 10,000 mAh power bank (roughly 6,000 mAh delivered at 5 V after conversion losses) lasts about two to three days rather than weeks. Options: Wi-Fi only in the evening; deep sleep during daylight with a check every few minutes (the phone page is unreachable while it sleeps, and a power bank may switch off, 12.1.2); or USB mains adapter power for a bedside light. A test plan: dark room, bright room, dusk wobble, button, router restart, power cut. Debug by blocks (10.3.3). There's no single right answer; write down which trade-offs you chose and why. Recalls 10.1.5.
- **Analogy:** The Electronics capstone's meal, now with a menu that changes with the season.
- **Interaction:** Multi-step numeric entry (battery life for three designs), ordering (the test plan), then multiple choice on trade-offs and the bench task.
- **Misconception:** "The smart version is better in every way than the comparator circuit." (It's more flexible and far hungrier. Choosing between them is the engineering.)

**Chapter 12 checkpoint:** 14 questions on current budgets, battery choices, brownouts, deep sleep and restarts, the board's sleep current, average-current battery life, and the capstone's design choices.

**Chapter 12 bench tasks (optional):**
- Measure your board's current with Wi-Fi off, with Wi-Fi on, and in deep sleep, with the multimeter in series in the USB or 5V supply. **Real world only.** (A USB current meter, a cheap inline gadget, makes this easier.)
- A sketch that wakes every minute, prints the light level and a wake count, and goes back to sleep.
- Build the smart night-light in the simulator, and pass the simulated day-and-night test.
- Build it for real on a breadboard, set the threshold from your phone, and run it overnight from a power bank. Record how long it lasted and compare with your estimate. **Real world only.**

---

# Appendix: Kit and software

Everything here is optional. The lessons need only the app; real-world bench tasks need a Mac with a USB port and the parts below. Most parts are already in the Electronics starter kit. Prices are rough, in US dollars, as of late 2026, and change often.

**New parts beyond the Electronics kit**

| Item | Notes | First used | Rough cost |
|---|---|---|---|
| ESP32 dev board | Original ESP32 (ESP32-WROOM-32 module), DevKitC-style, 30 or 38 pins. Check the listing says "ESP32", not S2, S3 or C3, if you want this course's pin numbers to match. Two-packs are common and give a spare. | Ch. 1 | $6 to $12 each |
| USB cable that carries data | Matches the board's socket (micro-USB or USB-C) and the Mac's (USB-C on recent Macs; use an adapter or a USB-C to micro-USB cable). Avoid "charging" cables. | Ch. 2 | $5 to $10 |
| Second breadboard | Many ESP32 boards are so wide they cover every hole on one side of a single breadboard. Two boards side by side, with the ESP32 straddling them, leave a free row on each side. | Ch. 2 | $5 |
| Jumper wires | Male-to-male, plus a few male-to-female for modules | Ch. 2 | $5 |
| I²C temperature and humidity module | AHT20 or SHT31 breakout, 3.3 V compatible, pull-ups fitted | Ch. 9 | $3 to $10 |
| 0.96-inch OLED, I²C, 128 × 64 | SSD1306 controller, 4 pins (VCC, GND, SCL, SDA) | Ch. 9 | $4 to $8 |
| MOSFET rated at low gate voltage | A small N-channel MOSFET with on-resistance specified at 2.5 V gate (for example AO3400 on a small adapter board), or a MOSFET module that states 3.3 V input. The kit's 2N7000 works for small loads only. | Ch. 8 | $3 to $8 |
| USB power bank | Any; one with a low-current or "always on" mode is better for sleep experiments | Ch. 12 | $10 to $25 |
| USB current meter (optional) | Plugs in between the power source and the cable and shows current | Ch. 12 | $8 to $15 |

**Already in the Electronics kit:** multimeter, breadboard, LEDs, resistors (220 Ω, 330 Ω, 1 kΩ, 10 kΩ, 100 kΩ), push-buttons, 10 kΩ potentiometer, light-dependent resistor, NPN transistors, 2N7000, 1N4007 and 1N4148 diodes, 100 nF and electrolytic capacitors, small DC motor, 5 V relay, 4 × AA holder.

Expect about $25 to $50 beyond the Electronics kit, depending on what you add.

**Software (all free)**

| Item | Notes |
|---|---|
| Arduino IDE (version 2) | For macOS. Writing, compiling, uploading and the Serial Monitor. |
| ESP32 board package by Espressif | Installed from the IDE's Boards Manager. If it isn't listed, Espressif's documentation gives the address to add in the IDE's settings. This course assumes version 3 or later. |
| USB driver | Usually not needed on recent macOS. If no port appears with a known-good data cable, install the driver for your board's USB chip (often a CP210x or CH340) from the chip maker. |
| Libraries | WiFi, WebServer, ESPmDNS and Preferences come with the ESP32 package. Install a library for your sensor (AHT20 or SHT31) and one for the SSD1306 display from the Library Manager. |
| Safari on the iPhone | For the phone page. Nothing to install. |

**Safety summary**

- USB power (5 V) and the ESP32's 3.3 V are low-risk to touch. The risks are to the board, not to you: 5 V or more on a pin, a pin shorted to ground, power fed backward.
- **Never connect anything to mains** (wall power), including through a relay. Recalls 8.3.6.
- Batteries: check polarity before connecting, never short a battery, and use one power source at a time unless the board's design allows more.
- Lithium cells only with a proper charger and protection board; never puncture, crush or overheat them. Recalls 2.2.7.
- Keep the Electronics circuits' 6 V and 9 V supplies away from the ESP32's pins unless there's a divider, a transistor or a level shifter in between.
- Unplug before rewiring. Most dead boards die during wiring changes made with the power on.

---

# Decisions for you

1. **Code is taught as it goes.** As you chose (course map, note 1), no Programming Fundamentals course is required first. Three chapters (3, 6 and 10's first section) teach code, always tied to a part on the board. This makes the subject about 129 lessons. The course map's prerequisite table still lists Programming Fundamentals as required for Embedded Systems and would need updating to match.
2. **Arduino-style C++ in the Arduino IDE** is the default. The alternative is **MicroPython**: shorter, friendlier code that can be typed and run line by line without a compile step, at the cost of speed, fewer ready-made libraries for some parts, and less overlap with the C++ subject later. The lessons' ideas (pins, timing, ADC, buses, states) are the same either way; the code would change.
3. **The original ESP32** on a DevKitC-style board. The ESP32-S3 and C3 are newer and have USB built into the chip, but different pin numbers and limits. Sticking to one board keeps every pin number in the lessons correct. If you already own a different variant, the pin picker and pinout could be made switchable later.
4. **Three new interaction types:** the ESP32 simulator, the code reader and the pin picker. The simulator is the largest build item for this subject; about 50 lessons use it. Until it exists, those lessons could use the code reader plus recorded animations.
5. **No typing of code on the phone.** Code is assembled from blocks of real code and edited by tapping values. On the iPad or Mac, a typed editing mode could be added later. Say if you'd like that sooner.
6. **Board package version 3 or later** is assumed (it renamed some PWM functions). Lessons mention the older names in "Go deeper" only.
7. **The capstone's power.** The plan defaults to a USB power bank, with an honest estimate of two to three days, and treats the battery-life trade-off as part of the design. The alternative is to power the capstone from a USB wall adapter and treat battery operation as an optional extension.
8. **Size:** 129 lessons, roughly 8 to 9 hours. If you want to reach the capstone sooner, the natural trims are Section 9.3 (SPI and choosing a bus), Section 10.2 (interrupts) and lesson 11.3.4 (Bluetooth), about 7 lessons in all, none of which the capstone needs.
9. **Safety stance.** The course never switches mains, even through a relay, and treats lithium cells as an advanced, optional choice. Say if you'd like either relaxed later with its own safety lessons.
