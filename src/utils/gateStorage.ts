import { AscensionGateKey, AscensionGateTopicRef } from '../types';

export const ASCENSION_GATES_STORAGE_KEY = 'cele_ascension_gates';
export const GATE_TIMER_SECONDS_KEY = 'cele_gate_timer_seconds';
export const GATE_SYNCED_SECONDS_KEY = 'cele_gate_synced_seconds_v1';
export const GENERAL_STUDY_SECONDS_KEY = 'cele_general_study_seconds';

const LEGACY_GATE_IDB_NAME = 'cele_ascension_gate_db';

/**
 * Purges any legacy IndexedDB database left behind from older versions that
 * cached exam PDFs locally, freeing up browser storage cleanly.
 */
export async function clearAllGatePdfBlobs(): Promise<void> {
  try {
    if (typeof indexedDB === 'undefined') return;
    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      const timer = typeof window !== 'undefined' ? window.setTimeout(finish, 1500) : null;
      try {
        const req = indexedDB.deleteDatabase(LEGACY_GATE_IDB_NAME);
        req.onsuccess = () => {
          if (timer !== null) window.clearTimeout(timer);
          finish();
        };
        req.onerror = () => {
          if (timer !== null) window.clearTimeout(timer);
          finish();
        };
        req.onblocked = () => {
          if (timer !== null) window.clearTimeout(timer);
          finish();
        };
      } catch {
        if (timer !== null) window.clearTimeout(timer);
        finish();
      }
    });
  } catch (err) {
    console.warn('Error deleting legacy Gate PDF IndexedDB:', err);
  }
}

const GATE_TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const VALID_ANSWER_LETTERS = new Set(['A', 'B', 'C', 'D', 'E']);

export function sanitizeGateKeyMetadata(raw: unknown): AscensionGateKey | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, any>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.title !== 'string' || !item.title.trim()) return null;

  const subject =
    item.subject === 'MSTE' || item.subject === 'PSAD' || item.subject === 'HPGE'
      ? item.subject
      : 'PSAD';

  const sanitizeTopicRef = (t: any): AscensionGateTopicRef | null => {
    if (!t || typeof t !== 'object' || typeof t.topicId !== 'string' || !t.topicId.trim()) {
      return null;
    }
    return {
      topicId: t.topicId.trim(),
      code: typeof t.code === 'string' ? t.code : '',
      title: typeof t.title === 'string' ? t.title : '',
      subjectArea: typeof t.subjectArea === 'string' ? t.subjectArea : '',
    };
  };

  const sanitizedTopics: AscensionGateTopicRef[] = [];
  const seenTopics = new Set<string>();
  if (Array.isArray(item.ascensionTopics)) {
    for (const t of item.ascensionTopics) {
      const clean = sanitizeTopicRef(t);
      if (clean && !seenTopics.has(clean.topicId)) {
        seenTopics.add(clean.topicId);
        sanitizedTopics.push(clean);
      }
    }
  }
  const fallbackTopic = sanitizeTopicRef(item.ascensionTopic) || sanitizedTopics[0] || {
    topicId: 'gate-topic',
    code: subject,
    title: item.title.trim(),
    subjectArea: subject,
  };
  if (sanitizedTopics.length === 0) {
    sanitizedTopics.push(fallbackTopic);
  }

  const totalItems =
    typeof item.totalItems === 'number' && Number.isFinite(item.totalItems)
      ? Math.max(1, Math.min(250, Math.round(item.totalItems)))
      : 50;
  const numChoices: 4 | 5 = item.numChoices === 5 ? 5 : 4;

  const cleanAnswerKey: Record<number, string> = {};
  if (item.answerKey && typeof item.answerKey === 'object') {
    for (const [k, v] of Object.entries(item.answerKey)) {
      const num = Number(k);
      if (!Number.isInteger(num) || num < 1 || num > 250) continue;
      if (typeof v !== 'string') continue;
      const upper = v.trim().toUpperCase();
      if (VALID_ANSWER_LETTERS.has(upper)) {
        cleanAnswerKey[num] = upper;
      }
    }
  }

  let cleanSavedProgress: AscensionGateKey['savedProgress'] = null;
  if (item.savedProgress && typeof item.savedProgress === 'object') {
    const sp = item.savedProgress as Record<string, any>;
    const userAnswers: Record<number, string> = {};
    if (sp.userAnswers && typeof sp.userAnswers === 'object') {
      for (const [k, v] of Object.entries(sp.userAnswers)) {
        const num = Number(k);
        if (!Number.isInteger(num) || num < 1 || num > 250) continue;
        if (typeof v === 'string' && VALID_ANSWER_LETTERS.has(v.trim().toUpperCase())) {
          userAnswers[num] = v.trim().toUpperCase();
        }
      }
    }
    const flaggedItems: Record<number, boolean> = {};
    if (sp.flaggedItems && typeof sp.flaggedItems === 'object') {
      for (const [k, v] of Object.entries(sp.flaggedItems)) {
        const num = Number(k);
        if (Number.isInteger(num) && num >= 1 && num <= 250 && v === true) {
          flaggedItems[num] = true;
        }
      }
    }
    cleanSavedProgress = {
      userAnswers,
      flaggedItems,
      elapsedSeconds:
        typeof sp.elapsedSeconds === 'number' && Number.isFinite(sp.elapsedSeconds)
          ? Math.max(0, Math.floor(sp.elapsedSeconds))
          : 0,
      mode: sp.mode === 'red' ? 'red' : 'practice',
      lastSavedAt:
        typeof sp.lastSavedAt === 'number' && Number.isFinite(sp.lastSavedAt)
          ? Math.floor(sp.lastSavedAt)
          : Date.now(),
      targetItemsCount:
        typeof sp.targetItemsCount === 'number' && Number.isFinite(sp.targetItemsCount)
          ? Math.max(1, Math.min(250, Math.round(sp.targetItemsCount)))
          : undefined,
    };
  }

  const createdAt =
    typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
      ? Math.floor(item.createdAt)
      : Date.now();
  const updatedAt =
    typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt)
      ? Math.floor(item.updatedAt)
      : createdAt;

  return {
    id: item.id.trim(),
    title: item.title.trim(),
    subject,
    ascensionTopic: fallbackTopic,
    ascensionTopics: sanitizedTopics,
    answerKey: cleanAnswerKey,
    totalItems,
    numChoices,
    attemptsCount:
      typeof item.attemptsCount === 'number' && Number.isFinite(item.attemptsCount)
        ? Math.max(0, Math.floor(item.attemptsCount))
        : 0,
    bestScore:
      typeof item.bestScore === 'number' && Number.isFinite(item.bestScore)
        ? item.bestScore
        : null,
    bestRawScore:
      typeof item.bestRawScore === 'number' && Number.isFinite(item.bestRawScore)
        ? Math.max(0, Math.floor(item.bestRawScore))
        : null,
    lastAttemptDate:
      typeof item.lastAttemptDate === 'string' && item.lastAttemptDate.trim()
        ? item.lastAttemptDate.trim()
        : null,
    savedProgress: cleanSavedProgress,
    isDeleted: Boolean(item.isDeleted),
    createdAt,
    updatedAt,
  };
}

