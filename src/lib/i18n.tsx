"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Language } from "@/types";
import { STRINGS } from "@/i18n/strings";

/**
 * Small application dictionary. Missing locale entries fall back to English;
 * development logs identify untranslated keys without including user data.
 */
const LOCALES = {
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  te: "te-IN",
  ta: "ta-IN",
  ml: "ml-IN",
  mr: "mr-IN",
  pa: "pa-IN",
} as const;

export const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "kn", label: "ಕನ್ನಡ" },
  { value: "te", label: "తెలుగు" },
  { value: "ta", label: "தமிழ்" },
  { value: "ml", label: "മലയാളം" },
  { value: "mr", label: "मराठी" },
  { value: "pa", label: "ਪੰਜਾਬੀ" },
];

const isLanguage = (value: string | null): value is Language => Boolean(value && value in LOCALES);

export function localeForLanguage(language: Language): string {
  return LOCALES[language];
}

const dict = {
  "nav.dashboard": { en: "Dashboard", hi: "होम" },
  "nav.tests": { en: "My tests", hi: "मेरी जाँचें" },
  "nav.centres": { en: "Find a centre", hi: "सेंटर खोजें" },
  "nav.reports": { en: "Reports", hi: "रिपोर्ट" },
  "nav.reminders": { en: "Reminders", hi: "याद दिलाना" },
  "nav.feedback": { en: "Feedback", hi: "शिकायत / राय" },
  "nav.help": { en: "Help", hi: "मदद" },
  "greeting": { en: "Namaste", hi: "नमस्ते" },
  "hero.done": { en: "{done} of your {total} tests are done.", hi: "आपकी {total} में से {done} जाँचें हो गईं।" },
  "hero.toBook.one": { en: "One left to book.", hi: "एक जाँच बुक करनी है।" },
  "hero.toBook.many": { en: "{n} left to book.", hi: "{n} जाँचें बुक करनी हैं।" },
  "hero.allBooked": { en: "Everything is booked.", hi: "सब बुक हो गया है।" },
  "hero.allDone": { en: "All your tests are done.", hi: "आपकी सभी जाँचें हो गईं।" },
  "cta.book": { en: "Book {test}", hi: "{test} बुक करें" },
  "cta.findCentre": { en: "Find a centre", hi: "सेंटर खोजें" },
  "chip.done": { en: "{done} of {total} tests done", hi: "{total} में से {done} जाँच पूरी" },
  "chip.nextDue": { en: "Next due in {n} days", hi: "अगली जाँच {n} दिन में" },
  "chip.nextDueToday": { en: "Next due today", hi: "अगली जाँच आज" },
  "chip.overdue": { en: "A test is overdue", hi: "एक जाँच की तारीख निकल गई" },
  "section.followUp": { en: "Your follow-up tests", hi: "आपकी जाँचें" },
  "section.comingUp": { en: "Coming up", hi: "आने वाला" },
  "caregiver.title": { en: "Add a caregiver", hi: "परिवार जोड़ें" },
  "caregiver.body": { en: "Your son gets the same reminders and can book for you.", hi: "आपके बेटे को भी याद दिलाया जाएगा और वे बुक कर सकेंगे।" },
  "caregiver.cta": { en: "Invite", hi: "बुलाएँ" },
  "search.placeholder": { en: "Search a test or a centre", hi: "जाँच या सेंटर खोजें" },
  "emergency": { en: "Emergency? Call 108", hi: "इमरजेंसी? 108 पर कॉल करें" },
  "avail.confirmed": { en: "Available", hi: "उपलब्ध" },
  "avail.unavailable": { en: "Not available", hi: "उपलब्ध नहीं" },
  "avail.awaiting": { en: "Availability not confirmed", hi: "उपलब्धता की पुष्टि नहीं" },
  "avail.outdated": { en: "Needs reconfirmation", hi: "दोबारा पुष्टि ज़रूरी" },
  "avail.notListed": { en: "Not listed", hi: "सूची में नहीं" },
  "avail.explain.confirmed": {
    en: "The centre confirmed this test is available today.",
    hi: "सेंटर ने पुष्टि की है कि यह जाँच आज उपलब्ध है।",
  },
  "avail.explain.unavailable": {
    en: "Reported as not available right now.",
    hi: "अभी यह जाँच उपलब्ध नहीं बताई गई है।",
  },
  "avail.explain.awaiting": {
    en: "Listed at this centre, but availability has not been confirmed. Call before you go.",
    hi: "यहाँ सूचीबद्ध है, पर आज की उपलब्धता की पुष्टि नहीं हुई है। जाने से पहले कॉल करें।",
  },
  "avail.explain.outdated": {
    en: "Last update is too old to show as confirmed. Call to confirm before you go.",
    hi: "पिछली जानकारी पुरानी है, इसे पक्की उपलब्धता न मानें। जाने से पहले कॉल कर पुष्टि करें।",
  },
  "avail.explain.notListed": {
    en: "This centre has not listed this test.",
    hi: "इस सेंटर ने यह जाँच सूचीबद्ध नहीं की है।",
  },
} satisfies Record<string, { en: string } & Partial<Record<Language, string>>>;

export type DictKey = keyof typeof dict;

const LanguageContext = createContext<{
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: DictKey, vars?: Record<string, string | number>) => string;
  /** Translate by English source text; falls back to English when no translation exists. */
  tr: (text: string, vars?: Record<string, string | number>) => string;
}>({ lang: "en", setLang: () => {}, t: (k) => k, tr: (s) => s });

function fill(s: string, vars?: Record<string, string | number>) {
  if (vars) Object.entries(vars).forEach(([k, v]) => (s = s.replaceAll(`{${k}}`, String(v))));
  return s;
}

/** Non-hook lookup (for helpers outside components). */
export function translate(lang: Language, text: string, vars?: Record<string, string | number>) {
  return fill((lang === "en" ? undefined : STRINGS[lang][text]) ?? text, vars);
}

const STORAGE_KEY = "pahunch-lang";
const missingKeys = new Set<string>();

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isLanguage(saved)) setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key: DictKey, vars?: Record<string, string | number>) => {
    const entry = dict[key];
    const en = (entry as { en: string } | undefined)?.en;
    const translated = (entry as { en: string } & Partial<Record<Language, string>> | undefined)?.[lang] ?? (lang !== "en" && en ? STRINGS[lang][en] : undefined);
    if (!translated && process.env.NODE_ENV === "development") {
      const missing = `${lang}:${key}`;
      if (!missingKeys.has(missing)) {
        missingKeys.add(missing);
        console.warn(`[i18n] Missing ${missing}; using English fallback.`);
      }
    }
    return fill(translated ?? entry?.en ?? key, vars);
  };

  const tr = (text: string, vars?: Record<string, string | number>) => translate(lang, text, vars);

  const setLang = (l: Language) => {
    setLangState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
  };

  return <LanguageContext.Provider value={{ lang, setLang, t, tr }}>{children}</LanguageContext.Provider>;
}

export function useT() {
  return useContext(LanguageContext);
}
