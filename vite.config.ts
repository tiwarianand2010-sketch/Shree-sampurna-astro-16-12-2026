import fs from 'fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import { createRequire } from 'module';
import { buildCompleteSourceZipBuffer } from './sourceZipBuilder';
const require = createRequire(import.meta.url);
const { viteSingleFile } = require('vite-plugin-singlefile');
const rootDir = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  const builtAt = new Date().toISOString();
  const buildVersion =
    process.env.APP_BUILD_VERSION ||
    `v-${builtAt.replace(/[:.]/g, '-')}`;

  const versionPayload = JSON.stringify(
    {
      version: buildVersion,
      builtAt,
    },
    null,
    2
  );

  return {
    base: '/',
    define: {
      __APP_BUILD_VERSION__: JSON.stringify(buildVersion),
      __APP_BUILD_TIMESTAMP__: JSON.stringify(builtAt),
      'process.env.GEMINI_API_KEY': JSON.stringify(process.env.VITE_GEMINI_API_KEY || ''),
      'process.env.VITE_GEMINI_API_KEY': JSON.stringify(process.env.VITE_GEMINI_API_KEY || ''),
    },
    plugins: [
      {
        name: 'sync-version-json',
        buildStart() {
          const publicDir = path.resolve(rootDir, 'public');
          fs.mkdirSync(publicDir, { recursive: true });
          fs.writeFileSync(path.join(publicDir, 'version.json'), versionPayload + '\n', 'utf8');
          try {
            const zipBuf = buildCompleteSourceZipBuffer(rootDir);
            fs.writeFileSync(
              path.join(publicDir, 'shri_sampurna_astrology_complete_source.zip'),
              zipBuf
            );
          } catch (err) {
            console.warn('Could not prebuild complete source zip:', err);
          }
        },
        closeBundle() {
          const distDir = path.resolve(rootDir, 'dist');
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.join(distDir, 'version.json'), versionPayload + '\n', 'utf8');
          }
        },
        configureServer(server) {
          const publicDir = path.resolve(rootDir, 'public');
          fs.mkdirSync(publicDir, { recursive: true });
          fs.writeFileSync(path.join(publicDir, 'version.json'), versionPayload + '\n', 'utf8');
          server.middlewares.use('/version.json', (_req, res) => {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
            res.end(versionPayload);
          });
        },
      },
      react(),
      tailwindcss(),
      viteSingleFile(),
      VitePWA({
        registerType: 'autoUpdate',
        filename: 'service-worker.js',
        manifestFilename: 'manifest.json',
        includeAssets: [
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'श्री सम्पूर्ण एस्ट्रोलॉजी — Shree Sampoorna Astrology',
          short_name: 'सम्पूर्ण',
          description:
            'वैदिक एवं केपी ज्योतिष ऐप — जन्म कुंडली, षोडशवर्ग, विंशोत्तरी दशा, गोचर, पंचांग एवं संपूर्ण फलादेश PDF।',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait-primary',
          theme_color: '#6E1414',
          background_color: '#FFF8F0',
          lang: 'hi',
          dir: 'ltr',
          prefer_related_applications: false,
          categories: ['lifestyle', 'utilities'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: null,
          maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/*.apk', '**/*.zip', '**/version.json', '**/assets/aistudio/**', '**/_redirects'],
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.destination === 'document' || request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'html-pages-network-first-v3',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 6,
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      {
        name: 'apk-and-pwa-mime-types',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            if (urlPath.endsWith('shri_sampurna_astrology.apk')) {
              res.setHeader('Content-Type', 'application/vnd.android.package-archive');
              res.setHeader('Content-Disposition', 'attachment; filename="shri_sampurna_astrology.apk"');
            } else if (urlPath === '/manifest.json' || urlPath === '/manifest.webmanifest') {
              res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            } else if (urlPath === '/service-worker.js' || urlPath === '/sw.js') {
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Service-Worker-Allowed', '/');
            }
            next();
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
