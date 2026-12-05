import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Terminal from '../terminal/Terminal';
import { createShell } from '../terminal/shell';

const steps = ['ls -a', 'cat .secret', 'whoami'] as const;

/** Bosh sahifada: hech narsa bosmasdan sinab ko'rish. Progress saqlanmaydi */
export default function TryTerminal() {
  const { t } = useTranslation();
  const shell = useMemo(() => createShell({ 'readme.txt': 'Hidden files start with a dot.\n', '.secret': 'You found it! Now pick a system below.\n', projects: {} }), []);
  const [done, setDone] = useState<string[]>([]);

  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        <h2 className="font-mono text-cyan">$ {t('try.title')}</h2>
        <p className="mt-2 text-sm text-muted">{t('try.text')}</p>
        <ol className="mt-3 space-y-2">
          {steps.map((step) => (
            <li key={step} className={`flex items-center gap-3 rounded-lg border bg-panel px-3 py-2 font-mono text-sm ${done.includes(step) ? 'border-neon text-neon' : 'border-white/10'}`}>
              <span aria-hidden>{done.includes(step) ? '✔' : '›'}</span>
              {step}
            </li>
          ))}
        </ol>
        {done.length === steps.length && <p role="status" className="mt-3 text-sm text-neon">{t('try.done')}</p>}
      </div>
      <Terminal
        compact
        shell={shell}
        welcome={t('try.welcome')}
        onEmptyEnter={() => false}
        onCommand={(line, result) => {
          const step = steps.find((s) => s === line.replace(/\s+/g, ' '));
          if (step && result.ok) setDone((old) => (old.includes(step) ? old : [...old, step]));
        }}
      />
    </motion.section>
  );
}
