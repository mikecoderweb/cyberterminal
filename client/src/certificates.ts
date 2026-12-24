import type { TFunction } from 'i18next';
import type { Profile } from './account';
import { downloadPdf, makeCertificate, type CertificateText } from './certificate';
import { countOf, ranks, sectionsOf, xpOf } from './game';
import { levels } from './content/recruit';
import { careers, type CareerId } from './content/careers';
import { systems } from './systems';
import type { OS } from './terminal/shell';
import type { Progress } from './progress';
import { SITE } from './seo';

export type CertificateOwner = { name: string; xp: number; tasks: number; qr: string; issued?: string | null; seed?: string };

/** Olingan sertifikatda talab bajarilgan kun (Toşkent vaqti), namunada — bugun */
const dated = (lang: string, { issued, seed }: CertificateOwner) => ({
  date: issued === null ? '—' : (issued ? new Date(issued) : new Date()).toLocaleDateString(lang, { timeZone: 'Asia/Tashkent' }),
  seed,
});

/** Akkauntdagi haqiqiy natija: ism, XP, bajarilgan vazifalar va profil havolasi */
export function ownerOf(user: Profile, progress: Progress): CertificateOwner {
  return {
    name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username,
    xp: xpOf(progress),
    tasks: progress.done.length,
    qr: user.publicProfile ? `${SITE}/u/${user.username}` : SITE,
  };
}

/** Namuna uchun: tanlangan darajaga mos o'ylab topilgan ko'rsatkichlar */
export function sampleOwner(t: TFunction, index: number): CertificateOwner {
  const from = ranks[index].from;
  return { name: t('profile.certSampleName'), xp: from, tasks: Math.max(1, Math.round(from / 8)), qr: SITE };
}

/** Olinmagan daraja namunasi: foydalanuvchining ismi, lekin shu daraja talabiga mos ko'rsatkichlar */
export function lockedOwner(owner: CertificateOwner, index: number): CertificateOwner {
  return { ...owner, xp: ranks[index].from, tasks: Math.max(owner.tasks, Math.round(ranks[index].from / 8)) };
}

/** Berilgan til va daraja uchun sertifikat matni; `sample` bo'lsa "NAMUNA" belgisi qo'shiladi */
export function certificateText(t: TFunction, lang: string, index: number, owner: CertificateOwner, sample = false): CertificateText {
  const id = ranks[index].id;
  return {
    title: t('profile.certTitle'),
    presented: t('profile.certPresented'),
    name: owner.name,
    reached: t('profile.certReached'),
    rank: t(`levels.${id}.name`),
    skills: t(`levels.${id}.about`),
    rankIndex: index,
    ladder: ranks.map((r) => t(`levels.${r.id}.name`)),
    xp: t('profile.certXp', { xp: owner.xp }),
    stats: [
      { label: t('profile.certTasks'), value: String(owner.tasks) },
      { label: t('profile.certXpLabel'), value: String(owner.xp) },
      { label: t('profile.certLevel'), value: `${index + 1}/${ranks.length}` },
    ],
    qr: owner.qr,
    qrLabel: t('profile.certScan'),
    dateLabel: t('profile.certDate'),
    ...dated(lang, owner),
    siteLabel: t('profile.certPlatform'),
    site: 'cyberterminal.uz',
    sample: sample ? t('profile.certSample') : undefined,
  };
}

/** Haqiqiy sertifikatni PDF qilib yuklaydi */
export async function saveCertificate(t: TFunction, lang: string, index: number, owner: CertificateOwner, username: string) {
  const bytes = await makeCertificate(certificateText(t, lang, index, owner));
  downloadPdf(bytes, `cyberterminal-${username}-${ranks[index].id}-${lang}.pdf`);
}

// ---------- Yo'nalish sertifikatlari ----------

export type TrackOwner = CertificateOwner & { os: OS; done: number; total: number };

/** Yo'nalishdagi hamma vazifa bajarilganmi */
export const trackDone = (progress: Progress, os: OS) => {
  const { done, total } = countOf(progress, os);
  return total > 0 && done === total;
};

