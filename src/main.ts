import './styles.css';
import { BondForgeGame } from './games/bond-forge/bondForgeView';
import { SinSubtitulosGame } from './games/sin-subtitulos/ui/gameView';
import { PlayableGameId } from './shell/subjectSwitcher';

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

  if (id === 'bond-forge') {
    document.title = 'Bond Forge · Chemistry';
    const game = new BondForgeGame(app!, launch);
    activeDestroy = () => game.destroy();
  } else {
    document.title = 'Sin Subtítulos · Spanish';
    const game = new SinSubtitulosGame(app!, launch);
    activeDestroy = () => game.destroy();
  }
}

let initial: PlayableGameId = 'bond-forge';
try {
  const saved = localStorage.getItem(LAST_GAME_KEY);
  if (saved === 'sin-subtitulos' || saved === 'bond-forge') {
    initial = saved;
  }
} catch (err) {
  console.warn('Could not read active game selection:', err);
}

launch(initial);
