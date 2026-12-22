import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

type Row = { username: string; at: string };

/** Bugungi topşiriqni birinçi yeçganlar (faqat oçiq profillar) */
export default function DailyBoard() {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    fetch('/api/daily')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { players: Row[] }) => setRows(data.players))
      .catch(() => undefined);
  }, []);
  if (!rows) return null;
  return (
    <section className="card p-4" aria-labelledby="daily-board">
      <h3 id="daily-board" className="text-sm font-semibold">{t('daily.board')}</h3>
      {rows.length ? (
        <ol className="mt-2 space-y-1 text-sm">
          {rows.map((row, i) => (
            <li key={row.username} className="flex items-center gap-3">
              <span className="w-5 font-mono text-neon">{i + 1}</span>
              <Link to={`/u/${row.username}`} className="min-w-0 flex-1 truncate hover:text-neon">{row.username}</Link>
              <span className="font-mono text-xs text-muted">{new Date(row.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-muted">{t('daily.empty')}</p>
      )}
      <p className="mt-2 text-xs text-muted">{t('daily.public')}</p>
    </section>
  );
}
