export type SuiteStatus = 'Playable';

export interface SubjectGameDef {
  id:
    | 'refraction-rig'
    | 'tension-loom'
    | 'bond-forge'
    | 'redline-desk'
    | 'crossroads-ledger'
    | 'sin-subtitulos';
  subject: string;
  title: string;
  status: SuiteStatus;
  levelCountLabel: string;
  standardsLabel: string;
  codes: string[];
  summary: string;
  playable: boolean;
}

export const SUITE_GAMES: SubjectGameDef[] = [
  {
    id: 'refraction-rig',
    subject: 'Geometry',
    title: 'Refraction Rig',
    status: 'Playable',
    levelCountLabel: '5 Levels',
    standardsLabel: 'NYS Next Gen Mathematics — Geometry',
    codes: ['GEO-G.CO.1', 'GEO-G.CO.5', 'GEO-G.CO.9', 'GEO-G.SRT.2', 'GEO-G.C.2'],
    summary:
      'Route beams with mirrors, splitters, baseline rails, and circular chambers using exact reflection, similarity, and chord geometry.',
    playable: true,
  },
  {
    id: 'tension-loom',
    subject: 'Music Theory',
    title: 'Tension Loom',
    status: 'Playable',
    levelCountLabel: '4 Levels',
    standardsLabel: 'NYS P-12 Arts Standards — Music',
    codes: ['MU:Cr1.1', 'MU:Cr2.1', 'MU:Pr4.2', 'MU:Re7.2'],
    summary:
      'Polyphonic Web Audio harmonic loom: weave triads, resolve V7 tritones, shape tension arcs, and write counterpoint free of parallel fifths.',
    playable: true,
  },
  {
    id: 'bond-forge',
    subject: 'Chemistry',
    title: 'Bond Forge',
    status: 'Playable',
    levelCountLabel: '4 Levels',
    standardsLabel: 'NYSSLS — High School Chemistry',
    codes: ['HS-PS1-1', 'HS-PS1-2', 'HS-PS1-4', 'HS-PS1-7'],
    summary:
      'Forge single, double, and triple covalent bonds by valence capacity, then balance methane combustion to verify mass conservation and ΔH.',
    playable: true,
  },
  {
    id: 'redline-desk',
    subject: 'English',
    title: 'Redline Desk',
    status: 'Playable',
    levelCountLabel: '3 Editions',
    standardsLabel: 'NYS Next Gen ELA (Grades 9–12)',
    codes: ['9-10R6', '9-10R8', '11-12R8', '11-12W1'],
    summary:
      'Timed editorial desk: inspect speeches and investigative drafts against a source dossier, catch fallacies and tone shifts, and see public fallout.',
    playable: true,
  },
  {
    id: 'crossroads-ledger',
    subject: 'World History',
    title: 'Crossroads Ledger',
    status: 'Playable',
    levelCountLabel: '3 Eras',
    standardsLabel: 'NYS Social Studies Framework (9–10)',
    codes: ['9.4', '9.10', '10.3', 'Enduring Issues'],
    summary:
      'Dispatch caravans, monsoon dhows, and steam rail lines across Samarkand (1285), Calicut (1498), and Manchester (1838) under real geographic constraints.',
    playable: true,
  },
  {
    id: 'sin-subtitulos',
    subject: 'Spanish',
    title: 'Sin Subtítulos',
    status: 'Playable',
    levelCountLabel: '3 Scenes',
    standardsLabel: 'NYS World Languages (Revised 2021)',
    codes: ['Checkpoint A', 'Checkpoint B', 'Checkpoint C'],
    summary:
      'Zero-English errand vignettes with authentic Spanish signs and natural NPC reactions to false cognates, register, and past tense—no red Xs.',
    playable: true,
  },
];
