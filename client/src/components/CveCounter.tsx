import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CountUp from './CountUp';

type Data = { total: number; month: number; updated: string };

/** NVD bazasidagi zaifliklar soni. Manba javob bermasa hech narsa körsatilmaydi */
export default function CveCounter() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    fetch('/api/cve')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => undefined);
  }, []);
  if (!data) return null;
  return (
    <section aria-label={t('cve.title')} className="card flex flex-wrap items-center gap-x-10 gap-y-3 p-4">
      <div className="mr-auto">
        <h2 className="font-bold">{t('cve.title')}</h2>
        <p className="text-xs text-muted">{t('cve.source', { date: new Date(data.updated).toLocaleDateString(i18n.language) })}</p>
      </div>
      {([['total', data.total], ['month', data.month]] as const).map(([key, value]) => (
        <p key={key}>
          <span className="block font-mono text-2xl font-bold text-neon tabular-nums"><CountUp value={value} /></span>
          <span className="text-xs text-muted">{t(`cve.${key}`)}</span>
        </p>
      ))}
    </section>
  );
}
