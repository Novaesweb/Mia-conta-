import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getMessaging, isSupported } from 'firebase/messaging';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Dedicated app bootstrap credentials for system initialization
const APP_EMAIL = 'appuser@contas.local';
const APP_SECRET = 'Senha180325!';

export async function ensureAppAuthenticated(): Promise<User | null> {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, APP_EMAIL, APP_SECRET);
    return cred.user;
  } catch (err: unknown) {
    const firebaseErr = err as { code?: string };
    if (
      firebaseErr?.code === 'auth/user-not-found' ||
      firebaseErr?.code === 'auth/invalid-credential' ||
      firebaseErr?.code === 'auth/invalid-login-credentials'
    ) {
      try {
        const newCred = await createUserWithEmailAndPassword(auth, APP_EMAIL, APP_SECRET);
        return newCred.user;
      } catch (createErr: unknown) {
        console.error('Failed to create Firebase user:', createErr);
        return null;
      }
    }
    console.error('Failed to authenticate with Firebase:', err);
    return null;
  }
}

export async function authenticateFirebaseUser(email: string, pass: string): Promise<User | null> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, pass);
    return cred.user;
  } catch (err: unknown) {
    const firebaseErr = err as { code?: string };
    if (
      firebaseErr?.code === 'auth/user-not-found' ||
      firebaseErr?.code === 'auth/invalid-credential' ||
      firebaseErr?.code === 'auth/invalid-login-credentials'
    ) {
      try {
        const newCred = await createUserWithEmailAndPassword(auth, email, pass);
        return newCred.user;
      } catch (createErr) {
        console.error('Failed to create Firebase user for credentials:', createErr);
        return null;
      }
    }
    console.error('Firebase Auth sign in error:', err);
    return null;
  }
}

export function getAuthenticatedUid(): string {
  return auth.currentUser?.uid || '';
}

export async function loginAnonymously(): Promise<User | null> {
  return ensureAppAuthenticated();
}

export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
}

// Messaging instance - initialized only if supported
export const messaging = async () => {
  const supported = await isSupported();
  return supported ? getMessaging(app) : null;
};

// Connectivity check as required by guidelines
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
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
