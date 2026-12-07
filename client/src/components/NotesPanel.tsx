import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { emptyDraft, useNoteContext } from '../notes';
import NoteEditor from './NoteEditor';

/** Yon panel: har sahifada ochiladi, yozuv hozirgi dars bilan bog'lanadi va o'zi saqlanadi */
export default function NotesPanel() {
  const { t } = useTranslation();
  const context = useNoteContext();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);

  // Keng ekranda panel sahifani ezmaydi, uni chapga suradi
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1100px)').matches;
    document.body.style.paddingRight = open && wide ? '26rem' : '';
    return () => void (document.body.style.paddingRight = '');
  }, [open]);

  // /notes sahifasida o'z muharriri bor
  if (pathname.startsWith('/notes')) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="fixed bottom-4 left-4 z-30 cursor-pointer rounded-full border border-neon bg-panel px-4 py-2 font-bold text-neon shadow-lg hover:bg-neon hover:text-bg"
      >
        ✎ {t('notes.title')}
      </button>
      <aside
        aria-label={t('notes.title')}
        aria-hidden={!open}
        className={`fixed top-0 right-0 z-40 flex h-full w-[min(26rem,100vw)] flex-col border-l border-white/15 bg-panel shadow-2xl transition-transform duration-200 ${open ? 'translate-x-0' : 'pointer-events-none translate-x-full'}`}
      >
        <header className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <h2 className="font-mono font-bold text-neon">✎ {t('notes.title')}</h2>
          <div className="flex items-center gap-3 text-sm">
            <button type="button" onClick={() => setRound(round + 1)} className="cursor-pointer text-muted hover:text-neon">＋ {t('notes.new')}</button>
            <Link to="/notes" onClick={() => setOpen(false)} className="text-muted hover:text-neon">{t('notes.all')} →</Link>
            <button type="button" onClick={() => setOpen(false)} aria-label={t('certs.close')} className="cursor-pointer text-muted hover:text-neon">✕</button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          <NoteEditor key={round} initial={emptyDraft(context?.track, context?.lesson)} context={context} compact />
        </div>
      </aside>
    </>
  );
}
