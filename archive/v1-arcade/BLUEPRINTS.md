# NYS P-12 Mechanics-First Educational Game Suite — Blueprints

Design principle: **zero trivia, zero quiz pop-ups, zero multiple-choice gates.** Every game is a real interactive system where the domain's underlying rules *are* the game physics. Solving a puzzle requires discovering and exploiting the real concept.

---

## 1. Geometry — Refraction Rig *(Status: Playable v1 Slice)*

- **NYS Alignment:** NYS Next Generation Mathematics Learning Standards — Geometry
  - `GEO-G.CO.1` — Precise definitions of angle, circle, perpendicular line, parallel line, and line segment.
  - `GEO-G.CO.5` — Geometric transformations (reflections) specifying sequences that map one figure onto another.
  - `GEO-G.CO.9` — Prove and apply theorems about lines and angles (vertical angles, complementary/supplementary pairs, alternate interior angles across parallel lines cut by a transversal).
  - `GEO-G.SRT.2` & `GEO-G.SRT.5` — Similarity transformations (AA similarity) and proportional side-length relationships in right triangles.
  - `GEO-G.GPE.5` — Slope criteria for parallel and perpendicular lines in coordinate geometry.
  - `GEO-G.C.2` — Relationships among inscribed angles, radii, and chords in a circle (radial normal perpendicular to tangent; congruent chords subtend congruent central angles).
- **Core Loop:** Place, slide, and rotate mirrors, beam splitters, and aim guides on a dark blueprint optical bench. Real-time multi-bounce raycasting traces exact light paths through walls, apertures, and circular chambers to energize all target receivers simultaneously.
- **How the Mechanic Teaches:**
  - Rotating a mirror by $\Delta\theta$ rotates the reflected ray by $2\Delta\theta$; live toggleable geometry overlays draw the surface normal, congruent incidence/reflection arcs ($\theta_i = \theta_r$), complementary grazing angles, similar-triangle legs, and circle radii.
  - Players physically *see* why parallel mirrors keep rays parallel, why a floor bounce between heights $h_1$ and $h_2$ splits the baseline in ratio $h_1 : h_2$, and why any chord reflected inside a circular chamber steps around the perimeter in congruent chords.
- **Accuracy Guardrails:**
  - Exact floating-point 2D ray-segment and ray-circle intersections ($\mathbf{r} = \mathbf{d} - 2(\mathbf{d}\cdot\mathbf{n})\mathbf{n}$). No "magnetic aim-assist" that bends rays toward targets illegally; targets have explicit, honest physical receiver apertures.
  - All angle readouts are computed directly from the active ray vectors and surface normals, never hard-coded strings.

---

## 2. Music Theory — Tension Loom *(Status: Playable v1 Slice)*

- **NYS Alignment:** NYS P-12 Learning Standards for the Arts — Music (High School Proficient / Accomplished)
  - `MU:Cr1.1.T.HSIa` / `MU:Cr2.1.C.HSIa` — Generate and organize melodic, rhythmic, and harmonic ideas using standard notation and functional harmony.
  - `MU:Pr4.2.C.HSIa` — Analyze how musical structure (intervals, chord qualities, cadences, meter) informs performance and phrasing.
  - `MU:Re7.2.C.HSIa` — Explain how harmonic tension, resolution, and rhythmic subdivision create expressive effect.
- **Core Loop:** A tactile Web Audio step-sequencer and harmonic loom where interlocking gears/bridges only lock and advance when intervals, voice-leading motions, and cadences match real tonal stability rules (e.g., resolving a tritone inside $V^7$ outward/inward to $I$, avoiding parallel fifths in contrapuntal bridges, matching polyrhythmic ratios).
- **How the Mechanic Teaches:** Players hear every interval and chord live via clean Web Audio synthesis while visual tension gauges bend physically under dissonance (2nds, 7ths, tritones) and snap taut on consonance (3rds, 5ths, octaves, authentic cadences).
- **Accuracy Guardrails:**
  - Equal-temperament and optional just-intonation frequency tables generated mathematically ($f = 440 \cdot 2^{(n-69)/12}$).
  - Strict voice-leading validator checking real pitch classes, inversion figures, and chord-tone membership rather than simplified single-key lookup hacks.

---

## 3. Chemistry — Bond Forge *(Status: Playable v1 Slice)*

- **NYS Alignment:** New York State Science Learning Standards (NYSSLS) — High School Chemistry
  - `HS-PS1-1` — Use the periodic table as a model to predict relative properties of elements based on valence electron patterns.
  - `HS-PS1-2` — Construct and revise explanations for outcomes of simple chemical reactions based on outermost electron states.
  - `HS-PS1-4` — Develop a model illustrating that release or absorption of energy from a chemical reaction system depends on changes in total bond energy.
  - `HS-PS1-7` — Use mathematical representations to support the claim that atoms, and therefore mass, are conserved during a chemical reaction.
