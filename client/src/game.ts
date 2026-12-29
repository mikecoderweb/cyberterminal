import { levels, type Challenge, type Group, type Lesson } from './content/recruit';
import { retired } from './content/missions';
import { careers } from './content/careers';
import { score, type Progress } from './progress';
import { OS_LIST, type OS } from './terminal/shell';

export const LESSON_XP = 20;
const systems: readonly OS[] = OS_LIST;

/** Linux id'lari avvalgi progress bilan mos qolishi uchun prefikssiz */
export const keyOf = (os: OS, id: string) => (os === 'linux' ? id : `${os}:${id}`);

/** Bo'limlar: darslar, so'ng shu mavzudagi challenge'lar. Qulflar ham shu tartib bo'yicha */
export function sectionsOf(os: OS) {
  const { lessons, challenges, plan } = levels[os];
  const sections: { id: 'basics' | Group; entries: (Lesson | Challenge)[] }[] = [];
  for (const lesson of lessons) {
    const id = lesson.group ?? 'basics';
    const last = sections[sections.length - 1];
    if (last?.id === id) last.entries.push(lesson);
    else sections.push({ id, entries: [lesson] });
  }
  for (const section of sections)
    for (const id of plan[section.id] ?? []) section.entries.push(challenges.find((c) => c.id === id)!);
  return sections;
}

/** Telegram'dagi 30 kunlik challenge havolalari: şu flaglar darslarsiz ham oçiq */
export const openFlags = new Set(
  ('linux:hunt crypto:cracker crypto:decode forensics:disguised forensics:author forensics:payload web:recon web:bypass web:otherorder ' +
    'soc:bruteforce soc:injection soc:flood netdef:scanner netdef:cleartext netdef:exfil ssh:jump ssh:locked ir:identify ir:contain ir:breach ir:cleanup ' +
    'nmap:recon nmap:hidden nmap:leak osint:txtrecord sql:notes hydra:weakssh appsec:fixxss machine:userflag machine:rootflag').split(' '),
);

/** Ochiq flagga darslarni ötmay kelgan: oldidagi dars hali bajarilmagan */
export function skippedAhead(os: OS, id: string, done: string[]) {
  const entries = sectionsOf(os).flatMap((s) => s.entries);
  const lesson = entries.slice(0, entries.findIndex((e) => e.id === id)).reverse().find((e) => !('points' in e));
  return !!lesson && !done.includes(keyOf(os, lesson.id));
}

/** Vazifa oldingisi bajarilgach ochiladi; dars uchun oldingi darsning o'zi yetadi (challenge yo'lni to'smaydi). Klient ham, server ham shu qoidadan foydalanadi (admin bundan mustasno) */
export function isUnlocked(os: OS, id: string, done: string[]) {
  const entries = sectionsOf(os).flatMap((s) => s.entries);
  const ids = entries.map((e) => e.id);
  const index = ids.indexOf(id);
  // Cyber Core: bölimlar mustaqil, har birining birinçi darsi oçiq
  if (os === 'core' && sectionsOf(os).some((s) => s.entries[0].id === id)) return true;
  if (index < 0) return done.includes(keyOf(os, id));
  if (openFlags.has(`${os}:${id}`) || index === 0 || done.includes(keyOf(os, id))) return true;
  // Darslarsiz yechilgan oçiq flag keyingi vazifani oçib yubormaydi
  const prev = ids[index - 1];
  if (done.includes(keyOf(os, prev)) && !(openFlags.has(`${os}:${prev}`) && skippedAhead(os, prev, done))) return true;
  if ('points' in entries[index]) return false;
  const lesson = entries.slice(0, index).reverse().find((e) => !('points' in e));
  return !!lesson && done.includes(keyOf(os, lesson.id));
}

/** Davom etiladigan vazifa: oxirgi yechilgan darsdan keyingisi, shunda o'tkazib yuborilgan challenge oldinga to'sqinlik qilmaydi */
export function nextTask(os: OS, done: string[]) {
  const entries = sectionsOf(os).flatMap((s) => s.entries);
  const solved = (id: string) => done.includes(keyOf(os, id));
  const last = entries.reduce((found, e, i) => (!('points' in e) && solved(e.id) ? i : found), -1);
  return entries.find((e, i) => i > last && !solved(e.id) && isUnlocked(os, e.id, done)) ?? entries.find((e) => !solved(e.id));
}

