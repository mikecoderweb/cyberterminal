import mongoose, { isValidObjectId } from 'mongoose';
import { GroupModel } from '../models/group';
import { NoteModel } from '../models/note';
import { FunnelModel } from '../models/funnel';
import { QuizModel } from '../models/quiz';
import { UserModel } from '../models/user';
import { MAX_HISTORY, MAX_NOTES, MAX_QUIZ, summarizeQuiz, type GameResult, type Note, type Group, type Store, type User } from './types';

type GroupRow = { _id: unknown; name: string; code: string; ownerId?: string; createdAt: Date };
const toGroup = (row: GroupRow | null): Group | null => row && { id: String(row._id), name: row.name, code: row.code, ownerId: row.ownerId ?? '', createdAt: row.createdAt };

type Row = {
  oauth?: string;
  _id: unknown;
  username: string;
  passwordHash: string;
  role?: 'user' | 'admin';
  sessionVersion?: number;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  publicProfile?: boolean;
  lang?: string;
  done: string[];
  hints?: Record<string, number>;
  xp: number;
  createdAt: Date;
  groupId?: string;
  lastSeen?: Date | null;
  log?: { key: string; at: Date }[];
};

const toUser = (row: Row | null): User | null =>
  row && {
    id: String(row._id),
    username: row.username,
    passwordHash: row.passwordHash,
    oauth: row.oauth ?? '',
    role: row.role ?? 'user',
    sessionVersion: row.sessionVersion ?? 0,
    firstName: row.firstName ?? '',
    lastName: row.lastName ?? '',
    avatar: row.avatar ?? '',
    publicProfile: row.publicProfile ?? false,
    lang: row.lang ?? '',
    done: [...row.done],
    hints: { ...(row.hints ?? {}) },
    xp: row.xp,
    createdAt: row.createdAt,
    groupId: row.groupId ?? '',
    lastSeen: row.lastSeen ?? null,
    log: (row.log ?? []).map(({ key, at }) => ({ key, at })),
  };

type NoteRow = { _id: unknown; title: string; body: string; track?: string; lesson?: string; images?: string[]; createdAt: Date; updatedAt: Date };
const toNote = (row: NoteRow): Note => ({ id: String(row._id), title: row.title, body: row.body, track: row.track ?? '', lesson: row.lesson ?? '', images: row.images ?? [], createdAt: row.createdAt, updatedAt: row.updatedAt });

