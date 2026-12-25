import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cveCache } from './cve';
import { cleanFeedback } from './routes/feedback';
import { memoryStore } from './store/memory';

test('fikr matni tozalanadi', () => {
  assert.equal(cleanFeedback('  salom\u0007\n\n\n\nolam  '), 'salom\n\nolam');
  assert.equal(cleanFeedback({ $gt: '' }), '');
});

test('sutkalik chegara; begona fikr o\'chmaydi; akkaunt bilan birga o\'chadi', async () => {
  const store = memoryStore();
  const ann = (await store.create('ann', 'x'))!;
  for (let i = 0; i < 5; i++) assert.notEqual(await store.addFeedback(ann, `fikr ${i}`), 'limit');
  assert.equal(await store.addFeedback(ann, 'ortiqcha'), 'limit');
  const [first] = await store.listFeedback(10);
  assert.equal(await store.removeFeedback(first.id, 'boshqa'), false);
  assert.equal(await store.removeFeedback(first.id), true);
  await store.remove(ann.id);
  assert.equal((await store.listFeedback(10)).length, 0);
});

test('CVE: manba yiqilsa eski son qoladi', async () => {
  let time = 1_000_000;
  let fail = false;
  const load = cveCache(async (q) => {
    if (fail) throw new Error('down');
    return q ? 5 : 100;
  }, () => time);
  assert.equal((await load())!.total, 100);
  fail = true;
  time += 2 * 60 * 60 * 1000;
  assert.equal((await load())!.month, 5);
});
