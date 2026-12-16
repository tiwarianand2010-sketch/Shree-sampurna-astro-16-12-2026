import { SavedKundliRecord } from '../types/account';

/**
 * Permanent IndexedDB storage layer for Saved Kundlis.
 *
 * Designed to survive app code updates, Vite rebuilds, Service Worker refreshes,
 * and localStorage clears/evictions. Keys and schema are intentionally unversioned
 * and additive so existing user records are always readable across any future update.
 */

const VAULT_DB_NAME = 'ssa_permanent_kundli_vault';
const VAULT_DB_VERSION = 1;
const VAULT_STORE_NAME = 'kundli_buckets';

interface VaultBucketEntry {
  bucketKey: string;
  records: SavedKundliRecord[];
  updatedAt: string;
}

let persistenceRequested = false;
const pendingWriteChains = new Map<string, Promise<void>>();

export async function requestPersistentDeviceStorage(): Promise<void> {
  if (persistenceRequested || typeof navigator === 'undefined') return;
  persistenceRequested = true;
  try {
    const storageApi = navigator.storage as
      | (StorageManager & { persisted?: () => Promise<boolean>; persist?: () => Promise<boolean> })
      | undefined;
    if (!storageApi) return;
    if (typeof storageApi.persisted === 'function') {
      const already = await storageApi.persisted();
      if (already) return;
    }
    if (typeof storageApi.persist === 'function') {
      await storageApi.persist();
    }
  } catch {
    // Non-fatal in WebViews / unsupported browsers
  }
}

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(VAULT_STORE_NAME)) {
            db.createObjectStore(VAULT_STORE_NAME, { keyPath: 'bucketKey' });
          }
        } catch {
          // ignore upgrade errors
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadVaultKundlis(bucketKey: string): Promise<SavedKundliRecord[]> {
  const db = await openVaultDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
      const store = tx.objectStore(VAULT_STORE_NAME);
      const req = store.get(bucketKey);
      req.onsuccess = () => {
        const res = req.result as VaultBucketEntry | undefined;
        resolve(Array.isArray(res?.records) ? res.records : []);
      };
      req.onerror = () => resolve([]);
      tx.oncomplete = () => {
        try {
          db.close();
        } catch {}
      };
      tx.onerror = () => {
        try {
          db.close();
        } catch {}
        resolve([]);
      };
    } catch {
      try {
        db.close();
      } catch {}
      resolve([]);
    }
  });
}

export function saveVaultKundlis(
  bucketKey: string,
  records: SavedKundliRecord[]
): Promise<void> {
  void requestPersistentDeviceStorage();

  const prev = pendingWriteChains.get(bucketKey) ?? Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      const db = await openVaultDb();
      if (!db) return;

      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
          const store = tx.objectStore(VAULT_STORE_NAME);
          const payload: VaultBucketEntry = {
            bucketKey,
            records: JSON.parse(JSON.stringify(records)) as SavedKundliRecord[],
            updatedAt: new Date().toISOString(),
          };
          store.put(payload);
          tx.oncomplete = () => {
            try {
              db.close();
            } catch {}
            resolve();
          };
          tx.onerror = () => {
            try {
              db.close();
            } catch {}
            resolve();
          };
          tx.onabort = () => {
            try {
              db.close();
            } catch {}
            resolve();
          };
        } catch {
          try {
            db.close();
          } catch {}
          resolve();
        }
      });
    });

  pendingWriteChains.set(bucketKey, next);
  return next;
}
