import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAccount } from '../account';
import type { Text } from '../content/recruit';
import { sectionsOf } from '../game';
import { liveSend } from '../live';
import { systems } from '../systems';
import type { OS } from '../terminal/shell';

const field = 'rounded border border-white/15 bg-bg px-3 py-2 font-mono focus:border-neon focus:outline-none';
const MAX = 30;
const shuffle = <T,>(list: T[]) => [...list].map((item) => [Math.random(), item] as const).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

export default function Live() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const { username } = useAccount();
  const navigate = useNavigate();
  const [os, setOs] = useState<OS>('linux');
  // Bo'sh bo'lsa savollar o'zi tanlanadi
  const [chosen, setChosen] = useState<string[]>([]);
  // Matn sifatida: yozayotganda maydonni bo'sh qoldirish mumkin bo'lsin
  const [count, setCount] = useState('5');
  const [seconds, setSeconds] = useState(60);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const sections = sectionsOf(os);

  /** Bo'limni butunlay belgilash yoki olib tashlash; chegaradan oshgani qo'shilmaydi */
  const toggleSection = (ids: string[], on: boolean) => {
    const rest = chosen.filter((id) => !ids.includes(id));
    setChosen(on ? [...rest, ...ids].slice(0, MAX) : rest);
  };

  const join = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(`/live/${String(new FormData(event.currentTarget).get('code'))}`);
  };

  const create = async () => {
    // Vazifalar dasturdagi tartibda so'raladi: osonidan qiyiniga
    const order = sections.flatMap((s) => s.entries.map((e) => e.id));
    // Tasodifiy tanlov boshlang'ich uch bo'limdan: o'yinchilar akkauntsiz ham bo'lishi mumkin
    const pool = sections.slice(0, 3).flatMap((s) => s.entries.map((e) => e.id));
    const wanted = Number(count);
    if (!chosen.length && !(Number.isInteger(wanted) && wanted >= 1 && wanted <= MAX)) return setError('setup');
    setError('');
    const picked = chosen.length ? chosen : shuffle(pool.length >= wanted ? pool : order).slice(0, wanted);
    const { data, error } = await liveSend<{ code: string }>('', { os, seconds, name, tasks: order.filter((id) => picked.includes(id)) });
    if (data) navigate(`/live/${data.code}`);
    else setError(error!);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h1 className="font-mono text-2xl text-neon">$ {t('live.title')}</h1>

      <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} onSubmit={join} className="rounded-xl border border-neon/40 bg-panel p-6 text-center">
        <p className="mb-3 font-bold">{t('live.joinTitle')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} aria-label={t('live.code')} placeholder="000000" autoComplete="off" className={`${field} w-48 text-center text-2xl tracking-[0.3em]`} />
          <button className="cursor-pointer rounded bg-neon px-6 py-2 font-bold text-bg">{t('group.join')}</button>
        </div>
      </motion.form>

      <section className="rounded-xl border border-white/10 bg-panel p-6">
        <h2 className="font-mono text-cyan">$ {t('live.hostTitle')}</h2>
        {!username ? (
          <p className="mt-3 text-muted">
            {t('live.needAccount')} <Link to="/account?mode=register" className="font-bold text-neon underline">{t('auth.register')}</Link>
          </p>
        ) : (
          <>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t('live.gameName')} aria-label={t('live.gameName')} autoComplete="off" className={`${field} mt-4 w-full text-sm`} />
            <div className="mt-3 flex flex-wrap gap-2">
              {systems.map((system) => (
                <button
                  key={system.id}
                  onClick={() => {
                    setOs(system.id);
                    setChosen([]);
                  }}
                  aria-pressed={os === system.id}
                  className="cursor-pointer rounded border border-white/20 px-3 py-1.5 text-sm aria-pressed:border-neon aria-pressed:bg-neon aria-pressed:text-bg"
                >
                  {system.name}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-muted">
                {t('live.count')}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  autoComplete="off"
                  value={chosen.length || count}
                  disabled={chosen.length > 0}
                  onChange={(e) => setCount(e.target.value.replace(/\D/g, ''))}
                  className={`${field} mt-1 block w-full disabled:opacity-50`}
                />
              </label>
              <label className="text-sm text-muted">
                {t('live.time')}
                <select value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} className={`${field} mt-1 block w-full`}>
                  {[30, 60, 90, 120, 180].map((n) => (
                    <option key={n} value={n}>{t('live.seconds', { n })}</option>
                  ))}
                </select>
              </label>
            </div>

            <details className="mt-4">
              <summary className="cursor-pointer text-sm text-cyan">{t('live.pick')}</summary>
              {chosen.length >= MAX && <p role="status" className="mt-2 text-sm text-yellow-300">{t('live.limit', { n: MAX })}</p>}
            <div className="mt-2 max-h-80 space-y-1 overflow-y-auto rounded border border-white/10 p-3">
              {sections.map((section) => {
                const ids = section.entries.map((entry) => entry.id);
                const picked = ids.filter((id) => chosen.includes(id)).length;
                return (
                  <div key={`${os}-${section.id}`} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      aria-label={t(`groups.${section.id}`)}
                      checked={picked === ids.length}
                      ref={(box) => {
                        if (box) box.indeterminate = picked > 0 && picked < ids.length;
                      }}
                      disabled={!picked && chosen.length >= MAX}
                      onChange={() => toggleSection(ids, picked === 0)}
                      className="mt-0.5 accent-neon"
                    />
                    <details className="min-w-0 flex-1">
                      <summary className="cursor-pointer font-mono text-xs text-cyan uppercase">{t(`groups.${section.id}`)} <span className="text-muted">{picked}/{ids.length}</span></summary>
                      <div className="grid gap-x-3 py-2 sm:grid-cols-2">
                        {section.entries.map((entry) => (
                          <label key={entry.id} className="flex cursor-pointer items-center gap-2 py-0.5 text-sm">
                            <input
                              type="checkbox"
                              checked={chosen.includes(entry.id)}
                              disabled={!chosen.includes(entry.id) && chosen.length >= MAX}
                              onChange={(e) => setChosen(e.target.checked ? [...chosen, entry.id] : chosen.filter((id) => id !== entry.id))}
                              className="accent-neon"
                            />
                            <span className="font-mono">{'command' in entry ? entry.command : `🚩 ${entry.title[lang]}`}</span>
                          </label>
                        ))}
                      </div>
                    </details>
                  </div>
                );
              })}
            </div>

              {chosen.length > 0 && (
                <button onClick={() => setChosen([])} className="mt-2 cursor-pointer text-sm text-muted underline hover:text-neon">{t('live.clear')}</button>
              )}
            </details>

            <button onClick={() => void create()} className="mt-4 cursor-pointer rounded bg-neon px-5 py-2 font-bold text-bg">
              ▶ {t('live.create')}
            </button>
            {error && <p role="alert" className="mt-3 text-sm text-red-400">{t(`live.errors.${error}`, { defaultValue: t('auth.errors.server') })}</p>}
          </>
        )}
      </section>

      {username && (
        <p className="text-center text-sm text-muted">
          {t('live.groupHint')} <Link to="/groups" className="text-cyan underline">👥 {t('group.create')}</Link>
        </p>
      )}
    </div>
  );
}
