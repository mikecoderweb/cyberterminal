import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import './i18n';
import './index.css';
import './theme';
import { AccountProvider } from './account';
import App from './App';
import Account from './pages/Account';
import Admin from './pages/Admin';
import Home from './pages/Home';
import Leaderboard from './pages/Leaderboard';
import News from './pages/News';
import NotFound from './pages/NotFound';
import Notes from './pages/Notes';
import Quiz from './pages/Quiz';
import Threats from './pages/Threats';
import Teams from './pages/Teams';
import Careers from './pages/Careers';
import GroupsPage from './pages/GroupsPage';
import Live from './pages/Live';
import LiveRoom from './pages/LiveRoom';
import Mission from './pages/Mission';
import Stats from './pages/Stats';
import PublicProfile from './pages/PublicProfile';
import Recruit from './pages/Recruit';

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
            <Route path="news" element={<News />} />
            <Route path="notes" element={<Notes />} />
            <Route path="quiz" element={<Quiz />} />
            <Route path="attacks" element={<Threats />} />
            <Route path="teams" element={<Teams />} />
            <Route path="careers" element={<Careers />} />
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
