import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { getFirebaseAuthInstance } from '../config/authConfig';
import { AppUser, SavedKundliRecord } from '../types/account';
import { loadVaultKundlis, saveVaultKundlis } from './durableKundliVault';
import { mergeKundliLists } from './googleDriveSync';
import {
  parseExplicitDateMs,
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from '../utils/safeStorage';

const ACTIVE_USER_KEY = 'ssa_active_user_v1';
const LOCAL_ACCOUNTS_KEY = 'ssa_local_accounts_v1';
const KUNDLI_STORAGE_PREFIX = 'ssa_user_kundlis_v1:';
const GUEST_STORAGE_KEY = 'ssa_guest_kundlis_v1';

interface LocalRegisteredAccount {
  accountId: string;
  uid: string;
  provider: 'email' | 'mobile';
  name: string;
  email?: string;
  mobile?: string;
  salt: string;
  passwordHash: string;
  driveConnectedEmail?: string;
  createdAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return bytesToHex(arr);
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', enc);
    return bytesToHex(new Uint8Array(digest));
  }
  // Minimal deterministic fallback if crypto.subtle unavailable in insecure context
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = (h * 33) ^ input.charCodeAt(i);
  }
  return (h >>> 0).toString(16);
}

function readLocalAccounts(): LocalRegisteredAccount[] {
  try {
    const raw = safeGetItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: LocalRegisteredAccount[]): void {
  try {
    safeSetItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export function loadActiveUser(): AppUser | null {
  try {
    const raw = safeGetItem(ACTIVE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.accountId === 'string') {
      return parsed as AppUser;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveActiveUser(user: AppUser | null): void {
  try {
    if (!user) {
      safeRemoveItem(ACTIVE_USER_KEY);
    } else {
      safeSetItem(ACTIVE_USER_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore
  }
}

export async function signOutAccount(): Promise<void> {
  saveActiveUser(null);
  const auth = getFirebaseAuthInstance();
  if (auth) {
    try {
      await firebaseSignOut(auth);
    } catch {
      // ignore
    }
  }
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export async function registerEmailAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AppUser; usedLocalFallback: boolean }> {
  const cleanName = params.name.trim();
  const cleanEmail = params.email.trim().toLowerCase();
  const accountId = `email:${cleanEmail}`;
  const now = new Date().toISOString();

  // Try Firebase Auth first if configured
  const auth = getFirebaseAuthInstance();
  if (auth) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      }
      const user: AppUser = {
        accountId,
        uid: cred.user.uid,
        name: cleanName || cleanEmail.split('@')[0],
        email: cleanEmail,
        provider: 'email',
        isLocalPreview: false,
        createdAt: now,
      };
      saveActiveUser(user);
      return { user, usedLocalFallback: false };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      // If provider isn't enabled in Firebase console, fall back cleanly to local mode
      if (
        code !== 'auth/operation-not-allowed' &&
        code !== 'auth/configuration-not-found' &&
        code !== 'auth/network-request-failed'
      ) {
        throw err;
      }
    }
  }

  // Local fallback account store
  const accounts = readLocalAccounts();
  if (accounts.some((a) => a.accountId === accountId)) {
    throw new Error('ACCOUNT_ALREADY_EXISTS');
  }
  const salt = generateSalt();
  const passwordHash = await hashPassword(params.password, salt);
  const uid = `loc_${generateSalt().slice(0, 12)}`;
  accounts.push({
    accountId,
    uid,
    provider: 'email',
    name: cleanName || cleanEmail.split('@')[0],
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: now,
  });
  writeLocalAccounts(accounts);

  const user: AppUser = {
    accountId,
    uid,
    name: cleanName || cleanEmail.split('@')[0],
    email: cleanEmail,
    provider: 'email',
    isLocalPreview: true,
    createdAt: now,
  };
  saveActiveUser(user);
  return { user, usedLocalFallback: true };
}

export async function loginEmailAccount(params: {
  email: string;
  password: string;
}): Promise<{ user: AppUser; usedLocalFallback: boolean }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const accountId = `email:${cleanEmail}`;

  const auth = getFirebaseAuthInstance();
  if (auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, params.password);
      const existingStored = readLocalAccounts().find((a) => a.accountId === accountId);
      const user: AppUser = {
        accountId,
        uid: cred.user.uid,
        name: cred.user.displayName || cleanEmail.split('@')[0],
        email: cleanEmail,
        provider: 'email',
        driveConnectedEmail: existingStored?.driveConnectedEmail,
        isLocalPreview: false,
        createdAt: new Date().toISOString(),
      };
      saveActiveUser(user);
      return { user, usedLocalFallback: false };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code !== 'auth/operation-not-allowed' &&
        code !== 'auth/configuration-not-found' &&
        code !== 'auth/network-request-failed'
      ) {
        // Also check local account store in case user originally created a local preview account
        const localAcct = readLocalAccounts().find((a) => a.accountId === accountId);
        if (!localAcct) {
          throw err;
        }
      }
    }
  }

  const accounts = readLocalAccounts();
  const acct = accounts.find((a) => a.accountId === accountId);
  if (!acct) {
    throw new Error('ACCOUNT_NOT_FOUND');
  }
  const candidateHash = await hashPassword(params.password, acct.salt);
  if (candidateHash !== acct.passwordHash) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const user: AppUser = {
    accountId: acct.accountId,
    uid: acct.uid,
    name: acct.name,
    email: acct.email,
    provider: 'email',
    driveConnectedEmail: acct.driveConnectedEmail,
    isLocalPreview: true,
    createdAt: acct.createdAt,
  };
  saveActiveUser(user);
  return { user, usedLocalFallback: true };
}

export async function resetEmailPassword(params: {
  email: string;
  newPasswordForLocal?: string;
}): Promise<{ usedLocalFallback: boolean }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const accountId = `email:${cleanEmail}`;
  const accounts = readLocalAccounts();
  const localIdx = accounts.findIndex((a) => a.accountId === accountId);

  const auth = getFirebaseAuthInstance();
  if (auth && localIdx === -1) {
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return { usedLocalFallback: false };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code !== 'auth/operation-not-allowed' &&
        code !== 'auth/configuration-not-found' &&
        code !== 'auth/user-not-found'
      ) {
        throw err;
      }
    }
  }

  if (localIdx === -1) {
    throw new Error('ACCOUNT_NOT_FOUND');
  }

  if (params.newPasswordForLocal && params.newPasswordForLocal.length >= 6) {
    const salt = generateSalt();
    accounts[localIdx].salt = salt;
    accounts[localIdx].passwordHash = await hashPassword(params.newPasswordForLocal, salt);
    writeLocalAccounts(accounts);
  }
  return { usedLocalFallback: true };
}

