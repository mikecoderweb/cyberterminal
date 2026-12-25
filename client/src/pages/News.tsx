import CveCounter from '../components/CveCounter';
import PageHeader from '../components/PageHeader';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

type Data = {
  updated: string;
  news: { title: string; link: string; source: string; date: string; image?: string }[];
  videos: { id: string; title: string; channel: string; date: string }[];
};

const REFRESH = 5 * 60 * 1000;

export default function News() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const day = (iso: string) => new Date(iso).toLocaleDateString(i18n.language, { day: '2-digit', month: '2-digit' });

  // Sahifa ochiq turganda har 5 daqiqada yangilanadi; fon tabda so'rov yuborilmaydi
  useEffect(() => {
    const load = () => {
      if (document.hidden) return;
      fetch('/api/news', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((body: Data) => {
          setData({ ...body, news: body.news ?? [], videos: body.videos ?? [] });
          setFailed(false);
        })
        .catch(() => setFailed(true));
    };
    load();
    const timer = setInterval(load, REFRESH);
    document.addEventListener('visibilitychange', load);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  return (
    <div>
      <PageHeader icon="news" title={t('news.title')}>{t('news.intro')}</PageHeader>
      <p className="mt-1 font-mono text-xs text-cyan"><span className="mr-1 inline-block size-2 animate-pulse rounded-full bg-neon" aria-hidden />{t('news.live')}{data && ` · ${t('news.updated')}: ${new Date(data.updated).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}`}</p>
      {i18n.language !== 'en' && <p className="mt-2 text-sm text-muted">{t('news.lang')}</p>}

      <div className="mt-4"><CveCounter /></div>

      {failed && !data && <p role="alert" className="mt-8 text-red-400">{t('news.failed')}</p>}
      {!data && !failed && <p className="mt-8 text-muted">{t('news.loading')}</p>}

      {data && data.videos.length > 0 && (
        <>
          <h2 className="label-code mt-8">▶ {t('news.videos')}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {data.videos.map((v) => (
              <li key={v.id}>
                <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="group block overflow-hidden card card-hover">
                  <div className="relative aspect-video bg-white/5">
                    <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover" />
                    <span aria-hidden className="absolute inset-0 grid place-items-center text-3xl text-[#fff]/90 opacity-80 group-hover:text-neon">▶</span>
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-2 text-sm font-bold">{v.title}</p>
                    <p className="mt-1 font-mono text-xs text-muted">{v.channel} · {day(v.date)}</p>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      {data && data.news.length > 0 && (
        <>
          <h2 className="label-code mt-8">{t('news.latest')}</h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {data.news.map((n) => (
              <li key={n.link}>
                <a href={n.link} target="_blank" rel="noopener noreferrer" className="flex h-full overflow-hidden card card-hover">
                  {n.image && <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.display = 'none')} className="w-28 shrink-0 object-cover sm:w-36" />}
                  <div className="p-3">
                    <p className="font-bold">{n.title}</p>
                    <p className="mt-1 font-mono text-xs text-muted">{n.source} · {day(n.date)}</p>
                  </div>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">{t('news.src')}</p>
        </>
      )}
    </div>
  );
}
