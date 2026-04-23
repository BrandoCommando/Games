import express from 'express';
import { createGamesRouter } from './routes/games.js';
import { InMemorySessionRepository } from '../engine/store/sessionStore.js';

export function createApp() {
  const app = express();
  const sessions = new InMemorySessionRepository();

  app.use(express.json());
  app.use('/games', createGamesRouter(sessions));

  return app;
}
