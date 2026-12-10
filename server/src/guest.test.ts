import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './app';
import { memoryStore } from './store/memory';

test('guest progress is imported after sign-up, only for solved tasks; language is saved', async (t) => {
  const server = createApp(memoryStore(), 'x'.repeat(40)).listen(0);
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
  let cookie = '';
  const post = async (path: string, body: unknown) => {
    const response = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    return { status: response.status, body: (await response.json()) as { user?: { done: string[]; xp: number; lang: string } } };
  };

  assert.equal((await post('/progress/import', { tasks: [] })).status, 401);
  await post('/auth/register', { username: 'guest_one', password: 'password-123' });
  const imported = await post('/progress/import', {
    tasks: [
      { os: 'linux', id: 'pwd', commands: ['pwd'], hints: 0 },
      { os: 'linux', id: 'ls', commands: ['whoami'], hints: 0 }, // yechilmagan
      null,
    ],
  });
  assert.equal(imported.status, 200);
  assert.deepEqual(imported.body.user!.done, ['pwd']);
  assert.equal(imported.body.user!.xp, 20);

  assert.equal((await post('/profile/lang', { lang: 'de' })).status, 400);
  assert.equal((await post('/profile/lang', { lang: 'ru' })).body.user!.lang, 'ru');
});
