import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useAccount } from '../account';
import { systems } from '../systems';
import Avatar from './Avatar';
import Icon, { type IconName } from './Icon';
import { rankOf, xpOf } from '../game';
import LanguageSwitcher from './LanguageSwitcher';
import LogoutButton from './LogoutButton';
import SoundToggle from './SoundToggle';

type Item = { to: string; label: string; icon: IconName; hint?: string };

const lessonPaths = new RegExp(`^/(${systems.map((s) => s.id).join('|')})(/|$)`);

function useItems(owns: boolean) {
  const { t } = useTranslation();
  const { user, role } = useAccount();
  const main: Item[] = [
    { to: '/', label: t('nav.lessons'), icon: 'book' },
    { to: '/live', label: t('live.title'), icon: 'live' },
    { to: '/quiz', label: t('quiz.nav'), icon: 'circle' },
    { to: '/leaderboard', label: t('board.title'), icon: 'trophy' },
  ];
  const extra: Item[] = [
    { to: '/commands', hint: t('nav.hint.commands'), label: t('cmd.nav'), icon: 'search' },
    { to: '/roadmap', hint: t('nav.hint.roadmap'), label: t('roadmap.nav'), icon: 'flag' },
    { to: '/careers', hint: t('nav.hint.careers'), label: t('careers.nav'), icon: 'chart' },
    { to: '/teams', hint: t('nav.hint.teams'), label: t('teams.nav'), icon: 'target' },
    { to: '/attacks', hint: t('nav.hint.attacks'), label: t('threats.nav'), icon: 'bug' },
    { to: '/news', hint: t('nav.hint.news'), label: t('news.nav'), icon: 'news' },
    ...(user ? ([{ to: '/stats', label: t('stats.title'), icon: 'chart' }, { to: '/notes', label: t('notes.nav'), icon: 'note' }] as Item[]) : []),
    ...(owns ? ([{ to: '/groups', label: t('admin.tabs.groups'), icon: 'users' }] as Item[]) : []),
    ...(role === 'admin' ? ([{ to: '/admin', label: t('admin.title'), icon: 'settings' }] as Item[]) : []),
  ];
  return { main, extra };
}

function useActive() {
  const { pathname } = useLocation();
  return (to: string) => (to === '/' ? pathname === '/' || lessonPaths.test(pathname) : pathname === to || pathname.startsWith(`${to}/`));
}

function Logo({ small }: { small?: boolean }) {
  return (
    <Link to="/" aria-label="CyberTerminal" className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-neon text-bg">
        <Icon name="learn" className="size-4.5" />
      </span>
      {!small && <span className="font-display text-[17px] max-[389px]:hidden font-bold">Cyber<span className="text-neon">Terminal</span></span>}
    </Link>
  );
}

