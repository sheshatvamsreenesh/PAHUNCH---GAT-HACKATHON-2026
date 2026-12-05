# Translations: coverage and review

Languages: English, Hindi, Kannada, Telugu, Tamil, Malayalam, Marathi, Punjabi (Gurmukhi).
The selector is in every portal header and on sign-in/registration; the choice is stored in the browser
(`localStorage` key `pahunch-lang`) and survives refresh. It is not yet stored on the account.

## How it works
- `src/lib/i18n.tsx`: `t(key)` (older keyed dictionary) and `tr("English text")`. Both fall back to English.
- `src/i18n/strings.ts`: translations keyed by English text for the 7 non-English languages.
- `<Tx>` (`src/components/shared/Tx.tsx`) translates plain-text titles, labels, buttons, badges, chips,
  empty states and form labels inside the shared components.

## Covered
Navigation in all three portals, sign-out, test tracking statuses, availability labels, deadline phrases,
major headings and buttons on the patient journey (dashboard, my tests, find a centre, centre details,
booking, reports, reminders), generated reminder messages, hospital and admin overview headings.

## Not yet covered (English fallback)
Long explanatory paragraphs, most hospital/admin detail pages, toast messages, server error messages,
test names and preparation instructions, activity history. Proper names, centre names, addresses and
user-entered text are intentionally not translated.

## Review required
All non-English strings were written for this project without native-speaker or clinical review and
without any external translation service. Before real patient use, a native speaker of each language
and a clinician should review in particular: test status words (Overdue, Due today, Sample collected),
reminder sentences ("{test} is overdue", "Please book or contact your hospital."), emergency text
("Emergency? Call 108"), and the Punjabi greeting (uses "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ" for "Namaste").
