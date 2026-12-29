import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';
import { authRouter } from './routes/auth.js';
import { gamesRouter } from './routes/games.js';
import { puzzlesRouter } from './routes/puzzles.js';
import { socialRouter } from './routes/social.js';
import { learnRouter } from './routes/learn.js';
import { watchRouter } from './routes/watch.js';
import { attachSockets } from './sockets.js';
import { ensureFirestoreSeeded } from './seedFirestore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || (process.env.K_SERVICE ? 8080 : 4000);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const app = express();
app.set('trust proxy', 1);
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'sah-server', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/games', gamesRouter);
app.use('/api/puzzles', puzzlesRouter);
app.use('/api/social', socialRouter);
app.use('/api/learn', learnRouter);
app.use('/api/watch', watchRouter);

// Serve built React PWA client & Stockfish 19 WASM assets from a single Cloud Run service
const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.wasm')) {
          res.setHeader('Content-Type', 'application/wasm');
          res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
        }
      },
    })
  );
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

attachSockets(io);

server.listen(PORT, HOST, () => {
  console.log(`Sah server listening on http://localhost:${PORT}`);
  // Non-blocking seed on startup so HTTP probe succeeds immediately
  ensureFirestoreSeeded().catch(() => {});
});
