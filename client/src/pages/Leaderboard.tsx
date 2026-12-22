import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { rankOf, ranks, xpOf } from '../game';
import PageHeader from '../components/PageHeader';

type Board = { me: { place: number; xp: number }; players?: { username: string; xp: number }[] };

export default function Leaderboard() {
  const { t } = useTranslation();
  const { username, progress } = useAccount();
  const xp = xpOf(progress);
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [top, setTop] = useState<NonNullable<Board['players']>>([]);

  useEffect(() => {
    fetch('/api/leaderboard/public')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: Board) => setTop(data.players ?? []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!username) return;
    fetch('/api/leaderboard')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: Board) => setBoard(data))
      .catch(() => setFailed(true));
  }, [username]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader icon="trophy" title={t('board.title')} />
      {!username && (
        <p className="mt-4 text-muted">
          {t('board.guest')}{' '}
          <Link to="/account?mode=register" className="font-bold text-neon underline">{t('auth.register')}</Link>
        </p>
      )}
      {failed && <p role="alert" className="mt-4 text-red-400">{t('auth.errors.server')}</p>}

      {board && (
        <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-6 card p-8 text-center">
          <p className="text-sm text-muted uppercase">{t('board.yourPlace')}</p>
          <p className="mt-2 font-mono text-6xl font-bold text-neon">#{board.me.place}</p>
          <p className="mt-3 font-mono text-cyan">
            {t(`levels.${rankOf(board.me.xp).id}.name`)} · {board.me.xp} XP
          </p>
        </motion.div>
      )}

      {/* Admin to'liq ro'yxatni, qolganlar ochiq profilli top-10 ni ko'radi */}
      {!board?.players && top.length > 0 && <h2 className="label-code mt-8">{t('board.top')}</h2>}
      {(board?.players ?? top).length > 0 && (
        <ol className="mt-3 space-y-2">
          {(board?.players ?? top).map((player, index) => (
            <li
              key={player.username}
              className={`flex items-center gap-4 card p-3 ${player.username === username ? 'border-neon' : 'border-line'}`}
            >
              <span className="w-8 text-center font-mono">{['🥇', '🥈', '🥉'][index] ?? index + 1}</span>
              <span className="min-w-0 flex-1 truncate font-bold">{player.username}</span>
              <span className="text-sm text-muted">{t(`levels.${rankOf(player.xp).id}.name`)}</span>
              <span className="font-mono text-cyan">{player.xp} XP</span>
            </li>
          ))}
        </ol>
      )}

      <h2 className="label-code mt-8">{t('board.ladder')}</h2>
      <ol className="mt-3 space-y-2">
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
    </div>
  );
}
