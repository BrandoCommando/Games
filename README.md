# Customizable Board Game Backend

Node.js + TypeScript backend for a config-driven board game engine. It supports built-in presets for Chess, Checkers, and Tic-Tac-Toe and allows validating/starting custom game definitions over HTTP.

## Features

- Generic board + piece + rule model.
- Rule primitives for bounds, capture, forced capture, promotion, elimination, align wins, and no-move outcomes.
- Built-in presets: `chess`, `checkers`, `tictactoe`.
- REST API to create sessions, fetch state, apply moves, and validate definitions.
- In-memory session repository abstraction for easy swap to persistent storage later.

## Quick Start

```bash
npm install
npm run dev
```

Server starts on `http://localhost:3000`.

## API

- `GET /games/definitions` list built-in game definitions.
- `POST /games/validate-definition` validate a custom JSON definition.
- `POST /games/sessions` create session from `{ "presetId": "chess" }` or `{ "definition": { ... } }`.
- `GET /games/sessions/:id` get current game state and legal moves.
- `POST /games/sessions/:id/moves` apply move payload:

```json
{
  "from": { "x": 0, "y": 6 },
  "to": { "x": 0, "y": 5 }
}
```

For placement-style games (like Tic-Tac-Toe), use the same value for `from` and `to` as the target cell.

## Scripts

- `npm run dev` run server with watch mode.
- `npm run build` compile TypeScript to `dist`.
- `npm run start` run compiled server.
- `npm run test` run tests.
- `npm run lint` run ESLint.
