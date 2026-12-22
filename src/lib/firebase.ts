import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  documentId,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type {
  Difficulty,
  LeaderboardEntry,
  LeaderboardMode,
  MatchRecord,
  UserProfile,
} from '../types/game';

const firebaseConfig = {
  apiKey: 'AIzaSyCz6bAcN9kCvU6Fp822wq_W9Jc4hfupS48',
  authDomain: 'picture-connect-with-kapil.firebaseapp.com',
  databaseURL: 'https://picture-connect-with-kapil-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'picture-connect-with-kapil',
  storageBucket: 'picture-connect-with-kapil.firebasestorage.app',
  messagingSenderId: '461344041752',
  appId: '1:461344041752:web:be01873e0d4eff25d04c6d',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function sanitizeDisplayName(raw: string | null | undefined): string {
  const trimmed = (raw ?? 'Player').trim().replace(/\s+/g, ' ');
  return (trimmed || 'Player').slice(0, 32);
}

export function sanitizePhotoUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  if (raw.length > 500) return null;
  if (!raw.startsWith('https://')) return null;
  return raw;
}

export function extractAuthErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  const msg = error instanceof Error ? error.message : String(error);
  const match = msg.match(/\((auth\/[a-z0-9-]+)\)/i);
  return match ? match[1].toLowerCase() : '';
}

export function formatAuthError(error: unknown): string {
  const code = extractAuthErrorCode(error);
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Please allow pop-ups for this site or sign in with Email & Password below.';
    case 'auth/unauthorized-domain':
      return `Domain "${host}" is not authorized in Firebase. Add it under Firebase Console → Authentication → Settings → Authorized domains (project: ${FIREBASE_PROJECT_ID}).`;
    case 'auth/operation-not-allowed':
      return `This sign-in method is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method (project: ${FIREBASE_PROJECT_ID}).`;
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Double-check your details or create a new account.';
    case 'auth/user-disabled':
      return 'This account has been disabled in Firebase Authentication.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/configuration-not-found':
      return `Firebase Authentication is not initialized yet for project "${FIREBASE_PROJECT_ID}". Open Firebase Console → Authentication → Get Started.`;
    default: {
      const raw = error instanceof Error ? error.message : 'Unable to complete authentication.';
      return raw.replace(/^Firebase:\s*/i, '');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  // Sync Firestore profile best-effort so auth still succeeds if Firestore rules aren't deployed yet
  void ensureUserProfile(credential.user).catch(() => {});
  return credential.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  void ensureUserProfile(credential.user).catch(() => {});
  return credential.user;
}

export async function signUpWithEmail(
  displayName: string,
  email: string,
  password: string,
): Promise<User> {
  const cleanName = sanitizeDisplayName(displayName);
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(credential.user, { displayName: cleanName });
  void ensureUserProfile(credential.user).catch(() => {});
  return credential.user;
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<UserProfile | null> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return existing.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      displayName: sanitizeDisplayName(user.displayName ?? user.email?.split('@')[0]),
      photoUrl: sanitizePhotoUrl(user.photoURL),
      totalScore: 0,
      matchesPlayed: 0,
      optimalClears: 0,
      bestStreak: 0,
      duelWins: 0,
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function recordMatchResult(params: {
  user: User;
  mode: LeaderboardMode;
  difficulty: Difficulty;
  score: number;
  roundsCleared: number;
  optimalRounds: number;
  bestStreak: number;
  outcome: 'completed' | 'victory' | 'defeat' | 'draw';
  opponentName?: string | null;
}): Promise<void> {
  const { user, mode, difficulty, outcome } = params;
  const score = Math.max(0, Math.min(Math.round(params.score), 100000));
  const roundsCleared = Math.max(0, Math.min(Math.round(params.roundsCleared), 500));
  const optimalRounds = Math.max(0, Math.min(Math.round(params.optimalRounds), roundsCleared));
  const bestStreak = Math.max(0, Math.min(Math.round(params.bestStreak), 500));
  const optimalRate =
    roundsCleared > 0 ? Math.min(100, Math.round((optimalRounds / roundsCleared) * 100)) : 0;
  const displayName = sanitizeDisplayName(user.displayName);
  const photoUrl = sanitizePhotoUrl(user.photoURL);
  const opponentName = params.opponentName ? sanitizeDisplayName(params.opponentName) : null;

  // 1. Save private match record
  const matchPath = 'matches';
  try {
    await addDoc(collection(db, matchPath), {
      ownerId: user.uid,
      mode,
      difficulty,
      score,
      roundsCleared,
      optimalRounds,
      bestStreak,
      outcome,
      opponentName,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, matchPath);
  }

  // 2. Update user aggregate profile
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        photoUrl,
        totalScore: score,
        matchesPlayed: 1,
        optimalClears: optimalRounds,
        bestStreak,
        duelWins: outcome === 'victory' ? 1 : 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = existingSnap.data() as UserProfile;
      await setDoc(
        userRef,
        {
          displayName,
          photoUrl,
          totalScore: increment(score),
          matchesPlayed: increment(1),
          optimalClears: increment(optimalRounds),
          bestStreak: Math.max(prev.bestStreak ?? 0, bestStreak),
          duelWins: outcome === 'victory' ? increment(1) : prev.duelWins ?? 0,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  // 3. Upsert personal best leaderboard entry per mode
  if (score <= 0) return;
  const entryId = `${mode}_${user.uid}`;
  const lbPath = `leaderboards/${entryId}`;
  const lbRef = doc(db, 'leaderboards', entryId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(lbRef);
      if (!snap.exists()) {
        tx.set(lbRef, {
          uid: user.uid,
          displayName,
          photoUrl,
          mode,
          difficulty,
          score,
          bestStreak,
          optimalRate,
          roundsCleared,
          updatedAt: serverTimestamp(),
        });
      } else {
        const current = snap.data() as LeaderboardEntry;
        if (score >= (current.score ?? 0)) {
          tx.update(lbRef, {
            displayName,
            photoUrl,
            difficulty,
            score,
            bestStreak: Math.max(current.bestStreak ?? 0, bestStreak),
            optimalRate,
            roundsCleared,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export async function fetchLeaderboard(mode: LeaderboardMode): Promise<LeaderboardEntry[]> {
  const path = 'leaderboards';
  try {
    const q = query(
      collection(db, path),
      where('mode', '==', mode),
      orderBy('score', 'desc'),
      orderBy(documentId(), 'asc'),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeaderboardEntry, 'id'>) }));
  } catch (error) {
    // Fallback without composite index requirement if index still building
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes('index')) {
      try {
        const simpleQ = query(collection(db, path), where('mode', '==', mode), limit(50));
        const snap = await getDocs(simpleQ);
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LeaderboardEntry, 'id'>),
        }));
        rows.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        return rows.slice(0, 25);
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserMatchHistory(uid: string): Promise<MatchRecord[]> {
  const path = 'matches';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      orderBy(documentId(), 'desc'),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MatchRecord, 'id'>) }));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes('index')) {
      try {
        const simpleQ = query(collection(db, path), where('ownerId', '==', uid), limit(30));
        const snap = await getDocs(simpleQ);
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MatchRecord, 'id'>),
        }));
        return rows.slice(0, 20);
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
