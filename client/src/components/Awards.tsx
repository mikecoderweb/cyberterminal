import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { awardsOf, type Award } from '../awards';
import { ranks } from '../game';
import { systems } from '../systems';

export type AwardUser = { username: string; firstName: string; lastName: string; role: string; done: string[]; hints: Record<string, number>; log?: { key: string; at: string }[] };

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
        .flatMap((u) => awardsOf(u.done, u.hints, u.log ?? []).map((a) => ({ ...a, username: u.username, fullName: [u.firstName, u.lastName].filter(Boolean).join(' ') })))
        // Yangisi tepada, sanasi nomalumlari oxirida
        .sort((a, b) => (b.at ? Date.parse(b.at) : 0) - (a.at ? Date.parse(a.at) : 0)),
    [users],
  );
  const title = (a: Award) =>
    a.kind === 'rank' ? t(`levels.${ranks[a.id as number].id}.name`) : a.kind === 'track' ? systems.find((s) => s.id === a.id)!.name : t(`careers.${a.id}.name`);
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted">{t('awards.note')}</p>
    </section>
  );
}
