import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  Edit3,
  FolderOpen,
  HardDrive,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { hasLiveFirestoreDb } from '../config/authConfig';
import { AppUser, SavedKundliRecord, SyncStatusInfo } from '../types/account';
import { buildManualBackupJson, parseManualBackupJson } from '../services/accountStorage';
import { triggerBlobDownload } from '../utils/pdfGenerator';
import { formatSafeTimestamp } from '../utils/safeStorage';

interface SavedKundlisModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Lang;
  user: AppUser | null;
  records: SavedKundliRecord[];
  syncStatus: SyncStatusInfo;
  onOpenRecord: (rec: SavedKundliRecord) => void;
  onEditRecord: (rec: SavedKundliRecord) => void;
  onDeleteRecord: (id: string) => Promise<void> | void;
  onSyncNow: () => Promise<void> | void;
  onOpenAuthModal: () => void;
  onImportBackup: (records: SavedKundliRecord[]) => Promise<void> | void;
}

export const SavedKundlisModal: React.FC<SavedKundlisModalProps> = ({
  isOpen,
  onClose,
  lang,
  user,
  records,
  syncStatus,
  onOpenRecord,
  onEditRecord,
  onDeleteRecord,
  onSyncNow,
  onOpenAuthModal,
  onImportBackup,
}) => {
  const isFirestoreBacked = Boolean(hasLiveFirestoreDb && user && !user.isLocalPreview);
  const isCloudSynced = isFirestoreBacked || Boolean(user?.driveConnectedEmail);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<SavedKundliRecord | null>(null);
  const [pendingImportRecords, setPendingImportRecords] = useState<SavedKundliRecord[] | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const placeName = ((r.place as unknown as Record<string, string>)?.[lang] ?? r.place.en ?? '').toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        placeName.includes(q) ||
        (r.place.en ?? '').toLowerCase().includes(q) ||
        (r.place.hi ?? '').toLowerCase().includes(q) ||
        r.dob.includes(q)
      );
    });
  }, [records, searchQuery, lang]);

  if (!isOpen) return null;

  const handleExportBackup = () => {
    const json = buildManualBackupJson(user, records);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const filename = `shri_sampoorna_saved_kundlis_${new Date().toISOString().slice(0, 10)}.json`;
    triggerBlobDownload(blobUrl, filename, {
      blob,
      mimeType: 'application/json',
    });
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    setFeedbackMsg({
      type: 'ok',
      text: tr(lang, 'बैकअप (.json) फ़ाइल डाउनलोड हो गई।', 'Backup (.json) file downloaded.'),
    });
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedbackMsg(null);
    try {
      const text = await file.text();
      const parsed = parseManualBackupJson(text);
      if (parsed.length === 0) {
        setFeedbackMsg({
          type: 'err',
          text: tr(lang, 'इस फ़ाइल में कोई वैध कुंडली नहीं मिली।', 'No valid Kundlis found in file.'),
        });
        return;
      }
      setPendingImportRecords(parsed);
    } catch {
      setFeedbackMsg({
        type: 'err',
        text: tr(lang, 'अमान्य JSON बैकअप फ़ाइल।', 'Invalid JSON backup file.'),
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-[2px] flex items-center justify-center safe-modal-inset sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl modal-max-vh flex flex-col bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl shadow-2xl text-[#2D241E] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-4 py-3 border-b border-[#D4AF37]/45 bg-[#FAF6EE] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FolderOpen className="w-5 h-5 text-[#8B1E1E] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold font-serif-title text-[#6E1414] truncate">
                {tr(lang, `सहेजी कुंडलियाँ (${records.length})`, `Open Saved Kundlis (${records.length})`)}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'बंद करें', 'Close')}
            className="w-10 h-10 rounded-full hover:bg-white text-[#6E1414] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cloud Firestore / Google Drive / Device Sync Status Banner */}
        <div className="px-4 py-2.5 bg-white border-b border-[#D4AF37]/30 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {isCloudSynced ? (
              <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <HardDrive className="w-4 h-4 text-[#B68D2C] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-bold text-[#3B1818] truncate">
                {user?.driveConnectedEmail
                  ? `${tr(lang, 'Google Drive सिंक:', 'Google Drive Sync:')} ${user.driveConnectedEmail}`
                  : isFirestoreBacked
                  ? `${tr(lang, 'क्लाउड (Firestore) में सुरक्षित', 'Synced to Cloud Firestore')} (${user?.email || user?.mobile || ''})`
                  : user
                  ? `${tr(lang, 'डिवाइस पर सुरक्षित', 'Saved on Device')} (${user.email || user.mobile})`
                  : tr(lang, 'अतिथि मोड (डिवाइस पर सुरक्षित)', 'Guest Mode (Saved on Device)')}
              </div>
              {(syncStatus.lastSyncedAt || user?.lastSyncedAt) && (
                <div className="text-[10px] text-[#6B5B4E]">
                  {tr(lang, 'अंतिम सिंक:', 'Last synced:')}{' '}
                  {formatSafeTimestamp(syncStatus.lastSyncedAt || user?.lastSyncedAt)}
                </div>
              )}
            </div>
          </div>

          {isCloudSynced ? (
            <button
              type="button"
              disabled={actionBusy || syncStatus.kind === 'syncing'}
              onClick={async () => {
                setActionBusy(true);
                setFeedbackMsg(null);
                try {
                  await onSyncNow();
                  setFeedbackMsg({
                    type: 'ok',
                    text: tr(lang, 'क्लाउड सिंक पूर्ण!', 'Cloud sync completed!'),
                  });
                } catch (err) {
                  setFeedbackMsg({
                    type: 'err',
                    text: err instanceof Error ? err.message : 'Sync failed',
                  });
                } finally {
                  setActionBusy(false);
                }
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#F3E9D2] border border-[#D4AF37] text-[#6E1414] font-bold text-[11px] inline-flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  actionBusy || syncStatus.kind === 'syncing' ? 'animate-spin' : ''
                }`}
              />
              <span>{tr(lang, 'अभी सिंक करें', 'Sync Now')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuthModal();
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#8B1E1E] text-white font-bold text-[11px] shrink-0"
            >
              {user
                ? tr(lang, 'क्लाउड / Drive जोड़ें', 'Connect Cloud / Drive')
                : tr(lang, 'क्लाउड सिंक के लिए लॉगिन', 'Sign In for Cloud Sync')}
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="px-4 py-2.5 border-b border-[#D4AF37]/25 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#B68D2C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => {
                if (searchQuery) setSearchQuery('');
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(lang, 'नाम या जन्म स्थान से खोजें...', 'Filter by Name or Birthplace...')}
              className="w-full h-11 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl pl-9 pr-3 text-xs text-[#3B1818] focus:outline-none focus:border-[#8B1E1E]"
            />
          </div>
          {feedbackMsg && (
            <div
              className={`mt-2 px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 ${
                feedbackMsg.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{feedbackMsg.text}</span>
            </div>
          )}
        </div>

        {/* Scrollable List of Saved Kundlis */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="text-center py-8 px-4 text-xs text-[#6B5B4E] space-y-2">
              <FolderOpen className="w-8 h-8 text-[#D4AF37] mx-auto opacity-75" />
              <p className="font-semibold text-[#6E1414]">
                {searchQuery
                  ? tr(lang, 'खोज से मिलती कोई कुंडली नहीं मिली।', 'No saved Kundlis match your search.')
                  : tr(lang, 'अभी तक कोई कुंडली सहेजी नहीं गई है।', 'No Kundlis saved yet.')}
              </p>
              <p className="text-[11px]">
                {tr(
                  lang,
                  'जब भी आप कुंडली बनाएंगे, वह अपने-आप यहाँ सहेजी जाएगी।',
                  'Any Kundli you generate is automatically saved here for instant access.'
                )}
              </p>
            </div>
          ) : (
            filtered.map((rec) => {
              const placeLabel =
                (rec.place as unknown as Record<string, string>)?.[lang] ??
                rec.place.en ??
                '';
              const lagnaLabel = rec.lagnaSign
                ? S.sign(rec.lagnaSign, lang)
                : tr(lang, rec.lagnaNameHi || rec.lagnaNameEn, rec.lagnaNameEn);
              const rashiLabel = rec.rashiSign
                ? S.sign(rec.rashiSign, lang)
                : tr(lang, rec.rashiNameHi || rec.rashiNameEn, rec.rashiNameEn);

              return (
                <div
                  key={rec.id}
                  onClick={() => {
                    onOpenRecord(rec);
                    onClose();
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenRecord(rec);
                      onClose();
                    }
                  }}
                  className="group bg-[#FAF6EE]/80 hover:bg-[#F3E9D2]/75 border border-[#D4AF37]/60 rounded-xl p-3 cursor-pointer transition-all flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#6E1414] truncate">
                        {rec.name}
                      </span>
                      {lagnaLabel && (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#D4AF37]/60 text-[10px] font-bold text-[#8B1E1E]">
                          {tr(lang, `लग्न: ${lagnaLabel}`, `Asc: ${lagnaLabel}`)}
                        </span>
                      )}
                      {rashiLabel && (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#D8C8A8] text-[10px] font-bold text-[#6E1414]">
                          {tr(lang, `राशि: ${rashiLabel}`, `Rashi: ${rashiLabel}`)}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-[#4A3B32] flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span className="font-mono font-semibold">
                        {rec.dob} · {rec.tob}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#8B1E1E] shrink-0" />
                        <span className="truncate">{placeLabel}</span>
                      </span>
                    </div>
                  </div>

                  {/* Quick Actions: Edit & Delete */}
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      title={tr(lang, 'विवरण बदलें', 'Edit Details')}
                      aria-label={tr(lang, 'विवरण बदलें', 'Edit Details')}
                      onClick={() => {
                        onEditRecord(rec);
                        onClose();
                      }}
                      className="w-10 h-10 rounded-lg bg-white hover:bg-[#FAF6EE] border border-[#D8C8A8] text-[#6E1414] flex items-center justify-center transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title={tr(lang, 'हटाएं', 'Delete')}
                      aria-label={tr(lang, 'हटाएं', 'Delete')}
                      onClick={() => setConfirmDeleteItem(rec)}
                      className="w-10 h-10 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Manual Backup / Restore (.json) Footer */}
        <div className="px-4 py-2.5 border-t border-[#D4AF37]/40 bg-[#FAF6EE] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <span className="text-[11px] font-semibold text-[#5C4B3B]">
            {tr(lang, 'मैनुअल बैकअप / रीस्टोर (.json)', 'Manual Backup / Restore (.json)')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={records.length === 0}
              onClick={handleExportBackup}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F3E9D2] disabled:opacity-50 border border-[#D4AF37] text-[#6E1414] font-bold text-[11px] inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{tr(lang, 'बैकअप लें', 'Backup (.json)')}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-[#8B1E1E] hover:brightness-110 text-white font-bold text-[11px] inline-flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5 text-[#F5D076]" />
              <span>{tr(lang, 'रीस्टोर (.json)', 'Restore (.json)')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChosen}
              className="hidden"
            />
          </div>
        </div>

        {/* Explicit Delete Confirmation Dialog (Required for Cloud/Drive Data Safety) */}
        {confirmDeleteItem && (
          <div
            className="fixed inset-0 z-[130] bg-black/50 flex items-center justify-center p-4"
            onClick={() => setConfirmDeleteItem(null)}
          >
            <div
              className="w-full max-w-sm bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl p-4 shadow-2xl space-y-3 text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {tr(lang, 'सहेजी कुंडली हटाने की पुष्टि करें', 'Confirm Delete Saved Kundli')}
                </span>
              </div>
              <p className="text-[#3B1818] leading-relaxed">
                {tr(
                  lang,
                  `क्या आप वाकई "${confirmDeleteItem.name}" (${confirmDeleteItem.dob}) की सहेजी कुंडली हटाना चाहते हैं?`,
                  `Are you sure you want to delete "${confirmDeleteItem.name}" (${confirmDeleteItem.dob}) from ${
                    isCloudSynced ? 'your device and cloud account' : 'this device'
                  }?`
                )}
              </p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setConfirmDeleteItem(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#D8C8A8] font-bold text-[#6E1414]"
                >
                  {tr(lang, 'रद्द करें', 'Cancel')}
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={async () => {
                    setActionBusy(true);
                    try {
                      await onDeleteRecord(confirmDeleteItem.id);
                      setConfirmDeleteItem(null);
                      setFeedbackMsg({
                        type: 'ok',
                        text: tr(lang, 'कुंडली हटा दी गई।', 'Saved Kundli deleted.'),
                      });
                    } finally {
                      setActionBusy(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold inline-flex items-center gap-1"
                >
                  {actionBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{tr(lang, 'हटाएं', 'Delete')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Explicit JSON Restore Confirmation Dialog */}
        {pendingImportRecords && (
          <div
            className="fixed inset-0 z-[130] bg-black/50 flex items-center justify-center p-4"
            onClick={() => setPendingImportRecords(null)}
          >
            <div
              className="w-full max-w-sm bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl p-4 shadow-2xl space-y-3 text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 text-[#6E1414] font-bold text-sm">
                <Upload className="w-4 h-4 shrink-0 text-[#8B1E1E]" />
                <span>{tr(lang, 'बैकअप रीस्टोर पुष्टि', 'Confirm Backup Restore')}</span>
              </div>
              <p className="text-[#3B1818] leading-relaxed">
                {tr(
                  lang,
                  `इस बैकअप फ़ाइल से ${pendingImportRecords.length} कुंडलियाँ आपके खाते में मर्ज एवं सहेजी जाएंगी। क्या आप आगे बढ़ना चाहते हैं?`,
                  `Restore and merge ${pendingImportRecords.length} Kundli record(s) from this backup file into your account${
                    isCloudSynced ? ' and cloud sync' : ''
                  }?`
                )}
              </p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setPendingImportRecords(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#D8C8A8] font-bold text-[#6E1414]"
                >
                  {tr(lang, 'रद्द करें', 'Cancel')}
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={async () => {
                    setActionBusy(true);
                    try {
                      await onImportBackup(pendingImportRecords);
                      setPendingImportRecords(null);
                      setFeedbackMsg({
                        type: 'ok',
                        text: tr(
                          lang,
                          `${pendingImportRecords.length} कुंडलियाँ सफलतापूर्वक रीस्टोर हुईं!`,
                          `${pendingImportRecords.length} Kundlis restored successfully!`
                        ),
                      });
                    } finally {
                      setActionBusy(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#8B1E1E] text-white font-bold inline-flex items-center gap-1"
                >
                  {actionBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{tr(lang, 'रीस्टोर करें', 'Restore')}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
