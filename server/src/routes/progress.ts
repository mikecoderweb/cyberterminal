import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { isUnlocked, xpOf } from '../../../client/src/game';
import { requireUser } from '../auth';
import type { Store, User } from '../store/types';
import { findTask, isOS, solves, validCommands } from '../verify';
import { publicUser } from './auth';

export function progressRoutes(store: Store, secret: string) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 90, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.use(requireUser(store, secret));

  const lookup = (user: User, body: unknown) => {
    const { os, id } = (body ?? {}) as Record<string, unknown>;
    if (!isOS(os) || typeof id !== 'string') return null;
    const task = findTask(os, id);
    return task ? { os, id, task, user } : null;
  };

  router.post('/complete', async (req, res) => {
    const found = lookup(res.locals.user, req.body);
    if (!found) return void res.status(400).json({ error: 'task' });
    const { os, id, task, user } = found;
    if (user.done.includes(task.key)) return void res.json({ user: publicUser(user) });
    // Admin istalgan vazifani ochadi, lekin uni baribir yechishi kerak
    if (user.role !== 'admin' && !isUnlocked(os, id, user.done)) return void res.status(403).json({ error: 'locked' });
    const { commands } = req.body;
    if (!validCommands(commands) || !solves(os, id, commands)) return void res.status(422).json({ error: 'notSolved' });

    const updated = (await store.addDone(user.id, task.key))!;
    updated.xp = xpOf(updated);
    await store.setXp(updated.id, updated.xp);
    res.json({ user: publicUser(updated) });
  });

  router.post('/hint', async (req, res) => {
    const found = lookup(res.locals.user, req.body);
    if (!found || !found.task.maxHints) return void res.status(400).json({ error: 'task' });
    const { task, user } = found;
    // Bajarilgan vazifaning balli o'zgarmaydi
    if (user.done.includes(task.key)) return void res.json({ user: publicUser(user) });
    const count = Math.min((user.hints[task.key] ?? 0) + 1, task.maxHints);
    res.json({ user: publicUser((await store.setHint(user.id, task.key, count))!) });
  });

  return router;
}