export async function registerOrLoginMobilePassword(params: {
  mode: 'login' | 'signup';
  name?: string;
  mobile10: string;
  password: string;
}): Promise<AppUser> {
  const cleanMobile = normalizeIndianMobile(params.mobile10);
  if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
    throw new Error('INVALID_MOBILE');
  }
  const accountId = `mobile:${cleanMobile}`;
  const accounts = readLocalAccounts();
  const existing = accounts.find((a) => a.accountId === accountId);

  if (params.mode === 'signup') {
    if (existing) throw new Error('ACCOUNT_ALREADY_EXISTS');
    const salt = generateSalt();
    const passwordHash = await hashPassword(params.password, salt);
    const now = new Date().toISOString();
    const uid = `mob_${generateSalt().slice(0, 12)}`;
    const displayName = (params.name ?? '').trim() || `+91 ${cleanMobile}`;
    accounts.push({
      accountId,
      uid,
      provider: 'mobile',
      name: displayName,
      mobile: `+91${cleanMobile}`,
      salt,
      passwordHash,
      createdAt: now,
    });
    writeLocalAccounts(accounts);
    const user: AppUser = {
      accountId,
      uid,
      name: displayName,
      mobile: `+91${cleanMobile}`,
      provider: 'mobile',
      isLocalPreview: true,
      createdAt: now,
    };
    saveActiveUser(user);
    return user;
  }

  if (!existing) throw new Error('ACCOUNT_NOT_FOUND');
  const candidateHash = await hashPassword(params.password, existing.salt);
  if (candidateHash !== existing.passwordHash) {
    throw new Error('INVALID_CREDENTIALS');
  }
  const user: AppUser = {
    accountId: existing.accountId,
    uid: existing.uid,
    name: existing.name,
    mobile: existing.mobile,
    provider: 'mobile',
    driveConnectedEmail: existing.driveConnectedEmail,
    isLocalPreview: true,
    createdAt: existing.createdAt,
  };
  saveActiveUser(user);
  return user;
}

