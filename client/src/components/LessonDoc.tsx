import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { docs } from '../content/docs';
import type { Lesson, Text } from '../content/recruit';
import type { OS } from '../terminal/shell';
import Icon from './Icon';

type Props = { os: OS; title: string; topic: string; lessons: Lesson[]; onStart: () => void };

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h2 className="text-lg font-bold">{title}</h2>
    <div className="mt-2 space-y-3">{children}</div>
  </section>
);
function Code({ children }: { children: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(children).then(() => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }).catch(() => {});
  return (
    <div className="relative">
      <pre className="field overflow-x-auto p-3 pr-28 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words">{children}</pre>
      <button type="button" onClick={copy} className="absolute top-2 right-2 rounded border border-line px-2 py-1 text-xs text-muted hover:text-neon">
        <span aria-live="polite">{t(copied ? 'doc.copied' : 'doc.copy')}</span>
      </button>
    </div>
  );
}
const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 marker:text-neon">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

/** Maşqdan oldingi qöllanma: 18 ta zaiflikda qölda yozilgan, qolganida darslardagi tuşuntirişlardan yiğiladi */
export default function LessonDoc({ os, title, topic, lessons, onStart }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const doc = lang === 'uz' ? docs[os === 'appsec' ? topic : `${os}/${topic}`] : undefined;
  const start = (
    <button type="button" onClick={onStart} className="btn btn-primary !px-6 !py-3">
      {t('doc.start')} <Icon name="arrow" className="size-4" />
    </button>
  );
  return (
    <article className="card min-w-0 content-start space-y-6 self-start p-5 break-words sm:p-7">
      <header className="mx-auto w-full max-w-[72ch]">
        <p className="text-sm text-muted">{t('doc.title')}</p>
        <h1 className="text-2xl font-bold">{title}</h1>
      </header>
      <div className="mx-auto w-full max-w-[72ch] space-y-6 leading-relaxed">
        {doc ? (
          <>
            <Part title={t('doc.basics')}>{doc.basics.split('\n\n').map((p) => <p key={p}>{p}</p>)}</Part>
            {doc.how && <Part title={t('doc.how')}><p>{doc.how}</p></Part>}
            <Part title={t('doc.example')}><Code>{doc.example}</Code></Part>
            <Part title={t('doc.harm')}><List items={doc.harm} /></Part>
            <Part title={t('doc.where')}><p>{doc.where}</p></Part>
            {doc.defence && <Part title={t('doc.defence')}><List items={doc.defence} /></Part>}
            {/* Bölim qöllanmasida buyruqlar ham birma-bir */}
            {os !== 'appsec' && lessons.map((l) => (
              <Part key={l.id} title={`${l.command} — ${l.full}`}>
                <p>{l.what[lang]}</p>
                <Code>{l.syntax}</Code>
              </Part>
            ))}
          </>
        ) : (
          <>
            <Part title={t('about.what')}><p>{t(`about.${os}.what`)}</p><p>{t(`about.${os}.why`)}</p></Part>
            {lessons.map((l) => (
              <Part key={l.id} title={`${l.command} — ${l.full}`}>
                <p>{l.what[lang]}</p>
                <p className="text-muted">{l.when[lang]}</p>
                <Code>{l.syntax}</Code>
              </Part>
            ))}
            <Part title={t('about.life')}><p>{t(`about.${os}.life`)}</p></Part>
            <Part title={t('about.projects')}><p>{t(`about.${os}.projects`)}</p></Part>
          </>
        )}
      </div>
      <div className="mx-auto w-full max-w-[72ch]">{start}</div>
    </article>
  );
}
