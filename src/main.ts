import './styles.css';
import { BondForgeGame } from './games/bond-forge/bondForgeView';
import { CrossroadsLedgerGame } from './games/crossroads-ledger/crossroadsView';
import { DraftingTableGame } from './games/drafting-table/draftingTableView';
import { RedlineDeskGame } from './games/redline-desk/redlineDeskView';
import { SinSubtitulosGame } from './games/sin-subtitulos/ui/gameView';
import { TensionLoomGame } from './games/tension-loom/tensionLoomView';
import { PLAYABLE_GAMES, PlayableGameId } from './shell/subjectSwitcher';

const LAST_GAME_KEY = 'nys-v2-active-game';

const app = document.getElementById('app');
if (!app) {
  throw new Error('Missing #app mount node');
}

let activeDestroy: (() => void) | null = null;

function launch(id: PlayableGameId): void {
  activeDestroy?.();
  activeDestroy = null;

  try {
    localStorage.setItem(LAST_GAME_KEY, id);
  } catch (err) {
    console.warn('Could not save active game selection:', err);
  }

  const meta = PLAYABLE_GAMES.find((g) => g.id === id);
  document.title = meta ? `${meta.title} · ${meta.subject}` : 'NYS Learning Games';

  switch (id) {
    case 'bond-forge': {
      const g = new BondForgeGame(app!, launch);
      activeDestroy = () => g.destroy();
      break;
    }
    case 'redline-desk': {
      const g = new RedlineDeskGame(app!, launch);
      activeDestroy = () => g.destroy();
      break;
    }
    case 'tension-loom': {
      const g = new TensionLoomGame(app!, launch);
      activeDestroy = () => g.destroy();
      break;
    }
    case 'crossroads-ledger': {
      const g = new CrossroadsLedgerGame(app!, launch);
      activeDestroy = () => g.destroy();
      break;
    }
    case 'drafting-table': {
      const g = new DraftingTableGame(app!, launch);
      activeDestroy = () => g.destroy();
      break;
    }
    default: {
      const g = new SinSubtitulosGame(app!, launch);
      activeDestroy = () => g.destroy();
      break;
    }
  }
}

let initial: PlayableGameId = 'sin-subtitulos';
try {
  const saved = localStorage.getItem(LAST_GAME_KEY);
  if (PLAYABLE_GAMES.some((g) => g.id === saved)) {
    initial = saved as PlayableGameId;
  }
} catch (err) {
  console.warn('Could not read active game selection:', err);
}

launch(initial);
