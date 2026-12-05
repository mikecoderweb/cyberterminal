import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireUser } from '../auth';
import { MAX_OWNED, createGroup, groupName } from '../groups';
import type { Store, User } from '../store/types';

/** Guruh natijalarini faqat uni ochgan odam (va admin) ko'radi. A'zo faqat guruh nomini va o'z o'rnini biladi */
export function groupRoutes(store: Store, secret: string) {
  const router = Router();
  const limit = (max: number) => rateLimit({ windowMs: 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } });
  router.use(limit(120));
  router.use(requireUser(store, secret));

  const view = async (user: User, groupId: string) => {
    const group = groupId ? await store.findGroup({ id: groupId }) : null;
    // owns: menyuda "Guruhlar" faqat guruh ochganlarga ko'rinadi
    const place = group ? (await store.groupMembers(group.id)).filter((m) => m.xp > user.xp).length + 1 : 0;
    return { group: group && { name: group.name, place }, owns: (await store.listGroups(user.id)).length > 0 };
  };

  router.get('/', async (_req, res) => {
    const user = res.locals.user as User;
    res.json(await view(user, user.groupId));
  });

  // Kodni terib topishga urinishlar uchun qattiqroq cheklov
  router.post('/join', limit(8), async (req, res) => {
    const { code } = (req.body ?? {}) as Record<string, unknown>;
    const group = typeof code === 'string' && /^[A-Za-z0-9]{6}$/.test(code.trim()) ? await store.findGroup({ code: code.trim().toUpperCase() }) : null;
    if (!group) return void res.status(404).json({ error: 'code' });
    const user = res.locals.user as User;
    await store.setGroup(user.id, group.id);
    res.json(await view(user, group.id));
  });

  router.post('/leave', async (_req, res) => {
    const user = res.locals.user as User;
    await store.setGroup(user.id, '');
    res.json(await view(user, ''));
  });

  /* --- O'zi ochgan guruhlar: har qanday akkaunt egasi "o'qituvchi" bo'la oladi --- */

  router.get('/mine', async (_req, res) => {
    const groups = await store.listGroups((res.locals.user as User).id);
    res.json({
      groups: await Promise.all(
        groups.map(async ({ id, name, code }) => ({
          id,
          name,
          code,
          members: (await store.groupMembers(id)).map(({ id, username, firstName, lastName, xp, done }) => ({ id, username, firstName, lastName, xp, done })),
        })),
      ),
    });
  });

  router.post('/create', limit(10), async (req, res) => {
    const user = res.locals.user as User;
    const name = groupName((req.body ?? {}).name);
    if (!name) return void res.status(400).json({ error: 'groupName' });
    if ((await store.listGroups(user.id)).length >= MAX_OWNED) return void res.status(403).json({ error: 'groupLimit' });
    const group = await createGroup(store, name, user.id);
    if (!group) return void res.status(500).json({ error: 'server' });
    res.status(201).json({ ok: true });
  });

  /** Faqat egasining guruhi; boshqaniki "topilmadi" bo'lib ko'rinadi */
  const owned = async (id: string, user: User) => {
    const group = await store.findGroup({ id });
    return group?.ownerId === user.id ? group : null;
  };

  router.post('/:id/delete', async (req, res) => {
    const group = await owned(req.params.id, res.locals.user as User);
    if (!group) return void res.status(404).json({ error: 'notFound' });
    await store.removeGroup(group.id);
    res.json({ ok: true });
  });

  router.post('/:id/remove', async (req, res) => {
    const group = await owned(req.params.id, res.locals.user as User);
    const { userId } = (req.body ?? {}) as Record<string, unknown>;
    const member = group && typeof userId === 'string' ? await store.findById(userId) : null;
    if (!group || member?.groupId !== group.id) return void res.status(404).json({ error: 'notFound' });
    await store.setGroup(member.id, '');
    res.json({ ok: true });
  });

  return router;
}
