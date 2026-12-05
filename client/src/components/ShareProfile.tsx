import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { drawQr, icons, themes, type Icon, type Theme } from '../qr';

const button = 'cursor-pointer rounded border border-white/20 px-3 py-2 text-sm hover:border-neon';

export default function ShareProfile({ username, avatar }: { username: string; avatar: string }) {
  const { t } = useTranslation();
  const url = `${window.location.origin}/u/${username}`;
  const [qr, setQr] = useState('');
  const [theme, setTheme] = useState<Theme>('matrix');
  const [icon, setIcon] = useState<Icon>('shield');
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  // QR kod brauzerning o'zida chiziladi, havola tashqi xizmatga yuborilmaydi
  useEffect(() => {
    let stale = false;
    if (show) void drawQr(url, username, theme, icon, avatar).then((image) => !stale && setQr(image));
    return () => {
      stale = true;
    };
  }, [show, url, username, theme, icon, avatar]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // http orqali ochilganda clipboard yo'q: matnni belgilab beramiz
      document.querySelector<HTMLInputElement>('#profile-link')?.select();
    }
  };

  return (
    <div className="space-y-3">
      <input id="profile-link" readOnly value={url} aria-label={t('profile.link')} onFocus={(e) => e.target.select()} className="w-full rounded border border-white/15 bg-bg px-3 py-2 font-mono text-sm" />
      <div className="flex flex-wrap gap-2">
        <button onClick={() => void copy()} className={button}>{copied ? `✔ ${t('profile.copied')}` : t('profile.copy')}</button>
        <button onClick={() => setShow(!show)} aria-expanded={show} className={button}>QR</button>
        <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" className={button}>Telegram</a>
        {'share' in navigator && (
          <button onClick={() => void navigator.share({ url, title: 'CyberTerminal' }).catch(() => undefined)} className={button}>{t('profile.share')}</button>
        )}
      </div>
      {show && qr && (
        <div className="flex flex-col items-center gap-3">
          <img src={qr} alt={t('profile.qrAlt')} className="w-full max-w-72 rounded-xl" width={560} height={660} />
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t('profile.color')}>
            {(Object.keys(themes) as Theme[]).map((id) => (
              <button
                key={id}
                onClick={() => setTheme(id)}
                aria-pressed={theme === id}
                aria-label={id}
                title={id}
                className="size-8 cursor-pointer rounded-full border-2 border-transparent aria-pressed:border-white"
                style={{ background: themes[id].accent }}
              />
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t('profile.icon')}>
            {([...Object.keys(icons), ...(avatar ? ['photo'] : [])] as Icon[]).map((id) => (
              <button key={id} onClick={() => setIcon(id)} aria-pressed={icon === id} aria-label={id} className={`${button} aria-pressed:border-neon aria-pressed:text-neon`}>
                {id === 'photo' ? (
                  t('profile.myPhoto')
                ) : (
                  <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden>
                    <path d={icons[id]} fillRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
          </div>
          <a href={qr} download={`${username}-qr.png`} className="text-sm text-muted underline hover:text-neon">{t('profile.downloadQr')}</a>
        </div>
      )}
      {local && <p className="text-xs text-yellow-300">{t('profile.localWarning')}</p>}
    </div>
  );
}
