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

async function call(path: string, body?: unknown, cookie = '', method?: string, ip?: string) {
  const response = await fetch(base + path, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers: { 'content-type': 'application/json', cookie, ...(ip ? { 'x-forwarded-for': ip } : {}) },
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
let cookie = '';

test('register validates input and sets a safe cookie', async () => {
  assert.equal((await call('/auth/register', { username: 'a', password })).status, 400);
  assert.equal((await call('/auth/register', { username: 'tester', password: 'short' })).status, 400);
  assert.equal((await call('/auth/register', { username: { $ne: null }, password })).status, 400);
  const created = await call('/auth/register', { username: 'tester', password });
  assert.equal(created.status, 201);
  assert.match(created.setCookie, /HttpOnly/);
  assert.match(created.setCookie, /SameSite=Strict/);
  assert.equal(created.body.user.passwordHash, undefined);
  assert.equal((await call('/auth/register', { username: 'TESTER', password })).status, 409);
});

test('login, me and logout', async () => {
  assert.equal((await call('/auth/login', { username: 'tester', password: 'wrong-password' })).status, 401);
  assert.equal((await call('/auth/login', { username: 'nobody', password })).status, 401);
  cookie = (await call('/auth/login', { username: 'tester', password })).cookie;
  assert.equal((await call('/auth/me', undefined, cookie)).body.user.username, 'tester');
  assert.equal((await call('/auth/me')).body.user, null);
  assert.equal((await call('/auth/me', undefined, 'session=forged.token.value')).body.user, null);
  assert.match((await call('/auth/logout', {})).setCookie, /Expires=Thu, 01 Jan 1970/);
});

test('progress is accepted only when the replayed commands solve the task', async () => {
  const complete = (id: string, commands: unknown, as = cookie) => call('/progress/complete', { os: 'linux', id, commands }, as);
  assert.equal((await complete('pwd', ['pwd'], '')).status, 401);
  assert.equal((await complete('pwd', ['ls'])).status, 422);
  assert.equal((await complete('pwd', [])).status, 422);
  // Oldingisi bajarilmagan vazifa yopiq, yechim to'g'ri bo'lsa ham
  assert.equal((await complete('base', ['mkdir projects', 'touch projects/readme.txt'])).status, 403);
  assert.equal((await complete('nope', ['pwd'])).status, 400);
  const ok = await complete('pwd', ['pwd']);
  assert.equal(ok.body.user.xp, 20);
  assert.equal((await complete('pwd', ['pwd'])).body.user.xp, 20);
  assert.equal((await complete('ls', ['ls -a'])).body.user.xp, 40);
});

test('hostile command logs stay bounded', async () => {
  const started = Date.now();
  const bombs = [
    ['export A=aaaaaaaaaaaaaaaaaaaa', ...Array(40).fill('export A=$A$A$A$A')],
    ['echo aaaaaaaaaaaaaaaaaaaa > g', ...Array(40).fill('cat g g g g>g;cat g g g g>g;cat g g g g>g;cat g g g g>g')],
    ['mkdir d', ...Array(60).fill('cp -r d d/x;cp -r d d/y;cp -r d d/z')],
    [`touch ${'a'.repeat(150)}`, 'find . -name "*a*a*a*a*a*a*a*a*a*b"', 'ls *a*a*a*b'],
  ];
  for (const commands of bombs) {
    assert.equal((await call('/progress/complete', { os: 'linux', id: 'cd', commands }, cookie)).status, 422);
  }
  assert.ok(Date.now() - started < 8000);
});

test('hints', async () => {
  assert.equal((await call('/progress/hint', { os: 'linux', id: 'pwd' }, cookie)).status, 400);
  let user;
  for (let i = 0; i < 4; i++) user = (await call('/progress/hint', { os: 'linux', id: 'base' }, cookie)).body.user;
  assert.equal(user.hints.base, 2);
});

test('admin routes are closed to everyone but admins', async () => {
  const user = (await call('/auth/register', { username: 'victim', password })).cookie;
  assert.equal((await call('/admin/users')).status, 401);
  assert.equal((await call('/admin/users', undefined, user)).status, 403);
  assert.equal((await call('/admin/users/1', undefined, user, 'DELETE')).status, 403);
  assert.equal((await call('/auth/register', { username: 'sneaky', password, role: 'admin' })).body.user.role, 'user');
});

test('admin can list, reset and delete ordinary users only', async () => {
  await store.setRole('tester', 'admin');
  const list = (await call('/admin/users', undefined, cookie)).body;
  assert.equal(list.total, 3);
  assert.ok(list.users.every((u: any) => u.passwordHash === undefined));
  const id = (name: string) => list.users.find((u: any) => u.username === name).id;

  assert.equal((await call(`/admin/users/${id('tester')}`, undefined, cookie, 'DELETE')).status, 403);
  assert.equal((await call(`/admin/users/${id('tester')}/role`, { role: 'user' }, cookie)).status, 403);
  assert.equal((await call('/admin/users/999', {}, cookie, 'DELETE')).status, 404);

  const victim = (await call('/auth/login', { username: 'victim', password })).cookie;
  await call('/progress/complete', { os: 'linux', id: 'pwd', commands: ['pwd'] }, victim);
  assert.equal((await call(`/admin/users/${id('victim')}/reset`, {}, cookie)).status, 200);
  assert.equal((await call('/auth/me', undefined, victim)).body.user.xp, 0);
  assert.equal((await call(`/admin/users/${id('victim')}`, undefined, cookie, 'DELETE')).status, 200);
  assert.equal((await call('/auth/me', undefined, victim)).body.user, null);

  await store.setRole('tester', 'user');
  assert.equal((await call('/admin/users', undefined, cookie)).status, 403);
});

test('admin manages accounts, and password changes end old sessions', async () => {
  const boss = (await call('/auth/register', { username: 'boss', password })).cookie;
  await store.setRole('boss', 'admin');
  assert.equal((await call('/progress/complete', { os: 'linux', id: 'rm', commands: ['rm virus.sh'] }, boss)).status, 200);
  assert.equal((await call('/progress/complete', { os: 'linux', id: 'cd', commands: ['pwd'] }, boss)).status, 422);

  assert.equal((await call('/admin/users', { username: 'pupil', password, role: 'user' }, boss)).status, 201);
  assert.equal((await call('/admin/users', { username: 'pupil', password }, boss)).status, 409);
  const pupilId = (await call('/admin/users', undefined, boss)).body.users.find((u: any) => u.username === 'pupil').id;
  const old = (await call('/auth/login', { username: 'pupil', password })).cookie;

  assert.equal((await call(`/admin/users/${pupilId}/role`, { role: 'root' }, boss)).status, 400);
  assert.equal((await call(`/admin/users/${pupilId}/password`, { password: 'another-test-pass' }, boss)).status, 200);
  assert.equal((await call('/auth/me', undefined, old)).body.user, null);

  const fresh = (await call('/auth/login', { username: 'pupil', password: 'another-test-pass' })).cookie;
  assert.equal((await call('/auth/password', { current: 'wrong-password', next: 'third-test-pass' }, fresh)).status, 403);
  const changed = await call('/auth/password', { current: 'another-test-pass', next: 'third-test-pass' }, fresh);
  assert.equal(changed.status, 200);
  assert.equal((await call('/auth/me', undefined, fresh)).body.user, null);
  assert.equal((await call('/auth/me', undefined, changed.cookie)).body.user.username, 'pupil');
});

test('leaderboard: users see only their place, admins see everyone', async () => {
  assert.equal((await call('/leaderboard')).status, 401);
  const low = (await call('/auth/register', { username: 'lowly', password })).cookie;
  const high = (await call('/auth/register', { username: 'higher', password })).cookie;
  await finishLessons('higher');
  await call('/progress/complete', { os: 'linux', id: 'base', commands: ['mkdir projects', 'touch projects/readme.txt'] }, high);

  const mine = (await call('/leaderboard', undefined, low)).body;
  assert.deepEqual(Object.keys(mine), ['me']);
  assert.equal(mine.me.xp, 0);
  assert.ok(mine.me.place > 1);
  assert.equal((await call('/leaderboard', undefined, high)).body.me.place, 1);

  await store.setRole('higher', 'admin');
  const all = (await call('/leaderboard', undefined, high)).body;
  assert.equal(all.players[0].username, 'higher');
  assert.ok(all.players.length > 2);
});

test('public leaderboard: guests see only opted-in players, never admins', async () => {
  const cookie = (await call('/auth/register', { username: 'openone', password }, '', undefined, '10.9.9.77')).cookie;
  assert.ok(!(await call('/leaderboard/public')).body.players.some((p: { username: string }) => p.username === 'openone'));
  await call('/profile', { firstName: '', lastName: '', username: 'openone', publicProfile: true }, cookie);
  const names = async () => (await call('/leaderboard/public')).body.players.map((p: { username: string }) => p.username);
  assert.deepEqual(await names(), ['openone']);
  await store.setRole('openone', 'admin');
  assert.deepEqual(await names(), []);
});

test('daily challenge: solving it lands on the board, even if the lock is still closed', async () => {
  const { dailyChallenge } = await import('../../client/src/daily');
  const { solutions } = await import('../../client/src/content/solutions');
  const { os, challenge } = dailyChallenge();
  const cookie = (await call('/auth/register', { username: 'dailyone', password }, '', undefined, '10.9.9.78')).cookie;
  await call('/profile', { firstName: '', lastName: '', username: 'dailyone', publicProfile: true }, cookie);
  assert.deepEqual((await call('/daily')).body.players, []);
  const solved = await call('/progress/complete', { os, id: challenge.id, commands: solutions[os][challenge.id] }, cookie);
  assert.equal(solved.status, 200);
  assert.deepEqual((await call('/daily')).body.players.map((p: { username: string }) => p.username), ['dailyone']);
  await store.remove((await store.findByName('dailyone'))!.id);
});

test('login: guessing one account from many addresses is stopped, other accounts are not', async () => {
  await call('/auth/register', { username: 'target', password }, '', undefined, '10.8.0.1');
  const attempt = (name: string, pass: string, n: number) => call('/auth/login', { username: name, password: pass }, '', undefined, `10.8.1.${n}`);
  for (let i = 0; i < 10; i++) assert.equal((await attempt('target', 'wrong-password', i)).status, 401);
  assert.equal((await attempt('TARGET', password, 50)).status, 429);
  assert.equal((await attempt('openone', password, 51)).status, 200);
});

test('admin: granting admin rights needs the admin password again', async () => {
  const boss = (await call('/auth/register', { username: 'boss2', password }, '', undefined, '10.7.0.1')).cookie;
  await store.setRole('boss2', 'admin');
  await call('/auth/register', { username: 'helper', password }, '', undefined, '10.7.0.2');
  const id = (await call('/admin/users', undefined, boss)).body.users.find((u: { username: string }) => u.username === 'helper').id;
  assert.equal((await call(`/admin/users/${id}/role`, { role: 'admin' }, boss)).status, 403);
  assert.equal((await call(`/admin/users/${id}/role`, { role: 'admin', confirm: 'wrong-password' }, boss)).status, 403);
  assert.equal((await call('/admin/users', { username: 'sneaky2', password, role: 'admin' }, boss)).status, 403);
  assert.equal((await call(`/admin/users/${id}/role`, { role: 'admin', confirm: password }, boss)).status, 200);
  assert.equal((await call(`/admin/users/${id}/role`, { role: 'user' }, boss)).status, 200);
});

test('profile: names, username, avatar and opt-in sharing', async () => {
  const me = (await call('/auth/register', { username: 'sharer', password })).cookie;
  const save = (body: object) => call('/profile', { firstName: 'Test', lastName: 'User', username: 'sharer', ...body }, me);
  assert.equal((await call('/profile', {})).status, 401);
  assert.equal((await save({ username: 'LOWLY' })).status, 409);
  assert.equal((await save({ firstName: 'x'.repeat(41) })).status, 400);
  assert.equal((await save({ firstName: { $gt: '' } })).status, 400);

  assert.equal((await call('/users/sharer')).status, 404);
  assert.equal((await call('/users/sharer', undefined, me)).status, 200);
  assert.equal((await save({ username: 'renamed', publicProfile: true, role: 'admin' })).body.user.role, 'user');
  assert.equal((await call('/auth/me', undefined, me)).body.user.username, 'renamed');
  const shown = (await call('/users/renamed')).body.profile;
  assert.equal(shown.firstName, 'Test');
  assert.equal(shown.passwordHash, undefined);
  assert.equal(shown.role, undefined);

  const jpeg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70]).toString('base64');
  const avatar = (value: unknown) => call('/profile/avatar', { avatar: value }, me);
  assert.equal((await avatar(jpeg)).status, 200);
  assert.equal((await avatar('data:image/svg+xml;base64,PHN2Zz4=')).status, 400);
  assert.equal((await avatar('data:image/jpeg;base64,PHNjcmlwdD4=')).status, 400);
  assert.equal((await avatar('https://example.com/a.jpg')).status, 400);
  assert.equal((await avatar(jpeg + 'A'.repeat(160_000))).status, 400);
  assert.equal((await avatar('')).body.user.avatar, '');
});

