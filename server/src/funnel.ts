// Anonim voronka: tashrif -> birinchi buyruq -> birinchi vazifa. (Ro'yxatdan o'tish akkauntlardan sanaladi.)
// Brauzer har qadamni o'z umri davomida bir marta yuboradi; server esa bir kunda bir belgidan takrorni o'tkazmaydi.
export const STEPS = ['visit', 'command', 'task'] as const;
export type Step = (typeof STEPS)[number];
export const isStep = (value: unknown): value is Step => typeof value === 'string' && (STEPS as readonly string[]).includes(value);

/** Kun Toshkent vaqti bo'yicha (UTC+5), xuddi "hozir saytda" hisobidagidek */
export const funnelDay = (time: number) => new Date(time + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const DEVICES = ['mobile', 'desktop'] as const;
export const SOURCES = ['google', 'telegram', 'instagram', 'direct', 'other'] as const;

/** Qöşimça sanoqlar ham şu jadvalda, «qadam@qiymat» nomi bilan turadi. Nomalum qiymat sanalmaydi */
export const splitKeys = (step: Step, device: unknown, source: unknown): string[] =>
  [DEVICES.find((d) => d === device), SOURCES.find((s) => s === source)].filter((v) => v !== undefined).map((v) => `${step}@${v}`);

const MAX_SEEN = 50_000;

export function createFunnelGate(now: () => number = Date.now) {
  let day = funnelDay(now());
  let seen = new Set<string>();
  return {
    /** Shu kunda bu belgi bu qadamni birinchi marta yuboryaptimi */
    first(visitor: string, step: Step): string | null {
      const today = funnelDay(now());
      if (today !== day) {
        day = today;
        seen = new Set();
      }
      const key = `${visitor}|${step}`;
      if (seen.has(key) || seen.size >= MAX_SEEN) return null;
      seen.add(key);
      return day;
    },
  };
}

/** Ro'yxatdan o'tganlar tashrif sanala boshlagan kundan olinadi: aks holda voronkada davrlar aralashadi */
export function trackedSignups(days: string[], counts: Record<string, Record<string, number>>, signups: Map<string, number>): number[] {
  const start = days.findIndex((day) => counts[day]?.visit);
  return days.map((day, i) => (start >= 0 && i >= start ? (signups.get(day) ?? 0) : 0));
}

/** Oxirgi `days` kun, eskisi birinchi; yo'q kunlar 0 */
export function lastDays(days: number, now = Date.now()): string[] {
  return Array.from({ length: days }, (_, i) => funnelDay(now - (days - 1 - i) * 24 * 60 * 60 * 1000));
}
