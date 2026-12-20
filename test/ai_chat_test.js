'use strict';
const assert = require('node:assert/strict');
const handler = require('../api/chat.js');

function responseMock() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    ended: false,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
    end() { this.ended = true; return this; }
  };
}

async function run() {
  const original = {
    token: process.env.TIKUVCAD_APP_TOKEN,
    key: process.env.OPENAI_API_KEY,
    origins: process.env.TIKUVCAD_ALLOWED_ORIGINS
  };
  delete process.env.TIKUVCAD_APP_TOKEN;
  delete process.env.OPENAI_API_KEY;
  const methodRes = responseMock();
  await handler({ method: 'GET', headers: {} }, methodRes);
  assert.equal(methodRes.statusCode, 405, 'GET requests must be rejected');

  const missingConfig = responseMock();
  await handler({ method: 'POST', headers: { 'x-tikuvcad-token': 'x' }, body: { messages: [{ role: 'user', content: 'Salom' }] } }, missingConfig);
  assert.equal(missingConfig.statusCode, 503, 'missing server token must be reported');

  process.env.TIKUVCAD_APP_TOKEN = 'test-token';
  const unauthorized = responseMock();
  await handler({ method: 'POST', headers: { 'x-tikuvcad-token': 'wrong' }, body: { messages: [{ role: 'user', content: 'Salom' }] } }, unauthorized);
  assert.equal(unauthorized.statusCode, 401, 'wrong app token must be rejected');

  const missingKey = responseMock();
  await handler({ method: 'POST', headers: { 'x-tikuvcad-token': 'test-token' }, body: { messages: [{ role: 'user', content: 'Salom' }] } }, missingKey);
  assert.equal(missingKey.statusCode, 503, 'missing OpenAI key must be reported');

  if (original.token === undefined) delete process.env.TIKUVCAD_APP_TOKEN; else process.env.TIKUVCAD_APP_TOKEN = original.token;
  if (original.key === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = original.key;
  if (original.origins === undefined) delete process.env.TIKUVCAD_ALLOWED_ORIGINS; else process.env.TIKUVCAD_ALLOWED_ORIGINS = original.origins;
  console.log('AI chat API tests: OK');
}
run().catch(function (error) { console.error(error); process.exitCode = 1; });
