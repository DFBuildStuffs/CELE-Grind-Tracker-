import { AscensionTopicClaim } from '../types';
import { TIER_ORDER } from '../data/ascensionData';

export type OfflineSyncTaskKind =
  | 'user-snapshot'
  | 'ascension-claim'
  | 'ascension-meta'
  | 'ascension-backfill';

export type SyncErrorCategory =
  | 'quota'
  | 'permission'
  | 'invalid-argument'
  | 'duplicate-target'
  | 'transient-network'
  | 'unknown';

export interface ParsedSyncError {
  code: string;
  rawMessage: string;
  category: SyncErrorCategory;
}

export interface OfflineSyncQueueItem {
  id: string;
  uid: string;
  kind: OfflineSyncTaskKind;
  topicId?: string;
  claim?: AscensionTopicClaim;
  claimsMap?: Record<string, AscensionTopicClaim>;
  attempts: number;
  createdAt: number;
  updatedAt: number;
  nextRetryAt: number;
  lastError?: string;
  errorCode?: string;
  errorCategory?: SyncErrorCategory;
}

export const OFFLINE_QUEUE_STORAGE_PREFIX = 'cele_offline_sync_queue_v1_';
export const BASE_RETRY_DELAY_MS = 2000;
export const MAX_RETRY_DELAY_MS = 60000;
export const MAX_AUTO_RETRY_ATTEMPTS = 8;

export function computeExponentialBackoffDelay(attempts: number): number {
  const safeAttempts = Math.max(1, Math.floor(attempts));
  const rawDelay = Math.min(
    MAX_RETRY_DELAY_MS,
    BASE_RETRY_DELAY_MS * Math.pow(2, safeAttempts - 1)
  );
  const jitter = Math.floor(rawDelay * Math.random() * 0.15);
  return Math.min(MAX_RETRY_DELAY_MS, rawDelay + jitter);
}

function isValidQueueItem(item: unknown, expectedUid: string): item is OfflineSyncQueueItem {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<OfflineSyncQueueItem>;
  if (typeof candidate.id !== 'string' || !candidate.id) return false;
  if (candidate.uid !== expectedUid) return false;
  if (
    candidate.kind !== 'user-snapshot' &&
    candidate.kind !== 'ascension-claim' &&
    candidate.kind !== 'ascension-meta' &&
    candidate.kind !== 'ascension-backfill'
  ) {
    return false;
  }
  if (candidate.kind === 'ascension-claim' && (!candidate.topicId || !candidate.claim)) {
    return false;
  }
  if (candidate.kind === 'ascension-backfill' && (!candidate.claimsMap || typeof candidate.claimsMap !== 'object')) {
    return false;
  }
  return true;
}

