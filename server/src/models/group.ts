import { Schema, model } from 'mongoose';

const schema = new Schema({ name: { type: String, required: true }, code: { type: String, required: true, unique: true }, ownerId: { type: String, default: '', index: true } }, { timestamps: true });

export const GroupModel = model('Group', schema);
