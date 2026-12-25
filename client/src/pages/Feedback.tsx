import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import PageHeader from '../components/PageHeader';

type Item = { id: string; userId: string; username: string; text: string; createdAt: string };
const MAX = 500;

export default function Feedback() {
  const { t, i18n } = useTranslation();
  const { user, role } = useAccount();
  const [items, setItems] = useState<Item[] | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/feedback')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { items: Item[] }) => setItems(data.items))
      .catch(() => setError('server'));
  }, []);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
      if (!res.ok) return setError(res.status === 429 ? 'limit' : res.status === 400 ? 'invalid' : 'server');
      const saved: Item = await res.json();
      setItems((list) => [saved, ...(list ?? [])]);
      setText('');
    } catch {
      setError('server');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/feedback/${id}`, { method: 'DELETE' }).catch(() => null);
    if (!res?.ok) return setError('server');
    setItems((list) => list?.filter((i) => i.id !== id) ?? null);
  };

  return (
    <div className="max-w-2xl">
      <PageHeader icon="note" title={t('feedback.title')}>{t('feedback.intro')}</PageHeader>

      {user ? (
        <form onSubmit={send} className="space-y-2">
          <label htmlFor="feedback-text" className="text-sm font-semibold">{t('feedback.label')}</label>
          <textarea id="feedback-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX} rows={4} required className="field w-full p-3 text-sm" />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted tabular-nums">{text.length}/{MAX}</span>
            <button type="submit" disabled={busy || text.trim().length < 3} className="btn btn-primary disabled:opacity-50">{t('feedback.send')}</button>
          </div>
        </form>
      ) : (
        <p className="text-muted">
          {t('feedback.login')} <Link to="/account" className="font-bold text-neon underline">{t('auth.login')}</Link>
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-400">{t(`feedback.${error}`)}</p>}

      {items && !items.length && <p className="mt-8 text-muted">{t('feedback.empty')}</p>}
      <ul className="mt-8 divide-y divide-line">
        {items?.map((item) => (
          <li key={item.id} className="py-4">
            <div className="flex items-baseline gap-3 text-sm">
              <b className="min-w-0 truncate">{item.username}</b>
              <span className="text-muted">{new Date(item.createdAt).toLocaleDateString(i18n.language)}</span>
              {(role === 'admin' || user?.id === item.userId) && (
                <button type="button" onClick={() => void remove(item.id)} className="ml-auto cursor-pointer text-muted underline hover:text-red-400">{t('feedback.delete')}</button>
              )}
            </div>
            <p className="mt-1 break-words whitespace-pre-line">{item.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
