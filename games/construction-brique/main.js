// Point d'entrée : l'assemblage du jeu est dans game/game.js.
import './style.css';
import { startGame } from './game/game.js';

startGame(document.getElementById('app')).catch((err) => {
  // Ne devrait jamais arriver (chaque module se replie seul) ; visible dans la console pour le débogage.
  console.error('[construction-brique] échec du démarrage', err);
});
