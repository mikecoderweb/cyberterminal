import { tint } from '../theme';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { levels, type Text } from '../content/recruit';
import { keyOf } from '../game';
import { OS_LIST } from '../terminal/core';
import { systems } from '../systems';
import Icon from './Icon';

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
    <section aria-labelledby="daily-title">
      <h2 id="daily-title" className="mb-3 text-xl font-bold">{t('daily.title')}</h2>
      <div className="grid gap-3">
        {cards.map(({ label, entry }) => {
          const system = systems.find((s) => s.id === entry.os)!;
          const done = progress.done.includes(keyOf(entry.os, entry.challenge.id));
          return (
            <Link key={label} to={`/${entry.os}/recruit?task=${entry.challenge.id}`} className="card card-hover block p-4">
              <p className="flex items-center justify-between gap-2 font-mono text-xs font-bold tracking-wider text-muted uppercase">
                <span>{label} · <span style={{ color: tint(system.color) }}>{system.name}</span></span>
                <span className={done ? 'text-neon' : ''}>{done ? <Icon name="check" className="size-4" /> : `${entry.challenge.points} XP`}</span>
              </p>
              <p className="mt-2 font-semibold">{entry.challenge.title[lang]} <span className="text-xs text-amber-400">{'★'.repeat(entry.challenge.difficulty)}</span></p>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{entry.challenge.story[lang]}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
