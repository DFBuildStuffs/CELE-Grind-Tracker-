import {
  collection,
  disableNetwork,
  doc,
  enableNetwork,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { AscensionState, AscensionTopicClaim } from '../types';
import { sanitizeAscensionState } from '../data/ascensionData';
import {
  isDuplicateTargetOrAlreadyExistsError,
  isQuotaExceededError,
} from '../utils/offlineSyncQueue';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Ascension Sync Error:', JSON.stringify(errInfo));
  return errInfo;
}

function buildClaimFirestorePayload(uid: string, claim: AscensionTopicClaim) {
  return {
    id: claim.id || claim.topicId,
    userId: uid,
    topicId: claim.topicId,
    area: claim.area,
    tier: claim.tier,
    rpAwarded: claim.rpAwarded,
    completedAt: claim.completedAt,
    updatedAt: claim.updatedAt || Date.now(),
    serverUpdatedAt: serverTimestamp(),
    initialTier: claim.initialTier || claim.tier,
    upgradeCount: typeof claim.upgradeCount === 'number' ? Math.max(0, Math.floor(claim.upgradeCount)) : 0,
    verificationMode: claim.verificationMode || 'drill',
    verificationSource: claim.verificationSource || 'manual',
    gateId: claim.gateId ? claim.gateId.slice(0, 128) : null,
    bestGateScore:
      typeof claim.bestGateScore === 'number' && Number.isFinite(claim.bestGateScore)
        ? Math.max(0, Math.min(100, Number(claim.bestGateScore.toFixed(1))))
        : null,
    gateClearedAt: typeof claim.gateClearedAt === 'number' && claim.gateClearedAt > 0 ? claim.gateClearedAt : null,
    note: claim.note ? claim.note.slice(0, 600) : null,
    isDeleted: Boolean(claim.isDeleted),
    version: typeof claim.version === 'number' && claim.version >= 1 ? Math.floor(claim.version) : 1,
  };
}

function parseSnapshotToClaims(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>
): Record<string, AscensionTopicClaim> {
  const rawClaims: Record<string, unknown> = {};
  for (const d of docs) {
    const data = d.data();
    if (!data || data.isDeleted === true) continue;
    const topicId = typeof data.topicId === 'string' && data.topicId ? data.topicId : d.id;
    rawClaims[topicId] = {
      ...data,
      id: typeof data.id === 'string' && data.id ? data.id : topicId,
      topicId,
      updatedAt:
        typeof data.updatedAt === 'number'
          ? data.updatedAt
          : typeof (data.serverUpdatedAt as { toMillis?: () => number } | undefined)?.toMillis === 'function'
          ? (data.serverUpdatedAt as { toMillis: () => number }).toMillis()
          : Date.now(),
    };
  }
  return sanitizeAscensionState({ topicClaims: rawClaims }).topicClaims;
}

/**
 * Fetches all claim documents from `users/{uid}/ascension_claims` subcollection.
 * Preserves permission/auth/quota errors without converting them to silent empty responses.
 */
export async function fetchSubcollectionClaims(
  uid: string
): Promise<Record<string, AscensionTopicClaim>> {
  const colPath = `users/${uid}/ascension_claims`;
  const claimsCol = collection(db, 'users', uid, 'ascension_claims');
  try {
    let snap;
    try {
      snap = await Promise.race([
        getDocsFromServer(claimsCol),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Server claims fetch timeout')), 12000)),
      ]);
    } catch (serverErr: unknown) {
      const code = ((serverErr as { code?: string })?.code || '').toLowerCase();
      const msg = serverErr instanceof Error ? serverErr.message.toLowerCase() : '';
      if (
        code === 'permission-denied' ||
        code === 'unauthenticated' ||
        msg.includes('permission') ||
        isQuotaExceededError(serverErr)
      ) {
        handleFirestoreError(serverErr, OperationType.LIST, colPath);
        throw serverErr;
      }
      if (isDuplicateTargetOrAlreadyExistsError(serverErr)) {
        try {
          await disableNetwork(db);
          await enableNetwork(db);
        } catch {}
      }
      snap = await getDocs(claimsCol);
    }
    return parseSnapshotToClaims(snap.docs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
    const code = ((err as { code?: string })?.code || '').toLowerCase();
    if (
      code === 'permission-denied' ||
      code === 'unauthenticated' ||
      isQuotaExceededError(err)
    ) {
      throw err;
    }
    return {};
  }
}

/**
 * Subscribes in real-time to `users/{uid}/ascension_claims` subcollection changes across devices.
 */
export function subscribeSubcollectionClaims(
  uid: string,
  onClaims: (claims: Record<string, AscensionTopicClaim>, hasPendingWrites: boolean) => void,
  onError?: (info: FirestoreErrorInfo) => void
): () => void {
  const colPath = `users/${uid}/ascension_claims`;
  const claimsCol = collection(db, 'users', uid, 'ascension_claims');

  return onSnapshot(
    claimsCol,
    (snapshot) => {
      const parsed = parseSnapshotToClaims(snapshot.docs);
      onClaims(parsed, snapshot.metadata.hasPendingWrites);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, colPath);
      if (onError) onError(info);
    }
  );
}

