import { Place } from '../astro/models';

export type AuthProviderType = 'google' | 'email' | 'mobile';

export interface AppUser {
  /** Strict isolation key: e.g., google:user@gmail.com | email:user@domain.com | mobile:9876543210 */
  accountId: string;
  uid: string;
  name: string;
  email?: string;
  mobile?: string;
  picture?: string;
  provider: AuthProviderType;
  /** Exact Google email bound to Google Drive sync operations */
  driveConnectedEmail?: string;
  isLocalPreview?: boolean;
  lastSyncedAt?: string;
  createdAt: string;
}

export interface SavedKundliRecord {
  id: string;
  name: string;
  dob: string; // YYYY-MM-DD
  tob: string; // HH:mm
  place: Place;
  utcOffsetOverride?: string;
  lagnaSign: number;
  lagnaNameEn: string;
  lagnaNameHi: string;
  rashiSign: number;
  rashiNameEn: string;
  rashiNameHi: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export type SyncStatusKind = 'idle' | 'syncing' | 'synced' | 'local' | 'error';

export interface SyncStatusInfo {
  kind: SyncStatusKind;
  message?: string;
  lastSyncedAt?: string;
}
