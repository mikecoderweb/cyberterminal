import { tint } from '../theme';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Badges from '../components/Badges';
import CareerPaths from '../components/CareerPaths';
import CertificateShowcase from '../components/CertificateShowcase';
import DailyTasks from '../components/DailyTasks';
import Icon from '../components/Icon';
import OsLogo from '../components/OsLogo';
import SkyMap from '../components/SkyMap';
import StartGuide from '../components/StartGuide';
import { countOf, keyOf, rankOf, sectionsOf, xpOf } from '../game';
import { useAccount } from '../account';
import type { Text } from '../content/recruit';
import type { Progress } from '../progress';
import { categoryOf, systems, type Category } from '../systems';
import { isOS, type OS } from '../terminal/shell';

const TryTerminal = lazy(() => import('../components/TryTerminal'));

const categories: Category[] = ['systems', 'dev', 'security'];
const filters = ['all', ...categories] as const;
const find = (id: OS) => systems.find((s) => s.id === id)!;
/** Noldan boshlovchi uchun mos yo'nalishlar: yangi odam qayerdan boshlashni darrov ko'radi */
const BEGINNER: OS[] = ['linux', 'netbasics', 'git', 'python'];

/** Oxirgi yechilgan vazifaning yo'nalishi; u tugagan bo'lsa boshlab qo'yilgan boshqasi */
function resumeOf(progress: Progress): OS | undefined {
  const recent = [...progress.done].reverse().map((key) => (key.includes(':') ? key.split(':')[0] : 'linux'));
  return recent.filter(isOS).find((os) => countOf(progress, os).done < countOf(progress, os).total);
}

function Bar({ value, color }: { value: number; color?: string }) {
  return (
    <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
      <span className="block h-full rounded-full bg-neon transition-[width]" style={{ width: `${value}%`, background: color }} />
    </span>
  );
}