function Row({ item, rail }: { item: Item; rail?: boolean }) {
  const active = useActive()(item.to);
  return (
    <Link
      to={item.to}
      title={rail ? item.label : item.hint}
      aria-label={rail ? item.label : undefined}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${rail ? 'justify-center' : ''} ${active ? 'bg-raised text-ink shadow-[inset_3px_0_0_var(--color-neon)]' : 'text-muted hover:bg-raised/60 hover:text-ink'}`}
    >
      <Icon name={item.icon} />
      {!rail && (
        <span className="min-w-0">
          <span className="block truncate">{item.label}</span>
          {/* Nom tushunarsiz bo'lsa, ostidagi qisqa izoh nima ekanini aytadi */}
          {item.hint && <span className="line-clamp-2 text-xs leading-snug font-normal opacity-70">{item.hint}</span>}
        </span>
      )}
    </Link>
  );
}

function Streak() {
  const { t } = useTranslation();
  const { user } = useAccount();
  if (!user) return null;
  return (
    <span title={t(user.doneToday ? 'streak.done' : 'streak.todo')} aria-label={`${t('streak.label')}: ${user.streak}`} className={`flex items-center gap-1 text-sm font-semibold tabular-nums ${user.doneToday ? 'text-orange-400' : 'text-muted'}`}>
      <Icon name="flame" className="size-4" />
      {user.streak}
    </span>
  );
}

/** Kompyuterda chap panel. Dars sahifasida terminalga joy qolishi uchun faqat ikonkalar (rail) */
export function Sidebar({ owns, rail }: { owns: boolean; rail: boolean }) {
  const { t } = useTranslation();
  const { user, username, progress } = useAccount();
  const { main, extra } = useItems(owns);
  const rank = rankOf(xpOf(progress));

  return (
    <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-panel/95 lg:flex ${rail ? 'w-[4.25rem]' : 'w-60'}`}>
      <div className={`flex h-16 items-center px-4 ${rail ? 'justify-center' : ''}`}>
        <Logo small={rail} />
      </div>
      <nav aria-label={t('nav.menu')} className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {main.map((item) => <Row key={item.to} item={item} rail={rail} />)}
        {rail ? <div className="mx-3 !my-3 border-t border-line" /> : <p className="px-3 !pt-4 !pb-1 font-mono text-[11px] tracking-wider text-muted uppercase">{t('nav.explore')}</p>}
        {extra.map((item) => <Row key={item.to} item={item} rail={rail} />)}
      </nav>
      <div className="space-y-3 p-3">
        {user && !rail && (
          <p title={t(user.doneToday ? 'streak.done' : 'streak.todo')} className={`flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold ${user.doneToday ? 'text-orange-400' : 'text-muted'}`}>
            <Icon name="flame" className="size-4" />
            {t('streak.label')}: {user.streak}
          </p>
        )}
        <div className="flex items-center justify-center gap-2">
          {!rail && <LanguageSwitcher />}
          <SoundToggle />
        </div>
      </div>
      {user ? (
        <Link to="/account" title={t('profile.settings')} className={`flex items-center gap-3 border-t border-line p-3 hover:bg-raised ${rail ? 'justify-center' : ''}`}>
          <Avatar name={user.username} src={user.avatar} size={36} />
          {!rail && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{t(`levels.${rank.id}.name`)}</span>
                <span className="block text-xs text-muted tabular-nums">{xpOf(progress)} XP</span>
              </span>
              <Icon name="arrow" className="size-4 text-muted" />
            </>
          )}
        </Link>
      ) : (
        rail && !username && (
          <div className="border-t border-line p-3">
            <Link to="/account" title={t('auth.login')} aria-label={t('auth.login')} className="btn btn-primary w-full !px-0">
              <Icon name="arrow" className="size-4" />
            </Link>
          </div>
        )
      )}
    </aside>
  );
}

/** Telefonda: tepada logotip va profil, pastda barmoq yetadigan tab menyu */
export function MobileNav({ owns }: { owns: boolean }) {
  const { t } = useTranslation();
  const { user, username } = useAccount();
  const { main, extra } = useItems(owns);
  const active = useActive();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const tab = (selected: boolean) => `flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 py-2 text-xs font-medium ${selected ? 'text-neon' : 'text-muted'}`;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur-md lg:hidden">
        <div className="mr-auto"><Logo /></div>
        <Streak />
        {user ? (
          <Link to="/account" aria-label={t('profile.settings')}><Avatar name={user.username} src={user.avatar} size={32} /></Link>
        ) : (
          !username && (
            <div className="flex shrink-0 gap-1.5">
              <Link to="/account?mode=register" className="btn btn-primary !px-2.5 !py-1.5 !text-xs whitespace-nowrap">{t('auth.register')}</Link>
              <Link to="/account" className="btn btn-secondary !px-2.5 !py-1.5 !text-xs">{t('auth.login')}</Link>
            </div>
          )
        )}
      </header>

      {open && (
        <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)}>
          <div onClick={(event) => event.stopPropagation()} className="absolute inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] max-h-[70dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-panel p-3">
            <nav aria-label={t('nav.more')} className="space-y-0.5">
              {extra.map((item) => <Row key={item.to} item={item} />)}
            </nav>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <LanguageSwitcher />
              <SoundToggle />
              {!username && <Link to="/account?mode=register" className="btn btn-primary">{t('auth.register')}</Link>}
              {user && <LogoutButton />}
            </div>
          </div>
        </div>
      )}

      <nav aria-label={t('nav.menu')} className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
        {main.map((item) => (
          <Link key={item.to} to={item.to} aria-current={active(item.to) ? 'page' : undefined} className={tab(!open && active(item.to))}>
            <Icon name={item.icon} />
            <span className="max-w-full truncate px-1">{item.label}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={tab(open || extra.some((i) => active(i.to)))}>
          <Icon name="more" />
          {t('nav.more')}
        </button>
      </nav>
    </>
  );
}
