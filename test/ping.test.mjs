import assert from 'node:assert/strict';
import test from 'node:test';
import { ping } from '../ping.mjs';

const token = 'edb4ede8-a544-4428-88e6-c4d9522a21dd';
const short = 'https://hc.upwatchly.com/' + token + '/ping';
const direct = 'https://api.upwatchly.com/public/healthchecks/' + token + '/ping';
const noWait = async () => {};

test('both dashboard URLs send a GET directly to HTTPS ingest', async t => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }));
  await ping(short);
  await ping(direct);
  assert.equal(api.mock.callCount(), 2);
  for (const { arguments: [url, init] } of api.mock.calls) {
    assert.equal(url, direct);
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'manual');
    assert.equal(init.cache, 'no-store');
    assert.ok(init.signal instanceof AbortSignal);
  }
});

test('invalid origins, paths and protocols are rejected without sending the token', async t => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }));
  for (const url of [undefined, '', short.replace('https:', 'http:'), short + '?a=b',
    short.replace('.com/', '.com.example/'), short.replace(token, '../' + token), short.replace(token, 'bad')]) {
    await assert.rejects(ping(url), /ping-url/);
  }
  assert.equal(api.mock.callCount(), 0);
});

test('retries a transient network error and outage', async t => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }));
  api.mock.mockImplementationOnce(async () => { throw new Error(short); }, 0);
  api.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }), 1);
  await ping(short, noWait);
  assert.equal(api.mock.callCount(), 3);
});

test('never includes private URLs in errors, even after retry exhaustion', async t => {
  const api = t.mock.method(globalThis, 'fetch', async () => { throw new Error(short); });
  await assert.rejects(ping(short, noWait), e => /three attempts/.test(e.message) && !e.message.includes(token));
  assert.equal(api.mock.callCount(), 3);
});

test('no redirect, client error or missing acknowledgement counts as success', async t => {
  const replies = [Response.redirect('https://example.org'), new Response(short, { status: 404 }),
    Response.json({ ok: false }), new Response('html')];
  const api = t.mock.method(globalThis, 'fetch', async () => replies.shift());
  for (let i = 0; i < 4; i++) await assert.rejects(ping(short, noWait), e => !e.message.includes(token));
  assert.equal(api.mock.callCount(), 4);
});
