import { useEffect, useState } from "react";
import {
  Pill,
  Phone,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Bell,
  History as HistoryIcon,
  X as CloseIcon,
  CalendarDays,
  UserRound,
  Volume2,
  VolumeX,
  PersonStanding,
  GraduationCap,
  Flower2,
} from "lucide-react";
import { YoungMode } from "./YoungMode";
import { PeriodMode } from "./PeriodMode";
import {
  type Lang,
  type Mode,
  MODE_LABELS,
  load,
  save,
  format12h,
  now12h,
  todayKey,
  speak,
} from "./shared";

export type { Lang };
type MedStatus = "taken" | "missed";

interface Medicine {
  id: string;
  name: string;
  time: string; // "HH:MM" 24h
  dose: string;
  status?: MedStatus;
  actedAt?: string; // display time of action e.g. "8:05 AM"
}

interface HistoryEntry {
  id: string;
  medicine: string;
  dose: string;
  action: MedStatus;
  when: string; // display time
  dateKey: string;
}

interface AlertEntry {
  id: string;
  medName: string;
  type: MedStatus;
  when: string;
}

const STORAGE = {
  medicines: "ds-medicines",
  history: "ds-history",
  alerts: "ds-alerts",
  lang: "ds-lang",
  voice: "ds-voice",
  caretakerNumber: "ds-caretaker-number",
  mode: "ds-mode",
  profile: "ds-profile",
};

interface Profile {
  userName: string;
  caretakerName: string;
  caretakerPhone: string;
}

const MODE_ICON = {
  elderly: PersonStanding,
  young: GraduationCap,
  period: Flower2,
};

const DEFAULT_CARETAKER_NUMBER = "+91 98765 43210";

const DEFAULT_MEDICINES: Medicine[] = [
  { id: "m1", name: "BP Medicine", time: "08:00", dose: "1 tablet" },
  { id: "m2", name: "Sugar Medicine", time: "13:00", dose: "1 tablet" },
  { id: "m3", name: "Vitamin D", time: "21:00", dose: "1 capsule" },
];


// Known medicine names shown in the selected language's script.
const MED_NAME_I18N: Record<string, { hi: string; bn: string }> = {
  "bp medicine": { hi: "बीपी दवाई", bn: "বিপি ঔষধ" },
  "sugar medicine": { hi: "शुगर दवाई", bn: "সুগার ঔষধ" },
  "vitamin d": { hi: "विटामिन डी", bn: "ভিটামিন ডি" },
};

const DOSE_I18N: Record<string, { hi: string; bn: string }> = {
  "1 tablet": { hi: "1 गोली", bn: "1 ট্যাবলেট" },
  "1 capsule": { hi: "1 कैप्सूल", bn: "1 ক্যাপসুল" },
};

function localizeTerm(
  term: string,
  lang: Lang,
  map: Record<string, { hi: string; bn: string }>
): string {
  if (lang === "en") return term;
  const found = map[term.trim().toLowerCase()];
  return found ? found[lang] : term;
}

const localizeMedName = (name: string, lang: Lang) =>
  localizeTerm(name, lang, MED_NAME_I18N);
const localizeDose = (dose: string, lang: Lang) =>
  localizeTerm(dose, lang, DOSE_I18N);

type Translations = {
  subtitle: string;
  todayMeds: string;
  todayMedsSub: string;
  taken: string;
  missed: string;
  takenAt: string;
  missedAt: string;
  alertTaken: string;
  alertMissed: string;
  addMedicine: string;
  addNew: string;
  formTitleEdit: string;
  formTitleNew: string;
  medName: string;
  medNamePh: string;
  time: string;
  dose: string;
  dosePh: string;
  save: string;
  add: string;
  cancel: string;
  edit: string;
  del: string;
  history: string;
  historySub: string;
  alertLog: string;
  alertLogSub: string;
  callFamily: string;
  calling: string;
  callingSub: string;
  endCall: string;
  savedNumber: string;
  callingNumber: string;
  settings: string;
  caretakerNumber: string;
  caretakerNumberPh: string;
  numberSaved: string;
  emptyMeds: string;
  emptyHistory: string;
  emptyAlerts: string;
  listen: string;
  voiceOn: string;
  voiceOff: string;
  noMedsVoice: string;
  yourName: string;
  caretakerNameLabel: string;
  chooseMode: string;
  start: string;
  editProfile: string;
  brand: string;
};

