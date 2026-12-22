import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAccount } from '../account';
import { sectionsOf } from '../game';
import { systems } from '../systems';
import Avatar from './Avatar';
import Icon from './Icon';
import LogoutButton from './LogoutButton';
import OsLogo from './OsLogo';

/** Yo'nalish nomi, tavsifi yoki buyrug'i bo'yicha qidiruv: natija o'sha yo'nalishga yoki darsga olib boradi */
function Search() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const tracks = needle ? systems.filter((s) => `${s.name} ${t(`os.${s.id}`)}`.toLowerCase().includes(needle)) : [];
  const commands = needle.length > 1
    ? systems.flatMap((s) =>
        sectionsOf(s.id)
          .flatMap((section) => section.entries)
          .flatMap((entry) => ('command' in entry && entry.command.toLowerCase().includes(needle) ? [{ system: s, id: entry.id, command: entry.command }] : [])),
      )
    : [];
  const results = [
    ...tracks.map((s) => ({ key: s.id, to: `/${s.id}`, system: s, label: s.name, detail: t(`os.${s.id}`) })),
    ...commands.map((c) => ({ key: `${c.system.id}:${c.id}`, to: `/${c.system.id}/recruit?task=${c.id}`, system: c.system, label: c.command, detail: c.system.name })),
  ].slice(0, 7);
  const go = (to: string) => {
    setQuery('');
    navigate(to);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (results[0]) go(results[0].to);
  };

  return (
    <form role="search" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && setQuery('')} className="relative w-full max-w-md">
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
      <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" aria-label={t('search.placeholder')} placeholder={t('search.placeholder')} className="field w-full py-2 pr-3 pl-9 text-sm" />
      {needle && (
        <ul className="card absolute inset-x-0 top-full z-40 mt-2 overflow-hidden p-1 shadow-xl">
          {results.map((r) => (
            <li key={r.key}>
              <button type="button" onClick={() => go(r.to)} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-raised">
                <OsLogo os={r.system.id} className="size-4 shrink-0" />
                <span className="shrink-0 font-semibold">{r.label}</span>
                <span className="truncate text-muted">{r.detail}</span>
              </button>
            </li>
          ))}
          {!results.length && <li className="px-3 py-2 text-sm text-muted">{t('home.nothing')}</li>}
        </ul>
      )}
    </form>
  );
}

/** Kompyuterda tepadagi panel: qidiruv va akkaunt */
export default function TopBar() {
  const { t } = useTranslation();
  const { user, username } = useAccount();
  const { pathname } = useLocation();
  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center justify-between gap-4 border-b border-line bg-bg/90 px-8 backdrop-blur-md lg:flex">
      <Search key={pathname} />
      <span className="ml-auto hidden shrink-0 rounded border border-neon/35 px-3 py-1.5 font-mono text-xs text-neon xl:block">● sandbox · 10.0.0.5</span>
      {user ? (
        <div className="flex shrink-0 items-center gap-4">
          <Link to="/account" aria-label={t('profile.settings')} className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="max-w-40 truncate">{user.firstName || user.username}</span>
            <Avatar name={user.username} src={user.avatar} size={32} />
          </Link>
          <LogoutButton />
        </div>
      ) : (
        !username && (
          <div className="flex shrink-0 gap-2">
            <Link to="/account?mode=register" className="btn btn-primary">{t('auth.register')}</Link>
            <Link to="/account" className="btn btn-secondary">{t('auth.login')}</Link>
          </div>
        )
      )}
    </header>
  );
}
