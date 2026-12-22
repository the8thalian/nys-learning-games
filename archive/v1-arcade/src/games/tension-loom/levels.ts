import { ChordAnalysis, analyzeColumn, detectOuterParallels, intervalTension, pitchClass } from './theory';

export interface LoomEvaluation {
  solved: boolean;
  checks: Array<{ label: string; passed: boolean }>;
  analyses: ChordAnalysis[];
}

export interface LoomLevelDef {
  id: number;
  title: string;
  standardTag: string;
  objective: string;
  /** C-major / diatonic pitch rows rendered top-to-bottom */
  pitchRows: number[];
  /** Locked notes per beat (e.g. cantus firmus bass or pre-built chords) */
  lockedBeats: number[][];
  /** Initial editable player notes per beat */
  initialBeats: number[][];
  /** Which beat indices (0..3) the player can edit */
  editableBeatIndices: number[];
  /** Max editable notes allowed per editable beat */
  maxNotesPerBeat: number;
  evaluate: (fullBeats: number[][]) => LoomEvaluation;
  breakdown: {
    standardCode: string;
    standardTitle: string;
    ruleSummary: string;
    takeaway: string;
  };
}

// C Major pitch ladder (top to bottom): G5 down to C3
const DIATONIC_HIGH_TO_LOW = [
  74, // D5
  72, // C5
  71, // B4
  69, // A4
  67, // G4
  65, // F4
  64, // E4
  62, // D4
  60, // C4
  59, // B3
  57, // A3
  55, // G3
  53, // F3
  52, // E3
  50, // D3
  48, // C3
];

