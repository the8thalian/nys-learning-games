export const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToLabel(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function pitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

/** Pairwise harmonic roughness / tension score for a pitch-class interval (0..11) */
export function intervalTension(semitones: number): number {
  const ic = ((semitones % 12) + 12) % 12;
  switch (ic) {
    case 0:
      return 0; // Unison / Octave
    case 7:
      return 1; // Perfect 5th
    case 3:
    case 4:
    case 8:
    case 9:
      return 2; // 3rds & 6ths
    case 5:
      return 3; // Perfect 4th
    case 2:
    case 10:
      return 6; // M2 / m7
    case 1:
    case 6:
    case 11:
      return 9; // m2 / Tritone / M7
    default:
      return 4;
  }
}

export function intervalName(semitones: number): string {
  const ic = ((semitones % 12) + 12) % 12;
  const names: Record<number, string> = {
    0: 'P8/P1',
    1: 'm2',
    2: 'M2',
    3: 'm3',
    4: 'M3',
    5: 'P4',
    6: 'TT',
    7: 'P5',
    8: 'm6',
    9: 'M6',
    10: 'm7',
    11: 'M7',
  };
  return names[ic] ?? '';
}

export interface ChordAnalysis {
  notes: number[];
  symbol: string;
  quality: 'major' | 'minor' | 'dom7' | 'dim' | 'dyad' | 'other' | 'empty';
  rootPc: number | null;
  tension: number; // 0..10 normalized tension score
  hasTritone: boolean;
}

export function analyzeColumn(rawNotes: number[]): ChordAnalysis {
  const notes = [...new Set(rawNotes)].sort((a, b) => a - b);
  if (notes.length === 0) {
    return { notes, symbol: '—', quality: 'empty', rootPc: null, tension: 0, hasTritone: false };
  }
  if (notes.length === 1) {
    return {
      notes,
      symbol: NOTE_NAMES[pitchClass(notes[0])],
      quality: 'other',
      rootPc: pitchClass(notes[0]),
      tension: 1,
      hasTritone: false,
    };
  }

  let totalPairTension = 0;
  let pairs = 0;
  let hasTritone = false;
  for (let i = 0; i < notes.length; i++) {
    for (let j = i + 1; j < notes.length; j++) {
      const diff = notes[j] - notes[i];
      if (diff % 12 === 6) hasTritone = true;
      totalPairTension += intervalTension(diff);
      pairs += 1;
    }
  }
  const avgTension = pairs > 0 ? totalPairTension / pairs : 0;
  const tension = Math.min(10, Math.round((avgTension + (hasTritone ? 2.5 : 0)) * 10) / 10);

  const pcs = [...new Set(notes.map(pitchClass))];
  if (pcs.length === 2) {
    const ic = (notes[notes.length - 1] - notes[0]) % 12;
    return {
      notes,
      symbol: `${NOTE_NAMES[pitchClass(notes[0])]} (${intervalName(ic)})`,
      quality: 'dyad',
      rootPc: pitchClass(notes[0]),
      tension,
      hasTritone,
    };
  }

  // Test every pitch class as candidate root for triads & dom7
  const has = (root: number, offset: number) => pcs.includes((root + offset) % 12);
  for (const r of pcs) {
    if (has(r, 4) && has(r, 7) && has(r, 10)) {
      return { notes, symbol: `${NOTE_NAMES[r]}7`, quality: 'dom7', rootPc: r, tension, hasTritone };
    }
  }
  for (const r of pcs) {
    if (has(r, 4) && has(r, 7) && pcs.length === 3) {
      return { notes, symbol: NOTE_NAMES[r], quality: 'major', rootPc: r, tension, hasTritone };
    }
    if (has(r, 3) && has(r, 7) && pcs.length === 3) {
      return { notes, symbol: `${NOTE_NAMES[r]}m`, quality: 'minor', rootPc: r, tension, hasTritone };
    }
    if (has(r, 3) && has(r, 6) && pcs.length === 3) {
      return { notes, symbol: `${NOTE_NAMES[r]}°`, quality: 'dim', rootPc: r, tension, hasTritone };
    }
  }

  return {
    notes,
    symbol: pcs.map((p) => NOTE_NAMES[p]).join('-'),
    quality: 'other',
    rootPc: pitchClass(notes[0]),
    tension,
    hasTritone,
  };
}

export interface ParallelViolation {
  fromBeat: number;
  toBeat: number;
  kind: 'P5' | 'P8';
}

/** Detects parallel 5ths or parallel octaves between outer voices (bass & top voice) */
export function detectOuterParallels(columns: number[][]): ParallelViolation[] {
  const out: ParallelViolation[] = [];
  for (let i = 0; i < columns.length - 1; i++) {
    const a = [...columns[i]].sort((x, y) => x - y);
    const b = [...columns[i + 1]].sort((x, y) => x - y);
    if (a.length < 2 || b.length < 2) continue;
    const bass1 = a[0];
    const sop1 = a[a.length - 1];
    const bass2 = b[0];
    const sop2 = b[b.length - 1];
    const dBass = bass2 - bass1;
    const dSop = sop2 - sop1;
    if (dBass === 0 || dSop === 0) continue;
    if (Math.sign(dBass) !== Math.sign(dSop)) continue; // Contrary motion is safe!

    const ic1 = (sop1 - bass1) % 12;
    const ic2 = (sop2 - bass2) % 12;
    if (ic1 === 7 && ic2 === 7) out.push({ fromBeat: i, toBeat: i + 1, kind: 'P5' });
    if (ic1 === 0 && ic2 === 0) out.push({ fromBeat: i, toBeat: i + 1, kind: 'P8' });
  }
  return out;
}
