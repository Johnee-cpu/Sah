export type TierId = 'free' | 'plus' | 'pro';

export interface TierConfig {
  id: TierId;
  name: string;
  tagline: string;
  priceLabel: string;
  features: {
    unlimitedPlay: boolean;
    unlimitedRatedPuzzles: boolean;
    unlimitedStormStreak: boolean;
    basicLocalAnalysis: boolean;
    noAds: boolean;
    allBots: boolean;
    extraThemes: boolean;
    unlimitedPuzzleRush: boolean;
    puzzleRushPerDay: number | null; // null = unlimited
    unlimitedPuzzleBattle: boolean;
    puzzleBattlePerDay: number | null;
    unlimitedGameReview: boolean;
    gameReviewsPerDay: number | null;
    coachExplanations: boolean;
    deepInsights: boolean;
    unlimitedClubs: boolean;
    maxClubsOwned: number | null;
    classroomHosting: boolean;
  };
}

/**
 * Central configurable feature-flag table for Sah's 3 tiers.
 * Core play, rated puzzles, Puzzle Storm/Streak, and basic local engine analysis
 * stay 100% free on every tier (Lichess philosophy).
 * Set PAYWALL_ENABLED = false to unlock everything globally.
 */
export const PAYWALL_ENABLED = true;

export const TIER_CONFIGS: Record<TierId, TierConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: 'Play, solve, and analyze with no forced paywall on core chess.',
    priceLabel: '$0',
    features: {
      unlimitedPlay: true,
      unlimitedRatedPuzzles: true,
      unlimitedStormStreak: true,
      basicLocalAnalysis: true,
      noAds: false,
      allBots: false,
      extraThemes: false,
      unlimitedPuzzleRush: false,
      puzzleRushPerDay: 3,
      unlimitedPuzzleBattle: false,
      puzzleBattlePerDay: 3,
      unlimitedGameReview: false,
      gameReviewsPerDay: 2,
      coachExplanations: false,
      deepInsights: false,
      unlimitedClubs: false,
      maxClubsOwned: 1,
      classroomHosting: false,
    },
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    tagline: 'All bot personalities, unlimited Rush & Battle, extra themes, ad-free.',
    priceLabel: '$4 / mo',
    features: {
      unlimitedPlay: true,
      unlimitedRatedPuzzles: true,
      unlimitedStormStreak: true,
      basicLocalAnalysis: true,
      noAds: true,
      allBots: true,
      extraThemes: true,
      unlimitedPuzzleRush: true,
      puzzleRushPerDay: null,
      unlimitedPuzzleBattle: true,
      puzzleBattlePerDay: null,
      unlimitedGameReview: false,
      gameReviewsPerDay: 10,
      coachExplanations: false,
      deepInsights: false,
      unlimitedClubs: false,
      maxClubsOwned: 5,
      classroomHosting: false,
    },
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'Unlimited Game Review, plain-English Coach notes, deep Insights & unlimited Clubs.',
    priceLabel: '$8 / mo',
    features: {
      unlimitedPlay: true,
      unlimitedRatedPuzzles: true,
      unlimitedStormStreak: true,
      basicLocalAnalysis: true,
      noAds: true,
      allBots: true,
      extraThemes: true,
      unlimitedPuzzleRush: true,
      puzzleRushPerDay: null,
      unlimitedPuzzleBattle: true,
      puzzleBattlePerDay: null,
      unlimitedGameReview: true,
      gameReviewsPerDay: null,
      coachExplanations: true,
      deepInsights: true,
      unlimitedClubs: true,
      maxClubsOwned: null,
      classroomHosting: true,
    },
  },
};

export function hasFeature<K extends keyof TierConfig['features']>(
  tier: TierId,
  feature: K
): TierConfig['features'][K] {
  if (!PAYWALL_ENABLED) {
    const val = TIER_CONFIGS.pro.features[feature];
    return val;
  }
  return TIER_CONFIGS[tier].features[feature];
}
