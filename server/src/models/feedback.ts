import { Schema, model } from 'mongoose';

// Sayt haqidagi ochiq fikrlar: alohida to'plam
const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    text: { type: String, required: true },
  },
  { timestamps: true },
);
schema.index({ createdAt: -1 });

export const FeedbackModel = model('Feedback', schema);
