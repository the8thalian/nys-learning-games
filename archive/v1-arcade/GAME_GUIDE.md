# NYS Learning Games — Complete Game Suite Guide

A **6-subject, mechanics-first educational action-game suite** aligned to **New York State (NYS) P-12 Learning Standards**. Every title launches directly into a full-viewport (`100vw × 100vh`) real-time HTML5 Canvas game with procedural Web Audio synthesis and zero external image or audio assets. There are no trivia pop-ups, multiple-choice quizzes, or static worksheets—the live game physics, combat, movement, and timing directly embody the academic concept.

---

## 1. Architecture & Tech Stack

- **Stack:** Vite 6 + TypeScript (strict mode) + HTML5 2D Canvas + Web Audio API (100% procedural sound) + Vanilla CSS.
- **Zero External Assets:** All lighting, particles, shards, hardware textures, waveforms, and sound effects are synthesized procedurally at 60fps with HiDPI (`devicePixelRatio` capped at `2`) scaling.
- **Navigation Shell:** Launches directly into the live game canvas (`src/main.ts`). Switching between the 6 subjects is handled by a minimal top-left collapsed menu pill (`src/shell/subjectMenu.ts`, `src/shell/registry.ts`).
- **Local Persistence:** Every game saves cleared stages and best scores/silver to browser `localStorage` so switching subjects or refreshing never loses progress.
- **Shared HUD Standard:** All 6 games share a minimal top bar:
  - Top-left: Subject Switcher pill + live Game Vitals bar (shields/credibility, cargo/carried item, stage progress, score, combo multiplier).
  - Top-center: Stage / Sector / Era selector dots (solved stages highlight emerald) + Endless mode button.
  - Top-right: Icon controls (`Restart [R]`, `Sound Mute [M]`, plus `Angle Readout [G]` in Geometry).

### Running Locally

```bash
cd /Users/ian/nys-learning-games
npm install
npm run dev -- --host 127.0.0.1 --port 5176
# Production typecheck + bundle:
npm run build
```

Dev server URL: `http://127.0.0.1:5176/`

### Repository Layout

```text
/Users/ian/nys-learning-games/
├── docs/BLUEPRINTS.md                 # Curriculum & NYS standards blueprint
├── GAME_GUIDE.md                      # This complete reference document
├── src/
│   ├── main.ts                        # App entry point & subject router
│   ├── styles.css                     # Shared full-viewport dark-lab HUD styles
│   ├── shell/
│   │   ├── registry.ts                # Metadata for all 6 subject games
│   │   └── subjectMenu.ts             # Collapsed top-left subject switcher
│   └── games/
│       ├── refraction-rig/            # 1. Geometry (Top-Down Optical Action)
│       │   ├── audio/sound.ts         # Procedural combat, optical & ambient synth
│       │   ├── engine/{types,math,raycaster}.ts # Exact 2D reflection & Snell refraction math
│       │   ├── game/{types,arenas,gameEngine,gameRenderer}.ts # Real-time drone combat engine
│       │   ├── levels/levels.ts       # Static optical-bench contraption definitions
│       │   ├── render/canvasRenderer.ts # Optical bench renderer
│       │   └── ui/refractionRigView.ts # Live playable Geometry view
│       ├── tension-loom/              # 2. Music Theory (Rhythmic Synth Defender)
│       │   ├── synth.ts               # Procedural beat, bass, pluck, chord & clash synth
│       │   ├── theory.ts              # Pitch / MIDI / frequency helpers
│       │   └── tensionLoomView.ts     # Live playable Music Theory view
│       ├── bond-forge/                # 3. Chemistry (2D Physics Molecular Reactor)
│       │   ├── bondForgeView.ts       # Live tractor-beam covalent bonding physics game
│       │   └── {chemistry,levels}.ts  # Chemistry data modules
│       ├── crossroads-ledger/         # 4. World History (Real-Time Trade Expedition)
│       │   ├── crossroadsView.ts      # Live steering caravan/ship/rail survival game
│       │   └── eras.ts                # Historical era reference data
│       ├── redline-desk/              # 5. English (Printing-Press Conveyor Action)
│       │   ├── redlineDeskView.ts     # Live newsroom redline stamping game
│       │   └── editions.ts            # Editorial scenario reference data
│       └── sin-subtitulos/            # 6. Spanish (Walkable Top-Down Plaza)
│           ├── sinSubtitulosView.ts   # Live zero-English walkable station/café/depot game
│           └── scenarios.ts           # Spanish scenario reference data
```

