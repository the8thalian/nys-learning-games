export interface PianoKey {
  midi: number;
  label: string;
  isBlack: boolean;
}

export const PIANO_KEYS: PianoKey[] = [
  { midi: 55, label: 'G3', isBlack: false },
  { midi: 56, label: 'G#3', isBlack: true },
  { midi: 57, label: 'A3', isBlack: false },
  { midi: 58, label: 'Bb3', isBlack: true },
  { midi: 59, label: 'B3', isBlack: false },
  { midi: 60, label: 'C4', isBlack: false },
  { midi: 61, label: 'C#4', isBlack: true },
  { midi: 62, label: 'D4', isBlack: false },
  { midi: 63, label: 'Eb4', isBlack: true },
  { midi: 64, label: 'E4', isBlack: false },
  { midi: 65, label: 'F4', isBlack: false },
  { midi: 66, label: 'F#4', isBlack: true },
  { midi: 67, label: 'G4', isBlack: false },
  { midi: 68, label: 'G#4', isBlack: true },
  { midi: 69, label: 'A4', isBlack: false },
  { midi: 70, label: 'Bb4', isBlack: true },
  { midi: 71, label: 'B4', isBlack: false },
  { midi: 72, label: 'C5', isBlack: false },
];

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiLabel(midi: number): string {
  return PIANO_KEYS.find((k) => k.midi === midi)?.label ?? `${midi}`;
}

export interface LoomStage {
  id: number;
  title: string;
  subtitle: string;
  prompt: string;
  /** Fixed notes already locked in the chord (cannot be toggled off) */
  lockedMidis: number[];
  /** Starting editable notes on load */
  initialEditableMidis: number[];
  /** Optional preceding chord played before the player's chord (for resolutions/cadences/voice-leading) */
  precedingChord?: { label: string; midis: number[] };
  /** Optional following chord played after the player's chord */
  followingChord?: { label: string; midis: number[] };
  /** Reference target playback for ear-matching stages */
  referencePlay?: number[];
  standardCode: string;
  codexTitle: string;
  codexRule: string;
  validate: (allMidis: number[]) => { ok: boolean; feedback: string };
}

