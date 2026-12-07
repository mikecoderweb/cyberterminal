import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAccount } from './account';
import Avatar from './components/Avatar';
import BootScreen from './components/BootScreen';
import LanguageSwitcher from './components/LanguageSwitcher';
import NotesPanel from './components/NotesPanel';
import { useSeo } from './seo';

export default function App() {
  const [booted, setBooted] = useState(() => sessionStorage.getItem('booted') === '1');

  // Dars sahifasida terminal uchun kengroq joy kerak
  const { t, i18n } = useTranslation();
  const { ready, username, user, role, error } = useAccount();
  const { pathname } = useLocation();
  useSeo(pathname, i18n.language);
  const wide = /\/(recruit|admin)$/.test(pathname);

  // "Guruhlar" menyusi faqat guruh ochgan odamga (admin esa panel orqali ko'radi)
  const [owns, setOwns] = useState(false);
  useEffect(() => {
    if (!user?.id) return setOwns(false);
    let stopped = false;
    void fetch('/api/group')
      .then(async (response) => response.ok && !stopped && setOwns(!!((await response.json()) as { owns?: boolean }).owns))
      .catch(() => undefined);
    return () => {
      stopped = true;
    };
  }, [user?.id, pathname]);

  if (!booted) {
    return (
      <BootScreen
        onDone={() => {
          sessionStorage.setItem('booted', '1');
          setBooted(true);
        }}
      />
    );
  }

  return (
    <div className={`mx-auto px-5 py-6 ${wide ? 'max-w-7xl' : 'max-w-5xl'}`}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="glitch font-mono text-xl font-bold text-neon">
          &gt;_ CyberTerminal
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          <Link to="/live" className="font-bold text-violet hover:text-neon">🎮 {t('live.title')}</Link>
          {user && <Link to="/stats" className="text-muted hover:text-neon">📊 {t('stats.title')}</Link>}
          {owns && <Link to="/groups" className="text-muted hover:text-neon">👥 {t('admin.tabs.groups')}</Link>}
          {user && <Link to="/notes" className="text-muted hover:text-neon">✎ {t('notes.nav')}</Link>}
          <Link to="/quiz" className="text-muted hover:text-neon">❓ {t('quiz.nav')}</Link>
          <Link to="/attacks" className="text-muted hover:text-neon">🛡 {t('threats.nav')}</Link>
          <Link to="/news" className="text-muted hover:text-neon">📰 {t('news.nav')}</Link>
          <Link to="/leaderboard" className="text-muted hover:text-neon">🏆 {t('board.title')}</Link>
          {role === 'admin' && <Link to="/admin" className="text-violet hover:text-neon">⚙ {t('admin.title')}</Link>}
          {!username && (
            <>
              <Link to="/account" className="text-cyan hover:text-neon">{t('auth.login')}</Link>
              <Link to="/account?mode=register" className="rounded bg-neon px-3 py-1.5 font-bold text-bg">{t('auth.register')}</Link>
            </>
          )}
          <LanguageSwitcher />
          {user && (
            <span title={t(user.doneToday ? 'streak.done' : 'streak.todo')} aria-label={`${t('streak.label')}: ${user.streak}`} className={`font-mono font-bold ${user.doneToday ? 'text-orange-400' : 'text-muted grayscale'}`}>
              🔥 {user.streak}
            </span>
          )}
          {user && (
            <Link to="/account" title={t('profile.settings')} className="flex items-center gap-2 rounded-full border border-white/15 py-1 pr-3 pl-1 hover:border-neon">
              <Avatar name={user.username} src={user.avatar} size={28} />
              <span className="max-w-32 truncate font-bold">{user.firstName || user.username}</span>
            </Link>
          )}
        </nav>
      </header>
      <main className={wide ? 'pt-6' : 'py-12'}>
        {error && <p role="alert" className="mb-4 rounded border border-red-400/50 p-3 text-sm text-red-300">{t('auth.notSaved')}</p>}
        {ready && !username && !pathname.startsWith('/live') && (
          <p className="mb-4 rounded-lg border border-cyan/40 bg-cyan/10 px-4 py-2 text-sm">
            {t('auth.guest')}{' '}
            <Link to="/account?mode=register" className="font-bold text-neon underline">{t('auth.register')}</Link>
          </p>
        )}
        {/* Progress kimniki ekani aniq bo'lgach sahifa chiziladi; akkaunt almashsa qaytadan boshlanadi */}
        {ready && <Outlet key={user?.id ?? 'guest'} />}
      </main>
      {ready && username && <NotesPanel />}
    </div>
  );
}