/** Qaytgan o'quvchi uchun: bitta bosishda to'xtagan joyidan davom etadi */
function Resume({ os, progress }: { os: OS; progress: Progress }) {
  const { t, i18n } = useTranslation();
  const { user } = useAccount();
  const lang = i18n.language as keyof Text;
  const system = find(os);
  const { done, total } = countOf(progress, os);
  const section = sectionsOf(os).find((s) => s.entries.some((e) => !progress.done.includes(keyOf(os, e.id))))!;
  const next = section.entries.find((e) => !progress.done.includes(keyOf(os, e.id)))!;
  return (
    <div className="card flex flex-col p-5 sm:p-6">
      <p className="label-code">{t('home.resume')}</p>
      <div className="mt-4 flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center border border-current/30 bg-current/10" style={{ color: tint(system.color) }}>
          <OsLogo os={os} className="size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold sm:text-2xl">{system.name} · {t(`groups.${section.id}`)}</h1>
          <p className="truncate text-sm text-muted">
            {t('home.next')}: <span className="font-mono text-white">{'command' in next ? next.command : next.title[lang]}</span>
          </p>
        </div>
      </div>
      {/* Kunlik maqsad: bugun kamida bitta vazifa. Seriya shu bilan saqlanadi */}
      {user && (
        <p className={`mt-4 flex items-center gap-2 text-sm font-semibold ${user.doneToday ? 'text-orange-400' : 'text-muted'}`}>
          <span aria-hidden>🔥</span>
          {user.doneToday ? t('home.goalDone', { n: user.streak }) : user.streak > 0 ? t('home.goalKeep', { n: user.streak }) : t('home.goalStart')}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-4 pt-6">
        <div className="flex min-w-40 flex-1 items-center gap-3">
          <Bar value={(done / total) * 100} />
          <span className="text-sm text-muted tabular-nums">{done}/{total}</span>
        </div>
        <Link to={`/${os}/recruit?task=${next.id}`} className="btn btn-primary w-full sm:w-auto">
          {t('home.continue')} <Icon name="arrow" className="size-4" />
        </Link>
      </div>
    </div>
  );
}

/** Daraja, XP va seriya bir joyda */
function Stats({ progress }: { progress: Progress }) {
  const { t } = useTranslation();
  const { user } = useAccount();
  const xp = xpOf(progress);
  const rank = rankOf(xp);
  const cells = [
    [xp, 'XP'],
    [progress.done.length, t('home.tasksDone')],
    [user?.streak ?? 0, t('streak.label')],
  ] as const;
  return (
    <div className="card flex flex-col p-5 sm:p-6">
      <p className="label-code">{t('game.rank')}</p>
      <p className="mt-2 text-xl font-bold">{t(`levels.${rank.id}.name`)}</p>
      <div className="mt-3 flex items-center gap-3">
        <Bar value={rank.percent} />
        {rank.next && <span className="text-sm text-muted tabular-nums">{xp}/{rank.next.from}</span>}
      </div>
      <dl className="mt-auto grid grid-cols-3 gap-2 pt-5">
        {cells.map(([value, label]) => (
          <div key={label} className="flex min-w-0 flex-col-reverse border border-line bg-raised px-3 py-2">
            <dt className="truncate text-xs text-muted">{label}</dt>
            <dd className="font-mono text-xl font-bold text-neon tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Birinchi marta kirgan odam uchun: nima ekanini ko'rsatadi va shu yerning o'zida sinatadi */
function Welcome() {
  const { t } = useTranslation();
  const tasks = systems.reduce((sum, os) => sum + countOf({ done: [], hints: {} }, os.id).total, 0);
  const facts = [
    [systems.length, t('home.statTracks')],
    [tasks, t('home.statTasks')],
    ['100%', t('home.statFree')],
  ] as const;
  return (
    <section className="relative isolate grid grid-cols-[minmax(0,1fr)] items-center gap-8 py-2 xl:grid-cols-2 xl:gap-12 xl:py-6">
      <SkyMap />
      <div>
        <h1 className="text-4xl leading-[1.1] font-bold whitespace-pre-line sm:text-5xl">{t('home.title')}</h1>
        <p className="mt-5 max-w-lg text-muted sm:text-lg">{t('home.subtitle')}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/linux/recruit?task=pwd" className="btn btn-primary !px-5 !py-3">{t('home.startNow')}</Link>
          <a href="#tracks" className="btn btn-secondary !px-5 !py-3">{t('home.browse')}</a>
        </div>
        <dl className="mt-9 flex flex-wrap gap-x-10 gap-y-3">
          {facts.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-2xl font-bold text-neon">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Suspense fallback={<div className="min-h-80" />}>
        <TryTerminal />
      </Suspense>
    </section>
  );
}

/** Katalogdagi bitta yo'nalish: nomi, hajmi va qancha o'tilgani */
function Track({ id, progress }: { id: OS; progress: Progress }) {
  const { t } = useTranslation();
  const system = find(id);
  const { done, total } = countOf(progress, id);
  const percent = Math.round((done / total) * 100);
  return (
    <Link to={`/${id}`} title={t(`os.${id}`)} className="card card-hover flex h-full flex-col gap-4 p-5">
      <span className="flex items-center gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-current/10" style={{ color: tint(system.color) }}>
          <OsLogo os={id} className="size-5.5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{system.name}</span>
          <span className="block truncate text-sm text-muted">{t('home.size', { m: sectionsOf(id).length, n: total })}</span>
        </span>
      </span>
      {/* Boshlanmagan yo'nalishda "0%" chizig'i keraksiz shovqin: faqat o'tilayotganda ko'rsatiladi */}
      {done > 0 ? (
        <span className="mt-auto flex items-center gap-3">
          <Bar value={percent} />
          <span className="text-sm text-muted tabular-nums">{percent}%</span>
          {done < total && <span className="text-sm font-semibold text-neon">{t('home.continue')}</span>}
        </span>
      ) : (
        BEGINNER.includes(id) && <span className="mt-auto w-fit rounded-full border border-neon/40 bg-neon/10 px-2.5 py-0.5 text-xs font-semibold text-neon">{t('home.beginner')}</span>
      )}
    </Link>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const { progress, user } = useAccount();
  const [filter, setFilter] = useState<(typeof filters)[number]>('all');
  const [query, setQuery] = useState('');
  const resume = resumeOf(progress);
  const needle = query.trim().toLowerCase();
  const shown = systems.filter(
    (s) => (filter === 'all' || categoryOf(s) === filter) && (!needle || `${s.name} ${t(`os.${s.id}`)} ${s.commands.join(' ')}`.toLowerCase().includes(needle)),
  );

  return (
    <div className="space-y-10">
      {resume ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Resume os={resume} progress={progress} />
          <Stats progress={progress} />
        </div>
      ) : (
        <>
          <Welcome />
          <StartGuide />
        </>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 2xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:gap-8">
        <section id="tracks" className="scroll-mt-20" aria-labelledby="tracks-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="tracks-title" className="text-xl font-bold">{t('home.tracks')}</h2>
            <div className="flex w-full min-w-0 flex-wrap items-center gap-3 sm:w-auto">
              <div role="group" aria-label={t('home.tracks')} className="card flex max-w-full gap-1 overflow-x-auto p-1">
                {filters.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilter(id)}
                    aria-pressed={filter === id}
                    className="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink"
                  >
                    {t(`home.${id}`)}
                  </button>
                ))}
              </div>
              <label className="relative w-full sm:w-52">
                <span className="sr-only">{t('home.search')}</span>
                <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder={t('home.search')} className="field w-full py-2 pr-3 pl-9 text-sm" />
              </label>
            </div>
          </div>
          {categories.map((category) => {
            const items = shown.filter((s) => categoryOf(s) === category);
            if (!items.length) return null;
            return (
              <div key={category} className="mt-5">
                {filter === 'all' && <h3 className="label-code mb-3">{t(`home.${category}`)}</h3>}
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-3">
                  {items.map((s) => <li key={s.id}><Track id={s.id} progress={progress} /></li>)}
                </ul>
              </div>
            );
          })}
          {!shown.length && <p className="mt-8 text-center text-sm text-muted">{t('home.nothing')}</p>}
        </section>

        <aside className="grid content-start gap-8 lg:grid-cols-2 2xl:grid-cols-1">
          <DailyTasks />
          {(user || progress.done.length > 0) && (
            <section aria-labelledby="achievements-title">
              <h2 id="achievements-title" className="mb-3 text-xl font-bold first-letter:uppercase">{t('game.achievements')}</h2>
              <Badges progress={progress} />
            </section>
          )}
        </aside>
      </div>

      {/* Kasb yo'llari yo'nalishlar ro'yxatidan keyin: avval nimadan boshlashni tanlash, keyin uzoq reja */}
      <CareerPaths />

      <CertificateShowcase />
    </div>
  );
}
