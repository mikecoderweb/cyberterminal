import { MAX_HISTORY, MAX_NOTES, MAX_QUIZ, summarizeQuiz, type GameResult, type Group, type Note, type QuizResult, type Store, type User } from './types';

export function memoryStore(): Store {
  const users = new Map<string, User>();
  let lastId = 0;
  const groups = new Map<string, Group>();
  const history = new Map<string, GameResult[]>();
  const quiz = new Map<string, QuizResult[]>();
  const funnel: Record<string, Record<string, number>> = {};
  const notes = new Map<string, Note[]>();
  const copy = (user?: User) => (user ? structuredClone(user) : null);
  const byName = (name: string) => [...users.values()].find((u) => u.username.toLowerCase() === name.toLowerCase());

  return {
    saveNote: async (userId, input, id) => {
      const list = notes.get(userId) ?? [];
      const now = new Date();
      if (id) {
        const found = list.find((n) => n.id === id);
        if (!found) return null;
        Object.assign(found, input, { updatedAt: now });
        return structuredClone(found);
      }
      if (list.length >= MAX_NOTES) return 'limit';
      const note: Note = { ...input, id: `n${++lastId}`, createdAt: now, updatedAt: now };
      notes.set(userId, [note, ...list]);
      return structuredClone(note);
    },
    listNotes: async (userId) =>
      [...(notes.get(userId) ?? [])].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).map(({ images, ...rest }) => ({ ...rest, images: images.length })),
    getNote: async (userId, id) => structuredClone((notes.get(userId) ?? []).find((n) => n.id === id) ?? null),
    removeNote: async (userId, id) => {
      const list = notes.get(userId) ?? [];
      notes.set(userId, list.filter((n) => n.id !== id));
      return list.some((n) => n.id === id);
    },
    hitFunnel: async (day, step) => {
      const row = (funnel[day] ??= {});
      row[step] = (row[step] ?? 0) + 1;
    },
    funnelDays: async (days) => Object.fromEntries(days.filter((day) => funnel[day]).map((day) => [day, { ...funnel[day] }])),
    addQuiz: async (userId, score, total) => {
      if (users.has(userId)) quiz.set(userId, [{ score, total, at: new Date() }, ...(quiz.get(userId) ?? [])].slice(0, MAX_QUIZ));
    },
    quizSummary: async (userId) => summarizeQuiz(quiz.get(userId) ?? []),
    addGame: async (userId, result) => {
      const list = history.get(userId) ?? [];
      if (users.has(userId) && !list.some((g) => g.id === result.id)) history.set(userId, [result, ...list].slice(0, MAX_HISTORY));
    },
    listGames: async (userId) => structuredClone(history.get(userId) ?? []),
    removeGame: async (userId, gameId) => {
      const list = history.get(userId) ?? [];
      history.set(userId, list.filter((g) => g.id !== gameId));
      return list.some((g) => g.id === gameId);
    },
    createGroup: async (name, code, ownerId) => {
      if ([...groups.values()].some((g) => g.code === code)) return null;
      const group = { id: `g${++lastId}`, name, code, ownerId, createdAt: new Date() };
      groups.set(group.id, group);
      return { ...group };
    },
    listGroups: async (ownerId) => [...groups.values()].reverse().filter((g) => !ownerId || g.ownerId === ownerId).map((g) => ({ ...g })),
    findGroup: async (by) => {
      const group = [...groups.values()].find((g) => ('id' in by ? g.id === by.id : g.code === by.code));
      return group ? { ...group } : null;
    },
    removeGroup: async (id) => {
      for (const user of users.values()) if (user.groupId === id) user.groupId = '';
      return groups.delete(id);
    },
    setGroup: async (userId, groupId) => {
      const user = users.get(userId);
      if (user) user.groupId = groupId;
      return !!user;
    },
    groupMembers: async (groupId) =>
      [...users.values()]
        .filter((u) => u.groupId === groupId && u.role !== 'admin')
        .sort((a, b) => b.xp - a.xp)
        .map(({ id, username, firstName, lastName, avatar, xp, done }) => ({ id, username, firstName, lastName, avatar, xp, done: [...done] })),
    touch: async (id) => {
      const user = users.get(id);
      if (user) user.lastSeen = new Date();
    },
    statRows: async () =>
      [...users.values()].map(({ role, done, hints, xp, createdAt, lastSeen, log }) => structuredClone({ role, done, hints, xp, createdAt, lastSeen, log })),
    updateProfile: async (id, patch) => {
      const user = users.get(id);
      if (!user) return null;
      const owner = patch.username ? byName(patch.username) : undefined;
      if (owner && owner.id !== id) return 'taken';
      Object.assign(user, patch);
      return copy(user) as User;
    },
    setPassword: async (id, passwordHash) => {
      const user = users.get(id);
      if (user) Object.assign(user, { passwordHash, sessionVersion: user.sessionVersion + 1 });
      return copy(user);
    },
    list: async (limit) => [...users.values()].reverse().slice(0, limit).map((u) => structuredClone(u)),
    count: async () => users.size,
    countAbove: async (xp) => [...users.values()].filter((u) => u.xp > xp).length,
    resetProgress: async (id) => {
      const user = users.get(id);
      if (user) Object.assign(user, { done: [], hints: {}, xp: 0, log: [] });
      return !!user;
    },
    setDaily: async (id, day, at) => {
      const user = users.get(id);
      if (user) user.daily = { day, at };
    },
    topDaily: async (day, limit) =>
      [...users.values()]
        .filter((u) => u.publicProfile && u.role !== 'admin' && u.daily?.day === day)
        .sort((a, b) => a.daily!.at.getTime() - b.daily!.at.getTime())
        .slice(0, limit)
        .map((u) => ({ username: u.username, at: u.daily!.at })),
    topPublic: async (limit) =>
      [...users.values()]
        .filter((u) => u.publicProfile && u.role !== 'admin')
        .sort((a, b) => b.xp - a.xp)
        .slice(0, limit)
        .map(({ username, xp }) => ({ username, xp })),
    remove: async (id) => users.delete(id),
    setRole: async (name, role) => {
      const user = byName(name);
      if (user) users.get(user.id)!.role = role;
      return !!user;
    },
    ready: () => true,
    findByName: async (name) => copy(byName(name)),
    findById: async (id) => copy(users.get(id)),
    findByProvider: async (oauth) => copy([...users.values()].find((u) => oauth && u.oauth === oauth)),
    create: async (username, passwordHash, oauth = '') => {
      if (byName(username) || (oauth && [...users.values()].some((u) => u.oauth === oauth))) return null;
      const user: User = { id: String(++lastId), username, passwordHash, oauth, role: 'user', sessionVersion: 0, firstName: '', lastName: '', avatar: '', publicProfile: false, lang: '', done: [], hints: {}, xp: 0, groupId: '', createdAt: new Date(), lastSeen: null, log: [] };
      users.set(user.id, user);
      return copy(user);
    },
    addDone: async (id, key) => {
      const user = users.get(id);
      if (user && !user.done.includes(key)) {
        user.done.push(key);
        user.log.push({ key, at: new Date() });
      }
      return copy(user);
    },
    setHint: async (id, key, count) => {
      const user = users.get(id);
      if (user) user.hints[key] = Math.max(user.hints[key] ?? 0, count);
      return copy(user);
    },
    setXp: async (id, xp) => {
      const user = users.get(id);
      if (user) user.xp = xp;
    },
    top: async (limit) =>
      [...users.values()].sort((a, b) => b.xp - a.xp).slice(0, limit).map(({ username, xp }) => ({ username, xp })),
  };
}
