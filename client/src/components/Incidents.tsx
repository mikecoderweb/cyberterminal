import { useTranslation } from 'react-i18next';
import { incidentsFor } from '../content/incidents';
import type { Text } from '../content/recruit';

/** Haqiqiy voqealar röyxati: qaçon, kim, nima böldi va bundan nimani örganiş kerak */
export default function Incidents({ keys }: { keys: string[] }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const say = (value: string | Text) => (typeof value === 'string' ? value : value[lang]);
  return (
    <ol className="space-y-5 border-l border-line pl-4">
      {incidentsFor(...keys).map((i) => (
        <li key={say(i.who) + say(i.date)} className="max-w-prose">
          <p className="text-sm text-muted tabular-nums">
            {say(i.date)}
            {i.kind && ` (${t(`incidents.${i.kind}`)})`}
          </p>
          <p className="font-semibold">{say(i.who)}</p>
          <p className="text-sm">{i.text[lang]}</p>
          <p className="mt-1 text-sm">
            <b className="text-neon">{t('incidents.lesson')}:</b> {i.lesson[lang]}
          </p>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm">
            {i.src && (
              <a href={i.src} target="_blank" rel="noreferrer" className="text-muted underline hover:text-neon">
                {t('incidents.source')}: {new URL(i.src).hostname.replace(/^www\./, '')}
              </a>
            )}
            {i.cve && (
              <a href={`https://nvd.nist.gov/vuln/detail/${i.cve}`} target="_blank" rel="noreferrer" className="font-mono text-muted underline hover:text-neon">
                {i.cve}
              </a>
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}