/** Haqiqiy natija: shu yo'nalishdagi bajarilgan vazifalar */
export function trackOwnerOf(user: Profile, progress: Progress, os: OS): TrackOwner {
  const { done, total } = countOf(progress, os);
  return { ...ownerOf(user, progress), os, done, total };
}

/** Namuna: ism uydirma, yo'nalish to'liq bajarilgandek */
export function trackSampleOwner(t: TFunction, os: OS): TrackOwner {
  const { total } = countOf({ done: [], hints: {} }, os);
  return { name: t('profile.certSampleName'), xp: 0, tasks: total, qr: SITE, os, done: total, total };
}

/** Tugallanmagan yo'nalish namunasi: foydalanuvchining ismi, lekin to'liq natija bilan */
export function trackLockedOwner(owner: TrackOwner): TrackOwner {
  return { ...owner, done: owner.total, tasks: owner.total };
}

const trackIndex = (os: OS) => systems.findIndex((s) => s.id === os);

/** Yo'nalish sertifikati matni: bo'limlar zinada, buyruqlar teg sifatida */
export function trackCertificateText(t: TFunction, lang: string, owner: TrackOwner, sample = false): CertificateText {
  const system = systems.find((s) => s.id === owner.os)!;
  const sections = sectionsOf(owner.os);
  const commands = [...new Set(levels[owner.os].lessons.map((l) => l.command))].slice(0, 9);
  return {
    title: t('profile.trackCertTitle'),
    presented: t('profile.certPresented'),
    name: owner.name,
    reached: t('profile.trackCertReached'),
    rank: system.name,
    skills: commands.join(', '),
    rankIndex: trackIndex(owner.os) % ranks.length,
    ladder: sections.map((s) => t(`groups.${s.id}`)),
    current: sections.length - 1,
    medal: '✓',
    xp: t('profile.trackCertDone', { n: owner.total }),
    stats: [
      { label: t('profile.certTasks'), value: `${owner.done}/${owner.total}` },
      { label: t('profile.trackCertSections'), value: String(sections.length) },
      { label: t('profile.trackCertTrack'), value: system.name },
    ],
    qr: owner.qr,
    qrLabel: t('profile.certScan'),
    dateLabel: t('profile.certDate'),
    ...dated(lang, owner),
    siteLabel: t('profile.certPlatform'),
    site: 'cyberterminal.uz',
    sample: sample ? t('profile.certSample') : undefined,
  };
}

export async function saveTrackCertificate(t: TFunction, lang: string, owner: TrackOwner, username: string) {
  const bytes = await makeCertificate(trackCertificateText(t, lang, owner));
  downloadPdf(bytes, `cyberterminal-${username}-${owner.os}-${lang}.pdf`);
}

// ---------- Kasb yo'li sertifikati ----------

export type CareerOwner = CertificateOwner & { career: CareerId; done: number; total: number };

/** Yo'ldagi hamma yo'nalishlar bo'yicha bajarilgan vazifalar */
export function careerOwnerOf(user: Profile, progress: Progress, career: CareerId): CareerOwner {
  const counts = careers.find((c) => c.id === career)!.tracks.map((os) => countOf(progress, os));
  const sum = (key: 'done' | 'total') => counts.reduce((total, count) => total + count[key], 0);
  return { ...ownerOf(user, progress), career, done: sum('done'), total: sum('total') };
}

