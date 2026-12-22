import './styles.css';
import { SinSubtitulosGame } from './ui/gameView';

const app = document.getElementById('app');
if (!app) {
  throw new Error('Missing #app mount node');
}

new SinSubtitulosGame(app);
