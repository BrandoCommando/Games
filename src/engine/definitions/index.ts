import chessJson from './chess.json' with { type: 'json' };
import checkersJson from './checkers.json' with { type: 'json' };
import tictactoeJson from './tictactoe.json' with { type: 'json' };
import { GameDefinition } from '../core/types.js';
import { parseDefinition } from '../loader/definitionLoader.js';

const allDefinitions: GameDefinition[] = [chessJson, checkersJson, tictactoeJson].map((value) => parseDefinition(value));

export const definitionRegistry = new Map<string, GameDefinition>(allDefinitions.map((def) => [def.id, def]));

export function listDefinitions(): Array<Pick<GameDefinition, 'id' | 'name'>> {
  return allDefinitions.map((def) => ({ id: def.id, name: def.name }));
}