export const mongoStore: Store = {
  saveNote: async (userId, input, id) => {
    if (id) {
      if (!isValidObjectId(id)) return null;
      const row = await NoteModel.findOneAndUpdate({ _id: id, userId }, { $set: input }, { new: true }).lean<NoteRow | null>();
      return row ? toNote(row) : null;
    }
    if ((await NoteModel.countDocuments({ userId })) >= MAX_NOTES) return 'limit';
    return toNote((await NoteModel.create({ userId, ...input })).toObject() as NoteRow);
  },
  listNotes: async (userId) => {
    const rows = await NoteModel.find({ userId }).sort({ updatedAt: -1 }).limit(MAX_NOTES).lean<NoteRow[]>();
    return rows.map((row) => {
      const { images, ...rest } = toNote(row);
      return { ...rest, images: images.length };
    });
  },
  getNote: async (userId, id) => {
    if (!isValidObjectId(id)) return null;
    const row = await NoteModel.findOne({ _id: id, userId }).lean<NoteRow | null>();
    return row ? toNote(row) : null;
  },
  removeNote: async (userId, id) => isValidObjectId(id) && (await NoteModel.deleteOne({ _id: id, userId })).deletedCount > 0,
  hitFunnel: async (day, step) => {
    await FunnelModel.updateOne({ day, step }, { $inc: { count: 1 } }, { upsert: true });
  },
  funnelDays: async (days) => {
    const rows = await FunnelModel.find({ day: { $in: days } }).lean<{ day: string; step: string; count: number }[]>();
    const out: Record<string, Record<string, number>> = {};
    for (const { day, step, count } of rows) (out[day] ??= {})[step] = count;
    return out;
  },
  addQuiz: async (userId, score, total) => {
    if (!isValidObjectId(userId)) return;
    await QuizModel.create({ userId, score, total });
    const extra = await QuizModel.find({ userId }).sort({ at: -1 }).skip(MAX_QUIZ).select('_id').lean();
    if (extra.length) await QuizModel.deleteMany({ _id: { $in: extra.map((row) => row._id) } });
  },
  quizSummary: async (userId) => {
    if (!isValidObjectId(userId)) return summarizeQuiz([]);
    const rows = await QuizModel.find({ userId }).sort({ at: -1 }).limit(MAX_QUIZ).lean<{ score: number; total: number; at: Date }[]>();
    return summarizeQuiz(rows.map(({ score, total, at }) => ({ score, total, at })));
  },
  addGame: async (userId, result) => {
    if (!isValidObjectId(userId)) return;
    await UserModel.updateOne({ _id: userId, 'games.id': { $ne: result.id } }, { $push: { games: { $each: [result], $position: 0, $slice: MAX_HISTORY } } });
  },
  listGames: async (userId) => {
    if (!isValidObjectId(userId)) return [];
    const row = await UserModel.findById(userId).select('games').lean<{ games?: GameResult[] }>();
    return row?.games ?? [];
  },
  removeGame: async (userId, gameId) => isValidObjectId(userId) && (await UserModel.updateOne({ _id: userId }, { $pull: { games: { id: gameId } } })).modifiedCount > 0,
  createGroup: async (name, code, ownerId) => {
    try {
      return toGroup((await GroupModel.create({ name, code, ownerId })).toObject() as unknown as GroupRow);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return null;
      throw error;
    }
  },
  listGroups: async (ownerId) => (await GroupModel.find(ownerId ? { ownerId } : {}).sort({ createdAt: -1 }).lean<GroupRow[]>()).map((row) => toGroup(row)!),
  findGroup: async (by) => {
    if ('id' in by) return isValidObjectId(by.id) ? toGroup(await GroupModel.findById(by.id).lean<GroupRow>()) : null;
    return toGroup(await GroupModel.findOne({ code: by.code }).lean<GroupRow>());
  },
  removeGroup: async (id) => {
    if (!isValidObjectId(id)) return false;
    await UserModel.updateMany({ groupId: id }, { groupId: '' });
    return (await GroupModel.deleteOne({ _id: id })).deletedCount > 0;
  },
  setGroup: async (userId, groupId) => isValidObjectId(userId) && (await UserModel.updateOne({ _id: userId }, { groupId })).matchedCount > 0,
  groupMembers: async (groupId) =>
    (await UserModel.find({ groupId, role: { $ne: 'admin' } }, { username: 1, firstName: 1, lastName: 1, avatar: 1, xp: 1, done: 1 }).sort({ xp: -1, createdAt: 1 }).limit(200).lean<Row[]>()).map((row) => ({
      id: String(row._id),
      username: row.username,
      firstName: row.firstName ?? '',
      lastName: row.lastName ?? '',
      avatar: row.avatar ?? '',
      xp: row.xp,
      done: [...row.done],
    })),
  touch: async (id) => {
    await UserModel.updateOne({ _id: id }, { lastSeen: new Date() }, { timestamps: false });
  },
  statRows: async () =>
    (await UserModel.find({}, { role: 1, done: 1, hints: 1, xp: 1, createdAt: 1, lastSeen: 1, log: 1 }).lean<Row[]>()).map((row) => ({
      role: row.role ?? 'user',
      done: row.done,
      hints: row.hints ?? {},
      xp: row.xp,
      createdAt: row.createdAt,
      lastSeen: row.lastSeen ?? null,
      log: row.log ?? [],
    })),
  updateProfile: async (id, patch) => {
    if (!isValidObjectId(id)) return null;
    const update = patch.username ? { ...patch, nameKey: patch.username.toLowerCase() } : patch;
    try {
      return toUser(await UserModel.findByIdAndUpdate(id, update, { new: true }).lean<Row>());
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return 'taken';
      throw error;
    }
  },
  setPassword: async (id, passwordHash) =>
    isValidObjectId(id) ? toUser(await UserModel.findByIdAndUpdate(id, { passwordHash, $inc: { sessionVersion: 1 } }, { new: true }).lean<Row>()) : null,
  list: async (limit) => (await UserModel.find().sort({ createdAt: -1 }).limit(limit).lean<Row[]>()).map((row) => toUser(row)!),
  count: () => UserModel.countDocuments(),
  countAbove: (xp) => UserModel.countDocuments({ xp: { $gt: xp } }),
  resetProgress: async (id) => isValidObjectId(id) && (await UserModel.updateOne({ _id: id }, { done: [], hints: {}, xp: 0, log: [] })).matchedCount > 0,
  remove: async (id) => isValidObjectId(id) && (await UserModel.deleteOne({ _id: id })).deletedCount > 0,
  setRole: async (username, role) => (await UserModel.updateOne({ nameKey: username.toLowerCase() }, { role })).matchedCount > 0,
  ready: () => mongoose.connection.readyState === 1,
  findByName: async (name) => toUser(await UserModel.findOne({ nameKey: name.toLowerCase() }).lean<Row>()),
  findById: async (id) => (isValidObjectId(id) ? toUser(await UserModel.findById(id).lean<Row>()) : null),
  findByProvider: async (oauth) => (oauth ? toUser(await UserModel.findOne({ oauth }).lean<Row>()) : null),
  create: async (username, passwordHash, oauth) => {
    try {
      const created = await UserModel.create({ username, nameKey: username.toLowerCase(), passwordHash, ...(oauth && { oauth }) });
      return toUser(created.toObject() as unknown as Row);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return null;
      throw error;
    }
  },
  addDone: async (id, key) => {
    // Shart bilan yozamiz: bir vazifa log'ga ikki marta tushmasin
    await UserModel.updateOne({ _id: id, done: { $ne: key } }, { $push: { done: key, log: { key, at: new Date() } } });
    return toUser(await UserModel.findById(id).lean<Row>());
  },
  // key faqat server ro'yxatidagi vazifa nomi bo'ladi (nuqtasiz)
  setHint: async (id, key, count) => toUser(await UserModel.findByIdAndUpdate(id, { $max: { [`hints.${key}`]: count } }, { new: true }).lean<Row>()),
  setXp: async (id, xp) => {
    await UserModel.updateOne({ _id: id }, { xp });
  },
  setDaily: async (id, day, at) => {
    await UserModel.updateOne({ _id: id }, { daily: { day, at } });
  },
  topDaily: async (day, limit) => {
    const rows = await UserModel.find({ 'daily.day': day, publicProfile: true, role: { $ne: 'admin' } }, { username: 1, daily: 1, _id: 0 }).sort({ 'daily.at': 1 }).limit(limit).lean<{ username: string; daily: { at: Date } }[]>();
    return rows.map(({ username, daily }) => ({ username, at: daily.at }));
  },
  topPublic: async (limit) => {
    const rows = await UserModel.find({ publicProfile: true, role: { $ne: 'admin' } }, { username: 1, xp: 1, _id: 0 }).sort({ xp: -1, createdAt: 1 }).limit(limit).lean<{ username: string; xp: number }[]>();
    return rows.map(({ username, xp }) => ({ username, xp }));
  },
  top: async (limit) => {
    const rows = await UserModel.find({}, { username: 1, xp: 1, _id: 0 }).sort({ xp: -1, createdAt: 1 }).limit(limit).lean<{ username: string; xp: number }[]>();
    return rows.map(({ username, xp }) => ({ username, xp }));
  },
};
