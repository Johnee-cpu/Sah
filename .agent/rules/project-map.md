---
trigger: always_on
---

# GrandSquare Chess (SAH) — Repo & Ops Map

Always read this instead of scanning folders with `ls`/`rg`.

## Key Paths
- `shared/src/types.ts` — shared types (`WoodThemeId`, `BoardPalette`, `PieceSetId`, etc.)
- `shared/src/puzzles.ts` — 50 verified tactical puzzles (`BUNDLED_PUZZLES`, checked by `core.test.ts`)
- `shared/src/openings.ts` — 130 chess openings (`BUNDLED_OPENINGS`)
- `client/src/index.css` — Tailwind v4 theme tokens, 5 wood themes, `.sah-wood-bg`, `.sah-velvet-menu`, `.sah-card`, `.sah-btn*`
- `client/src/components/ChessBoard.tsx` — board rendering (Blender 8×8 beveled marquetry boards + brass bezel)
- `client/src/components/PieceSVGs.tsx` — piece renderer (5 Blender/studio 3D PNG sets + minimal SVG)
- `client/src/components/SplashScreen.tsx` — ornate medallion splash screen with soft circular light glow
- `client/src/pages/PlayPage.tsx` — Hub, Bot, Online, Pass & Play (OTB), clocks + timeout forfeit, Resign
- `client/src/pages/PuzzlesPage.tsx` — Rated/Daily/Storm/Streak/Rush/Survival/Battle + Resign
- `client/src/pages/LearnPage.tsx` — Lessons, Opening Trainer (Move 1), Studies, Scrollable Explorer (1-letter search + `Train Opening`), Coordinates, Endgames
- `client/src/pages/SettingsPage.tsx` — 5 wood themes, 6 piece sets, board palettes, 9 languages, voice/TTS
- `client/public/sw.js` — PWA service worker (bump `CACHE_NAME` when replacing static PNG/asset files)
- `server/src/routes/puzzles.ts` — serves `BUNDLED_PUZZLES` directly
- `server/src/tests/core.test.ts` — automated tests (Glicko-2, Chess960, puzzles, lessons, openings, tiers)
- `scripts/render_blender_assets.py` / `scripts/render_blender_velvet.py` / `scripts/extract_reference_pieces.py` — 3D asset pipelines
- `../Sah-Installers/` — Electron (Windows `.exe`, macOS `.dmg`) & Capacitor iOS `.ipa` CI repo

## Commands
- Verify all: `npm run verify` (`shared`, `client`, `server` builds + `server` tests)
- Android APK: auto-builds via `.github/workflows/build-apk.yml` on push to `main`
- Desktop/iOS installers: `gh workflow run build-installers.yml -R Johnee-cpu/Sah-Installers`
- Cloud Run redeploy (Starter Tier, `active-nirvana-03zd3`, `europe-west2`, service `sah`):
  `CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy sah --project=active-nirvana-03zd3 --source . --no-build --base-image=nodejs22 --run-upload --region=europe-west2 --allow-unauthenticated --labels=managed-by=antigravity --max=1 --no-cpu-boost --quiet`
- Live URLs: `https://sah-chess.cloud.run` | `https://sah-553874710256.europe-west2.run.app`

## User Preferences
- Always include a 1-line **Recommended model** tag before the next action.
- Proactively remind the user when a conversation is getting long/compacted and it's time to start a new chat.
- Keep large optional datasets out of `client/public/` unless explicitly approved after flagging mobile bundle size.
- Run `npm ci && npm run verify` before Cloud Run `--no-build` deploys so local `node_modules` and `server/dist` are present in the uploaded bundle.
- Never use Slovenian (`sl`) as a TTS fallback for Serbian (`sr`); only use `bs`/`hr`.
- Always spell out South Slavic (`sr`/`hr`) TTS ranks as cardinal words (`jedan..osam` / `један..осам`) with comma pauses and `pitch = 1.0` (never `<digit>.` which reads as ordinal `prvi`/`drugi`, and never colons).
- Use `--wood-accent` for icons on wood and `--accent-fg` on `--forest` backgrounds so Pale Maple, Oak, and High Contrast stay readable.
- Bridge collapsed sidebar hover flyouts flush with `left-full pl-*` so cursor travel never closes the menu.
- Always shuffle filtered puzzle arrays in `PuzzlesPage` so sessions never repeat index `0`.
