import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from '#/locales/en';
import { tr } from '#/locales/tr';

export const languages = ['tr', 'en'] as const;

export type Language = (typeof languages)[number];

// Kayıtlı seçim yoksa tarayıcı dili kullanılır
const savedLanguage =
  localStorage.getItem('language') ?? (navigator.language.startsWith('tr') ? 'tr' : 'en');

i18n.use(initReactI18next).init({
  resources: {
    tr: { translation: tr },
    en: { translation: en },
  },
  lng: languages.includes(savedLanguage as Language) ? (savedLanguage as Language) : languages[0],
  fallbackLng: languages[0],
  interpolation: {
    escapeValue: false, // React already escapes values
  },
});

document.documentElement.lang = i18n.language;

i18n.on('languageChanged', (language) => {
  localStorage.setItem('language', language);
  document.documentElement.lang = language;
});

export default i18n;
