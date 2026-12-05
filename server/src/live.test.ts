import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createApp } from './app';
import { createRoom } from './live';
import { memoryStore } from './store/memory';

// Haqiqiy bazaga tegmaydi: xotiradagi store bilan to'liq HTTP sinovi
const store = memoryStore();
const server = createApp(store, 'x'.repeat(48)).listen(0);
let base = '';
before(() => void (base = `http://localhost:${(server.address() as AddressInfo).port}/api`));
after(() => void server.close());

async function call(path: string, body?: unknown, cookie = '', method?: string) {
  const response = await fetch(base + path, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers: { 'content-type': 'application/json', cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = response.headers.get('set-cookie') ?? '';
  return { status: response.status, body: (await response.json()) as any, setCookie, cookie: setCookie.split(';')[0] };
}
test('live room: timing, scoring and closing a question', () => {
  const room = createRoom();
  const game = room.create('host', 'linux', ['pwd', 'ls'], 60, 0)!;
  assert.equal(room.advance(game, 0), false);
  const a = room.join(game, 'Ali');
  const b = room.join(game, 'Vali');
  assert.ok(typeof a !== 'string' && typeof b !== 'string');
  assert.equal(room.join(game, 'ALI'), 'taken');
  room.advance(game, 1000);
  assert.equal(room.score(game, a, 1000), true);
  assert.equal(a.score, 1000);
  assert.equal(room.score(game, a, 2000), false);
  assert.equal(game.status, 'question');
  assert.equal(room.score(game, b, 31000), true);
  assert.equal(b.score, 750);
  assert.equal(game.status, 'review');
  room.advance(game, 32000);
  assert.equal(a.solved, false);
  assert.equal(room.score(game, a, 92000), false);
  assert.equal(game.status, 'review');
  room.advance(game, 93000);
  assert.equal(game.status, 'finished');
  assert.equal(room.join(game, 'Kech'), 'over');
});

test('live room: moves on by itself after the pause', () => {
  const room = createRoom();
  const game = room.create('host', 'linux', ['pwd', 'ls'], 60, 0)!;
  const a = room.join(game, 'Ali');
  assert.ok(typeof a !== 'string');
  room.advance(game, 0);
  room.score(game, a, 5000);
  assert.equal(game.status, 'review');
  assert.equal(room.find(game.code, 7_000)!.status, 'review');
  assert.equal(room.find(game.code, 8_000)!.status, 'question');
  assert.equal(game.index, 1);
  assert.equal(a.solved, false);
  // hech kim javob bermadi: vaqt tugadi, tanaffus, yakun
  assert.equal(room.find(game.code, 69_000)!.status, 'review');
  assert.equal(room.find(game.code, 71_000)!.status, 'finished');
});

test('live room: announces who joins, leaves and returns', () => {
  const room = createRoom();
  const game = room.create('host', 'linux', ['pwd'], 60, 0)!;
  const a = room.join(game, 'Ali', undefined, 0);
  const b = room.join(game, 'Vali', undefined, 0);
  assert.ok(typeof a !== 'string' && typeof b !== 'string');
  room.advance(game, 0);
  room.seen(game, a, 25_000);
  room.find(game.code, 25_000);
  assert.deepEqual(game.events.map((e) => [e.type, e.name]), [['join', 'Ali'], ['join', 'Vali'], ['leave', 'Vali']]);
  // ketgan o'yinchi kutilmaydi
  room.score(game, a, 26_000);
  assert.equal(game.status, 'review');
  room.seen(game, b, 27_000);
  room.remove(game, a.id, 28_000);
  assert.deepEqual(game.events.slice(-2).map((e) => [e.type, e.name]), [['join', 'Vali'], ['leave', 'Ali']]);
  assert.deepEqual(game.events.map((e) => e.seq), [1, 2, 3, 4, 5]);
});

test('live room: a closed window is announced quickly, a reload is not', () => {
  const room = createRoom();
  const game = room.create('host', 'linux', ['pwd'], 60, 0)!;
  const a = room.join(game, 'Ali', undefined, 0);
  assert.ok(typeof a !== 'string');
  room.bye(a, 10_000);
  room.find(game.code, 12_000);
  room.seen(game, a, 12_000); // sahifa yangilandi
  room.find(game.code, 15_000);
  assert.equal(game.events.length, 1);
  room.bye(a, 16_000);
  room.find(game.code, 20_500);
  assert.equal(game.events.at(-1)!.type, 'leave');
});

test('live game over HTTP: host controls, players answer by replay', async () => {
  const send = async (path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: (await response.json()) as any, cookie: (response.headers.get('set-cookie') ?? '').split(';')[0] };
  };
  const { cookie } = await send('/auth/register', { username: 'live_host', password: 'test-only-password' });
  const host = { cookie };
  const setup = { os: 'linux', tasks: ['pwd', 'identity'], seconds: 60 };
  assert.equal((await send('/live', setup)).status, 401);
  assert.equal((await send('/live', { ...setup, tasks: ['yoq'] }, host)).status, 400);
  assert.equal((await send('/live', { ...setup, seconds: 5 }, host)).status, 400);
  const { code } = (await send('/live', setup, host)).body;
  assert.match(code, /^\d{6}$/);
  assert.equal((await send('/live/000000')).status, 404);
  assert.deepEqual((await send(`/live/${code}`)).body, { joined: false, status: 'lobby' });
  assert.equal((await send(`/live/${code}/join`, { name: ' ' })).status, 400);

  const { token } = (await send(`/live/${code}/join`, { name: 'Ali', look: { icon: 3, color: 2 } })).body;
  const player = { 'x-player': token };
  assert.equal((await send(`/live/${code}`, undefined, player)).body.task, null);
  assert.equal((await send(`/live/${code}/next`, { status: 'lobby', index: 0 }, player)).status, 404);
  await send(`/live/${code}/next`, { status: 'lobby', index: 0 }, host);
  await send(`/live/${code}/next`, { status: 'lobby', index: 0 }, host); // takroriy bosish
  const seen = (await send(`/live/${code}`, undefined, player)).body;
  assert.equal(seen.status, 'question');
  assert.equal(seen.task, 'pwd');
  assert.equal(seen.players[0].id, undefined);
  assert.deepEqual(seen.players[0].look, { icon: 3, color: 2 });
  await send(`/live/${code}/join`, { name: 'Buzuq', look: { icon: '<img>', color: 999 } });
  const odd = (await send(`/live/${code}`, undefined, player)).body.players.find((p: any) => p.name === 'Buzuq').look;
  assert.ok(Number.isInteger(odd.icon) && odd.color < 8);
  const hostView = (await send(`/live/${code}`, undefined, host)).body;
  await send(`/live/${code}/kick`, { id: hostView.players.find((p: any) => p.name === 'Buzuq').id }, host);
  assert.ok(!JSON.stringify(seen).includes(token));

  assert.equal((await send(`/live/${code}/answer`, { index: 0, commands: ['pwd'] })).status, 403);
  assert.equal((await send(`/live/${code}/answer`, { index: 0, commands: ['ls'] }, player)).status, 422);
  assert.ok((await send(`/live/${code}/answer`, { index: 0, commands: ['pwd'] }, player)).body.gained >= 900);
  assert.equal((await send(`/live/${code}/answer`, { index: 0, commands: ['pwd'] }, player)).status, 409);

  await send(`/live/${code}/next`, { status: 'review', index: 0 }, host);
  assert.equal((await send(`/live/${code}/answer`, { index: 1, commands: ['whoami', 'hostname', 'id'] }, player)).status, 200);
  await send(`/live/${code}/next`, { status: 'review', index: 1 }, host);
  const final = (await send(`/live/${code}`, undefined, player)).body;
  assert.equal(final.status, 'finished');
  assert.deepEqual([final.players[0].correct, final.total, final.players[0].place], [2, 2, 1]);
  await send(`/live/${code}/leave`, {}, player);
  const after = (await send(`/live/${code}`, undefined, host)).body;
  assert.equal(after.players.length, 0);
  assert.deepEqual([after.events.at(-1).type, after.events.at(-1).name], ['leave', 'Ali']);
  assert.equal((await send(`/live/${code}`, undefined, host)).body.status, 'finished');
  assert.equal((await send(`/live/${code}/close`, {}, host)).status, 200);
  assert.equal((await send(`/live/${code}`, undefined, host)).status, 404);
});

test('game results are saved for account players, visible and removable only by them', async () => {
  const send = async (path: string, body?: unknown, headers: Record<string, string> = {}, method = body === undefined ? 'GET' : 'POST') => {
    const response = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: (await response.json()) as any, cookie: (response.headers.get('set-cookie') ?? '').split(';')[0] };
  };
  const account = async (username: string) => ({ cookie: (await send('/auth/register', { username, password: 'test-only-password' })).cookie });
  const host = await account('hist_host');
  const member = await account('hist_member');
  const other = await account('hist_other');
  const { code } = (await send('/live', { os: 'linux', tasks: ['pwd'], seconds: 60, name: ' N-12 ' }, host)).body;
  const mine = (await send(`/live/${code}/join`, { name: 'Azo' }, member)).body.token;
  await send(`/live/${code}/join`, { name: 'Mehmon' });
  await send(`/live/${code}/next`, { status: 'lobby', index: 0 }, host);
  await send(`/live/${code}/answer`, { index: 0, commands: ['pwd'] }, { 'x-player': mine });
  assert.equal((await send('/history', undefined, member)).body.games.length, 0);
  await send(`/live/${code}/next`, { status: 'question', index: 0 }, host);
  await send(`/live/${code}/next`, { status: 'review', index: 0 }, host);
  await send(`/live/${code}`, undefined, host);
  await send(`/live/${code}/close`, {}, host);

  const { games } = (await send('/history', undefined, member)).body;
  assert.equal(games.length, 1);
  assert.deepEqual([games[0].name, games[0].host, games[0].place, games[0].players, games[0].correct, games[0].total], ['N-12', 'hist_host', 1, 2, 1, 1]);
  assert.equal((await send('/history')).status, 401);
  assert.equal((await send('/history', undefined, other)).body.games.length, 0);
  assert.equal((await send(`/history/${games[0].id}`, undefined, other, 'DELETE')).status, 404);
  assert.equal((await send(`/history/${games[0].id}`, undefined, member, 'DELETE')).status, 200);
  assert.equal((await send('/history', undefined, member)).body.games.length, 0);
});
