import { motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Analytics as Data } from '../../../server/src/analytics';
import type { Text } from '../content/recruit';
import { keyOf, sectionsOf } from '../game';
import { systems } from '../systems';
import type { OS } from '../terminal/shell';

// Bitta qatorli grafiklar: bitta rang, to'q fonga tekshirilgan
const BAR = '#3987e5';
const card = 'card p-5';

function Columns({ title, data, note }: { title: string; data: { day: string; count: number }[]; note?: string }) {
  const { t } = useTranslation();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  // Brauzerda o'zbekcha oy nomlari yo'q ("M11" chiqadi), shuning uchun kun.oy
  const label = (day: string) => day.slice(5).split('-').reverse().join('.');
  const shown = active === null ? null : data[active];

  return (
    <section className={card}>
      <h3 className="font-bold">{title}</h3>
      <p aria-live="polite" className="mt-1 font-mono text-sm text-muted">
        {shown ? `${label(shown.day)}: ${shown.count}` : `${t('analytics.total')}: ${total}`}
      </p>
      <p className="mt-3 text-xs text-muted">{max}</p>
      <div className="flex h-32 items-end gap-0.5 border-t border-b border-line" onMouseLeave={() => setActive(null)}>
        {data.map((d, i) => (
          <button
            key={d.day}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            aria-label={`${label(d.day)}: ${d.count}`}
            className="flex h-full min-w-0 flex-1 cursor-default items-end hover:bg-white/5"
          >
            <span className="w-full rounded-t" style={{ height: `${(d.count / max) * 100}%`, background: BAR, opacity: active === null || active === i ? 1 : 0.5 }} />
          </button>
        ))}
      </div>
      <p className="mt-1 flex justify-between text-xs text-muted">
        <span>{label(data[0].day)}</span>
        <span>{label(data[data.length - 1].day)}</span>
      </p>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </section>
  );
}