export function extractFirebaseErrorCode(errOrMsg: unknown): string {
  if (!errOrMsg) return '';
  if (typeof errOrMsg === 'object' && errOrMsg !== null && 'code' in errOrMsg) {
    const rawCode = String((errOrMsg as { code?: unknown }).code || '')
      .trim()
      .toLowerCase();
    if (rawCode) {
      return rawCode.replace(/^firestore\//, '');
    }
  }
  const msg = (
    errOrMsg instanceof Error ? errOrMsg.message : String(errOrMsg)
  ).toLowerCase();
  const knownCodes = [
    'resource-exhausted',
    'permission-denied',
    'unauthenticated',
    'invalid-argument',
    'already-exists',
    'unavailable',
    'deadline-exceeded',
    'failed-precondition',
    'out-of-range',
    'aborted',
    'cancelled',
  ];
  for (const candidate of knownCodes) {
    if (msg.includes(candidate)) {
      return candidate;
    }
  }
  return '';
}

export function extractFirebaseErrorMessage(errOrMsg: unknown): string {
  if (!errOrMsg) return '';
  if (errOrMsg instanceof Error) return errOrMsg.message || '';
  if (typeof errOrMsg === 'object' && errOrMsg !== null && 'message' in errOrMsg) {
    return String((errOrMsg as { message?: unknown }).message || '');
  }
  return String(errOrMsg);
}

export function isDuplicateTargetOrAlreadyExistsError(errOrMsg: unknown): boolean {
  if (!errOrMsg) return false;
  const code = extractFirebaseErrorCode(errOrMsg);
  if (code === 'already-exists') return true;
  const msg = extractFirebaseErrorMessage(errOrMsg).toLowerCase();
  return (
    msg.includes('target id already exists') ||
    msg.includes('already-exists') ||
    msg.includes('already exists') ||
    msg.includes('duplicate key')
  );
}

export function isQuotaExceededError(errOrMsg: unknown): boolean {
  if (!errOrMsg) return false;
  const code = extractFirebaseErrorCode(errOrMsg);
  if (code === 'resource-exhausted') return true;
  const msg = extractFirebaseErrorMessage(errOrMsg).toLowerCase();
  return (
    msg.includes('resource-exhausted') ||
    msg.includes('quota limit exceeded') ||
    msg.includes('quota exceeded') ||
    msg.includes('daily write units') ||
    msg.includes('quota')
  );
}

export function classifySyncError(errOrMsg: unknown): ParsedSyncError {
  const code = extractFirebaseErrorCode(errOrMsg);
  const rawMessage = extractFirebaseErrorMessage(errOrMsg).trim();
  const msg = rawMessage.toLowerCase();

  if (isDuplicateTargetOrAlreadyExistsError(errOrMsg)) {
    return { code: code || 'already-exists', rawMessage, category: 'duplicate-target' };
  }
  if (isQuotaExceededError(errOrMsg)) {
    return { code: code || 'resource-exhausted', rawMessage, category: 'quota' };
  }
  if (
    code === 'permission-denied' ||
    code === 'unauthenticated' ||
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('unauthenticated')
  ) {
    return { code: code || 'permission-denied', rawMessage, category: 'permission' };
  }
  if (
    code === 'invalid-argument' ||
    code === 'out-of-range' ||
    msg.includes('invalid-argument') ||
    msg.includes('exceeds the maximum allowed size') ||
    msg.includes('maximum document size')
  ) {
    return { code: code || 'invalid-argument', rawMessage, category: 'invalid-argument' };
  }
  if (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'failed-precondition' ||
    code === 'aborted' ||
    code === 'cancelled' ||
    msg.includes('client is offline') ||
    msg.includes('no internet') ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('unavailable') ||
    msg.includes('could not reach') ||
    msg.includes('failed to fetch') ||
    msg.includes('transport') ||
    msg.includes('unreachable')
  ) {
    return { code: code || 'unavailable', rawMessage, category: 'transient-network' };
  }
  return { code, rawMessage, category: 'unknown' };
}

export function formatRawFirebaseError(errOrMsg: unknown): string {
  const { code, rawMessage } = classifySyncError(errOrMsg);
  if (!code) return rawMessage || 'Sync failed';
  const normalizedRaw = rawMessage.toLowerCase();
  if (normalizedRaw.startsWith(code)) {
    return rawMessage;
  }
  return rawMessage ? `${code}: ${rawMessage}` : code;
}

export function loadOfflineSyncQueue(uid: string): OfflineSyncQueueItem[] {
  if (!uid || uid === 'guest') return [];
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_STORAGE_PREFIX + uid);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter((item): item is OfflineSyncQueueItem => isValidQueueItem(item, uid))
      .map((item) => {
        const hadStuckDuplicateErr = isDuplicateTargetOrAlreadyExistsError(item.lastError);
        const parsedErr = !hadStuckDuplicateErr && item.lastError ? classifySyncError(item.lastError) : null;
        return {
          ...item,
          attempts: hadStuckDuplicateErr
            ? 1
            : typeof item.attempts === 'number' && item.attempts >= 1
            ? Math.floor(item.attempts)
            : 1,
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
          nextRetryAt: hadStuckDuplicateErr
            ? now
            : typeof item.nextRetryAt === 'number'
            ? item.nextRetryAt
            : now,
          lastError: hadStuckDuplicateErr ? undefined : item.lastError,
          errorCode: hadStuckDuplicateErr ? undefined : item.errorCode || parsedErr?.code || undefined,
          errorCategory: hadStuckDuplicateErr
            ? undefined
            : item.errorCategory || parsedErr?.category || undefined,
        };
      });
  } catch {
    return [];
  }
}

export function saveOfflineSyncQueue(uid: string, queue: OfflineSyncQueueItem[]): void {
  if (!uid || uid === 'guest') return;
  try {
    const key = OFFLINE_QUEUE_STORAGE_PREFIX + uid;
    if (queue.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(queue));
    }
  } catch (err) {
    console.warn('Unable to persist offline sync queue:', err);
  }
}

function pickPreferredClaim(a: AscensionTopicClaim, b: AscensionTopicClaim): AscensionTopicClaim {
  const tierA = TIER_ORDER[a.tier] || 0;
  const tierB = TIER_ORDER[b.tier] || 0;
  if (tierB !== tierA) {
    return tierB > tierA ? b : a;
  }
  const timeA = a.updatedAt || a.completedAt || 0;
  const timeB = b.updatedAt || b.completedAt || 0;
  return timeB >= timeA ? b : a;
}

