// Kunlik topşiriq: hamma uçun bir xil, sana böyiça (UTC). Server ham şu hisobni işlatadi
import { levels } from './content/recruit';
import { OS_LIST } from './terminal/core';

export function pick<T>(list: T[], seed: number): T {
  return list[((seed * 2654435761) >>> 0) % list.length];
}
export const dayNumber = (now = Date.now()) => Math.floor(now / 86400000);
export const weekNumber = (now = Date.now()) => Math.floor((dayNumber(now) + 3) / 7);

export const allChallenges = () => OS_LIST.flatMap((os) => levels[os].challenges.map((challenge) => ({ os, challenge })));
export const dailyChallenge = (day = dayNumber()) => pick(allChallenges(), day);