export function loginOrCreateMobileViaOtp(params: {
  mobile10: string;
  name?: string;
  uidOverride?: string;
  isLocalPreview: boolean;
}): AppUser {
  const cleanMobile = normalizeIndianMobile(params.mobile10);
  const accountId = `mobile:${cleanMobile}`;
  const accounts = readLocalAccounts();
  let existing = accounts.find((a) => a.accountId === accountId);
  const now = new Date().toISOString();

  if (!existing) {
    const salt = generateSalt();
    existing = {
      accountId,
      uid: params.uidOverride || `mob_${salt.slice(0, 12)}`,
      provider: 'mobile',
      name: (params.name ?? '').trim() || `+91 ${cleanMobile}`,
      mobile: `+91${cleanMobile}`,
      salt,
      passwordHash: '',
      createdAt: now,
    };
    accounts.push(existing);
    writeLocalAccounts(accounts);
  } else if (params.name && params.name.trim()) {
    existing.name = params.name.trim();
    writeLocalAccounts(accounts);
  }

  const user: AppUser = {
    accountId: existing.accountId,
    uid: params.uidOverride || existing.uid,
    name: existing.name,
    mobile: `+91${cleanMobile}`,
    provider: 'mobile',
    driveConnectedEmail: existing.driveConnectedEmail,
    isLocalPreview: params.isLocalPreview,
    createdAt: existing.createdAt,
  };
  saveActiveUser(user);
  return user;
}

export function linkDriveEmailToLocalAccount(accountId: string, driveEmail: string): void {
  const accounts = readLocalAccounts();
  const idx = accounts.findIndex((a) => a.accountId === accountId);
  if (idx !== -1) {
    accounts[idx].driveConnectedEmail = driveEmail;
    writeLocalAccounts(accounts);
  }
}

// ============================================================
// STRICT PER-ACCOUNT KUNDLI STORAGE (ISOLATED BY accountId)
// ============================================================

export function getStorageKeyForUser(user: AppUser | null): string {
  if (!user) return GUEST_STORAGE_KEY;
  return `${KUNDLI_STORAGE_PREFIX}${user.accountId}`;
}

export function loadAllAccountKundlisRaw(user: AppUser | null): SavedKundliRecord[] {
  try {
    const raw = safeGetItem(getStorageKeyForUser(user));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedKundliRecord[]) : [];
  } catch {
    return [];
  }
}

export function getVisibleKundlis(records: SavedKundliRecord[]): SavedKundliRecord[] {
  return records
    .filter((r) => !r.deletedAt)
    .sort(
      (a, b) =>
        parseExplicitDateMs(b.updatedAt || b.createdAt) -
        parseExplicitDateMs(a.updatedAt || a.createdAt)
    );
}

export function saveAllAccountKundlisRaw(
  user: AppUser | null,
  records: SavedKundliRecord[]
): void {
  const key = getStorageKeyForUser(user);
  try {
    safeSetItem(key, JSON.stringify(records));
  } catch {
    // ignore localStorage quota errors; IndexedDB vault below still persists
  }
  void saveVaultKundlis(key, records);
}

