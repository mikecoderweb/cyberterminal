import { AnimatePresence, motion } from 'motion/react';

export type Reward = { title: string; detail: string; big?: boolean };

// Zarralar yo'nalishi oldindan hisoblanadi: har renderda o'zgarmaydi
const particles = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const distance = 180 + (i % 4) * 60;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, glyph: ['1', '0', '★', '#'][i % 4] };
});

export default function AccessGranted({ reward }: { reward: Reward | null }) {
  return (
    <AnimatePresence>
      {reward && (
        <motion.div
          role="status"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center overflow-hidden bg-bg/80"
        >
          {reward.big &&
            particles.map((p, i) => (
              <motion.span
                key={i}
                aria-hidden
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: p.x, y: p.y, opacity: 0 }}
                transition={{ duration: 1.6, ease: 'easeOut', delay: (i % 5) * 0.08 }}
                className="absolute font-mono text-2xl text-cyan"
              >
                {p.glyph}
              </motion.span>
            ))}
          <motion.div
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14 }}
            className={`rounded-xl border-2 bg-panel px-10 py-8 text-center font-mono shadow-[0_0_60px] ${reward.big ? 'border-violet shadow-violet/50' : 'border-neon shadow-neon/40'}`}
          >
            <p className={`text-3xl font-bold ${reward.big ? 'text-violet' : 'text-neon'}`}>{reward.title}</p>
            <p className="mt-3 text-cyan">{reward.detail}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
