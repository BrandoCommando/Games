import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/api/app.js';

describe('games api', () => {
  it('lists built-in definitions', async () => {
    const app = createApp();
    const response = await request(app).get('/games/definitions');

    expect(response.status).toBe(200);
    expect(response.body.definitions.map((def: { id: string }) => def.id)).toEqual(
      expect.arrayContaining(['chess', 'checkers', 'tictactoe'])
    );
  });

  it('creates tic tac toe session and applies legal move', async () => {
    const app = createApp();

    const create = await request(app).post('/games/sessions').send({ presetId: 'tictactoe' });
    expect(create.status).toBe(201);

    const sessionId = create.body.id;
    const move = await request(app)
      .post(`/games/sessions/${sessionId}/moves`)
      .send({ from: { x: 0, y: 0 }, to: { x: 0, y: 0 } });

    expect(move.status).toBe(200);
    expect(move.body.state.board.pieces).toHaveLength(1);
    expect(move.body.state.turn).toBe('o');
  });

  it('validates custom definitions', async () => {
    const app = createApp();

    const valid = await request(app).post('/games/validate-definition').send({});
    expect(valid.status).toBe(200);
    expect(valid.body.valid).toBe(false);
    expect(Array.isArray(valid.body.errors)).toBe(true);
  });
});
