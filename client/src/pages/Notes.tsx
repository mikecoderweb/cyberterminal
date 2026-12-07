import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import NoteEditor from '../components/NoteEditor';
import { emptyDraft, getNote, listNotes, removeNote, type Draft, type Note, type NoteSummary } from '../notes';
import { systems } from '../systems';

export default function Notes() {
  const { t, i18n } = useTranslation();
  const { username } = useAccount();
  const [notes, setNotes] = useState<NoteSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState('');
  const [active, setActive] = useState<{ key: string; draft: Draft } | null>(null);
  const [confirm, setConfirm] = useState(false);

  const refresh = useCallback(() => {
    listNotes().then((list) => (setNotes(list), setFailed(false))).catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    if (username) refresh();
  }, [username, refresh]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (notes ?? []).filter((n) => (!track || n.track === track) && (!q || `${n.title} ${n.body} ${n.lesson}`.toLowerCase().includes(q)));
  }, [notes, query, track]);

  const open = async (id: string) => {
    setConfirm(false);
    try {
      const full: Note = await getNote(id);
      setActive({ key: id, draft: { id: full.id, title: full.title, body: full.body, track: full.track, lesson: full.lesson, images: full.images } });
    } catch {
      setFailed(true);
    }
  };
  const create = () => {
    setConfirm(false);
    setActive({ key: `new-${Date.now()}`, draft: emptyDraft() });
  };
  const remove = async () => {
    if (!active?.draft.id) return setActive(null);
    await removeNote(active.draft.id).catch(() => {});
    setActive(null);
    setConfirm(false);
    refresh();
  };
  const day = (iso: string) => new Date(iso).toLocaleDateString(i18n.language, { day: '2-digit', month: '2-digit' });

  if (!username) {
    return (
      <div className="mx-auto max-w-xl">
        <h1 className="font-mono text-2xl text-neon">✎ {t('notes.title')}</h1>
        <p className="mt-4 text-muted">{t('notes.loginHint')} <Link to="/account?mode=register" className="font-bold text-neon underline">{t('auth.register')}</Link></p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-mono text-2xl text-neon">✎ {t('notes.title')}</h1>
        <button type="button" onClick={create} className="cursor-pointer rounded bg-neon px-4 py-2 font-bold text-bg">＋ {t('notes.new')}</button>
      </div>
      <p className="mt-1 text-sm text-muted">{t('notes.intro')}</p>
      {failed && <p role="alert" className="mt-3 text-red-400">{t('auth.errors.server')}</p>}

      <div className="mt-5 grid gap-5 md:grid-cols-[18rem_minmax(0,1fr)]">
        <div>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('notes.search')} aria-label={t('notes.search')} className="w-full rounded border border-white/15 bg-bg px-3 py-2 text-sm focus:border-neon focus:outline-none" />
          <select value={track} onChange={(e) => setTrack(e.target.value)} aria-label={t('notes.allTracks')} className="mt-2 w-full rounded border border-white/15 bg-bg px-3 py-2 text-sm">
            <option value="">{t('notes.allTracks')}</option>
            {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {!notes && !failed && <p className="mt-3 text-sm text-muted">{t('news.loading')}</p>}
          {notes && notes.length === 0 && <p className="mt-3 text-sm text-muted">{t('notes.empty')}</p>}
          <ul className="mt-3 grid max-h-[70vh] gap-2 overflow-y-auto">
            {shown.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => void open(n.id)} aria-current={active?.draft.id === n.id} className="w-full cursor-pointer rounded-lg border border-white/10 bg-panel p-3 text-left hover:border-neon aria-[current=true]:border-neon aria-[current=true]:bg-neon/10">
                  <p className="truncate font-bold">{n.title || n.body.slice(0, 40) || t('notes.untitled')}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{n.body}</p>
                  <p className="mt-1 font-mono text-[11px] text-cyan">{systems.find((s) => s.id === n.track)?.name ?? ''}{n.lesson ? ` · ${n.lesson}` : ''}{n.images ? ` · 🖼${n.images}` : ''} · {day(n.updatedAt)}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <section className="rounded-lg border border-white/10 bg-panel p-4">
          {active ? (
            <>
              <NoteEditor key={active.key} initial={active.draft} onSaved={(note) => (refresh(), setActive((a) => (a && !a.draft.id ? { ...a, draft: { ...a.draft, id: note.id } } : a)))} />
              <div className="mt-4 text-right">
                {confirm ? (
                  <button type="button" onClick={() => void remove()} className="cursor-pointer rounded bg-red-500 px-3 py-1.5 text-sm font-bold text-white">{t('notes.sure')}</button>
                ) : (
                  <button type="button" onClick={() => setConfirm(true)} className="cursor-pointer text-sm text-muted hover:text-red-400">🗑 {t('notes.delete')}</button>
                )}
              </div>
            </>
          ) : (
            <p className="text-muted">{t('notes.pick')}</p>
          )}
        </section>
      </div>
    </div>
  );
}
