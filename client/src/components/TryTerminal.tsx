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
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card min-w-0 p-4 sm:p-5">
      <h2 className="font-semibold">{t('try.title')}</h2>
      <p className="mt-1 text-sm text-muted">{t('try.text')}</p>
      <ol className="my-3 flex flex-wrap gap-2">
        {steps.map((step) => (
          <li key={step} className={`flex items-center gap-2 border px-3 py-1.5 font-mono text-sm ${done.includes(step) ? 'border-neon/50 bg-neon/10 text-neon' : 'border-line bg-raised'}`}>
            <span aria-hidden>{done.includes(step) ? '✔' : '›'}</span>
            {step}
          </li>
        ))}
      </ol>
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
      {done.length === steps.length && <p role="status" className="mt-3 text-sm text-neon">{t('try.done')}</p>}
    </motion.section>
  );
}
