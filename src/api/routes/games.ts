import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { applyMove, getCheckState, getLegalMoves, initializeState } from '../../engine/core/engine.js';
import { Move } from '../../engine/core/types.js';
import { definitionRegistry, listDefinitions } from '../../engine/definitions/index.js';
import { parseDefinition, validateDefinition } from '../../engine/loader/definitionLoader.js';
import { GameSession, SessionRepository } from '../../engine/store/sessionStore.js';

function serializeSession(session: GameSession) {
  const legalMoves = getLegalMoves(session.definition, session.state);
  return {
    id: session.id,
    definition: { id: session.definition.id, name: session.definition.name },
    state: session.state,
    checks: getCheckState(session.definition, session.state),
    legalMoves
  };
}

export function createGamesRouter(sessions: SessionRepository) {
  const router = Router();

  router.get('/definitions', (_req, res) => {
    res.json({ definitions: listDefinitions() });
  });

  router.post('/validate-definition', (req, res) => {
    const result = validateDefinition(req.body);
    res.json(result);
  });

  router.post('/sessions', (req, res) => {
    try {
      const presetId = req.body?.presetId as string | undefined;
      const customDefinition = req.body?.definition;

      let definition;
      if (presetId) {
        definition = definitionRegistry.get(presetId);
        if (!definition) {
          res.status(404).json({ error: 'Preset definition not found' });
          return;
        }
      } else if (customDefinition) {
        definition = parseDefinition(customDefinition);
      } else {
        res.status(400).json({ error: 'Provide presetId or definition' });
        return;
      }

      const sessionId = uuidv4();
      const session = {
        id: sessionId,
        definition,
        state: initializeState(definition)
      };
      sessions.set(session);
      res.status(201).json(serializeSession(session));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid definition' });
    }
  });

  router.get('/sessions/:id', (req, res) => {
    const session = sessions.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    res.json(serializeSession(session));
  });

  router.post('/sessions/:id/moves', (req, res) => {
    const session = sessions.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    try {
      const move = req.body as Move;
      const nextState = applyMove(session.definition, session.state, move);
      const nextSession = {
        ...session,
        state: nextState
      };
      sessions.set(nextSession);
      res.json(serializeSession(nextSession));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Move failed' });
    }
  });

  return router;
}