---

## 2. Game-by-Game Deep Dive

---

### Game 1: Geometry — **Refraction Rig**
- **Genre:** Top-down tactical optical drone action game.
- **NYS Standards:** NYS Next Generation Mathematics — Geometry (`GEO-G.CO.1`, `GEO-G.CO.5`, `GEO-G.CO.9`, `GEO-G.SRT.2`, `GEO-G.C.2`) + Snell's Law optics (`n₁ sin θ₁ = n₂ sin θ₂`).
- **Persistence Key:** `nys-refraction-rig-action-v1`
- **Source Files:** `src/games/refraction-rig/game/{types,arenas,gameEngine,gameRenderer}.ts`, `src/games/refraction-rig/engine/math.ts`, `src/games/refraction-rig/audio/sound.ts`, `src/games/refraction-rig/ui/refractionRigView.ts`.

#### Controls
| Input | Action |
| :--- | :--- |
| `W A S D` / Arrow Keys | Fly Optic Drone (smooth inertia + wall sliding collision) |
| Mouse Move | Aim drone emitter + live 1-bounce geometric targeting sightline (`θi = θr`) |
| `Left-Click` (tap or hold) | Fire high-velocity Photon Bolt (`840 px/s`, up to 6 bounces) |
| `Right-Click` or `E` | Deploy a portable Mirror Pod ahead of your drone (max `1–2` per sector; oldest recalls automatically) |
| `Scroll Wheel` or `Q` | Rotate nearest Mirror Pod (`15°` steps; hold `Shift` for `5°` precision) |
| `C` | Recall all deployed Mirror Pods |
| `Space` | Phase-Dash (`760 px/s` burst, `0.24s` invulnerability frames to dash through enemy lasers, `0.68s` cooldown) |
| `G` | Toggle reflection angle readout on the targeting sightline |
| `R` / `M` | Restart Sector / Toggle Audio Mute |

#### Mechanics & Physics
- **Shielded Sentinels:** Armored defense turrets carry a thick `160°` front deflection shield (`±80°` arc). Direct frontal shots clang harmlessly off the shield. Players must use reflection geometry—banking shots off mirrored walls, deployed Mirror Pods, circular chambers, or portals—to hit the glowing yellow vulnerable core on the Sentinel's rear.
- **Sentinel Combat AI:** Sentinels track the player when in line-of-sight, project a tightening crimson lock-on telegraph laser (`0.85s`), and fire dodgeable crimson plasma bolts (`390–445 px/s`).
- **Real Snell's Law Glass Prisms:** Equilateral flint-glass triangles using exact vector Snell's Law refraction (`n_air = 1.0`, `n_amber = 1.24`, `n_emerald = 1.40`, `n_cyan = 1.56`). A white Photon Bolt entering a prism splits into **3 separate live flying colored bolts** that refract inside the glass, exit at physically accurate dispersion angles (or undergo real Total Internal Reflection), and shatter color-locked Vault Cores.
- **Contraption Elements:**
  - **Beam Splitters:** Split a live bolt into both a reflected bolt and a transmitted bolt.
  - **Translation Portals:** Paired portals that teleport bolts across solid bulkheads while preserving exact velocity direction (`T(Δx, Δy)`).
  - **Shatter Crystals:** Fragile hexagonal glass barriers that explode into shards on impact (`+50`).
  - **Relay Switches & Blast Gates:** Shooting an octagonal switch powers a timed hold-capacitor (`6.5–12s`) that slides open a linked steel Blast Gate.
  - **Oscillating Shutters:** Moving titanium barriers requiring kinetic timing.
  - **Circular Mirrored Chambers:** Curved walls reflecting bolts along inscribed chords (`G-C`).
- **Scoring, Hit-Stop & Progression:**
  - Destroying targets triggers `25–50ms` hit-stop freeze frames, screen shake, particle bursts, and bank-shot score multipliers (`100 × (1 + bounces) × combo`).
  - Clearing all Sentinels and Vault Cores unlocks the glowing emerald **Exit Warp Portal**—fly physically into it to warp to the next sector.
  - Drone has **3 Hull Shields**; dropping to 0 auto-respawns the current sector after `0.85s`.

