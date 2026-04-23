import { z } from 'zod';

const coordinateSchema = z.object({
  x: z.number().int().nonnegative(),
  y: z.number().int().nonnegative()
});

const movementPatternSchema = z.object({
  id: z.string().min(1),
  directions: z.array(z.object({ dx: z.number().int(), dy: z.number().int() })).min(1),
  maxSteps: z.number().int().positive(),
  canCapture: z.boolean(),
  canMove: z.boolean(),
  canJump: z.boolean().optional(),
  requireEmptyMiddle: z.boolean().optional()
});

const pieceTypeSchema = z.object({
  id: z.string().min(1),
  side: z.string().min(1),
  symbol: z.string().min(1),
  movementPatternIds: z.array(z.string().min(1)).min(1),
  promote: z
    .object({
      targetType: z.string().min(1),
      when: z
        .object({
          toY: z.array(z.number().int().nonnegative()).optional(),
          toX: z.array(z.number().int().nonnegative()).optional()
        })
        .refine((value) => value.toY || value.toX, 'Promotion must specify toX or toY')
    })
    .optional(),
  isKing: z.boolean().optional()
});

const placementSchema = z.object({
  type: z.string().min(1),
  x: z.number().int().nonnegative(),
  y: z.number().int().nonnegative()
});

const winConditionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('align'), length: z.number().int().positive() }),
  z.object({ type: z.literal('eliminate') }),
  z.object({ type: z.literal('noMoves'), requireCheck: z.boolean().optional() })
]);

export const gameDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  board: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }),
  players: z.array(z.string().min(1)).min(2),
  turnOrder: z.array(z.string().min(1)).min(2),
  movementPatterns: z.array(movementPatternSchema).min(1),
  pieceTypes: z.array(pieceTypeSchema).min(1),
  initialSetup: z.array(placementSchema),
  winConditions: z.array(winConditionSchema).min(1),
  rules: z
    .object({
      mustCapture: z.boolean().optional(),
      selfCheckPrevention: z.boolean().optional(),
      placePieceTypeByPlayer: z.record(z.string(), z.string()).optional()
    })
    .optional()
});

export type GameDefinitionInput = z.infer<typeof gameDefinitionSchema>;
export { coordinateSchema };
