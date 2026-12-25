import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireUser } from '../auth';
import { MAX_FEEDBACK_TEXT, type Store, type User } from '../store/types';

/** Boshqaruv belgilari olib tashlanadi, ketma-ket bo'sh qatorlar qisqaradi */
export const cleanFeedback = (value: unknown) =>
  typeof value === 'string'
    ? value.replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : '')).replace(/\n{3,}/g, '\n\n').trim()
    : '';

/** Fikrlar: o'qish hammaga, yozish faqat akkaunt bilan, o'chirish egasi yoki admin */
export function feedbackRoutes(store: Store, secret: string) {
  const router = Router();
  const limit = (max: number) => rateLimit({ windowMs: 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } });
  const signedIn = requireUser(store, secret);

  router.get('/', limit(60), async (_req, res) => {
    res.json({ items: await store.listFeedback(100) });
  });

  router.post('/', limit(20), signedIn, async (req, res) => {
    const text = cleanFeedback(req.body?.text);
    if (text.length < 3 || text.length > MAX_FEEDBACK_TEXT) return void res.status(400).json({ error: 'invalid' });
    const saved = await store.addFeedback(res.locals.user as User, text);
    if (saved === 'limit') return void res.status(429).json({ error: 'limit' });
    res.status(201).json(saved);
  });

  router.delete('/:id', limit(60), signedIn, async (req, res) => {
    const user = res.locals.user as User;
    const ok = await store.removeFeedback(String(req.params.id), user.role === 'admin' ? undefined : user.id);
    res.status(ok ? 200 : 404).json(ok ? { ok } : { error: 'notFound' });
  });

  return router;
}
