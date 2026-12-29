import { Chess } from 'chess.js';
import crypto from 'node:crypto';
import { prisma } from './prisma.js';
import {
  getInitialFenForVariant,
  updateGlicko2,
  type GameRecord,
  type LiveChatMessage,
  type TimeClass,
  type VariantId,
  type OddsHandicap,
} from '@sah/shared';

export interface ActiveRoom {
  id: string;
  chess: Chess;
  initialFen: string;
  variant: VariantId;
  timeClass: TimeClass;
  timeControl: string;
  initialMs: number;
  incrementMs: number;
  rated: boolean;
  isDaily: boolean;
  whiteId: string | null;
  blackId: string | null;
  whiteName: string;
  blackName: string;
  whiteRating: number;
  blackRating: number;
  whiteClockMs: number;
  blackClockMs: number;
  lastMoveAt: number;
  moves: string[]; // SAN
  moveTimesMs: number[];
  status: 'active' | 'finished' | 'aborted';
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination?: string;
  drawOfferBy?: 'w' | 'b' | null;
  chat: LiveChatMessage[];
  spectators: Set<string>;
  challengeCode?: string;
  tournamentId?: string;
}

export interface QueueEntry {
  socketId: string;
  userId: string | null;
  username: string;
  rating: number;
  timeClass: TimeClass;
  timeControl: string;
  initialMs: number;
  incrementMs: number;
  variant: VariantId;
  rated: boolean;
  joinedAt: number;
}

function getRatingField(timeClass: TimeClass) {
  switch (timeClass) {
    case 'ultrabullet': return 'ratingUltraBullet';
    case 'bullet': return 'ratingBullet';
    case 'blitz': return 'ratingBlitz';
    case 'rapid': return 'ratingRapid';
    case 'classical': return 'ratingClassical';
    case 'daily': return 'ratingDaily';
  }
}

export class GameManager {
  public rooms = new Map<string, ActiveRoom>();
  public queues: QueueEntry[] = [];
  public onlineUsers = new Map<string, { socketIds: Set<string>; username: string; userId: string }>();

  public challengeRooms = new Map<string, {
    code: string;
    creatorSocketId: string;
    creatorId: string | null;
    creatorName: string;
    creatorRating: number;
    timeClass: TimeClass;
    timeControl: string;
    initialMs: number;
    incrementMs: number;
    variant: VariantId;
    oddsHandicap?: OddsHandicap;
    rated: boolean;
    preferredColor: 'w' | 'b' | 'random';
  }>();

  createRoom(params: {
    id?: string;
    whiteId: string | null;
    blackId: string | null;
    whiteName: string;
    blackName: string;
    whiteRating: number;
    blackRating: number;
    timeClass: TimeClass;
    timeControl: string;
    initialMs: number;
    incrementMs: number;
    variant: VariantId;
    oddsHandicap?: OddsHandicap;
    rated: boolean;
    challengeCode?: string;
    tournamentId?: string;
  }): ActiveRoom {
    const id = params.id ?? `gm_${crypto.randomBytes(6).toString('hex')}`;
    const initialFen = getInitialFenForVariant(params.variant, params.oddsHandicap);
    const chess = new Chess(initialFen);
    const room: ActiveRoom = {
      id,
      chess,
      initialFen,
      variant: params.variant,
      timeClass: params.timeClass,
      timeControl: params.timeControl,
      initialMs: params.initialMs,
      incrementMs: params.incrementMs,
      rated: params.rated,
      isDaily: params.timeClass === 'daily',
      whiteId: params.whiteId,
      blackId: params.blackId,
      whiteName: params.whiteName,
      blackName: params.blackName,
      whiteRating: params.whiteRating,
      blackRating: params.blackRating,
      whiteClockMs: params.initialMs,
      blackClockMs: params.initialMs,
      lastMoveAt: Date.now(),
      moves: [],
      moveTimesMs: [],
      status: 'active',
      result: '*',
      chat: [],
      spectators: new Set(),
      challengeCode: params.challengeCode,
      tournamentId: params.tournamentId,
    };
    this.rooms.set(id, room);
    return room;
  }

