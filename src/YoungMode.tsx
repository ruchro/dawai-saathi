import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Check,
  Flame,
  BellOff,
  Vibrate,
  Info,
} from "lucide-react";
import {
  type Lang,
  load,
  save,
  format12h,
  now12h,
} from "./shared";
import LanguageBar from "./LanguageBar";

type RemindStyle = "silent" | "vibrate";

interface YoungMed {
  id: string;
  name: string;
  time: string;
  days: number[]; // 0 = Monday ... 6 = Sunday
}

interface YoungEntry {
  id: string;
  medId: string;
  when: string;
  dateKey: string;
}

const KEYS = {
  meds: "ds-young-meds",
  history: "ds-young-history",
  remind: "ds-young-remind",
};

const DAY_LABELS: Record<Lang, string[]> = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  hi: ["सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "रवि"],
  bn: ["সোম", "মঙ্গল", "বুধ", "গুরু", "শুক্র", "শনি", "রবি"],
};

type YoungTr = {
  title: string;
  subtitle: string;
  streakLabel: string;
  myMeds: string;
  addMed: string;
  formTitle: string;
  medName: string;
  medNamePh: string;
  time: string;
  days: string;
  reminderStyle: string;
  silent: string;
  vibrate: string;
  forClass: string;
  takenToday: string;
  note: string;
  empty: string;
  add: string;
  cancel: string;
};

const T: Record<Lang, YoungTr> = {
  en: {
    title: "Young Mode",
    subtitle: "For students & working people",
    streakLabel: "{n} days in a row",
    myMeds: "My Medicines",
    addMed: "Add Medicine",
    formTitle: "New Medicine",
    medName: "Medicine Name",
    medNamePh: "e.g. Vitamin Tablet",
    time: "Time",
    days: "Days",
    reminderStyle: "Reminder Style",
    silent: "Silent",
    vibrate: "Vibrate",
    forClass: "For class / office",
    takenToday: "Taken Today",
    note: "App only reminds you. It never suggests medicine names.",
    empty: "No medicines added yet.",
    add: "Add",
    cancel: "Cancel",
  },
  hi: {
    title: "युवा मोड",
    subtitle: "छात्रों और कामकाजी लोगों के लिए",
    streakLabel: "लगातार {n} दिन",
    myMeds: "मेरी दवाइयाँ",
    addMed: "नई दवाई जोड़ें",
    formTitle: "नई दवाई",
    medName: "दवाई का नाम",
    medNamePh: "जैसे: विटामिन टैबलेट",
    time: "समय",
    days: "दिन",
    reminderStyle: "रिमाइंडर स्टाइल",
    silent: "साइलेंट",
    vibrate: "वाइब्रेट",
    forClass: "क्लास / ऑफिस के लिए",
    takenToday: "आज ले ली",
    note: "ऐप सिर्फ याद दिलाता है। दवाई का नाम कभी नहीं बताता।",
    empty: "अभी कोई दवाई नहीं जोड़ी गई है।",
    add: "जोड़ें",
    cancel: "रद्द करें",
  },
  bn: {
    title: "যুবক মোড",
    subtitle: "ছাত্রছাত্রী ও কর্মজীবীদের জন্য",
    streakLabel: "টানা {n} দিন",
    myMeds: "আমার ঔষধ",
    addMed: "নতুন ঔষধ যোগ করুন",
    formTitle: "নতুন ঔষধ",
    medName: "ঔষধের নাম",
    medNamePh: "যেমন: ভিটামিন ট্যাবলেট",
    time: "সময়",
    days: "দিন",
    reminderStyle: "রিমাইন্ডার স্টাইল",
    silent: "সাইলেন্ট",
    vibrate: "ভাইব্রেট",
    forClass: "ক্লাস / অফিসের জন্য",
    takenToday: "আজ নিয়েছি",
    note: "অ্যাপ শুধু মনে করিয়ে দেয়। ঔষধের নাম কখনও বলে না।",
    empty: "এখনও কোনো ঔষধ যোগ করা হয়নি।",
    add: "যোগ করুন",
    cancel: "বাতিল করুন",
  },
};

function localDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 0 = Monday ... 6 = Sunday
function todayIndex(): number {
  const js = new Date().getDay();
  return js === 0 ? 6 : js - 1;
}

