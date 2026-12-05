"use client";

import { LANGUAGE_OPTIONS, useT } from "@/lib/i18n";

export function LanguageSelector() {
  const { lang, setLang, tr } = useT();
  return (
    <select
      value={lang}
      onChange={(event) => setLang(event.target.value as typeof lang)}
      aria-label={tr("Choose language")}
      className="h-9 max-w-[122px] bg-panel px-2 text-[13px] font-semibold text-ink hover:bg-stone"
    >
      {LANGUAGE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}
