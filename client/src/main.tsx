import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import { MotionConfig } from 'motion/react';
import { lazy, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import './i18n';
import './index.css';
import { AccountProvider } from './account';
import App from './App';
import Home from './pages/Home';

// Sahifalar kerakli paytda yuklanadi: birinçi oçiliş yengil bölsin
const Account = lazy(() => import('./pages/Account'));
const Admin = lazy(() => import('./pages/Admin'));
const Commands = lazy(() => import('./pages/Commands'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const News = lazy(() => import('./pages/News'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Notes = lazy(() => import('./pages/Notes'));
const Quiz = lazy(() => import('./pages/Quiz'));
const Threats = lazy(() => import('./pages/Threats'));
const Teams = lazy(() => import('./pages/Teams'));
const Careers = lazy(() => import('./pages/Careers'));
const Roadmap = lazy(() => import('./pages/Roadmap'));
const GroupsPage = lazy(() => import('./pages/GroupsPage'));
const Live = lazy(() => import('./pages/Live'));
const LiveRoom = lazy(() => import('./pages/LiveRoom'));
const Mission = lazy(() => import('./pages/Mission'));
const Stats = lazy(() => import('./pages/Stats'));
const PublicProfile = lazy(() => import('./pages/PublicProfile'));
const Recruit = lazy(() => import('./pages/Recruit'));

// Deploy'dan keyin eski sahifadagi fayl nomlari yöqoladi: bir marta qayta yuklaymiz
window.addEventListener('vite:preloadError', (event) => {
  if (Date.now() - Number(sessionStorage.getItem('reloaded')) < 10_000) return;
  sessionStorage.setItem('reloaded', String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <AccountProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<App />}>
            <Route index element={<Home />} />
            <Route path="admin" element={<Admin />} />
            <Route path="u/:username" element={<PublicProfile />} />
            <Route path="live" element={<Live />} />
            <Route path="live/:code" element={<LiveRoom />} />
            <Route path="stats" element={<Stats />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="account" element={<Account />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="commands" element={<Commands />} />
            <Route path="news" element={<News />} />
            <Route path="notes" element={<Notes />} />
            <Route path="quiz" element={<Quiz />} />
            <Route path="attacks" element={<Threats />} />
            <Route path="teams" element={<Teams />} />
            <Route path="careers" element={<Careers />} />
            <Route path="roadmap" element={<Roadmap />} />
            <Route path=":os" element={<Mission />} />
            <Route path=":os/recruit" element={<Recruit />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </AccountProvider>
    </MotionConfig>
  </StrictMode>,
);
