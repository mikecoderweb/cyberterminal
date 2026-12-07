import { Schema, model } from 'mongoose';

// Viktorina natijalari alohida to'plamda saqlanadi: akkaunt, XP va sertifikatlarga ta'sir qilmaydi
const schema = new Schema({
  userId: { type: String, required: true, index: true },
  score: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 1 },
  at: { type: Date, default: Date.now },
});

export const QuizModel = model('QuizResult', schema);
