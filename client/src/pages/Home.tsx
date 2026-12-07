import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Badges from '../components/Badges';
import CertificateShowcase from '../components/CertificateShowcase';
import DailyTasks from '../components/DailyTasks';
import OsLogo from '../components/OsLogo';
import RankBar from '../components/RankBar';
import TryTerminal from '../components/TryTerminal';
import { countOf } from '../game';
import { useAccount } from '../account';
import { systems } from '../systems';

type Progress = ReturnType<typeof useAccount>['progress'];

/** Tizim kartasi: logotip, tavsif, buyruq belgilari, progress va chaqiruv tugmasi */
function SystemCard({ os, index, progress, compact }: { os: (typeof systems)[number]; index: number; progress: Progress; compact?: boolean }) {
  const { t } = useTranslation();
  const { done, total } = countOf(progress, os.id);
  const percent = Math.round((done / total) * 100);
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }} whileHover={{ y: -6 }} className="h-full">
      <Link
        to={`/${os.id}`}
        className="group relative isolate flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-panel transition-colors hover:border-current focus-visible:border-current"
        style={{ color: os.color }}
      >
        <span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-24 opacity-[0.14]" style={{ background: 'linear-gradient(180deg, currentColor, transparent)' }} />
        <OsLogo os={os.id} className={`absolute -right-6 -bottom-6 -z-10 opacity-[0.07] transition-opacity group-hover:opacity-[0.14] ${compact ? 'size-32' : 'size-44'}`} />
        <div className={`flex flex-1 flex-col ${compact ? 'p-5' : 'p-6'}`}>
          <div className="flex items-center gap-4">
            <span className={`grid shrink-0 place-items-center rounded-xl border border-current/30 bg-current/10 ${compact ? 'size-12' : 'size-14'}`}>
              <OsLogo os={os.id} className={compact ? 'size-7' : 'size-8'} />
            </span>
            <div className="min-w-0">
              <h3 className={`font-bold ${compact ? 'text-xl' : 'text-2xl'}`}>{os.name}</h3>
              <p className="truncate font-mono text-xs opacity-80">{os.prompt}</p>
            </div>
          </div>
          <p className="mt-4 text-sm text-muted">{t(`os.${os.id}`)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {os.commands.map((command) => (
              <code key={command} className="rounded-md border border-current/25 bg-current/10 px-2 py-0.5 font-mono text-xs">{command}</code>
            ))}
          </div>
          <div className="mt-auto pt-5">
            <div className="flex items-center gap-3">
              <span className="h-1.5 flex-1 overflow-hidden rounded bg-white/10">
                <span className="block h-full bg-current transition-[width]" style={{ width: `${percent}%` }} />
              </span>
              <span className="font-mono text-xs text-muted">{done}/{total}</span>
            </div>
            <p className="mt-3 flex items-center justify-between font-mono text-sm font-bold">
              <span>{done >= total ? `✓ ${t('home.completed')}` : done ? t('home.continue') : t('home.start')}</span>
              <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
            </p>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const { progress } = useAccount();

  return (
    <>
      <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold sm:text-5xl">
        {t('home.title')}
      </motion.h1>
      <p className="mt-4 max-w-2xl text-muted">{t('home.subtitle')}</p>

      <TryTerminal />

      <section className="mt-12" aria-labelledby="os-title">
        <h2 id="os-title" className="font-mono text-cyan">$ {t('home.choose')}</h2>
        <p className="mt-1 mb-5 text-sm text-muted">{t('home.chooseHint')}</p>
        <div className="grid gap-5 md:grid-cols-3">
          {systems.filter((os) => os.kind === 'os').map((os, index) => <SystemCard key={os.id} os={os} index={index} progress={progress} />)}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="tools-title">
        <h2 id="tools-title" className="font-mono text-cyan">$ {t('home.tools')}</h2>
        <p className="mt-1 mb-5 text-sm text-muted">{t('home.toolsHint')}</p>
        <div className="grid gap-5 md:grid-cols-3">
          {systems.filter((os) => os.kind === 'tool').map((os, index) => <SystemCard key={os.id} os={os} index={index + 3} progress={progress} compact />)}
        </div>
      </section>

      <DailyTasks />

      <CertificateShowcase />

      <section className="mt-12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-mono text-cyan">$ {t('game.achievements')}</h2>
          <RankBar progress={progress} />
        </div>
        <Badges progress={progress} />
      </section>
    </>
  );
}