function Bars({ title, rows, max, note }: { title: ReactNode; rows: { label: string; value: number }[]; max?: number; note?: string }) {
  const { t } = useTranslation();
  const top = Math.max(1, max ?? 0, ...rows.map((r) => r.value));
  return (
    <section className={card}>
      <h3 className="font-bold">{title}</h3>
      {rows.length === 0 && <p className="mt-3 text-sm text-muted">{t('analytics.empty')}</p>}
      <ul className="mt-3 space-y-2">
        {rows.map((row) => (
          <li key={row.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_3rem] items-center gap-3 text-sm" title={`${row.label}: ${row.value}`}>
            <span className="truncate">{row.label}</span>
            <span className="h-3">
              <motion.span initial={{ width: 0 }} animate={{ width: `${(row.value / top) * 100}%` }} className="block h-full rounded-r" style={{ background: BAR }} />
            </span>
            <span className="text-right font-mono">{row.value}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-3 text-xs text-muted">{note}</p>}
    </section>
  );
}

type Split = { key: string; visit: number; command: number; task: number };
type Funnel = { days: { day: string; visit: number; command: number; task: number; signup: number }[]; devices?: Split[]; sources?: Split[] };

function SplitTable({ title, rows }: { title: string; rows: Split[] }) {
  const { t } = useTranslation();
  const shown = rows.filter((r) => r.visit + r.command + r.task > 0);
  return (
    <section className={card}>
      <h3 className="font-bold">{title}</h3>
      {shown.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{t('analytics.empty')}</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th />
              {(['visit', 'command', 'task'] as const).map((step) => (
                <th key={step} className="pb-2 pl-3 text-right font-normal">{t(`analytics.visitorSteps.${step}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.key} className="border-t border-line">
                <th className="py-2 text-left font-normal">{t(`analytics.splitKeys.${row.key}`)}</th>
                <td className="pl-3 text-right font-mono">{row.visit}</td>
                <td className="pl-3 text-right font-mono">{row.command}</td>
                <td className="pl-3 text-right font-mono">{row.task}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function Analytics() {
  const { t, i18n } = useTranslation();
  const [track, setTrack] = useState<OS>('linux');
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [visitors, setVisitors] = useState<Funnel | null>(null);

  useEffect(() => {
    fetch('/api/admin/analytics')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((body: Data) => setData(body))
      .catch(() => setFailed(true));
    // Mehmonlar voronkasi alohida: yuklanmasa qolgan analitika baribir ko'rinadi
    fetch('/api/admin/funnel')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((body: Funnel) => setVisitors(body))
      .catch(() => undefined);
  }, []);

  if (failed) return <p role="alert" className="mt-6 text-red-400">{t('auth.errors.server')}</p>;
  if (!data) return <p className="mt-6 font-mono text-muted">…</p>;

  const names = new Map(
    systems.flatMap((os) =>
      sectionsOf(os.id).flatMap((s) =>
        s.entries.map((e) => [keyOf(os.id, e.id), `${os.name} · ${'command' in e ? e.command : e.title[i18n.language as keyof Text]}`] as const),
      ),
    ),
  );
  const ranked = (counts: Record<string, number>) =>
    Object.entries(counts)
      .filter(([key]) => names.has(key))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([key, value]) => ({ label: names.get(key)!, value }));
  const { totals, funnel } = data;
  const systemRows = systems.map((os) => ({ label: os.name, value: data.systems[os.id] ?? 0 })).sort((a, b) => b.value - a.value);
  const startedSystems = systemRows.filter((r) => r.value > 0);
  const zeroSystems = systemRows.length - startedSystems.length;

  // Tanlangan yo'nalishning birinchi 25 vazifasi tartib bilan: odamlar qaysi qadamda kamayishi ko'rinadi
  const ladder = sectionsOf(track)
    .flatMap((s) => s.entries)
    .slice(0, 25)
    .map((e, i) => ({ label: `${i + 1}. ${'command' in e ? e.command : e.title[i18n.language as keyof Text]}`, value: data.tasks[keyOf(track, e.id)] ?? 0 }));

  return (
    <div className="mt-6 space-y-5">
      <p className="text-xs text-muted">{t('analytics.scope')}</p>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {(['users', 'activeDay', 'activeWeek', 'completed', 'averageXp'] as const).map((key) => (
          <div key={key} className={card}>
            <dt className="text-xs text-muted uppercase">{t(`analytics.${key}`)}</dt>
            <dd className="mt-1 text-3xl font-bold">{totals[key]}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-2">
        <Columns title={t('analytics.signups')} data={data.signups} />
        <Columns title={t('analytics.completions')} data={data.completions} note={t('analytics.fromNow')} />
        {visitors && (
          <Bars
            title={t('analytics.visitorFunnel')}
            note={t('analytics.visitorNote')}
            rows={(['visit', 'command', 'task', 'signup'] as const).map((key) => ({ label: t(`analytics.visitorSteps.${key}`), value: visitors.days.reduce((sum, d) => sum + d[key], 0) }))}
          />
        )}
        {visitors?.devices && <SplitTable title={t('analytics.byDevice')} rows={visitors.devices} />}
        {visitors?.sources && <SplitTable title={t('analytics.bySource')} rows={visitors.sources} />}
        <Bars
          title={t('analytics.funnel')}
          max={funnel.registered}
          rows={(['registered', 'first', 'ten', 'challenge'] as const).map((key) => ({ label: t(`analytics.steps.${key}`), value: funnel[key] }))}
        />
        <Bars
          title={
            <span className="flex flex-wrap items-center justify-between gap-2">
              {t('analytics.ladder')}
              <select value={track} onChange={(e) => setTrack(e.target.value as OS)} className="field px-2 py-1 text-sm font-normal">
                {systems.map((os) => (
                  <option key={os.id} value={os.id}>{os.name}</option>
                ))}
              </select>
            </span>
          }
          max={totals.users}
          rows={ladder}
          note={t('analytics.ladderNote')}
        />
        <Bars
          title={t('analytics.systems')}
          max={totals.users}
          rows={startedSystems}
          note={zeroSystems > 0 ? t('analytics.systemsZero', { n: zeroSystems }) : undefined}
        />
        <Bars title={t('analytics.ranks')} max={totals.users} rows={Object.entries(data.ranks).map(([id, value]) => ({ label: t(`levels.${id}.name`), value }))} />
        <Bars title={t('analytics.popular')} rows={ranked(data.tasks)} />
        <Bars title={t('analytics.hints')} rows={ranked(data.hints)} note={t('analytics.hintsNote')} />
      </div>
    </div>
  );
}
