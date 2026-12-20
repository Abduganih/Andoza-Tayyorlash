# TikuvCAD Stage 75 — AI connection hardening

## Changes
- AI proxy now checks app tokens with a constant-time comparison.
- CORS is restricted to `ALLOWED_ORIGINS` (default `null` for Android WebView file-origin requests); wildcard CORS was removed.
- Per-IP request throttling defaults to 20 requests/minute (`RATE_LIMIT_PER_MINUTE`).
- OpenAI requests time out after 45 seconds.
- The Android app no longer saves the app-to-server token in WebView local storage. Enter it when the app session starts; the endpoint URL may still be saved.
- OpenAI API key remains server-only. Default model is `gpt-6.3-astra`; change `OPENAI_MODEL` only to a model enabled for your API project.

## Server environment
```sh
export OPENAI_API_KEY='your-openai-api-key'
export APP_API_TOKEN='a-long-random-app-token'
export OPENAI_MODEL='gpt-6.3-astra'
export ALLOWED_ORIGINS='null'
export RATE_LIMIT_PER_MINUTE='20'
node server/ai-proxy.mjs
```

Deploy behind HTTPS. If you host a browser-based admin client, add its exact origin to `ALLOWED_ORIGINS`, comma-separated. Do not put `OPENAI_API_KEY` in the APK.

## Remaining limitations
- No live AI service is deployed by this source archive; server deployment and API credentials are still required.
- The executable AI-to-CAD action remains limited to the existing adult women's size-48 oversize sample. It is not a verified factory-ready pattern. Validate body measurements, ease, seam lengths and a toile before production.
- The rate limiter is in-memory and per process. For multi-instance production deployment, use a shared rate-limit store and reverse-proxy protections.
