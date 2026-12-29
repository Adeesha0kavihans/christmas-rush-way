import './style.css';
import { startGame } from './Game.js';
import { initializeFirebase } from './firebase.js';

startGame();
initializeFirebase().catch((error) => {
  console.error('Firebase initialization failed:', error);
});
