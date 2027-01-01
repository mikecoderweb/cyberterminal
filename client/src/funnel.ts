// Anonim voronka: har qadam shu brauzerdan umrida bir marta yuboriladi. Shaxsiy ma'lumot yuborilmaydi.
export type Step = 'visit' | 'command' | 'task';

const VISITOR = 'ct-visitor'; // presence.ts bilan bir xil tasodifiy belgi
const SOURCE = 'ct-source'; // birinçi kirişda qayerdan kelgani

/** utm_source yoki referrer'dan faqat umumiy nom olinadi: toliq manzil yuborilmaydi */
export function sourceOf(search: string, referrer: string, host: string): string {
  let from = new URLSearchParams(search).get('utm_source')?.toLowerCase() ?? '';
  if (!from) {
    try {
      const ref = new URL(referrer).hostname;
      if (ref !== host) from = ref;
    } catch {
      // referrer yöq: tögridan-tögri kirgan
    }
  }
  if (!from) return 'direct';
  if (/(^|\.)google\./.test(from) || from === 'google') return 'google';
  if (/(^|\.)(t\.me|telegram\.org)$|^telegram$|^org\.telegram/.test(from)) return 'telegram';
  if (/(^|\.)instagram\.com$|^instagram$|^ig$/.test(from)) return 'instagram';
  return 'other';
}

/** Instagram'dan kelgan (havola belgisi, referrer yoki ilova ichidagi brauzer) */
export function fromInstagram(): boolean {
  try {
    if (/Instagram/.test(navigator.userAgent)) return true;
    // Hozirgi havola eski belgidan ustun: oldin boşqa yöl bilan kirgan odam ham sanaladi
    return sourceOf(location.search, document.referrer, location.hostname) === 'instagram' || localStorage.getItem(SOURCE) === 'instagram';
  } catch {
    return false;
  }
}

export function track(step: Step) {
  try {
    const flag = `ct-fn-${step}`;
    if (localStorage.getItem(flag)) return;
    let id = localStorage.getItem(VISITOR);
    if (!id) {
      id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      localStorage.setItem(VISITOR, id);
    }
    localStorage.setItem(flag, '1');
    let source = localStorage.getItem(SOURCE);
    if (!source) {
      source = sourceOf(location.search, document.referrer, location.hostname);
      localStorage.setItem(SOURCE, source);
    }
    const device = window.matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop';
    void fetch('/api/funnel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, step, device, source }), keepalive: true }).catch(() => localStorage.removeItem(flag));
  } catch {
    // Saqlash yopiq bo'lsa sanalmaydi: sayt baribir ishlaydi
  }
}
