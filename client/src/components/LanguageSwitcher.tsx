import { useTranslation } from 'react-i18next';
import { languages } from '../i18n';

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <div className="flex gap-1 font-mono text-sm">
      {languages.map((lang) => (
        <button
          key={lang}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void i18n.changeLanguage(lang)}
          aria-pressed={i18n.language === lang}
          className="cursor-pointer rounded px-3 py-1 text-muted uppercase aria-pressed:bg-neon aria-pressed:text-bg"
        >
          {lang}
        </button>
      ))}
    </div>
  );
}
