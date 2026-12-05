import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LiveEvent } from '../live';
import PlayerLook from './PlayerLook';

/** O'yinchi qo'shilganda yoki chiqib ketganda burchakda qisqa xabar */
export default function LiveToasts({ events }: { events: LiveEvent[] }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState<LiveEvent[]>([]);
  // Sahifa ochilgunga qadar bo'lgan hodisalar ko'rsatilmaydi
  const last = useRef(events.at(-1)?.seq ?? 0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const fresh = events.filter((e) => e.seq > last.current);
    if (!fresh.length) return;
    last.current = fresh.at(-1)!.seq;
    setShown((old) => [...old, ...fresh].slice(-4));
    timers.current.push(setTimeout(() => setShown((old) => old.filter((e) => !fresh.includes(e))), 3500));
  }, [events]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
      <AnimatePresence>
        {shown.map((event) => (
          <motion.div
            key={event.seq}
            layout
            initial={{ opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 80 }}
            className={`flex items-center gap-3 rounded-lg border bg-panel px-4 py-2 shadow-lg ${event.type === 'join' ? 'border-neon' : 'border-red-400'}`}
          >
            <PlayerLook look={event.look} />
            <span>
              <strong>{event.name}</strong> <span className={event.type === 'join' ? 'text-neon' : 'text-red-300'}>{t(`live.event.${event.type}`)}</span>
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
