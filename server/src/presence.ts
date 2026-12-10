// Hozir saytda kim bor: faqat server xotirasida turadi, bazaga yozilmaydi.
// Mehmon haqida brauzer o'zi yaratgan tasodifiy belgidan boshqa hech narsa saqlanmaydi.

/** Brauzer har 30 soniyada xabar beradi; shuncha vaqt jim bo'lsa chiqib ketgan hisoblanadi */
export const ONLINE_MS = 75_000;
const MAX = 5000;

type Seen = { at: number; workedAt: number; username: string };

// Kun Toshkent vaqti bo'yicha almashadi (UTC+5)
const dayOf = (time: number) => new Date(time + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);

export function createPresence(now: () => number = Date.now) {
  const online = new Map<string, Seen>();
  const today = new Map<string, boolean>(); // belgi -> akkaunt bilan kirganmi
  let day = dayOf(now());

  const sweep = () => {
    const time = now();
    if (dayOf(time) !== day) {
      day = dayOf(time);
      today.clear();
    }
    for (const [key, seen] of online) if (time - seen.at > ONLINE_MS) online.delete(key);
  };

  return {
    ping(visitor: string, username: string, working: boolean) {
      sweep();
      const time = now();
      // Akkaunti bor odam ikki qurilmadan kirsa ham bitta kishi
      const key = username ? `user:${username}` : `guest:${visitor}`;
      // Shu brauzer hozirgina mehmon edi (yoki akkauntdan chiqdi): ikki marta sanalmasin
      if (username) {
        online.delete(`guest:${visitor}`);
        today.delete(`guest:${visitor}`);
      }
      if (!online.has(key) && online.size >= MAX) return;
      online.set(key, { at: time, username, workedAt: working ? time : (online.get(key)?.workedAt ?? 0) });
      if (today.has(key) || today.size < MAX) today.set(key, !!username);
    },
    summary() {
      sweep();
      const time = now();
      const people = [...online.values()].map((p) => ({ username: p.username, working: !!p.workedAt && time - p.workedAt <= ONLINE_MS }));
      const guests = people.filter((p) => !p.username);
      return {
        online: people.length,
        accounts: people.length - guests.length,
        guests: guests.length,
        working: people.filter((p) => p.working).length,
        workingGuests: guests.filter((p) => p.working).length,
        today: today.size,
        todayGuests: [...today.values()].filter((account) => !account).length,
        users: people.filter((p) => p.username).sort((a, b) => Number(b.working) - Number(a.working) || a.username.localeCompare(b.username)),
      };
    },
  };
}

export type Presence = ReturnType<typeof createPresence>;
