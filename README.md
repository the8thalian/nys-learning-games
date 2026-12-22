# NYS Learning Games

A 6-subject, mechanics-first educational game suite aligned to New York State (NYS) P-12 Learning Standards. Each game teaches directly through real subject rules, causal in-world feedback, restrained procedural Web Audio, and a growing Field Codex—with no arcade filler, trivia quizzes, or dark-neon UI clutter.

## Playable Games (All 6 Subjects)

Switch between all six subjects from the top-left menu bar:

1. **Spanish — *Sin Subtítulos*** (`src/games/sin-subtitulos/`)  
   Zero-English illustrated scenes (*Chants of Sennaar*-inspired) with inspectable props, phrase composition, believable misunderstandings, and a self-verifying Pocket Dictionary Codex. *(NYS World Languages 2021, Checkpoints A–C)*
2. **Chemistry — *Bond Forge*** (`src/games/bond-forge/`)  
   Molecular construction bench (valence, octet/duet, double & triple bonds) plus an animated brass analytical balance scale, reaction-coordinate energy chart, calorimeter thermometer, and Iron catalyst activation barrier. *(NYSSLS HS-PS1-1/2/4/5/7)*
3. **English — *Redline Desk*** (`src/games/redline-desk/`)  
   Calm rhetorical hearing desk: inspect draft articles alongside primary dossiers, flag logical fallacies and register breaks, assemble Claim + Evidence + Reasoning revisions, and answer live hearing challenges. *(NYS ELA 9-10R6/R8, 11-12R8/W1)*
4. **Music Theory — *Tension Loom*** (`src/games/tension-loom/`)  
   Playable studio keyboard with staff notation and live acoustic waveform oscilloscope: lock intervals by ear, transform triad quality, resolve V7 tritones, complete authentic cadences, and fix parallel fifths. *(NYS Music MU:Cr1.1/2.1, Pr4.2, Re7.2)*
5. **World History — *Crossroads Ledger*** (`src/games/crossroads-ledger/`)  
   Primary-source policy dispatches across Samarkand (1285), Calicut (1498), Malacca (1505), and Industrial Britain (1838–1848) with live cartographic map outcomes and Actual History Comparisons. *(NYS Social Studies 9.4, 9.10, 10.3, Enduring Issues)*
6. **Geometry — *Drafting Table*** (`src/games/drafting-table/`)  
   Euclidean straightedge-and-compass construction board (*Euclidea*-inspired) with exact intersection snapping and live drag-test proof perturbation across 5 classical constructions. *(NYS Geometry GEO-G.CO.1/5/9/12, GEO-G.C.2)*

## Running Locally

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5176
npm run build
```

## Docs & Archive

- `docs/REDESIGN_BLUEPRINTS.md` — Full redesign principles and subject blueprints.
- `docs/SIN_SUBTITULOS_SPEC.md` & `docs/BOND_FORGE_SPEC.md` — Detailed 5-stage specs.
- `archive/v1-arcade/` — Archived v1 prototypes retained strictly as a post-mortem.
