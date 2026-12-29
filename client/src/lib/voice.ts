import { Chess, type Square } from 'chess.js';
import type { LanguageCode } from '@sah/shared';
import { getPack } from './i18n';

/**
 * Multilingual Voice Control (SpeechRecognition) + Spoken Move & Board Reader (SpeechSynthesis)
 * supporting English, German, French, Russian, Chinese, Hindi, Polish, Croatian, and Serbian.
 */

const PIECE_ALIASES: Array<{ piece: 'n' | 'b' | 'r' | 'q' | 'k'; words: string[] }> = [
  { piece: 'n', words: ['knight', 'night', 'springer', 'cavalier', 'конь', 'коня', '马', 'घोड़ा', 'घोडा', 'skoczek', 'skakač', 'skakac', 'скакач', 'konj'] },
  { piece: 'b', words: ['bishop', 'läufer', 'laufer', 'fou', 'слон', '象', '相', 'ऊँट', 'ऊंट', 'goniec', 'lovac', 'ловац'] },
  { piece: 'r', words: ['rook', 'turm', 'tour', 'ладья', 'ладью', '车', 'हाथी', 'wieża', 'wieza', 'top', 'топ'] },
  { piece: 'q', words: ['queen', 'dame', 'ферзь', 'ферзя', '后', 'वज़ीर', 'वजीर', 'रानी', 'hetman', 'dama', 'kraljica', 'дама', 'краљица'] },
  { piece: 'k', words: ['king', 'könig', 'konig', 'roi', 'король', 'короля', '王', 'राजा', 'król', 'krol', 'kralj', 'краљ'] },
];

const CASTLE_KING_WORDS = ['castle kingside', 'short castle', 'kingside castle', 'kurze rochade', 'petit roque', 'короткая рокировка', '王翼易位', '短易位', 'किंगसाइड कैसल', 'krótka roszada', 'krotka roszada', 'mala rokada', 'мала рокада', 'o-o'];
const CASTLE_QUEEN_WORDS = ['castle queenside', 'long castle', 'queenside castle', 'lange rochade', 'grand roque', 'длинная рокировка', '后翼易位', '长易位', 'क्वीनसाइड कैसल', 'długa roszada', 'dluga roszada', 'velika rokada', 'велика рокада', 'o-o-o'];

const FILE_WORD_MAP: Record<string, string> = {
  alpha: 'a', bravo: 'b', charlie: 'c', delta: 'd', echo: 'e', foxtrot: 'f', golf: 'g', hotel: 'h',
  а: 'a', б: 'b', ц: 'c', д: 'd', е: 'e', ф: 'f', г: 'g', х: 'h',
  one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8',
  eins: '1', zwei: '2', drei: '3', vier: '4', fünf: '5', sechs: '6', sieben: '7', acht: '8',
  un: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six_fr: '6', sept: '7', huit: '8',
  jedan: '1', dva: '2', tri: '3', četiri: '4', cetiri: '4', pet: '5', šest: '6', sest: '6', sedam: '7', osam: '8',
  jeden: '1', dwa: '2', trzy: '3', cztery: '4', pięć: '5', piec: '5', sześć: '6', szesc: '6', siedem: '7', osiem: '8',
  один: '1', два: '2', три: '3', четыре: '4', пять: '5', шесть: '6', семь: '7', восемь: '8',
  一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8',
};

export type ParsedVoiceCommand =
  | { type: 'move'; from: Square; to: Square; promotion?: string; san: string }
  | { type: 'action'; action: 'undo' | 'resign' | 'read' | 'hint' }
  | null;

