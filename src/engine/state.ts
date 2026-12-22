import { CODEX_WORDS, STAGES, StageDef, getWordById } from '../data/stages';

const STORAGE_KEY = 'sin-subtitulos-v2-save';

export interface SavedState {
  stageIdx: number;
  completedStages: number[];
  discoveredWords: string[];
  /** wordId -> meaningId guessed in pencil */
  pencilGuesses: Record<string, string>;
  verifiedWords: string[];
}

export interface VerificationResult {
  newlyVerified: string[];
  stillUnverified: number;
}

export class GameState {
  public stageIdx = 0;
  public completedStages = new Set<number>();
  public discoveredWords = new Set<string>();
  public pencilGuesses: Record<string, string> = {};
  public verifiedWords = new Set<string>();

  constructor() {
    this.load();
  }

  public get stage(): StageDef {
    return STAGES[this.stageIdx];
  }

  public load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedState>;
      if (typeof parsed.stageIdx === 'number') {
        this.stageIdx = Math.max(0, Math.min(STAGES.length - 1, parsed.stageIdx));
      }
      if (Array.isArray(parsed.completedStages)) {
        this.completedStages = new Set(parsed.completedStages);
      }
      if (Array.isArray(parsed.discoveredWords)) {
        this.discoveredWords = new Set(parsed.discoveredWords);
      }
      if (parsed.pencilGuesses && typeof parsed.pencilGuesses === 'object') {
        this.pencilGuesses = { ...parsed.pencilGuesses };
      }
      if (Array.isArray(parsed.verifiedWords)) {
        this.verifiedWords = new Set(parsed.verifiedWords);
      }
    } catch (err) {
      console.warn('Could not read saved Sin Subtitulos progress:', err);
    }
  }

  public save(): void {
    const payload: SavedState = {
      stageIdx: this.stageIdx,
      completedStages: Array.from(this.completedStages),
      discoveredWords: Array.from(this.discoveredWords),
      pencilGuesses: this.pencilGuesses,
      verifiedWords: Array.from(this.verifiedWords),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn('Could not persist Sin Subtitulos progress:', err);
    }
  }

  public setStage(idx: number): void {
    this.stageIdx = Math.max(0, Math.min(STAGES.length - 1, idx));
    this.save();
  }

  public discoverWords(ids: string[]): string[] {
    const added: string[] = [];
    for (const id of ids) {
      if (!this.discoveredWords.has(id)) {
        this.discoveredWords.add(id);
        added.push(id);
      }
    }
    if (added.length > 0) this.save();
    return added;
  }

  /** Set a pencil hypothesis in the Codex; if 3+ unverified pencil guesses are ALL correct, auto-stamp them in ink (Chants of Sennaar loop). */
  public setPencilGuess(wordId: string, meaningId: string): VerificationResult {
    this.discoveredWords.add(wordId);
    if (!this.verifiedWords.has(wordId)) {
      this.pencilGuesses[wordId] = meaningId;
    }
    const result = this.checkBatchVerification();
    this.save();
    return result;
  }

  /** Verify unverified pencil guesses in groups of 3+ when every guessed word matches its true meaning. */
  public checkBatchVerification(): VerificationResult {
    const candidates = Object.entries(this.pencilGuesses).filter(
      ([wordId]) => !this.verifiedWords.has(wordId)
    );
    const correctOnes = candidates.filter(([wordId, mId]) => {
      const w = getWordById(wordId);
      return w !== undefined && w.meaningId === mId;
    });

    const newlyVerified: string[] = [];
    if (correctOnes.length >= 3) {
      for (const [wordId] of correctOnes) {
        this.verifiedWords.add(wordId);
        newlyVerified.push(wordId);
      }
    }
    return {
      newlyVerified,
      stillUnverified: candidates.length - newlyVerified.length,
    };
  }

  /** Completing a stage verifies all key words in that stage in permanent ink. */
  public completeCurrentStage(): string[] {
    const st = this.stage;
    this.completedStages.add(st.id);
    const newlyVerified: string[] = [];
    for (const wid of st.wordIds) {
      const w = getWordById(wid);
      if (!w) continue;
      this.discoveredWords.add(wid);
      this.pencilGuesses[wid] = w.meaningId;
      if (!this.verifiedWords.has(wid)) {
        this.verifiedWords.add(wid);
        newlyVerified.push(wid);
      }
    }
    this.save();
    return newlyVerified;
  }

  public getWordStatus(wordId: string): 'unknown' | 'pencil' | 'verified' {
    if (this.verifiedWords.has(wordId)) return 'verified';
    if (this.pencilGuesses[wordId]) return 'pencil';
    return 'unknown';
  }

  public getVerifiedCount(): number {
    return this.verifiedWords.size;
  }

  public getTotalWordCount(): number {
    return CODEX_WORDS.length;
  }

  public resetProgress(): void {
    this.stageIdx = 0;
    this.completedStages.clear();
    this.discoveredWords.clear();
    this.pencilGuesses = {};
    this.verifiedWords.clear();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('Could not clear saved progress:', err);
    }
  }
}
