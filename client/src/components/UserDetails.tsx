import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Text } from '../content/recruit';
import { keyOf, sectionsOf } from '../game';
import { systems } from '../systems';
import Avatar from './Avatar';

export type Details = {
  username: string;
  firstName: string;
  lastName: string;
  publicProfile: boolean;
  lastSeen: string | null;
  done: string[];
  hints: Record<string, number>;
};

/** Admin uchun foydalanuvchining to'liq ma'lumoti (parol saqlanmaydi, faqat xeshi) */
export default function UserDetails({ user }: { user: Details }) {
  const { t, i18n } = useTranslation();
  const [avatar, setAvatar] = useState('');

  useEffect(() => {
    fetch(`/api/users/${encodeURIComponent(user.username)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((body: { profile: { avatar: string } }) => setAvatar(body.profile.avatar))
      .catch(() => setAvatar(''));
  }, [user.username]);

  const tasks = systems.flatMap((os) =>
    sectionsOf(os.id).flatMap((s) =>
      s.entries.map((e) => ({ key: keyOf(os.id, e.id), label: `${os.name} · ${'command' in e ? e.command : e.title[i18n.language as keyof Text]}` })),
    ),
  );
  const done = tasks.filter((task) => user.done.includes(task.key));
  const hinted = tasks.filter((task) => (user.hints[task.key] ?? 0) > 0);

  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center gap-3">
        <Avatar name={user.username} src={avatar} size={56} />
        <div className="min-w-0">
          <p className="truncate font-bold">{[user.firstName, user.lastName].filter(Boolean).join(' ') || '—'}</p>
          <Link to={`/u/${user.username}`} className="text-cyan underline">{t('profile.view')}</Link>
          <p className="text-muted">{t(user.publicProfile ? 'admin.public' : 'admin.private')}</p>
        </div>
      </div>
      <p className="text-muted">
        {t('admin.lastSeen')}: {user.lastSeen ? new Date(user.lastSeen).toLocaleString(i18n.language) : '—'}
      </p>
      <details>
        <summary className="cursor-pointer">{t('admin.doneList')} ({done.length})</summary>
        <ul className="mt-1 max-h-52 overflow-y-auto font-mono text-xs text-muted">
          {done.map((task) => (
            <li key={task.key}>✔ {task.label}</li>
          ))}
        </ul>
      </details>
      {hinted.length > 0 && (
        <p className="text-muted">
          💡 {hinted.map((task) => `${task.label} (${user.hints[task.key]})`).join(', ')}
        </p>
      )}
    </div>
  );
}
