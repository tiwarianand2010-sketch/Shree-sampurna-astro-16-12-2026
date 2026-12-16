/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_GEMINI_API_KEY?: string;
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_RECAPTCHA_SITE_KEY?: string;
  readonly VITE_HOSTED_APK_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __APP_BUILD_VERSION__: string;
declare const __APP_BUILD_TIMESTAMP__: string;
declare const process:
  | {
      env?: {
        GEMINI_API_KEY?: string;
        VITE_GEMINI_API_KEY?: string;
      };
    }
  | undefined;
