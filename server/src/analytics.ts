import { ranks, rankOf, sectionsOf, keyOf } from '../../client/src/game';
import { levels } from '../../client/src/content/recruit';
import type { StatRow } from './store/types';

export const DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
const systems = ['linux', 'macos', 'windows', 'powershell', 'git', 'bash'] as const;

const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Faqat umumiy sonlar: kimning nima qilgani qaytarilmaydi. Adminlar hisobga olinmaydi */
export function analytics(rows: StatRow[], now = new Date()) {
  const users = rows.filter((r) => r.role !== 'admin');
  const days = Array.from({ length: DAYS }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS - 1 - i))));
  const perDay = (dates: Date[]) => {
    const counts = new Map(days.map((day) => [day, 0]));
    for (const date of dates) {
      const key = dayKey(new Date(date));
      if (counts.has(key)) counts.set(key, counts.get(key)! + 1);
    }
    return days.map((day) => ({ day, count: counts.get(day)! }));
  };
  const seenWithin = (ms: number) => users.filter((u) => u.lastSeen && now.getTime() - new Date(u.lastSeen).getTime() < ms).length;

  const tasks: Record<string, number> = {};
  const hints: Record<string, number> = {};
  for (const user of users) {
    for (const key of user.done) tasks[key] = (tasks[key] ?? 0) + 1;
    for (const [key, count] of Object.entries(user.hints)) if (count > 0) hints[key] = (hints[key] ?? 0) + 1;
  }

  const challengeKeys = new Set(systems.flatMap((os) => levels[os].challenges.map((c) => keyOf(os, c.id))));

  return {
    totals: {
      users: users.length,
      activeDay: seenWithin(DAY),
      activeWeek: seenWithin(7 * DAY),
      completed: users.reduce((sum, u) => sum + u.done.length, 0),
      averageXp: users.length ? Math.round(users.reduce((sum, u) => sum + u.xp, 0) / users.length) : 0,
    },
    signups: perDay(users.map((u) => u.createdAt)),
    completions: perDay(users.flatMap((u) => u.log.map((entry) => entry.at))),
    funnel: {
      registered: users.length,
      first: users.filter((u) => u.done.length >= 1).length,
      ten: users.filter((u) => u.done.length >= 10).length,
      challenge: users.filter((u) => u.done.some((key) => challengeKeys.has(key))).length,
    },
    systems: Object.fromEntries(
      systems.map((os) => {
        const keys = new Set(sectionsOf(os).flatMap((s) => s.entries.map((e) => keyOf(os, e.id))));
        return [os, users.filter((u) => u.done.some((key) => keys.has(key))).length];
      }),
    ),
    ranks: Object.fromEntries(ranks.map((rank) => [rank.id, users.filter((u) => rankOf(u.xp).id === rank.id).length])),
    tasks,
    hints,
  };
}

export type Analytics = ReturnType<typeof analytics>;
