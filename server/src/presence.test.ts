import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './app';
import { ONLINE_MS, createPresence } from './presence';
import { memoryStore } from './store/memory';

test('counts guests and accounts, and forgets people who left', () => {
  let time = Date.parse('2026-01-10T08:00:00Z');
  const presence = createPresence(() => time);
  presence.ping('visitor-1', '', true);
  presence.ping('visitor-2', '', false);
  presence.ping('visitor-3', 'ali', true);
  // Ikkinchi qurilma: o'sha odam
  presence.ping('visitor-4', 'ali', false);
  let now = presence.summary();
  assert.deepEqual([now.online, now.accounts, now.guests, now.working, now.workingGuests], [3, 1, 2, 2, 1]);

  // Mehmon akkauntga kirsa ikki marta sanalmaydi
  presence.ping('visitor-2', 'vali', false);
  now = presence.summary();
  assert.deepEqual([now.online, now.guests, now.today, now.todayGuests], [3, 1, 3, 1]);

  time += ONLINE_MS + 1;
  now = presence.summary();
  assert.deepEqual([now.online, now.today], [0, 3]);
  // Ertasi kuni hisob noldan
  time += 24 * 60 * 60 * 1000;
  assert.equal(presence.summary().today, 0);
});

test('guests can report presence, only an admin can read it', async (t) => {
  const store = memoryStore();
  const server = createApp(store, 'x'.repeat(40)).listen(0);
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  let cookie = '';
  const post = async (path: string, body: unknown) => {
    const response = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    return response.status;
  };
  const read = () => fetch(`${base}/admin/presence`, { headers: { cookie } });

  assert.equal(await post('/presence', { id: 'guest-visitor-1', working: true }), 204);
  assert.equal(await post('/presence', { id: '<bad>' }), 400);
  assert.equal((await read()).status, 401);
  await post('/auth/register', { username: 'boss', password: 'password-123' });
  assert.equal((await read()).status, 403);
  await store.setRole('boss', 'admin');
  assert.equal(await post('/presence', { id: 'boss-browser-1', working: false }), 204);
  const summary = (await (await read()).json()) as { online: number; guests: number; working: number };
  assert.deepEqual([summary.online, summary.guests, summary.working], [2, 1, 1]);
});
