import { Chess, type Square } from 'chess.js';
import type { LanguageCode } from '@sah/shared';
import { getPack } from './i18n';

/**
 * Cross-platform Multilingual Voice Control + Spoken Move & Board Reader
 * Supports:
 * - Android APK / iOS IPA via Capacitor native `SahSpeech` plugin (SpeechRecognizer + TextToSpeech)
 * - macOS DMG / Windows EXE via Electron `window.sahDesktop` native bridge (SFSpeechRecognizer / System.Speech)
 * - Desktop & Mobile Web / PWA via Web Speech API (SpeechRecognition + SpeechSynthesis)
 * - Always-on toggleable continuous listening with automatic pause during TTS playback
 * - FIFO speech queue with completion promises so blind players hear every move cleanly
 * - Serbian Cyrillic -> Latin automatic TTS fallback when browser lacks an sr-RS voice
 */

interface SahSpeechNativePlugin {
  isAvailable?: () => Promise<{ recognition: boolean; tts: boolean }>;
  speak: (opts: { text: string; locale: string; rate?: number }) => Promise<void>;
  stopSpeaking: () => Promise<void>;
  startListening: (opts: { locale: string }) => Promise<void>;
  stopListening: () => Promise<void>;
  addListener: (
    eventName: 'speechResult' | 'speechError' | 'speechState',
    listenerFunc: (data: Record<string, unknown>) => void
  ) => Promise<{ remove: () => Promise<void> }>;
}

interface SahDesktopBridge {
  platform?: string;
  isDesktop?: boolean;
  openExternal?: (url: string) => Promise<void>;
  focusApp?: () => Promise<void>;
  hasNativeVoice?: () => Promise<boolean>;
  startVoice?: (locale: string) => Promise<{ ok: boolean; error?: string }>;
  stopVoice?: () => Promise<void>;
  onVoiceResult?: (cb: (payload: { transcripts: string[] }) => void) => () => void;
  onVoiceError?: (cb: (payload: { error: string; fatal?: boolean }) => void) => () => void;
  onVoiceState?: (cb: (payload: { state: string }) => void) => () => void;
  speak?: (text: string, locale: string, rate?: number) => Promise<void>;
  stopSpeaking?: () => Promise<void>;
}

declare global {
  interface Window {
    sahDesktop?: SahDesktopBridge;
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
      Plugins?: {
        SahSpeech?: SahSpeechNativePlugin;
      };
    };
  }
}

function getCapacitorSpeech(): SahSpeechNativePlugin | null {
  if (typeof window === 'undefined') return null;
  if (window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.SahSpeech) {
    return window.Capacitor.Plugins.SahSpeech;
  }
  return null;
}

function getDesktopBridge(): SahDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  return window.sahDesktop ?? null;
}

/** Transliterate Serbian Cyrillic to Serbian Latin so browsers without an sr-RS voice can speak it cleanly via hr-HR/bs-BA/default voice. */
const SR_CYR_TO_LAT: Record<string, string> = {
  А: 'A', а: 'a', Б: 'B', б: 'b', В: 'V', в: 'v', Г: 'G', г: 'g', Д: 'D', д: 'd',
  Ђ: 'Đ', ђ: 'đ', Е: 'E', е: 'e', Ж: 'Ž', ж: 'ž', З: 'Z', з: 'z', И: 'I', и: 'i',
  Ј: 'J', ј: 'j', К: 'K', к: 'k', Л: 'L', л: 'l', Љ: 'Lj', љ: 'lj', М: 'M', м: 'm',
  Н: 'N', н: 'n', Њ: 'Nj', њ: 'nj', О: 'O', о: 'o', П: 'P', п: 'p', Р: 'R', р: 'r',
  С: 'S', с: 's', Т: 'T', т: 't', Ћ: 'Ć', ћ: 'ć', У: 'U', у: 'u', Ф: 'F', ф: 'f',
  Х: 'H', х: 'h', Ц: 'C', ц: 'c', Ч: 'Č', ч: 'č', Џ: 'Dž', џ: 'dž', Ш: 'Š', ш: 'š',
};

export function serbianCyrillicToLatin(input: string): string {
  let out = '';
  for (const ch of input) {
    out += SR_CYR_TO_LAT[ch] ?? ch;
  }
  return out;
}

// ============================================================================
// UNICODE-SAFE MULTILINGUAL CHESS SPEECH PARSER
// ============================================================================

const PIECE_ALIASES: Array<{ piece: 'n' | 'b' | 'r' | 'q' | 'k'; words: string[] }> = [
  {
    piece: 'n',
    words: [
      'knight', 'night', 'springer', 'cavallo', 'cavalier', 'конь', 'коня', '马', '馬',
      'घोड़ा', 'घोडा', 'skoczek', 'skakač', 'skakac', 'скакач', 'konj', 'коњ',
    ],
  },
  {
    piece: 'b',
    words: [
      'bishop', 'läufer', 'laufer', 'alfiere', 'fou', 'слон', 'слона', '象', '相',
      'ऊँट', 'ऊंट', 'goniec', 'lovac', 'ловац',
    ],
  },
  {
    piece: 'r',
    words: [
      'rook', 'rock', 'turm', 'torre', 'tour', 'ладья', 'ладью', '车', '車',
      'हाथी', 'wieża', 'wieza', 'top', 'топ', 'kula', 'кула',
    ],
  },
  {
    piece: 'q',
    words: [
      'queen', 'dame', 'regina', 'donna', 'reine', 'ферзь', 'ферзя', '后', 'वज़ीर', 'वजीर', 'रानी',
      'hetman', 'dama', 'kraljica', 'дама', 'краљица',
    ],
  },
  {
    piece: 'k',
    words: [
      'king', 'könig', 'konig', 're', 'roi', 'король', 'короля', '王', 'राजा',
      'król', 'krol', 'kralj', 'краљ',
    ],
  },
];

