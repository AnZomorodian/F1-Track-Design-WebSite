# Apex — F1 Track Designer

## Overview

A Formula 1 track designer where users craft custom circuits with sectors, DRS zones, and speed traps, then save and download them. Local JSON file storage (no DB).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifact `f1-track-builder`)
- **API framework**: Express 5 (artifact `api-server`)
- **Storage**: Local JSON files at the workspace root: `Database.json` (tracks) and `DatabaseUser.json` (users)
- **Validation**: Zod (`zod/v4`)
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

- `artifacts/f1-track-builder` — React + Vite frontend at `/`
- `artifacts/api-server` — Express API at `/api`
- `artifacts/mockup-sandbox` — design canvas (unused for this product)

## Data files

- `Database.json` — tracks
- `DatabaseUser.json` — users
Both auto-created at workspace root on first read; do not commit them.

## Designer features

- Tools: Select / Add Waypoint / Mark Corner / Set Start-Finish / Add DRS Zone / Add Speed Trap (keyboard: V/A/C/S/D/T)
- **Auto-Generate**: produces a complete random circuit (Balanced / Twisty / Fast / Street styles) in `src/lib/track-generator.ts` — auto-distributes sectors, detects corners by curvature, adds DRS zones on long straights, places a speed trap, and sets start/finish
- Templates: Oval, Figure-8, Tri-Oval
- Snap-to-grid (10 px), live circuit stats (length, corners, DRS, status), inspector panel with quick sector and zone management, checkered start/finish line and asphalt base styling

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
