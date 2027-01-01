import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { TFunction } from 'i18next';
import { useAccount } from '../account';
import { frozen } from '../awards';
import { certificatePreview, type CertificateText, certificateStory, shareImage } from '../certificate';
import {
  careerCertificateText, careerLockedOwner, careerOwnerOf, careerSampleOwner, certificateGoals, certificateText, linkedInUrl, lockedOwner, ownerOf, sampleOwner,
  saveCareerCertificate, saveCertificate, saveTrackCertificate, trackCertificateText, trackLockedOwner, trackOwnerOf, trackSampleOwner,
  type CertificateItem, type CertificateOwner,
} from '../certificates';
import { careers } from '../content/careers';
import { ranks } from '../game';
import { languages } from '../i18n';
import { systems } from '../systems';
import Icon from './Icon';

const cache = new Map<string, string>();

/** Rasm bir marta chiziladi; til yoki natija o'zgarmaguncha qayta ishlatiladi */
async function image(key: string, make: () => Promise<string>) {
  let url = cache.get(key);
  if (!url) cache.set(key, (url = await make()));
  return url;
}

export function certificateName(t: TFunction, item: Pick<CertificateItem, 'kind' | 'id'>): string {
  if (item.kind === 'rank') return t(`levels.${ranks[item.id as number].id}.name`);
  if (item.kind === 'career') return t(`careers.${item.id}.name`);
  return systems.find((s) => s.id === item.id)!.name;
}

/**
 * Sertifikat egasi, rasmi va yuklab olinishi. Olingan bo'lsa haqiqiy natija,
 * olinmagan bo'lsa "NAMUNA" (mehmonga o'ylab topilgan ism bilan)
 */
function useCertificate() {
  const { user, progress } = useAccount();
  return (item: CertificateItem, fixed: TFunction) => {
    const sample = !user || !item.earned;
    // Olingan sertifikat olingan paytdagi holatda qotadi
    const at = sample ? null : frozen(user!.id, progress, item.kind, item.id);
    if (item.kind === 'rank') {
      const owner = !user ? sampleOwner(fixed, item.id) : sample ? lockedOwner(ownerOf(user, progress), item.id) : { ...ownerOf(user, at!.progress), ...at!.stamp };
      return { owner: owner as CertificateOwner, sample, text: (f: TFunction, lang: string) => certificateText(f, lang, item.id, owner, sample), save: (f: TFunction, lang: string) => saveCertificate(f, lang, item.id, owner, user!.username) };
    }
    if (item.kind === 'track') {
      const owner = !user ? trackSampleOwner(fixed, item.id) : sample ? trackLockedOwner(trackOwnerOf(user, progress, item.id)) : { ...trackOwnerOf(user, at!.progress, item.id), ...at!.stamp };
      return { owner: owner as CertificateOwner, sample, text: (f: TFunction, lang: string) => trackCertificateText(f, lang, owner, sample), save: (f: TFunction, lang: string) => saveTrackCertificate(f, lang, owner, user!.username) };
    }
    const owner = !user ? careerSampleOwner(fixed, item.id) : sample ? careerLockedOwner(careerOwnerOf(user, progress, item.id)) : { ...careerOwnerOf(user, at!.progress, item.id), ...at!.stamp };
    return { owner: owner as CertificateOwner, sample, text: (f: TFunction, lang: string) => careerCertificateText(f, lang, owner, sample), save: (f: TFunction, lang: string) => saveCareerCertificate(f, lang, owner, user!.username) };
  };
}

