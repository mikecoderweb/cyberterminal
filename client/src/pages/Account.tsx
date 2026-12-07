import { motion } from 'motion/react';
import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import AuthForm from '../components/AuthForm';
import GroupCard from '../components/GroupCard';
import Avatar from '../components/Avatar';
import RankBar from '../components/RankBar';
import ShareProfile from '../components/ShareProfile';
import { downloadPdf, makeCertificate } from '../certificate';
import { SITE } from '../seo';
import { languages } from '../i18n';
import { rankOf, ranks, xpOf } from '../game';
import { toAvatar } from '../image';

const field = 'mt-1 w-full rounded border border-white/15 bg-bg px-3 py-2 font-mono focus:border-neon focus:outline-none';
const primary = 'cursor-pointer rounded bg-neon px-4 py-2 font-bold text-bg disabled:opacity-50';

type Status = { ok: boolean; text: string } | null;

function Card({ title, status, children }: { title: string; status?: Status; children: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 rounded-xl border border-white/10 bg-panel p-6">
      <h2 className="font-mono text-cyan">$ {title}</h2>
      {children}
      {status && <p role="status" className={`text-sm ${status.ok ? 'text-neon' : 'text-red-400'}`}>{status.text}</p>}
    </motion.section>
  );
}

export default function Account() {
  const { t, i18n } = useTranslation();
  const { user, progress, logout, saveProfile } = useAccount();
  const [photo, setPhoto] = useState<Status>(null);
  const [details, setDetails] = useState<Status>(null);
  const [password, setPassword] = useState<Status>(null);
  const [certificate, setCertificate] = useState<Status>(null);
  // Sertifikat tili sayt tilidan mustaqil: boshida joriy til tanlangan bo'ladi
  const [certLang, setCertLang] = useState<(typeof languages)[number] | null>(null);

  if (!user) return <AuthForm />;

  const certify = async () => {
    const xp = xpOf(progress);
    const lang = certLang ?? languages.find((l) => l === i18n.language) ?? 'uz';
    const t = i18n.getFixedT(lang);
    try {
      const bytes = await makeCertificate({
        title: t('profile.certTitle'),
        presented: t('profile.certPresented'),
        name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username,
        reached: t('profile.certReached'),
        rank: t(`levels.${rankOf(xp).id}.name`),
        skills: t(`levels.${rankOf(xp).id}.about`),
        rankIndex: rankOf(xp).index,
        ladder: ranks.map((r) => t(`levels.${r.id}.name`)),
        xp: t('profile.certXp', { xp }),
        stats: [
          { label: t('profile.certTasks'), value: String(progress.done.length) },
          { label: t('profile.certXpLabel'), value: String(xp) },
          { label: t('profile.certLevel'), value: `${rankOf(xp).index + 1}/${ranks.length}` },
        ],
        qr: user.publicProfile ? `${SITE}/u/${user.username}` : SITE,
        qrLabel: t('profile.certScan'),
        dateLabel: t('profile.certDate'),
        date: new Date().toLocaleDateString(lang),
        siteLabel: t('profile.certPlatform'),
        site: 'cyberterminal.onrender.com',
      });
      downloadPdf(bytes, `cyberterminal-${user.username}-${lang}.pdf`);
      setCertificate(null);
    } catch {
      setCertificate({ ok: false, text: t('auth.errors.server') });
    }
  };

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
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center gap-5">
        <Avatar name={user.username} src={user.avatar} size={88} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{[user.firstName, user.lastName].filter(Boolean).join(' ') || user.username}</h1>
          <p className="font-mono text-muted">@{user.username}</p>
          <div className="mt-2"><RankBar progress={progress} /></div>
        </div>
      </div>

      <GroupCard />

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

      {rankOf(xpOf(progress)).index >= 1 && (
        <Card title={t('profile.certificate')} status={certificate}>
          <p className="text-sm text-muted">{t('profile.certificateHint')}</p>
          <div role="group" aria-label={t('profile.certLanguage')} className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">{t('profile.certLanguage')}:</span>
            {languages.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setCertLang(lang)}
                aria-pressed={(certLang ?? i18n.language) === lang}
                className="cursor-pointer rounded border border-white/15 px-3 py-1 font-mono text-sm uppercase text-muted aria-pressed:border-neon aria-pressed:bg-neon aria-pressed:text-bg"
              >
                {lang}
              </button>
            ))}
          </div>
          <button type="button" className={primary} onClick={() => void certify()}>{t('profile.certificateDownload')}</button>
        </Card>
      )}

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

      <button onClick={() => void logout()} className="cursor-pointer rounded border border-red-400/50 px-4 py-2 text-red-300 hover:border-red-400">
        {t('auth.logout')}
      </button>
    </div>
  );
}
