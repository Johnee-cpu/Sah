export interface OpeningEntry {
  eco: string;
  name: string;
  moves: string[]; // SAN sequence
  fen?: string;
  description: string;
}

export const BUNDLED_OPENINGS: OpeningEntry[] = [
  { eco: 'C20', name: 'King’s Pawn Game', moves: ['e4', 'e5'], description: 'Classic central fight opening diagonals for both queen and bishop.' },
  { eco: 'C50', name: 'Italian Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], description: 'Develops swiftly and targets the vulnerable f7 square.' },
  { eco: 'C53', name: 'Giuoco Piano', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], description: 'Harmonious classical Italian setup leading to rich middlegames.' },
  { eco: 'C57', name: 'Fried Liver / Two Knights', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'], description: 'Sharp counterattacking defense against the Italian bishop.' },
  { eco: 'C60', name: 'Ruy Lopez (Spanish)', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], description: 'Rich strategic opening applying lasting pressure on Black’s center.' },
  { eco: 'C42', name: 'Petroff Defense', moves: ['e4', 'e5', 'Nf3', 'Nf6'], description: 'Solid symmetrical counterplay favored by world champions.' },
  { eco: 'C44', name: 'Scotch Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'], description: 'Opens the center immediately for active piece play.' },
  { eco: 'C41', name: 'Philidor Defense', moves: ['e4', 'e5', 'Nf3', 'd6'], description: 'Sturdy pawn chain defending e5 while keeping flexible plans.' },
  { eco: 'B20', name: 'Sicilian Defense', moves: ['e4', 'c5'], description: 'Ambitious asymmetrical fight for the center and counterattacks.' },
  { eco: 'B30', name: 'Sicilian Rossolimo', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5'], description: 'Positional approach avoiding heavily memorized Open Sicilian lines.' },
  { eco: 'B90', name: 'Sicilian Najdorf', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'], description: 'Sharpest battleground in modern chess.' },
  { eco: 'B10', name: 'Caro-Kann Defense', moves: ['e4', 'c6'], description: 'Rock-solid structure preparing ...d5 with an active light-squared bishop.' },
  { eco: 'B12', name: 'Caro-Kann Advance', moves: ['e4', 'c6', 'd4', 'd5', 'e5'], description: 'Grabs space on the kingside; Black challenges with ...Bf5 and ...c5.' },
  { eco: 'C00', name: 'French Defense', moves: ['e4', 'e6'], description: 'Counterattacking center structure built around ...d5 and ...c5.' },
  { eco: 'C02', name: 'French Advance', moves: ['e4', 'e6', 'd4', 'd5', 'e5'], description: 'Locked center creating classic attacking races on opposite flanks.' },
  { eco: 'B01', name: 'Scandinavian Defense', moves: ['e4', 'd5'], description: 'Immediate central challenge simplifying opening theory.' },
  { eco: 'B06', name: 'Modern Defense', moves: ['e4', 'g6'], description: 'Hypermodern fianchetto inviting White to build a center to strike later.' },
  { eco: 'B07', name: 'Pirc Defense', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'], description: 'Dynamic hypermodern setup aimed at kingside fianchetto pressure.' },
  { eco: 'D00', name: 'Queen’s Pawn Game', moves: ['d4', 'd5'], description: 'Direct central claim leading to positional and tactical battles.' },
  { eco: 'D02', name: 'London System', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'], description: 'Reliable, solid pyramid system easy to learn and hard to crack.' },
  { eco: 'D06', name: 'Queen’s Gambit', moves: ['d4', 'd5', 'c4'], description: 'Classic offer of the c-pawn to fight for full central dominance.' },
  { eco: 'D30', name: 'Queen’s Gambit Declined', moves: ['d4', 'd5', 'c4', 'e6'], description: 'Timeless solid defense reinforcing the d5 anchor.' },
  { eco: 'D10', name: 'Slav Defense', moves: ['d4', 'd5', 'c4', 'c6'], description: 'Reinforces d5 while keeping the light-squared bishop free.' },
  { eco: 'D20', name: 'Queen’s Gambit Accepted', moves: ['d4', 'd5', 'c4', 'dxc4'], description: 'Captures the gambit pawn to win rapid piece development.' },
  { eco: 'E60', name: 'King’s Indian Defense', moves: ['d4', 'Nf6', 'c4', 'g6'], description: 'Explosive counterattacking defense aiming for ...e5 or ...c5.' },
  { eco: 'E20', name: 'Nimzo-Indian Defense', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'], description: 'Strategically rich pin fighting directly for the e4 square.' },
  { eco: 'D80', name: 'Grünfeld Defense', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5'], description: 'Dynamic hypermodern challenge hitting White’s center head-on.' },
  { eco: 'A10', name: 'English Opening', moves: ['c4'], description: 'Flexible flank opening often transposing into d4 or reversed Sicilian.' },
  { eco: 'A04', name: 'Réti Opening', moves: ['Nf3'], description: 'Hypermodern start controlling the center with pieces before pawns.' },
  { eco: 'A00', name: 'Bird’s Opening', moves: ['f4'], description: 'Offbeat flank move immediately contesting the e5 square.' },
];

/** Match the longest bundled opening prefix matching a SAN move list. */
export function detectOpening(sanMoves: string[]): OpeningEntry | null {
  let best: OpeningEntry | null = null;
  for (const entry of BUNDLED_OPENINGS) {
    if (entry.moves.length > sanMoves.length) continue;
    let match = true;
    for (let i = 0; i < entry.moves.length; i++) {
      if (entry.moves[i] !== sanMoves[i]) {
        match = false;
        break;
      }
    }
    if (match && (!best || entry.moves.length > best.moves.length)) {
      best = entry;
    }
  }
  return best;
}

/** Suggest next book moves from the bundled ECO tree given the current SAN history. */
export function getNextBookMoves(sanMoves: string[]): Array<{ san: string; opening: string; eco: string; count: number }> {
  const map = new Map<string, { san: string; opening: string; eco: string; count: number }>();
  for (const entry of BUNDLED_OPENINGS) {
    if (entry.moves.length <= sanMoves.length) continue;
    let match = true;
    for (let i = 0; i < sanMoves.length; i++) {
      if (entry.moves[i] !== sanMoves[i]) {
        match = false;
        break;
      }
    }
    if (!match) continue;
    const nextSan = entry.moves[sanMoves.length];
    const existing = map.get(nextSan);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(nextSan, { san: nextSan, opening: entry.name, eco: entry.eco, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}