const CASTLE_KING_WORDS = [
  'castle kingside', 'short castle', 'kingside castle', 'castle short',
  'kurze rochade', 'arrocco corto', 'petit roque', 'короткая рокировка', '王翼易位', '短易位',
  'किंगसाइड कैसल', 'krótka roszada', 'krotka roszada', 'mala rokada', 'мала рокада', 'o-o',
];

const CASTLE_QUEEN_WORDS = [
  'castle queenside', 'long castle', 'queenside castle', 'castle long',
  'lange rochade', 'arrocco lungo', 'grand roque', 'длинная рокировка', '后翼易位', '长易位',
  'क्वीनसाइड कैसल', 'długa roszada', 'dluga roszada', 'velika rokada', 'велика рокада', 'o-o-o',
];

const STOP_VOICE_PHRASES = [
  'stop listening', 'voice off', 'mic off', 'microphone off', 'turn off voice',
  'deactivate voice', 'disable voice', 'stop voice', 'mute mic',
  'sprache aus', 'mikrofon aus', 'sprachsteuerung aus', 'zuhören beenden',
  'spegni voce', 'disattiva voce', 'spegni microfono', 'disattiva microfono', 'ferma ascolto',
  'arrête la voix', 'coupe le micro', 'stop voix', 'désactiver la voix',
  'выключить голос', 'выключи голос', 'микрофон выкл', 'отключить голос', 'стоп микрофон',
  '关闭语音', '停止语音', '关闭麦克风', '停止聆听',
  'वॉयस बंद', 'आवाज़ बंद', 'माइक बंद', 'सुनना बंद',
  'wyłącz głos', 'wylacz glos', 'wyłącz mikrofon', 'wylacz mikrofon', 'zatrzymaj głos',
  'isključi glas', 'iskljuci glas', 'ugasi glas', 'isključi mikrofon', 'ugasi mikrofon', 'prestani slušati',
  'искључи глас', 'угаси глас', 'искључи микрофон', 'угаси микрофон', 'престани да слушаш',
];

const UNDO_WORDS = [
  'takeback', 'undo', 'zurück', 'zuruck', 'annulla', 'annuler', 'отменить', 'отмена',
  '悔棋', 'वापस', 'cofnij', 'vrati', 'врати',
];

const READ_BOARD_PHRASES = [
  'read board', 'read position', 'position', 'brett vorlesen', 'stellung',
  'leggi scacchiera', 'posizione', 'lire l\'échiquier', 'lire échiquier', 'прочитать доску', 'доску', 'позиция', '朗读', '读棋盘',
  'बोर्ड', 'czytaj', 'szachownicę', 'pročitaj', 'procitaj', 'ploču', 'прочитај', 'таблу',
];

const READ_PIECES_PHRASES = [
  'read pieces', 'list pieces', 'where are', 'figuren vorlesen', 'leggi pezzi', 'lire les pièces',
  'фигуры на доске', '朗读棋子', 'मोहरे बताओ', 'czytaj figury',
  'pročitaj figure', 'procitaj figure', 'прочитај фигуре',
];

const REPEAT_PHRASES = [
  'repeat', 'last move', 'say again', 'wiederholen', 'letzter zug',
  'ripeti', 'ultima mossa', 'répète', 'répéter', 'dernier coup', 'повтори', 'повторить', 'последний ход',
  '重复', '上一步', 'दोहराएँ', 'पिछली चाल', 'powtórz', 'powtorz', 'ostatni ruch',
  'ponovi', 'zadnji potez', 'poslednji potez', 'понови', 'последњи потез',
];

const RESIGN_WORDS = [
  'resign', 'aufgeben', 'abbandona', 'abandonner', 'abandon', 'сдаться', 'сдаюсь',
  '认输', 'हार मानें', 'हार', 'poddaj', 'predaj', 'предај', 'предајем',
];

