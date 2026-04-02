import './style.css';
import { createGame } from './game/Game';

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('Game root #app was not found.');
}

createGame(root);
