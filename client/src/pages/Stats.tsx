import { tint } from '../theme';
import PageHeader from '../components/PageHeader';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import GroupCard from '../components/GroupCard';
import RankBar from '../components/RankBar';
import { countOf, xpOf } from '../game';
import { systems } from '../systems';

const card = 'card p-4';

export default function Stats() {
  const { t } = useTranslation();
  const { username, user, progress } = useAccount();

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
          <div className={card}><dt className="text-xs text-muted uppercase">XP</dt><dd className="font-mono text-2xl text-cyan">{xpOf(progress)}</dd></div>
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

      <GroupCard />
    </div>
  );
}
