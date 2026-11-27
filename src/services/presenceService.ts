import {
  collection,
  doc,
  setDoc,
  onSnapshot,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { ActiveUserPresence, AppAuthUser } from '../types';
import { generateUniqueId } from '../utils/idGenerator';
import { isQuotaExceededError } from '../utils/offlineSyncQueue';

export interface PresenceInputUser {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  nickname?: string | null;
  avatarId?: string | null;
  studyArea?: string | null;
  streakDays?: number;
  isStudying?: boolean;
  sessionTitle?: string | null;
  currentShift?: string | null;
  remainingMinutes?: number | null;
  petSpecies?: string | null;
  customStatus?: string | null;
  kudosReceived?: number;
  ascensionRankId?: string | null;
  ascensionTitle?: string | null;
}

const PRESENCE_HEARTBEAT_INTERVAL_MS = 180_000; // Check every 3 minutes
const PRESENCE_KEEPALIVE_MIN_AGE_MS = 240_000; // Refresh unchanged online presence at most every 4 minutes
const PRESENCE_ONLINE_WINDOW_MS = 600_000; // Consider users online for 10 minutes since last check-in

/**
 * Mask Gmail address with asterisks for privacy (e.g., "bigwasdominic@gmail.com" -> "big*******c@gmail.com")
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email || typeof email !== 'string') return '***@***.com';
  const clean = email.trim();
  if (!clean.includes('@')) return maskUsername(clean);

  const [localPart, domain] = clean.split('@');
  if (!localPart) return `***@${domain || 'gmail.com'}`;

  if (localPart.length <= 2) {
    return `${localPart[0] || '*'}*@${domain}`;
  }

  if (localPart.length <= 4) {
    return `${localPart[0]}**${localPart.slice(-1)}@${domain}`;
  }

  const prefixLength = localPart.length >= 7 ? 3 : 2;
  const prefix = localPart.slice(0, prefixLength);
  const suffix = localPart.slice(-1);
  const asterisksCount = Math.max(3, Math.min(8, localPart.length - prefixLength - 1));

  return `${prefix}${'*'.repeat(asterisksCount)}${suffix}@${domain}`;
}

/**
 * Mask username or display name with asterisks for privacy (e.g., "Civil Reviewee" -> "Ci***l Re****e")
 */
export function maskUsername(name: string | null | undefined): string {
  if (!name || typeof name !== 'string') return 'Engr. ***';
  const clean = name.trim();
  if (!clean) return 'Engr. ***';

  const engrPrefixMatch = clean.match(/^Engr\.?\s+/i);
  const title = engrPrefixMatch ? 'Engr. ' : '';
  const nameWithoutTitle = engrPrefixMatch ? clean.slice(engrPrefixMatch[0].length) : clean;

  const words = nameWithoutTitle.split(/\s+/).filter(Boolean);
  if (words.length === 0) return `${title}***`;

  const maskedWords = words.map((w) => {
    if (w.length <= 2) return `${w[0]}*`;
    if (w.length <= 4) return `${w[0]}**${w.slice(-1)}`;
    const prefix = w.slice(0, 2);
    const suffix = w.slice(-1);
    const starCount = Math.max(2, Math.min(6, w.length - 3));
    return `${prefix}${'*'.repeat(starCount)}${suffix}`;
  });

  return `${title}${maskedWords.join(' ')}`;
}

class PresenceService {
  private heartbeatInterval: number | null = null;
  private activeHeartbeatCleanup: (() => void) | null = null;
  private currentUserId: string | null = null;
  private quotaPaused = false;
  private lastWrittenSignature: string | null = null;
  private lastWriteAt = 0;

  public setQuotaPaused(paused: boolean): void {
    this.quotaPaused = paused;
  }

  private buildPresenceSignature(fields: {
    uid: string;
    nickname: string;
    displayName: string | null;
    photoURL: string | null;
    avatarId: string | null;
    studyArea: string;
    streakDays: number;
    isOnline: boolean;
    isStudying: boolean;
    sessionTitle: string | null;
    currentShift: string | null;
    petSpecies: string | null;
    customStatus: string | null;
    ascensionRankId: string | null;
    ascensionTitle: string | null;
  }): string {
    return [
      fields.uid,
      fields.nickname,
      fields.displayName || '',
      fields.photoURL || '',
      fields.avatarId || '',
      fields.studyArea,
      fields.streakDays,
      fields.isOnline ? '1' : '0',
      fields.isStudying ? '1' : '0',
      fields.sessionTitle || '',
      fields.currentShift || '',
      fields.petSpecies || '',
      fields.customStatus || '',
      fields.ascensionRankId || '',
      fields.ascensionTitle || '',
    ].join('|');
  }

  /**
   * Update current user presence state in Firestore (deduplicated against last written presence fields).
   */
  public async setUserPresence(
    user: AppAuthUser | PresenceInputUser | null,
    isOnline: boolean,
    options?: { force?: boolean; isHeartbeat?: boolean }
  ): Promise<void> {
    if (!user || !user.uid) return;
    if (this.quotaPaused) return;
    if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    const now = Date.now();
    const nickname =
      'nickname' in user && user.nickname?.trim()
        ? user.nickname.trim().slice(0, 80)
        : (user.displayName || 'Engineer').slice(0, 80);

    const isStudying = 'isStudying' in user ? Boolean(user.isStudying) : false;
    const sessionTitle =
      'sessionTitle' in user && user.sessionTitle ? user.sessionTitle.slice(0, 120) : null;
    const currentShift =
      'currentShift' in user && user.currentShift ? user.currentShift.slice(0, 80) : null;
    const remainingMinutes =
      'remainingMinutes' in user && typeof user.remainingMinutes === 'number'
        ? Math.max(0, Math.floor(user.remainingMinutes))
        : null;
    const petSpecies =
      'petSpecies' in user && user.petSpecies ? String(user.petSpecies).slice(0, 40) : null;
    const customStatus =
      'customStatus' in user && user.customStatus ? user.customStatus.slice(0, 140) : null;
    const kudosReceived =
      'kudosReceived' in user && typeof user.kudosReceived === 'number'
        ? Math.max(0, Math.floor(user.kudosReceived))
        : 0;
    const ascensionRankId =
      'ascensionRankId' in user && user.ascensionRankId
        ? user.ascensionRankId.slice(0, 40)
        : null;
    const ascensionTitle =
      'ascensionTitle' in user && user.ascensionTitle ? user.ascensionTitle.slice(0, 80) : null;

    const resolvedOnline = isOnline && (typeof navigator === 'undefined' || navigator.onLine !== false);
    const studyArea = 'studyArea' in user && user.studyArea ? String(user.studyArea).slice(0, 40) : 'PSAD';
    const streakDays =
      'streakDays' in user && typeof user.streakDays === 'number'
        ? Math.max(0, Math.floor(user.streakDays))
        : 0;
    const avatarId = 'avatarId' in user && user.avatarId ? String(user.avatarId).slice(0, 80) : null;

    const sig = this.buildPresenceSignature({
      uid: user.uid,
      nickname,
      displayName: user.displayName || null,
      photoURL: user.photoURL || null,
      avatarId,
      studyArea,
      streakDays,
      isOnline: resolvedOnline,
      isStudying,
      sessionTitle,
      currentShift,
      petSpecies,
      customStatus,
      ascensionRankId,
      ascensionTitle,
    });

    const elapsedSinceLastWrite = now - this.lastWriteAt;
    if (sig === this.lastWrittenSignature && !options?.force) {
      if (!options?.isHeartbeat) {
        return;
      }
      // On heartbeat with identical fields, avoid writing until keepalive interval expires
      if (elapsedSinceLastWrite < PRESENCE_KEEPALIVE_MIN_AGE_MS) {
        return;
      }
    }

    try {
      const userRef = doc(db, 'users_presence', user.uid);
      this.lastWrittenSignature = sig;
      this.lastWriteAt = now;

      await setDoc(
        userRef,
        {
          uid: user.uid,
          nickname,
          displayName: user.displayName || null,
          email: null, // Never publish private Gmail addresses to public presence collection
          photoURL: user.photoURL || null,
          avatarId,
          studyArea,
          streakDays,
          isOnline: resolvedOnline,
          isStudying,
          sessionTitle,
          currentShift,
          remainingMinutes,
          petSpecies,
          customStatus,
          kudosReceived,
          ascensionRankId,
          ascensionTitle,
          lastSeen: now,
          updatedAt: now,
        },
        { merge: true }
      );
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      // Reset signature so meaningful future retries can proceed when recovered
      this.lastWrittenSignature = null;
      console.warn('Presence update notice (non-fatal):', err);
    }
  }

  /**
   * Start automated background heartbeat and browser lifecycle listeners (singleton-safe cleanup).
   */
  public startPresenceHeartbeat(
    userOrGetter: (AppAuthUser | PresenceInputUser | null) | (() => PresenceInputUser | null)
  ): () => void {
    // Always tear down any prior heartbeat interval & listeners first
    if (this.activeHeartbeatCleanup) {
      this.activeHeartbeatCleanup();
      this.activeHeartbeatCleanup = null;
    }

    const resolveUser = (): PresenceInputUser | null =>
      typeof userOrGetter === 'function' ? userOrGetter() : userOrGetter;

    const initialUser = resolveUser();
    if (!initialUser || !initialUser.uid) {
      this.currentUserId = null;
      this.lastWrittenSignature = null;
      return () => {};
    }

    this.currentUserId = initialUser.uid;
    this.lastWrittenSignature = null;
    this.lastWriteAt = 0;

    // Immediate sign-in online check-in
    void this.setUserPresence(initialUser, true, { force: true });

    // Low-frequency heartbeat every 3 minutes while tab is visible & online
    this.heartbeatInterval = window.setInterval(() => {
      const current = resolveUser();
      if (!current || !current.uid) return;
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void this.setUserPresence(current, true, { isHeartbeat: true });
      }
    }, PRESENCE_HEARTBEAT_INTERVAL_MS);

    const handleOnline = () => {
      const current = resolveUser();
      if (current) void this.setUserPresence(current, true);
    };

    const handleOffline = () => {
      this.lastWrittenSignature = null;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const current = resolveUser();
        if (current) void this.setUserPresence(current, true);
      }
    };

    const handleBeforeUnload = () => {
      const current = resolveUser();
      if (current) void this.setUserPresence(current, false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      if (this.heartbeatInterval !== null) {
        window.clearInterval(this.heartbeatInterval);
        this.heartbeatInterval = null;
      }
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (this.activeHeartbeatCleanup === cleanup) {
        this.activeHeartbeatCleanup = null;
      }
    };

    this.activeHeartbeatCleanup = cleanup;
    return cleanup;
  }

  /**
   * Real-time subscription to all logged in users across the web app
   */
  public subscribeToActiveUsers(
    currentAuthUser: AppAuthUser | null,
    callback: (users: ActiveUserPresence[]) => void
  ): () => void {
    const presenceCol = collection(db, 'users_presence');

    const unsubscribe = onSnapshot(
      presenceCol,
      (snapshot) => {
        const rawUsers: ActiveUserPresence[] = [];
        const now = Date.now();

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.uid) {
            const lastSeenTime = data.lastSeen || data.updatedAt || 0;
            const isReallyOnline =
              Boolean(data.isOnline) && now - lastSeenTime < PRESENCE_ONLINE_WINDOW_MS;

            rawUsers.push({
              uid: data.uid,
              nickname: data.nickname || data.displayName || 'Reviewee',
              displayName: data.displayName || null,
              email: null, // Strictly omitted for privacy in Board Hub
              photoURL: data.photoURL || null,
              avatarId: data.avatarId || null,
              studyArea: data.studyArea || 'PSAD',
              streakDays: data.streakDays || 0,
              isOnline: isReallyOnline,
              isStudying: Boolean(data.isStudying),
              sessionTitle: data.sessionTitle || null,
              currentShift: data.currentShift || null,
              remainingMinutes: typeof data.remainingMinutes === 'number' ? data.remainingMinutes : null,
              petSpecies: data.petSpecies || null,
              customStatus: data.customStatus || null,
              kudosReceived: typeof data.kudosReceived === 'number' ? data.kudosReceived : 0,
              ascensionRankId: data.ascensionRankId || null,
              ascensionTitle: data.ascensionTitle || null,
              lastSeen: lastSeenTime,
              updatedAt: data.updatedAt || lastSeenTime,
            });
          }
        });

        // Ensure current authenticated user is included in the list
        if (currentAuthUser && currentAuthUser.uid) {
          const exists = rawUsers.some((u) => u.uid === currentAuthUser.uid);
          if (!exists) {
            rawUsers.push({
              uid: currentAuthUser.uid,
              nickname: currentAuthUser.displayName || 'Current Engineer',
              displayName: currentAuthUser.displayName || 'Current Engineer',
              email: null,
              photoURL: currentAuthUser.photoURL || null,
              avatarId: null,
              studyArea: 'PSAD',
              streakDays: 0,
              isOnline: navigator.onLine,
              lastSeen: now,
              updatedAt: now,
            });
          } else {
            const currentIdx = rawUsers.findIndex((u) => u.uid === currentAuthUser.uid);
            if (currentIdx !== -1) {
              rawUsers[currentIdx].isOnline = navigator.onLine;
            }
          }
        }

        rawUsers.sort((a, b) => {
          if (a.isOnline === b.isOnline) {
            return (b.lastSeen || 0) - (a.lastSeen || 0);
          }
          return a.isOnline ? -1 : 1;
        });

        callback(rawUsers);
      },
      (error) => {
        console.warn('Real-time presence listener warning (using local fallback):', error);
        if (currentAuthUser && currentAuthUser.uid) {
          callback([
            {
              uid: currentAuthUser.uid,
              displayName: currentAuthUser.displayName || 'Current Engineer',
              nickname: currentAuthUser.displayName || 'Current Engineer',
              avatarId: 'hard-hat',
              email: null,
              photoURL: currentAuthUser.photoURL || null,
              isOnline: navigator.onLine,
              lastSeen: Date.now(),
              studyArea: 'PSAD',
              streakDays: 1,
            },
          ]);
        } else {
          callback([]);
        }
      }
    );

    return unsubscribe;
  }

  /**
   * Send a study motivation kudo (fistbump, coffee, hard hat, calculator, fire) to a fellow examinee.
   */
  public async sendKudo(
    fromUser: { uid: string; nickname: string },
    toUid: string,
    kudoType: 'fistbump' | 'coffee' | 'hardhat' | 'calc' | 'fire'
  ): Promise<boolean> {
    if (this.quotaPaused || !auth.currentUser || !toUid) {
      return false;
    }
    try {
      const kudoId = generateUniqueId('kudo');
      const kudoDoc = doc(db, 'study_hall_kudos', kudoId);
      await setDoc(
        kudoDoc,
        {
          id: kudoId,
          fromUid: auth.currentUser.uid,
          fromNickname: (fromUser.nickname || 'Engineer').slice(0, 80),
          toUid: toUid.slice(0, 128),
          type: kudoType,
          timestamp: Date.now(),
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      console.warn('Could not write kudo (non-fatal):', err);
      return false;
    }
  }

  /**
   * Listen to study pledges on the live study hall board
   */
  public subscribeToPledges(
    callback: (pledges: Array<{
      id: string;
      uid: string;
      nickname: string;
      avatarId?: string | null;
      text: string;
      area: any;
      targetMinutes: number;
      createdAt: number;
      likes: number;
      likedBy?: string[];
      isCompleted?: boolean;
      completedAt?: number;
      isDeleted?: boolean;
    }>) => void
  ): () => void {
    const pledgesCol = collection(db, 'study_hall_pledges');

    const getCachedPledges = () => {
      try {
        const raw = localStorage.getItem('cele_study_hall_pledges_cache');
        if (raw) return JSON.parse(raw);
      } catch {}
      return [
        {
          id: 'starter_pledge_1',
          uid: 'demo_user_1',
          nickname: 'Engr. Bea (PSAD Slayer)',
          avatarId: 'hard-hat',
          text: 'Solve 25 Reinforced Concrete Singly & Doubly Beam shear & flexure problems before dinner.',
          area: 'PSAD',
          targetMinutes: 60,
          createdAt: Date.now() - 3600000 * 2,
          likes: 4,
          likedBy: [],
          isCompleted: false,
        },
        {
          id: 'starter_pledge_2',
          uid: 'demo_user_2',
          nickname: 'Engr. Kyle (HPGE Grind)',
          avatarId: 'calc-pro',
          text: 'Review Darcy-Weisbach friction factor, pipe networks, and open channels.',
          area: 'HPGE',
          targetMinutes: 45,
          createdAt: Date.now() - 3600000 * 4,
          likes: 7,
          likedBy: [],
          isCompleted: true,
          completedAt: Date.now() - 3600000 * 1,
        },
      ];
    };

    return onSnapshot(
      pledgesCol,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((snap) => {
          const d = snap.data();
          if (d && d.id && !d.isDeleted) {
            list.push(d);
          }
        });

        if (list.length === 0) {
          const cached = getCachedPledges();
          callback(cached);
          return;
        }

        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        try {
          localStorage.setItem('cele_study_hall_pledges_cache', JSON.stringify(list));
        } catch {}
        callback(list.slice(0, 30));
      },
      (err) => {
        console.warn('Pledges subscription fallback:', err);
        callback(getCachedPledges());
      }
    );
  }

  /**
   * Publish a new grind pledge to the virtual study hall
   */
  public async postPledge(pledge: {
    uid: string;
    nickname: string;
    avatarId?: string | null;
    text: string;
    area: any;
    targetMinutes: number;
  }): Promise<{ id: string } | null> {
    const pledgeId = generateUniqueId('pledge');
    const resolvedUid = auth.currentUser?.uid || pledge.uid;
    const newPledge = {
      id: pledgeId,
      uid: resolvedUid,
      nickname: (pledge.nickname || 'Engineer').slice(0, 80),
      avatarId: pledge.avatarId || null,
      text: pledge.text.trim().slice(0, 500),
      area: pledge.area || 'PSAD',
      targetMinutes: Math.max(5, Math.min(720, Math.round(pledge.targetMinutes || 30))),
      createdAt: Date.now(),
      likes: 0,
      likedBy: [],
      isCompleted: false,
      isDeleted: false,
    };

    try {
      const raw = localStorage.getItem('cele_study_hall_pledges_cache');
      const list = raw ? JSON.parse(raw) : [];
      localStorage.setItem('cele_study_hall_pledges_cache', JSON.stringify([newPledge, ...list]));
    } catch {}

    if (this.quotaPaused || !auth.currentUser) {
      return { id: pledgeId };
    }

    try {
      const pledgeDoc = doc(db, 'study_hall_pledges', pledgeId);
      await setDoc(pledgeDoc, newPledge, { merge: true });
      return { id: pledgeId };
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      console.warn('Could not post study pledge (saved locally):', err);
      return { id: pledgeId };
    }
  }

  /**
   * Toggle completion status of a study pledge
   */
  public async toggleCompletePledge(pledgeId: string, currentStatus?: boolean): Promise<boolean> {
    const isCompleted = !currentStatus;
    const now = Date.now();
    try {
      const raw = localStorage.getItem('cele_study_hall_pledges_cache');
      if (raw) {
        const list = JSON.parse(raw);
        const updated = list.map((p: any) =>
          p.id === pledgeId
            ? { ...p, isCompleted, completedAt: isCompleted ? now : null, updatedAt: now }
            : p
        );
        localStorage.setItem('cele_study_hall_pledges_cache', JSON.stringify(updated));
      }
    } catch {}

    if (this.quotaPaused || !auth.currentUser) {
      return true;
    }

    try {
      const pledgeDoc = doc(db, 'study_hall_pledges', pledgeId);
      await setDoc(
        pledgeDoc,
        {
          isCompleted,
          completedAt: isCompleted ? now : null,
          updatedAt: now,
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      console.warn('Could not toggle pledge completion in cloud (local cache updated):', err);
      return false;
    }
  }

  /**
   * Delete a study pledge (local cache + Firestore when authorized)
   */
  public async deletePledge(pledgeId: string): Promise<boolean> {
    try {
      const raw = localStorage.getItem('cele_study_hall_pledges_cache');
      if (raw) {
        const list = JSON.parse(raw);
        const updated = list.filter((p: any) => p.id !== pledgeId);
        localStorage.setItem('cele_study_hall_pledges_cache', JSON.stringify(updated));
      }
    } catch {}

    if (this.quotaPaused || !auth.currentUser) {
      return true;
    }

    try {
      const pledgeDoc = doc(db, 'study_hall_pledges', pledgeId);
      await setDoc(
        pledgeDoc,
        {
          isDeleted: true,
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      try {
        const { deleteDoc } = await import('firebase/firestore');
        await deleteDoc(pledgeDoc);
      } catch {
        // Soft delete is sufficient
      }

      return true;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      console.warn('Could not delete pledge in cloud (removed locally):', err);
      return false;
    }
  }

  /**
   * Real-time subscription to public forum discussion threads
   */
  public subscribeToForumThreads(callback: (threads: any[]) => void): () => void {
    const threadsCol = collection(db, 'study_hall_threads');
    return onSnapshot(
      threadsCol,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((snap) => {
          const d = snap.data();
          if (d && d.id) {
            list.push(d);
          }
        });
        list.sort((a, b) => {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
        });
        callback(list);
      },
      (err) => {
        console.warn('Forum threads subscription fallback:', err);
      }
    );
  }

  /**
   * Create a new forum discussion thread
   */
  public async createForumThread(thread: {
    authorUid: string;
    authorNickname: string;
    authorAvatarId?: string | null;
    title: string;
    content: string;
    category: string;
    tags?: string[];
  }): Promise<string | null> {
    if (this.quotaPaused || !auth.currentUser) {
      return null;
    }
    try {
      const threadId = generateUniqueId('th');
      const threadDoc = doc(db, 'study_hall_threads', threadId);
      const now = Date.now();
      await setDoc(
        threadDoc,
        {
          id: threadId,
          authorUid: auth.currentUser.uid,
          authorNickname: (thread.authorNickname || 'Engineer').slice(0, 80),
          authorAvatarId: thread.authorAvatarId || null,
          title: thread.title.trim().slice(0, 200),
          content: thread.content.trim().slice(0, 5000),
          category: (thread.category || 'General').slice(0, 40),
          tags: (thread.tags || []).slice(0, 10).map((t) => t.slice(0, 40)),
          createdAt: now,
          updatedAt: now,
          likes: 0,
          likedBy: [],
          replyCount: 0,
          isPinned: false,
        },
        { merge: true }
      );
      return threadId;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      console.warn('Could not create forum thread:', err);
      return null;
    }
  }

  /**
   * Like or unlike a forum thread
   */
  public async toggleThreadLike(threadId: string, uid: string): Promise<void> {
    if (this.quotaPaused || !auth.currentUser) {
      return;
    }
    const actorUid = auth.currentUser.uid || uid;
    try {
      const threadDoc = doc(db, 'study_hall_threads', threadId);
      const snap = await (await import('firebase/firestore')).getDoc(threadDoc);
      if (snap.exists()) {
        const d = snap.data();
        const likedBy: string[] = Array.isArray(d.likedBy) ? d.likedBy : [];
        const hasLiked = likedBy.includes(actorUid);
        const updatedLikedBy = hasLiked
          ? likedBy.filter((id) => id !== actorUid)
          : [...likedBy, actorUid];
        await setDoc(
          threadDoc,
          {
            likedBy: updatedLikedBy,
            likes: updatedLikedBy.length,
          },
          { merge: true }
        );
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      console.warn('Could not toggle thread like:', err);
    }
  }

  /**
   * Subscribe to replies for a given thread
   */
  public subscribeToThreadReplies(
    threadId: string,
    callback: (replies: any[]) => void
  ): () => void {
    const repliesCol = collection(db, 'study_hall_threads', threadId, 'replies');
    return onSnapshot(
      repliesCol,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((snap) => {
          const d = snap.data();
          if (d && d.id) {
            list.push(d);
          }
        });
        list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        callback(list);
      },
      (err) => {
        console.warn('Replies subscription fallback:', err);
      }
    );
  }

  /**
   * Post a reply to a thread
   */
  public async postThreadReply(
    threadId: string,
    reply: {
      authorUid: string;
      authorNickname: string;
      authorAvatarId?: string | null;
      content: string;
    }
  ): Promise<boolean> {
    if (this.quotaPaused || !auth.currentUser) {
      return false;
    }
    try {
      const replyId = generateUniqueId('rep');
      const replyDoc = doc(db, 'study_hall_threads', threadId, 'replies', replyId);
      const now = Date.now();
      await setDoc(
        replyDoc,
        {
          id: replyId,
          threadId,
          authorUid: auth.currentUser.uid,
          authorNickname: (reply.authorNickname || 'Engineer').slice(0, 80),
          authorAvatarId: reply.authorAvatarId || null,
          content: reply.content.trim().slice(0, 3000),
          createdAt: now,
          likes: 0,
          likedBy: [],
        },
        { merge: true }
      );

      // Update replyCount and updatedAt on parent thread only if the backing doc exists
      try {
        const threadDoc = doc(db, 'study_hall_threads', threadId);
        const snap = await (await import('firebase/firestore')).getDoc(threadDoc);
        if (snap.exists()) {
          const currentCount = typeof snap.data().replyCount === 'number' ? snap.data().replyCount : 0;
          await setDoc(
            threadDoc,
            {
              replyCount: currentCount + 1,
              updatedAt: now,
            },
            { merge: true }
          );
        }
      } catch (counterErr) {
        console.warn('Could not update parent thread reply count (non-fatal):', counterErr);
      }

      return true;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        this.quotaPaused = true;
      }
      console.warn('Could not post thread reply:', err);
      return false;
    }
  }
}

export const presenceService = new PresenceService();
