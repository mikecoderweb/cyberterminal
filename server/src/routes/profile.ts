import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { currentUser, requireUser } from '../auth';
import { validUsername } from '../credentials';
import { fetchImage, parseImageUrl } from '../remoteImage';
import type { ProfilePatch, Store, User } from '../store/types';
import { publicUser } from './auth';

export const MAX_AVATAR = 150_000;

const cleanName = (value: unknown) =>
  typeof value === 'string' && value.trim().length <= 40 ? value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim() : null;

/** Faqat haqiqiy JPEG: klient har qanday rasmni shu formatga o'tkazib yuboradi */
export function validAvatar(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > MAX_AVATAR) return false;
  if (value === '') return true;
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  return !!match && Buffer.from(match[1].slice(0, 8), 'base64').subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
}

export function profileRoutes(store: Store, secret: string) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));
  router.use(requireUser(store, secret));

  router.post('/', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const firstName = cleanName(body.firstName);
    const lastName = cleanName(body.lastName);
    if (firstName === null || lastName === null) return void res.status(400).json({ error: 'name' });
    if (!validUsername(body.username)) return void res.status(400).json({ error: 'username' });
    const patch: ProfilePatch = { firstName, lastName, username: body.username, publicProfile: body.publicProfile === true };
    const updated = await store.updateProfile((res.locals.user as User).id, patch);
    if (updated === 'taken') return void res.status(409).json({ error: 'taken' });
    res.json({ user: publicUser(updated!) });
  });

  // Rasm shu yerda saqlanmaydi: klient uni kichraytirib, odatdagi /avatar orqali yuboradi
  router.post('/fetch-image', rateLimit({ windowMs: 60 * 1000, limit: 8, message: { error: 'tooMany' } }), async (req, res) => {
    const url = parseImageUrl((req.body ?? {}).url);
    if (!url) return void res.status(400).json({ error: 'link' });
    try {
      const { type, body } = await fetchImage(url);
      res.json({ image: `data:${type};base64,${body.toString('base64')}` });
    } catch {
      // Sabab aytilmaydi: ichki tarmoqni shu orqali "paypaslab" bo'lmasin
      res.status(422).json({ error: 'link' });
    }
  });

  router.post('/lang', async (req, res) => {
    const { lang } = (req.body ?? {}) as Record<string, unknown>;
    if (lang !== 'uz' && lang !== 'en' && lang !== 'ru') return void res.status(400).json({ error: 'lang' });
    const updated = await store.updateProfile((res.locals.user as User).id, { lang });
    res.json({ user: publicUser(updated as User) });
  });

  router.post('/avatar', async (req, res) => {
    const { avatar } = (req.body ?? {}) as Record<string, unknown>;
    if (!validAvatar(avatar)) return void res.status(400).json({ error: 'avatar' });
    const updated = await store.updateProfile((res.locals.user as User).id, { avatar });
    res.json({ user: publicUser(updated as User) });
  });

  return router;
}

/** Boshqalar ko'radigan profil: faqat egasi ochiq qilgan bo'lsa */
export function publicProfileRoutes(store: Store, secret: string) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));

  router.get('/:username', async (req, res) => {
    const name = req.params.username;
    const user = validUsername(name) ? await store.findByName(name) : null;
    const viewer = user && !user.publicProfile ? await currentUser(req, store, secret) : null;
    // Yopiq va mavjud bo'lmagan profil bir xil javob oladi
    if (!user || (!user.publicProfile && viewer?.id !== user.id && viewer?.role !== 'admin'))
      return void res.status(404).json({ error: 'notFound' });
    const { username, firstName, lastName, avatar, xp, done, createdAt } = user;
    res.json({ profile: { username, firstName, lastName, avatar, xp, done, createdAt } });
  });

  return router;
}
