import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireUser } from '../auth';
import type { Store, User } from '../store/types';

/** O'z o'yinlari tarixi: faqat egasi ko'radi va o'chiradi */
export function historyRoutes(store: Store, secret: string) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.use(requireUser(store, secret));

  router.get('/', async (_req, res) => {
    res.json({ games: await store.listGames((res.locals.user as User).id) });
  });

  router.delete('/:id', async (req, res) => {
    const ok = await store.removeGame((res.locals.user as User).id, String(req.params.id));
    res.status(ok ? 200 : 404).json(ok ? { ok } : { error: 'notFound' });
  });

  return router;
}
