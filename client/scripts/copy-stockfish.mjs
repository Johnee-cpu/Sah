import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const destDir = path.join(clientRoot, 'public', 'stockfish');

// Check workspace-hoisted node_modules first, then client/node_modules
const candidates = [
  path.resolve(clientRoot, '..', 'node_modules', 'stockfish', 'bin'),
  path.resolve(clientRoot, 'node_modules', 'stockfish', 'bin'),
];

const binDir = candidates.find((d) => fs.existsSync(d));
if (!binDir) {
  console.warn('[copy-stockfish] stockfish/bin not found; skipping copy (local fallback remains active).');
  process.exit(0);
}

const jsSrc = path.join(binDir, 'stockfish-19-lite-single.js');
const wasmSrc = path.join(binDir, 'stockfish-19-lite-single.wasm');

if (!fs.existsSync(jsSrc) || !fs.existsSync(wasmSrc)) {
  console.warn('[copy-stockfish] stockfish-19-lite-single assets missing in', binDir);
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(jsSrc, path.join(destDir, 'stockfish.js'));
fs.copyFileSync(wasmSrc, path.join(destDir, 'stockfish.wasm'));

const wasmMb = (fs.statSync(path.join(destDir, 'stockfish.wasm')).size / (1024 * 1024)).toFixed(2);
console.log(`[copy-stockfish] Copied Stockfish 19 lite-single (${wasmMb} MB WASM) -> public/stockfish/`);
