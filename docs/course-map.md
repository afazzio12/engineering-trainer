# Course Map

The full catalog: 20 subjects in four tracks. This file lists subjects and how they depend on each other. Five subjects are planned in detail so far: **Electronics** (built; see [electronics-curriculum.md](electronics-curriculum.md)), and **Embedded Systems**, **Physics**, **PCB Design** and **3D Printing**, drafted for review (see [embedded-systems-curriculum.md](embedded-systems-curriculum.md), [physics-curriculum.md](physics-curriculum.md), [pcb-design-curriculum.md](pcb-design-curriculum.md) and [3d-printing-curriculum.md](3d-printing-curriculum.md)).

---

## Catalog

### Start Here
1. **Electronics** (the pilot)
2. **Embedded Systems**

### Build On It
3. **Semiconductors**
4. **Physics**
5. **Computer Architecture**
6. **PCB Design**
7. **Robotics**
8. **RF and Wireless**
9. **Digital Logic**
10. **3D Printing**

### Go Deep
11. **Calculus I**
12. **Calculus II**
13. **Calculus III**
14. **AI and Machine Learning**
15. **Circuit Analysis**
16. **Analog Electronics**
17. **Power Electronics**

### Programming
18. **Programming Fundamentals**
19. **Python**
20. **C++**

---

## Prerequisites

**Required** means the subject assumes it. **Helpful** means it makes things easier but the subject will re-teach what it needs. "None" means the subject starts from zero, assuming only everyday arithmetic.

| Subject | Required first | Helpful |
|---|---|---|
| **Electronics** | None | |
| **Programming Fundamentals** | None | |
| **3D Printing** | None | |
| **Calculus I** | None (basic algebra is refreshed inside it) | Physics |
| **Physics** | None | Calculus I, for the later chapters |
| **Embedded Systems** | Electronics (Chapters 1 to 7) | Programming Fundamentals, C++ |
| **Digital Logic** | Electronics (Chapters 1 to 3 and 7) | Programming Fundamentals |
| **Python** | Programming Fundamentals | |
| **C++** | Programming Fundamentals | Python |
| **Semiconductors** | Electronics (through Chapter 7) | Physics |
| **Computer Architecture** | Digital Logic; Programming Fundamentals | C++, Embedded Systems |
| **PCB Design** | Electronics (all) | Embedded Systems |
| **Robotics** | Embedded Systems; Programming Fundamentals | Physics, 3D Printing, Python or C++ |
| **RF and Wireless** | Electronics (all, especially Chapter 8); Physics | Circuit Analysis, Calculus I |
| **Calculus II** | Calculus I | |
| **Calculus III** | Calculus II | |
| **Circuit Analysis** | Electronics (all); Calculus I | Calculus II |
| **Analog Electronics** | Electronics (all); Semiconductors; Circuit Analysis | |
| **Power Electronics** | Circuit Analysis; Semiconductors; Analog Electronics | Embedded Systems |
| **AI and Machine Learning** | Python; Calculus I | Calculus III |

### The same thing as chains

```
Electronics ──┬─► Embedded Systems ──► Robotics
              ├─► Digital Logic ─────► Computer Architecture
              ├─► Semiconductors ──┐
              ├─► PCB Design       ├─► Analog Electronics ──► Power Electronics
              ├─► Circuit Analysis ┘
              └─► RF and Wireless

Programming Fundamentals ──┬─► Python ──► AI and Machine Learning
                           ├─► C++
                           ├─► Embedded Systems (helpful, not required)
                           └─► Computer Architecture

Calculus I ──► Calculus II ──► Calculus III
     ├─► Circuit Analysis
     └─► AI and Machine Learning

Physics ──► RF and Wireless

3D Printing (stands alone; feeds Robotics)
```

---

## Suggested starting order

1. **Electronics**, with **Programming Fundamentals** alongside or straight after. They do not depend on each other and make a good pair: one for the hardware, one for the code.
2. **Embedded Systems**, where the two meet.
3. From there, follow interest: **Digital Logic** and **Computer Architecture** toward how computers work; **Robotics** and **3D Printing** toward building things that move; **Calculus I** and **Circuit Analysis** toward the rigorous side.

---

## Notes and open questions

1. **Embedded Systems is listed under "Start Here" but needs some programming.** Decided: Embedded Systems teaches the code it needs as it goes, from zero, built around the ESP32. Programming Fundamentals is helpful but not required. This keeps it a true starting point but makes the subject longer.

2. **Electronics overlaps on purpose with three Go Deep subjects.** The pilot has chapters on circuit analysis, analog and power. The split:
   - *Electronics* teaches these at the level of intuition and arithmetic: enough to read, build and debug simple circuits.
   - *Circuit Analysis*, *Analog Electronics* and *Power Electronics* return to them with systematic methods and calculus: enough to design and predict.

3. **AI and Machine Learning leans on math that is not in the catalog.** It needs linear algebra (vectors and matrices) and basic probability and statistics. Options: add a "Linear Algebra" and a "Probability and Statistics" subject to Go Deep, or teach the essentials inside the AI subject. Adding them is cleaner.

4. **There is no algebra refresher subject.** Electronics teaches the little algebra it needs inside its lessons (rearranging a three-term formula). Calculus I will need more. A short "Math Foundations" subject under Start Here would cover that; otherwise Calculus I opens with a review chapter.

5. **Physics is broad.** For this catalog, the parts that matter most are mechanics (for Robotics), electricity and magnetism (for Semiconductors and RF), and waves (for RF). It may be worth splitting later.
