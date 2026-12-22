import './styles.css';
import { BondForgeView } from './games/bond-forge/bondForgeView';
import { CrossroadsLedgerView } from './games/crossroads-ledger/crossroadsView';
import { RedlineDeskView } from './games/redline-desk/redlineDeskView';
import { RefractionRigView } from './games/refraction-rig/ui/refractionRigView';
import { SinSubtitulosView } from './games/sin-subtitulos/sinSubtitulosView';
import { TensionLoomView } from './games/tension-loom/tensionLoomView';
import { SubjectGameDef } from './shell/registry';

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app root element');

let activeCleanup: (() => void) | null = null;

function launchGame(gameId: SubjectGameDef['id']): void {
  activeCleanup?.();
  activeCleanup = null;

  switch (gameId) {
    case 'refraction-rig': {
      const view = new RefractionRigView(app!, launchGame);
      activeCleanup = () => view.destroy();
      break;
    }
    case 'tension-loom': {
      const view = new TensionLoomView(app!, launchGame);
      activeCleanup = () => view.destroy();
      break;
    }
    case 'bond-forge': {
      const view = new BondForgeView(app!, launchGame);
      activeCleanup = () => view.destroy();
      break;
    }
    case 'redline-desk': {
      const view = new RedlineDeskView(app!, launchGame);
      activeCleanup = () => view.destroy();
      break;
    }
    case 'crossroads-ledger': {
      const view = new CrossroadsLedgerView(app!, launchGame);
      activeCleanup = () => view.destroy();
      break;
    }
    case 'sin-subtitulos': {
      const view = new SinSubtitulosView(app!, launchGame);
      activeCleanup = () => view.destroy();
      break;
    }
  }
}

// Launch straight into the full-viewport playable Canvas
launchGame('refraction-rig');
