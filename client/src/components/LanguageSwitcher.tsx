import { useTranslation } from 'react-i18next';
import { languages } from '../i18n';

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <div className="field inline-flex p-0.5 font-mono text-xs">
      {languages.map((lang) => (
        <button
          key={lang}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void i18n.changeLanguage(lang)}
          aria-pressed={i18n.language === lang}
          className="cursor-pointer px-3 py-1 font-bold text-muted uppercase hover:text-white aria-pressed:bg-neon aria-pressed:text-bg"
        >
          {lang}
        </button>
      ))}
    </div>
  );
}