const FILE_WORD_MAP: Record<string, string> = {
  // NATO / English phonetic & homophones
  alpha: 'a', bravo: 'b', charlie: 'c', delta: 'd', echo: 'e', foxtrot: 'f', golf: 'g', hotel: 'h',
  eh: 'a', bee: 'b', sea: 'c', see: 'c', dee: 'd', gee: 'g', aitch: 'h',
  // Cyrillic letters -> files
  а: 'a', б: 'b', ц: 'c', д: 'd', е: 'e', ф: 'f', г: 'g', х: 'h',
  // English digits
  one: '1', won: '1', two: '2', three: '3', tree: '3', four: '4', for: '4', five: '5', six: '6', seven: '7', eight: '8', ate: '8',
  // German digits
  eins: '1', zwei: '2', zwo: '2', drei: '3', vier: '4', fünf: '5', funf: '5', sechs: '6', sieben: '7', acht: '8',
  // Italian digits
  uno: '1', due: '2', tre: '3', quattro: '4', cinque: '5', sei: '6', sette: '7', otto: '8',
  // French digits
  un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', sept: '7', huit: '8',
  // Croatian / Serbian Latin digits
  jedan: '1', dva: '2', tri: '3', četiri: '4', cetiri: '4', pet: '5', šest: '6', sest: '6', sedam: '7', osam: '8',
  // Serbian Cyrillic digits
  један: '1', два: '2', три: '3', четири: '4', пет: '5', шест: '6', седам: '7', осам: '8',
  // Polish digits
  jeden: '1', dwa: '2', trzy: '3', cztery: '4', pięć: '5', piec: '5', sześć: '6', szesc: '6', siedem: '7', osiem: '8',
  // Russian digits
  один: '1', четыре: '4', пять: '5', шесть: '6', семь: '7', восемь: '8',
  // Chinese digits
  一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8',
  // Hindi digits
  एक: '1', दो: '2', तीन: '3', चार: '4', पांच: '5', पाँच: '5', छह: '6', छ: '6', सात: '7', आठ: '8',
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Unicode-safe phrase/word matcher (JS \b fails on Cyrillic/Hindi/Chinese/accented Latin). */
function containsPhraseUnicode(haystack: string, phrases: string[]): boolean {
  for (const phrase of phrases) {
    const p = phrase.toLowerCase();
    // For CJK / Devanagari scripts without spaces, direct substring match is natural
    if (/[\u4e00-\u9fff\u0900-\u097f]/.test(p)) {
      if (haystack.includes(p)) return true;
      continue;
    }
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegex(p)}(?=$|[^\\p{L}\\p{N}])`, 'iu');
    if (re.test(haystack)) return true;
  }
  return false;
}

export type ParsedVoiceCommand =
  | { type: 'move'; from: Square; to: Square; promotion?: string; san: string }
  | { type: 'action'; action: 'undo' | 'resign' | 'read' | 'read_pieces' | 'repeat' | 'hint' | 'stop_voice' }
  | null;

export function parseMoveTextOrSpeech(raw: string, fen: string): ParsedVoiceCommand {
  const cleaned = raw.trim().toLowerCase().replace(/[.,!?;"'„“”«»]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  // 0. Voice utility actions (checked first using Unicode-safe matching)
  if (containsPhraseUnicode(cleaned, STOP_VOICE_PHRASES)) {
    return { type: 'action', action: 'stop_voice' };
  }
  if (containsPhraseUnicode(cleaned, UNDO_WORDS)) {
    return { type: 'action', action: 'undo' };
  }
  if (containsPhraseUnicode(cleaned, READ_PIECES_PHRASES)) {
    return { type: 'action', action: 'read_pieces' };
  }
  if (containsPhraseUnicode(cleaned, READ_BOARD_PHRASES)) {
    return { type: 'action', action: 'read' };
  }
  if (containsPhraseUnicode(cleaned, REPEAT_PHRASES)) {
    return { type: 'action', action: 'repeat' };
  }
  if (containsPhraseUnicode(cleaned, RESIGN_WORDS)) {
    return { type: 'action', action: 'resign' };
  }

  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });

  // 1. Direct SAN match (e.g. "Nf3", "e4", "O-O", "Qxd5")
  const trimmedOrig = raw.trim();
  const directSan = legal.find((m) => m.san.toLowerCase() === trimmedOrig.toLowerCase());
  if (directSan) {
    return {
      type: 'move',
      from: directSan.from as Square,
      to: directSan.to as Square,
      promotion: directSan.promotion,
      san: directSan.san,
    };
  }

  // 2. Castling phrases across all 9 languages
  if (CASTLE_QUEEN_WORDS.some((w) => cleaned.includes(w))) {
    const m = legal.find((mv) => mv.san === 'O-O-O');
    if (m) return { type: 'move', from: m.from as Square, to: m.to as Square, san: m.san };
  }
  if (
    CASTLE_KING_WORDS.some((w) => cleaned.includes(w)) ||
    cleaned.includes('castle') ||
    cleaned.includes('rochade') ||
    cleaned.includes('roque') ||
    cleaned.includes('рокировка') ||
    cleaned.includes('roszada') ||
    cleaned.includes('rokada') ||
    cleaned.includes('рокада') ||
    cleaned.includes('易位') ||
    cleaned.includes('कैसल')
  ) {
    const m = legal.find((mv) => mv.san === 'O-O') ?? legal.find((mv) => mv.san === 'O-O-O');
    if (m) return { type: 'move', from: m.from as Square, to: m.to as Square, san: m.san };
  }

  // Normalize spoken words to coordinates (Unicode-safe token replacement)
  let normalized = cleaned;
  // Also handle Serbian Cyrillic square letters attached to digits like "е2" -> "e2"
  normalized = normalized.replace(/([абцдефгх])\s*([1-8])/giu, (_, f: string, r: string) => {
    const mapped = FILE_WORD_MAP[f.toLowerCase()] || f;
    return `${mapped}${r}`;
  });
  for (const [word, rep] of Object.entries(FILE_WORD_MAP)) {
    if (/[\u4e00-\u9fff\u0900-\u097f]/.test(word)) {
      normalized = normalized.split(word).join(` ${rep} `);
    } else {
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(word)}(?=$|[^\\p{L}\\p{N}])`, 'giu');
      normalized = normalized.replace(re, `$1${rep}`);
    }
  }
  normalized = normalized.replace(/\s+/g, ' ').trim();

  // 3. Extract coordinate squares like "e2 e4", "e2 to e4", "e2 на e4", "e 2 e 4"
  const compactSquares = normalized.replace(/([a-h])\s+([1-8])/g, '$1$2');
  const sqMatches = compactSquares.match(/[a-h][1-8]/g) || [];

  if (sqMatches.length >= 2) {
    const from = sqMatches[0] as Square;
    const to = sqMatches[1] as Square;
    const m = legal.find((mv) => mv.from === from && mv.to === to);
    if (m) {
      return { type: 'move', from: m.from as Square, to: m.to as Square, promotion: m.promotion || 'q', san: m.san };
    }
  }

  // 4. Piece + target square (e.g., "Knight f3", "Skakač f3", "Скакач f3", "Springer f3", "Конь f3", "马 f3")
  if (sqMatches.length === 1) {
    const target = sqMatches[0] as Square;
    let pieceType: 'p' | 'n' | 'b' | 'r' | 'q' | 'k' = 'p';
    for (const entry of PIECE_ALIASES) {
      if (entry.words.some((w) => cleaned.includes(w))) {
        pieceType = entry.piece;
        break;
      }
    }
    const matching = legal.filter((mv) => mv.to === target && mv.piece === pieceType);
    if (matching.length >= 1) {
      const m = matching[0];
      return { type: 'move', from: m.from as Square, to: m.to as Square, promotion: m.promotion || 'q', san: m.san };
    }
    // If only one legal move reaches that square, accept it
    const anyToTarget = legal.filter((mv) => mv.to === target);
    if (anyToTarget.length === 1) {
      const m = anyToTarget[0];
      return { type: 'move', from: m.from as Square, to: m.to as Square, promotion: m.promotion || 'q', san: m.san };
    }
  }

  return null;
}

/** Try multiple SpeechRecognition alternatives and return the first valid parsed command. */
export function parseBestTranscript(
  transcripts: string[],
  fen: string
): { transcript: string; parsed: ParsedVoiceCommand } {
  for (const t of transcripts) {
    const parsed = parseMoveTextOrSpeech(t, fen);
    if (parsed) return { transcript: t, parsed };
  }
  return { transcript: transcripts[0] || '', parsed: null };
}