export function countOf(progress: Progress, os: OS) {
  const entries = sectionsOf(os).flatMap((s) => s.entries);
  return { done: entries.filter((e) => progress.done.includes(keyOf(os, e.id))).length, total: entries.length };
}

export function xpOf(progress: Progress) {
  // Birlashtirilgan eski darslar uchun olingan XP yo'qolmaydi (faqat Linux kalitlari)
  let xp = retired.filter((id) => progress.done.includes(id)).length * LESSON_XP;
  for (const os of systems) {
    for (const lesson of levels[os].lessons) if (progress.done.includes(keyOf(os, lesson.id))) xp += LESSON_XP;
    for (const c of levels[os].challenges) {
      const key = keyOf(os, c.id);
      if (progress.done.includes(key)) xp += score(c.points, progress.hints[key] ?? 0);
    }
  }
  return xp;
}

export const ranks = [
  { id: 'recruit', from: 0 },
  { id: 'operator', from: 100 },
  { id: 'admin', from: 300 },
  { id: 'network', from: 600 },
  { id: 'defender', from: 1100 },
  { id: 'hunter', from: 2000 },
] as const;

export function rankOf(xp: number) {
  const index = ranks.reduce((found, rank, i) => (xp >= rank.from ? i : found), 0);
  const next = ranks[index + 1];
  const percent = next ? ((xp - ranks[index].from) / (next.from - ranks[index].from)) * 100 : 100;
  return { index, id: ranks[index].id, next, percent };
}

export function badgesOf(progress: Progress) {
  const counts = systems.map((os) => countOf(progress, os).done);
  // "Barcha tizimlar" nishoni faqat terminal tizimlari uchun (Git va Bash alohida yo'nalishlar)
  const shells = systems.filter((os) => os !== 'git' && os !== 'bash' && os !== 'docker' && os !== 'nmap' && os !== 'sql' && os !== 'regex' && os !== 'ssh' && os !== 'soc' && os !== 'web' && os !== 'crypto' && os !== 'forensics' && os !== 'hardening' && os !== 'netdef' && os !== 'ir' && os !== 'cloud' && os !== 'python' && os !== 'netbasics' && os !== 'k8s' && os !== 'npm' && os !== 'osint' && os !== 'webfuzz' && os !== 'hydra' && os !== 'burp' && os !== 'owasp' && os !== 'wazuh' && os !== 'metasploit' && os !== 'appsec' && os !== 'machine' && os !== 'wifi' && os !== 'ddos' && os !== 'mitm' && os !== 'mitre' && os !== 'arsenal' && os !== 'core');
  const total = counts.reduce((a, b) => a + b, 0);
  const has = (id: string) => systems.some((os) => progress.done.includes(keyOf(os, id)));
  const trackFull = (os: OS) => { const c = countOf(progress, os); return c.total > 0 && c.done === c.total; };
  const fullTracks = systems.filter(trackFull).length;
  const xp = xpOf(progress);
  return [
    { id: 'first', icon: '🚀', earned: total >= 1 },
    { id: 'ten', icon: '⚡', earned: total >= 10 },
    { id: 'fifty', icon: '🔥', earned: total >= 50 },
    { id: 'hundred', icon: '💯', earned: total >= 100 },
    { id: 'section', icon: '🧩', earned: systems.some((os) => sectionsOf(os).some((s) => s.entries.every((e) => progress.done.includes(keyOf(os, e.id))))) },
    { id: 'challenge', icon: '🛡️', earned: ['base', 'cleanup', 'hunt'].some(has) },
    { id: 'flag', icon: '🚩', earned: has('hunt') },
    { id: 'track', icon: '🎯', earned: fullTracks >= 1 },
    { id: 'fiveTracks', icon: '🏅', earned: fullTracks >= 5 },
    { id: 'career', icon: '👔', earned: careers.some((c) => c.tracks.every(trackFull)) },
    { id: 'xp500', icon: '⭐', earned: xp >= 500 },
    { id: 'xp2000', icon: '🌟', earned: xp >= 2000 },
    { id: 'all', icon: '🌐', earned: shells.every((os) => countOf(progress, os).done > 0) },
  ];
}