#### Sectors (8 Handcrafted + Endless)
1. **01 · Bank Shot:** 1 Shielded Sentinel, angled mirror walls, crystal barrier.
2. **02 · Mirror Pod:** Steel cover maze requiring deployed tactical Mirror Pods to flank 2 Sentinels.
3. **03 · Blast Breach:** Relay Switch opens a Blast Gate into a 2-Sentinel + Vault Core bunker.
4. **04 · Snell’s Prism:** Rotating flint-glass prism splitting white shots into Amber, Emerald, and Cyan to destroy 3 color-locked Vault Cores + Sentinel.
5. **05 · Warp Flank:** Twin Translation Portals bypassing a sealed bulkhead + Relay Gate.
6. **06 · Chord Ring:** Circular mirrored chamber with central cross-pillar, 2 interior crystals, 2 Sentinels, and Core.
7. **07 · Crossfire:** Oscillating Titanium Shutter, Beam Splitter, spinning Prism, 2 Sentinels, and 2 color-locked Cores.
8. **08 · Prism Boss:** Mirrored octagon chamber with a **4-HP tri-shot Boss Sentinel**, escort Sentinel, Snell Prism, Portal, and Emerald Core.
9. **Endless:** Procedural escalating Sentinel + Boss + color-core waves with hull shield recovery between waves.

#### Visuals & Audio
- Camera look-ahead toward player/aim, recoil screen shake, dash afterimages, thruster exhaust particles, additive volumetric floor light-wash from bolts/drone/exit portal, and 84 Tyndall-effect dust motes that flare in the exact bolt color when rays streak past.
- Procedural `LabAudio` (`sound.ts`): continuous low-pass subterranean optical drone (`55 Hz + 82.4 Hz`) + reactive harmonic shimmer, laser pew, enemy plasma shot, dash air-burst, metallic shield clang, glass shatter, hydraulic gate slide, portal whoosh, pentatonic ricochet pings, and bank-shot explosions.

---

### Game 2: Music Theory — **Tension Loom**
- **Genre:** Real-time rhythmic harmonic defender / musical action game.
- **NYS Standards:** NYS P-12 Arts Standards — Music (`MU:Cr1.1`, `MU:Cr2.1`, `MU:Pr4.2`, `MU:Re7.2`).
- **Persistence Key:** `nys-tension-loom-action-v1`
- **Source Files:** `src/games/tension-loom/tensionLoomView.ts`, `src/games/tension-loom/synth.ts`, `src/games/tension-loom/theory.ts`.

#### Controls
| Input | Action |
| :--- | :--- |
| Mouse Y or `W` / `S` / `↑` / `↓` | Glide Harmonic Resonator across 8 diatonic strings (`C5` down to `C4`) |
| `Left-Click` or `Space` / `Enter` / `J` | Fire Resonance Pulse on the active string |
| `R` / `M` | Restart Stage / Toggle Audio Mute |

#### Mechanics & Musical Rules
- **Live Backing Groove:** A procedural kick drum, hi-hat/rim tick, and cycling sub-bass progression (`C–C–F–G`) run continuously at `96–138 BPM`, with sweeping visual beat bars.
- **8 Vibrating Strings (`C4–C5`):** Every pluck physically oscillates the string with a damped sine wave and glows in pitch color.
- **Incoming Dissonant Rift Orbs:** Orbs stream right-to-left on the beat carrying a harmonic badge and target lock ring. Strike the **correct consonant/resolution string** as the orb enters the Strike Zone (`±105px`, with `±38px` awarding `PERFECT +150`):
  - **Intervals:** Lock consonant partners (`+P5`, `+M3`, `+8va`).
  - **Tendency-Tone Resolutions:** Resolve unstable scale degrees (`B4 ↑ C5`, `F4 ↓ E4`, `D4 ↓ C4`, `A4 ↓ G4`).
  - **Cadence Roots:** Strike `I (C maj)`, `IV (F maj)`, `V (G maj)`, and `vi (A min)` roots to trigger full lush 3-note Web Audio triad arpeggios.
- **Stakes:** Wrong string triggers a gritty detuned tritone buzz (`playClash`) and resets combo; letting a Rift pass the Strike Zone drains 1 of **4 Resonance Shields**.