function calcStreak(dates: Set<string>): number {
  let streak = 0;
  const d = new Date();
  if (!dates.has(localDayKey(d))) d.setDate(d.getDate() - 1);
  while (dates.has(localDayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function YoungMode({
  lang,
  onLang,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
}) {
  const t = T[lang];
  const [meds, setMeds] = useState<YoungMed[]>(() => load(KEYS.meds, []));
  const [history, setHistory] = useState<YoungEntry[]>(() =>
    load(KEYS.history, [])
  );
  const [remind, setRemind] = useState<RemindStyle>(() =>
    load<RemindStyle>(KEYS.remind, "silent")
  );
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [time, setTime] = useState("08:00");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4]);

  useEffect(() => save(KEYS.meds, meds), [meds]);
  useEffect(() => save(KEYS.history, history), [history]);
  useEffect(() => save(KEYS.remind, remind), [remind]);

  const today = localDayKey(new Date());
  const takenTodayIds = new Set(
    history.filter((h) => h.dateKey === today).map((h) => h.medId)
  );
  const streak = calcStreak(new Set(history.map((h) => h.dateKey)));
  const todayIdx = todayIndex();

  function addMed() {
    if (!name.trim() || days.length === 0) return;
    setMeds((prev) => [
      ...prev,
      { id: `${Date.now()}`, name: name.trim(), time, days: [...days] },
    ]);
    setName("");
    setTime("08:00");
    setDays([0, 1, 2, 3, 4]);
    setShowForm(false);
  }

  function markTaken(med: YoungMed) {
    setHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        medId: med.id,
        when: now12h(),
        dateKey: today,
      },
      ...prev,
    ]);
  }

  return (
    <div className="pt-4">
      <LanguageBar lang={lang} onLang={onLang} />

      <header className="mb-6 rounded-3xl bg-gradient-to-r from-slate-800 to-teal-700 p-6 text-center text-white shadow-lg">
        <h1 className="text-4xl font-extrabold">{t.title}</h1>
        <p className="mt-2 text-lg font-medium text-teal-100">{t.subtitle}</p>
      </header>

      <div className="mb-6 flex items-center justify-between gap-4 rounded-3xl border-2 border-teal-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100">
            <Flame className="h-9 w-9 text-orange-500" />
          </div>
          <div>
            <p className="text-4xl font-extrabold text-stone-900">{streak}</p>
            <p className="text-lg font-semibold text-stone-500">
              {t.streakLabel.replace("{n}", String(streak))}
            </p>
          </div>
        </div>
      </div>

      <section className="mb-6 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
        <p className="mb-1 text-xl font-extrabold text-stone-900">
          {t.reminderStyle}
        </p>
        <p className="mb-4 text-base text-stone-500">{t.forClass}</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setRemind("silent")}
            className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-4 text-lg font-bold transition ${
              remind === "silent"
                ? "border-teal-600 bg-teal-50 text-teal-800"
                : "border-stone-200 text-stone-500 hover:bg-stone-50"
            }`}
          >
            <BellOff className="h-6 w-6" /> {t.silent}
          </button>
          <button
            onClick={() => setRemind("vibrate")}
            className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-4 text-lg font-bold transition ${
              remind === "vibrate"
                ? "border-teal-600 bg-teal-50 text-teal-800"
                : "border-stone-200 text-stone-500 hover:bg-stone-50"
            }`}
          >
            <Vibrate className="h-6 w-6" /> {t.vibrate}
          </button>
        </div>
      </section>

      <section className="mb-6 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold text-stone-900">{t.myMeds}</h2>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="flex items-center gap-2 rounded-2xl bg-teal-600 px-5 py-3 text-lg font-bold text-white shadow transition hover:bg-teal-700"
          >
            <Plus className="h-6 w-6" /> {t.addMed}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMed();
            }}
            className="mb-5 rounded-2xl border-2 border-teal-200 bg-teal-50 p-4"
          >
            <p className="mb-3 text-lg font-bold text-teal-900">{t.formTitle}</p>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.medNamePh}
              className="w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-teal-500"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-3 w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-teal-500"
            />
            <p className="mt-3 text-base font-semibold text-stone-700">
              {t.days}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DAY_LABELS[lang].map((label, i) => (
                <button
                  type="button"
                  key={label}
                  onClick={() =>
                    setDays((prev) =>
                      prev.includes(i)
                        ? prev.filter((d) => d !== i)
                        : [...prev, i].sort((a, b) => a - b)
                    )
                  }
                  className={`rounded-xl px-3 py-2 text-base font-bold transition ${
                    days.includes(i)
                      ? "bg-teal-600 text-white"
                      : "bg-white text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="submit"
                disabled={!name.trim() || days.length === 0}
                className="rounded-xl bg-teal-600 px-4 py-3 text-lg font-bold text-white transition enabled:hover:bg-teal-700 disabled:opacity-50"
              >
                {t.add}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg font-bold text-stone-700"
              >
                {t.cancel}
              </button>
            </div>
          </form>
        )}

        {meds.length === 0 ? (
          <p className="py-6 text-center text-lg text-stone-500">{t.empty}</p>
        ) : (
          <ul className="space-y-3">
            {meds.map((med) => {
              const taken = takenTodayIds.has(med.id);
              return (
                <li
                  key={med.id}
                  className={`rounded-2xl border-2 p-4 transition-colors ${
                    taken
                      ? "border-teal-500 bg-teal-50"
                      : "border-stone-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xl font-extrabold text-stone-900">
                        {med.name}
                      </p>
                      <p className="mt-1 text-lg font-bold text-teal-700">
                        {format12h(med.time)}
                      </p>
                      <p className="mt-2 flex flex-wrap gap-1">
                        {med.days.map((i) => (
                          <span
                            key={i}
                            className={`rounded-lg px-2 py-1 text-xs font-bold ${
                              i === todayIdx
                                ? "bg-stone-900 text-white"
                                : "bg-stone-100 text-stone-600"
                            }`}
                          >
                            {DAY_LABELS[lang][i]}
                          </span>
                        ))}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setMeds((prev) => prev.filter((m) => m.id !== med.id))
                      }
                      aria-label="Delete"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-red-200 text-red-500 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                  {taken ? (
                    <p className="mt-3 flex items-center gap-2 text-lg font-bold text-teal-800">
                      <Check className="h-6 w-6" /> {t.takenToday}
                    </p>
                  ) : (
                    <button
                      onClick={() => markTaken(med)}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-lg font-bold text-white shadow transition hover:bg-teal-700"
                    >
                      <Check className="h-6 w-6" /> {t.takenToday}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="flex items-start justify-center gap-2 rounded-2xl bg-stone-100 px-4 py-4 text-center text-base font-medium text-stone-600">
        <Info className="mt-0.5 h-5 w-5 shrink-0" /> {t.note}
      </p>
    </div>
  );
}
