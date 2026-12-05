/** Brauzerda sinxron SHA-256 (Get-FileHash uchun) */
export function sha256(text: string): string {
  const primes: number[] = [];
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  const frac = (x: number) => ((x - Math.floor(x)) * 2 ** 32) >>> 0;
  const k = primes.map((p) => frac(Math.cbrt(p)));
  const hash = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)));
  const bytes = new TextEncoder().encode(text);
  const blocks = new Uint32Array((((bytes.length + 8) >> 6) + 1) * 16);
  bytes.forEach((b, i) => (blocks[i >> 2] |= b << (24 - (i % 4) * 8)));
  blocks[bytes.length >> 2] |= 0x80 << (24 - (bytes.length % 4) * 8);
  blocks[blocks.length - 1] = bytes.length * 8;
  const rot = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);
  for (let at = 0; at < blocks.length; at += 16) {
    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i++) {
      w[i] = i < 16 ? blocks[at + i] : (rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10)) + w[i - 7] + (rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 16];
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => (hash[i] = (hash[i] + v) >>> 0));
  }
  return hash.map((v) => v.toString(16).padStart(8, '0')).join('');
}
