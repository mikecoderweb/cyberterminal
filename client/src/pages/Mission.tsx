import { tint } from '../theme';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import NotFound from './NotFound';
import Icon from '../components/Icon';
import OsLogo from '../components/OsLogo';
import { LESSON_XP, countOf, isUnlocked, keyOf, sectionsOf } from '../game';
import { useAccount } from '../account';
import type { Text } from '../content/recruit';
import { systems } from '../systems';

export default function Mission() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const { os } = useParams();
  const { progress, role } = useAccount();
  const system = systems.find((item) => item.id === os);
  // Qo'lda ochilgan/yopilgan bo'limlar; tegilmagani o'z holicha (hozirgisi ochiq)
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  if (!system) return <NotFound />;

  const sections = sectionsOf(system.id);
  const count = countOf(progress, system.id);
  const isDone = (id: string) => progress.done.includes(keyOf(system.id, id));
  const next = sections.flatMap((s) => s.entries).find((task) => !isDone(task.id));
  const percent = Math.round((count.done / count.total) * 100);
  const totalXp = sections.flatMap((s) => s.entries).reduce((sum, task) => sum + ('points' in task ? task.points : LESSON_XP), 0);
  const finishedSections = sections.filter((s) => s.entries.every((task) => isDone(task.id))).length;
  const facts = [
    [t('track.tasks'), `${count.done}/${count.total}`],
    [t('track.modules'), `${finishedSections}/${sections.length}`],
    [t('track.xp'), `${totalXp.toLocaleString('en-US')} XP`],
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
        <Icon name="back" className="size-4" /> {t('map.back')}
      </Link>

      <header className="mt-4 flex flex-wrap items-center gap-4 sm:gap-5">
        <span className="card grid size-16 shrink-0 place-items-center" style={{ color: tint(system.color) }}>
          <OsLogo os={system.id} className="size-8" />
        </span>
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="text-2xl font-bold sm:text-3xl">{system.name}</h1>
          <p className="mt-1 text-sm text-muted">{t(`os.${system.id}`)}</p>
        </div>
        <Link to={`/${system.id}/recruit${next ? `?task=${next.id}` : ''}`} className="btn btn-primary w-full sm:w-auto">
          {count.done ? t('game.continue') : t('map.start')} <Icon name="arrow" className="size-4" />
        </Link>
      </header>

      <div className="mt-5 flex max-w-xl items-center gap-3">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
          <span className="block h-full rounded-full bg-neon" style={{ width: `${percent}%` }} />
        </span>
        <span className="text-sm text-muted tabular-nums">{count.done}/{count.total} ({percent}%)</span>
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        {/* O'quv yo'li: yuqoridan pastga, hozirgi bo'lim ochiq turadi */}
        <ol>
          {sections.map(({ id, entries: tasks }, index) => {
            const open = role === 'admin' || tasks.some((task) => isUnlocked(system.id, task.id, progress.done));
            const solved = tasks.filter((task) => isDone(task.id)).length;
            const finished = solved === tasks.length;
            const current = tasks.some((task) => task.id === next?.id);
            const expanded = toggled[id] ?? current;
            return (
              <li key={id} className="relative flex gap-3 pb-3 sm:gap-4">
                {index < sections.length - 1 && <span aria-hidden className={`absolute top-10 bottom-0 left-[0.8125rem] w-px ${finished ? 'bg-neon' : 'bg-line'}`} />}
                <span aria-hidden className={`mt-4 grid size-7 shrink-0 place-items-center rounded-full border-2 ${finished ? 'border-neon bg-neon text-bg' : current ? 'border-neon' : 'border-line'}`}>
                  {finished ? <Icon name="check" className="size-4" /> : current && <span className="size-2.5 rounded-full bg-neon" />}
                </span>
                <div className={`card min-w-0 flex-1 ${current ? '!border-muted/40' : ''}`}>
                  <button type="button" onClick={() => setToggled({ ...toggled, [id]: !expanded })} aria-expanded={expanded} className="flex w-full cursor-pointer items-center gap-4 p-4 text-left">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${open ? 'bg-neon/15 text-neon' : 'bg-raised text-muted'}`}>
                      <Icon name={finished ? 'circle' : open ? 'book' : 'lock'} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate font-semibold ${open ? '' : 'text-muted'}`}>{index + 1}. {t(`groups.${id}`)}</span>
                      <span className="block text-sm text-muted">
                        {/* Qulflangan bo'lim sababini aytadi: foydalanuvchi nima qilishni biladi */}
                        {!open && index > 0 ? t('track.lockedBy', { name: t(`groups.${sections[index - 1].id}`) }) : `${t(finished ? 'track.done' : open ? 'track.active' : 'track.locked')} · ${solved}/${tasks.length}`}
                      </span>
                    </span>
                    <Icon name="chevron" className={`size-4 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                  {expanded && (
                    <ul className="flex flex-wrap gap-2 px-4 pb-4">
                      {tasks.map((task) => {
                        const done = isDone(task.id);
                        const unlocked = role === 'admin' || isUnlocked(system.id, task.id, progress.done);
                        const label = 'command' in task ? task.command : task.title[lang];
                        const look = `flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm ${'command' in task ? 'font-mono' : ''}`;
                        const inner = (
                          <>
                            {'points' in task && <Icon name="flag" className="size-3.5" />}
                            <span className="truncate">{label}</span>
                            {done ? <Icon name="check" className="size-3.5" /> : !unlocked && <Icon name="lock" className="size-3" />}
                          </>
                        );
                        return (
                          <li key={task.id} className="max-w-full">
                            {unlocked ? (
                              <Link to={`/${system.id}/recruit?task=${task.id}`} className={`${look} ${done ? 'border-neon bg-neon font-semibold text-bg' : task.id === next?.id ? 'border-neon text-neon' : 'border-line bg-raised hover:border-neon'}`}>{inner}</Link>
                            ) : (
                              <span className={`${look} border-line text-muted/60`}>{inner}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="font-semibold">{t('track.stats')}</h2>
            <dl className="mt-2 divide-y divide-line text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-3">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="card p-5 text-sm">
            <h2 className="text-base font-semibold">{t('profile.trackCerts')}</h2>
            <p className="mt-2 text-muted">{count.done === count.total ? t('certs.trackReady') : t('profile.trackCertLeft', { n: count.total - count.done })}</p>
            {count.done === count.total && <Link to="/account" className="btn btn-primary mt-3 w-full">{t('profile.certificateDownload')}</Link>}
          </section>
          <p className="text-xs text-muted">{t('map.soon')}</p>
        </aside>
      </div>
    </div>
  );
}
