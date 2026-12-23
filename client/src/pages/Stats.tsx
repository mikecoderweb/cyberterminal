import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import type { Text } from '../content/recruit';
import Icon from '../components/Icon';
import PageHeader from '../components/PageHeader';
import { keyOf, ranks, rankOf, sectionsOf, xpOf } from '../game';
import { categoryOf, systems } from '../systems';
import { tint } from '../theme';

export default function Stats() {
  const { t, i18n } = useTranslation();
  const { username, user, progress } = useAccount();

  if (!username)
    return (
      <>
        <PageHeader icon="chart" title={t('stats.title')}>{t('stats.guest')}</PageHeader>
        <Link to="/account?mode=register" className="btn btn-primary">{t('auth.register')}</Link>
      </>
    );

  const xp = xpOf(progress);
  const rank = rankOf(xp);
  const done = new Set(progress.done);
  const tracks = systems.map((system) => {
    const sections = sectionsOf(system.id).map((s) => ({ id: s.id, cells: s.entries.map((e) => ({ entry: e, done: done.has(keyOf(system.id, e.id)) })) }));
    const cells = sections.flatMap((s) => s.cells);
    return { system, sections, total: cells.length, done: cells.filter((c) => c.done).length, next: cells.find((c) => !c.done)?.entry };
  });
  // Keyingi qadam: eng oxirgi işlangan, hali tugamagan yönaliş
  const recent = [...progress.done].reverse().map((key) => tracks.find((tr) => tr.next && tr.sections.some((s) => s.cells.some((c) => keyOf(tr.system.id, c.entry.id) === key)))).find(Boolean);
  const focus = recent ?? tracks.find((tr) => tr.next);
  const solved = tracks.reduce((sum, tr) => sum + tr.done, 0);
  const all = tracks.reduce((sum, tr) => sum + tr.total, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <PageHeader icon="chart" title={t('stats.title')} />

      <section aria-label={t('board.ladder')}>
        <ol className="grid gap-x-1 gap-y-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {ranks.map((r, i) => {
            const fill = i < rank.index ? 100 : i === rank.index ? rank.percent : 0;
            const here = i === rank.index;
            return (
              <li key={r.id} aria-current={here || undefined}>
                <div aria-hidden className="h-2 bg-white/10"><div className="h-full bg-neon" style={{ width: `${fill}%` }} /></div>
                <p className={`mt-2 font-display font-bold ${here ? 'text-neon' : i > rank.index ? 'text-muted' : ''}`}>{t(`levels.${r.id}.name`)}</p>
                <p className="font-mono text-xs text-muted">{here && rank.next ? `${xp} / ${rank.next.from} XP` : `${r.from} XP`}</p>
                {here && <p className="mt-1 text-xs">{t(`levels.${r.id}.about`)}</p>}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        {focus?.next && (
          <Link to={`/${focus.system.id}/recruit?task=${focus.next.id}`} className="card card-hover flex flex-wrap items-center justify-between gap-4 !border-neon/50 p-5">
            <span className="min-w-0">
              <span className="block text-sm text-muted">{t('home.next')} · {focus.system.name}</span>
              <span className="mt-1 block font-mono text-xl font-bold break-words">
                <span className="text-neon">$ </span>{'command' in focus.next ? focus.next.command : focus.next.title[i18n.language as keyof Text]}
                <span aria-hidden className="cursor-blink text-neon">▋</span>
              </span>
            </span>
            <span className="btn btn-primary">{t('game.continue')} <Icon name="arrow" className="size-4" /></span>
          </Link>
        )}
        <dl className="card grid grid-cols-3 divide-x divide-line">
          {[[t('home.statTasks'), `${solved}/${all}`], ['XP', xp], [t('streak.label'), user?.streak ?? 0]].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-center px-5 py-4 text-center">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-mono text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section>
        <h2 className="text-xl font-bold">{t('stats.map')}</h2>
        <p className="mt-1 text-sm text-muted">{t('stats.mapHint')}</p>
        {(['systems', 'dev', 'security'] as const).map((category) => (
          <div key={category} className="mt-6">
            <h3 className="font-display text-sm font-bold text-muted">{t(`home.${category}`)}</h3>
            <ul className="mt-2 border-t border-line">
              {tracks.filter((tr) => categoryOf(tr.system) === category).map((tr) => (
                <li key={tr.system.id}>
                  <Link to={`/${tr.system.id}`} className="grid items-center gap-x-4 gap-y-2 border-b border-line px-2 py-3 hover:bg-raised grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[11rem_minmax(0,1fr)_4.5rem]">
                    <span className="text-sm font-semibold" style={{ color: tint(tr.system.color) }}>{tr.system.name}</span>
                    <span className="text-right font-mono text-sm md:order-last">{tr.done}<span className="text-muted">/{tr.total}</span></span>
                    <span aria-hidden className="col-span-2 flex flex-wrap gap-x-2.5 gap-y-1 md:col-span-1">
                      {tr.sections.map((s) => (
                        <span key={s.id} className="flex flex-wrap gap-0.5">
                          {s.cells.map((c) => <span key={c.entry.id} className="size-2.5 rounded-[2px] bg-white/10" style={c.done ? { backgroundColor: tr.system.color } : undefined} />)}
                        </span>
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
