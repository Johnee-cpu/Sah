export interface LessonStep {
  title: string;
  fen: string;
  instruction: string;
  expectedUci?: string; // if omitted, informational step
  hint: string;
}

export interface LessonCourse {
  id: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: 'Basics' | 'Tactics' | 'Openings' | 'Endgames';
  description: string;
  steps: LessonStep[];
}

export const BUNDLED_LESSONS: LessonCourse[] = [
  {
    id: 'les-basics-1',
    title: 'Winning with the Knight Fork',
    level: 'Beginner',
    category: 'Tactics',
    description: 'Spot royal and family forks attacking two valuable targets at once.',
    steps: [
      {
        title: 'Attack King and Rook',
        fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
        instruction: 'Move the White knight to fork the Black king on e8 and rook on a8.',
        expectedUci: 'd5c7',
        hint: 'Look for a square where the knight attacks both e8 and a8.',
      },
      {
        title: 'Capture the Rook',
        fen: 'r7/2Nk4/8/8/8/8/8/4K3 w - - 0 2',
        instruction: 'The king moved off e8. Now claim the free rook!',
        expectedUci: 'c7a8',
        hint: 'Jump the knight straight onto a8.',
      },
    ],
  },
  {
    id: 'les-open-1',
    title: 'Golden Opening Principles',
    level: 'Beginner',
    category: 'Openings',
    description: 'Control the center, develop knights before bishops, and castle early.',
    steps: [
      {
        title: 'Stake a Central Claim',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        instruction: 'Push your king pawn two squares to control d5 and f5.',
        expectedUci: 'e2e4',
        hint: 'Play e4 to open lines for your queen and light-squared bishop.',
      },
      {
        title: 'Develop with Tempo',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        instruction: 'Develop your kingside knight to attack Black’s pawn on e5.',
        expectedUci: 'g1f3',
        hint: 'Move the g1 knight to its most active central outpost.',
      },
      {
        title: 'Prepare Castling',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKBNR w KQkq - 0 3',
        instruction: 'Develop the f1 bishop to c4 (Italian Game), targeting f7 and clearing the back rank.',
        expectedUci: 'f1c4',
        hint: 'Aim your bishop directly at Black’s weakest square, f7.',
      },
    ],
  },
  {
    id: 'les-end-1',
    title: 'Back Rank & Ladder Mates',
    level: 'Beginner',
    category: 'Endgames',
    description: 'Master the two most frequent checkmate patterns you will see in real games.',
    steps: [
      {
        title: 'Back Rank Strike',
        fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
        instruction: 'Black’s king is trapped behind its own pawns. Deliver mate in one!',
        expectedUci: 'a1a8',
        hint: 'Send the rook all the way to the 8th rank.',
      },
      {
        title: 'The Queen Ladder',
        fen: 'k7/1Q6/2K5/8/8/8/8/8 w - - 0 1',
        instruction: 'Your king protects the queen. Close the door on the Black king.',
        expectedUci: 'b7a7',
        hint: 'Slide the queen right in front of the Black king while supported by Kc6.',
      },
    ],
  },
  {
    id: 'les-tac-2',
    title: 'Back Rank Deflection',
    level: 'Intermediate',
    category: 'Tactics',
    description: 'Use queen sacrifices and doubled rooks to overload defenders.',
    steps: [
      {
        title: 'Sacrifice to Overload',
        fen: '3r2k1/5ppp/8/8/8/3Q4/5PPP/3R2K1 w - - 0 1',
        instruction: 'Trade your queen for the defending rook to set up mate on d8.',
        expectedUci: 'd3d8',
        hint: 'Capture on d8 — after Black recaptures, your rook finishes the job.',
      },
    ],
  },
];

export interface EndgameDrill {
  id: string;
  title: string;
  goal: 'win' | 'draw';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  fen: string;
  description: string;
}

export const ENDGAME_DRILLS: EndgameDrill[] = [
  {
    id: 'eg-kq-k',
    title: 'Queen + King vs King',
    goal: 'win',
    difficulty: 'Easy',
    fen: '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1',
    description: 'Push the lone king to an edge and deliver checkmate without stalemating.',
  },
  {
    id: 'eg-kr-k',
    title: 'Rook + King vs King',
    goal: 'win',
    difficulty: 'Easy',
    fen: '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1',
    description: 'Shrink the box with your rook and use your king to assist.',
  },
  {
    id: 'eg-lucena',
    title: 'Lucena Position',
    goal: 'win',
    difficulty: 'Medium',
    fen: '1K1k4/1P6/8/8/8/8/r7/4R3 w - - 0 1',
    description: 'Build a bridge with your rook to promote the pawn.',
  },
  {
    id: 'eg-philidor',
    title: 'Philidor Draw',
    goal: 'draw',
    difficulty: 'Medium',
    fen: '4k3/8/4R3/4p3/8/8/8/3r2K1 b - - 0 1',
    description: 'Hold the half-point with active rook defense on the third/sixth rank.',
  },
  {
    id: 'eg-kbn-k',
    title: 'Bishop + Knight Mate',
    goal: 'win',
    difficulty: 'Hard',
    fen: '4k3/8/8/8/8/8/2BN4/4K3 w - - 0 1',
    description: 'Drive the enemy king into the corner matching your bishop’s color.',
  },
];
