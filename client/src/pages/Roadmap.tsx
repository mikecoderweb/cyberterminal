import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import Icon from '../components/Icon';
import OsLogo from '../components/OsLogo';
import { certs, type Level } from '../content/certs';
import { resources } from '../content/resources';
import { roadmaps, type Roadmap as Map } from '../content/roadmaps';
import { systems } from '../systems';
import { tint } from '../theme';

type Lang = 'uz' | 'en' | 'ru';

// Har sohaning öz rangi: röyxatdagi tartib böyiça aylanadi
const colors = ['#4ade80', '#f43f5e', '#e879f9', '#facc15', '#ef4444', '#3b82f6', '#fb923c', '#22d3ee', '#a78bfa', '#2dd4bf'];
const colorOf = (map: Map) => colors[roadmaps.indexOf(map) % colors.length];
const soft = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
const order: Level[] = ['junior', 'middle', 'senior'];

/** Hamma sohalar: raqamlangan plitkalar, birinçisi (umumiy asos) butun qatorni egallaydi */
function Overview({ lang }: { lang: Lang }) {
  const { t } = useTranslation();
  return (
    <div>
      <header className="text-center">
        <p aria-hidden className="font-mono text-sm text-neon">$ ./roadmap --all</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{t('roadmap.title')}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted">{t('roadmap.intro')}</p>
      </header>
      <ul className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {roadmaps.map((map, index) => {
          const color = colorOf(map);
          return (
            <li key={map.id} className={index === 0 ? 'sm:col-span-2 xl:col-span-3' : ''}>
              <Link
                to={`/roadmap?field=${map.id}`}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-panel p-5 transition-transform hover:-translate-y-1"
                style={{ borderColor: soft(color, 45), backgroundImage: `radial-gradient(circle at top right, ${soft(color, 18)}, transparent 60%)` }}
              >
                <span aria-hidden className="absolute -right-1 -bottom-5 font-mono text-7xl font-bold opacity-10" style={{ color: tint(color) }}>{String(index).padStart(2, '0')}</span>
                <span className="grid size-11 place-items-center rounded-full border-2" style={{ borderColor: color, color: tint(color) }}>
                  <Icon name={map.icon} />
                </span>
                <h2 className="mt-4 text-lg font-bold">{map.name[lang]}</h2>
                <p className="mt-2 text-sm text-muted">{map.about[lang]}</p>
                <span className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold" style={{ color: tint(color) }}>
                  {index === 0 ? t('roadmap.start') : t('roadmap.stages', { n: map.steps.length })}
                  <Icon name="arrow" className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Bitta soha: ortadagi yöl va ikki tomonga navbat bilan joylaşgan bosqiçlar (telefonda yöl çapda) */
function Road({ map, lang }: { map: Map; lang: Lang }) {
  const { t } = useTranslation();
  const color = colorOf(map);
  return (
    <div>
      <Link to="/roadmap" className="btn btn-secondary"><Icon name="back" className="size-4" /> {t('roadmap.back')}</Link>

      <header className="mt-6 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full border-2" style={{ borderColor: color, color: tint(color), boxShadow: `0 0 32px ${soft(color, 45)}` }}>
          <Icon name={map.icon} className="size-7" />
        </span>
        <h1 className="mt-4 text-3xl font-bold break-words sm:text-4xl">{map.name[lang]}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted">{map.about[lang]}</p>
      </header>

      <ol className="relative mx-auto mt-10 max-w-5xl space-y-8">
        <span aria-hidden className="absolute inset-y-0 left-5 w-0.5 -translate-x-1/2 md:left-1/2" style={{ background: `linear-gradient(${color}, ${soft(color, 15)})` }} />
        {map.steps.map((step, index) => (
          <li key={step.title.en} className={`relative pl-14 md:w-1/2 ${index % 2 ? 'md:ml-auto md:pl-12' : 'md:pr-12 md:pl-0'}`}>
            <span aria-hidden className={`absolute top-4 left-0 z-10 grid size-10 place-items-center rounded-full border-2 bg-bg font-mono font-bold ${index % 2 ? 'md:-left-5' : 'md:right-[-1.25rem] md:left-auto'}`} style={{ borderColor: color, color: tint(color), boxShadow: `0 0 16px ${soft(color, 55)}` }}>
              {index + 1}
            </span>
            <article className="rounded-2xl border bg-panel p-5" style={{ borderColor: soft(color, 40) }}>
              <p className="font-mono text-xs font-bold" style={{ color: tint(color) }}>{t('roadmap.stage', { n: index + 1 })}</p>
              <h2 className="mt-1 text-lg font-bold">{step.title[lang]}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {step.topics.map((topic) => (
                  <li key={topic.en} className="flex gap-2.5">
                    <span aria-hidden className="mt-1.5 size-2 shrink-0 rotate-45" style={{ background: color }} />
                    {topic[lang]}
                  </li>
                ))}
              </ul>
              {step.tracks.length > 0 && (
                <>
                  <h3 className="label-code mt-4">{t('roadmap.practice')}</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {step.tracks.map((os) => {
                      const system = systems.find((s) => s.id === os)!;
                      return (
                        <li key={os}>
                          <Link to={`/${os}`} className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm hover:bg-raised">
                            <span style={{ color: tint(system.color) }}><OsLogo os={os} className="size-4" /></span>
                            {system.name}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </article>
          </li>
        ))}
      </ol>

      <section className="mx-auto mt-10 max-w-5xl">
        <h2 className="flex items-center justify-center gap-2 text-xl font-bold"><Icon name="book" /> {t('roadmap.resources')}</h2>
        <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {resources[map.id].map(({ name, url, what }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noopener noreferrer" className="block h-full rounded-xl border bg-panel p-4 transition-colors hover:bg-raised" style={{ borderColor: soft(color, 35) }}>
                <h3 className="font-bold break-words" style={{ color: tint(color) }}>{name} ↗</h3>
                <p className="mt-1 text-sm text-muted">{what[lang]}</p>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-10 max-w-5xl rounded-2xl border-2 border-dashed p-4 sm:p-6" style={{ borderColor: soft(color, 60) }}>
        <h2 className="flex items-center justify-center gap-2 text-xl font-bold" style={{ color: tint(color) }}>
          <Icon name="flag" /> {t('roadmap.finish')}
        </h2>
        <h3 className="mt-4 text-center text-lg font-bold">{t('roadmap.certsTitle')}</h3>
        <p className="mx-auto mt-1 max-w-2xl text-center text-sm text-muted">{t('roadmap.certsHint')}</p>
        <ol className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {[...map.certs].sort((x, y) => order.indexOf(certs[x].level) - order.indexOf(certs[y].level)).map((name) => {
            const { by, url, level, can } = certs[name];
            return (
              <li key={name} className="flex flex-col rounded-xl border bg-panel p-4" style={{ borderColor: soft(color, 35) }}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-bold break-words" style={{ color: tint(color) }}>{name}</h4>
                    <p className="text-xs text-muted">{by}</p>
                  </div>
                  <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: soft(color, 18) }}>{t(`roadmap.${level}`)}</span>
                </div>
                <p className="label-code mt-3">{t('roadmap.can')}</p>
                <p className="mt-1 text-sm">{can[lang]}</p>
                <a href={url} target="_blank" rel="noopener noreferrer" className="mt-auto pt-3 text-sm font-semibold text-neon hover:underline">{t('roadmap.official')} ↗</a>
              </li>
            );
          })}
        </ol>
        <h3 className="label-code mt-6 text-center">{t('roadmap.jobs')}</h3>
        <p className="mt-2 text-center">{map.jobs}</p>
      </section>
    </div>
  );
}

export default function Roadmap() {
  const { i18n } = useTranslation();
  const lang = (['uz', 'en', 'ru'].includes(i18n.language) ? i18n.language : 'uz') as Lang;
  const [params] = useSearchParams();
  const field = params.get('field');
  const map = roadmaps.find((r) => r.id === field);
  // Manzil özgarmay faqat soha almaşadi: tepaga özimiz qaytaramiz
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [field]);

  return map ? <Road map={map} lang={lang} /> : <Overview lang={lang} />;
}
