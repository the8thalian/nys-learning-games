import { BOND_FORGE_STAGES, BondForgeStage } from './data';

const STORAGE_KEY = 'bond-forge-v2-save';

interface SavedBondForge {
  stageIdx: number;
  completedStages: number[];
}

export class BondForgeState {
  public stageIdx = 0;
  public completedStages = new Set<number>();

  constructor() {
    this.load();
  }

  public get stage(): BondForgeStage {
    return BOND_FORGE_STAGES[this.stageIdx];
  }

  public load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedBondForge>;
      if (typeof parsed.stageIdx === 'number') {
        this.stageIdx = Math.max(0, Math.min(BOND_FORGE_STAGES.length - 1, parsed.stageIdx));
      }
      if (Array.isArray(parsed.completedStages)) {
        this.completedStages = new Set(parsed.completedStages);
      }
    } catch (err) {
      console.warn('Could not read saved Bond Forge progress:', err);
    }
  }

  public save(): void {
    try {
      const payload: SavedBondForge = {
        stageIdx: this.stageIdx,
        completedStages: Array.from(this.completedStages),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn('Could not persist Bond Forge progress:', err);
    }
  }

  public setStage(idx: number): void {
    this.stageIdx = Math.max(0, Math.min(BOND_FORGE_STAGES.length - 1, idx));
    this.save();
  }

  public markCurrentCompleted(): void {
    this.completedStages.add(this.stage.id);
    this.save();
  }

  public resetProgress(): void {
    this.stageIdx = 0;
    this.completedStages.clear();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('Could not reset Bond Forge progress:', err);
    }
  }
}
