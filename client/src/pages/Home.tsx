import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Badges from '../components/Badges';
import CertificateShowcase from '../components/CertificateShowcase';
import OsLogo from '../components/OsLogo';
import RankBar from '../components/RankBar';
import TryTerminal from '../components/TryTerminal';
import { countOf } from '../game';
import { useAccount } from '../account';
import { systems } from '../systems';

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

      <h2 className="mt-12 mb-5 font-mono text-cyan">$ {t('home.choose')}</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {systems.map((os, index) => (
          <motion.div
            key={os.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.12 }}
            whileHover={{ y: -8 }}
          >
            <Link
              to={`/${os.id}`}
              className="relative isolate block h-full overflow-hidden rounded-xl border border-white/10 bg-panel p-6 transition-colors hover:border-current focus-visible:border-current"
              style={{ color: os.color }}
            >
              <OsLogo os={os.id} className="absolute -right-5 -bottom-4 -z-10 size-36 opacity-[0.12]" />
              <p className="font-mono text-xs">{os.prompt}</p>
              <h3 className="mt-3 text-2xl font-bold">{os.name}</h3>
              <p className="mt-2 text-sm text-muted">{t(`os.${os.id}`)}</p>
              <p className="mt-5 font-mono text-xs">{os.commands.join('  ')}</p>
              <div className="mt-4 flex items-center gap-3">
                <span className="h-1.5 flex-1 overflow-hidden rounded bg-white/10">
                  <span className="block h-full bg-current" style={{ width: `${(countOf(progress, os.id).done / countOf(progress, os.id).total) * 100}%` }} />
                </span>
                <span className="font-mono text-xs text-muted">{countOf(progress, os.id).done}/{countOf(progress, os.id).total}</span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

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
