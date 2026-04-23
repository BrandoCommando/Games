import { Coordinate, GameDefinition, GameState, PieceOnBoard, PlayerId } from '../core/types.js';

const lineDirections = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
  { dx: 1, dy: 1 },
  { dx: 1, dy: -1 },
  { dx: -1, dy: 1 },
  { dx: -1, dy: -1 }
];

export function inBounds(definition: GameDefinition, coord: Coordinate): boolean {
  return coord.x >= 0 && coord.y >= 0 && coord.x < definition.board.width && coord.y < definition.board.height;
}

export function coordEquals(a: Coordinate, b: Coordinate): boolean {
  return a.x === b.x && a.y === b.y;
}

export function pieceAt(state: GameState, coord: Coordinate): PieceOnBoard | undefined {
  return state.board.pieces.find((piece) => coordEquals(piece.position, coord));
}

export function isPathClear(state: GameState, from: Coordinate, to: Coordinate): boolean {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  let x = from.x + dx;
  let y = from.y + dy;

  while (x !== to.x || y !== to.y) {
    if (pieceAt(state, { x, y })) {
      return false;
    }
    x += dx;
    y += dy;
  }

  return true;
}

export function alignWinner(state: GameState, length: number): PlayerId | undefined {
  const grid = new Map<string, PlayerId>();
  for (const piece of state.board.pieces) {
    grid.set(`${piece.position.x},${piece.position.y}`, piece.side);
  }

  for (const piece of state.board.pieces) {
    for (const direction of lineDirections) {
      let matches = 1;
      for (let step = 1; step < length; step += 1) {
        const key = `${piece.position.x + direction.dx * step},${piece.position.y + direction.dy * step}`;
        if (grid.get(key) !== piece.side) {
          break;
        }
        matches += 1;
      }
      if (matches >= length) {
        return piece.side;
      }
    }
  }

  return undefined;
}

export function eliminateWinner(definition: GameDefinition, state: GameState): PlayerId | undefined {
  const alive = new Set(state.board.pieces.map((piece) => piece.side));
  const remaining = definition.players.filter((player) => alive.has(player));
  if (remaining.length === 1) {
    return remaining[0];
  }

  return undefined;
}
