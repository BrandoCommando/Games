import { GameDefinition, GameState } from '../core/types.js';

export interface GameSession {
  id: string;
  definition: GameDefinition;
  state: GameState;
}

export interface SessionRepository {
  get(sessionId: string): GameSession | undefined;
  set(session: GameSession): void;
  list(): GameSession[];
}

export class InMemorySessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, GameSession>();

  get(sessionId: string): GameSession | undefined {
    return this.sessions.get(sessionId);
  }

  set(session: GameSession): void {
    this.sessions.set(session.id, session);
  }

  list(): GameSession[] {
    return Array.from(this.sessions.values());
  }
}
