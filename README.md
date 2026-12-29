# Sah — Unified Chess Platform

**Sah** brings together the best of **Chess.com** (polished Game Review, Coach plain-English notes, bot personalities, Puzzle Rush/Battle, Clubs, Vote Chess) and **Lichess** (fast minimalist UI, AMOLED theme, unlimited rated puzzles/Storm/Streak, Chess960, built-in OTB Chess Clock, Studies, Opening Explorer, local engine analysis, open architecture).

## Monorepo Layout
- `shared/` — TypeScript types, **Glicko-2** ratings, **Free / Plus / Pro** feature flags (`tiers.ts`), Chess960 & Odds Chess helpers, bot personalities, rule-based Coach explanations, bundled ECO openings, curated puzzles, and interactive lessons.
- `server/` — Node.js + Express + **Socket.IO** + **Prisma ORM** (SQLite for dev, PostgreSQL-ready). Handles auth (email/password JWT HTTP-only cookies + Guest play + OAuth hook stubs), real-time 1v1 matchmaking, challenge links, server-authoritative clocks, chat, tournaments, clubs/vote chess, studies, and Lichess public broadcasts/explorer proxy.
- `client/` — React + Vite + TypeScript installable **PWA** (Tailwind CSS v4, custom SVG piece sets, drag/tap/move-on-release, multi-premoves, right-click arrows, synthesized Web Audio sounds, **Stockfish 19 WASM** Web Worker [1.76 MB lite-single, auto-copied on `predev`/`prebuild` and cached offline] with local alpha-beta fallback, MultiPV top lines, Game Review, PNG/WebM replay export).

## Quick Start

```bash
# 1. Install workspace dependencies
npm install

# 2. Copy server env
cp server/.env.example server/.env

# 3. Build shared package, push SQLite schema, and seed sample data
npm run build -w shared
npm run db:push
npm run db:seed

# 4. Run server (:4000) + client (:5173) together
npm run dev
```

### Demo Account (Pro Tier)
- Email: `elena@sah.chess`
- Password: `password123`

You can also click **Play as Guest** or switch between **Free / Plus / Pro** anytime in **Settings**.

## Tests & Build Verification

```bash
npm run test     # Validates Glicko-2, Chess960, puzzle legality, lesson legality, tiers, and openings
npm run build    # Type-checks and builds shared, server, and client
```

## Switching to PostgreSQL
In `server/prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"` and set `DATABASE_URL` in `server/.env`.

## Feature-Flag Tier Config
Edit `shared/src/tiers.ts` to adjust tier limits or set `PAYWALL_ENABLED = false` to unlock everything globally.