import type { Server as SocketIOServer, Socket } from 'socket.io';
import crypto from 'node:crypto';
import { gameManager, type ActiveRoom } from './gameManager.js';
import type { LiveChatMessage, OddsHandicap, TimeClass, VariantId } from '@sah/shared';

interface SocketIdentity {
  userId: string | null;
  clientToken?: string;
  username: string;
  rating: number;
}

const socketUsers = new Map<string, SocketIdentity>();
const socketColors = new Map<string, Map<string, 'w' | 'b'>>(); // socketId -> (roomId -> color)
const tokenSockets = new Map<string, Set<string>>(); // clientToken -> Set<socketId>

function setSocketColor(socketId: string, roomId: string, color: 'w' | 'b') {
  const map = socketColors.get(socketId) ?? new Map<string, 'w' | 'b'>();
  map.set(roomId, color);
  socketColors.set(socketId, map);
}

function getSeatColor(socketId: string, room: ActiveRoom): 'w' | 'b' | null {
  const mapped = socketColors.get(socketId)?.get(room.id);
  if (mapped) return mapped;
  const me = socketUsers.get(socketId);
  if (!me) return null;
  if (me.clientToken) {
    if (room.whiteClientToken && room.whiteClientToken === me.clientToken) {
      setSocketColor(socketId, room.id, 'w');
      return 'w';
    }
    if (room.blackClientToken && room.blackClientToken === me.clientToken) {
      setSocketColor(socketId, room.id, 'b');
      return 'b';
    }
  }
  if (me.userId) {
    if (room.whiteId && room.whiteId === me.userId) {
      setSocketColor(socketId, room.id, 'w');
      return 'w';
    }
    if (room.blackId && room.blackId === me.userId) {
      setSocketColor(socketId, room.id, 'b');
      return 'b';
    }
  }
  return null;
}

function findLiveSocketsForOwner(io: SocketIOServer, token?: string, userId?: string | null, fallbackSocketId?: string): Socket[] {
  const found = new Map<string, Socket>();
  if (token) {
    const ids = tokenSockets.get(token);
    if (ids) {
      for (const id of ids) {
        const s = io.sockets.sockets.get(id);
        if (s) found.set(id, s);
      }
    }
  }
  if (found.size === 0 && userId) {
    const entry = gameManager.onlineUsers.get(userId);
    if (entry) {
      for (const id of entry.socketIds) {
        const s = io.sockets.sockets.get(id);
        if (s) found.set(id, s);
      }
    }
  }
  if (found.size === 0 && fallbackSocketId) {
    const s = io.sockets.sockets.get(fallbackSocketId);
    if (s) found.set(fallbackSocketId, s);
  }
  return Array.from(found.values());
}

