import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { RANK_COLORS, certificatePreview } from '../certificate';
import { certificateText, linkedInUrl, lockedOwner, ownerOf, sampleOwner, saveCertificate, saveTrackCertificate, trackCertificateText, trackDone, trackLockedOwner, trackOwnerOf, trackSampleOwner, type CertificateOwner, type TrackOwner } from '../certificates';
import type { CertificateText } from '../certificate';
import type { TFunction } from 'i18next';
import { countOf, rankOf, ranks, xpOf } from '../game';
import { languages } from '../i18n';
import { systems } from '../systems';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const cache = new Map<string, string>();

/** Rasm bir marta chiziladi; til yoki natija o'zgarmaguncha qayta ishlatiladi */
async function image(key: string, make: () => Promise<string>) {
  let url = cache.get(key);
  if (!url) cache.set(key, (url = await make()));
  return url;
}

/**
 * Hamma darajalar uchun sertifikat namunalari. Kirgan foydalanuvchiga o'z ismi va holati bilan
 * (olinganlari haqiqiy, qolganlari "NAMUNA"), mehmonga o'ylab topilgan ism bilan ko'rsatiladi.
 */
export default function CertificateShowcase() {
  const { t, i18n } = useTranslation();
  const { user, progress } = useAccount();
  const lang = languages.find((l) => l === i18n.language) ?? 'uz';
  const fixed = useMemo(() => i18n.getFixedT(lang), [i18n, lang]);
  const xp = xpOf(progress);
  const current = rankOf(xp).index;
  const total = ranks.length - 1;

  const real = useMemo(() => (user ? ownerOf(user, progress) : null), [user, progress]);
  /** Daraja uchun egasi: olingan bo'lsa haqiqiy, olinmagan bo'lsa shu daraja talabiga mos namuna */
  const ownerFor = (index: number): { owner: CertificateOwner; sample: boolean } => {
    if (real && index <= current) return { owner: real, sample: false };
    if (real) return { owner: lockedOwner(real, index), sample: true };
    return { owner: sampleOwner(fixed, index), sample: true };
  };
  const signature = JSON.stringify([lang, real, current, Boolean(user)]);

  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [open, setOpen] = useState<number | null>(null);
  const [trackOpen, setTrackOpen] = useState<TrackOwner | null>(null);
  const [trackThumbs, setTrackThumbs] = useState<Record<string, string>>({});
  const trackOwner = (os: (typeof systems)[number]['id']): { owner: TrackOwner; sample: boolean } => {
    if (user && trackDone(progress, os)) return { owner: trackOwnerOf(user, progress, os), sample: false };
    if (user) return { owner: trackLockedOwner(trackOwnerOf(user, progress, os)), sample: true };
    return { owner: trackSampleOwner(fixed, os), sample: true };
  };
  const trackSignature = JSON.stringify([lang, Boolean(user), user && systems.map((s) => trackDone(progress, s.id))]);

  useEffect(() => {
    let cancelled = false;
    setTrackThumbs({});
    void (async () => {
      for (const system of systems) {
        const { owner, sample } = trackOwner(system.id);
        const url = await image(`t|${trackSignature}|${system.id}|${JSON.stringify(owner)}`, () => certificatePreview(trackCertificateText(fixed, lang, owner, sample), 480));
        if (cancelled) return;
        setTrackThumbs((old) => ({ ...old, [system.id]: url }));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackSignature, fixed]);

  useEffect(() => {
    let cancelled = false;
    setThumbs({});
    void (async () => {
      for (let index = 1; index < ranks.length; index++) {
        const { owner, sample } = ownerFor(index);
        const url = await image(`s|${signature}|${index}`, () => certificatePreview(certificateText(fixed, lang, index, owner, sample), 640));
        if (cancelled) return;
        setThumbs((old) => ({ ...old, [index]: url }));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, fixed]);

  return (
    <section className="mt-12 space-y-5" aria-labelledby="certs-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="certs-title" className="font-mono text-cyan">$ {t('certs.title')}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">{user ? t('certs.subtitleUser') : t('certs.subtitleGuest')}</p>
        </div>
        {user ? (
          <div className="flex items-center gap-4">
            <p className="font-mono text-sm text-neon">{t('profile.certProgress', { n: current, total })}</p>
            <Link to="/account" className="rounded border border-neon px-3 py-1.5 text-sm text-neon hover:bg-neon hover:text-bg">{t('certs.openProfile')}</Link>
          </div>
        ) : (
          <Link to="/account" className="rounded bg-neon px-4 py-2 font-bold text-bg">{t('certs.signIn')}</Link>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {ranks.slice(1).map((rank, offset) => {
          const index = offset + 1;
          const earned = !!user && index <= current;
          const [light, dark] = RANK_COLORS[index];
          const missing = rank.from - xp;
          return (
            <motion.li key={rank.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: offset * 0.06 }}>
              <button
                type="button"
                onClick={() => setOpen(index)}
                aria-label={`${t(`levels.${rank.id}.name`)}: ${t('certs.example')}`}
                className="group block w-full cursor-pointer overflow-hidden rounded-xl border bg-panel text-left transition hover:-translate-y-1 focus-visible:-translate-y-1"
                style={{ borderColor: earned ? light : 'rgba(255,255,255,0.1)' }}
              >
                <div className="relative aspect-[1600/1131] bg-white/5">
                  {thumbs[index] ? (
                    <img src={thumbs[index]} alt="" width={640} height={452} className={`size-full object-cover transition ${earned ? '' : 'opacity-80'}`} />
                  ) : (
                    <div className="size-full animate-pulse" aria-hidden />
                  )}
                </div>
                <div className="flex items-center gap-2 p-3">
                  <span
                    aria-hidden
                    className="grid size-7 shrink-0 place-items-center rounded-full font-serif text-xs font-bold text-white"
                    style={{ background: `linear-gradient(135deg, ${light}, ${dark})` }}
                  >
                    {ROMAN[index]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{t(`levels.${rank.id}.name`)}</span>
                    <span className="block font-mono text-xs text-muted">{rank.from} XP</span>
                  </span>
                </div>
                <p
                  className="border-t border-white/10 px-3 py-1.5 font-mono text-[11px] font-bold"
                  style={{ color: earned ? light : '#8b98ad' }}
                >
                  {earned ? `✓ ${t('certs.earned')}` : user ? `🔒 ${t('certs.locked', { n: missing })}` : t('certs.example')}
                </p>
              </button>
            </motion.li>
          );
        })}
      </ul>

      <div className="pt-4">
        <h3 className="font-mono text-cyan">$ {t('certs.trackTitle')}</h3>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t('certs.trackSubtitle')}</p>
      </div>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {systems.map((system, offset) => {
          const earned = !!user && trackDone(progress, system.id);
          const { done, total } = countOf(progress, system.id);
          return (
            <motion.li key={system.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (offset % 4) * 0.05 }}>
              <button
                type="button"
                onClick={() => setTrackOpen(trackOwner(system.id).owner)}
                aria-label={`${system.name}: ${t('certs.example')}`}
                className="block w-full cursor-pointer overflow-hidden rounded-xl border bg-panel text-left transition hover:-translate-y-1 focus-visible:-translate-y-1"
                style={{ borderColor: earned ? system.color : 'rgba(255,255,255,0.1)' }}
              >
                <div className="relative aspect-[1600/1131] bg-white/5">
                  {trackThumbs[system.id] ? <img src={trackThumbs[system.id]} alt="" className={`size-full object-cover ${earned ? '' : 'opacity-80'}`} /> : <div className="size-full animate-pulse" aria-hidden />}
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <span className="truncate text-sm font-bold">{system.name}</span>
                  <span className="shrink-0 font-mono text-[11px] font-bold" style={{ color: earned ? system.color : '#8b98ad' }}>
                    {earned ? `✓ ${t('certs.earned')}` : user ? `🔒 ${t('certs.trackLocked', { n: total - done })}` : t('certs.example')}
                  </span>
                </div>
              </button>
            </motion.li>
          );
        })}
      </ul>
      {trackOpen && <TrackLightbox owner={trackOpen} sample={!(user && trackDone(progress, trackOpen.os))} onClose={() => setTrackOpen(null)} />}

      {open !== null && <Lightbox index={open} onClose={() => setOpen(null)} sample={ownerFor(open).sample} owner={ownerFor(open).owner} />}
    </section>
  );
}

type ViewerProps = {
  id: string;
  title: string;
  /** Matn tilga qarab quriladi */
  make: (fixed: TFunction, lang: string) => CertificateText;
  owner: CertificateOwner;
  sample: boolean;
  note?: string;
  /** Faqat haqiqiy sertifikatda: yuklab olish va LinkedIn */
  download?: (fixed: TFunction, lang: string) => Promise<void>;
  linkedin?: string;
  onClose: () => void;
};

/** Kattalashtirilgan ko'rinish: Esc yoki tashqariga bosilsa yopiladi */
function Viewer({ id, title, make, owner, sample, note, download, linkedin, onClose }: ViewerProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAccount();
  const lang = languages.find((l) => l === i18n.language) ?? 'uz';
  const fixed = useMemo(() => i18n.getFixedT(lang), [i18n, lang]);
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const ownerKey = JSON.stringify(owner);

  useEffect(() => {
    let cancelled = false;
    setUrl('');
    image(`l|${lang}|${id}|${sample}|${ownerKey}`, () => certificatePreview(make(fixed, lang), 1400))
      .then((value) => !cancelled && setUrl(value))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixed, lang, id, sample, ownerKey]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={title} onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div onClick={(event) => event.stopPropagation()} className="max-h-full w-full max-w-5xl space-y-3 overflow-y-auto rounded-xl border border-white/10 bg-panel p-4">
        <div className="relative aspect-[1600/1131] w-full overflow-hidden rounded-lg bg-white/5">
          {url ? <img src={url} alt={title} className="size-full object-contain" /> : <p className="grid size-full place-items-center text-muted">{failed ? t('auth.errors.server') : '…'}</p>}
        </div>
        {sample && note && <p className="text-sm text-muted">{note}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          {user && !sample && download && (
            <button type="button" className="cursor-pointer rounded bg-neon px-4 py-2 font-bold text-bg" onClick={() => void download(fixed, lang)}>
              {t('profile.certificateDownload')}
            </button>
          )}
          {user && !sample && linkedin && (
            <a href={linkedin} target="_blank" rel="noopener noreferrer" className="rounded border border-cyan px-4 py-2 font-bold text-cyan hover:bg-cyan hover:text-bg">
              {t('certs.linkedin')}
            </a>
          )}
          {!user && (
            <Link to="/account" onClick={onClose} className="rounded bg-neon px-4 py-2 font-bold text-bg">{t('certs.signIn')}</Link>
          )}
          <button type="button" autoFocus onClick={onClose} className="cursor-pointer rounded border border-white/15 px-4 py-2 text-muted hover:text-neon">
            {t('certs.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Daraja sertifikati */
export function Lightbox({ index, owner, sample, onClose }: { index: number; owner: CertificateOwner; sample: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { user } = useAccount();
  const rank = ranks[index];
  const name = t(`levels.${rank.id}.name`);
  return (
    <Viewer
      id={`rank${index}`}
      title={name}
      owner={owner}
      sample={sample}
      note={t('certs.sampleNote', { rank: name })}
      make={(fixed, lang) => certificateText(fixed, lang, index, owner, sample)}
      download={user ? (fixed, lang) => saveCertificate(fixed, lang, index, owner, user.username) : undefined}
      linkedin={linkedInUrl(`CyberTerminal — ${name}`, owner)}
      onClose={onClose}
    />
  );
}

/** Yo'nalish sertifikati */
export function TrackLightbox({ owner, sample, onClose }: { owner: TrackOwner; sample: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { user } = useAccount();
  const name = systems.find((s) => s.id === owner.os)!.name;
  return (
    <Viewer
      id={`track${owner.os}`}
      title={name}
      owner={owner}
      sample={sample}
      note={t('certs.trackSampleNote', { track: name })}
      make={(fixed, lang) => trackCertificateText(fixed, lang, owner, sample)}
      download={user ? (fixed, lang) => saveTrackCertificate(fixed, lang, owner, user.username) : undefined}
      linkedin={linkedInUrl(`CyberTerminal — ${name}`, owner)}
      onClose={onClose}
    />
  );
}
