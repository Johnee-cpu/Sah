import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  BUNDLED_LESSONS,
  BUNDLED_OPENINGS,
  BUNDLED_PUZZLES,
  TIER_CONFIGS,
  defaultGlicko,
  detectOpening,
  generateChess960Fen,
  hasFeature,
  updateGlicko2,
} from '@sah/shared';

test('Glicko-2 increases winner rating and decreases loser rating', () => {
  const a = defaultGlicko(1500);
  const b = defaultGlicko(1500);
  const aWin = updateGlicko2(a, b, 1);
  const bLoss = updateGlicko2(b, a, 0);
  assert.ok(aWin.rating > 1500);
  assert.ok(bLoss.rating < 1500);
  assert.ok(aWin.rd < a.rd);
});

test('Chess960 generates valid back-rank positions with opposite-colored bishops and K between R', () => {
  for (const seed of [0, 17, 518, 959]) {
    const fen = generateChess960Fen(seed);
    const rank = fen.split(' ')[0].split('/')[0];
    assert.equal(rank.length, 8);
    const r1 = rank.indexOf('r');
    const k = rank.indexOf('k');
    const r2 = rank.lastIndexOf('r');
    assert.ok(r1 < k && k < r2, `King must sit between rooks for seed ${seed}: ${rank}`);
    const b1 = rank.indexOf('b');
    const b2 = rank.lastIndexOf('b');
    assert.notEqual(b1 % 2, b2 % 2, `Bishops must be opposite colors for seed ${seed}: ${rank}`);
  }
});

test('All bundled puzzles have valid FENs and legal UCI move sequences', () => {
  for (const pz of BUNDLED_PUZZLES) {
    const chess = new Chess(pz.fen);
    for (const uci of pz.moves) {
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const promotion = uci.length > 4 ? uci[4] : undefined;
      const move = chess.move({ from, to, promotion });
      assert.ok(move, `Illegal move ${uci} in puzzle ${pz.id} (${pz.title})`);
    }
  }
});

test('All bundled lesson expected moves are legal', () => {
  for (const course of BUNDLED_LESSONS) {
    for (const step of course.steps) {
      const chess = new Chess(step.fen);
      if (step.expectedUci) {
        const move = chess.move({
          from: step.expectedUci.slice(0, 2),
          to: step.expectedUci.slice(2, 4),
          promotion: step.expectedUci[4] || undefined,
        });
        assert.ok(move, `Illegal lesson move ${step.expectedUci} in ${course.id}`);
      }
    }
  }
});

test('All bundled openings (100+ lines) replay legally from move 1', () => {
  assert.ok(BUNDLED_OPENINGS.length >= 100, `Expected >= 100 openings, got ${BUNDLED_OPENINGS.length}`);
  for (const op of BUNDLED_OPENINGS) {
    const chess = new Chess();
    for (const san of op.moves) {
      const m = chess.move(san);
      assert.ok(m, `Illegal SAN move "${san}" in opening ${op.eco} ${op.name}`);
    }
  }
});

test('Tier config keeps core free and gates Pro features', () => {
  assert.equal(hasFeature('free', 'unlimitedPlay'), true);
  assert.equal(hasFeature('free', 'unlimitedRatedPuzzles'), true);
  assert.equal(hasFeature('free', 'basicLocalAnalysis'), true);
  assert.equal(hasFeature('free', 'coachExplanations'), false);
  assert.equal(hasFeature('plus', 'allBots'), true);
  assert.equal(hasFeature('pro', 'coachExplanations'), true);
  assert.equal(TIER_CONFIGS.pro.features.unlimitedGameReview, true);
});

test('Opening detector identifies Italian Game and Sicilian Dragon Yugoslav Attack', () => {
  const op = detectOpening(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
  assert.equal(op?.eco, 'C50');
  const yug = detectOpening(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6']);
  assert.equal(yug?.eco, 'B76');
});
