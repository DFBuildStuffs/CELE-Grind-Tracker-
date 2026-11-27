import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDocFromServer,
  Firestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  setLogLevel,
} from 'firebase/firestore';
import { getAuth, GoogleAuthProvider, Auth } from 'firebase/auth';

export const firebaseConfig = {
  projectId: "vertical-sphere-4z37z",
  appId: "1:262496863067:web:5efb2e11b2160dbf26d07e",
  apiKey: "AIzaSyB-qjLqYCLSWs53ol3Gxf0qOoFfCrV2poE",
  authDomain: "vertical-sphere-4z37z.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-celegrindtracker-89664078-a669-44b8-91c0-e4583f79f708",
  storageBucket: "vertical-sphere-4z37z.firebasestorage.app",
  messagingSenderId: "262496863067",
  measurementId: "",
  oAuthClientId: "262496863067-5pocbqqkt85vl76pi2l8cfm91tmpifa3.apps.googleusercontent.com",
};

// Set log level to error to avoid noisy offline/network warnings during local-first operations
setLogLevel('error');

// Initialize Firebase App
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with local-first persistent IndexedDB cache and auto-detect long polling (fast WebChannel on Wi-Fi, automatic fallback on restrictive proxies)
let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(
    app,
    {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
      experimentalAutoDetectLongPolling: true,
      ignoreUndefinedProperties: true,
    },
    firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
      ? firebaseConfig.firestoreDatabaseId
      : undefined
  );
} catch {
  try {
    dbInstance = initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
        ? firebaseConfig.firestoreDatabaseId
        : undefined
    );
  } catch {
    dbInstance = getFirestore(
      app,
      firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
        ? firebaseConfig.firestoreDatabaseId
        : undefined
    );
  }
}

export const db: Firestore = dbInstance;

// Initialize Auth with safe fallback
let authInstance: Auth;
try {
  authInstance = getAuth(app);
} catch {
  authInstance = getAuth();
}

export const auth: Auth = authInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export default { app, db, auth: authInstance, googleProvider, firebaseConfig };

// Test connection on boot per Firebase guidelines with timeout guard to prevent blocking UI startup
async function testConnection() {
  try {
    const testDoc = doc(db, 'test', 'connection');
    await Promise.race([
      getDocFromServer(testDoc),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Connection check timeout')), 4500)),
    ]);
  } catch (error) {
    if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('Connection check timeout'))) {
      // Local-first operation is active and fully functional
    }
  }
}
testConnection();