  getRoom(id: string): ActiveRoom | undefined {
    return this.rooms.get(id);
  }

  toRecord(room: ActiveRoom): GameRecord {
    const now = Date.now();
    let whiteClockMs = room.whiteClockMs;
    let blackClockMs = room.blackClockMs;
    if (room.status === 'active' && room.moves.length >= 2 && !room.isDaily) {
      const elapsed = now - room.lastMoveAt;
      if (room.chess.turn() === 'w') {
        whiteClockMs = Math.max(0, whiteClockMs - elapsed);
      } else {
        blackClockMs = Math.max(0, blackClockMs - elapsed);
      }
    }
    return {
      id: room.id,
      whiteId: room.whiteId,
      blackId: room.blackId,
      whiteName: room.whiteName,
      blackName: room.blackName,
      whiteRating: room.whiteRating,
      blackRating: room.blackRating,
      variant: room.variant,
      timeClass: room.timeClass,
      timeControl: room.timeControl,
      initialFen: room.initialFen,
      pgn: room.chess.pgn(),
      moves: room.moves,
      moveTimesMs: room.moveTimesMs,
      result: room.result,
      termination: room.termination,
      rated: room.rated,
      isDaily: room.isDaily,
      status: room.status,
      whiteClockMs,
      blackClockMs,
      turn: room.chess.turn(),
      createdAt: new Date(room.lastMoveAt).toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  applyMove(
    room: ActiveRoom,
    playerColor: 'w' | 'b',
    moveInput: { from: string; to: string; promotion?: string }
  ): { ok: true; san: string; uci: string; finished: boolean } | { ok: false; error: string } {
    if (room.status !== 'active') return { ok: false, error: 'Game is not active' };
    if (room.chess.turn() !== playerColor) return { ok: false, error: 'Not your turn' };

    const now = Date.now();
    const elapsed = room.moves.length >= 2 && !room.isDaily ? Math.max(0, now - room.lastMoveAt) : 0;

    if (playerColor === 'w') {
      room.whiteClockMs = Math.max(0, room.whiteClockMs - elapsed);
      if (room.whiteClockMs === 0 && !room.isDaily && room.moves.length >= 2) {
        room.status = 'finished';
        room.result = '0-1';
        room.termination = 'White ran out of time';
        return { ok: true, san: '', uci: '', finished: true };
      }
    } else {
      room.blackClockMs = Math.max(0, room.blackClockMs - elapsed);
      if (room.blackClockMs === 0 && !room.isDaily && room.moves.length >= 2) {
        room.status = 'finished';
        room.result = '1-0';
        room.termination = 'Black ran out of time';
        return { ok: true, san: '', uci: '', finished: true };
      }
    }

    let move;
    try {
      move = room.chess.move({
        from: moveInput.from,
        to: moveInput.to,
        promotion: moveInput.promotion || 'q',
      });
    } catch {
      return { ok: false, error: 'Illegal move' };
    }
    if (!move) return { ok: false, error: 'Illegal move' };

    if (room.moves.length >= 2 && !room.isDaily) {
      if (playerColor === 'w') room.whiteClockMs += room.incrementMs;
      else room.blackClockMs += room.incrementMs;
    }

    room.moves.push(move.san);
    room.moveTimesMs.push(elapsed);
    room.lastMoveAt = now;
    room.drawOfferBy = null;

    let finished = false;
    if (room.chess.isCheckmate()) {
      finished = true;
      room.status = 'finished';
      room.result = playerColor === 'w' ? '1-0' : '0-1';
      room.termination = 'Checkmate';
    } else if (room.chess.isStalemate()) {
      finished = true;
      room.status = 'finished';
      room.result = '1/2-1/2';
      room.termination = 'Stalemate';
    } else if (room.chess.isDraw()) {
      finished = true;
      room.status = 'finished';
      room.result = '1/2-1/2';
      room.termination = room.chess.isInsufficientMaterial()
        ? 'Insufficient material'
        : room.chess.isThreefoldRepetition()
          ? 'Threefold repetition'
          : 'Draw';
    }

    return { ok: true, san: move.san, uci: `${move.from}${move.to}${move.promotion || ''}`, finished };
  }

  async persistFinishedGame(room: ActiveRoom): Promise<{ whiteDelta: number; blackDelta: number }> {
    let whiteDelta = 0;
    let blackDelta = 0;

    try {
      if (room.rated && room.whiteId && room.blackId && room.result !== '*') {
        const whiteUser = await prisma.user.findUnique({ where: { id: room.whiteId } });
        const blackUser = await prisma.user.findUnique({ where: { id: room.blackId } });
        if (whiteUser && blackUser && !whiteUser.isGuest && !blackUser.isGuest) {
          const field = getRatingField(room.timeClass);
          const wScore: 1 | 0.5 | 0 = room.result === '1-0' ? 1 : room.result === '1/2-1/2' ? 0.5 : 0;
          const bScore: 1 | 0.5 | 0 = room.result === '0-1' ? 1 : room.result === '1/2-1/2' ? 0.5 : 0;

          const wNew = updateGlicko2(
            { rating: whiteUser[field], rd: 150, volatility: whiteUser.volDefault },
            { rating: blackUser[field], rd: 150, volatility: blackUser.volDefault },
            wScore
          );
          const bNew = updateGlicko2(
            { rating: blackUser[field], rd: 150, volatility: blackUser.volDefault },
            { rating: whiteUser[field], rd: 150, volatility: whiteUser.volDefault },
            bScore
          );
          whiteDelta = wNew.rating - whiteUser[field];
          blackDelta = bNew.rating - blackUser[field];

          await prisma.user.update({
            where: { id: whiteUser.id },
            data: { [field]: wNew.rating },
          });
          await prisma.user.update({
            where: { id: blackUser.id },
            data: { [field]: bNew.rating },
          });
        }
      }

      await prisma.game.upsert({
        where: { id: room.id },
        update: {
          pgn: room.chess.pgn(),
          movesJson: JSON.stringify(room.moves),
          moveTimesJson: JSON.stringify(room.moveTimesMs),
          result: room.result,
          termination: room.termination,
          status: room.status,
          whiteClockMs: room.whiteClockMs,
          blackClockMs: room.blackClockMs,
          whiteDelta,
          blackDelta,
          turn: room.chess.turn(),
        },
        create: {
          id: room.id,
          whiteId: room.whiteId,
          blackId: room.blackId,
          whiteName: room.whiteName,
          blackName: room.blackName,
          whiteRating: room.whiteRating,
          blackRating: room.blackRating,
          whiteDelta,
          blackDelta,
          variant: room.variant,
          timeClass: room.timeClass,
          timeControl: room.timeControl,
          initialFen: room.initialFen,
          pgn: room.chess.pgn(),
          movesJson: JSON.stringify(room.moves),
          moveTimesJson: JSON.stringify(room.moveTimesMs),
          result: room.result,
          termination: room.termination,
          rated: room.rated,
          isDaily: room.isDaily,
          status: room.status,
          whiteClockMs: room.whiteClockMs,
          blackClockMs: room.blackClockMs,
          turn: room.chess.turn(),
          challengeCode: room.challengeCode,
          tournamentId: room.tournamentId,
        },
      });
    } catch (err) {
      console.error('Failed to persist finished game:', err);
    }

    return { whiteDelta, blackDelta };
  }

  getActiveLiveGames(): GameRecord[] {
    return Array.from(this.rooms.values())
      .filter((r) => r.status === 'active')
      .map((r) => this.toRecord(r));
  }
}

export const gameManager = new GameManager();
