import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  getFirebaseAuthInstance,
  getFirestoreInstance,
  handleFirestoreError,
  OperationType,
} from '../config/authConfig';
import { AppUser, SavedKundliRecord } from '../types/account';
import { mergeKundliLists } from './googleDriveSync';
import { parseExplicitDateMs } from '../utils/safeStorage';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `k_${Date.now().toString(36)}`;
}

function stripUndefinedPlace(place: SavedKundliRecord['place']) {
  const out: Record<string, string | number> = {
    en: String(place?.en || 'New Delhi').slice(0, 120),
    hi: String(place?.hi || place?.en || 'नई दिल्ली').slice(0, 120),
    country: String(place?.country || 'IN').slice(0, 32),
    lat: Number.isFinite(Number(place?.lat)) ? Number(place.lat) : 28.6139,
    lon: Number.isFinite(Number(place?.lon)) ? Number(place.lon) : 77.209,
    tz: String(place?.tz || 'Asia/Kolkata').slice(0, 64),
  };
  if (place?.zh) {
    out.zh = String(place.zh).slice(0, 120);
  }
  return out;
}

export async function syncUserProfileToFirestore(user: AppUser): Promise<void> {
  const auth = getFirebaseAuthInstance();
  const db = getFirestoreInstance();
  if (!auth?.currentUser || !db) return;

  const uid = auth.currentUser.uid;
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid,
        name: (user.name || 'User').slice(0, 120),
        provider: user.provider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.email) payload.email = user.email.slice(0, 160);
      if (user.mobile) payload.mobile = user.mobile.slice(0, 32);
      if (user.driveConnectedEmail) {
        payload.driveConnectedEmail = user.driveConnectedEmail.slice(0, 160);
      }
      await setDoc(userRef, payload);
    } else {
      const existingData = snap.data() as Record<string, unknown>;
      const patch: Record<string, unknown> = {
        uid: existingData.uid ?? uid,
        name: (user.name || String(existingData.name || 'User')).slice(0, 120),
        provider: existingData.provider ?? user.provider,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.email || existingData.email) {
        patch.email = String(user.email || existingData.email).slice(0, 160);
      }
      if (user.mobile || existingData.mobile) {
        patch.mobile = String(user.mobile || existingData.mobile).slice(0, 32);
      }
      if (user.driveConnectedEmail || existingData.driveConnectedEmail) {
        patch.driveConnectedEmail = String(
          user.driveConnectedEmail || existingData.driveConnectedEmail
        ).slice(0, 160);
      }
      await setDoc(userRef, patch);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCloudKundlis(uid: string): Promise<SavedKundliRecord[]> {
  const auth = getFirebaseAuthInstance();
  const db = getFirestoreInstance();
  if (!auth?.currentUser || !db || auth.currentUser.uid !== uid) return [];

  const path = `users/${uid}/kundlis`;
  try {
    const q = query(
      collection(db, 'users', uid, 'kundlis'),
      where('ownerUid', '==', uid),
      limit(500)
    );
    const snap = await getDocs(q);
    const list: SavedKundliRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      if (!d || typeof d.name !== 'string' || typeof d.dob !== 'string') return;
      const placeRaw = (d.place ?? {}) as Record<string, unknown>;
      const rec: SavedKundliRecord = {
        id: String(d.id || docSnap.id),
        name: d.name,
        dob: d.dob,
        tob: String(d.tob || '06:30'),
        place: {
          en: String(placeRaw.en || 'New Delhi'),
          hi: String(placeRaw.hi || placeRaw.en || 'नई दिल्ली'),
          zh: String(placeRaw.zh || placeRaw.en || 'New Delhi'),
          country: String(placeRaw.country || 'IN'),
          lat: Number(placeRaw.lat ?? 28.6139),
          lon: Number(placeRaw.lon ?? 77.209),
          tz: String(placeRaw.tz || 'Asia/Kolkata'),
        },
        utcOffsetOverride:
          typeof d.utcOffsetOverride === 'string' ? d.utcOffsetOverride : undefined,
        lagnaSign: Number(d.lagnaSign ?? 1),
        lagnaNameEn: String(d.lagnaNameEn ?? ''),
        lagnaNameHi: String(d.lagnaNameHi ?? ''),
        rashiSign: Number(d.rashiSign ?? 1),
        rashiNameEn: String(d.rashiNameEn ?? ''),
        rashiNameHi: String(d.rashiNameHi ?? ''),
        createdAt:
          typeof d.clientCreatedAt === 'string'
            ? d.clientCreatedAt
            : new Date().toISOString(),
        updatedAt:
          typeof d.clientUpdatedAt === 'string'
            ? d.clientUpdatedAt
            : new Date().toISOString(),
        deletedAt: typeof d.deletedAt === 'string' ? d.deletedAt : undefined,
      };
      list.push(rec);
    });
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertKundliToFirestore(
  uid: string,
  rec: SavedKundliRecord
): Promise<void> {
  const auth = getFirebaseAuthInstance();
  const db = getFirestoreInstance();
  if (!auth?.currentUser || !db || auth.currentUser.uid !== uid) return;

  const safeId = sanitizeId(rec.id);
  const ref = doc(db, 'users', uid, 'kundlis', safeId);
  const path = `users/${uid}/kundlis/${safeId}`;

  try {
    const existingSnap = await getDoc(ref);
    const placeObj = stripUndefinedPlace(rec.place);
    const lagnaInt = Math.min(12, Math.max(1, Math.round(Number(rec.lagnaSign || 1))));
    const rashiInt = Math.min(12, Math.max(1, Math.round(Number(rec.rashiSign || 1))));

    const baseDoc: Record<string, unknown> = {
      id: safeId,
      ownerUid: uid,
      name: (rec.name || 'Native').slice(0, 120),
      dob: /^\d{4}-\d{2}-\d{2}$/.test(rec.dob) ? rec.dob : '1995-01-01',
      tob: /^\d{1,2}:\d{2}(:\d{2})?$/.test(rec.tob) ? rec.tob : '06:30',
      place: placeObj,
      lagnaSign: lagnaInt,
      lagnaNameEn: String(rec.lagnaNameEn || '').slice(0, 40),
      lagnaNameHi: String(rec.lagnaNameHi || '').slice(0, 40),
      rashiSign: rashiInt,
      rashiNameEn: String(rec.rashiNameEn || '').slice(0, 40),
      rashiNameHi: String(rec.rashiNameHi || '').slice(0, 40),
      clientUpdatedAt: (rec.updatedAt || new Date().toISOString()).slice(0, 40),
      updatedAt: serverTimestamp(),
    };

    if (rec.utcOffsetOverride) {
      baseDoc.utcOffsetOverride = rec.utcOffsetOverride.slice(0, 16);
    }
    if (rec.deletedAt) {
      baseDoc.deletedAt = rec.deletedAt.slice(0, 40);
    }

    if (existingSnap.exists()) {
      const prev = existingSnap.data() as Record<string, unknown>;
      baseDoc.createdAt = prev.createdAt ?? serverTimestamp();
      if ('clientCreatedAt' in prev && typeof prev.clientCreatedAt === 'string') {
        baseDoc.clientCreatedAt = prev.clientCreatedAt;
      }
      await setDoc(ref, baseDoc);
    } else {
      baseDoc.createdAt = serverTimestamp();
      baseDoc.clientCreatedAt = (rec.createdAt || new Date().toISOString()).slice(0, 40);
      await setDoc(ref, baseDoc);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncKundlisWithFirestore(
  user: AppUser,
  localRecords: SavedKundliRecord[]
): Promise<{ mergedRecords: SavedKundliRecord[]; syncedAt: string }> {
  const auth = getFirebaseAuthInstance();
  const db = getFirestoreInstance();
  if (!auth?.currentUser || !db) {
    return { mergedRecords: localRecords, syncedAt: new Date().toISOString() };
  }

  const uid = auth.currentUser.uid;
  await syncUserProfileToFirestore(user);

  const cloudRecords = await fetchCloudKundlis(uid);
  const cloudById = new Map(cloudRecords.map((r) => [sanitizeId(r.id), r]));
  const merged = mergeKundliLists(localRecords, cloudRecords);

  // Upload records missing from Firestore or newer locally
  for (const item of merged) {
    const safeId = sanitizeId(item.id);
    const cloudCounterpart = cloudById.get(safeId);
    const localMs = parseExplicitDateMs(item.updatedAt || item.createdAt);
    const cloudMs = cloudCounterpart
      ? parseExplicitDateMs(cloudCounterpart.updatedAt || cloudCounterpart.createdAt)
      : -1;
    if (!cloudCounterpart || localMs > cloudMs) {
      await upsertKundliToFirestore(uid, { ...item, id: safeId });
    }
  }

  return {
    mergedRecords: merged,
    syncedAt: new Date().toISOString(),
  };
}
