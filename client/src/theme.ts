import { useSyncExternalStore } from 'react';

// Qorong'i (asosiy) va yorug' rejim. Tanlov shu brauzerda eslab qolinadi.
export type Theme = 'dark' | 'light';
const KEY = 'theme';
const listeners = new Set<() => void>();

let current: Theme = 'dark';
try {
  if (localStorage.getItem(KEY) === 'light') current = 'light';
} catch {
  // Xotira yopiq: qorong'i rejim qoladi
}

function apply() {
  document.documentElement.dataset.theme = current;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', current === 'light' ? '#f3f7f5' : '#0d1117');
}
apply();

export function toggleTheme() {
  current = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(KEY, current);
  } catch {
    // Saqlanmasa ham shu sahifada ishlaydi
  }
  apply();
  listeners.forEach((listener) => listener());
}

export const useTheme = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );

/** Yo'nalish ranglari qora fon uchun tanlangan: yorug' rejimda o'qilishi uchun to'qlashtiriladi */
export const tint = (color: string) => `color-mix(in srgb, ${color} var(--tint), black)`;
