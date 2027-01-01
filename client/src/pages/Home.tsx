import { tint } from '../theme';
import CveCounter from '../components/CveCounter';
import { lazy, Suspense, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Badges from '../components/Badges';
import CountUp from '../components/CountUp';
import { fromInstagram } from '../funnel';
import CareerPaths from '../components/CareerPaths';
import CertificateShowcase from '../components/CertificateShowcase';
import DailyTasks from '../components/DailyTasks';
import Icon from '../components/Icon';
import { motion } from 'motion/react';
import OsLogo from '../components/OsLogo';
import StartGuide from '../components/StartGuide';
import { countOf, keyOf, LESSON_XP, nextTask, rankOf, sectionsOf, xpOf } from '../game';
import { useAccount } from '../account';
import type { Text } from '../content/recruit';
import type { Progress } from '../progress';
import { categoryOf, systems, type Category } from '../systems';
import { isOS, type OS } from '../terminal/shell';

const TryTerminal = lazy(() => import('../components/TryTerminal'));

const categories: Category[] = ['systems', 'dev', 'security'];
const filters = ['all', ...categories] as const;
const find = (id: OS) => systems.find((s) => s.id === id)!;
/** Jadvaldagi qiyinlik darajasi; qolganlari o'rtacha */
const EASY: OS[] = ['linux', 'macos', 'windows', 'powershell', 'bash', 'ssh', 'regex', 'sql', 'git', 'npm', 'docker', 'netbasics', 'nmap', 'python'];
const HARD: OS[] = ['metasploit', 'cloud', 'k8s', 'ir'];
const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_3.5rem] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_3.5rem_7.5rem] md:grid-cols-[minmax(0,1fr)_4.5rem_3.5rem_7.5rem] lg:grid-cols-[minmax(0,1fr)_4.5rem_8rem_3.5rem_7.5rem]';

/** Oxirgi yechilgan vazifaning yo'nalishi; u tugagan bo'lsa boshlab qo'yilgan boshqasi */
function resumeOf(progress: Progress): OS | undefined {
  const recent = [...progress.done].reverse().map((key) => (key.includes(':') ? key.split(':')[0] : 'linux'));
  return recent.filter(isOS).find((os) => countOf(progress, os).done < countOf(progress, os).total);
}

