import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { attackIds } from '../newsAttacks';

// Har bir hujum uchun mos mashq yönalishi
const practice: Record<string, string> = { phishing: 'web', ransomware: 'soc', sqli: 'web', xss: 'web', ddos: 'soc', supplychain: 'crypto', stuffing: 'crypto', zeroday: 'soc', social: 'forensics', mitm: 'nmap' };

type Exploited = { cve: string; vendor: string; product: string; name: string; added: string; ransomware: boolean };

export default function Threats() {
  const { t, i18n } = useTranslation();
  const [list, setList] = useState<Exploited[] | null>(null);
  const [failed, setFailed] = useState(false);
  const day = (iso: string) => new Date(iso).toLocaleDateString(i18n.language);

  useEffect(() => {
    fetch('/api/news', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((body: { exploited: Exploited[] }) => setList(body.exploited ?? []))
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-mono text-2xl text-neon">$ {t('threats.title')}</h1>
      <p className="mt-2 text-muted">{t('threats.intro')}</p>

      <h2 className="mt-8 font-mono text-cyan">{t('threats.top')}</h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {attackIds.map((id, i) => (
          <motion.li key={id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 2) * 0.05 }} className="rounded-lg border border-white/10 bg-panel p-4">
            <h3 className="font-bold text-neon">{i + 1}. {t(`threats.list.${id}.name`)}</h3>
            <p className="mt-1 text-sm">{t(`threats.list.${id}.what`)}</p>
            <p className="mt-2 text-sm text-muted"><span className="font-mono text-xs text-cyan uppercase">{t('threats.defense')}:</span> {t(`threats.list.${id}.defense`)}</p>
            <Link to={`/${practice[id]}/recruit`} className="mt-3 inline-block font-mono text-sm text-neon hover:underline">{t('threats.practice')}</Link>
          </motion.li>
        ))}
      </ul>

      <h2 className="mt-8 font-mono text-cyan">{t('threats.exploited')}</h2>
      <p className="mt-1 text-sm text-muted">{t('threats.exploitedNote')}</p>
      <p className="mt-2 text-sm">{t('threats.cveHint')} <Link to="/soc/recruit" className="font-bold text-neon underline">SOC</Link> · <Link to="/web/recruit" className="font-bold text-neon underline">Web</Link></p>
      {failed && <p role="alert" className="mt-3 text-red-400">{t('threats.failed')}</p>}
      {!list && !failed && <p className="mt-3 text-muted">{t('threats.loading')}</p>}
      <ul className="mt-3 grid gap-2">
        {list?.map((v) => (
          <li key={v.cve} className="rounded-lg border border-white/10 bg-panel p-3 text-sm">
            <a href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(v.cve)}`} target="_blank" rel="noopener noreferrer" className="font-mono font-bold text-violet hover:text-neon">{v.cve}</a>
            <span className="ml-2 text-muted">{v.vendor} {v.product} · {day(v.added)}</span>
            {v.ransomware && <span className="ml-2 rounded bg-red-500/20 px-2 py-0.5 font-mono text-xs text-red-400">⚠ {t('threats.ransom')}</span>}
            <p className="mt-1">{v.name}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
