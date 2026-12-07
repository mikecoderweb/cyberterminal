import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { newsCache } from '../news';

export function newsRoutes(load = newsCache()) {
  const router = Router();
  router.get('/', rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }), async (_req, res) => {
    const data = await load();
    if (!data) return void res.status(503).json({ error: 'unavailable' });
    res.set('Cache-Control', 'public, max-age=600').json(data);
  });
  return router;
}