/** Qaytgan o'quvchi uchun bitta konsol: ekranda hozirgi vazifa, yonida bo'limdagi yo'l, pastda holat qatori */
function Hub({ os, progress }: { os: OS; progress: Progress }) {
  const { t, i18n } = useTranslation();
  const { user } = useAccount();
  const lang = i18n.language as keyof Text;
  const system = find(os);
  const next = nextTask(os, progress.done)!;
  const section = sectionsOf(os).find((s) => s.entries.some((e) => e.id === next.id))!;
  const isDone = (id: string) => progress.done.includes(keyOf(os, id));
  const solved = section.entries.filter((e) => isDone(e.id)).length;
  const at = section.entries.indexOf(next);
  // Yo'lning hozirgi qadam atrofidagi 5 tasi
  const from = Math.max(0, Math.min(at - 2, section.entries.length - 5));
  const path = section.entries.slice(from, from + 5);
  const xp = xpOf(progress);
  const rank = rankOf(xp);
  const to = `/${os}/recruit?task=${next.id}`;
  return (
    <section className="term-window overflow-hidden rounded-lg bg-sunken" style={{ '--term': system.color } as CSSProperties}>
      <div className="flex items-center gap-1.5 border-b border-line bg-panel px-4 py-2.5 font-mono text-xs">
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} aria-hidden className="size-2.5 rounded-full" style={{ background: c }} />)}
        <span className="ml-2 min-w-0 flex-1 truncate text-muted">
          {user?.username ?? 'agent'}@cyber: <span style={{ color: tint(system.color) }}>~/{system.name.toLowerCase()}</span>/{t(`groups.${section.id}`).toLowerCase()}
        </span>
        <span className="shrink-0 font-bold text-neon">+{'points' in next ? next.points : LESSON_XP} XP</span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="term-screen flex min-w-0 flex-col justify-between gap-6 p-5 sm:p-7">
          <div>
            <p className="font-mono text-sm text-muted"><span className="text-neon">$</span> cat {t('task.task').toLowerCase()}.txt</p>
            <h1 className="mt-2 text-xl leading-snug font-bold sm:text-2xl">{next.task[lang]}</h1>
          </div>

          {/* Ulaniş sxemasi: sizdan lab serveriga buyruq ketyapti */}
          <div className="flex items-center gap-2 font-mono text-xs sm:gap-3">
            <div className="shrink-0 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-lg border border-edge bg-panel" style={{ color: tint(system.color) }}>
                <OsLogo os={os} className="size-7" />
              </span>
              <p className="mt-1.5 text-muted">{t('lab.you')}</p>
            </div>
            <div className="min-w-0 flex-1 pb-5 text-center">
              <code className="inline-block max-w-full truncate rounded border border-neon/50 bg-sunken px-3 py-1 text-sm font-bold text-neon">{'command' in next ? next.command : next.title[lang]}</code>
              <span aria-hidden className="wire mt-2 block h-1.5" />
            </div>
            <div className="shrink-0 text-center">
              <span className="target mx-auto grid size-14 place-items-center rounded-full border border-neon/60 bg-panel text-neon">
                <Icon name="lock" className="size-6" />
              </span>
              <p className="mt-1.5 text-muted">10.0.0.5</p>
            </div>
          </div>

          <Link to={to} className="btn btn-primary w-full sm:w-auto sm:self-start sm:!px-8">
            {t('lab.enter')} <Icon name="arrow" className="size-4" />
          </Link>
        </div>

        <div className="min-w-0 border-t border-line bg-panel/60 p-4 lg:border-t-0 lg:border-l">
          <p className="flex items-baseline justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 font-display font-bold">
              <span style={{ color: tint(system.color) }}><OsLogo os={os} className="size-4.5" /></span>
              <span className="truncate">{t(`groups.${section.id}`)}</span>
            </span>
            <span className="font-mono text-xs text-muted">{solved}/{section.entries.length}</span>
          </p>
          <span aria-hidden className="mt-2 flex gap-0.5">
            {section.entries.map((e) => <span key={e.id} className={`h-1 flex-1 ${isDone(e.id) ? 'bg-neon' : e.id === next.id ? 'bg-neon/40' : 'bg-white/10'}`} />)}
          </span>
          <ol className="relative mt-3 before:absolute before:top-4 before:bottom-4 before:left-[15px] before:w-px before:bg-line">
            {path.map((e) => {
              const done = isDone(e.id);
              const here = e.id === next.id;
              const label = 'command' in e ? e.command : e.title[lang];
              const row = (
                <>
                  <span aria-hidden className={`relative grid size-4 shrink-0 place-items-center rounded-full border-2 ${done ? 'border-neon bg-neon text-bg' : here ? 'border-neon bg-sunken shadow-[0_0_0_4px_rgb(159_239_0/0.18)]' : 'border-line bg-sunken'}`}>
                    {done && <Icon name="check" className="size-2.5" />}
                  </span>
                  <span className="truncate font-mono">{label}</span>
                  {!done && !here && <Icon name="lock" className="ml-auto size-3 shrink-0" />}
                </>
              );
              const style = 'flex items-center gap-3 rounded-md px-2 py-2 text-sm';
              return (
                <li key={e.id}>
                  {done || here ? (
                    <Link to={`/${os}/recruit?task=${e.id}`} aria-current={here ? 'step' : undefined} className={`${style} hover:text-neon ${here ? 'bg-neon/10 font-bold text-neon' : ''}`}>{row}</Link>
                  ) : (
                    <span className={`${style} text-muted`}>{row}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line bg-panel px-4 py-2.5 font-mono text-xs">
        <div className="flex items-center gap-2">
          <dt className="sr-only">{t('game.rank')}</dt>
          <dd className="rounded-sm bg-neon px-2 py-0.5 font-bold text-bg">{t(`levels.${rank.id}.name`)}</dd>
        </div>
        <div className="order-last flex w-full min-w-0 items-center gap-3 sm:order-none sm:w-auto sm:flex-1">
          <dt className="sr-only">XP</dt>
          <dd aria-hidden className="flex flex-1 gap-0.5">
            {Array.from({ length: 25 }, (_, i) => <span key={i} className={`h-2.5 flex-1 ${i < Math.floor(rank.percent / 4) ? 'bg-neon' : 'bg-white/10'}`} />)}
          </dd>
          <dd className="shrink-0 text-muted tabular-nums"><CountUp value={xp} />{rank.next ? ` / ${rank.next.from}` : ''} XP</dd>
        </div>
        <div className="ml-auto flex items-center gap-1.5 sm:ml-0" title={t('streak.label')}>
          <dt><Icon name="flame" className="size-4 text-coral" /><span className="sr-only">{t('streak.label')}</span></dt>
          <dd className="text-sm font-bold tabular-nums"><CountUp value={user?.streak ?? 0} /></dd>
        </div>
      </dl>
    </section>
  );
}

/** Birinchi marta kirgan odam uchun: nima ekanini ko'rsatadi va shu yerning o'zida sinatadi */
function Welcome() {
  const { t } = useTranslation();
  const [insta] = useState(fromInstagram);
  const tasks = systems.reduce((sum, os) => sum + countOf({ done: [], hints: {} }, os.id).total, 0);
  const facts = [
    [systems.length, t('home.statTracks')],
    [tasks, t('home.statTasks')],
    ['100%', t('home.statFree')],
  ] as const;
  return (
    <section className="relative isolate grid grid-cols-[minmax(0,1fr)] items-center gap-8 py-2 xl:grid-cols-2 xl:gap-x-12 xl:gap-y-9 xl:py-6">
      <motion.div className="xl:col-start-1 xl:row-start-1 xl:self-end" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <p className="font-mono text-sm text-neon">agent@cyber:~$ ./start --free<span aria-hidden className="cursor-blink">▍</span></p>
        <h1 className="mt-4 text-3xl leading-[1.1] font-bold whitespace-pre-line sm:text-5xl">{t('home.title')}</h1>
        <p className="mt-5 max-w-lg text-muted sm:text-lg">{t('home.subtitle')}</p>
        <div className="mt-7 flex flex-wrap gap-4">
          <Link to="/linux/recruit?task=pwd" className="btn btn-primary !px-6 !py-3">{t('home.startNow')}</Link>
          <a href="#tracks" className="btn btn-secondary !hidden !px-6 !py-3 sm:!inline-flex">{t('home.browse')}</a>
        </div>
      </motion.div>
      <div className={`min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 ${insta ? 'max-xl:order-first' : ''}`}>
        <Suspense fallback={<div className="min-h-80" />}>
          <TryTerminal quick={insta} />
        </Suspense>
      </div>
      <dl className="xl:col-start-1 xl:row-start-2 xl:self-start flex flex-wrap gap-x-10 gap-y-3">
        {facts.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-bold text-neon">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const levelColor = { easy: 'text-neon', medium: 'text-amber-400', hard: 'text-coral' };

/** Laboratoriyalar jadvalidagi qator: nomi, qiyinligi, o'tilgan qismi va kirish tugmasi */
function Track({ id, progress }: { id: OS; progress: Progress }) {
  const { t } = useTranslation();
  const system = find(id);
  const { done, total } = countOf(progress, id);
  const level = HARD.includes(id) ? 'hard' : EASY.includes(id) ? 'easy' : 'medium';
  return (
    <Link to={`/${id}`} className={`${COLUMNS} group border-b border-line px-4 py-3 last:border-b-0 hover:bg-raised/60`}>
      <span className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded bg-raised" style={{ color: tint(system.color) }}>
          <OsLogo os={id} className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold group-hover:text-neon">{system.name}</span>
          <span className="block truncate text-xs text-muted">{t(`os.${id}`)}</span>
        </span>
      </span>
      <span className={`hidden text-xs font-semibold md:block ${levelColor[level]}`}>{t(`lab.${level}`)}</span>
      <span aria-hidden className="hidden h-1 bg-raised lg:block"><span className="block h-full bg-neon" style={{ width: `${(done / total) * 100}%` }} /></span>
      <span className="text-right font-mono text-xs text-muted tabular-nums">{done}/{total}</span>
      <span className="btn btn-secondary hidden !px-3 !py-1.5 !text-xs group-hover:!border-neon sm:inline-flex">{done === total ? '✓' : done ? t('home.continue') : t('home.start')}</span>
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
        <Hub os={resume} progress={progress} />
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
                <div className="card overflow-hidden">
                  <div aria-hidden className={`${COLUMNS} border-b border-line px-4 py-2.5 text-xs text-muted`}>
                    <span>{t('lab.name')}</span>
                    <span className="hidden md:block">{t('lab.difficulty')}</span>
                    <span className="hidden lg:block">{t('lab.progress')}</span>
                    <span className="text-right">{t('lab.tasks')}</span>
                    <span className="hidden sm:block" />
                  </div>
                  <ul>
                    {items.map((s) => (
                      <li key={s.id}><Track id={s.id} progress={progress} /></li>
                    ))}
                  </ul>
                </div>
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

      <CveCounter />

      {/* Kasb yo'llari yo'nalishlar ro'yxatidan keyin: avval nimadan boshlashni tanlash, keyin uzoq reja */}
      <CareerPaths />

      <CertificateShowcase />
    </div>
  );
}
