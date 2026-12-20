import { Schema, model } from 'mongoose';

// Anonim voronka: kun va qadam bo'yicha faqat sanoq. Kim ekani saqlanmaydi
const schema = new Schema({
  day: { type: String, required: true },
  step: { type: String, required: true },
  count: { type: Number, default: 0 },
});
schema.index({ day: 1, step: 1 }, { unique: true });

export const FunnelModel = model('FunnelDay', schema);
