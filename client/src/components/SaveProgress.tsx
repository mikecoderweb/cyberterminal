import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useAccount } from '../account';

const KEY = 'ct-save-dismissed';
/** Mehmon shuncha vazifadan keyin akkaunt ochishga taklif qilinadi (oldin xalaqit bermaymiz) */
export const SAVE_AFTER = 3;

/** Mehmonlikda bir necha vazifa bajargan odamga: progressni saqlash uchun ro'yxatdan o'ting */
export default function SaveProgress() {
  const { t } = useTranslation();
  const { username, progress, ready } = useAccount();
  const { pathname } = useLocation();
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  });
  const count = progress.done.length;
  if (!ready || username || closed || count < SAVE_AFTER || pathname === '/account' || pathname.startsWith('/live')) return null;

  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      // Saqlanmasa shu ochiq sahifada yopiq qoladi
    }
  };

  return (
    <aside role="status" className="fixed right-4 bottom-20 left-4 z-20 rounded-lg border border-neon bg-panel p-4 shadow-lg sm:left-auto sm:max-w-sm lg:bottom-4">
      <p className="font-bold text-neon">{t('save.title')}</p>
      <p className="mt-1 text-sm">{t('save.text', { n: count })}</p>
      <div className="mt-3 flex items-center gap-3">
        <Link to="/account?mode=register" onClick={close} className="btn btn-primary">{t('save.cta')}</Link>
        <button type="button" onClick={close} className="cursor-pointer text-sm text-muted hover:text-neon">{t('save.close')}</button>
      </div>
    </aside>
  );
}
