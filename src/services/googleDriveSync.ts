import { AUTH_CONFIG, hasLiveGoogleClient } from '../config/authConfig';
import { SavedKundliRecord } from '../types/account';
import { parseExplicitDateMs, safeGetItem, safeSetItem } from '../utils/safeStorage';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            hint?: string;
            prompt?: string;
            callback: (resp: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
          };
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export interface UnifiedGoogleUser {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  isLocalPreview: boolean;
}

interface DriveJsonEnvelope {
  version: number;
  ownerEmail: string;
  updatedAt: string;
  kundlis: SavedKundliRecord[];
}

// Strict in-memory token cache (never stored in localStorage or sessionStorage)
let inMemoryAccessToken: string | null = null;
let tokenExpiresAt = 0;
let tokenBoundEmail: string | null = null;

const SIM_DRIVE_PREFIX = 'ssa_drive_sim_v1:';

export function clearInMemoryDriveToken(): void {
  const tokenToRevoke = inMemoryAccessToken;
  inMemoryAccessToken = null;
  tokenExpiresAt = 0;
  tokenBoundEmail = null;
  if (tokenToRevoke && typeof window !== 'undefined' && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(tokenToRevoke);
    } catch {
      // Ignore revoke errors
    }
  }
}

export function getBoundDriveToken(expectedEmail?: string): string | null {
  if (!inMemoryAccessToken) return null;
  if (Date.now() > tokenExpiresAt - 30_000) {
    return null;
  }
  if (expectedEmail && tokenBoundEmail && tokenBoundEmail.toLowerCase() !== expectedEmail.toLowerCase()) {
    return null;
  }
  return inMemoryAccessToken;
}

async function waitForGisClient(timeoutMs = 5500): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.google?.accounts?.oauth2?.initTokenClient) return true;

  // Ensure script exists
  if (!document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }

  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (window.google?.accounts?.oauth2?.initTokenClient) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
}

async function fetchGoogleUserInfo(accessToken: string): Promise<{
  sub: string;
  email: string;
  name: string;
  picture?: string;
}> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Google profile fetch failed (${res.status})`);
  }
  const data = await res.json();
  if (!data?.email) {
    throw new Error('Google account email missing from userinfo response');
  }
  return {
    sub: String(data.sub ?? data.email),
    email: String(data.email).trim(),
    name: String(data.name ?? data.email.split('@')[0]),
    picture: typeof data.picture === 'string' ? data.picture : undefined,
  };
}

/**
 * Single-step unified Google Account + Google Drive OAuth 2.0 flow.
 * Requests `openid email profile https://www.googleapis.com/auth/drive.file` in ONE consent popup,
 * binds the token strictly to `user.email`, and enforces `hint: expectedEmail` on re-auth.
 */
export async function requestUnifiedGoogleAuthAndDrive(options?: {
  hintEmail?: string;
  expectedEmail?: string;
  silentOnly?: boolean;
}): Promise<{ user: UnifiedGoogleUser; accessToken: string | null }> {
  const expected = options?.expectedEmail?.trim().toLowerCase();
  const hint = (options?.hintEmail ?? options?.expectedEmail)?.trim();

  if (!hasLiveGoogleClient) {
    throw new Error('LIVE_GOOGLE_CLIENT_NOT_CONFIGURED');
  }

  const loaded = await waitForGisClient();
  if (!loaded || !window.google?.accounts?.oauth2?.initTokenClient) {
    throw new Error('GIS_UNAVAILABLE');
  }

  return new Promise((resolve, reject) => {
    try {
      const client = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: AUTH_CONFIG.GOOGLE_CLIENT_ID,
        scope: AUTH_CONFIG.GOOGLE_DRIVE_SCOPE_STRING,
        hint: hint || undefined,
        prompt: options?.silentOnly ? '' : hint ? '' : 'select_account',
        callback: async (tokenResponse) => {
          if (tokenResponse.error || !tokenResponse.access_token) {
            reject(
              new Error(tokenResponse.error_description || tokenResponse.error || 'OAUTH_CANCELLED')
            );
            return;
          }
          try {
            const accessToken = tokenResponse.access_token;
            const expiresInSec = Number(tokenResponse.expires_in ?? 3600);
            const profile = await fetchGoogleUserInfo(accessToken);

            // Strict same-account lock check
            if (expected && profile.email.toLowerCase() !== expected) {
              clearInMemoryDriveToken();
              reject(new Error(`SAME_ACCOUNT_MISMATCH:${expected}:${profile.email}`));
              return;
            }

            inMemoryAccessToken = accessToken;
            tokenExpiresAt = Date.now() + expiresInSec * 1000;
            tokenBoundEmail = profile.email.toLowerCase();

            resolve({
              user: {
                sub: profile.sub,
                email: profile.email,
                name: profile.name,
                picture: profile.picture,
                isLocalPreview: false,
              },
              accessToken,
            });
          } catch (err) {
            reject(err);
          }
        },
        error_callback: (err) => {
          reject(new Error(err?.message || err?.type || 'OAUTH_POPUP_BLOCKED'));
        },
      });

      client.requestAccessToken({
        hint: hint || undefined,
        prompt: options?.silentOnly ? '' : hint ? '' : 'select_account',
      });
    } catch (err) {
      reject(err);
    }
  });
}

