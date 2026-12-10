import { tint } from '../theme';
import PageHeader from '../components/PageHeader';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import GroupCard from '../components/GroupCard';
import RankBar from '../components/RankBar';
import { countOf, xpOf } from '../game';
import { systems } from '../systems';

type Result = { id: string; name: string; host: string; os: string; place: number; players: number; score: number; correct: number; total: number; at: string };

const card = 'card p-4';

export default function Stats() {
  const { t, i18n } = useTranslation();
  const { username, user, progress } = useAccount();
  const [games, setGames] = useState<Result[] | null>(null);
  const [pending, setPending] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!username) return;
    void fetch('/api/history')
      .then(async (response) => (response.ok ? setGames(((await response.json()) as { games: Result[] }).games) : setFailed(true)))
      .catch(() => setFailed(true));
  }, [username]);

  if (!username)
    return (
      <>
        <PageHeader icon="chart" title={t('stats.title')}>{t('stats.guest')}</PageHeader>
        <Link to="/account?mode=register" className="btn btn-primary">{t('auth.register')}</Link>
      </>
    );

  const remove = async (id: string) => {
    const response = await fetch(`/api/history/${id}`, { method: 'DELETE' }).catch(() => null);
    setPending('');
    setFailed(!response?.ok);
    if (response?.ok) setGames((old) => old?.filter((g) => g.id !== id) ?? null);
  };

  const list = games ?? [];
  const asked = list.reduce((sum, g) => sum + g.total, 0);
  const totals = [
    ['games', list.length],
    ['wins', list.filter((g) => g.place === 1).length],
    ['podium', list.filter((g) => g.place <= 3).length],
    ['accuracy', asked ? `${Math.round((list.reduce((sum, g) => sum + g.correct, 0) / asked) * 100)}%` : '—'],
    ['best', list.length ? Math.max(...list.map((g) => g.score)) : '—'],
  ] as const;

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

      <section className="space-y-3">
        <h2 className="label-code">{t('stats.history')}</h2>
        {failed && <p role="alert" className="text-sm text-red-400">{t('auth.errors.server')}</p>}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {totals.map(([key, value]) => (
            <div key={key} className={card}><dt className="text-xs text-muted uppercase">{t(`stats.${key}`)}</dt><dd className="font-mono text-2xl text-cyan">{games ? value : '…'}</dd></div>
          ))}
        </dl>
        {games?.length === 0 && <p className="text-muted">{t('stats.empty')} <Link to="/live" className="text-neon underline">{t('live.title')}</Link></p>}
        <ul className="space-y-2">
          {list.map((game) => (
            <motion.li layout key={game.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`${card} flex flex-wrap items-center gap-x-4 gap-y-2`}>
              <span className="w-10 text-center font-mono text-2xl">{['🥇', '🥈', '🥉'][game.place - 1] ?? game.place}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{game.name || t('stats.gameOf', { host: game.host })}</span>
                <span className="block text-xs text-muted">
                  {systems.find((s) => s.id === game.os)?.name} · {t('stats.host')}: {game.host} · {new Date(game.at).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </span>
              <span className="text-sm text-muted">{t('stats.place', { place: game.place, players: game.players })}</span>
              <span className="text-sm text-muted">{t('live.correct', { n: game.correct, total: game.total })}</span>
              <span className="font-mono text-cyan">{game.score}</span>
              {pending === game.id ? (
                <span className="flex items-center gap-2 text-sm text-red-300">
                  {t('admin.confirm.delete')}
                  <button onClick={() => void remove(game.id)} className="cursor-pointer underline">{t('admin.yes')}</button>
                  <button onClick={() => setPending('')} className="cursor-pointer underline">{t('admin.no')}</button>
                </span>
              ) : (
                <button onClick={() => setPending(game.id)} className="cursor-pointer text-sm text-muted underline hover:text-red-300">{t('admin.delete')}</button>
              )}
            </motion.li>
          ))}
        </ul>
      </section>
    </div>
  );
}
