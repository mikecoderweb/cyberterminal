import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { rankOf } from '../game';

type Board = { me: { place: number; xp: number }; players?: { username: string; xp: number }[] };

export default function Leaderboard() {
  const { t } = useTranslation();
  const { username } = useAccount();
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!username) return;
    fetch('/api/leaderboard')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: Board) => setBoard(data))
      .catch(() => setFailed(true));
  }, [username]);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-mono text-2xl text-neon">$ {t('board.title')}</h1>
      {!username && (
        <p className="mt-4 text-muted">
          {t('board.guest')}{' '}
          <Link to="/account?mode=register" className="font-bold text-neon underline">{t('auth.register')}</Link>
        </p>
      )}
      {failed && <p role="alert" className="mt-4 text-red-400">{t('auth.errors.server')}</p>}

      {board && (
        <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-6 rounded-xl border border-neon/60 bg-panel p-8 text-center">
          <p className="text-sm text-muted uppercase">{t('board.yourPlace')}</p>
          <p className="mt-2 font-mono text-6xl font-bold text-neon">#{board.me.place}</p>
          <p className="mt-3 font-mono text-cyan">
            {t(`levels.${rankOf(board.me.xp).id}.name`)} · {board.me.xp} XP
          </p>
        </motion.div>
      )}

      {/* Ro'yxatni server faqat adminga yuboradi */}
      {board?.players && (
        <ol className="mt-6 space-y-2">
          {board.players.map((player, index) => (
            <li
              key={player.username}
              className={`flex items-center gap-4 rounded-lg border bg-panel p-3 ${player.username === username ? 'border-neon' : 'border-white/10'}`}
            >
              <span className="w-8 text-center font-mono">{['🥇', '🥈', '🥉'][index] ?? index + 1}</span>
              <span className="min-w-0 flex-1 truncate font-bold">{player.username}</span>
              <span className="text-sm text-muted">{t(`levels.${rankOf(player.xp).id}.name`)}</span>
              <span className="font-mono text-cyan">{player.xp} XP</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
