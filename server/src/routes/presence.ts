import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { currentUser } from '../auth';
import type { Presence } from '../presence';
import type { Store } from '../store/types';

export function presenceRoutes(store: Store, secret: string, presence: Presence) {
  const router = Router();
  // Bitta sinf bitta IP ortida o'tirishi mumkin, shuning uchun chegara keng
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.post('/', async (req, res) => {
    const { id, working } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof id !== 'string' || !/^[\w-]{8,40}$/.test(id)) return void res.status(400).json({ error: 'request' });
    const user = await currentUser(req, store, secret);
    presence.ping(id, user?.username ?? '', working === true);
    res.status(204).end();
  });
  return router;
}
