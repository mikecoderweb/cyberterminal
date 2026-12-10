import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import OsLogo from '../components/OsLogo';
import PageHeader from '../components/PageHeader';
import TeamQuiz from '../components/TeamQuiz';
import { hats, sources, teams } from '../content/teams';
import { systems } from '../systems';
import { tint } from '../theme';

type Lang = 'uz' | 'en' | 'ru';

/** Rang namunasi: oq va qora ham ikkala mavzuda ko'rinishi uchun chegarali */
const Dot = ({ color }: { color: string }) => <span aria-hidden className="inline-block size-3.5 shrink-0 rounded-full border border-muted" style={{ background: color }} />;

export default function Teams() {
  const { t, i18n } = useTranslation();
  const lang = (['uz', 'en', 'ru'].includes(i18n.language) ? i18n.language : 'uz') as Lang;

  return (
    <div>
      <PageHeader icon="target" title={t('teams.title')}>{t('teams.intro')}</PageHeader>

      <TeamQuiz />

      <nav aria-label={t('teams.title')} className="flex flex-wrap gap-2">
        {teams.map((team) => (
          <a key={team.id} href={`#${team.id}`} className="btn btn-secondary !py-1.5">
            <Dot color={team.color} /> {team.name}
          </a>
        ))}
      </nav>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        {teams.map((team) => (
          <article key={team.id} id={team.id} className="card scroll-mt-20 border-t-4 p-5" style={{ borderTopColor: team.color }}>
            <h2 className="flex items-center gap-2.5 text-xl font-bold">
              <Dot color={team.color} /> {team.name}
            </h2>
            <p className="mt-1 text-sm font-semibold text-neon">{team.role[lang]}</p>
            <p className="mt-3">{team.what[lang]}</p>

            {(['tasks', 'learn'] as const).map((key) => (
              <section key={key} className="mt-4">
                <h3 className="label-code">{t(`teams.${key}`)}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm marker:text-muted">
                  {team[key][lang].map((item) => <li key={item}>{item}</li>)}
                </ul>
              </section>
            ))}

            <dl className="mt-4 space-y-1 text-sm">
              <div><dt className="inline text-muted">{t('teams.jobs')}: </dt><dd className="inline">{team.jobs}</dd></div>
              <div><dt className="inline text-muted">{t('teams.tools')}: </dt><dd className="inline">{team.tools}</dd></div>
            </dl>

            <h3 className="label-code mt-4">{t('teams.practice')}</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {team.tracks.map((os) => {
                const system = systems.find((s) => s.id === os)!;
                return (
                  <li key={os}>
                    <Link to={`/${os}`} className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-raised">
                      <span style={{ color: tint(system.color) }}><OsLogo os={os} className="size-4" /></span>
                      {system.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-bold">{t('teams.hats')}</h2>
      <p className="mt-1 text-sm text-muted">{t('teams.hatsNote')}</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {hats.map((hat) => (
          <li key={hat.name} className="card p-4">
            <h3 className="flex items-center gap-2 font-semibold"><Dot color={hat.color} /> {hat.name}</h3>
            <p className="mt-2 text-sm">{hat.what[lang]}</p>
          </li>
        ))}
      </ul>

      <h2 className="label-code mt-8">{t('teams.sources')}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {sources.map((source) => (
          <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-cyan break-words hover:underline">{source.name}</a></li>
        ))}
      </ul>
    </div>
  );
}
