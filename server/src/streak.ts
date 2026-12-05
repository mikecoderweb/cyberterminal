const dayOf = (date: Date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);

/** Ketma-ket kunlar: bugun yoki kecha tugaydigan zanjir (bugun hali ishlamagan bo'lsa ham uzilmagan) */
export function streakOf(log: { at: Date }[], now = new Date()) {
  const days = new Set(log.map((entry) => dayOf(new Date(entry.at))));
  const today = dayOf(now);
  let day = days.has(today) ? today : today - 1;
  let count = 0;
  while (days.has(day)) {
    count++;
    day--;
  }
  return { streak: count, doneToday: days.has(today) };
}
