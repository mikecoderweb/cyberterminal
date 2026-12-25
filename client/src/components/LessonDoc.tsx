import { useTranslation } from 'react-i18next';
import { docs } from '../content/docs';
import type { Lesson, Text } from '../content/recruit';
import type { OS } from '../terminal/shell';
import CodeBlock from './CodeBlock';
import Icon from './Icon';
import Incidents from './Incidents';

type Props = { os: OS; title: string; topic: string; lessons: Lesson[]; single?: Lesson; section?: string; onStart?: () => void };

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h2 className="text-base font-bold">{title}</h2>
    <div className="mt-1.5 space-y-2">{children}</div>
  </section>
);
const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 marker:text-neon">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

/** Maşqdan oldingi qöllanma. Keng ekranda ikki ustun: çapda tuşuntiriş, öngda terminal */
export default function LessonDoc({ os, title, topic, lessons, single, section, onStart }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const doc = !single && lang === 'uz' ? docs[os === 'appsec' ? topic : `${os}/${topic}`] : undefined;
  const places = os === 'appsec' ? [topic] : [`${os}/${topic}`, `${os}/${section ?? topic}`];
  const start = onStart && (
    <button type="button" onClick={onStart} className="btn btn-primary shrink-0 !px-6">
      {t('doc.start')} <Icon name="arrow" className="size-4" />
    </button>
  );
  // Bölim qöllanmasida va tarjima qilinmagan tillarda buyruqlar birma-bir
  const commands = (os !== 'appsec' || !doc) && !single && (
    <ul className="grid gap-3 @3xl:grid-cols-2">
      {lessons.map((l) => (
        <li key={l.id} className="min-w-0 space-y-2">
          <p><b className="font-mono text-neon">{l.command}</b> <span className="text-muted">· {l.full}</span></p>
          <p className="text-sm">{l.what[lang]}</p>
          <CodeBlock code={l.syntax} os={os} />
        </li>
      ))}
    </ul>
  );
  return (
    <article className="card @container min-w-0 self-start overflow-hidden break-words">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-raised/40 px-5 py-4">
        <div className="min-w-0">
          <h1 className={`text-2xl font-bold ${single ? 'font-mono' : ''}`}>{title}</h1>
          <p className="text-sm text-muted">{single ? single.full : t('doc.title')}</p>
        </div>
        {start}
      </header>

      <div className="p-5 leading-relaxed">
        {single ? (
          <div className="grid gap-5 @3xl:grid-cols-2">
            <div className="space-y-4">
              <p className={os === 'core' ? 'whitespace-pre-line' : 'text-lg'}>{single.what[lang]}</p>
              <p className="border-l-2 border-neon pl-3 text-muted">{single.when[lang]}</p>
            </div>
            <div className="min-w-0 space-y-3">
              <CodeBlock code={single.syntax} os={os} />
              <div className="flex gap-3 rounded-lg border border-neon/40 bg-neon/10 p-3 text-sm">
                <Icon name="target" className="mt-0.5 size-4 shrink-0 text-neon" />
                <p><b className="text-neon">{t('task.task')}:</b> {single.task[lang]}</p>
              </div>
            </div>
          </div>
        ) : doc ? (
          <div className="space-y-6">
            <div className="grid items-start gap-6 @3xl:grid-cols-2">
              <div className="space-y-5">
                <Part title={t('doc.basics')}>{doc.basics.split('\n\n').map((p) => <p key={p}>{p}</p>)}</Part>
                {doc.how && <Part title={t('doc.how')}><p>{doc.how}</p></Part>}
              </div>
              <div className="min-w-0 space-y-5">
                <Part title={t('doc.example')}><CodeBlock code={doc.example} os={os} /></Part>
                <Part title={t('doc.where')}><p>{doc.where}</p></Part>
              </div>
            </div>
            <div className={`grid gap-6 border-t border-line pt-5 ${doc.defence ? '@3xl:grid-cols-2' : ''}`}>
              <Part title={t('doc.harm')}><List items={doc.harm} /></Part>
              {doc.defence && <Part title={t('doc.defence')}><List items={doc.defence} /></Part>}
            </div>
            {commands && <div className="border-t border-line pt-5">{commands}</div>}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-6 @3xl:grid-cols-3">
              <Part title={t('about.what')}><p>{t(`about.${os}.what`)}</p><p>{t(`about.${os}.why`)}</p></Part>
              <Part title={t('about.life')}><p>{t(`about.${os}.life`)}</p></Part>
              <Part title={t('about.projects')}><p>{t(`about.${os}.projects`)}</p></Part>
            </div>
            <div className="border-t border-line pt-5">{commands}</div>
          </div>
        )}

        <div className="mt-6 border-t border-line pt-5">
          <Part title={t('incidents.title')}>
            <Incidents keys={places} />
          </Part>
        </div>
      </div>
    </article>
  );
}
