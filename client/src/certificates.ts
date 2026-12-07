import type { TFunction } from 'i18next';
import type { Profile } from './account';
import { downloadPdf, makeCertificate, type CertificateText } from './certificate';
import { ranks, xpOf } from './game';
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