function registerClientToken(socketId: string, token?: string) {
  if (!token) return;
  const set = tokenSockets.get(token) ?? new Set<string>();
  set.add(socketId);
  tokenSockets.set(token, set);
}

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
  // Periodic clock tick check to end flagged games authoritatively + expire stale challenges
  setInterval(async () => {
    const now = Date.now();
    for (const [code, ch] of gameManager.challengeRooms.entries()) {
      if (now - ch.createdAt > 60 * 60 * 1000) gameManager.challengeRooms.delete(code);
    }
    for (const [code, ac] of gameManager.acceptedChallenges.entries()) {
      if (now - ac.acceptedAt > 60 * 60 * 1000) gameManager.acceptedChallenges.delete(code);
    }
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
    const handshakeToken = typeof socket.handshake.auth?.clientToken === 'string'
      ? socket.handshake.auth.clientToken.slice(0, 64)
      : undefined;
    socketUsers.set(socket.id, { userId: null, clientToken: handshakeToken, username: defaultName, rating: 1500 });
    registerClientToken(socket.id, handshakeToken);

    const tryReclaimChallenge = (codeRaw: string, token?: string, userId?: string | null) => {
      const code = String(codeRaw || '').trim();
      if (!code) return false;
      const accepted = gameManager.acceptedChallenges.get(code);
      if (accepted) {
        const room = gameManager.getRoom(accepted.roomId);
        const ownerMatches =
          (accepted.creatorToken && token && accepted.creatorToken === token) ||
          (accepted.creatorId && userId && accepted.creatorId === userId);
        if (room && ownerMatches) {
          socket.join(room.id);
          setSocketColor(socket.id, room.id, accepted.creatorColor);
          socket.emit('queue:matched', {
            game: gameManager.toRecord(room),
            fen: room.chess.fen(),
            myColor: accepted.creatorColor,
          });
          return true;
        }
      }
      const pending = gameManager.challengeRooms.get(code);
      if (pending) {
        const ownerMatches =
          (pending.creatorToken && token && pending.creatorToken === token) ||
          (pending.creatorId && userId && pending.creatorId === userId);
        if (ownerMatches) {
          pending.creatorSocketId = socket.id;
          socket.emit('challenge:created', { code: pending.code });
          return true;
        }
      }
      return false;
    };

    socket.on('identity:set', (data: { userId?: string | null; clientToken?: string; username?: string; rating?: number }) => {
      const prev = socketUsers.get(socket.id);
      const clientToken = typeof data.clientToken === 'string'
        ? data.clientToken.slice(0, 64)
        : prev?.clientToken;
      const id: SocketIdentity = {
        userId: data.userId ?? null,
        clientToken,
        username: (data.username || defaultName).slice(0, 28),
        rating: Number.isFinite(data.rating) ? Number(data.rating) : 1500,
      };
      socketUsers.set(socket.id, id);
      registerClientToken(socket.id, clientToken);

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

      // Update creatorSocketId on any pending challenges owned by this reconnecting client
      for (const ch of gameManager.challengeRooms.values()) {
        if ((ch.creatorToken && clientToken && ch.creatorToken === clientToken) || (ch.creatorId && id.userId && ch.creatorId === id.userId)) {
          ch.creatorSocketId = socket.id;
        }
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
        clientToken?: string;
      }) => {
        const me = socketUsers.get(socket.id) ?? { userId: null, username: defaultName, rating: 1500 };
        const myToken = (typeof data.clientToken === 'string' ? data.clientToken.slice(0, 64) : undefined) ?? me.clientToken;
        if (myToken && me.clientToken !== myToken) {
          me.clientToken = myToken;
          socketUsers.set(socket.id, me);
          registerClientToken(socket.id, myToken);
        }
        const variant = data.variant ?? 'standard';
        const rated = data.rated ?? true;

        // Remove any prior queue entry for this socket or clientToken
        gameManager.queues = gameManager.queues.filter(
          (q) => q.socketId !== socket.id && !(myToken && q.clientToken === myToken)
        );

        // Attempt immediate match
        const matchIdx = gameManager.queues.findIndex(
          (q) =>
            q.socketId !== socket.id &&
            !(myToken && q.clientToken === myToken) &&
            q.timeControl === data.timeControl &&
            q.variant === variant
        );

        if (matchIdx >= 0) {
          const opp = gameManager.queues.splice(matchIdx, 1)[0];
          const meIsWhite = Math.random() < 0.5;
          const room = gameManager.createRoom({
            whiteId: meIsWhite ? me.userId : opp.userId,
            blackId: meIsWhite ? opp.userId : me.userId,
            whiteClientToken: meIsWhite ? myToken : opp.clientToken,
            blackClientToken: meIsWhite ? opp.clientToken : myToken,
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

          const oppSockets = findLiveSocketsForOwner(io, opp.clientToken, opp.userId, opp.socketId);
          socket.join(room.id);

          const myColor: 'w' | 'b' = meIsWhite ? 'w' : 'b';
          const oppColor: 'w' | 'b' = meIsWhite ? 'b' : 'w';
          setSocketColor(socket.id, room.id, myColor);
          socket.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor });

          for (const os of oppSockets) {
            os.join(room.id);
            setSocketColor(os.id, room.id, oppColor);
            os.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor: oppColor });
          }
          io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
        } else {
          gameManager.queues.push({
            socketId: socket.id,
            clientToken: myToken,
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
      const me = socketUsers.get(socket.id);
      gameManager.queues = gameManager.queues.filter(
        (q) => q.socketId !== socket.id && !(me?.clientToken && q.clientToken === me.clientToken)
      );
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
        clientToken?: string;
      }) => {
        const me = socketUsers.get(socket.id) ?? { userId: null, username: defaultName, rating: 1500 };
        const creatorToken = (typeof data.clientToken === 'string' ? data.clientToken.slice(0, 64) : undefined) ?? me.clientToken;
        if (creatorToken && me.clientToken !== creatorToken) {
          me.clientToken = creatorToken;
          socketUsers.set(socket.id, me);
          registerClientToken(socket.id, creatorToken);
        }
        const code = crypto.randomBytes(4).toString('hex');
        gameManager.challengeRooms.set(code, {
          code,
          creatorSocketId: socket.id,
          creatorToken,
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
          createdAt: Date.now(),
        });
        socket.emit('challenge:created', { code });
      }
    );

    socket.on('challenge:reclaim', (data: { code: string; clientToken?: string }) => {
      const me = socketUsers.get(socket.id);
      const token = (typeof data.clientToken === 'string' ? data.clientToken.slice(0, 64) : undefined) ?? me?.clientToken;
      if (token && me && me.clientToken !== token) {
        me.clientToken = token;
        socketUsers.set(socket.id, me);
        registerClientToken(socket.id, token);
      }
      const reclaimed = tryReclaimChallenge(data.code, token, me?.userId);
      if (!reclaimed) {
        socket.emit('challenge:cleared', { code: data.code });
      }
    });

    socket.on('challenge:accept', (data: { code: string; clientToken?: string }) => {
      const code = String(data.code || '').trim();
      const joiner = socketUsers.get(socket.id) ?? { userId: null, username: defaultName, rating: 1500 };
      const joinerToken = (typeof data.clientToken === 'string' ? data.clientToken.slice(0, 64) : undefined) ?? joiner.clientToken;
      if (joinerToken && joiner.clientToken !== joinerToken) {
        joiner.clientToken = joinerToken;
        socketUsers.set(socket.id, joiner);
        registerClientToken(socket.id, joinerToken);
      }

      // If already accepted, allow creator or joiner to drop right into the active game
      const already = gameManager.acceptedChallenges.get(code);
      if (already) {
        const room = gameManager.getRoom(already.roomId);
        if (room) {
          const seat = getSeatColor(socket.id, room);
          if (seat) {
            socket.join(room.id);
            socket.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor: seat });
            return;
          }
        }
        socket.emit('challenge:error', { error: 'Challenge link has already been used' });
        return;
      }

      const ch = gameManager.challengeRooms.get(code);
      if (!ch) {
        socket.emit('challenge:error', { error: 'Challenge link expired or not found' });
        return;
      }
      const isSameCreator =
        ch.creatorSocketId === socket.id ||
        Boolean(ch.creatorToken && joinerToken && ch.creatorToken === joinerToken);
      if (isSameCreator) {
        ch.creatorSocketId = socket.id;
        socket.emit('challenge:error', { error: 'Share this link with a friend to start!' });
        return;
      }
      gameManager.challengeRooms.delete(code);
      const creatorWhite =
        ch.preferredColor === 'w' ? true : ch.preferredColor === 'b' ? false : Math.random() < 0.5;

      const room = gameManager.createRoom({
        whiteId: creatorWhite ? ch.creatorId : joiner.userId,
        blackId: creatorWhite ? joiner.userId : ch.creatorId,
        whiteClientToken: creatorWhite ? ch.creatorToken : joinerToken,
        blackClientToken: creatorWhite ? joinerToken : ch.creatorToken,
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

      const cColor: 'w' | 'b' = creatorWhite ? 'w' : 'b';
      const jColor: 'w' | 'b' = creatorWhite ? 'b' : 'w';

      // Save accepted record so creator still enters the game even if reconnecting right now
      gameManager.acceptedChallenges.set(code, {
        roomId: room.id,
        creatorToken: ch.creatorToken,
        creatorId: ch.creatorId,
        creatorColor: cColor,
        acceptedAt: Date.now(),
      });

      const creatorSockets = findLiveSocketsForOwner(io, ch.creatorToken, ch.creatorId, ch.creatorSocketId);
      for (const cs of creatorSockets) {
        cs.join(room.id);
        setSocketColor(cs.id, room.id, cColor);
        cs.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor: cColor });
      }

      socket.join(room.id);
      setSocketColor(socket.id, room.id, jColor);
      socket.emit('queue:matched', { game: gameManager.toRecord(room), fen: room.chess.fen(), myColor: jColor });
      io.emit('live:updated', { count: gameManager.getActiveLiveGames().length });
    });

    // Rejoin an active game after mobile app-switch / socket reconnect
    socket.on('game:rejoin', (data: { gameId: string; clientToken?: string }) => {
      const me = socketUsers.get(socket.id);
      const token = (typeof data.clientToken === 'string' ? data.clientToken.slice(0, 64) : undefined) ?? me?.clientToken;
      if (token && me && me.clientToken !== token) {
        me.clientToken = token;
        socketUsers.set(socket.id, me);
        registerClientToken(socket.id, token);
      }
      const room = gameManager.getRoom(data.gameId);
      if (!room) {
        socket.emit('game:error', { error: 'Live game not found' });
        return;
      }
      socket.join(room.id);
      const myColor = getSeatColor(socket.id, room);
      if (!myColor) {
        room.spectators.add(socket.id);
      } else {
        room.spectators.delete(socket.id);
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

    // Join existing game as player or spectator
    socket.on('game:join', (data: { gameId: string }) => {
      const room = gameManager.getRoom(data.gameId);
      if (!room) {
        socket.emit('game:error', { error: 'Live game not found' });
        return;
      }
      socket.join(room.id);
      const myColor = getSeatColor(socket.id, room);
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
      const myColor = getSeatColor(socket.id, room);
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
      const myColor = getSeatColor(socket.id, room);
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
      const myColor = getSeatColor(socket.id, room);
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
      const isPlayer = Boolean(getSeatColor(socket.id, room));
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

      if (me?.clientToken) {
        const set = tokenSockets.get(me.clientToken);
        if (set) {
          set.delete(socket.id);
          if (set.size === 0) tokenSockets.delete(me.clientToken);
        }
      }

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
