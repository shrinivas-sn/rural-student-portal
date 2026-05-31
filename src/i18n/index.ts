/**
 * i18n configuration — English + Kannada hardcoded UI translation.
 *
 * SSR-safe: initialised synchronously with inline resources so server-render
 * matches client. On client mount the language is restored from localStorage.
 * Falls back to English if a key is missing.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import kn from "./locales/kn.json";

export const LANG_STORAGE_KEY = "ghs_lang";
export type AppLang = "en" | "kn";

function detectInitialLang(): AppLang {
  if (typeof window === "undefined") return "en";
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === "kn" || stored === "en") return stored;
  } catch {}
  return "en";
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      kn: { translation: kn },
    },
    lng: detectInitialLang(),
    fallbackLng: "en",
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    returnNull: false,
  });
}

export function setAppLang(lang: AppLang) {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {}
  i18n.changeLanguage(lang);
}

export default i18n;