/** Kattalashtirilgan sertifikat */
export function CertificateViewer({ item, onClose }: { item: CertificateItem; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const { user } = useAccount();
  const certificate = useCertificate();
  const name = certificateName(t, item);
  const { owner, sample, text, save } = certificate(item, i18n.t);
  return (
    <Viewer
      id={`${item.kind}-${item.id}`}
      title={name}
      owner={owner}
      sample={sample}
      note={t('certs.sampleNoteAny', { name })}
      make={text}
      download={user ? save : undefined}
      linkedin={linkedInUrl(`CyberTerminal — ${name}`, owner)}
      onClose={onClose}
    />
  );
}

/** Namuna uchun har turdan bittadan */
const examples = [
  { kind: 'rank' as const, id: 3 },
  { kind: 'track' as const, id: 'linux' as const },
  { kind: 'career' as const, id: 'pentest' as const },
];

/** Bosh sahifa: uch turdagi sertifikatdan bittadan namuna */
export default function CertificateShowcase() {
  const { t, i18n } = useTranslation();
  const { user, progress } = useAccount();
  const certificate = useCertificate();
  const lang = languages.find((l) => l === i18n.language) ?? 'uz';
  const fixed = useMemo(() => i18n.getFixedT(lang), [i18n, lang]);
  const [open, setOpen] = useState<CertificateItem | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  const { earned } = certificateGoals(progress);
  const items: CertificateItem[] = examples.map((example) => ({
    ...example,
    done: 0,
    total: 1,
    earned: earned.some((e) => e.kind === example.kind && e.id === example.id),
  }));
  const counts = { rank: ranks.length - 1, track: systems.length, career: careers.length };
  const signature = JSON.stringify([lang, items.map((item) => certificate(item, fixed).owner), items.map((item) => item.earned)]);

  useEffect(() => {
    let cancelled = false;
    setThumbs({});
    void (async () => {
      for (const item of items) {
        const url = await image(`s|${signature}|${item.kind}`, () => certificatePreview(certificate(item, fixed).text(fixed, lang), 720));
        if (cancelled) return;
        setThumbs((old) => ({ ...old, [item.kind]: url }));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, fixed]);

  return (
    <section className="min-w-0" aria-labelledby="certs-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="certs-title" className="text-xl font-bold">{t('certs.title')}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{t('certs.intro')}</p>
        </div>
        <Link to="/account" className="btn btn-secondary">
          {user ? t('certs.openProfile') : t('certs.signIn')} <Icon name="arrow" className="size-4" />
        </Link>
      </div>

      <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
        {items.map((item) => (
          <li key={item.kind}>
            <button type="button" onClick={() => setOpen(item)} className="card card-hover group flex h-full w-full cursor-pointer flex-col overflow-hidden text-left">
              <span className="relative block aspect-[1600/1131] w-full bg-raised">
                {thumbs[item.kind] ? <img src={thumbs[item.kind]} alt="" width={720} height={509} className="size-full object-cover" /> : <span className="block size-full animate-pulse" aria-hidden />}
              </span>
              <span className="block p-4">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{t(`certs.kinds.${item.kind}.title`)}</span>
                  <span className="shrink-0 text-sm text-muted tabular-nums">{t('certs.count', { n: counts[item.kind] })}</span>
                </span>
                <span className="mt-1 block text-sm text-muted">{t(`certs.kinds.${item.kind}.about`)}</span>
                <span className="mt-3 block text-sm font-semibold text-neon group-hover:underline">{t('certs.zoom')}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open && <CertificateViewer item={open} onClose={() => setOpen(null)} />}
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
      <div onClick={(event) => event.stopPropagation()} className="max-h-full w-full max-w-5xl space-y-3 overflow-y-auto card p-4">
        {/* Past ekranlarda ham butun sertifikat va tugmalar sig'adi */}
        <div className="relative mx-auto aspect-[1600/1131] w-full max-w-[calc((100dvh-11rem)*1.4147)] overflow-hidden rounded-lg bg-white/5">
          {url ? <img src={url} alt={title} className="size-full object-contain" /> : <p className="grid size-full place-items-center text-muted">{failed ? t('auth.errors.server') : '…'}</p>}
        </div>
        {sample && note && <p className="text-sm text-muted">{note}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          {user && !sample && download && (
            <button type="button" className="btn btn-primary" onClick={() => void download(fixed, lang)}>
              {t('profile.certificateDownload')}
            </button>
          )}
          {user && !sample && (
            <button type="button" className="btn btn-secondary" onClick={() => void certificateStory(make(fixed, lang), t('certs.storyHeadline')).then((blob) => shareImage(blob, `cyberterminal-story-${id}.png`)).catch(() => setFailed(true))}>
              {t('certs.story')}
            </button>
          )}
          {user && !sample && linkedin && (
            <a href={linkedin} target="_blank" rel="noopener noreferrer" className="rounded border border-cyan px-4 py-2 font-bold text-cyan hover:bg-cyan hover:text-bg">
              {t('certs.linkedin')}
            </a>
          )}
          {!user && (
            <Link to="/account" onClick={onClose} className="btn btn-primary">{t('certs.signIn')}</Link>
          )}
          <button type="button" autoFocus onClick={onClose} className="cursor-pointer rounded border border-line px-4 py-2 text-muted hover:text-neon">
            {t('certs.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
