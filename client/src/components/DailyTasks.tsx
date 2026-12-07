import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { levels, type Text } from '../content/recruit';
import { keyOf } from '../game';
import { OS_LIST } from '../terminal/core';
import { systems } from '../systems';

const all = OS_LIST.flatMap((os) => levels[os].challenges.map((challenge) => ({ os, challenge })));
const hard = all.filter((entry) => entry.challenge.difficulty === 3);

/** Hamma uchun bir xil kunlik/haftalik tanlov: sana bo'yicha (server kerak emas) */
export function pick<T>(list: T[], seed: number): T {
  return list[((seed * 2654435761) >>> 0) % list.length];
}
export const dayNumber = (now = Date.now()) => Math.floor(now / 86400000);
export const weekNumber = (now = Date.now()) => Math.floor((dayNumber(now) + 3) / 7);

export default function DailyTasks() {
  const { t, i18n } = useTranslation();
  const { progress } = useAccount();
  const lang = i18n.language as keyof Text;
  const cards = [
    { label: t('daily.today'), entry: pick(all, dayNumber()) },
    { label: t('daily.week'), entry: pick(hard.length ? hard : all, weekNumber() + 7) },
  ];
  return (
    <section className="mt-12" aria-labelledby="daily-title">
      <h2 id="daily-title" className="font-mono text-cyan">$ {t('daily.title')}</h2>
      <p className="mt-1 mb-4 text-sm text-muted">{t('daily.hint')}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map(({ label, entry }) => {
          const system = systems.find((s) => s.id === entry.os)!;
          const done = progress.done.includes(keyOf(entry.os, entry.challenge.id));
          return (
            <Link key={label} to={`/${entry.os}/recruit?task=${entry.challenge.id}`} className="block rounded-xl border bg-panel p-4 transition hover:-translate-y-1" style={{ borderColor: done ? system.color : 'rgba(255,255,255,0.1)' }}>
              <p className="font-mono text-xs uppercase" style={{ color: system.color }}>{label} · {system.name}</p>
              <p className="mt-2 text-lg font-bold">🚩 {entry.challenge.title[lang]} {'★'.repeat(entry.challenge.difficulty)}</p>
              <p className="mt-1 text-sm text-muted">{entry.challenge.story[lang]}</p>
              <p className="mt-3 font-mono text-sm text-neon">{done ? `✓ ${t('daily.done')}` : `${t('daily.go')} →`} · {entry.challenge.points} XP</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
