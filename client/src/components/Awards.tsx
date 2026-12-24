import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Profile } from '../account';
import { awardsOf, frozen, type Award } from '../awards';
import { certificatePreview, downloadPdf, makeCertificate } from '../certificate';
import { careerCertificateText, careerOwnerOf, certificateText, ownerOf, trackCertificateText, trackOwnerOf } from '../certificates';
import type { CareerId } from '../content/careers';
import type { OS } from '../terminal/shell';
import { ranks } from '../game';
import { systems } from '../systems';

export type AwardUser = { id: string; username: string; firstName: string; lastName: string; role: string; publicProfile: boolean; done: string[]; hints: Record<string, number>; log?: { key: string; at: string }[] };

const kinds = ['rank', 'track', 'career'] as const;
const field = 'field px-3 py-2 font-mono text-sm';

/** Kim, qaysi sertifikatni, qaçon olgan. Adminlar kirmaydi */
export default function Awards({ users }: { users: AwardUser[] }) {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<'all' | Award['kind']>('all');

  const rows = useMemo(
    () =>
      users
        .filter((u) => u.role !== 'admin')
        .flatMap((u) => awardsOf(u.done, u.hints, u.log ?? []).map((a) => ({ ...a, user: u, username: u.username, fullName: [u.firstName, u.lastName].filter(Boolean).join(' ') })))
        // Yangisi tepada, sanasi nomalumlari oxirida
        .sort((a, b) => (b.at ? Date.parse(b.at) : 0) - (a.at ? Date.parse(a.at) : 0)),
    [users],
  );
  const title = (a: Award) =>
    a.kind === 'rank' ? t(`levels.${ranks[a.id as number].id}.name`) : a.kind === 'track' ? systems.find((s) => s.id === a.id)!.name : t(`careers.${a.id}.name`);
  const [preview, setPreview] = useState<{ src: string; title: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (preview) dialog.current?.showModal();
  }, [preview]);

  /** Foydalanuvçining özi oladigan sertifikat, lekin sanasi — talab bajarilgan kun */
  const textOf = (a: Award, user: AwardUser) => {
    const lang = i18n.language;
    const profile = user as unknown as Profile;
    const at = frozen(user.id, { done: user.done, hints: user.hints, log: user.log }, a.kind, a.id);
    // Öquvçining özi yuklaganidek: sana, raqam va sonlar bir xil
    if (a.kind === 'rank') return certificateText(t, lang, a.id as number, { ...ownerOf(profile, at.progress), ...at.stamp });
    if (a.kind === 'track') return trackCertificateText(t, lang, { ...trackOwnerOf(profile, at.progress, a.id as OS), ...at.stamp });
    return careerCertificateText(t, lang, { ...careerOwnerOf(profile, at.progress, a.id as CareerId), ...at.stamp });
  };
  const run = async (job: () => Promise<void>) => {
    setFailed(false);
    try {
      await job();
    } catch {
      setFailed(true);
    }
  };
  const view = (row: (typeof rows)[number]) => run(async () => setPreview({ src: await certificatePreview(textOf(row, row.user)), title: `${row.username} · ${title(row)}` }));
  const save = (row: (typeof rows)[number]) =>
    run(async () => downloadPdf(await makeCertificate(textOf(row, row.user)), `cyberterminal-${row.username}-${row.kind}-${row.kind === 'rank' ? ranks[row.id as number].id : row.id}.pdf`));

  const query = search.trim().toLowerCase();
  const shown = rows.filter((r) => (kind === 'all' || r.kind === kind) && `${r.username} ${r.fullName} ${title(r)}`.toLowerCase().includes(query));

  return (
    <section className="mt-6 space-y-3">
      <div className="flex flex-wrap gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('awards.search')} aria-label={t('awards.search')} className={`${field} min-w-0 flex-1`} />
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label={t('awards.kind')} className={field}>
          <option value="all">{t('awards.all')}</option>
          {kinds.map((k) => <option key={k} value={k}>{t(`awards.kinds.${k}`)}</option>)}
        </select>
      </div>
      <p className="text-sm text-muted">{t('awards.total', { n: shown.length, people: new Set(shown.map((r) => r.username)).size })}</p>
      {shown.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                {(['user', 'certificate', 'date'] as const).map((key) => <th key={key} className="px-3 py-2 font-normal">{t(`awards.${key}`)}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={`${row.username}-${row.kind}-${row.id}`} className="border-b border-line last:border-0">
                  <td className="px-3 py-2">
                    <span className="font-mono font-bold">{row.username}</span>
                    {row.fullName && <span className="block text-xs text-muted">{row.fullName}</span>}
                  </td>
                  <td className="px-3 py-2">
                    {title(row)}
                    <span className="block text-xs text-muted">{t(`awards.kinds.${row.kind}`)}</span>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                    {row.at ? new Date(row.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : <span className="text-muted">{t('awards.unknown')}</span>}
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <button type="button" onClick={() => void view(row)} className="btn btn-secondary !px-3 !py-1.5 !text-xs">{t('awards.view')}</button>
                    <button type="button" onClick={() => void save(row)} className="btn btn-secondary ml-2 !px-3 !py-1.5 !text-xs">PDF</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted">{t('awards.note')}</p>
      {failed && <p role="alert" className="text-sm text-red-400">{t('auth.errors.server')}</p>}
      {preview && (
        <dialog ref={dialog} onClose={() => setPreview(null)} className="m-auto w-[min(94vw,900px)] rounded-lg border border-line bg-panel p-3 text-ink backdrop:bg-black/70">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="min-w-0 truncate font-bold">{preview.title}</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={t('certs.close')} className="cursor-pointer px-2 text-muted hover:text-neon">✕</button>
          </div>
          <img src={preview.src} alt={preview.title} className="w-full" />
        </dialog>
      )}
    </section>
  );
}
