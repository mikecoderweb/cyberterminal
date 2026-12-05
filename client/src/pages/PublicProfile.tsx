import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import Avatar from '../components/Avatar';
import Badges from '../components/Badges';
import ShareProfile from '../components/ShareProfile';
import { countOf, rankOf } from '../game';
import { systems } from '../systems';

type Shown = { username: string; firstName: string; lastName: string; avatar: string; xp: number; done: string[]; createdAt: string };

export default function PublicProfile() {
  const { t, i18n } = useTranslation();
  const { username = '' } = useParams();
  const [profile, setProfile] = useState<Shown | null | undefined>(undefined);

  useEffect(() => {
    setProfile(undefined);
    fetch(`/api/users/${encodeURIComponent(username)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { profile: Shown }) => setProfile(data.profile))
      .catch(() => setProfile(null));
  }, [username]);

  if (profile === undefined) return <p className="font-mono text-muted">…</p>;
  if (!profile) return <p className="font-mono text-red-400">404: {t('profile.notFound')}</p>;

  const progress = { done: profile.done, hints: {} };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-xl border border-neon/40 bg-panel p-8 text-center">
        <div className="flex justify-center"><Avatar name={profile.username} src={profile.avatar} size={120} /></div>
        <h1 className="mt-4 text-3xl font-bold break-words">{[profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.username}</h1>
        <p className="font-mono text-muted">@{profile.username}</p>
        <p className="mt-3 font-mono text-cyan">▲ {t(`levels.${rankOf(profile.xp).id}.name`)} · {profile.xp} XP</p>
        <p className="mt-1 text-xs text-muted">{t('profile.since')}: {new Date(profile.createdAt).toLocaleDateString(i18n.language)}</p>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {systems.map((os) => {
          const { done, total } = countOf(progress, os.id);
          return (
            <div key={os.id} className="rounded-xl border border-white/10 bg-panel p-4">
              <p className="flex justify-between text-sm">
                <span style={{ color: os.color }}>{os.name}</span>
                <span className="font-mono text-muted">{done}/{total}</span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded bg-white/10">
                <div className="h-full bg-neon" style={{ width: `${(done / total) * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <Badges progress={progress} />
      <div className="rounded-xl border border-white/10 bg-panel p-5">
        <ShareProfile username={profile.username} avatar={profile.avatar} />
      </div>
    </motion.div>
  );
}
