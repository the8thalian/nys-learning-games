export type ElementSymbol = 'H' | 'C' | 'N' | 'O';

export interface ElementInfo {
  symbol: ElementSymbol;
  name: string;
  atomicMass: number;
  valence: number;
  fill: string;
  stroke: string;
  text: string;
  radius: number;
}

export const ELEMENTS: Record<ElementSymbol, ElementInfo> = {
  H: {
    symbol: 'H',
    name: 'Hydrogen',
    atomicMass: 1,
    valence: 1,
    fill: '#FAF7F0',
    stroke: '#2C343C',
    text: '#1E242B',
    radius: 22,
  },
  O: {
    symbol: 'O',
    name: 'Oxygen',
    atomicMass: 16,
    valence: 2,
    fill: '#C45B3B',
    stroke: '#7A331E',
    text: '#FAF7F0',
    radius: 28,
  },
  N: {
    symbol: 'N',
    name: 'Nitrogen',
    atomicMass: 14,
    valence: 3,
    fill: '#23557A',
    stroke: '#163852',
    text: '#FAF7F0',
    radius: 28,
  },
  C: {
    symbol: 'C',
    name: 'Carbon',
    atomicMass: 12,
    valence: 4,
    fill: '#30363D',
    stroke: '#181C20',
    text: '#FAF7F0',
    radius: 30,
  },
};

export interface AtomNodeDef {
  id: string;
  element: ElementSymbol;
  x: number;
  y: number;
}

export interface MoleculeTask {
  id: string;
  formula: string;
  name: string;
  prompt: string;
  atoms: AtomNodeDef[];
  /** Optional hint on bond types required */
  requiresDouble?: boolean;
  requiresTriple?: boolean;
}

export interface SpeciesDef {
  id: string;
  formula: string;
  name: string;
  composition: Partial<Record<ElementSymbol, number>>;
  /** Representative bond energy per mole of this species (kJ/mol) */
  bondEnergyKj: number;
  /** Visual atom layout offsets for miniature pan rendering */
  miniAtoms: Array<{ el: ElementSymbol; dx: number; dy: number }>;
  miniBonds: Array<[number, number, 1 | 2 | 3]>;
}

export interface ReactionDef {
  equationLabel: string;
  name: string;
  prompt: string;
  reactants: SpeciesDef[];
  products: SpeciesDef[];
  /** Exact lowest whole-number solution coefficients */
  solutionReactants: number[];
  solutionProducts: number[];
  /** Burner temperature needed without catalyst (°C) */
  eaTempC: number;
  /** Lowered temperature when catalyst is engaged (°C) */
  catalyzedEaTempC?: number;
  catalystLabel?: string;
  /** Max bench burner temperature (°C) */
  maxBurnerC: number;
  /** Standard enthalpy change per stoichiometric reaction (kJ/mol) */
  deltaHKj: number;
  brokenKj: number;
  formedKj: number;
}

export interface LabCodexEntry {
  id: string;
  stageId: number;
  title: string;
  standardCode: string;
  rule: string;
}

export interface BondForgeStage {
  id: number;
  title: string;
  subtitle: string;
  mode: 'build' | 'reaction';
  tasks?: MoleculeTask[];
  reaction?: ReactionDef;
  codex: LabCodexEntry;
}

