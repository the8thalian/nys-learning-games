# NYS Learning Games — Redesign Blueprints

This document replaces the archived `v1-arcade` prototypes (`archive/v1-arcade/`).

## Post-Mortem: Why `v1-arcade` Missed the Mark

The first build treated six school subjects as skins on top of arcade loops:

- **Geometry** turned into a top-down shooter where players eyeballed rebounds around enemy turrets instead of constructing geometric relationships.
- **Music Theory** turned into a lane-matching rhythm game where players watched labels scroll past instead of listening for intervals, tension, or voice leading.
- **Chemistry** turned into dragging loose spheres together under a pressure bar instead of balancing atoms, mass, and reaction energy.
- **World History** turned into steering a dot away from chasing red triangles instead of weighing real historical constraints and trade-offs.
- **English** turned into speed-clicking headlines on a conveyor belt instead of examining evidence and building arguments.
- **Spanish** turned into fetching four color-coded icons instead of deducing word meaning and sentence structure from context.

## Design Rules for v2

1. **The academic rule is the puzzle.** No enemy HP bars, dashes, conveyor rushes, or reflex timers. Difficulty comes from real subject constraints and clear cause-and-effect.
2. **One deep game at a time.** Build one finished, playable flagship title first. Keep the other five designs here until the first game holds up on its own.
3. **Discovery over explanation.** Introduce one rule per stage so players figure it out by testing the world.
4. **Causal failure feedback.** When an attempt fails, the simulation shows why: an unbalanced scale tips with leftover atoms, a listener acts on the wrong Spanish word, a geometric line fails to lock to a constraint, or a council member pokes a hole in an unstated assumption.
5. **Field Codex.** After a player discovers and applies a rule, a short entry (1–2 sentences plus the NYS standard code) logs into a quiet notebook for reference. Never block play with trivia pop-ups.
6. **Subject-appropriate craft.** Match palette, typography, layout, and restrained procedural Web Audio to the subject (daylight station tiles, drafting vellum, lab glassware, newsprint desk) rather than reusing dark neon templates. Avoid decorative UI clutter, fake telemetry, emojis, and empty copy.

---

## The Six Redesigned Games

### 1. Spanish — *Sin Subtítulos*
- **Genre:** Context-deduction mystery (inspired by *Chants of Sennaar*).
- **NYS Standards:** NYS Learning Standards for World Languages (Revised 2021), Checkpoints A–C, Standards 1–4.
- **Core Loop:** Move through illustrated, zero-English everyday scenes (train station, neighborhood café, lost-and-found counter). Observe what characters do, inspect signs, schedules, menus, and props, and record guessed meanings for unfamiliar words and verb forms in a pocket **Dictionary Codex**. Entries confirm automatically when you use those words in dialogue and the conversation works.
- **Causal Failure:** Picking a false cognate (*carpeta*, *embarazada*, *asistir*), the wrong tense (preterite vs. imperfect), or the wrong register produces a believable misunderstanding from the other person rather than an error buzzer.
- **Visual & Audio Mood:** Sunlit station tile, warm café wood and chalkboards, muted ink linework; subtle ambient café clink, distant train announcements, paper flip when opening the codex.

### 2. Chemistry — *Bond Forge*
- **Genre:** Molecular construction and reaction-balancing lab (inspired by *Opus Magnum*).
- **NYS Standards:** NYSSLS High School Chemistry (`HS-PS1-1`, `HS-PS1-2`, `HS-PS1-4`, `HS-PS1-7`).
- **Core Loop:** Build molecules from atoms using real valence and octet rules, then set reactant and product ratios across a live conservation-of-mass balance scale. Adjust temperature, pressure, and catalysts to cross activation thresholds and observe bond breaking (energy in) vs. bond forming (energy out) shift enthalpy (`ΔH`) in real time.
- **Causal Failure:** Leftover atoms physically tilt the balance beam and refuse to clear the reaction vessel; over-bonded atoms reject extra links; reactions below activation energy stall without igniting.
- **Visual & Audio Mood:** Bright, clean benchtop glassware, brass balance arm, crisp chemical notation, calibrated thermometer; soft glass taps, gentle burner hiss, quiet chime when mass balances.

