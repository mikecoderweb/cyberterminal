import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireUser } from '../auth';
import type { NoteInput, Store, User } from '../store/types';
import { isOS } from '../verify';

export const MAX_IMAGES = 3;
export const MAX_IMAGE = 450_000;
const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' || c === '\t' ? c : '')) : null)?.slice(0, max);

/** Faqat haqiqiy JPEG (klient har qanday rasmni shu formatga o'tkazadi) */
export function validImage(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > MAX_IMAGE) return false;
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  return !!match && Buffer.from(match[1].slice(0, 8), 'base64').subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
}

export function parseNote(body: unknown): NoteInput | null {
  const raw = (body ?? {}) as Record<string, unknown>;
  const title = clean(raw.title ?? '', 120);
  const text = clean(raw.body ?? '', 20_000);
  const lesson = clean(raw.lesson ?? '', 60);
  const track = typeof raw.track === 'string' ? raw.track : '';
  const images = raw.images ?? [];
  if (title == null || text == null || lesson == null) return null;
  if (track && !isOS(track)) return null;
  if (!Array.isArray(images) || images.length > MAX_IMAGES || !images.every(validImage)) return null;
  return { title: title.trim(), body: text, track, lesson, images };
}

/** Shaxsiy yozuvlar: faqat egasi ko'radi, yozadi va o'chiradi */
export function noteRoutes(store: Store, secret: string) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.use(requireUser(store, secret));
  const uid = (res: { locals: Record<string, unknown> }) => (res.locals.user as User).id;

  router.get('/', async (_req, res) => {
    res.json({ notes: await store.listNotes(uid(res)) });
  });

  router.get('/:id', async (req, res) => {
    const note = await store.getNote(uid(res), String(req.params.id));
    res.status(note ? 200 : 404).json(note ?? { error: 'notFound' });
  });

  router.post('/', async (req, res) => {
    const input = parseNote(req.body);
    if (!input) return void res.status(400).json({ error: 'invalid' });
    if (!input.title && !input.body.trim() && !input.images.length) return void res.status(400).json({ error: 'empty' });
    const saved = await store.saveNote(uid(res), input);
    if (saved === 'limit') return void res.status(409).json({ error: 'limit' });
    res.status(201).json(saved);
  });

  router.put('/:id', async (req, res) => {
    const input = parseNote(req.body);
    if (!input) return void res.status(400).json({ error: 'invalid' });
    const saved = await store.saveNote(uid(res), input, String(req.params.id));
    if (!saved || saved === 'limit') return void res.status(404).json({ error: 'notFound' });
    res.json(saved);
  });

  router.delete('/:id', async (req, res) => {
    const ok = await store.removeNote(uid(res), String(req.params.id));
    res.status(ok ? 200 : 404).json(ok ? { ok } : { error: 'notFound' });
  });

  return router;
}
