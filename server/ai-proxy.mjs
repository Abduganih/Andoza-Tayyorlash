import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const APP_API_TOKEN = (process.env.APP_API_TOKEN || process.env.TIKUVCAD_APP_TOKEN || '').trim();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const OPENROUTER_API_KEY = (process.env.OPENROUTER_API_KEY || '').trim();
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
    action: { type: 'string', enum: ['none', 'apply_oversize48', 'build_pattern'] },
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
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-TikuvCAD-Model';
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

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(45_000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: 'Siz TikuvCAD tikuv konstruktori yordamchisisiz. O‘zbek tilida lotin yozuvida javob bering. Faqat JSON qaytaring: {"reply":"...","action":"none","action_reason":""}. action faqat none, apply_oversize48 yoki build_pattern bo‘lsin; build_pattern uchun action_reason ichida faqat libos, yubka, shim, yeng, yoqa yoki shirt kalitini yozing. Erkaklar klassik ko‘ylagi so‘ralsa, mavjud mustaqil erkaklar ko‘ylagi konstruksiyasi borligini ayting, action=build_pattern va action_reason=shirt qaytaring. O‘lchovlar yo‘q yoki namuna qiymatlari bo‘lsa, ularni foydalanuvchidan tasdiqlashni so‘rang; o‘lchovlarni to‘qib chiqarmang. Konstruksiya hozir boshlang‘ich draft, ishlab chiqarishga tayyor deb aytmang.' }] },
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

