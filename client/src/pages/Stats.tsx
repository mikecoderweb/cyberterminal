import { tint } from '../theme';
import PageHeader from '../components/PageHeader';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import RankBar from '../components/RankBar';
import { countOf, ranks, rankOf, xpOf } from '../game';
import { systems } from '../systems';

const card = 'card p-4';

export default function Stats() {
  const { t } = useTranslation();
  const { username, user, progress } = useAccount();
  const xp = xpOf(progress);

  if (!username)
    return (
      <>
        <PageHeader icon="chart" title={t('stats.title')}>{t('stats.guest')}</PageHeader>
        <Link to="/account?mode=register" className="btn btn-primary">{t('auth.register')}</Link>
      </>
    );

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHeader icon="chart" title={t('stats.title')} />

      <section className="space-y-3">
        <h2 className="label-code">{t('stats.learning')}</h2>
        <RankBar progress={progress} />
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className={card}><dt className="text-xs text-muted uppercase">XP</dt><dd className="font-mono text-2xl text-cyan">{xp}</dd></div>
          <div className={card}><dt className="text-xs text-muted uppercase">{t('streak.label')}</dt><dd className="font-mono text-2xl text-cyan">🔥 {user?.streak ?? 0}</dd></div>
          {systems.map((os) => {
            const { done, total } = countOf(progress, os.id);
            return (
              <div key={os.id} className={card}>
                <dt className="text-xs uppercase" style={{ color: tint(os.color) }}>{os.name}</dt>
                <dd className="font-mono text-2xl">{done}<span className="text-sm text-muted">/{total}</span></dd>
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-white/8"><div className="h-full bg-neon" style={{ width: `${(done / total) * 100}%` }} /></div>
              </div>
            );
          })}
        </dl>
      </section>

      <section className="space-y-3">
        <h2 className="label-code">{t('board.ladder')}</h2>
        <ol className="space-y-2">
          {[...ranks].reverse().map((rank) => {
            const index = ranks.findIndex((r) => r.id === rank.id);
            const here = rankOf(xp).index === index;
            const reached = rankOf(xp).index >= index;
            return (
              <li key={rank.id} aria-current={here || undefined} className={`card flex items-center gap-4 p-3 ${here ? '!border-neon' : reached ? '' : 'opacity-60'}`}>
                <span className={`grid size-9 shrink-0 place-items-center border font-mono font-bold ${reached ? 'border-neon text-neon' : 'border-line text-muted'}`}>{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(`levels.${rank.id}.name`)}</span>
                  <span className="block truncate text-xs text-muted">{t(`levels.${rank.id}.about`)}</span>
                </span>
                <span className="font-mono text-sm whitespace-nowrap text-cyan">{rank.from} XP</span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
