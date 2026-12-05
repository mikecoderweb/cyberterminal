import bcrypt from 'bcryptjs';

export const validUsername = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_]{3,20}$/.test(value);

// bcrypt 72 baytdan keyingisini hisobga olmaydi
export const validPassword = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72;

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
