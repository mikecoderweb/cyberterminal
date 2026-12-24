import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { frozen } from '../awards';
import { certificateGoals, careerOwnerOf, ownerOf, saveCareerCertificate, saveCertificate, saveTrackCertificate, trackOwnerOf, type CertificateItem } from '../certificates';
import { languages } from '../i18n';
import { CertificateViewer, certificateName } from './CertificateShowcase';
import Icon from './Icon';

/** Profil: olingan sertifikatlar va eng yaqin maqsadlar. Qulflanganlarning hammasi chiqarilmaydi */
export default function MyCertificates() {
  const { t, i18n } = useTranslation();
  const { user, progress } = useAccount();
  const [open, setOpen] = useState<CertificateItem | null>(null);
  const [failed, setFailed] = useState(false);
  // Sertifikat tili sayt tilidan mustaqil: boshida joriy til tanlangan bo'ladi
  const [chosen, setChosen] = useState<(typeof languages)[number] | null>(null);
  if (!user) return null;
  const { earned, next } = certificateGoals(progress);
  const lang = chosen ?? languages.find((l) => l === i18n.language) ?? 'uz';

  const download = async (item: CertificateItem) => {
    const fixed = i18n.getFixedT(lang);
    try {
      const at = frozen(user.id, progress, item.kind, item.id);
      if (item.kind === 'rank') await saveCertificate(fixed, lang, item.id, { ...ownerOf(user, at.progress), ...at.stamp }, user.username);
      else if (item.kind === 'track') await saveTrackCertificate(fixed, lang, { ...trackOwnerOf(user, at.progress, item.id), ...at.stamp }, user.username);
      else await saveCareerCertificate(fixed, lang, { ...careerOwnerOf(user, at.progress, item.id), ...at.stamp }, user.username);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  /** Maqsad bosilganda shu sertifikatga olib boradigan joy */
  const route = (item: CertificateItem) => (item.kind === 'track' ? `/${item.id}` : item.kind === 'career' ? `/careers?path=${item.id}` : '/');

  return (
    <section className="card space-y-5 p-4 sm:p-6" aria-labelledby="my-certs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="my-certs" className="text-lg font-bold">{t('profile.certificates')}</h2>
        {earned.length > 0 && (
          <div role="group" aria-label={t('profile.certLanguage')} className="flex items-center gap-1">
            {languages.map((l) => (
              <button key={l} type="button" onClick={() => setChosen(l)} aria-pressed={lang === l} className="cursor-pointer rounded-md border border-line px-2.5 py-1 text-xs font-semibold text-muted uppercase aria-pressed:border-neon aria-pressed:bg-neon aria-pressed:text-bg">
                {l}
              </button>
            ))}
          </div>
        )}
      </div>

      {earned.length ? (
        <ul className="space-y-2">
          {earned.map((item) => (
            <li key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-neon/15 text-neon"><Icon name="check" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{certificateName(t, item)}</span>
                <span className="block text-xs text-muted">{t(`certs.kinds.${item.kind}.title`)}</span>
              </span>
              <button type="button" className="btn btn-secondary !py-1.5" onClick={() => setOpen(item)}>{t('certs.view')}</button>
              <button type="button" className="btn btn-primary !py-1.5" onClick={() => void download(item)}>{t('profile.certificateDownload')}</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">{t('certs.empty')}</p>
      )}
      {failed && <p role="alert" className="text-sm text-red-400">{t('auth.errors.server')}</p>}

      {next.length > 0 && (
        <div>
          <h3 className="label-code">{t('certs.next')}</h3>
          <ul className="mt-2 space-y-2">
            {next.map((item) => {
              const percent = Math.round((item.done / item.total) * 100);
              const name = certificateName(t, item);
              return (
                <li key={item.kind} className="rounded-lg border border-line p-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <Link to={route(item)} className="min-w-0 truncate font-semibold hover:text-neon">{name}</Link>
                    <span className="shrink-0 text-xs text-muted">{t(`certs.kinds.${item.kind}.title`)}</span>
                  </div>
                  <div role="progressbar" aria-label={name} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
                    <div className="h-full rounded-full bg-neon" style={{ width: `${percent}%` }} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted tabular-nums">{t(item.kind === 'rank' ? 'certs.leftXp' : 'certs.leftTasks', { n: item.total - item.done })}</span>
                    <button type="button" className="cursor-pointer font-semibold text-neon hover:underline" onClick={() => setOpen(item)}>{t('certs.example')}</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {open && <CertificateViewer item={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