/**
 * Hydrates and reconciles Kundlis from both localStorage and the permanent IndexedDB vault.
 * Guarantees that code updates, cache clears, or localStorage resets never lose saved Kundlis,
 * while respecting explicit deletions (deletedAt tombstones).
 */
export async function hydrateAccountKundlisFromVault(
  user: AppUser | null
): Promise<SavedKundliRecord[]> {
  const key = getStorageKeyForUser(user);
  const lsRecords = loadAllAccountKundlisRaw(user);
  const vaultRecords = await loadVaultKundlis(key);

  if (lsRecords.length === 0 && vaultRecords.length === 0) {
    return [];
  }

  const merged = mergeKundliLists(lsRecords, vaultRecords);
  try {
    safeSetItem(key, JSON.stringify(merged));
  } catch {
    // ignore quota
  }
  await saveVaultKundlis(key, merged);
  return merged;
}

/**
 * Migrates non-deleted Guest Kundlis into a newly signed-in account without leaking across users.
 */
export async function mergeGuestKundlisIntoUser(
  user: AppUser
): Promise<{ records: SavedKundliRecord[]; migratedCount: number }> {
  const guestLs = loadAllAccountKundlisRaw(null);
  const guestVault = await loadVaultKundlis(GUEST_STORAGE_KEY);
  const guestAll = mergeKundliLists(guestLs, guestVault);
  const activeGuest = guestAll.filter((r) => !r.deletedAt);

  const accountRecords = await hydrateAccountKundlisFromVault(user);
  if (activeGuest.length === 0) {
    return { records: accountRecords, migratedCount: 0 };
  }

  const existingIds = new Set(accountRecords.map((r) => r.id));
  const toImport = activeGuest.filter((r) => !existingIds.has(r.id));
  if (toImport.length === 0) {
    saveAllAccountKundlisRaw(null, []);
    return { records: accountRecords, migratedCount: 0 };
  }

  const merged = mergeKundliLists(accountRecords, toImport);
  saveAllAccountKundlisRaw(user, merged);
  // Clear guest bucket once safely transferred into the signed-in account for strict account isolation
  saveAllAccountKundlisRaw(null, []);
  return { records: merged, migratedCount: toImport.length };
}

export function matchingRecordIndex(
  records: SavedKundliRecord[],
  candidate: Omit<SavedKundliRecord, 'id' | 'createdAt' | 'updatedAt'>
): number {
  const normName = candidate.name.trim().toLowerCase();
  return records.findIndex(
    (r) =>
      !r.deletedAt &&
      r.name.trim().toLowerCase() === normName &&
      r.dob === candidate.dob &&
      r.tob === candidate.tob &&
      Math.abs(Number(r.place?.lat ?? 0) - Number(candidate.place?.lat ?? 0)) < 0.01 &&
      Math.abs(Number(r.place?.lon ?? 0) - Number(candidate.place?.lon ?? 0)) < 0.01
  );
}

