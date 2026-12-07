import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { attackIds } from '../newsAttacks';

type Data = {
  updated: string;
  news: { title: string; link: string; source: string; date: string }[];
  exploited: { cve: string; vendor: string; product: string; name: string; added: string; ransomware: boolean }[];
};

export default function News() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const day = (iso: string) => new Date(iso).toLocaleDateString(i18n.language);

  useEffect(() => {
    fetch('/api/news')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((body: Data) => setData(body))
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-mono text-2xl text-neon">$ {t('news.title')}</h1>
      <p className="mt-2 text-muted">{t('news.intro')}</p>

      <h2 className="mt-8 font-mono text-cyan">{t('news.attacks')}</h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {attackIds.map((id, i) => (
          <motion.li key={id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 2) * 0.05 }} className="rounded-lg border border-white/10 bg-panel p-4">
            <h3 className="font-bold text-neon">{i + 1}. {t(`news.list.${id}.name`)}</h3>
            <p className="mt-1 text-sm">{t(`news.list.${id}.what`)}</p>
            <p className="mt-2 text-sm text-muted"><span className="font-mono text-xs text-cyan uppercase">{t('news.defense')}:</span> {t(`news.list.${id}.defense`)}</p>
          </motion.li>
        ))}
      </ul>

      {failed && <p role="alert" className="mt-8 text-red-400">{t('news.failed')}</p>}
      {!data && !failed && <p className="mt-8 text-muted">{t('news.loading')}</p>}

      {data && data.exploited.length > 0 && (
        <>
          <h2 className="mt-8 font-mono text-cyan">{t('news.exploited')}</h2>
          <p className="mt-1 text-sm text-muted">{t('news.exploitedNote')}</p>
          <ul className="mt-3 grid gap-2">
            {data.exploited.map((v) => (
              <li key={v.cve} className="rounded-lg border border-white/10 bg-panel p-3 text-sm">
                <a href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(v.cve)}`} target="_blank" rel="noopener noreferrer" className="font-mono font-bold text-violet hover:text-neon">{v.cve}</a>
                <span className="ml-2 text-muted">{v.vendor} {v.product} · {day(v.added)}</span>
                {v.ransomware && <span className="ml-2 rounded bg-red-500/20 px-2 py-0.5 font-mono text-xs text-red-400">⚠ {t('news.ransom')}</span>}
                <p className="mt-1">{v.name}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      {data && data.news.length > 0 && (
        <>
          <h2 className="mt-8 font-mono text-cyan">{t('news.latest')}</h2>
          <ul className="mt-3 grid gap-2">
            {data.news.map((n) => (
              <li key={n.link} className="rounded-lg border border-white/10 bg-panel p-3">
                <a href={n.link} target="_blank" rel="noopener noreferrer" className="font-bold hover:text-neon">{n.title}</a>
                <p className="mt-1 font-mono text-xs text-muted">{n.source} · {day(n.date)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">{t('news.src')} · {t('news.updated')}: {day(data.updated)}</p>
        </>
      )}
    </div>
  );
}
