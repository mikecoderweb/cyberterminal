import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { badgesOf } from '../game';
import type { Progress } from '../progress';

export default function Badges({ progress }: { progress: Progress }) {
  const { t } = useTranslation();

  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {badgesOf(progress).map((badge) => (
        <motion.li
          key={badge.id}
          whileHover={{ scale: 1.08 }}
          className={`rounded-xl border p-3 text-center ${badge.earned ? 'border-neon/60 bg-neon/10' : 'border-white/10 bg-panel'}`}
        >
          <span aria-hidden className={`block text-2xl ${badge.earned ? '' : 'opacity-30 grayscale'}`}>{badge.icon}</span>
          <span className={`mt-1 block text-xs ${badge.earned ? '' : 'text-muted'}`}>{t(`game.badges.${badge.id}`)}</span>
          <span className="sr-only">{badge.earned ? '✔' : '🔒'}</span>
        </motion.li>
      ))}
    </ul>
  );
}
