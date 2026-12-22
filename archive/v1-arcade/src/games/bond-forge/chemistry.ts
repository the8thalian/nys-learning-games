export type ElementSymbol = 'H' | 'C' | 'N' | 'O';

export interface ElementInfo {
  symbol: ElementSymbol;
  name: string;
  atomicNumber: number;
  valenceElectrons: number;
  neededBonds: number; // Octet/duet covalent capacity
  lonePairs: number;
  color: string;
}

export const ELEMENTS: Record<ElementSymbol, ElementInfo> = {
  H: { symbol: 'H', name: 'Hydrogen', atomicNumber: 1, valenceElectrons: 1, neededBonds: 1, lonePairs: 0, color: '#e2e8f0' },
  C: { symbol: 'C', name: 'Carbon', atomicNumber: 6, valenceElectrons: 4, neededBonds: 4, lonePairs: 0, color: '#94a3b8' },
  N: { symbol: 'N', name: 'Nitrogen', atomicNumber: 7, valenceElectrons: 5, neededBonds: 3, lonePairs: 1, color: '#60a5fa' },
  O: { symbol: 'O', name: 'Oxygen', atomicNumber: 8, valenceElectrons: 6, neededBonds: 2, lonePairs: 2, color: '#f87171' },
};

export interface AtomNode {
  id: string;
  element: ElementSymbol;
  x: number;
  y: number;
}

export interface BondEdge {
  a: string;
  b: string;
  order: 1 | 2 | 3;
}

export interface AtomStatus {
  id: string;
  bondSum: number;
  needed: number;
  state: 'satisfied' | 'open' | 'overloaded';
}

export function evaluateMolecule(atoms: AtomNode[], bonds: BondEdge[]): {
  atomStatuses: Record<string, AtomStatus>;
  allSatisfied: boolean;
  connected: boolean;
} {
  const sums: Record<string, number> = {};
  const adj: Record<string, string[]> = {};
  for (const atom of atoms) {
    sums[atom.id] = 0;
    adj[atom.id] = [];
  }
  for (const b of bonds) {
    sums[b.a] = (sums[b.a] ?? 0) + b.order;
    sums[b.b] = (sums[b.b] ?? 0) + b.order;
    adj[b.a]?.push(b.b);
    adj[b.b]?.push(b.a);
  }

  const atomStatuses: Record<string, AtomStatus> = {};
  let allSatisfied = atoms.length > 0;
  for (const atom of atoms) {
    const needed = ELEMENTS[atom.element].neededBonds;
    const bondSum = sums[atom.id] ?? 0;
    const state = bondSum === needed ? 'satisfied' : bondSum < needed ? 'open' : 'overloaded';
    if (state !== 'satisfied') allSatisfied = false;
    atomStatuses[atom.id] = { id: atom.id, bondSum, needed, state };
  }

  // BFS connectivity check
  let connected = false;
  if (atoms.length > 0) {
    const visited = new Set<string>([atoms[0].id]);
    const q = [atoms[0].id];
    while (q.length > 0) {
      const cur = q.shift()!;
      for (const nxt of adj[cur] ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          q.push(nxt);
        }
      }
    }
    connected = visited.size === atoms.length;
  }

  return { atomStatuses, allSatisfied, connected };
}

/** Real average bond dissociation energies (kJ/mol) for methane combustion */
export interface CombustionCoeffs {
  ch4: number;
  o2: number;
  co2: number;
  h2o: number;
}

export function evaluateCombustion(c: CombustionCoeffs): {
  reactants: { C: number; H: number; O: number };
  products: { C: number; H: number; O: number };
  balanced: boolean;
  isLowestRatio: boolean;
  brokenKj: number;
  formedKj: number;
  deltaH: number;
} {
  const reactants = { C: c.ch4, H: c.ch4 * 4, O: c.o2 * 2 };
  const products = { C: c.co2, H: c.h2o * 2, O: c.co2 * 2 + c.h2o };
  const balanced =
    c.ch4 > 0 &&
    c.o2 > 0 &&
    c.co2 > 0 &&
    c.h2o > 0 &&
    reactants.C === products.C &&
    reactants.H === products.H &&
    reactants.O === products.O;

  const isLowestRatio = balanced && c.ch4 === 1 && c.o2 === 2 && c.co2 === 1 && c.h2o === 2;

  // Bond energies (kJ/mol): C-H = 413, O=O = 498, C=O (in CO2) = 799, O-H = 463
  const brokenKj = c.ch4 * (4 * 413) + c.o2 * 498;
  const formedKj = c.co2 * (2 * 799) + c.h2o * (2 * 463);
  const deltaH = brokenKj - formedKj;

  return { reactants, products, balanced, isLowestRatio, brokenKj, formedKj, deltaH };
}
