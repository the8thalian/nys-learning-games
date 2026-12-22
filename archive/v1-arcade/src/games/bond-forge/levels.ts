import { AtomNode } from './chemistry';

export interface BondLevelDef {
  id: number;
  mode: 'bonding' | 'reaction';
  title: string;
  formula: string;
  standardTag: string;
  objective: string;
  atoms?: AtomNode[];
  breakdown: {
    standardCode: string;
    standardTitle: string;
    ruleSummary: string;
    takeaway: string;
  };
}

export const BOND_LEVELS: BondLevelDef[] = [
  {
    id: 1,
    mode: 'bonding',
    title: 'Water Molecule',
    formula: 'H₂O',
    standardTag: 'HS-PS1-1',
    objective: 'Click pairs of atoms to forge covalent bonds until Oxygen fills its octet (2 bonds) and each Hydrogen fills its duet (1 bond).',
    atoms: [
      { id: 'h1', element: 'H', x: 180, y: 260 },
      { id: 'o1', element: 'O', x: 350, y: 180 },
      { id: 'h2', element: 'H', x: 520, y: 260 },
    ],
    breakdown: {
      standardCode: 'HS-PS1-1',
      standardTitle: 'Valence Electrons & Covalent Bonding Capacity',
      ruleSummary: 'O (6 valence e⁻) needs 2 shared pairs; each H (1 valence e⁻) needs 1 shared pair.',
      takeaway:
        'Group 16 oxygen has two open valence slots and two lone pairs, while hydrogen needs one bond to complete its 1s² duet—yielding two single O—H bonds.',
    },
  },
  {
    id: 2,
    mode: 'bonding',
    title: 'Carbon Dioxide',
    formula: 'CO₂',
    standardTag: 'HS-PS1-2',
    objective: 'Forge bonds between Carbon (4 slots) and two Oxygens (2 slots each). Click an existing bond to upgrade single → double.',
    atoms: [
      { id: 'o1', element: 'O', x: 165, y: 210 },
      { id: 'c1', element: 'C', x: 350, y: 210 },
      { id: 'o2', element: 'O', x: 535, y: 210 },
    ],
    breakdown: {
      standardCode: 'HS-PS1-2',
      standardTitle: 'Double Covalent Bonds & Octet Completion',
      ruleSummary: 'O=C=O satisfies all three octets with zero formal charge.',
      takeaway:
        'Single bonds leave Carbon with 2 open valence electrons and each Oxygen with 1. Sharing two electron pairs per side forms two double bonds (O=C=O).',
    },
  },
  {
    id: 3,
    mode: 'bonding',
    title: 'Hydrogen Cyanide',
    formula: 'HCN',
    standardTag: 'HS-PS1-2',
    objective: 'Satisfy Hydrogen (1), Carbon (4), and Nitrogen (3) simultaneously as one connected molecule.',
    atoms: [
      { id: 'h1', element: 'H', x: 165, y: 210 },
      { id: 'c1', element: 'C', x: 345, y: 210 },
      { id: 'n1', element: 'N', x: 535, y: 210 },
    ],
    breakdown: {
      standardCode: 'HS-PS1-2',
      standardTitle: 'Triple Covalent Bonds in Main-Group Molecules',
      ruleSummary: 'H—C≡N uses 1 single bond + 1 triple bond to give C (4) and N (3) full octets.',
      takeaway:
        'Carbon must sit in the center because Hydrogen can only form 1 bond. Pairing C with N via a triple bond fills both remaining octets cleanly.',
    },
  },
  {
    id: 4,
    mode: 'reaction',
    title: 'Methane Combustion & Conservation of Mass',
    formula: 'CH₄ + O₂ → CO₂ + H₂O',
    standardTag: 'HS-PS1-4 · HS-PS1-7',
    objective: 'Balance reactant and product molecule counts so C, H, and O atoms are conserved on both sides, then ignite to observe ΔH.',
    breakdown: {
      standardCode: 'HS-PS1-4 / HS-PS1-7',
      standardTitle: 'Conservation of Mass & Exothermic Bond Energy',
      ruleSummary: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O  (ΔH ≈ −802 kJ/mol exothermic).',
      takeaway:
        'Atoms are neither created nor destroyed—only rearranged. Because forming strong C=O and O—H bonds releases more energy than breaking C—H and O=O bonds requires, net energy flows out as heat.',
    },
  },
];