const T_EN: Translations = {
  subtitle: "Dawai time pe, bina tension ke",
  todayMeds: "Today's Medicines",
  todayMedsSub: "Aaj ki Dawai",
  taken: "Taken",
  missed: "Missed",
  takenAt: "Taken at {time}",
  missedAt: "Missed",
  alertTaken: "Alert sent to family: {name} took {med}",
  alertMissed: "Missed Alert sent to family: {name} missed {med}",
  addMedicine: "Add Medicine",
  addNew: "Add New Medicine",
  formTitleEdit: "Edit Medicine",
  formTitleNew: "New Medicine Details",
  medName: "Medicine Name",
  medNamePh: "e.g. Calcium Tablet",
  time: "Time",
  dose: "Dose (how many)",
  dosePh: "e.g. 1 tablet",
  save: "Save",
  add: "Add",
  cancel: "Cancel",
  edit: "Edit",
  del: "Delete",
  history: "History",
  historySub: "Taken or Missed record",
  alertLog: "Family Alert Log",
  alertLogSub: "All alerts for family",
  callFamily: "Call Family",
  calling: "Calling...",
  callingSub: "Beta, phone aa raha hai",
  endCall: "End Call",
  savedNumber: "Saved number",
  callingNumber: "Calling:",
  settings: "Settings",
  caretakerNumber: "Caretaker / Family Number",
  caretakerNumberPh: "e.g. +91 98765 43210",
  numberSaved: "Number saved",
  emptyMeds: "No medicines yet. Add one below.",
  emptyHistory: "No record yet.",
  emptyAlerts: "No alerts sent yet.",
  listen: "Listen",
  voiceOn: "Voice ON",
  voiceOff: "Voice OFF",
  noMedsVoice: "No medicines pending",
  yourName: "Your Name",
  caretakerNameLabel: "Caretaker Name",
  chooseMode: "Choose Mode",
  start: "Start",
  editProfile: "Edit Profile",
  brand: "Dawai Saathi",
};

const T_HI: Translations = {
  subtitle: "दवाई समय पे, बिना टेंशन के",
  todayMeds: "आज की दवाई",
  todayMedsSub: "आज की दवाइयाँ",
  taken: "ले ली",
  missed: "छूट गई",
  takenAt: "{time} पर ले ली",
  missedAt: "छूट गई",
  alertTaken: "परिवार को अलर्ट भेजा गया: {name} ने {med} ले ली",
  alertMissed: "मिस्ड अलर्ट परिवार को भेजा गया: {name} की {med} छूट गई",
  addMedicine: "नई दवाई जोड़ें",
  addNew: "नई दवाई जोड़ें",
  formTitleEdit: "दवाई बदलें",
  formTitleNew: "नई दवाई की जानकारी",
  medName: "दवाई का नाम",
  medNamePh: "जैसे: कैल्शियम टैबलेट",
  time: "समय",
  dose: "खुराक (कितनी लें)",
  dosePh: "जैसे: 1 गोली",
  save: "सेव करें",
  add: "जोड़ें",
  cancel: "रद्द करें",
  edit: "बदलें",
  del: "हटाएँ",
  history: "इतिहास",
  historySub: "ले ली या छूट गई",
  alertLog: "परिवार अलर्ट लॉग",
  alertLogSub: "परिवार के सारे अलर्ट",
  callFamily: "परिवार को कॉल करें",
  calling: "कॉल हो रही है...",
  callingSub: "बेटा, फोन आ रहा है",
  endCall: "कॉल बंद करें",
  savedNumber: "सेव किया गया नंबर",
  callingNumber: "कॉल हो रही है:",
  settings: "सेटिंग्स",
  caretakerNumber: "देखभालकर्ता / परिवार का नंबर",
  caretakerNumberPh: "जैसे: +91 98765 43210",
  numberSaved: "नंबर सेव हो गया",
  emptyMeds: "कोई दवाई नहीं है। नीचे से जोड़ें।",
  emptyHistory: "अभी कोई रिकॉर्ड नहीं है।",
  emptyAlerts: "अभी कोई अलर्ट नहीं गया।",
  listen: "सुनिए",
  voiceOn: "आवाज़ चालू",
  voiceOff: "आवाज़ बंद",
  noMedsVoice: "कोई दवाई बाकी नहीं है",
  yourName: "आपका नाम",
  caretakerNameLabel: "देखभालकर्ता का नाम",
  chooseMode: "मोड चुनें",
  start: "शुरू करें",
  editProfile: "प्रोफ़ाइल बदलें",
  brand: "दवाई साथी",
};

