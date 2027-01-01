export type BufferEntryType = 'fen' | 'pgn';

export interface BufferEntry {
  id: string;
  name: string;
  type: BufferEntryType;
  value: string;
  createdAt: string;
}

const STORAGE_KEY = 'sah_pgn_fen_buffer';
const MAX_ENTRIES = 100;

export function loadBuffer(): BufferEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBuffer(entries: BufferEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // ignore storage quota errors
  }
}

export function detectBufferType(value: string): BufferEntryType {
  const trimmed = value.trim();
  const parts = trimmed.split(/\s+/);
  // Basic FEN heuristic: 4-6 parts where first part has 7 slashes
  if (parts.length >= 2 && parts.length <= 6 && (parts[0].match(/\//g) || []).length === 7) {
    return 'fen';
  }
  return 'pgn';
}

export function addBufferEntry(input: { name?: string; value: string; type?: BufferEntryType }): BufferEntry[] {
  const value = input.value.trim();
  if (!value) return loadBuffer();
  const type = input.type ?? detectBufferType(value);
  const existing = loadBuffer();
  const entry: BufferEntry = {
    id: `buf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: input.name?.trim() || `${type.toUpperCase()} #${existing.length + 1}`,
    type,
    value,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...existing.filter((e) => e.value !== value || e.type !== type)].slice(0, MAX_ENTRIES);
  saveBuffer(next);
  return next;
}

export function renameBufferEntry(id: string, name: string): BufferEntry[] {
  const next = loadBuffer().map((e) => (e.id === id ? { ...e, name: name.trim() || e.name } : e));
  saveBuffer(next);
  return next;
}

export function deleteBufferEntry(id: string): BufferEntry[] {
  const next = loadBuffer().filter((e) => e.id !== id);
  saveBuffer(next);
  return next;
}
