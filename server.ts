import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { buildCompleteSourceZipBuffer } from './sourceZipBuilder';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const CHAT_PRIMARY_MODEL = 'gemini-2.5-flash';
const CHAT_FALLBACK_MODEL = 'gemini-4-hydrogen';
const RETRY_DELAY_MS = 1500;

type AiQuestionMode = 'quick' | 'detailed';

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface KundliChatRequest {
  question?: string;
  lang?: string;
  mode?: AiQuestionMode;
  history?: ChatHistoryTurn[];
  kundliContext?: Record<string, unknown>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const anyErr = err as { status?: unknown; code?: unknown; cause?: { status?: unknown; code?: unknown } };
  if (typeof anyErr.status === 'number') return anyErr.status;
  if (typeof anyErr.code === 'number') return anyErr.code;
  if (typeof anyErr.cause?.status === 'number') return anyErr.cause.status;
  if (typeof anyErr.cause?.code === 'number') return anyErr.cause.code;
  const msg = err instanceof Error ? err.message : String(err);
  if (/"code"\s*:\s*503|\b503\b/i.test(msg)) return 503;
  if (/"code"\s*:\s*429|\b429\b/i.test(msg)) return 429;
  if (/"code"\s*:\s*500|\b500\b/i.test(msg)) return 500;
  if (/"code"\s*:\s*502|\b502\b/i.test(msg)) return 502;
  if (/"code"\s*:\s*504|\b504\b/i.test(msg)) return 504;
  return undefined;
}

function isBusyOrTransientError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  if (status && [429, 500, 502, 503, 504].includes(status)) return true;
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('unavailable') ||
    msg.includes('resource_exhausted') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily') ||
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

async function generateKundliAnswerWithFallback(
  ai: GoogleGenAI,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
  systemInstruction: string,
  maxOutputTokens: number = 700
): Promise<string> {
  const attempts: Array<{ model: string; waitBeforeMs: number }> = [
    { model: CHAT_PRIMARY_MODEL, waitBeforeMs: 0 },
    { model: CHAT_PRIMARY_MODEL, waitBeforeMs: RETRY_DELAY_MS },
    { model: CHAT_FALLBACK_MODEL, waitBeforeMs: 0 },
    { model: FALLBACK_MODEL, waitBeforeMs: RETRY_DELAY_MS },
  ];

  let lastError: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const { model, waitBeforeMs } = attempts[i];
    if (waitBeforeMs > 0) {
      await sleep(waitBeforeMs);
    }

    try {
      const isGemini4 = model.startsWith('gemini-4');
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          maxOutputTokens,
          thinkingConfig: isGemini4
            ? { thinkingLevel: ThinkingLevel.LOW }
            : { thinkingBudget: 0 },
        },
      });
      const text = (response.text || '').trim();
      if (text) return text;
      lastError = new Error('Empty response from model');
    } catch (err) {
      lastError = err;
      const status = extractErrorStatus(err);
      const shouldRetry = isBusyOrTransientError(err) || status === 404;
      console.warn(
        `[POST /api/kundli-chat] Attempt ${i + 1}/${attempts.length} (${model}) failed:`,
        err instanceof Error ? err.message : err
      );
      if (!shouldRetry) {
        throw err;
      }
    }
  }

  throw lastError;
}

