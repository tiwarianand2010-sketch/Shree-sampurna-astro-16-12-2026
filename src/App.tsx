import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Calendar,
  Clock,
  Coins,
  Compass,
  CreditCard,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  Loader2,
  MapPin,
  MessageCircleQuestion,
  Phone,
  PlayCircle,
  Printer,
  RefreshCw,
  Share2,
  Smartphone,
  Sparkles,
  Sun,
  Moon,
  User,
} from 'lucide-react';
import {
  AyanamsaType,
  BirthDetails,
  ChartData,
  ChartStyle,
  NodeType,
  Planet,
  Place,
} from './astro/models';
import { AYANAMSA_META, computeChart, getAyanamsaLabel } from './astro/ephemeris';
import {
  bhavaChalitInfo,
  lagnaView,
  moonView,
  navamsaView,
} from './astro/varga';
import { vimshottari } from './astro/dasha';
import { transitAt } from './astro/transit';
import {
  computePanchang,
  computeSpecialLagnas,
  findActivePanchangSlots,
  getPlaceWallDateStr,
  vedicMonthName,
} from './astro/panchang';
import { computeKpAnalysis } from './astro/kp_bnn_jaimini';
import { kPlaces } from './astro/places';
import { Lang, S } from './astro/strings';
import { tr, trKey } from './astro/i18n_ui';
import { NorthChart } from './components/NorthChart';
import { SouthChart } from './components/SouthChart';
import { EastChart } from './components/EastChart';
import { buildGocharChartView, PLANET_ORDER } from './astro/chart_overlays';
import { DrishtiViewMode } from './components/ChartOverlaySvg';
import { VivahMilanSection } from './components/VivahMilanSection';
import { DailyHoroscopeSection } from './components/DailyHoroscopeSection';
import { MuhuratVratSection } from './components/MuhuratVratSection';
import { PrashnaKundliSection } from './components/PrashnaKundliSection';
import { TarabalRatnaSection } from './components/TarabalRatnaSection';
import { BirthTimeRectificationSection } from './components/BirthTimeRectificationSection';
import { PlaceCoordinatesPicker } from './components/PlaceCoordinatesPicker';
import { BphsPhaladesh } from './components/BphsPhaladesh';
import { VargaSection } from './components/VargaSection';
import { DashaBcpSection } from './components/DashaBcpSection';
import { StrengthSection } from './components/StrengthSection';
import { KpBnnJaiminiSection } from './components/KpBnnJaiminiSection';
import { VarshaLalKitabSection } from './components/VarshaLalKitabSection';
import { NumerologySection } from './components/NumerologySection';
import { PdfReportMode, PrintDossier } from './components/PrintDossier';
import { PdfExportDocument } from './components/PdfExportDocument';
import { PdfPreviewModal } from './components/PdfPreviewModal';
import { buildComprehensiveReportData } from './astro/comprehensive_report_engine';
import { buildCompleteReportPages } from './components/CompleteReportPages';
import {
  GeneratedPdfResult,
  PageRenderSpec,
  PdfChapterEntry,
  generateChunkedPdfFromSpecs,
  generatePdfFromContainer,
  triggerBlobDownload,
} from './utils/pdfGenerator';
import { AppUser, SavedKundliRecord, SyncStatusInfo } from './types/account';
import {
  safeGetItem,
  safeSetItem,
} from './utils/safeStorage';
import { onAuthStateChanged } from 'firebase/auth';
import {
  getVisibleKundlis,
  hydrateAccountKundlisFromVault,
  loadActiveUser,
  loadAllAccountKundlisRaw,
  matchingRecordIndex,
  mergeGuestKundlisIntoUser,
  saveActiveUser,
  saveAllAccountKundlisRaw,
  signOutAccount,
  softDeleteAccountKundli,
  upsertAccountKundli,
} from './services/accountStorage';
import {
  clearInMemoryDriveToken,
  mergeKundliLists,
  syncKundlisWithGoogleDrive,
} from './services/googleDriveSync';
import {
  getFirebaseAuthInstance,
  hasLiveFirestoreDb,
  testFirestoreConnection,
} from './config/authConfig';
import { syncKundlisWithFirestore } from './services/firestoreSync';
import { AuthModal } from './components/AuthModal';
import { SavedKundlisModal } from './components/SavedKundlisModal';
import { HelpCentre, HelpCentreModal } from './components/HelpCentre';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { usePWAInstall } from './hooks/usePWAInstall';
import { BrandTransitionOverlay } from './components/BrandTransitionOverlay';
import {
  HorizontalSlidingTabs,
  KundliTabId,
} from './components/HorizontalSlidingTabs';
import { QuickAccessAction, QuickAccessGrid } from './components/QuickAccessGrid';
import { SpecialReportsSection } from './components/SpecialReportsSection';
import {
  KundliAiConversation,
  KundliAiStickyBar,
  KundliChatMessage,
  requestKundliAiAnswer,
} from './components/KundliAiChatBar';
import { RewardedAdModal } from './components/RewardedAdModal';
import { triggerRewardedAd } from './services/adService';
import {
  AiQuestionMode,
  deductAiCredits,
  getAiCreditState,
  getQuestionCreditCost,
  grantAdRewardCredit,
} from './services/aiCreditService';
import {
  AllPlanetaryDetailsView,
  BhavaMadhyaAspectsView,
  BirthDetailsAvakhadaView,
  ChalitTableView,
  DownloadPdfTabView,
  JaiminiSpecialChartView,
  MaitriChakraView,
  PlanetaryPositionsView,
  PrastaraAshtakavargaView,
  RajYogaDoshaView,
} from './components/ExtendedAstroTabs';

const DEFAULT_PLACE: Place =
  kPlaces.find((p) => p.en === 'New Delhi') ?? kPlaces[0];

function parseUtcOverride(raw: string): number | undefined {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return undefined;
  const hhmm = cleaned.match(/^([+-]?)(\d{1,2}):(\d{1,2})$/);
  if (hhmm) {
    const sign = hhmm[1] === '-' ? -1 : 1;
    const h = parseInt(hhmm[2], 10);
    const m = parseInt(hhmm[3], 10);
    if (!isNaN(h) && !isNaN(m) && m < 60) {
      return sign * (h + m / 60);
    }
  }
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : undefined;
}

type QuickDeepViewId = 'dasha' | 'kp' | 'varga' | 'lalkitab' | 'varsha' | 'rajyoga';

const PUBLISHED_APP_ORIGIN =
  'https://ais-pre-bobfqo6s6sv5jjdgk55enq-974741249138.asia-southeast1.run.app';

function resolveDynamicShareUrl(
  customOverride?: string,
  preferPublishedOrigin: boolean = true
): {
  buildVersion: string;
  windowOrigin: string;
  resolvedOrigin: string;
  shareUrl: string;
  isCustom: boolean;
} {
  const buildVersion =
    typeof __APP_BUILD_VERSION__ !== 'undefined' ? __APP_BUILD_VERSION__ : String(Date.now());
  const customTrimmed = (
    customOverride ??
    (typeof window !== 'undefined' ? safeGetItem('ssa_custom_share_url_v1') || '' : '')
  ).trim();

  if (customTrimmed && /^https?:\/\//i.test(customTrimmed)) {
    try {
      const parsed = new URL(customTrimmed);
      return {
        buildVersion,
        windowOrigin: typeof window !== 'undefined' ? window.location.origin : '',
        resolvedOrigin: parsed.origin,
        shareUrl: parsed.href,
        isCustom: true,
      };
    } catch {
      // Fall back to resolved origin if invalid URL
    }
  }

  const hasHttpWindow =
    typeof window !== 'undefined' &&
    /^https?:/.test(window.location.protocol) &&
    !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

  const windowOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  let resolvedOrigin = PUBLISHED_APP_ORIGIN;

  if (hasHttpWindow && windowOrigin) {
    if (windowOrigin.includes('ais-dev-')) {
      resolvedOrigin = preferPublishedOrigin ? PUBLISHED_APP_ORIGIN : windowOrigin;
    } else if (
      windowOrigin.includes('aistudio.google.com') ||
      windowOrigin.includes('appassets.androidplatform.net')
    ) {
      resolvedOrigin = PUBLISHED_APP_ORIGIN;
    } else {
      resolvedOrigin = windowOrigin;
    }
  }

  const shareUrl = `${resolvedOrigin}/`;
  return { buildVersion, windowOrigin, resolvedOrigin, shareUrl, isCustom: false };
}

export function logShareDiagnostics(source: 'mount' | 'whatsapp_click' = 'mount'): string {
  const info = resolveDynamicShareUrl();
  console.log(`[Share Diagnostics:${source}]`, {
    currentShareUrl: info.shareUrl,
    windowLocationOrigin: info.windowOrigin,
    resolvedOrigin: info.resolvedOrigin,
    buildVersion: info.buildVersion,
  });
  return info.shareUrl;
}