async function ensureActiveTokenForEmail(
  email: string,
  allowInteractiveReauth: boolean
): Promise<string> {
  const existing = getBoundDriveToken(email);
  if (existing) return existing;

  if (!allowInteractiveReauth) {
    throw new Error('TOKEN_EXPIRED_REAUTH_REQUIRED');
  }

  // Re-authorize strictly for the exact same account using `hint`
  const { accessToken } = await requestUnifiedGoogleAuthAndDrive({
    hintEmail: email,
    expectedEmail: email,
  });
  if (!accessToken) throw new Error('TOKEN_UNAVAILABLE');
  return accessToken;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function ensureDriveFolder(token: string): Promise<string> {
  const folderName = escapeDriveQueryValue(AUTH_CONFIG.DRIVE_FOLDER_NAME);
  const q = encodeURIComponent(
    `mimeType='application/vnd.google-apps.folder' and name='${folderName}' and trashed=false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (searchRes.status === 401) throw new Error('DRIVE_UNAUTHORIZED');
  if (!searchRes.ok) throw new Error(`Drive folder search failed (${searchRes.status})`);

  const searchData = await searchRes.json();
  if (Array.isArray(searchData.files) && searchData.files.length > 0) {
    return String(searchData.files[0].id);
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: AUTH_CONFIG.DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) throw new Error(`Drive folder create failed (${createRes.status})`);
  const created = await createRes.json();
  return String(created.id);
}

async function findSavedKundlisFile(
  token: string,
  folderId: string
): Promise<{ id: string; modifiedTime?: string } | null> {
  const fileName = escapeDriveQueryValue(AUTH_CONFIG.DRIVE_FILE_NAME);
  const safeFolder = escapeDriveQueryValue(folderId);
  const q = encodeURIComponent(
    `name='${fileName}' and '${safeFolder}' in parents and trashed=false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,name,modifiedTime)`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (res.status === 401) throw new Error('DRIVE_UNAUTHORIZED');
  if (!res.ok) throw new Error(`Drive file lookup failed (${res.status})`);
  const data = await res.json();
  if (Array.isArray(data.files) && data.files.length > 0) {
    return {
      id: String(data.files[0].id),
      modifiedTime: data.files[0].modifiedTime,
    };
  }
  return null;
}

async function downloadDriveJson(token: string, fileId: string): Promise<SavedKundliRecord[]> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new Error('DRIVE_UNAUTHORIZED');
  if (!res.ok) throw new Error(`Drive file read failed (${res.status})`);
  const data = await res.json();
  if (Array.isArray(data)) return data as SavedKundliRecord[];
  if (data && Array.isArray(data.kundlis)) return data.kundlis as SavedKundliRecord[];
  return [];
}

async function uploadDriveJson(
  token: string,
  folderId: string,
  fileId: string | null,
  ownerEmail: string,
  kundlis: SavedKundliRecord[]
): Promise<void> {
  const envelope: DriveJsonEnvelope = {
    version: 1,
    ownerEmail,
    updatedAt: new Date().toISOString(),
    kundlis,
  };
  const jsonBody = JSON.stringify(envelope, null, 2);

  if (fileId) {
    const patchRes = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: jsonBody,
      }
    );
    if (patchRes.status === 401) throw new Error('DRIVE_UNAUTHORIZED');
    if (!patchRes.ok) throw new Error(`Drive file update failed (${patchRes.status})`);
    return;
  }

  const boundary = `-------ssaDriveBoundary${Date.now()}`;
  const metadata = JSON.stringify({
    name: AUTH_CONFIG.DRIVE_FILE_NAME,
    parents: [folderId],
    mimeType: 'application/json',
  });
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${jsonBody}\r\n` +
    `--${boundary}--`;

  const createRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  if (createRes.status === 401) throw new Error('DRIVE_UNAUTHORIZED');
  if (!createRes.ok) throw new Error(`Drive file create failed (${createRes.status})`);
}

function recordSignature(r: SavedKundliRecord): string {
  return [
    r.name.trim().toLowerCase(),
    r.dob,
    r.tob,
    Number(r.place?.lat ?? 0).toFixed(3),
    Number(r.place?.lon ?? 0).toFixed(3),
  ].join('|');
}

export function mergeKundliLists(
  localRecords: SavedKundliRecord[],
  remoteRecords: SavedKundliRecord[]
): SavedKundliRecord[] {
  const byId = new Map<string, SavedKundliRecord>();

  for (const r of [...remoteRecords, ...localRecords]) {
    const existing = byId.get(r.id);
    if (!existing) {
      byId.set(r.id, r);
    } else {
      const tNew = parseExplicitDateMs(r.updatedAt || r.createdAt);
      const tOld = parseExplicitDateMs(existing.updatedAt || existing.createdAt);
      if (tNew >= tOld) {
        byId.set(r.id, r);
      }
    }
  }

  // Deduplicate active (non-deleted) records with same birth signature keeping newest
  const sigMap = new Map<string, SavedKundliRecord>();
  const merged = Array.from(byId.values());
  const finalList: SavedKundliRecord[] = [];

  for (const rec of merged) {
    if (rec.deletedAt) {
      finalList.push(rec);
      continue;
    }
    const sig = recordSignature(rec);
    const prev = sigMap.get(sig);
    if (!prev) {
      sigMap.set(sig, rec);
    } else {
      const tNew = parseExplicitDateMs(rec.updatedAt || rec.createdAt);
      const tOld = parseExplicitDateMs(prev.updatedAt || prev.createdAt);
      if (tNew >= tOld) {
        sigMap.set(sig, rec);
      }
    }
  }

  finalList.push(...sigMap.values());
  return finalList.sort(
    (a, b) =>
      parseExplicitDateMs(b.updatedAt || b.createdAt) -
      parseExplicitDateMs(a.updatedAt || a.createdAt)
  );
}

// Local preview simulated Drive mirror strictly isolated per email
function readSimulatedDriveMirror(email: string): SavedKundliRecord[] {
  try {
    const raw = safeGetItem(`${SIM_DRIVE_PREFIX}${email.toLowerCase()}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.kundlis)) return parsed.kundlis;
  } catch {
    // ignore
  }
  return [];
}

function writeSimulatedDriveMirror(email: string, records: SavedKundliRecord[]): void {
  try {
    const payload: DriveJsonEnvelope = {
      version: 1,
      ownerEmail: email,
      updatedAt: new Date().toISOString(),
      kundlis: records,
    };
    safeSetItem(`${SIM_DRIVE_PREFIX}${email.toLowerCase()}`, JSON.stringify(payload));
  } catch {
    // ignore quota
  }
}

/**
 * Performs two-way sync between local per-account Kundlis and Google Drive `saved_kundlis.json`
 * inside `Shri Sampoorna Astrology` folder.
 */
export async function syncKundlisWithGoogleDrive(options: {
  email: string;
  localRecords: SavedKundliRecord[];
  isLocalPreview?: boolean;
  allowInteractiveReauth?: boolean;
}): Promise<{
  mergedRecords: SavedKundliRecord[];
  syncedAt: string;
  usedLocalPreviewMirror: boolean;
}> {
  const email = options.email.trim();
  const syncedAt = new Date().toISOString();

  if (options.isLocalPreview) {
    const remote = readSimulatedDriveMirror(email);
    const merged = mergeKundliLists(options.localRecords, remote);
    writeSimulatedDriveMirror(email, merged);
    return { mergedRecords: merged, syncedAt, usedLocalPreviewMirror: true };
  }

  const runLiveSync = async (retryOn401: boolean): Promise<SavedKundliRecord[]> => {
    const token = await ensureActiveTokenForEmail(email, Boolean(options.allowInteractiveReauth));
    try {
      const folderId = await ensureDriveFolder(token);
      const fileInfo = await findSavedKundlisFile(token, folderId);
      const remote = fileInfo ? await downloadDriveJson(token, fileInfo.id) : [];
      const merged = mergeKundliLists(options.localRecords, remote);
      await uploadDriveJson(token, folderId, fileInfo?.id ?? null, email, merged);
      // Also mirror locally for offline resilience
      writeSimulatedDriveMirror(email, merged);
      return merged;
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_UNAUTHORIZED' && retryOn401) {
        clearInMemoryDriveToken();
        if (options.allowInteractiveReauth) {
          return runLiveSync(false);
        }
      }
      throw err;
    }
  };

  const mergedRecords = await runLiveSync(true);
  return { mergedRecords, syncedAt, usedLocalPreviewMirror: false };
}
