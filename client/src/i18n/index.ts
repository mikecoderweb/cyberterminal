import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import ru from './ru.json';
import uz from './uz.json';

export const languages = ['uz', 'en', 'ru'] as const;

const saved = localStorage.getItem('lang');

i18n.on('languageChanged', (lang) => {
  localStorage.setItem('lang', lang);
  document.documentElement.lang = lang;
});

void i18n.use(initReactI18next).init({
  resources: { uz: { translation: uz }, en: { translation: en }, ru: { translation: ru } },
  lng: languages.find((lang) => lang === saved) ?? 'uz',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
