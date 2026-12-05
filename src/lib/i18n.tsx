"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Language } from "@/types";

/**
 * Lightweight Hindi/English switch for the prototype.
 * Covers navigation and the main patient-facing copy. Swap for
 * next-intl or similar when copy is finalised and reviewed by native speakers.
 */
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
} satisfies Record<string, Record<Language, string>>;

export type DictKey = keyof typeof dict;

const LanguageContext = createContext<{
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: DictKey, vars?: Record<string, string | number>) => string;
}>({ lang: "en", setLang: () => {}, t: (k) => k });

const STORAGE_KEY = "pahunch-lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "hi" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Language) => {
    setLangState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
  };

  const t = (key: DictKey, vars?: Record<string, string | number>) => {
    let s: string = dict[key]?.[lang] ?? key;
    if (vars) Object.entries(vars).forEach(([k, v]) => (s = s.replaceAll(`{${k}}`, String(v))));
    return s;
  };

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

export function useT() {
  return useContext(LanguageContext);
}
