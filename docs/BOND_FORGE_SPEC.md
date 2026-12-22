# Bond Forge — 5-Stage Design Spec

**Subject:** Chemistry  
**Alignment:** NYSSLS High School Chemistry (`HS-PS1-1`, `HS-PS1-2`, `HS-PS1-4`, `HS-PS1-5`, `HS-PS1-7`)  
**Inspiration:** *Opus Magnum* (tactile molecular construction + physical apparatus feedback)

---

## Core Loop

Bond Forge splits cleanly across two physical lab apparatuses on a daylight stoneware workbench:

1. **Molecular Bench (Stages 1–2):** Construct target molecules by connecting atoms (`H`, `O`, `N`, `C`) via click-click or drag between atoms. Clicking an existing covalent bond cycles single (`—`), double (`=`), and triple (`≡`) shared electron pairs. Right-clicking removes a bond.
2. **Balance Scale & Calorimeter (Stages 3–5):** Adjust reactant and product stoichiometry coefficients (`1–6`) on a live brass two-pan analytical balance, set burner temperature (`°C`), toggle a catalyst plate when available, and run the reaction while watching real bond-breaking vs. bond-forming energy (`ΔH`) on the reaction-coordinate chart and thermometer.
3. **Lab Codex:** Completing a stage stamps the underlying chemical law into the quiet Lab Codex notebook alongside its NYSSLS standard code.

---

## Stage-by-Stage Learning Curve

### Stage 1 — Valence & Octet/Duet (`H₂O` and `NH₃`)
- **Rule Introduced:** Atoms share valence electrons to fill their outer shell (`H` needs 1 bond / duet; `O` needs 2 bonds / octet; `N` needs 3 bonds / octet).
- **Task:** Construct Water (`H—O—H`), then Ammonia (`NH₃`).
- **Causal Failure Feedback:**
  - Trying to attach a bond to an already saturated atom (`H` with 1 bond, `O` with 2) physically rejects the link and explains the outer-shell limit.
  - Testing an incomplete molecule highlights the jittering unpaired electrons on the unsatisfied atom.
- **Codex Entry (`HS-PS1-1`):** Valence electrons determine how many covalent bonds each main-group nonmetal forms to reach a full outer shell.

### Stage 2 — Multiple Covalent Bonds (`CO₂` and `HCN`)
- **Rule Introduced:** When fewer partner atoms are present than open valence slots, atoms share 2 or 3 pairs of electrons (double `=` and triple `≡` bonds).
- **Task:** Construct Carbon Dioxide (`O=C=O`), then Hydrogen Cyanide (`H—C≡N`).
- **Causal Failure Feedback:**
  - Connecting `O—C—O` with single bonds leaves 2 unpaired electrons on Carbon and 1 on each Oxygen; testing highlights those leftover radicals instead of passing.
- **Codex Entry (`HS-PS1-1 · HS-PS1-2`):** Double and triple covalent bonds satisfy the octet rule when atoms share two or three electron pairs; higher bond order increases bond strength.

### Stage 3 — Conservation of Mass (`2 H₂ + O₂ → 2 H₂O`)
- **Rule Introduced:** Chemical reactions rearrange existing atoms without creating or destroying matter; total mass and per-element counts must match across reactants and products.
- **Task:** Level the brass analytical balance (`4 H, 2 O` on both pans; `36 amu = 36 amu`), raise the burner above `500 °C` activation energy, and run the synthesis.
- **Causal Failure Feedback:**
  - Unbalanced ratios physically tilt the brass balance beam and list leftover atoms on the imbalanced side.
  - Balanced ratios with non-reduced multiples (e.g. `4 H₂ + 2 O₂ → 4 H₂O`) balance the scale but prompt reducing coefficients to the simplest whole-number ratio.
  - Running below `500 °C` causes molecules to collide without reacting.
- **Codex Entry (`HS-PS1-7`):** In a balanced chemical equation, every element has identical atom counts on both sides, conserving total mass.

### Stage 4 — Bond Energy & Exothermic Combustion (`CH₄ + 2 O₂ → CO₂ + 2 H₂O`)
- **Rule Introduced:** Breaking reactant bonds absorbs energy (`+kJ`); forming stronger product bonds releases energy (`−kJ`). Net `ΔH = Σ(broken) − Σ(formed)`.
- **Task:** Balance methane combustion (`1 CH₄ + 2 O₂ → 1 CO₂ + 2 H₂O`), heat past `600 °C` ignition energy, and observe `ΔH = −802 kJ/mol` drive the calorimeter thermometer upward.
- **Causal Failure Feedback:**
  - Leaving `O₂` at `1` tilts the scale (`2 O` vs `4 O`) and stalls ignition.
  - Heating below `600 °C` shows the activation hill blocking the reaction path.
- **Codex Entry (`HS-PS1-4 · HS-PS1-7`):** Combustion is exothermic (`ΔH < 0`) because forming strong `C=O` and `O—H` product bonds releases more energy than breaking `C—H` and `O=O` reactant bonds absorbs.

### Stage 5 — Triple-Bond Barrier & Catalysts (`N₂ + 3 H₂ → 2 NH₃`)
- **Rule Introduced:** Breaking the `N≡N` triple bond (`945 kJ/mol`) creates an activation barrier (`850 °C`) higher than the bench burner's `700 °C` ceiling. Adding an **Iron (`Fe`) Catalyst** provides a lower-energy pathway (`450 °C`) without altering overall `ΔH` (`−92 kJ/mol`) or being consumed.
- **Task:** Balance nitrogen and hydrogen (`1 N₂ + 3 H₂ → 2 NH₃`), engage the Iron (`Fe`) catalyst plate to lower the energy hill, heat to `≥ 450 °C`, and synthesize ammonia.
- **Causal Failure Feedback:**
  - Turning the burner all the way to `700 °C` without the catalyst still fails to clear the `850 °C` uncatalyzed barrier—visually demonstrating why the catalyst is required.
- **Codex Entry (`HS-PS1-4 · HS-PS1-5`):** A catalyst lowers activation energy (`Ea`) by offering an alternate reaction pathway, speeding a reaction without changing net enthalpy (`ΔH`) or being used up.

---

## Visual & Audio Direction

- **Palette:** Daylight stoneware lab bench (`#F3F0E8`), warm card surface (`#FBF9F4`), dark graphite ink (`#1E242B`), brushed brass (`#9E7B3B`), cobalt glassware (`#23557A`), terracotta flame (`#C45B3B`), olive/lab emerald (`#2B634E`).
- **Audio (`Web Audio API`):** Crisp glass tap on atom placement/bonding, brass weight clink on stoichiometric dials, subtle spark/warmth swell on reaction completion, gentle wood/glass buzz on rejected bonds. Toggleable mute (`M`).
