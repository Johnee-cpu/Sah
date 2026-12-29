import type { Server as SocketIOServer, Socket } from 'socket.io';
import crypto from 'node:crypto';
import { gameManager, type ActiveRoom } from './gameManager.js';
import type { LiveChatMessage, OddsHandicap, TimeClass, VariantId } from '@sah/shared';

interface SocketIdentity {
  userId: string | null;
  username: string;
  rating: number;
}

const socketUsers = new Map<string, SocketIdentity>();
const socketColors = new Map<string, Map<string, 'w' | 'b'>>(); // socketId -> (roomId -> color)

function broadcastRoomState(io: SocketIOServer, room: ActiveRoom, extra?: Record<string, unknown>) {
  io.to(room.id).emit('game:state', {
    game: gameManager.toRecord(room),
    fen: room.chess.fen(),
    drawOfferBy: room.drawOfferBy ?? null,
    spectatorCount: room.spectators.size,
    ...extra,
  });
}

export function attachSockets(io: SocketIOServer): void {
  // Periodic clock tick check to end flagged games authoritatively
  setInterval(async () => {
    const now = Date.now();
    for (const room of gameManager.rooms.values()) {
      if (room.status !== 'active' || room.isDaily || room.moves.length < 2) continue;
      const elapsed = now - room.lastMoveAt;
      const activeClock = room.chess.turn() === 'w' ? room.whiteClockMs : room.blackClockMs;
      if (activeClock - elapsed <= 0) {
        if (room.chess.turn() === 'w') {
          room.whiteClockMs = 0;
          room.result = '0-1';
          room.termination = 'White ran out of time';
        } else {
          room.blackClockMs = 0;
          room.result = '1-0';
          room.termination = 'Black ran out of time';
        }
        room.status = 'finished';
        const deltas = await gameManager.persistFinishedGame(room);
        broadcastRoomState(io, room, { deltas });
        io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
      }
    }
  }, 1000);

  io.on('connection', (socket: Socket) => {
    const defaultName = `guest_${socket.id.slice(0, 5)}`;
    socketUsers.set(socket.id, { userId: null, username: defaultName, rating: 1500 });

    socket.on('identity:set', (data: { userId?: string | null; username?: string; rating?: number }) => {
      const id: SocketIdentity = {
        userId: data.userId ?? null,
        username: (data.username || defaultName).slice(0, 28),
        rating: Number.isFinite(data.rating) ? Number(data.rating) : 1500,
      };
      socketUsers.set(socket.id, id);
      if (id.userId) {
        const entry = gameManager.onlineUsers.get(id.userId) ?? {
          socketIds: new Set<string>(),
          username: id.username,
          userId: id.userId,
        };
        entry.socketIds.add(socket.id);
        entry.username = id.username;
        gameManager.onlineUsers.set(id.userId, entry);
        io.emit('presence:online', Array.from(gameManager.onlineUsers.values()).map((u) => ({ userId: u.userId, username: u.username })));
      }
    });

    // Quick Pair Matchmaking Queue
    socket.on(
      'queue:join',
      (data: {
        timeClass: TimeClass;
        timeControl: string;
        initialMs: number;
        incrementMs: number;
        variant?: VariantId;
        rated?: boolean;
      }) => {
        const me = socketUsers.get(socket.id) ?? { userId: null, username: defaultName, rating: 1500 };
        const variant = data.variant ?? 'standard';
        const rated = data.rated ?? true;

        // Remove any prior queue entry for this socket
        gameManager.queues = gameManager.queues.filter((q) => q.socketId !== socket.id);

        // Attempt immediate match
        const matchIdx = gameManager.queues.findIndex(
          (q) =>
            q.socketId !== socket.id &&
            q.timeControl === data.timeControl &&
            q.variant === variant
        );

        if (matchIdx >= 0) {
          const opp = gameManager.queues.splice(matchIdx, 1)[0];
          const meIsWhite = Math.random() < 0.5;
          const room = gameManager.createRoom({
            whiteId: meIsWhite ? me.userId : opp.userId,
            blackId: meIsWhite ? opp.userId : me.userId,
            whiteName: meIsWhite ? me.username : opp.username,
            blackName: meIsWhite ? opp.username : me.username,
            whiteRating: meIsWhite ? me.rating : opp.rating,
            blackRating: meIsWhite ? opp.rating : me.rating,
            timeClass: data.timeClass,
            timeControl: data.timeControl,
            initialMs: data.initialMs,
            incrementMs: data.incrementMs,
            variant,
            rated,
          });

          const oppSocket = io.sockets.sockets.get(opp.socketId);
          socket.join(room.id);
          oppSocket?.join(room.id);

          const myColor: 'w' | 'b' = meIsWhite ? 'w' : 'b';
          const oppColor: 'w' | 'b' = meIsWhite ? 'b' : 'w';
          const myMap = socketColors.get(socket.id) ?? new Map();
          myMap.set(room.id, myColor);
          socketColors.set(socket.id, myMap);
          const oppMap = socketColors.get(opp.socketId) ?? new Map();
          oppMap.set(room.id, oppColor);
          socketColors.set(opp.socketId, oppMap);

          socket.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor });
          oppSocket?.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor: oppColor });
          io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
        } else {
          gameManager.queues.push({
            socketId: socket.id,
            userId: me.userId,
            username: me.username,
            rating: me.rating,
            timeClass: data.timeClass,
            timeControl: data.timeControl,
            initialMs: data.initialMs,
            incrementMs: data.incrementMs,
            variant,
            rated,
            joinedAt: Date.now(),
          });
          socket.emit('queue:waiting', { timeControl: data.timeControl, variant });
        }
      }
    );

    socket.on('queue:leave', () => {
      gameManager.queues = gameManager.queues.filter((q) => q.socketId !== socket.id);
      socket.emit('queue:left');
    });

    // Challenge by link
    socket.on(
      'challenge:create',
      (data: {
        timeClass: TimeClass;
        timeControl: string;
        initialMs: number;
        incrementMs: number;
        variant?: VariantId;
        oddsHandicap?: OddsHandicap;
        rated?: boolean;
        preferredColor?: 'w' | 'b' | 'random';
      }) => {
        const me = socketUsers.get(socket.id) ?? { userId: null, username: defaultName, rating: 1500 };
        const code = crypto.randomBytes(4).toString('hex');
        gameManager.challengeRooms.set(code, {
          code,
          creatorSocketId: socket.id,
          creatorId: me.userId,
          creatorName: me.username,
          creatorRating: me.rating,
          timeClass: data.timeClass,
          timeControl: data.timeControl,
          initialMs: data.initialMs,
          incrementMs: data.incrementMs,
          variant: data.variant ?? 'standard',
          oddsHandicap: data.oddsHandicap,
          rated: data.rated ?? false,
          preferredColor: data.preferredColor ?? 'random',
        });
        socket.emit('challenge:created', { code });
      }
    );

    socket.on('challenge:accept', (data: { code: string }) => {
      const ch = gameManager.challengeRooms.get(data.code);
      if (!ch) {
        socket.emit('challenge:error', { error: 'Challenge link expired or not found' });
        return;
      }
      if (ch.creatorSocketId === socket.id) {
        socket.emit('challenge:error', { error: 'Share this link with a friend to start!' });
        return;
      }
      gameManager.challengeRooms.delete(data.code);
      const joiner = socketUsers.get(socket.id) ?? { userId: null, username: defaultName, rating: 1500 };
      const creatorWhite =
        ch.preferredColor === 'w' ? true : ch.preferredColor === 'b' ? false : Math.random() < 0.5;

      const room = gameManager.createRoom({
        whiteId: creatorWhite ? ch.creatorId : joiner.userId,
        blackId: creatorWhite ? joiner.userId : ch.creatorId,
        whiteName: creatorWhite ? ch.creatorName : joiner.username,
        blackName: creatorWhite ? joiner.username : ch.creatorName,
        whiteRating: creatorWhite ? ch.creatorRating : joiner.rating,
        blackRating: creatorWhite ? joiner.rating : ch.creatorRating,
        timeClass: ch.timeClass,
        timeControl: ch.timeControl,
        initialMs: ch.initialMs,
        incrementMs: ch.incrementMs,
        variant: ch.variant,
        oddsHandicap: ch.oddsHandicap,
        rated: ch.rated,
        challengeCode: ch.code,
      });

      const creatorSocket = io.sockets.sockets.get(ch.creatorSocketId);
      creatorSocket?.join(room.id);
      socket.join(room.id);

      const cColor: 'w' | 'b' = creatorWhite ? 'w' : 'b';
      const jColor: 'w' | 'b' = creatorWhite ? 'b' : 'w';
      const cMap = socketColors.get(ch.creatorSocketId) ?? new Map();
      cMap.set(room.id, cColor);
      socketColors.set(ch.creatorSocketId, cMap);
      const jMap = socketColors.get(socket.id) ?? new Map();
      jMap.set(room.id, jColor);
      socketColors.set(socket.id, jMap);

      creatorSocket?.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor: cColor });
      socket.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor: jColor });
      io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
    });

    // Join existing game as player or spectator
    socket.on('game:join', (data: { gameId: string }) => {
      const room = gameManager.getRoom(data.gameId);
      if (!room) {
        socket.emit('game:error', { error: 'Live game not found' });
        return;
      }
      socket.join(room.id);
      const myColor = socketColors.get(socket.id)?.get(room.id) ?? null;
      if (!myColor) {
        room.spectators.add(socket.id);
      }
      socket.emit('game:state', {
        game: gameManager.toRecord(room),
        fen: room.chess.fen(),
        myColor,
        chat: room.chat,
        drawOfferBy: room.drawOfferBy ?? null,
        spectatorCount: room.spectators.size,
      });
    });

    // Make move (server-authoritative validation)
    socket.on('game:move', async (data: { gameId: string; from: string; to: string; promotion?: string }) => {
      const room = gameManager.getRoom(data.gameId);
      if (!room) return;
      const myColor = socketColors.get(socket.id)?.get(room.id);
      if (!myColor) {
        socket.emit('game:error', { error: 'Spectators cannot make moves' });
        return;
      }
      const res = gameManager.applyMove(room, myColor, data);
      if (!res.ok) {
        socket.emit('game:error', { error: res.error });
        return;
      }
      let deltas = undefined;
      if (res.finished) {
        deltas = await gameManager.persistFinishedGame(room);
        io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
      }
      broadcastRoomState(io, room, { lastMove: { from: data.from, to: data.to, san: res.san }, deltas });
    });

    socket.on('game:resign', async (data: { gameId: string }) => {
      const room = gameManager.getRoom(data.gameId);
      if (!room || room.status !== 'active') return;
      const myColor = socketColors.get(socket.id)?.get(room.id);
      if (!myColor) return;
      room.status = 'finished';
      room.result = myColor === 'w' ? '0-1' : '1-0';
      room.termination = myColor === 'w' ? 'White resigned' : 'Black resigned';
      const deltas = await gameManager.persistFinishedGame(room);
      broadcastRoomState(io, room, { deltas });
      io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
    });

    socket.on('game:draw-offer', async (data: { gameId: string }) => {
      const room = gameManager.getRoom(data.gameId);
      if (!room || room.status !== 'active') return;
      const myColor = socketColors.get(socket.id)?.get(room.id);
      if (!myColor) return;
      if (room.drawOfferBy && room.drawOfferBy !== myColor) {
        room.status = 'finished';
        room.result = '1/2-1/2';
        room.termination = 'Draw by agreement';
        const deltas = await gameManager.persistFinishedGame(room);
        broadcastRoomState(io, room, { deltas });
        io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
      } else {
        room.drawOfferBy = myColor;
        broadcastRoomState(io, room);
      }
    });

    socket.on('game:chat', (data: { gameId: string; text: string }) => {
      const room = gameManager.getRoom(data.gameId);
      if (!room) return;
      const text = String(data.text || '').trim().slice(0, 240);
      if (!text) return;
      const me = socketUsers.get(socket.id) ?? { userId: null, username: defaultName, rating: 1500 };
      const isPlayer = Boolean(socketColors.get(socket.id)?.get(room.id));
      const msg: LiveChatMessage = {
        id: crypto.randomBytes(4).toString('hex'),
        senderId: me.userId ?? socket.id,
        senderName: me.username,
        text,
        timestamp: new Date().toISOString(),
        channel: isPlayer ? 'player' : 'spectator',
      };
      room.chat.push(msg);
      if (room.chat.length > 100) room.chat.shift();
      io.to(room.id).emit('game:chat', msg);
    });

    socket.on('disconnect', () => {
      gameManager.queues = gameManager.queues.filter((q) => q.socketId !== socket.id);
      const me = socketUsers.get(socket.id);
      socketUsers.delete(socket.id);
      socketColors.delete(socket.id);

      for (const room of gameManager.rooms.values()) {
        room.spectators.delete(socket.id);
      }

      if (me?.userId) {
        const entry = gameManager.onlineUsers.get(me.userId);
        if (entry) {
          entry.socketIds.delete(socket.id);
          if (entry.socketIds.size === 0) gameManager.onlineUsers.delete(me.userId);
        }
        io.emit('presence:online', Array.from(gameManager.onlineUsers.values()).map((u) => ({ userId: u.userId, username: u.username })));
      }
    });
  });
}
