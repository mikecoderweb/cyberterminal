import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { analytics } from '../analytics';
import { requireUser } from '../auth';
import { DEVICES, lastDays, SOURCES, STEPS, trackedSignups } from '../funnel';
import { hashPassword, validPassword, validUsername } from '../credentials';
import type { Presence } from '../presence';
import type { Store, User } from '../store/types';

// Parol xeshi admin'ga ham ko'rsatilmaydi
// Rasm ro'yxatga qo'shilmaydi (og'ir): admin uni profil manzilidan oladi
const row = ({ id, username, role, done, hints, xp, createdAt, lastSeen, firstName, lastName, publicProfile, log }: User) =>
  ({ id, username, role, done, hints, xp, createdAt, lastSeen, firstName, lastName, publicProfile, log });

export function adminRoutes(store: Store, secret: string, presence: Presence) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.use(requireUser(store, secret));
  // Rol tokendan emas, har safar bazadan o'qiladi: huquq olib tashlansa darrov kuchga kiradi
  router.use((_req, res, next) => {
    if ((res.locals.user as User).role !== 'admin') return void res.status(403).json({ error: 'forbidden' });
    next();
  });

  router.get('/presence', (_req, res) => {
    res.json(presence.summary());
  });

  router.get('/analytics', async (_req, res) => {
    res.json(analytics(await store.statRows()));
  });

  /** Anonim tashrifchilar voronkasi (oxirgi 30 kun) + shu kunlardagi ro'yxatdan o'tganlar */
  router.get('/funnel', async (_req, res) => {
    const days = lastDays(30);
    const counts = await store.funnelDays(days);
    const signups = new Map(analytics(await store.statRows()).signups.map((d) => [d.day, d.count]));
    const joined = trackedSignups(days, counts, signups);
    const split = (values: readonly string[]) =>
      values.map((key) => {
        const [visit, command, task] = STEPS.map((step) => days.reduce((sum, day) => sum + (counts[day]?.[`${step}@${key}`] ?? 0), 0));
        return { key, visit, command, task };
      });
    res.json({
      devices: split(DEVICES),
      sources: split(SOURCES),
      days: days.map((day, i) => ({ day, visit: counts[day]?.visit ?? 0, command: counts[day]?.command ?? 0, task: counts[day]?.task ?? 0, signup: joined[i] })),
    });
  });

  router.get('/users', async (_req, res) => {
    res.json({ total: await store.count(), users: (await store.list(500)).map(row) });
  });

  // Yangi admin tayinlash uchun parol qayta so'raladi: ochiq qolgan sessiya bilan buni qilib bo'lmaydi
  const confirmed = (req: Request, res: Response) => {
    const { confirm } = (req.body ?? {}) as Record<string, unknown>;
    return typeof confirm === 'string' && confirm.length <= 72 && bcrypt.compare(confirm, (res.locals.user as User).passwordHash);
  };

  router.post('/users', async (req, res) => {
    const { username, password, role } = (req.body ?? {}) as Record<string, unknown>;
    if (!validUsername(username)) return void res.status(400).json({ error: 'username' });
    if (!validPassword(password)) return void res.status(400).json({ error: 'password' });
    if (role === 'admin' && !(await confirmed(req, res))) return void res.status(403).json({ error: 'credentials' });
    const user = await store.create(username, await hashPassword(password));
    if (!user) return void res.status(409).json({ error: 'taken' });
    if (role === 'admin') await store.setRole(username, 'admin');
    res.status(201).json({ ok: true });
  });

  /** O'zini o'zgartirib bo'lmaydi: shunda kamida bitta admin doim qoladi */
  const other = async (req: Request<{ id: string }>, res: Response) => {
    const user = await store.findById(req.params.id);
    if (!user) res.status(404).json({ error: 'notFound' });
    else if (user.id === (res.locals.user as User).id) res.status(403).json({ error: 'self' });
    else return user;
    return null;
  };

  router.post('/users/:id/role', async (req, res) => {
    const user = await other(req, res);
    if (!user) return;
    const { role } = (req.body ?? {}) as Record<string, unknown>;
    if (role !== 'admin' && role !== 'user') return void res.status(400).json({ error: 'role' });
    if (role === 'admin' && !(await confirmed(req, res))) return void res.status(403).json({ error: 'credentials' });
    await store.setRole(user.username, role);
    res.json({ ok: true });
  });

  router.post('/users/:id/password', async (req, res) => {
    const user = await other(req, res);
    if (!user) return;
    const { password } = (req.body ?? {}) as Record<string, unknown>;
    if (!validPassword(password)) return void res.status(400).json({ error: 'password' });
    await store.setPassword(user.id, await hashPassword(password));
    res.json({ ok: true });
  });

  router.post('/users/:id/reset', async (req, res) => {
    const ok = await store.resetProgress(req.params.id);
    res.status(ok ? 200 : 404).json(ok ? { ok } : { error: 'notFound' });
  });

  router.delete('/users/:id', async (req, res) => {
    const user = await other(req, res);
    if (!user) return;
    await store.remove(user.id);
    res.json({ ok: true });
  });

  return router;
}
