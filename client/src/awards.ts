import { certificateGoals, type CertificateItem } from './certificates';
import type { Progress } from './progress';

export type Award = { kind: CertificateItem['kind']; id: CertificateItem['id']; at: string | null; done: string[] };

/**
 * Qaysi sertifikat qaçon olingan: sertifikat alohida yozilmaydi, vazifalar jurnalini tartib bilan qayta yurib topiladi.
 * Jurnal qöşilguniça bajarilgan vazifalar hisobiga olinganining sanasi nomalum (null).
 */
export function awardsOf(done: string[], hints: Record<string, number>, log: { key: string; at: string | Date }[]): Award[] {
  const logged = new Set(log.map((entry) => entry.key));
  const solved = done.filter((key) => !logged.has(key));
  const found = new Map<string, Award>();
  const collect = (at: string | null) => {
    for (const { kind, id } of certificateGoals({ done: solved, hints }).earned)
      if (!found.has(`${kind}:${id}`)) found.set(`${kind}:${id}`, { kind, id, at, done: [...solved] });
  };
  collect(null);
  for (const entry of [...log].sort((a, b) => +new Date(a.at) - +new Date(b.at))) {
    if (!done.includes(entry.key)) continue;
    solved.push(entry.key);
    collect(new Date(entry.at).toISOString());
  }
  return [...found.values()];
}

/**
 * Sertifikat olingan paytdagi holat: qaçon yuklab olinsa ham sana, raqam va sonlar bir xil çiqadi.
 * `progress` — şu paytdagi natija, `stamp` — sana va raqam uçun özgarmas asos.
 */
export function frozen(userId: string, progress: Progress, kind: Award['kind'], id: Award['id']) {
  const award = awardsOf(progress.done, progress.hints, progress.log ?? []).find((a) => a.kind === kind && a.id === id);
  return {
    progress: { done: award?.done ?? progress.done, hints: progress.hints },
    stamp: { issued: award?.at ?? null, seed: `${userId}|${kind}|${id}` },
  };
}
