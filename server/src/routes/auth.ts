import { streakOf } from '../streak';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { currentUser, endSession, requireUser, startSession } from '../auth';
import { hashPassword, validPassword, validUsername } from '../credentials';
import type { Store, User } from '../store/types';

export const publicUser = ({ id, username, role, done, hints, xp, firstName, lastName, avatar, publicProfile, lang, log, oauth }: User) => ({
  provider: oauth.split(':')[0],
  ...streakOf(log),
  id, username, role, done, hints, xp, firstName, lastName, avatar, publicProfile, lang, log,
});

// Mavjud bo'lmagan foydalanuvchida ham bir xil vaqt ketishi uchun
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

const credentials = (body: unknown) => {
  const { username, password } = (body ?? {}) as Record<string, unknown>;
  if (typeof username !== 'string' || typeof password !== 'string') return null;
  return { username: username.trim(), password };
};

export function authRoutes(store: Store, secret: string) {
  const router = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } });

  // Bitta akkauntga ko'p IP'dan parol terishga qarshi: faqat xato urinishlar sanaladi
  const guesses = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: false, legacyHeaders: false, skipSuccessfulRequests: true, message: { error: 'tooMany' },
    keyGenerator: (req) => credentials(req.body)?.username.toLowerCase().slice(0, 20) ?? '',
  });

  router.post('/register', limiter, async (req, res) => {
    const input = credentials(req.body);
    if (!input || !validUsername(input.username)) return void res.status(400).json({ error: 'username' });
    if (!validPassword(input.password)) return void res.status(400).json({ error: 'password' });
    const user = await store.create(input.username, await hashPassword(input.password));
    if (!user) return void res.status(409).json({ error: 'taken' });
    startSession(res, user, secret);
    res.status(201).json({ user: publicUser(user) });
  });

  router.post('/login', limiter, guesses, async (req, res) => {
    const input = credentials(req.body);
    if (!input || input.username.length > 20 || input.password.length > 72) return void res.status(401).json({ error: 'credentials' });
    const user = await store.findByName(input.username);
    const valid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) return void res.status(401).json({ error: 'credentials' });
    startSession(res, user, secret);
    res.json({ user: publicUser(user) });
  });

  router.post('/logout', (_req, res) => {
    endSession(res);
    res.json({ ok: true });
  });

  // Mehmon uchun xato emas: user = null
  router.get('/me', async (req, res) => {
    const user = await currentUser(req, store, secret);
    res.json({ user: user ? publicUser(user) : null });
  });

  router.post('/password', limiter, requireUser(store, secret), async (req, res) => {
    const user = res.locals.user as User;
    const { current, next } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof current !== 'string' || !(await bcrypt.compare(current, user.passwordHash))) return void res.status(403).json({ error: 'credentials' });
    if (!validPassword(next)) return void res.status(400).json({ error: 'password' });
    // Boshqa qurilmalardagi sessiyalar bekor bo'ladi, shu qurilmaga yangisi beriladi
    startSession(res, (await store.setPassword(user.id, await hashPassword(next)))!, secret);
    res.json({ ok: true });
  });

  return router;
}
