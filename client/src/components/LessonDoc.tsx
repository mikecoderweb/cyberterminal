import { useTranslation } from 'react-i18next';
import { docs } from '../content/docs';
import type { Lesson, Text } from '../content/recruit';
import type { OS } from '../terminal/shell';
import CodeBlock from './CodeBlock';
import Icon from './Icon';

type Props = { os: OS; title: string; topic: string; lessons: Lesson[]; single?: Lesson; onStart?: () => void };

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h2 className="text-lg font-bold">{title}</h2>
    <div className="mt-2 space-y-3">{children}</div>
  </section>
);
const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 marker:text-neon">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

/** Maşqdan oldingi qöllanma: 18 ta zaiflikda qölda yozilgan, qolganida darslardagi tuşuntirişlardan yiğiladi */
export default function LessonDoc({ os, title, topic, lessons, single, onStart }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const doc = lang === 'uz' ? docs[os === 'appsec' ? topic : `${os}/${topic}`] : undefined;
  const start = onStart && (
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
        {single ? (
          <>
            <p>{single.what[lang]}</p>
            <p className="text-muted">{single.when[lang]}</p>
            <Part title={t('task.syntax')}><CodeBlock code={single.syntax} os={os} /></Part>
          </>
        ) : doc ? (
          <>
            <Part title={t('doc.basics')}>{doc.basics.split('\n\n').map((p) => <p key={p}>{p}</p>)}</Part>
            {doc.how && <Part title={t('doc.how')}><p>{doc.how}</p></Part>}
            <Part title={t('doc.example')}><CodeBlock code={doc.example} os={os} /></Part>
            <Part title={t('doc.harm')}><List items={doc.harm} /></Part>
            <Part title={t('doc.where')}><p>{doc.where}</p></Part>
            {doc.defence && <Part title={t('doc.defence')}><List items={doc.defence} /></Part>}
            {/* Bölim qöllanmasida buyruqlar ham birma-bir */}
            {os !== 'appsec' && lessons.map((l) => (
              <Part key={l.id} title={`${l.command} — ${l.full}`}>
                <p>{l.what[lang]}</p>
                <CodeBlock code={l.syntax} os={os} />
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
                <CodeBlock code={l.syntax} os={os} />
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
