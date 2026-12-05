import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router';
import { OsBackdrop } from '../components/OsLogo';
import RankBar from '../components/RankBar';
import { isUnlocked, keyOf, sectionsOf } from '../game';
import { useAccount } from '../account';
import { systems } from '../systems';

export default function Mission() {
  const { t } = useTranslation();
  const { os } = useParams();
  const { progress, role } = useAccount();
  const system = systems.find((item) => item.id === os);

  if (!system) return <Navigate to="/" replace />;

  return (
    <>
      <OsBackdrop os={system.id} color={system.color} />
      <Link to="/" className="text-muted hover:text-neon">← {t('map.back')}</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold" style={{ color: system.color }}>
          {system.name}: {t('map.title')}
        </h1>
        <RankBar progress={progress} />
      </div>
      <p className="mt-2 text-muted">{t('map.soon')}</p>

      <ol className="relative mx-auto mt-10 max-w-2xl">
        {/* Bekatlarni bog'laydigan chiziq */}
        <motion.span
          aria-hidden
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.9 }}
          className="absolute top-6 bottom-6 left-6 w-0.5 origin-top bg-gradient-to-b from-neon via-cyan to-white/10 sm:left-1/2"
        />
        {/* Har bir bekat — bitta bo'lim: darslar va oxirida challenge */}
        {sectionsOf(system.id).map(({ id, entries: tasks }, index) => {
          // Bekat undagi birinchi vazifa ochilganda ochiladi
          const open = role === 'admin' || tasks.some((task) => isUnlocked(system.id, task.id, progress.done));
          const solved = tasks.filter((task) => progress.done.includes(keyOf(system.id, task.id))).length;
          const target = tasks.find((task) => !progress.done.includes(keyOf(system.id, task.id))) ?? tasks[0];
          const flags = tasks.filter((task) => 'points' in task).length;
          const preview = tasks.flatMap((task) => ('command' in task ? [task.command] : [])).slice(0, 4).join(', ');
          const left = index % 2 === 0;
          return (
            <motion.li
              key={id}
              initial={{ opacity: 0, x: left ? -40 : 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.12 }}
              className={`relative mb-6 pl-16 sm:w-1/2 sm:pl-0 ${left ? 'sm:pr-12' : 'sm:ml-auto sm:pl-12'}`}
            >
              <motion.span
                aria-hidden
                animate={open && index === 0 ? { boxShadow: ['0 0 0 0 rgba(57,255,136,0.6)', '0 0 0 14px rgba(57,255,136,0)'] } : {}}
                transition={{ duration: 1.6, repeat: Infinity }}
                className={`absolute top-3 left-0 z-1 flex size-12 items-center justify-center rounded-full border-2 bg-bg font-mono ${
                  open ? 'border-neon text-neon' : 'border-white/15 text-muted'
                } ${left ? 'sm:right-0 sm:left-auto sm:translate-x-1/2' : 'sm:left-0 sm:-translate-x-1/2'}`}
              >
                {open ? index + 1 : '🔒'}
              </motion.span>
              <div className={`rounded-xl border bg-panel p-4 ${open ? 'border-neon/60' : 'border-white/10 opacity-60'}`}>
                <h2 className="font-bold">{t(`groups.${id}`)} <span className="text-sm font-normal text-violet">🚩 {flags}</span></h2>
                <p className="truncate font-mono text-sm text-muted">{preview}…</p>
                {open && (
                  <>
                    <div className="mt-3 h-1.5 overflow-hidden rounded bg-white/10">
                      <motion.div className="h-full bg-neon" initial={{ width: 0 }} animate={{ width: `${(solved / tasks.length) * 100}%` }} />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="font-mono text-sm text-cyan">{solved}/{tasks.length}</span>
                      <Link to={`/${system.id}/recruit?task=${target.id}`} className="rounded bg-neon px-4 py-2 font-bold text-bg">
                        {solved ? t('game.continue') : t('map.start')} →
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </>
  );
}