#### Stages (4 + Endless)
1. **01 · Fifths & Unison** (`96 BPM`, 10 clears)
2. **02 · Leading Tone** (`102 BPM`, 12 clears)
3. **03 · Cadence Surge** (`108 BPM`, 14 clears)
4. **04 · Tritone Storm** (`116 BPM`, 16 clears)
5. **Endless** (`104 → 138 BPM` escalating speed, mixed intervals, resolutions, and cadences)

---

### Game 3: Chemistry — **Bond Forge**
- **Genre:** Live 2D physics magnetic tractor-beam molecular synthesis game.
- **NYS Standards:** NYSSLS High School Chemistry (`HS-PS1-1`, `HS-PS1-2`, `HS-PS1-4`, `HS-PS1-7`).
- **Persistence Key:** `nys-bond-forge-action-v1`
- **Source Files:** `src/games/bond-forge/bondForgeView.ts`.

#### Controls
| Input | Action |
| :--- | :--- |
| Mouse Move or `W A S D` / Arrows | Pilot Magnetic Catalyst Probe |
| `Left-Click Hold` + Drag | Engage Magnetic Tractor Beam to grab and pull floating atoms together |
| `Space` (or `Right-Click` on open space) | Fire Catalyst Pulse to compress nearby bonds into **Double (`=`)** or **Triple (`≡`)** bonds |
| `Right-Click` on an existing bond | Cleave / break an unwanted covalent bond |
| `R` / `M` | Restart Reactor / Toggle Audio Mute |

#### Mechanics & Chemistry Rules
- **Live Atomic Physics:** Atoms (`H`, `O`, `N`, `C`) bounce elastically inside a pressurized dark-field reactor with Brownian drift and pairwise repulsion.
- **Visual Valence Electrons:** Orbiting gold electron dots show exact remaining bonding capacity (`H = 1`, `O = 2`, `N = 3`, `C = 4`). As covalent bonds snap into place, open electron dots disappear; when an atom hits `0` open valence (full Duet/Octet), its shell turns emerald.
- **Higher-Order Covalent Bonding:** Dragging two atoms with open valence together snaps a spring-linked single bond (`—`). Pressing `Space` near bonded atoms with remaining open valence compresses them into a **Double (`=`)** (`O₂`, `CO₂`) or **Triple (`≡`)** (`N₂`, `HCN`) bond.
- **Synthesis & Reactor Pressure:** Once a connected molecule matches the target formula with every atom's octet satisfied, it implodes into a shockwave burst (`+200 × combo`), cools **Reactor Pressure (`−34%`)**, and spawns the next order. If Reactor Pressure hits `100%`, the chamber resets.

#### Reactor Stages (4 + Endless)
1. **01 · Octet Core:** `H₂O`, `H₂O`, `CH₄` (`2.2%/s` pressure climb)
2. **02 · Double Bonds:** `O₂`, `CO₂`, `CO₂` (`2.8%/s`)
3. **03 · Triple Forge:** `NH₃`, `N₂`, `HCN` (`3.3%/s`)
4. **04 · Exothermic:** `H₂O`, `CO₂`, `NH₃`, `HCN`, `CH₄` (`4.0%/s`)
5. **Endless:** Random cycling across all 7 molecules (`H₂O`, `O₂`, `CO₂`, `NH₃`, `CH₄`, `HCN`, `N₂`).

---

### Game 4: World History — **Crossroads Ledger**
- **Genre:** Real-time top-down historical trade expedition & survival game.
- **NYS Standards:** NYS K-12 Social Studies Framework — Global History & Geography I & II (`9.4`, `9.10`, `10.3`, Enduring Issues).
- **Persistence Key:** `nys-crossroads-action-v1`
- **Source Files:** `src/games/crossroads-ledger/crossroadsView.ts`.

#### Controls
| Input | Action |
| :--- | :--- |
| `W A S D` / Arrows or `Left-Click Drag` | Steer Caravan / Monsoon Dhow / Steam Locomotive |
| `Space` | Speed Boost (`350 px/s` burst for `0.28s`, costs `6%` Supply, `0.85s` cooldown) |
| `R` / `M` | Restart Era / Toggle Audio Mute |

