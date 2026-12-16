import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseAppletConfig from '../../firebase-applet-config.json';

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
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export interface AuthConfig {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_DRIVE_SCOPES: readonly string[];
  GOOGLE_DRIVE_SCOPE_STRING: string;
  DRIVE_FOLDER_NAME: string;
  DRIVE_FILE_NAME: string;
  FIREBASE_CONFIG: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
    firestoreDatabaseId?: string;
  };
}

const envClientId =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_CLIENT_ID
    ? String(import.meta.env.VITE_GOOGLE_CLIENT_ID).trim()
    : '';

const provisionedClientId = String(
  (firebaseAppletConfig as Record<string, unknown>)?.oAuthClientId ?? ''
).trim();

const envFirebaseApiKey =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_API_KEY
    ? String(import.meta.env.VITE_FIREBASE_API_KEY).trim()
    : '';

const envRecaptchaSiteKey =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_RECAPTCHA_SITE_KEY
    ? String(import.meta.env.VITE_RECAPTCHA_SITE_KEY).trim()
    : '';

const provisionedRecaptchaSiteKey = String(
  (firebaseAppletConfig as Record<string, unknown>)?.recaptchaSiteKey ?? ''
).trim();

const envHostedApkUrl =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_HOSTED_APK_URL
    ? String(import.meta.env.VITE_HOSTED_APK_URL).trim()
    : '';

export const GOOGLE_DRIVE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/drive.file',
] as const;

const DEFAULT_PROVISIONED_FIRESTORE_DB_ID =
  'ai-studio-remixshrisampurn-ab22209e-8da9-4f28-97ac-b3c61b316761';

export const AUTH_CONFIG: AuthConfig = {
  GOOGLE_CLIENT_ID: envClientId || provisionedClientId,
  GOOGLE_DRIVE_SCOPES,
  GOOGLE_DRIVE_SCOPE_STRING: GOOGLE_DRIVE_SCOPES.join(' '),
  DRIVE_FOLDER_NAME: 'Shri Sampoorna Astrology',
  DRIVE_FILE_NAME: 'saved_kundlis.json',
  FIREBASE_CONFIG: {
    apiKey: envFirebaseApiKey || String(firebaseAppletConfig?.apiKey ?? ''),
    authDomain: String(firebaseAppletConfig?.authDomain ?? ''),
    projectId: String(firebaseAppletConfig?.projectId ?? ''),
    storageBucket: String(firebaseAppletConfig?.storageBucket ?? ''),
    messagingSenderId: String(firebaseAppletConfig?.messagingSenderId ?? ''),
    appId: String(firebaseAppletConfig?.appId ?? ''),
    measurementId: String(firebaseAppletConfig?.measurementId ?? ''),
    firestoreDatabaseId:
      String((firebaseAppletConfig as Record<string, unknown>)?.firestoreDatabaseId ?? '').trim() ||
      DEFAULT_PROVISIONED_FIRESTORE_DB_ID,
  },
};

export const RECAPTCHA_SITE_KEY = envRecaptchaSiteKey || provisionedRecaptchaSiteKey;
export const hasRecaptchaSiteKey = Boolean(
  RECAPTCHA_SITE_KEY && !RECAPTCHA_SITE_KEY.includes('YOUR_')
);

export const HOSTED_APK_URL = /^https?:\/\//i.test(envHostedApkUrl) ? envHostedApkUrl : '';

export function isNativeOfflineApk(): boolean {
  if (typeof window === 'undefined') return false;
  const nativeBridge = (window as unknown as { SSANative?: { isOfflineApk?: () => boolean } }).SSANative;
  if (nativeBridge && typeof nativeBridge.isOfflineApk === 'function') {
    try {
      if (nativeBridge.isOfflineApk()) return true;
    } catch {
      // ignore bridge error
    }
  }
  const host = window.location.hostname || '';
  const proto = window.location.protocol || '';
  return host === 'appassets.androidplatform.net' || proto === 'file:';
}

export const GOOGLE_CLIENT_ID = AUTH_CONFIG.GOOGLE_CLIENT_ID;
export const hasLiveGoogleClient = Boolean(
  AUTH_CONFIG.GOOGLE_CLIENT_ID &&
    !AUTH_CONFIG.GOOGLE_CLIENT_ID.includes('YOUR_') &&
    !AUTH_CONFIG.GOOGLE_CLIENT_ID.includes('PLACEHOLDER')
);

export const hasLiveFirebaseConfig = Boolean(
  AUTH_CONFIG.FIREBASE_CONFIG.apiKey &&
    AUTH_CONFIG.FIREBASE_CONFIG.projectId &&
    !AUTH_CONFIG.FIREBASE_CONFIG.apiKey.includes('YOUR_')
);

export const hasLiveFirestoreDb = Boolean(
  hasLiveFirebaseConfig && AUTH_CONFIG.FIREBASE_CONFIG.firestoreDatabaseId
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseAppInstance(): FirebaseApp | null {
  if (!hasLiveFirebaseConfig || typeof window === 'undefined') return null;
  try {
    if (!cachedApp) {
      cachedApp =
        getApps().length > 0 ? getApps()[0] : initializeApp(AUTH_CONFIG.FIREBASE_CONFIG);
    }
    return cachedApp;
  } catch {
    return null;
  }
}

export function getFirebaseAuthInstance(): Auth | null {
  const app = getFirebaseAppInstance();
  if (!app) return null;
  try {
    if (!cachedAuth) {
      cachedAuth = getAuth(app);
    }
    return cachedAuth;
  } catch {
    return null;
  }
}

export function getFirestoreInstance(): Firestore | null {
  const app = getFirebaseAppInstance();
  if (!app) return null;
  try {
    if (!cachedDb) {
      const dbId = AUTH_CONFIG.FIREBASE_CONFIG.firestoreDatabaseId?.trim();
      try {
        cachedDb = initializeFirestore(
          app,
          { experimentalForceLongPolling: true },
          dbId || undefined
        );
      } catch {
        cachedDb = dbId ? getFirestore(app, dbId) : getFirestore(app);
      }
    }
    return cachedDb;
  } catch {
    return null;
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const auth = getFirebaseAuthInstance();
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? false,
      isAnonymous: currentUser?.isAnonymous ?? false,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  const db = getFirestoreInstance();
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    const msg =
      error instanceof Error ? error.message.toLowerCase() : String(error ?? '').toLowerCase();
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '').toLowerCase()
        : '';
    if (
      code === 'unavailable' ||
      msg.includes('the client is offline') ||
      msg.includes('could not reach cloud firestore')
    ) {
      console.warn(
        '[Firestore] Network/backend unreachable — operating with local/IndexedDB storage until reconnected.'
      );
      return false;
    }
    return true;
  }
}
