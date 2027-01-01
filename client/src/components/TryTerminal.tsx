import { motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Terminal from '../terminal/Terminal';
import { createShell } from '../terminal/shell';

const steps = ['ls -a', 'cat .secret', 'whoami'] as const;

/** Bosh sahifada: hech narsa bosmasdan sinab ko'rish. Progress saqlanmaydi */
export default function TryTerminal({ quick = false }: { quick?: boolean }) {
  const { t } = useTranslation();
  const shell = useMemo(() => createShell({ 'readme.txt': 'Hidden files start with a dot.\n', '.secret': t('try.secret'), projects: {} }), [t]);
  const [done, setDone] = useState<string[]>([]);
  // Keyingi bosiladigan buyruq ajralib turadi: "nima qilay?" degan savol qolmaydi
  const next = steps.find((s) => !done.includes(s));
  const typeIn = useRef<((text: string) => void) | null>(null);
  // Qatorni tozalab, buyruqni yozib, darrov bajaradi: klaviatura kerak emas
  const run = (step: string) => ['\x05', '\x15', step, '\r'].forEach((data) => typeIn.current?.(data));

  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card min-w-0 p-4 sm:p-5">
      <h2 className="font-semibold">{t('try.title')}</h2>
      <p className="mt-1 text-sm text-muted">{t(quick ? 'try.quickText' : 'try.text')}</p>
      {quick && next && (
        <button type="button" onClick={() => run(next)} className="btn btn-primary mt-3 w-full !py-3.5 !text-base">
          ▶ {t('try.run')}: <span className="font-mono">{next}</span>
        </button>
      )}
      <ol className="my-3 flex flex-wrap gap-2">
        {steps.map((step, index) => (
          <li key={step}>
            {/* Bosilsa buyruq terminalga yoziladi: nima yozishni o'ylab o'tirmaslik uchun */}
            <button
              type="button"
              onClick={() => typeIn.current?.(step)}
              aria-label={`${t('try.insert')}: ${step}`}
              className={`flex cursor-pointer items-center gap-2 border px-3.5 py-2 font-mono text-sm ${done.includes(step) ? 'border-neon/50 bg-neon/10 text-neon' : step === next ? 'border-neon bg-raised ring-2 ring-neon/30 hover:bg-neon/10' : 'border-line bg-raised text-muted hover:border-neon/50'}`}
            >
              <span aria-hidden className="grid size-5 place-items-center rounded-full bg-current/15 text-xs">{done.includes(step) ? '✔' : index + 1}</span>
              {step}
            </button>
          </li>
        ))}
      </ol>
      <Terminal
        compact
        inject={typeIn}
        shell={shell}
        welcome={quick ? '' : t('try.welcome')}
        onEmptyEnter={() => false}
        onCommand={(line, result) => {
          const step = steps.find((s) => s === line.replace(/\s+/g, ' '));
          if (step && result.ok) setDone((old) => (old.includes(step) ? old : [...old, step]));
        }}
      />
      {done.length === steps.length && (
        <div role="status" className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-neon/40 bg-neon/10 p-3">
          <span className="text-sm text-neon">{t('try.done')}</span>
          <Link to="/linux/recruit?task=pwd" className="btn btn-primary">{t('try.cta')}</Link>
        </div>
      )}
    </motion.section>
  );
}