// ============================================================================
// SPOKEN MOVE & BOARD FORMATTERS
// ============================================================================

const SR_CYR_FILES: Record<string, string> = {
  a: 'а', b: 'бе', c: 'це', d: 'де', e: 'е', f: 'еф', g: 'ге', h: 'ха',
};
const SR_CYR_RANKS: Record<string, string> = {
  '1': 'један', '2': 'два', '3': 'три', '4': 'четири', '5': 'пет', '6': 'шест', '7': 'седам', '8': 'осам',
};
const HR_LAT_FILES: Record<string, string> = {
  a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'ef', g: 'ge', h: 'ha',
};
const HR_LAT_RANKS: Record<string, string> = {
  '1': 'jedan', '2': 'dva', '3': 'tri', '4': 'četiri', '5': 'pet', '6': 'šest', '7': 'sedam', '8': 'osam',
};

/**
 * Pronounce South Slavic chess squares cleanly using phonetic file names ("a, be, ce, de, e, ef, ge, ha")
 * and explicit cardinal rank words ("jedan, dva, tri, četiri...") so TTS never reads "g4" as "gram 4"
 * or "d 1." as the ordinal "prvi / drugi".
 */
function formatSquareForSpeech(sq: string, lang: LanguageCode): string {
  if (!sq || sq.length !== 2) return sq;
  const f = sq[0].toLowerCase();
  const rank = sq[1];
  if (lang === 'sr') {
    return `${SR_CYR_FILES[f] ?? f} ${SR_CYR_RANKS[rank] ?? rank}`;
  }
  if (lang === 'hr') {
    return `${HR_LAT_FILES[f] ?? f} ${HR_LAT_RANKS[rank] ?? rank}`;
  }
  return sq;
}

export function formatMoveForSpeech(
  move: {
    color?: 'w' | 'b';
    piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
    from: string;
    to: string;
    san: string;
    captured?: string;
    promotion?: string;
  },
  lang: LanguageCode,
  nextTurn: 'w' | 'b',
  isCheck: boolean,
  isCheckmate: boolean,
  isDraw: boolean,
  includeTurnPrompt = true
): string {
  const pack = getPack(lang);
  // Use a comma pause instead of a colon so South Slavic TTS engines don't emit a glitchy break after "Beli"/"Bijeli"
  const sidePrefix =
    move.color === 'w'
      ? `${pack.common.white}, `
      : move.color === 'b'
        ? `${pack.common.black}, `
        : '';

  let text = '';
  if (move.san.startsWith('O-O-O')) {
    text = `${sidePrefix}${pack.speech.castlesQueen}`;
  } else if (move.san.startsWith('O-O')) {
    text = `${sidePrefix}${pack.speech.castlesKing}`;
  } else {
    const pieceName = pack.speech.pieces[move.piece] || move.piece;
    const action = move.captured ? pack.speech.captures : pack.speech.movesTo;
    text = `${sidePrefix}${pieceName} ${formatSquareForSpeech(move.from, lang)} ${action} ${formatSquareForSpeech(move.to, lang)}`;
    if (move.promotion) {
      const promoKey = move.promotion.toLowerCase() as 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
      const promoName = pack.speech.pieces[promoKey] || move.promotion;
      text += `, ${promoName}`;
    }
  }

  // Separate follow-up phrases with a comma so trailing rank digits in DE/CS/PL are never read as ordinals ("1." -> "erste")
  if (isCheckmate) text += `, ${pack.speech.checkmate}`;
  else if (isDraw) text += `, ${pack.speech.draw}`;
  else if (isCheck) text += `, ${pack.speech.check}`;

  if (includeTurnPrompt && !isCheckmate && !isDraw) {
    text += `, ${nextTurn === 'w' ? pack.speech.whiteToMove : pack.speech.blackToMove}`;
  }
  return text;
}

export function formatBoardSummaryForSpeech(
  chess: Chess,
  lastVerboseMove: {
    color?: 'w' | 'b';
    piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
    from: string;
    to: string;
    san: string;
    captured?: string;
    promotion?: string;
  } | null,
  lang: LanguageCode,
  openingName?: string
): string {
  const pack = getPack(lang);
  const parts: string[] = [];
  if (lastVerboseMove) {
    parts.push(
      formatMoveForSpeech(
        lastVerboseMove,
        lang,
        chess.turn(),
        chess.inCheck(),
        chess.isCheckmate(),
        chess.isDraw(),
        false
      )
    );
  }
  if (chess.isCheckmate()) {
    parts.push(pack.speech.checkmate);
  } else if (chess.isDraw()) {
    parts.push(pack.speech.draw);
  } else {
    if (chess.inCheck()) parts.push(pack.speech.check);
    parts.push(chess.turn() === 'w' ? pack.speech.whiteToMove : pack.speech.blackToMove);
  }
  if (openingName) parts.push(openingName);
  return parts.join('. ');
}

export function formatPiecesForSpeech(chess: Chess, lang: LanguageCode): string {
  const pack = getPack(lang);
  const whiteList: string[] = [];
  const blackList: string[] = [];
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f];
      if (!cell) continue;
      const entry = `${pack.speech.pieces[cell.type]} ${formatSquareForSpeech(`${files[f]}${ranks[r]}`, lang)}`;
      if (cell.color === 'w') whiteList.push(entry);
      else blackList.push(entry);
    }
  }
  return `${pack.common.white}, ${whiteList.join(', ')}. ${pack.common.black}, ${blackList.join(', ')}.`;
}

// ============================================================================
// FIFO SPEECH SYNTHESIS QUEUE + MOBILE UNLOCK + SERBIAN WEB FALLBACK
// ============================================================================

interface SpeechJob {
  text: string;
  lang: LanguageCode;
  rate: number;
  resolve: () => void;
}

