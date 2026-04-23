import { GameDefinition } from '../core/types.js';
import { gameDefinitionSchema } from './schema.js';

export function parseDefinition(input: unknown): GameDefinition {
  return gameDefinitionSchema.parse(input);
}

export function validateDefinition(input: unknown): { valid: boolean; errors?: string[] } {
  const result = gameDefinitionSchema.safeParse(input);
  if (result.success) {
    return { valid: true };
  }

  return {
    valid: false,
    errors: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
  };
}
