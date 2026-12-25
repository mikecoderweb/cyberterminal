export type Role = 'user' | 'admin';
/** Viktorinaning bitta urinishi: akkaunt XP'iga ta'sir qilmaydi */
export type QuizResult = { score: number; total: number; at: Date };
export type QuizSummary = { attempts: number; best: number; average: number; recent: QuizResult[] };
export const MAX_QUIZ = 100;
/** Shaxsiy yozuv: matn, ixtiyoriy rasmlar (JPEG data URL) va qaysi darsda yozilgani */
export type NoteInput = { title: string; body: string; track: string; lesson: string; images: string[] };
export type Note = NoteInput & { id: string; createdAt: Date; updatedAt: Date };
export type NoteSummary = Omit<Note, 'images'> & { images: number };
export const MAX_NOTES = 300;
export const MAX_FEEDBACK_TEXT = 500;
/** Bir akkaunt bir sutkada qoldira oladigan fikrlar soni (spamga qarshi) */
export const MAX_FEEDBACK_DAY = 5;
export type Feedback = { id: string; userId: string; username: string; text: string; createdAt: Date };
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
  /** Sutkalik chegaradan oshsa 'limit' */
  addFeedback(user: { id: string; username: string }, text: string): Promise<Feedback | 'limit'>;
  /** Eng yangisi birinchi */
  listFeedback(limit: number): Promise<Feedback[]>;
  /** userId berilsa faqat o'sha odamning fikri o'chadi (admin uchun berilmaydi) */
  removeFeedback(id: string, userId?: string): Promise<boolean>;
  /** Yangi yozuv (id yo'q) yoki mavjudini yangilaydi; chegaradan oshsa 'limit', topilmasa null */
  saveNote(userId: string, input: NoteInput, id?: string): Promise<Note | 'limit' | null>;
  /** Eng yangisi birinchi; rasmlar o'rniga ularning soni */
  listNotes(userId: string): Promise<NoteSummary[]>;
  getNote(userId: string, id: string): Promise<Note | null>;
  removeNote(userId: string, id: string): Promise<boolean>;
  /** Natija alohida yoziladi; har bir akkauntda oxirgi MAX_QUIZ tasi saqlanadi */
  addQuiz(userId: string, score: number, total: number): Promise<void>;
  quizSummary(userId: string): Promise<QuizSummary>;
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
  setDaily(id: string, day: number, at: Date): Promise<void>;
  topDaily(day: number, limit: number): Promise<{ username: string; at: Date }[]>;
  /** Yangi ro'yxatdan o'tganlar birinchi */
  list(limit: number): Promise<User[]>;
  count(): Promise<number>;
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
