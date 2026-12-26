import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createApp } from './app';
import { createFunnelGate, funnelDay, lastDays, trackedSignups } from './funnel';
import { memoryStore } from './store/memory';

const store = memoryStore();
const server = createApp(store, 'x'.repeat(48)).listen(0);
let base = '';
before(() => void (base = `http://localhost:${(server.address() as AddressInfo).port}/api`));
after(() => void server.close());

const post = (path: string, body: unknown, cookie = '') =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });

test('funnel: counts each visitor once per step per day, rejects junk', async () => {
  assert.equal((await post('/funnel', { id: 'visitor-aaaa1', step: 'visit' })).status, 204);
  assert.equal((await post('/funnel', { id: 'visitor-aaaa1', step: 'visit' })).status, 204); // takror sanalmaydi
  assert.equal((await post('/funnel', { id: 'visitor-bbbb2', step: 'visit' })).status, 204);
  assert.equal((await post('/funnel', { id: 'visitor-aaaa1', step: 'command' })).status, 204);
  assert.equal((await post('/funnel', { id: 'x', step: 'visit' })).status, 400);
  assert.equal((await post('/funnel', { id: 'visitor-aaaa1', step: 'hack' })).status, 400);
  const today = lastDays(1)[0];
  assert.deepEqual((await store.funnelDays([today]))[today], { visit: 2, command: 1 });
});

test('funnel: admin only, no personal data in the answer', async () => {
  assert.equal((await fetch(`${base}/admin/funnel`)).status, 401);
  const register = await post('/auth/register', { username: 'plain_user', password: 'test-only-password' });
  const cookie = (register.headers.get('set-cookie') ?? '').split(';')[0];
  assert.equal((await fetch(`${base}/admin/funnel`, { headers: { cookie } })).status, 403);
  await store.setRole('plain_user', 'admin');
  const res = await fetch(`${base}/admin/funnel`, { headers: { cookie } });
  const body = (await res.json()) as { days: Record<string, unknown>[] };
  assert.equal(body.days.length, 30);
  assert.deepEqual(Object.keys(body.days[0]).sort(), ['command', 'day', 'signup', 'task', 'visit']);
  assert.ok(!JSON.stringify(body).includes('visitor-'));
});

test('funnel: splits by device and source, ignores unknown values', async () => {
  await post('/funnel', { id: 'visitor-cccc3', step: 'visit', device: 'mobile', source: 'telegram' });
  await post('/funnel', { id: 'visitor-dddd4', step: 'visit', device: 'fridge', source: 'https://evil.example' });
  const today = lastDays(1)[0];
  const row = (await store.funnelDays([today]))[today];
  assert.equal(row['visit@mobile'], 1);
  assert.equal(row['visit@telegram'], 1);
  assert.deepEqual(Object.keys(row).filter((key) => key.includes('@')).sort(), ['visit@mobile', 'visit@telegram']);
});

test('funnel gate resets at midnight Tashkent time', () => {
  let time = Date.UTC(2026, 11, 20, 18, 0); // 23:00 Toshkent
  const gate = createFunnelGate(() => time);
  assert.equal(gate.first('abcdefgh', 'visit'), '2026-12-20');
  assert.equal(gate.first('abcdefgh', 'visit'), null);
  time += 2 * 60 * 60 * 1000; // 01:00 ertasi kuni
  assert.equal(gate.first('abcdefgh', 'visit'), '2026-12-21');
  assert.equal(funnelDay(Date.UTC(2026, 11, 20, 19, 30)), '2026-12-21');
});

test('funnel: signups before visit tracking started are not counted', () => {
  const days = ['2026-12-19', '2026-12-20', '2026-12-21'];
  const signups = new Map([['2026-12-19', 7], ['2026-12-21', 2]]);
  assert.deepEqual(trackedSignups(days, { '2026-12-20': { visit: 5 } }, signups), [0, 0, 2]);
  assert.deepEqual(trackedSignups(days, {}, signups), [0, 0, 0]);
});
