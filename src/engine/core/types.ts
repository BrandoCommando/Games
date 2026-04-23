export type PlayerId = string;

export interface Coordinate {
  x: number;
  y: number;
}

export interface PieceOnBoard {
  id: string;
  type: string;
  side: PlayerId;
  position: Coordinate;
  tags?: string[];
}

export interface MovementPattern {
  id: string;
  directions: Array<{ dx: number; dy: number }>;
  maxSteps: number;
  canCapture: boolean;
  canMove: boolean;
  canJump?: boolean;
  requireEmptyMiddle?: boolean;
}

export interface PromotionRule {
  targetType: string;
  when: {
    toY?: number[];
    toX?: number[];
  };
}

export interface PieceTypeDefinition {
  id: string;
  side: PlayerId;
  symbol: string;
  movementPatternIds: string[];
  promote?: PromotionRule;
  isKing?: boolean;
}

export interface Placement {
  type: string;
  x: number;
  y: number;
}

export interface WinConditionAlign {
  type: 'align';
  length: number;
}

export interface WinConditionEliminate {
  type: 'eliminate';
}

export interface WinConditionNoMoves {
  type: 'noMoves';
  requireCheck?: boolean;
}

export type WinCondition = WinConditionAlign | WinConditionEliminate | WinConditionNoMoves;

export interface GameRules {
  mustCapture?: boolean;
  selfCheckPrevention?: boolean;
  placePieceTypeByPlayer?: Record<string, string>;
}

export interface GameDefinition {
  id: string;
  name: string;
  board: {
    width: number;
    height: number;
  };
  players: PlayerId[];
  turnOrder: PlayerId[];
  movementPatterns: MovementPattern[];
  pieceTypes: PieceTypeDefinition[];
  initialSetup: Placement[];
  winConditions: WinCondition[];
  rules?: GameRules;
}

export interface Move {
  from: Coordinate;
  to: Coordinate;
}

export interface ResolvedMove extends Move {
  pieceId: string;
  captures: string[];
}

export interface GameState {
  definitionId: string;
  turn: PlayerId;
  board: {
    width: number;
    height: number;
    pieces: PieceOnBoard[];
  };
  status: 'in_progress' | 'win' | 'draw';
  winner?: PlayerId;
  moveHistory: ResolvedMove[];
}