const speechQueue: SpeechJob[] = [];
let speakingActive = false;
let speechUnlocked = false;
let speechGeneration = 0;
let cachedVoices: SpeechSynthesisVoice[] = [];
// Module-level reference prevents Chrome/Safari from garbage-collecting active utterances mid-sentence
let activeUtterance: SpeechSynthesisUtterance | null = null;
let lastCancelAt = 0;
const speechStateListeners = new Set<(speaking: boolean) => void>();

function notifySpeechState(active: boolean) {
  for (const fn of speechStateListeners) {
    try {
      fn(active);
    } catch {
      // ignore listener errors
    }
  }
}

export function onSpeechStateChange(fn: (speaking: boolean) => void): () => void {
  speechStateListeners.add(fn);
  return () => speechStateListeners.delete(fn);
}

export function isCurrentlySpeaking(): boolean {
  return speakingActive || speechQueue.length > 0;
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const v = window.speechSynthesis.getVoices();
  if (v && v.length > 0) cachedVoices = v;
  return cachedVoices;
}

async function waitForVoicesReady(): Promise<SpeechSynthesisVoice[]> {
  const immediate = refreshVoices();
  if (immediate.length > 0 || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return immediate;
  }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve(refreshVoices());
    };
    const timer = setTimeout(finish, 300);
    const prev = window.speechSynthesis.onvoiceschanged;
    window.speechSynthesis.onvoiceschanged = (ev) => {
      if (typeof prev === 'function') {
        try { prev.call(window.speechSynthesis, ev); } catch { /* ignore */ }
      }
      clearTimeout(timer);
      finish();
    };
  });
}

