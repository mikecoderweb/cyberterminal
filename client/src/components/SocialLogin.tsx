import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const names = { google: 'Google', github: 'GitHub' } as const;
const marks = {
  google: <span aria-hidden className="font-bold text-[#4285f4]">G</span>,
  github: <span aria-hidden>🐙</span>,
};

/** Faqat serverda kalitlari sozlangan provayderlar ko'rinadi */
export default function SocialLogin() {
  const { t } = useTranslation();
  const [data, setData] = useState<{ providers: (keyof typeof names)[]; appUrl: string } | null>(null);

  useEffect(() => {
    void fetch('/api/auth/oauth')
      .then(async (response) => response.ok && setData(await response.json()))
      .catch(() => undefined);
  }, []);

  if (!data?.providers.length) return null;
  // Provayder faqat sozlangan manzilga qaytaradi: boshqa manzildan boshlasa kirish tugamaydi
  if (data.appUrl !== window.location.origin) return <p className="text-center text-xs text-muted">{t('auth.socialOnly', { url: data.appUrl })}</p>;

  return (
    <div className="space-y-2">
      <p className="text-center text-xs text-muted">{t('auth.or')}</p>
      {data.providers.map((id) => (
        <a key={id} href={`/api/auth/oauth/${id}/start`} className="flex items-center justify-center gap-2 rounded border border-white/20 py-2 font-bold hover:border-neon">
          {marks[id]} {t('auth.with', { name: names[id] })}
        </a>
      ))}
    </div>
  );
}
