// Jonli o'yin holati. Xotirada turadi: o'yin qisqa umr ko'radi va bazaga yozilmaydi
import { randomBytes, randomInt } from 'node:crypto';
import { randomLook, type Look } from '../../client/src/looks';
import type { OS } from '../../client/src/terminal/shell';

export const MAX_TASKS = 30;
export const MAX_PLAYERS = 60;
export const MAX_GAMES = 100;
export const DURATIONS = [30, 60, 90, 120, 180];
/** O'rinlar ko'rsatiladigan tanaffus: shundan keyin keyingi savol o'zi boshlanadi */
export const REVIEW_MS = 3000;
const IDLE_MS = 2 * 60 * 60 * 1000;
/** Shuncha vaqt so'rov kelmasa o'yinchi chiqib ketgan hisoblanadi (har sekundda so'raydi) */
export const AWAY_MS = 20_000;
/** Oyna yopilganini o'zi bildirsa shuncha kutiladi: sahifani yangilagan odam "chiqdi" bo'lib ko'rinmasin */
export const BYE_MS = 4_000;

export type Player = { id: string; token: string; name: string; look: Look; score: number; /** Akkaunt bilan kirgan bo'lsa: natija tarixiga yoziladi */
  userId: string; solved: boolean; gained: number; correct: number; seen: number; away: boolean };
export type LiveEvent = { seq: number; type: 'join' | 'leave'; name: string; look: Look };
export type Game = {
  id: string;
  name: string;
  hostName: string;
  /** Natijalar tarixga yozib bo'lindimi */
  saved: boolean;
  code: string;
  hostId: string;
  os: OS;
  tasks: string[];
  seconds: number;
  status: 'lobby' | 'question' | 'review' | 'finished';
  index: number;
  endsAt: number;
  reviewEndsAt: number;
  players: Player[];
  /** Hammaga ko'rsatiladigan "qo'shildi / chiqib ketdi" xabarlari (oxirgi 20 tasi) */
  events: LiveEvent[];
  seq: number;
  touched: number;
};

export function createRoom() {
  const games = new Map<string, Game>();

  const ask = (game: Game, index: number, now: number) => {
    game.status = 'question';
    game.index = index;
    game.endsAt = now + game.seconds * 1000;
    for (const player of game.players) Object.assign(player, { solved: false, gained: 0 });
  };

  const announce = (game: Game, type: LiveEvent['type'], { name, look }: Player) => {
    game.events = [...game.events.slice(-19), { seq: ++game.seq, type, name, look }];
  };

  const sweep = (game: Game, now: number) => {
    for (const player of game.players)
      if (!player.away && now - player.seen > AWAY_MS) {
        player.away = true;
        announce(game, 'leave', player);
      }
  };

  const review = (game: Game, closedAt: number) => {
    game.status = 'review';
    game.reviewEndsAt = closedAt + REVIEW_MS;
  };

  const proceed = (game: Game, now: number) => {
    if (game.index + 1 < game.tasks.length) ask(game, game.index + 1, now);
    else game.status = 'finished';
  };

  /**
   * Vaqt tugasa yoki hamma bajarsa savol yopiladi, tanaffusdan keyin keyingisi boshlanadi.
   * So'rov kelganda hisoblanadi; bir chaqiruvda savol sakrab ketmasligi uchun faqat bitta savol oldinga.
   */
  const settle = (game: Game, now: number) => {
    if (game.status === 'question') {
      // Chiqib ketganlarni kutib o'tirilmaydi
      const present = game.players.filter((p) => !p.away);
      if (present.length > 0 && present.every((p) => p.solved)) review(game, Math.min(now, game.endsAt));
      else if (now >= game.endsAt) review(game, game.endsAt);
    }
    if (game.status === 'review' && now >= game.reviewEndsAt) proceed(game, now);
  };

  return {
    create(hostId: string, os: OS, tasks: string[], seconds: number, now = Date.now(), name = '', hostName = ''): Game | null {
      // Bir boshlovchida bitta o'yin; tashlab ketilganlari tozalanadi
      for (const [code, game] of games) if (game.hostId === hostId || now - game.touched > IDLE_MS) games.delete(code);
      if (games.size >= MAX_GAMES) return null;
      let code;
      do code = String(randomInt(100000, 1000000));
      while (games.has(code));
      const game: Game = { id: randomBytes(8).toString('hex'), name, hostName, saved: false, code, hostId, os, tasks, seconds, status: 'lobby', index: 0, endsAt: 0, reviewEndsAt: 0, players: [], events: [], seq: 0, touched: now };
      games.set(code, game);
      return game;
    },

    find(code: string, now = Date.now()) {
      const game = games.get(code);
      if (!game || now - game.touched > IDLE_MS) return undefined;
      sweep(game, now);
      settle(game, now);
      return game;
    },

    join(game: Game, name: string, look: Look = randomLook(), now = Date.now(), userId = ''): Player | 'taken' | 'full' | 'over' {
      if (game.status === 'finished') return 'over';
      if (game.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return 'taken';
      if (game.players.length >= MAX_PLAYERS) return 'full';
      const player = { id: randomBytes(6).toString('hex'), token: randomBytes(18).toString('hex'), name, look, userId, score: 0, solved: false, gained: 0, correct: 0, seen: now, away: false };
      game.players.push(player);
      announce(game, 'join', player);
      game.touched = now;
      return player;
    },

    /** O'yinchidan so'rov keldi; ketgan bo'lsa qaytib kelgani e'lon qilinadi */
    seen(game: Game, player: Player, now = Date.now()) {
      player.seen = now;
      if (!player.away) return;
      player.away = false;
      announce(game, 'join', player);
    },

    /** Oyna yopildi yoki boshqa sahifaga o'tildi: so'rov qaytmasa tez orada e'lon qilinadi */
    bye(player: Player, now = Date.now()) {
      player.seen = Math.min(player.seen, now - AWAY_MS + BYE_MS);
    },

    /** Boshlovchi: o'yinni boshlash yoki savolni muddatidan oldin yakunlash */
    advance(game: Game, now = Date.now()): boolean {
      settle(game, now);
      if (game.status === 'lobby') {
        if (!game.players.length) return false;
        ask(game, 0, now);
      } else if (game.status === 'question') review(game, now);
      else if (game.status === 'review') proceed(game, now);
      else return false;
      game.touched = now;
      return true;
    },

    /** To'g'riligi oldindan tekshirilgan javob: 500 ball + tezlik uchun 500 gacha */
    score(game: Game, player: Player, now = Date.now()): boolean {
      settle(game, now);
      if (game.status !== 'question' || player.solved) return false;
      player.gained = 500 + Math.round((500 * Math.max(0, game.endsAt - now)) / (game.seconds * 1000));
      player.score += player.gained;
      player.correct++;
      player.solved = true;
      game.touched = now;
      settle(game, now);
      return true;
    },

    /** Chiqish yoki chiqarib yuborish */
    remove(game: Game, id: string, now = Date.now()) {
      const player = game.players.find((p) => p.id === id);
      if (!player) return;
      game.players = game.players.filter((p) => p !== player);
      if (!player.away) announce(game, 'leave', player);
      settle(game, now);
    },

    close: (code: string) => games.delete(code),
  };
}