async function createApp() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('etag', false);
  app.use(express.json({ limit: '1mb' }));

  const isNoStorePath = (reqPath: string) =>
    reqPath === '/' ||
    reqPath === '/index.html' ||
    reqPath === '/sw.js' ||
    reqPath === '/service-worker.js' ||
    reqPath === '/registerSW.js' ||
    reqPath === '/version.json' ||
    reqPath === '/manifest.json' ||
    reqPath === '/manifest.webmanifest' ||
    reqPath.endsWith('.apk') ||
    reqPath.endsWith('.zip');

  // Enforce strict no-store headers and strip ETag/Last-Modified even if downstream middleware sets them
  app.use((req, res, next) => {
    const reqPath = req.path || '/';
    if (isNoStorePath(reqPath)) {
      const applyNoStore = () => {
        if (res.headersSent) return;
        res.removeHeader('ETag');
        res.removeHeader('Last-Modified');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.setHeader('Surrogate-Control', 'no-store');
      };
      applyNoStore();
      const origWriteHead = res.writeHead.bind(res);
      res.writeHead = ((...args: Parameters<typeof res.writeHead>) => {
        applyNoStore();
        return origWriteHead(...args);
      }) as typeof res.writeHead;
    }
    next();
  });

  app.get(['/manifest.json', '/manifest.webmanifest'], (_req, res) => {
    const distManifest = path.resolve(__dirname, 'dist/manifest.json');
    const publicManifest = path.resolve(__dirname, 'public/manifest.json');
    const targetPath =
      process.env.NODE_ENV === 'production' && fs.existsSync(distManifest)
        ? distManifest
        : fs.existsSync(publicManifest)
        ? publicManifest
        : fs.existsSync(distManifest)
        ? distManifest
        : null;

    if (!targetPath) {
      return res.status(404).json({ error: 'Manifest not found' });
    }
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    return res.send(fs.readFileSync(targetPath, 'utf8'));
  });

  app.get(['/service-worker.js', '/sw.js'], (_req, res) => {
    const distSw = path.resolve(__dirname, 'dist/service-worker.js');
    const publicSw = path.resolve(__dirname, 'public/service-worker.js');
    const targetPath =
      process.env.NODE_ENV === 'production' && fs.existsSync(distSw)
        ? distSw
        : fs.existsSync(publicSw)
        ? publicSw
        : fs.existsSync(distSw)
        ? distSw
        : null;

    if (!targetPath) {
      return res.status(404).send('// Service worker not found');
    }
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    return res.send(fs.readFileSync(targetPath, 'utf8'));
  });

  app.get('/registerSW.js', (_req, res) => {
    const distRegister = path.resolve(__dirname, 'dist/registerSW.js');
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    if (process.env.NODE_ENV === 'production' && fs.existsSync(distRegister)) {
      return res.send(fs.readFileSync(distRegister, 'utf8'));
    }
    return res.send('// Service worker registered via main module\n');
  });

  app.get('/workbox-:id.js', (req, res) => {
    const safeName = path.basename(req.path);
    const distWorkbox = path.resolve(__dirname, 'dist', safeName);
    if (fs.existsSync(distWorkbox)) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      return res.send(fs.readFileSync(distWorkbox, 'utf8'));
    }
    return res.status(404).type('text/plain').send('Workbox chunk not found');
  });

  app.get('/version.json', (_req, res) => {
    const distVersion = path.resolve(__dirname, 'dist/version.json');
    const publicVersion = path.resolve(__dirname, 'public/version.json');
    const targetPath =
      process.env.NODE_ENV === 'production' && fs.existsSync(distVersion)
        ? distVersion
        : fs.existsSync(publicVersion)
        ? publicVersion
        : fs.existsSync(distVersion)
        ? distVersion
        : null;

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.removeHeader('ETag');

    if (targetPath) {
      return res.send(fs.readFileSync(targetPath, 'utf8'));
    }
    return res.json({ version: 'live', builtAt: new Date().toISOString() });
  });

  app.get('/api/apk-status', (_req, res) => {
    const candidates = [
      { file: path.resolve(__dirname, 'public/shri_sampurna_astrology.apk'), url: '/shri_sampurna_astrology.apk' },
      { file: path.resolve(__dirname, 'public/app-release.apk'), url: '/app-release.apk' },
      { file: path.resolve(__dirname, 'dist/shri_sampurna_astrology.apk'), url: '/shri_sampurna_astrology.apk' },
      { file: path.resolve(__dirname, 'dist/app-release.apk'), url: '/app-release.apk' },
    ];
    for (const c of candidates) {
      if (fs.existsSync(c.file)) {
        const size = fs.statSync(c.file).size;
        if (size > 100 * 1024) {
          return res.json({
            available: true,
            mode: 'local-apk',
            url: c.url,
            sizeBytes: size,
            offlineHtmlUrl: '/shri_sampurna_astrology_offline.html',
          });
        }
      }
    }
    const hostedApkUrl = (process.env.HOSTED_APK_URL || '').trim();
    if (hostedApkUrl && /^https?:\/\//i.test(hostedApkUrl)) {
      return res.json({
        available: true,
        mode: 'hosted-apk',
        url: hostedApkUrl,
        sizeBytes: 0,
        offlineHtmlUrl: '/shri_sampurna_astrology_offline.html',
      });
    }
    return res.json({
      available: false,
      mode: 'offline-html-fallback',
      url: null,
      sizeBytes: 0,
      offlineHtmlUrl: '/shri_sampurna_astrology_offline.html',
    });
  });

  app.get('/api/config-status', (_req, res) => {
    const apiKey = (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '').trim();
    const hasGeminiAi = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey !== 'YOUR_GEMINI_API_KEY');
    const hostedApkUrl = (process.env.HOSTED_APK_URL || '').trim();
    const hasHostedApkUrl = Boolean(hostedApkUrl && /^https?:\/\//i.test(hostedApkUrl));
    res.json({
      hasGeminiAi,
      hasHostedApkUrl,
      hostedApkUrl: hasHostedApkUrl ? hostedApkUrl : null,
      offlineHtmlUrl: '/shri_sampurna_astrology_offline.html',
    });
  });

  app.get('/shri_sampurna_astrology.apk', (_req, res) => {
    const publicPath = path.resolve(__dirname, 'public/shri_sampurna_astrology.apk');
    const distPath = path.resolve(__dirname, 'dist/shri_sampurna_astrology.apk');
    const targetPath = fs.existsSync(publicPath) ? publicPath : fs.existsSync(distPath) ? distPath : null;

    if (!targetPath) {
      const hostedApkUrl = (process.env.HOSTED_APK_URL || '').trim();
      if (hostedApkUrl && /^https?:\/\//i.test(hostedApkUrl)) {
        return res.redirect(302, hostedApkUrl);
      }
      return res.status(404).send('APK file not built locally and HOSTED_APK_URL is not configured. Use /shri_sampurna_astrology_offline.html.');
    }

    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="shri_sampurna_astrology.apk"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Content-Length', fs.statSync(targetPath).size);

    const stream = fs.createReadStream(targetPath);
    stream.on('error', (err) => {
      if (!res.headersSent) {
        res.status(500).send('Error streaming APK: ' + err.message);
      }
    });
    stream.pipe(res);
  });

  app.get('/app-release.apk', (_req, res) => {
    const publicPath = path.resolve(__dirname, 'public/app-release.apk');
    const altPublicPath = path.resolve(__dirname, 'public/shri_sampurna_astrology.apk');
    const distAppPath = path.resolve(__dirname, 'dist/app-release.apk');
    const distPath = path.resolve(__dirname, 'dist/shri_sampurna_astrology.apk');
    const targetPath = fs.existsSync(publicPath)
      ? publicPath
      : fs.existsSync(distAppPath)
      ? distAppPath
      : fs.existsSync(altPublicPath)
      ? altPublicPath
      : fs.existsSync(distPath)
      ? distPath
      : null;

    if (!targetPath) {
      return res.status(404).send('APK file not found');
    }

    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="app-release.apk"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Content-Length', fs.statSync(targetPath).size);

    const stream = fs.createReadStream(targetPath);
    stream.on('error', (err) => {
      if (!res.headersSent) {
        res.status(500).send('Error streaming APK: ' + err.message);
      }
    });
    stream.pipe(res);
  });

  app.get('/shri_sampurna_astrology_offline.html', (_req, res) => {
    const distHtml = path.resolve(__dirname, 'dist/index.html');
    if (!fs.existsSync(distHtml)) {
      return res.status(404).send('Offline HTML bundle not built yet.');
    }
    try {
      let html = fs.readFileSync(distHtml, 'utf8');
      const iconPath = path.resolve(__dirname, 'public/pwa-192x192.png');
      if (fs.existsSync(iconPath)) {
        const iconDataUri = `data:image/png;base64,${fs.readFileSync(iconPath).toString('base64')}`;
        html = html.split('./assets/images/logo.png').join(iconDataUri);
        html = html.split('/assets/images/logo.png').join(iconDataUri);
        html = html.split('./pwa-192x192.png').join(iconDataUri);
        html = html.split('/pwa-192x192.png').join(iconDataUri);
        html = html.split('./apple-touch-icon.png').join(iconDataUri);
        html = html.split('/apple-touch-icon.png').join(iconDataUri);
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Shri_Sampurna_Astrology_Offline.html"'
      );
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
      return res.send(html);
    } catch (err) {
      return res
        .status(500)
        .send('Error building offline HTML: ' + (err instanceof Error ? err.message : String(err)));
    }
  });

  app.get(['/api/export-project-zip', '/shri-sampurna-astrology-source.zip'], (_req, res) => {
    try {
      const zipBuffer = buildCompleteSourceZipBuffer(__dirname);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="shri-sampurna-astrology-complete-source.zip"'
      );
      res.setHeader('Content-Length', zipBuffer.length);
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      return res.send(zipBuffer);
    } catch (err) {
      return res
        .status(500)
        .send('Error creating project ZIP: ' + (err instanceof Error ? err.message : String(err)));
    }
  });

  app.get('/api/health', (_req, res) => {
    let version = 'unknown';
    try {
      const distVersion = path.resolve(__dirname, 'dist/version.json');
      const publicVersion = path.resolve(__dirname, 'public/version.json');
      const target =
        process.env.NODE_ENV === 'production' && fs.existsSync(distVersion)
          ? distVersion
          : fs.existsSync(publicVersion)
          ? publicVersion
          : distVersion;
      if (fs.existsSync(target)) {
        const parsed = JSON.parse(fs.readFileSync(target, 'utf8')) as { version?: string };
        if (parsed.version) version = parsed.version;
      }
    } catch {
      // Ignore version read error
    }
    res.json({ ok: true, service: 'shri-sampurna-astrology', version });
  });

  app.get('/api/share-status', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    let targetUrl: URL;
    try {
      targetUrl = new URL(rawUrl);
    } catch {
      return res.status(400).json({ reachable: false, status: 400, reason: 'invalid_url' });
    }

    if (
      targetUrl.protocol !== 'https:' ||
      !/^ais-pre-[a-z0-9-]+\.asia-southeast1\.run\.app$/i.test(targetUrl.hostname)
    ) {
      return res.status(400).json({ reachable: false, status: 400, reason: 'disallowed_host' });
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const probe = await fetch(targetUrl.origin + '/', {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
      });
      clearTimeout(timer);
      return res.json({
        reachable: probe.status >= 200 && probe.status < 400,
        status: probe.status,
      });
    } catch {
      return res.json({ reachable: false, status: 0, reason: 'network_error' });
    }
  });

  app.post('/api/kundli-chat', async (req, res) => {
    const body = (req.body ?? {}) as KundliChatRequest;
    const lang = typeof body.lang === 'string' ? body.lang : 'hi';
    const isHi = lang === 'hi';

    try {
      const question = typeof body.question === 'string' ? body.question.trim() : '';

      if (!question) {
        return res.status(400).json({
          error: isHi
            ? 'कृपया अपना ज्योतिषीय प्रश्न लिखें।'
            : 'Please enter a valid astrology question.',
        });
      }

      const apiKey = (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '').trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'YOUR_GEMINI_API_KEY') {
        return res.status(503).json({
          code: 'GEMINI_KEY_MISSING',
          fallbackRecommended: true,
          error: isHi
            ? 'लाइव AI कुंजी सेट नहीं है — ऑफ़लाइन ज्योतिष उत्तर सक्रिय है।'
            : 'Live AI key is not configured — switching to local Vedic answer.',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const mode: AiQuestionMode = body.mode === 'detailed' ? 'detailed' : 'quick';
      const contextJson = JSON.stringify(body.kundliContext ?? {});
      const historyTurns = Array.isArray(body.history)
        ? body.history
            .filter(
              (h): h is ChatHistoryTurn =>
                Boolean(h) &&
                (h.role === 'user' || h.role === 'assistant') &&
                typeof h.text === 'string' &&
                h.text.trim().length > 0
            )
            .slice(-4)
        : [];

      const systemInstruction = isHi
        ? `आप "श्री सम्पूर्णा एस्ट्रोलॉजी" के अनुभवी वैदिक ज्योतिषाचार्य (पराशरी, केपी एवं लाल किताब विशेषज्ञ) हैं।
केवल नीचे दिए गए जातक के वास्तविक कुंडली सारांश के आधार पर सटीक, संतुलित और बिंदुवार (point-wise) उत्तर दें।
- भाषा: केवल शुद्ध, सरल हिंदी (देवनागरी)।
- संबंधित भाव, ग्रह स्थिति (राशि/अंश/वक्री/अस्त/उच्च) व वर्तमान महादशा-अंतर्दशा का सटीक उल्लेख करें।
- अनावश्यक भय न दिखाएं; व्यावहारिक मार्गदर्शन व सरल वैदिक उपाय दें।
${
  mode === 'detailed'
    ? '- उत्तर शैली (विस्तृत विश्लेषण ~300-350 शब्द): कम से कम 5 स्पष्ट बिंदुओं में लिखें — (1) मुख्य ग्रह व संबंधित भाव, (2) वर्तमान दशा का प्रभाव, (3) अनुकूल समय व दिशा, (4) सावधानियाँ, (5) सरल वैदिक उपाय।'
    : '- उत्तर शैली (सामान्य प्रश्न ~150 शब्द): सीधे, संक्षिप्त 3-4 मुख्य बिंदुओं में सटीक निष्कर्ष और 1 छोटा उपाय बताएं।'
}

कुंडली सारांश:
${contextJson}`
        : `You are an expert Vedic astrologer (Parashari, KP & Lal Kitab) for "Shri Sampurna Astrology".
Answer strictly based on the native's compact birth chart summary below in a structured, point-wise format.
- Language: Respond strictly in ${lang === 'en' ? 'clear English' : `the user's language (${lang})`}.
- Cite exact relevant houses, planetary degrees/dignity/statuses, and the active Mahadasha-Antardasha.
- Avoid fear-mongering; provide constructive, practical Vedic guidance.
${
  mode === 'detailed'
    ? '- Style (Detailed Analysis ~300-350 words): Structure into 5 crisp bullet points covering (1) Relevant Houses & Planetary Placements, (2) Active Dasha Impact, (3) Timing & Direction, (4) Key Precautions, and (5) Practical Vedic Remedies.'
    : '- Style (Quick Question ~150 words): Give a direct, point-wise answer in 3-4 concise bullet points plus 1 simple remedy.'
}

Compact Chart Context:
${contextJson}`;

      const contents = [
        ...historyTurns.map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.text.trim() }],
        })),
        {
          role: 'user',
          parts: [{ text: question }],
        },
      ];

      const answerText = await generateKundliAnswerWithFallback(
        ai,
        contents,
        systemInstruction,
        700
      );
      return res.json({ answer: answerText });
    } catch (err) {
      console.error('[POST /api/kundli-chat] Error:', err);
      const isBusy = isBusyOrTransientError(err);
      const status = isBusy ? 503 : 500;
      return res.status(status).json({
        error: isBusy
          ? isHi
            ? 'सर्वर अभी व्यस्त है, कृपया कुछ सेकंड बाद पुनः प्रयास करें।'
            : 'Server is currently busy, please try again in a few seconds.'
          : isHi
          ? 'कुंडली एआई से उत्तर प्राप्त करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Unable to get a response right now. Please try again.',
      });
    }
  });

  app.post('/api/daily-horoscope', async (req, res) => {
    const body = (req.body ?? {}) as {
      lang?: string;
      todayDate?: string;
      kundliContext?: Record<string, unknown>;
    };
    const lang = typeof body.lang === 'string' ? body.lang : 'hi';
    const isHi = lang === 'hi';
    const todayDate =
      typeof body.todayDate === 'string' && body.todayDate.trim()
        ? body.todayDate.trim()
        : new Date().toISOString().slice(0, 10);

    try {
      if (!body.kundliContext || typeof body.kundliContext !== 'object') {
        return res.status(400).json({
          error: isHi
            ? 'दैनिक राशिफल के लिए जन्म विवरण आवश्यक है।'
            : 'Birth chart context is required for daily horoscope.',
        });
      }

      const apiKey = (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '').trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'YOUR_GEMINI_API_KEY') {
        return res.status(503).json({
          code: 'GEMINI_KEY_MISSING',
          fallbackRecommended: true,
          error: isHi
            ? 'लाइव AI कुंजी सेट नहीं है — ऑफ़लाइन गोचर राशिफल सक्रिय है।'
            : 'Live AI key is not configured — using offline Vedic Gochar forecast.',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contextJson = JSON.stringify(body.kundliContext, null, 2);
      const systemInstruction = isHi
        ? `आप "श्री सम्पूर्णा एस्ट्रोलॉजी" के वैदिक ज्योतिषी हैं।
नीचे दिए गए जातक के वास्तविक कुंडली डेटा और आज की तिथि (${todayDate}) के आधार पर आज का संक्षिप्त, सकारात्मक और सटीक दैनिक राशिफल (Daily Horoscope) प्रदान करें।
- भाषा: शुद्ध व सरल हिंदी (देवनागरी)।
- "headline": आज के दिन का 4-7 शब्दों का सार।
- "insight": चंद्र राशि, लग्न, नक्षत्र और वर्तमान महादशा/गोचर को ध्यान में रखते हुए 2 से 3 संक्षिप्त वाक्यों में आज का व्यावहारिक मार्गदर्शन (लगभग 45-65 शब्द)।
- "luckyColor": आज का शुभ रंग।
- "luckyNumber": आज का शुभ अंक (जैसे "3" या "7")।
- "remedy": 1 छोटा, सरल वैदिक उपाय या मंत्र सुझाव।`
        : `You are a Vedic astrologer for "Shri Sampurna Astrology".
Provide a concise, encouraging, and grounded Daily Horoscope insight for today (${todayDate}) based on the native's real birth chart data below.
- Language: Respond clearly in ${lang === 'en' ? 'English' : `the user's language (${lang})`}.
- "headline": A crisp 4-7 word daily theme.
- "insight": 2-3 concise sentences (around 40-60 words) referencing their Moon sign (Rashi), Lagna, Nakshatra, and active Dasha/transit energy for today.
- "luckyColor": Today's lucky color.
- "luckyNumber": Today's lucky number (1-9).
- "remedy": 1 brief, practical daily Vedic tip or mantra.`;

      const attempts: Array<{ model: string; waitBeforeMs: number }> = [
        { model: PRIMARY_MODEL, waitBeforeMs: 0 },
        { model: PRIMARY_MODEL, waitBeforeMs: RETRY_DELAY_MS },
        { model: FALLBACK_MODEL, waitBeforeMs: RETRY_DELAY_MS },
      ];

      let lastError: unknown;
      let parsed: Record<string, string> | null = null;

      for (let i = 0; i < attempts.length; i++) {
        const { model, waitBeforeMs } = attempts[i];
        if (waitBeforeMs > 0) await sleep(waitBeforeMs);
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Today's Date: ${todayDate}\nCalculated Birth Chart Context:\n${contextJson}`,
                  },
                ],
              },
            ],
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  headline: { type: Type.STRING },
                  insight: { type: Type.STRING },
                  luckyColor: { type: Type.STRING },
                  luckyNumber: { type: Type.STRING },
                  remedy: { type: Type.STRING },
                },
                required: ['headline', 'insight', 'luckyColor', 'luckyNumber', 'remedy'],
              },
            },
          });

          const rawText = (response.text || '').trim();
          if (rawText) {
            parsed = JSON.parse(rawText) as Record<string, string>;
            break;
          }
          lastError = new Error('Empty daily horoscope response');
        } catch (err) {
          lastError = err;
          if (!isBusyOrTransientError(err)) throw err;
        }
      }

      if (!parsed) throw lastError ?? new Error('Daily horoscope generation failed');

      return res.json({
        date: todayDate,
        headline: String(parsed.headline ?? ''),
        insight: String(parsed.insight ?? ''),
        luckyColor: String(parsed.luckyColor ?? ''),
        luckyNumber: String(parsed.luckyNumber ?? ''),
        remedy: String(parsed.remedy ?? ''),
      });
    } catch (err) {
      console.error('[POST /api/daily-horoscope] Error:', err);
      const isBusy = isBusyOrTransientError(err);
      return res.status(isBusy ? 503 : 500).json({
        error: isBusy
          ? isHi
            ? 'सर्वर अभी व्यस्त है, कृपया कुछ सेकंड बाद पुनः प्रयास करें।'
            : 'Server is currently busy, please try again in a few seconds.'
          : isHi
          ? 'दैनिक राशिफल प्राप्त करने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Unable to fetch your daily horoscope right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    // Prevent stale hashed /assets/*.js or *.css requests from falling through to SPA HTML
    app.use('/assets', (req, res, next) => {
      const reqPath = (req.path || '').split('?')[0];
      if (!/\.(?:js|mjs|cjs|css|map)$/i.test(reqPath)) {
        return next();
      }
      const distAsset = path.resolve(__dirname, 'dist/assets', reqPath.replace(/^\/+/, ''));
      if (fs.existsSync(distAsset)) {
        return res.sendFile(distAsset);
      }
      return res.status(404).type('text/plain').send('Asset not found');
    });

    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        etag: false,
        lastModified: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('service-worker.js') || filePath.endsWith('sw.js')) {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Service-Worker-Allowed', '/');
          } else if (filePath.endsWith('manifest.json') || filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          }
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('service-worker.js') ||
            filePath.endsWith('version.json') ||
            filePath.endsWith('manifest.json')
          ) {
            res.removeHeader('ETag');
            res.removeHeader('Last-Modified');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      if (
        /\.(?:js|mjs|cjs|ts|tsx|jsx|css|map|json|webmanifest|png|jpg|jpeg|svg|ico|webp|woff2?|apk|zip)$/i.test(
          req.path
        )
      ) {
        return res.status(404).type('text/plain').send('Not found');
      }
      res.removeHeader('ETag');
      res.removeHeader('Last-Modified');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'), {
        etag: false,
        lastModified: false,
      });
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Shri Sampurna Astrology server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
