import React, { useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithCredential,
  signInWithPhoneNumber,
  signInWithPopup,
} from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  FolderOpen,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  getFirebaseAuthInstance,
  hasLiveFirestoreDb,
  hasLiveGoogleClient,
  hasRecaptchaSiteKey,
  isNativeOfflineApk,
} from '../config/authConfig';
import { Lang } from '../astro/strings';
import { tr, trKey } from '../astro/i18n_ui';
import { AppUser, SyncStatusInfo } from '../types/account';
import {
  linkDriveEmailToLocalAccount,
  loginEmailAccount,
  loginOrCreateMobileViaOtp,
  normalizeIndianMobile,
  registerEmailAccount,
  registerOrLoginMobilePassword,
  resetEmailPassword,
  saveActiveUser,
} from '../services/accountStorage';
import { requestUnifiedGoogleAuthAndDrive } from '../services/googleDriveSync';
import { formatSafeTimestamp } from '../utils/safeStorage';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Lang;
  user: AppUser | null;
  savedCount: number;
  syncStatus: SyncStatusInfo;
  onAuthSuccess: (user: AppUser) => Promise<void> | void;
  onLogout: () => Promise<void> | void;
  onSyncNow: () => Promise<void> | void;
  onOpenSavedKundlis: () => void;
}

