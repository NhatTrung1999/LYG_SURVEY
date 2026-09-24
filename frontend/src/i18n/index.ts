import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import id from './locales/id.json';
import my from './locales/my.json';
import vi from './locales/vi.json';
import zh from './locales/zh.json';

export const LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt', country: 'vn' },
  { code: 'en', label: 'English', country: 'us' },
  { code: 'zh', label: '中文', country: 'cn' },
  { code: 'my', label: 'မြန်မာ', country: 'mm' },
  { code: 'id', label: 'Bahasa Indonesia', country: 'id' },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

const STORAGE_KEY = 'language';

function getStoredLanguage(): LanguageCode {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && LANGUAGES.some((language) => language.code === stored)) {
    return stored as LanguageCode;
  }
  return 'en';
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    vi: { translation: vi },
    zh: { translation: zh },
    my: { translation: my },
    id: { translation: id },
  },
  lng: getStoredLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(STORAGE_KEY, lng);
});

export default i18n;
