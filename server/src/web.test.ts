import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from './app';
import { memoryStore } from './store/memory';

const dir = mkdtempSync(join(tmpdir(), 'ct-web-'));
mkdirSync(join(dir, 'assets'));
writeFileSync(join(dir, 'index.html'), '<!doctype html><title>CyberTerminal</title>');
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
  const missing = await fetch(`${base}/api/nope`);
  assert.equal(missing.status, 404);
  assert.ok(!(await missing.text()).includes('CyberTerminal'));
  for (const path of ['/..%2fct-outside.txt', '/assets/..%2f..%2fct-outside.txt']) assert.ok(!(await (await fetch(base + path)).text()).includes('outside'), path);
  assert.equal((await fetch(`${base}/api/admin/ip`)).status, 401);
});