export const BOND_FORGE_STAGES: BondForgeStage[] = [
  {
    id: 1,
    title: 'Valence & Octet',
    subtitle: 'Molecular Bench · H₂O and NH₃',
    mode: 'build',
    tasks: [
      {
        id: 'h2o',
        formula: 'H₂O',
        name: 'Water',
        prompt: 'Connect the atoms so Hydrogen completes its duet (1 bond) and Oxygen completes its octet (2 bonds).',
        atoms: [
          { id: 'h1', element: 'H', x: 320, y: 270 },
          { id: 'o1', element: 'O', x: 480, y: 205 },
          { id: 'h2', element: 'H', x: 640, y: 270 },
        ],
      },
      {
        id: 'nh3',
        formula: 'NH₃',
        name: 'Ammonia',
        prompt: 'Nitrogen has 5 valence electrons and needs 3 shared pairs to fill its octet.',
        atoms: [
          { id: 'n1', element: 'N', x: 480, y: 195 },
          { id: 'h1', element: 'H', x: 335, y: 275 },
          { id: 'h2', element: 'H', x: 480, y: 335 },
          { id: 'h3', element: 'H', x: 625, y: 275 },
        ],
      },
    ],
    codex: {
      id: 'octet-rule',
      stageId: 1,
      title: 'Valence Electrons & the Octet Rule',
      standardCode: 'NYSSLS HS-PS1-1',
      rule: 'Main-group nonmetals share electrons until their outer shell is full: H forms 1 bond (duet), O forms 2, N forms 3, and C forms 4 (octet).',
    },
  },

  {
    id: 2,
    title: 'Multiple Bonds',
    subtitle: 'Molecular Bench · CO₂ and HCN',
    mode: 'build',
    tasks: [
      {
        id: 'co2',
        formula: 'CO₂',
        name: 'Carbon Dioxide',
        prompt: 'Single bonds leave unpaired electrons on C and O. Click an existing bond to share a second pair (=).',
        atoms: [
          { id: 'o1', element: 'O', x: 300, y: 235 },
          { id: 'c1', element: 'C', x: 480, y: 235 },
          { id: 'o2', element: 'O', x: 660, y: 235 },
        ],
        requiresDouble: true,
      },
      {
        id: 'hcn',
        formula: 'HCN',
        name: 'Hydrogen Cyanide',
        prompt: 'Hydrogen can only form 1 bond, so Carbon and Nitrogen must share three pairs (≡).',
        atoms: [
          { id: 'h1', element: 'H', x: 300, y: 235 },
          { id: 'c1', element: 'C', x: 470, y: 235 },
          { id: 'n1', element: 'N', x: 650, y: 235 },
        ],
        requiresTriple: true,
      },
    ],
    codex: {
      id: 'multiple-bonds',
      stageId: 2,
      title: 'Double & Triple Covalent Bonds',
      standardCode: 'NYSSLS HS-PS1-1 · HS-PS1-2',
      rule: 'When fewer neighboring atoms are available than open valence slots, atoms share two (=) or three (≡) electron pairs; higher bond order means shorter, stronger bonds.',
    },
  },

  {
    id: 3,
    title: 'Conservation of Mass',
    subtitle: 'Analytical Balance · Water Synthesis',
    mode: 'reaction',
    reaction: {
      equationLabel: 'H₂ + O₂ → H₂O',
      name: 'Hydrogen-Oxygen Synthesis',
      prompt: 'Level the brass balance so every H and O atom is conserved in the simplest whole-number ratio, then heat past 500 °C.',
      reactants: [
        {
          id: 'r-h2',
          formula: 'H₂',
          name: 'Hydrogen',
          composition: { H: 2 },
          bondEnergyKj: 436,
          miniAtoms: [{ el: 'H', dx: -8, dy: 0 }, { el: 'H', dx: 8, dy: 0 }],
          miniBonds: [[0, 1, 1]],
        },
        {
          id: 'r-o2',
          formula: 'O₂',
          name: 'Oxygen',
          composition: { O: 2 },
          bondEnergyKj: 498,
          miniAtoms: [{ el: 'O', dx: -10, dy: 0 }, { el: 'O', dx: 10, dy: 0 }],
          miniBonds: [[0, 1, 2]],
        },
      ],
      products: [
        {
          id: 'p-h2o',
          formula: 'H₂O',
          name: 'Water',
          composition: { H: 2, O: 1 },
          bondEnergyKj: 927,
          miniAtoms: [{ el: 'O', dx: 0, dy: -4 }, { el: 'H', dx: -11, dy: 7 }, { el: 'H', dx: 11, dy: 7 }],
          miniBonds: [[0, 1, 1], [0, 2, 1]],
        },
      ],
      solutionReactants: [2, 1],
      solutionProducts: [2],
      eaTempC: 500,
      maxBurnerC: 700,
      deltaHKj: -484,
      brokenKj: 1370,
      formedKj: 1854,
    },
    codex: {
      id: 'conservation-mass',
      stageId: 3,
      title: 'Law of Conservation of Mass',
      standardCode: 'NYSSLS HS-PS1-7',
      rule: 'Chemical reactions rearrange existing atoms without creating or destroying them; a balanced equation matches every element count and total atomic mass across both sides.',
    },
  },

  {
    id: 4,
    title: 'Combustion & Bond Energy',
    subtitle: 'Calorimeter · Methane Combustion',
    mode: 'reaction',
    reaction: {
      equationLabel: 'CH₄ + O₂ → CO₂ + H₂O',
      name: 'Methane Combustion',
      prompt: 'Balance C, H, and O across both pans, heat past 600 °C ignition energy, and measure the exothermic heat release (ΔH).',
      reactants: [
        {
          id: 'r-ch4',
          formula: 'CH₄',
          name: 'Methane',
          composition: { C: 1, H: 4 },
          bondEnergyKj: 1652,
          miniAtoms: [
            { el: 'C', dx: 0, dy: 0 },
            { el: 'H', dx: -11, dy: -8 },
            { el: 'H', dx: 11, dy: -8 },
            { el: 'H', dx: -11, dy: 8 },
            { el: 'H', dx: 11, dy: 8 },
          ],
          miniBonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
        },
        {
          id: 'r-o2',
          formula: 'O₂',
          name: 'Oxygen',
          composition: { O: 2 },
          bondEnergyKj: 498,
          miniAtoms: [{ el: 'O', dx: -10, dy: 0 }, { el: 'O', dx: 10, dy: 0 }],
          miniBonds: [[0, 1, 2]],
        },
      ],
      products: [
        {
          id: 'p-co2',
          formula: 'CO₂',
          name: 'Carbon Dioxide',
          composition: { C: 1, O: 2 },
          bondEnergyKj: 1598,
          miniAtoms: [{ el: 'C', dx: 0, dy: 0 }, { el: 'O', dx: -14, dy: 0 }, { el: 'O', dx: 14, dy: 0 }],
          miniBonds: [[0, 1, 2], [0, 2, 2]],
        },
        {
          id: 'p-h2o',
          formula: 'H₂O',
          name: 'Water',
          composition: { H: 2, O: 1 },
          bondEnergyKj: 926,
          miniAtoms: [{ el: 'O', dx: 0, dy: -4 }, { el: 'H', dx: -11, dy: 7 }, { el: 'H', dx: 11, dy: 7 }],
          miniBonds: [[0, 1, 1], [0, 2, 1]],
        },
      ],
      solutionReactants: [1, 2],
      solutionProducts: [1, 2],
      eaTempC: 600,
      maxBurnerC: 700,
      deltaHKj: -802,
      brokenKj: 2648,
      formedKj: 3450,
    },
    codex: {
      id: 'bond-energy',
      stageId: 4,
      title: 'Exothermic Reactions & Bond Energy',
      standardCode: 'NYSSLS HS-PS1-4 · HS-PS1-7',
      rule: 'Breaking reactant bonds always absorbs energy; forming product bonds releases energy. Combustion is exothermic (ΔH < 0) because the new C=O and O—H bonds release more energy than breaking C—H and O=O absorbs.',
    },
  },

  {
    id: 5,
    title: 'Catalysts & Triple Bonds',
    subtitle: 'Haber-Bosch Bench · Iron Catalyst (Fe)',
    mode: 'reaction',
    reaction: {
      equationLabel: 'N₂ + H₂ → NH₃',
      name: 'Ammonia Synthesis',
      prompt: 'Breaking the N≡N triple bond requires 850 °C—above the burner’s 700 °C limit. Balance the reaction and insert the Iron (Fe) catalyst to lower activation energy.',
      reactants: [
        {
          id: 'r-n2',
          formula: 'N₂',
          name: 'Nitrogen',
          composition: { N: 2 },
          bondEnergyKj: 945,
          miniAtoms: [{ el: 'N', dx: -10, dy: 0 }, { el: 'N', dx: 10, dy: 0 }],
          miniBonds: [[0, 1, 3]],
        },
        {
          id: 'r-h2',
          formula: 'H₂',
          name: 'Hydrogen',
          composition: { H: 2 },
          bondEnergyKj: 436,
          miniAtoms: [{ el: 'H', dx: -8, dy: 0 }, { el: 'H', dx: 8, dy: 0 }],
          miniBonds: [[0, 1, 1]],
        },
      ],
      products: [
        {
          id: 'p-nh3',
          formula: 'NH₃',
          name: 'Ammonia',
          composition: { N: 1, H: 3 },
          bondEnergyKj: 1173,
          miniAtoms: [
            { el: 'N', dx: 0, dy: -3 },
            { el: 'H', dx: -11, dy: 7 },
            { el: 'H', dx: 0, dy: 11 },
            { el: 'H', dx: 11, dy: 7 },
          ],
          miniBonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
        },
      ],
      solutionReactants: [1, 3],
      solutionProducts: [2],
      eaTempC: 850,
      catalyzedEaTempC: 450,
      catalystLabel: 'Iron Catalyst (Fe)',
      maxBurnerC: 700,
      deltaHKj: -92,
      brokenKj: 2253,
      formedKj: 2345,
    },
    codex: {
      id: 'catalyst-ea',
      stageId: 5,
      title: 'Catalysts & Activation Energy (Ea)',
      standardCode: 'NYSSLS HS-PS1-4 · HS-PS1-5',
      rule: 'A catalyst provides an alternate pathway with lower activation energy (Ea) without being consumed or changing net ΔH, enabling stubborn bonds like N≡N to react at practical temperatures.',
    },
  },
];

export function computePanSummary(
  species: SpeciesDef[],
  coeffs: number[]
): { counts: Record<ElementSymbol, number>; massAmu: number } {
  const counts: Record<ElementSymbol, number> = { H: 0, C: 0, N: 0, O: 0 };
  let massAmu = 0;
  species.forEach((sp, idx) => {
    const c = coeffs[idx] ?? 1;
    for (const [el, n] of Object.entries(sp.composition) as Array<[ElementSymbol, number]>) {
      counts[el] += n * c;
      massAmu += n * c * ELEMENTS[el].atomicMass;
    }
  });
  return { counts, massAmu };
}

export function gcdArray(nums: number[]): number {
  const gcd2 = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd2(b, a % b));
  return nums.reduce((acc, n) => gcd2(acc, n), nums[0] ?? 1);
}