/** Unlock iOS Safari / Android Chrome speechSynthesis on the first user gesture and preload voices. */
export function ensureSpeechUnlocked(): void {
  if (typeof window === 'undefined' || speechUnlocked) return;
  speechUnlocked = true;

  if ('speechSynthesis' in window) {
    refreshVoices();
    try {
      window.speechSynthesis.onvoiceschanged = () => {
        refreshVoices();
      };
    } catch {
      // ignore
    }
    const unlock = () => {
      try {
        refreshVoices();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }
}

const NOVELTY_VOICE_RE = /\b(eddy|flo|grandma|grandpa|jacques|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|espeak)\b/i;
const PREMIUM_LOCAL_RE = /\b(enhanced|premium|siri|amélie|amelie|thomas|audrey|aurélie|aurelie|denise|henri|julie|paul|lana|samantha|ava|daniel|karen|moira|serena)\b/i;
const NEURAL_ONLINE_RE = /\b(natural|neural|online|wavenet|studio)\b/i;

function rankCandidateVoices(
  voices: SpeechSynthesisVoice[],
  predicate: (v: SpeechSynthesisVoice) => boolean,
  preferCloudNeural = false
): SpeechSynthesisVoice[] {
  const matches = voices.filter(predicate);
  if (matches.length === 0) return [];
  const score = (v: SpeechSynthesisVoice): number => {
    if (NOVELTY_VOICE_RE.test(v.name)) return 100;
    const isNeural = NEURAL_ONLINE_RE.test(v.name);
    const isPremiumLocal = v.localService && PREMIUM_LOCAL_RE.test(v.name);
    const isGoogle = /\bgoogle\b/i.test(v.name);
    if (preferCloudNeural) {
      if (isNeural) return 1;
      if (isPremiumLocal) return 2;
      if (isGoogle) return 3;
      if (!v.localService) return 4;
      return 5;
    }
    // For languages like French/English/German, local enhanced/standard voices start instantaneously
    // and never hang silently like Chrome's cloud voices can.
    if (isPremiumLocal) return 1;
    if (isNeural) return 2;
    if (v.localService) return 3;
    if (isGoogle) return 4;
    return 5;
  };
  return [...matches].sort((a, b) => score(a) - score(b));
}

function sanitizeSouthSlavicSquares(text: string, lang: LanguageCode): string {
  const files = lang === 'sr' ? SR_CYR_FILES : HR_LAT_FILES;
  const ranks = lang === 'sr' ? SR_CYR_RANKS : HR_LAT_RANKS;
  let out = text.replace(/:\s*/g, ', ');
  // Convert any standalone chess square ("g4", "G 4", "d1") to phonetic file + cardinal rank ("ge četiri", "de jedan")
  out = out.replace(
    /\b([a-hA-H])\s?([1-8])\b/g,
    (_m, f: string, r: string) => `${files[f.toLowerCase()] ?? f} ${ranks[r] ?? r}`
  );
  // Also catch already-phonetic file names followed by a bare rank digit ("de 1", "де 4")
  out = out.replace(
    /(^|[^\p{L}\p{N}])(а|бе|це|де|е|еф|ге|ха|a|be|ce|de|e|ef|ge|ha)\s+([1-8])(?=$|[^\p{L}\p{N}])/giu,
    (_m, pre: string, fWord: string, r: string) => `${pre}${fWord} ${ranks[r] ?? r}`
  );
  return out;
}

function resolveWebVoiceAndText(
  text: string,
  lang: LanguageCode,
  voices: SpeechSynthesisVoice[]
): { speakStr: string; locale: string; candidates: SpeechSynthesisVoice[] } {
  const pack = getPack(lang);
  const targetLocale = pack.locale.toLowerCase();
  const langPrefix = targetLocale.split('-')[0];
  const preparedText = lang === 'sr' || lang === 'hr' ? sanitizeSouthSlavicSquares(text, lang) : text;
  const preferCloudNeural = lang === 'sr' || lang === 'hr';

  const normLang = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-');
  const exact = rankCandidateVoices(voices, (v) => normLang(v) === targetLocale, preferCloudNeural);
  const prefix = rankCandidateVoices(
    voices,
    (v) => {
      const nl = normLang(v);
      return nl !== targetLocale && (nl.startsWith(`${langPrefix}-`) || nl === langPrefix);
    },
    preferCloudNeural
  );
  const combined = [...exact, ...prefix];
  if (combined.length > 0) {
    return { speakStr: preparedText, locale: combined[0].lang, candidates: combined };
  }

  // Serbian web fallback: browsers often lack an sr-RS voice, so transliterate Cyrillic -> Latin
  // and pair with bs/hr regional voices (never Slovenian `sl`, whose pronunciation differs sharply).
  if (lang === 'sr') {
    const latinText = sanitizeSouthSlavicSquares(serbianCyrillicToLatin(preparedText), 'hr');
    const bs = rankCandidateVoices(voices, (v) => normLang(v).startsWith('bs'), true);
    const hr = rankCandidateVoices(voices, (v) => normLang(v).startsWith('hr'), true);
    const regional = [...bs, ...hr];
    if (regional.length > 0) {
      return { speakStr: latinText, locale: regional[0].lang, candidates: regional };
    }
    return { speakStr: latinText, locale: 'hr-HR', candidates: [] };
  }

  return { speakStr: preparedText, locale: pack.locale, candidates: [] };
}

async function runSingleUtterance(job: SpeechJob, gen: number): Promise<void> {
  if (gen !== speechGeneration) return;
  const pack = getPack(job.lang);

  // 1. Native Android/iOS Capacitor TTS plugin (solves silent WebView TTS on mobile APK!)
  const capSpeech = getCapacitorSpeech();
  if (capSpeech) {
    try {
      const nativeText = job.lang === 'sr' || job.lang === 'hr' ? sanitizeSouthSlavicSquares(job.text, job.lang) : job.text;
      await capSpeech.speak({ text: nativeText, locale: pack.locale, rate: job.rate });
      return;
    } catch {
      // Fall through to Web SpeechSynthesis if native plugin fails
    }
  }

  // 2. Web SpeechSynthesis (works on Desktop Web, Mobile Safari/Chrome, Electron macOS/Windows)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const voices = await waitForVoicesReady();
    if (gen !== speechGeneration) return;

    const { speakStr, locale, candidates } = resolveWebVoiceAndText(job.text, job.lang, voices);
    const speakOnce = (useVoice: SpeechSynthesisVoice | null, useLocale: string) =>
      new Promise<boolean>((resolve) => {
        let settled = false;
        let started = false;
        let keepAlive: ReturnType<typeof setInterval> | null = null;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(startTimer);
          clearTimeout(safetyTimer);
          if (keepAlive) clearInterval(keepAlive);
          if (activeUtterance === utter) activeUtterance = null;
          resolve(ok);
        };

        // Allow neural voices up to 2.2s to start without getting cut off prematurely
        const startTimer = setTimeout(() => {
          if (!started && !settled) {
            try {
              window.speechSynthesis.cancel();
              lastCancelAt = Date.now();
            } catch { /* ignore */ }
            done(false);
          }
        }, 2200);

        const estimatedMs = Math.max(3000, Math.min(20000, (speakStr.length / Math.max(0.5, job.rate)) * 145 + 2200));
        const safetyTimer = setTimeout(() => done(started), estimatedMs);

        const utter = new SpeechSynthesisUtterance(speakStr);
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          utter.lang = useVoice?.lang || useLocale;
          if (useVoice) utter.voice = useVoice;
          // Keep natural 1.0 pitch across all languages (non-1.0 pitch causes robotic glitches on sr/hr voices)
          utter.rate = Math.max(0.55, Math.min(1.5, job.rate));
          utter.pitch = 1.0;
          utter.volume = 1.0;
          activeUtterance = utter;
          utter.onstart = () => {
            started = true;
            clearTimeout(startTimer);
            // Work around Chrome's 15-second SpeechSynthesis stall bug
            keepAlive = setInterval(() => {
              try {
                if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
                  window.speechSynthesis.pause();
                  window.speechSynthesis.resume();
                }
              } catch { /* ignore */ }
            }, 9000);
          };
          utter.onend = () => done(true);
          utter.onerror = () => done(false);
          window.speechSynthesis.speak(utter);
        } catch {
          done(false);
        }
      });

    // Respect Chrome/Safari settle window after cancel() so speak() is never silently swallowed
    const sinceCancel = Date.now() - lastCancelAt;
    if (sinceCancel < 95) {
      await new Promise((r) => setTimeout(r, 95 - sinceCancel));
    }

    // Try up to 4 ranked candidate voices, then OS default for locale
    const attempts: Array<SpeechSynthesisVoice | null> = [...candidates.slice(0, 4), null];
    for (let i = 0; i < attempts.length; i++) {
      if (gen !== speechGeneration) return;
      if (i > 0) {
        // Yield briefly after a failed/canceled candidate so Chrome doesn't drop the next utterance
        await new Promise((r) => setTimeout(r, 110));
      }
      const ok = await speakOnce(attempts[i], locale);
      if (ok) return;
    }
  }

  // 3. Electron native OS TTS fallback (macOS `say` / Windows SAPI) if Web SpeechSynthesis failed
  const desktop = getDesktopBridge();
  if (desktop?.speak) {
    try {
      const speakStr =
        job.lang === 'sr'
          ? sanitizeSouthSlavicSquares(serbianCyrillicToLatin(job.text), 'hr')
          : job.lang === 'hr'
            ? sanitizeSouthSlavicSquares(job.text, 'hr')
            : job.text;
      await desktop.speak(speakStr, pack.locale, job.rate);
    } catch {
      // ignore
    }
  }
}

async function drainSpeechQueue(): Promise<void> {
  if (speakingActive) return;
  if (speechQueue.length === 0) return;
  speakingActive = true;
  notifySpeechState(true);

  const gen = speechGeneration;
  // Brief lead-in so wooden move sound finishes cleanly before speech audio starts
  await new Promise((r) => setTimeout(r, 110));
  while (speechQueue.length > 0 && gen === speechGeneration) {
    const job = speechQueue.shift()!;
    try {
      await runSingleUtterance(job, gen);
    } catch {
      // ignore utterance error
    }
    job.resolve();
    // Brief natural breathing gap between consecutive queued announcements
    if (speechQueue.length > 0 && gen === speechGeneration) {
      await new Promise((r) => setTimeout(r, 220));
    }
  }

  if (gen === speechGeneration) {
    speakingActive = false;
    notifySpeechState(false);
  }
}

