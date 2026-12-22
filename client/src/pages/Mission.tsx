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

      <header className="card mt-4 flex flex-wrap items-center gap-5 p-5 sm:p-6" style={{ borderTopColor: system.color, borderTopWidth: 2 }}>
        <span className="grid size-16 shrink-0 place-items-center rounded border border-line bg-raised" style={{ color: tint(system.color) }}>
          <OsLogo os={system.id} className="size-8" />
        </span>
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="text-2xl font-bold sm:text-3xl">{system.name}</h1>
          <p className="mt-1 text-sm text-muted">{t(`os.${system.id}`)}</p>
          <div className="mt-3 flex max-w-md items-center gap-3">
            <span className="h-1 flex-1 bg-raised"><span className="block h-full bg-neon" style={{ width: `${percent}%` }} /></span>
            <span className="font-mono text-xs text-muted tabular-nums">{count.done}/{count.total} · {percent}%</span>
          </div>
        </div>
        <Link to={`/${system.id}/recruit${next ? `?task=${next.id}` : ''}`} className="btn btn-primary w-full sm:w-auto sm:!px-8">
          {count.done ? t('game.continue') : t('map.start')} <Icon name="arrow" className="size-4" />
        </Link>
      </header>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        {/* Modullar: ochilganda vazifalar jadval bo'lib turadi */}
        <ol className="space-y-3">
          {sections.map(({ id, entries: tasks }, index) => {
            const open = role === 'admin' || tasks.some((task) => isUnlocked(system.id, task.id, progress.done));
            const solved = tasks.filter((task) => isDone(task.id)).length;
            const finished = solved === tasks.length;
            const current = tasks.some((task) => task.id === next?.id);
            const expanded = toggled[id] ?? current;
            return (
              <li key={id} className={`card overflow-hidden ${current ? '!border-edge' : ''}`}>
                <button type="button" onClick={() => setToggled({ ...toggled, [id]: !expanded })} aria-expanded={expanded} className="flex w-full cursor-pointer items-center gap-4 px-4 py-3 text-left hover:bg-raised">
                  <span className={`w-8 shrink-0 font-mono text-sm font-bold ${finished || current ? 'text-neon' : 'text-muted'}`}>{String(index + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-semibold ${open ? '' : 'text-muted'}`}>{t(`groups.${id}`)}</span>
                    {/* Qulflangan bo'lim sababini aytadi: foydalanuvchi nima qilishni biladi */}
                    {!open && index > 0 && <span className="block text-xs text-muted">{t('track.lockedBy', { name: t(`groups.${sections[index - 1].id}`) })}</span>}
                  </span>
                  <span className="font-mono text-xs text-muted tabular-nums">{solved}/{tasks.length}</span>
                  <Icon name={finished ? 'check' : open ? 'chevron' : 'lock'} className={`size-4 ${finished ? 'text-neon' : 'text-muted'} ${open && !finished && expanded ? 'rotate-180' : ''}`} />
                </button>
                {expanded && (
                  <ul className="border-t border-line">
                    {tasks.map((task) => {
                      const done = isDone(task.id);
                      const unlocked = role === 'admin' || isUnlocked(system.id, task.id, progress.done);
                      const here = task.id === next?.id;
                      const challenge = 'points' in task;
                      const row = `flex items-center gap-4 border-b border-line px-4 py-2.5 text-sm last:border-b-0 ${here ? 'bg-neon/8 shadow-[inset_2px_0_0_var(--color-neon)]' : ''}`;
                      const inner = (
                        <>
                          <Icon name={done ? 'check' : !unlocked ? 'lock' : challenge ? 'flag' : 'learn'} className={`size-4 ${done || here ? 'text-neon' : 'text-muted'}`} />
                          <span className={`min-w-0 flex-1 truncate ${'command' in task ? 'font-mono' : 'font-semibold'}`}>{'command' in task ? task.command : task.title[lang]}</span>
                          {'difficulty' in task && <span aria-label={`${task.difficulty}/3`} className="hidden gap-0.5 sm:flex">{[1, 2, 3].map((i) => <span key={i} className={`h-3 w-1 ${i <= task.difficulty ? ['bg-neon', 'bg-amber-400', 'bg-coral'][task.difficulty - 1] : 'bg-raised'}`} />)}</span>}
                          <span className="w-16 shrink-0 text-right font-mono text-xs text-muted tabular-nums">{'points' in task ? task.points : LESSON_XP} XP</span>
                        </>
                      );
                      return <li key={task.id}>{unlocked ? <Link to={`/${system.id}/recruit?task=${task.id}`} className={`${row} hover:bg-raised`}>{inner}</Link> : <span className={`${row} text-muted/60`}>{inner}</span>}</li>;
                    })}
                  </ul>
                )}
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