export function loadRawGateKeys(): AscensionGateKey[] {
  try {
    const raw = localStorage.getItem(ASCENSION_GATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - GATE_TOMBSTONE_TTL_MS;
    const cleanList: AscensionGateKey[] = [];
    for (const rawItem of parsed) {
      const item = sanitizeGateKeyMetadata(rawItem);
      if (!item) continue;
      if (item.isDeleted && (item.updatedAt || item.createdAt || 0) < cutoff) continue;
      cleanList.push(item);
    }
    return cleanList;
  } catch {
    return [];
  }
}

export function loadGateKeys(): AscensionGateKey[] {
  return loadRawGateKeys().filter((item) => !item.isDeleted);
}

export function saveGateKeys(
  gates: AscensionGateKey[],
  options?: { fromRemote?: boolean; exactTombstones?: boolean; source?: string; immediate?: boolean }
): void {
  try {
    const now = Date.now();
    const cutoff = now - GATE_TOMBSTONE_TTL_MS;
    const sanitizedIncoming: AscensionGateKey[] = [];
    for (const rawGate of gates) {
      const clean = sanitizeGateKeyMetadata(rawGate);
      if (clean) sanitizedIncoming.push(clean);
    }

    let payloadToStore: AscensionGateKey[];

    if (options?.exactTombstones) {
      payloadToStore = sanitizedIncoming.filter(
        (g) => !g.isDeleted || (g.updatedAt || g.createdAt || 0) >= cutoff
      );
    } else {
      const existingRaw = loadRawGateKeys();
      const incomingIds = new Set(sanitizedIncoming.map((g) => g.id));
      const preservedTombstones = existingRaw.filter(
        (g) => g.isDeleted && !incomingIds.has(g.id) && (g.updatedAt || g.createdAt || 0) >= cutoff
      );
      payloadToStore = [...sanitizedIncoming, ...preservedTombstones];
    }

    localStorage.setItem(ASCENSION_GATES_STORAGE_KEY, JSON.stringify(payloadToStore));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('cele_gate_keys_updated', {
          detail: {
            fromRemote: Boolean(options?.fromRemote),
            source: options?.source || (options?.fromRemote ? 'remote' : 'local'),
            immediate: Boolean(options?.immediate),
          },
        })
      );
    }
  } catch (err) {
    console.warn('Error saving Ascension Gates metadata to localStorage:', err);
  }
}

export function markGateKeyDeleted(
  gateId: string,
  options?: { immediate?: boolean }
): AscensionGateKey[] {
  const now = Date.now();
  const raw = loadRawGateKeys();
  const nextRaw = raw.map((g) =>
    g.id === gateId ? { ...g, isDeleted: true, updatedAt: now } : g
  );
  saveGateKeys(nextRaw, {
    exactTombstones: true,
    immediate: options?.immediate ?? true,
  });
  return nextRaw.filter((g) => !g.isDeleted);
}

export function getGateTopics(
  item:
    | {
        ascensionTopic?: AscensionGateTopicRef | null;
        ascensionTopics?: AscensionGateTopicRef[] | null;
      }
    | null
    | undefined
): AscensionGateTopicRef[] {
  if (!item) return [];
  const rawList =
    Array.isArray(item.ascensionTopics) && item.ascensionTopics.length > 0
      ? item.ascensionTopics
      : item.ascensionTopic
      ? [item.ascensionTopic]
      : [];

  const seen = new Set<string>();
  const deduped: AscensionGateTopicRef[] = [];
  for (const ref of rawList) {
    if (!ref || !ref.topicId || seen.has(ref.topicId)) continue;
    seen.add(ref.topicId);
    deduped.push(ref);
  }
  return deduped;
}

export function loadStoredSeconds(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveStoredSeconds(key: string, seconds: number): void {
  try {
    localStorage.setItem(key, String(Math.max(0, Math.floor(seconds))));
  } catch {
    // ignore storage quota errors
  }
}

export function formatElapsedTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function formatClockDigital(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
