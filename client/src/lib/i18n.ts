import type { LanguageCode } from '@sah/shared';

export interface LanguagePack {
  code: LanguageCode;
  locale: string;
  nativeName: string;
  flag: string;
  nav: {
    play: string;
    puzzles: string;
    learn: string;
    analyze: string;
    watch: string;
    community: string;
    settings: string;
  };
  common: {
    signInGoogle: string;
    signIn: string;
    signOut: string;
    activeTier: string;
    exitZen: string;
    back: string;
    start: string;
    white: string;
    black: string;
    undo: string;
    flip: string;
    resign: string;
    draw: string;
    newGame: string;
    hint: string;
    freeAllTiers: string;
    sf19Ready: string;
    sf19Offline: string;
    close: string;
    cancel: string;
    retry: string;
    next: string;
    pause: string;
    reset: string;
    send: string;
    add: string;
    joined: string;
    join: string;
    all: string;
    on: string;
    off: string;
    live: string;
    score: string;
    rating: string;
    games: string;
    moves: string;
    best: string;
    you: string;
  };
  auth: {
    title: string;
    subtitle: string;
    openingGoogle: string;
    waitingBrowser: string;
    popupBlocked: string;
    signInFailed: string;
    openInBrowser: string;
    offlineNote: string;
    handoffTitle: string;
    handoffDesc: string;
    handoffDoneTitle: string;
    handoffDoneDesc: string;
    returnToApp: string;
  };
  splash: {
    offlineBadge: string;
    skip: string;
    tagline: string;
    features: string;
    crafting: string;
    warming: string;
    ready: string;
  };
  play: {
    title: string;
    subtitle: string;
    quickPair: string;
    playBots: string;
    playBotsDesc: string;
    playOtb: string;
    playOtbDesc: string;
    otbClock: string;
    otbClockDesc: string;
    tournaments: string;
    tournamentsDesc: string;
    chooseComputer: string;
    startBotGame: string;
    personalities: string;
    stockfishLevels: string;
    playAs: string;
    blunderAlert: string;
    challengeTitle: string;
    createLink: string;
    newLink: string;
    join: string;
    typeMovePlaceholder: string;
    playMoveBtn: string;
    voiceListening: string;
    voiceStart: string;
    voicePaused: string;
    voiceOffHint: string;
    voiceUnavailable: string;
    voicePermDenied: string;
    voiceNoMic: string;
    voiceNetworkError: string;
    voiceDeactivated: string;
    voiceCouldNotParse: string;
    voicePlayed: string;
    readBoard: string;
    repeatMove: string;
    cancelSearch: string;
    searchingOpponent: string;
    openSecondTab: string;
    handicap: string;
    copied: string;
    shareCode: string;
    enterCode: string;
    waitingFriend: string;
    createInviteDesc: string;
    gameReview: string;
    gameChat: string;
    sayGoodLuck: string;
    typeMessage: string;
    movesAppearHere: string;
    rotateTop: string;
    acceptDraw: string;
    playInPersonStatus: string;
    thinking: string;
    toMove: string;
    premovesLabel: string;
    dismiss: string;
    blunderBestWas: string;
    blunderDropped: string;
    stockfishOffline: string;
    clockMin: string;
    clockInc: string;
    clockDelay: string;
    tournamentsTitle: string;
    tournamentsSubtitle: string;
    players: string;
    pts: string;
  };
  puzzles: {
    title: string;
    subtitle: string;
    rated: string;
    daily: string;
    storm: string;
    streak: string;
    rush3: string;
    survival: string;
    battle: string;
    tacticalPuzzle: string;
    yourPuzzle: string;
    solved: string;
    notBestMove: string;
    nextPuzzle: string;
    analyze: string;
    filterByTheme: string;
    rushLimitsTitle: string;
    rushLimitsDesc: string;
    switchTier: string;
    opp: string;
  };
  learn: {
    title: string;
    subtitle: string;
    lessons: string;
    openingTrainer: string;
    studies: string;
    explorer: string;
    coords: string;
    endgames: string;
    searchOpeningsPlaceholder: string;
    trainOpening: string;
    trainAs: string;
    restartMove1: string;
    randomOpening: string;
    openingLibrary: string;
    fromMove1: string;
    ply: string;
    streak: string;
    drillAgain: string;
    nextOpening: string;
  };
  analyze: {
    title: string;
    subtitle: string;
    loadingSf: string;
    localFallback: string;
    depthFast: string;
    depthStrong: string;
    depthDeep: string;
    engine: string;
    importPgnFen: string;
    runGameReview: string;
    reviewing: string;
    loadPgn: string;
    loadFen: string;
    boardEditor: string;
    resetStart: string;
    startPos: string;
    prevMove: string;
    nextMove: string;
    endPos: string;
    replay: string;
    coachExplanations: string;
    tryProDemo: string;
    topEngineLines: string;
    calculatingLines: string;
    gameReview: string;
    retryMistakes: string;
    whiteAccuracy: string;
    blackAccuracy: string;
    estElo: string;
    opening: string;
    middlegame: string;
    endgame: string;
    movesEmpty: string;
    recentGames: string;
    startPosSummary: string;
    pgnError: string;
    fenError: string;
    recordingReplay: string;
    replayUnavailable: string;
    replayDownloaded: string;
  };
  watch: {
    title: string;
    subtitle: string;
    refresh: string;
    activeSahGames: string;
    noLiveGames: string;
    openInAnalyze: string;
    tournamentBroadcasts: string;
    followBroadcast: string;
  };
  community: {
    title: string;
    subtitle: string;
    leaderboards: string;
    friends: string;
    clubsVote: string;
    insights: string;
    yourFriends: string;
    addPlayersHint: string;
    signInFriendsHint: string;
    suggestedPlayers: string;
    newClubPlaceholder: string;
    createClub: string;
    clubCreated: string;
    members: string;
    activeVoteChess: string;
    personalInsights: string;
    signInInsightsHint: string;
    winRate: string;
    wdl: string;
    puzzlesSolved: string;
  };
  settings: {
    title: string;
    subtitle: string;
    themeBoardTitle: string;
    appTheme: string;
    darkObsidian: string;
    amoledBlack: string;
    lightClassic: string;
    highContrast: string;
    boardPalette: string;
    pieceSet: string;
    languageTitle: string;
    languageDesc: string;
    accessibilityTitle: string;
    accessibilityDesc: string;
    voiceControl: string;
    voiceControlDesc: string;
    voiceUnsupportedNote: string;
    spokenMoves: string;
    spokenMovesDesc: string;
    speechRate: string;
    speechSlow: string;
    speechNormal: string;
    speechFast: string;
    moveSpeechPause: string;
    moveSpeechPauseDesc: string;
    pauseShort: string;
    pauseMedium: string;
    pauseLong: string;
    keyboardNav: string;
    replaySplash: string;
    gameplayControls: string;
    soundEffects: string;
    moveInput: string;
    dragAndTap: string;
    dragOnly: string;
    tapOnly: string;
    moveOnRelease: string;
    enablePremoves: string;
    showCoordinates: string;
    highlightLegal: string;
    zenFocusMode: string;
    liveBoardPreview: string;
    rightClickArrows: string;
    stockfishOfflineTitle: string;
    stockfishOfflineDesc: string;
    engineReadyCached: string;
    loadingWasm: string;
    preloadStockfish: string;
    demoTierTitle: string;
    demoTierDesc: string;
    activeTierBadge: string;
    switchTo: string;
    palettes: Record<'emerald' | 'walnut' | 'high-contrast' | 'slate' | 'ice' | 'mahogany', string>;
    pieces: Record<'staunton' | 'merida' | 'modern' | 'classic' | 'minimal', string>;
  };
  speech: {
    yourTurn: string;
    whiteToMove: string;
    blackToMove: string;
    check: string;
    checkmate: string;
    draw: string;
    captures: string;
    movesTo: string;
    castlesKing: string;
    castlesQueen: string;
    blunderWarning: string;
    voiceOnAnnounce: string;
    voiceOffAnnounce: string;
    noMovesYet: string;
    pieces: Record<'p' | 'n' | 'b' | 'r' | 'q' | 'k', string>;
  };
}

