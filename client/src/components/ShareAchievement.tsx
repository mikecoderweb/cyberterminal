import { useTranslation } from 'react-i18next';
import { SITE } from '../seo';

/** Yutuqni ulashish: tayyor matn + sayt havolasi. Hech qanday shaxsiy ma'lumot yuborilmaydi */
export default function ShareAchievement({ text, className = '' }: { text: string; className?: string }) {
  const { t } = useTranslation();
  const url = `${SITE}/?utm_source=share`;
  const enc = encodeURIComponent;
  const links: [string, string][] = [
    ['Telegram', `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`],
    ['X', `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`],
  ];
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="text-sm text-muted">{t('share.label')}:</span>
      {links.map(([name, href]) => (
        <a key={name} href={href} target="_blank" rel="noreferrer noopener" className="btn btn-secondary !px-3 !py-1.5 text-sm">{name}</a>
      ))}
      {'share' in navigator && (
        <button type="button" onClick={() => void navigator.share({ text, url }).catch(() => undefined)} className="btn btn-secondary !px-3 !py-1.5 text-sm">
          {t('profile.share')}
        </button>
      )}
    </div>
  );
}