test('quiz results are stored separately and do not touch xp or progress', async () => {
  const name = 'quizzer';
  const reg = await call('/auth/register', { username: name, password });
  assert.equal(reg.status, 201);
  const cookie = reg.cookie;
  const before = (await call('/auth/me', undefined, cookie)).body;
  assert.equal((await call('/quiz', { score: 7, total: 10 })).status, 401);
  assert.equal((await call('/quiz', { score: 11, total: 10 }, cookie)).status, 400);
  assert.equal((await call('/quiz', { score: 'x', total: 10 }, cookie)).status, 400);
  await call('/quiz', { score: 6, total: 10 }, cookie);
  const done = await call('/quiz', { score: 9, total: 10 }, cookie);
  assert.equal(done.status, 200);
  assert.deepEqual([done.body.attempts, done.body.best, done.body.average], [2, 90, 75]);
  assert.equal(done.body.recent[0].score, 9);
  assert.equal((await call('/quiz/me', undefined, cookie)).body.attempts, 2);
  const after = (await call('/auth/me', undefined, cookie)).body;
  assert.equal(JSON.stringify(after.progress ?? after.user?.xp), JSON.stringify(before.progress ?? before.user?.xp));
});

// Kichkina haqiqiy JPEG sarlavhasi (faqat tekshiruvdan o'tish uchun)
const tinyJpeg = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]).toString('base64')}`;

test('notes: create, update, list, read with image, delete; private to the owner', async () => {
  const regA = await call('/auth/register', { username: 'notea', password }, '', undefined, '10.9.9.1');
  assert.equal(regA.status, 201, JSON.stringify(regA.body));
  const a = regA.cookie;
  const b = (await call('/auth/register', { username: 'noteb', password }, '', undefined, '10.9.9.2')).cookie;
  assert.equal((await call('/notes')).status, 401);
  assert.equal((await call('/notes', { title: '', body: '   ' }, a)).status, 400);
  assert.equal((await call('/notes', { body: 'x', track: 'nope' }, a)).status, 400);
  assert.equal((await call('/notes', { body: 'x', images: ['data:image/png;base64,AAAA'] }, a)).status, 400);
  const made = await call('/notes', { title: 'grep', body: 'grep -c counts lines', track: 'soc', lesson: 'count', images: [tinyJpeg] }, a);
  assert.equal(made.status, 201);
  const id = made.body.id;
  const updated = await call(`/notes/${id}`, { title: 'grep', body: 'grep -c counts lines\nmore', track: 'soc', lesson: 'count', images: [] }, a, 'PUT');
  assert.equal(updated.status, 200);
  const list = (await call('/notes', undefined, a)).body.notes;
  assert.equal(list.length, 1);
  assert.equal(list[0].images, 0);
  assert.match((await call(`/notes/${id}`, undefined, a)).body.body, /more/);
  assert.equal((await call(`/notes/${id}`, undefined, b)).status, 404);
  assert.equal((await call(`/notes/${id}`, undefined, b, 'DELETE')).status, 404);
  assert.equal((await call('/notes', undefined, b)).body.notes.length, 0);
  assert.equal((await call(`/notes/${id}`, undefined, a, 'DELETE')).status, 200);
  assert.equal((await call('/notes', undefined, a)).body.notes.length, 0);
});
