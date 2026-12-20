import { tint } from '../theme';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { levels, type Text } from '../content/recruit';
import { LESSON_XP, keyOf, sectionsOf } from '../game';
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
  // Yangi odamga challenge emas: u hali qulflangan. Linux'ning keyingi darsi beriladi
  const beginner = progress.done.length < 10;
  const lesson = beginner ? sectionsOf('linux').flatMap((s) => s.entries).find((e) => !progress.done.includes(keyOf('linux', e.id))) : undefined;
  const cards = [
    lesson && 'command' in lesson
      ? { label: t('daily.today'), os: 'linux' as const, to: `/linux/recruit?task=${lesson.id}`, done: false, title: lesson.command, text: lesson.what[lang], stars: 0, reward: `${LESSON_XP} XP` }
      : (() => {
          const entry = pick(all, dayNumber());
          return { label: t('daily.today'), os: entry.os, to: `/${entry.os}/recruit?task=${entry.challenge.id}`, done: progress.done.includes(keyOf(entry.os, entry.challenge.id)), title: entry.challenge.title[lang], text: entry.challenge.story[lang], stars: entry.challenge.difficulty, reward: `${entry.challenge.points} XP` };
        })(),
    (() => {
      const entry = pick(hard.length ? hard : all, weekNumber() + 7);
      return { label: t('daily.week'), os: entry.os, to: `/${entry.os}/recruit?task=${entry.challenge.id}`, done: progress.done.includes(keyOf(entry.os, entry.challenge.id)), title: entry.challenge.title[lang], text: entry.challenge.story[lang], stars: entry.challenge.difficulty, reward: `${entry.challenge.points} XP` };
    })(),
  ];
  return (
    <section aria-labelledby="daily-title">
      <h2 id="daily-title" className="mb-3 text-xl font-bold">{t('daily.title')}</h2>
      <div className="grid gap-3">
        {cards.map(({ label, os, to, done, title, text, stars, reward }) => {
          const system = systems.find((s) => s.id === os)!;
          return (
            <Link key={label} to={to} className="card card-hover block p-4">
              <p className="flex items-center justify-between gap-2 font-mono text-xs font-bold tracking-wider text-muted uppercase">
                <span>{label} · <span style={{ color: tint(system.color) }}>{system.name}</span></span>
                <span className={done ? 'text-neon' : ''}>{done ? <Icon name="check" className="size-4" /> : reward}</span>
              </p>
              <p className="mt-2 font-semibold">{title} {stars > 0 && <span className="text-xs text-amber-400">{'★'.repeat(stars)}</span>}</p>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{text}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