export function cancelSpeech(): void {
  speechGeneration += 1;
  while (speechQueue.length > 0) {
    const j = speechQueue.shift();
    j?.resolve();
  }
  speakingActive = false;
  notifySpeechState(false);

  const capSpeech = getCapacitorSpeech();
  capSpeech?.stopSpeaking().catch(() => {});

  const desktop = getDesktopBridge();
  desktop?.stopSpeaking?.().catch(() => {});

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      activeUtterance = null;
      lastCancelAt = Date.now();
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Queue speech so moves never cut each other off.
 * Returns a Promise that resolves only after this utterance finishes playing.
 */
export function speakQueued(
  text: string,
  lang: LanguageCode,
  enabled: boolean,
  rate = 0.9
): Promise<void> {
  if (!enabled || !text.trim()) return Promise.resolve();
  ensureSpeechUnlocked();
  return new Promise<void>((resolve) => {
    speechQueue.push({ text: text.trim(), lang, rate, resolve });
    void drainSpeechQueue();
  });
}

/**
 * Cancel anything currently speaking and speak immediately (used for explicit user actions like Read Board or settings test).
 */
export function speakImmediate(
  text: string,
  lang: LanguageCode,
  enabled: boolean,
  rate = 0.9
): Promise<void> {
  if (!enabled || !text.trim()) return Promise.resolve();
  cancelSpeech();
  return speakQueued(text, lang, enabled, rate);
}

/** Backward-compatible helper (queues without cutting off previous moves). */
export function speakText(
  text: string,
  lang: LanguageCode,
  enabled: boolean,
  rate = 0.9,
  interrupt = false
): Promise<void> {
  return interrupt ? speakImmediate(text, lang, enabled, rate) : speakQueued(text, lang, enabled, rate);
}

/**
 * Wait until all queued speech finishes playing, then pause `extraPauseMs` so blind players
 * have comfortable time to hear and process the move before the opponent responds.
 */
export async function waitForSpeechIdle(extraPauseMs = 0): Promise<void> {
  if (isCurrentlySpeaking()) {
    await new Promise<void>((resolve) => {
      const check = () => {
        if (!isCurrentlySpeaking()) {
          unsub();
          resolve();
        }
      };
      const unsub = onSpeechStateChange((active) => {
        if (!active) check();
      });
      check();
    });
  }
  if (extraPauseMs > 0) {
    await new Promise((r) => setTimeout(r, extraPauseMs));
  }
}

// ============================================================================
// ALWAYS-ON CONTINUOUS VOICE CONTROLLER (WEB + MOBILE APK + DESKTOP ELECTRON)
// ============================================================================

export type VoiceControllerState = 'off' | 'listening' | 'paused_for_speech' | 'restarting' | 'error';

export function isVoiceRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  if (getCapacitorSpeech()) return true;
  if (getDesktopBridge()?.startVoice) return true;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

interface WebSpeechRec {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: {
    resultIndex?: number;
    results: ArrayLike<{ isFinal?: boolean; length: number; [idx: number]: { transcript: string } }>;
  }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export interface ContinuousVoiceCallbacks {
  getLang: () => LanguageCode;
  onTranscripts: (transcripts: string[]) => void;
  onStateChange: (state: VoiceControllerState) => void;
  onError: (msg: string) => void;
}

/**
 * Persistent toggleable voice listener:
 * Once started, remains ON across moves, browser timeouts, and TTS announcements
 * until explicitly stopped via `stop()` (button/touch, V shortcut, or voice stop command).
 */
export class ContinuousVoiceController {
  private active = false;
  private pausedForTts = false;
  private webRec: WebSpeechRec | null = null;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private ttsUnsub: (() => void) | null = null;
  private nativeCleanups: Array<() => void> = [];
  private consecutiveTransientErrors = 0;
  private callbacks: ContinuousVoiceCallbacks;

  constructor(callbacks: ContinuousVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  isActive(): boolean {
    return this.active;
  }

  async start(): Promise<void> {
    if (this.active) return;
    this.active = true;
    this.consecutiveTransientErrors = 0;
    this.pausedForTts = isCurrentlySpeaking();

    // Pause recognition automatically while TTS speaks so mic never hears the app's own announcements
    this.ttsUnsub = onSpeechStateChange((speaking) => {
      if (!this.active) return;
      if (speaking) {
        this.pausedForTts = true;
        this.callbacks.onStateChange('paused_for_speech');
        this.stopCurrentSessionOnly();
      } else {
        this.pausedForTts = false;
        this.scheduleRestart(380);
      }
    });

    if (this.pausedForTts) {
      this.callbacks.onStateChange('paused_for_speech');
      return;
    }

    await this.beginSession();
  }

  stop(): void {
    this.active = false;
    this.pausedForTts = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    this.ttsUnsub?.();
    this.ttsUnsub = null;
    this.stopCurrentSessionOnly();
    this.cleanupNativeListeners();
    this.callbacks.onStateChange('off');
  }

  /** Call when language changes while mic is toggled ON so locale updates seamlessly. */
  refreshLanguage(): void {
    if (!this.active || this.pausedForTts) return;
    this.stopCurrentSessionOnly();
    this.scheduleRestart(220);
  }

  private scheduleRestart(delayMs: number): void {
    if (!this.active || this.pausedForTts) return;
    if (this.restartTimer) clearTimeout(this.restartTimer);
    this.callbacks.onStateChange('restarting');
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      if (!this.active || this.pausedForTts) return;
      void this.beginSession();
    }, delayMs);
  }

  private cleanupNativeListeners(): void {
    while (this.nativeCleanups.length > 0) {
      const fn = this.nativeCleanups.pop();
      try {
        fn?.();
      } catch {
        // ignore
      }
    }
  }

  private stopCurrentSessionOnly(): void {
    if (this.webRec) {
      const rec = this.webRec;
      this.webRec = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    const cap = getCapacitorSpeech();
    if (cap) {
      cap.stopListening().catch(() => {});
    }
    const desktop = getDesktopBridge();
    if (desktop?.stopVoice) {
      desktop.stopVoice().catch(() => {});
    }
  }

  private async beginSession(): Promise<void> {
    if (!this.active || this.pausedForTts) return;
    const lang = this.callbacks.getLang();
    const locale = getPack(lang).locale;

    // 1. Native Mobile (Capacitor Android/iOS)
    const cap = getCapacitorSpeech();
    if (cap) {
      try {
        this.cleanupNativeListeners();
        const hRes = await cap.addListener('speechResult', (data) => {
          if (!this.active || this.pausedForTts) return;
          const list = Array.isArray(data.transcripts)
            ? (data.transcripts as string[])
            : typeof data.transcript === 'string'
              ? [data.transcript]
              : [];
          if (list.length > 0) {
            this.consecutiveTransientErrors = 0;
            this.callbacks.onTranscripts(list);
          }
        });
        const hErr = await cap.addListener('speechError', (data) => {
          if (!this.active) return;
          const code = String(data.error || '');
          const fatal = Boolean(data.fatal) || code === 'permission-denied';
          if (fatal) {
            this.callbacks.onError(String(data.message || 'Microphone permission denied.'));
            this.stop();
          } else if (!this.pausedForTts) {
            this.scheduleRestart(450);
          }
        });
        const hState = await cap.addListener('speechState', (data) => {
          if (!this.active || this.pausedForTts) return;
          if (data.state === 'ended' || data.state === 'idle') {
            this.scheduleRestart(300);
          } else if (data.state === 'listening') {
            this.callbacks.onStateChange('listening');
          }
        });
        this.nativeCleanups.push(
          () => { void hRes.remove(); },
          () => { void hErr.remove(); },
          () => { void hState.remove(); }
        );
        this.callbacks.onStateChange('listening');
        await cap.startListening({ locale });
        return;
      } catch (err) {
        this.callbacks.onError(err instanceof Error ? err.message : 'Native microphone unavailable.');
        this.stop();
        return;
      }
    }

    // 2. Native Desktop (Electron macOS DMG / Windows EXE)
    const desktop = getDesktopBridge();
    if (desktop?.startVoice) {
      const hasNative = desktop.hasNativeVoice ? await desktop.hasNativeVoice().catch(() => false) : true;
      if (hasNative) {
        this.cleanupNativeListeners();
        if (desktop.onVoiceResult) {
          this.nativeCleanups.push(
            desktop.onVoiceResult(({ transcripts }) => {
              if (!this.active || this.pausedForTts) return;
              if (transcripts?.length) {
                this.consecutiveTransientErrors = 0;
                this.callbacks.onTranscripts(transcripts);
              }
            })
          );
        }
        if (desktop.onVoiceError) {
          this.nativeCleanups.push(
            desktop.onVoiceError(({ error, fatal }) => {
              if (!this.active) return;
              if (fatal) {
                this.callbacks.onError(error || 'Voice recognition permission denied.');
                this.stop();
              } else {
                this.callbacks.onError(error);
                if (!this.pausedForTts) this.scheduleRestart(600);
              }
            })
          );
        }
        if (desktop.onVoiceState) {
          this.nativeCleanups.push(
            desktop.onVoiceState(({ state }) => {
              if (!this.active || this.pausedForTts) return;
              if (state === 'listening') this.callbacks.onStateChange('listening');
              else if (state === 'ended') this.scheduleRestart(350);
            })
          );
        }
        const res = await desktop.startVoice(locale);
        if (res.ok) {
          this.callbacks.onStateChange('listening');
          return;
        }
        if (res.error) {
          this.callbacks.onError(res.error);
          this.stop();
          return;
        }
      }
    }

    // 3. Web Speech API (Desktop/Mobile Chrome, Safari, Edge, PWA)
    const w = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
    const SpeechRec = (w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => WebSpeechRec) | undefined;

    if (!SpeechRec) {
      this.callbacks.onError(getPack(lang).play.voiceUnavailable);
      this.stop();
      return;
    }

    try {
      const rec = new SpeechRec();
      this.webRec = rec;
      rec.lang = locale;
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      rec.continuous = true;

      rec.onresult = (evt) => {
        if (!this.active || this.pausedForTts) return;
        const startIdx = typeof evt.resultIndex === 'number' ? evt.resultIndex : evt.results.length - 1;
        for (let i = Math.max(0, startIdx); i < evt.results.length; i++) {
          const item = evt.results[i];
          if (!item || item.isFinal === false) continue;
          const alts: string[] = [];
          for (let j = 0; j < item.length; j++) {
            const tr = item[j]?.transcript?.trim();
            if (tr) alts.push(tr);
          }
          if (alts.length > 0) {
            this.consecutiveTransientErrors = 0;
            this.callbacks.onTranscripts(alts);
          }
        }
      };

      rec.onerror = (evt) => {
        if (!this.active) return;
        const code = evt.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          this.callbacks.onError(getPack(this.callbacks.getLang()).play.voicePermDenied);
          this.stop();
          return;
        }
        if (code === 'audio-capture') {
          this.callbacks.onError(getPack(this.callbacks.getLang()).play.voiceNoMic);
          this.stop();
          return;
        }
        if (code === 'no-speech' || code === 'aborted') {
          // Normal silence timeout — keep toggle ON and let onend restart seamlessly
          return;
        }
        if (code === 'network') {
          this.consecutiveTransientErrors += 1;
          if (this.consecutiveTransientErrors >= 3) {
            this.callbacks.onError(getPack(this.callbacks.getLang()).play.voiceNetworkError);
            this.stop();
            return;
          }
        }
      };

      rec.onend = () => {
        if (this.webRec === rec) this.webRec = null;
        if (!this.active || this.pausedForTts) return;
        // Auto-restart so voice stays ON until explicitly deactivated by user or voice command
        this.scheduleRestart(280);
      };

      this.callbacks.onStateChange('listening');
      rec.start();
    } catch {
      this.callbacks.onError(getPack(lang).play.voicePermDenied);
      this.stop();
    }
  }
}
