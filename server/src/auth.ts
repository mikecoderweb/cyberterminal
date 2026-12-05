import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Store, User } from './store/types';

const COOKIE = 'session';
const WEEK = 7 * 24 * 60 * 60 * 1000;

const options = () => ({ httpOnly: true, sameSite: 'strict' as const, secure: process.env.NODE_ENV === 'production', path: '/' });

export function startSession(res: Response, user: User, secret: string) {
  const token = jwt.sign({ sub: user.id, v: user.sessionVersion }, secret, { algorithm: 'HS256', expiresIn: '7d' });
  res.cookie(COOKIE, token, { ...options(), maxAge: WEEK });
}

export const endSession = (res: Response) => res.clearCookie(COOKIE, options());

/** Cookie'dagi sessiyaga mos foydalanuvchi; parol o'zgargan bo'lsa null */
export async function currentUser(req: Request, store: Store, secret: string): Promise<User | null> {
  const pair = (req.headers.cookie ?? '').split(';').map((p) => p.trim()).find((p) => p.startsWith(`${COOKIE}=`));
  if (!pair) return null;
  let payload;
  try {
    payload = jwt.verify(pair.slice(COOKIE.length + 1), secret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  if (typeof payload !== 'object' || typeof payload.sub !== 'string') return null;
  const user = await store.findById(payload.sub);
  if (!user || user.sessionVersion !== (payload.v ?? 0)) return null;
  // Har so'rovda yozmaslik uchun 10 daqiqada bir marta
  if (!user.lastSeen || Date.now() - user.lastSeen.getTime() > 10 * 60 * 1000) await store.touch(user.id);
  return user;
}

export const requireUser = (store: Store, secret: string) => async (req: Request, res: Response, next: NextFunction) => {
  const user = await currentUser(req, store, secret);
  if (!user) return void res.status(401).json({ error: 'unauthorized' });
  res.locals.user = user;
  next();
};