#### Mechanics & Geographic Simulation
- **Live Trade Loop:** Depart your Home Port carrying regional export cargo (`SILK`, `SILVER`, `COTTON`), dock into distant Market Cities to sell for Silver (`+160` to `+240 Ag`) and load valuable return cargo (`HORSES`, `GLASS`, `PEPPER`, `CLOVES`, `TEXTILES`, `STEEL`), then haul it back to Home Port for bonus treasury silver. Pulsing rings highlight your next active destination.
- **Supply & Refueling:** Traveling drains Supply (`3.6%/s`). Stop at **Oases / Coal Depots / Canal Locks** to refill Supply rapidly (`+70%/s`). Running out of Supply or hitting `0s` on the Season Clock fails the expedition.
- **Moving Environmental & Human Hazards:**
  - **Blizzards / Cyclones / Smog Fronts:** Sweeping storms that slow your craft and rapidly drain Supply (`−18%/s`).
  - **Steppe Raiders / Pirate Dhows:** Patrol regions and actively chase your craft within `165px`; getting caught costs `−26%` Supply and `−40 Ag` with `1.4s` post-hit grace invulnerability.
  - **Shifting Monsoon Trade Winds (Era 2 & Endless):** Animated wind streamlines oscillate smoothly east and west (`±95 px/s`), visibly accelerating downwind voyages and pushing against upwind routes.

#### Historical Eras (3 + Endless)
1. **01 · Silk Road (1250 CE):** Chang’an ↔ Dunhuang & Kashgar Oases ↔ Samarkand & Baghdad (`450 Ag` target, `75s`).
2. **02 · Monsoon Sea (1420 CE):** Hormuz ↔ Aden Port ↔ Calicut & Malacca with live flipping Monsoon winds (`560 Ag` target, `80s`).
3. **03 · Steam & Coal (1848 CE):** Liverpool ↔ Coal Depot & Canal Lock ↔ Manchester & Birmingham (`680 Ag` target, `80s`).
4. **Endless:** Global merchant survival run with live Monsoon winds, raiders, and storms.

---

### Game 5: English — **Redline Desk**
- **Genre:** Real-time printing-press conveyor proofreading action game.
- **NYS Standards:** NYS Next Generation ELA Standards Grades 9–12 (`9-10R6`, `9-10R8`, `11-12R8`, `11-12W1`).
- **Persistence Key:** `nys-redline-action-v1`
- **Source Files:** `src/games/redline-desk/redlineDeskView.ts`.

#### Controls
| Input | Action |
| :--- | :--- |
| Mouse Aim | Hover over scrolling newsprint galley slips across 3 conveyor lanes |
| `Left-Click` on a slip | Slam **REDLINE** strike stamp (reject fallacies, unsupported claims, ad hominem, tone shifts) |
| `Right-Click` (or `Space` on hovered slip) | Slam **APPROVED** green stamp to rush clean verified facts into the press (`+120`) |
| Let clean slip roll into Press Rollers | Automatically publishes verified facts (`+100`) |
| `R` / `M` | Restart Edition / Toggle Audio Mute |

#### Mechanics & Rhetorical Rules
- **Pinned Fact File:** A glowing brass-bordered dossier bar at the top of the light-table displays the exact verified source data for the active edition.
- **Real-Time Conveyor Pressure:** Newsprint slips scroll left-to-right toward spinning Iron Press Rollers. Players evaluate each claim against the Fact File in real time:
  - Catching a flawed slip (`FALSE DILEMMA`, `UNSUPPORTED`, `AD HOMINEM`, `TONE SHIFT`, `HASTY GEN.`, `STRAW MAN`) with `Left-Click` scores `+150 × combo` with glass/paper shatter audio and ink sparks.
  - Cutting a verified factual slip (`VERIFIED FACT CUT!`), approving a flawed slip, or letting a flaw reach the rollers costs 1 of **4 Public Credibility pips**.

#### Press Editions (3 + Endless)
1. **01 · Transit Op-Ed** (10 slips, `96 px/s`): Route 9 bus-lane audit vs. false dilemmas, unsupported merchant claims, and ad hominem attacks.
2. **02 · Civic Speech** (12 slips, `112 px/s`): Exam-week library stipend data vs. hostile tone shifts and personal attacks.
3. **03 · Water Report** (14 slips, `126 px/s`): 1-of-18 sediment lab report vs. hasty generalizations and straw man distortions.
4. **Endless (Night Desk):** Escalating belt speed mixing all rhetorical fallacies and verified reporting.