### 3. English — *Redline Desk*
- **Genre:** Rhetorical casework and public hearing desk (inspired by *Papers, Please* and courtroom sims).
- **NYS Standards:** NYS Next Generation ELA Learning Standards, Grades 9–12 (`9-10R6`, `9-10R8`, `11-12R8`, `11-12W1`).
- **Core Loop:** Work at a calm, high-stakes editorial and hearing desk with no conveyor belt. Read a draft speech or report alongside primary records and witness accounts. Highlight specific fallacies, unsupported jumps, or loaded phrasing, then construct a replacement by pairing **Claim + Evidence + Reasoning**. Present the revised piece to decision-makers who respond directly to what you left in or fixed.
- **Causal Failure:** A skeptic or board member quotes your exact weak sentence back to you and names the flaw in plain speech (e.g., citing the missing third option against a false dilemma or pointing to the 1-of-18 sample size).
- **Visual & Audio Mood:** Warm desk paper, manila source folders, red editorial pencil, clean serif body text; paper rustle, pencil scratch, subtle gavel/chair shift during hearings.

### 4. Music Theory — *Tension Loom*
- **Genre:** Interactive ear-training and harmony restoration puzzle.
- **NYS Standards:** NYS P-12 Arts Standards — Music (`MU:Cr1.1`, `MU:Cr2.1`, `MU:Pr4.2`, `MU:Re7.2`).
- **Core Loop:** Restore incomplete or broken musical phrases directly on a playable keyboard and harmonic wheel—no scrolling rhythm lanes. Listen to a reference interval or harmonic progression, place the missing pitches, resolve dissonant tendency tones (such as V7 tritones), fix parallel fifths or awkward leaps in voice leading, and complete authentic, half, and deceptive cadences with immediate polyphonic playback.
- **Causal Failure:** Unresolved tritones sustain visibly as tense beats in the waveform; parallel fifths highlight the two colliding voices on playback so you hear why voice independence collapsed.
- **Visual & Audio Mood:** Warm wood-and-ivory acoustic studio, subtle oscilloscope trace of live intervals, clear notation; warm electric piano / plucked string synthesis via Web Audio.

### 5. World History — *Crossroads Ledger*
- **Genre:** Primary-source policy and consequence simulation (inspired by *Reigns* / *Mini Metro* constraint thinking).
- **NYS Standards:** NYS K-12 Social Studies Framework, Global History & Geography I & II (`9.4`, `9.10`, `10.3`, Enduring Issues).
- **Core Loop:** Govern a historical crossroads across a sequence of dispatches (Silk Road oasis governor in 1285, Calicut monsoon port administrator in 1498, Manchester municipal board in 1848). Weigh competing petitions from merchants, guilds, farmers, and rulers while tracking food, silver, civic stability, and enduring issues (trade networks, scarcity, power, environmental impact). Each era closes with a concise **Actual History Comparison** contrasting your outcomes with what happened historically.
- **Causal Failure:** Taxing caravans too hard reroutes trade around your city next season; ignoring monsoon timing strands ships in harbor; suppressing factory reforms triggers walkouts that stall coal and textile output.
- **Visual & Audio Mood:** Aged cartographic ink on linen paper, hand-drawn trade map that updates between seasons, wax-sealed dispatches; subtle parchment turn, distant harbor/rail ambience, quiet ink stamp.

### 6. Geometry — *Drafting Table*
- **Genre:** Geometric construction and proof puzzle (inspired by *Euclidea*).
- **NYS Standards:** NYS Next Generation Mathematics — Geometry (`GEO-G.CO.1`, `GEO-G.CO.5`, `GEO-G.CO.9`, `GEO-G.SRT.2`, `GEO-G.C.2`).
- **Core Loop:** Work on a tactile drafting board using straightedge, compass, perpendicular/parallel ruler, angle bisector, and circle chords to build exact geometric figures (equilateral triangle, perpendicular bisector, inscribed circle, parallel transversal, similar-triangle scaling). Test your construction by dragging a free vertex: valid constructions hold their relationships under perturbation.
- **Causal Failure:** Eyeballed lines visibly drift and break symmetry when the test vertex moves, highlighting which constraint (congruence, parallelism, tangency) failed to hold.
- **Visual & Audio Mood:** Crisp architectural vellum or blueprint drafting board, weighted brass compass arm, sharp graphite arcs and construction ticks; quiet compass pivot click, pencil sweep, clean lock tone when a proof holds under drag-testing.