export function upsertAccountKundli(
  user: AppUser | null,
  existingRecords: SavedKundliRecord[],
  input: Omit<SavedKundliRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): { updatedRecords: SavedKundliRecord[]; savedRecord: SavedKundliRecord } {
  const now = new Date().toISOString();
  const next = [...existingRecords];

  const normInputName = input.name.trim().toLowerCase();
  const isDefaultPlaceholderName =
    normInputName === 'जातक' || normInputName === 'native' || normInputName === '';

  let idx = input.id ? next.findIndex((r) => r.id === input.id && !r.deletedAt) : -1;
  let allowSuppliedIdForCreate = Boolean(input.id && idx === -1);

  if (idx !== -1) {
    const existingRec = next[idx];
    const sameName = existingRec.name.trim().toLowerCase() === normInputName;
    const sameDob = existingRec.dob === input.dob;
    const sameTob = existingRec.tob === input.tob;
    const samePlace =
      Math.abs(Number(existingRec.place?.lat ?? 0) - Number(input.place?.lat ?? 0)) < 0.01 &&
      Math.abs(Number(existingRec.place?.lon ?? 0) - Number(input.place?.lon ?? 0)) < 0.01;

    // Never silently overwrite another person's or another birth date's Kundli.
    // For unnamed/default placeholder ("जातक"/"Native"), require exact match to update instead of overwriting.
    const isSameChartTarget = isDefaultPlaceholderName
      ? sameName && sameDob && sameTob && samePlace
      : sameName && sameDob;

    if (!isSameChartTarget) {
      idx = -1;
      allowSuppliedIdForCreate = false;
    }
  }
  if (idx === -1) {
    idx = matchingRecordIndex(next, input);
  }

  let savedRecord: SavedKundliRecord;
  if (idx !== -1) {
    savedRecord = {
      ...next[idx],
      ...input,
      id: next[idx].id,
      createdAt: next[idx].createdAt,
      updatedAt: now,
      deletedAt: undefined,
    };
    next[idx] = savedRecord;
  } else {
    const id =
      allowSuppliedIdForCreate && input.id
        ? input.id
        : `k_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    savedRecord = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };
    next.unshift(savedRecord);
  }

  saveAllAccountKundlisRaw(user, next);
  return { updatedRecords: next, savedRecord };
}

export function softDeleteAccountKundli(
  user: AppUser | null,
  existingRecords: SavedKundliRecord[],
  id: string
): SavedKundliRecord[] {
  const now = new Date().toISOString();
  const next = existingRecords.map((r) =>
    r.id === id ? { ...r, deletedAt: now, updatedAt: now } : r
  );
  saveAllAccountKundlisRaw(user, next);
  return next;
}

export function buildManualBackupJson(
  user: AppUser | null,
  visibleRecords: SavedKundliRecord[]
): string {
  return JSON.stringify(
    {
      app: 'Shri Sampoorna Astrology',
      version: 1,
      exportedAt: new Date().toISOString(),
      account: user?.email || user?.mobile || 'guest',
      kundlis: visibleRecords,
    },
    null,
    2
  );
}

export function parseManualBackupJson(rawText: string): SavedKundliRecord[] {
  const parsed = JSON.parse(rawText);
  const rawList = Array.isArray(parsed)
    ? parsed
    : parsed && Array.isArray(parsed.kundlis)
    ? parsed.kundlis
    : null;

  if (!rawList) {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  const valid: SavedKundliRecord[] = [];
  const now = new Date().toISOString();

  for (const item of rawList) {
    if (
      item &&
      typeof item.name === 'string' &&
      typeof item.dob === 'string' &&
      typeof item.tob === 'string' &&
      item.place &&
      typeof item.place.lat === 'number' &&
      typeof item.place.lon === 'number'
    ) {
      valid.push({
        id:
          typeof item.id === 'string' && item.id
            ? item.id
            : `k_imp_${Date.now().toString(36)}_${valid.length}`,
        name: item.name,
        dob: item.dob,
        tob: item.tob,
        place: item.place,
        utcOffsetOverride:
          typeof item.utcOffsetOverride === 'string' ? item.utcOffsetOverride : undefined,
        lagnaSign: Number(item.lagnaSign ?? 1),
        lagnaNameEn: String(item.lagnaNameEn ?? ''),
        lagnaNameHi: String(item.lagnaNameHi ?? ''),
        rashiSign: Number(item.rashiSign ?? 1),
        rashiNameEn: String(item.rashiNameEn ?? ''),
        rashiNameHi: String(item.rashiNameHi ?? ''),
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
      });
    }
  }

  if (valid.length === 0 && rawList.length > 0) {
    throw new Error('INVALID_BACKUP_FORMAT');
  }
  return valid;
}
