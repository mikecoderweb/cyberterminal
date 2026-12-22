import { Schema, model } from 'mongoose';

const schema = new Schema(
  {
    username: { type: String, required: true },
    // Katta-kichik harf farqisiz takrorlanmaslik uchun
    nameKey: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    // Faqat Google/GitHub akkauntlarida bo'ladi (sparse: bo'sh qolganlar takror hisoblanmaydi)
    oauth: { type: String, index: { unique: true, sparse: true } },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    sessionVersion: { type: Number, default: 0 },
    firstName: { type: String, default: '' },
    lastName: { type: String, default: '' },
    avatar: { type: String, default: '' },
    publicProfile: { type: Boolean, default: false },
    // Tanlangan interfeys tili; bo'sh = hali tanlanmagan
    lang: { type: String, default: '' },
    done: { type: [String], default: [] },
    hints: { type: Schema.Types.Mixed, default: {} },
    xp: { type: Number, default: 0, index: true },
    groupId: { type: String, default: '', index: true },
    lastSeen: { type: Date, default: null },
    // Oxirgi yechilgan kunlik topshiriq: kun raqami va vaqti
    daily: { day: { type: Number, index: true }, at: Date },
    // select: false — har so'rovda tarix o'qilmasin
    games: {
      type: [{ _id: false, id: String, name: String, host: String, os: String, place: Number, players: Number, score: Number, correct: Number, total: Number, at: Date }],
      default: [],
      select: false,
    },
    log: { type: [{ _id: false, key: String, at: Date }], default: [] },
  },
  { timestamps: true, minimize: false },
);

export const UserModel = model('User', schema);
