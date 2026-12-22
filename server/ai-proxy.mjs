import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const APP_API_TOKEN = (process.env.APP_API_TOKEN || process.env.TIKUVCAD_APP_TOKEN || '').trim();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GROQ_API_KEY = (process.env.GROQ_API_KEY || '').trim();
const OPENROUTER_API_KEY = (process.env.OPENROUTER_API_KEY || '').trim();
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'google/gemma-4-31b-it:free';
const MAX_BODY = 32 * 1024;
const DEFAULT_ALLOWED_ORIGINS = 'null,https://andoza-tayyorlash.onrender.com,https://appassets.androidplatform.net';
const ALLOWED_ORIGINS = new Set((process.env.ALLOWED_ORIGINS || DEFAULT_ALLOWED_ORIGINS).split(',').map(x => x.trim()).filter(Boolean));
const RATE_LIMIT = Number(process.env.RATE_LIMIT_PER_MINUTE || 20);
const requestBuckets = new Map();

function tokenMatches(candidate) {
  if (!APP_API_TOKEN || typeof candidate !== 'string') return false;
  const a = Buffer.from(candidate.trim());
  const b = Buffer.from(APP_API_TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
}

function isRateLimited(ip) {
  const now = Date.now();
  const bucket = requestBuckets.get(ip) || { start: now, count: 0 };
  if (now - bucket.start >= 60_000) { bucket.start = now; bucket.count = 0; }
  bucket.count += 1;
  requestBuckets.set(ip, bucket);
  if (requestBuckets.size > 5000) {
    for (const [key, value] of requestBuckets) if (now - value.start > 60_000) requestBuckets.delete(key);
  }
  return bucket.count > RATE_LIMIT;
}

const schema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: { type: 'string' },
    action: { type: 'string', enum: ['none', 'apply_oversize48'] },
    action_reason: { type: 'string' }
  },
  required: ['reply', 'action', 'action_reason']
};

function send(res, status, data, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > MAX_BODY) {
        reject(new Error('So‘rov hajmi 32 KB dan oshdi'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(new Error('JSON formati noto‘g‘ri')); }
    });
    req.on('error', reject);
  });
}

function outputText(response) {
  if (typeof response.output_text === 'string') return response.output_text;
  for (const item of response.output || []) {
    if (item.type === 'message') {
      for (const part of item.content || []) {
        if (part.type === 'output_text' && part.text) return part.text;
      }
    }
  }
  return '';
}

async function callOpenAICompatible({ provider, url, key, model, prompt, headers = {} }) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(45_000),
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'Return only a valid JSON object with keys reply (string), action (none or apply_oversize48), action_reason (string). Answer in Uzbek Latin.' },
        { role: 'user', content: prompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${provider}: ${data.error?.message || response.status}`);
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new Error(`${provider}: bo‘sh javob`);
  return content;
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(45_000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: 'Siz TikuvCAD tikuv konstruktori yordamchisisiz. O‘zbek tilida lotin yozuvida javob bering. Faqat JSON qaytaring: {"reply":"...","action":"none","action_reason":""}. action faqat none yoki apply_oversize48 bo‘lsin.' }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Gemini: ${data.error?.message || response.status}`);
  const content = data.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('').trim();
  if (!content) throw new Error('Gemini: bo‘sh javob');
  return content;
}

