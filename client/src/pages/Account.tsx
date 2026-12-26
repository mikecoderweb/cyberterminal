import { motion } from 'motion/react';
import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useAccount } from '../account';
import AuthForm from '../components/AuthForm';
import LogoutButton from '../components/LogoutButton';
import Avatar from '../components/Avatar';
import RankBar from '../components/RankBar';
import ShareProfile from '../components/ShareProfile';
import { certificateGoals } from '../certificates';
import MyCertificates from '../components/MyCertificates';
import { systems } from '../systems';
import { countOf } from '../game';
import type { OS } from '../terminal/shell';
import { languages } from '../i18n';
import { rankOf, ranks, xpOf } from '../game';
import { toAvatar } from '../image';

const field = 'field mt-1 w-full px-3 py-2 font-mono';
const primary = 'btn btn-primary';

type Status = { ok: boolean; text: string } | null;

function Card({ title, status, children }: { title: string; status?: Status; children: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 card p-4 sm:p-6">
      <h2 className="label-code">{title}</h2>
      {children}
      {status && <p role="status" className={`text-sm ${status.ok ? 'text-neon' : 'text-red-400'}`}>{status.text}</p>}
    </motion.section>
  );
}

export default function Account() {
  const { t, i18n } = useTranslation();
  const { user, progress, saveProfile } = useAccount();
  const [params] = useSearchParams();
  const [photo, setPhoto] = useState<Status>(null);
  const [details, setDetails] = useState<Status>(null);
  const [password, setPassword] = useState<Status>(null);

  if (!user) return <AuthForm />;
  // GitHub/Google orqali kirgan, hali hech narsa yechmagan odam: server shu belgi bilan qaytaradi
  if (params.has('welcome') && progress.done.length === 0) return <Navigate to="/linux/recruit?task=pwd" replace />;

  const xp = xpOf(progress);

  const result = (error: string | null, success: string): Status =>
    error ? { ok: false, text: t(`auth.errors.${error}`, { defaultValue: t('auth.errors.server') }) } : { ok: true, text: t(success) };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      setPhoto(result(await saveProfile('/profile/avatar', { avatar: await toAvatar(file) }), 'profile.saved'));
    } catch {
      setPhoto(result('avatar', ''));
    }
    input.value = '';
  };

  const fromLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setPhoto({ ok: true, text: '…' });
    const response = await fetch('/api/profile/fetch-image', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    }).catch(() => null);
    const data = (await response?.json().catch(() => null)) as { image?: string; error?: string } | null;
    if (!data?.image) return setPhoto(result(data?.error ?? 'server', ''));
    try {
      const picture = await (await fetch(data.image)).blob();
      const error = await saveProfile('/profile/avatar', { avatar: await toAvatar(picture) });
      setPhoto(result(error, 'profile.saved'));
      if (!error) form.reset();
    } catch {
      setPhoto(result('avatar', ''));
    }
  };

  const saveDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = { ...Object.fromEntries(form), publicProfile: form.has('publicProfile') };
    setDetails(result(await saveProfile('/profile', body), 'profile.saved'));
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await fetch('/api/auth/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    }).catch(() => null);
    if (response?.ok) form.reset();
    const body = response?.ok ? null : ((await response?.json().catch(() => null)) as { error?: string } | null);
    setPassword(result(response?.ok ? null : (body?.error ?? 'server'), 'auth.passwordChanged'));
  };

  return (
    <div className="space-y-5">
      {progress.done.length === 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-4 border-neon p-5">
          <div>
            <h2 className="text-lg font-bold">{t('profile.startTitle')}</h2>
            <p className="text-sm text-muted">{t('profile.startText')}</p>
          </div>
          <Link to="/linux/recruit?task=pwd" className="btn btn-primary w-full sm:w-auto">{t('home.startNow')}</Link>
        </div>
      )}
      <div className="card flex flex-wrap items-center gap-5 p-5">
        <Avatar name={user.username} src={user.avatar} size={80} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{[user.firstName, user.lastName].filter(Boolean).join(' ') || user.username}</h1>
          <p className="text-muted">@{user.username}</p>
        </div>
        <div className="w-full sm:w-72"><RankBar progress={progress} /></div>
        {/* Kompyuterda tugma tepa panelda turadi */}
        <LogoutButton className="lg:!hidden" />
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(
          [
            ['XP', xp.toLocaleString('en-US')],
            [t('streak.label'), user.streak],
            [t('track.tasks'), `${progress.done.length}/${systems.reduce((sum, s) => sum + countOf(progress, s.id).total, 0)}`],
            [t('profile.certificates'), certificateGoals(progress).earned.length],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="card flex flex-col-reverse gap-1 p-4">
            <dd className="text-2xl font-bold tabular-nums">{value}</dd>
            <dt className="text-sm text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-5">
      <Card title={t('profile.photo')} status={photo}>
        <div className="flex flex-wrap items-center gap-3">
          <label className={`${primary} focus-within:ring-2 focus-within:ring-cyan`}>
            {t('profile.upload')}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => void upload(e)} className="sr-only" />
          </label>
          {user.avatar && (
            <button
              onClick={async () => setPhoto(result(await saveProfile('/profile/avatar', { avatar: '' }), 'profile.saved'))}
              className="cursor-pointer text-sm text-red-300 underline"
            >
              {t('profile.removePhoto')}
            </button>
          )}
        </div>
        <form onSubmit={fromLink} className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-sm">
            {t('profile.fromLink')}
            <input name="url" type="url" required pattern="https://.*" placeholder="https://..." autoComplete="off" className={field} />
          </label>
          <button className={primary}>{t('profile.addByLink')}</button>
        </form>
      </Card>

      <Card title={t('profile.details')} status={details}>
        <form onSubmit={saveDetails} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              {t('profile.firstName')}
              <input name="firstName" defaultValue={user.firstName} maxLength={40} autoComplete="given-name" className={field} />
            </label>
            <label className="block text-sm">
              {t('profile.lastName')}
              <input name="lastName" defaultValue={user.lastName} maxLength={40} autoComplete="family-name" className={field} />
            </label>
          </div>
          <label className="block text-sm">
            {t('auth.username')}
            <input name="username" defaultValue={user.username} required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" autoComplete="username" className={field} />
          </label>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input name="publicProfile" type="checkbox" defaultChecked={user.publicProfile} className="mt-1 size-4 accent-neon" />
            <span>
              {t('profile.public')}
              <span className="block text-xs text-muted">{t('profile.publicHint')}</span>
            </span>
          </label>
          <button className={primary}>{t('profile.save')}</button>
        </form>
      </Card>

      <Card title={t('profile.share')}>
        {user.publicProfile ? (
          <>
            <ShareProfile username={user.username} avatar={user.avatar} />
            <Link to={`/u/${user.username}`} className="text-sm text-muted underline hover:text-neon">{t('profile.view')}</Link>
          </>
        ) : (
          <p className="text-sm text-muted">{t('profile.private')}</p>
        )}
      </Card>

      {/* Google/GitHub akkauntida parol yo'q */}
      {!user.provider && (
        <Card title={t('auth.changePassword')} status={password}>
          <form onSubmit={changePassword} className="space-y-3">
            {(['current', 'next'] as const).map((name) => (
              <label key={name} className="block text-sm">
                {t(name === 'next' ? 'auth.newPassword' : 'auth.currentPassword')}
                <input
                  name={name}
                  type="password"
                  required
                  minLength={name === 'next' ? 8 : 1}
                  maxLength={72}
                  autoComplete={name === 'next' ? 'new-password' : 'current-password'}
                  className={field}
                />
              </label>
            ))}
            <button className={primary}>{t('auth.changePassword')}</button>
          </form>
        </Card>
      )}

        </div>
        {/* Telefonda sertifikatlar sozlamalardan oldin turadi */}
        <div className="order-first space-y-5 lg:order-none">
      <MyCertificates />

        </div>
      </div>
    </div>
  );
}
