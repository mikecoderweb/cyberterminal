import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { levels } from '../../client/src/content/recruit';
import { createApp } from './app';
import { memoryStore } from './store/memory';

// Haqiqiy bazaga tegmaydi: xotiradagi store bilan to'liq HTTP sinovi
const store = memoryStore();
const server = createApp(store, 'x'.repeat(48)).listen(0);
let base = '';
before(() => void (base = `http://localhost:${(server.address() as AddressInfo).port}/api`));
after(() => void server.close());

async function call(path: string, body?: unknown, cookie = '', method?: string) {
  const response = await fetch(base + path, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers: { 'content-type': 'application/json', cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = response.headers.get('set-cookie') ?? '';
  return { status: response.status, body: (await response.json()) as any, setCookie, cookie: setCookie.split(';')[0] };
}

const password = 'test-only-password';

/** Birinchi challenge ochilishi uchun undan oldingi barcha darslarni bajarilgan qiladi */
async function finishLessons(username: string) {
  const { id } = (await store.findByName(username))!;
  for (const lesson of levels.linux.lessons) await store.addDone(id, lesson.id);
}

test('analytics: admin only, aggregates learners and leaves admins out', async () => {
  const learner = (await call('/auth/register', { username: 'learner', password })).cookie;
  const boss = (await call('/auth/register', { username: 'boss_stats', password })).cookie;
  await store.setRole('boss_stats', 'admin');
  assert.equal((await call('/admin/analytics', undefined, learner)).status, 403);
  assert.equal((await call('/admin/analytics')).status, 401);

  await finishLessons('learner');
  const before = (await call('/admin/analytics', undefined, boss)).body;
  const solve = (who: string) => call('/progress/complete', { os: 'linux', id: 'base', commands: ['mkdir projects', 'touch projects/readme.txt'] }, who);
  await solve(learner);
  await solve(learner);
  // Admin qulfsiz: darslarni bajarmasdan ham challenge'ni yecha oladi
  assert.equal((await solve(boss)).status, 200);
  const after = (await call('/admin/analytics', undefined, boss)).body;
  assert.equal(after.totals.completed, before.totals.completed + 1);
  assert.equal(after.completions.length, 30);
  assert.equal(after.completions.at(-1).count, before.completions.at(-1).count + 1);
  assert.equal(after.signups.at(-1).count, after.totals.users);
  assert.equal(after.tasks.base, (before.tasks.base ?? 0) + 1);
  assert.ok(after.totals.activeDay >= 1);
  assert.ok(!JSON.stringify(after).includes('learner'));
});

test('admin user list has details but never password hashes', async () => {
  const admin = (await call('/auth/register', { username: 'boss_list', password })).cookie;
  await store.setRole('boss_list', 'admin');
  const { users } = (await call('/admin/users', undefined, admin)).body;
  for (const key of ['firstName', 'lastName', 'hints', 'lastSeen', 'publicProfile']) assert.ok(key in users[0], key);
  assert.ok(!JSON.stringify(users).includes('passwordHash'));
});
