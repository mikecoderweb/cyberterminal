import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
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
const register = async (username: string) => (await call('/auth/register', { username, password })).cookie;

test('groups: admin manages; members see no one, only the owner does', async () => {
  const teacher = await register('teacher');
  await store.setRole('teacher', 'admin');
  const first = await register('student_one');
  const second = await register('student_two');
  assert.equal((await call('/group')).status, 401);
  assert.equal((await call('/admin/groups', { name: 'x' }, first)).status, 403);
  assert.equal((await call('/admin/groups', { name: '   ' }, teacher)).status, 400);

  const { group } = (await call('/admin/groups', { name: 'N-12' }, teacher)).body;
  assert.match(group.code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal((await call('/group/join', { code: 'ZZZZZZ' }, first)).status, 404);
  assert.equal((await call('/group/join', { code: { $ne: '' } }, first)).status, 404);
  assert.equal((await call('/group/join', { code: ` ${group.code.toLowerCase()} ` }, first)).status, 200);
  await call('/group/join', { code: group.code }, second);

  await store.setXp((await store.findByName('student_two'))!.id, 500);
  await store.setXp((await store.findByName('teacher'))!.id, 9000);
  await call('/group/join', { code: group.code }, teacher);
  const mine = (await call('/group', undefined, first)).body;
  assert.deepEqual(mine, { group: { name: 'N-12', place: 2 }, owns: false });
  assert.ok(!JSON.stringify(mine).includes('student_two'));
  assert.ok(!JSON.stringify(mine).includes(group.code));
  const outsider = await register('outsider');
  assert.equal((await call('/group', undefined, outsider)).body.group, null);

  const { users } = (await call('/admin/users', undefined, teacher)).body;
  assert.equal(users.filter((u: any) => u.groupId === group.id).length, 3);
  const two = users.find((u: any) => u.username === 'student_two');
  assert.equal((await call(`/admin/users/${two.id}/group`, undefined, teacher, 'DELETE')).status, 200);
  assert.equal((await call('/group', undefined, second)).body.group, null);

  assert.equal((await call(`/admin/groups/${group.id}`, undefined, teacher, 'DELETE')).status, 200);
  assert.equal((await call('/group', undefined, first)).body.group, null);
  assert.equal((await call('/auth/me', undefined, first)).body.user.username, 'student_one');
});

test('any account can host a group and manage only its own', async () => {
  const host = await register('host');
  const rival = await register('rival');
  const player = await register('player');
  assert.equal((await call('/group/create', { name: 'Kechki guruh' })).status, 401);
  assert.equal((await call('/group/create', { name: ' ' }, host)).status, 400);
  assert.equal((await call('/group/create', { name: 'Kechki guruh' }, host)).status, 201);
  const [mine] = (await call('/group/mine', undefined, host)).body.groups;
  assert.equal((await call('/group/mine', undefined, rival)).body.groups.length, 0);
  await call('/group/join', { code: mine.code }, player);

  const [seen] = (await call('/group/mine', undefined, host)).body.groups;
  assert.deepEqual(Object.keys(seen.members[0]).sort(), ['done', 'firstName', 'id', 'lastName', 'username', 'xp']);
  const { id } = seen.members[0];
  assert.equal((await call(`/group/${mine.id}/remove`, { userId: id }, rival)).status, 404);
  assert.equal((await call(`/group/${mine.id}/delete`, {}, rival)).status, 404);
  assert.equal((await call(`/group/${mine.id}/remove`, { userId: (await store.findByName('rival'))!.id }, host)).status, 404);
  assert.deepEqual((await call('/group', undefined, player)).body, { group: { name: 'Kechki guruh', place: 1 }, owns: false });
  assert.equal((await call('/group', undefined, host)).body.owns, true);
  assert.equal((await call(`/group/${mine.id}/remove`, { userId: id }, host)).status, 200);
  assert.equal((await call('/group', undefined, player)).body.group, null);

  for (let i = 0; i < 4; i++) await call('/group/create', { name: `g${i}` }, host);
  assert.equal((await call('/group/create', { name: 'oltinchi' }, host)).status, 403);
  assert.equal((await call(`/group/${mine.id}/delete`, {}, host)).status, 200);
});