const T_BN: Translations = {
  subtitle: "ঔষধ সময়ে, টেনশন ছাড়াই",
  todayMeds: "আজকের ঔষধ",
  todayMedsSub: "আজকের ঔষধসমূহ",
  taken: "নিয়েছি",
  missed: "মিস করেছি",
  takenAt: "{time}-এ নিয়েছি",
  missedAt: "মিস করেছি",
  alertTaken: "পরিবারকে অ্যালার্ট পাঠানো হয়েছে: {name} {med} নিয়েছেন",
  alertMissed: "মিস অ্যালার্ট পরিবারকে পাঠানো হয়েছে: {name}-এর {med} মিস হয়েছে",
  addMedicine: "নতুন ঔষধ যোগ করুন",
  addNew: "নতুন ঔষধ যোগ করুন",
  formTitleEdit: "ঔষধ সম্পাদনা করুন",
  formTitleNew: "নতুন ঔষধের তথ্য",
  medName: "ঔষধের নাম",
  medNamePh: "যেমন: ক্যালসিয়াম ট্যাবলেট",
  time: "সময়",
  dose: "ডোজ (কতটুকু)",
  dosePh: "যেমন: 1 ট্যাবলেট",
  save: "সেভ করুন",
  add: "যোগ করুন",
  cancel: "বাতিল করুন",
  edit: "সম্পাদনা",
  del: "মুছুন",
  history: "ইতিহাস",
  historySub: "নিয়েছি অথবা মিস করেছি",
  alertLog: "পরিবার অ্যালার্ট লগ",
  alertLogSub: "পরিবারের সব অ্যালার্ট",
  callFamily: "পরিবারকে কল করুন",
  calling: "কল হচ্ছে...",
  callingSub: "বেটা, ফোন আসছে",
  endCall: "কল বন্ধ করুন",
  savedNumber: "সেভ করা নম্বর",
  callingNumber: "কল হচ্ছে:",
  settings: "সেটিংস",
  caretakerNumber: "কেয়ারটেকার / পরিবারের নম্বর",
  caretakerNumberPh: "যেমন: +91 98765 43210",
  numberSaved: "নম্বর সেভ হয়েছে",
  emptyMeds: "কোনো ঔষধ নেই। নিচে যোগ করুন।",
  emptyHistory: "এখনও কোনো রেকর্ড নেই।",
  emptyAlerts: "এখনও কোনো অ্যালার্ট যায়নি।",
  listen: "শুনুন",
  voiceOn: "ভয়েস চালু",
  voiceOff: "ভয়েস বন্ধ",
  noMedsVoice: "কোনো ঔষধ বাকি নেই",
  yourName: "আপনার নাম",
  caretakerNameLabel: "কেয়ারটেকারের নাম",
  chooseMode: "মোড বাছুন",
  start: "শুরু করুন",
  editProfile: "প্রোফাইল বদলান",
  brand: "দাওয়াই সাথী",
};

const T: Record<Lang, Translations> = { en: T_EN, hi: T_HI, bn: T_BN };

// Translation lookup that never crashes: falls back to English when a
// translation is missing/blank for the selected language.
function tr(lang: Lang, key: keyof Translations): string {
  const value = T[lang]?.[key];
  if (typeof value === "string" && value.trim().length > 0) return value;
  return T_EN[key];
}

function makeT(lang: Lang): Translations {
  return new Proxy(T_EN, {
    get(_target, key: string) {
      if (key in T_EN) return tr(lang, key as keyof Translations);
      return undefined;
    },
  }) as Translations;
}

const VOICE_SCRIPT: Record<
  Lang,
  {
    locale: string;
    reminder: (med: string) => string;
    taken: string;
    missed: string;
    medInfo: (med: string, time: string) => string;
    noMeds: string;
  }