type AuthTabMode = 'login' | 'signup';
type CredentialMethod = 'email' | 'mobile';
type MobileAuthMode = 'otp' | 'password';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  lang,
  user,
  savedCount,
  syncStatus,
  onAuthSuccess,
  onLogout,
  onSyncNow,
  onOpenSavedKundlis,
}) => {
  const [tabMode, setTabMode] = useState<AuthTabMode>('login');
  const [method, setMethod] = useState<CredentialMethod>('email');
  const [mobileAuthMode, setMobileAuthMode] = useState<MobileAuthMode>('otp');

  // Form fields
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [mobilePasswordInput, setMobilePasswordInput] = useState('');

  // Forgot password flow
  const [forgotMode, setForgotMode] = useState(false);
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetDoneMsg, setResetDoneMsg] = useState<string | null>(null);

  // Real Firebase Phone OTP state
  const [otpStep, setOtpStep] = useState<'input' | 'verify'>('input');
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [firebaseConfirmResult, setFirebaseConfirmResult] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // Optional local preview Google fallback when popup is blocked in iframe
  const [showPreviewGoogleForm, setShowPreviewGoogleForm] = useState(false);
  const [previewGoogleEmail, setPreviewGoogleEmail] = useState('user@gmail.com');
  const [previewGoogleName, setPreviewGoogleName] = useState('');

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setInfoMsg(null);
      setResetDoneMsg(null);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {}
        recaptchaRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const friendlyError = (err: unknown): string => {
    const code = String((err as { code?: unknown })?.code ?? '');
    const msg = err instanceof Error ? err.message : String(err ?? '');
    const combined = `${code} ${msg}`;

    if (combined.includes('ACCOUNT_ALREADY_EXISTS') || combined.includes('auth/email-already-in-use')) {
      return tr(lang, 'यह खाता पहले से पंजीकृत है। कृपया लॉगिन करें।', 'An account with these details already exists. Please login.');
    }
    if (combined.includes('ACCOUNT_NOT_FOUND') || combined.includes('auth/user-not-found')) {
      return tr(lang, 'यह खाता नहीं मिला। कृपया नया खाता बनाएं।', 'No account found with these credentials. Please create an account.');
    }
    if (
      combined.includes('INVALID_CREDENTIALS') ||
      combined.includes('auth/wrong-password') ||
      combined.includes('auth/invalid-credential')
    ) {
      return tr(lang, 'गलत पासवर्ड या विवरण।', 'Incorrect email/mobile or password.');
    }
    if (combined.includes('INVALID_MOBILE') || combined.includes('auth/invalid-phone-number')) {
      return tr(lang, 'कृपया 10 अंकों का मान्य मोबाइल नंबर (+91 या देश कोड सहित) दर्ज करें।', 'Please enter a valid 10-digit mobile number.');
    }
    if (combined.includes('auth/operation-not-allowed') || combined.includes('auth/billing-not-enabled')) {
      return tr(
        lang,
        'Firebase Console में Phone SMS OTP अभी सक्रिय नहीं है (Authentication -> Sign-in method -> Phone चालू करें या टेस्ट नंबर जोड़ें)। आप तुरंत Google या ईमेल से लॉगिन कर सकते हैं।',
        'Firebase Phone SMS OTP is not enabled on this project yet (enable Phone provider or add test numbers in Firebase Console). You can sign in immediately with Google or Email.'
      );
    }
    if (
      combined.includes('auth/captcha-check-failed') ||
      combined.includes('auth/unauthorized-domain')
    ) {
      return tr(
        lang,
        'यह डोमेन अभी Firebase Auth में अधिकृत नहीं है। कृपया ईमेल/मोबाइल लॉगिन का उपयोग करें या Firebase Console में डोमेन जोड़ें।',
        'Current domain is not authorized in Firebase Auth. Please use Email/Mobile login or authorize this domain in Firebase Console.'
      );
    }
    if (combined.includes('invalid_client')) {
      return tr(
        lang,
        'Google OAuth क्लाइंट कॉन्फ़िगरेशन में त्रुटि (invalid_client)। कृपया नीचे दिए गए विकल्प या ईमेल से लॉगिन करें।',
        'Google OAuth client configuration error (invalid_client). Please continue below or sign in with Email.'
      );
    }
    if (combined.includes('auth/too-many-requests')) {
      return tr(
        lang,
        'बहुत अधिक प्रयास किए गए। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
        'Too many requests. Please try again after a short wait.'
      );
    }
    if (combined.includes('auth/invalid-verification-code')) {
      return tr(
        lang,
        'गलत 6-अंकीय OTP कोड। कृपया SMS की जांच करें।',
        'Invalid 6-digit OTP code. Please verify from SMS.'
      );
    }
    if (combined.includes('auth/code-expired')) {
      return tr(
        lang,
        'OTP की समय-सीमा समाप्त हो गई है। कृपया नया OTP भेजें।',
        'OTP expired. Please request a new OTP.'
      );
    }
    if (combined.includes('SAME_ACCOUNT_MISMATCH')) {
      const parts = msg.split(':');
      return tr(
        lang,
        `सिंक के लिए कृपया उसी Google खाते (${parts[1] ?? ''}) से साइन इन करें।`,
        `Please sign in with the exact same Google account (${parts[1] ?? ''}) to sync.`
      );
    }
    if (combined.includes('OAUTH_CANCELLED') || combined.includes('auth/popup-closed-by-user')) {
      return tr(lang, 'Google साइन-इन रद्द कर दिया गया।', 'Google sign-in was cancelled.');
    }
    if (combined.includes('auth/weak-password')) {
      return tr(
        lang,
        'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
        'Password must be at least 6 characters long.'
      );
    }
    return msg || tr(lang, 'प्रमाणीकरण में त्रुटि हुई।', 'Authentication failed.');
  };

  // Google Sign-In via Firebase Auth popup first (syncs with Cloud Firestore without raw GIS invalid_client mismatch)
  const handleGoogleContinue = async (isLinkingDriveOnly = false) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);

    try {
      const auth = getFirebaseAuthInstance();
      let gUser: { sub: string; email: string; name: string; picture?: string } | null = null;
      let hasDriveToken = false;

      if (!isLinkingDriveOnly && auth) {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const result = await signInWithPopup(auth, provider);
        gUser = {
          sub: result.user.uid,
          email: result.user.email || '',
          name: result.user.displayName || result.user.email?.split('@')[0] || 'User',
          picture: result.user.photoURL || undefined,
        };
      } else if (hasLiveGoogleClient) {
        const res = await requestUnifiedGoogleAuthAndDrive({
          hintEmail: user?.driveConnectedEmail,
          expectedEmail:
            isLinkingDriveOnly && user?.driveConnectedEmail ? user.driveConnectedEmail : undefined,
        });
        gUser = res.user;
        hasDriveToken = Boolean(res.accessToken);

        if (auth && res.accessToken) {
          try {
            const fbCred = GoogleAuthProvider.credential(null, res.accessToken);
            const fbResult = await signInWithCredential(auth, fbCred);
            gUser.sub = fbResult.user.uid;
          } catch {
            // Keep gUser even if secondary credential link fails
          }
        }
      } else if (auth) {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        if (isLinkingDriveOnly) {
          provider.addScope('https://www.googleapis.com/auth/drive.file');
        }
        const result = await signInWithPopup(auth, provider);
        const cred = GoogleAuthProvider.credentialFromResult(result);
        hasDriveToken = Boolean(isLinkingDriveOnly && cred?.accessToken);
        gUser = {
          sub: result.user.uid,
          email: result.user.email || '',
          name: result.user.displayName || result.user.email?.split('@')[0] || 'User',
          picture: result.user.photoURL || undefined,
        };
      }

      if (!gUser || !gUser.email) {
        throw new Error('LIVE_GOOGLE_CLIENT_NOT_CONFIGURED');
      }

      if (isLinkingDriveOnly && user) {
        const updatedUser: AppUser = {
          ...user,
          uid: gUser.sub || user.uid,
          driveConnectedEmail: gUser.email,
          picture: user.picture || gUser.picture,
          isLocalPreview: false,
        };
        linkDriveEmailToLocalAccount(user.accountId, gUser.email);
        saveActiveUser(updatedUser);
        await onAuthSuccess(updatedUser);
        setInfoMsg(
          tr(
            lang,
            `Google Drive (${gUser.email}) और क्लाउड सिंक सफलतापूर्वक जुड़ गया!`,
            `Google Drive (${gUser.email}) & Cloud Sync connected successfully!`
          )
        );
      } else {
        const accountId = `google:${gUser.email.toLowerCase()}`;
        const signedInUser: AppUser = {
          accountId,
          uid: gUser.sub,
          name: gUser.name,
          email: gUser.email,
          picture: gUser.picture,
          provider: 'google',
          driveConnectedEmail: hasDriveToken ? gUser.email : undefined,
          isLocalPreview: false,
          createdAt: new Date().toISOString(),
        };
        saveActiveUser(signedInUser);
        await onAuthSuccess(signedInUser);
        onClose();
      }
    } catch (err) {
      const code = String((err as { code?: unknown })?.code ?? '');
      const rawMsg = err instanceof Error ? err.message : '';
      const combined = `${code} ${rawMsg}`;
      if (
        combined.includes('LIVE_GOOGLE_CLIENT_NOT_CONFIGURED') ||
        combined.includes('GIS_UNAVAILABLE') ||
        combined.includes('OAUTH_POPUP_BLOCKED') ||
        combined.includes('popup_failed_to_open') ||
        combined.includes('auth/popup-blocked') ||
        combined.includes('invalid_client') ||
        combined.includes('auth/unauthorized-domain') ||
        combined.includes('auth/operation-not-allowed')
      ) {
        setShowPreviewGoogleForm(true);
        setErrorMsg(
          combined.includes('popup-blocked') || combined.includes('OAUTH_POPUP_BLOCKED')
            ? tr(
                lang,
                'ब्राउज़र में Google पॉपअप अवरुद्ध है (iPhone में Settings → Safari → Block Pop-ups बंद करें) या नीचे लोकल/ईमेल मोड से जारी रखें।',
                'Google popup is blocked in this browser (on iPhone check Settings → Safari → Block Pop-ups) or continue below in Local Mode.'
              )
            : tr(
                lang,
                'Google साइन-इन पॉपअप उपलब्ध नहीं हो सका। आप नीचे लोकल खाते या ईमेल/पासवर्ड से जारी रख सकते हैं।',
                'Google sign-in popup could not complete here. You can continue below in Local Mode or with Email & Password.'
              )
        );
      } else {
        setErrorMsg(friendlyError(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLocalPreviewGoogleSubmit = async (e: React.FormEvent, isLinkingDriveOnly = false) => {
    e.preventDefault();
    const cleanEmail = previewGoogleEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg(tr(lang, 'कृपया मान्य ईमेल पता लिखें।', 'Please enter a valid Google email.'));
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const derivedName =
        previewGoogleName.trim() ||
        cleanEmail
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

      if (isLinkingDriveOnly && user) {
        const updatedUser: AppUser = {
          ...user,
          driveConnectedEmail: cleanEmail,
          isLocalPreview: true,
        };
        linkDriveEmailToLocalAccount(user.accountId, cleanEmail);
        saveActiveUser(updatedUser);
        await onAuthSuccess(updatedUser);
        setShowPreviewGoogleForm(false);
      } else {
        const signedInUser: AppUser = {
          accountId: `google:${cleanEmail}`,
          uid: `preview_${cleanEmail}`,
          name: derivedName,
          email: cleanEmail,
          provider: 'google',
          driveConnectedEmail: cleanEmail,
          isLocalPreview: true,
          createdAt: new Date().toISOString(),
        };
        saveActiveUser(signedInUser);
        await onAuthSuccess(signedInUser);
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!emailInput.trim() || !emailInput.includes('@')) {
      setErrorMsg(tr(lang, 'कृपया मान्य ईमेल पता दर्ज करें।', 'Please enter a valid email address.'));
      return;
    }
    if (passwordInput.length < 6) {
      setErrorMsg(tr(lang, 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।', 'Password must be at least 6 characters.'));
      return;
    }

    setBusy(true);
    try {
      const res =
        tabMode === 'signup'
          ? await registerEmailAccount({
              name: nameInput,
              email: emailInput,
              password: passwordInput,
            })
          : await loginEmailAccount({
              email: emailInput,
              password: passwordInput,
            });
      await onAuthSuccess(res.user);
      onClose();
    } catch (err) {
      setErrorMsg(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResetDoneMsg(null);
    if (!emailInput.trim() || !emailInput.includes('@')) {
      setErrorMsg(tr(lang, 'कृपया मान्य ईमेल दर्ज करें।', 'Please enter a valid email.'));
      return;
    }
    setBusy(true);
    try {
      const res = await resetEmailPassword({
        email: emailInput,
        newPasswordForLocal: resetNewPass.trim() || undefined,
      });
      setResetDoneMsg(
        res.usedLocalFallback
          ? tr(lang, 'लोकल खाते का पासवर्ड अपडेट हो गया। अब आप लॉगिन कर सकते हैं।', 'Local account password updated successfully. You can now login.')
          : tr(lang, 'पासवर्ड रीसेट लिंक आपके ईमेल पर भेज दिया गया है।', 'Password reset link has been sent to your email.')
      );
    } catch (err) {
      setErrorMsg(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // Real Firebase Phone OTP (Zero hardcoded/random client demo OTP!)
  const handleSendMobileOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    const rawTrimmed = mobileInput.trim();
    const digits = normalizeIndianMobile(rawTrimmed);
    const fullPhone = rawTrimmed.startsWith('+')
      ? `+${rawTrimmed.replace(/\D/g, '')}`
      : `+91${digits}`;

    if (!/^\+\d{10,15}$/.test(fullPhone)) {
      setErrorMsg(tr(lang, 'कृपया मान्य 10 अंकों का मोबाइल नंबर दर्ज करें।', 'Please enter a valid 10-digit mobile number.'));
      return;
    }

    if (isNativeOfflineApk() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      setErrorMsg(
        tr(
          lang,
          'ऑफ़लाइन APK / बिना इंटरनेट के SMS OTP काम नहीं करता। कृपया नीचे "पासवर्ड से लॉगिन" या ऑनलाइन ब्राउज़र से ईमेल/Google लॉगिन उपयोग करें।',
          'SMS OTP requires an online authorized web domain. Please switch to "Login with Password" below or use Email/Google login online.'
        )
      );
      return;
    }

    const auth = getFirebaseAuthInstance();
    if (!auth || typeof window === 'undefined') {
      setErrorMsg(
        tr(
          lang,
          'Firebase Phone Auth इस वातावरण में उपलब्ध नहीं है। कृपया Google या ईमेल लॉगिन का उपयोग करें।',
          'Firebase Phone Auth is unavailable offline. Please use Google or Email sign-in.'
        )
      );
      return;
    }

    setBusy(true);
    try {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {}
        recaptchaRef.current = null;
      }
      recaptchaRef.current = new RecaptchaVerifier(auth, 'ssa-recaptcha-container', {
        size: 'invisible',
      });
      const confirmRes = await signInWithPhoneNumber(auth, fullPhone, recaptchaRef.current);
      setFirebaseConfirmResult(confirmRes);
      setOtpStep('verify');
      setResendTimer(30);
      setInfoMsg(
        tr(
          lang,
          `${fullPhone} पर वास्तविक SMS OTP भेजा गया है।`,
          `Real SMS OTP sent to ${fullPhone}.`
        )
      );
    } catch (err) {
      setFirebaseConfirmResult(null);
      setErrorMsg(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const code = otpCodeInput.trim();
    if (!/^\d{6}$/.test(code)) {
      setErrorMsg(tr(lang, 'कृपया 6 अंकों का वास्तविक OTP दर्ज करें।', 'Please enter the 6-digit SMS OTP.'));
      return;
    }
    if (!firebaseConfirmResult) {
      setErrorMsg(tr(lang, 'OTP सत्र समाप्त हो गया। कृपया पुनः OTP भेजें।', 'OTP session missing. Please request OTP again.'));
      return;
    }

    setBusy(true);
    const digits = normalizeIndianMobile(mobileInput);
    try {
      const cred = await firebaseConfirmResult.confirm(code);
      const signedIn = loginOrCreateMobileViaOtp({
        mobile10: digits,
        name: nameInput,
        uidOverride: cred.user.uid,
        isLocalPreview: false,
      });
      await onAuthSuccess(signedIn);
      onClose();
    } catch (err) {
      setErrorMsg(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleMobilePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (mobilePasswordInput.length < 6) {
      setErrorMsg(tr(lang, 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।', 'Password must be at least 6 characters.'));
      return;
    }
    setBusy(true);
    try {
      const signedIn = await registerOrLoginMobilePassword({
        mode: tabMode,
        name: nameInput,
        mobile10: mobileInput,
        password: mobilePasswordInput,
      });
      await onAuthSuccess(signedIn);
      onClose();
    } catch (err) {
      setErrorMsg(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const initials = (user?.name || user?.email || 'SS')
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-[2px] flex items-center justify-center safe-modal-inset sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md modal-max-vh overflow-y-auto bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl shadow-2xl text-[#2D241E] p-4 sm:p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#FAF6EE] border border-[#D4AF37] flex items-center justify-center shrink-0">
              <UserIcon className="w-4 h-4 text-[#8B1E1E]" />
            </div>
            <h2 className="text-base font-bold font-serif-title text-[#6E1414] truncate">
              {user
                ? tr(lang, 'खाता प्रोफ़ाइल एवं क्लाउड सिंक', 'Account Profile & Cloud Sync')
                : tabMode === 'login'
                ? tr(lang, 'खाते में लॉगिन करें', 'Sign In to Your Account')
                : tr(lang, 'नया खाता बनाएं', 'Create New Account')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={trKey(lang, 'close')}
            className="w-10 h-10 rounded-full hover:bg-[#FAF6EE] text-[#6E1414] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* LOGGED-IN PROFILE DRAWER / MENU */}
        {user ? (
          <div className="space-y-3.5 text-xs">
            <div className="bg-[#FAF6EE] border border-[#D4AF37]/70 rounded-xl p-3 flex items-center gap-3">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border-2 border-[#D4AF37] object-cover shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#8B1E1E] text-[#F5D076] border-2 border-[#D4AF37] flex items-center justify-center font-bold text-base shrink-0">
                  {initials || 'SS'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-[#6E1414] truncate">{user.name}</div>
                <div className="text-[11px] text-[#5C4B3B] truncate">
                  {user.email || user.mobile}
                </div>
                <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-white border border-[#D4AF37]/60 text-[10px] font-semibold text-[#6E1414]">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  {user.provider === 'google'
                    ? tr(lang, 'Google खाता', 'Google Account')
                    : user.provider === 'mobile'
                    ? tr(lang, 'मोबाइल खाता (+91)', 'Mobile Account (+91)')
                    : tr(lang, 'ईमेल खाता', 'Email Account')}
                </span>
              </div>
            </div>

            {/* Cloud Firestore + Drive Sync Status Box */}
            <div className="bg-white border border-[#D8C8A8] rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#6E1414] flex items-center gap-1.5">
                  {!user.isLocalPreview && hasLiveFirestoreDb ? (
                    <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : user.driveConnectedEmail ? (
                    <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <HardDrive className="w-4 h-4 text-[#B68D2C] shrink-0" />
                  )}
                  <span>{tr(lang, 'क्लाउड सिंक स्थिति', 'Cloud Sync Status')}</span>
                </span>
                {syncStatus.kind === 'syncing' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8B1E1E]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    {tr(lang, 'सिंक हो रहा है...', 'Syncing...')}
                  </span>
                )}
              </div>

              <p className="text-[11.5px] font-semibold text-[#3B1818]">
                {!user.isLocalPreview && hasLiveFirestoreDb
                  ? user.driveConnectedEmail
                    ? tr(
                        lang,
                        `Cloud Firestore + Google Drive (${user.driveConnectedEmail}) में सिंक`,
                        `Synced via Cloud Firestore + Google Drive (${user.driveConnectedEmail})`
                      )
                    : trKey(lang, 'cloud_synced')
                  : user.driveConnectedEmail
                  ? tr(
                      lang,
                      `Google Drive में सुरक्षित (${user.driveConnectedEmail})`,
                      `Saved to Google Drive (${user.driveConnectedEmail})`
                    )
                  : tr(lang, 'डिवाइस पर सुरक्षित (स्थानीय संग्रह)', 'Saved on Device (Local Cache)')}
              </p>

              {(syncStatus.lastSyncedAt || user.lastSyncedAt) && (
                <p className="text-[10.5px] text-[#6B5B4E]">
                  {tr(lang, 'अंतिम सिंक:', 'Last synced:')}{' '}
                  {formatSafeTimestamp(syncStatus.lastSyncedAt || user.lastSyncedAt)}
                </p>
              )}

              {syncStatus.kind === 'error' && syncStatus.message && (
                <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                  {syncStatus.message}
                </p>
              )}
            </div>

            {errorMsg && (
              <div className="flex items-start gap-1.5 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="flex items-start gap-1.5 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {showPreviewGoogleForm && !user.driveConnectedEmail && (
              <form
                onSubmit={(e) => handleLocalPreviewGoogleSubmit(e, true)}
                className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-3 space-y-2"
              >
                <div className="text-[11px] font-bold text-[#6E1414]">
                  {tr(lang, 'लोकल मोड: Google ईमेल जोड़ें', 'Local Mode: Link Google Email')}
                </div>
                <input
                  type="email"
                  value={previewGoogleEmail}
                  onChange={(e) => setPreviewGoogleEmail(e.target.value)}
                  placeholder="user@gmail.com"
                  className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-9 bg-[#8B1E1E] text-white rounded-lg font-bold text-xs"
                >
                  {tr(lang, 'Google ईमेल जोड़ें', 'Link Google Email')}
                </button>
              </form>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSavedKundlis();
                }}
                className="w-full h-10 bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <FolderOpen className="w-4 h-4 text-[#8B1E1E]" />
                <span>
                  {tr(lang, `सहेजी कुंडलियाँ खोलें (${savedCount})`, `Open Saved Kundlis (${savedCount})`)}
                </span>
              </button>

              {(user.driveConnectedEmail || (!user.isLocalPreview && hasLiveFirestoreDb)) ? (
                <button
                  type="button"
                  disabled={busy || syncStatus.kind === 'syncing'}
                  onClick={async () => {
                    setErrorMsg(null);
                    setBusy(true);
                    try {
                      await onSyncNow();
                      setInfoMsg(trKey(lang, 'cloud_synced'));
                    } catch (e) {
                      setErrorMsg(friendlyError(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="w-full h-10 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 disabled:opacity-65 text-white border border-[#D4AF37]/50 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-[#F5D076] ${
                      syncStatus.kind === 'syncing' || busy ? 'animate-spin' : ''
                    }`}
                  />
                  <span>{trKey(lang, 'sync_now')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleGoogleContinue(true)}
                  className="w-full h-10 bg-white hover:bg-[#FAF6EE] text-[#3B1818] border border-[#D4AF37] rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Cloud className="w-4 h-4 text-[#8B1E1E]" />
                  <span>
                    {tr(lang, 'बैकअप के लिए Google Drive जोड़ें', 'Connect Google Drive for Backup')}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={async () => {
                  await onLogout();
                  onClose();
                }}
                className="w-full h-9 bg-transparent hover:bg-rose-50 text-rose-800 border border-rose-200 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{trKey(lang, 'logout')}</span>
              </button>
            </div>
          </div>
        ) : (
          /* LOGGED-OUT LOGIN / CREATE ACCOUNT FLOW */
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-1 bg-[#FAF6EE] p-1 rounded-xl border border-[#D4AF37]/60">
              <button
                type="button"
                onClick={() => {
                  setTabMode('login');
                  setForgotMode(false);
                  setErrorMsg(null);
                  setOtpStep('input');
                }}
                className={`py-2 rounded-lg font-bold transition-colors ${
                  tabMode === 'login' ? 'bg-[#8B1E1E] text-white shadow-xs' : 'text-[#6E1414]'
                }`}
              >
                {trKey(lang, 'login')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTabMode('signup');
                  setForgotMode(false);
                  setErrorMsg(null);
                  setOtpStep('input');
                }}
                className={`py-2 rounded-lg font-bold transition-colors ${
                  tabMode === 'signup' ? 'bg-[#8B1E1E] text-white shadow-xs' : 'text-[#6E1414]'
                }`}
              >
                {tr(lang, 'नया खाता बनाएं', 'Create Account')}
              </button>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleGoogleContinue(false)}
                className="w-full h-11 bg-white hover:bg-[#FAF6EE] active:scale-[0.99] text-[#1F1F1F] border border-[#D4AF37] rounded-xl px-4 font-semibold text-sm shadow-xs flex items-center justify-center gap-2.5 transition-all disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#8B1E1E]" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                )}
                <span>{tr(lang, 'Google से जारी रखें', 'Continue with Google')}</span>
              </button>
              <p className="text-[10.5px] text-center text-[#5C4B3B]">
                {tr(
                  lang,
                  'एक क्लिक में साइन इन + Cloud Firestore व Google Drive पर स्वचालित क्रॉस-डिवाइस सिंक',
                  '1-tap Sign In + automatic cross-device Cloud Firestore & Google Drive sync'
                )}
              </p>

              {showPreviewGoogleForm && (
                <form
                  onSubmit={(e) => handleLocalPreviewGoogleSubmit(e, false)}
                  className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#6E1414]">
                    <span>{tr(lang, 'लोकल ऑफ़लाइन खाता', 'Local Offline Account')}</span>
                    <CloudOff className="w-3.5 h-3.5 text-[#8B1E1E]" />
                  </div>
                  <input
                    type="text"
                    value={previewGoogleName}
                    onChange={(e) => setPreviewGoogleName(e.target.value)}
                    placeholder={tr(lang, 'नाम (वैकल्पिक)', 'Full Name (optional)')}
                    className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2.5 text-xs"
                  />
                  <input
                    type="email"
                    required
                    value={previewGoogleEmail}
                    onChange={(e) => setPreviewGoogleEmail(e.target.value)}
                    placeholder="user@gmail.com"
                    className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full h-9 bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white rounded-lg font-bold text-xs"
                  >
                    {tr(lang, 'लोकल मोड में लॉगिन करें', 'Continue in Local Mode')}
                  </button>
                </form>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#6B5B4E]">
              <div className="h-px flex-1 bg-[#D4AF37]/40" />
              <span>{tr(lang, 'या ईमेल / मोबाइल से', 'OR VIA EMAIL / MOBILE')}</span>
              <div className="h-px flex-1 bg-[#D4AF37]/40" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMethod('email');
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setForgotMode(false);
                }}
                className={`h-9 rounded-lg border font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  method === 'email'
                    ? 'bg-[#FAF6EE] border-[#8B1E1E] text-[#6E1414]'
                    : 'bg-white border-[#D8C8A8] text-[#5C4B3B]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{tr(lang, 'ईमेल', 'Email')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMethod('mobile');
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setForgotMode(false);
                }}
                className={`h-9 rounded-lg border font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  method === 'mobile'
                    ? 'bg-[#FAF6EE] border-[#8B1E1E] text-[#6E1414]'
                    : 'bg-white border-[#D8C8A8] text-[#5C4B3B]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{tr(lang, 'मोबाइल (+91)', 'Mobile (+91)')}</span>
              </button>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-1.5 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="flex items-start gap-1.5 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {/* EMAIL + PASSWORD / FORGOT PASSWORD */}
            {method === 'email' && (
              <>
                {forgotMode ? (
                  <form onSubmit={handleForgotPasswordSubmit} className="space-y-2.5">
                    <div className="text-[11px] font-semibold text-[#6E1414]">
                      {tr(lang, 'पासवर्ड रीसेट करें', 'Reset Password')}
                    </div>
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder={tr(lang, 'पंजीकृत ईमेल पता', 'Registered Email Address')}
                      className="w-full h-10 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                    />
                    <input
                      type="password"
                      value={resetNewPass}
                      onChange={(e) => setResetNewPass(e.target.value)}
                      placeholder={tr(lang, 'नया पासवर्ड (लोकल खाते के लिए, न्यूनतम 6 अक्षर)', 'New Password (for local account, min 6 chars)')}
                      className="w-full h-10 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                    />
                    {resetDoneMsg && (
                      <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                        {resetDoneMsg}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMode(false);
                          setResetDoneMsg(null);
                          setErrorMsg(null);
                        }}
                        className="px-3 h-10 rounded-xl border border-[#D8C8A8] font-bold text-[#6E1414]"
                      >
                        {trKey(lang, 'back')}
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="flex-1 h-10 bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white rounded-xl font-bold"
                      >
                        {tr(lang, 'पासवर्ड रीसेट करें', 'Reset Password')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleEmailSubmit} className="space-y-2.5">
                    {tabMode === 'signup' && (
                      <input
                        type="text"
                        autoComplete="name"
                        required
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder={tr(lang, 'आपका पूरा नाम', 'Full Name')}
                        className="w-full h-11 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                      />
                    )}
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder={tr(lang, 'ईमेल पता (जैसे: name@gmail.com)', 'Email Address')}
                      className="w-full h-11 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                    />
                    <input
                      type="password"
                      autoComplete={tabMode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder={tr(lang, 'पासवर्ड (न्यूनतम 6 अक्षर)', 'Password (min 6 chars)')}
                      className="w-full h-11 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                    />

                    {tabMode === 'login' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setForgotMode(true);
                            setErrorMsg(null);
                          }}
                          className="min-h-[36px] text-[11px] font-semibold text-[#8B1E1E] underline"
                        >
                          {tr(lang, 'पासवर्ड भूल गए?', 'Forgot Password?')}
                        </button>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-11 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {tabMode === 'signup'
                          ? tr(lang, 'ईमेल से खाता बनाएं', 'Create Email Account')
                          : tr(lang, 'ईमेल से लॉगिन करें', 'Login with Email')}
                      </span>
                    </button>
                  </form>
                )}
              </>
            )}

            {/* MOBILE (+91) REAL FIREBASE OTP OR PASSWORD */}
            {method === 'mobile' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 bg-[#FAF6EE] p-1 rounded-lg border border-[#D8C8A8]">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileAuthMode('otp');
                      setOtpStep('input');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 py-1.5 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 ${
                      mobileAuthMode === 'otp' ? 'bg-white text-[#6E1414] shadow-xs' : 'text-[#5C4B3B]'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>{tr(lang, 'SMS OTP से लॉगिन', 'Login with SMS OTP')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileAuthMode('password');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 py-1.5 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 ${
                      mobileAuthMode === 'password'
                        ? 'bg-white text-[#6E1414] shadow-xs'
                        : 'text-[#5C4B3B]'
                    }`}
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>{tr(lang, 'पासवर्ड से लॉगिन', 'Login with Password')}</span>
                  </button>
                </div>

                {mobileAuthMode === 'otp' ? (
                  otpStep === 'input' ? (
                    <div className="space-y-2.5">
                      {tabMode === 'signup' && (
                        <input
                          type="text"
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder={tr(lang, 'आपका पूरा नाम', 'Full Name')}
                          className="w-full h-10 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                        />
                      )}
                      <div className="flex items-center bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl overflow-hidden">
                        <span className="px-3 h-11 flex items-center bg-[#F3E9D2] border-r border-[#D8C8A8] font-bold text-[#6E1414]">
                          +91
                        </span>
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel-national"
                          maxLength={15}
                          value={mobileInput}
                          onChange={(e) => setMobileInput(e.target.value.replace(/[^+\d]/g, ''))}
                          placeholder={tr(lang, '10 अंकों का मोबाइल नंबर', '10-digit Mobile Number')}
                          className="flex-1 h-11 bg-transparent px-3 text-xs focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleSendMobileOtp}
                        className="w-full h-11 bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white rounded-xl font-bold flex items-center justify-center gap-2"
                      >
                        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>{tr(lang, 'वास्तविक SMS OTP भेजें', 'Send Real SMS OTP')}</span>
                      </button>
                      {(!hasRecaptchaSiteKey || isNativeOfflineApk()) && (
                        <p className="text-[10.5px] text-[#6B5B4E] bg-[#FAF6EE] border border-[#E5D8BF] rounded-lg px-2.5 py-1.5 leading-snug">
                          {isNativeOfflineApk()
                            ? tr(
                                lang,
                                'सूचना: ऑफ़लाइन APK के अंदर SMS OTP उपलब्ध नहीं है; ऊपर "पासवर्ड से लॉगिन" का उपयोग करें।',
                                'Note: SMS OTP is unavailable inside the offline APK; use "Login with Password" above.'
                              )
                            : tr(
                                lang,
                                'सूचना: यदि SMS OTP में reCAPTCHA त्रुटि आए, तो Firebase Console में Authorized Domain व Phone Auth चालू करें या पासवर्ड/ईमेल से लॉगिन करें।',
                                'Note: Live SMS OTP uses Firebase invisible reCAPTCHA (enable Phone Auth & domain in Firebase Console, or use Password/Email).'
                              )}
                        </p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleVerifyMobileOtp} className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] text-[#5C4B3B]">
                        <span>
                          {tr(lang, 'OTP भेजा गया:', 'OTP sent to:')}{' '}
                          <strong className="text-[#6E1414]">
                            +91 {normalizeIndianMobile(mobileInput)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpStep('input');
                          }}
                          className="text-[#8B1E1E] underline font-semibold"
                        >
                          {tr(lang, 'बदलें', 'Change')}
                        </button>
                      </div>

                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={otpCodeInput}
                        onChange={(e) => setOtpCodeInput(e.target.value.replace(/\D/g, ''))}
                        placeholder={tr(lang, 'SMS में प्राप्त 6-अंकीय OTP', 'Enter 6-digit SMS OTP')}
                        className="w-full h-11 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-center font-mono text-sm tracking-[0.35em] font-bold"
                      />

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#6B5B4E]">
                          {resendTimer > 0
                            ? tr(lang, `${resendTimer} सेकंड में पुनः भेजें`, `Resend OTP in ${resendTimer}s`)
                            : tr(lang, 'OTP नहीं मिला?', "Didn't receive OTP?")}
                        </span>
                        <button
                          type="button"
                          disabled={resendTimer > 0 || busy}
                          onClick={handleSendMobileOtp}
                          className="font-bold text-[#8B1E1E] disabled:opacity-45 underline"
                        >
                          {tr(lang, 'OTP पुनः भेजें', 'Resend OTP')}
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full h-11 bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white rounded-xl font-bold flex items-center justify-center gap-2"
                      >
                        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>{tr(lang, 'OTP सत्यापित करें', 'Verify & Continue')}</span>
                      </button>
                    </form>
                  )
                ) : (
                  <form onSubmit={handleMobilePasswordSubmit} className="space-y-2.5">
                    {tabMode === 'signup' && (
                      <input
                        type="text"
                        autoComplete="name"
                        required
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder={tr(lang, 'आपका पूरा नाम', 'Full Name')}
                        className="w-full h-11 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                      />
                    )}
                    <div className="flex items-center bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl overflow-hidden">
                      <span className="px-3 h-11 flex items-center bg-[#F3E9D2] border-r border-[#D8C8A8] font-bold text-[#6E1414]">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={10}
                        required
                        value={mobileInput}
                        onChange={(e) => setMobileInput(e.target.value.replace(/\D/g, ''))}
                        placeholder={tr(lang, '10 अंकों का मोबाइल नंबर', '10-digit Mobile Number')}
                        className="flex-1 h-11 bg-transparent px-3 text-xs focus:outline-none"
                      />
                    </div>
                    <input
                      type="password"
                      autoComplete={tabMode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      value={mobilePasswordInput}
                      onChange={(e) => setMobilePasswordInput(e.target.value)}
                      placeholder={tr(lang, 'पासवर्ड (न्यूनतम 6 अक्षर)', 'Password (min 6 chars)')}
                      className="w-full h-11 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-11 bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white rounded-xl font-bold flex items-center justify-center gap-2"
                    >
                      {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {tabMode === 'signup'
                          ? tr(lang, 'मोबाइल से खाता बनाएं', 'Create Mobile Account')
                          : tr(lang, 'मोबाइल से लॉगिन करें', 'Login with Mobile')}
                      </span>
                    </button>
                  </form>
                )}

                <div id="ssa-recaptcha-container" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
