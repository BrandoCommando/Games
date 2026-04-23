import { describe, expect, it } from 'vitest';
import { applyMove, getLegalMoves, initializeState } from '../src/engine/core/engine.js';
import { GameDefinition } from '../src/engine/core/types.js';
import { parseDefinition } from '../src/engine/loader/definitionLoader.js';
import chessJson from '../src/engine/definitions/chess.json' with { type: 'json' };
import tttJson from '../src/engine/definitions/tictactoe.json' with { type: 'json' };

const pinnedChess: GameDefinition = {
  id: 'pinned',
  name: 'Pinned Chess',
  board: { width: 8, height: 8 },
  players: ['white', 'black'],
  turnOrder: ['white', 'black'],
  movementPatterns: [
    { id: 'line', directions: [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }], maxSteps: 7, canCapture: true, canMove: true },
    { id: 'king', directions: [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }, { dx: 1, dy: 1 }, { dx: -1, dy: 1 }, { dx: 1, dy: -1 }, { dx: -1, dy: -1 }], maxSteps: 1, canCapture: true, canMove: true }
  ],
  pieceTypes: [
    { id: 'whiteKing', side: 'white', symbol: 'K', movementPatternIds: ['king'], isKing: true },
    { id: 'whiteRook', side: 'white', symbol: 'R', movementPatternIds: ['line'] },
    { id: 'blackKing', side: 'black', symbol: 'k', movementPatternIds: ['king'], isKing: true },
    { id: 'blackRook', side: 'black', symbol: 'r', movementPatternIds: ['line'] }
  ],
  initialSetup: [
    { type: 'whiteKing', x: 4, y: 7 },
    { type: 'whiteRook', x: 4, y: 6 },
    { type: 'blackRook', x: 4, y: 0 },
    { type: 'blackKing', x: 0, y: 0 }
  ],
  winConditions: [{ type: 'noMoves', requireCheck: true }],
  rules: { selfCheckPrevention: true }
};

const checkersCapture: GameDefinition = {
  id: 'checkersCapture',
  name: 'Checkers Capture',
  board: { width: 8, height: 8 },
  players: ['red', 'black'],
  turnOrder: ['red', 'black'],
  movementPatterns: [
    { id: 'redMove', directions: [{ dx: 1, dy: -1 }, { dx: -1, dy: -1 }], maxSteps: 1, canCapture: false, canMove: true },
    { id: 'redCapture', directions: [{ dx: 1, dy: -1 }, { dx: -1, dy: -1 }], maxSteps: 2, canCapture: true, canMove: false, canJump: true, requireEmptyMiddle: true }
  ],
  pieceTypes: [
    { id: 'redMan', side: 'red', symbol: 'r', movementPatternIds: ['redMove', 'redCapture'], promote: { targetType: 'redKing', when: { toY: [0] } } },
    { id: 'redKing', side: 'red', symbol: 'R', movementPatternIds: ['redMove', 'redCapture'] },
    { id: 'blackMan', side: 'black', symbol: 'b', movementPatternIds: ['redMove'] }
  ],
  initialSetup: [
    { type: 'redMan', x: 2, y: 2 },
    { type: 'blackMan', x: 3, y: 1 }
  ],
  winConditions: [{ type: 'eliminate' }],
  rules: { mustCapture: true }
};

describe('engine', () => {
  it('rejects move that leaves king in check', () => {
    const state = initializeState(pinnedChess);
    const legal = getLegalMoves(pinnedChess, state, 'white');
    const illegalPinnedMove = legal.find((move) => move.from.x === 4 && move.from.y === 6 && move.to.x === 5 && move.to.y === 6);
    expect(illegalPinnedMove).toBeUndefined();
  });

  it('forces capture and promotes checkers man to king', () => {
    const state = initializeState(checkersCapture);
    const legal = getLegalMoves(checkersCapture, state, 'red');
    expect(legal).toHaveLength(1);
    expect(legal[0].to).toEqual({ x: 4, y: 0 });

    const next = applyMove(checkersCapture, state, { from: { x: 2, y: 2 }, to: { x: 4, y: 0 } });
    const moved = next.board.pieces.find((piece) => piece.position.x === 4 && piece.position.y === 0);
    expect(moved?.type).toBe('redKing');
    expect(next.status).toBe('win');
    expect(next.winner).toBe('red');
  });

  it('supports tic tac toe placement and win detection', () => {
    const def = parseDefinition(tttJson);
    let state = initializeState(def);

    state = applyMove(def, state, { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } }); // x
    state = applyMove(def, state, { from: { x: 1, y: 0 }, to: { x: 1, y: 0 } }); // o
    state = applyMove(def, state, { from: { x: 0, y: 1 }, to: { x: 0, y: 1 } }); // x
    state = applyMove(def, state, { from: { x: 1, y: 1 }, to: { x: 1, y: 1 } }); // o
    state = applyMove(def, state, { from: { x: 0, y: 2 }, to: { x: 0, y: 2 } }); // x wins column

    expect(state.status).toBe('win');
    expect(state.winner).toBe('x');
  });

  it('parses chess preset definition', () => {
    const chess = parseDefinition(chessJson);
    expect(chess.id).toBe('chess');
    expect(chess.board.width).toBe(8);
  });
});
