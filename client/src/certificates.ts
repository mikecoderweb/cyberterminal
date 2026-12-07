import type { TFunction } from 'i18next';
import type { Profile } from './account';
import { downloadPdf, makeCertificate, type CertificateText } from './certificate';
import { countOf, ranks, sectionsOf, xpOf } from './game';
import { levels } from './content/recruit';
import { systems } from './systems';
import type { OS } from './terminal/shell';
import type { Progress } from './progress';
import { SITE } from './seo';

export type CertificateOwner = { name: string; xp: number; tasks: number; qr: string };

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
    date: new Date().toLocaleDateString(lang),
    siteLabel: t('profile.certPlatform'),
    site: 'cyberterminal.onrender.com',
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
    date: new Date().toLocaleDateString(lang),
    siteLabel: t('profile.certPlatform'),
    site: 'cyberterminal.onrender.com',
    sample: sample ? t('profile.certSample') : undefined,
  };
}

export async function saveTrackCertificate(t: TFunction, lang: string, owner: TrackOwner, username: string) {
  const bytes = await makeCertificate(trackCertificateText(t, lang, owner));
  downloadPdf(bytes, `cyberterminal-${username}-${owner.os}-${lang}.pdf`);
}

/** LinkedIn "Licenses & Certifications" formasini oldindan to'ldirgan havola (foydalanuvchi o'zi bosadi) */
export function linkedInUrl(name: string, owner: CertificateOwner): string {
  const now = new Date();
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
