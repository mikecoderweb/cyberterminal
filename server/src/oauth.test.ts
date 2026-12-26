import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createApp } from './app';
import { memoryStore } from './store/memory';

// Google/GitHub o'rniga soxta javoblar: tashqariga hech qanday so'rov ketmaydi
const sent: string[] = [];
const fake = (async (url: string, init?: RequestInit) => {
  sent.push(String(init?.body ?? ''));
  const body = url.includes('token') ? { access_token: 'fake-token' } : url.includes('github') ? { id: 7, login: 'octo-cat!', name: 'Octo Cat' } : { sub: '99', given_name: 'Ali', family_name: 'Valiyev' };
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
}) as typeof fetch;

const store = memoryStore();
const server = createApp(store, 'x'.repeat(48), { appUrl: 'http://localhost:5174', google: { id: 'gid', secret: 'gsecret' }, github: { id: 'hid', secret: 'hsecret' }, fetch: fake }).listen(0);
let base = '';
before(() => void (base = `http://localhost:${(server.address() as AddressInfo).port}/api`));
after(() => void server.close());

const get = async (path: string, cookie = '') => {
  const response = await fetch(base + path, { redirect: 'manual', headers: { cookie } });
  return { status: response.status, location: response.headers.get('location') ?? '', cookies: response.headers.getSetCookie(), response };
};
const sessionOf = (cookies: string[]) => cookies.find((c) => c.startsWith('session='))?.split(';')[0] ?? '';

async function signIn(provider: string, state?: string) {
  const start = await get(`/auth/oauth/${provider}/start`);
  const url = new URL(start.location);
  return get(`/auth/oauth/${provider}/callback?code=abc&state=${state ?? url.searchParams.get('state')}`, start.cookies[0].split(';')[0]);
}

test('oauth: redirects with state and PKCE, creates the account once', async () => {
  assert.deepEqual(((await (await get('/auth/oauth')).response.json()) as any).providers, ['google', 'github']);
  const start = await get('/auth/oauth/google/start');
  const url = new URL(start.location);
  assert.equal(url.origin, 'https://accounts.google.com');
  assert.equal(url.searchParams.get('redirect_uri'), 'http://localhost:5174/api/auth/oauth/google/callback');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(!start.location.includes('gsecret'));
  assert.match(start.cookies[0], /HttpOnly/i);
  assert.match(start.cookies[0], /SameSite=Lax/i);

  const done = await signIn('google');
  assert.equal(done.location, 'http://localhost:5174/account?welcome=1'); // hali vazifa yechmagan
  assert.match(sent.join(), /code_verifier=/);
  const me = (await (await get('/auth/me', sessionOf(done.cookies))).response.json()) as any;
  assert.deepEqual([me.user.username, me.user.firstName, me.user.lastName, me.user.provider, me.user.role], ['Ali', 'Ali', 'Valiyev', 'google', 'user']);

  const again = (await (await get('/auth/me', sessionOf((await signIn('google')).cookies))).response.json()) as any;
  assert.equal(again.user.id, me.user.id);
});

test('oauth: never takes over an existing username; rejects a forged state', async () => {
  const existing = (await store.create('octocat', 'hash'))!;
  const done = await signIn('github');
  const me = (await (await get('/auth/me', sessionOf(done.cookies))).response.json()) as any;
  assert.notEqual(me.user.id, existing.id);
  assert.match(me.user.username, /^octocat_\d{4}$/);

  const forged = await signIn('github', 'someone-elses-state');
  assert.match(forged.location, /oauth=failed/);
  assert.equal(sessionOf(forged.cookies), '');
  const noCookie = await get('/auth/oauth/github/callback?code=abc&state=x');
  assert.match(noCookie.location, /oauth=failed/);
  assert.equal((await get('/auth/oauth/facebook/start')).status, 404);
});
