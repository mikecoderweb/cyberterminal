import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireUser } from '../auth';
import type { Store, User } from '../store/types';

/** Viktorina natijalari: faqat egasi yozadi va ko'radi; XP va sertifikatlarga ta'sir qilmaydi */
export function quizRoutes(store: Store, secret: string) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.use(requireUser(store, secret));

  router.get('/me', async (_req, res) => {
    res.json(await store.quizSummary((res.locals.user as User).id));
  });

  router.post('/', async (req, res) => {
    const { score, total } = req.body ?? {};
    if (!Number.isInteger(score) || !Number.isInteger(total) || total < 1 || total > 50 || score < 0 || score > total) return void res.status(400).json({ error: 'invalid' });
    const id = (res.locals.user as User).id;
    await store.addQuiz(id, score, total);
    res.json(await store.quizSummary(id));
  });

  return router;
}
