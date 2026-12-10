import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { CareerCard } from '../components/CareerPaths';
import Icon from '../components/Icon';
import OsLogo from '../components/OsLogo';
import PageHeader from '../components/PageHeader';
import { careers } from '../content/careers';
import { levels } from '../content/recruit';
import { tools } from '../content/tools';
import { systems } from '../systems';
import { tint } from '../theme';

export default function Careers() {
  const { t, i18n } = useTranslation();
  const lang = (['uz', 'en', 'ru'].includes(i18n.language) ? i18n.language : 'uz') as 'uz' | 'en' | 'ru';
  const [params, setParams] = useSearchParams();
  const career = careers.find((c) => c.id === params.get('path')) ?? careers[0];

  return (
    <div>
      <PageHeader icon="target" title={t('careers.title')}>{t('careers.pageHint')}</PageHeader>

      <div role="group" aria-label={t('careers.title')} className="flex flex-wrap gap-2">
        {careers.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === career.id} onClick={() => setParams({ path: c.id }, { replace: true })} className={`btn !py-1.5 ${c.id === career.id ? 'btn-primary' : 'btn-secondary'}`}>
            <Icon name={c.icon} className="size-4" /> {t(`careers.${c.id}.name`)}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <ul>
          <CareerCard career={career} />
        </ul>

        <div className="min-w-0">
          <h2 className="text-xl font-bold">{t('careers.tools')} ({career.tools.length})</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {career.tools.map((name) => (
              <li key={name}>
                <a href={tools[name].url} target="_blank" rel="noopener noreferrer" className="card card-hover block h-full p-4">
                  <h3 className="font-semibold text-neon">{name} ↗</h3>
                  <p className="mt-1 text-sm text-muted">{tools[name][lang]}</p>
                </a>
              </li>
            ))}
          </ul>

          <h2 className="mt-8 text-xl font-bold">{t('careers.commands')}</h2>
          <p className="mt-1 text-sm text-muted">{t('careers.commandsHint')}</p>
          {/* key: kasb almashsa ro'yxatlar yopiq holatdan boshlanadi */}
          <div key={career.id} className="mt-3 space-y-2">
            {career.tracks.map((os, index) => {
              const system = systems.find((s) => s.id === os)!;
              const lessons = levels[os].lessons;
              return (
                <details key={os} open={index === 0} className="card">
                  <summary className="flex cursor-pointer items-center gap-3 p-4 font-semibold">
                    <span style={{ color: tint(system.color) }}><OsLogo os={os} className="size-5" /></span>
                    {system.name}
                    <span className="ml-auto text-sm font-normal text-muted tabular-nums">{lessons.length}</span>
                  </summary>
                  <ul className="border-t border-line p-2">
                    {lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <Link to={`/${os}/recruit?task=${lesson.id}`} className="grid gap-1 rounded-lg px-2 py-2 text-sm hover:bg-raised sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-4">
                          <code className="font-mono font-bold break-words text-cyan">{lesson.command}</code>
                          <span className="text-muted">{lesson.what[lang]}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
