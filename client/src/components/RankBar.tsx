import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { rankOf, xpOf } from '../game';
import type { Progress } from '../progress';

export default function RankBar({ progress }: { progress: Progress }) {
  const { t } = useTranslation();
  const xp = xpOf(progress);
  const rank = rankOf(xp);

  return (
    <div className="w-full max-w-xs font-mono text-xs">
      <p className="flex justify-between gap-3">
        <span className="text-neon">▲ {t(`levels.${rank.id}.name`)}</span>
        <span className="text-cyan">{rank.next ? `${xp} / ${rank.next.from} XP` : `${xp} XP`}</span>
      </p>
      <div
        role="progressbar"
        aria-label={t('game.rank')}
        aria-valuenow={Math.round(rank.percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1 h-2 overflow-hidden rounded bg-white/10"
      >
        <motion.div className="h-full bg-gradient-to-r from-neon to-cyan" initial={false} animate={{ width: `${rank.percent}%` }} />
      </div>
    </div>
  );
}
