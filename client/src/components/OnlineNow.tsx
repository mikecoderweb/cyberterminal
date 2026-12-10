import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

type Summary = {
  online: number;
  accounts: number;
  guests: number;
  working: number;
  workingGuests: number;
  today: number;
  todayGuests: number;
  users: { username: string; working: boolean }[];
};

/** Admin uchun jonli hisob: 10 soniyada bir yangilanadi */
export default function OnlineNow() {
  const { t } = useTranslation();
  const [data, setData] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    const load = async () => {
      const response = await fetch('/api/admin/presence').catch(() => null);
      const body = response?.ok ? ((await response.json().catch(() => null)) as Summary | null) : null;
      if (stopped) return;
      setFailed(!body);
      if (body) setData(body);
    };
    void load();
    const timer = setInterval(() => void load(), 10_000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  const cells = [
    ['online', data?.online, null],
    ['working', data?.working, data && t('presence.ofGuests', { n: data.workingGuests })],
    ['guests', data?.guests, data && t('presence.accounts', { n: data.accounts })],
    ['today', data?.today, data && t('presence.ofGuests', { n: data.todayGuests })],
  ] as const;

  return (
    <section aria-labelledby="online-title" className="card mt-6 p-5">
      <h2 id="online-title" className="flex items-center gap-2 font-semibold">
        <span aria-hidden className={`size-2.5 rounded-full ${failed ? 'bg-red-400' : 'animate-pulse bg-neon'}`} />
        {t('presence.title')}
        {failed && <span role="alert" className="text-sm font-normal text-red-300">{t('auth.errors.server')}</span>}
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cells.map(([key, value, note]) => (
          <div key={key} className="rounded-lg border border-line bg-raised p-4">
            <dt className="text-sm text-muted">{t(`presence.${key}`)}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums">{value ?? '…'}</dd>
            {note && <dd className="mt-1 text-xs text-muted">{note}</dd>}
          </div>
        ))}
      </dl>
      {!!data?.users.length && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {data.users.map((u) => (
            <li key={u.username} className={`rounded-full border px-3 py-1 text-sm ${u.working ? 'border-neon/60 text-neon' : 'border-line text-muted'}`}>
              {u.username}
              {u.working && ` · ${t('presence.busy')}`}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">{t('presence.hint')}</p>
    </section>
  );
}