---

### Game 6: Spanish — **Sin Subtítulos**
- **Genre:** Top-down real-time walkable Spanish plaza / station / café / lost-and-found game (100% Spanish, zero English UI or subtitles).
- **NYS Standards:** NYS Learning Standards for World Languages (Revised 2021 — Checkpoints A, B, and C; Standards 1–4).
- **Persistence Key:** `nys-sin-subtitulos-action-v1`
- **Source Files:** `src/games/sin-subtitulos/sinSubtitulosView.ts`.

#### Controls
| Input | Action |
| :--- | :--- |
| `W A S D` / Arrows or `Left-Click / Drag` | Walk your avatar around the plaza |
| Walk up to a top counter station | Automatically pick up the physical item (visually carried in front of your avatar) |
| Walk up to a waiting Spanish NPC | Automatically hand over your carried item |
| `R` / `M` | Reiniciar (`Restart`) / Sonido (`Mute`) |

#### Mechanics & Immersion
- **Zero English, Zero Red-X Grading:** Arriving Spanish travelers/customers stand along the lower promenade with live radial patience rings and diegetic Spanish speech bubbles.
- **Physical Comprehension:** Players read authentic Spanish requests (round-trip vs. one-way tickets, dietary needs like *sin lactosa / leche de avena*, preterite vs. imperfect past descriptions of lost items), walk to the matching physical station, grab the item, and deliver it (`+150 × combo`).
- **Natural Misunderstandings:** Delivering the wrong item triggers an authentic in-character Spanish reply (e.g., *"¡Uy! Soy intolerante a la lactosa. Avena, por favor."*), drops the wrong item, and lets you immediately grab the right one—no quiz failure screen unless a customer's patience completely expires (costs 1 of **4 Heart/Patience pips**).

#### Walkable Scenes (3 + Infinito)
1. **01 · Atocha (`Checkpoint A` — 6 deliveries):** Pick up and deliver *Toledo (Ida y Vuelta)*, *Sevilla (Solo Ida)*, *Córdoba (Andén 7)*, and *Mapa del Metro*.
2. **02 · Café Sol (`Checkpoint B` — 7 deliveries):** Serve *Café con Leche de Avena*, *Café con Leche Entera*, *Té Verde*, and *Tostada con Tomate*.
3. **03 · Hallazgos (`Checkpoint C` — 7 deliveries):** Return past-tense lost items: *Mochila Verde*, *Maleta Roja*, *Paraguas Negro*, and *Llaves Azules*.
4. **Infinito (`Hora Punta`):** Fast-paced mixed rush combining tickets, café orders, and lost-and-found items.

---

## 3. Quick-Reference Summary Table

| Subject | Game Title | Genre | Core Controls | Endless Mode | `localStorage` Key |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Geometry** | Refraction Rig | Top-Down Optical Action | `WASD`, Mouse Aim, `L-Click` Fire, `R-Click`/`E` Pod, `Scroll`/`Q` Tilt, `Space` Dash | Yes (Waves) | `nys-refraction-rig-action-v1` |
| **Music Theory** | Tension Loom | Rhythmic Synth Defender | Mouse Y / `W`·`S`, `Click` / `Space` Strike on Beat | Yes (BPM Ramp) | `nys-tension-loom-action-v1` |
| **Chemistry** | Bond Forge | 2D Physics Molecular Reactor | Mouse Drag / `WASD`, `Space` Double/Triple Bond, `R-Click` Cut | Yes (All Recipes) | `nys-bond-forge-action-v1` |
| **World History** | Crossroads Ledger | Real-Time Trade Survival | `WASD` / Drag Steer, `Space` Boost | Yes (Monsoon Run) | `nys-crossroads-action-v1` |
| **English** | Redline Desk | Printing-Press Conveyor Action | `L-Click` Redline Flaw, `R-Click`/`Space` Print Fact | Yes (Night Desk) | `nys-redline-action-v1` |
| **Spanish** | Sin Subtítulos | Walkable Spanish Plaza | `WASD` / Click Walk, Auto Pickup & Deliver | Yes (Hora Punta) | `nys-sin-subtitulos-action-v1` |