export const LOOM_LEVELS: LoomLevelDef[] = [
  {
    id: 1,
    title: 'Consonant Triad Anchor',
    standardTag: 'MU:Pr4.2.C.HSIa',
    objective: 'Above the locked C3 bass on Beat 1, weave a stable C Major triad (add E and G) so tension drops below 2.5.',
    pitchRows: DIATONIC_HIGH_TO_LOW,
    lockedBeats: [[48], [48, 64, 67], [48, 64, 67], [48, 64, 67]],
    initialBeats: [[65, 71], [], [], []], // Starts dissonant (F + B tritone over C!)
    editableBeatIndices: [0],
    maxNotesPerBeat: 2,
    evaluate: (beats) => {
      const analyses = beats.map(analyzeColumn);
      const b0 = analyses[0];
      const isCMajor = b0.quality === 'major' && b0.rootPc === 0;
      const lowTension = b0.tension <= 2.5;
      return {
        solved: isCMajor && lowTension,
        analyses,
        checks: [
          { label: 'Beat 1 forms C Major (C–E–G)', passed: isCMajor },
          { label: `Harmonic tension ≤ 2.5 (now ${b0.tension})`, passed: lowTension },
        ],
      };
    },
    breakdown: {
      standardCode: 'MU:Pr4.2.C.HSIa',
      standardTitle: 'Major Triad Structure & Consonance',
      ruleSummary: 'Root + Major 3rd (4 st) + Perfect 5th (7 st) yields minimal roughness.',
      takeaway:
        'A major triad stacks a major 3rd and perfect 5th above the root. Replacing the dissonant tritone (F–B) with E and G immediately collapses harmonic roughness.',
    },
  },
  {
    id: 2,
    title: 'Authentic Cadence Resolution',
    standardTag: 'MU:Cr2.1.C.HSIa · MU:Re7.2',
    objective: 'Beat 3 holds a tense G7 dominant (B4 + F4 tritone). Resolve Beat 4 into a C Major tonic by moving B→C and F→E.',
    pitchRows: DIATONIC_HIGH_TO_LOW,
    lockedBeats: [
      [48, 60, 64, 67], // Beat 1: C
      [53, 60, 65, 69], // Beat 2: F
      [55, 65, 67, 71], // Beat 3: G7 (G3, F4, G4, B4)
      [48],             // Beat 4: C3 bass locked
    ],
    initialBeats: [[], [], [], [62, 69]], // D4 + A4 unresolved
    editableBeatIndices: [3],
    maxNotesPerBeat: 3,
    evaluate: (beats) => {
      const analyses = beats.map(analyzeColumn);
      const b3 = analyses[3];
      const isTonicC = b3.quality === 'major' && b3.rootPc === 0;
      const hasLeadingResolution = b3.notes.includes(72); // B4 -> C5
      const hasSeventhResolution = b3.notes.includes(64); // F4 -> E4
      const hasFifth = b3.notes.some((n) => pitchClass(n) === 7);
      return {
        solved: isTonicC && hasLeadingResolution && hasSeventhResolution && hasFifth,
        analyses,
        checks: [
          { label: 'Leading tone resolves B4 → C5', passed: hasLeadingResolution },
          { label: 'Chordal 7th resolves F4 → E4', passed: hasSeventhResolution },
          { label: 'Beat 4 completes C Major triad (with G)', passed: isTonicC && hasFifth },
        ],
      };
    },
    breakdown: {
      standardCode: 'MU:Cr2.1.C.HSIa / MU:Re7.2.C.HSIa',
      standardTitle: 'Tritone Resolution in an Authentic Cadence (V7 → I)',
      ruleSummary: 'In G7, the tritone (F4–B4) resolves inward/outward by half step to E4–C5.',
      takeaway:
        'Dominant-seventh chords create magnetic forward pull because the leading tone (B) wants to step up to tonic (C) while the 7th (F) pulls down to the 3rd (E).',
    },
  },
  {
    id: 3,
    title: 'Four-Beat Tension Arc (I–IV–V7–I)',
    standardTag: 'MU:Cr1.1.T.HSIa',
    objective: 'Build Beat 2 (F Major) and Beat 3 (G7) above the locked bass to match the tension arc: Calm → Lift → Peak → Rest.',
    pitchRows: DIATONIC_HIGH_TO_LOW,
    lockedBeats: [
      [48, 60, 64, 67], // I (C)
      [53],             // IV bass (F3)
      [55],             // V bass (G3)
      [48, 60, 64, 67], // I (C)
    ],
    initialBeats: [[], [60, 64], [62, 67], []],
    editableBeatIndices: [1, 2],
    maxNotesPerBeat: 3,
    evaluate: (beats) => {
      const analyses = beats.map(analyzeColumn);
      const isIV = analyses[1].quality === 'major' && analyses[1].rootPc === 5;
      const isV7 = analyses[2].quality === 'dom7' && analyses[2].rootPc === 7;
      const peakAtV7 = analyses[2].tension > analyses[1].tension && analyses[2].tension > analyses[3].tension;
      return {
        solved: isIV && isV7 && peakAtV7,
        analyses,
        checks: [
          { label: 'Beat 2 builds F Major (F–A–C)', passed: isIV },
          { label: 'Beat 3 builds G7 (G–B–D–F)', passed: isV7 },
          { label: 'Tension peaks on Beat 3 before resting on Beat 4', passed: peakAtV7 },
        ],
      };
    },
    breakdown: {
      standardCode: 'MU:Cr1.1.T.HSIa',
      standardTitle: 'Functional Tonal Progression (Tonic → Subdominant → Dominant → Tonic)',
      ruleSummary: 'I (C) → IV (F) → V7 (G7) → I (C) shapes a complete tension-and-release arch.',
      takeaway:
        'Subdominant (IV) moves away from home gently; Dominant 7th (V7) introduces the tritone peak; returning to Tonic (I) releases the accumulated harmonic tension.',
    },
  },
  {
    id: 4,
    title: 'First-Species Counterpoint',
    standardTag: 'MU:Pr4.2.C.HSIa',
    objective: 'Place 1 soprano note per beat above C3→D3→E3→C3 using only consonant intervals (3rd, 5th, 6th, 8ve) with zero parallel 5ths or octaves.',
    pitchRows: DIATONIC_HIGH_TO_LOW,
    lockedBeats: [[48], [50], [52], [48]], // C3, D3, E3, C3
    initialBeats: [[67], [69], [71], [67]], // Parallel 5ths! (C-G, D-A, E-B, C-G)
    editableBeatIndices: [0, 1, 2, 3],
    maxNotesPerBeat: 1,
    evaluate: (beats) => {
      const analyses = beats.map(analyzeColumn);
      const allTwoVoices = beats.every((b) => b.length === 2);
      const allConsonant = beats.every((b) => {
        if (b.length < 2) return false;
        const sorted = [...b].sort((x, y) => x - y);
        const t = intervalTension(sorted[sorted.length - 1] - sorted[0]);
        return t <= 2; // P1/P8 (0), P5 (1), 3rds/6ths (2)
      });
      const parallels = detectOuterParallels(beats);
      const hasMotion = new Set(beats.map((b) => b[b.length - 1])).size >= 3;
      const endsStable =
        beats[3].length >= 2 &&
        [0, 4, 7].includes((Math.max(...beats[3]) - Math.min(...beats[3])) % 12);

      return {
        solved: allTwoVoices && allConsonant && parallels.length === 0 && hasMotion && endsStable,
        analyses,
        checks: [
          { label: 'One soprano note on every beat', passed: allTwoVoices },
          { label: 'Every vertical interval is consonant (3rd, 5th, 6th, 8ve)', passed: allConsonant },
          {
            label:
              parallels.length === 0
                ? 'Zero parallel 5ths or octaves'
                : `Parallel ${parallels[0].kind} between Beat ${parallels[0].fromBeat + 1} → ${parallels[0].toBeat + 1}`,
            passed: parallels.length === 0,
          },
          { label: 'Melodic variety (at least 3 distinct pitches)', passed: hasMotion },
        ],
      };
    },
    breakdown: {
      standardCode: 'MU:Pr4.2.C.HSIa',
      standardTitle: 'Voice Independence & Contrary Motion',
      ruleSummary: 'Contrary motion and imperfect consonances (3rds/6ths) preserve two independent melodic lines.',
      takeaway:
        'When two voices move in parallel 5ths or octaves, their overtones fuse and one voice disappears perceptually. Contrary motion keeps each line distinct.',
    },
  },
];
