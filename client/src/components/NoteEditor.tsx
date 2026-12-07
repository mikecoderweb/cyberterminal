import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_IMAGES, captureScreen, saveNote, toJpeg, type Draft, type Note } from '../notes';
import { systems } from '../systems';

type Status = 'idle' | 'saving' | 'saved' | 'error' | 'limit';

/**
 * Yozuv muharriri: yozilgan zahoti avtomatik saqlanadi (matn, rasm, skrinshot).
 * `context` berilsa va yozuv hali saqlanmagan bo'lsa, u hozirgi dars bilan bog'lanadi.
 */
export default function NoteEditor({ initial, context, onSaved, compact }: { initial: Draft; context?: { track: string; lesson: string } | null; onSaved?: (note: Note) => void; compact?: boolean }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Draft>(initial);
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const dirty = useRef(false);
  const busy = useRef(false);
  const latest = useRef(draft);
  latest.current = draft;
  const file = useRef<HTMLInputElement>(null);

  const change = (patch: Partial<Draft>) => {
    dirty.current = true;
    setStatus('idle');
    setDraft((d) => ({ ...d, ...(d.id ? {} : context ? { track: context.track, lesson: context.lesson } : {}), ...patch }));
  };

  const save = async () => {
    if (busy.current || !dirty.current) return;
    const snapshot = latest.current;
    if (!snapshot.title.trim() && !snapshot.body.trim() && !snapshot.images.length) return;
    busy.current = true;
    dirty.current = false;
    setStatus('saving');
    try {
      const note = await saveNote(snapshot);
      // Birinchi saqlashdan keyin id olinadi; yozilgan matn o'zgarib ketmasligi uchun faqat id qo'yiladi
      setDraft((d) => (d.id ? d : { ...d, id: note.id }));
      latest.current = { ...latest.current, id: note.id };
      setStatus('saved');
      onSaved?.(note);
    } catch (error) {
      dirty.current = true;
      setStatus((error as { status?: number }).status === 409 ? 'limit' : 'error');
    } finally {
      busy.current = false;
      if (dirty.current && status !== 'error') setTimeout(() => void save(), 300);
    }
  };

  useEffect(() => {
    if (!dirty.current) return;
    const timer = setTimeout(() => void save(), 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  // Panel yopilganda yoki sahifa almashganda saqlanmagan qism yo'qolmasin
  useEffect(
    () => () => {
      if (dirty.current) void saveNote(latest.current).then(onSaved).catch(() => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const addImages = async (items: Blob[]) => {
    setMessage('');
    for (const item of items) {
      if (latest.current.images.length >= MAX_IMAGES) return setMessage(t('notes.maxImages', { n: MAX_IMAGES }));
      try {
        const url = await toJpeg(item);
        change({ images: [...latest.current.images, url] });
      } catch {
        setMessage(t('notes.imageFail'));
      }
    }
  };

  const screenshot = async () => {
    setMessage('');
    if (latest.current.images.length >= MAX_IMAGES) return setMessage(t('notes.maxImages', { n: MAX_IMAGES }));
    try {
      change({ images: [...latest.current.images, await captureScreen()] });
    } catch {
      setMessage(t('notes.screenshotFail'));
    }
  };

  const track = systems.find((s) => s.id === draft.track);
  const label = status === 'saving' ? t('notes.saving') : status === 'saved' ? `✓ ${t('notes.saved')}` : status === 'error' ? t('notes.error') : status === 'limit' ? t('notes.limit') : '';

  return (
    <div className="grid gap-3">
      {(track || draft.lesson) && (
        <p className="font-mono text-xs text-cyan">{track?.name}{track && draft.lesson ? ' · ' : ''}{draft.lesson}</p>
      )}
      <input
        value={draft.title}
        onChange={(e) => change({ title: e.target.value.slice(0, 120) })}
        placeholder={t('notes.titlePlaceholder')}
        aria-label={t('notes.titlePlaceholder')}
        className="rounded border border-white/15 bg-bg px-3 py-2 font-bold focus:border-neon focus:outline-none"
      />
      <textarea
        value={draft.body}
        onChange={(e) => change({ body: e.target.value.slice(0, 20000) })}
        onPaste={(e) => {
          const images = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'));
          if (images.length) {
            e.preventDefault();
            void addImages(images);
          }
        }}
        onDrop={(e) => {
          const images = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
          if (images.length) {
            e.preventDefault();
            void addImages(images);
          }
        }}
        placeholder={t('notes.bodyPlaceholder')}
        aria-label={t('notes.bodyPlaceholder')}
        rows={compact ? 10 : 16}
        className="resize-y rounded border border-white/15 bg-bg px-3 py-2 font-mono text-sm leading-relaxed focus:border-neon focus:outline-none"
      />
      {draft.images.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {draft.images.map((src, i) => (
            <li key={i} className="relative">
              <a href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt={`${t('notes.image')} ${i + 1}`} className="h-20 rounded border border-white/15 object-cover" /></a>
              <button type="button" onClick={() => change({ images: draft.images.filter((_, j) => j !== i) })} aria-label={t('notes.removeImage')} className="absolute -top-2 -right-2 grid size-5 cursor-pointer place-items-center rounded-full bg-red-500 text-xs text-white">✕</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={() => file.current?.click()} className="cursor-pointer rounded border border-white/20 px-3 py-1.5 hover:border-neon">🖼 {t('notes.addImage')}</button>
        {typeof navigator !== 'undefined' && 'getDisplayMedia' in (navigator.mediaDevices ?? {}) && (
          <button type="button" onClick={() => void screenshot()} className="cursor-pointer rounded border border-white/20 px-3 py-1.5 hover:border-neon">📸 {t('notes.screenshot')}</button>
        )}
        <button type="button" onClick={() => void save()} className="cursor-pointer rounded bg-neon px-3 py-1.5 font-bold text-bg">💾 {t('notes.save')}</button>
        <span role="status" className={`font-mono text-xs ${status === 'error' || status === 'limit' ? 'text-red-400' : 'text-muted'}`}>{label}</span>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void addImages([...(e.target.files ?? [])]); e.target.value = ''; }} />
      </div>
      <p className="text-xs text-muted">{t('notes.pasteHint')}</p>
      {message && <p role="alert" className="text-xs text-red-400">{message}</p>}
    </div>
  );
}