async function getFreeAiReply(prompt) {
  const providers = [];
  if (GEMINI_API_KEY) providers.push(['Gemini', () => callGemini(prompt)]);
  if (GROQ_API_KEY) providers.push(['Groq', () => callOpenAICompatible({
    provider: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions',
    key: GROQ_API_KEY, model: GROQ_MODEL, prompt
  })]);
  if (OPENROUTER_API_KEY) providers.push(['OpenRouter', () => callOpenAICompatible({
    provider: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions',
    key: OPENROUTER_API_KEY, model: OPENROUTER_MODEL, prompt,
    headers: { 'HTTP-Referer': 'https://andoza-tayyorlash.onrender.com', 'X-Title': 'TikuvCAD' }
  })]);
  if (!providers.length) throw new Error('Bepul AI kalitlari sozlanmagan. Render Environment ga GEMINI_API_KEY, GROQ_API_KEY yoki OPENROUTER_API_KEY kiriting.');
  const errors = [];
  for (const [name, call] of providers) {
    try {
      const raw = await call();
      console.log('[AI] provider=' + name + ' status=success');
      return { raw, provider: name };
    } catch (error) {
      const detail = String(error.message || error).slice(0, 240);
      console.warn('[AI] provider=' + name + ' failed: ' + detail);
      errors.push(detail);
    }
  }
  throw new Error('Barcha bepul AI xizmatlari hozir javob bermadi: ' + errors.join(' | '));
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const pathname = req.url.split('?')[0];
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    console.warn('[AI] CORS rejected; origin is not allow-listed.');
    return send(res, 403, { error: 'Bu manbaga ruxsat berilmagan' });
  }
  if (req.method === 'OPTIONS') return send(res, 204, {}, origin);
  if (req.method === 'GET' && pathname === '/health') {
    return send(res, 200, {
      ok: true,
      service: 'TikuvCAD AI proxy',
      appTokenConfigured: Boolean(APP_API_TOKEN),
      freeProvidersConfigured: {
        gemini: Boolean(GEMINI_API_KEY),
        groq: Boolean(GROQ_API_KEY),
        openrouter: Boolean(OPENROUTER_API_KEY)
      },
      providerOrder: ['Gemini', 'Groq', 'OpenRouter'],
      revision: process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || 'unknown'
    }, origin);
  }
  if (req.method === 'POST') {
    console.log('[AI] POST ' + pathname + '; origin=' + (origin || '(none)'));
  }
  if (req.method !== 'POST' || !['/api/tikuvcad/assistant', '/api/tikuvcad/yordamchi'].includes(pathname)) {
    return send(res, 404, { error: 'Yo‘l topilmadi' }, origin);
  }
  const authorization = req.headers.authorization || '';
  const authorized = tokenMatches(authorization.replace(/^Bearer\s+/i, ''));
  console.log('[AI] auth=' + (authorized ? 'accepted' : 'rejected') +
    '; appTokenConfigured=' + Boolean(APP_API_TOKEN) +
    '; authorizationHeaderPresent=' + Boolean(authorization));
  if (!authorized) {
    return send(res, 401, { error: APP_API_TOKEN ? 'Ilovaga kiritilgan token Render dagi APP_API_TOKEN bilan mos emas. Ikkala qiymat aynan bir xil bo‘lishi kerak.' : 'Render serverida APP_API_TOKEN sozlanmagan.' }, origin);
  }
  if (isRateLimited(req.socket.remoteAddress || 'unknown')) return send(res, 429, { error: 'So‘rovlar limiti tugadi. Bir daqiqadan keyin qayta urinib ko‘ring.' }, origin);
  if (!GEMINI_API_KEY && !GROQ_API_KEY && !OPENROUTER_API_KEY) return send(res, 503, { error: 'Render serverida bepul AI kalitlaridan kamida bittasi sozlanmagan (GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY).' }, origin);

  try {
    const body = await readBody(req);
    const message = String(body.message || '').trim();
    if (!message || message.length > 5000) return send(res, 400, { error: 'Buyruq bo‘sh yoki 5000 belgidan uzun' }, origin);
    const context = body.context && typeof body.context === 'object' ? body.context : {};
    const safeContext = {
      current_pattern: String(context.pattern || '').slice(0, 40),
      measurement_group: String(context.type || '').slice(0, 20),
      measurements_cm: context.measurements && typeof context.measurements === 'object' ? context.measurements : {}
    };

    const prompt = [
      'Siz TikuvCAD ichidagi o‘zbek tilida ishlaydigan tikuv konstruktori yordamchisiz.',
      'Javobni o‘zbek tilida, lotin yozuvida bering.',
      'Siz CAD geometriyasini o‘zingiz chizmaysiz. Haqiqiy koordinatalarni TikuvCAD Pattern Engine hisoblaydi.',
      'O‘lchovlar va erkinlik qo‘shimchalarini taxmin qilib, tasdiqlangan deb ko‘rsatmang. Yetishmayotgan tana o‘lchovlarini so‘rang.',
      'Faqat mavjud 48-razmer oversize kofta namunasi aniq so‘ralganda action=apply_oversize48 bo‘lishi mumkin.',
      'Boshqa barcha vaziyatlarda action=none bo‘lsin. Hech qachon o‘zingiz yangi action nomi yoki geometriya buyruqlari chiqarmang.',
      '48 oversize namunasi kattalar 48 razmeri uchun mavjud sinov konstruksiyasi; ishlab chiqarishdan oldin maket va chok mosligi tekshirilishi kerak.',
      `TikuvCAD joriy konteksti: ${JSON.stringify(safeContext)}`,
      `Foydalanuvchi buyruği: ${message}`
    ].join('\n\n');

    const ai = await getFreeAiReply(prompt);
    let result;
    try { result = JSON.parse(ai.raw); }
    catch { return send(res, 502, { error: ai.provider + ' javobini JSON shaklida o‘qib bo‘lmadi' }, origin); }

    // Server-side allow-list: model cannot trigger arbitrary CAD commands.
    const isKnownPresetRequest = /48/.test(message) && /(oversize|oversayz)/i.test(message) && /(kofta|bluz|shkol)/i.test(message);
    if (result.action === 'apply_oversize48' && !isKnownPresetRequest) result.action = 'none';
    return send(res, 200, {
      reply: String(result.reply || '').slice(0, 4000),
      action: result.action === 'apply_oversize48' ? result.action : 'none',
      action_reason: String(result.action_reason || '').slice(0, 500)
    }, origin);
  } catch (error) {
    const status = error.name === 'TimeoutError' ? 504 : 400;
    return send(res, status, { error: status === 504 ? 'AI server javobi vaqtida kelmadi. Qayta urinib ko‘ring.' : (error.message || 'So‘rovni bajarib bo‘lmadi') }, origin);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TikuvCAD AI proxy listening on :${PORT}`);
  console.log('Free AI providers configured: ' + JSON.stringify({ gemini: Boolean(GEMINI_API_KEY), groq: Boolean(GROQ_API_KEY), openrouter: Boolean(OPENROUTER_API_KEY) }));
  console.log(`Allowed origins: ${[...ALLOWED_ORIGINS].join(', ') || '(server-to-server only)'}`);
});