export const LANGUAGE_PACKS: Record<LanguageCode, LanguagePack> = {
  en: {
    code: 'en', locale: 'en-US', nativeName: 'English', flag: '🇬🇧',
    nav: { play: 'Play', puzzles: 'Puzzles', learn: 'Learn', analyze: 'Analyze', watch: 'Watch', community: 'Community', settings: 'Settings' },
    common: { signInGoogle: 'Sign in with Google', signIn: 'Sign In', signOut: 'Sign Out', activeTier: 'Active tier', exitZen: 'Exit Zen', back: 'Back', start: 'Start', white: 'White', black: 'Black', undo: 'Takeback', flip: 'Flip', resign: 'Resign', draw: 'Draw', newGame: 'New Game', hint: 'Hint', freeAllTiers: 'FREE in All Tiers', sf19Ready: 'SF19 Offline Ready', sf19Offline: 'Offline Engine', close: 'Close', cancel: 'Cancel', retry: 'Retry', next: 'Next', pause: 'Pause', reset: 'Reset', send: 'Send', add: 'Add', joined: 'Joined', join: 'Join', all: 'All', on: 'ON', off: 'OFF', live: 'Live', score: 'Score', rating: 'Rating', games: 'Games', moves: 'Moves', best: 'Best', you: 'You' },
    auth: { title: 'Sign in to Sah', subtitle: 'Save your games, track ratings, create studies, join clubs & tournaments, and sync across devices.', openingGoogle: 'Opening Google Sign-In…', waitingBrowser: 'Complete Google Sign-In in your browser — Sah will sign you in automatically and return here.', popupBlocked: 'Sign-in popup could not complete inside this frame. Open in a full browser window to sign in.', signInFailed: 'Sign-in failed', openInBrowser: 'Open in Browser to Sign In', offlineNote: 'You can play offline against bots, solve puzzles, and analyze games without signing in.', handoffTitle: 'Sign in to Sah App', handoffDesc: 'Confirm your Google account below. You will be returned straight to the Sah app once signed in.', handoffDoneTitle: 'Signed in!', handoffDoneDesc: 'Your Sah app is now signed in. You can close this browser tab and return to Sah.', returnToApp: 'Return to Sah App' },
    splash: { offlineBadge: 'OFFLINE STOCKFISH 19', skip: 'Skip →', tagline: 'Master Every Move', features: '120+ openings from move 1 · Staunton & Merida · 9-language Voice Control · Offline Stockfish 19', crafting: 'Crafting board & pieces…', warming: 'Warming Stockfish 19 WASM…', ready: 'Ready to play' },
    play: {
      title: 'Play Chess', subtitle: 'Instant matchmaking, offline Stockfish 19 & Maia bots, Chess960, Odds, Pass & Play, and OTB clock.',
      quickPair: 'Quick Pair Online', playBots: 'Play Bots / Maia', playBotsDesc: '12 offline Stockfish 19 levels + human-like Maia & personalities.',
      playOtb: 'Play in Person', playOtbDesc: 'Offline Pass & Play on one screen with flip or rotate-top pieces.',
      otbClock: 'OTB Chess Clock', otbClockDesc: 'Full-screen digital timer with increment & delay modes.',
      tournaments: 'Tournaments', tournamentsDesc: 'Hourly Blitz Arenas & fixed-round Swiss events.',
      chooseComputer: 'Choose Computer Opponent', startBotGame: 'Start Bot Game', personalities: 'Personalities & Maia', stockfishLevels: 'Stockfish Levels (1–12)', playAs: 'Play as:', blunderAlert: 'Blunder Alert',
      challengeTitle: 'Challenge a Friend by Link', createLink: 'Create Link', newLink: 'New Link', join: 'Join',
      typeMovePlaceholder: 'Type move (e.g. e2 e4 or Nf3)…', playMoveBtn: 'Play Move',
      voiceListening: 'Voice ON (Listening…)', voiceStart: 'Voice Move', voicePaused: 'Voice ON (Speaking…)',
      voiceOffHint: 'Tap button or say "voice off" to deactivate.',
      voiceUnavailable: 'Voice recognition is unavailable here — use the accessible move input box.',
      voicePermDenied: 'Microphone permission denied. Enable microphone access and try again.',
      voiceNoMic: 'No microphone detected on this device.',
      voiceNetworkError: 'Speech recognition service unavailable right now. Check connection or type move.',
      voiceDeactivated: 'Voice control turned off.', voiceCouldNotParse: 'Could not parse move', voicePlayed: 'Played',
      readBoard: 'Read Board', repeatMove: 'Repeat Move',
      cancelSearch: 'Cancel search', searchingOpponent: 'Searching for opponent…', openSecondTab: 'Open a 2nd tab to match instantly!',
      handicap: 'Handicap:', copied: 'Copied!', shareCode: 'Share', enterCode: 'Enter code…',
      waitingFriend: 'Waiting for your friend to join… you can switch apps and the game will start when you return.',
      createInviteDesc: 'Create a private invite code or join an existing match.',
      gameReview: 'Game Review', gameChat: 'Game Chat', sayGoodLuck: 'Say good luck!', typeMessage: 'Type a message…',
      movesAppearHere: 'Moves will appear here.', rotateTop: 'Rotate Top', acceptDraw: 'Accept Draw',
      playInPersonStatus: 'Play in Person (Pass & Play)', thinking: 'SF19 thinking…', toMove: 'to move',
      premovesLabel: 'premove(s)', dismiss: 'Dismiss', blunderBestWas: 'Best was', blunderDropped: 'dropped',
      stockfishOffline: 'Stockfish 19 WASM · 100% Offline',
      clockMin: 'Min', clockInc: '+Inc', clockDelay: 'Delay',
      tournamentsTitle: 'Arena & Swiss Tournaments', tournamentsSubtitle: 'Compete in continuous Arenas or fair fixed-round Swiss events.',
      players: 'players', pts: 'pts',
    },
    puzzles: { title: 'Puzzles & Tactics', subtitle: 'Unlimited rated puzzles, Storm & Streak free forever — plus Rush & 1v1 Battle.', rated: 'Rated', daily: 'Daily', storm: 'Storm', streak: 'Streak', rush3: 'Rush 3m', survival: 'Survival', battle: 'Battle 1v1', tacticalPuzzle: 'Tactical Puzzle', yourPuzzle: 'Your Puzzle', solved: 'Solved!', notBestMove: 'Not the best move — try again!', nextPuzzle: 'Next Puzzle', analyze: 'Analyze', filterByTheme: 'Filter by Theme', rushLimitsTitle: 'Rush & Battle Limits', rushLimitsDesc: 'Rated, Daily, Storm & Streak are unlimited on Free. Plus unlocks unlimited Rush & Battle.', switchTier: 'Switch Tier', opp: 'Opp' },
    learn: { title: 'Learn & Study', subtitle: '120+ openings from move 1, guided courses, Studies, Opening Explorer, Coordinates & Endgames.', lessons: 'Lessons', openingTrainer: 'Opening Trainer', studies: 'Studies', explorer: 'Explorer', coords: 'Coordinates', endgames: 'Endgames', searchOpeningsPlaceholder: 'Type 1 letter (e.g. y, d, s, e) or ECO code…', trainOpening: 'Train Opening', trainAs: 'Train as:', restartMove1: 'Restart Move 1', randomOpening: 'Random Opening', openingLibrary: 'Opening Library', fromMove1: 'From Move 1', ply: 'Ply', streak: 'Streak', drillAgain: 'Drill Again', nextOpening: 'Next Opening →' },
    analyze: { title: 'Analyze & Game Review', subtitle: 'Unlimited offline analysis + Game Review, phase splits & Coach notes.', loadingSf: 'Loading Stockfish 19…', localFallback: 'Local Engine Fallback', depthFast: 'Depth 10 (Fast)', depthStrong: 'Depth 14 (Strong)', depthDeep: 'Depth 18 (Deep)', engine: 'Engine', importPgnFen: 'Import PGN/FEN', runGameReview: 'Run Game Review', reviewing: 'Reviewing', loadPgn: 'Load PGN', loadFen: 'Load FEN', boardEditor: 'Board Editor / Load FEN', resetStart: 'Reset Start', startPos: 'Start', prevMove: 'Prev', nextMove: 'Next', endPos: 'End', replay: 'Replay', coachExplanations: 'Coach explanations', tryProDemo: 'Try Pro Demo', topEngineLines: 'Top Engine Lines', calculatingLines: 'Calculating lines…', gameReview: 'Game Review', retryMistakes: 'Retry Mistakes →', whiteAccuracy: 'White Accuracy', blackAccuracy: 'Black Accuracy', estElo: 'Est. Elo', opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame', movesEmpty: 'Make moves on the board, import a PGN, or pick a recent game below.', recentGames: 'Recent Games', startPosSummary: 'Starting position — use arrows to step through moves.', pgnError: 'Could not parse PGN — check formatting.', fenError: 'Invalid FEN string.', recordingReplay: 'Recording replay clip…', replayUnavailable: 'Replay recording unavailable in this browser.', replayDownloaded: 'Replay downloaded!' },
    watch: { title: 'Watch Live', subtitle: 'Live Sah games happening right now plus Lichess public tournament broadcasts.', refresh: 'Refresh', activeSahGames: 'Active Sah Games', noLiveGames: 'No live multiplayer games active right now — start a Quick Pair game in Play to appear live here!', openInAnalyze: 'Open in Analyze', tournamentBroadcasts: 'Tournament Broadcasts (Lichess Feed)', followBroadcast: 'Follow Broadcast' },
    community: { title: 'Community', subtitle: 'Leaderboards, friends, clubs with Vote Chess, and personal insights.', leaderboards: 'Leaderboards', friends: 'Friends', clubsVote: 'Clubs & Vote', insights: 'Insights', yourFriends: 'Your Friends', addPlayersHint: 'Add players from the directory to grow your circle.', signInFriendsHint: 'Sign in to track friends and challenge history.', suggestedPlayers: 'Suggested Players', newClubPlaceholder: 'New club name…', createClub: 'Create Club', clubCreated: 'Club created!', members: 'member(s)', activeVoteChess: 'Active Vote Chess', personalInsights: 'Personal Insights', signInInsightsHint: 'Sign in to view your win rates, streaks, and puzzle analytics.', winRate: 'Win Rate', wdl: 'W / D / L', puzzlesSolved: 'Puzzles Solved' },
    settings: {
      title: 'Settings & Tiers', subtitle: 'Themes (High Contrast free in all tiers), Staunton & Merida pieces, 9 language packs, voice control & accessibility.',
      themeBoardTitle: 'Theme & Board Style', appTheme: 'App Theme', darkObsidian: 'Dark Obsidian', amoledBlack: 'AMOLED Black', lightClassic: 'Light Classic', highContrast: 'High Contrast',
      boardPalette: 'Board Palette', pieceSet: 'Piece Set',
      languageTitle: 'Language Pack & Voice Locale (9 Languages)', languageDesc: 'Translates the entire interface, voice command recognition, and spoken move reader.',
      accessibilityTitle: 'Blind & Vision-Impaired Accessibility', accessibilityDesc: 'WCAG AAA High Contrast (free in all tiers), always-on voice control, unhurried spoken moves, and keyboard play.',
      voiceControl: 'Voice Move Control (Microphone)', voiceControlDesc: 'Stays ON once toggled until turned off by button or saying "voice off".', voiceUnsupportedNote: 'Browser mic API unavailable — typed move box always works.',
      spokenMoves: 'Spoken Move & Board Reader (TTS)', spokenMovesDesc: 'Reads every move, opponent reply, check, capture, and blunder alert aloud with comfortable pauses.',
      speechRate: 'Speech Speed', speechSlow: 'Slow (0.75×)', speechNormal: 'Clear (0.9×)', speechFast: 'Fast (1.05×)',
      moveSpeechPause: 'Pause After Each Spoken Move', moveSpeechPauseDesc: 'Extra time given after a move is read aloud before the opponent replies.',
      pauseShort: 'Short (0.8s)', pauseMedium: 'Comfortable (1.4s)', pauseLong: 'Extended (2.4s)',
      keyboardNav: 'Keyboard Shortcuts: Arrow keys move focus, Enter picks/drops, V toggles mic, R reads board.',
      replaySplash: 'Replay 5s Intro Splash', gameplayControls: 'Gameplay Controls', soundEffects: 'Realistic Wood Board Sounds',
      moveInput: 'Move Input', dragAndTap: 'Drag & Tap', dragOnly: 'Drag Only', tapOnly: 'Tap Only', moveOnRelease: 'Move on Release',
      enablePremoves: 'Enable Multi-Premoves', showCoordinates: 'Show Board Coordinates', highlightLegal: 'Highlight Legal Moves', zenFocusMode: 'Zen Focus Mode (Hide Chrome)',
      liveBoardPreview: 'Live Board Preview', rightClickArrows: 'Right-click & drag on any live board to draw arrows.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Offline)', stockfishOfflineDesc: '1.76 MB single-threaded WASM engine cached offline for deep analysis, Game Review, and bots.',
      engineReadyCached: '✓ Engine Ready & Offline-Cached', loadingWasm: 'Loading WASM…', preloadStockfish: 'Preload Stockfish 19 Now',
      demoTierTitle: 'Demo Tier Switcher (Free / Plus / Pro)', demoTierDesc: 'Core play, High Contrast accessibility, rated puzzles, 9 language packs, and local analysis stay free in every tier.',
      activeTierBadge: '✓ Active Tier', switchTo: 'Switch to',
      palettes: { emerald: 'Emerald', walnut: 'Walnut', 'high-contrast': 'High Contrast (Free)', slate: 'Slate', ice: 'Ice', mahogany: 'Mahogany' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Modern', classic: 'Classic', minimal: 'Minimal' },
    },
    speech: { yourTurn: 'Your turn.', whiteToMove: 'White to move.', blackToMove: 'Black to move.', check: 'Check!', checkmate: 'Checkmate!', draw: 'Draw.', captures: 'captures on', movesTo: 'to', castlesKing: 'Castles kingside', castlesQueen: 'Castles queenside', blunderWarning: 'Blunder alert! Best move was', voiceOnAnnounce: 'Voice control active. Say voice off to stop.', voiceOffAnnounce: 'Voice control off.', noMovesYet: 'Starting position, no moves played yet.', pieces: { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' } },
  },

  de: {
    code: 'de', locale: 'de-DE', nativeName: 'Deutsch', flag: '🇩🇪',
    nav: { play: 'Spielen', puzzles: 'Aufgaben', learn: 'Lernen', analyze: 'Analyse', watch: 'Zusehen', community: 'Community', settings: 'Einstellungen' },
    common: { signInGoogle: 'Mit Google anmelden', signIn: 'Anmelden', signOut: 'Abmelden', activeTier: 'Aktiver Tarif', exitZen: 'Zen beenden', back: 'Zurück', start: 'Start', white: 'Weiß', black: 'Schwarz', undo: 'Zurücknehmen', flip: 'Drehen', resign: 'Aufgeben', draw: 'Remis', newGame: 'Neues Spiel', hint: 'Hinweis', freeAllTiers: 'KOSTENLOS in allen Tarifen', sf19Ready: 'SF19 Offline bereit', sf19Offline: 'Offline-Engine', close: 'Schließen', cancel: 'Abbrechen', retry: 'Erneut', next: 'Weiter', pause: 'Pause', reset: 'Zurücksetzen', send: 'Senden', add: 'Hinzufügen', joined: 'Beigetreten', join: 'Beitreten', all: 'Alle', on: 'AN', off: 'AUS', live: 'Live', score: 'Punkte', rating: 'Wertung', games: 'Partien', moves: 'Züge', best: 'Bester', you: 'Du' },
    auth: { title: 'Bei Sah anmelden', subtitle: 'Speichere Partien, verfolge Wertungen, erstelle Studien, tritt Klubs & Turnieren bei.', openingGoogle: 'Google-Anmeldung wird geöffnet…', waitingBrowser: 'Schließe die Google-Anmeldung im Browser ab — Sah meldet dich automatisch an.', popupBlocked: 'Anmeldefenster konnte hier nicht geöffnet werden. Im Browser öffnen zum Anmelden.', signInFailed: 'Anmeldung fehlgeschlagen', openInBrowser: 'Im Browser anmelden', offlineNote: 'Gegen Bots spielen, Aufgaben lösen und analysieren funktioniert auch offline ohne Anmeldung.', handoffTitle: 'Bei der Sah-App anmelden', handoffDesc: 'Bestätige unten dein Google-Konto. Du wirst direkt zur Sah-App zurückgeleitet.', handoffDoneTitle: 'Angemeldet!', handoffDoneDesc: 'Deine Sah-App ist jetzt angemeldet. Du kannst diesen Browser-Tab schließen.', returnToApp: 'Zurück zur Sah-App' },
    splash: { offlineBadge: 'OFFLINE STOCKFISH 19', skip: 'Überspringen →', tagline: 'Meistere jeden Zug', features: '120+ Eröffnungen ab Zug 1 · Staunton & Merida · 9 Sprachen Sprachsteuerung · Offline Stockfish 19', crafting: 'Brett & Figuren werden erstellt…', warming: 'Stockfish 19 WASM wird geladen…', ready: 'Spielbereit' },
    play: {
      title: 'Schach spielen', subtitle: 'Sofortige Paarung, Offline Stockfish 19 & Maia Bots, Chess960, Vorgabe, Pass & Play und Schachuhr.',
      quickPair: 'Schnellspiel Online', playBots: 'Gegen Bots / Maia', playBotsDesc: '12 Offline-Stockfish-Stufen + menschliche Maia-Bots.',
      playOtb: 'Am selben Gerät', playOtbDesc: 'Offline Pass & Play auf einem Bildschirm.',
      otbClock: 'Schachuhr', otbClockDesc: 'Digitale Vollbild-Uhr mit Inkrement & Verzögerung.',
      tournaments: 'Turniere', tournamentsDesc: 'Arena- & Schweizer-System-Turniere.',
      chooseComputer: 'Computergegner wählen', startBotGame: 'Bot-Spiel starten', personalities: 'Persönlichkeiten & Maia', stockfishLevels: 'Stockfish Stufen (1–12)', playAs: 'Spielen als:', blunderAlert: 'Patzer-Warnung',
      challengeTitle: 'Freund per Link herausfordern', createLink: 'Link erstellen', newLink: 'Neuer Link', join: 'Beitreten',
      typeMovePlaceholder: 'Zug eingeben (z. B. e2 e4 oder Nf3)…', playMoveBtn: 'Zug spielen',
      voiceListening: 'Sprache AN (Hört zu…)', voiceStart: 'Sprachzug', voicePaused: 'Sprache AN (Spricht…)',
      voiceOffHint: 'Taste tippen oder „Sprache aus“ sagen zum Beenden.',
      voiceUnavailable: 'Spracherkennung hier nicht verfügbar — nutze das Textfeld.',
      voicePermDenied: 'Mikrofonzugriff verweigert. Bitte Berechtigung aktivieren.',
      voiceNoMic: 'Kein Mikrofon erkannt.',
      voiceNetworkError: 'Sprachdienst momentan nicht erreichbar.',
      voiceDeactivated: 'Sprachsteuerung ausgeschaltet.', voiceCouldNotParse: 'Zug nicht erkannt', voicePlayed: 'Gespielt',
      readBoard: 'Brett vorlesen', repeatMove: 'Zug wiederholen',
      cancelSearch: 'Suche abbrechen', searchingOpponent: 'Suche Gegner…', openSecondTab: '2. Tab öffnen für sofortiges Spiel!',
      handicap: 'Vorgabe:', copied: 'Kopiert!', shareCode: 'Teilen', enterCode: 'Code eingeben…',
      waitingFriend: 'Warte auf deinen Freund… die Partie startet automatisch.',
      createInviteDesc: 'Erstelle einen privaten Einladungscode oder tritt bei.',
      gameReview: 'Partieanalyse', gameChat: 'Spielchat', sayGoodLuck: 'Viel Glück wünschen!', typeMessage: 'Nachricht schreiben…',
      movesAppearHere: 'Züge erscheinen hier.', rotateTop: 'Oben drehen', acceptDraw: 'Remis annehmen',
      playInPersonStatus: 'Am selben Gerät (Pass & Play)', thinking: 'SF19 denkt…', toMove: 'am Zug',
      premovesLabel: 'Vorausszug', dismiss: 'Schließen', blunderBestWas: 'Bester Zug war', blunderDropped: 'verlor',
      stockfishOffline: 'Stockfish 19 WASM · 100% Offline',
      clockMin: 'Min', clockInc: '+Ink', clockDelay: 'Verz.',
      tournamentsTitle: 'Arena- & Schweizer Turniere', tournamentsSubtitle: 'Spiele in laufenden Arenen oder fairen Schweizer Turnieren.',
      players: 'Spieler', pts: 'Pkt',
    },
    puzzles: { title: 'Aufgaben & Taktik', subtitle: 'Unbegrenzte gewertete Aufgaben, Storm & Streak dauerhaft kostenlos.', rated: 'Gewertet', daily: 'Täglich', storm: 'Storm', streak: 'Serie', rush3: 'Rush 3m', survival: 'Überleben', battle: 'Duell 1v1', tacticalPuzzle: 'Taktikaufgabe', yourPuzzle: 'Deine Wertung', solved: 'Gelöst!', notBestMove: 'Nicht der beste Zug — erneut versuchen!', nextPuzzle: 'Nächste Aufgabe', analyze: 'Analysieren', filterByTheme: 'Nach Thema filtern', rushLimitsTitle: 'Rush & Duell Limits', rushLimitsDesc: 'Gewertet, Täglich, Storm & Serie sind kostenlos unbegrenzt.', switchTier: 'Tarif wechseln', opp: 'Gegner' },
    learn: { title: 'Lernen & Studieren', subtitle: '120+ Eröffnungen ab Zug 1, Kurse, Studien, Explorer, Koordinaten & Endspiele.', lessons: 'Lektionen', openingTrainer: 'Eröffnungstrainer', studies: 'Studien', explorer: 'Explorer', coords: 'Koordinaten', endgames: 'Endspiele', searchOpeningsPlaceholder: '1 Buchstabe tippen (z. B. y, d, s, e) oder ECO…', trainOpening: 'Eröffnung trainieren', trainAs: 'Trainieren als:', restartMove1: 'Ab Zug 1 neu starten', randomOpening: 'Zufällige Eröffnung', openingLibrary: 'Eröffnungsbibliothek', fromMove1: 'Ab Zug 1', ply: 'Halbzug', streak: 'Serie', drillAgain: 'Nochmal üben', nextOpening: 'Nächste Eröffnung →' },
    analyze: { title: 'Analyse & Partiebericht', subtitle: 'Unbegrenzte Offline-Analyse + Partiebericht, Phasen & Coach-Notizen.', loadingSf: 'Stockfish 19 wird geladen…', localFallback: 'Lokale Engine', depthFast: 'Tiefe 10 (Schnell)', depthStrong: 'Tiefe 14 (Stark)', depthDeep: 'Tiefe 18 (Tief)', engine: 'Engine', importPgnFen: 'PGN/FEN importieren', runGameReview: 'Partieanalyse starten', reviewing: 'Analysiert', loadPgn: 'PGN laden', loadFen: 'FEN laden', boardEditor: 'Bretteditor / FEN laden', resetStart: 'Startstellung', startPos: 'Anfang', prevMove: 'Zurück', nextMove: 'Vor', endPos: 'Ende', replay: 'Video', coachExplanations: 'Coach-Erklärungen', tryProDemo: 'Pro-Demo testen', topEngineLines: 'Beste Engine-Varianten', calculatingLines: 'Berechnet Varianten…', gameReview: 'Partiebericht', retryMistakes: 'Fehler wiederholen →', whiteAccuracy: 'Genauigkeit Weiß', blackAccuracy: 'Genauigkeit Schwarz', estElo: 'Gesch. Elo', opening: 'Eröffnung', middlegame: 'Mittelspiel', endgame: 'Endspiel', movesEmpty: 'Spiele Züge auf dem Brett, importiere eine PGN oder wähle eine Partie.', recentGames: 'Letzte Partien', startPosSummary: 'Startstellung — nutze die Pfeile zum Durchgehen.', pgnError: 'PGN konnte nicht gelesen werden.', fenError: 'Ungültige FEN.', recordingReplay: 'Video wird aufgenommen…', replayUnavailable: 'Videoaufnahme in diesem Browser nicht verfügbar.', replayDownloaded: 'Video heruntergeladen!' },
    watch: { title: 'Live zusehen', subtitle: 'Aktuelle Sah-Partien sowie öffentliche Lichess-Turnierübertragungen.', refresh: 'Aktualisieren', activeSahGames: 'Aktive Sah-Partien', noLiveGames: 'Momentan keine Live-Partien — starte ein Schnellspiel unter Spielen!', openInAnalyze: 'In Analyse öffnen', tournamentBroadcasts: 'Turnierübertragungen (Lichess)', followBroadcast: 'Übertragung folgen' },
    community: { title: 'Community', subtitle: 'Ranglisten, Freunde, Klubs mit Abstimmungsschach und persönliche Statistiken.', leaderboards: 'Ranglisten', friends: 'Freunde', clubsVote: 'Klubs & Wahl', insights: 'Statistik', yourFriends: 'Deine Freunde', addPlayersHint: 'Füge Spieler aus der Liste hinzu.', signInFriendsHint: 'Melde dich an, um Freunde zu verfolgen.', suggestedPlayers: 'Vorgeschlagene Spieler', newClubPlaceholder: 'Neuer Klubname…', createClub: 'Klub erstellen', clubCreated: 'Klub erstellt!', members: 'Mitglieder', activeVoteChess: 'Aktives Abstimmungsschach', personalInsights: 'Persönliche Statistik', signInInsightsHint: 'Melde dich an, um deine Gewinnraten und Aufgaben-Statistiken zu sehen.', winRate: 'Siegrate', wdl: 'S / R / N', puzzlesSolved: 'Gelöste Aufgaben' },
    settings: {
      title: 'Einstellungen & Tarife', subtitle: 'Designs (Hoher Kontrast kostenlos), Staunton & Merida Figuren, 9 Sprachpakete & Sprachsteuerung.',
      themeBoardTitle: 'Design & Brettstil', appTheme: 'App-Design', darkObsidian: 'Obsidian Dunkel', amoledBlack: 'AMOLED Schwarz', lightClassic: 'Hell Klassisch', highContrast: 'Hoher Kontrast',
      boardPalette: 'Brettfarben', pieceSet: 'Figurensatz',
      languageTitle: 'Sprachpaket & Spracherkennung (9 Sprachen)', languageDesc: 'Übersetzt die gesamte Oberfläche, Sprachsteuerung und Zugansage.',
      accessibilityTitle: 'Barrierefreiheit für Blinde & Sehbehinderte', accessibilityDesc: 'WCAG AAA Hoher Kontrast (kostenlos), dauerhafte Sprachsteuerung, ruhige Zugansage & Tastatur.',
      voiceControl: 'Sprachsteuerung (Mikrofon)', voiceControlDesc: 'Bleibt aktiv, bis du die Taste drückst oder „Sprache aus“ sagst.', voiceUnsupportedNote: 'Browser-Mikrofon nicht verfügbar — Textfeld funktioniert immer.',
      spokenMoves: 'Zug- & Brettansage (TTS)', spokenMovesDesc: 'Liest jeden Zug, Gegenzug, Schach, Schlagen und Patzer mit angenehmer Pause laut vor.',
      speechRate: 'Sprechgeschwindigkeit', speechSlow: 'Langsam (0,75×)', speechNormal: 'Klar (0,9×)', speechFast: 'Schnell (1,05×)',
      moveSpeechPause: 'Pause nach angesagtem Zug', moveSpeechPauseDesc: 'Zusätzliche Zeit nach dem Vorlesen, bevor der Gegner antwortet.',
      pauseShort: 'Kurz (0,8s)', pauseMedium: 'Angenehm (1,4s)', pauseLong: 'Lang (2,4s)',
      keyboardNav: 'Tastatur: Pfeiltasten bewegen Fokus, Enter wählt/setzt, V Mikrofon, R Brett vorlesen.',
      replaySplash: '5s Intro erneut abspielen', gameplayControls: 'Spielsteuerung', soundEffects: 'Realistische Holzbrett-Sounds',
      moveInput: 'Zugeingabe', dragAndTap: 'Ziehen & Tippen', dragOnly: 'Nur Ziehen', tapOnly: 'Nur Tippen', moveOnRelease: 'Beim Loslassen',
      enablePremoves: 'Mehrfach-Vorauszüge', showCoordinates: 'Brettkoordinaten anzeigen', highlightLegal: 'Erlaubte Züge markieren', zenFocusMode: 'Zen-Fokusmodus',
      liveBoardPreview: 'Live-Brettvorschau', rightClickArrows: 'Rechtsklick & Ziehen zeichnet Pfeile auf jedem Brett.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Offline)', stockfishOfflineDesc: '1,76 MB WASM-Engine offline zwischengespeichert für Analyse, Partiebericht und Bots.',
      engineReadyCached: '✓ Engine bereit & offline gespeichert', loadingWasm: 'Lade WASM…', preloadStockfish: 'Stockfish 19 vorladen',
      demoTierTitle: 'Tarif-Wechsler (Free / Plus / Pro)', demoTierDesc: 'Kernspiel, Hoher Kontrast, Aufgaben, 9 Sprachen und lokale Analyse bleiben in jedem Tarif kostenlos.',
      activeTierBadge: '✓ Aktiver Tarif', switchTo: 'Wechseln zu',
      palettes: { emerald: 'Smaragd', walnut: 'Walnuss', 'high-contrast': 'Hoher Kontrast (Gratis)', slate: 'Schiefer', ice: 'Eis', mahogany: 'Mahagoni' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Modern', classic: 'Klassisch', minimal: 'Minimal' },
    },
    speech: { yourTurn: 'Du bist am Zug.', whiteToMove: 'Weiß ist am Zug.', blackToMove: 'Schwarz ist am Zug.', check: 'Schach!', checkmate: 'Schachmatt!', draw: 'Remis.', captures: 'schlägt auf', movesTo: 'nach', castlesKing: 'Kurze Rochade', castlesQueen: 'Lange Rochade', blunderWarning: 'Patzer-Warnung! Bester Zug war', voiceOnAnnounce: 'Sprachsteuerung aktiv. Sage Sprache aus zum Beenden.', voiceOffAnnounce: 'Sprachsteuerung aus.', noMovesYet: 'Startstellung, noch keine Züge.', pieces: { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' } },
  },

  it: {
    code: 'it', locale: 'it-IT', nativeName: 'Italiano', flag: '🇮🇹',
    nav: { play: 'Gioca', puzzles: 'Problemi', learn: 'Impara', analyze: 'Analizza', watch: 'Guarda', community: 'Community', settings: 'Impostazioni' },
    common: { signInGoogle: 'Accedi con Google', signIn: 'Accedi', signOut: 'Esci', activeTier: 'Piano attivo', exitZen: 'Esci da Zen', back: 'Indietro', start: 'Inizia', white: 'Bianco', black: 'Nero', undo: 'Annulla', flip: 'Ruota', resign: 'Abbandona', draw: 'Patta', newGame: 'Nuova partita', hint: 'Suggerimento', freeAllTiers: 'GRATIS in tutti i piani', sf19Ready: 'SF19 Offline pronto', sf19Offline: 'Motore offline', close: 'Chiudi', cancel: 'Annulla', retry: 'Riprova', next: 'Avanti', pause: 'Pausa', reset: 'Reimposta', send: 'Invia', add: 'Aggiungi', joined: 'Iscritto', join: 'Unisciti', all: 'Tutti', on: 'ON', off: 'OFF', live: 'Dal vivo', score: 'Punti', rating: 'Elo', games: 'Partite', moves: 'Mosse', best: 'Migliore', you: 'Tu' },
    auth: { title: 'Accedi a Sah', subtitle: 'Salva le partite, monitora il punteggio Elo, crea studi e partecipa a club e tornei.', openingGoogle: 'Apertura accesso Google…', waitingBrowser: 'Completa l’accesso Google nel browser — l’app Sah accederà automaticamente.', popupBlocked: 'Finestra di accesso bloccata. Apri in una finestra del browser per accedere.', signInFailed: 'Accesso non riuscito', openInBrowser: 'Apri nel browser per accedere', offlineNote: 'Puoi giocare offline contro i bot, risolvere problemi e analizzare senza account.', handoffTitle: 'Accedi all’app Sah', handoffDesc: 'Conferma il tuo account Google qui sotto per tornare direttamente all’app Sah.', handoffDoneTitle: 'Accesso effettuato!', handoffDoneDesc: 'La tua app Sah è ora connessa. Puoi chiudere questa scheda e tornare a Sah.', returnToApp: 'Torna all’app Sah' },
    splash: { offlineBadge: 'STOCKFISH 19 OFFLINE', skip: 'Salta →', tagline: 'Padroneggia ogni mossa', features: '120+ aperture dalla 1ª mossa · Staunton e Merida · Controllo vocale 9 lingue · Stockfish 19', crafting: 'Preparazione scacchiera e pezzi…', warming: 'Avvio di Stockfish 19 WASM…', ready: 'Pronto a giocare' },
    play: {
      title: 'Gioca a scacchi', subtitle: 'Abbinamento istantaneo, bot Stockfish 19 e Maia offline, Chess960, Pass & Play e orologio.',
      quickPair: 'Partita rapida online', playBots: 'Gioca contro i Bot', playBotsDesc: '12 livelli Stockfish 19 offline + bot umani Maia.',
      playOtb: 'Gioca dal vivo', playOtbDesc: 'Pass & Play offline su un unico schermo.',
      otbClock: 'Orologio scacchi', otbClockDesc: 'Timer digitale a schermo intero con incremento e ritardo.',
      tournaments: 'Tornei', tournamentsDesc: 'Arene Blitz e tornei Svizzeri.',
      chooseComputer: 'Scegli avversario IA', startBotGame: 'Avvia partita col bot', personalities: 'Personalità e Maia', stockfishLevels: 'Livelli Stockfish (1–12)', playAs: 'Gioca con:', blunderAlert: 'Avviso errore grave',
      challengeTitle: 'Sfida un amico via link', createLink: 'Crea link', newLink: 'Nuovo link', join: 'Unisciti',
      typeMovePlaceholder: 'Scrivi mossa (es. e2 e4 o Nf3)…', playMoveBtn: 'Gioca mossa',
      voiceListening: 'Voce ON (In ascolto…)', voiceStart: 'Mossa vocale', voicePaused: 'Voce ON (Parla…)',
      voiceOffHint: 'Tocca il pulsante o dì «spegni voce» per disattivare.',
      voiceUnavailable: 'Riconoscimento vocale non disponibile qui — usa il campo di testo.',
      voicePermDenied: 'Permesso microfono negato.',
      voiceNoMic: 'Nessun microfono rilevato.',
      voiceNetworkError: 'Servizio vocale temporaneamente non disponibile.',
      voiceDeactivated: 'Controllo vocale disattivato.', voiceCouldNotParse: 'Mossa non riconosciuta', voicePlayed: 'Giocata',
      readBoard: 'Leggi scacchiera', repeatMove: 'Ripeti mossa',
      cancelSearch: 'Annulla', searchingOpponent: 'Ricerca avversario…', openSecondTab: 'Apri una 2ª scheda per abbinarti subito!',
      handicap: 'Handicap:', copied: 'Copiato!', shareCode: 'Condividi', enterCode: 'Inserisci codice…',
      waitingFriend: 'In attesa dell’amico… la partita inizierà al tuo ritorno.',
      createInviteDesc: 'Crea un codice invito privato o unisciti a una partita.',
      gameReview: 'Revisione partita', gameChat: 'Chat partita', sayGoodLuck: 'Augura buona fortuna!', typeMessage: 'Scrivi un messaggio…',
      movesAppearHere: 'Le mosse appariranno qui.', rotateTop: 'Ruota sopra', acceptDraw: 'Accetta patta',
      playInPersonStatus: 'Dal vivo (Pass & Play)', thinking: 'SF19 sta pensando…', toMove: 'muove',
      premovesLabel: 'premossa/e', dismiss: 'Chiudi', blunderBestWas: 'La migliore era', blunderDropped: 'perso',
      stockfishOffline: 'Stockfish 19 WASM · 100% Offline',
      clockMin: 'Min', clockInc: '+Inc', clockDelay: 'Rit.',
      tournamentsTitle: 'Tornei Arena e Svizzeri', tournamentsSubtitle: 'Competi in Arene continue o tornei Svizzeri a turni fissi.',
      players: 'giocatori', pts: 'pt',
    },
    puzzles: { title: 'Problemi e tattica', subtitle: 'Problemi classificati, Storm e Serie sempre gratuiti.', rated: 'Classificato', daily: 'Giornaliero', storm: 'Storm', streak: 'Serie', rush3: 'Rush 3m', survival: 'Sopravvivenza', battle: 'Sfida 1v1', tacticalPuzzle: 'Problema tattico', yourPuzzle: 'Il tuo Elo', solved: 'Risolto!', notBestMove: 'Non è la mossa migliore — riprova!', nextPuzzle: 'Prossimo problema', analyze: 'Analizza', filterByTheme: 'Filtra per tema', rushLimitsTitle: 'Limiti Rush e Sfida', rushLimitsDesc: 'Classificato, Giornaliero, Storm e Serie sono illimitati gratis.', switchTier: 'Cambia piano', opp: 'Avv.' },
    learn: { title: 'Impara e studia', subtitle: '120+ aperture dalla 1ª mossa, lezioni, studi, esploratore, coordinate e finali.', lessons: 'Lezioni', openingTrainer: 'Allenatore aperture', studies: 'Studi', explorer: 'Esploratore', coords: 'Coordinate', endgames: 'Finali', searchOpeningsPlaceholder: 'Digita 1 lettera (es. y, d, s, e) o codice ECO…', trainOpening: 'Allena apertura', trainAs: 'Allena con:', restartMove1: 'Ricomincia mossa 1', randomOpening: 'Apertura casuale', openingLibrary: 'Libreria aperture', fromMove1: 'Dalla 1ª mossa', ply: 'Semimossa', streak: 'Serie', drillAgain: 'Ripeti', nextOpening: 'Prossima apertura →' },
    analyze: { title: 'Analisi e revisione', subtitle: 'Analisi offline illimitata + Revisione partita, fasi e note del coach.', loadingSf: 'Caricamento Stockfish 19…', localFallback: 'Motore locale', depthFast: 'Prof. 10 (Veloce)', depthStrong: 'Prof. 14 (Forte)', depthDeep: 'Prof. 18 (Profonda)', engine: 'Motore', importPgnFen: 'Importa PGN/FEN', runGameReview: 'Avvia revisione', reviewing: 'Analisi', loadPgn: 'Carica PGN', loadFen: 'Carica FEN', boardEditor: 'Editor scacchiera / FEN', resetStart: 'Posizione iniziale', startPos: 'Inizio', prevMove: 'Precedente', nextMove: 'Successiva', endPos: 'Fine', replay: 'Replay', coachExplanations: 'Spiegazioni del coach', tryProDemo: 'Prova Pro', topEngineLines: 'Migliori linee motore', calculatingLines: 'Calcolo linee…', gameReview: 'Revisione partita', retryMistakes: 'Correggi errori →', whiteAccuracy: 'Precisione Bianco', blackAccuracy: 'Precisione Nero', estElo: 'Elo stim.', opening: 'Apertura', middlegame: 'Mediogioco', endgame: 'Finale', movesEmpty: 'Gioca mosse sulla scacchiera, importa un PGN o scegli una partita recente.', recentGames: 'Partite recenti', startPosSummary: 'Posizione iniziale — usa le frecce per scorrere le mosse.', pgnError: 'Impossibile leggere il PGN.', fenError: 'Stringa FEN non valida.', recordingReplay: 'Registrazione replay…', replayUnavailable: 'Registrazione non disponibile in questo browser.', replayDownloaded: 'Replay scaricato!' },
    watch: { title: 'Guarda dal vivo', subtitle: 'Partite Sah in corso e trasmissioni pubbliche di tornei Lichess.', refresh: 'Aggiorna', activeSahGames: 'Partite Sah attive', noLiveGames: 'Nessuna partita attiva al momento — avvia una partita rapida in Gioca!', openInAnalyze: 'Apri in analisi', tournamentBroadcasts: 'Trasmissioni tornei (Lichess)', followBroadcast: 'Segui trasmissione' },
    community: { title: 'Community', subtitle: 'Classifiche, amici, club con scacchi a voto e statistiche personali.', leaderboards: 'Classifiche', friends: 'Amici', clubsVote: 'Club e voto', insights: 'Statistiche', yourFriends: 'I tuoi amici', addPlayersHint: 'Aggiungi giocatori dalla directory.', signInFriendsHint: 'Accedi per seguire gli amici.', suggestedPlayers: 'Giocatori suggeriti', newClubPlaceholder: 'Nome nuovo club…', createClub: 'Crea club', clubCreated: 'Club creato!', members: 'membri', activeVoteChess: 'Scacchi a voto attivi', personalInsights: 'Statistiche personali', signInInsightsHint: 'Accedi per vedere le tue statistiche.', winRate: 'Vittorie', wdl: 'V / P / S', puzzlesSolved: 'Problemi risolti' },
    settings: {
      title: 'Impostazioni e piani', subtitle: 'Temi (Alto contrasto gratis), pezzi Staunton e Merida, 9 lingue e controllo vocale.',
      themeBoardTitle: 'Tema e stile scacchiera', appTheme: 'Tema app', darkObsidian: 'Ossidiana Scuro', amoledBlack: 'AMOLED Nero', lightClassic: 'Chiaro Classico', highContrast: 'Alto Contrasto',
      boardPalette: 'Colori scacchiera', pieceSet: 'Set di pezzi',
      languageTitle: 'Pacchetto lingua e voce (9 lingue)', languageDesc: 'Traduce tutta l’interfaccia, il riconoscimento vocale e la lettura delle mosse.',
      accessibilityTitle: 'Accessibilità per non vedenti e ipovedenti', accessibilityDesc: 'Alto Contrasto WCAG AAA (gratis), controllo vocale continuo, lettura calma e tastiera.',
      voiceControl: 'Controllo vocale (Microfono)', voiceControlDesc: 'Resta attivo fino a disattivazione via pulsante o «spegni voce».', voiceUnsupportedNote: 'Microfono browser non disponibile — il campo testo funziona sempre.',
      spokenMoves: 'Lettura vocale mosse e scacchiera (TTS)', spokenMovesDesc: 'Legge ogni mossa, risposta avversaria, scacco, cattura e avviso errore con pausa confortevole.',
      speechRate: 'Velocità voce', speechSlow: 'Lenta (0,75×)', speechNormal: 'Chiara (0,9×)', speechFast: 'Veloce (1,05×)',
      moveSpeechPause: 'Pausa dopo ogni mossa letta', moveSpeechPauseDesc: 'Tempo extra dopo la lettura prima della risposta dell’avversario.',
      pauseShort: 'Breve (0,8s)', pauseMedium: 'Comoda (1,4s)', pauseLong: 'Estesa (2,4s)',
      keyboardNav: 'Tastiera: Frecce per muovere il focus, Invio per giocare, V microfono, R leggi scacchiera.',
      replaySplash: 'Rivedi intro 5s', gameplayControls: 'Controlli di gioco', soundEffects: 'Suoni realistici in legno',
      moveInput: 'Inserimento mosse', dragAndTap: 'Trascina e tocca', dragOnly: 'Solo trascinamento', tapOnly: 'Solo tocco', moveOnRelease: 'Al rilascio',
      enablePremoves: 'Abilita premosse multiple', showCoordinates: 'Mostra coordinate scacchiera', highlightLegal: 'Evidenzia mosse legali', zenFocusMode: 'Modalità Zen',
      liveBoardPreview: 'Anteprima scacchiera', rightClickArrows: 'Tasto destro e trascina per disegnare frecce.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Offline)', stockfishOfflineDesc: 'Motore WASM da 1,76 MB salvato offline per analisi, revisioni e bot.',
      engineReadyCached: '✓ Motore pronto e in cache offline', loadingWasm: 'Caricamento WASM…', preloadStockfish: 'Precarica Stockfish 19',
      demoTierTitle: 'Selettore piano (Free / Plus / Pro)', demoTierDesc: 'Gioco base, Alto contrasto, problemi, 9 lingue e analisi locale restano sempre gratis.',
      activeTierBadge: '✓ Piano attivo', switchTo: 'Passa a',
      palettes: { emerald: 'Smeraldo', walnut: 'Noce', 'high-contrast': 'Alto contrasto (Gratis)', slate: 'Ardesia', ice: 'Ghiaccio', mahogany: 'Mogano' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Moderno', classic: 'Classico', minimal: 'Minimale' },
    },
    speech: { yourTurn: 'Tocca a te.', whiteToMove: 'Muove il Bianco.', blackToMove: 'Muove il Nero.', check: 'Scacco!', checkmate: 'Scacco matto!', draw: 'Patta.', captures: 'cattura in', movesTo: 'in', castlesKing: 'Arrocco corto', castlesQueen: 'Arrocco lungo', blunderWarning: 'Errore grave! La mossa migliore era', voiceOnAnnounce: 'Controllo vocale attivo. Dì spegni voce per fermare.', voiceOffAnnounce: 'Controllo vocale disattivato.', noMovesYet: 'Posizione iniziale, nessuna mossa giocata.', pieces: { p: 'Pedone', n: 'Cavallo', b: 'Alfiere', r: 'Torre', q: 'Regina', k: 'Re' } },
  },

  ru: {
    code: 'ru', locale: 'ru-RU', nativeName: 'Русский', flag: '🇷🇺',
    nav: { play: 'Играть', puzzles: 'Задачи', learn: 'Учиться', analyze: 'Анализ', watch: 'Смотреть', community: 'Клубы', settings: 'Настройки' },
    common: { signInGoogle: 'Войти через Google', signIn: 'Войти', signOut: 'Выйти', activeTier: 'Тариф', exitZen: 'Выход из Дзен', back: 'Назад', start: 'Старт', white: 'Белые', black: 'Чёрные', undo: 'Отменить ход', flip: 'Перевернуть', resign: 'Сдаться', draw: 'Ничья', newGame: 'Новая партия', hint: 'Подсказка', freeAllTiers: 'БЕСПЛАТНО на всех тарифах', sf19Ready: 'SF19 Офлайн готов', sf19Offline: 'Офлайн движок', close: 'Закрыть', cancel: 'Отмена', retry: 'Повтор', next: 'Далее', pause: 'Пауза', reset: 'Сброс', send: 'Отправить', add: 'Добавить', joined: 'В клубе', join: 'Войти', all: 'Все', on: 'ВКЛ', off: 'ВЫКЛ', live: 'Эфир', score: 'Счёт', rating: 'Рейтинг', games: 'Партии', moves: 'Ходы', best: 'Лучший', you: 'Вы' },
    auth: { title: 'Вход в Sah', subtitle: 'Сохраняйте партии, отслеживайте рейтинг, создавайте студии и участвуйте в турнирах.', openingGoogle: 'Открытие входа Google…', waitingBrowser: 'Завершите вход через Google в браузере — приложение Sah войдёт автоматически.', popupBlocked: 'Окно входа заблокировано. Откройте в полном окне браузера.', signInFailed: 'Ошибка входа', openInBrowser: 'Открыть в браузере', offlineNote: 'Игра с ботами, задачи и анализ доступны офлайн без входа.', handoffTitle: 'Вход в приложение Sah', handoffDesc: 'Подтвердите аккаунт Google ниже, чтобы вернуться прямо в приложение Sah.', handoffDoneTitle: 'Вход выполнен!', handoffDoneDesc: 'Приложение Sah авторизовано. Можно закрыть эту вкладку и вернуться в Sah.', returnToApp: 'Вернуться в Sah' },
    splash: { offlineBadge: 'ОФЛАЙН STOCKFISH 19', skip: 'Пропустить →', tagline: 'Совершенствуйте каждый ход', features: '120+ дебютов с 1-го хода · Staunton и Merida · Голос на 9 языках · Офлайн Stockfish 19', crafting: 'Подготовка доски и фигур…', warming: 'Загрузка Stockfish 19 WASM…', ready: 'Готово к игре' },
    play: {
      title: 'Играть в шахматы', subtitle: 'Быстрый подбор, офлайн боты Stockfish 19 и Maia, Фишер960, игра вдвоём и шахматные часы.',
      quickPair: 'Быстрая игра онлайн', playBots: 'Играть с ботами / Maia', playBotsDesc: '12 уровней Stockfish 19 офлайн + боты Maia.',
      playOtb: 'Играть вдвоём', playOtbDesc: 'Офлайн игра на одном экране.',
      otbClock: 'Шахматные часы', otbClockDesc: 'Полноэкранные часы с добавлением.',
      tournaments: 'Турниры', tournamentsDesc: 'Арены и швейцарские турниры.',
      chooseComputer: 'Выбрать соперника ИИ', startBotGame: 'Начать партию с ботом', personalities: 'Личности и Maia', stockfishLevels: 'Уровни Stockfish (1–12)', playAs: 'Играть за:', blunderAlert: 'Предупреждение о зевке',
      challengeTitle: 'Вызвать друга по ссылке', createLink: 'Создать ссылку', newLink: 'Новая ссылка', join: 'Войти',
      typeMovePlaceholder: 'Введите ход (напр. e2 e4 или Nf3)…', playMoveBtn: 'Сделать ход',
      voiceListening: 'Голос ВКЛ (Слушаю…)', voiceStart: 'Голосовой ход', voicePaused: 'Голос ВКЛ (Диктор…)',
      voiceOffHint: 'Нажмите кнопку или скажите «выключить голос».',
      voiceUnavailable: 'Распознавание речи недоступно — используйте поле ввода хода.',
      voicePermDenied: 'Доступ к микрофону запрещён.',
      voiceNoMic: 'Микрофон не обнаружен.',
      voiceNetworkError: 'Служба распознавания речи временно недоступна.',
      voiceDeactivated: 'Голосовое управление выключено.', voiceCouldNotParse: 'Не удалось распознать ход', voicePlayed: 'Сыграно',
      readBoard: 'Прочитать доску', repeatMove: 'Повторить ход',
      cancelSearch: 'Отменить поиск', searchingOpponent: 'Поиск соперника…', openSecondTab: 'Откройте 2-ю вкладку для быстрой игры!',
      handicap: 'Фора:', copied: 'Скопировано!', shareCode: 'Поделиться', enterCode: 'Введите код…',
      waitingFriend: 'Ожидание друга… партия начнётся автоматически.',
      createInviteDesc: 'Создайте приватный код приглашения или войдите в партию.',
      gameReview: 'Разбор партии', gameChat: 'Чат партии', sayGoodLuck: 'Пожелайте удачи!', typeMessage: 'Сообщение…',
      movesAppearHere: 'Здесь появятся ходы.', rotateTop: 'Повернуть верх', acceptDraw: 'Принять ничью',
      playInPersonStatus: 'Игра вдвоём на одном экране', thinking: 'SF19 думает…', toMove: 'ход',
      premovesLabel: 'предход(ов)', dismiss: 'Скрыть', blunderBestWas: 'Лучший ход был', blunderDropped: 'потеря',
      stockfishOffline: 'Stockfish 19 WASM · 100% Офлайн',
      clockMin: 'Мин', clockInc: '+Доб', clockDelay: 'Зад.',
      tournamentsTitle: 'Арены и швейцарские турниры', tournamentsSubtitle: 'Соревнуйтесь в непрерывных Аренах или швейцарских турнирах.',
      players: 'игроков', pts: 'очк.',
    },
    puzzles: { title: 'Задачи и тактика', subtitle: 'Безлимитные рейтинговые задачи, Storm и Streak бесплатно.', rated: 'Рейтинг', daily: 'Дня', storm: 'Штурм', streak: 'Серия', rush3: 'Раш 3м', survival: 'Выживание', battle: 'Битва 1v1', tacticalPuzzle: 'Тактическая задача', yourPuzzle: 'Ваш рейтинг', solved: 'Решено!', notBestMove: 'Не лучший ход — попробуйте ещё раз!', nextPuzzle: 'Следующая задача', analyze: 'Анализ', filterByTheme: 'Фильтр по теме', rushLimitsTitle: 'Лимиты Раш и Битвы', rushLimitsDesc: 'Рейтинг, Дня, Штурм и Серия без ограничений бесплатно.', switchTier: 'Сменить тариф', opp: 'Соп.' },
    learn: { title: 'Обучение и студии', subtitle: '120+ дебютов с 1-го хода, уроки, студии, база дебютов, координаты и эндшпили.', lessons: 'Уроки', openingTrainer: 'Тренер дебютов', studies: 'Студии', explorer: 'База', coords: 'Координаты', endgames: 'Эндшпили', searchOpeningsPlaceholder: 'Введите 1 букву (напр. y, d, s, e) или ECO…', trainOpening: 'Тренировать', trainAs: 'Играть за:', restartMove1: 'С 1-го хода', randomOpening: 'Случайный дебют', openingLibrary: 'Библиотека дебютов', fromMove1: 'С 1-го хода', ply: 'Полуход', streak: 'Серия', drillAgain: 'Ещё раз', nextOpening: 'Следующий дебют →' },
    analyze: { title: 'Анализ и разбор партии', subtitle: 'Безлимитный офлайн-анализ + разбор партии, фазы и заметки тренера.', loadingSf: 'Загрузка Stockfish 19…', localFallback: 'Локальный движок', depthFast: 'Глубина 10 (Быстро)', depthStrong: 'Глубина 14 (Сильно)', depthDeep: 'Глубина 18 (Глубоко)', engine: 'Движок', importPgnFen: 'Импорт PGN/FEN', runGameReview: 'Запустить разбор', reviewing: 'Анализ', loadPgn: 'Загрузить PGN', loadFen: 'Загрузить FEN', boardEditor: 'Редактор доски / FEN', resetStart: 'Начальная', startPos: 'Начало', prevMove: 'Назад', nextMove: 'Вперёд', endPos: 'Конец', replay: 'Видео', coachExplanations: 'Комментарии тренера', tryProDemo: 'Попробовать Pro', topEngineLines: 'Лучшие линии движка', calculatingLines: 'Расчёт вариантов…', gameReview: 'Разбор партии', retryMistakes: 'Исправить ошибки →', whiteAccuracy: 'Точность белых', blackAccuracy: 'Точность чёрных', estElo: 'Оценка Elo', opening: 'Дебют', middlegame: 'Миттельшпиль', endgame: 'Эндшпиль', movesEmpty: 'Делайте ходы на доске, импортируйте PGN или выберите недавнюю партию.', recentGames: 'Недавние партии', startPosSummary: 'Начальная позиция — используйте стрелки для просмотра ходов.', pgnError: 'Ошибка чтения PGN.', fenError: 'Неверный FEN.', recordingReplay: 'Запись видео…', replayUnavailable: 'Запись недоступна в этом браузере.', replayDownloaded: 'Видео сохранено!' },
    watch: { title: 'Прямой эфир', subtitle: 'Текущие партии Sah и трансляции турниров Lichess.', refresh: 'Обновить', activeSahGames: 'Активные партии Sah', noLiveGames: 'Сейчас нет активных онлайн-партий — начните быструю игру!', openInAnalyze: 'Открыть в анализе', tournamentBroadcasts: 'Трансляции турниров (Lichess)', followBroadcast: 'Смотреть трансляцию' },
    community: { title: 'Сообщество', subtitle: 'Рейтинги, друзья, клубы с голосованием и личная статистика.', leaderboards: 'Лидеры', friends: 'Друзья', clubsVote: 'Клубы и голос', insights: 'Статистика', yourFriends: 'Ваши друзья', addPlayersHint: 'Добавляйте игроков из списка.', signInFriendsHint: 'Войдите, чтобы добавлять друзей.', suggestedPlayers: 'Рекомендуемые игроки', newClubPlaceholder: 'Название нового клуба…', createClub: 'Создать клуб', clubCreated: 'Клуб создан!', members: 'участн.', activeVoteChess: 'Активное голосование', personalInsights: 'Личная статистика', signInInsightsHint: 'Войдите, чтобы увидеть статистику.', winRate: 'Победы', wdl: 'В / Н / П', puzzlesSolved: 'Решено задач' },
    settings: {
      title: 'Настройки и тарифы', subtitle: 'Темы (Высокий контраст бесплатно), фигуры Staunton и Merida, 9 языков и голосовое управление.',
      themeBoardTitle: 'Тема и стиль доски', appTheme: 'Тема приложения', darkObsidian: 'Тёмный обсидиан', amoledBlack: 'AMOLED чёрная', lightClassic: 'Светлая классика', highContrast: 'Высокий контраст',
      boardPalette: 'Цвета доски', pieceSet: 'Набор фигур',
      languageTitle: 'Языковой пакет и голос (9 языков)', languageDesc: 'Переводит весь интерфейс, голосовые команды и озвучку ходов.',
      accessibilityTitle: 'Доступность для незрячих и слабовидящих', accessibilityDesc: 'Высокий контраст WCAG AAA (бесплатно), постоянное голосовое управление, неспешная озвучка и клавиатура.',
      voiceControl: 'Голосовое управление (Микрофон)', voiceControlDesc: 'Остаётся включённым до нажатия кнопки или команды «выключить голос».', voiceUnsupportedNote: 'Микрофон браузера недоступен — текстовый ввод работает всегда.',
      spokenMoves: 'Озвучка ходов и доски (TTS)', spokenMovesDesc: 'Автоматически озвучивает каждый ход, ответ соперника, шах, взятие и зевок с паузой.',
      speechRate: 'Скорость речи', speechSlow: 'Медленно (0.75×)', speechNormal: 'Чётко (0.9×)', speechFast: 'Быстро (1.05×)',
      moveSpeechPause: 'Пауза после озвучки хода', moveSpeechPauseDesc: 'Дополнительное время после озвучки перед ответным ходом бота.',
      pauseShort: 'Короткая (0.8с)', pauseMedium: 'Комфортная (1.4с)', pauseLong: 'Длинная (2.4с)',
      keyboardNav: 'Клавиатура: Стрелки — фокус, Enter — ход, V — микрофон, R — доска.',
      replaySplash: 'Повторить 5с заставку', gameplayControls: 'Управление игрой', soundEffects: 'Реалистичные звуки дерева',
      moveInput: 'Ввод ходов', dragAndTap: 'Перетаскивание и клик', dragOnly: 'Только перетаскивание', tapOnly: 'Только клик', moveOnRelease: 'При отпускании',
      enablePremoves: 'Множественные предходы', showCoordinates: 'Координаты доски', highlightLegal: 'Подсветка ходов', zenFocusMode: 'Режим Дзен',
      liveBoardPreview: 'Предпросмотр доски', rightClickArrows: 'Правый клик и перетаскивание рисуют стрелки.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Офлайн)', stockfishOfflineDesc: 'WASM-движок 1,76 МБ кэшируется офлайн для анализа, разбора и ботов.',
      engineReadyCached: '✓ Движок готов и кэширован', loadingWasm: 'Загрузка WASM…', preloadStockfish: 'Предзагрузить Stockfish 19',
      demoTierTitle: 'Переключатель тарифов (Free / Plus / Pro)', demoTierDesc: 'Игра, Высокий контраст, задачи, 9 языков и локальный анализ всегда бесплатны.',
      activeTierBadge: '✓ Активный тариф', switchTo: 'Переключить на',
      palettes: { emerald: 'Изумруд', walnut: 'Орех', 'high-contrast': 'Высокий контраст (Бесплатно)', slate: 'Сланец', ice: 'Лёд', mahogany: 'Красное дерево' },
      pieces: { staunton: 'Стаунтон', merida: 'Мерида', modern: 'Модерн', classic: 'Классика', minimal: 'Минимал' },
    },
    speech: { yourTurn: 'Ваш ход.', whiteToMove: 'Ход белых.', blackToMove: 'Ход чёрных.', check: 'Шах!', checkmate: 'Мат!', draw: 'Ничья.', captures: 'бьёт на', movesTo: 'на', castlesKing: 'Короткая рокировка', castlesQueen: 'Длинная рокировка', blunderWarning: 'Зевок! Лучший ход был', voiceOnAnnounce: 'Голосовое управление включено. Скажите выключить голос для остановки.', voiceOffAnnounce: 'Голосовое управление выключено.', noMovesYet: 'Начальная позиция, ходов ещё не было.', pieces: { p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король' } },
  },

  zh: {
    code: 'zh', locale: 'zh-CN', nativeName: '中文', flag: '🇨🇳',
    nav: { play: '对弈', puzzles: '战术题', learn: '学习', analyze: '分析', watch: '观战', community: '社区', settings: '设置' },
    common: { signInGoogle: '使用 Google 登录', signIn: '登录', signOut: '退出', activeTier: '当前套餐', exitZen: '退出专注', back: '返回', start: '开始', white: '白方', black: '黑方', undo: '悔棋', flip: '翻转棋盘', resign: '认输', draw: '和棋', newGame: '新对局', hint: '提示', freeAllTiers: '所有套餐永久免费', sf19Ready: 'SF19 离线就绪', sf19Offline: '离线引擎', close: '关闭', cancel: '取消', retry: '重试', next: '下一题', pause: '暂停', reset: '重置', send: '发送', add: '添加', joined: '已加入', join: '加入', all: '全部', on: '开', off: '关', live: '直播', score: '得分', rating: '等级分', games: '对局', moves: '着法', best: '最佳', you: '你' },
    auth: { title: '登录 Sah', subtitle: '保存对局、追踪等级分、创建棋谱研究、加入俱乐部和锦标赛并跨设备同步。', openingGoogle: '正在打开 Google 登录…', waitingBrowser: '请在浏览器中完成 Google 登录 — Sah 应用将自动登录并返回。', popupBlocked: '登录弹窗被拦截，请在完整浏览器窗口中打开并登录。', signInFailed: '登录失败', openInBrowser: '在浏览器中打开登录', offlineNote: '无需登录即可离线人机对弈、解战术题和分析对局。', handoffTitle: '登录 Sah 应用', handoffDesc: '请在下方确认您的 Google 账号，完成后将直接返回 Sah 应用。', handoffDoneTitle: '登录成功！', handoffDoneDesc: '您的 Sah 应用已完成登录，可关闭此浏览器标签页并返回 Sah。', returnToApp: '返回 Sah 应用' },
    splash: { offlineBadge: '离线 STOCKFISH 19', skip: '跳过 →', tagline: '掌控每一步棋', features: '120+ 开局从第 1 步训练 · Staunton 与 Merida · 9 语言语音控制 · 离线 Stockfish 19', crafting: '正在准备棋盘与棋子…', warming: '正在预热 Stockfish 19 WASM…', ready: '准备就绪' },
    play: {
      title: '开始下棋', subtitle: '在线匹配、离线 Stockfish 19 与 Maia 机器人、Chess960、双人对弈与棋钟。',
      quickPair: '在线快速匹配', playBots: '人机对弈 / Maia', playBotsDesc: '12 级离线 Stockfish 19 + 拟人化 Maia 机器人。',
      playOtb: '面对面对弈', playOtbDesc: '同一屏幕离线双人对弈。',
      otbClock: '线下棋钟', otbClockDesc: '全屏数字计时器，支持加秒与延时。',
      tournaments: '锦标赛', tournamentsDesc: '竞技场与瑞士制赛事。',
      chooseComputer: '选择电脑对手', startBotGame: '开始人机对局', personalities: '个性机器人与 Maia', stockfishLevels: 'Stockfish 等级 (1–12)', playAs: '执棋方：', blunderAlert: '漏着提醒',
      challengeTitle: '链接邀请好友对战', createLink: '创建链接', newLink: '新链接', join: '加入',
      typeMovePlaceholder: '输入着法（如 e2 e4 或 Nf3）…', playMoveBtn: '走棋',
      voiceListening: '语音已开（聆听中…）', voiceStart: '语音走棋', voicePaused: '语音已开（播报中…）',
      voiceOffHint: '点击按钮或说“关闭语音”即可停止。',
      voiceUnavailable: '当前环境不支持语音识别 — 请使用下方着法输入框。',
      voicePermDenied: '麦克风权限被拒绝，请允许访问麦克风。',
      voiceNoMic: '未检测到麦克风设备。',
      voiceNetworkError: '语音服务暂时不可用。',
      voiceDeactivated: '语音控制已关闭。', voiceCouldNotParse: '无法识别着法', voicePlayed: '已走',
      readBoard: '朗读棋盘', repeatMove: '重播着法',
      cancelSearch: '取消搜索', searchingOpponent: '正在匹配对手…', openSecondTab: '打开第二个标签页即可立即匹配！',
      handicap: '让子：', copied: '已复制！', shareCode: '分享', enterCode: '输入邀请码…',
      waitingFriend: '正在等待好友加入…返回应用后将自动开局。',
      createInviteDesc: '创建私人邀请码或加入现有对局。',
      gameReview: '对局复盘', gameChat: '对局聊天', sayGoodLuck: '祝对方好运！', typeMessage: '输入消息…',
      movesAppearHere: '着法将显示在这里。', rotateTop: '旋转上方棋子', acceptDraw: '接受和棋',
      playInPersonStatus: '面对面对弈', thinking: 'SF19 思考中…', toMove: '行棋',
      premovesLabel: '预走步', dismiss: '关闭', blunderBestWas: '最佳着法是', blunderDropped: '胜率下降',
      stockfishOffline: 'Stockfish 19 WASM · 100% 离线',
      clockMin: '分钟', clockInc: '+加秒', clockDelay: '延时',
      tournamentsTitle: '竞技场与瑞士制锦标赛', tournamentsSubtitle: '参加连续竞技场或固定轮次瑞士制比赛。',
      players: '名棋手', pts: '分',
    },
    puzzles: { title: '战术题训练', subtitle: '无限等级分战术题、风暴与连胜模式永久免费。', rated: '等级分', daily: '每日一题', storm: '风暴', streak: '连胜', rush3: '3分钟冲刺', survival: '生存', battle: '1v1 对战', tacticalPuzzle: '战术题', yourPuzzle: '你的题分', solved: '解出！', notBestMove: '不是最佳着法 — 再试一次！', nextPuzzle: '下一题', analyze: '分析', filterByTheme: '按主题筛选', rushLimitsTitle: '冲刺与对战限制', rushLimitsDesc: '免费版无限畅玩等级分、每日、风暴和连胜。', switchTier: '切换套餐', opp: '对手' },
    learn: { title: '学习与研究', subtitle: '120+ 开局从第 1 步训练、互动课程、棋谱研究、开局库、坐标与残局。', lessons: '课程', openingTrainer: '开局训练', studies: '研究', explorer: '开局库', coords: '坐标', endgames: '残局', searchOpeningsPlaceholder: '输入 1 个字母（如 y, d, s, e）或 ECO 编号…', trainOpening: '训练开局', trainAs: '训练执棋：', restartMove1: '从第 1 步重来', randomOpening: '随机开局', openingLibrary: '开局列表', fromMove1: '从第 1 步', ply: '半步', streak: '连胜', drillAgain: '再练一次', nextOpening: '下一个开局 →' },
    analyze: { title: '分析与对局复盘', subtitle: '无限离线分析 + 对局复盘、阶段准确度与教练点评。', loadingSf: '正在加载 Stockfish 19…', localFallback: '本地引擎', depthFast: '深度 10（快速）', depthStrong: '深度 14（强力）', depthDeep: '深度 18（深度）', engine: '引擎', importPgnFen: '导入 PGN/FEN', runGameReview: '运行对局复盘', reviewing: '复盘中', loadPgn: '加载 PGN', loadFen: '加载 FEN', boardEditor: '棋盘编辑器 / 加载 FEN', resetStart: '初始局面', startPos: '开局', prevMove: '上一步', nextMove: '下一步', endPos: '终局', replay: '录像', coachExplanations: '教练讲解', tryProDemo: '试用 Pro', topEngineLines: '引擎最佳变化', calculatingLines: '正在计算变化…', gameReview: '对局复盘', retryMistakes: '重做错着 →', whiteAccuracy: '白方准确度', blackAccuracy: '黑方准确度', estElo: '估算 Elo', opening: '开局', middlegame: '中局', endgame: '残局', movesEmpty: '在棋盘上走棋、导入 PGN 或从下方选择最近对局。', recentGames: '最近对局', startPosSummary: '初始局面 — 使用方向箭头逐步浏览着法。', pgnError: 'PGN 解析失败，请检查格式。', fenError: '无效的 FEN 字符串。', recordingReplay: '正在录制复盘视频…', replayUnavailable: '当前浏览器不支持录制。', replayDownloaded: '复盘视频已下载！' },
    watch: { title: '实时观战', subtitle: '正在进行的 Sah 实时对局以及 Lichess 公开赛事转播。', refresh: '刷新', activeSahGames: '进行中的 Sah 对局', noLiveGames: '当前暂无实时对局 — 去对弈页开启一局快速匹配吧！', openInAnalyze: '在分析中打开', tournamentBroadcasts: '赛事转播（Lichess）', followBroadcast: '观看转播' },
    community: { title: '社区', subtitle: '排行榜、好友、投票棋俱乐部与个人数据分析。', leaderboards: '排行榜', friends: '好友', clubsVote: '俱乐部与投票', insights: '数据洞察', yourFriends: '你的好友', addPlayersHint: '从列表中添好友扩充棋友圈。', signInFriendsHint: '登录后管理好友与对战记录。', suggestedPlayers: '推荐棋手', newClubPlaceholder: '新俱乐部名称…', createClub: '创建俱乐部', clubCreated: '俱乐部已创建！', members: '名成员', activeVoteChess: '进行中的投票棋', personalInsights: '个人数据洞察', signInInsightsHint: '登录查看胜率、连胜与战术题统计。', winRate: '胜率', wdl: '胜 / 和 / 负', puzzlesSolved: '已解战术题' },
    settings: {
      title: '设置与套餐', subtitle: '主题（高对比度全免费）、Staunton 与 Merida 棋子、9 种语言包与语音控制。',
      themeBoardTitle: '主题与棋盘样式', appTheme: '应用主题', darkObsidian: '深邃黑曜石', amoledBlack: 'AMOLED 纯黑', lightClassic: '经典浅色', highContrast: '高对比度',
      boardPalette: '棋盘配色', pieceSet: '棋子样式',
      languageTitle: '语言包与语音识别（9 种语言）', languageDesc: '切换整个界面语言、语音命令识别和语音播报。',
      accessibilityTitle: '视障无障碍辅助', accessibilityDesc: 'WCAG AAA 高对比度（所有套餐免费）、持续语音控制、舒缓语音播报与键盘下棋。',
      voiceControl: '语音走棋（麦克风）', voiceControlDesc: '开启后保持持续聆听，直到点击按钮或说“关闭语音”。', voiceUnsupportedNote: '浏览器麦克风不可用 — 着法输入框始终可用。',
      spokenMoves: '语音播报着法（TTS）', spokenMovesDesc: '自动朗读每一步棋、对手应着、将军、吃子和漏着警告，并留足停顿时间。',
      speechRate: '朗读语速', speechSlow: '慢速 (0.75×)', speechNormal: '清晰 (0.9×)', speechFast: '较快 (1.05×)',
      moveSpeechPause: '每步播报后停顿', moveSpeechPauseDesc: '朗读完当前着法后、对手回应前的缓冲时间。',
      pauseShort: '短 (0.8秒)', pauseMedium: '舒适 (1.4秒)', pauseLong: '加长 (2.4秒)',
      keyboardNav: '快捷键：方向键移动焦点，回车选/落子，V 麦克风，R 朗读棋盘。',
      replaySplash: '重播 5 秒启动动画', gameplayControls: '对局控制', soundEffects: '真实木质棋盘音效',
      moveInput: '走棋方式', dragAndTap: '拖拽与点击', dragOnly: '仅拖拽', tapOnly: '仅点击', moveOnRelease: '松手落子',
      enablePremoves: '启用多重预走', showCoordinates: '显示棋盘坐标', highlightLegal: '高亮合法着法', zenFocusMode: '专注模式（隐藏边栏）',
      liveBoardPreview: '棋盘实时预览', rightClickArrows: '右键拖拽可在任意棋盘上绘制箭头。',
      stockfishOfflineTitle: 'Stockfish 19 WASM（离线）', stockfishOfflineDesc: '1.76 MB 单线程 WASM 引擎离线缓存，用于深度分析、复盘和机器人。',
      engineReadyCached: '✓ 引擎已就绪并离线缓存', loadingWasm: '正在加载 WASM…', preloadStockfish: '立即预加载 Stockfish 19',
      demoTierTitle: '套餐切换演示（Free / Plus / Pro）', demoTierDesc: '核心对弈、高对比度无障碍、战术题、9 语言包与本地分析永久免费。',
      activeTierBadge: '✓ 当前套餐', switchTo: '切换到',
      palettes: { emerald: '翡翠绿', walnut: '核桃木', 'high-contrast': '高对比度（免费）', slate: '石板灰', ice: '冰蓝', mahogany: '红木' },
      pieces: { staunton: '斯汤顿', merida: '梅里达', modern: '现代', classic: '经典', minimal: '极简' },
    },
    speech: { yourTurn: '轮到你走。', whiteToMove: '轮到白方。', blackToMove: '轮到黑方。', check: '将军！', checkmate: '将杀！', draw: '和棋。', captures: '吃掉', movesTo: '到', castlesKing: '王翼易位', castlesQueen: '后翼易位', blunderWarning: '漏着警告！最佳着法是', voiceOnAnnounce: '语音控制已开启。说关闭语音即可停止。', voiceOffAnnounce: '语音控制已关闭。', noMovesYet: '初始局面，尚未行棋。', pieces: { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' } },
  },

  hi: {
    code: 'hi', locale: 'hi-IN', nativeName: 'हिन्दी', flag: '🇮🇳',
    nav: { play: 'खेलें', puzzles: 'पहेलियाँ', learn: 'सीखें', analyze: 'विश्लेषण', watch: 'देखें', community: 'समुदाय', settings: 'सेटिंग्स' },
    common: { signInGoogle: 'Google से साइन इन करें', signIn: 'साइन इन', signOut: 'साइन आउट', activeTier: 'सक्रिय प्लान', exitZen: 'ज़ेन बंद करें', back: 'वापस', start: 'शुरू करें', white: 'सफ़ेद', black: 'काला', undo: 'चाल वापस लें', flip: 'बोर्ड पलटें', resign: 'हार मानें', draw: 'ड्रॉ', newGame: 'नया खेल', hint: 'संकेत', freeAllTiers: 'सभी प्लान में मुफ़्त', sf19Ready: 'SF19 ऑफ़लाइन तैयार', sf19Offline: 'ऑफ़लाइन इंजन', close: 'बंद करें', cancel: 'रद्द करें', retry: 'पुनः प्रयास', next: 'अगला', pause: 'रोकें', reset: 'रीसेट', send: 'भेजें', add: 'जोड़ें', joined: 'जुड़े हुए', join: 'जुड़ें', all: 'सभी', on: 'चालू', off: 'बंद', live: 'लाइव', score: 'स्कोर', rating: 'रेटिंग', games: 'खेल', moves: 'चालें', best: 'सर्वश्रेष्ठ', you: 'आप' },
    auth: { title: 'Sah में साइन इन करें', subtitle: 'अपने खेल सहेजें, रेटिंग ट्रैक करें, स्टडी बनाएँ और क्लब व टूर्नामेंट में शामिल हों।', openingGoogle: 'Google साइन-इन खुल रहा है…', waitingBrowser: 'अपने ब्राउज़र में Google साइन-इन पूरा करें — Sah ऐप अपने आप साइन इन हो जाएगा।', popupBlocked: 'साइन-इन पॉपअप ब्लॉक हो गया। साइन इन करने के लिए ब्राउज़र में खोलें।', signInFailed: 'साइन-इन विफल रहा', openInBrowser: 'ब्राउज़र में साइन इन करें', offlineNote: 'बिना साइन इन किए आप बॉट्स के साथ खेल सकते हैं, पहेलियाँ हल कर सकते हैं और विश्लेषण कर सकते हैं।', handoffTitle: 'Sah ऐप में साइन इन करें', handoffDesc: 'नीचे अपने Google खाते की पुष्टि करें। साइन इन होते ही आप Sah ऐप में वापस आ जाएँगे।', handoffDoneTitle: 'साइन इन सफल!', handoffDoneDesc: 'आपका Sah ऐप अब साइन इन है। आप यह ब्राउज़र टैब बंद कर सकते हैं।', returnToApp: 'Sah ऐप पर लौटें' },
    splash: { offlineBadge: 'ऑफ़लाइन STOCKFISH 19', skip: 'छोड़ें →', tagline: 'हर चाल में माहिर बनें', features: 'चाल 1 से 120+ ओपनिंग्स · Staunton व Merida · 9 भाषाओं में वॉयस कंट्रोल · ऑफ़लाइन Stockfish 19', crafting: 'बोर्ड और मोहरे तैयार हो रहे हैं…', warming: 'Stockfish 19 WASM लोड हो रहा है…', ready: 'खेलने के लिए तैयार' },
    play: {
      title: 'शतरंज खेलें', subtitle: 'तुरंत मैचमेकिंग, ऑफ़लाइन Stockfish 19 व Maia बॉट्स, Chess960, पास एंड प्ले और घड़ी।',
      quickPair: 'त्वरित ऑनलाइन मैच', playBots: 'बॉट्स / Maia के साथ खेलें', playBotsDesc: '12 ऑफ़लाइन Stockfish 19 स्तर + Maia बॉट्स।',
      playOtb: 'आमने-सामने खेलें', playOtbDesc: 'एक ही स्क्रीन पर ऑफ़लाइन दो खिलाड़ी।',
      otbClock: 'शतरंज घड़ी', otbClockDesc: 'इंक्रीमेंट और डिले के साथ डिजिटल टाइमर।',
      tournaments: 'टूर्नामेंट', tournamentsDesc: 'एरीना और स्विस टूर्नामेंट।',
      chooseComputer: 'कंप्यूटर प्रतिद्वंद्वी चुनें', startBotGame: 'बॉट गेम शुरू करें', personalities: 'व्यक्तित्व और Maia', stockfishLevels: 'Stockfish स्तर (1–12)', playAs: 'किस तरफ खेलें:', blunderAlert: 'ब्लंडर अलर्ट',
      challengeTitle: 'लिंक से दोस्त को चुनौती दें', createLink: 'लिंक बनाएँ', newLink: 'नया लिंक', join: 'जुड़ें',
      typeMovePlaceholder: 'चाल लिखें (जैसे e2 e4 या Nf3)…', playMoveBtn: 'चाल चलें',
      voiceListening: 'वॉयस चालू (सुन रहा है…)', voiceStart: 'वॉयस चाल', voicePaused: 'वॉयस चालू (बोल रहा है…)',
      voiceOffHint: 'बंद करने के लिए बटन दबाएँ या "वॉयस बंद" कहें।',
      voiceUnavailable: 'यहाँ वॉयस पहचान उपलब्ध नहीं है — चाल बॉक्स का उपयोग करें।',
      voicePermDenied: 'माइक्रोफ़ोन की अनुमति अस्वीकृत।',
      voiceNoMic: 'कोई माइक्रोफ़ोन नहीं मिला।',
      voiceNetworkError: 'वॉयस सेवा अभी उपलब्ध नहीं है।',
      voiceDeactivated: 'वॉयस कंट्रोल बंद।', voiceCouldNotParse: 'चाल समझ नहीं आई', voicePlayed: 'चला गया',
      readBoard: 'बोर्ड सुनें', repeatMove: 'चाल दोहराएँ',
      cancelSearch: 'खोज रद्द करें', searchingOpponent: 'प्रतिद्वंद्वी खोज रहे हैं…', openSecondTab: 'तुरंत मैच के लिए दूसरा टैब खोलें!',
      handicap: 'हैंडीकैप:', copied: 'कॉपी हुआ!', shareCode: 'शेयर करें', enterCode: 'कोड लिखें…',
      waitingFriend: 'दोस्त के जुड़ने का इंतज़ार… वापस आने पर खेल शुरू हो जाएगा।',
      createInviteDesc: 'निजी आमंत्रण कोड बनाएँ या मौजूदा मैच में जुड़ें।',
      gameReview: 'गेम रिव्यू', gameChat: 'गेम चैट', sayGoodLuck: 'शुभकामनाएँ दें!', typeMessage: 'संदेश लिखें…',
      movesAppearHere: 'चालें यहाँ दिखेंगी।', rotateTop: 'ऊपर घुमाएँ', acceptDraw: 'ड्रॉ स्वीकारें',
      playInPersonStatus: 'आमने-सामने खेलें', thinking: 'SF19 सोच रहा है…', toMove: 'की चाल',
      premovesLabel: 'प्रीमूव', dismiss: 'हटाएँ', blunderBestWas: 'सर्वश्रेष्ठ चाल थी', blunderDropped: 'गिरावट',
      stockfishOffline: 'Stockfish 19 WASM · 100% ऑफ़लाइन',
      clockMin: 'मिनट', clockInc: '+बढ़त', clockDelay: 'देरी',
      tournamentsTitle: 'एरीना और स्विस टूर्नामेंट', tournamentsSubtitle: 'लगातार एरीना या स्विस टूर्नामेंट में प्रतिस्पर्धा करें।',
      players: 'खिलाड़ी', pts: 'अंक',
    },
    puzzles: { title: 'पहेलियाँ और रणनीति', subtitle: 'असीमित रेटेड पहेलियाँ, स्टॉर्म और स्ट्रीक हमेशा मुफ़्त।', rated: 'रेटेड', daily: 'दैनिक', storm: 'स्टॉर्म', streak: 'स्ट्रीक', rush3: 'रश 3मि', survival: 'सर्वाइवल', battle: 'बैटल 1v1', tacticalPuzzle: 'रणनीतिक पहेली', yourPuzzle: 'आपकी रेटिंग', solved: 'हल हो गया!', notBestMove: 'सर्वश्रेष्ठ चाल नहीं — फिर प्रयास करें!', nextPuzzle: 'अगली पहेली', analyze: 'विश्लेषण', filterByTheme: 'थीम से फ़िल्टर करें', rushLimitsTitle: 'रश और बैटल सीमा', rushLimitsDesc: 'रेटेड, दैनिक, स्टॉर्म और स्ट्रीक मुफ़्त में असीमित हैं।', switchTier: 'प्लान बदलें', opp: 'विपक्षी' },
    learn: { title: 'सीखें और अभ्यास करें', subtitle: 'चाल 1 से 120+ ओपनिंग्स, पाठ, स्टडीज़, एक्सप्लोरर, कोऑर्डिनेट्स और एंडगेम्स।', lessons: 'पाठ', openingTrainer: 'ओपनिंग ट्रेनर', studies: 'स्टडीज़', explorer: 'एक्सप्लोरर', coords: 'कोऑर्डिनेट्स', endgames: 'एंडगेम्स', searchOpeningsPlaceholder: '1 अक्षर लिखें (जैसे y, d, s, e) या ECO…', trainOpening: 'अभ्यास करें', trainAs: 'अभ्यास पक्ष:', restartMove1: 'चाल 1 से फिर शुरू', randomOpening: 'रैंडम ओपनिंग', openingLibrary: 'ओपनिंग लाइब्रेरी', fromMove1: 'चाल 1 से', ply: 'चाल संख्या', streak: 'स्ट्रीक', drillAgain: 'फिर अभ्यास करें', nextOpening: 'अगली ओपनिंग →' },
    analyze: { title: 'विश्लेषण और गेम रिव्यू', subtitle: 'असीमित ऑफ़लाइन विश्लेषण + गेम रिव्यू, चरण और कोच नोट्स।', loadingSf: 'Stockfish 19 लोड हो रहा है…', localFallback: 'लोकल इंजन', depthFast: 'गहराई 10 (तेज़)', depthStrong: 'गहराई 14 (मज़बूत)', depthDeep: 'गहराई 18 (गहरी)', engine: 'इंजन', importPgnFen: 'PGN/FEN आयात करें', runGameReview: 'गेम रिव्यू चलाएँ', reviewing: 'समीक्षा जारी', loadPgn: 'PGN लोड करें', loadFen: 'FEN लोड करें', boardEditor: 'बोर्ड एडिटर / FEN', resetStart: 'शुरुआती स्थिति', startPos: 'शुरू', prevMove: 'पिछली', nextMove: 'अगली', endPos: 'अंत', replay: 'रीप्ले', coachExplanations: 'कोच व्याख्या', tryProDemo: 'Pro डेमो आज़माएँ', topEngineLines: 'शीर्ष इंजन लाइनें', calculatingLines: 'लाइनों की गणना…', gameReview: 'गेम रिव्यू', retryMistakes: 'गलतियाँ सुधारें →', whiteAccuracy: 'सफ़ेद सटीकता', blackAccuracy: 'काला सटीकता', estElo: 'अनुमानित Elo', opening: 'ओपनिंग', middlegame: 'मिडलगेम', endgame: 'एंडगेम', movesEmpty: 'बोर्ड पर चाल चलें, PGN आयात करें या नीचे से हाल का खेल चुनें।', recentGames: 'हाल के खेल', startPosSummary: 'शुरुआती स्थिति — चालें देखने के लिए तीर दबाएँ।', pgnError: 'PGN पढ़ा नहीं जा सका।', fenError: 'अमान्य FEN स्ट्रिंग।', recordingReplay: 'रीप्ले रिकॉर्ड हो रहा है…', replayUnavailable: 'इस ब्राउज़र में रीप्ले रिकॉर्डिंग उपलब्ध नहीं।', replayDownloaded: 'रीप्ले डाउनलोड हुआ!' },
    watch: { title: 'लाइव देखें', subtitle: 'अभी चल रहे लाइव Sah गेम और Lichess टूर्नामेंट प्रसारण।', refresh: 'रीफ़्रेश', activeSahGames: 'सक्रिय Sah गेम', noLiveGames: 'अभी कोई लाइव गेम नहीं चल रहा — खेलें में जाकर मैच शुरू करें!', openInAnalyze: 'विश्लेषण में खोलें', tournamentBroadcasts: 'टूर्नामेंट प्रसारण (Lichess)', followBroadcast: 'प्रसारण देखें' },
    community: { title: 'समुदाय', subtitle: 'लीडरबोर्ड, दोस्त, वोट शतरंज क्लब और व्यक्तिगत आँकड़े।', leaderboards: 'लीडरबोर्ड', friends: 'दोस्त', clubsVote: 'क्लब और वोट', insights: 'आँकड़े', yourFriends: 'आपके दोस्त', addPlayersHint: 'सूची से खिलाड़ियों को जोड़ें।', signInFriendsHint: 'दोस्तों को ट्रैक करने के लिए साइन इन करें।', suggestedPlayers: 'सुझाए गए खिलाड़ी', newClubPlaceholder: 'नए क्लब का नाम…', createClub: 'क्लब बनाएँ', clubCreated: 'क्लब बन गया!', members: 'सदस्य', activeVoteChess: 'सक्रिय वोट शतरंज', personalInsights: 'व्यक्तिगत आँकड़े', signInInsightsHint: 'अपने आँकड़े देखने के लिए साइन इन करें।', winRate: 'जीत दर', wdl: 'जी / ड्रॉ / हा', puzzlesSolved: 'हल पहेलियाँ' },
    settings: {
      title: 'सेटिंग्स और प्लान', subtitle: 'थीम (हाई कॉन्ट्रास्ट मुफ़्त), Staunton व Merida मोहरे, 9 भाषाएँ और वॉयस कंट्रोल।',
      themeBoardTitle: 'थीम और बोर्ड स्टाइल', appTheme: 'ऐप थीम', darkObsidian: 'डार्क ओब्सीडियन', amoledBlack: 'AMOLED ब्लैक', lightClassic: 'लाइट क्लासिक', highContrast: 'हाई कॉन्ट्रास्ट',
      boardPalette: 'बोर्ड रंग', pieceSet: 'मोहरों का सेट',
      languageTitle: 'भाषा पैक और वॉयस लोकेल (9 भाषाएँ)', languageDesc: 'पूरे इंटरफ़ेस, वॉयस कमांड और बोलकर चाल सुनाने की भाषा बदलें।',
      accessibilityTitle: 'दृष्टिबाधित सुगम्यता सहायता', accessibilityDesc: 'WCAG AAA हाई कॉन्ट्रास्ट (मुफ़्त), लगातार वॉयस कंट्रोल, स्पष्ट बोलकर चाल सुनाना और कीबोर्ड।',
      voiceControl: 'वॉयस कंट्रोल (माइक्रोफ़ोन)', voiceControlDesc: 'एक बार चालू होने पर बटन दबाने या "वॉयस बंद" कहने तक चालू रहता है।', voiceUnsupportedNote: 'ब्राउज़र माइक उपलब्ध नहीं — चाल बॉक्स हमेशा काम करता है।',
      spokenMoves: 'बोलकर चाल सुनाएँ (TTS)', spokenMovesDesc: 'हर चाल, विपक्षी की चाल, चेक, कैप्चर और ब्लंडर अलर्ट को पर्याप्त विराम के साथ पढ़ता है।',
      speechRate: 'बोलने की गति', speechSlow: 'धीमी (0.75×)', speechNormal: 'स्पष्ट (0.9×)', speechFast: 'तेज़ (1.05×)',
      moveSpeechPause: 'हर चाल के बाद विराम', moveSpeechPauseDesc: 'चाल सुनाने के बाद विपक्षी की अगली चाल से पहले अतिरिक्त समय।',
      pauseShort: 'छोटा (0.8से)', pauseMedium: 'आरामदायक (1.4से)', pauseLong: 'लंबा (2.4से)',
      keyboardNav: 'कीबोर्ड: तीर से वर्ग चुनें, Enter से चलें, V माइक, R बोर्ड सुनें।',
      replaySplash: '5 सेकंड का इंट्रो फिर देखें', gameplayControls: 'गेमप्ले नियंत्रण', soundEffects: 'यथार्थवादी लकड़ी के बोर्ड की आवाज़',
      moveInput: 'चाल इनपुट', dragAndTap: 'खींचें और टैप करें', dragOnly: 'केवल खींचें', tapOnly: 'केवल टैप करें', moveOnRelease: 'छोड़ने पर चाल',
      enablePremoves: 'मल्टी-प्रीमूव चालू करें', showCoordinates: 'बोर्ड कोऑर्डिनेट्स दिखाएँ', highlightLegal: 'वैध चालें हाइलाइट करें', zenFocusMode: 'ज़ेन फ़ोकस मोड',
      liveBoardPreview: 'लाइव बोर्ड पूर्वावलोकन', rightClickArrows: 'तीर बनाने के लिए राइट-क्लिक करके खींचें।',
      stockfishOfflineTitle: 'Stockfish 19 WASM (ऑफ़लाइन)', stockfishOfflineDesc: 'विश्लेषण, गेम रिव्यू और बॉट्स के लिए ऑफ़लाइन कैश किया गया 1.76 MB WASM इंजन।',
      engineReadyCached: '✓ इंजन तैयार और ऑफ़लाइन कैश', loadingWasm: 'WASM लोड हो रहा है…', preloadStockfish: 'Stockfish 19 अभी लोड करें',
      demoTierTitle: 'डेमो प्लान स्विचर (Free / Plus / Pro)', demoTierDesc: 'मुख्य खेल, हाई कॉन्ट्रास्ट, पहेलियाँ, 9 भाषाएँ और स्थानीय विश्लेषण हमेशा मुफ़्त।',
      activeTierBadge: '✓ सक्रिय प्लान', switchTo: 'स्विच करें:',
      palettes: { emerald: 'पन्ना', walnut: 'अखरोट', 'high-contrast': 'हाई कॉन्ट्रास्ट (मुफ़्त)', slate: 'स्लेट', ice: 'बर्फ़', mahogany: 'महोगनी' },
      pieces: { staunton: 'स्टॉन्टन', merida: 'मेरिडा', modern: 'आधुनिक', classic: 'क्लासिक', minimal: 'मिनिमल' },
    },
    speech: { yourTurn: 'आपकी चाल।', whiteToMove: 'सफ़ेद की चाल।', blackToMove: 'काले की चाल।', check: 'चेक!', checkmate: 'चेकमेट!', draw: 'ड्रॉ।', captures: 'ने मारा', movesTo: 'पर', castlesKing: 'किंगसाइड कैसल', castlesQueen: 'क्वीनसाइड कैसल', blunderWarning: 'ब्लंडर अलर्ट! सबसे अच्छी चाल थी', voiceOnAnnounce: 'वॉयस कंट्रोल चालू है। बंद करने के लिए वॉयस बंद कहें।', voiceOffAnnounce: 'वॉयस कंट्रोल बंद।', noMovesYet: 'शुरुआती स्थिति, अभी कोई चाल नहीं चली।', pieces: { p: 'प्यादा', n: 'घोड़ा', b: 'ऊँट', r: 'हाथी', q: 'वज़ीर', k: 'राजा' } },
  },

  pl: {
    code: 'pl', locale: 'pl-PL', nativeName: 'Polski', flag: '🇵🇱',
    nav: { play: 'Graj', puzzles: 'Zadania', learn: 'Nauka', analyze: 'Analiza', watch: 'Oglądaj', community: 'Społeczność', settings: 'Ustawienia' },
    common: { signInGoogle: 'Zaloguj przez Google', signIn: 'Zaloguj', signOut: 'Wyloguj', activeTier: 'Aktywny plan', exitZen: 'Wyjdź z Zen', back: 'Wstecz', start: 'Start', white: 'Białe', black: 'Czarne', undo: 'Cofnij ruch', flip: 'Obróć', resign: 'Poddaj się', draw: 'Remis', newGame: 'Nowa partia', hint: 'Podpowiedź', freeAllTiers: 'DARMOWY we wszystkich planach', sf19Ready: 'SF19 Offline gotowy', sf19Offline: 'Silnik offline', close: 'Zamknij', cancel: 'Anuluj', retry: 'Ponów', next: 'Dalej', pause: 'Pauza', reset: 'Reset', send: 'Wyślij', add: 'Dodaj', joined: 'Dołączono', join: 'Dołącz', all: 'Wszystkie', on: 'WŁ', off: 'WYŁ', live: 'Na żywo', score: 'Wynik', rating: 'Ranking', games: 'Partie', moves: 'Ruchy', best: 'Najlepszy', you: 'Ty' },
    auth: { title: 'Zaloguj się do Sah', subtitle: 'Zapisuj partie, śledź ranking, twórz studia i dołączaj do klubów oraz turniejów.', openingGoogle: 'Otwieranie logowania Google…', waitingBrowser: 'Dokończ logowanie Google w przeglądarce — aplikacja Sah zaloguje Cię automatycznie.', popupBlocked: 'Okno logowania zostało zablokowane. Otwórz w pełnej przeglądarce.', signInFailed: 'Logowanie nie powiodło się', openInBrowser: 'Otwórz w przeglądarce', offlineNote: 'Możesz grać offline z botami, rozwiązywać zadania i analizować partie bez logowania.', handoffTitle: 'Zaloguj się do aplikacji Sah', handoffDesc: 'Potwierdź konto Google poniżej, aby wrócić bezpośrednio do aplikacji Sah.', handoffDoneTitle: 'Zalogowano!', handoffDoneDesc: 'Aplikacja Sah została zalogowana. Możesz zamknąć tę kartę i wrócić do Sah.', returnToApp: 'Wróć do aplikacji Sah' },
    splash: { offlineBadge: 'STOCKFISH 19 OFFLINE', skip: 'Pomiń →', tagline: 'Opanuj każdy ruch', features: '120+ debiutów od 1. ruchu · Staunton i Merida · Sterowanie głosem (9 języków) · Stockfish 19', crafting: 'Przygotowanie szachownicy…', warming: 'Ładowanie Stockfish 19 WASM…', ready: 'Gotowe do gry' },
    play: {
      title: 'Graj w szachy', subtitle: 'Szybkie kojarzenie, boty Stockfish 19 i Maia offline, Chess960, gra na 1 ekranie i zegar.',
      quickPair: 'Szybka gra online', playBots: 'Graj z botami / Maia', playBotsDesc: '12 poziomów Stockfish 19 offline + ludzkie boty Maia.',
      playOtb: 'Gra na żywo', playOtbDesc: 'Offline Pass & Play na jednym urządzeniu.',
      otbClock: 'Zegar szachowy', otbClockDesc: 'Pełnoekranowy zegar z dodawaniem i opóźnieniem.',
      tournaments: 'Turnieje', tournamentsDesc: 'Areny Blitz i turnieje szwajcarskie.',
      chooseComputer: 'Wybierz przeciwnika AI', startBotGame: 'Rozpocznij partię z botem', personalities: 'Osobowości i Maia', stockfishLevels: 'Poziomy Stockfish (1–12)', playAs: 'Graj jako:', blunderAlert: 'Alert błędu',
      challengeTitle: 'Wyzwij znajomego linkiem', createLink: 'Utwórz link', newLink: 'Nowy link', join: 'Dołącz',
      typeMovePlaceholder: 'Wpisz ruch (np. e2 e4 lub Nf3)…', playMoveBtn: 'Wykonaj ruch',
      voiceListening: 'Głos WŁ (Słucham…)', voiceStart: 'Ruch głosem', voicePaused: 'Głos WŁ (Czytam…)',
      voiceOffHint: 'Naciśnij przycisk lub powiedz „wyłącz głos”.',
      voiceUnavailable: 'Rozpoznawanie mowy niedostępne — użyj pola tekstowego.',
      voicePermDenied: 'Odmówiono dostępu do mikrofonu.',
      voiceNoMic: 'Nie wykryto mikrofonu.',
      voiceNetworkError: 'Usługa rozpoznawania mowy chwilowo niedostępna.',
      voiceDeactivated: 'Sterowanie głosem wyłączone.', voiceCouldNotParse: 'Nie rozpoznano ruchu', voicePlayed: 'Zagrano',
      readBoard: 'Czytaj szachownicę', repeatMove: 'Powtórz ruch',
      cancelSearch: 'Anuluj', searchingOpponent: 'Szukanie przeciwnika…', openSecondTab: 'Otwórz 2. kartę, aby zagrać od razu!',
      handicap: 'Handicap:', copied: 'Skopiowano!', shareCode: 'Udostępnij', enterCode: 'Wpisz kod…',
      waitingFriend: 'Czekanie na znajomego… partia zacznie się po powrocie.',
      createInviteDesc: 'Utwórz prywatny kod zaproszenia lub dołącz do gry.',
      gameReview: 'Przegląd partii', gameChat: 'Czat partii', sayGoodLuck: 'Życz powodzenia!', typeMessage: 'Napisz wiadomość…',
      movesAppearHere: 'Tutaj pojawią się ruchy.', rotateTop: 'Obróć górę', acceptDraw: 'Przyjmij remis',
      playInPersonStatus: 'Gra na jednym ekranie', thinking: 'SF19 myśli…', toMove: 'na ruchu',
      premovesLabel: 'ruchów wstępnych', dismiss: 'Zamknij', blunderBestWas: 'Najlepszy był', blunderDropped: 'strata',
      stockfishOffline: 'Stockfish 19 WASM · 100% Offline',
      clockMin: 'Min', clockInc: '+Dod', clockDelay: 'Opóźn.',
      tournamentsTitle: 'Turnieje Arena i Szwajcarskie', tournamentsSubtitle: 'Rywalizuj w ciągłych Arenach lub turniejach szwajcarskich.',
      players: 'graczy', pts: 'pkt',
    },
    puzzles: { title: 'Zadania i taktyka', subtitle: 'Nielimitowane zadania rankingowe, Storm i Streak zawsze za darmo.', rated: 'Rankingowe', daily: 'Dnia', storm: 'Storm', streak: 'Seria', rush3: 'Rush 3m', survival: 'Przetrwanie', battle: 'Bitwa 1v1', tacticalPuzzle: 'Zadanie taktyczne', yourPuzzle: 'Twój ranking', solved: 'Rozwiązane!', notBestMove: 'To nie najlepszy ruch — spróbuj ponownie!', nextPuzzle: 'Następne zadanie', analyze: 'Analizuj', filterByTheme: 'Filtruj wg motywu', rushLimitsTitle: 'Limity Rush i Bitwy', rushLimitsDesc: 'Rankingowe, Dnia, Storm i Seria są darmowe bez limitów.', switchTier: 'Zmień plan', opp: 'Rywal' },
    learn: { title: 'Nauka i studia', subtitle: '120+ debiutów od 1. ruchu, kursy, studia, eksplorator, współrzędne i końcówki.', lessons: 'Lekcje', openingTrainer: 'Trener debiutów', studies: 'Studia', explorer: 'Eksplorator', coords: 'Współrzędne', endgames: 'Końcówki', searchOpeningsPlaceholder: 'Wpisz 1 literę (np. y, d, s, e) lub kod ECO…', trainOpening: 'Trenuj debiut', trainAs: 'Trenuj jako:', restartMove1: 'Od 1. ruchu', randomOpening: 'Losowy debiut', openingLibrary: 'Biblioteka debiutów', fromMove1: 'Od 1. ruchu', ply: 'Półruch', streak: 'Seria', drillAgain: 'Ćwicz ponownie', nextOpening: 'Następny debiut →' },
    analyze: { title: 'Analiza i przegląd partii', subtitle: 'Nielimitowana analiza offline + przegląd partii, fazy i notatki trenera.', loadingSf: 'Ładowanie Stockfish 19…', localFallback: 'Lokalny silnik', depthFast: 'Głęb. 10 (Szybko)', depthStrong: 'Głęb. 14 (Silnie)', depthDeep: 'Głęb. 18 (Głęboko)', engine: 'Silnik', importPgnFen: 'Import PGN/FEN', runGameReview: 'Uruchom przegląd', reviewing: 'Analiza', loadPgn: 'Wczytaj PGN', loadFen: 'Wczytaj FEN', boardEditor: 'Edytor szachownicy / FEN', resetStart: 'Pozycja startowa', startPos: 'Początek', prevMove: 'Poprzedni', nextMove: 'Następny', endPos: 'Koniec', replay: 'Powtórka', coachExplanations: 'Wyjaśnienia trenera', tryProDemo: 'Wypróbuj Pro', topEngineLines: 'Najlepsze warianty silnika', calculatingLines: 'Obliczanie wariantów…', gameReview: 'Przegląd partii', retryMistakes: 'Popraw błędy →', whiteAccuracy: 'Dokładność białych', blackAccuracy: 'Dokładność czarnych', estElo: 'Szac. Elo', opening: 'Debiut', middlegame: 'Gra środkowa', endgame: 'Końcówka', movesEmpty: 'Wykonaj ruchy na szachownicy, zaimportuj PGN lub wybierz ostatnią partię.', recentGames: 'Ostatnie partie', startPosSummary: 'Pozycja początkowa — użyj strzałek, aby przeglądać ruchy.', pgnError: 'Nie udało się wczytać PGN.', fenError: 'Nieprawidłowy FEN.', recordingReplay: 'Nagrywanie powtórki…', replayUnavailable: 'Nagrywanie niedostępne w tej przeglądarce.', replayDownloaded: 'Powtórka pobrana!' },
    watch: { title: 'Oglądaj na żywo', subtitle: 'Trwające partie Sah oraz transmisje turniejów Lichess.', refresh: 'Odśwież', activeSahGames: 'Aktywne partie Sah', noLiveGames: 'Brak aktywnych partii — rozpocznij szybką grę w zakładce Graj!', openInAnalyze: 'Otwórz w analizie', tournamentBroadcasts: 'Transmisje turniejów (Lichess)', followBroadcast: 'Śledź transmisję' },
    community: { title: 'Społeczność', subtitle: 'Rankingi, znajomi, kluby z szachami głosowanymi i statystyki.', leaderboards: 'Rankingi', friends: 'Znajomi', clubsVote: 'Kluby i głos', insights: 'Statystyki', yourFriends: 'Twoi znajomi', addPlayersHint: 'Dodawaj graczy z katalogu.', signInFriendsHint: 'Zaloguj się, aby śledzić znajomych.', suggestedPlayers: 'Polecani gracze', newClubPlaceholder: 'Nazwa nowego klubu…', createClub: 'Utwórz klub', clubCreated: 'Klub utworzony!', members: 'członków', activeVoteChess: 'Aktywne szachy głosowane', personalInsights: 'Osobiste statystyki', signInInsightsHint: 'Zaloguj się, aby zobaczyć statystyki.', winRate: 'Wygrane', wdl: 'W / R / P', puzzlesSolved: 'Rozwiązane zadania' },
    settings: {
      title: 'Ustawienia i plany', subtitle: 'Motywy (Wysoki kontrast za darmo), figury Staunton i Merida, 9 języków i sterowanie głosem.',
      themeBoardTitle: 'Motyw i styl szachownicy', appTheme: 'Motyw aplikacji', darkObsidian: 'Ciemny obsydian', amoledBlack: 'AMOLED czerń', lightClassic: 'Jasny klasyczny', highContrast: 'Wysoki kontrast',
      boardPalette: 'Kolory szachownicy', pieceSet: 'Zestaw figur',
      languageTitle: 'Pakiet językowy i głos (9 języków)', languageDesc: 'Tłumaczy cały interfejs, rozpoznawanie głosu i lektora ruchów.',
      accessibilityTitle: 'Dostępność dla niewidomych i słabowidzących', accessibilityDesc: 'Wysoki kontrast WCAG AAA (za darmo), stałe sterowanie głosem, spokojny lektor i klawiatura.',
      voiceControl: 'Sterowanie głosem (Mikrofon)', voiceControlDesc: 'Pozostaje aktywne do kliknięcia przycisku lub komendy „wyłącz głos”.', voiceUnsupportedNote: 'Mikrofon przeglądarki niedostępny — pole tekstowe zawsze działa.',
      spokenMoves: 'Lektor ruchów i szachownicy (TTS)', spokenMovesDesc: 'Automatycznie czyta każdy ruch, odpowiedź, szach, bicie i błąd z komfortową przerwą.',
      speechRate: 'Prędkość mowy', speechSlow: 'Wolno (0,75×)', speechNormal: 'Wyraźnie (0,9×)', speechFast: 'Szybko (1,05×)',
      moveSpeechPause: 'Przerwa po przeczytaniu ruchu', moveSpeechPauseDesc: 'Dodatkowy czas po odczytaniu ruchu przed odpowiedzią przeciwnika.',
      pauseShort: 'Krótka (0,8s)', pauseMedium: 'Komfortowa (1,4s)', pauseLong: 'Długa (2,4s)',
      keyboardNav: 'Klawiatura: Strzałki — fokus, Enter — ruch, V — mikrofon, R — szachownica.',
      replaySplash: 'Powtórz 5s animację startową', gameplayControls: 'Sterowanie grą', soundEffects: 'Realistyczne dźwięki drewna',
      moveInput: 'Wprowadzanie ruchów', dragAndTap: 'Przeciągnij i dotknij', dragOnly: 'Tylko przeciąganie', tapOnly: 'Tylko dotyk', moveOnRelease: 'Po puszczeniu',
      enablePremoves: 'Wielokrotne ruchy wstępne', showCoordinates: 'Pokaż współrzędne', highlightLegal: 'Podświetlaj legalne ruchy', zenFocusMode: 'Tryb skupienia Zen',
      liveBoardPreview: 'Podgląd szachownicy', rightClickArrows: 'Prawy klik i przeciągnięcie rysuje strzałki.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Offline)', stockfishOfflineDesc: 'Silnik WASM 1,76 MB zapisany offline do analizy, przeglądu i botów.',
      engineReadyCached: '✓ Silnik gotowy i w pamięci offline', loadingWasm: 'Ładowanie WASM…', preloadStockfish: 'Załaduj Stockfish 19',
      demoTierTitle: 'Przełącznik planów (Free / Plus / Pro)', demoTierDesc: 'Gra, Wysoki kontrast, zadania, 9 języków i analiza lokalna są zawsze darmowe.',
      activeTierBadge: '✓ Aktywny plan', switchTo: 'Przełącz na',
      palettes: { emerald: 'Szmaragd', walnut: 'Orzech', 'high-contrast': 'Wysoki kontrast (Darmowy)', slate: 'Łupek', ice: 'Lód', mahogany: 'Mahoń' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Nowoczesne', classic: 'Klasyczne', minimal: 'Minimalne' },
    },
    speech: { yourTurn: 'Twój ruch.', whiteToMove: 'Ruch białych.', blackToMove: 'Ruch czarnych.', check: 'Szach!', checkmate: 'Mat!', draw: 'Remis.', captures: 'bije na', movesTo: 'na', castlesKing: 'Krótka roszada', castlesQueen: 'Długa roszada', blunderWarning: 'Uwaga, błąd! Najlepszy ruch to', voiceOnAnnounce: 'Sterowanie głosem aktywne. Powiedz wyłącz głos, aby zatrzymać.', voiceOffAnnounce: 'Sterowanie głosem wyłączone.', noMovesYet: 'Pozycja początkowa, brak ruchów.', pieces: { p: 'Pion', n: 'Skoczek', b: 'Goniec', r: 'Wieża', q: 'Hetman', k: 'Król' } },
  },

  hr: {
    code: 'hr', locale: 'hr-HR', nativeName: 'Hrvatski', flag: '🇭🇷',
    nav: { play: 'Igraj', puzzles: 'Zadaci', learn: 'Uči', analyze: 'Analiza', watch: 'Gledaj', community: 'Zajednica', settings: 'Postavke' },
    common: { signInGoogle: 'Prijava putem Googlea', signIn: 'Prijava', signOut: 'Odjava', activeTier: 'Aktivni paket', exitZen: 'Izađi iz Zena', back: 'Natrag', start: 'Pokreni', white: 'Bijeli', black: 'Crni', undo: 'Vrati potez', flip: 'Okreni', resign: 'Predaj', draw: 'Remi', newGame: 'Nova partija', hint: 'Pomoć', freeAllTiers: 'BESPLATNO u svim paketima', sf19Ready: 'SF19 Offline spreman', sf19Offline: 'Offline motor', close: 'Zatvori', cancel: 'Odustani', retry: 'Ponovi', next: 'Dalje', pause: 'Pauza', reset: 'Resetiraj', send: 'Pošalji', add: 'Dodaj', joined: 'Član', join: 'Pridruži se', all: 'Sve', on: 'UKLJ', off: 'ISKLJ', live: 'Uživo', score: 'Rezultat', rating: 'Rejting', games: 'Partije', moves: 'Potezi', best: 'Najbolji', you: 'Ti' },
    auth: { title: 'Prijava u Sah', subtitle: 'Spremi partije, prati rejting, stvaraj studije i sudjeluj u klubovima i turnirima.', openingGoogle: 'Otvaranje Google prijave…', waitingBrowser: 'Dovrši Google prijavu u pregledniku — aplikacija Sah automatski će te prijaviti.', popupBlocked: 'Prozor prijave je blokiran. Otvori u pregledniku za prijavu.', signInFailed: 'Prijava nije uspjela', openInBrowser: 'Otvori u pregledniku', offlineNote: 'Možeš igrati offline protiv botova, rješavati zadatke i analizirati bez prijave.', handoffTitle: 'Prijava u aplikaciju Sah', handoffDesc: 'Potvrdi svoj Google račun ispod kako bi se vratio izravno u aplikaciju Sah.', handoffDoneTitle: 'Prijavljen si!', handoffDoneDesc: 'Aplikacija Sah sada je prijavljena. Možeš zatvoriti ovu karticu i vratiti se u Sah.', returnToApp: 'Natrag u aplikaciju Sah' },
    splash: { offlineBadge: 'OFFLINE STOCKFISH 19', skip: 'Preskoči →', tagline: 'Savladaj svaki potez', features: '120+ otvaranja od 1. poteza · Staunton i Merida · Glasovno upravljanje (9 jezika) · Stockfish 19', crafting: 'Priprema ploče i figura…', warming: 'Učitavanje Stockfish 19 WASM…', ready: 'Spremno za igru' },
    play: {
      title: 'Igraj šah', subtitle: 'Brzo spajanje, offline Stockfish 19 i Maia botovi, Chess960, igra uživo i šahovski sat.',
      quickPair: 'Brza partija online', playBots: 'Igraj protiv botova / Maia', playBotsDesc: '12 offline Stockfish 19 razina + ljudski Maia botovi.',
      playOtb: 'Igraj uživo', playOtbDesc: 'Offline partija za dvoje na jednom zaslonu.',
      otbClock: 'Šahovski sat', otbClockDesc: 'Digitalni sat na cijelom zaslonu s dodatkom vremena.',
      tournaments: 'Turniri', tournamentsDesc: 'Arena i švicarski turniri.',
      chooseComputer: 'Odaberi računalnog protivnika', startBotGame: 'Pokreni partiju s botom', personalities: 'Osobnosti i Maia', stockfishLevels: 'Stockfish razine (1–12)', playAs: 'Igraj kao:', blunderAlert: 'Upozorenje na grubu grešku',
      challengeTitle: 'Izazovi prijatelja poveznicom', createLink: 'Stvori poveznicu', newLink: 'Nova poveznica', join: 'Pridruži se',
      typeMovePlaceholder: 'Upiši potez (npr. e2 e4 ili Nf3)…', playMoveBtn: 'Odigraj potez',
      voiceListening: 'Glas UKLJ (Slušam…)', voiceStart: 'Glasovni potez', voicePaused: 'Glas UKLJ (Čitam…)',
      voiceOffHint: 'Dodirni gumb ili reci „isključi glas“ za zaustavljanje.',
      voiceUnavailable: 'Prepoznavanje glasa ovdje nije dostupno — koristi unos poteza.',
      voicePermDenied: 'Dopuštenje za mikrofon odbijeno.',
      voiceNoMic: 'Mikrofon nije pronađen.',
      voiceNetworkError: 'Usluga prepoznavanja glasa trenutno nije dostupna.',
      voiceDeactivated: 'Glasovno upravljanje isključeno.', voiceCouldNotParse: 'Nisam prepoznao potez', voicePlayed: 'Odigrano',
      readBoard: 'Pročitaj ploču', repeatMove: 'Ponovi potez',
      cancelSearch: 'Odustani', searchingOpponent: 'Tražim protivnika…', openSecondTab: 'Otvori 2. karticu za trenutačni spoj!',
      handicap: 'Prednost:', copied: 'Kopirano!', shareCode: 'Podijeli', enterCode: 'Upiši kod…',
      waitingFriend: 'Čekam prijatelja… partija će započeti kad se vratiš.',
      createInviteDesc: 'Stvori privatni kod pozivnice ili se pridruži partiji.',
      gameReview: 'Pregled partije', gameChat: 'Razgovor', sayGoodLuck: 'Poželi sreću!', typeMessage: 'Napiši poruku…',
      movesAppearHere: 'Ovdje će se prikazivati potezi.', rotateTop: 'Okreni gornje', acceptDraw: 'Prihvati remi',
      playInPersonStatus: 'Igra uživo (Pass & Play)', thinking: 'SF19 razmišlja…', toMove: 'na potezu',
      premovesLabel: 'pretpotez(a)', dismiss: 'Zatvori', blunderBestWas: 'Najbolji je bio', blunderDropped: 'pad',
      stockfishOffline: 'Stockfish 19 WASM · 100% Offline',
      clockMin: 'Min', clockInc: '+Dod', clockDelay: 'Odg.',
      tournamentsTitle: 'Arena i švicarski turniri', tournamentsSubtitle: 'Natječi se u neprekidnim Arenama ili švicarskim turnirima.',
      players: 'igrača', pts: 'bod.',
    },
    puzzles: { title: 'Zadaci i taktika', subtitle: 'Neograničeni rejting zadaci, Storm i Streak zauvijek besplatni.', rated: 'Rejting', daily: 'Dnevni', storm: 'Storm', streak: 'Niz', rush3: 'Rush 3m', survival: 'Preživljavanje', battle: 'Dvoboj 1v1', tacticalPuzzle: 'Taktički zadatak', yourPuzzle: 'Tvoj rejting', solved: 'Riješeno!', notBestMove: 'Nije najbolji potez — pokušaj ponovno!', nextPuzzle: 'Sljedeći zadatak', analyze: 'Analiziraj', filterByTheme: 'Filtriraj po temi', rushLimitsTitle: 'Rush i Dvoboj ograničenja', rushLimitsDesc: 'Rejting, Dnevni, Storm i Niz su neograničeni besplatno.', switchTier: 'Promijeni paket', opp: 'Prot.' },
    learn: { title: 'Učenje i studije', subtitle: '120+ otvaranja od 1. poteza, lekcije, studije, istraživač otvaranja, koordinate i završnice.', lessons: 'Lekcije', openingTrainer: 'Trener otvaranja', studies: 'Studije', explorer: 'Istraživač', coords: 'Koordinate', endgames: 'Završnice', searchOpeningsPlaceholder: 'Upiši 1 slovo (npr. y, d, s, e) ili ECO kod…', trainOpening: 'Treniraj otvaranje', trainAs: 'Treniraj kao:', restartMove1: 'Ispočetka (1. potez)', randomOpening: 'Nasumično otvaranje', openingLibrary: 'Popis otvaranja', fromMove1: 'Od 1. poteza', ply: 'Polupotez', streak: 'Niz', drillAgain: 'Ponovi', nextOpening: 'Sljedeće otvaranje →' },
    analyze: { title: 'Analiza i pregled partije', subtitle: 'Neograničena offline analiza + pregled partije, faze i bilješke trenera.', loadingSf: 'Učitavanje Stockfish 19…', localFallback: 'Lokalni motor', depthFast: 'Dubina 10 (Brzo)', depthStrong: 'Dubina 14 (Jako)', depthDeep: 'Dubina 18 (Duboko)', engine: 'Motor', importPgnFen: 'Uvezi PGN/FEN', runGameReview: 'Pokreni pregled', reviewing: 'Analiza', loadPgn: 'Učitaj PGN', loadFen: 'Učitaj FEN', boardEditor: 'Uređivač ploče / FEN', resetStart: 'Početna pozicija', startPos: 'Početak', prevMove: 'Prethodni', nextMove: 'Sljedeći', endPos: 'Kraj', replay: 'Snimka', coachExplanations: 'Objašnjenja trenera', tryProDemo: 'Isprobaj Pro', topEngineLines: 'Najbolje varijante motora', calculatingLines: 'Izračun varijanti…', gameReview: 'Pregled partije', retryMistakes: 'Ispravi greške →', whiteAccuracy: 'Točnost bijelog', blackAccuracy: 'Točnost crnog', estElo: 'Procj. Elo', opening: 'Otvaranje', middlegame: 'Središnjica', endgame: 'Završnica', movesEmpty: 'Odigraj poteze na ploči, uvezi PGN ili odaberi nedavnu partiju.', recentGames: 'Nedavne partije', startPosSummary: 'Početna pozicija — koristi strelice za kretanje kroz poteze.', pgnError: 'Nije moguće učitati PGN.', fenError: 'Neispravan FEN.', recordingReplay: 'Snimanje ponovljene snimke…', replayUnavailable: 'Snimanje nije dostupno u ovom pregledniku.', replayDownloaded: 'Snimka preuzeta!' },
    watch: { title: 'Gledaj uživo', subtitle: 'Aktivne Sah partije uživo i javni prijenosi Lichess turnira.', refresh: 'Osvježi', activeSahGames: 'Aktivne Sah partije', noLiveGames: 'Trenutno nema aktivnih partija — pokreni brzu partiju u Igraj!', openInAnalyze: 'Otvori u analizi', tournamentBroadcasts: 'Prijenosi turnira (Lichess)', followBroadcast: 'Prati prijenos' },
    community: { title: 'Zajednica', subtitle: 'Ljestvice, prijatelji, klubovi s glasovnim šahom i osobna statistika.', leaderboards: 'Ljestvice', friends: 'Prijatelji', clubsVote: 'Klubovi i glas', insights: 'Statistika', yourFriends: 'Tvoji prijatelji', addPlayersHint: 'Dodaj igrače s popisa.', signInFriendsHint: 'Prijavi se za praćenje prijatelja.', suggestedPlayers: 'Predloženi igrači', newClubPlaceholder: 'Naziv novog kluba…', createClub: 'Stvori klub', clubCreated: 'Klub stvoren!', members: 'član(ova)', activeVoteChess: 'Aktivni šah glasovanjem', personalInsights: 'Osobna statistika', signInInsightsHint: 'Prijavi se za pregled statistike.', winRate: 'Pobjede', wdl: 'P / R / I', puzzlesSolved: 'Riješeni zadaci' },
    settings: {
      title: 'Postavke i paketi', subtitle: 'Teme (Visoki kontrast besplatan), Staunton i Merida figure, 9 jezika, glasovno upravljanje i pristupačnost.',
      themeBoardTitle: 'Tema i stil ploče', appTheme: 'Tema aplikacije', darkObsidian: 'Tamni opsidijan', amoledBlack: 'AMOLED crna', lightClassic: 'Svijetla klasična', highContrast: 'Visoki kontrast',
      boardPalette: 'Boje ploče', pieceSet: 'Set figura',
      languageTitle: 'Jezični paket i glas (9 jezika)', languageDesc: 'Prevodi cijelo sučelje, prepoznavanje glasovnih naredbi i čitač poteza.',
      accessibilityTitle: 'Pristupačnost za slijepe i slabovidne', accessibilityDesc: 'WCAG AAA visoki kontrast (besplatno), stalno glasovno upravljanje, jasan čitač i tipkovnica.',
      voiceControl: 'Glasovno upravljanje (Mikrofon)', voiceControlDesc: 'Ostaje uključeno dok ne pritisneš gumb ili ne kažeš „isključi glas“.', voiceUnsupportedNote: 'Mikrofon preglednika nedostupan — unos poteza uvijek radi.',
      spokenMoves: 'Govorni čitač poteza i ploče (TTS)', spokenMovesDesc: 'Automatski čita svaki potez, odgovor protivnika, šah, uzimanje i grešku s ugodnom pauzom.',
      speechRate: 'Brzina govora', speechSlow: 'Sporo (0,75×)', speechNormal: 'Jasno (0,9×)', speechFast: 'Brzo (1,05×)',
      moveSpeechPause: 'Pauza nakon izgovorenog poteza', moveSpeechPauseDesc: 'Dodatno vrijeme nakon čitanja poteza prije odgovora protivnika.',
      pauseShort: 'Kratka (0,8s)', pauseMedium: 'Ugodna (1,4s)', pauseLong: 'Duga (2,4s)',
      keyboardNav: 'Tipkovnica: Strelice pomiču fokus, Enter odabire/spušta, V mikrofon, R čita ploču.',
      replaySplash: 'Ponovi 5s uvodnu animaciju', gameplayControls: 'Kontrole igranja', soundEffects: 'Realistični zvukovi drvene ploče',
      moveInput: 'Unos poteza', dragAndTap: 'Povuci i dodirni', dragOnly: 'Samo povlačenje', tapOnly: 'Samo dodir', moveOnRelease: 'Potez pri puštanju',
      enablePremoves: 'Omogući višestruke pretpoteze', showCoordinates: 'Prikaži koordinate ploče', highlightLegal: 'Označi dopuštene poteze', zenFocusMode: 'Zen fokus način',
      liveBoardPreview: 'Pregled ploče uživo', rightClickArrows: 'Desni klik i povlačenje crta strelice na svakoj ploči.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Offline)', stockfishOfflineDesc: '1,76 MB WASM motor predmemoriran offline za analizu, pregled partije i botove.',
      engineReadyCached: '✓ Motor spreman i spremljen offline', loadingWasm: 'Učitavanje WASM…', preloadStockfish: 'Učitaj Stockfish 19 sada',
      demoTierTitle: 'Prebacivač paketa (Free / Plus / Pro)', demoTierDesc: 'Osnovna igra, Visoki kontrast, zadaci, 9 jezika i lokalna analiza uvijek su besplatni.',
      activeTierBadge: '✓ Aktivni paket', switchTo: 'Prebaci na',
      palettes: { emerald: 'Smaragd', walnut: 'Orah', 'high-contrast': 'Visoki kontrast (Besplatno)', slate: 'Škriljevac', ice: 'Led', mahogany: 'Mahagonij' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Moderne', classic: 'Klasične', minimal: 'Minimalne' },
    },
    speech: { yourTurn: 'Ti si na potezu.', whiteToMove: 'Bijeli je na potezu.', blackToMove: 'Crni je na potezu.', check: 'Šah!', checkmate: 'Šah-mat!', draw: 'Remi.', captures: 'uzima na', movesTo: 'na', castlesKing: 'Mala rokada', castlesQueen: 'Velika rokada', blunderWarning: 'Upozorenje na grešku! Najbolji potez bio je', voiceOnAnnounce: 'Glasovno upravljanje uključeno. Reci isključi glas za prekid.', voiceOffAnnounce: 'Glasovno upravljanje isključeno.', noMovesYet: 'Početna pozicija, još nema poteza.', pieces: { p: 'Pješak', n: 'Skakač', b: 'Lovac', r: 'Top', q: 'Dama', k: 'Kralj' } },
  },

  sr: {
    code: 'sr', locale: 'sr-RS', nativeName: 'Српски', flag: '🇷🇸',
    nav: { play: 'Играј', puzzles: 'Задаци', learn: 'Учи', analyze: 'Анализа', watch: 'Гледај', community: 'Заједница', settings: 'Подешавања' },
    common: { signInGoogle: 'Пријава преко Google-а', signIn: 'Пријава', signOut: 'Одјава', activeTier: 'Активни пакет', exitZen: 'Изађи из Зена', back: 'Назад', start: 'Покрени', white: 'Бели', black: 'Црни', undo: 'Врати потез', flip: 'Окрени', resign: 'Предај', draw: 'Реми', newGame: 'Нова партија', hint: 'Помоћ', freeAllTiers: 'БЕСПЛАТНО у свим пакетима', sf19Ready: 'SF19 Офлајн спреман', sf19Offline: 'Офлајн мотор', close: 'Затвори', cancel: 'Откажи', retry: 'Понови', next: 'Даље', pause: 'Пауза', reset: 'Ресетуј', send: 'Пошаљи', add: 'Додај', joined: 'Члан', join: 'Придружи се', all: 'Све', on: 'УКЉ', off: 'ИСКЉ', live: 'Уживо', score: 'Резултат', rating: 'Рејтинг', games: 'Партије', moves: 'Потези', best: 'Најбољи', you: 'Ти' },
    auth: { title: 'Пријава у Sah', subtitle: 'Сачувај партије, прати рејтинг, креирај студије и учествуј у клубовима и турнирима.', openingGoogle: 'Отварање Google пријаве…', waitingBrowser: 'Заврши Google пријаву у прегледачу — апликација Sah ће те аутоматски пријавити.', popupBlocked: 'Прозор за пријаву је блокиран. Отвори у прегледачу за пријаву.', signInFailed: 'Пријава није успела', openInBrowser: 'Отвори у прегледачу', offlineNote: 'Можеш играти офлајн против ботова, решавати задатке и анализирати без пријаве.', handoffTitle: 'Пријава у апликацију Sah', handoffDesc: 'Потврди свој Google налог испод да би се вратио директно у апликацију Sah.', handoffDoneTitle: 'Пријављен си!', handoffDoneDesc: 'Апликација Sah је сада пријављена. Можеш затворити ову картицу и вратити се у Sah.', returnToApp: 'Назад у апликацију Sah' },
    splash: { offlineBadge: 'ОФЛАЈН STOCKFISH 19', skip: 'Прескочи →', tagline: 'Савладај сваки потез', features: '120+ отварања од 1. потеза · Staunton и Merida · Гласовне команде (9 језика) · Stockfish 19', crafting: 'Припрема табле и фигура…', warming: 'Учитавање Stockfish 19 WASM…', ready: 'Спремно за игру' },
    play: {
      title: 'Играј шах', subtitle: 'Брзо спајање, офлајн Stockfish 19 и Maia ботови, Chess960, игра уживо и шаховски сат.',
      quickPair: 'Брза партија онлајн', playBots: 'Играј против ботова / Maia', playBotsDesc: '12 офлајн Stockfish 19 нивоа + људски Maia ботови.',
      playOtb: 'Играј уживо', playOtbDesc: 'Офлајн партија за двоје на једном екрану.',
      otbClock: 'Шаховски сат', otbClockDesc: 'Дигитални сат преко целог екрана са додатком.',
      tournaments: 'Турнири', tournamentsDesc: 'Арена и швајцарски турнири.',
      chooseComputer: 'Изабери рачунарског противника', startBotGame: 'Покрени партију са ботом', personalities: 'Личности и Maia', stockfishLevels: 'Stockfish нивои (1–12)', playAs: 'Играј као:', blunderAlert: 'Упозорење на грешку',
      challengeTitle: 'Изазови пријатеља линком', createLink: 'Направи линк', newLink: 'Нови линк', join: 'Придружи се',
      typeMovePlaceholder: 'Упиши потез (нпр. e2 e4 или Nf3)…', playMoveBtn: 'Одиграј потез',
      voiceListening: 'Глас УКЉ (Слушам…)', voiceStart: 'Гласовни потез', voicePaused: 'Глас УКЉ (Читам…)',
      voiceOffHint: 'Додирни дугме или реци „искључи глас“ за прекид.',
      voiceUnavailable: 'Препознавање гласа овде није доступно — користи унос потеза.',
      voicePermDenied: 'Дозвола за микрофон је одбијена.',
      voiceNoMic: 'Микрофон није пронађен.',
      voiceNetworkError: 'Услуга препознавања гласа тренутно није доступна.',
      voiceDeactivated: 'Гласовне команде искључене.', voiceCouldNotParse: 'Нисам препознао потез', voicePlayed: 'Одиграно',
      readBoard: 'Прочитај таблу', repeatMove: 'Понови потез',
      cancelSearch: 'Откажи', searchingOpponent: 'Тражим противника…', openSecondTab: 'Отвори 2. картицу за тренутни спој!',
      handicap: 'Предност:', copied: 'Копирано!', shareCode: 'Подели', enterCode: 'Упиши код…',
      waitingFriend: 'Чекам пријатеља… партија ће почети кад се вратиш.',
      createInviteDesc: 'Направи приватни код позивнице или се придружи партији.',
      gameReview: 'Преглед партије', gameChat: 'Разговор', sayGoodLuck: 'Пожели срећу!', typeMessage: 'Напиши поруку…',
      movesAppearHere: 'Овде ће се приказивати потези.', rotateTop: 'Окрени горње', acceptDraw: 'Прихвати реми',
      playInPersonStatus: 'Игра уживо (Pass & Play)', thinking: 'SF19 размишља…', toMove: 'на потезу',
      premovesLabel: 'предпотез(а)', dismiss: 'Затвори', blunderBestWas: 'Најбољи је био', blunderDropped: 'пад',
      stockfishOffline: 'Stockfish 19 WASM · 100% Офлајн',
      clockMin: 'Мин', clockInc: '+Дод', clockDelay: 'Одг.',
      tournamentsTitle: 'Арена и швајцарски турнири', tournamentsSubtitle: 'Такмичи се у непрекидним Аренама или швајцарским турнирима.',
      players: 'играча', pts: 'поена',
    },
    puzzles: { title: 'Задаци и тактика', subtitle: 'Неограничени рејтинг задаци, Storm и Streak заувек бесплатни.', rated: 'Рејтинг', daily: 'Дневни', storm: 'Storm', streak: 'Низ', rush3: 'Rush 3м', survival: 'Опстанак', battle: 'Дуел 1v1', tacticalPuzzle: 'Тактички задатак', yourPuzzle: 'Твој рејтинг', solved: 'Решено!', notBestMove: 'Није најбољи потез — покушај поново!', nextPuzzle: 'Следећи задатак', analyze: 'Анализирај', filterByTheme: 'Филтрирај по теми', rushLimitsTitle: 'Rush и Дуел ограничења', rushLimitsDesc: 'Рејтинг, Дневни, Storm и Низ су неограничени бесплатно.', switchTier: 'Промени пакет', opp: 'Прот.' },
    learn: { title: 'Учење и студије', subtitle: '120+ отварања од 1. потеза, лекције, студије, истраживач отварања, координате и завршнице.', lessons: 'Лекције', openingTrainer: 'Тренер отварања', studies: 'Студије', explorer: 'Истраживач', coords: 'Координате', endgames: 'Завршнице', searchOpeningsPlaceholder: 'Упиши 1 слово (нпр. y, d, s, e) или ECO код…', trainOpening: 'Тренирај отварање', trainAs: 'Тренирај као:', restartMove1: 'Од 1. потеза', randomOpening: 'Насумично отварање', openingLibrary: 'Листа отварања', fromMove1: 'Од 1. потеза', ply: 'Полупотез', streak: 'Низ', drillAgain: 'Понови', nextOpening: 'Следеће отварање →' },
    analyze: { title: 'Анализа и преглед партије', subtitle: 'Неограничена офлајн анализа + преглед партије, фазе и белешке тренера.', loadingSf: 'Учитавање Stockfish 19…', localFallback: 'Локални мотор', depthFast: 'Дубина 10 (Брзо)', depthStrong: 'Дубина 14 (Јако)', depthDeep: 'Дубина 18 (Дубоко)', engine: 'Мотор', importPgnFen: 'Увези PGN/FEN', runGameReview: 'Покрени преглед', reviewing: 'Анализа', loadPgn: 'Учитај PGN', loadFen: 'Учитај FEN', boardEditor: 'Уређивач табле / FEN', resetStart: 'Почетна позиција', startPos: 'Почетак', prevMove: 'Претходни', nextMove: 'Следећи', endPos: 'Крај', replay: 'Снимак', coachExplanations: 'Објашњења тренера', tryProDemo: 'Испробај Pro', topEngineLines: 'Најбоље варијанте мотора', calculatingLines: 'Израчунавање варијанти…', gameReview: 'Преглед партије', retryMistakes: 'Исправи грешке →', whiteAccuracy: 'Тачност белог', blackAccuracy: 'Тачност црног', estElo: 'Проц. Elo', opening: 'Отварање', middlegame: 'Средишњица', endgame: 'Завршница', movesEmpty: 'Одиграј потезе на табли, увези PGN или изабери недавну партију.', recentGames: 'Недавне партије', startPosSummary: 'Почетна позиција — користи стрелице за кретање кроз потезе.', pgnError: 'Није могуће учитати PGN.', fenError: 'Неисправан FEN.', recordingReplay: 'Снимање репризе…', replayUnavailable: 'Снимање није доступно у овом прегледачу.', replayDownloaded: 'Снимак преузет!' },
    watch: { title: 'Гледај уживо', subtitle: 'Активне Sah партије уживо и јавни преноси Lichess турнира.', refresh: 'Освежи', activeSahGames: 'Активне Sah партије', noLiveGames: 'Тренутно нема активних партија — покрени брзу партију у Играј!', openInAnalyze: 'Отвори у анализи', tournamentBroadcasts: 'Преноси турнира (Lichess)', followBroadcast: 'Прати пренос' },
    community: { title: 'Заједница', subtitle: 'Табеле, пријатељи, клубови са гласањем и лична статистика.', leaderboards: 'Табеле', friends: 'Пријатељи', clubsVote: 'Клубови и глас', insights: 'Статистика', yourFriends: 'Твоји пријатељи', addPlayersHint: 'Додај играче са листе.', signInFriendsHint: 'Пријави се да пратиш пријатеље.', suggestedPlayers: 'Предложени играчи', newClubPlaceholder: 'Назив новог клуба…', createClub: 'Направи клуб', clubCreated: 'Клуб направљен!', members: 'члан(ова)', activeVoteChess: 'Активни шах гласањем', personalInsights: 'Лична статистика', signInInsightsHint: 'Пријави се за преглед статистике.', winRate: 'Победе', wdl: 'П / Р / И', puzzlesSolved: 'Решени задаци' },
    settings: {
      title: 'Подешавања и пакети', subtitle: 'Теме (Високи контраст бесплатан), Staunton и Merida фигуре, 9 језика, гласовне команде и приступачност.',
      themeBoardTitle: 'Тема и стил табле', appTheme: 'Тема апликације', darkObsidian: 'Тамни опсидијан', amoledBlack: 'AMOLED црна', lightClassic: 'Светла класична', highContrast: 'Високи контраст',
      boardPalette: 'Боје табле', pieceSet: 'Сет фигура',
      languageTitle: 'Језички пакет и глас (9 језика)', languageDesc: 'Преводи цео интерфејс, препознавање гласовних команди и читач потеза.',
      accessibilityTitle: 'Приступачност за слепе и слабовиде', accessibilityDesc: 'WCAG AAA високи контраст (бесплатно), сталне гласовне команде, јасан читач и тастатура.',
      voiceControl: 'Гласовне команде (Микрофон)', voiceControlDesc: 'Остаје укључено док не притиснеш дугме или не кажеш „искључи глас“.', voiceUnsupportedNote: 'Микрофон прегледача није доступан — унос потеза увек ради.',
      spokenMoves: 'Говорни читач потеза и табле (TTS)', spokenMovesDesc: 'Аутоматски чита сваки потез, одговор противника, шах, узимање и грешку са угодном паузом.',
      speechRate: 'Брзина говора', speechSlow: 'Споро (0,75×)', speechNormal: 'Јасно (0,9×)', speechFast: 'Брзо (1,05×)',
      moveSpeechPause: 'Пауза након изговореног потеза', moveSpeechPauseDesc: 'Додатно време након читања потеза пре одговора противника.',
      pauseShort: 'Кратка (0,8с)', pauseMedium: 'Угодна (1,4с)', pauseLong: 'Дуга (2,4с)',
      keyboardNav: 'Тастатура: Стрелице померају фокус, Enter бира/спушта, V микрофон, R чита таблу.',
      replaySplash: 'Понови 5с уводну анимацију', gameplayControls: 'Контроле играња', soundEffects: 'Реалистични звукови дрвене табле',
      moveInput: 'Унос потеза', dragAndTap: 'Превуци и додирни', dragOnly: 'Само превлачење', tapOnly: 'Само додир', moveOnRelease: 'Потез при пуштању',
      enablePremoves: 'Омогући вишеструке предпотезе', showCoordinates: 'Прикажи координате табле', highlightLegal: 'Означи дозвољене потезе', zenFocusMode: 'Зен фокус режим',
      liveBoardPreview: 'Преглед табле уживо', rightClickArrows: 'Десни клик и превлачење црта стрелице на свакој табли.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Офлајн)', stockfishOfflineDesc: '1,76 MB WASM мотор кеширан офлајн за анализу, преглед партије и ботове.',
      engineReadyCached: '✓ Мотор спреман и сачуван офлајн', loadingWasm: 'Учитавање WASM…', preloadStockfish: 'Учитај Stockfish 19 сада',
      demoTierTitle: 'Пребацивач пакета (Free / Plus / Pro)', demoTierDesc: 'Основна игра, Високи контраст, задаци, 9 језика и локална анализа увек су бесплатни.',
      activeTierBadge: '✓ Активни пакет', switchTo: 'Пребаци на',
      palettes: { emerald: 'Смарагд', walnut: 'Орах', 'high-contrast': 'Високи контраст (Бесплатно)', slate: 'Шкриљац', ice: 'Лед', mahogany: 'Махагони' },
      pieces: { staunton: 'Стаунтон', merida: 'Мерида', modern: 'Модерне', classic: 'Класичне', minimal: 'Минималне' },
    },
    speech: { yourTurn: 'Ти си на потезу.', whiteToMove: 'Бели је на потезу.', blackToMove: 'Црни је на потезу.', check: 'Шах!', checkmate: 'Шах-мат!', draw: 'Реми.', captures: 'узима на', movesTo: 'на', castlesKing: 'Мала рокада', castlesQueen: 'Велика рокада', blunderWarning: 'Упозорење на грешку! Најбољи потез био је', voiceOnAnnounce: 'Гласовне команде укључене. Реци искључи глас за прекид.', voiceOffAnnounce: 'Гласовне команде искључене.', noMovesYet: 'Почетна позиција, још нема потеза.', pieces: { p: 'Пешак', n: 'Скакач', b: 'Ловац', r: 'Топ', q: 'Дама', k: 'Краљ' } },
  },

  fr: {
    code: 'fr', locale: 'fr-FR', nativeName: 'Français', flag: '🇫🇷',
    nav: { play: 'Jouer', puzzles: 'Problèmes', learn: 'Apprendre', analyze: 'Analyser', watch: 'Regarder', community: 'Communauté', settings: 'Réglages' },
    common: { signInGoogle: 'Se connecter avec Google', signIn: 'Connexion', signOut: 'Déconnexion', activeTier: 'Forfait actif', exitZen: 'Quitter Zen', back: 'Retour', start: 'Démarrer', white: 'Blancs', black: 'Noirs', undo: 'Annuler', flip: 'Inverser', resign: 'Abandonner', draw: 'Nulle', newGame: 'Nouvelle partie', hint: 'Indice', freeAllTiers: 'GRATUIT dans tous les forfaits', sf19Ready: 'SF19 hors ligne prêt', sf19Offline: 'Moteur hors ligne', close: 'Fermer', cancel: 'Annuler', retry: 'Réessayer', next: 'Suivant', pause: 'Pause', reset: 'Réinitialiser', send: 'Envoyer', add: 'Ajouter', joined: 'Inscrit', join: 'Rejoindre', all: 'Tous', on: 'ON', off: 'OFF', live: 'Direct', score: 'Score', rating: 'Classement', games: 'Parties', moves: 'Coups', best: 'Meilleur', you: 'Vous' },
    auth: { title: 'Se connecter à Sah', subtitle: 'Enregistrez vos parties, suivez votre classement, créez des études, rejoignez des clubs et tournois.', openingGoogle: 'Ouverture de Google Sign-In…', waitingBrowser: 'Terminez la connexion Google dans votre navigateur — Sah vous reconnectera automatiquement.', popupBlocked: 'La fenêtre de connexion a été bloquée. Ouvrez dans un navigateur complet pour vous connecter.', signInFailed: 'Échec de la connexion', openInBrowser: 'Ouvrir dans le navigateur', offlineNote: 'Vous pouvez jouer hors ligne contre les bots, résoudre des problèmes et analyser sans compte.', handoffTitle: 'Connexion à l’app Sah', handoffDesc: 'Confirmez votre compte Google ci-dessous pour revenir directement dans Sah.', handoffDoneTitle: 'Connecté !', handoffDoneDesc: 'Vous pouvez fermer cet onglet et retourner sur Sah.', returnToApp: 'Retourner à Sah' },
    splash: { offlineBadge: 'STOCKFISH 19 HORS LIGNE', skip: 'Passer →', tagline: 'Maîtrisez chaque coup', features: '120+ ouvertures dès le 1er coup · Staunton & Merida · Commande vocale 12 langues · Stockfish 19 hors ligne', crafting: 'Création de l’échiquier…', warming: 'Chargement de Stockfish 19 WASM…', ready: 'Prêt à jouer' },
    play: {
      title: 'Jouer aux échecs', subtitle: 'Appariement instantané, bots Stockfish 19 & Maia hors ligne, Chess960, Handicaps, Passe & Joue et pendule.',
      quickPair: 'Partie rapide en ligne', playBots: 'Jouer contre les bots / Maia', playBotsDesc: '12 niveaux Stockfish 19 hors ligne + Maia et personnalités.',
      playOtb: 'Jouer à deux', playOtbDesc: 'Passe & Joue hors ligne sur un écran avec rotation des pièces.',
      otbClock: 'Pendule d’échecs', otbClockDesc: 'Chronomètre plein écran avec incrément et délai.',
      tournaments: 'Tournois', tournamentsDesc: 'Arènes Blitz horaires et tournois suisses.',
      chooseComputer: 'Choisir l’adversaire', startBotGame: 'Lancer la partie', personalities: 'Personnalités & Maia', stockfishLevels: 'Niveaux Stockfish (1–12)', playAs: 'Jouer :', blunderAlert: 'Alerte gaffe',
      challengeTitle: 'Défier un ami par lien', createLink: 'Créer un lien', newLink: 'Nouveau lien', join: 'Rejoindre',
      typeMovePlaceholder: 'Tapez un coup (ex. e2 e4 ou Nf3)…', playMoveBtn: 'Jouer',
      voiceListening: 'Voix ON (Écoute…)', voiceStart: 'Coup vocal', voicePaused: 'Voix ON (Parole…)',
      voiceOffHint: 'Touchez le bouton ou dites "voice off" pour arrêter.',
      voiceUnavailable: 'Reconnaissance vocale indisponible — utilisez la zone de saisie.',
      voicePermDenied: 'Autorisation micro refusée.', voiceNoMic: 'Aucun microphone détecté.',
      voiceNetworkError: 'Service vocal indisponible.', voiceDeactivated: 'Commande vocale désactivée.',
      voiceCouldNotParse: 'Coup non compris', voicePlayed: 'Joué',
      readBoard: 'Lire l’échiquier', repeatMove: 'Répéter',
      cancelSearch: 'Annuler', searchingOpponent: 'Recherche d’adversaire…', openSecondTab: 'Ouvrez un 2e onglet pour jouer tout de suite !',
      handicap: 'Handicap :', copied: 'Copié !', shareCode: 'Partager', enterCode: 'Code…',
      waitingFriend: 'En attente de votre ami…', createInviteDesc: 'Créez un code privé ou rejoignez un match.',
      gameReview: 'Bilan de partie', gameChat: 'Discussion', sayGoodLuck: 'Bonne chance !', typeMessage: 'Écrire un message…',
      movesAppearHere: 'Les coups apparaîtront ici.', rotateTop: 'Pivoter haut', acceptDraw: 'Accepter la nulle',
      playInPersonStatus: 'Jeu à deux (Passe & Joue)', thinking: 'SF19 réfléchit…', toMove: 'au trait',
      premovesLabel: 'précoup(s)', dismiss: 'Fermer', blunderBestWas: 'Meilleur était', blunderDropped: 'a perdu',
      stockfishOffline: 'Stockfish 19 WASM · 100% hors ligne',
      clockMin: 'Min', clockInc: '+Inc', clockDelay: 'Délai',
      tournamentsTitle: 'Tournois Arène & Suisse', tournamentsSubtitle: 'Jouez des arènes continues ou des rondes suisses.',
      players: 'joueurs', pts: 'pts',
    },
    puzzles: { title: 'Problèmes & Tactique', subtitle: 'Problèmes classés, Storm & Streak gratuits à vie — plus Rush & Duel 1v1.', rated: 'Classé', daily: 'Du jour', storm: 'Storm', streak: 'Série', rush3: 'Rush 3m', survival: 'Survie', battle: 'Duel 1v1', tacticalPuzzle: 'Problème tactique', yourPuzzle: 'Votre Elo', solved: 'Résolu !', notBestMove: 'Pas le meilleur coup — réessayez !', nextPuzzle: 'Suivant', analyze: 'Analyser', filterByTheme: 'Filtrer par thème', rushLimitsTitle: 'Limites Rush & Duel', rushLimitsDesc: 'Classé, Jour, Storm & Série sont gratuits. Plus débloque Rush & Duel illimités.', switchTier: 'Changer', opp: 'Adv' },
    learn: { title: 'Apprendre & Étudier', subtitle: '120+ ouvertures dès le 1er coup, leçons, études, explorateur, coordonnées et finales.', lessons: 'Leçons', openingTrainer: 'Ouvertures', studies: 'Études', explorer: 'Explorateur', coords: 'Coordonnées', endgames: 'Finales', searchOpeningsPlaceholder: 'Tapez 1 lettre ou un code ECO…', trainOpening: 'Entraîner', trainAs: 'Avec :', restartMove1: 'Recommencer', randomOpening: 'Aléatoire', openingLibrary: 'Bibliothèque', fromMove1: 'Depuis coup 1', ply: 'Demi-coup', streak: 'Série', drillAgain: 'Refaire', nextOpening: 'Suivante →' },
    analyze: { title: 'Analyse & Bilan', subtitle: 'Analyse hors ligne illimitée + bilan, phases et notes du coach.', loadingSf: 'Chargement Stockfish 19…', localFallback: 'Moteur local', depthFast: 'Prof. 10 (Rapide)', depthStrong: 'Prof. 14 (Fort)', depthDeep: 'Prof. 18 (Profond)', engine: 'Moteur', importPgnFen: 'Importer PGN/FEN', runGameReview: 'Lancer le bilan', reviewing: 'Analyse', loadPgn: 'Charger PGN', loadFen: 'Charger FEN', boardEditor: 'Éditeur / Charger FEN', resetStart: 'Départ', startPos: 'Début', prevMove: 'Préc.', nextMove: 'Suiv.', endPos: 'Fin', replay: 'Replay', coachExplanations: 'Explications du coach', tryProDemo: 'Essayer Pro', topEngineLines: 'Meilleures lignes', calculatingLines: 'Calcul…', gameReview: 'Bilan de partie', retryMistakes: 'Revoir erreurs →', whiteAccuracy: 'Précision Blancs', blackAccuracy: 'Précision Noirs', estElo: 'Elo est.', opening: 'Ouverture', middlegame: 'Milieu', endgame: 'Finale', movesEmpty: 'Jouez sur l’échiquier, importez un PGN ou choisissez une partie récente.', recentGames: 'Parties récentes', startPosSummary: 'Position initiale — utilisez les flèches pour avancer.', pgnError: 'PGN invalide.', fenError: 'FEN invalide.', recordingReplay: 'Enregistrement du replay…', replayUnavailable: 'Replay indisponible dans ce navigateur.', replayDownloaded: 'Replay téléchargé !' },
    watch: { title: 'En direct', subtitle: 'Parties Sah en cours et retransmissions publiques Lichess.', refresh: 'Actualiser', activeSahGames: 'Parties Sah actives', noLiveGames: 'Aucune partie en direct pour l’instant.', openInAnalyze: 'Ouvrir en analyse', tournamentBroadcasts: 'Retransmissions (Lichess)', followBroadcast: 'Suivre' },
    community: { title: 'Communauté', subtitle: 'Classements, amis, clubs avec échecs par vote et statistiques.', leaderboards: 'Classements', friends: 'Amis', clubsVote: 'Clubs & Vote', insights: 'Statistiques', yourFriends: 'Vos amis', addPlayersHint: 'Ajoutez des joueurs.', signInFriendsHint: 'Connectez-vous pour suivre vos amis.', suggestedPlayers: 'Joueurs suggérés', newClubPlaceholder: 'Nom du club…', createClub: 'Créer', clubCreated: 'Club créé !', members: 'membre(s)', activeVoteChess: 'Partie par vote', personalInsights: 'Statistiques perso', signInInsightsHint: 'Connectez-vous pour vos stats complètes.', winRate: 'Victoires', wdl: 'V / N / D', puzzlesSolved: 'Problèmes résolus' },
    settings: {
      title: 'Réglages & Forfaits', subtitle: 'Thèmes (contraste élevé gratuit), pièces Staunton & Merida, 12 langues et accessibilité.',
      themeBoardTitle: 'Thème & Échiquier', appTheme: 'Thème', darkObsidian: 'Obsidienne', amoledBlack: 'Noir AMOLED', lightClassic: 'Clair', highContrast: 'Contraste élevé',
      boardPalette: 'Palette', pieceSet: 'Pièces',
      languageTitle: 'Langue & Voix (12 langues)', languageDesc: 'Traduit l’interface, la commande vocale et la lecture des coups.',
      accessibilityTitle: 'Accessibilité malvoyants', accessibilityDesc: 'Contraste WCAG AAA gratuit, voix continue et lecture des coups.',
      voiceControl: 'Contrôle vocal (Micro)', voiceControlDesc: 'Reste actif jusqu’à désactivation.', voiceUnsupportedNote: 'Micro indisponible — la saisie texte fonctionne toujours.',
      spokenMoves: 'Lecture vocale (TTS)', spokenMovesDesc: 'Lit chaque coup, échec, prise et alerte gaffe.',
      speechRate: 'Vitesse vocale', speechSlow: 'Lente (0.75×)', speechNormal: 'Normale (0.9×)', speechFast: 'Rapide (1.05×)',
      moveSpeechPause: 'Pause après chaque coup', moveSpeechPauseDesc: 'Temps laissé avant la réponse adverse.',
      pauseShort: 'Courte (0.8s)', pauseMedium: 'Confortable (1.4s)', pauseLong: 'Longue (2.4s)',
      keyboardNav: 'Raccourcis : flèches, Espace (lecture), F (inverser), H (indice).',
      replaySplash: 'Rejouer l’intro (5s)', gameplayControls: 'Contrôles de jeu', soundEffects: 'Sons d’échiquier en bois',
      moveInput: 'Saisie des coups', dragAndTap: 'Glisser & toucher', dragOnly: 'Glisser', tapOnly: 'Toucher', moveOnRelease: 'Au relâchement',
      enablePremoves: 'Activer les précoups', showCoordinates: 'Afficher les coordonnées', highlightLegal: 'Coups légaux', zenFocusMode: 'Mode Zen',
      liveBoardPreview: 'Aperçu', rightClickArrows: 'Clic droit + glisser pour tracer des flèches.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Hors ligne)', stockfishOfflineDesc: 'Moteur WASM en cache hors ligne pour l’analyse et les bots.',
      engineReadyCached: '✓ Moteur prêt & en cache', loadingWasm: 'Chargement WASM…', preloadStockfish: 'Précharger Stockfish 19',
      demoTierTitle: 'Forfait démo (Free / Plus / Pro)', demoTierDesc: 'Jeu, contraste élevé, 12 langues et analyse locale restent gratuits.',
      activeTierBadge: '✓ Forfait actif', switchTo: 'Passer à',
      palettes: { emerald: 'Émeraude', walnut: 'Noyer', 'high-contrast': 'Contraste élevé', slate: 'Ardoise', ice: 'Glace', mahogany: 'Acajou' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Moderne', classic: 'Classique', minimal: 'Minimal' },
    },
    speech: { yourTurn: 'À vous.', whiteToMove: 'Aux Blancs.', blackToMove: 'Aux Noirs.', check: 'Échec !', checkmate: 'Échec et mat !', draw: 'Nulle.', captures: 'prend sur', movesTo: 'en', castlesKing: 'Petit roque', castlesQueen: 'Grand roque', blunderWarning: 'Attention gaffe ! Meilleur coup :', voiceOnAnnounce: 'Commande vocale active.', voiceOffAnnounce: 'Commande vocale arrêtée.', noMovesYet: 'Position initiale.', pieces: { p: 'Pion', n: 'Cavalier', b: 'Fou', r: 'Tour', q: 'Dame', k: 'Roi' } },
  },

  es: {
    code: 'es', locale: 'es-ES', nativeName: 'Español', flag: '🇪🇸',
    nav: { play: 'Jugar', puzzles: 'Problemas', learn: 'Aprender', analyze: 'Analizar', watch: 'Ver', community: 'Comunidad', settings: 'Ajustes' },
    common: { signInGoogle: 'Entrar con Google', signIn: 'Entrar', signOut: 'Salir', activeTier: 'Plan activo', exitZen: 'Salir Zen', back: 'Atrás', start: 'Iniciar', white: 'Blancas', black: 'Negras', undo: 'Deshacer', flip: 'Girar', resign: 'Rendirse', draw: 'Tablas', newGame: 'Nueva partida', hint: 'Pista', freeAllTiers: 'GRATIS en todos los planes', sf19Ready: 'SF19 sin conexión', sf19Offline: 'Motor local', close: 'Cerrar', cancel: 'Cancelar', retry: 'Reintentar', next: 'Siguiente', pause: 'Pausa', reset: 'Reiniciar', send: 'Enviar', add: 'Añadir', joined: 'Unido', join: 'Unirse', all: 'Todos', on: 'ON', off: 'OFF', live: 'Directo', score: 'Puntos', rating: 'Elo', games: 'Partidas', moves: 'Jugadas', best: 'Mejor', you: 'Tú' },
    auth: { title: 'Entrar en Sah', subtitle: 'Guarda partidas, sigue tu Elo, crea estudios y únete a clubes y torneos.', openingGoogle: 'Abriendo Google Sign-In…', waitingBrowser: 'Completa el acceso en tu navegador — volverás automáticamente a Sah.', popupBlocked: 'Ventana bloqueada. Abre en un navegador completo.', signInFailed: 'Error al entrar', openInBrowser: 'Abrir en navegador', offlineNote: 'Puedes jugar sin conexión contra bots, resolver problemas y analizar sin iniciar sesión.', handoffTitle: 'Acceso a Sah', handoffDesc: 'Confirma tu cuenta Google abajo para volver a Sah.', handoffDoneTitle: '¡Conectado!', handoffDoneDesc: 'Ya puedes cerrar esta pestaña y volver a Sah.', returnToApp: 'Volver a Sah' },
    splash: { offlineBadge: 'STOCKFISH 19 OFFLINE', skip: 'Saltar →', tagline: 'Domina cada jugada', features: '120+ aperturas · Staunton & Merida · Control por voz 12 idiomas · Stockfish 19 sin conexión', crafting: 'Preparando tablero…', warming: 'Cargando Stockfish 19 WASM…', ready: 'Listo para jugar' },
    play: {
      title: 'Jugar al ajedrez', subtitle: 'Emparejamiento online, bots Stockfish 19 y Maia offline, Chess960, ventajas, dos jugadores y reloj.',
      quickPair: 'Partida rápida', playBots: 'Jugar contra bots / Maia', playBotsDesc: '12 niveles de Stockfish 19 offline + Maia y personalidades.',
      playOtb: 'En persona', playOtbDesc: 'Dos jugadores en la misma pantalla con rotación superior.',
      otbClock: 'Reloj de ajedrez', otbClockDesc: 'Temporizador digital con incremento y retardo.',
      tournaments: 'Torneos', tournamentsDesc: 'Arenas Blitz y torneos suizos.',
      chooseComputer: 'Elige oponente', startBotGame: 'Iniciar partida', personalities: 'Personalidades y Maia', stockfishLevels: 'Niveles Stockfish (1–12)', playAs: 'Jugar con:', blunderAlert: 'Alerta de error',
      challengeTitle: 'Retar a un amigo', createLink: 'Crear enlace', newLink: 'Nuevo enlace', join: 'Unirse',
      typeMovePlaceholder: 'Escribe jugada (ej. e2 e4 o Nf3)…', playMoveBtn: 'Jugar',
      voiceListening: 'Voz ON (Escuchando…)', voiceStart: 'Jugada por voz', voicePaused: 'Voz ON (Hablando…)',
      voiceOffHint: 'Pulsa o di "voice off" para desactivar.',
      voiceUnavailable: 'Reconocimiento de voz no disponible — usa la caja de texto.',
      voicePermDenied: 'Permiso de micrófono denegado.', voiceNoMic: 'No se detectó micrófono.',
      voiceNetworkError: 'Servicio de voz no disponible.', voiceDeactivated: 'Voz desactivada.',
      voiceCouldNotParse: 'No se entendió', voicePlayed: 'Jugado',
      readBoard: 'Leer tablero', repeatMove: 'Repetir',
      cancelSearch: 'Cancelar', searchingOpponent: 'Buscando rival…', openSecondTab: '¡Abre otra pestaña para emparejar al instante!',
      handicap: 'Ventaja:', copied: '¡Copiado!', shareCode: 'Compartir', enterCode: 'Código…',
      waitingFriend: 'Esperando a tu amigo…', createInviteDesc: 'Crea un código privado o únete.',
      gameReview: 'Revisión', gameChat: 'Chat', sayGoodLuck: '¡Buena suerte!', typeMessage: 'Escribe un mensaje…',
      movesAppearHere: 'Las jugadas aparecerán aquí.', rotateTop: 'Girar arriba', acceptDraw: 'Aceptar tablas',
      playInPersonStatus: 'Dos jugadores (en persona)', thinking: 'SF19 pensando…', toMove: 'mueven',
      premovesLabel: 'pre-jugada(s)', dismiss: 'Cerrar', blunderBestWas: 'Mejor era', blunderDropped: 'perdió',
      stockfishOffline: 'Stockfish 19 WASM · 100% Offline',
      clockMin: 'Min', clockInc: '+Inc', clockDelay: 'Retardo',
      tournamentsTitle: 'Torneos Arena y Suizo', tournamentsSubtitle: 'Compite en arenas continuas o rondas suizas.',
      players: 'jugadores', pts: 'pts',
    },
    puzzles: { title: 'Problemas y Táctica', subtitle: 'Problemas con Elo, Storm y Racha gratis siempre — más Rush y Duelo 1v1.', rated: 'Elo', daily: 'Diario', storm: 'Storm', streak: 'Racha', rush3: 'Rush 3m', survival: 'Supervivencia', battle: 'Duelo 1v1', tacticalPuzzle: 'Problema táctico', yourPuzzle: 'Tu Elo', solved: '¡Resuelto!', notBestMove: 'No es la mejor — ¡intenta otra!', nextPuzzle: 'Siguiente', analyze: 'Analizar', filterByTheme: 'Filtrar por tema', rushLimitsTitle: 'Límites Rush y Duelo', rushLimitsDesc: 'Elo, Diario, Storm y Racha son gratis. Plus desbloquea Rush y Duelo ilimitados.', switchTier: 'Cambiar', opp: 'Rival' },
    learn: { title: 'Aprender y Estudiar', subtitle: '120+ aperturas, lecciones, estudios, explorador, coordenadas y finales.', lessons: 'Lecciones', openingTrainer: 'Aperturas', studies: 'Estudios', explorer: 'Explorador', coords: 'Coordenadas', endgames: 'Finales', searchOpeningsPlaceholder: 'Escribe 1 letra o código ECO…', trainOpening: 'Entrenar', trainAs: 'Con:', restartMove1: 'Reiniciar', randomOpening: 'Aleatoria', openingLibrary: 'Biblioteca', fromMove1: 'Desde jugada 1', ply: 'Ply', streak: 'Racha', drillAgain: 'Repetir', nextOpening: 'Siguiente →' },
    analyze: { title: 'Análisis y Revisión', subtitle: 'Análisis offline ilimitado + revisión, fases y notas del coach.', loadingSf: 'Cargando Stockfish 19…', localFallback: 'Motor local', depthFast: 'Prof. 10 (Rápido)', depthStrong: 'Prof. 14 (Fuerte)', depthDeep: 'Prof. 18 (Profundo)', engine: 'Motor', importPgnFen: 'Importar PGN/FEN', runGameReview: 'Revisar partida', reviewing: 'Revisando', loadPgn: 'Cargar PGN', loadFen: 'Cargar FEN', boardEditor: 'Editor / Cargar FEN', resetStart: 'Inicio', startPos: 'Inicio', prevMove: 'Ant.', nextMove: 'Sig.', endPos: 'Fin', replay: 'Replay', coachExplanations: 'Notas del coach', tryProDemo: 'Probar Pro', topEngineLines: 'Mejores líneas', calculatingLines: 'Calculando…', gameReview: 'Revisión', retryMistakes: 'Reintentar errores →', whiteAccuracy: 'Precisión Blancas', blackAccuracy: 'Precisión Negras', estElo: 'Elo est.', opening: 'Apertura', middlegame: 'Medio juego', endgame: 'Final', movesEmpty: 'Mueve en el tablero, importa un PGN o elige una partida reciente.', recentGames: 'Partidas recientes', startPosSummary: 'Posición inicial — usa las flechas para recorrer.', pgnError: 'PGN no válido.', fenError: 'FEN no válido.', recordingReplay: 'Grabando vídeo…', replayUnavailable: 'Grabación no disponible.', replayDownloaded: '¡Replay descargado!' },
    watch: { title: 'Ver en directo', subtitle: 'Partidas activas de Sah y retransmisiones públicas de Lichess.', refresh: 'Actualizar', activeSahGames: 'Partidas Sah activas', noLiveGames: 'No hay partidas en vivo ahora.', openInAnalyze: 'Abrir en análisis', tournamentBroadcasts: 'Retransmisiones (Lichess)', followBroadcast: 'Seguir' },
    community: { title: 'Comunidad', subtitle: 'Clasificación, amigos, clubes con votación y estadísticas.', leaderboards: 'Clasificación', friends: 'Amigos', clubsVote: 'Clubes y Voto', insights: 'Estadísticas', yourFriends: 'Tus amigos', addPlayersHint: 'Añade jugadores.', signInFriendsHint: 'Inicia sesión para seguir amigos.', suggestedPlayers: 'Jugadores sugeridos', newClubPlaceholder: 'Nombre del club…', createClub: 'Crear', clubCreated: '¡Club creado!', members: 'miembro(s)', activeVoteChess: 'Ajedrez por voto', personalInsights: 'Tus estadísticas', signInInsightsHint: 'Inicia sesión para estadísticas completas.', winRate: 'Victorias', wdl: 'V / T / D', puzzlesSolved: 'Problemas resueltos' },
    settings: {
      title: 'Ajustes y Planes', subtitle: 'Temas (Alto Contraste gratis), piezas Staunton y Merida, 12 idiomas y accesibilidad.',
      themeBoardTitle: 'Tema y tablero', appTheme: 'Tema', darkObsidian: 'Obsidiana', amoledBlack: 'Negro AMOLED', lightClassic: 'Claro', highContrast: 'Alto contraste',
      boardPalette: 'Paleta', pieceSet: 'Piezas',
      languageTitle: 'Idioma y voz (12 idiomas)', languageDesc: 'Traduce la interfaz, comandos de voz y lectura.',
      accessibilityTitle: 'Accesibilidad visual', accessibilityDesc: 'Alto contraste WCAG AAA gratis, voz continua y lectura.',
      voiceControl: 'Control por voz (Micro)', voiceControlDesc: 'Permanece activo hasta desactivarlo.', voiceUnsupportedNote: 'Micro no disponible — usa el texto.',
      spokenMoves: 'Lectura de jugadas (TTS)', spokenMovesDesc: 'Lee cada jugada, jaque, captura y error.',
      speechRate: 'Velocidad', speechSlow: 'Lenta (0.75×)', speechNormal: 'Normal (0.9×)', speechFast: 'Rápida (1.05×)',
      moveSpeechPause: 'Pausa tras cada jugada', moveSpeechPauseDesc: 'Tiempo antes de la respuesta.',
      pauseShort: 'Corta (0.8s)', pauseMedium: 'Cómoda (1.4s)', pauseLong: 'Larga (2.4s)',
      keyboardNav: 'Atajos: flechas, Espacio (auto-play), F (girar), H (pista).',
      replaySplash: 'Ver intro (5s)', gameplayControls: 'Controles de juego', soundEffects: 'Sonidos de madera',
      moveInput: 'Entrada de jugadas', dragAndTap: 'Arrastrar y tocar', dragOnly: 'Solo arrastrar', tapOnly: 'Solo tocar', moveOnRelease: 'Al soltar',
      enablePremoves: 'Activar pre-jugadas', showCoordinates: 'Mostrar coordenadas', highlightLegal: 'Jugadas legales', zenFocusMode: 'Modo Zen',
      liveBoardPreview: 'Vista previa', rightClickArrows: 'Clic derecho + arrastrar para dibujar flechas.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Offline)', stockfishOfflineDesc: 'Motor WASM en caché offline para análisis y bots.',
      engineReadyCached: '✓ Motor listo y en caché', loadingWasm: 'Cargando WASM…', preloadStockfish: 'Precargar Stockfish 19',
      demoTierTitle: 'Selector de plan (Free / Plus / Pro)', demoTierDesc: 'Juego, alto contraste, 12 idiomas y análisis local siempre gratis.',
      activeTierBadge: '✓ Plan activo', switchTo: 'Cambiar a',
      palettes: { emerald: 'Esmeralda', walnut: 'Nogal', 'high-contrast': 'Alto contraste', slate: 'Pizarra', ice: 'Hielo', mahogany: 'Caoba' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Modernas', classic: 'Clásicas', minimal: 'Mínimas' },
    },
    speech: { yourTurn: 'Tu turno.', whiteToMove: 'Mueven blancas.', blackToMove: 'Mueven negras.', check: '¡Jaque!', checkmate: '¡Jaque mate!', draw: 'Tablas.', captures: 'captura en', movesTo: 'a', castlesKing: 'Enroque corto', castlesQueen: 'Enroque largo', blunderWarning: '¡Error grave! Mejor era', voiceOnAnnounce: 'Control por voz activo.', voiceOffAnnounce: 'Control por voz desactivado.', noMovesYet: 'Posición inicial.', pieces: { p: 'Peón', n: 'Caballo', b: 'Alfil', r: 'Torre', q: 'Dama', k: 'Rey' } },
  },

  cs: {
    code: 'cs', locale: 'cs-CZ', nativeName: 'Čeština', flag: '🇨🇿',
    nav: { play: 'Hrát', puzzles: 'Úlohy', learn: 'Učit se', analyze: 'Analýza', watch: 'Sledovat', community: 'Komunita', settings: 'Nastavení' },
    common: { signInGoogle: 'Přihlásit přes Google', signIn: 'Přihlásit', signOut: 'Odhlásit', activeTier: 'Aktivní tarif', exitZen: 'Ukončit Zen', back: 'Zpět', start: 'Start', white: 'Bílý', black: 'Černý', undo: 'Vrátit', flip: 'Otočit', resign: 'Vzdát se', draw: 'Remíza', newGame: 'Nová partie', hint: 'Nápověda', freeAllTiers: 'ZDARMA ve všech tarifech', sf19Ready: 'SF19 offline připraven', sf19Offline: 'Offline engine', close: 'Zavřít', cancel: 'Zrušit', retry: 'Znovu', next: 'Další', pause: 'Pauza', reset: 'Reset', send: 'Odeslat', add: 'Přidat', joined: 'Připojen', join: 'Připojit se', all: 'Vše', on: 'ZAP', off: 'VYP', live: 'Živě', score: 'Skóre', rating: 'Elo', games: 'Partie', moves: 'Tahy', best: 'Nejlepší', you: 'Vy' },
    auth: { title: 'Přihlásit do Sah', subtitle: 'Ukládejte partie, sledujte Elo, tvořte studie a zapojte se do klubů a turnajů.', openingGoogle: 'Otevírání Google Sign-In…', waitingBrowser: 'Dokončete přihlášení v prohlížeči — Sah vás automaticky vrátí.', popupBlocked: 'Okno bylo zablokováno. Otevřete v celém prohlížeči.', signInFailed: 'Přihlášení selhalo', openInBrowser: 'Otevřít v prohlížeči', offlineNote: 'Hrát proti botům, řešit úlohy i analyzovat můžete offline bez účtu.', handoffTitle: 'Přihlášení do Sah', handoffDesc: 'Potvrďte svůj účet Google níže.', handoffDoneTitle: 'Přihlášeno!', handoffDoneDesc: 'Můžete zavřít tuto kartu a vrátit se do Sah.', returnToApp: 'Zpět do Sah' },
    splash: { offlineBadge: 'OFFLINE STOCKFISH 19', skip: 'Přeskočit →', tagline: 'Ovládněte každý tah', features: '120+ zahájení · Staunton & Merida · Hlasové ovládání 12 jazyků · Offline Stockfish 19', crafting: 'Příprava šachovnice…', warming: 'Načítání Stockfish 19 WASM…', ready: 'Připraveno ke hře' },
    play: {
      title: 'Hrát šachy', subtitle: 'Rychlé párování, offline boti Stockfish 19 & Maia, Chess960, handykap, partie na jednom zařízení a hodiny.',
      quickPair: 'Rychlá online partie', playBots: 'Hrát s boty / Maia', playBotsDesc: '12 úrovní Stockfish 19 offline + Maia a osobnosti.',
      playOtb: 'Ve dvou naživo', playOtbDesc: 'Offline hra na jedné obrazovce s otočením horních figur.',
      otbClock: 'Šachové hodiny', otbClockDesc: 'Digitální hodiny s bonifikací a prodlevou.',
      tournaments: 'Turnaje', tournamentsDesc: 'Arény v bleskovce a švýcarské turnaje.',
      chooseComputer: 'Vyberte soupeře', startBotGame: 'Začít partii', personalities: 'Osobnosti & Maia', stockfishLevels: 'Úrovně Stockfish (1–12)', playAs: 'Hrát za:', blunderAlert: 'Upozornění na chybu',
      challengeTitle: 'Vyzvat přítele odkazem', createLink: 'Vytvořit odkaz', newLink: 'Nový odkaz', join: 'Připojit',
      typeMovePlaceholder: 'Zadejte tah (např. e2 e4 nebo Nf3)…', playMoveBtn: 'Tahnout',
      voiceListening: 'Hlas ZAP (Poslech…)', voiceStart: 'Hlasový tah', voicePaused: 'Hlas ZAP (Řeč…)',
      voiceOffHint: 'Klepněte nebo řekněte "voice off".',
      voiceUnavailable: 'Rozpoznávání hlasu nedostupné — použijte textové pole.',
      voicePermDenied: 'Přístup k mikrofonu odepřen.', voiceNoMic: 'Mikrofon nenalezen.',
      voiceNetworkError: 'Hlasová služba nedostupná.', voiceDeactivated: 'Hlas vypnut.',
      voiceCouldNotParse: 'Tah nebyl rozpoznán', voicePlayed: 'Zahráno',
      readBoard: 'Přečíst desku', repeatMove: 'Zopakovat',
      cancelSearch: 'Zrušit', searchingOpponent: 'Hledání soupeře…', openSecondTab: 'Otevřete 2. kartu pro okamžitou hru!',
      handicap: 'Handykap:', copied: 'Zkopírováno!', shareCode: 'Sdílet', enterCode: 'Kód…',
      waitingFriend: 'Čekání na přítele…', createInviteDesc: 'Vytvořte kód nebo se připojte.',
      gameReview: 'Rozbor partie', gameChat: 'Chat', sayGoodLuck: 'Hodně štěstí!', typeMessage: 'Napište zprávu…',
      movesAppearHere: 'Zde se zobrazí tahy.', rotateTop: 'Otočit nahoře', acceptDraw: 'Přijmout remízu',
      playInPersonStatus: 'Hra ve dvou (naživo)', thinking: 'SF19 přemýšlí…', toMove: 'na tahu',
      premovesLabel: 'předtah(y)', dismiss: 'Zavřít', blunderBestWas: 'Nejlepší bylo', blunderDropped: 'ztratil',
      stockfishOffline: 'Stockfish 19 WASM · 100% offline',
      clockMin: 'Min', clockInc: '+Bon.', clockDelay: 'Prodleva',
      tournamentsTitle: 'Turnaje Arena a Švýcar', tournamentsSubtitle: 'Soutěžte v arénách nebo pevných kolech.',
      players: 'hráčů', pts: 'b.',
    },
    puzzles: { title: 'Úlohy a taktika', subtitle: 'Hodnocené úlohy, Storm a Série zdarma navždy — plus Rush a Duel 1v1.', rated: 'Hodnocené', daily: 'Denní', storm: 'Storm', streak: 'Série', rush3: 'Rush 3m', survival: 'Přežití', battle: 'Duel 1v1', tacticalPuzzle: 'Taktická úloha', yourPuzzle: 'Vaše Elo', solved: 'Vyřešeno!', notBestMove: 'Není nejlepší tah — zkuste znovu!', nextPuzzle: 'Další', analyze: 'Analyzovat', filterByTheme: 'Filtrovat téma', rushLimitsTitle: 'Limity Rush a Duel', rushLimitsDesc: 'Hodnocené, Denní, Storm a Série jsou zdarma. Plus odemkne neomezený Rush a Duel.', switchTier: 'Změnit', opp: 'Soupeř' },
    learn: { title: 'Učit se a studovat', subtitle: '120+ zahájení, lekce, studie, průzkumník, souřadnice a koncovky.', lessons: 'Lekce', openingTrainer: 'Zahájení', studies: 'Studie', explorer: 'Průzkumník', coords: 'Souřadnice', endgames: 'Koncovky', searchOpeningsPlaceholder: 'Zadejte 1 písmeno nebo ECO…', trainOpening: 'Trénovat', trainAs: 'Za:', restartMove1: 'Od začátku', randomOpening: 'Náhodné', openingLibrary: 'Knihovna', fromMove1: 'Od 1. tahu', ply: 'Půltah', streak: 'Série', drillAgain: 'Znovu', nextOpening: 'Další →' },
    analyze: { title: 'Analýza a rozbor', subtitle: 'Neomezená offline analýza + rozbor, fáze a poznámky trenéra.', loadingSf: 'Načítání Stockfish 19…', localFallback: 'Lokální engine', depthFast: 'Hloubka 10', depthStrong: 'Hloubka 14', depthDeep: 'Hloubka 18', engine: 'Engine', importPgnFen: 'Import PGN/FEN', runGameReview: 'Spustit rozbor', reviewing: 'Analyzuji', loadPgn: 'Načíst PGN', loadFen: 'Načíst FEN', boardEditor: 'Editor / Načíst FEN', resetStart: 'Začátek', startPos: 'Start', prevMove: 'Zpět', nextMove: 'Vpřed', endPos: 'Konec', replay: 'Replay', coachExplanations: 'Vysvětlení trenéra', tryProDemo: 'Zkusit Pro', topEngineLines: 'Nejlepší varianty', calculatingLines: 'Počítám…', gameReview: 'Rozbor partie', retryMistakes: 'Opravit chyby →', whiteAccuracy: 'Přesnost bílý', blackAccuracy: 'Přesnost černý', estElo: 'Odh. Elo', opening: 'Zahájení', middlegame: 'Střední hra', endgame: 'Koncovka', movesEmpty: 'Tahněte na desce, vložte PGN nebo vyberte nedávnou partii.', recentGames: 'Nedávné partie', startPosSummary: 'Výchozí pozice — použijte šipky.', pgnError: 'Neplatné PGN.', fenError: 'Neplatný FEN.', recordingReplay: 'Nahrávání videa…', replayUnavailable: 'Záznam nedostupný.', replayDownloaded: 'Replay stažen!' },
    watch: { title: 'Sledovat živě', subtitle: 'Aktivní partie Sah a veřejné přenosy Lichess.', refresh: 'Obnovit', activeSahGames: 'Aktivní partie Sah', noLiveGames: 'Momentálně nejsou žádné živé partie.', openInAnalyze: 'Otevřít v analýze', tournamentBroadcasts: 'Turnajové přenosy (Lichess)', followBroadcast: 'Sledovat' },
    community: { title: 'Komunita', subtitle: 'Žebříčky, přátelé, kluby s hlasováním a statistiky.', leaderboards: 'Žebříčky', friends: 'Přátelé', clubsVote: 'Kluby a hlas', insights: 'Statistiky', yourFriends: 'Vaši přátelé', addPlayersHint: 'Přidejte hráče.', signInFriendsHint: 'Přihlaste se pro přátele.', suggestedPlayers: 'Doporučení hráči', newClubPlaceholder: 'Název klubu…', createClub: 'Vytvořit', clubCreated: 'Klub vytvořen!', members: 'člen(ů)', activeVoteChess: 'Hlasovací šachy', personalInsights: 'Osobní statistiky', signInInsightsHint: 'Přihlaste se pro úplné statistiky.', winRate: 'Výhry', wdl: 'V / R / P', puzzlesSolved: 'Vyřešené úlohy' },
    settings: {
      title: 'Nastavení a tarify', subtitle: 'Motivy (vysoký kontrast zdarma), figurky Staunton & Merida, 12 jazyků a přístupnost.',
      themeBoardTitle: 'Motiv a šachovnice', appTheme: 'Motiv', darkObsidian: 'Obsidián', amoledBlack: 'AMOLED černá', lightClassic: 'Světlý', highContrast: 'Vysoký kontrast',
      boardPalette: 'Paleta', pieceSet: 'Figurky',
      languageTitle: 'Jazyk a hlas (12 jazyků)', languageDesc: 'Přeloží rozhraní, hlasové ovládání a čtečku tahů.',
      accessibilityTitle: 'Přístupnost pro nevidomé', accessibilityDesc: 'Vysoký kontrast WCAG AAA zdarma, hlasové ovládání a předčítání.',
      voiceControl: 'Hlasové ovládání (Mikrofon)', voiceControlDesc: 'Zůstává zapnuté do vypnutí.', voiceUnsupportedNote: 'Mikrofon nedostupný — textový vstup funguje vždy.',
      spokenMoves: 'Předčítání tahů (TTS)', spokenMovesDesc: 'Čte každý tah, šach, braní i upozornění na chybu.',
      speechRate: 'Rychlost řeči', speechSlow: 'Pomalá (0.75×)', speechNormal: 'Normální (0.9×)', speechFast: 'Rychlá (1.05×)',
      moveSpeechPause: 'Pauza po tahu', moveSpeechPauseDesc: 'Čas před odpovědí soupeře.',
      pauseShort: 'Krátká (0.8s)', pauseMedium: 'Pohodlná (1.4s)', pauseLong: 'Dlouhá (2.4s)',
      keyboardNav: 'Zkratky: šipky, Mezerník (auto-play), F (otočit), H (nápověda).',
      replaySplash: 'Přehrát úvod (5s)', gameplayControls: 'Ovládání hry', soundEffects: 'Zvuky dřevěné desky',
      moveInput: 'Zadávání tahů', dragAndTap: 'Táhnout i klepnout', dragOnly: 'Jen táhnout', tapOnly: 'Jen klepnout', moveOnRelease: 'Při puštění',
      enablePremoves: 'Povolit předtahy', showCoordinates: 'Zobrazit souřadnice', highlightLegal: 'Legální tahy', zenFocusMode: 'Režim Zen',
      liveBoardPreview: 'Náhled', rightClickArrows: 'Pravé tlačítko + táhnout kreslí šipky.',
      stockfishOfflineTitle: 'Stockfish 19 WASM (Offline)', stockfishOfflineDesc: 'WASM engine uložený offline pro analýzu a boty.',
      engineReadyCached: '✓ Engine připraven v mezipaměti', loadingWasm: 'Načítání WASM…', preloadStockfish: 'Načíst Stockfish 19',
      demoTierTitle: 'Přepínač tarifu (Free / Plus / Pro)', demoTierDesc: 'Hra, vysoký kontrast, 12 jazyků a lokální analýza zdarma.',
      activeTierBadge: '✓ Aktivní tarif', switchTo: 'Přepnout na',
      palettes: { emerald: 'Smaragd', walnut: 'Ořech', 'high-contrast': 'Vysoký kontrast', slate: 'Břidlice', ice: 'Led', mahogany: 'Mahagon' },
      pieces: { staunton: 'Staunton', merida: 'Merida', modern: 'Moderní', classic: 'Klasické', minimal: 'Minimální' },
    },
    speech: { yourTurn: 'Jste na tahu.', whiteToMove: 'Bílý na tahu.', blackToMove: 'Černý na tahu.', check: 'Šach!', checkmate: 'Šach mat!', draw: 'Remíza.', captures: 'bere na', movesTo: 'na', castlesKing: 'Malá rošáda', castlesQueen: 'Velká rošáda', blunderWarning: 'Hrubá chyba! Nejlepší tah:', voiceOnAnnounce: 'Hlas aktivní.', voiceOffAnnounce: 'Hlas vypnut.', noMovesYet: 'Výchozí pozice.', pieces: { p: 'Pěšec', n: 'Jezdec', b: 'Střelec', r: 'Věž', q: 'Dáma', k: 'Král' } },
  },
};

export const LANGUAGE_LIST: LanguagePack[] = [
  LANGUAGE_PACKS.en,
  LANGUAGE_PACKS.de,
  LANGUAGE_PACKS.it,
  LANGUAGE_PACKS.ru,
  LANGUAGE_PACKS.zh,
  LANGUAGE_PACKS.hi,
  LANGUAGE_PACKS.pl,
  LANGUAGE_PACKS.hr,
  LANGUAGE_PACKS.sr,
  LANGUAGE_PACKS.fr,
  LANGUAGE_PACKS.es,
  LANGUAGE_PACKS.cs,
];

export function getPack(code: LanguageCode): LanguagePack {
  return LANGUAGE_PACKS[code] ?? LANGUAGE_PACKS.en;
}
