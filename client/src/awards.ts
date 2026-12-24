import { certificateGoals, type CertificateItem } from './certificates';

export type Award = { kind: CertificateItem['kind']; id: CertificateItem['id']; at: string | null };

/**
 * Qaysi sertifikat qaçon olingan: sertifikat alohida yozilmaydi, vazifalar jurnalini tartib bilan qayta yurib topiladi.
 * Jurnal qöşilguniça bajarilgan vazifalar hisobiga olinganining sanasi nomalum (null).
 */
export function awardsOf(done: string[], hints: Record<string, number>, log: { key: string; at: string }[]): Award[] {
  const logged = new Set(log.map((entry) => entry.key));
  const solved = done.filter((key) => !logged.has(key));
  const found = new Map<string, Award>();
  const collect = (at: string | null) => {
    for (const { kind, id } of certificateGoals({ done: solved, hints }).earned)
      if (!found.has(`${kind}:${id}`)) found.set(`${kind}:${id}`, { kind, id, at });
  };
  collect(null);
  for (const entry of [...log].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (!done.includes(entry.key)) continue;
    solved.push(entry.key);
    collect(entry.at);
  }
  return [...found.values()];
}
