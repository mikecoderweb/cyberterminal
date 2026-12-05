import { randomInt } from 'node:crypto';
import type { Group, Store } from './store/types';

// O'xshash belgilarsiz (0/O, 1/I): doskadan ko'chirish oson bo'lsin
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

export const MAX_OWNED = 5;

export const groupName = (value: unknown) => {
  const clean = typeof value === 'string' ? value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim() : '';
  return clean && clean.length <= 40 ? clean : null;
};

export async function createGroup(store: Store, name: string, ownerId: string): Promise<Group | null> {
  for (let i = 0; i < 5; i++) {
    const group = await store.createGroup(name, newCode(), ownerId);
    if (group) return group;
  }
  return null;
}
