// Mehmon progressi shu brauzerda saqlanadi va akkauntga kirilganda serverga ko'chiriladi.
// Server ballga ishonmaydi: har bir vazifa uchun yozilgan buyruqlar ham saqlanadi.
import { keyOf } from './game';
import type { Progress } from './progress';
import type { OS } from './terminal/shell';

type Task = { os: OS; id: string; commands: string[]; hints: number };
type Saved = { tasks: Task[]; hints: Record<string, number> };

const KEY = 'ct-guest';
/** Serverdagi MAX_IMPORT va so'rov hajmi chegarasidan oshmasligi kerak */
const BATCH = 50;
const BATCH_BYTES = 200_000;

function read(): Saved {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '') as Saved;
    if (Array.isArray(data.tasks) && data.hints) return data;
  } catch {
    // Yo'q yoki buzilgan: bo'sh holatdan boshlanadi
  }
  return { tasks: [], hints: {} };
}

function write(data: Saved) {
  try {
    if (data.tasks.length || Object.keys(data.hints).length) localStorage.setItem(KEY, JSON.stringify(data));
    else localStorage.removeItem(KEY);
  } catch {
    // Joy yo'q yoki xotira yopiq: progress faqat ochiq sahifada qoladi
  }
}

export function guestProgress(): Progress {
  const { tasks, hints } = read();
  return { done: tasks.map((t) => keyOf(t.os, t.id)), hints };
}

export function guestComplete(os: OS, id: string, commands: string[]) {
  const data = read();
  if (data.tasks.some((t) => t.os === os && t.id === id)) return;
  data.tasks.push({ os, id, commands, hints: data.hints[keyOf(os, id)] ?? 0 });
  write(data);
}

export function guestHint(os: OS, id: string) {
  const data = read();
  const key = keyOf(os, id);
  data.hints[key] = (data.hints[key] ?? 0) + 1;
  write(data);
}

/** Saqlanganlarni bo'lib-bo'lib yuboradi; yuborilgan qismi o'chiriladi, xato bo'lsa qolgani keyingi safarga qoladi */
export async function uploadGuest(send: (tasks: Task[]) => Promise<void>) {
  let data = read();
  while (data.tasks.length) {
    let count = 1;
    while (count < Math.min(BATCH, data.tasks.length) && JSON.stringify(data.tasks.slice(0, count + 1)).length < BATCH_BYTES) count++;
    await send(data.tasks.slice(0, count));
    data = { ...data, tasks: data.tasks.slice(count) };
    write(data);
  }
  write({ tasks: [], hints: {} });
}
