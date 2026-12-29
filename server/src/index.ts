import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';
import { authRouter } from './routes/auth.js';
import { gamesRouter } from './routes/games.js';
import { puzzlesRouter } from './routes/puzzles.js';
import { socialRouter } from './routes/social.js';
import { learnRouter } from './routes/learn.js';
import { watchRouter } from './routes/watch.js';
import { attachSockets } from './sockets.js';

const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
app.use(
  cors({
    origin: [CLIENT_ORIGIN, 'http://127.0.0.1:5173', 'http://localhost:4173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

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

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: [CLIENT_ORIGIN, 'http://127.0.0.1:5173', 'http://localhost:4173'],
    credentials: true,
  },
});

attachSockets(io);

server.listen(PORT, () => {
  console.log(`Sah server listening on http://localhost:${PORT}`);
});
