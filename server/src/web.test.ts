import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from './app';
import { memoryStore } from './store/memory';
import { PAGES, TRACKS } from './web';

const dir = mkdtempSync(join(tmpdir(), 'ct-web-'));
mkdirSync(join(dir, 'assets'));
writeFileSync(join(dir, 'index.html'), '<!doctype html><html><head><title>CyberTerminal</title><meta name="description" content="x" /><meta property="og:title" content="x" /><link rel="canonical" href="https://cyberterminal.uz/" /></head><body></body></html>');
writeFileSync(join(dir, 'assets', 'app.js'), 'export {}');
writeFileSync(join(dir, '..', 'ct-outside.txt'), 'outside');

const server = createApp(memoryStore(), 'x'.repeat(48), undefined, { staticDir: dir, trustProxy: 1 }).listen(0);
let base = '';
before(() => void (base = `http://localhost:${(server.address() as AddressInfo).port}`));
after(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
  rmSync(join(dir, '..', 'ct-outside.txt'), { force: true });
});

test('production: serves the site, keeps API errors as JSON, nothing outside the folder', async () => {
  const page = await fetch(`${base}/live/123456`);
  assert.match(await page.text(), /CyberTerminal/);
  assert.match(page.headers.get('content-security-policy')!, /connect-src 'self' data:/);
  assert.equal((await fetch(`${base}/assets/app.js`)).status, 200);
  assert.equal((await fetch(`${base}/assets/missing.js`)).status, 404);
  assert.equal((await fetch(`${base}/`, { method: 'HEAD' })).status, 200);
  const missing = await fetch(`${base}/api/nope`);
  assert.equal(missing.status, 404);
  assert.ok(!(await missing.text()).includes('CyberTerminal'));
  for (const path of ['/..%2fct-outside.txt', '/assets/..%2f..%2fct-outside.txt']) assert.ok(!(await (await fetch(base + path)).text()).includes('outside'), path);
  assert.equal((await fetch(`${base}/api/admin/ip`)).status, 401);
});

test('unknown pages get a real 404 (still the app shell), known pages 200', async () => {
  for (const path of ['/nopage', '/linux/nope', '/a/b/c', '/profile']) {
    const res = await fetch(base + path);
    assert.equal(res.status, 404, path);
    assert.match(await res.text(), /CyberTerminal/);
  }
  for (const path of ['/', '/linux', '/linux/recruit', '/live/123456', '/u/someone', '/admin', '/quiz']) assert.equal((await fetch(base + path)).status, 200, path);
});

test('every page gets its own title, description and canonical in the raw HTML', async () => {
  const linux = await (await fetch(`${base}/linux`)).text();
  assert.match(linux, /<title>Linux terminal buyruqlari[^<]*<\/title>/);
  assert.match(linux, /<link rel="canonical" href="https:\/\/cyberterminal\.uz\/linux" \/>/);
  assert.match(linux, /"@type":"Course"/);
  assert.match(linux, /BreadcrumbList/);
  assert.ok(!linux.includes('noindex'));
  const home = await (await fetch(`${base}/`)).text();
  assert.match(home, /href="https:\/\/cyberterminal\.uz\/" \/>/);
  assert.ok(!home.includes('Course'));
  for (const path of ['/nopage', '/admin', '/live/123456', '/u/someone']) {
    const body = await (await fetch(base + path)).text();
    assert.match(body, /noindex/, path);
    assert.ok(!body.includes('canonical'), path);
  }
});

test('server page list matches the client routes and tracks', () => {
  const systems = readFileSync(new URL('../../client/src/systems.ts', import.meta.url), 'utf8');
  assert.deepEqual([...systems.matchAll(/\bid: '([a-z0-9]+)'/g)].map((m) => m[1]).sort(), [...TRACKS].sort());
  const main = readFileSync(new URL('../../client/src/main.tsx', import.meta.url), 'utf8');
  const paths = [...main.matchAll(/<Route path="([a-z]+)"/g)].map((m) => m[1]).filter((p) => p !== 'u');
  for (const p of paths) assert.ok(PAGES.includes(p), p);
});

test('behind three proxies the limiter key is the real client, whatever the client forges', async () => {
  const store = memoryStore();
  const app = createApp(store, 'x'.repeat(48), undefined, { trustProxy: 3 });
  const s = app.listen(0);
  const url = `http://localhost:${(s.address() as AddressInfo).port}/api/auth/oauth`;
  const left = async (chain: string) => Number((await fetch(url, { headers: { 'x-forwarded-for': chain } })).headers.get('ratelimit-remaining'));
  const first = await left('9.9.9.9, 172.64.0.1, 10.0.0.1');
  // oraliq manzillar almashsa ham, soxta qo'shimcha yozilsa ham o'sha mijoz
  assert.equal(await left('9.9.9.9, 172.64.0.2, 10.0.0.2'), first - 1);
  assert.equal(await left('1.2.3.4, 9.9.9.9, 172.64.0.3, 10.0.0.3'), first - 2);
  assert.equal(await left('8.8.8.8, 172.64.0.1, 10.0.0.1'), first);
  s.close();
});

test('old onrender address moves permanently to the new domain, health check stays', async () => {
  const from = (path: string) => fetch(base + path, { redirect: 'manual', headers: { 'x-forwarded-host': 'cyberterminal.onrender.com' } });
  const res = await from('/linux?a=1');
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://cyberterminal.uz/linux?a=1');
  assert.equal((await from('/api/health')).status, 200);
  assert.equal((await fetch(`${base}/linux`, { redirect: 'manual' })).status, 200);
});
