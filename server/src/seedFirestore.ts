import { db } from './firebaseAdmin.js';
import { BUNDLED_PUZZLES, STANDARD_FEN } from '@sah/shared';

let seeded = false;

/**
 * Idempotently seeds starter puzzles, featured sample game, starter study,
 * founders club (with Vote Chess), and live/upcoming tournaments into Firestore.
 */
export async function ensureFirestoreSeeded(): Promise<void> {
  if (seeded) return;
  seeded = true;
  try {
    const check = await db.collection('puzzles').limit(1).get();
    if (!check.empty) return;

    const today = new Date().toISOString().slice(0, 10);
    const batch = db.batch();

    for (let i = 0; i < BUNDLED_PUZZLES.length; i++) {
      const p = BUNDLED_PUZZLES[i];
      batch.set(db.collection('puzzles').doc(p.id), {
        id: p.id,
        title: p.title ?? 'Tactical Puzzle',
        fen: p.fen,
        moves: p.moves,
        rating: p.rating,
        themes: p.themes,
        source: p.source ?? 'sah-curated',
        isDaily: i === 0,
        dailyDate: i === 0 ? today : null,
      });
    }

    batch.set(db.collection('games').doc('sample-italian-classic'), {
      id: 'sample-italian-classic',
      whiteId: null,
      blackId: null,
      whiteName: 'elena_gm',
      blackName: 'mateo_tactics',
      whiteRating: 2140,
      blackRating: 1960,
      whiteDelta: 6,
      blackDelta: -6,
      variant: 'standard',
      timeClass: 'blitz',
      timeControl: '3+2',
      initialFen: STANDARD_FEN,
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3 Nce7 11. O-O O-O 12. Rfe1 c6 13. a4 Qb6 14. Qa3 Be6 15. Ng5 1-0',
      moves: ['e4','e5','Nf3','Nc6','Bc4','Bc5','c3','Nf6','d4','exd4','cxd4','Bb4+','Bd2','Bxd2+','Nbxd2','d5','exd5','Nxd5','Qb3','Nce7','O-O','O-O','Rfe1','c6','a4','Qb6','Qa3','Be6','Ng5'],
      moveTimesMs: [],
      result: '1-0',
      termination: 'Resignation',
      rated: true,
      isDaily: false,
      isPublic: true,
      status: 'finished',
      whiteClockMs: 112000,
      blackClockMs: 88000,
      turn: 'b',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    batch.set(db.collection('studies').doc('study-italian-starter'), {
      id: 'study-italian-starter',
      title: 'Italian Game Repertoire',
      description: 'Core attacking plans in the Giuoco Piano and Two Knights Defense.',
      ownerId: 'system',
      ownerName: 'Sah Editorial',
      isPublic: true,
      tags: ['openings', 'italian', 'beginner-friendly'],
      chapters: [
        {
          id: 'ch-italian-1',
          studyId: 'study-italian-starter',
          title: 'Giuoco Piano Main Setup',
          fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R b KQkq - 0 4',
          pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6',
          notes: 'White builds a flexible center with c3, O-O, and Nbd2 while keeping tension.',
          order: 0,
        },
        {
          id: 'ch-italian-2',
          studyId: 'study-italian-starter',
          title: 'Center Break with d4',
          fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2BPP3/2P2N2/PP3PPP/RNBQK2R b KQkq - 0 5',
          pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4',
          notes: 'Direct strike against e5 and the c5 bishop — fight for open lines immediately.',
          order: 1,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    batch.set(db.collection('clubs').doc('sah-founders-club'), {
      id: 'sah-founders-club',
      name: 'Sah Founders Club',
      slug: 'sah-founders-club',
      description: 'Friendly arenas, opening workshops, and collaborative daily Vote Chess.',
      ownerId: 'system',
      memberIds: [],
      memberCount: 1,
      voteChessFen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
      voteChessMoves: '1. e4 e5 2. Nf3 Nc6',
      voteCounts: { Bb5: 7, Bc4: 9, d4: 4 },
      announcements: [
        {
          id: 'ann-1',
          author: 'Sah Team',
          text: 'Welcome to Sah! Cast your vote on move 3 against the Night Owls club.',
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    });

    batch.set(db.collection('tournaments').doc('tour-blitz-arena'), {
      id: 'tour-blitz-arena',
      name: 'Sah Hourly Blitz Arena',
      format: 'arena',
      variant: 'standard',
      timeClass: 'blitz',
      timeControl: '3+2',
      status: 'live',
      roundsTotal: 0,
      currentRound: 1,
      startsAt: new Date().toISOString(),
      clubId: 'sah-founders-club',
      participantIds: [],
      participantCount: 3,
      standings: [
        { userId: 'seed-1', username: 'elena_gm', rating: 2140, score: 12, wins: 5, draws: 0, losses: 1, streak: 3 },
        { userId: 'seed-2', username: 'mateo_tactics', rating: 1960, score: 8, wins: 4, draws: 0, losses: 2, streak: 1 },
        { userId: 'seed-3', username: 'alex_rook', rating: 1810, score: 6, wins: 3, draws: 0, losses: 2, streak: 0 },
      ],
    });

    batch.set(db.collection('tournaments').doc('tour-rapid-swiss'), {
      id: 'tour-rapid-swiss',
      name: 'Weekend Rapid Swiss (5 Rounds)',
      format: 'swiss',
      variant: 'standard',
      timeClass: 'rapid',
      timeControl: '10+5',
      status: 'upcoming',
      roundsTotal: 5,
      currentRound: 1,
      startsAt: new Date(Date.now() + 3600 * 1000 * 6).toISOString(),
      clubId: null,
      participantIds: [],
      participantCount: 2,
      standings: [
        { userId: 'seed-4', username: 'sara_club', rating: 1645, score: 0, wins: 0, draws: 0, losses: 0, streak: 0 },
        { userId: 'seed-3', username: 'alex_rook', rating: 1865, score: 0, wins: 0, draws: 0, losses: 0, streak: 0 },
      ],
    });

    await batch.commit();
    console.log('[Sah] Seeded initial Firestore collections in sah-db.');
  } catch (err) {
    console.warn('[Sah] Firestore seed skipped:', err instanceof Error ? err.message : String(err));
  }
}