- **Core Loop:** Drag atoms onto a reaction workbench, snap valence electron pairs into single/double/triple covalent bonds or ionic transfers, and adjust chamber temperature/pressure to cross activation energy barriers and balance multi-molecule reactions without leftover unbonded atoms.
- **How the Mechanic Teaches:** Valence slots physically determine bonding capacity (Carbon = 4, Nitrogen = 3 + lone pair, Oxygen = 2 + 2 lone pairs, Hydrogen = 1); mass conservation is enforced because atoms can never be created or destroyed—only rearranged to balance products.
- **Accuracy Guardrails:**
  - Enforce real octet/duet rules, formal charge awareness, electronegativity thresholds for ionic vs. polar/nonpolar covalent bonds, and accurate stoichiometric coefficients.
  - Exothermic vs. endothermic enthalpy shifts computed from real average bond dissociation energies ($\Delta H \approx \sum E_{\text{broken}} - \sum E_{\text{formed}}$).

---

## 4. English — Redline Desk *(Status: Playable v1 Slice)*

- **NYS Alignment:** NYS Next Generation English Language Arts Learning Standards (Grades 9–12)
  - `9-10R6` / `11-12R6` — Analyze how authors use rhetoric, tone, and point of view to advance purpose.
  - `9-10R8` / `11-12R8` — Delineate and evaluate an argument and specific claims, assessing whether reasoning is valid and evidence is relevant and sufficient; identify false statements and fallacious reasoning.
  - `9-10W1` / `11-12W1` — Write and revise arguments to support claims with clear reasons and relevant evidence while maintaining formal tone and addressing counterclaims.
- **Core Loop:** *Papers, Please*-style editorial desk under deadline pressure. Inspect incoming speeches, op-eds, and investigative drafts; underline logical fallacies (straw man, ad hominem, false dilemma, hasty generalization), unsupported claims, or jarring tone shifts; pick sharper revisions and publish to watch how public response and story threads branch.
- **How the Mechanic Teaches:** Players learn rhetorical precision by seeing the concrete consequence of letting a circular claim, cherry-picked statistic, or hostile tone slip into print versus tightening the argument.
- **Accuracy Guardrails:**
  - Distinguish real informal fallacies from merely unpopular opinions—every flagged passage must clearly demonstrate the named rhetorical flaw with verifiable textual evidence in the attached dossier.

---

## 5. World History — Crossroads Ledger *(Status: Playable v1 Slice)*

- **NYS Alignment:** NYS K-12 Social Studies Framework — Global History & Geography I & II (Grades 9–10)
  - `9.4` — Rise of Transregional Trade Networks (Silk Road, Indian Ocean, Trans-Saharan routes).
  - `9.10` — Interactions and Disruptions (Age of Exploration, Columbian Exchange, shifting maritime empires).
  - `10.3` — Causes and Effects of the Industrial Revolution (resource geography, urbanization, global trade shifts).
  - **Enduring Issues:** Impact of Geography, Interconnectedness, Power, Scarcity, Innovation.
- **Core Loop:** Run a frontier caravan hub or port city across historical eras. Route goods, manage grain/silver reserves, negotiate tariffs, and adapt to real seasonal monsoon winds, mountain passes, plague quarantines, and imperial border realignments.
- **How the Mechanic Teaches:** Geography and historical constraints drive every strategic decision—e.g., Indian Ocean voyages must time southwest/northeast monsoon reversals; Silk Road hubs thrive or wither as nomadic confederations or maritime alternatives shift chokepoints.
- **Accuracy Guardrails:**
  - Ground trade commodities, currencies, technologies, and geopolitical actors in accurate historical centuries (no anachronistic goods or fictionalized "generic medieval" blends).
  - Cite primary-source constraints and historical context in post-era ledger summaries.

---

## 6. Spanish — Sin Subtítulos *(Status: Playable v1 Slice)*

- **NYS Alignment:** NYS Learning Standards for World Languages (Revised 2021) — Checkpoints A, B, and C
  - **Standard 1 (Interpretive Communication):** Understand, interpret, and analyze spoken/written Spanish in authentic everyday contexts.
  - **Standard 2 (Interpersonal Communication):** Interact and negotiate meaning in spontaneous spoken/written conversations.
  - **Standard 3 (Presentational Communication):** Communicate information clearly for specific audiences and purposes.
  - **Standard 4 (Cultural Comparisons & Products/Practices):** Navigate real-world Hispanic cultural norms (register *tú/usted*, regional vocabulary, polite requests).
- **Core Loop:** Zero-English-subtitles errand and mystery vignettes (train station ticket window, neighborhood market, café, lost-luggage desk). Compose or assemble natural Spanish responses; there is no red-X "wrong answer" screen—NPCs react believably to what you actually said (e.g., answering *embarazada* instead of *avergonzada*, or confusing *para*/*por* or preterite/imperfect) until you negotiate meaning cleanly.
- **How the Mechanic Teaches:** Real communicative competence comes from noticing misunderstandings in context, picking up visual/environmental cues (signs, timetables, receipts), and adjusting vocabulary, tense, and register naturally.
- **Accuracy Guardrails:**
  - Natural, idiomatic Spanish vetted for accurate gender/number agreement, authentic regional usage (noting dialect where relevant), and realistic pragmatic register (*tú* vs. *usted*).
