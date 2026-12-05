import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { LivePlayer } from '../live';
import PlayerLook from './PlayerLook';

const mark = (place: number) => ['🥇', '🥈', '🥉'][place - 1] ?? place;

/** Barcha o'yinchilar o'rni bilan. O'rinlar almashganda qatorlar siljib o'tadi */
export default function Scoreboard({ players, gains, total }: { players: LivePlayer[]; gains?: boolean; total?: number }) {
  const { t } = useTranslation();
  return (
    <ol className="mx-auto w-full max-w-xl space-y-2">
      {players.map((player) => (
        <motion.li layout key={player.name} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} className={`flex items-center gap-3 rounded-lg border bg-panel px-4 py-2 ${player.me ? 'border-neon' : 'border-white/10'}`}>
          <span className="w-8 text-center font-mono text-lg">{mark(player.place)}</span>
          <PlayerLook look={player.look} />
          <span className="min-w-0 flex-1 truncate font-bold">{player.name}</span>
          {gains && <span className="font-mono text-sm text-neon">{player.gained ? `+${player.gained}` : '—'}</span>}
          {total !== undefined && <span className="text-sm text-muted">{t('live.correct', { n: player.correct, total })}</span>}
          <span className="w-20 text-right font-mono text-cyan">{player.score}</span>
        </motion.li>
      ))}
    </ol>
  );
}

/** Savol paytida terminalga joy qoldiradigan ixcham ko'rinish */
export function Standings({ players }: { players: LivePlayer[] }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t('live.standings')} className="flex max-h-24 flex-wrap gap-2 overflow-y-auto">
      {players.map((player) => (
        <motion.li layout key={player.name} className={`flex items-center gap-2 rounded-full border bg-panel py-1 pr-3 pl-2 text-sm ${player.me ? 'border-neon' : 'border-white/10'}`}>
          <span className="font-mono">{mark(player.place)}</span>
          <PlayerLook look={player.look} size={22} />
          <span className="max-w-28 truncate font-bold">{player.name}</span>
          <span className="font-mono text-cyan">{player.score}</span>
          {player.solved && <span className="text-neon">✔</span>}
        </motion.li>
      ))}
    </ol>
  );
}