// Single-flight trackers so an unresolved Firestore SDK write is never overlapped or cancelled early
const inFlightClaimWrites = new Map<string, Promise<void>>();
const pendingClaimPayloads = new Map<string, { uid: string; claim: AscensionTopicClaim }>();

const inFlightMetaWrites = new Map<string, Promise<void>>();
const pendingMetaPayloads = new Map<string, { uid: string; state: AscensionState; clientId?: string }>();

function assertOnline(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Client is offline');
  }
}

/**
 * Atomically writes or upgrades a single topic claim document under
 * `users/{uid}/ascension_claims/{topicId}` using single-flight serialization per document path.
 */
export async function syncAscensionClaimToSubcollection(
  uid: string,
  claim: AscensionTopicClaim
): Promise<void> {
  assertOnline();
  const docPath = `users/${uid}/ascension_claims/${claim.topicId}`;

  const existing = inFlightClaimWrites.get(docPath);
  if (existing) {
    pendingClaimPayloads.set(docPath, { uid, claim });
    await existing;
    const queued = pendingClaimPayloads.get(docPath);
    if (!queued) return;
    pendingClaimPayloads.delete(docPath);
    return syncAscensionClaimToSubcollection(queued.uid, queued.claim);
  }

  const claimDocRef = doc(db, 'users', uid, 'ascension_claims', claim.topicId);
  const runPromise = (async () => {
    try {
      await setDoc(claimDocRef, buildClaimFirestorePayload(uid, claim), { merge: true });
    } catch (err) {
      pendingClaimPayloads.delete(docPath);
      handleFirestoreError(err, OperationType.WRITE, docPath);
      throw err;
    } finally {
      inFlightClaimWrites.delete(docPath);
    }
  })();

  inFlightClaimWrites.set(docPath, runPromise);
  await runPromise;

  const followUp = pendingClaimPayloads.get(docPath);
  if (followUp) {
    pendingClaimPayloads.delete(docPath);
    await syncAscensionClaimToSubcollection(followUp.uid, followUp.claim);
  }
}

/**
 * Uses idempotent merge-upsert `setDoc(..., { merge: true })` for Ascension metadata on `users/{uid}`
 * with single-flight serialization per user so concurrent updates coalesce cleanly.
 */
export async function updateAscensionMetaOnUserDoc(
  uid: string,
  state: AscensionState,
  clientId?: string
): Promise<void> {
  assertOnline();
  const docPath = `users/${uid}`;

  const existing = inFlightMetaWrites.get(docPath);
  if (existing) {
    pendingMetaPayloads.set(docPath, { uid, state, clientId });
    await existing;
    const queued = pendingMetaPayloads.get(docPath);
    if (!queued) return;
    pendingMetaPayloads.delete(docPath);
    return updateAscensionMetaOnUserDoc(queued.uid, queued.state, queued.clientId);
  }

  const userDocRef = doc(db, 'users', uid);
  const now = Date.now();
  const runPromise = (async () => {
    try {
      await setDoc(
        userDocRef,
        {
          uid,
          ascensionState: {
            inProgressTopicIds: state.inProgressTopicIds,
            equippedTitleId: state.equippedTitleId,
            equippedAvatarId: state.equippedAvatarId || null,
            unlockedRankHistory: state.unlockedRankHistory,
            assessmentRewards: state.assessmentRewards || {},
            updatedAt: state.updatedAt || now,
            version: state.version || 1,
          },
          ...(clientId ? { lastSyncClientId: clientId } : {}),
          lastSyncedAt: now,
          serverUpdatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err: unknown) {
      pendingMetaPayloads.delete(docPath);
      handleFirestoreError(err, OperationType.WRITE, docPath);
      throw err;
    } finally {
      inFlightMetaWrites.delete(docPath);
    }
  })();

  inFlightMetaWrites.set(docPath, runPromise);
  await runPromise;

  const followUp = pendingMetaPayloads.get(docPath);
  if (followUp) {
    pendingMetaPayloads.delete(docPath);
    await updateAscensionMetaOnUserDoc(followUp.uid, followUp.state, followUp.clientId);
  }
}

/**
 * One-time / reconciliation backfill migrating legacy claims into isolated
 * `users/{uid}/ascension_claims/{topicId}` subcollection documents in batches.
 */
export async function backfillClaimsToSubcollection(
  uid: string,
  claims: Record<string, AscensionTopicClaim>
): Promise<void> {
  const entries = Object.values(claims);
  if (entries.length === 0) return;
  assertOnline();

  const CHUNK_SIZE = 400;
  for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
    const slice = entries.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const claim of slice) {
      const ref = doc(db, 'users', uid, 'ascension_claims', claim.topicId);
      batch.set(ref, buildClaimFirestorePayload(uid, claim), { merge: true });
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/ascension_claims`);
      throw err;
    }
  }
}
