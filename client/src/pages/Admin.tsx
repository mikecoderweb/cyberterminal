import { motion } from 'motion/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import Analytics from '../components/Analytics';
import Groups from '../components/Groups';
import UserDetails, { type Details } from '../components/UserDetails';
import type { Text } from '../content/recruit';
import { countOf, keyOf, rankOf, sectionsOf } from '../game';
import { systems } from '../systems';

type Row = Details & { groupId: string; id: string; role: 'user' | 'admin'; xp: number; createdAt: string };
type Data = { total: number; users: Row[] };
type Sort = 'newest' | 'xp' | 'done' | 'name';

const button = 'cursor-pointer rounded border border-white/20 px-3 py-1.5 text-xs hover:border-neon';
const danger = 'cursor-pointer rounded border border-red-400/50 px-3 py-1.5 text-xs text-red-300 hover:border-red-400';
const field = 'rounded border border-white/15 bg-bg px-3 py-2 font-mono text-sm focus:border-neon focus:outline-none';

export default function Admin() {
  const { t, i18n } = useTranslation();
  const { role, username } = useAccount();
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<'users' | 'groups' | 'content' | 'analytics'>('users');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('newest');
  const [selected, setSelected] = useState('');
  const [pending, setPending] = useState<'reset' | 'delete' | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const load = useCallback(async () => {
    const response = await fetch('/api/admin/users').catch(() => null);
    if (response?.ok) setData((await response.json()) as Data);
    else setMessage({ text: t('auth.errors.server'), ok: false });
  }, [t]);

  useEffect(() => {
    if (role === 'admin') void load();
  }, [role, load]);

  // Haqiqiy tekshiruv serverda: bu faqat tushunarli xabar
  if (role !== 'admin') return <p className="font-mono text-red-400">403: {t('admin.forbidden')}</p>;

  const send = async (path: string, method: 'POST' | 'DELETE', body?: unknown) => {
    const response = await fetch(`/api/admin${path}`, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => null);
    const error = response?.ok ? '' : (((await response?.json().catch(() => null)) as { error?: string } | null)?.error ?? 'server');
    setMessage(error ? { text: t(`auth.errors.${error}`, { defaultValue: t('auth.errors.server') }), ok: false } : { text: t('admin.saved'), ok: true });
    setPending(null);
    await load();
    return !error;
  };

  const submit = (path: string) => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await send(path, 'POST', Object.fromEntries(new FormData(form)))) form.reset();
  };

  const users = data?.users ?? [];
  const compare: Record<Sort, (a: Row, b: Row) => number> = {
    newest: () => 0,
    xp: (a, b) => b.xp - a.xp,
    done: (a, b) => b.done.length - a.done.length,
    name: (a, b) => a.username.localeCompare(b.username),
  };
  const shown = users.filter((u) => u.username.toLowerCase().includes(search.trim().toLowerCase())).sort(compare[sort]);
  const user = users.find((u) => u.id === selected);
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const stats = [
    ['users', data?.total ?? 0],
    ['admins', users.filter((u) => u.role === 'admin').length],
    ['today', users.filter((u) => Date.parse(u.createdAt) > dayAgo).length],
    ['completed', users.reduce((sum, u) => sum + u.done.length, 0)],
    ['xp', users.reduce((sum, u) => sum + u.xp, 0)],
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-mono text-2xl text-neon">$ {t('admin.title')}</h1>
        <div className="flex gap-2">
          {(['users', 'groups', 'analytics', 'content'] as const).map((id) => (
            <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`${button} aria-pressed:border-neon aria-pressed:bg-neon aria-pressed:text-bg`}>
              {t(`admin.tabs.${id}`)}
            </button>
          ))}
          <button onClick={() => void load()} className={button}>↻ {t('admin.refresh')}</button>
        </div>
      </div>

      {tab !== 'analytics' && tab !== 'groups' && <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([key, value], index) => (
          <motion.div key={key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="rounded-xl border border-white/10 bg-panel p-4">
            <dt className="text-xs text-muted uppercase">{t(`admin.${key}`)}</dt>
            <dd className="font-mono text-3xl text-cyan">{data ? value : '…'}</dd>
          </motion.div>
        ))}
      </dl>}

      {message && <p role="status" className={`mt-4 text-sm ${message.ok ? 'text-neon' : 'text-red-400'}`}>{message.text}</p>}

      {tab === 'groups' ? (
        <Groups users={users} reload={load} />
      ) : tab === 'analytics' ? (
        // Yangilash tugmasi bosilganda data o'zgaradi va analitika ham qayta yuklanadi
        <Analytics key={data ? JSON.stringify(data.users.map((u) => [u.id, u.xp])) : ''} />
      ) : tab === 'users' ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('admin.search')} aria-label={t('admin.search')} className={`${field} min-w-0 flex-1`} />
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('admin.sort')} className={field}>
                {(['newest', 'xp', 'done', 'name'] as const).map((id) => (
                  <option key={id} value={id}>{t(`admin.sorts.${id}`)}</option>
                ))}
              </select>
            </div>
            <ul className="space-y-2">
              {shown.map((row) => (
                <li key={row.id}>
                  <button
                    onClick={() => {
                      setSelected(row.id);
                      setPending(null);
                      setMessage(null);
                    }}
                    aria-current={row.id === selected}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-white/10 bg-panel p-3 text-left hover:border-neon/50 aria-[current=true]:border-neon"
                  >
                    <span className="min-w-0 flex-1 truncate font-bold">
                      {row.username}
                      {row.role === 'admin' && <span className="ml-2 rounded bg-violet px-1.5 text-xs text-bg">admin</span>}
                    </span>
                    <span className="font-mono text-sm text-muted">✔ {row.done.length}</span>
                    <span className="w-20 text-right font-mono text-sm text-cyan">{row.xp} XP</span>
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={submit('/users')} className="space-y-2 rounded-xl border border-white/10 bg-panel p-4">
              <h2 className="font-bold">+ {t('admin.create')}</h2>
              <div className="flex flex-wrap gap-2">
                <input name="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" placeholder={t('auth.username')} aria-label={t('auth.username')} autoComplete="off" className={`${field} min-w-0 flex-1`} />
                <input name="password" type="password" required minLength={8} maxLength={72} placeholder={t('auth.password')} aria-label={t('auth.password')} autoComplete="new-password" className={`${field} min-w-0 flex-1`} />
                <select name="role" aria-label={t('admin.role')} className={field}>
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
                <button className={button}>{t('admin.add')}</button>
              </div>
            </form>
          </section>

          <aside className="self-start rounded-xl border border-white/10 bg-panel p-5 lg:sticky lg:top-4">
            {!user ? (
              <p className="text-muted">{t('admin.pick')}</p>
            ) : (
              <div key={user.id} className="space-y-4">
                <div>
                  <h2 className="font-mono text-xl text-neon">{user.username}</h2>
                  <p className="text-sm text-muted">
                    {t(`levels.${rankOf(user.xp).id}.name`)} · {user.xp} XP · {new Date(user.createdAt).toLocaleDateString(i18n.language)}
                  </p>
                </div>

                <UserDetails user={user} />

                {systems.map((os) => {
                  const { done, total } = countOf({ done: user.done, hints: {} }, os.id);
                  return (
                    <div key={os.id}>
                      <p className="flex justify-between text-xs">
                        <span style={{ color: os.color }}>{os.name}</span>
                        <span className="font-mono text-muted">{done}/{total}</span>
                      </p>
                      <div className="mt-1 h-1.5 overflow-hidden rounded bg-white/10">
                        <div className="h-full bg-neon" style={{ width: `${(done / total) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}

                {user.username !== username && (
                  <>
                    <button onClick={() => void send(`/users/${user.id}/role`, 'POST', { role: user.role === 'admin' ? 'user' : 'admin' })} className={button}>
                      {t(user.role === 'admin' ? 'admin.removeAdmin' : 'admin.makeAdmin')}
                    </button>
                    <form onSubmit={submit(`/users/${user.id}/password`)} className="flex flex-wrap gap-2">
                      <input name="password" type="password" required minLength={8} maxLength={72} placeholder={t('auth.newPassword')} aria-label={t('auth.newPassword')} autoComplete="new-password" className={`${field} min-w-0 flex-1`} />
                      <button className={button}>{t('admin.setPassword')}</button>
                    </form>
                  </>
                )}

                {pending ? (
                  <p className="flex flex-wrap items-center gap-2 text-sm text-red-300">
                    {t(`admin.confirm.${pending}`)}
                    <button
                      onClick={() => void send(`/users/${user.id}${pending === 'reset' ? '/reset' : ''}`, pending === 'reset' ? 'POST' : 'DELETE')}
                      className={danger}
                    >
                      {t('admin.yes')}
                    </button>
                    <button onClick={() => setPending(null)} className={button}>{t('admin.no')}</button>
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
                    <button onClick={() => setPending('reset')} className={button}>{t('admin.reset')}</button>
                    {user.username !== username && <button onClick={() => setPending('delete')} className={danger}>{t('admin.delete')}</button>}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {systems.map((os) => (
            <section key={os.id}>
              <h2 className="font-mono text-lg" style={{ color: os.color }}>{os.name}</h2>
              <p className="text-xs text-muted">{t('admin.contentHint')}</p>
              {sectionsOf(os.id).map((section) => (
                <div key={section.id} className="mt-3">
                  <h3 className="text-xs text-cyan uppercase">{t(`groups.${section.id}`)}</h3>
                  <ul className="mt-1 flex flex-wrap gap-2">
                    {section.entries.map((entry) => (
                      <li key={entry.id}>
                        <Link to={`/${os.id}/recruit?task=${entry.id}`} className={`${button} inline-block font-mono`}>
                          {'command' in entry ? entry.command : entry.title[i18n.language as keyof Text]}
                          <span className="ml-2 text-muted">{users.filter((u) => u.done.includes(keyOf(os.id, entry.id))).length}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