export function careerCertificateText(t: TFunction, lang: string, owner: CareerOwner, sample = false): CertificateText {
  const index = careers.findIndex((c) => c.id === owner.career);
  const tracks = careers[index].tracks.map((os) => systems.find((s) => s.id === os)!.name);
  const name = t(`careers.${owner.career}.name`);
  return {
    title: t('careers.certTitle'),
    presented: t('profile.certPresented'),
    name: owner.name,
    reached: t('careers.certReached'),
    rank: name,
    skills: tracks.join(', '),
    rankIndex: (3 + index) % ranks.length,
    ladder: tracks,
    current: tracks.length - 1,
    medal: '✓',
    xp: t('profile.trackCertDone', { n: owner.total }),
    stats: [
      { label: t('profile.certTasks'), value: `${owner.done}/${owner.total}` },
      { label: t('careers.certTracks'), value: String(tracks.length) },
      { label: t('profile.certXpLabel'), value: String(owner.xp) },
    ],
    qr: owner.qr,
    qrLabel: t('profile.certScan'),
    dateLabel: t('profile.certDate'),
    ...dated(lang, owner),
    siteLabel: t('profile.certPlatform'),
    site: 'cyberterminal.uz',
    sample: sample ? t('profile.certSample') : undefined,
  };
}

export async function saveCareerCertificate(t: TFunction, lang: string, owner: CareerOwner, username: string) {
  const bytes = await makeCertificate(careerCertificateText(t, lang, owner));
  downloadPdf(bytes, `cyberterminal-${username}-${owner.career}-${lang}.pdf`);
}

export function careerSampleOwner(t: TFunction, career: CareerId): CareerOwner {
  const { total } = careerOwnerOf({ username: '' } as Profile, { done: [], hints: {} }, career);
  return { name: t('profile.certSampleName'), xp: total * 10, tasks: total, qr: SITE, career, done: total, total };
}

/** Tugallanmagan kasb yo'li namunasi: foydalanuvchining ismi, lekin to'liq natija bilan */
export function careerLockedOwner(owner: CareerOwner): CareerOwner {
  return { ...owner, done: owner.total, tasks: owner.total, xp: Math.max(owner.xp, owner.total * 10) };
}

// ---------- Profil uchun ro'yxat ----------

/** Bitta sertifikat va unga qancha qolgani. Darajada o'lchov XP, qolganlarida vazifalar soni */
export type CertificateItem = { done: number; total: number; earned: boolean } & (
  | { kind: 'rank'; id: number }
  | { kind: 'track'; id: OS }
  | { kind: 'career'; id: CareerId }
);

/** Hamma sertifikat o'rniga: olinganlari va har turdan eng yaqin bittasi */
export function certificateGoals(progress: Progress): { earned: CertificateItem[]; next: CertificateItem[] } {
  const xp = xpOf(progress);
  const item = <T extends object>(base: T, done: number, total: number) => ({ ...base, done: Math.min(done, total), total, earned: done >= total });
  const rankItems: CertificateItem[] = ranks.slice(1).map((rank, i) => item({ kind: 'rank' as const, id: i + 1 }, xp, rank.from));
  const trackItems: CertificateItem[] = systems.map((s) => {
    const { done, total } = countOf(progress, s.id);
    return item({ kind: 'track' as const, id: s.id }, done, total);
  });
  const careerItems: CertificateItem[] = careers.map((c) => {
    const counts = c.tracks.map((os) => countOf(progress, os));
    return item({ kind: 'career' as const, id: c.id }, counts.reduce((n, x) => n + x.done, 0), counts.reduce((n, x) => n + x.total, 0));
  });
  // Teng bo'lsa ro'yxatdagi birinchisi
  const closest = (items: CertificateItem[]) => items.filter((i) => !i.earned).sort((a, b) => b.done / b.total - a.done / a.total)[0];
  const groups = [rankItems, trackItems, careerItems];
  return { earned: groups.flat().filter((i) => i.earned), next: groups.map(closest).filter(Boolean) };
}

/** LinkedIn "Licenses & Certifications" formasini oldindan to'ldirgan havola (foydalanuvchi o'zi bosadi) */
export function linkedInUrl(name: string, owner: CertificateOwner): string {
  const now = owner.issued ? new Date(owner.issued) : new Date();
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name,
    organizationName: 'CyberTerminal',
    issueYear: String(now.getFullYear()),
    issueMonth: String(now.getMonth() + 1),
    certUrl: owner.qr,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}
