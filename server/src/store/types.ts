export type Role = 'user' | 'admin';
/** Akkaunt egasining bitta jonli o'yindagi natijasi */
export type GameResult = { id: string; name: string; host: string; os: string; place: number; players: number; score: number; correct: number; total: number; at: Date };
export const MAX_HISTORY = 200;
/** Viktorinaning bitta urinishi: akkaunt XP'iga ta'sir qilmaydi */
export type QuizResult = { score: number; total: number; at: Date };
export type QuizSummary = { attempts: number; best: number; average: number; recent: QuizResult[] };
export const MAX_QUIZ = 100;
/** Shaxsiy yozuv: matn, ixtiyoriy rasmlar (JPEG data URL) va qaysi darsda yozilgani */
export type NoteInput = { title: string; body: string; track: string; lesson: string; images: string[] };
export type Note = NoteInput & { id: string; createdAt: Date; updatedAt: Date };
export type NoteSummary = Omit<Note, 'images'> & { images: number };
export const MAX_NOTES = 300;
export type Group = { id: string; name: string; code: string; ownerId: string; createdAt: Date };
export type User = {
  id: string;
  username: string;
  passwordHash: string;
  /** "google:123" yoki "github:45"; parol bilan ochilgan akkauntda bo'sh */
  oauth: string;
  firstName: string;
  lastName: string;
  /** Kichraytirilgan JPEG, data URL ko'rinishida; bo'sh = rasm yo'q */
  avatar: string;
  /** Faqat yoqilganda profil boshqalarga ko'rinadi */
  publicProfile: boolean;
  /** Tanlangan interfeys tili; bo'sh = hali tanlanmagan */
  lang: string;
  role: Role;
  /** Parol o'zgarganda oshadi va eski sessiyalar bekor bo'ladi */
  sessionVersion: number;
  done: string[];
  hints: Record<string, number>;
  /** Bo'sh = guruhsiz */
  groupId: string;
  xp: number;
  createdAt: Date;
  lastSeen: Date | null;
  /** Qaysi vazifa qachon bajarilgani (analitika uchun) */
  log: { key: string; at: Date }[];
  /** Oxirgi marta qaysi kunning topşirig'ini yeçgani (reyting uçun) */
  daily?: { day: number; at: Date };
};

export type StatRow = Pick<User, 'role' | 'done' | 'hints' | 'xp' | 'createdAt' | 'lastSeen' | 'log'>;

/** Baza amallari bitta interfeys orqali: testlarda xotiradagi nusxa ishlatiladi */
export type ProfilePatch = Partial<Pick<User, 'username' | 'firstName' | 'lastName' | 'avatar' | 'publicProfile' | 'lang'>>;

export interface Store {
  /** Yangi yozuv (id yo'q) yoki mavjudini yangilaydi; chegaradan oshsa 'limit', topilmasa null */
  saveNote(userId: string, input: NoteInput, id?: string): Promise<Note | 'limit' | null>;
  /** Eng yangisi birinchi; rasmlar o'rniga ularning soni */
  listNotes(userId: string): Promise<NoteSummary[]>;
  getNote(userId: string, id: string): Promise<Note | null>;
  removeNote(userId: string, id: string): Promise<boolean>;
  /** Natija alohida yoziladi; har bir akkauntda oxirgi MAX_QUIZ tasi saqlanadi */
  addQuiz(userId: string, score: number, total: number): Promise<void>;
  quizSummary(userId: string): Promise<QuizSummary>;
  /** Bir o'yin bir marta yoziladi; eng eskilari MAX_HISTORY dan oshsa tushib qoladi */
  addGame(userId: string, result: GameResult): Promise<void>;
  /** Eng yangisi birinchi */
  listGames(userId: string): Promise<GameResult[]>;
  removeGame(userId: string, gameId: string): Promise<boolean>;
  /** Kod band bo'lsa null */
  createGroup(name: string, code: string, ownerId: string): Promise<Group | null>;
  /** ownerId berilmasa hammasi (admin uchun) */
  listGroups(ownerId?: string): Promise<Group[]>;
  findGroup(by: { id: string } | { code: string }): Promise<Group | null>;
  /** A'zolar guruhsiz bo'lib qoladi, akkauntlari o'chmaydi */
  removeGroup(id: string): Promise<boolean>;
  setGroup(userId: string, groupId: string): Promise<boolean>;
  /** Guruhdagi o'quvchilar (adminlarsiz), XP bo'yicha kamayib boradi */
  groupMembers(groupId: string): Promise<Pick<User, 'id' | 'username' | 'firstName' | 'lastName' | 'avatar' | 'xp' | 'done'>[]>;
  /** Oxirgi faollik vaqtini yangilaydi */
  touch(id: string): Promise<void>;
  /** Analitika uchun: parol va rasmsiz qisqa yozuvlar */
  statRows(): Promise<StatRow[]>;
  /** Yangi nom band bo'lsa 'taken' */
  updateProfile(id: string, patch: ProfilePatch): Promise<User | 'taken' | null>;
  /** Anonim voronka: shu kun va qadam sanog'ini bittaga oshiradi */
  hitFunnel(day: string, step: string): Promise<void>;
  /** day -> qadam -> son (faqat berilgan kunlar) */
  funnelDays(days: string[]): Promise<Record<string, Record<string, number>>>;
  ready(): boolean;
  findByName(username: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  /** Nom band bo'lsa null */
  /** Ism yoki provayder akkaunti band bo'lsa null */
  create(username: string, passwordHash: string, oauth?: string): Promise<User | null>;
  findByProvider(oauth: string): Promise<User | null>;
  addDone(id: string, key: string): Promise<User | null>;
  setHint(id: string, key: string, count: number): Promise<User | null>;
  setXp(id: string, xp: number): Promise<void>;
  top(limit: number): Promise<{ username: string; xp: number }[]>;
  /** Faqat profilini ochiq qilganlar (adminlarsiz): hammaga ko'rsatiladi */
  setDaily(id: string, day: number, at: Date): Promise<void>;
  topDaily(day: number, limit: number): Promise<{ username: string; at: Date }[]>;
  topPublic(limit: number): Promise<{ username: string; xp: number }[]>;
  /** Yangi ro'yxatdan o'tganlar birinchi */
  list(limit: number): Promise<User[]>;
  count(): Promise<number>;
  countAbove(xp: number): Promise<number>;
  resetProgress(id: string): Promise<boolean>;
  remove(id: string): Promise<boolean>;
  setRole(username: string, role: Role): Promise<boolean>;
  setPassword(id: string, passwordHash: string): Promise<User | null>;
}

/** Eng yangisi birinchi bo'lgan natijalar ro'yxatidan xulosa */
export function summarizeQuiz(list: QuizResult[]): QuizSummary {
  const percent = (r: QuizResult) => (r.total ? (r.score / r.total) * 100 : 0);
  return {
    attempts: list.length,
    best: list.length ? Math.round(Math.max(...list.map(percent))) : 0,
    average: list.length ? Math.round(list.reduce((sum, r) => sum + percent(r), 0) / list.length) : 0,
    recent: list.slice(0, 5).map((r) => ({ score: r.score, total: r.total, at: r.at })),
  };
}
