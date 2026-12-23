import { tint } from '../theme';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { useAccount } from '../account';
import AccessGranted, { type Reward } from '../components/AccessGranted';
import Icon from '../components/Icon';
import LessonHelp from '../components/LessonHelp';
import OsLogo from '../components/OsLogo';
import RankBar from '../components/RankBar';
import ShareAchievement from '../components/ShareAchievement';
import { systems } from '../systems';
import { LESSON_XP, countOf, keyOf as keyFor, rankOf, sectionsOf, xpOf, isUnlocked } from '../game';
import { levels, type Challenge, type Lesson, type Sandbox, type Text } from '../content/recruit';
import { score } from '../progress';
import { setNoteContext } from '../notes';
import Terminal from '../terminal/Terminal';
import CopyButton from '../components/CopyButton';
import LessonDoc from '../components/LessonDoc';
import { dailyChallenge } from '../daily';
import { briefs, chapters, clues } from '../content/story';
import { createShell, isOS, type OS, type Result } from '../terminal/shell';

export default function Recruit() {
  const { os } = useParams();
  if (!isOS(os)) return <Navigate to="/" replace />;
  // key: tizim almashganda holat qaytadan boshlanadi
  return <Level key={os} os={os} />;
}

function Level({ os }: { os: OS }) {
  const { lessons, challenges, sandbox } = levels[os];
  // Tartib bo'limlar bo'yicha: "Keyingisi" va qulflar bir xil ro'yxatdan yuradi
  const items: (Lesson | Challenge | Sandbox)[] = [...sectionsOf(os).flatMap((s) => s.entries), sandbox];
  const total = lessons.length + challenges.length;
  const keyOf = (id: string) => keyFor(os, id);
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const { progress, complete, hint, role, username } = useAccount();
  const isAdmin = role === 'admin';
  const [params] = useSearchParams();
  // Sandbox doim ochiq; qolgani oldingisi bajarilgach (adminga hammasi)
  const daily = dailyChallenge();
  // Kunlik topşiriq hammaga oçiq: musobaqada qulf xalaqit bermasin
  const isOpen = (id: string) => isAdmin || id === 'sandbox' || (daily.os === os && daily.challenge.id === id) || isUnlocked(os, id, progress.done);
  const [currentId, setCurrentId] = useState(
    () => (items.find((i) => i.id === params.get('task') && isOpen(i.id)) || items.find((i) => !progress.done.includes(keyOf(i.id))) || items[0]).id,
  );
  const [attempt, setAttempt] = useState(0);
  const [reward, setReward] = useState<Reward | null>(null);
  const [menu, setMenu] = useState(false);
  // Yo'nalishga har safar kirganda avval «... haqida» sahifasi ochiladi
  const [about, setAbout] = useState(() => !params.get('task'));
  const system = systems.find((s) => s.id === os)!;
  // Sertifikat beradigan yangi daraja olinganda burchakda havola ko'rinadi
  const [certNotice, setCertNotice] = useState<'rank' | 'track' | false>(false);
  useEffect(() => {
    if (!certNotice) return;
    const timer = setTimeout(() => setCertNotice(false), 15_000);
    return () => clearTimeout(timer);
  }, [certNotice]);

  const index = items.findIndex((item) => item.id === currentId);
  const item = items[index];
  // Har bir vazifa (va "qaytadan") toza fayl tizimidan boshlanadi
  const shell = useMemo(() => createShell(item.setup, os, item.hidden), [item.id, os, attempt]);
  const key = keyOf(item.id);
  const isDone = (id: string) => progress.done.includes(keyOf(id));
  const solved = isDone(item.id);
  const hintsUsed = progress.hints[key] ?? 0;
  const doneCount = countOf(progress, os).done;
  // Yo'nalishda hali hech narsa bajarilmagan bo'lsa, birinchi qadamda buyruqni bir bosishda yozib beramiz
  const firstLesson = doneCount === 0;
  const typeIn = useRef<((text: string) => void) | null>(null);
  // Yozuvlar paneli hozirgi dars bilan bog'lanadi
  const noteLesson = 'command' in item ? item.command : item.title[lang];
  useEffect(() => {
    setNoteContext({ track: os, lesson: about ? '' : noteLesson });
    return () => setNoteContext(null);
  }, [os, noteLesson, about]);

  useEffect(() => {
    if (!reward) return;
    const timer = setTimeout(() => setReward(null), reward.big ? 3200 : 2200);
    return () => clearTimeout(timer);
  }, [reward]);

  const sections = sectionsOf(os);
  const currentSection = sections.find((s) => s.entries.some((e) => e.id === item.id))?.id ?? '';
  const [expanded, setExpanded] = useState(currentSection);
  // Adminda hamma bo'lim ochiq turadi, xohlaganini yopib qo'yishi mumkin
  const [collapsed, setCollapsed] = useState<string[]>([]);
  // Keyingi vazifa boshqa bo'limda bo'lsa, o'sha bo'lim ochiladi
  useEffect(() => {
    if (currentSection) setExpanded(currentSection);
  }, [currentSection]);

  // Qöllanma: 18 ta zaiflikda har mavzuga bittadan, boşqa yönalişlarda bölimga bittadan. Yangi mavzuga kirganda avval şu oçiladi
  const perItem = os === 'appsec' || os === 'owasp';
  const topic = perItem ? item.id.replace(/-fix$/, '') : currentSection;
  const inSection = sections.find((s) => s.id === currentSection)?.entries ?? [];
  const docLessons = inSection.filter((e): e is Lesson => 'command' in e && (!perItem || e.id.replace(/-fix$/, '') === topic));
  const opensTopic = docLessons[0]?.id === item.id;
  const [read, setRead] = useState<string[]>([]);
  const [docFor, setDocFor] = useState('');
  const reading = docFor === item.id || (opensTopic && !solved && !read.includes(topic));

  // Keyingisiga faqat yechilgach o'tiladi; admin bajarmasdan ham o'ta oladi
  const hasNext = (solved || isAdmin) && !('sandbox' in item) && index < total - 1;
  const goNext = () => {
    if (!hasNext) return false;
    setReward(null);
    setCurrentId(items[index + 1].id);
    return true;
  };

  const onCommand = useCallback(
    (line: string, result: Result) => {
      const passed = item.check(shell, line, result);
      if (!passed) return line.startsWith('submit ') && result.ok ? t('task.wrongFlag') : undefined;
      if (progress.done.includes(key)) return;
      // Server shu buyruqlarni qayta bajarib tekshiradi
      complete(os, item.id, [...shell.input]);
      const hints = progress.hints[key] ?? 0;
      const gained = 'points' in item ? score(item.points, hints) : 'command' in item ? LESSON_XP : 0;
      const after = { ...progress, done: [...progress.done, key] };
      const section = sections.find((s) => s.entries.some((e) => e.id === item.id));
      const levelUp = rankOf(xpOf(after)).index > rankOf(xpOf(progress)).index;
      if (levelUp && rankOf(xpOf(after)).index >= 1) setCertNotice('rank');
      const trackDone = sections.every((s) => s.entries.every((e) => after.done.includes(keyOf(e.id))));
      if (trackDone) setCertNotice('track');
      const cleared = !!section?.entries.every((e) => after.done.includes(keyOf(e.id)));
      const name = section && t(`groups.${section.id}`);
      setReward(
        trackDone
          ? { title: 'TRACK COMPLETE', detail: `${systems.find((s) => s.id === os)!.name} · +${gained} XP`, big: true }
          : levelUp
          ? { title: 'LEVEL UP', detail: `${t(`levels.${rankOf(xpOf(after)).id}.name`)} · +${gained} XP`, big: true }
          : cleared
            ? { title: t('game.cleared'), detail: `${name} · +${gained} XP`, big: true }
            : { title: 'ACCESS GRANTED', detail: `+${gained} XP` },
      );
      return `✔ ${t('task.done')}${index < total - 1 ? `\n⏎ ${t('task.pressEnter')}` : ''}`;
    },
    [item, key, shell, progress, complete, t, index, total, os],
  );

  const button = (entry: Lesson | Challenge | Sandbox, label: ReactNode) => (
    <li key={entry.id}>
      <button
        disabled={!isOpen(entry.id)}
        onClick={() => {
          setCurrentId(entry.id);
          setAbout(false);
          setMenu(false);
        }}
        aria-current={entry.id === item.id}
        className="flex w-full cursor-pointer justify-between gap-2 rounded px-3 py-1.5 text-left text-sm hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent aria-[current=true]:bg-neon/10 aria-[current=true]:text-neon"
      >
        <span className="flex min-w-0 items-center gap-2">{label}</span>
        {isDone(entry.id) ? <Icon name="check" className="size-4 text-neon" /> : !isOpen(entry.id) && <Icon name="lock" className="size-3.5" />}
      </button>
    </li>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <nav aria-label="breadcrumb" className="flex min-w-0 items-center gap-2 text-sm text-muted">
          <Link to={`/${os}`} className="flex shrink-0 items-center gap-2 hover:text-ink">
            <Icon name="back" className="size-4" />
            <span style={{ color: tint(system.color) }}><OsLogo os={os} className="size-4.5" /></span>
            {system.name}
          </Link>
          {currentSection && <span className="hidden truncate sm:block">/ {t(`groups.${currentSection}`)}</span>}
          <span className="truncate font-semibold text-ink">/ {noteLesson}</span>
        </nav>
        <div className="flex w-full items-center gap-4 sm:w-auto">
          <span className="text-sm text-muted tabular-nums">{doneCount}/{total}</span>
          <div className="flex-1 sm:w-56 sm:flex-none"><RankBar progress={progress} /></div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[15rem_minmax(0,1fr)] lg:gap-5 2xl:grid-cols-[17rem_minmax(0,1fr)]">
        <button
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          className="card cursor-pointer px-4 py-2.5 text-left text-sm font-semibold md:hidden"
        >
          ☰ {t('game.menu')} · {'command' in item ? item.command : item.title[lang]}
        </button>
        <nav className={`${menu ? '' : 'hidden'} max-h-[70vh] overflow-y-auto md:block md:sticky md:top-4 md:max-h-[calc(100dvh-2rem)] md:self-start md:pr-3`}>
          <ul className="mb-2">
            <li>
              <button
                onClick={() => {
                  setAbout(true);
                  setMenu(false);
                }}
                aria-current={about}
                className="flex w-full cursor-pointer gap-2 rounded px-3 py-1.5 text-left text-sm hover:bg-white/5 aria-[current=true]:bg-neon/15 aria-[current=true]:text-neon"
              >
                <Icon name="quiz" className="size-4" />
                <span>{t('about.nav', { name: system.name })}</span>
              </button>
            </li>
          </ul>
          <ul className="mb-3">{button(sandbox, <><Icon name="learn" className="size-4" />{sandbox.title[lang]}</>)}</ul>
          {sections.map((section) => {
            const finished = section.entries.filter((e) => isDone(e.id)).length;
            const open = isAdmin ? !collapsed.includes(section.id) : expanded === section.id;
            return (
              <div key={section.id} className="card mb-2">
                <button
                  onClick={() => {
                    if (isAdmin) setCollapsed(open ? [...collapsed, section.id] : collapsed.filter((id) => id !== section.id));
                    else setExpanded(open ? '' : section.id);
                  }}
                  aria-expanded={open}
                  className="w-full cursor-pointer px-3 py-2 text-left"
                >
                  <span className="flex justify-between gap-2 text-xs font-semibold tracking-wide uppercase">
                    <span className={finished === section.entries.length ? 'text-neon' : ''}>
                      {open ? '▾' : '▸'} {t(`groups.${section.id}`)}
                    </span>
                    <span className="text-muted">{finished}/{section.entries.length}</span>
                  </span>
                  <span className="mt-2 block h-1 overflow-hidden rounded bg-white/8">
                    <motion.span
                      className="block h-full bg-neon"
                      initial={false}
                      animate={{ width: `${(finished / section.entries.length) * 100}%` }}
                    />
                  </span>
                </button>
                {open && (
                  <motion.ul initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="px-1 pb-2">
                    {section.entries.map((entry) =>
                      button(
                        entry,
                        'command' in entry ? (
                          <span className="truncate font-mono">{entry.command}</span>
                        ) : (
                          <>
                            <Icon name="flag" className="size-3.5 text-violet" />
                            <span className="truncate">{entry.title[lang]}</span>
                            <span className="text-xs text-amber-400">{'★'.repeat(entry.difficulty)}</span>
                          </>
                        ),
                      ),
                    )}
                  </motion.ul>
                )}
              </div>
            );
          })}
        </nav>

        {about ? (
          <section className="card content-start self-start p-5 sm:p-6">
            <h1 className="text-2xl font-bold">{t('about.nav', { name: system.name })}</h1>
            <dl className="mt-4 grid gap-4 md:grid-cols-2">
              {(['what', 'why', 'life', 'projects'] as const).map((key) => (
                <div key={key} className="border border-line bg-raised p-4">
                  <dt className="text-xs font-semibold tracking-wider text-muted uppercase">{t(`about.${key}`)}</dt>
                  <dd className="mt-2">{t(`about.${os}.${key}`)}</dd>
                </div>
              ))}
            </dl>
            <button onClick={() => {
                const next = items.find((i) => !('sandbox' in i) && !progress.done.includes(keyFor(os, i.id)) && isOpen(i.id));
                if (next) setCurrentId(next.id);
                setAbout(false);
              }} className="btn btn-primary mt-5">{t('about.start')}</button>
          </section>
        ) : reading ? (
          <LessonDoc
            os={os}
            title={perItem ? docLessons[0].command : t(`groups.${currentSection}`)}
            topic={topic}
            lessons={docLessons}
            onStart={() => {
              setRead([...read, topic]);
              setDocFor('');
            }}
          />
        ) : (
        <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="card self-start p-4 break-words sm:p-5">
            {docLessons.length > 0 && (
              <button type="button" onClick={() => setDocFor(item.id)} className="btn btn-secondary mb-4 !py-1.5 !text-xs">
                <Icon name="book" className="size-4" /> {t('doc.title')}
              </button>
            )}
            {/* "Tungi soya" hikoyasi hozircha Linux'ning birinchi uch bo'limida */}
            {os === 'linux' && chapters[currentSection] && (
              <div className="mb-5 rounded-lg border border-cyan/35 bg-cyan/10 p-4 text-sm">
                <p className="font-semibold text-cyan">{chapters[currentSection].title[lang]}</p>
                {item.id === sections.find((s) => s.id === currentSection)?.entries[0].id && <p className="mt-1">{chapters[currentSection].intro[lang]}</p>}
                {briefs[item.id] && <p className="mt-1 text-muted">{briefs[item.id][lang]}</p>}
              </div>
            )}
            {'command' in item ? (
              <>
                <h1 className="text-2xl font-bold">
                  <span className="font-mono">{item.command}</span> <span className="text-sm font-normal text-muted">{item.full}</span>
                </h1>
                <p className="mt-3">{item.what[lang]}</p>
                <p className="mt-2 text-sm text-muted">{item.when[lang]}</p>
                <h2 className="mt-4 text-sm font-semibold">{t('task.syntax')}</h2>
                <div className="relative mt-2">
                  <code className="field block px-3 py-2.5 pr-28 font-mono text-sm break-words">{item.syntax}</code>
                  <CopyButton text={item.syntax} className="!top-1.5" />
                </div>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold">{item.title[lang]}{'points' in item && ` · ${item.points} XP`}</h1>
                <p className="mt-2 text-muted">{item.story[lang]}</p>
              </>
            )}
            <div className="mt-5 rounded-lg border border-neon/40 bg-neon/10 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-neon uppercase">
                <Icon name="target" className="size-4" /> {t('task.task')}
              </h2>
              <p className="mt-2">{item.task[lang]}</p>
            </div>

            {'command' in item && <LessonHelp key={item.id} os={os} lesson={item} />}

            {os === 'linux' && solved && clues[item.id] && (
              <motion.p initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="mt-4 rounded-md border border-neon/50 bg-neon/10 p-3 text-sm">
                🔎 {clues[item.id][lang]}
              </motion.p>
            )}

            {'hints' in item && (
              <div className="mt-3 space-y-2 text-sm">
                {item.hints.slice(0, isAdmin ? item.hints.length : hintsUsed).map((hint) => (
                  <p key={hint.en} className="flex gap-2 rounded-lg border border-line bg-raised p-3">
                    <Icon name="bulb" className="mt-0.5 size-4 text-amber-400" /> {hint[lang]}
                  </p>
                ))}
                {!isAdmin && !solved && hintsUsed < item.hints.length && (
                  <button
                    onClick={() => hint(os, item.id)}
                    className="card-hover flex w-full cursor-pointer items-center gap-2 rounded-lg border border-line p-3 text-left"
                  >
                    <Icon name="bulb" className="size-4 text-amber-400" />
                    {t('task.hint')} (−25%)
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-3">
          {firstLesson && !solved && 'command' in item && (
            <button type="button" onClick={() => typeIn.current?.(os === 'appsec' ? item.syntax : item.command)} className="btn btn-secondary w-full sm:w-auto">
              ⌨ {t('task.insertCmd')}: <span className="font-mono">{os === 'appsec' ? item.syntax : item.command}</span>
            </button>
          )}
          <Terminal key={`${item.id}-${attempt}`} inject={typeIn} shell={shell} welcome={t('task.welcome')} onCommand={onCommand} onEmptyEnter={goNext} />

          {/* Yechilgach natija va keyingi qadam terminal ostida turadi */}
          {(solved || hasNext) && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neon/40 bg-neon/10 p-3">
              <span className="flex items-center gap-2 font-semibold text-neon">
                {solved && <><Icon name="circle" /> {t('task.done')}</>}
              </span>
              {hasNext && (
                <button onClick={goNext} className="btn btn-primary">
                  {t('task.next')} <Icon name="arrow" className="size-4" />
                </button>
              )}
            </div>
          )}

          <button onClick={() => setAttempt(attempt + 1)} className="cursor-pointer text-sm text-muted hover:text-neon">
            ↺ {t('task.reset')}
          </button>
          </div>
        </section>
        )}
      </div>
      <AccessGranted reward={reward} />
      {certNotice && (
        <div role="status" className="fixed right-4 bottom-20 left-4 z-20 flex flex-col gap-3 rounded-lg border border-neon bg-panel px-4 py-3 shadow-lg sm:left-auto sm:max-w-md lg:bottom-4">
          <div className="flex items-center gap-3">
            <span aria-hidden className="text-xl">🎓</span>
            <Link to="/account" className="font-bold text-neon underline">{username ? t(certNotice === 'track' ? 'certs.trackReady' : 'certs.ready') : t('certs.signInShort')} →</Link>
            <button type="button" onClick={() => setCertNotice(false)} aria-label={t('certs.close')} className="ml-auto cursor-pointer text-muted hover:text-neon">✕</button>
          </div>
          <ShareAchievement text={t('share.text', { xp: xpOf(progress), n: progress.done.length })} />
        </div>
      )}
    </>
  );
}
