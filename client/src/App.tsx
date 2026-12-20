import { Suspense, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAccount } from './account';
import BootScreen from './components/BootScreen';
import { MobileNav, Sidebar } from './components/Nav';
import NotesPanel from './components/NotesPanel';
import SaveProgress from './components/SaveProgress';
import TopBar from './components/TopBar';
import { track } from './funnel';
import { useSeo } from './seo';
import { usePresence } from './presence';

// Yuklanish animatsiyasi faqat eng birinchi kirishda; keyin sayt darrov ochiladi
function seenBoot() {
  try {
    return localStorage.getItem('booted') === '1' || sessionStorage.getItem('booted') === '1';
  } catch {
    return true;
  }
}

export default function App() {
  const [booted, setBooted] = useState(() => seenBoot());

  const { t, i18n } = useTranslation();
  const { ready, username, user, error } = useAccount();
  const { pathname } = useLocation();
  useSeo(pathname, i18n.language);
  useEffect(() => track('visit'), []);
  usePresence(pathname, username ?? '');
  // Sahifa almashganda tepadan boshlanadi
  // Qavslar shart: yangi brauzerlarda scrollTo Promise qaytaradi, React esa uni tozalash funksiyasi deb chaqirib yiqiladi
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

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
          try {
            localStorage.setItem('booted', '1');
            sessionStorage.setItem('booted', '1');
          } catch {
            // Saqlash yopiq bo'lsa ham sayt ochiladi
          }
          setBooted(true);
        }}
      />
    );
  }

  // Dars sahifasida yon panel torayadi
  const lesson = pathname.endsWith('/recruit');

  return (
    <div className={lesson ? 'lg:pl-[4.25rem]' : 'lg:pl-60'}>
      <Sidebar owns={owns} rail={lesson} />
      <MobileNav owns={owns} />
      {!lesson && <TopBar />}
      {/* Telefonda pastki menyu ostida kontent qolib ketmasligi uchun pb */}
      <main className={`page pt-5 pb-24 lg:pb-8 ${lesson ? 'lg:pt-4' : 'lg:pt-8'}`}>
        {error && <p role="alert" className="mb-4 rounded-lg border border-red-400/50 p-3 text-sm text-red-300">{t('auth.notSaved')}</p>}
        {/* Progress kimniki ekani aniq bo'lgach sahifa chiziladi; akkaunt almashsa qaytadan boshlanadi */}
        {ready && (
          <Suspense fallback={<div className="min-h-screen" />}>
            <Outlet key={user?.id ?? 'guest'} />
          </Suspense>
        )}
        {ready && !username && !pathname.startsWith('/live') && pathname !== '/account' && (
          <p className="mt-8 text-center text-xs text-muted">
            {t('auth.guest')}{' '}
            <Link to="/account?mode=register" className="font-semibold text-neon hover:underline">{t('auth.register')}</Link>
          </p>
        )}
      </main>
      {ready && username && <NotesPanel />}
      <SaveProgress />
    </div>
  );
}
