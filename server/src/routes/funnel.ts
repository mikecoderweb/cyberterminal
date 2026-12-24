import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createFunnelGate, isStep, splitKeys } from '../funnel';
import type { Store } from '../store/types';

export function funnelRoutes(store: Store) {
  const router = Router();
  const gate = createFunnelGate();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.post('/', async (req, res) => {
    const { id, step, device, source } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof id !== 'string' || !/^[\w-]{8,40}$/.test(id) || !isStep(step)) return void res.status(400).json({ error: 'request' });
    const day = gate.first(id, step);
    if (day) await Promise.all([step, ...splitKeys(step, device, source)].map((key) => store.hitFunnel(day, key)));
    res.status(204).end();
  });
  return router;
}
