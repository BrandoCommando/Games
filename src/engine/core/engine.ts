import {
  GameDefinition,
  GameState,
  Move,
  PieceOnBoard,
  PieceTypeDefinition,
  PlayerId,
  ResolvedMove
} from './types.js';
import { alignWinner, coordEquals, eliminateWinner, inBounds, isPathClear, pieceAt } from '../rules/primitives.js';

function cloneState(state: GameState): GameState {
  return {
    ...state,
    board: {
      ...state.board,
      pieces: state.board.pieces.map((piece) => ({
        ...piece,
        position: { ...piece.position },
        tags: piece.tags ? [...piece.tags] : undefined
      }))
    },
    moveHistory: [...state.moveHistory]
  };
}

function pieceTypeMap(definition: GameDefinition): Map<string, PieceTypeDefinition> {
  return new Map(definition.pieceTypes.map((pieceType) => [pieceType.id, pieceType]));
}

function movementMap(definition: GameDefinition) {
  return new Map(definition.movementPatterns.map((pattern) => [pattern.id, pattern]));
}

function nextPlayer(definition: GameDefinition, current: PlayerId): PlayerId {
  const idx = definition.turnOrder.indexOf(current);
  return definition.turnOrder[(idx + 1) % definition.turnOrder.length];
}

function kingPieceForPlayer(definition: GameDefinition, state: GameState, player: PlayerId): PieceOnBoard | undefined {
  const typeById = pieceTypeMap(definition);
  return state.board.pieces.find((piece) => {
    if (piece.side !== player) {
      return false;
    }
    const type = typeById.get(piece.type);
    return Boolean(type?.isKing);
  });
}

function isPlayerInCheck(definition: GameDefinition, state: GameState, player: PlayerId): boolean {
  const king = kingPieceForPlayer(definition, state, player);
  if (!king) {
    return false;
  }
  const enemy = definition.players.filter((p) => p !== player);
  for (const enemyPlayer of enemy) {
    const moves = generatePseudoMoves(definition, state, enemyPlayer);
    if (moves.some((move) => coordEquals(move.to, king.position))) {
      return true;
    }
  }
  return false;
}

function applyPromotion(definition: GameDefinition, state: GameState, movedPiece: PieceOnBoard): void {
  const type = definition.pieceTypes.find((pieceType) => pieceType.id === movedPiece.type);
  const promotion = type?.promote;
  if (!promotion) {
    return;
  }

  const matchesY = promotion.when.toY ? promotion.when.toY.includes(movedPiece.position.y) : true;
  const matchesX = promotion.when.toX ? promotion.when.toX.includes(movedPiece.position.x) : true;
  if (matchesY && matchesX) {
    movedPiece.type = promotion.targetType;
  }
}

function generatePseudoMoves(definition: GameDefinition, state: GameState, player: PlayerId): ResolvedMove[] {
  const movementById = movementMap(definition);
  const typeById = pieceTypeMap(definition);
  const moves: ResolvedMove[] = [];

  for (const piece of state.board.pieces.filter((p) => p.side === player)) {
    const pieceType = typeById.get(piece.type);
    if (!pieceType) {
      continue;
    }

    for (const patternId of pieceType.movementPatternIds) {
      const pattern = movementById.get(patternId);
      if (!pattern) {
        continue;
      }

      for (const direction of pattern.directions) {
        for (let step = 1; step <= pattern.maxSteps; step += 1) {
          if (pattern.requireEmptyMiddle && step < pattern.maxSteps) {
            continue;
          }
          const target = {
            x: piece.position.x + direction.dx * step,
            y: piece.position.y + direction.dy * step
          };

          if (!inBounds(definition, target)) {
            break;
          }

          const occupant = pieceAt(state, target);
          const midpoint =
            pattern.requireEmptyMiddle && step === pattern.maxSteps
              ? {
                  x: piece.position.x + direction.dx * Math.floor(step / 2),
                  y: piece.position.y + direction.dy * Math.floor(step / 2)
                }
              : undefined;
          const midpointPiece = midpoint ? pieceAt(state, midpoint) : undefined;
          const canMiddleCapture =
            Boolean(pattern.requireEmptyMiddle) &&
            pattern.canCapture &&
            !occupant &&
            Boolean(midpointPiece) &&
            midpointPiece?.side !== player;
          const canMoveToEmpty = pattern.canMove && !occupant && !pattern.requireEmptyMiddle;
          const canCaptureTarget = pattern.canCapture && !pattern.requireEmptyMiddle && occupant && occupant.side !== player;

          if (occupant && occupant.side === player) {
            break;
          }

          if (canMoveToEmpty) {
            if (!pattern.canJump && !isPathClear(state, piece.position, target)) {
              break;
            }

            moves.push({
              pieceId: piece.id,
              from: { ...piece.position },
              to: target,
              captures: []
            });
          }

          if (canCaptureTarget) {
            if (!pattern.canJump && !isPathClear(state, piece.position, target)) {
              break;
            }

            moves.push({
              pieceId: piece.id,
              from: { ...piece.position },
              to: target,
              captures: [occupant.id]
            });
            break;
          }

          if (canMiddleCapture && midpointPiece) {
            moves.push({
              pieceId: piece.id,
              from: { ...piece.position },
              to: target,
              captures: [midpointPiece.id]
            });
            break;
          }

          if (occupant || pattern.canJump) {
            break;
          }
        }
      }
    }
  }

  const spawnType = definition.rules?.placePieceTypeByPlayer?.[player];
  if (spawnType) {
    for (let y = 0; y < definition.board.height; y += 1) {
      for (let x = 0; x < definition.board.width; x += 1) {
        if (!pieceAt(state, { x, y })) {
          moves.push({
            pieceId: `spawn:${spawnType}`,
            from: { x, y },
            to: { x, y },
            captures: []
          });
        }
      }
    }
  }

  return moves;
}

