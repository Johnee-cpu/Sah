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
    readBoard: string;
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
    spokenMoves: string;
    spokenMovesDesc: string;
    keyboardNav: string;
    replaySplash: string;
    gameplayControls: string;
    soundEffects: string;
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
    pieces: Record<'p' | 'n' | 'b' | 'r' | 'q' | 'k', string>;
  };
}

export const LANGUAGE_PACKS: Record<LanguageCode, LanguagePack> = {
  en: {
    code: 'en', locale: 'en-US', nativeName: 'English', flag: '🇬🇧',
    nav: { play: 'Play', puzzles: 'Puzzles', learn: 'Learn', analyze: 'Analyze', watch: 'Watch', community: 'Community', settings: 'Settings' },
    common: { signInGoogle: 'Sign in with Google', signIn: 'Sign In', signOut: 'Sign Out', activeTier: 'Active tier', exitZen: 'Exit Zen', back: 'Back', start: 'Start', white: 'White', black: 'Black', undo: 'Takeback', flip: 'Flip', resign: 'Resign', draw: 'Draw', newGame: 'New Game', hint: 'Hint', freeAllTiers: 'FREE in All Tiers', sf19Ready: 'SF19 Offline Ready', sf19Offline: 'Offline Engine' },
    play: { title: 'Play Chess', subtitle: 'Instant matchmaking, offline Stockfish 19 & Maia bots, Chess960, Odds, Pass & Play, and OTB clock.', quickPair: 'Quick Pair Online', playBots: 'Play Bots / Maia', playBotsDesc: '12 offline Stockfish 19 levels + human-like Maia & personalities.', playOtb: 'Play in Person', playOtbDesc: 'Offline Pass & Play on one screen with flip or rotate-top pieces.', otbClock: 'OTB Chess Clock', otbClockDesc: 'Full-screen digital timer with increment & delay modes.', tournaments: 'Tournaments', tournamentsDesc: 'Hourly Blitz Arenas & fixed-round Swiss events.', chooseComputer: 'Choose Computer Opponent', startBotGame: 'Start Bot Game', personalities: 'Personalities & Maia', stockfishLevels: 'Stockfish Levels (1–12)', playAs: 'Play as:', blunderAlert: 'Blunder Alert', challengeTitle: 'Challenge a Friend by Link', createLink: 'Create Link', newLink: 'New Link', join: 'Join', typeMovePlaceholder: 'Type move (e.g. e2 e4 or Nf3)…', playMoveBtn: 'Play Move', voiceListening: 'Listening…', voiceStart: 'Voice Move', readBoard: 'Read Board' },
    learn: { title: 'Learn & Study', subtitle: '120+ openings from move 1, guided courses, Studies, Opening Explorer, Coordinates & Endgames.', lessons: 'Lessons', openingTrainer: 'Opening Trainer', studies: 'Studies', explorer: 'Explorer', coords: 'Coordinates', endgames: 'Endgames', searchOpeningsPlaceholder: 'Type 1 letter (e.g. y, d, s, e) or ECO code…', trainOpening: 'Train Opening', trainAs: 'Train as:', restartMove1: 'Restart Move 1', randomOpening: 'Random Opening', openingLibrary: 'Opening Library' },
    settings: { title: 'Settings & Tiers', subtitle: 'Themes (High Contrast free in all tiers), Staunton & Merida pieces, 9 language packs, voice control & accessibility.', themeBoardTitle: 'Theme & Board Style', appTheme: 'App Theme', darkObsidian: 'Dark Obsidian', amoledBlack: 'AMOLED Black', lightClassic: 'Light Classic', highContrast: 'High Contrast', boardPalette: 'Board Palette', pieceSet: 'Piece Set', languageTitle: 'Language Pack & Voice Locale (9 Languages)', languageDesc: 'Translates the interface, voice command recognition, and spoken move reader.', accessibilityTitle: 'Blind & Vision-Impaired Accessibility', accessibilityDesc: 'WCAG AAA High Contrast (free in all tiers), voice control, spoken moves, and keyboard board play.', voiceControl: 'Voice Move Control (Microphone)', voiceControlDesc: 'Speak moves like "e2 to e4", "Knight f3", or "Castle" in your chosen language.', spokenMoves: 'Spoken Move & Board Reader (TTS)', spokenMovesDesc: 'Reads every move, check, capture, and blunder alert aloud automatically.', keyboardNav: 'Keyboard Shortcuts: Arrow keys move focus, Enter picks/drops, V toggles mic, R reads board.', replaySplash: 'Replay 5s Intro Splash', gameplayControls: 'Gameplay Controls', soundEffects: 'Realistic Wood Board Sounds' },
    speech: { yourTurn: 'Your turn.', whiteToMove: 'White to move.', blackToMove: 'Black to move.', check: 'Check!', checkmate: 'Checkmate!', draw: 'Draw.', captures: 'captures on', movesTo: 'to', castlesKing: 'Castles kingside', castlesQueen: 'Castles queenside', blunderWarning: 'Blunder alert! Best move was', pieces: { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' } },
  },
  de: {
    code: 'de', locale: 'de-DE', nativeName: 'Deutsch', flag: '🇩🇪',
    nav: { play: 'Spielen', puzzles: 'Aufgaben', learn: 'Lernen', analyze: 'Analyse', watch: 'Zusehen', community: 'Community', settings: 'Einstellungen' },
    common: { signInGoogle: 'Mit Google anmelden', signIn: 'Anmelden', signOut: 'Abmelden', activeTier: 'Aktiver Tarif', exitZen: 'Zen beenden', back: 'Zurück', start: 'Start', white: 'Weiß', black: 'Schwarz', undo: 'Zurücknehmen', flip: 'Drehen', resign: 'Aufgeben', draw: 'Remis', newGame: 'Neues Spiel', hint: 'Hinweis', freeAllTiers: 'KOSTENLOS in allen Tarifen', sf19Ready: 'SF19 Offline bereit', sf19Offline: 'Offline-Engine' },
    play: { title: 'Schach spielen', subtitle: 'Sofortige Paarung, Offline Stockfish 19 & Maia Bots, Chess960, Vorgabe, Pass & Play und Schachuhr.', quickPair: 'Schnellspiel Online', playBots: 'Gegen Bots / Maia', playBotsDesc: '12 Offline-Stockfish-Stufen + menschliche Maia-Bots.', playOtb: 'Am selben Gerät', playOtbDesc: 'Offline Pass & Play auf einem Bildschirm.', otbClock: 'Schachuhr', otbClockDesc: 'Digitale Vollbild-Uhr mit Inkrement & Verzögerung.', tournaments: 'Turniere', tournamentsDesc: 'Arena- & Schweizer-System-Turniere.', chooseComputer: 'Computergegner wählen', startBotGame: 'Bot-Spiel starten', personalities: 'Persönlichkeiten & Maia', stockfishLevels: 'Stockfish Stufen (1–12)', playAs: 'Spielen als:', blunderAlert: 'Patzer-Warnung', challengeTitle: 'Freund per Link herausfordern', createLink: 'Link erstellen', newLink: 'Neuer Link', join: 'Beitreten', typeMovePlaceholder: 'Zug eingeben (z. B. e2 e4 oder Nf3)…', playMoveBtn: 'Zug spielen', voiceListening: 'Hört zu…', voiceStart: 'Sprachzug', readBoard: 'Brett vorlesen' },
    learn: { title: 'Lernen & Studieren', subtitle: '120+ Eröffnungen ab Zug 1, Kurse, Studien, Explorer, Koordinaten & Endspiele.', lessons: 'Lektionen', openingTrainer: 'Eröffnungstrainer', studies: 'Studien', explorer: 'Explorer', coords: 'Koordinaten', endgames: 'Endspiele', searchOpeningsPlaceholder: '1 Buchstabe tippen (z. B. y, d, s, e) oder ECO…', trainOpening: 'Eröffnung trainieren', trainAs: 'Trainieren als:', restartMove1: 'Ab Zug 1 neu starten', randomOpening: 'Zufällige Eröffnung', openingLibrary: 'Eröffnungsbibliothek' },
    settings: { title: 'Einstellungen & Tarife', subtitle: 'Designs (Hoher Kontrast kostenlos), Staunton & Merida Figuren, 9 Sprachpakete & Sprachsteuerung.', themeBoardTitle: 'Design & Brettstil', appTheme: 'App-Design', darkObsidian: 'Obsidian Dunkel', amoledBlack: 'AMOLED Schwarz', lightClassic: 'Hell Klassisch', highContrast: 'Hoher Kontrast', boardPalette: 'Brettfarben', pieceSet: 'Figurensatz', languageTitle: 'Sprachpaket & Spracherkennung (9 Sprachen)', languageDesc: 'Übersetzt Oberfläche, Sprachsteuerung und Zugansage.', accessibilityTitle: 'Barrierefreiheit für Blinde & Sehbehinderte', accessibilityDesc: 'WCAG AAA Hoher Kontrast (kostenlos in allen Tarifen), Sprachsteuerung, Vorlesefunktion & Tastatur.', voiceControl: 'Sprachsteuerung (Mikrofon)', voiceControlDesc: 'Spreche Züge wie „e2 nach e4“ oder „Springer f3“.', spokenMoves: 'Zug- & Brettansage (TTS)', spokenMovesDesc: 'Liest jeden Zug, Schach, Schlagen und Patzer-Warnungen laut vor.', keyboardNav: 'Tastatur: Pfeiltasten bewegen Fokus, Enter wählt/setzt, V Mikrofon, R Brett vorlesen.', replaySplash: '5s Intro erneut abspielen', gameplayControls: 'Spielsteuerung', soundEffects: 'Realistische Holzbrett-Sounds' },
    speech: { yourTurn: 'Du bist am Zug.', whiteToMove: 'Weiß ist am Zug.', blackToMove: 'Schwarz ist am Zug.', check: 'Schach!', checkmate: 'Schachmatt!', draw: 'Remis.', captures: 'schlägt auf', movesTo: 'nach', castlesKing: 'Kurze Rochade', castlesQueen: 'Lange Rochade', blunderWarning: 'Patzer-Warnung! Bester Zug war', pieces: { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' } },
  },
  fr: {
    code: 'fr', locale: 'fr-FR', nativeName: 'Français', flag: '🇫🇷',
    nav: { play: 'Jouer', puzzles: 'Problèmes', learn: 'Apprendre', analyze: 'Analyser', watch: 'Regarder', community: 'Communauté', settings: 'Paramètres' },
    common: { signInGoogle: 'Connexion avec Google', signIn: 'Connexion', signOut: 'Déconnexion', activeTier: 'Forfait actif', exitZen: 'Quitter Zen', back: 'Retour', start: 'Démarrer', white: 'Blancs', black: 'Noirs', undo: 'Annuler', flip: 'Retourner', resign: 'Abandonner', draw: 'Nulle', newGame: 'Nouvelle partie', hint: 'Indice', freeAllTiers: 'GRATUIT dans tous les plans', sf19Ready: 'SF19 Hors-ligne prêt', sf19Offline: 'Moteur hors-ligne' },
    play: { title: 'Jouer aux échecs', subtitle: 'Appariement instantané, bots Stockfish 19 & Maia hors-ligne, Chess960, Pendule et Pass & Play.', quickPair: 'Partie rapide en ligne', playBots: 'Jouer contre les Bots', playBotsDesc: '12 niveaux Stockfish 19 hors-ligne + bots Maia.', playOtb: 'Jouer sur place', playOtbDesc: 'Pass & Play hors-ligne sur un seul écran.', otbClock: 'Pendule d’échecs', otbClockDesc: 'Chronomètre plein écran avec incrément et délai.', tournaments: 'Tournois', tournamentsDesc: 'Arènes Blitz et tournois Suisses.', chooseComputer: 'Choisir un adversaire IA', startBotGame: 'Lancer la partie', personalities: 'Personnalités & Maia', stockfishLevels: 'Niveaux Stockfish (1–12)', playAs: 'Jouer avec :', blunderAlert: 'Alerte gaffe', challengeTitle: 'Défier un ami par lien', createLink: 'Créer un lien', newLink: 'Nouveau lien', join: 'Rejoindre', typeMovePlaceholder: 'Saisir un coup (ex. e2 e4 ou Nf3)…', playMoveBtn: 'Jouer le coup', voiceListening: 'Écoute…', voiceStart: 'Coup vocal', readBoard: 'Lire l’échiquier' },
    learn: { title: 'Apprendre & Étudier', subtitle: '120+ ouvertures dès le 1er coup, leçons, études, explorateur, coordonnées et finales.', lessons: 'Leçons', openingTrainer: 'Entraîneur d’ouvertures', studies: 'Études', explorer: 'Explorateur', coords: 'Coordonnées', endgames: 'Finales', searchOpeningsPlaceholder: 'Tapez 1 lettre (ex. y, d, s, e) ou code ECO…', trainOpening: 'Entraîner', trainAs: 'S’entraîner avec :', restartMove1: 'Recommencer coup 1', randomOpening: 'Ouverture aléatoire', openingLibrary: 'Bibliothèque d’ouvertures' },
    settings: { title: 'Paramètres & Forfaits', subtitle: 'Thèmes (Contraste élevé gratuit), pièces Staunton & Merida, 9 langues et commande vocale.', themeBoardTitle: 'Thème & Échiquier', appTheme: 'Thème de l’application', darkObsidian: 'Obsidienne Sombre', amoledBlack: 'AMOLED Noir', lightClassic: 'Clair Classique', highContrast: 'Contraste Élevé', boardPalette: 'Palette de l’échiquier', pieceSet: 'Jeu de pièces', languageTitle: 'Pack de langue & Voix (9 langues)', languageDesc: 'Traduit l’interface, la reconnaissance vocale et la lecture des coups.', accessibilityTitle: 'Accessibilité Malvoyants & Aveugles', accessibilityDesc: 'Contraste Élevé WCAG AAA (gratuit dans tous les plans), voix, synthèse vocale et clavier.', voiceControl: 'Commande vocale (Micro)', voiceControlDesc: 'Dites « e2 vers e4 » ou « Cavalier f3 » dans votre langue.', spokenMoves: 'Annonce vocale des coups (TTS)', spokenMovesDesc: 'Lit automatiquement chaque coup, échec, prise et alerte de gaffe.', keyboardNav: 'Clavier : Flèches pour naviguer, Entrée pour jouer, V micro, R lire l’échiquier.', replaySplash: 'Rejouer l’intro 5s', gameplayControls: 'Contrôles de jeu', soundEffects: 'Sons réalistes en bois' },
    speech: { yourTurn: 'À votre tour.', whiteToMove: 'Trait aux Blancs.', blackToMove: 'Trait aux Noirs.', check: 'Échec !', checkmate: 'Échec et mat !', draw: 'Partie nulle.', captures: 'prend en', movesTo: 'en', castlesKing: 'Petit roque', castlesQueen: 'Grand roque', blunderWarning: 'Alerte gaffe ! Le meilleur coup était', pieces: { p: 'Pion', n: 'Cavalier', b: 'Fou', r: 'Tour', q: 'Dame', k: 'Roi' } },
  },
  ru: {
    code: 'ru', locale: 'ru-RU', nativeName: 'Русский', flag: '🇷🇺',
    nav: { play: 'Играть', puzzles: 'Задачи', learn: 'Учиться', analyze: 'Анализ', watch: 'Смотреть', community: 'Клубы', settings: 'Настройки' },
    common: { signInGoogle: 'Войти через Google', signIn: 'Войти', signOut: 'Выйти', activeTier: 'Тариф', exitZen: 'Выход из Дзен', back: 'Назад', start: 'Старт', white: 'Белые', black: 'Чёрные', undo: 'Отменить ход', flip: 'Перевернуть', resign: 'Сдаться', draw: 'Ничья', newGame: 'Новая партия', hint: 'Подсказка', freeAllTiers: 'БЕСПЛАТНО на всех тарифах', sf19Ready: 'SF19 Офлайн готов', sf19Offline: 'Офлайн движок' },
    play: { title: 'Играть в шахматы', subtitle: 'Быстрый подбор, офлайн боты Stockfish 19 и Maia, Фишер960, игра вдвоём и шахматные часы.', quickPair: 'Быстрая игра онлайн', playBots: 'Играть с ботами / Maia', playBotsDesc: '12 уровней Stockfish 19 офлайн + боты Maia.', playOtb: 'Играть вдвоём', playOtbDesc: 'Офлайн игра на одном экране.', otbClock: 'Шахматные часы', otbClockDesc: 'Полноэкранные часы с добавлением.', tournaments: 'Турниры', tournamentsDesc: 'Арены и швейцарские турниры.', chooseComputer: 'Выбрать соперника ИИ', startBotGame: 'Начать партию с ботом', personalities: 'Личности и Maia', stockfishLevels: 'Уровни Stockfish (1–12)', playAs: 'Играть за:', blunderAlert: 'Предупреждение о зевке', challengeTitle: 'Вызвать друга по ссылке', createLink: 'Создать ссылку', newLink: 'Новая ссылка', join: 'Войти', typeMovePlaceholder: 'Введите ход (напр. e2 e4 или Nf3)…', playMoveBtn: 'Сделать ход', voiceListening: 'Слушаю…', voiceStart: 'Голосовой ход', readBoard: 'Прочитать доску' },
    learn: { title: 'Обучение и студии', subtitle: '120+ дебютов с 1-го хода, уроки, студии, база дебютов, координаты и эндшпили.', lessons: 'Уроки', openingTrainer: 'Тренер дебютов', studies: 'Студии', explorer: 'База', coords: 'Координаты', endgames: 'Эндшпили', searchOpeningsPlaceholder: 'Введите 1 букву (напр. y, d, s, e) или ECO…', trainOpening: 'Тренировать', trainAs: 'Играть за:', restartMove1: 'С 1-го хода', randomOpening: 'Случайный дебют', openingLibrary: 'Библиотека дебютов' },
    settings: { title: 'Настройки и тарифы', subtitle: 'Темы (Высокий контраст бесплатно), фигуры Staunton и Merida, 9 языков и голосовое управление.', themeBoardTitle: 'Тема и стиль доски', appTheme: 'Тема приложения', darkObsidian: 'Тёмный обсидиан', amoledBlack: 'AMOLED чёрная', lightClassic: 'Светлая классика', highContrast: 'Высокий контраст', boardPalette: 'Цвета доски', pieceSet: 'Набор фигур', languageTitle: 'Языковой пакет и голос (9 языков)', languageDesc: 'Переводит интерфейс, голосовые команды и озвучку ходов.', accessibilityTitle: 'Доступность для незрячих и слабовидящих', accessibilityDesc: 'Высокий контраст WCAG AAA (бесплатно на всех тарифах), голос, диктор и клавиатура.', voiceControl: 'Голосовое управление (Микрофон)', voiceControlDesc: 'Произносите ходы: «e2 на e4», «Конь f3» или «Рокировка».', spokenMoves: 'Озвучка ходов и доски (TTS)', spokenMovesDesc: 'Автоматически озвучивает каждый ход, шах, взятие и зевок.', keyboardNav: 'Клавиатура: Стрелки — фокус, Enter — ход, V — микрофон, R — доска.', replaySplash: 'Повторить 5с заставку', gameplayControls: 'Управление игрой', soundEffects: 'Реалистичные звуки дерева' },
    speech: { yourTurn: 'Ваш ход.', whiteToMove: 'Ход белых.', blackToMove: 'Ход чёрных.', check: 'Шах!', checkmate: 'Мат!', draw: 'Ничья.', captures: 'бьёт на', movesTo: 'на', castlesKing: 'Короткая рокировка', castlesQueen: 'Длинная рокировка', blunderWarning: 'Зевок! Лучший ход был', pieces: { p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король' } },
  },
  zh: {
    code: 'zh', locale: 'zh-CN', nativeName: '中文', flag: '🇨🇳',
    nav: { play: '对弈', puzzles: '战术题', learn: '学习', analyze: '分析', watch: '观战', community: '社区', settings: '设置' },
    common: { signInGoogle: '使用 Google 登录', signIn: '登录', signOut: '退出', activeTier: '当前套餐', exitZen: '退出专注', back: '返回', start: '开始', white: '白方', black: '黑方', undo: '悔棋', flip: '翻转棋盘', resign: '认输', draw: '和棋', newGame: '新对局', hint: '提示', freeAllTiers: '所有套餐永久免费', sf19Ready: 'SF19 离线就绪', sf19Offline: '离线引擎' },
    play: { title: '开始下棋', subtitle: '在线匹配、离线 Stockfish 19 与 Maia 机器人、Chess960、双人对弈与棋钟。', quickPair: '在线快速匹配', playBots: '人机对弈 / Maia', playBotsDesc: '12 级离线 Stockfish 19 + 拟人化 Maia 机器人。', playOtb: '面对面对弈', playOtbDesc: '同一屏幕离线双人对弈。', otbClock: '线下棋钟', otbClockDesc: '全屏数字计时器，支持加秒与延时。', tournaments: '锦标赛', tournamentsDesc: '竞技场与瑞士制赛事。', chooseComputer: '选择电脑对手', startBotGame: '开始人机对局', personalities: '个性机器人与 Maia', stockfishLevels: 'Stockfish 等级 (1–12)', playAs: '执棋方：', blunderAlert: '漏着提醒', challengeTitle: '链接邀请好友对战', createLink: '创建链接', newLink: '新链接', join: '加入', typeMovePlaceholder: '输入着法（如 e2 e4 或 Nf3）…', playMoveBtn: '走棋', voiceListening: '正在聆听…', voiceStart: '语音走棋', readBoard: '朗读棋盘' },
    learn: { title: '学习与研究', subtitle: '120+ 开局从第 1 步训练、互动课程、棋谱研究、开局库、坐标与残局。', lessons: '课程', openingTrainer: '开局训练', studies: '研究', explorer: '开局库', coords: '坐标', endgames: '残局', searchOpeningsPlaceholder: '输入 1 个字母（如 y, d, s, e）或 ECO 编号…', trainOpening: '训练开局', trainAs: '训练执棋：', restartMove1: '从第 1 步重来', randomOpening: '随机开局', openingLibrary: '开局列表' },
    settings: { title: '设置与套餐', subtitle: '主题（高对比度全免费）、Staunton 与 Merida 棋子、9 种语言包与语音控制。', themeBoardTitle: '主题与棋盘样式', appTheme: '应用主题', darkObsidian: '深邃黑曜石', amoledBlack: 'AMOLED 纯黑', lightClassic: '经典浅色', highContrast: '高对比度', boardPalette: '棋盘配色', pieceSet: '棋子样式', languageTitle: '语言包与语音识别（9 种语言）', languageDesc: '切换界面语言、语音命令识别和语音播报。', accessibilityTitle: '视障无障碍辅助', accessibilityDesc: 'WCAG AAA 高对比度（所有套餐免费）、语音控制、语音播报与键盘下棋。', voiceControl: '语音走棋（麦克风）', voiceControlDesc: '支持语音输入如“e2 到 e4”、“马 f3”或“易位”。', spokenMoves: '语音播报着法（TTS）', spokenMovesDesc: '自动朗读每一步棋、将军、吃子和漏着警告。', keyboardNav: '快捷键：方向键移动焦点，回车选/落子，V 麦克风，R 朗读棋盘。', replaySplash: '重播 5 秒启动动画', gameplayControls: '对局控制', soundEffects: '真实木质棋盘音效' },
    speech: { yourTurn: '轮到你走。', whiteToMove: '轮到白方。', blackToMove: '轮到黑方。', check: '将军！', checkmate: '将杀！', draw: '和棋。', captures: '吃掉', movesTo: '到', castlesKing: '王翼易位', castlesQueen: '后翼易位', blunderWarning: '漏着警告！最佳着法是', pieces: { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' } },
  },
  hi: {
    code: 'hi', locale: 'hi-IN', nativeName: 'हिन्दी', flag: '🇮🇳',
    nav: { play: 'खेलें', puzzles: 'पहेलियाँ', learn: 'सीखें', analyze: 'विश्लेषण', watch: 'देखें', community: 'समुदाय', settings: 'सेटिंग्स' },
    common: { signInGoogle: 'Google से साइन इन करें', signIn: 'साइन इन', signOut: 'साइन आउट', activeTier: 'सक्रिय प्लान', exitZen: 'ज़ेन बंद करें', back: 'वापस', start: 'शुरू करें', white: 'सफ़ेद', black: 'काला', undo: 'चाल वापस लें', flip: 'बोर्ड पलटें', resign: 'हार मानें', draw: 'ड्रॉ', newGame: 'नया खेल', hint: 'संकेत', freeAllTiers: 'सभी प्लान में मुफ़्त', sf19Ready: 'SF19 ऑफ़लाइन तैयार', sf19Offline: 'ऑफ़लाइन इंजन' },
    play: { title: 'शतरंज खेलें', subtitle: 'तुरंत मैचमेकिंग, ऑफ़लाइन Stockfish 19 व Maia बॉट्स, Chess960, पास एंड प्ले और घड़ी।', quickPair: 'त्वरित ऑनलाइन मैच', playBots: 'बॉट्स / Maia के साथ खेलें', playBotsDesc: '12 ऑफ़लाइन Stockfish 19 स्तर + Maia बॉट्स।', playOtb: 'आमने-सामने खेलें', playOtbDesc: 'एक ही स्क्रीन पर ऑफ़लाइन दो खिलाड़ी।', otbClock: 'शतरंज घड़ी', otbClockDesc: 'इंक्रीमेंट और डिले के साथ डिजिटल टाइमर।', tournaments: 'टूर्नामेंट', tournamentsDesc: 'एरीना और स्विस टूर्नामेंट।', chooseComputer: 'कंप्यूटर प्रतिद्वंद्वी चुनें', startBotGame: 'बॉट गेम शुरू करें', personalities: 'व्यक्तित्व और Maia', stockfishLevels: 'Stockfish स्तर (1–12)', playAs: 'किस तरफ खेलें:', blunderAlert: 'ब्लंडर अलर्ट', challengeTitle: 'लिंक से दोस्त को चुनौती दें', createLink: 'लिंक बनाएँ', newLink: 'नया लिंक', join: 'जुड़ें', typeMovePlaceholder: 'चाल लिखें (जैसे e2 e4 या Nf3)…', playMoveBtn: 'चाल चलें', voiceListening: 'सुन रहा है…', voiceStart: 'वॉयस चाल', readBoard: 'बोर्ड सुनें' },
    learn: { title: 'सीखें और अभ्यास करें', subtitle: 'चाल 1 से 120+ ओपनिंग्स, पाठ, स्टडीज़, एक्सप्लोरर, कोऑर्डिनेट्स और एंडगेम्स।', lessons: 'पाठ', openingTrainer: 'ओपनिंग ट्रेनर', studies: 'स्टडीज़', explorer: 'एक्सप्लोरर', coords: 'कोऑर्डिनेट्स', endgames: 'एंडगेम्स', searchOpeningsPlaceholder: '1 अक्षर लिखें (जैसे y, d, s, e) या ECO…', trainOpening: 'अभ्यास करें', trainAs: 'अभ्यास पक्ष:', restartMove1: 'चाल 1 से फिर शुरू', randomOpening: 'रैंडम ओपनिंग', openingLibrary: 'ओपनिंग लाइब्रेरी' },
    settings: { title: 'सेटिंग्स और प्लान', subtitle: 'थीम (हाई कॉन्ट्रास्ट मुफ़्त), Staunton व Merida मोहरे, 9 भाषाएँ और वॉयस कंट्रोल।', themeBoardTitle: 'थीम और बोर्ड स्टाइल', appTheme: 'ऐप थीम', darkObsidian: 'डार्क ओब्सीडियन', amoledBlack: 'AMOLED ब्लैक', lightClassic: 'लाइट क्लासिक', highContrast: 'हाई कॉन्ट्रास्ट', boardPalette: 'बोर्ड रंग', pieceSet: 'मोहरों का सेट', languageTitle: 'भाषा पैक और वॉयस लोकेल (9 भाषाएँ)', languageDesc: 'इंटरफ़ेस, वॉयस कमांड और बोलकर चाल सुनाने की भाषा बदलें।', accessibilityTitle: 'दृष्टिबाधित सुगम्यता सहायता', accessibilityDesc: 'WCAG AAA हाई कॉन्ट्रास्ट (सभी प्लान में मुफ़्त), वॉयस कंट्रोल, स्पीच रीडर और कीबोर्ड।', voiceControl: 'वॉयस कंट्रोल (माइक्रोफ़ोन)', voiceControlDesc: 'बोलकर चाल चलें जैसे "e2 से e4" या "घोड़ा f3"।', spokenMoves: 'बोलकर चाल सुनाएँ (TTS)', spokenMovesDesc: 'हर चाल, चेक, कैप्चर और ब्लंडर अलर्ट को ज़ोर से पढ़ता है।', keyboardNav: 'कीबोर्ड: तीर से वर्ग चुनें, Enter से चलें, V माइक, R बोर्ड सुनें।', replaySplash: '5 सेकंड का इंट्रो फिर देखें', gameplayControls: 'गेमप्ले नियंत्रण', soundEffects: 'यथार्थवादी लकड़ी के बोर्ड की आवाज़' },
    speech: { yourTurn: 'आपकी चाल।', whiteToMove: 'सफ़ेद की चाल।', blackToMove: 'काले की चाल।', check: 'चेक!', checkmate: 'चेकमेट!', draw: 'ड्रॉ।', captures: 'ने मारा', movesTo: 'पर', castlesKing: 'किंगसाइड कैसल', castlesQueen: 'क्वीनसाइड कैसल', blunderWarning: 'ब्लंडर अलर्ट! सबसे अच्छी चाल थी', pieces: { p: 'प्यादा', n: 'घोड़ा', b: 'ऊँट', r: 'हाथी', q: 'वज़ीर', k: 'राजा' } },
  },
  pl: {
    code: 'pl', locale: 'pl-PL', nativeName: 'Polski', flag: '🇵🇱',
    nav: { play: 'Graj', puzzles: 'Zadania', learn: 'Nauka', analyze: 'Analiza', watch: 'Oglądaj', community: 'Społeczność', settings: 'Ustawienia' },
    common: { signInGoogle: 'Zaloguj przez Google', signIn: 'Zaloguj', signOut: 'Wyloguj', activeTier: 'Aktywny plan', exitZen: 'Wyjdź z Zen', back: 'Wstecz', start: 'Start', white: 'Białe', black: 'Czarne', undo: 'Cofnij ruch', flip: 'Obróć', resign: 'Poddaj się', draw: 'Remis', newGame: 'Nowa partia', hint: 'Podpowiedź', freeAllTiers: 'DARMOWY we wszystkich planach', sf19Ready: 'SF19 Offline gotowy', sf19Offline: 'Silnik offline' },
    play: { title: 'Graj w szachy', subtitle: 'Szybkie kojarzenie, boty Stockfish 19 i Maia offline, Chess960, gra na 1 ekranie i zegar.', quickPair: 'Szybka gra online', playBots: 'Graj z botami / Maia', playBotsDesc: '12 poziomów Stockfish 19 offline + ludzkie boty Maia.', playOtb: 'Gra na żywo', playOtbDesc: 'Offline Pass & Play na jednym urządzeniu.', otbClock: 'Zegar szachowy', otbClockDesc: 'Pełnoekranowy zegar z dodawaniem i opóźnieniem.', tournaments: 'Turnieje', tournamentsDesc: 'Areny Blitz i turnieje szwajcarskie.', chooseComputer: 'Wybierz przeciwnika AI', startBotGame: 'Rozpocznij partię z botem', personalities: 'Osobowości i Maia', stockfishLevels: 'Poziomy Stockfish (1–12)', playAs: 'Graj jako:', blunderAlert: 'Alert błędu', challengeTitle: 'Wyzwij znajomego linkiem', createLink: 'Utwórz link', newLink: 'Nowy link', join: 'Dołącz', typeMovePlaceholder: 'Wpisz ruch (np. e2 e4 lub Nf3)…', playMoveBtn: 'Wykonaj ruch', voiceListening: 'Słucham…', voiceStart: 'Ruch głosem', readBoard: 'Czytaj szachownicę' },
    learn: { title: 'Nauka i studia', subtitle: '120+ debiutów od 1. ruchu, kursy, studia, eksplorator, współrzędne i końcówki.', lessons: 'Lekcje', openingTrainer: 'Trener debiutów', studies: 'Studia', explorer: 'Eksplorator', coords: 'Współrzędne', endgames: 'Końcówki', searchOpeningsPlaceholder: 'Wpisz 1 literę (np. y, d, s, e) lub kod ECO…', trainOpening: 'Trenuj debiut', trainAs: 'Trenuj jako:', restartMove1: 'Od 1. ruchu', randomOpening: 'Losowy debiut', openingLibrary: 'Biblioteka debiutów' },
    settings: { title: 'Ustawienia i plany', subtitle: 'Motywy (Wysoki kontrast za darmo), figury Staunton i Merida, 9 języków i sterowanie głosem.', themeBoardTitle: 'Motyw i styl szachownicy', appTheme: 'Motyw aplikacji', darkObsidian: 'Ciemny obsydian', amoledBlack: 'AMOLED czerń', lightClassic: 'Jasny klasyczny', highContrast: 'Wysoki kontrast', boardPalette: 'Kolory szachownicy', pieceSet: 'Zestaw figur', languageTitle: 'Pakiet językowy i głos (9 języków)', languageDesc: 'Tłumaczy interfejs, rozpoznawanie głosu i lektora ruchów.', accessibilityTitle: 'Dostępność dla niewidomych i słabowidzących', accessibilityDesc: 'Wysoki kontrast WCAG AAA (za darmo we wszystkich planach), głos, lektor i klawiatura.', voiceControl: 'Sterowanie głosem (Mikrofon)', voiceControlDesc: 'Mów ruchy jak „e2 na e4”, „Skoczek f3” lub „Roszada”.', spokenMoves: 'Lektor ruchów i szachownicy (TTS)', spokenMovesDesc: 'Automatycznie czyta każdy ruch, szach, bicie i błąd.', keyboardNav: 'Klawiatura: Strzałki — fokus, Enter — ruch, V — mikrofon, R — szachownica.', replaySplash: 'Powtórz 5s animację startową', gameplayControls: 'Sterowanie grą', soundEffects: 'Realistyczne dźwięki drewna' },
    speech: { yourTurn: 'Twój ruch.', whiteToMove: 'Ruch białych.', blackToMove: 'Ruch czarnych.', check: 'Szach!', checkmate: 'Mat!', draw: 'Remis.', captures: 'bije na', movesTo: 'na', castlesKing: 'Krótka roszada', castlesQueen: 'Długa roszada', blunderWarning: 'Uwaga, błąd! Najlepszy ruch to', pieces: { p: 'Pion', n: 'Skoczek', b: 'Goniec', r: 'Wieża', q: 'Hetman', k: 'Król' } },
  },
  hr: {
    code: 'hr', locale: 'hr-HR', nativeName: 'Hrvatski', flag: '🇭🇷',
    nav: { play: 'Igraj', puzzles: 'Zadaci', learn: 'Uči', analyze: 'Analiza', watch: 'Gledaj', community: 'Zajednica', settings: 'Postavke' },
    common: { signInGoogle: 'Prijava putem Googlea', signIn: 'Prijava', signOut: 'Odjava', activeTier: 'Aktivni paket', exitZen: 'Izađi iz Zena', back: 'Natrag', start: 'Pokreni', white: 'Bijeli', black: 'Crni', undo: 'Vrati potez', flip: 'Okreni', resign: 'Predaj', draw: 'Remi', newGame: 'Nova partija', hint: 'Pomoć', freeAllTiers: 'BESPLATNO u svim paketima', sf19Ready: 'SF19 Offline spreman', sf19Offline: 'Offline motor' },
    play: { title: 'Igraj šah', subtitle: 'Brzo spajanje, offline Stockfish 19 i Maia botovi, Chess960, igra uživo i šahovski sat.', quickPair: 'Brza partija online', playBots: 'Igraj protiv botova / Maia', playBotsDesc: '12 offline Stockfish 19 razina + ljudski Maia botovi.', playOtb: 'Igraj uživo', playOtbDesc: 'Offline partija za dvoje na jednom zaslonu.', otbClock: 'Šahovski sat', otbClockDesc: 'Digitalni sat na cijelom zaslonu s dodatkom vremena.', tournaments: 'Turniri', tournamentsDesc: 'Arena i švicarski turniri.', chooseComputer: 'Odaberi računalnog protivnika', startBotGame: 'Pokreni partiju s botom', personalities: 'Osobnosti i Maia', stockfishLevels: 'Stockfish razine (1–12)', playAs: 'Igraj kao:', blunderAlert: 'Upozorenje na grubu grešku', challengeTitle: 'Izazovi prijatelja poveznicom', createLink: 'Stvori poveznicu', newLink: 'Nova poveznica', join: 'Pridruži se', typeMovePlaceholder: 'Upiši potez (npr. e2 e4 ili Nf3)…', playMoveBtn: 'Odigraj potez', voiceListening: 'Slušam…', voiceStart: 'Glasovni potez', readBoard: 'Pročitaj ploču' },
    learn: { title: 'Učenje i studije', subtitle: '120+ otvaranja od 1. poteza, lekcije, studije, istraživač otvaranja, koordinate i završnice.', lessons: 'Lekcije', openingTrainer: 'Trener otvaranja', studies: 'Studije', explorer: 'Istraživač', coords: 'Koordinate', endgames: 'Završnice', searchOpeningsPlaceholder: 'Upiši 1 slovo (npr. y, d, s, e) ili ECO kod…', trainOpening: 'Treniraj otvaranje', trainAs: 'Treniraj kao:', restartMove1: 'Ispočetka (1. potez)', randomOpening: 'Nasumično otvaranje', openingLibrary: 'Popis otvaranja' },
    settings: { title: 'Postavke i paketi', subtitle: 'Teme (Visoki kontrast besplatan), Staunton i Merida figure, 9 jezika, glasovno upravljanje i pristupačnost.', themeBoardTitle: 'Tema i stil ploče', appTheme: 'Tema aplikacije', darkObsidian: 'Tamni opsidijan', amoledBlack: 'AMOLED crna', lightClassic: 'Svijetla klasična', highContrast: 'Visoki kontrast', boardPalette: 'Boje ploče', pieceSet: 'Set figura', languageTitle: 'Jezični paket i glas (9 jezika)', languageDesc: 'Prevodi sučelje, prepoznavanje glasovnih naredbi i čitač poteza.', accessibilityTitle: 'Pristupačnost za slijepe i slabovidne', accessibilityDesc: 'WCAG AAA visoki kontrast (besplatno u svim paketima), glasovne naredbe, čitač i tipkovnica.', voiceControl: 'Glasovno upravljanje (Mikrofon)', voiceControlDesc: 'Izgovori potez poput „e2 na e4“, „Skakač f3“ ili „Mala rokada“.', spokenMoves: 'Govorni čitač poteza i ploče (TTS)', spokenMovesDesc: 'Automatski čita svaki potez, šah, uzimanje i upozorenje na grešku.', keyboardNav: 'Tipkovnica: Strelice pomiču fokus, Enter odabire/spušta, V mikrofon, R čita ploču.', replaySplash: 'Ponovi 5s uvodnu animaciju', gameplayControls: 'Kontrole igranja', soundEffects: 'Realistični zvukovi drvene ploče' },
    speech: { yourTurn: 'Ti si na potezu.', whiteToMove: 'Bijeli je na potezu.', blackToMove: 'Crni je na potezu.', check: 'Šah!', checkmate: 'Šah-mat!', draw: 'Remi.', captures: 'uzima na', movesTo: 'na', castlesKing: 'Mala rokada', castlesQueen: 'Velika rokada', blunderWarning: 'Upozorenje na grešku! Najbolji potez bio je', pieces: { p: 'Pješak', n: 'Skakač', b: 'Lovac', r: 'Top', q: 'Dama', k: 'Kralj' } },
  },
  sr: {
    code: 'sr', locale: 'sr-RS', nativeName: 'Српски', flag: '🇷🇸',
    nav: { play: 'Играј', puzzles: 'Задаци', learn: 'Учи', analyze: 'Анализа', watch: 'Гледај', community: 'Заједница', settings: 'Подешавања' },
    common: { signInGoogle: 'Пријава преко Google-а', signIn: 'Пријава', signOut: 'Одјава', activeTier: 'Активни пакет', exitZen: 'Изађи из Зена', back: 'Назад', start: 'Покрени', white: 'Бели', black: 'Црни', undo: 'Врати потез', flip: 'Окрени', resign: 'Предај', draw: 'Реми', newGame: 'Нова партија', hint: 'Помоћ', freeAllTiers: 'БЕСПЛАТНО у свим пакетима', sf19Ready: 'SF19 Офлајн спреман', sf19Offline: 'Офлајн мотор' },
    play: { title: 'Играј шах', subtitle: 'Брзо спајање, офлајн Stockfish 19 и Maia ботови, Chess960, игра уживо и шаховски сат.', quickPair: 'Брза партија онлајн', playBots: 'Играј против ботова / Maia', playBotsDesc: '12 офлајн Stockfish 19 нивоа + људски Maia ботови.', playOtb: 'Играј уживо', playOtbDesc: 'Офлајн партија за двоје на једном екрану.', otbClock: 'Шаховски сат', otbClockDesc: 'Дигитални сат преко целог екрана са додатком.', tournaments: 'Турнири', tournamentsDesc: 'Арена и швајцарски турнири.', chooseComputer: 'Изабери рачунарског противника', startBotGame: 'Покрени партију са ботом', personalities: 'Личности и Maia', stockfishLevels: 'Stockfish нивои (1–12)', playAs: 'Играј као:', blunderAlert: 'Упозорење на грешку', challengeTitle: 'Изазови пријатеља линком', createLink: 'Направи линк', newLink: 'Нови линк', join: 'Придружи се', typeMovePlaceholder: 'Упиши потез (нпр. e2 e4 или Nf3)…', playMoveBtn: 'Одиграј потез', voiceListening: 'Слушам…', voiceStart: 'Гласовни потез', readBoard: 'Прочитај таблу' },
    learn: { title: 'Учење и студије', subtitle: '120+ отварања од 1. потеза, лекције, студије, истраживач отварања, координате и завршнице.', lessons: 'Лекције', openingTrainer: 'Тренер отварања', studies: 'Студије', explorer: 'Истраживач', coords: 'Координате', endgames: 'Завршнице', searchOpeningsPlaceholder: 'Упиши 1 слово (нпр. y, d, s, e) или ECO код…', trainOpening: 'Тренирај отварање', trainAs: 'Тренирај као:', restartMove1: 'Од 1. потеза', randomOpening: 'Насумично отварање', openingLibrary: 'Листа отварања' },
    settings: { title: 'Подешавања и пакети', subtitle: 'Теме (Високи контраст бесплатан), Staunton и Merida фигуре, 9 језика, гласовне команде и приступачност.', themeBoardTitle: 'Тема и стил табле', appTheme: 'Тема апликације', darkObsidian: 'Тамни опсидијан', amoledBlack: 'AMOLED црна', lightClassic: 'Светла класична', highContrast: 'Високи контраст', boardPalette: 'Боје табле', pieceSet: 'Сет фигура', languageTitle: 'Језички пакет и глас (9 језика)', languageDesc: 'Преводи интерфејс, препознавање гласовних команди и читач потеза.', accessibilityTitle: 'Приступачност за слепе и слабовиде', accessibilityDesc: 'WCAG AAA високи контраст (бесплатно у свим пакетима), глас, читач и тастатура.', voiceControl: 'Гласовне команде (Микрофон)', voiceControlDesc: 'Изговори потез попут „e2 на e4“, „Скакач f3“ или „Мала рокада“.', spokenMoves: 'Говорни читач потеза и табле (TTS)', spokenMovesDesc: 'Аутоматски чита сваки потез, шах, узимање и упозорење на грешку.', keyboardNav: 'Тастатура: Стрелице померају фокус, Enter бира/спушта, V микрофон, R чита таблу.', replaySplash: 'Понови 5с уводну анимацију', gameplayControls: 'Контроле играња', soundEffects: 'Реалистични звукови дрвене табле' },
    speech: { yourTurn: 'Ти си на потезу.', whiteToMove: 'Бели је на потезу.', blackToMove: 'Црни је на потезу.', check: 'Шах!', checkmate: 'Шах-мат!', draw: 'Реми.', captures: 'узима на', movesTo: 'на', castlesKing: 'Мала рокада', castlesQueen: 'Велика рокада', blunderWarning: 'Упозорење на грешку! Најбољи потез био је', pieces: { p: 'Пешак', n: 'Скакач', b: 'Ловац', r: 'Топ', q: 'Дама', k: 'Краљ' } },
  },
};

export const LANGUAGE_LIST: LanguagePack[] = [
  LANGUAGE_PACKS.en,
  LANGUAGE_PACKS.de,
  LANGUAGE_PACKS.fr,
  LANGUAGE_PACKS.ru,
  LANGUAGE_PACKS.zh,
  LANGUAGE_PACKS.hi,
  LANGUAGE_PACKS.pl,
  LANGUAGE_PACKS.hr,
  LANGUAGE_PACKS.sr,
];

export function getPack(code: LanguageCode): LanguagePack {
  return LANGUAGE_PACKS[code] ?? LANGUAGE_PACKS.en;
}