export function upsertOfflineSyncQueueItem(
  queue: OfflineSyncQueueItem[],
  incoming: {
    id: string;
    uid: string;
    kind: OfflineSyncTaskKind;
    topicId?: string;
    claim?: AscensionTopicClaim;
    claimsMap?: Record<string, AscensionTopicClaim>;
    lastError?: string;
    errorCode?: string;
    errorCategory?: SyncErrorCategory;
  },
  options?: { incrementAttempts?: boolean }
): OfflineSyncQueueItem[] {
  const now = Date.now();
  const parsedIncoming = incoming.lastError ? classifySyncError(incoming.lastError) : null;
  const existingIdx = queue.findIndex((q) => q.id === incoming.id && q.uid === incoming.uid);
  if (existingIdx >= 0) {
    const existing = queue[existingIdx];
    const nextAttempts = options?.incrementAttempts
      ? existing.attempts + 1
      : existing.attempts;
    const delayMs = computeExponentialBackoffDelay(nextAttempts);

    let mergedClaim = incoming.claim ?? existing.claim;
    if (incoming.claim && existing.claim) {
      mergedClaim = pickPreferredClaim(existing.claim, incoming.claim);
    }

    let mergedClaimsMap = incoming.claimsMap ?? existing.claimsMap;
    if (incoming.claimsMap && existing.claimsMap) {
      mergedClaimsMap = { ...existing.claimsMap };
      for (const [k, v] of Object.entries(incoming.claimsMap)) {
        mergedClaimsMap[k] = mergedClaimsMap[k] ? pickPreferredClaim(mergedClaimsMap[k], v) : v;
      }
    }

    const updatedItem: OfflineSyncQueueItem = {
      ...existing,
      topicId: incoming.topicId ?? existing.topicId,
      claim: mergedClaim,
      claimsMap: mergedClaimsMap,
      attempts: nextAttempts,
      updatedAt: now,
      nextRetryAt: now + delayMs,
      lastError: incoming.lastError ?? existing.lastError,
      errorCode: incoming.errorCode ?? parsedIncoming?.code ?? existing.errorCode,
      errorCategory: incoming.errorCategory ?? parsedIncoming?.category ?? existing.errorCategory,
    };
    return queue.map((item, idx) => (idx === existingIdx ? updatedItem : item));
  }

  const initialAttempts = 1;
  const newItem: OfflineSyncQueueItem = {
    id: incoming.id,
    uid: incoming.uid,
    kind: incoming.kind,
    topicId: incoming.topicId,
    claim: incoming.claim,
    claimsMap: incoming.claimsMap,
    attempts: initialAttempts,
    createdAt: now,
    updatedAt: now,
    nextRetryAt: now + computeExponentialBackoffDelay(initialAttempts),
    lastError: incoming.lastError,
    errorCode: incoming.errorCode ?? parsedIncoming?.code,
    errorCategory: incoming.errorCategory ?? parsedIncoming?.category,
  };
  return [...queue, newItem];
}

export function isNonRetryableSyncErrorMessage(rawError?: unknown): boolean {
  if (!rawError) return false;
  if (isDuplicateTargetOrAlreadyExistsError(rawError)) return false;
  const { category } = classifySyncError(rawError);
  return category === 'quota' || category === 'permission' || category === 'invalid-argument';
}

export function formatSyncErrorReason(rawError?: unknown): string {
  if (!rawError || (typeof rawError === 'string' && !rawError.trim())) {
    return 'Waiting to reach Google Cloud Firestore.';
  }
  const { code, rawMessage, category } = classifySyncError(rawError);
  const clippedRaw =
    rawMessage.length > 160 ? `${rawMessage.slice(0, 157)}...` : rawMessage;
  const codePrefix = code && !rawMessage.toLowerCase().includes(code) ? `${code}: ` : '';

  if (category === 'duplicate-target') {
    return 'Resolved duplicate sync target cleanly.';
  }
  if (category === 'quota') {
    return `${codePrefix}${clippedRaw || 'Quota limit exceeded (resource-exhausted).'} — Auto-retries are paused while local checkpoints continue saving on this device. Retry after daily quota reset or after upgrading the Firebase project billing plan.`;
  }
  if (category === 'permission') {
    return `${codePrefix}${clippedRaw || 'Missing or insufficient permissions.'} — Tap Switch Google Account to refresh authentication.`;
  }
  if (category === 'invalid-argument') {
    return `${codePrefix}${clippedRaw || 'Invalid document payload.'} — Tap Retry Queue to upload compacted data.`;
  }
  if (category === 'transient-network') {
    const lower = rawMessage.toLowerCase();
    if (lower.includes('client is offline') || lower.includes('no internet')) {
      return `${rawMessage || 'Client is offline'} — Changes remain safely queued locally.`;
    }
    if (lower.includes('pending server ack') || lower.includes('still pending')) {
      return clippedRaw;
    }
    return `${codePrefix}${clippedRaw || 'Temporary network error.'}`;
  }
  return `${codePrefix}${clippedRaw || 'Cloud sync error.'}`;
}