const OPENROUTER_MODELS = {
  chatgpt: 'openai/gpt-4o-mini',
  claude: 'anthropic/claude-3.5-haiku',
  meta: 'meta-llama/llama-3.3-70b-instruct',
  copilot: 'microsoft/phi-4',
  deepseek: 'deepseek/deepseek-chat',
  grok: 'x-ai/grok-3-mini',
  perplexity: 'perplexity/sonar'
};
async function callOpenRouter(prompt, model) {
  if (!OPENROUTER_API_KEY) throw new Error('Bu model uchun serverda OPENROUTER_API_KEY sozlanmagan.');
  const modelId = OPENROUTER_MODELS[model];
  if (!modelId) throw new Error('Tanlangan AI modeli qo‘llab-quvvatlanmaydi.');
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    signal: AbortSignal.timeout(45_000), method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + OPENROUTER_API_KEY, 'HTTP-Referer': 'https://andoza-tayyorlash.onrender.com', 'X-Title': 'TikuvCAD' },
    body: JSON.stringify({ model: modelId, temperature: 0.3, messages: [
      { role: 'system', content: 'Siz TikuvCAD tikuv konstruktori yordamchisisiz. O‘zbek tilida lotin yozuvida javob bering. Faqat JSON qaytaring: {"reply":"...","action":"none","action_reason":""}. action faqat none, apply_oversize48 yoki build_pattern bo‘lsin; build_pattern uchun action_reason: libos, yubka, shim, yeng, yoqa yoki shirt. Erkaklar klassik ko‘ylagi so‘ralsa shirt actionini tanlang. O‘lchovlarni to‘qimang; erkaklar ko‘ylagi boshlang‘ich draft, ishlab chiqarishga tayyor deb aytmang.' },
      { role: 'user', content: prompt }
    ] })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('OpenRouter: ' + (data.error?.message || response.status));
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenRouter bo‘sh javob qaytardi');
  return content;
}
async function getFreeAiReply(prompt) {
  if (!GEMINI_API_KEY) throw new Error('Gemini API kaliti sozlanmagan. Render Environment ga GEMINI_API_KEY kiriting.');
  const raw = await callGemini(prompt);
  console.log('[AI] provider=Gemini status=success');
  return { raw, provider: 'Gemini' };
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
      freeProvidersConfigured: { gemini: Boolean(GEMINI_API_KEY), openrouter: Boolean(OPENROUTER_API_KEY) },
      providerOrder: ['Gemini', 'OpenRouter'],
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
  const selectedModel = String((req.headers['x-tikuvcad-model'] || 'gemini')).toLowerCase();
  if (selectedModel !== 'gemini' && !OPENROUTER_MODELS[selectedModel]) return send(res, 400, { error: 'AI modeli noto‘g‘ri tanlangan.' }, origin);
  if (selectedModel === 'gemini' && !GEMINI_API_KEY) return send(res, 503, { error: 'Render serverida GEMINI_API_KEY sozlanmagan.' }, origin);
  if (selectedModel !== 'gemini' && !OPENROUTER_API_KEY) return send(res, 503, { error: 'Tanlangan model uchun Render Environment ga OPENROUTER_API_KEY qo‘shish kerak.' }, origin);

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
      'Siz TikuvCAD ilovasining universal AI yordamchisisiz. Foydalanuvchining turli mavzudagi savollari va topshiriqlariga yordam bering.',
      'Javob tilini foydalanuvchi ishlatgan tilga moslang; o‘zbekcha bo‘lsa lotin yozuvida, sodda va aniq yozing.',
      'Siz tikuvchilik, kiyim konstruksiyasi, andoza, o‘lchov, gradatsiya, mato sarfi, bichish, texnologiya va CAD bo‘yicha mutaxassissiz. Shuningdek tarjima, matn yozish, tushuntirish, reja, hisob-kitob va umumiy savollarga ham yordam bering.',
      'Foydalanuvchining niyatini tushuning. Andoza so‘ralsa kiyim turi, model, razmer va yetishmayotgan tana o‘lchovlarini bittalab yoki ixcham ro‘yxatda so‘rang. Agar o‘lchovlar berilgan bo‘lsa ularni qayta so‘ramang.',
      'Muhim cheklov: CAD geometriyasini faqat ilovadagi Pattern Engine hisoblaydi. Siz matn orqali yangi koordinatalarni o‘ylab topib, haqiqiy chizma tayyor bo‘ldi deb aytmang. Hozirda 48 oversize kofta va boshlang‘ich erkaklar klassik ko‘ylagi draft modullari CADga yuborilishi mumkin; erkaklar ko‘ylagi hali ishlab chiqarish uchun tasdiqlanmagan.',
      'Agar foydalanuvchi aynan mavjud 48-razmer oversize kofta andozasini tayyorlashni yoki chizishni so‘rasa, action=apply_oversize48 qaytaring va mavjud namunani CAD oynasiga joylash tugmasini bosishni ayting.',
      'Agar foydalanuvchi erkaklar klassik ko‘ylagini CADga chizishni so‘rasa, action=build_pattern va action_reason=shirt qaytaring. Ilova erkaklar ko‘ylagi uchun mustaqil boshlang‘ich draft konstruksiyasiga ega; u erkaklar o‘lchovlaridan foydalanadi, old/orqa bo‘lak, koketka, yeng, yoqa, stoyka, manjet, planka va cho‘ntakni alohida chiqaradi. Erkaklar o‘lchovlari namunaviy bo‘lsa, foydalanuvchidan tekshirishni so‘rang. Bu modulning yeng boshi va qo‘ltiq yoy uzunligi tekshiriladi, ammo yoqa/manjet tutashuvi, chok haqi va gradatsiya hali ishlab chiqarish darajasida tasdiqlanmagan. Agar foydalanuvchi libos, yubka, shim, yeng yoki yoqa andozasini CADga chizishni so‘rasa, tegishli action_reason kalitini ishlating. Boshqa murakkab model uchun mavjud konstruktorni bor deb ko‘rsatmang.',
      'Tana o‘lchovlari, erkinlik qo‘shimchalari va standartlarni taxmin qilmang. Taxmin ishlatsangiz uni taxmin deb belgilang. Ishlab chiqarishga tayyorlikni tekshirilmagan holda va’da qilmang.',
      '48 oversize namunasi kattalar 48 razmeri uchun mavjud sinov konstruksiyasi; ishlab chiqarishdan oldin o‘lchov, maket va chok mosligi tekshirilishi kerak.',
      `TikuvCAD joriy konteksti: ${JSON.stringify(safeContext)}`,
      `Foydalanuvchi topshirig‘i: ${message}`
    ].join('\n\n');

    const ai = selectedModel === 'gemini' ? await getFreeAiReply(prompt) : { raw: await callOpenRouter(prompt, selectedModel), provider: selectedModel };
    let result;
    try { result = JSON.parse(ai.raw); }
    catch { return send(res, 502, { error: ai.provider + ' javobini JSON shaklida o‘qib bo‘lmadi' }, origin); }

    // Server-side allow-list: model cannot trigger arbitrary CAD commands.
    const isKnownPresetRequest = /48/.test(message) && /(oversize|oversayz)/i.test(message) && /(kofta|bluz|shkol)/i.test(message);
    const isMensShirtRequest = /(erkak|mens|men's).{0,100}(ko.?ylak|shirt)|(ko.?ylak|shirt).{0,100}(erkak|mens|men's)/i.test(message);
    // Deterministic allow-listed routing for pattern engines that actually exist in the app.
    if (isMensShirtRequest) {
      result.action = 'build_pattern';
      result.action_reason = 'shirt';
      if (!String(result.reply || '').trim() || /mavjud emas|modul.*yetishmay|chiza olmayman/i.test(String(result.reply))) {
        result.reply = 'Erkaklar klassik ko‘ylagi uchun boshlang‘ich konstruksiya moduli topildi. Ilova erkaklar o‘lchovlari namunasini yuklaydi; o‘lchovlarni tekshirib, o‘zingiznikiga almashtiring. So‘ng andozani hisoblash tugmasi orqali CADga yuboring. Bu hali ishlab chiqarishga tasdiqlangan andoza emas.';
      }
    } else if (isKnownPresetRequest) {
      result.action = 'apply_oversize48';
      result.action_reason = 'Mavjud 48-razmer oversize kofta konstruksiyasini Pattern Engine hisoblab, CAD oynasiga joylaydi.';
      if (!String(result.reply || '').trim() || /koordinatalarni.*berolmayman|json.*berolmayman/i.test(String(result.reply))) {
        result.reply = '48-razmer oversize kofta uchun mavjud namunaviy konstruksiya topildi. Uni CAD oynasiga joylash uchun quyidagi tugmani bosing. Bu sinov namunasi; bichishdan oldin o‘lchov va chok mosligini tekshiring.';
      }
    } else if (result.action === 'apply_oversize48') {
      result.action = 'none';
    }
    return send(res, 200, {
      reply: String(result.reply || '').slice(0, 4000),
      action: ['apply_oversize48','build_pattern'].includes(result.action) ? result.action : 'none',
      action_reason: String(result.action_reason || '').slice(0, 500)
    }, origin);
  } catch (error) {
    const status = error.name === 'TimeoutError' ? 504 : 400;
    return send(res, status, { error: status === 504 ? 'AI server javobi vaqtida kelmadi. Qayta urinib ko‘ring.' : (error.message || 'So‘rovni bajarib bo‘lmadi') }, origin);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TikuvCAD AI proxy listening on :${PORT}`);
  console.log('Gemini AI configured: ' + Boolean(GEMINI_API_KEY));
  console.log('OpenRouter configured: ' + Boolean(OPENROUTER_API_KEY));
  console.log(`Allowed origins: ${[...ALLOWED_ORIGINS].join(', ') || '(server-to-server only)'}`);
});
