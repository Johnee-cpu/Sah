/**
 * Glicko-2 rating system implementation (Mark Glickman, 2012).
 * Used by Sah for Bullet, Blitz, Rapid, Classical, Daily, and Puzzle ratings.
 */

export interface GlickoPlayer {
  rating: number;
  rd: number;
  volatility: number;
}

const SCALE = 173.7178;
const TAU = 0.5;
const EPSILON = 0.000001;

function g(phi: number): number {
  return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
}

function E(mu: number, muJ: number, phiJ: number): number {
  return 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));
}

export function defaultGlicko(rating = 1500): GlickoPlayer {
  return { rating, rd: 350, volatility: 0.06 };
}

export function updateGlicko2(
  player: GlickoPlayer,
  opponent: GlickoPlayer,
  score: 1 | 0.5 | 0
): GlickoPlayer {
  const mu = (player.rating - 1500) / SCALE;
  const phi = player.rd / SCALE;
  const sigma = player.volatility;

  const muJ = (opponent.rating - 1500) / SCALE;
  const phiJ = opponent.rd / SCALE;

  const gPhiJ = g(phiJ);
  const eVal = E(mu, muJ, phiJ);

  const v = 1 / (gPhiJ * gPhiJ * eVal * (1 - eVal));
  const delta = v * gPhiJ * (score - eVal);

  // Step 5: Compute new volatility via Illinois algorithm
  const a = Math.log(sigma * sigma);
  const f = (x: number): number => {
    const ex = Math.exp(x);
    const phi2 = phi * phi;
    const denom = 2 * (phi2 + v + ex) * (phi2 + v + ex);
    return (ex * (delta * delta - phi2 - v - ex)) / denom - (x - a) / (TAU * TAU);
  };

  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0 && k < 50) k++;
    B = a - k * TAU;
  }

  let fA = f(A);
  let fB = f(B);
  let iter = 0;
  while (Math.abs(B - A) > EPSILON && iter < 60) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA = fA / 2;
    }
    B = C;
    fB = fC;
    iter++;
  }

  const newSigma = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + newSigma * newSigma);
  const newPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const newMu = mu + newPhi * newPhi * gPhiJ * (score - eVal);

  return {
    rating: Math.max(100, Math.min(3500, Math.round(SCALE * newMu + 1500))),
    rd: Math.max(45, Math.min(350, Math.round(SCALE * newPhi))),
    volatility: Number(newSigma.toFixed(6)),
  };
}

/**
 * Simple expected score for display or puzzle rating updates.
 */
export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}
