// Jonli o'yindagi qahramonlar. Server ham shu ro'yxat bo'yicha tekshiradi
export const icons = ['🐧', '🦊', '🐱', '🐼', '🦁', '🐸', '🦉', '🐙', '🐉', '🦄', '🤖', '👾', '👻', '🥷', '🧙', '🕵️'];
export const colors = ['#39ff88', '#22d3ee', '#a78bfa', '#facc15', '#fb923c', '#f87171', '#f472b6', '#60a5fa'];

export type Look = { icon: number; color: number };

export const randomLook = (): Look => ({ icon: Math.floor(Math.random() * icons.length), color: Math.floor(Math.random() * colors.length) });

const within = (value: unknown, list: unknown[]) => Number.isInteger(value) && (value as number) >= 0 && (value as number) < list.length;

/** Noto'g'ri qiymat o'rniga tasodifiy ko'rinish beriladi */
export function cleanLook(value: unknown): Look {
  const { icon, color } = (value ?? {}) as Partial<Look>;
  const fallback = randomLook();
  return { icon: within(icon, icons) ? icon! : fallback.icon, color: within(color, colors) ? color! : fallback.color };
}