> = {
  en: {
    locale: "en-IN",
    reminder: (med) => `Ram Kumar, time to take ${med}`,
    taken: "Very good, medicine taken",
    missed: "Alert sent to family",
    medInfo: (med, time) => `${med}, at ${time}`,
    noMeds: "No medicines pending",
  },
  hi: {
    locale: "hi-IN",
    reminder: (med) => `राम कुमार, ${med} लेने का समय है`,
    taken: "बहुत बढ़िया, दवाई ले ली",
    missed: "परिवार को अलर्ट भेज दिया",
    medInfo: (med, time) => `${med}, समय ${time}`,
    noMeds: "कोई दवाई बाकी नहीं है",
  },
  bn: {
    locale: "bn-IN",
    reminder: (med) => `রাম কুমার, ${med} খাওয়ার সময় হয়েছে`,
    taken: "খুব ভালো, ঔষধ নিয়েছেন",
    missed: "পরিবারকে অ্যালার্ট পাঠানো হয়েছে",
    medInfo: (med, time) => `${med}, সময় ${time}`,
    noMeds: "কোনো ঔষধ বাকি নেই",
  },
};

const DATE_LOCALE: Record<Lang, string> = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
};

export default function App() {
  const [mode, setMode] = useState<Mode>(() =>
    load<Mode>(STORAGE.mode, "elderly")
  );
  const [lang, setLang] = useState<Lang>(() => load<Lang>(STORAGE.lang, "en"));
  const [voiceOn, setVoiceOn] = useState<boolean>(() =>
    load(STORAGE.voice, true)
  );
  const [profile, setProfile] = useState<Profile | null>(() =>
    load<Profile | null>(STORAGE.profile, null)
  );
  const [showProfileModal, setShowProfileModal] = useState(
    () => !load<Profile | null>(STORAGE.profile, null)
  );
  const [medicines, setMedicines] = useState<Medicine[]>(() =>
    load(STORAGE.medicines, DEFAULT_MEDICINES)
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    load(STORAGE.history, [])
  );
  const [alerts, setAlerts] = useState<AlertEntry[]>(() =>
    load(STORAGE.alerts, [])
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [calling, setCalling] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [caretakerNumber, setCaretakerNumber] = useState<string>(() =>
    load(STORAGE.caretakerNumber, DEFAULT_CARETAKER_NUMBER)
  );
  const t = makeT(lang);
  const appTitle = t.brand;

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    // Warm up the voice list; Chrome loads voices asynchronously.
    window.speechSynthesis.getVoices();
    const update = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, []);

  useEffect(() => save(STORAGE.mode, mode), [mode]);
  useEffect(() => save(STORAGE.lang, lang), [lang]);
  useEffect(() => save(STORAGE.voice, voiceOn), [voiceOn]);
  useEffect(() => save(STORAGE.medicines, medicines), [medicines]);
  useEffect(() => save(STORAGE.history, history), [history]);
  useEffect(() => save(STORAGE.alerts, alerts), [alerts]);
  useEffect(
    () => save(STORAGE.caretakerNumber, caretakerNumber),
    [caretakerNumber]
  );

  function say(text: string) {
    if (voiceOn) speak(text, lang);
  }

  function announceListen() {
    const next = medicines.find((m) => !m.status);
    if (!next) {
      say(VOICE_SCRIPT[lang].noMeds);
      return;
    }
    say(
      VOICE_SCRIPT[lang].reminder(localizeMedName(next.name, lang))
    );
  }

  function recordAction(med: Medicine, action: MedStatus) {
    const time = now12h();

    setMedicines((prev) =>
      prev.map((m) =>
        m.id === med.id ? { ...m, status: action, actedAt: time } : m
      )
    );
    setHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        medicine: med.name,
        dose: med.dose,
        action,
        when: time,
        dateKey: todayKey(),
      },
      ...prev,
    ]);
    setAlerts((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        medName: med.name,
        type: action,
        when: time,
      },
      ...prev,
    ]);
    say(action === "taken" ? VOICE_SCRIPT[lang].taken : VOICE_SCRIPT[lang].missed);
  }

  function addMedicine(name: string, time: string, dose: string) {
    setMedicines((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name,
        time,
        dose,
      },
    ]);
  }

  function updateMedicine(id: string, name: string, time: string, dose: string) {
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, name, time, dose } : m))
    );
  }

  function deleteMedicine(id: string) {
    setMedicines((prev) => prev.filter((m) => m.id !== id));
    if (editingId === id) setEditingId(null);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-sky-50 text-stone-900">
      <ModeTabs mode={mode} onMode={setMode} lang={lang} />
      {mode === "young" ? (
        <div className="mx-auto max-w-2xl px-4 pb-16">
          <YoungMode lang={lang} onLang={setLang} />
        </div>
      ) : mode === "period" ? (
        <div className="mx-auto max-w-2xl px-4 pb-16">
          <PeriodMode lang={lang} onLang={setLang} />
        </div>
      ) : (
        <div className="mx-auto max-w-2xl px-4 pb-16">
        <Header
          lang={lang}
          onLang={setLang}
          voiceOn={voiceOn}
          onVoice={setVoiceOn}
          caregiver={profile?.userName ?? ""}
          onCaregiver={() => {}}
          onListen={announceListen}
          t={t}
          appTitle={appTitle}
        />

        <SectionCard
          icon={<Pill className="h-8 w-8" />}
          title={t.todayMeds}
          subtitle={t.todayMedsSub}
        >
          <div className="space-y-4">
            {medicines.length === 0 && (
              <p className="py-6 text-center text-xl text-stone-500">
                {t.emptyMeds}
              </p>
            )}
            {medicines.map((med) =>
              editingId === med.id ? (
                <MedicineForm
                  key={med.id}
                  initial={med}
                  t={t}
                  submitLabel={t.save}
                  onCancel={() => setEditingId(null)}
                  onSubmit={(name, time, dose) => {
                    updateMedicine(med.id, name, time, dose);
                    setEditingId(null);
                  }}
                />
              ) : (
                <MedicineCard
                  key={med.id}
                  med={med}
                  t={t}
                  lang={lang}
                  onAction={recordAction}
                  onEdit={() => setEditingId(med.id)}
                  onDelete={() => deleteMedicine(med.id)}
                />
              )
            )}
          </div>

          {!showForm ? (
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl border-4 border-dashed border-orange-300 bg-orange-50 px-6 py-5 text-2xl font-bold text-orange-700 transition active:scale-[0.98] hover:bg-orange-100"
            >
              <Plus className="h-8 w-8" /> {t.addNew}
            </button>
          ) : (
            <div className="mt-6">
              <MedicineForm
                t={t}
                submitLabel={t.add}
                onCancel={() => setShowForm(false)}
                onSubmit={(name, time, dose) => {
                  addMedicine(name, time, dose);
                  setShowForm(false);
                }}
              />
            </div>
          )}
        </SectionCard>

        <SectionCard
          icon={<HistoryIcon className="h-8 w-8" />}
          title={t.history}
          subtitle={t.historySub}
        >
          {history.length === 0 ? (
            <p className="py-6 text-center text-xl text-stone-500">
              {t.emptyHistory}
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((h) => (
                <li
                  key={h.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 p-4 ${
                    h.action === "taken"
                      ? "border-green-300 bg-green-50"
                      : "border-red-300 bg-red-50"
                  }`}
                >
                  <div>
                    <p className="text-xl font-bold">
                      💊 {localizeMedName(h.medicine, lang)}{" "}
                      <span className="text-lg font-semibold text-stone-500">
                        ({localizeDose(h.dose, lang)})
                      </span>
                    </p>
                    <p className="text-lg text-stone-700">{h.when}</p>
                  </div>
                  <span
                    className={`rounded-full px-4 py-2 text-lg font-bold text-white ${
                      h.action === "taken" ? "bg-green-700" : "bg-red-700"
                    }`}
                  >
                    {h.action === "taken" ? t.taken : t.missed}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          icon={<Bell className="h-8 w-8" />}
          title={t.alertLog}
          subtitle={t.alertLogSub}
        >
          {alerts.length === 0 ? (
            <p className="py-6 text-center text-xl text-stone-500">
              {t.emptyAlerts}
            </p>
          ) : (
            <ul className="space-y-3">
              {alerts.map((a) => (
                <li
                  key={a.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
                    a.type === "taken"
                      ? "border-green-300 bg-green-50"
                      : "border-red-300 bg-red-50"
                  }`}
                >
                  <p
                    className={`text-lg font-bold ${
                      a.type === "taken" ? "text-green-900" : "text-red-900"
                    }`}
                  >
                    {(a.type === "taken" ? t.alertTaken : t.alertMissed)
                      .replace("{name}", t.patientFirst)
                      .replace("{med}", localizeMedName(a.medName, lang))}
                  </p>
                  <span className="shrink-0 text-lg text-stone-700">
                    {a.when}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <button
          onClick={() => setCalling(true)}
          className="flex w-full items-center justify-center gap-4 rounded-3xl bg-green-600 px-6 py-7 text-3xl font-extrabold text-white shadow-lg transition active:scale-[0.98] hover:bg-green-700"
        >
          <Phone className="h-10 w-10" /> {t.callFamily}
        </button>
        <p className="mt-3 text-center text-xl font-semibold text-stone-700">
          {t.savedNumber}: {caretakerNumber || DEFAULT_CARETAKER_NUMBER}
        </p>

        <SettingsSection
          t={t}
          caretakerNumber={caretakerNumber}
          onSaveNumber={setCaretakerNumber}
        />

        {calling && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl">
              <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-green-100">
                <Phone className="h-12 w-12 animate-pulse text-green-600" />
              </div>
              <p className="text-2xl font-bold">{t.calling}</p>
              <p className="mt-3 text-2xl font-extrabold text-green-700">
                {t.callingNumber}: {caretakerNumber || DEFAULT_CARETAKER_NUMBER}
              </p>
              <p className="mt-2 text-lg text-stone-500">{t.callingSub}</p>
              <button
                onClick={() => setCalling(false)}
                className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl bg-red-600 px-6 py-5 text-2xl font-bold text-white transition active:scale-[0.98] hover:bg-red-700"
              >
                <CloseIcon className="h-7 w-7" /> {t.endCall}
              </button>
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}

function ModeTabs({
  mode,
  onMode,
  lang,
}: {
  mode: Mode;
  onMode: (m: Mode) => void;
  lang: Lang;
}) {
  return (
    <div className="sticky top-0 z-40 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-2xl gap-2 px-4 py-3">
        {(
          ["elderly", "young", "period"] as const
        ).map((m) => {
          const Icon = MODE_ICON[m];
          const active = mode === m;
          return (
            <button
              key={m}
              onClick={() => onMode(m)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-2 py-4 text-xl font-extrabold transition ${
                active
                  ? "bg-green-600 text-white shadow"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              <Icon className="h-6 w-6" /> {MODE_LABELS[m][lang]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Header({
  lang,
  onLang,
  voiceOn,
  onVoice,
  caregiver,
  onCaregiver,
  onListen,
  t,
  appTitle,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
  voiceOn: boolean;
  onVoice: (v: boolean) => void;
  caregiver: "Ram Kumar" | "Priya Sharma";
  onCaregiver: (c: "Ram Kumar" | "Priya Sharma") => void;
  onListen: () => void;
  t: Translations;
  appTitle: string;
}) {
  return (
    <header className="rounded-b-3xl bg-gradient-to-r from-green-600 via-emerald-500 to-orange-500 pb-8 pt-10 text-center shadow-lg">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="flex rounded-2xl border-2 border-stone-300 bg-white p-1 shadow-sm">
          {(
            [
              ["en", "English"],
              ["hi", "हिन्दी"],
              ["bn", "বাংলা"],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              onClick={() => onLang(code)}
              className={`rounded-xl px-4 py-3 text-lg font-bold transition ${
                lang === code
                  ? "bg-green-600 text-white"
                  : "text-stone-700 hover:bg-stone-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          onClick={onListen}
          className="flex items-center gap-2 rounded-2xl bg-orange-500 px-5 py-3 text-xl font-extrabold text-white shadow-md transition active:scale-[0.97] hover:bg-orange-600"
        >
          <Volume2 className="h-7 w-7" /> {t.listen}
        </button>
        <button
          onClick={() => onVoice(!voiceOn)}
          aria-pressed={voiceOn}
          className={`flex items-center gap-2 rounded-2xl border-2 px-4 py-3 text-lg font-bold shadow-sm transition active:scale-[0.97] ${
            voiceOn
              ? "border-green-600 bg-white text-green-700"
              : "border-stone-400 bg-white text-stone-500"
          }`}
        >
          {voiceOn ? (
            <Volume2 className="h-6 w-6" />
          ) : (
            <VolumeX className="h-6 w-6" />
          )}
          {voiceOn ? t.voiceOn : t.voiceOff}
        </button>
      </div>

      <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-white drop-shadow sm:text-6xl">
        {appTitle}
      </h1>
      <p className="mt-3 text-2xl font-semibold text-amber-100">
        {t.subtitle}
      </p>
      <p className="mt-5 flex items-center justify-center gap-2 text-xl font-medium text-white">
        <CalendarDays className="h-6 w-6" />{" "}
        {new Date().toLocaleDateString(DATE_LOCALE[lang], {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </p>

      <div className="mt-6 rounded-3xl border-2 border-white bg-white p-2 shadow-sm">
        <p className="mb-2 flex items-center justify-center gap-2 text-base font-semibold uppercase tracking-wide text-stone-500">
          <UserRound className="h-5 w-5" /> {t.whoViewing}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["Ram Kumar", "Priya Sharma"] as const).map((name) => (
            <button
              key={name}
              onClick={() => onCaregiver(name)}
              className={`rounded-2xl px-4 py-4 text-xl font-bold transition ${
                caregiver === name
                  ? "bg-green-600 text-white shadow"
                  : "bg-stone-100 text-stone-800 hover:bg-stone-200"
              }`}
            >
              {name}
              <span className="mt-1 block text-sm font-semibold opacity-80">
                {name === "Ram Kumar" ? t.patientRole : t.caregiverRole}
              </span>
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

function SettingsSection({
  t,
  caretakerNumber,
  onSaveNumber,
}: {
  t: Translations;
  caretakerNumber: string;
  onSaveNumber: (n: string) => void;
}) {
  const [value, setValue] = useState(caretakerNumber);
  const [saved, setSaved] = useState(false);

  return (
    <SectionCard
      icon={<Phone className="h-8 w-8" />}
      title={t.settings}
      subtitle={t.caretakerNumber}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveNumber(value.trim());
          setSaved(true);
          window.setTimeout(() => setSaved(false), 3000);
        }}
      >
        <input
          type="tel"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
          placeholder={t.caretakerNumberPh}
          className="w-full rounded-2xl border-2 border-stone-300 bg-white px-4 py-4 text-xl outline-none focus:border-orange-500"
        />
        <button
          type="submit"
          className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl bg-green-600 px-6 py-4 text-2xl font-extrabold text-white shadow transition enabled:active:scale-[0.98] enabled:hover:bg-green-700"
        >
          <Check className="h-7 w-7" /> {t.save}
        </button>
        {saved && (
          <p className="mt-3 text-center text-xl font-bold text-green-700">
            {t.numberSaved}
          </p>
        )}
      </form>
    </SectionCard>
  );
}

function SectionCard({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-8 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-md sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
          {icon}
        </div>
        <div>
          <h2 className="text-3xl font-extrabold leading-tight">{title}</h2>
          <p className="text-lg text-stone-500">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function MedicineCard({
  med,
  t,
  lang,
  onAction,
  onEdit,
  onDelete,
}: {
  med: Medicine;
  t: Translations;
  lang: Lang;
  onAction: (med: Medicine, action: MedStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const done = med.status === "taken";
  const missed = med.status === "missed";
  const displayTime = format12h(med.time);
  const displayName = localizeMedName(med.name, lang);
  const displayDose = localizeDose(med.dose, lang);

  function speakMedicine() {
    speak(VOICE_SCRIPT[lang].medInfo(displayName, displayTime), lang);
  }

  return (
    <div
      className={`rounded-3xl border-4 p-5 shadow-sm transition-colors ${
        done
          ? "border-green-600 bg-green-50"
          : missed
            ? "border-red-600 bg-red-50"
            : "border-amber-300 bg-amber-50"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-3xl font-extrabold leading-tight">
            💊 {displayName}
          </p>
          <p className="mt-1 text-2xl font-bold text-orange-700">
            {displayTime}
          </p>
          <p className="mt-1 text-xl font-semibold text-stone-700">
            {displayDose}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={speakMedicine}
            aria-label={`Listen: ${med.name}`}
            className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-orange-400 bg-white text-orange-600 transition hover:bg-orange-50"
          >
            <Volume2 className="h-6 w-6" />
          </button>
          <button
            onClick={onEdit}
            aria-label={`${t.edit} ${med.name}`}
            className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-stone-300 bg-white text-stone-700 transition hover:bg-stone-100"
          >
            <Pencil className="h-6 w-6" />
          </button>
          <button
            onClick={onDelete}
            aria-label={`${t.del} ${med.name}`}
            className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-red-300 bg-white text-red-600 transition hover:bg-red-50"
          >
            <Trash2 className="h-6 w-6" />
          </button>
        </div>
      </div>

      {done && med.actedAt && (
        <p className="mt-3 text-2xl font-bold text-green-800">
          {t.takenAt.replace("{time}", med.actedAt)}
        </p>
      )}
      {missed && (
        <p className="mt-3 text-2xl font-bold text-red-800">{t.missedAt}</p>
      )}

      {done && med.actedAt && (
        <p className="mt-3 rounded-xl bg-green-700 px-4 py-3 text-lg font-bold text-white">
          {t.alertTaken
            .replace("{name}", t.patientFirst)
            .replace("{med}", displayName)}
        </p>
      )}
      {missed && (
        <p className="mt-3 rounded-xl bg-red-700 px-4 py-3 text-lg font-bold text-white">
          {t.alertMissed
            .replace("{name}", t.patientFirst)
            .replace("{med}", displayName)}
        </p>
      )}

      {!med.status && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            onClick={() => onAction(med, "taken")}
            className="flex items-center justify-center gap-3 rounded-2xl bg-green-600 px-4 py-5 text-2xl font-extrabold text-white shadow transition active:scale-[0.97] hover:bg-green-700"
          >
            <Check className="h-8 w-8" /> {t.taken}
          </button>
          <button
            onClick={() => onAction(med, "missed")}
            className="flex items-center justify-center gap-3 rounded-2xl bg-orange-600 px-4 py-5 text-2xl font-extrabold text-white shadow transition active:scale-[0.97] hover:bg-orange-700"
          >
            <X className="h-8 w-8" /> {t.missed}
          </button>
        </div>
      )}
    </div>
  );
}

function MedicineForm({
  initial,
  t,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Medicine;
  t: Translations;
  submitLabel: string;
  onSubmit: (name: string, time: string, dose: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [time, setTime] = useState(initial?.time ?? "08:00");
  const [dose, setDose] = useState(initial?.dose ?? "1 tablet");
  const valid = name.trim().length > 0 && /^\d{2}:\d{2}$/.test(time);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(name.trim(), time, dose.trim());
      }}
      className="rounded-3xl border-2 border-orange-300 bg-orange-50 p-5"
    >
      <p className="mb-4 text-xl font-bold text-orange-800">
        {initial ? t.formTitleEdit : t.formTitleNew}
      </p>
      <label className="block">
        <span className="text-lg font-semibold">{t.medName}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.medNamePh}
          className="mt-1 w-full rounded-2xl border-2 border-stone-300 bg-white px-4 py-4 text-xl outline-none focus:border-orange-500"
        />
      </label>
      <label className="mt-4 block">
        <span className="text-lg font-semibold">{t.time}</span>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="mt-1 w-full rounded-2xl border-2 border-stone-300 bg-white px-4 py-4 text-xl outline-none focus:border-orange-500"
        />
      </label>
      <label className="mt-4 block">
        <span className="text-lg font-semibold">{t.dose}</span>
        <input
          value={dose}
          onChange={(e) => setDose(e.target.value)}
          placeholder={t.dosePh}
          className="mt-1 w-full rounded-2xl border-2 border-stone-300 bg-white px-4 py-4 text-xl outline-none focus:border-orange-500"
        />
      </label>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="submit"
          disabled={!valid}
          className="flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-4 text-xl font-extrabold text-white shadow transition enabled:active:scale-[0.97] enabled:hover:bg-green-700 disabled:opacity-50"
        >
          <Plus className="h-6 w-6" /> {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-2xl border-2 border-stone-300 bg-white px-4 py-4 text-xl font-bold text-stone-700 transition active:scale-[0.97] hover:bg-stone-100"
        >
          {t.cancel}
        </button>
      </div>
    </form>
  );
}
