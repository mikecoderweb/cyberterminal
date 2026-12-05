import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

/**
 * A'zo uchun: boshqalar ko'rinmaydi. Faqat taklif havolasi bilan qo'shilish,
 * qaysi guruhda ekanini bilish va chiqib ketish. Ikkalasi ham bo'lmasa hech narsa chizilmaydi.
 */
export default function GroupCard() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const code = params.get('join') ?? '';
  const [name, setName] = useState<string | null>(null);
  const [place, setPlace] = useState(0);
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);

  const send = useCallback(async (path: string, body?: unknown) => {
    const response = await fetch(`/api/group${path}`, body === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const data = (await response?.json().catch(() => null)) as { group?: { name: string; place: number } | null; error?: string } | null;
    if (!response?.ok || !data) return setError(data?.error ?? 'server');
    setError('');
    setLeaving(false);
    setName(data.group?.name ?? null);
    setPlace(data.group?.place ?? 0);
  }, []);

  useEffect(() => {
    void send('');
  }, [send]);

  const invited = !name && /^[A-Za-z0-9]{6}$/.test(code);
  if (!name && !invited) return null;

  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-panel p-6">
      <h2 className="font-mono text-cyan">$ {t('group.title')}</h2>
      {invited ? (
        <>
          <p className="text-sm text-muted">{t('group.joinHint')}</p>
          <button onClick={() => void send('/join', { code })} className="cursor-pointer rounded bg-neon px-4 py-2 font-bold text-bg">
            {t('group.join')} · <span className="font-mono">{code.toUpperCase()}</span>
          </button>
        </>
      ) : (
        <>
          <p className="flex flex-wrap justify-between gap-2 font-bold">
            {name} <span className="font-mono text-neon">{t('live.place', { n: place })}</span>
          </p>
          <p className="text-sm text-muted">{t('group.memberHint')}</p>
          {leaving ? (
            <p className="flex flex-wrap items-center gap-3 text-sm text-red-300">
              {t('group.confirmLeave')}
              <button onClick={() => void send('/leave', {})} className="cursor-pointer underline">{t('admin.yes')}</button>
              <button onClick={() => setLeaving(false)} className="cursor-pointer underline">{t('admin.no')}</button>
            </p>
          ) : (
            <button onClick={() => setLeaving(true)} className="cursor-pointer text-sm text-muted underline hover:text-red-300">{t('group.leave')}</button>
          )}
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{t(`auth.errors.${error}`, { defaultValue: t('auth.errors.server') })}</p>}
    </section>
  );
}
