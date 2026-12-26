import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import uz from './uz.json';

export const languages = ['uz', 'en', 'ru'] as const;

const saved = localStorage.getItem('lang');

i18n.on('languageChanged', (lang) => {
  localStorage.setItem('lang', lang);
  document.documentElement.lang = lang;
});

// Asosiy til saytga qo'shib yuboriladi; EN va RU faqat tanlanganda yuklanadi (birinchi ochilish yengilroq)
const loaders: Record<string, () => Promise<{ default: object }>> = { en: () => import('./en.json'), ru: () => import('./ru.json') };
const backend = {
  type: 'backend' as const,
  init() {},
  read(lang: string, _namespace: string, callback: (error: Error | null, data: object | false) => void) {
    loaders[lang]?.().then((m) => callback(null, m.default), (error: Error) => callback(error, false));
  },
};

/** Saqlangan til EN yoki RU bo'lsa, birinchi chizishdan oldin kutiladi */
export const ready = i18n.use(backend).use(initReactI18next).init({
  resources: { uz: { translation: uz } },
  partialBundledLanguages: true,
  lng: languages.find((lang) => lang === saved) ?? 'uz',
  fallbackLng: 'uz',
  interpolation: { escapeValue: false },
});

export default i18n;
