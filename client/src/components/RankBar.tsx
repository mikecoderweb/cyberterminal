import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { rankOf, xpOf } from '../game';
import type { Progress } from '../progress';

export default function RankBar({ progress }: { progress: Progress }) {
  const { t } = useTranslation();
  const xp = xpOf(progress);
  const rank = rankOf(xp);

  return (
    <div className="w-full max-w-xs text-xs">
      <p className="flex justify-between gap-3">
        <span className="font-semibold">{t(`levels.${rank.id}.name`)}</span>
        <span className="text-muted tabular-nums">{rank.next ? `${xp} / ${rank.next.from} XP` : `${xp} XP`}</span>
      </p>
      <div
        role="progressbar"
        aria-label={t('game.rank')}
        aria-valuenow={Math.round(rank.percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/8"
      >
        <motion.div className="h-full bg-neon" initial={false} animate={{ width: `${rank.percent}%` }} />
      </div>
    </div>
  );
}
