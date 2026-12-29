import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { BUNDLED_PUZZLES, STANDARD_FEN } from '@sah/shared';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Sah database...');

  // 1. Seed Puzzles
  const today = new Date().toISOString().slice(0, 10);
  for (let i = 0; i < BUNDLED_PUZZLES.length; i++) {
    const p = BUNDLED_PUZZLES[i];
    await prisma.puzzle.upsert({
      where: { id: p.id },
      update: {
        title: p.title ?? 'Tactical Puzzle',
        fen: p.fen,
        movesJson: JSON.stringify(p.moves),
        rating: p.rating,
        themesJson: JSON.stringify(p.themes),
        source: p.source ?? 'sah-curated',
        isDaily: i === 0,
        dailyDate: i === 0 ? today : null,
      },
      create: {
        id: p.id,
        title: p.title ?? 'Tactical Puzzle',
        fen: p.fen,
        movesJson: JSON.stringify(p.moves),
        rating: p.rating,
        themesJson: JSON.stringify(p.themes),
        source: p.source ?? 'sah-curated',
        isDaily: i === 0,
        dailyDate: i === 0 ? today : null,
      },
    });
  }

  // 2. Seed Demo Users
  const demoPass = await bcrypt.hash('password123', 10);
  const demoUsers = [
    {
      username: 'elena_gm',
      displayName: 'Elena Vance',
      email: 'elena@sah.chess',
      tier: 'pro',
      title: 'WGM',
      country: 'RO',
      avatarColor: '#10b981',
      ratingBlitz: 2140,
      ratingRapid: 2215,
      ratingBullet: 2050,
      ratingPuzzle: 2340,
      streakDays: 14,
      bio: 'Endgame enthusiast & Catalan player.',
    },
    {
      username: 'mateo_tactics',
      displayName: 'Mateo Ruiz',
      email: 'mateo@sah.chess',
      tier: 'plus',
      title: 'FM',
      country: 'ES',
      avatarColor: '#f59e0b',
      ratingBlitz: 1960,
      ratingRapid: 1890,
      ratingBullet: 2010,
      ratingPuzzle: 2110,
      streakDays: 7,
      bio: 'Sicilian Najdorf & sharp attacks.',
    },
    {
      username: 'sara_club',
      displayName: 'Sara Kim',
      email: 'sara@sah.chess',
      tier: 'free',
      title: null,
      country: 'KR',
      avatarColor: '#38bdf8',
      ratingBlitz: 1580,
      ratingRapid: 1645,
      ratingBullet: 1490,
      ratingPuzzle: 1720,
      streakDays: 5,
      bio: 'Climbing toward 1800 rapid one puzzle at a time.',
    },
    {
      username: 'alex_rook',
      displayName: 'Alex Mercer',
      email: 'alex@sah.chess',
      tier: 'pro',
      title: 'CM',
      country: 'GB',
      avatarColor: '#f97316',
      ratingBlitz: 1810,
      ratingRapid: 1865,
      ratingBullet: 1740,
      ratingPuzzle: 1950,
      streakDays: 21,
      bio: 'London System and Coffeehouse Gambits.',
    },
  ];

  const createdUsers: Record<string, { id: string; username: string; displayName: string; ratingBlitz: number; ratingRapid: number }> = {};
  for (const u of demoUsers) {
    const rec = await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: {
        ...u,
        passwordHash: demoPass,
      },
    });
    createdUsers[u.username] = rec;
  }

  // 3. Seed Sample Games (so Game Review & Watch/Archive have instant rich content)
  const sampleGameId = 'sample-immortal-mini';
  await prisma.game.upsert({
    where: { id: sampleGameId },
    update: {},
    create: {
      id: sampleGameId,
      whiteId: createdUsers.elena_gm.id,
      blackId: createdUsers.mateo_tactics.id,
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
      movesJson: JSON.stringify(['e4','e5','Nf3','Nc6','Bc4','Bc5','c3','Nf6','d4','exd4','cxd4','Bb4+','Bd2','Bxd2+','Nbxd2','d5','exd5','Nxd5','Qb3','Nce7','O-O','O-O','Rfe1','c6','a4','Qb6','Qa3','Be6','Ng5']),
      moveTimesJson: JSON.stringify([1200,900,1500,1100,1400,1300,2100,1800,3200,1500,900,2000,1800,1200,1400,2900,1300,1600,4100,3400,1700,1500,2800,2100,3600,4500,5200,6100,3900]),
      result: '1-0',
      termination: 'Resignation',
      rated: true,
      status: 'finished',
      whiteClockMs: 112000,
      blackClockMs: 88000,
      turn: 'b',
    },
  });

  // 4. Seed Studies
  const studyId = 'study-italian-starter';
  await prisma.study.upsert({
    where: { id: studyId },
    update: {},
    create: {
      id: studyId,
      title: 'Italian Game Repertoire',
      description: 'Core attacking plans in the Giuoco Piano and Two Knights Defense.',
      ownerId: createdUsers.elena_gm.id,
      ownerName: 'elena_gm',
      isPublic: true,
      tagsJson: JSON.stringify(['openings', 'italian', 'beginner-friendly']),
      chapters: {
        create: [
          {
            id: 'ch-italian-1',
            title: 'Giuoco Piano Main Setup',
            fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R b KQkq - 0 4',
            pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6',
            notes: 'White builds a flexible center with c3, O-O, and Nbd2 while keeping tension.',
            order: 0,
          },
          {
            id: 'ch-italian-2',
            title: 'Center Break with d4',
            fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2BPP3/2P2N2/PP3PPP/RNBQK2R b KQkq - 0 5',
            pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4',
            notes: 'Direct strike against e5 and the c5 bishop — fight for open lines immediately.',
            order: 1,
          },
        ],
      },
    },
  });

  // 5. Seed Clubs
  const club = await prisma.club.upsert({
    where: { slug: 'sah-founders-club' },
    update: {},
    create: {
      name: 'Sah Founders Club',
      slug: 'sah-founders-club',
      description: 'Friendly arenas, opening workshops, and collaborative daily Vote Chess.',
      ownerId: createdUsers.elena_gm.id,
      voteChessFen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
      voteChessMoves: '1. e4 e5 2. Nf3 Nc6',
      voteCountsJson: JSON.stringify({ Bb5: 7, Bc4: 9, d4: 4 }),
      announcementsJson: JSON.stringify([
        {
          id: 'ann-1',
          author: 'elena_gm',
          text: 'Welcome to Sah! Cast your vote on move 3 against the Night Owls club.',
          createdAt: new Date().toISOString(),
        },
      ]),
    },
  });

  await prisma.clubMember.upsert({
    where: { clubId_userId: { clubId: club.id, userId: createdUsers.elena_gm.id } },
    update: {},
    create: { clubId: club.id, userId: createdUsers.elena_gm.id, role: 'owner' },
  });

  // 6. Seed Tournaments
  const arenaId = 'tour-blitz-arena';
  await prisma.tournament.upsert({
    where: { id: arenaId },
    update: {},
    create: {
      id: arenaId,
      name: 'Sah Hourly Blitz Arena',
      format: 'arena',
      variant: 'standard',
      timeClass: 'blitz',
      timeControl: '3+2',
      status: 'live',
      roundsTotal: 0,
      currentRound: 1,
      clubId: club.id,
      entries: {
        create: [
          { userId: createdUsers.elena_gm.id, username: 'elena_gm', rating: 2140, score: 12, wins: 5, draws: 0, losses: 1, streak: 3 },
          { userId: createdUsers.mateo_tactics.id, username: 'mateo_tactics', rating: 1960, score: 8, wins: 4, draws: 0, losses: 2, streak: 1 },
          { userId: createdUsers.alex_rook.id, username: 'alex_rook', rating: 1810, score: 6, wins: 3, draws: 0, losses: 2, streak: 0 },
        ],
      },
    },
  });

  const swissId = 'tour-rapid-swiss';
  await prisma.tournament.upsert({
    where: { id: swissId },
    update: {},
    create: {
      id: swissId,
      name: 'Weekend Rapid Swiss (5 Rounds)',
      format: 'swiss',
      variant: 'standard',
      timeClass: 'rapid',
      timeControl: '10+5',
      status: 'upcoming',
      roundsTotal: 5,
      currentRound: 1,
      startsAt: new Date(Date.now() + 3600 * 1000 * 6),
      entries: {
        create: [
          { userId: createdUsers.sara_club.id, username: 'sara_club', rating: 1645, score: 0, wins: 0, draws: 0, losses: 0, streak: 0 },
          { userId: createdUsers.alex_rook.id, username: 'alex_rook', rating: 1865, score: 0, wins: 0, draws: 0, losses: 0, streak: 0 },
        ],
      },
    },
  });

  console.log('Seed complete! Demo login: elena@sah.chess / password123 (Pro)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