export const LOOM_STAGES: LoomStage[] = [
  {
    id: 1,
    title: 'Perfect Fifth',
    subtitle: 'Ear Training · Pure Consonance',
    prompt: 'C4 is anchored. Play keys above it and watch the waveform settle — lock in the Perfect 5th (7 semitones above C4).',
    lockedMidis: [60],
    initialEditableMidis: [],
    referencePlay: [60, 67],
    standardCode: 'NYS Music MU:Re7.2 · MU:Pr4.2',
    codexTitle: 'Perfect Fifth (3:2 Ratio)',
    codexRule: 'A perfect fifth spans 7 semitones (C to G). Its 3:2 frequency ratio produces a smooth, steady standing wave without harsh beating.',
    validate: (midis) => {
      const sorted = [...midis].sort((a, b) => a - b);
      if (sorted.length < 2) return { ok: false, feedback: 'Select one note above C4 on the keyboard.' };
      if (sorted.length > 2) return { ok: false, feedback: 'Keep just two notes: C4 plus one upper pitch.' };
      const diff = sorted[1] - sorted[0];
      if (diff === 7) return { ok: true, feedback: 'C4 + G4 locks into a pure 3:2 Perfect Fifth.' };
      if (diff === 6) return { ok: false, feedback: 'F#4 forms a tense tritone (6 semitones) — notice the rough beating in the wave. Go one half-step higher.' };
      if (diff === 5) return { ok: false, feedback: 'F4 is a Perfect Fourth (5 semitones) — raise it by a whole step.' };
      return { ok: false, feedback: `${midiLabel(sorted[1])} is ${diff} semitones above C4; a Perfect Fifth spans 7 semitones.` };
    },
  },
  {
    id: 2,
    title: 'Minor Color',
    subtitle: 'Triad Quality · Major to Minor',
    prompt: 'This chord is A Major (A3–C#4–E4). Toggle off the major third and lower it by one half-step to restore A Minor.',
    lockedMidis: [57, 64],
    initialEditableMidis: [61],
    referencePlay: [57, 60, 64],
    standardCode: 'NYS Music MU:Cr1.1 · MU:Pr4.2',
    codexTitle: 'Major vs. Minor Triad Thirds',
    codexRule: 'Lowering the middle third of a major triad by one semitone (4 semitones → 3 semitones above the root) shifts the entire triad from major to minor.',
    validate: (midis) => {
      const hasC = midis.includes(60);
      const hasCs = midis.includes(61);
      if (midis.length === 3 && hasC) {
        return { ok: true, feedback: 'A3–C4–E4 completes A Minor — one half-step transforms the harmonic color.' };
      }
      if (hasCs) {
        return { ok: false, feedback: 'C#4 is still sounding (A Major). Click C#4 to remove it and press C4 instead.' };
      }
      return { ok: false, feedback: 'Keep A3 and E4 anchored and place the minor third (3 semitones above A3).' };
    },
  },
  {
    id: 3,
    title: 'Resolve the Tritone',
    subtitle: 'Tendency Tones · V7 → I',
    prompt: 'Listen to G7 (G3–B3–F4): the B–F tritone pulls inward. Select the two resolution notes (B3↑ and F4↓) to resolve cleanly into C Major.',
    lockedMidis: [],
    initialEditableMidis: [],
    precedingChord: { label: 'G7 (V7)', midis: [55, 59, 65] },
    standardCode: 'NYS Music MU:Cr2.1 · MU:Re7.2',
    codexTitle: 'V7 Tritone Resolution',
    codexRule: 'Inside V7 (G–B–F), the leading tone B resolves up a half-step to tonic C, while the chordal seventh F resolves down a half-step to E.',
    validate: (midis) => {
      const hasC = midis.includes(60);
      const hasE = midis.includes(64);
      if (hasC && hasE && midis.every((m) => [60, 64, 67].includes(m))) {
        return { ok: true, feedback: 'B3→C4 and F4→E4 resolved the tritone cleanly into tonic C Major.' };
      }
      if (!hasC) return { ok: false, feedback: 'Leading tone B3 still wants to rise one half-step to C4.' };
      if (!hasE) return { ok: false, feedback: 'Seventh F4 still wants to fall one half-step to E4.' };
      return { ok: false, feedback: 'Extra non-tonic notes are clouding the resolution — use C4 and E4 (with optional G4).' };
    },
  },
  {
    id: 4,
    title: 'Authentic Cadence',
    subtitle: 'Harmony · IV → [ ? ] → I',
    prompt: 'The progression moves from F Major (IV) to C Major (I), but the Dominant chord (V) in the middle is missing. Build the G Major triad (G3–B3–D4).',
    lockedMidis: [],
    initialEditableMidis: [],
    precedingChord: { label: 'F (IV)', midis: [57, 60, 65] },
    followingChord: { label: 'C (I)', midis: [60, 64, 67] },
    standardCode: 'NYS Music MU:Cr1.1 · MU:Cr2.1',
    codexTitle: 'Authentic Cadence (IV–V–I)',
    codexRule: 'Moving from subdominant (IV) through dominant (V, containing the leading tone) to tonic (I) creates the strongest sense of harmonic arrival in tonal music.',
    validate: (midis) => {
      const pcs = new Set(midis.map((m) => m % 12));
      const isGMaj = pcs.size === 3 && pcs.has(7) && pcs.has(11) && pcs.has(2);
      if (isGMaj) {
        return { ok: true, feedback: 'IV (F) → V (G) → I (C) restores the full authentic cadence.' };
      }
      if (pcs.has(7) && pcs.has(10) && pcs.has(2)) {
        return { ok: false, feedback: 'G–Bb–D is G Minor — without the leading tone B natural, it lacks dominant pull toward C.' };
      }
      return { ok: false, feedback: 'Build the G Major triad (root G, major third B, perfect fifth D).' };
    },
  },
  {
    id: 5,
    title: 'Voice Leading',
    subtitle: 'Counterpoint · Fix Parallel Fifths',
    prompt: 'Chord 1 is C4–G4 (a fifth). Moving to D4–A4 creates hollow parallel fifths. Keep D4 anchored and move the upper voice away from A4 to restore independent motion.',
    lockedMidis: [62],
    initialEditableMidis: [69],
    precedingChord: { label: 'C4 + G4', midis: [60, 67] },
    standardCode: 'NYS Music MU:Cr2.1 · MU:Pr4.2',
    codexTitle: 'Avoiding Parallel Fifths',
    codexRule: 'When two voices move in the same direction from one perfect fifth to another (C–G → D–A), they fuse acoustically and lose melodic independence; contrary motion (D–F) preserves both lines.',
    validate: (midis) => {
      const sorted = [...midis].sort((a, b) => a - b);
      if (sorted.length !== 2) return { ok: false, feedback: 'Keep D4 plus exactly one upper voice.' };
      const upper = sorted[1];
      if (upper === 69) {
        return { ok: false, feedback: 'D4–A4 is still a parallel fifth from C4–G4 — both voices jumped up a step together.' };
      }
      if (upper === 65 || upper === 66 || upper === 71) {
        return { ok: true, feedback: `C4–G4 → D4–${midiLabel(upper)} uses clean contrary/divergent motion with independent voices.` };
      }
      return { ok: false, feedback: `Try moving the upper voice inward (G4 → F4) for smooth contrary motion against C4 → D4.` };
    },
  },
];
