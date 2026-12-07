import { Schema, model } from 'mongoose';

// Shaxsiy yozuvlar (notes): alohida to'plam, akkaunt va progressga ta'sir qilmaydi
const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, default: '' },
    body: { type: String, default: '' },
    // Qaysi yo'nalish va dars/vazifa vaqtida yozilgani (bo'sh bo'lishi mumkin)
    track: { type: String, default: '' },
    lesson: { type: String, default: '' },
    images: { type: [String], default: [] },
  },
  { timestamps: true },
);
schema.index({ userId: 1, updatedAt: -1 });

export const NoteModel = model('Note', schema);
