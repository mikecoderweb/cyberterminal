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
import { RANK_COLORS } from '../certificate';
import { lockedOwner, ownerOf, saveCertificate, saveTrackCertificate, trackDone, trackLockedOwner, trackOwnerOf } from '../certificates';
import { Lightbox, TrackLightbox } from '../components/CertificateShowcase';
import { systems } from '../systems';
import { countOf } from '../game';
import type { OS } from '../terminal/shell';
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
  const [preview, setPreview] = useState<number | null>(null);
  const [trackPreview, setTrackPreview] = useState<OS | null>(null);
  const [certLang, setCertLang] = useState<(typeof languages)[number] | null>(null);

  if (!user) return <AuthForm />;

  const xp = xpOf(progress);
  const current = rankOf(xp).index;
  const certTotal = ranks.length - 1;
  const certEarned = current;

  /** Tanlangan daraja uchun sertifikat yuklaydi (faqat erishilgan darajalar uchun) */
  const certify = async (index: number) => {
    if (index < 1 || index > current) return;
    const lang = certLang ?? languages.find((l) => l === i18n.language) ?? 'uz';
    try {
      await saveCertificate(i18n.getFixedT(lang), lang, index, ownerOf(user, progress), user.username);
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

      <Card title={t('profile.certificates')} status={certificate}>
        <p className="text-sm text-muted">{t('profile.certificateHint')}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-sm text-neon">{t('profile.certProgress', { n: certEarned, total: certTotal })}</p>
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
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ranks.map((rank, index) => {
            const [light, dark] = RANK_COLORS[index];
            const reached = index <= current;
            const percent = Math.min(100, Math.round((xp / Math.max(rank.from, 1)) * 100));
            return (
              <li key={rank.id} className={`rounded-lg border p-4 ${reached ? 'border-white/20 bg-bg/60' : 'border-white/10 bg-bg/30'}`}>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={`grid size-11 shrink-0 place-items-center rounded-full font-serif text-lg font-bold text-white ${reached ? '' : 'opacity-40 grayscale'}`}
                    style={{ background: `linear-gradient(135deg, ${light}, ${dark})` }}
                  >
                    {['I', 'II', 'III', 'IV', 'V', 'VI'][index]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-bold ${reached ? '' : 'text-muted'}`}>{t(`levels.${rank.id}.name`)}</p>
                    <p className="truncate font-mono text-xs text-muted">{rank.from} XP</p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted">{t(`levels.${rank.id}.about`)}</p>
                {index === 0 ? (
                  <p className="mt-3 text-xs text-muted">{t('profile.certStart')}</p>
                ) : reached ? (
                  <div className="mt-3 flex gap-2">
                    <button type="button" className={`${primary} flex-1 text-sm`} onClick={() => void certify(index)}>
                      {t('profile.certificateDownload')}
                    </button>
                    <button type="button" className="cursor-pointer rounded border border-white/15 px-3 text-sm text-muted hover:text-neon" onClick={() => setPreview(index)}>
                      {t('certs.view')}
                    </button>
                  </div>
                ) : (
                  <div className="mt-3">
                    <div
                      role="progressbar"
                      aria-label={t(`levels.${rank.id}.name`)}
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-1.5 overflow-hidden rounded bg-white/10"
                    >
                      <div className="h-full" style={{ width: `${percent}%`, background: `linear-gradient(90deg, ${light}, ${dark})` }} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted">🔒 {t('profile.certLeft', { n: rank.from - xp })}</p>
                    <button type="button" className="mt-2 cursor-pointer text-xs text-muted underline hover:text-neon" onClick={() => setPreview(index)}>
                      {t('certs.example')}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {preview !== null && (
          <Lightbox
            index={preview}
            sample={preview > current}
            owner={preview > current ? lockedOwner(ownerOf(user, progress), preview) : ownerOf(user, progress)}
            onClose={() => setPreview(null)}
          />
        )}
      </Card>

      <Card title={t('profile.trackCerts')} status={certificate}>
        <p className="text-sm text-muted">{t('profile.trackCertHint')}</p>
        <p className="font-mono text-sm text-neon">{t('profile.trackCertProgress', { n: systems.filter((s) => trackDone(progress, s.id)).length, total: systems.length })}</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {systems.map((system) => {
            const { done, total } = countOf(progress, system.id);
            const complete = trackDone(progress, system.id);
            const percent = total ? Math.round((done / total) * 100) : 0;
            return (
              <li key={system.id} className={`rounded-lg border p-4 ${complete ? 'border-white/20 bg-bg/60' : 'border-white/10 bg-bg/30'}`}>
                <div className="flex items-center gap-3">
                  <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full text-lg font-bold text-bg ${complete ? '' : 'opacity-40 grayscale'}`} style={{ background: system.color }}>
                    {complete ? '✓' : system.name[0]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-bold ${complete ? '' : 'text-muted'}`}>{system.name}</p>
                    <p className="truncate font-mono text-xs text-muted">{done}/{total}</p>
                  </div>
                </div>
                <div role="progressbar" aria-label={system.name} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-3 h-1.5 overflow-hidden rounded bg-white/10">
                  <div className="h-full" style={{ width: `${percent}%`, background: system.color }} />
                </div>
                {complete ? (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      className={`${primary} flex-1 text-sm`}
                      onClick={async () => {
                        const lang = certLang ?? languages.find((l) => l === i18n.language) ?? 'uz';
                        try {
                          await saveTrackCertificate(i18n.getFixedT(lang), lang, trackOwnerOf(user, progress, system.id), user.username);
                          setCertificate(null);
                        } catch {
                          setCertificate({ ok: false, text: t('auth.errors.server') });
                        }
                      }}
                    >
                      {t('profile.certificateDownload')}
                    </button>
                    <button type="button" className="cursor-pointer rounded border border-white/15 px-3 text-sm text-muted hover:text-neon" onClick={() => setTrackPreview(system.id)}>
                      {t('certs.view')}
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="font-mono text-xs text-muted">🔒 {t('profile.trackCertLeft', { n: total - done })}</p>
                    <button type="button" className="cursor-pointer text-xs text-muted underline hover:text-neon" onClick={() => setTrackPreview(system.id)}>
                      {t('certs.example')}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {trackPreview !== null && (
          <TrackLightbox
            owner={trackDone(progress, trackPreview) ? trackOwnerOf(user, progress, trackPreview) : trackLockedOwner(trackOwnerOf(user, progress, trackPreview))}
            sample={!trackDone(progress, trackPreview)}
            onClose={() => setTrackPreview(null)}
          />
        )}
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

      <button onClick={() => void logout()} className="cursor-pointer rounded border border-red-400/50 px-4 py-2 text-red-300 hover:border-red-400">
        {t('auth.logout')}
      </button>
    </div>
  );
}
