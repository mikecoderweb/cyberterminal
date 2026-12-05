// Foydalanuvchi bergan havoladan rasm olish. SSRF'dan himoya: faqat https va ommaviy IP manzillar
import { lookup } from 'node:dns';
import { request } from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';

export const MAX_BYTES = 5 * 1024 * 1024;

const private4 = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3],
] as const) private4.addSubnet(address, prefix, 'ipv4');

// IPv6'da faqat global unicast ruxsat etiladi, ichidagi tunnel va hujjat oraliqlari bundan mustasno
const global6 = new BlockList();
global6.addSubnet('2000::', 3, 'ipv6');
const special6 = new BlockList();
special6.addSubnet('2001::', 32, 'ipv6');
special6.addSubnet('2001:db8::', 32, 'ipv6');
special6.addSubnet('2002::', 16, 'ipv6');

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !private4.check(address, 'ipv4');
  return family === 6 && global6.check(address, 'ipv6') && !special6.check(address, 'ipv6');
}

export function parseImageUrl(value: unknown): URL | null {
  if (typeof value !== 'string' || value.length > 2000) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
  const host = url.hostname.replace(/^\[|\]$/g, '');
  return isIP(host) && !isPublicAddress(host) ? null : url;
}

// Tekshiruv ulanish paytida bo'ladi: DNS javobi keyin almashtirilsa ham ichki manzilga ulanmaydi
const guardedLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error || !addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
      callback(error ?? new Error('blocked address'), '', 4);
    } else if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
};

type Image = { type: string; body: Buffer };

export function fetchImage(url: URL, redirects = 3, signal = AbortSignal.timeout(8000)): Promise<Image> {
  return new Promise((resolve, reject) => {
    const req = request(url, { lookup: guardedLookup, signal, agent: false, headers: { accept: 'image/*', 'user-agent': 'CyberTerminal' } }, (res) => {
      const status = res.statusCode ?? 0;
      const type = (res.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        const next = parseImageUrl(URL.parse(res.headers.location, url)?.href);
        if (!next || redirects <= 0) return reject(new Error('redirect'));
        return resolve(fetchImage(next, redirects - 1, signal));
      }
      if (status !== 200 || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(type)) {
        res.destroy();
        return reject(new Error('not an image'));
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_BYTES) res.destroy(new Error('too large'));
        else chunks.push(chunk);
      });
      res.on('end', () => resolve({ type, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}