export function initializeState(definition: GameDefinition): GameState {
  const boardPieces: PieceOnBoard[] = definition.initialSetup.map((placement, index) => {
    const pieceType = definition.pieceTypes.find((type) => type.id === placement.type);
    if (!pieceType) {
      throw new Error(`Unknown piece type in setup: ${placement.type}`);
    }

    return {
      id: `piece-${index + 1}`,
      type: pieceType.id,
      side: pieceType.side,
      position: { x: placement.x, y: placement.y }
    };
  });

  return {
    definitionId: definition.id,
    turn: definition.turnOrder[0],
    board: {
      width: definition.board.width,
      height: definition.board.height,
      pieces: boardPieces
    },
    status: 'in_progress',
    moveHistory: []
  };
}

function evaluateStatus(definition: GameDefinition, state: GameState): void {
  for (const condition of definition.winConditions) {
    if (condition.type === 'align') {
      const winner = alignWinner(state, condition.length);
      if (winner) {
        state.status = 'win';
        state.winner = winner;
        return;
      }
    }

    if (condition.type === 'eliminate') {
      const winner = eliminateWinner(definition, state);
      if (winner) {
        state.status = 'win';
        state.winner = winner;
        return;
      }
    }

    if (condition.type === 'noMoves') {
      const legal = getLegalMoves(definition, state, state.turn);
      if (legal.length === 0) {
        if (condition.requireCheck && isPlayerInCheck(definition, state, state.turn)) {
          const winner = definition.players.find((player) => player !== state.turn);
          if (winner) {
            state.status = 'win';
            state.winner = winner;
            return;
          }
        }
        state.status = 'draw';
        return;
      }
    }
  }
}

export function getLegalMoves(definition: GameDefinition, state: GameState, player = state.turn): ResolvedMove[] {
  const pseudo = generatePseudoMoves(definition, state, player);

  let legal = pseudo.filter((candidate) => {
    if (!definition.rules?.selfCheckPrevention) {
      return true;
    }
    const sim = applyResolvedMove(definition, state, candidate);
    return !isPlayerInCheck(definition, sim, player);
  });

  if (definition.rules?.mustCapture) {
    const captures = legal.filter((move) => move.captures.length > 0);
    if (captures.length > 0) {
      legal = captures;
    }
  }

  return legal;
}

function applyResolvedMove(definition: GameDefinition, state: GameState, move: ResolvedMove): GameState {
  const next = cloneState(state);
  if (move.pieceId.startsWith('spawn:')) {
    const pieceType = move.pieceId.slice('spawn:'.length);
    const typeDef = definition.pieceTypes.find((type) => type.id === pieceType);
    if (!typeDef) {
      throw new Error('Invalid spawn type');
    }
    next.board.pieces.push({
      id: `piece-${next.board.pieces.length + next.moveHistory.length + 1}`,
      type: pieceType,
      side: typeDef.side,
      position: { ...move.to }
    });
    return next;
  }

  const movingPiece = next.board.pieces.find((piece) => piece.id === move.pieceId);
  if (!movingPiece) {
    throw new Error('Invalid move piece');
  }

  next.board.pieces = next.board.pieces.filter((piece) => !move.captures.includes(piece.id));
  movingPiece.position = { ...move.to };
  applyPromotion(definition, next, movingPiece);
  return next;
}

export function applyMove(definition: GameDefinition, state: GameState, move: Move): GameState {
  if (state.status !== 'in_progress') {
    throw new Error('Game has already ended');
  }

  const legal = getLegalMoves(definition, state, state.turn);
  const resolved = legal.find((candidate) => coordEquals(candidate.from, move.from) && coordEquals(candidate.to, move.to));
  if (!resolved) {
    throw new Error('Illegal move');
  }

  const next = applyResolvedMove(definition, state, resolved);
  next.moveHistory.push(resolved);
  next.turn = nextPlayer(definition, state.turn);
  evaluateStatus(definition, next);

  return next;
}

export function getCheckState(definition: GameDefinition, state: GameState): { [player: PlayerId]: boolean } {
  const checks: { [player: PlayerId]: boolean } = {};
  for (const player of definition.players) {
    checks[player] = isPlayerInCheck(definition, state, player);
  }
  return checks;
}