export default function App() {
  const { isInstalled: isPwaStandalone } = usePWAInstall();
  const [isPublishedLive, setIsPublishedLive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.location.hostname.startsWith('ais-dev-');
  });
  const [showPublishShareModal, setShowPublishShareModal] = useState(false);
  const [customShareInput, setCustomShareInput] = useState<string>(() => {
    try {
      return safeGetItem('ssa_custom_share_url_v1') || '';
    } catch {
      return '';
    }
  });
  const offlineShareFileRef = useRef<File | null>(null);
  const [offlineShareReady, setOfflineShareReady] = useState(false);
  const [offlineShareBusy, setOfflineShareBusy] = useState(false);
  const [offlineShareStatus, setOfflineShareStatus] = useState<string | null>(null);
  const [zipExportBusy, setZipExportBusy] = useState(false);
  const [zipExportStatus, setZipExportStatus] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>('hi');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return (safeGetItem('ssa_theme_mode_v1') as 'light' | 'dark') || 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hostname.startsWith('ais-dev-')) {
      return;
    }
    let active = true;
    fetch(`/api/share-status?url=${encodeURIComponent(`${PUBLISHED_APP_ORIGIN}/`)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { reachable?: boolean } | null) => {
        if (active && data && typeof data.reachable === 'boolean') {
          setIsPublishedLive(data.reachable);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const preloadOfflineAppFile = async (): Promise<File | null> => {
    if (offlineShareFileRef.current) return offlineShareFileRef.current;
    try {
      const resp = await fetch('/shri_sampurna_astrology_offline.html', { cache: 'no-store' });
      if (!resp.ok) return null;
      const blob = await resp.blob();
      const file = new File([blob], 'Shri_Sampurna_Astrology_Offline.html', {
        type: 'text/html',
      });
      offlineShareFileRef.current = file;
      setOfflineShareReady(true);
      return file;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (!showPublishShareModal || offlineShareFileRef.current) return;
    void preloadOfflineAppFile();
  }, [showPublishShareModal]);

  const triggerOfflineFileDownload = (file?: File | null) => {
    if (typeof document === 'undefined') return;
    const a = document.createElement('a');
    let objectUrl: string | null = null;
    if (file) {
      objectUrl = URL.createObjectURL(file);
      a.href = objectUrl;
    } else {
      a.href = '/shri_sampurna_astrology_offline.html';
    }
    a.download = 'Shri_Sampurna_Astrology_Offline.html';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (objectUrl) {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    }
  };

  const handleDirectOfflineShare = async (fromModal: boolean = false) => {
    setOfflineShareStatus(null);
    const cachedFile = offlineShareFileRef.current;

    // Synchronous share path when file is already cached (preserves iOS Safari user gesture)
    if (
      cachedFile &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare({ files: [cachedFile] }))
    ) {
      try {
        await navigator.share({
          title: S.t('app_title', lang),
          text: tr(
            lang,
            'श्री सम्पूर्णा एस्ट्रोलॉजी ऑफ़लाइन ऐप — इसे Save to Files करके Safari/Chrome में खोलें।',
            'Shri Sampurna Astrology Offline App — Save to Files & open in Safari/Chrome.'
          ),
          files: [cachedFile],
        });
        setOfflineShareStatus(
          tr(lang, 'ऑफ़लाइन ऐप शेयर के लिए खुल गया!', 'Offline app share sheet opened!')
        );
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    setOfflineShareBusy(true);
    try {
      const file = cachedFile || (await preloadOfflineAppFile());
      if (
        file &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        try {
          await navigator.share({
            title: S.t('app_title', lang),
            text: tr(
              lang,
              'श्री सम्पूर्णा एस्ट्रोलॉजी ऑफ़लाइन ऐप — इसे Save to Files करके Safari/Chrome में खोलें।',
              'Shri Sampurna Astrology Offline App — Save to Files & open in Safari/Chrome.'
            ),
            files: [file],
          });
          setOfflineShareStatus(
            tr(lang, 'ऑफ़लाइन ऐप शेयर के लिए खुल गया!', 'Offline app share sheet opened!')
          );
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
          // iOS Safari may expire gesture across async fetch — let user tap once while cached
          if (!fromModal) {
            setShowPublishShareModal(true);
            setOfflineShareStatus(
              tr(
                lang,
                'ऑफ़लाइन ऐप तैयार है! अब नीचे "सीधे WhatsApp / Share से भेजें" पर 1 बार टैप करें या फ़ाइल डाउनलोड करें।',
                'Offline app ready! Tap "Send Directly via WhatsApp / Share" below or download the HTML file.'
              )
            );
            return;
          }
        }
      }

      triggerOfflineFileDownload(file);
      if (!fromModal) setShowPublishShareModal(true);
      setOfflineShareStatus(
        tr(
          lang,
          'ऑफ़लाइन ऐप फ़ाइल डाउनलोड हो गई! WhatsApp चैट में Document के रूप में सीधे भेज दें (iPhone पर Files से Safari/Chrome में खोलें)।',
          'Offline app HTML downloaded! Send it as a Document in WhatsApp (open via Files -> Safari/Chrome on iPhone).'
        )
      );
    } finally {
      setOfflineShareBusy(false);
    }
  };

  const handleDownloadCompleteSourceZip = async (fromModal: boolean = false) => {
    setZipExportBusy(true);
    setZipExportStatus(null);
    const endpoints = [
      '/api/export-project-zip',
      '/shri_sampurna_astrology_complete_source.zip',
    ];
    try {
      for (const ep of endpoints) {
        try {
          const resp = await fetch(ep, { cache: 'no-store' });
          if (!resp.ok) continue;
          const ct = (resp.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('text/html')) continue;
          const buf = await resp.arrayBuffer();
          const bytes = new Uint8Array(buf);
          // Verify PKZIP magic bytes (P K \x03 \x04)
          if (bytes.length < 100 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
            continue;
          }
          const blob = new Blob([bytes], { type: 'application/zip' });
          const objUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = objUrl;
          a.download = 'shri-sampurna-astrology-complete-source.zip';
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
          setZipExportStatus(
            tr(
              lang,
              'पूरा प्रोजेक्ट ZIP डाउनलोड शुरू हो गया! इसे नए AI Studio या GitHub में अपलोड कर सकते हैं।',
              'Complete project ZIP download started! Ready to import into any new AI Studio or GitHub.'
            )
          );
          if (!fromModal) setShowPublishShareModal(true);
          return;
        } catch {
          // Try next endpoint
        }
      }

      if (!fromModal) setShowPublishShareModal(true);
      setZipExportStatus(
        tr(
          lang,
          'प्रीव्यू सर्वर रीफ़्रेश होने पर यह ZIP बटन तुरंत डाउनलोड करेगा। अभी तुरंत ZIP पाने के लिए AI Studio में ऊपर दायें मेनू (⚙ / Export) → "Download app" चुनें — उसमें भी पूरा प्रोजेक्ट मिलेगा।',
          'Reload the preview once so the new ZIP route is active, or use AI Studio top-right menu -> "Download app" to export the exact same complete project ZIP immediately.'
        )
      );
    } finally {
      setZipExportBusy(false);
    }
  };

  useEffect(() => {
    try {
      safeSetItem('ssa_theme_mode_v1', theme);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
  }, [theme]);

  useEffect(() => {
    const logDeploymentDiagnostics = async () => {
      const buildTimestamp =
        typeof __APP_BUILD_TIMESTAMP__ !== 'undefined' ? __APP_BUILD_TIMESTAMP__ : 'unknown';
      const buildVersion =
        typeof __APP_BUILD_VERSION__ !== 'undefined' ? __APP_BUILD_VERSION__ : 'unknown';
      const effectiveBaseUrl =
        typeof window !== 'undefined' ? new URL('./', window.location.href).href : '';

      let serviceWorkerState: Record<string, unknown> = { supported: false, state: 'unsupported' };
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          const controller = navigator.serviceWorker.controller;
          serviceWorkerState = {
            supported: true,
            controllerState: controller ? controller.state : 'none',
            controllerScriptUrl: controller ? controller.scriptURL : null,
            registrationCount: registrations.length,
            registrations: registrations.map((reg) => ({
              scope: reg.scope,
              active: reg.active ? { state: reg.active.state, scriptURL: reg.active.scriptURL } : null,
              waiting: reg.waiting ? { state: reg.waiting.state, scriptURL: reg.waiting.scriptURL } : null,
              installing: reg.installing
                ? { state: reg.installing.state, scriptURL: reg.installing.scriptURL }
                : null,
            })),
          };
        } catch (err) {
          serviceWorkerState = {
            supported: true,
            state: 'error',
            error: err instanceof Error ? err.message : String(err),
          };
        }
      }

      console.log('[App Deployment Diagnostics]', {
        buildTimestamp,
        buildVersion,
        effectiveBaseUrl,
        origin: typeof window !== 'undefined' ? window.location.origin : '',
        documentBaseURI: typeof document !== 'undefined' ? document.baseURI : '',
        serviceWorker: serviceWorkerState,
      });
    };

    void logDeploymentDiagnostics();
    if (hasLiveFirestoreDb) {
      void testFirestoreConnection();
    }
  }, []);

  const [activeTab, setActiveTab] = useState<KundliTabId>('traditional');
  const [deepView, setDeepView] = useState<QuickDeepViewId | null>(null);
  const [brandTransitionKey, setBrandTransitionKey] = useState<number>(0);
  const triggerBrandTransition = () => setBrandTransitionKey((k) => k + 1);

  // Birth Details state
  const [name, setName] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('1995-01-01');
  const [timeStr, setTimeStr] = useState<string>('06:30');
  const [selectedPlace, setSelectedPlace] = useState<Place>(DEFAULT_PLACE);
  const [utcOverride, setUtcOverride] = useState<string>('');
  const [showUtcOverride, setShowUtcOverride] = useState<boolean>(false);
  const [ayanamsaType, setAyanamsaType] = useState<AyanamsaType>('lahiri');
  const [nodeType, setNodeType] = useState<NodeType>('mean');

  // Dynamic sticky header height tracker for clean tab-bar positioning
  const headerRef = useRef<HTMLElement | null>(null);
  const [headerHeightPx, setHeaderHeightPx] = useState<number>(80);
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const syncHeight = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) setHeaderHeightPx(Math.round(h));
    };
    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Chart configuration
  const [chartKind, setChartKind] = useState<'lagna' | 'moon' | 'navamsa' | 'bhava'>('lagna');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('north');
  const [hasGenerated, setHasGenerated] = useState<boolean>(false);
  const [showGocharOnChart, setShowGocharOnChart] = useState<boolean>(false);
  const [showDrishtiOnChart, setShowDrishtiOnChart] = useState<boolean>(false);
  const [drishtiMode, setDrishtiMode] = useState<DrishtiViewMode>('single');
  const [selectedDrishtiPlanets, setSelectedDrishtiPlanets] = useState<Planet[]>([Planet.sun]);

  const handleChangeDrishtiMode = (mode: DrishtiViewMode) => {
    setDrishtiMode(mode);
    if (mode === 'single') {
      setSelectedDrishtiPlanets((prev) => [prev[0] ?? Planet.sun]);
    } else if (mode === 'multi') {
      setSelectedDrishtiPlanets((prev) =>
        prev.length > 0 ? prev : [Planet.sun, Planet.mars, Planet.jupiter]
      );
    }
  };

  const handleToggleDrishtiPlanet = (p: Planet) => {
    if (drishtiMode === 'single') {
      setSelectedDrishtiPlanets([p]);
    } else if (drishtiMode === 'all') {
      setDrishtiMode('single');
      setSelectedDrishtiPlanets([p]);
    } else {
      setSelectedDrishtiPlanets((prev) =>
        prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
      );
    }
  };

  const handleStepDrishtiPlanet = (dir: -1 | 1) => {
    setDrishtiMode('single');
    setSelectedDrishtiPlanets((prev) => {
      const current = prev[0] ?? Planet.sun;
      const idx = Math.max(0, PLANET_ORDER.indexOf(current));
      const next = PLANET_ORDER[(idx + dir + PLANET_ORDER.length) % PLANET_ORDER.length];
      return [next];
    });
  };

  const handleSelectAllDrishtiPlanets = () => {
    setSelectedDrishtiPlanets([...PLANET_ORDER]);
  };

  const handleClearDrishtiPlanets = () => {
    setDrishtiMode('multi');
    setSelectedDrishtiPlanets([]);
  };

  // Live Transit timestamp (defaults to current system date/time, refreshable)
  const [transitTimestamp, setTransitTimestamp] = useState<number>(() => Date.now());

  // Live Panchang clock ticker (updates every 30s for active Choghadiya/Hora highlighting)
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setLiveNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Panchang selected date (defaults to selected place's current local wall date)
  const [panchangDateStr, setPanchangDateStr] = useState<string>(() =>
    getPlaceWallDateStr(DEFAULT_PLACE)
  );

  // User Account, Saved Kundlis & Unified Google Drive Sync state
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => loadActiveUser());
  const [rawSavedRecords, setRawSavedRecords] = useState<SavedKundliRecord[]>(() =>
    loadAllAccountKundlisRaw(loadActiveUser())
  );
  const currentUserRef = useRef<AppUser | null>(currentUser);
  currentUserRef.current = currentUser;
  const rawSavedRecordsRef = useRef<SavedKundliRecord[]>(rawSavedRecords);
  rawSavedRecordsRef.current = rawSavedRecords;
  const lastAutoSyncedUidRef = useRef<string | null>(null);

  const [activeSavedRecordId, setActiveSavedRecordId] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSavedModalOpen, setIsSavedModalOpen] = useState<boolean>(false);
  const [isHelpCentreOpen, setIsHelpCentreOpen] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatusInfo>(() => {
    const u = loadActiveUser();
    if (u && (!u.isLocalPreview || u.driveConnectedEmail)) {
      return { kind: 'idle', lastSyncedAt: u.lastSyncedAt };
    }
    return { kind: u ? 'local' : 'idle' };
  });

  const visibleSavedRecords = useMemo(
    () => getVisibleKundlis(rawSavedRecords),
    [rawSavedRecords]
  );

  // 1) Immediate IndexedDB vault hydration on boot / app update
  useEffect(() => {
    let active = true;
    const bootUser = loadActiveUser();
    void hydrateAccountKundlisFromVault(bootUser).then((vaultRecords) => {
      if (!active) return;
      const merged = mergeKundliLists(rawSavedRecordsRef.current, vaultRecords);
      rawSavedRecordsRef.current = merged;
      setRawSavedRecords(merged);

      // If user has Drive-backed preview account without active Firebase session, keep synced
      if (bootUser && bootUser.isLocalPreview && bootUser.driveConnectedEmail) {
        void runCloudSync(bootUser, merged, false);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Firebase Auth session restoration + automatic Firestore sync across app updates/rebuilds
  useEffect(() => {
    const auth = getFirebaseAuthInstance();
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      if (lastAutoSyncedUidRef.current === fbUser.uid) return;

      const storedUser = loadActiveUser();
      const hasGoogleProvider = fbUser.providerData.some((p) => p.providerId === 'google.com');
      const provider: AppUser['provider'] = hasGoogleProvider
        ? 'google'
        : fbUser.phoneNumber
        ? 'mobile'
        : 'email';

      const derivedAccountId =
        storedUser && storedUser.uid === fbUser.uid
          ? storedUser.accountId
          : fbUser.email
          ? `${provider === 'google' ? 'google' : 'email'}:${fbUser.email.toLowerCase()}`
          : fbUser.phoneNumber
          ? `mobile:${fbUser.phoneNumber.replace(/\D/g, '').slice(-10)}`
          : `firebase:${fbUser.uid}`;

      const resolvedUser: AppUser = {
        accountId: derivedAccountId,
        uid: fbUser.uid,
        name:
          fbUser.displayName ||
          storedUser?.name ||
          fbUser.email?.split('@')[0] ||
          fbUser.phoneNumber ||
          'User',
        email: fbUser.email || storedUser?.email,
        mobile: fbUser.phoneNumber || storedUser?.mobile,
        picture: fbUser.photoURL || storedUser?.picture,
        provider: storedUser?.provider ?? provider,
        driveConnectedEmail: storedUser?.driveConnectedEmail,
        isLocalPreview: false,
        createdAt: storedUser?.createdAt || new Date().toISOString(),
        lastSyncedAt: storedUser?.lastSyncedAt,
      };

      lastAutoSyncedUidRef.current = fbUser.uid;
      saveActiveUser(resolvedUser);
      currentUserRef.current = resolvedUser;
      setCurrentUser(resolvedUser);

      const { records: hydrated } = await mergeGuestKundlisIntoUser(resolvedUser);
      const isSameActiveAccount =
        storedUser?.accountId === resolvedUser.accountId;
      const combined = isSameActiveAccount
        ? mergeKundliLists(rawSavedRecordsRef.current, hydrated)
        : hydrated;
      if (isSameActiveAccount && combined.length !== hydrated.length) {
        saveAllAccountKundlisRaw(resolvedUser, combined);
      }
      rawSavedRecordsRef.current = combined;
      setRawSavedRecords(combined);

      if (hasLiveFirestoreDb || resolvedUser.driveConnectedEmail) {
        await runCloudSync(resolvedUser, combined, false);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // PDF generation mode & state
  const [pdfMode, setPdfMode] = useState<PdfReportMode>('complete');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<PdfReportMode | null>(null);
  const [pdfProgress, setPdfProgress] = useState<{ done: number; total: number } | null>(null);
  const [pdfResult, setPdfResult] = useState<GeneratedPdfResult | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState<boolean>(false);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);

  // Kundli AI Chat state (shared between Sticky Bar Drawer & Ask Question Tab)
  const [chatMessages, setChatMessages] = useState<KundliChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);
  const lastAiQuestionRef = useRef<string>('');
  const [aiCredits, setAiCredits] = useState<number>(() => getAiCreditState().credits);
  const [aiQuestionMode, setAiQuestionMode] = useState<AiQuestionMode>('quick');
  const [insufficientCreditsForMode, setInsufficientCreditsForMode] =
    useState<AiQuestionMode | null>(null);
  const [isAdLoading, setIsAdLoading] = useState<boolean>(false);
  const [showWebAdPreview, setShowWebAdPreview] = useState<boolean>(false);
  const [showCreditRechargeModal, setShowCreditRechargeModal] = useState<boolean>(false);

  // Automatically refresh AI credits if the 24-hour daily quota window resets
  useEffect(() => {
    const refreshCredits = () => {
      const fresh = getAiCreditState();
      setAiCredits(fresh.credits);
    };
    refreshCredits();
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshCredits();
      }
    };
    window.addEventListener('focus', refreshCredits);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const interval = window.setInterval(refreshCredits, 60_000);
    return () => {
      window.removeEventListener('focus', refreshCredits);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const url = pdfResult?.blobUrl;
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [pdfResult]);

  // Smoothly handle Android virtual keyboard opening/closing on Home screen
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let baselineHeight = window.innerHeight;

    const handleResize = () => {
      const currentHeight = window.visualViewport?.height ?? window.innerHeight;
      if (currentHeight > baselineHeight) {
        baselineHeight = currentHeight;
      }
      const shrunk = baselineHeight - currentHeight > 140;
      setIsKeyboardOpen(shrunk);
    };

    const handleFocusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      // Never scroll the document when focusing fixed-position chat bars or modals
      if (el.closest('[data-no-focus-scroll="true"]') || el.closest('.fixed')) return;
      const tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        setTimeout(() => {
          try {
            el.scrollIntoView({ block: 'center', behavior: 'smooth' });
          } catch {
            // Fallback for older Android WebViews without options object
            try {
              el.scrollIntoView();
            } catch {
              // ignore
            }
          }
        }, 120);
      }
    };

    const handleFocusOut = () => {
      setTimeout(() => {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
          setIsKeyboardOpen(false);
        }
      }, 160);
    };

    window.visualViewport?.addEventListener('resize', handleResize);
    window.addEventListener('resize', handleResize);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      window.visualViewport?.removeEventListener('resize', handleResize);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  // Form submission / computed chart
  const details = useMemo<BirthDetails>(() => {
    const partsD = dateStr.split('-').map(Number);
    const partsT = timeStr.split(':').map(Number);
    const year =
      Number.isFinite(partsD[0]) && partsD[0] >= 1800 && partsD[0] <= 2100
        ? partsD[0]
        : 1995;
    const month =
      Number.isFinite(partsD[1]) && partsD[1] >= 1 && partsD[1] <= 12
        ? partsD[1]
        : 1;
    const day =
      Number.isFinite(partsD[2]) && partsD[2] >= 1 && partsD[2] <= 31
        ? partsD[2]
        : 1;
    const hours =
      Number.isFinite(partsT[0]) && partsT[0] >= 0 && partsT[0] <= 23
        ? partsT[0]
        : 0;
    const minutes =
      Number.isFinite(partsT[1]) && partsT[1] >= 0 && partsT[1] <= 59
        ? partsT[1]
        : 0;

    const d = new Date(Date.UTC(year, month - 1, day, hours, minutes));
    const override = parseUtcOverride(utcOverride);

    return {
      name: name.trim() || tr(lang, 'जातक', 'Native'),
      dateTime: d,
      place: selectedPlace,
      utcOffsetOverride: override,
      wallTime: { year, month, day, hours, minutes },
      ayanamsaType,
      nodeType,
    };
  }, [name, dateStr, timeStr, selectedPlace, utcOverride, lang, ayanamsaType, nodeType]);

  const chart = useMemo<ChartData>(() => computeChart(details), [details]);
  const chalit = useMemo(() => bhavaChalitInfo(chart), [chart]);

  // Birth Panchang & 8 Special Lagnas
  const birthPanchang = useMemo(() => {
    const wt = details.wallTime ?? { year: 1995, month: 1, day: 1 };
    return computePanchang(
      new Date(wt.year, wt.month - 1, wt.day),
      selectedPlace,
      chart.utc,
      ayanamsaType
    );
  }, [details.wallTime, selectedPlace, chart.utc, ayanamsaType]);

  const specialLagnas = useMemo(
    () => computeSpecialLagnas(chart, selectedPlace),
    [chart, selectedPlace]
  );

  // Chart views
  const d1View = useMemo(() => lagnaView(chart), [chart]);
  const d9View = useMemo(() => navamsaView(chart), [chart]);
  const chandraChartView = useMemo(() => moonView(chart), [chart]);

  const currentView = useMemo(() => {
    if (chartKind === 'lagna') return d1View;
    if (chartKind === 'moon') return chandraChartView;
    if (chartKind === 'bhava') return chalit.view;
    return d9View;
  }, [chartKind, d1View, chandraChartView, chalit.view, d9View]);

  // Dasha periods
  const dashaList = useMemo(
    () => vimshottari(chart.planets[Planet.moon].lon, chart.utc),
    [chart]
  );

  // Real-time Transits
  const transits = useMemo(
    () => transitAt(new Date(transitTimestamp), chart),
    [transitTimestamp, chart]
  );

  // Live Gochar overlay view matched to currently displayed chart Lagna / Varga
  const gocharOverlayView = useMemo(() => {
    if (!showGocharOnChart) return null;
    const isNavamsa =
      activeTab === 'navamsa' ||
      (activeTab === 'traditional' && chartKind === 'navamsa');
    const isMoonChart =
      activeTab === 'chandra' ||
      (activeTab === 'traditional' && chartKind === 'moon');
    const baseLagnaSign = isNavamsa
      ? d9View.lagnaSign
      : isMoonChart
      ? chandraChartView.lagnaSign
      : chart.lagnaSign;
    return buildGocharChartView(transits, chart, baseLagnaSign, isNavamsa);
  }, [
    showGocharOnChart,
    transits,
    chart,
    activeTab,
    chartKind,
    d9View.lagnaSign,
    chandraChartView.lagnaSign,
  ]);

  // Daily Panchang
  const panchang = useMemo(() => {
    const parts = panchangDateStr.split('-').map(Number);
    const y = Number.isFinite(parts[0]) && parts[0] >= 1800 ? parts[0] : 2026;
    const m = Number.isFinite(parts[1]) && parts[1] >= 1 && parts[1] <= 12 ? parts[1] : 1;
    const d = Number.isFinite(parts[2]) && parts[2] >= 1 && parts[2] <= 31 ? parts[2] : 1;
    return computePanchang(new Date(y, m - 1, d), selectedPlace, undefined, ayanamsaType);
  }, [panchangDateStr, selectedPlace, ayanamsaType]);

  // Active running Choghadiya & Hora detection for selected Panchang date
  const activePanchangSlots = useMemo(
    () =>
      findActivePanchangSlots(
        panchang,
        panchangDateStr,
        selectedPlace,
        new Date(liveNowMs)
      ),
    [panchang, panchangDateStr, selectedPlace, liveNowMs]
  );

  // Unified two-way Cloud Sync (Cloud Firestore + optional Google Drive)
  const runCloudSync = async (
    targetUser: AppUser | null,
    localRecords: SavedKundliRecord[],
    allowInteractiveReauth: boolean
  ): Promise<SavedKundliRecord[]> => {
    const canSyncFirestore = Boolean(
      hasLiveFirestoreDb && targetUser && !targetUser.isLocalPreview && targetUser.uid
    );
    const canSyncDrive = Boolean(targetUser?.driveConnectedEmail);

    if (!canSyncFirestore && !canSyncDrive) {
      setSyncStatus({ kind: targetUser ? 'local' : 'idle' });
      return localRecords;
    }

    setSyncStatus({ kind: 'syncing', lastSyncedAt: targetUser?.lastSyncedAt });
    let working = localRecords;
    let latestSyncedAt = targetUser?.lastSyncedAt;
    let syncedAny = false;

    try {
      if (canSyncFirestore && targetUser) {
        const fsRes = await syncKundlisWithFirestore(targetUser, working);
        working = fsRes.mergedRecords;
        latestSyncedAt = fsRes.syncedAt;
        syncedAny = true;
      }

      if (canSyncDrive && targetUser?.driveConnectedEmail) {
        const driveRes = await syncKundlisWithGoogleDrive({
          email: targetUser.driveConnectedEmail,
          localRecords: working,
          isLocalPreview: targetUser.isLocalPreview,
          allowInteractiveReauth,
        });
        working = mergeKundliLists(working, driveRes.mergedRecords);
        latestSyncedAt = driveRes.syncedAt;
        syncedAny = true;
      }

      if (syncedAny && targetUser) {
        // Reconcile with latest ref so charts created/deleted mid-sync are never dropped
        const finalMerged =
          currentUserRef.current?.accountId === targetUser.accountId
            ? mergeKundliLists(rawSavedRecordsRef.current, working)
            : working;
        saveAllAccountKundlisRaw(targetUser, finalMerged);
        rawSavedRecordsRef.current = finalMerged;
        setRawSavedRecords(finalMerged);

        const updatedUser: AppUser = {
          ...targetUser,
          lastSyncedAt: latestSyncedAt,
        };
        currentUserRef.current = updatedUser;
        setCurrentUser(updatedUser);
        saveActiveUser(updatedUser);
        setSyncStatus({ kind: 'synced', lastSyncedAt: latestSyncedAt });
        return finalMerged;
      }
      return working;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed';
      if (msg === 'TOKEN_EXPIRED_REAUTH_REQUIRED') {
        setSyncStatus({
          kind: 'idle',
          lastSyncedAt: targetUser?.lastSyncedAt,
          message: tr(
            lang,
            'Google Drive सिंक के लिए कृपया "अभी सिंक करें" दबाएँ।',
            'Click "Sync Now" to refresh Google Drive session.'
          ),
        });
        return working;
      }
      setSyncStatus({
        kind: 'error',
        lastSyncedAt: targetUser?.lastSyncedAt,
        message: msg,
      });
      if (allowInteractiveReauth) {
        throw err;
      }
      return working;
    }
  };

  const handleAuthSuccess = async (signedInUser: AppUser) => {
    // Strict account isolation: import only pre-login guest Kundlis & load signed-in account's vault
    lastAutoSyncedUidRef.current = signedInUser.uid;
    currentUserRef.current = signedInUser;
    setCurrentUser(signedInUser);
    setActiveSavedRecordId(null);

    const { records: nextLocal } = await mergeGuestKundlisIntoUser(signedInUser);
    rawSavedRecordsRef.current = nextLocal;
    setRawSavedRecords(nextLocal);

    if (!signedInUser.isLocalPreview || signedInUser.driveConnectedEmail) {
      await runCloudSync(signedInUser, nextLocal, false);
    } else {
      setSyncStatus({ kind: 'local' });
    }
  };

  const handleLogout = async () => {
    clearInMemoryDriveToken();
    lastAutoSyncedUidRef.current = null;
    await signOutAccount();
    currentUserRef.current = null;
    setCurrentUser(null);
    setActiveSavedRecordId(null);
    const guestRecords = await hydrateAccountKundlisFromVault(null);
    rawSavedRecordsRef.current = guestRecords;
    setRawSavedRecords(guestRecords);
    setSyncStatus({ kind: 'idle' });
  };

  const handleManualSyncNow = async () => {
    if (!currentUser || (currentUser.isLocalPreview && !currentUser.driveConnectedEmail)) {
      return;
    }
    await runCloudSync(currentUser, rawSavedRecordsRef.current, true);
  };

  const saveProfileRecord = (placeToSave: Place, chartToSave: ChartData) => {
    const activeUser = currentUserRef.current;
    const rashiSign = chartToSave.planets[Planet.moon].sign;
    const { updatedRecords, savedRecord } = upsertAccountKundli(
      activeUser,
      rawSavedRecordsRef.current,
      {
        id: activeSavedRecordId ?? undefined,
        name: details.name,
        dob: dateStr,
        tob: timeStr,
        place: placeToSave,
        utcOffsetOverride: utcOverride.trim() || undefined,
        lagnaSign: chartToSave.lagnaSign,
        lagnaNameEn: S.sign(chartToSave.lagnaSign, 'en'),
        lagnaNameHi: S.sign(chartToSave.lagnaSign, 'hi'),
        rashiSign,
        rashiNameEn: S.sign(rashiSign, 'en'),
        rashiNameHi: S.sign(rashiSign, 'hi'),
      }
    );
    rawSavedRecordsRef.current = updatedRecords;
    setRawSavedRecords(updatedRecords);
    setActiveSavedRecordId(savedRecord.id);

    if (activeUser && (!activeUser.isLocalPreview || activeUser.driveConnectedEmail)) {
      void runCloudSync(activeUser, updatedRecords, false);
    }
  };

  const handleGenerateKundli = () => {
    saveProfileRecord(selectedPlace, chart);
    setTransitTimestamp(Date.now());
    setActiveTab('traditional');
    setDeepView(null);
    setChatMessages([]);
    setHasGenerated(true);
  };

  const isCurrentKundliSaved = useMemo(() => {
    if (activeSavedRecordId && visibleSavedRecords.some((r) => r.id === activeSavedRecordId)) {
      return true;
    }
    return (
      matchingRecordIndex(rawSavedRecords, {
        name: details.name,
        dob: dateStr,
        tob: timeStr,
        place: selectedPlace,
        utcOffsetOverride: utcOverride.trim() || undefined,
        lagnaSign: chart.lagnaSign,
        lagnaNameEn: S.sign(chart.lagnaSign, 'en'),
        lagnaNameHi: S.sign(chart.lagnaSign, 'hi'),
        rashiSign: chart.planets[Planet.moon].sign,
        rashiNameEn: S.sign(chart.planets[Planet.moon].sign, 'en'),
        rashiNameHi: S.sign(chart.planets[Planet.moon].sign, 'hi'),
      }) !== -1
    );
  }, [activeSavedRecordId, visibleSavedRecords, rawSavedRecords, details.name, dateStr, timeStr, selectedPlace, utcOverride, chart]);

  const applySavedRecordToForm = (rec: SavedKundliRecord) => {
    setName(rec.name);
    setDateStr(rec.dob);
    setTimeStr(rec.tob);
    setSelectedPlace(rec.place);
    setUtcOverride(rec.utcOffsetOverride ?? '');
    setShowUtcOverride(Boolean(rec.utcOffsetOverride));
    setActiveSavedRecordId(rec.id);
  };

  const handleOpenSavedRecord = (rec: SavedKundliRecord) => {
    applySavedRecordToForm(rec);
    setTransitTimestamp(Date.now());
    setActiveTab('traditional');
    setDeepView(null);
    setChatMessages([]);
    setHasGenerated(true);
  };

  const handleEditSavedRecord = (rec: SavedKundliRecord) => {
    applySavedRecordToForm(rec);
    setHasGenerated(false);
  };

  const handleDeleteSavedRecord = async (id: string) => {
    const activeUser = currentUserRef.current;
    const updated = softDeleteAccountKundli(activeUser, rawSavedRecordsRef.current, id);
    rawSavedRecordsRef.current = updated;
    setRawSavedRecords(updated);
    if (activeSavedRecordId === id) {
      setActiveSavedRecordId(null);
    }
    if (activeUser && (!activeUser.isLocalPreview || activeUser.driveConnectedEmail)) {
      await runCloudSync(activeUser, updated, false);
    }
  };

  const handleImportBackupRecords = async (imported: SavedKundliRecord[]) => {
    const activeUser = currentUserRef.current;
    const merged = mergeKundliLists(rawSavedRecordsRef.current, imported);
    saveAllAccountKundlisRaw(activeUser, merged);
    rawSavedRecordsRef.current = merged;
    setRawSavedRecords(merged);
    if (activeUser && (!activeUser.isLocalPreview || activeUser.driveConnectedEmail)) {
      await runCloudSync(activeUser, merged, false);
    }
  };

  const handleDownloadPdf = async (mode: PdfReportMode) => {
    if (isGeneratingPdf !== null) return;
    setPdfMode(mode);
    setIsGeneratingPdf(mode);
    setPdfError(null);
    setPdfProgress(null);

    try {
      const safeName =
        (details.name || 'kundli')
          .replace(/[^a-zA-Z0-9\u0900-\u097F_-]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'kundli';
      const fileName =
        mode === 'summary'
          ? `ShriSampournaa_${safeName}_Summary.pdf`
          : `ShriSampournaa_${safeName}_Complete_Kundli.pdf`;

      let res: GeneratedPdfResult;

      if (mode === 'complete') {
        // Yield a frame so spinner/progress UI renders before heavy astro calculations
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => setTimeout(resolve, 24))
        );

        const reportData = buildComprehensiveReportData(
          chart,
          details,
          dashaList,
          transits,
          lang
        );

        const pageSpecs = buildCompleteReportPages({
          data: reportData,
          chart,
          details,
          lang,
          chartStyle,
          dateStr,
          timeStr,
          formatDeg,
          formatDate,
          formatTime,
        });

        const chapters: PdfChapterEntry[] = [];
        const seenChapterKeys = new Set<string>();
        pageSpecs.forEach((spec, idx) => {
          if (!seenChapterKeys.has(spec.chapterKey)) {
            seenChapterKeys.add(spec.chapterKey);
            chapters.push({
              title: tr(lang, spec.chapterTitleHi, spec.chapterTitleEn),
              startPage: idx + 1,
            });
          }
        });

        const renderSpecs: PageRenderSpec[] = pageSpecs.map((spec) => ({
          id: spec.id,
          title: tr(lang, spec.chapterTitleHi, spec.chapterTitleEn),
          render: spec.render,
        }));

        res = await generateChunkedPdfFromSpecs(
          renderSpecs,
          fileName,
          (done, total) => setPdfProgress({ done, total }),
          chapters
        );
      } else {
        // Summary mode: allow React to mount 2-page PdfExportDocument cleanly
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => setTimeout(resolve, 120))
        );

        const container = pdfContainerRef.current;
        if (!container) {
          throw new Error('PDF container not ready');
        }

        res = await generatePdfFromContainer(container, fileName, (done, total) => {
          setPdfProgress({ done, total });
        });
      }

      triggerBlobDownload(res.blobUrl, res.fileName, {
        blob: res.blob,
        mimeType: 'application/pdf',
      });
      setPdfResult(res);
    } catch (err) {
      console.error('PDF generation failed:', err);
      setPdfError(
        tr(
          lang,
          'PDF निर्माण में त्रुटि आई। कृपया प्रिंट / Save as PDF विकल्प का उपयोग करें।',
          'Could not build PDF file. Please use the Print / Save as PDF option.'
        )
      );
    } finally {
      setIsGeneratingPdf(null);
      setPdfProgress(null);
    }
  };

  const formatDeg = (deg: number) => {
    const w = Math.floor(deg);
    const m = Math.floor((deg - w) * 60);
    return `${w}°${m.toString().padStart(2, '0')}'`;
  };

  const formatDate = (d: Date) => {
    const localInTz = new Date(d.getTime() + chart.offsetHours * 3600 * 1000);
    return `${localInTz.getUTCDate().toString().padStart(2, '0')}/${(
      localInTz.getUTCMonth() + 1
    )
      .toString()
      .padStart(2, '0')}/${localInTz.getUTCFullYear()}`;
  };

  const formatTime = (d: Date) => {
    return `${d.getUTCHours().toString().padStart(2, '0')}:${d
      .getUTCMinutes()
      .toString()
      .padStart(2, '0')}`;
  };

  const handleSendAiQuestion = async (
    rawQuestion: string,
    options?: { replaceTrailingError?: boolean }
  ) => {
    const question = rawQuestion.trim();
    if (!question || isChatLoading) return;

    // Enforce daily free quota & 2-tier question credit cost before sending
    const freshCreditState = getAiCreditState();
    const requiredCost = getQuestionCreditCost(aiQuestionMode);
    if (freshCreditState.credits < requiredCost) {
      setAiCredits(freshCreditState.credits);
      setInsufficientCreditsForMode(aiQuestionMode);
      return;
    }

    setAiCredits(freshCreditState.credits);
    setInsufficientCreditsForMode(null);
    lastAiQuestionRef.current = question;

    const priorHistory = options?.replaceTrailingError
      ? chatMessages.filter((m, idx) => !(idx === chatMessages.length - 1 && m.isError))
      : chatMessages;

    const shouldAppendUser =
      !options?.replaceTrailingError ||
      priorHistory.length === 0 ||
      priorHistory[priorHistory.length - 1].role !== 'user' ||
      priorHistory[priorHistory.length - 1].text.trim() !== question;

    const nextBase = shouldAppendUser
      ? [
          ...priorHistory,
          {
            id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            role: 'user' as const,
            text: question,
          },
        ]
      : priorHistory;

    setChatMessages(nextBase);
    setIsChatLoading(true);

    try {
      const answer = await requestKundliAiAnswer({
        question,
        history: shouldAppendUser ? priorHistory : priorHistory.slice(0, -1),
        chart,
        details,
        dashaList,
        transits,
        lang,
        mode: aiQuestionMode,
      });
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: answer,
        },
      ]);
      const deduction = deductAiCredits(requiredCost);
      setAiCredits(deduction.state.credits);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : tr(
              lang,
              'सर्वर अभी व्यस्त है, कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
              'Server is currently busy, please try again in a few seconds.'
            );
      setChatMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: msg,
          isError: true,
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleRetryLastAiQuestion = () => {
    if (!lastAiQuestionRef.current || isChatLoading) return;
    void handleSendAiQuestion(lastAiQuestionRef.current, { replaceTrailingError: true });
  };

  const handleWatchRewardedAd = async () => {
    if (isAdLoading) return;
    setIsAdLoading(true);
    try {
      const outcome = await triggerRewardedAd();
      if (outcome.status === 'rewarded') {
        const updated = grantAdRewardCredit(outcome.rewardAmount);
        setAiCredits(updated.credits);
        setInsufficientCreditsForMode(null);
      } else if (outcome.status === 'use-web-preview') {
        setShowWebAdPreview(true);
      }
    } finally {
      setIsAdLoading(false);
    }
  };

  const handleWebAdPreviewComplete = () => {
    const updated = grantAdRewardCredit(1);
    setAiCredits(updated.credits);
    setInsufficientCreditsForMode(null);
  };

  const handleQuickAccess = (action: QuickAccessAction) => {
    triggerBrandTransition();
    if (action === 'planets') {
      setDeepView(null);
      setActiveTab('planets');
    } else if (action === 'predictions') {
      setDeepView(null);
      setActiveTab('phaladesh');
    } else if (action === 'gochar') {
      setDeepView(null);
      setActiveTab('gochar');
    } else if (action === 'dasha') {
      setDeepView('dasha');
    } else if (action === 'kp') {
      setDeepView('kp');
    } else if (action === 'shodashvarga') {
      setDeepView('varga');
    } else if (action === 'lalkitab') {
      setDeepView('lalkitab');
    } else if (action === 'varshaphal') {
      setDeepView('varsha');
    } else if (action === 'rajyoga') {
      setDeepView('rajyoga');
    }
  };

  const kpSummary = useMemo(
    () => computeKpAnalysis(chart, selectedPlace),
    [chart, selectedPlace]
  );

  const currentChartTitle =
    chartKind === 'lagna'
      ? S.t('chart_lagna', lang)
      : chartKind === 'moon'
      ? S.t('chart_moon', lang)
      : chartKind === 'bhava'
      ? S.t('bhava_chart', lang)
      : S.t('chart_navamsa', lang);

  return (
    <>
    <div
      id="ssa-app-shell"
      className={`ssa-app-shell relative ${
        theme === 'dark' ? 'bg-[#120E0D] text-[#F3ECE4]' : 'bg-[#FAF6EE] text-[#2D241E]'
      } font-sans antialiased selection:bg-[#D4AF37]/25 flex flex-col overflow-x-clip ${
        !hasGenerated && !isKeyboardOpen
          ? 'app-viewport-lock'
          : 'app-min-viewport'
      }`}
    >
      {/* Universal Centered Logo Watermark Across All Generated Dashboard Pages */}
      {hasGenerated && (
        <div
          aria-hidden="true"
          className="no-print fixed inset-0 overflow-hidden pointer-events-none select-none z-[5] flex items-center justify-center"
        >
          <img
            src="./assets/images/logo.png"
            alt=""
            decoding="async"
            className="w-[260px] sm:w-[340px] h-[260px] sm:h-[340px] object-contain opacity-[0.075] mix-blend-multiply"
          />
        </div>
      )}

      {/* Frozen Top Header: Large Left Logo + Controls on Top-Right with Bold Title Directly Below */}
      <header
        ref={headerRef}
        className={`no-print fixed top-0 left-0 right-0 z-40 safe-pt ${theme === 'dark' ? 'bg-[#1A1412]/98 text-[#F3ECE4] border-b border-[#D4AF37]/40' : 'bg-[#F7F5EE]/98 text-[#6E1414] border-b border-[#D4AF37]/60'} backdrop-blur-md shadow-[0_2px_12px_rgba(110,20,20,0.06)]`}
      >
        <div className="max-w-7xl mx-auto safe-px sm:px-5 py-[clamp(4px,0.6vh,7px)] flex items-center justify-between gap-2.5 sm:gap-4">
          {/* Large Prominent Logo on Left Side */}
          <img
            src="./assets/images/logo.png"
            alt="Shri Sampurna Astrology"
            width={112}
            height={112}
            decoding="sync"
            className="w-[78px] h-[78px] sm:w-[90px] sm:h-[90px] object-contain shrink-0 select-none drop-shadow-[0_3px_8px_rgba(110,20,20,0.18)]"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />

          {/* Right Side Stack: Controls (Night Mode, Help, Language, Account) on Top, Bold Title Directly Below */}
          <div className="min-w-0 flex-1 flex flex-col items-end justify-center gap-1.5 sm:gap-2">
            <div className="flex items-center justify-end gap-1.5 sm:gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                aria-label={tr(lang, 'डार्क/लाइट मोड बदलें', 'Toggle Theme')}
                title={tr(lang, 'डार्क/लाइट मोड बदलें', 'Toggle Theme')}
                className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full ${theme === 'dark' ? 'bg-[#26201C] text-[#E6C687] hover:bg-[#332A25]' : 'bg-[#FFFDF9] text-[#6E1414] hover:bg-[#FAF6EE]'} border border-[#D4AF37] flex items-center justify-center shadow-xs transition-colors shrink-0`}
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F5D076]" />}
              </button>

              <button
                type="button"
                onClick={() => setIsHelpCentreOpen(true)}
                aria-label={tr(lang, 'सहायता केंद्र', 'Help Centre')}
                title={tr(lang, 'सहायता केंद्र', 'Help Centre')}
                className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full ${theme === 'dark' ? 'bg-[#26201C] text-[#E6C687] hover:bg-[#332A25]' : 'bg-[#FFFDF9] text-[#6E1414] hover:bg-[#FAF6EE]'} border border-[#D4AF37] flex items-center justify-center shadow-xs transition-colors shrink-0`}
              >
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <div className="inline-flex items-center h-7 sm:h-8 bg-[#FFFDF9] border border-[#D4AF37] rounded-full px-1.5 sm:px-2 shadow-xs">
                <select
                  aria-label="Select Language"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Lang)}
                  className="w-auto bg-transparent text-[11px] font-bold text-[#6E1414] focus:outline-none cursor-pointer pr-0.5 pl-0.5 box-border"
                >
                  <option value="hi">हिंदी</option>
                  <option value="en">English</option>
                  <option value="bn">বাংলা</option>
                  <option value="mr">मराठी</option>
                  <option value="gu">ગુજરાતી</option>
                  <option value="ta">தமிழ்</option>
                  <option value="te">తెలుగు</option>
                  <option value="ml">മലയാളം</option>
                  <option value="kn">ಕನ್ನಡ</option>
                  <option value="zh">中文</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                aria-label={currentUser ? currentUser.name : trKey(lang, 'login')}
                title={
                  currentUser
                    ? `${currentUser.name}${currentUser.driveConnectedEmail ? ' · Drive Sync' : !currentUser.isLocalPreview ? ' · Cloud Sync' : ''}`
                    : trKey(lang, 'login')
                }
                className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFFDF9] hover:bg-[#FAF6EE] border border-[#D4AF37] flex items-center justify-center shadow-xs transition-colors shrink-0"
              >
                {currentUser?.picture ? (
                  <img
                    src={currentUser.picture}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : currentUser ? (
                  <span className="w-full h-full rounded-full bg-[#8B1E1E] text-[#F5D076] text-[10px] font-bold flex items-center justify-center">
                    {(currentUser.name || currentUser.email || currentUser.mobile || 'U')
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase() ?? '')
                      .join('')}
                  </span>
                ) : (
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#6E1414]" />
                )}
                {currentUser && (!currentUser.isLocalPreview || currentUser.driveConnectedEmail) && (
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white ${
                      syncStatus.kind === 'syncing'
                        ? 'bg-amber-400 animate-pulse'
                        : syncStatus.kind === 'error'
                        ? 'bg-rose-500'
                        : 'bg-emerald-500'
                    }`}
                  />
                )}
              </button>
            </div>

            <div className="min-w-0 w-full flex flex-col items-end text-right">
              <h1 className="w-full text-right text-[clamp(15px,4.3vw,24px)] font-extrabold font-devanagari text-[#6E1414] tracking-tight leading-[1.5] py-0.5 overflow-visible whitespace-nowrap">
                {S.t('app_title', lang)}
              </h1>
              <p className="text-[11px] sm:text-xs text-[#5C4B3B] font-semibold hidden md:block font-devanagari leading-normal">
                {S.t('app_subtitle', lang)}
              </p>
            </div>
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="no-print shrink-0" style={{ height: `${headerHeightPx}px` }} />

      {/* Main Container */}
      <main
        className={`relative max-w-7xl w-full mx-auto min-w-0 flex-1 ${
          !hasGenerated
            ? 'min-h-0 flex flex-col justify-center safe-px sm:px-5 py-1.5 sm:py-4 overflow-y-auto app-home-main-scroll'
            : 'safe-px sm:px-5 pt-1.5 sm:pt-5 pb-6 overflow-x-clip'
        }`}
      >
        {!hasGenerated ? (
          /* ZERO-SCROLL MOBILE LANDING SCREEN */
          <div className="w-full max-w-md mx-auto min-w-0">
            <div className="relative bg-[#FFFDF9] rounded-[16px] border-[1.5px] border-[#D4AF37] px-[clamp(10px,3vw,16px)] py-[clamp(8px,1.2vh,14px)] shadow-[0_10px_30px_rgba(110,20,20,0.08)]">
              <div
                aria-hidden="true"
                className="no-print absolute inset-0 overflow-hidden rounded-[15px] pointer-events-none select-none z-0 flex items-center justify-center"
              >
                <img
                  src="./assets/images/logo.png"
                  alt=""
                  decoding="async"
                  className="w-[230px] sm:w-[255px] h-[230px] sm:h-[255px] object-contain opacity-[0.10] mix-blend-multiply"
                />
              </div>
              <div className="relative z-10 flex items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-[clamp(5px,0.8vh,8px)] mb-[clamp(6px,0.9vh,10px)]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <h2 className="text-[clamp(13px,3.5vw,16px)] font-bold font-serif-title text-[#6E1414] leading-tight truncate">
                    {S.t('birth_details', lang)}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSavedModalOpen(true)}
                  className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF6EE] hover:bg-[#F3E9D2] border border-[#D4AF37] text-[#6E1414] text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-colors"
                >
                  <FolderOpen className="w-3 h-3 text-[#8B1E1E] shrink-0" />
                  <span>
                    {tr(lang, 'सहेजी कुंडलियाँ खोलें', 'Open Saved Kundlis')} ({visibleSavedRecords.length})
                  </span>
                </button>
              </div>

              <div className="relative z-10 flex flex-col gap-[clamp(4px,0.7vh,8px)] text-xs">
                {/* Native Name */}
                <div className="min-w-0">
                  <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5 leading-tight">
                    {S.t('name', lang)}
                  </label>
                  <input
                    type="text"
                    autoComplete="name"
                    value={name}
                    onFocus={() => {
                      if (name) setName('');
                    }}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tr(lang, 'जातक का नाम लिखें', "Enter native's name")}
                    className="w-full h-[clamp(35px,4.8vh,40px)] box-border bg-[#FAF6EE] border border-[#D8C8A8] rounded-[10px] px-3 text-[13px] sm:text-sm text-[#3B1818] font-medium placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:border-[#8B1E1E] focus:ring-2 focus:ring-[#8B1E1E]/15 transition-all"
                  />
                </div>

                {/* Date & Time of Birth */}
                <div className="grid grid-cols-2 gap-2 sm:gap-[10px]">
                  <div className="min-w-0 overflow-hidden">
                    <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5 leading-tight">
                      {S.t('dob', lang)}
                    </label>
                    <input
                      type="date"
                      autoComplete="bday"
                      value={dateStr}
                      onChange={(e) => setDateStr(e.target.value)}
                      className="vedic-dt-input w-full max-w-full min-w-0 h-[clamp(35px,4.8vh,40px)] box-border bg-[#FAF6EE] border border-[#D8C8A8] rounded-[10px] px-2 text-[12.5px] sm:text-[13px] font-medium text-[#3B1818] focus:outline-none focus:border-[#8B1E1E] focus:ring-2 focus:ring-[#8B1E1E]/15 transition-all"
                    />
                  </div>
                  <div className="min-w-0 overflow-hidden">
                    <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5 leading-tight">
                      {S.t('tob', lang)}
                    </label>
                    <input
                      type="time"
                      value={timeStr}
                      onChange={(e) => setTimeStr(e.target.value)}
                      className="vedic-dt-input w-full max-w-full min-w-0 h-[clamp(35px,4.8vh,40px)] box-border bg-[#FAF6EE] border border-[#D8C8A8] rounded-[10px] px-2 text-[12.5px] sm:text-[13px] font-medium text-[#3B1818] focus:outline-none focus:border-[#8B1E1E] focus:ring-2 focus:ring-[#8B1E1E]/15 transition-all"
                    />
                  </div>
                </div>

                {/* Birth Place with Global Cities, GPS Current Location & Manual Lat/Lon */}
                <PlaceCoordinatesPicker
                  lang={lang}
                  selectedPlace={selectedPlace}
                  onSelectPlace={(p) => {
                    setSelectedPlace(p);
                  }}
                />

                {/* Compact Single-Line Ayanamsa + Mean/True Rahu + UTC Selector */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1 bg-[#FAF6EE]/90 border border-[#D4AF37]/50 rounded-[10px] px-2 py-1 text-[10px] flex-nowrap overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-1 shrink-0">
                      <select
                        aria-label={trKey(lang, 'ayanamsa')}
                        value={ayanamsaType}
                        onChange={(e) => setAyanamsaType(e.target.value as AyanamsaType)}
                        className="h-6 bg-white border border-[#D4AF37]/70 rounded-md px-1.5 text-[10px] font-bold text-[#6E1414] focus:outline-none cursor-pointer"
                      >
                        {(['lahiri', 'kp', 'raman', 'sayana'] as AyanamsaType[]).map((ay) => (
                          <option key={ay} value={ay}>
                            {ay === ayanamsaType
                              ? `${getAyanamsaLabel(ay, lang, true)} (${chart.ayanamsaValue.toFixed(1)}°)`
                              : getAyanamsaLabel(ay, lang, true)}
                          </option>
                        ))}
                      </select>

                      <div className="inline-flex items-center h-6 bg-white border border-[#D4AF37]/70 rounded-md p-0.5 shrink-0">
                        {(['mean', 'true'] as NodeType[]).map((nt) => (
                          <button
                            key={nt}
                            type="button"
                            onClick={() => setNodeType(nt)}
                            className={`px-1.5 h-full rounded text-[9.5px] font-bold whitespace-nowrap transition-all ${
                              nodeType === nt
                                ? 'bg-[#8B1E1E] text-white'
                                : 'text-[#6E1414] hover:bg-[#FAF6EE]'
                            }`}
                          >
                            {nt === 'mean' ? trKey(lang, 'mean_node') : trKey(lang, 'true_node')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowUtcOverride((v) => !v)}
                      className={`shrink-0 h-6 px-1.5 rounded-md border font-mono text-[9.5px] font-bold whitespace-nowrap transition-colors ${
                        showUtcOverride || utcOverride.trim()
                          ? 'bg-[#8B1E1E] text-white border-[#8B1E1E]'
                          : 'bg-white text-[#6E1414] border-[#D4AF37]/70 hover:bg-[#F3E9D2]'
                      }`}
                      title={S.t('utc_override', lang)}
                    >
                      UTC {chart.utc.toUTCString().slice(17, 22)}
                    </button>
                  </div>

                  {showUtcOverride && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={utcOverride}
                        onFocus={() => {
                          if (utcOverride) setUtcOverride('');
                        }}
                        onChange={(e) => setUtcOverride(e.target.value)}
                        placeholder="Auto (e.g. 5.5, 5:30, -5.0)"
                        className="flex-1 h-[32px] min-w-0 box-border bg-[#FAF6EE] border border-[#D8C8A8] rounded-[8px] px-2.5 text-xs text-[#3B1818] font-mono placeholder:text-gray-400 placeholder:font-sans focus:outline-none focus:border-[#8B1E1E]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setUtcOverride('');
                          setShowUtcOverride(false);
                        }}
                        className="text-[10.5px] text-[#6B5B4E] hover:text-[#6E1414] underline px-1 shrink-0"
                      >
                        {tr(lang, 'छुपाएं', 'Hide')}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Primary CTA Button */}
              <button
                type="button"
                onClick={handleGenerateKundli}
                className="relative z-10 w-full mt-[clamp(6px,1vh,10px)] h-[clamp(38px,5.5vh,42px)] bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 active:scale-[0.99] text-white px-4 rounded-[12px] font-bold text-sm border border-[#D4AF37]/40 shadow-[0_6px_16px_rgba(99,16,16,0.28)] transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#F3D27A]" />
                <span>{tr(lang, 'संपूर्ण कुंडली देखें', 'Show Kundli')}</span>
              </button>

              {/* 1-Tap PWA Home Screen Install Strip */}
              {!isPwaStandalone && (
                <div className="relative z-10 mt-1.5 flex items-center justify-between gap-2 pt-1.5 border-t border-[#D4AF37]/35">
                  <div className="flex items-center gap-1.5 min-w-0 text-[10.5px] text-[#5C4B3B]">
                    <Smartphone className="w-3.5 h-3.5 text-[#8B1E1E] shrink-0" />
                    <span className="truncate font-medium">
                      {tr(lang, 'मोबाइल ऐप (होम स्क्रीन PWA)', 'Mobile App (Home Screen)')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PWAInstallButton
                      lang={lang}
                      label={tr(lang, 'इंस्टॉल करें', 'Install App')}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 border border-[#D4AF37]/70 text-white text-[10px] font-bold shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                      iconClassName="w-3.5 h-3.5 text-[#F5D076]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* CLEAN TABBED KUNDLI DASHBOARD */
          <>
            <div className="space-y-2 sm:space-y-3.5 screen-only min-w-0">
              {/* Compact Results Header with Native Info, Edit Button & Dynamic PDF Actions */}
              <div className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border-[1.5px] border-[#D4AF37] px-2.5 py-2 sm:p-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1.5 sm:gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h2 className="text-sm sm:text-lg font-bold font-serif-title text-[#6E1414] truncate">
                        {details.name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          if (isCurrentKundliSaved) {
                            setIsSavedModalOpen(true);
                          } else {
                            saveProfileRecord(selectedPlace, chart);
                          }
                        }}
                        title={
                          isCurrentKundliSaved
                            ? tr(lang, 'सहेजी कुंडलियाँ देखें', 'View Saved Kundlis')
                            : tr(lang, 'कुंडली सहेजें', 'Save Kundli')
                        }
                        className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] sm:text-[10.5px] font-bold border transition-colors ${
                          isCurrentKundliSaved
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-[#FAF6EE] text-[#6E1414] border-[#D4AF37] hover:bg-[#F3E9D2]'
                        }`}
                      >
                        {isCurrentKundliSaved ? (
                          <>
                            <BookmarkCheck className="w-3 h-3 shrink-0" />
                            <span>{tr(lang, 'सहेजी गई', 'Saved')}</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-3 h-3 shrink-0" />
                            <span>{tr(lang, 'कुंडली सहेजें', 'Save Kundli')}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10.5px] sm:text-xs font-semibold text-[#8B1E1E] whitespace-nowrap shrink-0">
                      <span>
                        {S.t('asc', lang)}: {S.sign(chart.lagnaSign, lang)}
                      </span>
                      <span aria-hidden="true" className="text-[#D4AF37]">·</span>
                      <span className="text-[#6E1414]">
                        {S.t('moon_sign', lang)}: {S.sign(chart.planets[Planet.moon].sign, lang)}
                      </span>
                    </div>
                  </div>
                  <p className="text-[10px] sm:text-xs text-[#5C4B3B] flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-tight">
                    <span className="whitespace-nowrap">
                      {dateStr} · {timeStr} (UTC
                      {chart.offsetHours >= 0 ? `+${chart.offsetHours}` : chart.offsetHours})
                    </span>
                    <span className="truncate">
                      {(selectedPlace as any)[lang] ?? selectedPlace.en} (
                      {Math.abs(selectedPlace.lat).toFixed(2)}°{selectedPlace.lat >= 0 ? 'N' : 'S'},{' '}
                      {Math.abs(selectedPlace.lon).toFixed(2)}°{selectedPlace.lon >= 0 ? 'E' : 'W'})
                    </span>
                    <span className="font-mono text-[10px] sm:text-[11px] whitespace-nowrap">
                      {getAyanamsaLabel(ayanamsaType, lang, true)}:{' '}
                      {chart.ayanamsaValue.toFixed(2)}° ·{' '}
                      {nodeType === 'true' ? tr(lang, 'स्पष्ट राहु', 'True Rahu') : tr(lang, 'मध्यम राहु', 'Mean Rahu')}
                    </span>
                  </p>
                </div>

                {/* Action Buttons: Single Compact Row on Mobile & Desktop */}
                <div className="flex flex-col items-stretch lg:items-end gap-1 shrink-0 min-w-0">
                  <div className="flex items-center gap-1.5 w-full lg:w-auto min-w-0">
                    <button
                      type="button"
                      onClick={() => setHasGenerated(false)}
                      className="shrink-0 h-[31px] sm:h-[36px] inline-flex items-center justify-center gap-1 bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] px-2 sm:px-3 rounded-lg font-bold text-[10px] sm:text-xs whitespace-nowrap transition-colors"
                    >
                      <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      <span>{tr(lang, 'विवरण बदलें', 'Edit Details')}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isGeneratingPdf !== null}
                      onClick={() => handleDownloadPdf('summary')}
                      className="shrink-0 h-[31px] sm:h-[36px] inline-flex items-center justify-center gap-1 bg-white hover:bg-amber-50 disabled:opacity-65 disabled:cursor-wait text-[#6E1414] border border-[#D4AF37] px-2 sm:px-3 rounded-lg font-bold text-[10px] sm:text-xs whitespace-nowrap shadow-xs transition-colors"
                    >
                      {isGeneratingPdf === 'summary' ? (
                        <>
                          <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin text-[#8B1E1E] shrink-0" />
                          <span>
                            {tr(lang, 'PDF तैयार हो रहा है...', 'Generating PDF...')}
                            {pdfProgress ? ` (${pdfProgress.done}/${pdfProgress.total})` : ''}
                          </span>
                        </>
                      ) : (
                        <>
                          <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#D4AF37] shrink-0" />
                          <span>{tr(lang, 'संक्षिप्त PDF', 'Summary PDF')}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isGeneratingPdf !== null}
                      onClick={() => handleDownloadPdf('complete')}
                      className="flex-1 lg:flex-initial min-w-0 h-[31px] sm:h-[36px] inline-flex items-center justify-center gap-1 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 disabled:opacity-70 disabled:cursor-wait text-white border border-[#D4AF37]/60 px-2 sm:px-3.5 rounded-lg font-bold text-[10px] sm:text-xs shadow-xs transition-all"
                    >
                      {isGeneratingPdf === 'complete' ? (
                        <>
                          <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin text-[#F5D076] shrink-0" />
                          <span className="truncate">
                            {pdfProgress
                              ? tr(
                                  lang,
                                  `पृष्ठ ${pdfProgress.done} / ${pdfProgress.total}...`,
                                  `Building Page ${pdfProgress.done}/${pdfProgress.total}...`
                                )
                              : tr(lang, 'संपूर्ण रिपोर्ट गणना हो रही है...', 'Calculating Complete Report...')}
                          </span>
                        </>
                      ) : (
                        <>
                          <Printer className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F5D076] shrink-0" />
                          <span className="truncate">
                            {tr(lang, 'संपूर्ण फलादेश PDF डाउनलोड करें', 'Download Full Kundli PDF')}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {isGeneratingPdf === 'complete' && pdfProgress && pdfProgress.total > 0 && (
                    <div className="w-full max-w-xs bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-lg px-2.5 py-1.5 space-y-1">
                      <div className="flex justify-between text-[10px] font-bold text-[#6E1414]">
                        <span>
                          {tr(
                            lang,
                            `पृष्ठ ${pdfProgress.done} / ${pdfProgress.total}`,
                            `Page ${pdfProgress.done} / ${pdfProgress.total}`
                          )}
                        </span>
                        <span>
                          {Math.round((pdfProgress.done / pdfProgress.total) * 100)}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#EFE6D5] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[linear-gradient(90deg,#8B1E1E,#D4AF37)] transition-all duration-150"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((pdfProgress.done / pdfProgress.total) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {pdfError && (
                    <div className="flex items-center gap-2 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{pdfError}</span>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="underline font-bold text-[#6E1414]"
                      >
                        {trKey(lang, 'print')}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Single-Row Sticky Horizontal Sliding Top Tab Bar (Zero Wrapping, Auto-Center) */}
              <div
                style={{ top: `${headerHeightPx}px` }}
                className={`sticky z-20 pt-0.5 backdrop-blur-xs ${theme === 'dark' ? 'bg-[#120E0D]/95' : 'bg-[#FAF6EE]/95'}`}
              >
                <HorizontalSlidingTabs
                  activeTab={activeTab}
                  onSelectTab={(id) => {
                    if (id !== activeTab || deepView !== null) {
                      triggerBrandTransition();
                    }
                    setActiveTab(id);
                    setDeepView(null);
                  }}
                  lang={lang}
                />
              </div>

              <div
                key={`${deepView ?? 'tab'}-${activeTab}`}
                className="ssa-fade-in space-y-2 sm:space-y-3.5"
              >
              {/* DEEP SUB-MODULE FROM QUICK ACCESS 3x3 GRID */}
              {deepView !== null ? (
                <div className="space-y-3 min-w-0">
                  <div className="bg-[#FFFDF9] border-[1.5px] border-[#D4AF37] rounded-xl px-3 py-2 flex items-center justify-between gap-2 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => {
                        triggerBrandTransition();
                        setDeepView(null);
                      }}
                      className="inline-flex items-center gap-1.5 bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#8B1E1E]" />
                      <span>{tr(lang, 'वापस कुंडली पर जाएं', 'Back to Chart')}</span>
                    </button>
                    <span className="text-xs sm:text-sm font-bold text-[#6E1414] truncate">
                      {deepView === 'dasha'
                        ? S.t('dasha_tab', lang)
                        : deepView === 'kp'
                        ? tr(lang, 'केपी प्रणाली, BNN एवं जैमिनी', 'KP System, BNN & Jaimini')
                        : deepView === 'varga'
                        ? tr(lang, 'षोडशवर्ग (D1 – D60)', 'Shodashvarga (D1 – D60)')
                        : deepView === 'lalkitab'
                        ? tr(lang, 'लाल किताब व कर्म-ऋण', 'Lal Kitab & Rins')
                        : deepView === 'varsha'
                        ? tr(lang, 'ताजिक वर्षफल', 'Tajika Varshaphal')
                        : tr(lang, 'राज योग एवं दोष विश्लेषण', 'Raj Yogas & Doshas')}
                    </span>
                  </div>

                  {deepView === 'dasha' && (
                    <DashaBcpSection
                      chart={chart}
                      dashaList={dashaList}
                      lang={lang}
                      formatDate={formatDate}
                    />
                  )}
                  {deepView === 'kp' && (
                    <KpBnnJaiminiSection
                      chart={chart}
                      place={selectedPlace}
                      lang={lang}
                      formatDeg={formatDeg}
                      formatDate={formatDate}
                    />
                  )}
                  {deepView === 'varga' && (
                    <VargaSection chart={chart} lang={lang} chartStyle={chartStyle} />
                  )}
                  {(deepView === 'lalkitab' || deepView === 'varsha') && (
                    <VarshaLalKitabSection
                      chart={chart}
                      details={details}
                      lang={lang}
                      chartStyle={chartStyle}
                      formatDate={formatDate}
                      initialSubTab={deepView === 'lalkitab' ? 'lalkitab' : 'varsha'}
                    />
                  )}
                  {deepView === 'rajyoga' && (
                    <RajYogaDoshaView
                      chart={chart}
                      details={details}
                      dashaList={dashaList}
                      lang={lang}
                    />
                  )}
                </div>
              ) : (
                <>
                  {/* TABS 1–5: CHARTS (Traditional / Lagna / Navamsha / Chandra / Chalit) + 3x3 QUICK ACCESS GRID */}
                  {(activeTab === 'traditional' ||
                    activeTab === 'lagna' ||
                    activeTab === 'navamsa' ||
                    activeTab === 'chandra' ||
                    activeTab === 'chalit') && (
                    <div className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border-[1.5px] border-[#D4AF37] p-2.5 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3">
                      {activeTab === 'traditional' && (
                        <div className="grid grid-cols-4 gap-1 bg-[#FAF6EE] p-1 rounded-lg border border-[#D4AF37]/45">
                          {(
                            [
                              { id: 'lagna', label: S.t('chart_lagna', lang) },
                              { id: 'moon', label: S.t('chart_moon', lang) },
                              { id: 'navamsa', label: S.t('chart_navamsa', lang) },
                              { id: 'bhava', label: S.t('bhava_chart', lang) },
                            ] as const
                          ).map((k) => (
                            <button
                              key={k.id}
                              type="button"
                              onClick={() => {
                                if (k.id !== chartKind) {
                                  triggerBrandTransition();
                                }
                                setChartKind(k.id);
                              }}
                              className={`px-1 sm:px-2 py-1.5 rounded-md text-[10px] sm:text-xs font-bold truncate text-center leading-tight transition-all ${
                                chartKind === k.id
                                  ? 'bg-[#8B1E1E] text-white shadow-xs'
                                  : 'text-[#6E1414] hover:bg-white/80'
                              }`}
                            >
                              {k.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Inline Chart Title (Left) + North | South | East Toggle (Right) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                        <h3 className="text-xs sm:text-sm font-bold text-[#6E1414] truncate min-w-0">
                          {activeTab === 'traditional'
                            ? `${currentChartTitle} (${details.name})`
                            : activeTab === 'lagna'
                            ? `${S.t('chart_lagna', lang)} (D1) — ${details.name}`
                            : activeTab === 'navamsa'
                            ? `${S.t('chart_navamsa', lang)} (D9) — ${details.name}`
                            : activeTab === 'chandra'
                            ? `${S.t('chart_moon', lang)} — ${details.name}`
                            : `${S.t('bhava_chart', lang)} — ${details.name}`}
                        </h3>
                        <div className="inline-flex items-center bg-[#FAF6EE] p-0.5 rounded-full border border-[#D4AF37]/70 shrink-0">
                          {(
                            [
                              { id: 'north', label: S.t('style_north', lang) },
                              { id: 'south', label: S.t('style_south', lang) },
                              { id: 'east', label: S.t('style_east', lang) },
                            ] as { id: ChartStyle; label: string }[]
                          ).map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                if (chartStyle !== st.id) {
                                  triggerBrandTransition();
                                }
                                setChartStyle(st.id);
                              }}
                              className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold whitespace-nowrap transition-all ${
                                chartStyle === st.id
                                  ? 'bg-[#8B1E1E] text-white shadow-xs'
                                  : 'text-[#6E1414] hover:bg-white/70'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Compact Single-Line Ayanamsa & Mean/True Rahu-Ketu Bar */}
                      <div className="flex items-center justify-between gap-1.5 flex-nowrap overflow-x-auto no-scrollbar bg-[#FAF6EE]/90 border border-[#D4AF37]/45 rounded-lg px-2 py-1 text-[10.5px]">
                        <div className="flex items-center gap-1 min-w-0 shrink-0">
                          <span className="font-bold text-[#6E1414] whitespace-nowrap">
                            {trKey(lang, 'ayanamsa')}:
                          </span>
                          <select
                            aria-label={trKey(lang, 'ayanamsa')}
                            value={ayanamsaType}
                            onChange={(e) => {
                              triggerBrandTransition();
                              setAyanamsaType(e.target.value as AyanamsaType);
                            }}
                            className="h-6 bg-white border border-[#D4AF37]/70 rounded-md px-1.5 text-[10.5px] font-bold text-[#6E1414] focus:outline-none cursor-pointer"
                          >
                            {(['lahiri', 'kp', 'raman', 'sayana'] as AyanamsaType[]).map((ay) => (
                              <option key={ay} value={ay}>
                                {getAyanamsaLabel(ay, lang, true)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-bold text-[#6E1414] whitespace-nowrap">
                            {tr(lang, 'राहु', 'Node')}:
                          </span>
                          <div className="inline-flex items-center h-6 bg-white p-0.5 rounded-md border border-[#D4AF37]/60">
                            {(['mean', 'true'] as NodeType[]).map((nt) => (
                              <button
                                key={nt}
                                type="button"
                                onClick={() => setNodeType(nt)}
                                className={`px-1.5 h-full rounded text-[10px] font-bold whitespace-nowrap transition-all ${
                                  nodeType === nt
                                    ? 'bg-[#8B1E1E] text-white'
                                    : 'text-[#6E1414] hover:bg-[#FAF6EE]'
                                }`}
                              >
                                {nt === 'mean' ? trKey(lang, 'mean_node') : trKey(lang, 'true_node')}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Gochar (Transit) & Drishti Sambandh (Aspect) Chart Overlays */}
                      <div className="flex items-center justify-center sm:justify-between gap-2 bg-[#FAF6EE]/80 border border-[#D4AF37]/45 rounded-lg px-2 py-1 text-[10.5px]">
                        <button
                          type="button"
                          onClick={() => setShowGocharOnChart((prev) => !prev)}
                          aria-pressed={showGocharOnChart}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold text-[10.5px] transition-all cursor-pointer ${
                            showGocharOnChart
                              ? 'bg-sky-700 text-white border-sky-600 shadow-sm'
                              : 'bg-white text-[#6E1414] border-[#D4AF37]/60 hover:bg-[#FAF6EE]'
                          }`}
                        >
                          <Compass className="w-3 h-3 shrink-0" />
                          <span>{tr(lang, 'गोचर (Gochar)', 'Gochar (Transit)')}</span>
                          <span
                            className={`px-1 rounded text-[8.5px] font-extrabold ${
                              showGocharOnChart
                                ? 'bg-white/20 text-white'
                                : 'bg-sky-100 text-sky-800'
                            }`}
                          >
                            {showGocharOnChart ? 'ON' : 'OFF'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowDrishtiOnChart((prev) => !prev)}
                          aria-pressed={showDrishtiOnChart}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold text-[10.5px] transition-all cursor-pointer ${
                            showDrishtiOnChart
                              ? 'bg-indigo-700 text-white border-indigo-600 shadow-sm'
                              : 'bg-white text-[#6E1414] border-[#D4AF37]/60 hover:bg-[#FAF6EE]'
                          }`}
                        >
                          <Eye className="w-3 h-3 shrink-0" />
                          <span>{tr(lang, 'दृष्टि संबंध', 'Drishti (Aspects)')}</span>
                          <span
                            className={`px-1 rounded text-[8.5px] font-extrabold ${
                              showDrishtiOnChart
                                ? 'bg-white/20 text-white'
                                : 'bg-indigo-100 text-indigo-900'
                            }`}
                          >
                            {showDrishtiOnChart
                              ? drishtiMode === 'single'
                                ? '1/9'
                                : drishtiMode === 'multi'
                                ? `${selectedDrishtiPlanets.length}/9`
                                : 'ON'
                              : 'OFF'}
                          </span>
                        </button>
                      </div>

                      {(() => {
                        const viewToRender =
                          activeTab === 'lagna'
                            ? d1View
                            : activeTab === 'navamsa'
                            ? d9View
                            : activeTab === 'chandra'
                            ? chandraChartView
                            : activeTab === 'chalit'
                            ? chalit.view
                            : currentView;
                        const badge =
                          activeTab === 'chandra' ||
                          (activeTab === 'traditional' && chartKind === 'moon')
                            ? S.t('moon_short', lang)
                            : undefined;

                        return (
                          <div
                            key={`${activeTab}-${chartKind}-${chartStyle}-${ayanamsaType}-${nodeType}`}
                            className="flex justify-center ssa-chart-fade-in"
                          >
                            {chartStyle === 'north' ? (
                              <NorthChart
                                view={viewToRender}
                                lang={lang}
                                centerBadge={badge}
                                gocharView={gocharOverlayView}
                                showDrishti={showDrishtiOnChart}
                                drishtiMode={drishtiMode}
                                selectedDrishtiPlanets={selectedDrishtiPlanets}
                                onChangeDrishtiMode={handleChangeDrishtiMode}
                                onToggleDrishtiPlanet={handleToggleDrishtiPlanet}
                                onStepDrishtiPlanet={handleStepDrishtiPlanet}
                                onSelectAllDrishtiPlanets={handleSelectAllDrishtiPlanets}
                                onClearDrishtiPlanets={handleClearDrishtiPlanets}
                              />
                            ) : chartStyle === 'south' ? (
                              <SouthChart
                                view={viewToRender}
                                lang={lang}
                                centerBadge={badge}
                                gocharView={gocharOverlayView}
                                showDrishti={showDrishtiOnChart}
                                drishtiMode={drishtiMode}
                                selectedDrishtiPlanets={selectedDrishtiPlanets}
                                onChangeDrishtiMode={handleChangeDrishtiMode}
                                onToggleDrishtiPlanet={handleToggleDrishtiPlanet}
                                onStepDrishtiPlanet={handleStepDrishtiPlanet}
                                onSelectAllDrishtiPlanets={handleSelectAllDrishtiPlanets}
                                onClearDrishtiPlanets={handleClearDrishtiPlanets}
                              />
                            ) : (
                              <EastChart
                                view={viewToRender}
                                lang={lang}
                                centerBadge={badge}
                                gocharView={gocharOverlayView}
                                showDrishti={showDrishtiOnChart}
                                drishtiMode={drishtiMode}
                                selectedDrishtiPlanets={selectedDrishtiPlanets}
                                onChangeDrishtiMode={handleChangeDrishtiMode}
                                onToggleDrishtiPlanet={handleToggleDrishtiPlanet}
                                onStepDrishtiPlanet={handleStepDrishtiPlanet}
                                onSelectAllDrishtiPlanets={handleSelectAllDrishtiPlanets}
                                onClearDrishtiPlanets={handleClearDrishtiPlanets}
                              />
                            )}
                          </div>
                        );
                      })()}

                      {/* Localized Core Summary Badges */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2.5 pt-2 border-t border-[#D4AF37]/30 text-[11px] sm:text-xs">
                        <div className="bg-[#FAF6EE] px-2.5 py-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border border-[#D4AF37]/30">
                          <span className="text-[#6B5B4E] block text-[10px] sm:text-[11px]">
                            {S.t('asc', lang)}
                          </span>
                          <span className="font-bold text-[#6E1414]">
                            {S.sign(chart.lagnaSign, lang)} ({formatDeg(chart.lagnaLon % 30)})
                          </span>
                        </div>
                        <div className="bg-[#FAF6EE] px-2.5 py-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border border-[#D4AF37]/30">
                          <span className="text-[#6B5B4E] block text-[10px] sm:text-[11px]">
                            {S.t('moon_sign', lang)}
                          </span>
                          <span className="font-bold text-[#6E1414]">
                            {S.sign(chart.planets[Planet.moon].sign, lang)} (
                            {formatDeg(chart.planets[Planet.moon].degInSign)})
                          </span>
                        </div>
                        <div className="bg-[#FAF6EE] px-2.5 py-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border border-[#D4AF37]/30">
                          <span className="text-[#6B5B4E] block text-[10px] sm:text-[11px]">
                            {S.t('nakshatra', lang)}
                          </span>
                          <span className="font-bold text-[#6E1414]">
                            {S.nakshatra(chart.planets[Planet.moon].nakshatra, lang)} (
                            {tr(
                              lang,
                              `चरण ${chart.planets[Planet.moon].pada}`,
                              `P${chart.planets[Planet.moon].pada}`
                            )}
                            )
                          </span>
                        </div>
                        <div className="bg-[#FAF6EE] px-2.5 py-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border border-[#D4AF37]/30">
                          <span className="text-[#6B5B4E] block text-[10px] sm:text-[11px]">
                            {getAyanamsaLabel(ayanamsaType, lang, true)}
                          </span>
                          <span className="font-bold text-[#6E1414]">
                            {chart.ayanamsaValue.toFixed(4)}° (
                            {nodeType === 'true' ? trKey(lang, 'true_node') : trKey(lang, 'mean_node')})
                          </span>
                        </div>
                      </div>

                      {/* Compact 3x3 Quick Access Grid */}
                      <QuickAccessGrid lang={lang} onSelect={handleQuickAccess} />
                    </div>
                  )}

                  {/* TAB 6: PLANETARY POSITIONS (ग्रह स्थिति) */}
                  {activeTab === 'planets' && (
                    <PlanetaryPositionsView
                      chart={chart}
                      details={details}
                      lang={lang}
                      formatDeg={formatDeg}
                    />
                  )}

                  {/* TAB 7: PHALADESH (फलादेश) */}
                  {activeTab === 'phaladesh' && (
                    <BphsPhaladesh
                      chart={chart}
                      dashaList={dashaList}
                      details={details}
                      lang={lang}
                    />
                  )}

                  {/* TAB 8: ALL PLANETARY DETAILS (ग्रह स्थिति सब) */}
                  {activeTab === 'planets_all' && (
                    <AllPlanetaryDetailsView
                      chart={chart}
                      lang={lang}
                      formatDeg={formatDeg}
                    />
                  )}

                  {/* TAB 9: CHALIT TABLE (चलित तालिका) */}
                  {activeTab === 'chalit_table' && (
                    <ChalitTableView
                      chart={chart}
                      lang={lang}
                      formatDeg={formatDeg}
                    />
                  )}

                  {/* TAB 10: BIRTH DETAILS, AVAKHADA, SPECIAL LAGNAS & NUMEROLOGY (जन्म विवरण) */}
                  {activeTab === 'birth_details' && (
                    <div className="space-y-4">
                      <BirthDetailsAvakhadaView
                        chart={chart}
                        details={details}
                        birthPanchang={birthPanchang}
                        specialLagnas={specialLagnas}
                        lang={lang}
                        dateStr={dateStr}
                        timeStr={timeStr}
                        formatDeg={formatDeg}
                        formatTime={formatTime}
                      />
                      <NumerologySection details={details} lang={lang} />
                    </div>
                  )}

                  {/* TAB 12: ASHTAKAVARGA (अष्टक वर्ग) */}
                  {activeTab === 'ashtakavarga' && (
                    <StrengthSection chart={chart} lang={lang} focusSection="ashtakavarga" />
                  )}

                  {/* TAB 13: KARAKAMSHA (कारकांश) */}
                  {activeTab === 'karakamsha' && (
                    <JaiminiSpecialChartView
                      mode="karakamsha"
                      chart={chart}
                      lang={lang}
                      chartStyle={chartStyle}
                    />
                  )}

                  {/* TAB 14: SWAMSHA (स्वांश) */}
                  {activeTab === 'swamsha' && (
                    <JaiminiSpecialChartView
                      mode="swamsha"
                      chart={chart}
                      lang={lang}
                      chartStyle={chartStyle}
                    />
                  )}

                  {/* TAB 16: SHADBALA (षड्बल) */}
                  {activeTab === 'shadbala' && (
                    <StrengthSection chart={chart} lang={lang} focusSection="shadbala" />
                  )}

                  {/* TAB 17: PRASTARA ASHTAKAVARGA (प्रस्तरअष्टकवर्ग) */}
                  {activeTab === 'prastara' && (
                    <PrastaraAshtakavargaView chart={chart} lang={lang} />
                  )}

                  {/* TAB 18: ASPECTS ON HOUSE MIDPOINTS (भावमध्य पर दृष्टि) */}
                  {activeTab === 'bhava_drishti' && (
                    <BhavaMadhyaAspectsView
                      chart={chart}
                      lang={lang}
                      formatDeg={formatDeg}
                    />
                  )}

                  {/* TAB 19: MAITRI CHAKRA (मैत्री चक्र) */}
                  {activeTab === 'maitri' && (
                    <MaitriChakraView chart={chart} lang={lang} />
                  )}

                  {/* TAB 20: DOWNLOAD PDF HUB (डाउनलोड पीडीएफ) */}
                  {activeTab === 'download_pdf' && (
                    <DownloadPdfTabView
                      details={details}
                      lang={lang}
                      isGeneratingPdf={isGeneratingPdf}
                      pdfProgress={pdfProgress}
                      onDownloadPdf={handleDownloadPdf}
                    />
                  )}

                  {/* TAB 21: SPECIAL REPORTS GRID (रिपोर्ट्स) */}
                  {activeTab === 'reports' && (
                    <SpecialReportsSection
                      chart={chart}
                      details={details}
                      dashaList={dashaList}
                      transits={transits}
                      lang={lang}
                      onDownloadCompletePdf={() => handleDownloadPdf('complete')}
                      onDownloadSummaryPdf={() => handleDownloadPdf('summary')}
                    />
                  )}

                  {/* TAB 22: ASK QUESTION / PRASHNA + KUNDLI AI */}
                  {activeTab === 'ask_question' && (
                    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2.5">
                        <div className="flex items-center gap-2">
                          <MessageCircleQuestion className="w-4 h-4 text-[#8B1E1E]" />
                          <div>
                            <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                              {tr(
                                lang,
                                'प्रश्न पूछें — तात्कालिक केपी शासक ग्रह एवं कुंडली एआई',
                                'Ask Question — KP Ruling Planets & Kundli AI Advisor'
                              )}
                            </h3>
                            <p className="text-[11px] text-[#5C4B3B]">
                              {tr(
                                lang,
                                'वर्तमान प्रश्न लग्न, शासक ग्रह व आपकी जन्म कुंडली पर आधारित सटीक उत्तर',
                                'Interactive answers grounded in your Kundli and current Prashna Ruling Planets'
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* KP Ruling Planets for Prashna Horary */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                        {[
                          {
                            roleHi: 'दिन स्वामी',
                            roleEn: 'Day Lord',
                            planet: kpSummary.rulingPlanets.dayLord,
                          },
                          {
                            roleHi: 'चंद्र राशीश',
                            roleEn: 'Moon Sign Lord',
                            planet: kpSummary.rulingPlanets.moonSignLord,
                          },
                          {
                            roleHi: 'चंद्र नक्षत्रेश',
                            roleEn: 'Moon Star Lord',
                            planet: kpSummary.rulingPlanets.moonStarLord,
                          },
                          {
                            roleHi: 'लग्न राशीश',
                            roleEn: 'Lagna Sign Lord',
                            planet: kpSummary.rulingPlanets.lagnaSignLord,
                          },
                          {
                            roleHi: 'लग्न उपस्वामी',
                            roleEn: 'Lagna Sub-Lord',
                            planet: kpSummary.rulingPlanets.lagnaSubLord,
                          },
                        ].map((rp, idx) => (
                          <div
                            key={idx}
                            className="bg-[#FAF6EE] border border-[#E5D8BF] rounded-xl p-2"
                          >
                            <span className="text-[10px] text-[#6B5B4E] block">
                              {tr(lang, rp.roleHi, rp.roleEn)}
                            </span>
                            <strong className="text-[#8B1E1E]">{S.planet(rp.planet, lang)}</strong>
                          </div>
                        ))}
                      </div>

                      <div className="h-[460px] sm:h-[500px] border border-[#D4AF37]/45 rounded-xl p-3 bg-white">
                        <KundliAiConversation
                          chart={chart}
                          details={details}
                          dashaList={dashaList}
                          transits={transits}
                          lang={lang}
                          messages={chatMessages}
                          onSendQuestion={handleSendAiQuestion}
                          isLoading={isChatLoading}
                          onRetryLast={handleRetryLastAiQuestion}
                          credits={aiCredits}
                          questionMode={aiQuestionMode}
                          onChangeMode={setAiQuestionMode}
                          onWatchAd={() => void handleWatchRewardedAd()}
                          onOpenRecharge={() => setShowCreditRechargeModal(true)}
                          isAdLoading={isAdLoading}
                          insufficientCreditsForMode={insufficientCreditsForMode}
                          onDismissInsufficientNotice={() => setInsufficientCreditsForMode(null)}
                        />
                      </div>
                    </div>
                  )}

                  {/* NEW PHASE 1 TABS */}
                  {activeTab === 'vivah_milan' && (
                    <VivahMilanSection
                      lang={lang}
                      currentDetails={details}
                      ayanamsaType={ayanamsaType}
                      nodeType={nodeType}
                      chartStyle={chartStyle}
                      savedRecords={visibleSavedRecords}
                    />
                  )}

                  {activeTab === 'daily_horoscope' && (
                    <DailyHoroscopeSection
                      chart={chart}
                      details={details}
                      dashaList={dashaList}
                      transits={transits}
                      place={selectedPlace}
                      lang={lang}
                    />
                  )}

                  {activeTab === 'muhurat_vrat' && (
                    <MuhuratVratSection
                      place={selectedPlace}
                      ayanamsaType={ayanamsaType}
                      lang={lang}
                    />
                  )}

                  {activeTab === 'prashna' && (
                    <PrashnaKundliSection
                      defaultPlace={selectedPlace}
                      ayanamsaType={ayanamsaType}
                      nodeType={nodeType}
                      chartStyle={chartStyle}
                      lang={lang}
                      formatDeg={formatDeg}
                    />
                  )}

                  {activeTab === 'tarabal_ratna' && (
                    <TarabalRatnaSection
                      chart={chart}
                      details={details}
                      dashaList={dashaList}
                      place={selectedPlace}
                      lang={lang}
                    />
                  )}

                  {/* PHASE 2: BIRTH TIME RECTIFICATION (BTR) */}
                  {activeTab === 'btr' && (
                    <BirthTimeRectificationSection
                      lang={lang}
                      currentDetails={details}
                      ayanamsaType={ayanamsaType}
                      nodeType={nodeType}
                      chartStyle={chartStyle}
                      onApplyRectifiedTime={(newTime) => {
                        setTimeStr(newTime);
                        setActiveTab('traditional');
                        triggerBrandTransition();
                      }}
                    />
                  )}

                  {/* TAB 23: HELP CENTRE (सहायता केंद्र) */}
                  {activeTab === 'help_centre' && (
                    <HelpCentre lang={lang} />
                  )}
                </>
              )}

              {/* TAB 15: GOCHAR / LIVE REAL-TIME TRANSIT */}
              {deepView === null && activeTab === 'gochar' && (
                <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-[#6E1414]">
                        {S.t('transit_now', lang)}
                      </h3>
                      <p className="text-xs text-[#5C4B3B] mt-0.5">
                        {tr(
                          lang,
                          `तात्कालिक गोचर (${new Date(transitTimestamp).toLocaleString()}) व चंद्र राशि से वेध-विचार`,
                          `Real-time Sidereal Gochar (${new Date(transitTimestamp).toLocaleString()}) with Vedha Check`
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTransitTimestamp(Date.now())}
                      className="inline-flex items-center gap-1.5 bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] px-3 py-1.5 rounded-xl text-xs font-bold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'ताज़ा करें', 'Refresh Live')}</span>
                    </button>
                  </div>

                  {/* Sade Sati / Dhaiya Dynamic Phase Banner */}
                  <div
                    className={`p-4 rounded-xl border-2 flex items-start gap-3 ${
                      transits.sadeSati
                        ? 'bg-rose-50 border-rose-300 text-rose-950'
                        : transits.dhaiya
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    }`}
                  >
                    <AlertCircle
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        transits.sadeSati
                          ? 'text-rose-600'
                          : transits.dhaiya
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}
                    />
                    <div className="text-xs sm:text-sm leading-relaxed">
                      <p className="font-bold">
                        {transits.sadeSatiPhase === 'rising'
                          ? S.t('sade_sati_rising', lang)
                          : transits.sadeSatiPhase === 'peak'
                          ? S.t('sade_sati_peak', lang)
                          : transits.sadeSatiPhase === 'setting'
                          ? S.t('sade_sati_setting', lang)
                          : transits.dhaiya
                          ? S.t('dhaiya_yes', lang)
                          : S.t('sade_sati_no', lang)}
                      </p>
                      <p className="text-xs opacity-90 mt-1">
                        {tr(lang, 'जन्म चंद्र राशि:', 'Natal Moon Sign:')}{' '}
                        <strong>{S.sign(chart.planets[Planet.moon].sign, lang)}</strong> |{' '}
                        {tr(lang, 'गोचर शनि राशि:', 'Transit Saturn:')}{' '}
                        <strong>{S.sign(transits.planets[Planet.saturn].sign, lang)}</strong> (
                        {tr(
                          lang,
                          `चंद्र से ${transits.saturnFromMoon}वां भाव`,
                          `H${transits.saturnFromMoon} from Moon`
                        )}
                        )
                      </p>
                    </div>
                  </div>

                  {/* Live Transit Table (compact & scrollable cleanly) */}
                  <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/50">
                    <table className="w-full text-left text-xs border-collapse min-w-[660px]">
                      <thead>
                        <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                          <th className="p-2.5 whitespace-nowrap">{S.t('planet', lang)}</th>
                          <th className="p-2.5 whitespace-nowrap">{S.t('sign', lang)}</th>
                          <th className="p-2.5 whitespace-nowrap">{S.t('degree', lang)}</th>
                          <th className="p-2.5 whitespace-nowrap">{S.t('nakshatra', lang)}</th>
                          <th className="p-2.5 text-center whitespace-nowrap">
                            {S.t('from_lagna', lang)}
                          </th>
                          <th className="p-2.5 text-center whitespace-nowrap">
                            {S.t('from_moon', lang)}
                          </th>
                          <th className="p-2.5 whitespace-nowrap">
                            {tr(lang, 'गोचर फल / वेध', 'Gochar / Vedha')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D4AF37]/20">
                        {transits.details.map((td) => {
                          const trPos = td.pos;
                          return (
                            <tr key={td.planet} className="hover:bg-[#FAF6EE]/60 text-gray-800">
                              <td className="p-2.5 font-bold text-[#8B1E1E] whitespace-nowrap">
                                {S.planet(td.planet, lang)}{' '}
                                {trPos.retro && (
                                  <span className="text-[10px] bg-red-100 text-red-700 px-1 rounded font-mono">
                                    {tr(lang, 'वक्री', 'R')}
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 font-medium whitespace-nowrap">
                                {S.sign(trPos.sign, lang)}
                              </td>
                              <td className="p-2.5 font-mono whitespace-nowrap">
                                {formatDeg(trPos.degInSign)}
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                {S.nakshatra(trPos.nakshatra, lang)} ({trPos.pada})
                              </td>
                              <td className="p-2.5 text-center font-bold text-[#6E1414]">
                                {td.fromLagna}
                              </td>
                              <td className="p-2.5 text-center font-bold text-[#8B1E1E]">
                                {td.fromMoon}
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                {td.isFavorable ? (
                                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                                    {tr(lang, 'शुभ गोचर', 'Favorable')}
                                  </span>
                                ) : td.vedhaFrom ? (
                                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[11px]">
                                    {tr(
                                      lang,
                                      `वेध बाधित (भाव ${td.vedhaFrom})`,
                                      `Vedha (H${td.vedhaFrom})`
                                    )}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[11px]">
                                    {tr(lang, 'मध्यम / सावधानी', 'Neutral / Caution')}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 11: DAILY VEDIC PANCHANG */}
              {deepView === null && activeTab === 'panchang' && (
                <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/40 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-[#6E1414]">
                        {S.t('panchang_tab', lang)} — {(selectedPlace as any)[lang] ?? selectedPlace.en}
                      </h3>
                      <p className="text-xs text-[#5C4B3B]">
                        {vedicMonthName(panchang.vedicMonthIndex, lang)} •{' '}
                        {tr(lang, 'विक्रम संवत्', 'Vikram Samvat')} {panchang.vikramSamvat} |{' '}
                        {tr(lang, 'शक संवत्', 'Shaka')} {panchang.shakaSamvat}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#D4AF37]" />
                      <input
                        type="date"
                        value={panchangDateStr}
                        onChange={(e) => setPanchangDateStr(e.target.value)}
                        className="bg-[#FAF6EE] border border-[#D4AF37] rounded-lg px-2.5 py-1 text-xs font-semibold text-[#6E1414] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setPanchangDateStr(getPlaceWallDateStr(selectedPlace))}
                        className="px-2.5 py-1 rounded-lg bg-[#FAF6EE] hover:bg-[#F3E9D2] border border-[#D4AF37] text-xs font-bold text-[#6E1414] transition-colors"
                      >
                        {trKey(lang, 'today')}
                      </button>
                    </div>
                  </div>

                  {/* #13 Live Active Choghadiya & Hora Status Banner when viewing Today */}
                  {activePanchangSlots.isToday && (activePanchangSlots.activeChoghadiya || activePanchangSlots.activeHora) && (
                    <div className="bg-gradient-to-r from-[#8B1E1E] via-[#6E1414] to-[#8B1E1E] text-white rounded-xl border border-[#D4AF37] px-3.5 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AF37] text-[#2D1408] text-[10px] font-extrabold uppercase tracking-wide">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 animate-ping" />
                          <span>{trKey(lang, 'active_now')}</span>
                        </span>
                        <span className="font-mono font-bold text-[#F5D076]">
                          {activePanchangSlots.placeLocalTimeStr}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {activePanchangSlots.activeChoghadiya && (() => {
                          const cInfo = S.choghadiya(activePanchangSlots.activeChoghadiya.key, lang);
                          return (
                            <span className="inline-flex items-center gap-1.5 bg-black/25 border border-[#D4AF37]/50 rounded-lg px-2.5 py-1">
                              <span className="text-[#F5D076] font-semibold">{S.t('choghadiya', lang)}:</span>
                              <strong className={cInfo.good ? 'text-emerald-300' : 'text-rose-200'}>
                                {cInfo.name}
                              </strong>
                              <span className="font-mono text-[10.5px] opacity-90">
                                ({formatTime(activePanchangSlots.activeChoghadiya.start)}–{formatTime(activePanchangSlots.activeChoghadiya.end)})
                              </span>
                            </span>
                          );
                        })()}
                        {activePanchangSlots.activeHora && (() => {
                          const hPlanet = Object.values(Planet)[activePanchangSlots.activeHora.key];
                          return (
                            <span className="inline-flex items-center gap-1.5 bg-black/25 border border-[#D4AF37]/50 rounded-lg px-2.5 py-1">
                              <span className="text-[#F5D076] font-semibold">{S.t('hora', lang)}:</span>
                              <strong>{S.planet(hPlanet, lang)}</strong>
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* Core 5 Panchang Elements */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                      <span className="text-xs text-[#8B1E1E] font-bold block mb-1">
                        {S.t('tithi', lang)}
                      </span>
                      <span className="text-sm font-bold text-[#6E1414] block">
                        {S.tithi(panchang.tithi, lang)}
                      </span>
                      <span className="text-[10px] text-[#5C4B3B]">
                        {tr(
                          lang,
                          `शेष: ${panchang.tithiPercentLeft.toFixed(1)}%`,
                          `Remaining: ${panchang.tithiPercentLeft.toFixed(1)}%`
                        )}
                      </span>
                    </div>

                    <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                      <span className="text-xs text-[#8B1E1E] font-bold block mb-1">
                        {S.t('vara', lang)}
                      </span>
                      <span className="text-sm font-bold text-[#6E1414] block">
                        {S.vara(panchang.vara, lang)}
                      </span>
                    </div>

                    <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                      <span className="text-xs text-[#8B1E1E] font-bold block mb-1">
                        {S.t('nakshatra', lang)}
                      </span>
                      <span className="text-sm font-bold text-[#6E1414] block">
                        {S.nakshatra(panchang.nakshatra, lang)} (
                        {tr(lang, `चरण ${panchang.nakshatraPada}`, `P${panchang.nakshatraPada}`)})
                      </span>
                    </div>

                    <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                      <span className="text-xs text-[#8B1E1E] font-bold block mb-1">
                        {S.t('yoga', lang)}
                      </span>
                      <span className="text-sm font-bold text-[#6E1414] block">
                        {S.yoga(panchang.yoga, lang)}
                      </span>
                    </div>

                    <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                      <span className="text-xs text-[#8B1E1E] font-bold block mb-1">
                        {S.t('karana', lang)}
                      </span>
                      <span className="text-sm font-bold text-[#6E1414] block">
                        {S.karana(panchang.karana, lang)}
                      </span>
                    </div>

                    <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                      <span className="text-xs text-[#8B1E1E] font-bold block mb-1">
                        {S.t('moon_sign', lang)}
                      </span>
                      <span className="text-sm font-bold text-[#6E1414] block">
                        {S.sign(panchang.moonSign, lang)}
                      </span>
                    </div>
                  </div>

                  {/* Sun & Muhurat Times */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                    <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                      <span className="text-amber-800 font-semibold block">
                        {S.t('sunrise', lang)}
                      </span>
                      <span className="text-sm font-bold text-amber-950 font-mono">
                        {formatTime(panchang.sunrise)}
                      </span>
                    </div>
                    <div className="bg-orange-50 p-2.5 rounded-lg border border-orange-200">
                      <span className="text-orange-800 font-semibold block">
                        {S.t('sunset', lang)}
                      </span>
                      <span className="text-sm font-bold text-orange-950 font-mono">
                        {formatTime(panchang.sunset)}
                      </span>
                    </div>
                    <div className="bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                      <span className="text-rose-800 font-semibold block">
                        {S.t('rahu_kaal', lang)}
                      </span>
                      <span className="text-xs font-bold text-rose-950 font-mono">
                        {formatTime(panchang.rahuStart)} – {formatTime(panchang.rahuEnd)}
                      </span>
                    </div>
                    <div className="bg-rose-50/70 p-2.5 rounded-lg border border-rose-200">
                      <span className="text-rose-800 font-semibold block">
                        {tr(lang, 'यमगंड / गुलिक', 'Yama / Gulika')}
                      </span>
                      <span className="text-[11px] font-bold text-rose-950 font-mono">
                        {formatTime(panchang.yamagandaStart)} / {formatTime(panchang.gulikaStart)}
                      </span>
                    </div>
                    <div className="bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                      <span className="text-emerald-800 font-semibold block">
                        {S.t('abhijit', lang)}
                      </span>
                      <span className="text-xs font-bold text-emerald-950 font-mono">
                        {formatTime(panchang.abhijitStart)} – {formatTime(panchang.abhijitEnd)}
                      </span>
                    </div>
                  </div>

                  {/* Choghadiya Table with Auto-Highlight for Active Slot */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-[#D4AF37]" />
                      <span>{S.t('choghadiya', lang)}</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {[false, true].map((isNight) => (
                        <div
                          key={String(isNight)}
                          className="border border-[#D4AF37]/40 rounded-xl overflow-hidden bg-white"
                        >
                          <div className="bg-[#F3E9D2] p-2 font-bold text-center border-b border-[#D4AF37]/30 text-[#6E1414]">
                            {isNight
                              ? tr(lang, 'रात्रि का चौघड़िया', 'Night Choghadiya')
                              : tr(lang, 'दिन का चौघड़िया', 'Day Choghadiya')}
                          </div>
                          <div className="divide-y divide-gray-100">
                            {panchang.choghadiya
                              .map((slot, globalIdx) => ({ slot, globalIdx }))
                              .filter(({ slot }) => slot.night === isNight)
                              .map(({ slot, globalIdx }) => {
                                const info = S.choghadiya(slot.key, lang);
                                const isActiveSlot =
                                  activePanchangSlots.isToday &&
                                  globalIdx === activePanchangSlots.activeChoghadiyaIndex;
                                return (
                                  <div
                                    key={globalIdx}
                                    aria-current={isActiveSlot ? 'time' : undefined}
                                    className={`p-2 flex items-center justify-between gap-2 transition-all ${
                                      isActiveSlot
                                        ? 'ring-2 ring-inset ring-[#8B1E1E] bg-amber-100 shadow-xs'
                                        : info.good
                                        ? 'bg-emerald-50/40'
                                        : 'bg-rose-50/30'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span
                                        className={`font-semibold ${
                                          info.good ? 'text-emerald-800' : 'text-rose-800'
                                        }`}
                                      >
                                        {info.name}
                                      </span>
                                      {isActiveSlot && (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#8B1E1E] text-[#F5D076] text-[9.5px] font-bold whitespace-nowrap">
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                          <span>{trKey(lang, 'active_now')}</span>
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-mono text-gray-600 shrink-0">
                                      {formatTime(slot.start)} – {formatTime(slot.end)}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 24 Hora with Auto-Highlight for Active Slot */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#D4AF37]" />
                      <span>{S.t('hora', lang)}</span>
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
                      {panchang.hora.map((slot, idx) => {
                        const planetEnum = Object.values(Planet)[slot.key];
                        const isActiveHora =
                          activePanchangSlots.isToday &&
                          idx === activePanchangSlots.activeHoraIndex;
                        return (
                          <div
                            key={idx}
                            aria-current={isActiveHora ? 'time' : undefined}
                            className={`p-2 rounded-lg text-center transition-all ${
                              isActiveHora
                                ? 'bg-amber-100 border-2 border-[#8B1E1E] ring-2 ring-[#D4AF37]/60 shadow-sm'
                                : 'bg-[#FAF6EE] border border-[#D4AF37]/40'
                            }`}
                          >
                            <span className="text-[10px] text-gray-500 block font-mono">
                              {formatTime(slot.start)}
                            </span>
                            <span className="font-bold text-[#8B1E1E] block">
                              {S.planet(planetEnum, lang)}
                            </span>
                            <span className="text-[9px] text-gray-500 block">
                              {slot.night ? tr(lang, 'रात्रि', 'Night') : tr(lang, 'दिन', 'Day')}
                            </span>
                            {isActiveHora && (
                              <span className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#8B1E1E] text-[#F5D076] text-[9px] font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                <span>{trKey(lang, 'active_now')}</span>
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              </div>
            </div>

            {/* Subtle Logo Fade-to-Dark + Writing Text Transition Overlay */}
            <BrandTransitionOverlay triggerKey={brandTransitionKey} theme={theme} />

            {/* STICKY BOTTOM KUNDLI AI CHAT INPUT BAR & DRAWER */}
            <KundliAiStickyBar
              chart={chart}
              details={details}
              dashaList={dashaList}
              transits={transits}
              lang={lang}
              messages={chatMessages}
              onSendQuestion={handleSendAiQuestion}
              isLoading={isChatLoading}
              onRetryLast={handleRetryLastAiQuestion}
              isDrawerOpen={isAiDrawerOpen}
              onSetDrawerOpen={setIsAiDrawerOpen}
              credits={aiCredits}
              questionMode={aiQuestionMode}
              onChangeMode={setAiQuestionMode}
              onWatchAd={() => void handleWatchRewardedAd()}
              onOpenRecharge={() => setShowCreditRechargeModal(true)}
              isAdLoading={isAdLoading}
              insufficientCreditsForMode={insufficientCreditsForMode}
              onDismissInsufficientNotice={() => setInsufficientCreditsForMode(null)}
            />
          </>
        )}
      </main>

      {/* Footer */}
      <footer
        className={`no-print relative shrink-0 border-t border-[#D4AF37]/35 text-center text-[#6B5B4E] ${
          !hasGenerated
            ? 'safe-pb mt-0 py-1 px-2 text-[10px] sm:text-[11px] leading-tight'
            : 'mt-4 pt-4 chat-bar-clearance text-[12px] leading-relaxed'
        }`}
      >
        <div className={`max-w-3xl mx-auto safe-px sm:px-4 ${!hasGenerated ? 'space-y-1' : 'space-y-1.5'}`}>
          <div className="flex flex-wrap items-center justify-center gap-2 pb-0.5">
            {(() => {
              const resolvedShare = resolveDynamicShareUrl(undefined, isPublishedLive);
              const needsPublishWarning =
                typeof window !== 'undefined' &&
                window.location.hostname.startsWith('ais-dev-') &&
                !isPublishedLive &&
                !resolvedShare.isCustom;
              const buildWaHref = (targetUrl: string) =>
                `https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `🙏 *${S.t('app_title', lang)}* — ${S.t('app_subtitle', lang)}\n\n📲 ${tr(
                    lang,
                    'ऐप खोलने व होम स्क्रीन पर जोड़ने का लिंक:',
                    'Open Web App & Add to Home Screen:'
                  )}\n${targetUrl}`
                )}`;

              return (
                <>
                  <button
                    type="button"
                    disabled={offlineShareBusy}
                    onClick={() => void handleDirectOfflineShare(false)}
                    className="inline-flex items-center gap-1.5 h-6 sm:h-7 px-3 rounded-lg bg-[#6E1414] hover:bg-[#520E0E] disabled:opacity-60 text-[#FFF8EE] text-[10.5px] font-bold shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                  >
                    {offlineShareBusy ? (
                      <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                    ) : (
                      <FileText className="w-3 h-3 text-[#F5D076] shrink-0" />
                    )}
                    <span>{tr(lang, '1. ऑफ़लाइन ऐप भेजें (₹0)', '1. Send Offline App (₹0)')}</span>
                  </button>

                  {needsPublishWarning ? (
                    <button
                      type="button"
                      onClick={() => {
                        logShareDiagnostics('whatsapp_click');
                        setShowPublishShareModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 h-6 sm:h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                    >
                      <Share2 className="w-3 h-3 text-white shrink-0" />
                      <span>{tr(lang, '2. मुफ़्त वेब लिंक भेजें (₹0)', '2. Send Free Web Link (₹0)')}</span>
                    </button>
                  ) : (
                    <a
                      href={buildWaHref(resolvedShare.shareUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => logShareDiagnostics('whatsapp_click')}
                      className="inline-flex items-center gap-1.5 h-6 sm:h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold shadow-2xs transition-all whitespace-nowrap"
                    >
                      <Share2 className="w-3 h-3 text-white shrink-0" />
                      <span>{tr(lang, '2. वेब लिंक WhatsApp भेजें', '2. Share Web Link WhatsApp')}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={zipExportBusy}
                    onClick={() => void handleDownloadCompleteSourceZip(false)}
                    className="inline-flex items-center gap-1.5 h-6 sm:h-7 px-3 rounded-lg bg-[#FFFDF9] hover:bg-[#F3E9D2] disabled:opacity-60 dark:bg-[#2B201C] text-[#6E1414] dark:text-[#F5D076] border border-[#D4AF37] text-[10.5px] font-bold shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                  >
                    {zipExportBusy ? (
                      <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                    ) : (
                      <FolderOpen className="w-3 h-3 text-[#8B1E1E] dark:text-[#F5D076] shrink-0" />
                    )}
                    <span>{tr(lang, '3. पूरा प्रोजेक्ट ZIP डाउनलोड', '3. Download Full Project ZIP')}</span>
                  </button>
                </>
              );
            })()}
          </div>

          <p>{S.t('disclaimer', lang)}</p>
          {hasGenerated && (
            <p className="text-[11px] text-[#8C7A6B]">
              {S.t('app_title', lang)} •{' '}
              {getAyanamsaLabel(ayanamsaType, lang, false)} ·{' '}
              {nodeType === 'true'
                ? tr(lang, 'स्पष्ट राहु-केतु', 'True Rahu-Ketu')
                : tr(lang, 'मध्यम राहु-केतु', 'Mean Rahu-Ketu')}
            </p>
          )}
        </div>
      </footer>

      {/* APP MODALS (Rendered outside <main> & <footer> at z-[120] so footer/sticky bars never overlap modals) */}
      {hasGenerated && (
        <PdfPreviewModal
          result={pdfResult}
          lang={lang}
          onClose={() => setPdfResult(null)}
        />
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        lang={lang}
        user={currentUser}
        savedCount={visibleSavedRecords.length}
        syncStatus={syncStatus}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        onSyncNow={handleManualSyncNow}
        onOpenSavedKundlis={() => setIsSavedModalOpen(true)}
      />

      <SavedKundlisModal
        isOpen={isSavedModalOpen}
        onClose={() => setIsSavedModalOpen(false)}
        lang={lang}
        user={currentUser}
        records={visibleSavedRecords}
        syncStatus={syncStatus}
        onOpenRecord={handleOpenSavedRecord}
        onEditRecord={handleEditSavedRecord}
        onDeleteRecord={handleDeleteSavedRecord}
        onSyncNow={handleManualSyncNow}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onImportBackup={handleImportBackupRecords}
      />

      <HelpCentreModal
        isOpen={isHelpCentreOpen}
        onClose={() => setIsHelpCentreOpen(false)}
        lang={lang}
      />

      <RewardedAdModal
        isOpen={showWebAdPreview}
        lang={lang}
        onComplete={handleWebAdPreviewComplete}
        onClose={() => setShowWebAdPreview(false)}
      />

      {showCreditRechargeModal && (
        <div
          className="no-print fixed inset-0 z-[135] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 safe-modal-inset"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowCreditRechargeModal(false)}
        >
          <div
            className="w-full max-w-sm bg-[#FFFDF9] dark:bg-[#241B18] border-2 border-[#D4AF37] rounded-2xl p-4 shadow-2xl text-[#2D241E] dark:text-[#F5EFE6] space-y-3 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <Coins className="w-4 h-4 text-[#B8860B] shrink-0" />
                <h3 className="text-sm font-bold text-[#6E1414] dark:text-[#F5D076] truncate">
                  {tr(lang, 'AI क्रेडिट व रिचार्ज जानकारी', 'AI Credits & Recharge Info')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreditRechargeModal(false)}
                className="w-7 h-7 rounded-full hover:bg-[#FAF6EE] dark:hover:bg-[#362823] text-[#6E1414] dark:text-[#F5D076] flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-[#FFF8EB] dark:bg-[#2E2212] border border-[#D4AF37]/60 rounded-xl p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-bold text-[#6E1414] dark:text-[#F5D076]">
                <span>{tr(lang, 'वर्तमान शेष क्रेडिट:', 'Current Available Credits:')}</span>
                <span className="text-sm">{aiCredits}</span>
              </div>
              <p className="text-[11px] text-[#4A2511] dark:text-[#FDE68A] leading-relaxed">
                {tr(
                  lang,
                  'रोज़ाना केवल 2 क्रेडिट (2 सामान्य प्रश्न या 1 विस्तृत विश्लेषण) मुफ़्त मिलते हैं। अतिरिक्त प्रश्नों के लिए नीचे दिए गए दो विकल्प उपलब्ध हैं:',
                  'Only 2 free credits (2 Quick Questions or 1 Detailed Analysis) are included daily. For more questions, choose one of the options below:'
                )}
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={isAdLoading}
                onClick={() => {
                  setShowCreditRechargeModal(false);
                  void handleWatchRewardedAd();
                }}
                className="w-full min-h-[40px] rounded-xl bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
              >
                <PlayCircle className="w-4 h-4 text-[#F5D076]" />
                <span>{tr(lang, '1) वीडियो विज्ञापन देखें (+1 मुफ़्त क्रेडिट)', '1) Watch Video Ad (+1 Free Credit)')}</span>
              </button>

              <a
                href={`https://wa.me/917275547797?text=${encodeURIComponent(
                  tr(
                    lang,
                    `नमस्ते आचार्य जी, मुझे श्री सम्पूर्ण एस्ट्रोलॉजी ऐप के AI चैट के लिए क्रेडिट रिचार्ज करवाना है (${details.name})।`,
                    `Namaste Acharya Ji, I would like to recharge AI Chat credits in Shri Sampurna Astrology (${details.name}).`
                  )
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs"
              >
                <CreditCard className="w-4 h-4 text-white" />
                <span>{tr(lang, '2) पैसे जमा / क्रेडिट रिचार्ज (WhatsApp)', '2) Recharge Credits via WhatsApp Support')}</span>
              </a>

              <a
                href="tel:+917275547797"
                className="w-full min-h-[38px] rounded-xl bg-[#FAF6EE] hover:bg-[#F3E9D2] dark:bg-[#32241F] text-[#6E1414] dark:text-[#F5D076] border border-[#D4AF37] font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{tr(lang, 'आचार्य सहायता कॉल: +91 7275547797', 'Call Support: +91 7275547797')}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* PRINT & OFF-SCREEN PDF CONTAINERS KEPT OUTSIDE .ssa-app-shell SO PDF ALWAYS RENDERS IN CRISP LIGHT/CREAM THEME */}
    {hasGenerated && (
      <>
        <PrintDossier
          mode={pdfMode}
          chart={chart}
          details={details}
          dashaList={dashaList}
          transits={transits}
          lang={lang}
          chartStyle={chartStyle}
          dateStr={dateStr}
          timeStr={timeStr}
          formatDeg={formatDeg}
          formatDate={formatDate}
          formatTime={formatTime}
        />

        <div
          ref={pdfContainerRef}
          aria-hidden="true"
          className="no-print"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            width: '794px',
            pointerEvents: 'none',
            opacity: 1,
            zIndex: -1,
            backgroundColor: '#FFFFFF',
            color: '#2D241E',
          }}
        >
          {isGeneratingPdf === 'summary' && (
            <PdfExportDocument
              mode="summary"
              chart={chart}
              details={details}
              dashaList={dashaList}
              transits={transits}
              lang={lang}
              chartStyle={chartStyle}
              dateStr={dateStr}
              timeStr={timeStr}
              formatDeg={formatDeg}
              formatDate={formatDate}
              formatTime={formatTime}
            />
          )}
        </div>
      </>
    )}
      {showPublishShareModal && (
        <div
          className="no-print fixed inset-0 z-[130] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 safe-modal-inset"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowPublishShareModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#FFFDF9] dark:bg-[#241B18] border-2 border-[#D4AF37] rounded-2xl p-4 shadow-2xl text-[#2D241E] dark:text-[#F5EFE6] space-y-3 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2">
              <h3 className="text-sm font-bold text-[#6E1414] dark:text-[#F5D076]">
                {tr(lang, 'बिना बिलिंग (₹0) शेयर करने के 2 सीधे विकल्प', '2 Free Ways to Share (₹0 / No Billing)')}
              </h3>
              <button
                type="button"
                onClick={() => setShowPublishShareModal(false)}
                className="w-7 h-7 rounded-full hover:bg-[#FAF6EE] dark:hover:bg-[#362823] text-[#6E1414] dark:text-[#F5D076] flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Option 1: Direct Offline App Share / Download */}
            <div className="rounded-xl border border-[#D4AF37]/60 bg-[#FAF6EE]/80 dark:bg-[#1E1613] p-3 space-y-2">
              <div className="text-xs font-bold text-[#6E1414] dark:text-[#F5D076]">
                {tr(lang, 'विकल्प 1: सीधा ऑफ़लाइन ऐप भेजें (₹0)', 'Option 1: Send Offline App Directly (₹0)')}
              </div>
              <p className="text-[11px] text-[#594A42] dark:text-[#D5C9B8] leading-snug">
                {tr(
                  lang,
                  'बिना किसी वेबसाइट या ₹3000 के पूरा ऐप एक HTML फ़ाइल के रूप में भेजें (iPhone में Save to Files कर Safari/Chrome में खोलें):',
                  'Send the entire app as one standalone HTML file with zero billing (on iPhone, Save to Files & open in Safari/Chrome):'
                )}
              </p>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled={offlineShareBusy}
                  onClick={() => void handleDirectOfflineShare(true)}
                  className="w-full min-h-[38px] rounded-xl bg-[#6E1414] hover:bg-[#520E0E] disabled:opacity-60 text-[#FFF8EE] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {offlineShareBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-[#F5D076]" />
                  )}
                  <span>
                    {offlineShareReady
                      ? tr(lang, 'सीधे WhatsApp / Share से भेजें (तैयार ✓)', 'Send Directly via WhatsApp / Share (Ready ✓)')
                      : tr(lang, 'सीधे WhatsApp / Share से भेजें (₹0)', 'Send Directly via WhatsApp / Share (₹0)')}
                  </span>
                </button>
                <a
                  href="/shri_sampurna_astrology_offline.html"
                  download="Shri_Sampurna_Astrology_Offline.html"
                  className="w-full min-h-[34px] rounded-xl bg-white dark:bg-[#2B201C] border border-[#D4AF37]/65 text-[#6E1414] dark:text-[#F5D076] font-semibold text-[11px] inline-flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'फ़ाइल सीधे डाउनलोड करें (HTML)', 'Download HTML File Directly')}</span>
                </a>
              </div>
              {offlineShareStatus && (
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2.5 py-1.5">
                  {offlineShareStatus}
                </p>
              )}
            </div>

            {/* Option 2: Free Public Web Link + Direct WhatsApp Send */}
            <div className="rounded-xl border border-emerald-500/45 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-2">
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {tr(lang, 'विकल्प 2: ₹0 मुफ़्त वेब लिंक WhatsApp पर भेजें', 'Option 2: Share ₹0 Free Web Link on WhatsApp')}
              </div>
              <p className="text-[11px] text-[#594A42] dark:text-[#D5C9B8] leading-snug">
                {tr(
                  lang,
                  'ध्यान दें: aistudio.google.com लिंक शेयर न करें (उससे 403 आता है)। बिना ₹3000/कार्ड के Vercel या Netlify Drop (₹0) पर पब्लिश कर लिंक यहाँ पेस्ट करें और सीधे WhatsApp भेजें:',
                  'Never share aistudio.google.com (causes 403). Deploy free without any card on Vercel or Netlify Drop, paste your link below, and tap WhatsApp:'
                )}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <a
                  href="https://vercel.com/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[34px] px-2 rounded-xl bg-white dark:bg-[#2B201C] border border-[#D4AF37]/70 text-[#2D241E] dark:text-[#F5EFE6] font-bold text-[11px] inline-flex items-center justify-center text-center"
                >
                  {tr(lang, 'Vercel खोलें (₹0)', 'Open Vercel (₹0)')}
                </a>
                <a
                  href="https://app.netlify.com/drop"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[34px] px-2 rounded-xl bg-white dark:bg-[#2B201C] border border-[#D4AF37]/70 text-[#2D241E] dark:text-[#F5EFE6] font-bold text-[11px] inline-flex items-center justify-center text-center"
                >
                  {tr(lang, 'Netlify Drop (₹0)', 'Netlify Drop (₹0)')}
                </a>
              </div>
              <input
                type="url"
                value={customShareInput}
                onFocus={() => {
                  if (customShareInput) setCustomShareInput('');
                }}
                onChange={(e) => setCustomShareInput(e.target.value)}
                placeholder="https://...vercel.app/ या https://...netlify.app/"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#D4AF37] bg-white dark:bg-[#1B1412] text-[#2D241E] dark:text-[#F5EFE6] outline-none"
              />
              <div className="flex flex-col gap-1.5">
                {/^https?:\/\//i.test(customShareInput.trim()) ? (
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      `🙏 *${S.t('app_title', lang)}* — ${S.t('app_subtitle', lang)}\n\n📲 ${tr(
                        lang,
                        'ऐप खोलने व होम स्क्रीन पर जोड़ने का लिंक:',
                        'Open Web App & Add to Home Screen:'
                      )}\n${customShareInput.trim()}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      try {
                        safeSetItem('ssa_custom_share_url_v1', customShareInput.trim());
                      } catch {}
                      setShowPublishShareModal(false);
                    }}
                    className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{tr(lang, 'पब्लिक लिंक सीधे WhatsApp पर भेजें', 'Send Public Link on WhatsApp')}</span>
                  </a>
                ) : (
                  <div className="text-[10.5px] text-[#7A6A5D] dark:text-[#B9AA9A] px-1">
                    {tr(
                      lang,
                      'ऊपर पब्लिक लिंक पेस्ट करते ही “WhatsApp पर भेजें” बटन सक्रिय हो जाएगा।',
                      'Paste your public URL above to activate the direct WhatsApp send button.'
                    )}
                  </div>
                )}
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `🙏 *${S.t('app_title', lang)}* — ${S.t('app_subtitle', lang)}\n\n📲 ${tr(
                      lang,
                      'ऐप खोलने व होम स्क्रीन पर जोड़ने का लिंक:',
                      'Open Web App & Add to Home Screen:'
                    )}\n${resolveDynamicShareUrl(undefined, false).shareUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowPublishShareModal(false)}
                  className="w-full min-h-[34px] rounded-xl bg-[#FAF6EE] hover:bg-[#F3E9D2] dark:bg-[#32241F] text-[#6E1414] dark:text-[#F5D076] border border-[#D4AF37]/70 font-bold text-[11px] inline-flex items-center justify-center"
                >
                  {tr(lang, 'अपने दूसरे लॉगिन फ़ोन पर Dev टेस्ट लिंक भेजें', 'Send Dev Preview Link (Own Logged-in Phone)')}
                </a>
              </div>
            </div>

            {/* Option 3: Complete Source ZIP Pack for New AI Studio / GitHub Import */}
            <div className="rounded-xl border border-[#D4AF37]/70 bg-[#FFF8EE]/80 dark:bg-[#2B201C] p-3 space-y-2">
              <div className="text-xs font-bold text-[#6E1414] dark:text-[#F5D076]">
                {tr(
                  lang,
                  'विकल्प 3: पूरा प्रोजेक्ट ZIP पैक (दूसरे AI Studio / GitHub के लिए)',
                  'Option 3: Complete Project ZIP Pack (For New AI Studio / GitHub)'
                )}
              </div>
              <p className="text-[11px] text-[#594A42] dark:text-[#D5C9B8] leading-snug">
                {tr(
                  lang,
                  'सारा सोर्स कोड, सभी 9 भाषाएँ, PDF इंजन, लोगो/आइकन, Firebase नियम और Vercel/Netlify सेटिंग्स एक ही ZIP में डाउनलोड करें — सीधे किसी भी नए Gmail / AI Studio या GitHub में अपलोड करें:',
                  'Download the entire source code, assets, PDF engine, Firebase rules, and Vercel/Netlify configs in one complete ZIP ready for any new Google AI Studio account or GitHub:'
                )}
              </p>
              <button
                type="button"
                disabled={zipExportBusy}
                onClick={() => void handleDownloadCompleteSourceZip(true)}
                className="w-full min-h-[38px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {zipExportBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FolderOpen className="w-3.5 h-3.5" />
                )}
                <span>{tr(lang, 'पूरा प्रोजेक्ट ZIP डाउनलोड करें (Complete Pack)', 'Download Complete Source ZIP Pack')}</span>
              </button>
              {zipExportStatus && (
                <p className="text-[11px] font-medium text-[#6E1414] dark:text-[#F5D076] bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-lg px-2.5 py-1.5 leading-snug">
                  {zipExportStatus}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      <OfflineIndicator lang={lang} />
    </>
  );
}
