/**
 * Browser fallback for static Vercel / Netlify SPA deployments when the Express
 * server routes (/api/kundli-chat, /api/daily-horoscope) are unavailable.
 * Inside Google AI Studio (or Node server), /api/* is always used first.
 */

export interface BrowserChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface BrowserDailyHoroscopeResult {
  date: string;
  headline: string;
  insight: string;
  luckyColor: string;
  luckyNumber: string;
  remedy: string;
}

const PLACEHOLDER_KEYS = new Set([
  '',
  'MY_GEMINI_API_KEY',
  'YOUR_GEMINI_API_KEY',
  'undefined',
  'null',
]);

export function getClientGeminiApiKey(): string {
  const fromVite =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY
      ? String(import.meta.env.VITE_GEMINI_API_KEY).trim()
      : '';
  if (fromVite && !PLACEHOLDER_KEYS.has(fromVite)) {
    return fromVite;
  }

  const fromProcess =
    typeof process !== 'undefined' && process?.env?.GEMINI_API_KEY
      ? String(process.env.GEMINI_API_KEY).trim()
      : '';
  if (fromProcess && !PLACEHOLDER_KEYS.has(fromProcess)) {
    return fromProcess;
  }

  return '';
}

const CHAT_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;

export async function callGeminiChatFromBrowser(params: {
  question: string;
  lang: string;
  mode: 'quick' | 'detailed';
  history: BrowserChatTurn[];
  kundliContext: Record<string, unknown>;
}): Promise<string | null> {
  const apiKey = getClientGeminiApiKey();
  if (!apiKey) return null;

  const isHi = params.lang === 'hi';
  const contextJson = JSON.stringify(params.kundliContext ?? {});
  const systemInstruction = isHi
    ? `आप "श्री सम्पूर्णा एस्ट्रोलॉजी" के अनुभवी वैदिक ज्योतिषाचार्य (पराशरी, केपी एवं लाल किताब विशेषज्ञ) हैं।
केवल नीचे दिए गए जातक के वास्तविक कुंडली सारांश के आधार पर सटीक, संतुलित और बिंदुवार (point-wise) उत्तर दें।
- भाषा: केवल शुद्ध, सरल हिंदी (देवनागरी)।
- संबंधित भाव, ग्रह स्थिति (राशि/अंश/वक्री/अस्त/उच्च) व वर्तमान महादशा-अंतर्दशा का सटीक उल्लेख करें।
- अनावश्यक भय न दिखाएं; व्यावहारिक मार्गदर्शन व सरल वैदिक उपाय दें।
${
  params.mode === 'detailed'
    ? '- उत्तर शैली (विस्तृत विश्लेषण ~300-350 शब्द): कम से कम 5 स्पष्ट बिंदुओं में लिखें — (1) मुख्य ग्रह व संबंधित भाव, (2) वर्तमान दशा का प्रभाव, (3) अनुकूल समय व दिशा, (4) सावधानियाँ, (5) सरल वैदिक उपाय।'
    : '- उत्तर शैली (सामान्य प्रश्न ~150 शब्द): सीधे, संक्षिप्त 3-4 मुख्य बिंदुओं में सटीक निष्कर्ष और 1 छोटा उपाय बताएं।'
}

कुंडली सारांश:
${contextJson}`
    : `You are an expert Vedic astrologer (Parashari, KP & Lal Kitab) for "Shri Sampurna Astrology".
Answer strictly based on the native's compact birth chart summary below in a structured, point-wise format.
- Language: Respond strictly in ${params.lang === 'en' ? 'clear English' : `the user's language (${params.lang})`}.
- Cite exact relevant houses, planetary degrees/dignity/statuses, and the active Mahadasha-Antardasha.
- Avoid fear-mongering; provide constructive, practical Vedic guidance.
${
  params.mode === 'detailed'
    ? '- Style (Detailed Analysis ~300-350 words): Structure into 5 crisp bullet points covering (1) Relevant Houses & Planetary Placements, (2) Active Dasha Impact, (3) Timing & Direction, (4) Key Precautions, and (5) Practical Vedic Remedies.'
    : '- Style (Quick Question ~150 words): Give a direct, point-wise answer in 3-4 concise bullet points plus 1 simple remedy.'
}

Compact Chart Context:
${contextJson}`;

  const contents = [
    ...params.history.slice(-4).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text.trim() }],
    })),
    {
      role: 'user',
      parts: [{ text: params.question.trim() }],
    },
  ];

  for (const model of CHAT_FALLBACK_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: { maxOutputTokens: 700 },
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('')
          .trim() || '';
      if (text) return text;
    } catch {
      // Try next fallback model
    }
  }
  return null;
}

export async function callGeminiDailyHoroscopeFromBrowser(params: {
  lang: string;
  todayDate: string;
  kundliContext: Record<string, unknown>;
}): Promise<BrowserDailyHoroscopeResult | null> {
  const apiKey = getClientGeminiApiKey();
  if (!apiKey) return null;

  const isHi = params.lang === 'hi';
  const contextJson = JSON.stringify(params.kundliContext ?? {}, null, 2);
  const systemInstruction = isHi
    ? `आप "श्री सम्पूर्णा एस्ट्रोलॉजी" के वैदिक ज्योतिषी हैं।
नीचे दिए गए जातक के वास्तविक कुंडली डेटा और आज की तिथि (${params.todayDate}) के आधार पर आज का संक्षिप्त, सकारात्मक और सटीक दैनिक राशिफल प्रदान करें।
- भाषा: शुद्ध व सरल हिंदी (देवनागरी)।
- JSON फ़ील्ड: headline, insight, luckyColor, luckyNumber, remedy.`
    : `You are a Vedic astrologer for "Shri Sampurna Astrology".
Provide a concise, encouraging, and grounded Daily Horoscope insight for today (${params.todayDate}) based on the native's real birth chart data.
- Language: ${params.lang === 'en' ? 'English' : params.lang}.
- JSON fields: headline, insight, luckyColor, luckyNumber, remedy.`;

  for (const model of ['gemini-4-hydrogen', 'gemini-2.5-flash', 'gemini-3.5-flash-lite'] as const) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Today's Date: ${params.todayDate}\nCalculated Birth Chart Context:\n${contextJson}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                headline: { type: 'STRING' },
                insight: { type: 'STRING' },
                luckyColor: { type: 'STRING' },
                luckyNumber: { type: 'STRING' },
                remedy: { type: 'STRING' },
              },
              required: ['headline', 'insight', 'luckyColor', 'luckyNumber', 'remedy'],
            },
          },
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('')
          .trim() || '';
      if (!rawText) continue;
      const parsed = JSON.parse(rawText) as Record<string, string>;
      return {
        date: params.todayDate,
        headline: String(parsed.headline ?? ''),
        insight: String(parsed.insight ?? ''),
        luckyColor: String(parsed.luckyColor ?? ''),
        luckyNumber: String(parsed.luckyNumber ?? ''),
        remedy: String(parsed.remedy ?? ''),
      };
    } catch {
      // Try next model
    }
  }
  return null;
}
