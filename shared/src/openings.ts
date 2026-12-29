export type OpeningFamily = 'Sicilian' | '1.e4' | '1.d4' | 'Gambits' | 'Flank';

export interface OpeningEntry {
  eco: string;
  name: string;
  family: OpeningFamily;
  moves: string[]; // SAN sequence from move 1
  fen?: string;
  description: string;
}

export const BUNDLED_OPENINGS: OpeningEntry[] = [
  // ---- SICILIAN DEFENSE (26 lines) ----
  { eco: 'B20', family: 'Sicilian', name: 'Sicilian Defense', moves: ['e4', 'c5'], description: 'Ambitious asymmetrical fight for the center and counterattacks.' },
  { eco: 'B70', family: 'Sicilian', name: 'Sicilian Dragon', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'], description: 'Black fianchettoes the dark-squared bishop to breathe fire down the long diagonal.' },
  { eco: 'B76', family: 'Sicilian', name: 'Sicilian Dragon: Yugoslav Attack', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6'], description: 'Opposite-side castling razor-sharp race: White storms h4-h5 while Black attacks on the c-file.' },
  { eco: 'B78', family: 'Sicilian', name: 'Sicilian Dragon: Yugoslav 9.Bc4', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7', 'O-O-O'], description: 'The main battleground of the Yugoslav Attack controlling d5 and eyeing f7.' },
  { eco: 'B77', family: 'Sicilian', name: 'Sicilian Dragon: Yugoslav 9.O-O-O', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'O-O-O', 'd5'], description: 'Direct queenside castling inviting Black’s energetic central strike ...d5.' },
  { eco: 'B78', family: 'Sicilian', name: 'Sicilian Dragon: Soltis Variation', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7', 'O-O-O', 'Rc8', 'Bb3', 'Ne5', 'h4', 'h5'], description: 'Black halts White’s h-pawn storm head-on with ...h5 while preparing ...Nc4.' },
  { eco: 'B76', family: 'Sicilian', name: 'Sicilian Dragon: Chinese Dragon', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7', 'O-O-O', 'Rb8'], description: 'Modern hyper-aggressive setup preparing a rapid ...b5-b4 queenside avalanche.' },
  { eco: 'B72', family: 'Sicilian', name: 'Sicilian Dragon: Classical 6.Be2', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be2', 'Bg7', 'O-O', 'Nc6'], description: 'Positional approach avoiding Yugoslav chaos in favor of solid kingside castling.' },
  { eco: 'B35', family: 'Sicilian', name: 'Sicilian Accelerated Dragon', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6'], description: 'Skips ...d6 to play ...d5 in one tempo and sidestep the Yugoslav Attack.' },
  { eco: 'B36', family: 'Sicilian', name: 'Sicilian Accelerated Dragon: Maróczy Bind', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6', 'c4', 'Bg7', 'Be3'], description: 'White clamps down on d5 with pawns on c4 and e4 for a lasting space squeeze.' },
  { eco: 'B90', family: 'Sicilian', name: 'Sicilian Najdorf', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'], description: 'The Cadillac of chess openings — dynamic, flexible, and fiercely contested at GM level.' },
  { eco: 'B90', family: 'Sicilian', name: 'Sicilian Najdorf: English Attack', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3'], description: 'Kasparov-era weapon preparing Qd2, O-O-O, and a fierce g4 kingside pawn storm.' },
  { eco: 'B97', family: 'Sicilian', name: 'Sicilian Najdorf: Poisoned Pawn', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Qb6', 'Qd2', 'Qxb2'], description: 'Bobby Fischer’s daring pawn grab into razor-sharp tactical complications.' },
  { eco: 'B92', family: 'Sicilian', name: 'Sicilian Najdorf: Opocensky 6.Be2', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be2', 'e5', 'Nb3'], description: 'Karpov’s positional choice targeting the d5 hole and backward d6 pawn.' },
  { eco: 'B33', family: 'Sicilian', name: 'Sicilian Sveshnikov', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5'], description: 'Accepts a backward d6 pawn in exchange for explosive bishop pair and ...f5 counterplay.' },
  { eco: 'B33', family: 'Sicilian', name: 'Sicilian Sveshnikov: 9.Nd5', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5', 'Nd5'], description: 'Plants a dominant knight outpost on d5 right away.' },
  { eco: 'B80', family: 'Sicilian', name: 'Sicilian Scheveningen', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e6'], description: 'Resilient small-center pawn formation ready to spring forward with ...d5 or ...e5.' },
  { eco: 'B81', family: 'Sicilian', name: 'Sicilian Scheveningen: Keres Attack', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e6', 'g4'], description: 'Immediate flank lunge driving Black’s f6-knight away.' },
  { eco: 'B60', family: 'Sicilian', name: 'Sicilian Classical: Richter-Rauzer', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Nc6', 'Bg5'], description: 'Direct pressure against f6 and d6 preparing Qd2 and O-O-O.' },
  { eco: 'B48', family: 'Sicilian', name: 'Sicilian Taimanov', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7'], description: 'Flexible queen development controlling e5 and keeping Black’s pawn structure intact.' },
  { eco: 'B42', family: 'Sicilian', name: 'Sicilian Kan (Paulsen)', moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6'], description: 'Ultra-flexible anti-theory Sicilian preparing ...Qc7, ...b5, and ...Bb7.' },
  { eco: 'B32', family: 'Sicilian', name: 'Sicilian Kalashnikov', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'e5', 'Nb5', 'd6'], description: 'Sharp cousin of the Sveshnikov delaying ...Nf6 to keep ...f5 even faster.' },
  { eco: 'B22', family: 'Sicilian', name: 'Sicilian Alapin', moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4'], description: 'Clean anti-Sicilian building a classical center with c3 and d4.' },
  { eco: 'B23', family: 'Sicilian', name: 'Sicilian Closed', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7'], description: 'Strategic fianchetto battle aiming for a slow kingside f4-f5 buildup.' },
  { eco: 'B30', family: 'Sicilian', name: 'Sicilian Rossolimo', moves: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'], description: 'Top-GM positional favorite sidestepping Open Sicilian theory.' },
  { eco: 'B52', family: 'Sicilian', name: 'Sicilian Moscow Variation', moves: ['e4', 'c5', 'Nf3', 'd6', 'Bb5+', 'Bd7'], description: 'Immediate check trading light-squared bishops for smooth positional play.' },

  // ---- 1.e4 OPEN & SEMI-OPEN GAMES (42 lines) ----
  { eco: 'C20', family: '1.e4', name: 'King’s Pawn Game', moves: ['e4', 'e5'], description: 'Classic central fight opening diagonals for both queen and bishop.' },
  { eco: 'C50', family: '1.e4', name: 'Italian Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], description: 'Develops swiftly and targets the vulnerable f7 square.' },
  { eco: 'C54', family: '1.e4', name: 'Italian: Giuoco Piano', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3'], description: 'Harmonious classical Italian setup leading to rich middlegames.' },
  { eco: 'C50', family: '1.e4', name: 'Italian: Giuoco Pianissimo', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3', 'Nf6', 'Nc3'], description: 'Slow maneuvering game where subtle pawn breaks decide.' },
  { eco: 'C50', family: '1.e4', name: 'Italian: Hungarian Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7'], description: 'Solid defensive shield sidestepping all f7 tactical traps.' },
  { eco: 'C58', family: '1.e4', name: 'Italian: Two Knights Polerio', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5'], description: 'Black sacrifices a pawn to seize the initiative and harass White’s pieces.' },
  { eco: 'C60', family: '1.e4', name: 'Ruy Lopez (Spanish)', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], description: 'Rich strategic opening applying lasting pressure on Black’s center.' },
  { eco: 'C78', family: '1.e4', name: 'Ruy Lopez: Morphy Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O'], description: 'The main line of the Spanish asking the bishop its intentions immediately.' },
  { eco: 'C65', family: '1.e4', name: 'Ruy Lopez: Berlin Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4'], description: 'Kramnik’s World Championship wall leading to deep endgame battles.' },
  { eco: 'C68', family: '1.e4', name: 'Ruy Lopez: Exchange Variation', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6'], description: 'Trades bishop for knight to create a winning kingside pawn majority.' },
  { eco: 'C97', family: '1.e4', name: 'Ruy Lopez: Chigorin Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Na5'], description: 'Classic closed Spanish counterattacking on the queenside with ...c5.' },
  { eco: 'C95', family: '1.e4', name: 'Ruy Lopez: Breyer Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Nb8'], description: 'Hyper-profound regrouping rerouting the knight to d7 while clearing c5.' },
  { eco: 'C92', family: '1.e4', name: 'Ruy Lopez: Zaitsev Variation', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Bb7'], description: 'Karpov’s dynamic favorite putting maximum pressure on e4.' },
  { eco: 'C80', family: '1.e4', name: 'Ruy Lopez: Open Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Nxe4'], description: 'Active piece play snatching the e4 pawn to open the center early.' },
  { eco: 'C45', family: '1.e4', name: 'Scotch Game: Classical', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5'], description: 'Opens the center immediately for active piece play.' },
  { eco: 'C45', family: '1.e4', name: 'Scotch Game: Schmidt Variation', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6'], description: 'Counterattacks e4 directly with the knight.' },
  { eco: 'C47', family: '1.e4', name: 'Four Knights: Scotch', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'd4', 'exd4', 'Nxd4'], description: 'Clean central break after natural four-knights development.' },
  { eco: 'C48', family: '1.e4', name: 'Four Knights: Spanish', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Bb5'], description: 'Symmetrical classical pin leading to strategic maneuvering.' },
  { eco: 'C42', family: '1.e4', name: 'Petroff Defense: Classical', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4'], description: 'Solid symmetrical counterplay favored by world champions.' },
  { eco: 'C41', family: '1.e4', name: 'Philidor Defense: Hanham', moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Nd7'], description: 'Sturdy pawn chain defending e5 while keeping flexible plans.' },
  { eco: 'C44', family: '1.e4', name: 'Ponziani Opening', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'c3'], description: 'Sneaky club weapon preparing d4 with full pawn support.' },
  { eco: 'C25', family: '1.e4', name: 'Vienna Game', moves: ['e4', 'e5', 'Nc3', 'Nf6'], description: 'Flexible setup keeping f4 available while avoiding Petroff symmetry.' },
  { eco: 'C24', family: '1.e4', name: 'Bishop’s Opening', moves: ['e4', 'e5', 'Bc4', 'Nf6'], description: 'Develops the bishop before the knight to keep f4 and d3 options open.' },
  { eco: 'C22', family: '1.e4', name: 'Center Game', moves: ['e4', 'e5', 'd4', 'exd4', 'Qxd4', 'Nc6'], description: 'Immediate central liquidation often followed by Qe3 and O-O-O.' },
  { eco: 'B10', family: '1.e4', name: 'Caro-Kann Defense', moves: ['e4', 'c6'], description: 'Rock-solid structure preparing ...d5 with an active light-squared bishop.' },
  { eco: 'B12', family: '1.e4', name: 'Caro-Kann: Advance Variation', moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5'], description: 'Grabs space on the kingside; Black develops the light bishop outside the chain.' },
  { eco: 'B12', family: '1.e4', name: 'Caro-Kann: Advance Tal Variation', moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'h4', 'h5'], description: 'Aggressive space-grabbing lunge straight at Black’s bishop on f5.' },
  { eco: 'B18', family: '1.e4', name: 'Caro-Kann: Classical Variation', moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5'], description: 'Timeless main line trading into a rock-solid, endgame-friendly structure.' },
  { eco: 'B15', family: '1.e4', name: 'Caro-Kann: Tartakower Variation', moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Nxf6+', 'exf6'], description: 'Accepts doubled f-pawns for rapid piece activity and open lines.' },
  { eco: 'B13', family: '1.e4', name: 'Caro-Kann: Panov Attack', moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4'], description: 'Transforms the Caro-Kann into a sharp Isolated Queen’s Pawn battle.' },
  { eco: 'B12', family: '1.e4', name: 'Caro-Kann: Fantasy Variation', moves: ['e4', 'c6', 'd4', 'd5', 'f3'], description: 'Ambitious center reinforcement aiming for a massive pawn center.' },
  { eco: 'B11', family: '1.e4', name: 'Caro-Kann: Two Knights Attack', moves: ['e4', 'c6', 'Nc3', 'd5', 'Nf3', 'Bg4'], description: 'Modern favorite sidestepping main-line pawn structures.' },
  { eco: 'C00', family: '1.e4', name: 'French Defense', moves: ['e4', 'e6'], description: 'Counterattacking center structure built around ...d5 and ...c5.' },
  { eco: 'C02', family: '1.e4', name: 'French: Advance Variation', moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3'], description: 'Locked center creating classic battles over the d4 base.' },
  { eco: 'C15', family: '1.e4', name: 'French: Winawer Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5'], description: 'Razor-sharp pin creating unbalanced, double-edged middlegames.' },
  { eco: 'C11', family: '1.e4', name: 'French: Classical Steinitz', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7'], description: 'White claims a big pawn wedge; Black undermines it with ...c5 and ...f6.' },
  { eco: 'C12', family: '1.e4', name: 'French: McCutcheon Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'Bg5', 'Bb4'], description: 'Counter-pins immediately for wild tactical play.' },
  { eco: 'C03', family: '1.e4', name: 'French: Tarrasch Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nd2'], description: 'Avoids the Winawer pin while keeping c3 available to support d4.' },
  { eco: 'C10', family: '1.e4', name: 'French: Rubinstein Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4'], description: 'Solid simplifying choice aiming for clean development.' },
  { eco: 'B01', family: '1.e4', name: 'Scandinavian: Main Line Qa5', moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5'], description: 'Immediate central challenge with a sturdy ...c6 / ...Bf5 setup.' },
  { eco: 'B01', family: '1.e4', name: 'Scandinavian: Modern 2...Nf6', moves: ['e4', 'd5', 'exd5', 'Nf6', 'd4', 'Nxd5'], description: 'Recaptures with the knight to keep the queen safe.' },
  { eco: 'B07', family: '1.e4', name: 'Pirc Defense: Classical', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'Nf3', 'Bg7'], description: 'Dynamic hypermodern setup aimed at kingside fianchetto pressure.' },
  { eco: 'B09', family: '1.e4', name: 'Pirc: Austrian Attack', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'f4', 'Bg7', 'Nf3'], description: 'White’s sharpest 3-pawn center assault against the Pirc.' },
  { eco: 'B06', family: '1.e4', name: 'Modern Defense', moves: ['e4', 'g6', 'd4', 'Bg7', 'Nc3', 'd6'], description: 'Hypermodern fianchetto inviting White to overextend the center.' },
  { eco: 'B03', family: '1.e4', name: 'Alekhine’s Defense: Four Pawns', moves: ['e4', 'Nf6', 'e5', 'Nd5', 'd4', 'd6', 'c4', 'Nb6', 'f4'], description: 'Provokes a massive pawn center in order to blow it up from afar.' },

  // ---- GAMBITS & SHARP ATTACKS (18 lines) ----
  { eco: 'C51', family: 'Gambits', name: 'Italian: Evans Gambit', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3'], description: 'Kasparov & Morphy favorite trading the b-pawn for explosive tempo and center control.' },
  { eco: 'C57', family: 'Gambits', name: 'Italian: Fried Liver Attack', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7'], description: 'Classic knight sacrifice dragging Black’s king out into the open center.' },
  { eco: 'C57', family: 'Gambits', name: 'Traxler Counterattack', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'Bc5'], description: 'Wild counter-sacrifice ignoring f7 to strike at f2.' },
  { eco: 'C55', family: 'Gambits', name: 'Max Lange Attack', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd4', 'exd4', 'O-O', 'Bc5', 'e5'], description: 'Romantic-era central breakthrough with rapid piece attacks.' },
  { eco: 'C89', family: 'Gambits', name: 'Ruy Lopez: Marshall Attack', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd5'], description: 'One of chess’s soundest gambits — Black sacrifices a pawn for relentless kingside pressure.' },
  { eco: 'C63', family: 'Gambits', name: 'Ruy Lopez: Schliemann (Jaenisch)', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'f5'], description: 'Aggressive flank counter-strike straight out of move 3.' },
  { eco: 'C44', family: 'Gambits', name: 'Scotch Gambit', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4'], description: 'Skips Nxd4 to accelerate development and target f7.' },
  { eco: 'C42', family: 'Gambits', name: 'Stafford Gambit', moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6'], description: 'Tricky blitz weapon loaded with fast mating patterns on the kingside.' },
  { eco: 'C29', family: 'Gambits', name: 'Vienna Gambit', moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4'], description: 'Sound aggressive cousin of the King’s Gambit.' },
  { eco: 'C33', family: 'Gambits', name: 'King’s Gambit Accepted', moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3'], description: 'The ultimate romantic gambit fighting for the f-file and central dominance.' },
  { eco: 'C31', family: 'Gambits', name: 'King’s Gambit: Falkbeer Countergambit', moves: ['e4', 'e5', 'f4', 'd5', 'exd5', 'e4'], description: 'Black meets aggression with aggression in the center.' },
  { eco: 'C21', family: 'Gambits', name: 'Danish Gambit', moves: ['e4', 'e5', 'd4', 'exd4', 'c3', 'dxc3', 'Bc4'], description: 'Sacrifices two pawns for two laser-beam bishops aimed at the Black king.' },
  { eco: 'B21', family: 'Gambits', name: 'Sicilian Smith-Morra Gambit', moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3'], description: 'Trades a pawn for open d/c files and lightning-fast piece development.' },
  { eco: 'B23', family: 'Gambits', name: 'Sicilian Grand Prix Attack', moves: ['e4', 'c5', 'Nc3', 'Nc6', 'f4', 'g6', 'Nf3', 'Bg7', 'Bb5'], description: 'Direct kingside attacking plan with Qe1-h4 and f5.' },
  { eco: 'C47', family: 'Gambits', name: 'Halloween Gambit', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nxe5', 'Nxe5', 'd4'], description: 'Shocking knight sacrifice rolling Black’s knights back with a pawn steamroller.' },
  { eco: 'C02', family: 'Gambits', name: 'French: Milner-Barry Gambit', moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'Bd3', 'cxd4', 'cxd4', 'Bd7', 'O-O'], description: 'Offers the d4 pawn for a roaring lead in development.' },
  { eco: 'D08', family: 'Gambits', name: 'Albin Countergambit', moves: ['d4', 'd5', 'c4', 'e5', 'dxe5', 'd4'], description: 'Plants a thorny wedge pawn on d4 to cramp White’s queenside.' },
  { eco: 'A57', family: 'Gambits', name: 'Benko (Volga) Gambit', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6'], description: 'Long-term positional pawn sacrifice for permanent a- and b-file pressure.' },
  { eco: 'A52', family: 'Gambits', name: 'Budapest Gambit', moves: ['d4', 'Nf6', 'c4', 'e5', 'dxe5', 'Ng4'], description: 'Immediate tactical counterstrike against 1.d4.' },
  { eco: 'A40', family: 'Gambits', name: 'Englund Gambit', moves: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7'], description: 'Offbeat blitz surprise packed with early tactical tricks.' },

  // ---- 1.d4 CLOSED & INDIAN DEFENSES (24 lines) ----
  { eco: 'D00', family: '1.d4', name: 'Queen’s Pawn Game', moves: ['d4', 'd5'], description: 'Direct central claim leading to positional and tactical battles.' },
  { eco: 'D02', family: '1.d4', name: 'London System', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'e6', 'e3'], description: 'Reliable, solid pyramid system easy to learn and hard to crack.' },
  { eco: 'D00', family: '1.d4', name: 'Jobava London', moves: ['d4', 'd5', 'Nc3', 'Nf6', 'Bf4'], description: 'Dynamic hybrid aiming for Nb5, f3, and a fast kingside attack.' },
  { eco: 'D05', family: '1.d4', name: 'Colle-Zukertort System', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'e3', 'e6', 'Bd3', 'c5', 'b3'], description: 'Quiet setup unleashing a deadly Bb2 + Ne5 kingside attack.' },
  { eco: 'D06', family: '1.d4', name: 'Queen’s Gambit', moves: ['d4', 'd5', 'c4'], description: 'Classic offer of the c-pawn to fight for full central dominance.' },
  { eco: 'D30', family: '1.d4', name: 'Queen’s Gambit Declined', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'], description: 'Timeless solid defense reinforcing the d5 anchor.' },
  { eco: 'D35', family: '1.d4', name: 'QGD: Exchange Variation', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5'], description: 'Creates the classic Carlsbad structure for a minority attack or central e4 push.' },
  { eco: 'D38', family: '1.d4', name: 'QGD: Ragozin Defense', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Bb4'], description: 'Active modern QGD pinning the c3-knight immediately.' },
  { eco: 'D52', family: '1.d4', name: 'QGD: Cambridge Springs', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Nbd7', 'e3', 'c6', 'Nf3', 'Qa5'], description: 'Clever tactical counter-pin on a5 targeting c3 and g5.' },
  { eco: 'D32', family: '1.d4', name: 'QGD: Tarrasch Defense', moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'c5'], description: 'Accepts an isolated d-pawn for free-flowing piece activity.' },
  { eco: 'D20', family: '1.d4', name: 'Queen’s Gambit Accepted', moves: ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6'], description: 'Captures the gambit pawn to win rapid piece development and ...c5.' },
  { eco: 'D15', family: '1.d4', name: 'Slav Defense: Main Line', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4'], description: 'Reinforces d5 while keeping the light-squared bishop free.' },
  { eco: 'D45', family: '1.d4', name: 'Semi-Slav: Meran Variation', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'e3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5'], description: 'Dynamic queenside expansion with ...b5 and ...Bb7.' },
  { eco: 'D44', family: '1.d4', name: 'Semi-Slav: Botvinnik System', moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'Bg5', 'dxc4', 'e4', 'b5'], description: 'One of the sharpest tactical battlegrounds in all of 1.d4 chess.' },
  { eco: 'E04', family: '1.d4', name: 'Catalan Opening: Open', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'dxc4'], description: 'Combines Queen’s Gambit with a razor-sharp g2-bishop slicing the queenside.' },
  { eco: 'E06', family: '1.d4', name: 'Catalan Opening: Closed', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2', 'Be7', 'Nf3', 'O-O'], description: 'Long-term strategic pressure on Black’s dark squares and c-file.' },
  { eco: 'E60', family: '1.d4', name: 'King’s Indian Defense', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'], description: 'Explosive counterattacking defense aiming for ...e5 or ...c5.' },
  { eco: 'E97', family: '1.d4', name: 'King’s Indian: Mar del Plata', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6'], description: 'Classic opposite-wing race: White pushes c5 while Black storms ...f5-f4-g5.' },
  { eco: 'E80', family: '1.d4', name: 'King’s Indian: Sämisch Attack', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3'], description: 'Ironclad e4 defense preparing Be3, Qd2, and a kingside g4-h4 assault.' },
  { eco: 'E76', family: '1.d4', name: 'King’s Indian: Four Pawns Attack', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f4'], description: 'Maximum space claim challenging Black to strike back immediately.' },
  { eco: 'E20', family: '1.d4', name: 'Nimzo-Indian Defense', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'], description: 'Strategically rich pin fighting directly for the e4 square.' },
  { eco: 'E41', family: '1.d4', name: 'Nimzo-Indian: Rubinstein', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3'], description: 'Solid classical response aiming for Bd3, Ne2, and a central e4 break.' },
  { eco: 'E32', family: '1.d4', name: 'Nimzo-Indian: Classical 4.Qc2', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Qc2'], description: 'Prevents doubled c-pawns while fighting for the bishop pair.' },
  { eco: 'E15', family: '1.d4', name: 'Queen’s Indian Defense', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6', 'g3', 'Bb7'], description: 'Fianchetto battle for control of the e4 square.' },
  { eco: 'D85', family: '1.d4', name: 'Grünfeld Defense: Exchange', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3'], description: 'Dynamic hypermodern challenge hitting White’s center head-on.' },
  { eco: 'D97', family: '1.d4', name: 'Grünfeld Defense: Russian System', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'Nf3', 'Bg7', 'Qb3'], description: 'Immediate pressure on d5 and b7 keeping the center intact.' },
  { eco: 'A70', family: '1.d4', name: 'Modern Benoni: Classical', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'e4', 'g6'], description: 'Asymmetrical queenside majority vs. White’s central e5 break.' },
  { eco: 'A87', family: '1.d4', name: 'Dutch Defense: Leningrad', moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'g6', 'Nf3', 'Bg7'], description: 'Combines the Dutch ...f5 with King’s Indian-style ...g6 and ...e5.' },
  { eco: 'A90', family: '1.d4', name: 'Dutch Defense: Stonewall', moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'e6', 'Nf3', 'd5', 'O-O', 'Bd6', 'c4', 'c6'], description: 'Fortress pawn wall clamping down on e4 with a kingside attack.' },
  { eco: 'A45', family: '1.d4', name: 'Trompowsky Attack', moves: ['d4', 'Nf6', 'Bg5'], description: 'Immediate surprise weapon threatening to shatter Black’s kingside pawns.' },

  // ---- FLANK & HYPERMODERN OPENINGS (10 lines) ----
  { eco: 'A10', family: 'Flank', name: 'English Opening', moves: ['c4'], description: 'Flexible flank opening often transposing into d4 or reversed Sicilian.' },
  { eco: 'A20', family: 'Flank', name: 'English: Reversed Sicilian', moves: ['c4', 'e5', 'Nc3', 'Nf6', 'g3'], description: 'Plays a Sicilian Dragon/Closed setup with an extra tempo.' },
  { eco: 'A30', family: 'Flank', name: 'English: Symmetrical', moves: ['c4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6'], description: 'Rich maneuvering struggle for the d4 and d5 squares.' },
  { eco: 'A28', family: 'Flank', name: 'English: Four Knights', moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6'], description: 'Clean classical development with flexible central breaks.' },
  { eco: 'A04', family: 'Flank', name: 'Réti Opening', moves: ['Nf3', 'd5', 'c4'], description: 'Hypermodern start controlling the center with pieces before pawns.' },
  { eco: 'A07', family: 'Flank', name: 'King’s Indian Attack', moves: ['Nf3', 'd5', 'g3', 'Nf6', 'Bg2'], description: 'Universal attacking system for White against almost any Black setup.' },
  { eco: 'A02', family: 'Flank', name: 'Bird’s Opening', moves: ['f4', 'd5', 'Nf3', 'Nf6', 'e3'], description: 'Offbeat flank move immediately contesting the e5 square.' },
  { eco: 'A01', family: 'Flank', name: 'Nimzo-Larsen Attack', moves: ['b3', 'e5', 'Bb2', 'Nc6'], description: 'Hypermodern queenside fianchetto pressuring the long a1-h8 diagonal.' },
  { eco: 'A00', family: 'Flank', name: 'Polish (Orangutan) Opening', moves: ['b4', 'e5', 'Bb2'], description: 'Unusual wing lunge grabbing queenside space right on move 1.' },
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
