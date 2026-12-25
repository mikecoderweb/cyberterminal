// CVE hisoblagiç: NVD (NIST) dan jami va oxirgi 30 kundagi zaifliklar soni.
// NVD kalitsiz so'rovlarni qattiq cheklaydi, shuning uchun natija bir soat keshlanadi.
export type CveStats = { total: number; month: number; updated: string };

const NVD = 'https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=1';
const TTL = 60 * 60 * 1000;
const RETRY = 60 * 1000;

type Count = (query: string) => Promise<number>;
const httpCount: Count = async (query) => {
  const res = await fetch(NVD + query, { headers: { 'user-agent': 'CyberTerminal/1.0' }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(String(res.status));
  const total = ((await res.json()) as { totalResults?: unknown }).totalResults;
  if (typeof total !== 'number') throw new Error('format');
  return total;
};

/** Manba ishlamasa eski son saqlanadi; xatodan keyin bir daqiqa kutiladi */
export function cveCache(count: Count = httpCount, now = () => Date.now()) {
  let data: CveStats | null = null;
  let next = 0;
  let pending: Promise<CveStats | null> | null = null;
  const load = async () => {
    const end = new Date(now());
    const start = new Date(now() - 30 * 24 * 60 * 60 * 1000);
    try {
      const total = await count('');
      const month = await count(`&pubStartDate=${start.toISOString()}&pubEndDate=${end.toISOString()}`);
      data = { total, month, updated: end.toISOString() };
      next = now() + TTL;
    } catch {
      next = now() + RETRY;
    }
    return data;
  };
  return async (): Promise<CveStats | null> => {
    if (now() < next) return data;
    pending ??= load().finally(() => {
      pending = null;
    });
    // Eski son bor bo'lsa kuttirmaymiz, yangisi fonda keladi
    return data ?? pending;
  };
}
