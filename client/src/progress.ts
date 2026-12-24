export type Progress = {
  /** Qaysi vazifa qaçon bajarilgan (faqat akkauntda) */
  log?: { key: string; at: string | Date }[]; done: string[]; hints: Record<string, number> };

/** Har bir hint ballning chorak qismini kamaytiradi */
export const score = (points: number, hintsUsed: number) => Math.round(points * (1 - hintsUsed * 0.25));
