# Project memory

## Product intent & audience

- App: "Dawai Saathi" — medicine reminder web app for elderly patients, with caregiver/family visibility.
- Primary user: Ram Kumar, 68, Rampurhat (patient). Caregiver: Priya Sharma, daughter, Kolkata.
- Single-page, fully client-side (Vite + React + Tailwind + lucide-react); no login, no backend, no phone numbers stored.
- Persona toggle in header switches between Ram (patient view) and Priya (caregiver view).
- Explicit user constraint: never remove existing features/data — all medicines, history, alert logs, Taken/Missed buttons, and the Ram/Priya personas must persist across changes. User requires bug-fix-only changes and no white/blank screens.

## Brand personality & voice

- Warm, caring, reassuring family tone; trilingual UI: English, Hindi, Bengali with light romanized phrasing ("Aaj ki Dawai", "Dawai time pe, bina tension ke").
- Simple, plain language; avoid jargon — built for low-tech-comfort and low-vision users.
- Full-coverage translations (all labels, buttons, forms, section titles, settings); per-language labels like Taken/Le Li/Niyechi, Missed/Chhoot Gayi/Miss Korechi, Listen/Suniye/Shunun.
- Strict one-language-at-a-time rule: no mixed-script strings. App title renders via a single `{appTitle}` variable that switches fully per language: "Dawai Saathi" (EN), "दवाई साथी" (HI), "দাওয়াই সাথী" (BN). Bengali "।" full stop is correct, not mixing.

## Visual design & UX direction

- Elderly-first: very large text, big tappable buttons, generous spacing, single-column mobile-friendly layout, high contrast for low vision.
- Header: clean green-to-orange gradient with the app title text only — the family banner photo was removed entirely at user request; do not reintroduce images at top.
- Medicine cards: pill/💊 icons, big rounded corners, strong color borders — green = taken, red = missed, warm amber = pending.
- Status feedback on cards: green card + "Taken at <time>" + green family alert line; red card + "Missed" + red missed-alert line.
- Large prominent green "Call Family" button; saved caretaker number shown beneath it; popup shows "Calling: [saved number]" (demo popup, no real dialer).

## Decisions, constraints & rationale

- All data (medicines, history, alerts) persisted in localStorage; no accounts, no server. Language preference, Voice ON/OFF toggle, and caretaker number also persisted.
- Voice: Web Speech API, spoken slowly/loudly. `speak(text, language)` strategy: prefer any voice with `lang` starting with `bn`; if none, use `hi-IN` voice to speak Bengali text at rate 0.85 (never silent); final fallback is default voice. Available voices logged to console for debugging. Small delay before speaking works around Chrome cancel/drop quirk. Big Listen button speaks next-medicine reminder; per-card speaker icon speaks name + time; Taken/Missed speak praise/alert lines — all in selected language.
- Medicine cards carry Edit and Delete; Add Medicine form (name, time, dose) appends to today's list.
- Actions generate three artifacts: card status, timestamped history entry, family alert log entry — kept as separate sections.
- Seed data: BP Medicine 8:00 AM, Sugar Medicine 1:00 PM, Vitamin D 9:00 PM (capsule).
- Translation objects typed against the English shape (`as const` too strict — use shared type).
- Settings includes a "Caretaker / Family Number" box (input + Save → localStorage `caretakerNumber`, default +91 98765 43210). Call button and popup use this number. Real dialer integration offered but not requested.

## Open questions & assumptions

- Caregiver toggle is presentational; both personas see the same data.
- Missed detection is manual (button press); no automated scheduling/notifications.
- Editing a medicine's effect on logged history/alerts unspecified; logs assumed append-only.
- 12-hour AM/PM display, local device time.
- TTS only on user tap (no automatic announcements). Bengali TTS quality via Hindi voice at rate 0.85 is the accepted workaround where no bn voice exists.
- "Call Family" is a demo popup, not a real phone dial; opening the device dialer remains a possible follow-up.