export function parseMoveTextOrSpeech(raw: string, fen: string): ParsedVoiceCommand {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;

  // Voice utility actions
  if (/\b(takeback|undo|zurück|annuler|отменить|悔棋|वापस|cofnij|vrati|врати)\b/i.test(cleaned)) {
    return { type: 'action', action: 'undo' };
  }
  if (/\b(read board|position|brett vorlesen|lire|доску|朗读|बोर्ड|czytaj|pročitaj|прочитај)\b/i.test(cleaned)) {
    return { type: 'action', action: 'read' };
  }
  if (/\b(resign|aufgeben|abandonner|сдаться|认输|हार|poddaj|predaj|предај)\b/i.test(cleaned)) {
    return { type: 'action', action: 'resign' };
  }

  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });

  // 1. Direct SAN match (e.g. "Nf3", "e4", "O-O", "Qxd5")
  const trimmedOrig = raw.trim();
  const directSan = legal.find((m) => m.san.toLowerCase() === trimmedOrig.toLowerCase());
  if (directSan) {
    return { type: 'move', from: directSan.from as Square, to: directSan.to as Square, promotion: directSan.promotion, san: directSan.san };
  }

  // 2. Castling phrases across all 9 languages
  if (CASTLE_QUEEN_WORDS.some((w) => cleaned.includes(w))) {
    const m = legal.find((mv) => mv.san === 'O-O-O');
    if (m) return { type: 'move', from: m.from as Square, to: m.to as Square, san: m.san };
  }
  if (CASTLE_KING_WORDS.some((w) => cleaned.includes(w)) || cleaned.includes('castle') || cleaned.includes('rochade') || cleaned.includes('roque') || cleaned.includes('рокировка') || cleaned.includes('roszada') || cleaned.includes('rokada') || cleaned.includes('рокада')) {
    const m = legal.find((mv) => mv.san === 'O-O') ?? legal.find((mv) => mv.san === 'O-O-O');
    if (m) return { type: 'move', from: m.from as Square, to: m.to as Square, san: m.san };
  }

  // Normalize spoken words to coordinates
  let normalized = cleaned;
  for (const [word, rep] of Object.entries(FILE_WORD_MAP)) {
    normalized = normalized.replace(new RegExp(`\\b${word}\\b`, 'gi'), rep);
  }
  normalized = normalized.replace(/\s+/g, ' ');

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

  // 4. Piece + target square (e.g., "Knight f3", "Skakač f3", "Springer f3", "Конь f3", "马 f3")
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

export function formatMoveForSpeech(
  move: { piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; from: string; to: string; san: string; captured?: string },
  lang: LanguageCode,
  nextTurn: 'w' | 'b',
  isCheck: boolean,
  isCheckmate: boolean,
  isDraw: boolean
): string {
  const pack = getPack(lang);
  let text = '';
  if (move.san.startsWith('O-O-O')) {
    text = pack.speech.castlesQueen;
  } else if (move.san.startsWith('O-O')) {
    text = pack.speech.castlesKing;
  } else {
    const pieceName = pack.speech.pieces[move.piece] || move.piece;
    const action = move.captured ? pack.speech.captures : pack.speech.movesTo;
    text = `${pieceName} ${move.from} ${action} ${move.to}`;
  }
  if (isCheckmate) text += `. ${pack.speech.checkmate}`;
  else if (isDraw) text += `. ${pack.speech.draw}`;
  else if (isCheck) text += `. ${pack.speech.check}`;
  else text += `. ${nextTurn === 'w' ? pack.speech.whiteToMove : pack.speech.blackToMove}`;
  return text;
}

export function speakText(text: string, lang: LanguageCode, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const pack = getPack(lang);
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = pack.locale;
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on restricted WebViews
  }
}

export function isVoiceRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startVoiceRecognition(
  lang: LanguageCode,
  onResult: (transcript: string) => void,
  onEnd: () => void,
  onError: (msg: string) => void
): (() => void) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const SpeechRec = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | (new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        continuous: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      })
    | undefined;

  if (!SpeechRec) {
    onError('Voice recognition is unavailable in this browser — use the accessible move input box instead.');
    onEnd();
    return null;
  }

  try {
    const rec = new SpeechRec();
    rec.lang = getPack(lang).locale;
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    rec.continuous = false;

    rec.onresult = (evt) => {
      const first = evt.results?.[0]?.[0]?.transcript;
      if (first) onResult(first);
    };
    rec.onerror = (evt) => {
      onError(evt.error ? `Mic: ${evt.error}` : 'Voice input failed');
    };
    rec.onend = () => onEnd();
    rec.start();
    return () => {
      try { rec.stop(); } catch { /* ignore */ }
    };
  } catch {
    onError('Microphone permission denied or unavailable.');
    onEnd();
    return null;
  }
}
