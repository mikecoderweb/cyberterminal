import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchImage, isPublicAddress, parseImageUrl } from './remoteImage';

test('private and special addresses are rejected', () => {
  for (const address of ['127.0.0.1', '10.0.0.5', '172.20.10.2', '192.168.1.1', '169.254.169.254', '0.0.0.0', '100.64.0.1', '224.0.0.1', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '2002:7f00:1::'])
    assert.equal(isPublicAddress(address), false, address);
  for (const address of ['8.8.8.8', '142.250.74.46', '2606:4700:4700::1111']) assert.equal(isPublicAddress(address), true, address);
});

test('only plain https links are accepted', () => {
  for (const url of ['http://example.com/a.png', 'file:///etc/passwd', 'https://example.com:4000/a', 'https://user:pw@example.com/a', 'https://127.0.0.1/a', 'https://2130706433/a', 'https://[::1]/a', 'not a url', 42])
    assert.equal(parseImageUrl(url), null, String(url));
  assert.ok(parseImageUrl('https://example.com/photo.jpg?size=1'));
});

test('a name that resolves to this computer is blocked at connect time', async () => {
  await assert.rejects(fetchImage(new URL('https://localhost/a.png')), /blocked address/);
});
