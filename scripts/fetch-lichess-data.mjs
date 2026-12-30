import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const OUTPUT_DIR = path.resolve('client/src/data');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const TARGET_THEMES = [
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'sacrifice',
  'deflection',
  'backRankMate',
  'smotheredMate',
  'kingsideAttack',
  'pin',
  'middlegame',
  'endgame',
];

const MAX_PER_THEME = 250;
const MIN_POPULARITY = 85;
const MIN_PLAYS = 500;

async function buildPuzzlesJson() {
  console.log('1/2 Streaming Lichess puzzle database...');
  const res = await fetch('https://database.lichess.org/lichess_db_puzzle.csv.zst');
  if (!res.ok) throw new Error(`Failed to fetch puzzles: ${res.status}`);

  const zstd = spawn('zstd', ['-d', '-c']);
  zstd.stdin.on('error', () => {});
  const rl = readline.createInterface({ input: zstd.stdout, crlfDelay: Infinity });

  (async () => {
    for await (const chunk of res.body) {
      if (!zstd.stdin.write(chunk)) {
        await new Promise((r) => zstd.stdin.once('drain', r));
      }
    }
    zstd.stdin.end();
  })().catch(() => {});

  const themeCounts = Object.fromEntries(TARGET_THEMES.map((t) => [t, 0]));
  const puzzles = [];
  let isHeader = true;

  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }

    const cols = line.split(',');
    if (cols.length < 8) continue;

    const [id, fen, movesStr, ratingStr, , popStr, playsStr, themesStr] = cols;
    const rating = Number(ratingStr);
    const popularity = Number(popStr);
    const nbPlays = Number(playsStr);

    if (popularity < MIN_POPULARITY || nbPlays < MIN_PLAYS) continue;
    if (rating < 800 || rating > 2400) continue;

    const themes = themesStr.split(' ');
    const matchedTheme = TARGET_THEMES.find(
      (t) => themes.includes(t) && themeCounts[t] < MAX_PER_THEME
    );

    if (matchedTheme) {
      themeCounts[matchedTheme]++;
      puzzles.push({
        id,
        fen,
        moves: movesStr.split(' '),
        rating,
        themes: themes.filter((t) => TARGET_THEMES.includes(t)),
      });
    }

    if (TARGET_THEMES.every((t) => themeCounts[t] >= MAX_PER_THEME)) {
      zstd.kill();
      break;
    }
  }

  const outFile = path.join(OUTPUT_DIR, 'lichess-puzzles.json');
  fs.writeFileSync(outFile, JSON.stringify(puzzles, null, 2));
  console.log(`Saved ${puzzles.length} puzzles to ${outFile}`);
}

async function buildOpeningsJson() {
  console.log('2/2 Fetching Lichess ECO Chess Openings...');
  const files = ['a.tsv', 'b.tsv', 'c.tsv', 'd.tsv', 'e.tsv'];
  const openings = [];

  for (const file of files) {
    const url = `https://raw.githubusercontent.com/lichess-org/chess-openings/master/${file}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${file}: ${res.status}`);

    const text = await res.text();
    const lines = text.split('\n').slice(1);

    for (const line of lines) {
      if (!line.trim()) continue;
      const [eco, name, pgn] = line.split('\t');
      if (eco && name && pgn) {
        openings.push({ eco: eco.trim(), name: name.trim(), pgn: pgn.trim() });
      }
    }
  }

  const outFile = path.join(OUTPUT_DIR, 'lichess-openings.json');
  fs.writeFileSync(outFile, JSON.stringify(openings, null, 2));
  console.log(`Saved ${openings.length} openings to ${outFile}`);
}

await buildPuzzlesJson();
await buildOpeningsJson();
console.log('Done!');
