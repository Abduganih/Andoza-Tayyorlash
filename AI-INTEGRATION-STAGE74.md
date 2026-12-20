# TikuvCAD Stage 74 — internal AI assistant

## What changed
- Added an internal AI Constructor chat panel in the existing AI tab.
- Added backend URL and app-token settings (stored in Android WebView local storage).
- Added a safe local shortcut that runs the existing 48 oversize pattern generator and imports its SVG into the existing CAD workbench.
- Added a server-side OpenAI Responses API proxy. The OpenAI key is never stored in the APK.
- The model can only request the allow-listed `apply_oversize48` action. The app does not accept arbitrary model-generated CAD geometry.

## Start the proxy on a trusted server
Requires Node.js 20+ (built-in `fetch`). Set environment variables on the server, never in the Android app:

```sh
export OPENAI_API_KEY='your-openai-api-key'
export APP_API_TOKEN='a-long-random-app-token'
export OPENAI_MODEL='gpt-6.3-astra'
node server/ai-proxy.mjs
```

The endpoint is `https://YOUR-HOST/api/tikuvcad/assistant` after HTTPS/reverse-proxy setup. In TikuvCAD → AI, enter that URL and the `APP_API_TOKEN` value.

Do not expose this proxy publicly without HTTPS, a strong app token, rate limiting, request logging, and cost limits. `APP_API_TOKEN` is an app-to-server access token, not the OpenAI key.

## Current limits
- The internal ChatGPT connection requires the proxy to be deployed and configured; this source archive does not contain a live API key or hosted endpoint.
- The only executable AI-to-CAD action in this stage is the existing 48 oversize sample. Other AI replies remain advisory until each pattern type has a deterministic, tested Pattern Engine implementation and an allow-listed action.
- The existing 48 oversize pattern is a draft/sample, not a certified production pattern. Confirm body measurements, ease, seam lengths, and toile fit before cutting fabric.
