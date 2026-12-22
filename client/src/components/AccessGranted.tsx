import { AnimatePresence, motion } from 'motion/react';
import Icon from './Icon';

export type Reward = { title: string; detail: string; big?: boolean };

/** Burchakdagi qisqa tizim xabari: ishni to'smaydi */
export default function AccessGranted({ reward }: { reward: Reward | null }) {
  return (
    <AnimatePresence>
      {reward && (
        <motion.div
          role="status"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ duration: 0.2 }}
          className={`card pointer-events-none fixed right-3 bottom-20 z-50 flex max-w-[calc(100vw-1.5rem)] items-center gap-4 border-l-4 px-5 py-4 font-mono shadow-2xl shadow-black/60 lg:right-6 lg:bottom-6 ${reward.big ? '!border-l-violet' : '!border-l-neon'}`}
        >
          <Icon name={reward.big ? 'trophy' : 'check'} className={`size-7 ${reward.big ? 'text-violet' : 'text-neon'}`} />
          <span>
            <span className="block text-sm font-bold tracking-widest uppercase">{reward.title}</span>
            <span className="block text-sm text-muted">{reward.detail}</span>
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
