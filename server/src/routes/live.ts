import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { cleanLook } from '../../../client/src/looks';
import { currentUser, requireUser } from '../auth';
import { DURATIONS, MAX_TASKS, createRoom, type Game } from '../live';
import type { Store, User } from '../store/types';
import { findTask, isOS, solves, validCommands } from '../verify';

const cleanName = (value: unknown) => {
  const name = typeof value === 'string' ? value.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim() : '';
  return name.length >= 2 && name.length <= 20 ? name : null;
};

/** O'yinchilar akkauntsiz ham qatnashadi: ularni qo'shilganda beriladigan token tanitadi */
export function liveRoutes(store: Store, secret: string) {
  const router = Router();
  const room = createRoom();
  const limit = (max: number) => rateLimit({ windowMs: 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } });

  /** Tugagan o'yin natijasi akkaunti bor o'yinchilarning tarixiga bir marta yoziladi */
  const record = async (game: Game) => {
    if (game.status !== 'finished' || game.saved) return;
    game.saved = true;
    const ranked = [...game.players].sort((a, b) => b.score - a.score);
    const at = new Date();
    // Ketma-ket: bir akkaunt ikki oynadan o'ynagan bo'lsa yaxshiroq natijasi qoladi
    for (const player of ranked) {
      if (!player.userId) continue;
      await store.addGame(player.userId, {
        id: game.id, name: game.name, host: game.hostName, os: game.os, at,
        place: ranked.filter((p) => p.score > player.score).length + 1, players: ranked.length,
        score: player.score, correct: player.correct, total: game.tasks.length,
      });
    }
  };

  const gameOf = (req: Request, res: Response) => {
    const game = room.find(String(req.params.code));
    if (!game) res.status(404).json({ error: 'noGame' });
    return game;
  };
  const playerOf = (game: Game, req: Request) => game.players.find((p) => p.token === req.headers['x-player']);

  router.post('/', limit(10), requireUser(store, secret), (req, res) => {
    const { os, tasks, seconds, name } = (req.body ?? {}) as Record<string, unknown>;
    const valid =
      isOS(os) && Array.isArray(tasks) && tasks.length > 0 && tasks.length <= MAX_TASKS && new Set(tasks).size === tasks.length &&
      tasks.every((id) => typeof id === 'string' && findTask(os, id)) && DURATIONS.includes(seconds as number);
    if (!valid) return void res.status(400).json({ error: 'setup' });
    const host = res.locals.user as User;
    const title = typeof name === 'string' ? name.replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, 40) : '';
    const game = room.create(host.id, os, tasks as string[], seconds as number, Date.now(), title, host.firstName || host.username);
    if (!game) return void res.status(503).json({ error: 'busy' });
    res.status(201).json({ code: game.code });
  });

  router.get('/:code', limit(400), async (req, res) => {
    const game = gameOf(req, res);
    if (!game) return;
    const user = await currentUser(req, store, secret);
    const isHost = user?.id === game.hostId;
    const player = playerOf(game, req);
    if (!isHost && !player) return void res.json({ joined: false, status: game.status });
    if (player) room.seen(game, player);
    await record(game);

    const ranked = [...game.players].sort((a, b) => b.score - a.score);
    const placeOf = (score: number) => ranked.filter((p) => p.score > score).length + 1;
    res.json({
      joined: true,
      name: game.name,
      isHost,
      status: game.status,
      os: game.os,
      index: game.index,
      total: game.tasks.length,
      // Vazifa faqat savol boshlangach ochiladi
      task: game.status === 'lobby' ? null : game.tasks[game.index],
      // Savolda javob vaqti, tanaffusda keyingi savolgacha qolgan vaqt
      remaining: Math.max(0, (game.status === 'question' ? game.endsAt : game.status === 'review' ? game.reviewEndsAt : 0) - Date.now()),
      solved: game.players.filter((p) => p.solved).length,
      events: game.events,
      players: ranked.map((p) => ({ name: p.name, look: p.look, score: p.score, solved: p.solved, gained: p.gained, correct: p.correct, place: placeOf(p.score), me: p === player, away: p.away, ...(isHost && { id: p.id }) })),
    });
  });

  router.post('/:code/join', limit(30), async (req, res) => {
    const game = gameOf(req, res);
    if (!game) return;
    const name = cleanName((req.body ?? {}).name);
    if (!name) return void res.status(400).json({ error: 'name' });
    const account = await currentUser(req, store, secret);
    const player = room.join(game, name, cleanLook((req.body ?? {}).look), Date.now(), account?.id);
    if (typeof player === 'string') return void res.status(409).json({ error: player });
    res.status(201).json({ token: player.token });
  });

  router.post('/:code/leave', limit(30), (req, res) => {
    const game = gameOf(req, res);
    if (!game) return;
    const player = playerOf(game, req);
    if (player) room.remove(game, player.id);
    res.json({ ok: true });
  });

  router.post('/:code/bye', limit(120), (req, res) => {
    const game = gameOf(req, res);
    if (!game) return;
    const player = playerOf(game, req);
    if (player) room.bye(player);
    res.json({ ok: true });
  });

  router.post('/:code/answer', limit(120), (req, res) => {
    const game = gameOf(req, res);
    if (!game) return;
    const player = playerOf(game, req);
    if (!player) return void res.status(403).json({ error: 'notPlayer' });
    const { index, commands } = (req.body ?? {}) as Record<string, unknown>;
    if (game.status !== 'question' || index !== game.index) return void res.status(409).json({ error: 'late' });
    if (!validCommands(commands) || !solves(game.os, game.tasks[game.index], commands)) return void res.status(422).json({ error: 'wrong' });
    if (!room.score(game, player)) return void res.status(409).json({ error: 'late' });
    res.json({ gained: player.gained });
  });

  // Quyidagilar faqat boshlovchi uchun; boshqalarga o'yin "yo'q" bo'lib ko'rinadi
  const asHost = async (req: Request, res: Response) => {
    const game = gameOf(req, res);
    if (!game) return;
    if ((await currentUser(req, store, secret))?.id !== game.hostId) return void res.status(404).json({ error: 'noGame' });
    return game;
  };

  router.post('/:code/next', limit(120), async (req, res) => {
    const game = await asHost(req, res);
    if (!game) return;
    // Ikki marta bosilsa savol sakrab ketmasin
    const { status, index } = (req.body ?? {}) as Record<string, unknown>;
    if (status !== game.status || index !== game.index) return void res.json({ ok: true });
    if (!room.advance(game)) return void res.status(409).json({ error: 'empty' });
    await record(game);
    res.json({ ok: true });
  });

  router.post('/:code/kick', limit(60), async (req, res) => {
    const game = await asHost(req, res);
    if (!game) return;
    room.remove(game, String((req.body ?? {}).id));
    res.json({ ok: true });
  });

  router.post('/:code/close', limit(20), async (req, res) => {
    const game = await asHost(req, res);
    if (!game) return;
    await record(game);
    room.close(game.code);
    res.json({ ok: true });
  });

  return router;
}
