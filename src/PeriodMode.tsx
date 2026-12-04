import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Lock,
  BellRing,
  BellOff,
  Droplets,
} from "lucide-react";
import {
  type Lang,
  load,
  save,
  format12h,
  DATE_LOCALE,
} from "./shared";
import LanguageBar from "./LanguageBar";

type Phase = "period" | "follicular" | "ovulation" | "luteal";

interface PeriodMed {
  id: string;
  name: string;
  time: string;
}

const KEYS = {
  last: "ds-period-last",
  cycle: "ds-period-cycle",
  meds: "ds-period-meds",
};

const PHASE_BG: Record<Phase, string> = {
  period: "bg-red-500",
  follicular: "bg-emerald-500",
  ovulation: "bg-sky-500",
  luteal: "bg-amber-500",
};

type PeriodTr = {
  title: string;
  privateNote: string;
  lastDate: string;
  cycleLen: string;
  nextDate: string;
  countdown: string;
  countdownToday: string;
  needInfo: string;
  inPhase: string;
  phase: Record<Phase, string>;
  periodMeds: string;
  remindsOnly: string;
  reminderOn: string;
  medName: string;
  medNamePh: string;
  time: string;
  add: string;
  emptyMeds: string;
};

const T: Record<Lang, PeriodTr> = {
  en: {
    title: "Period Tracker",
    privateNote: "100% private — stays on this device only.",
    lastDate: "Last Period Date",
    cycleLen: "Cycle Length (days)",
    nextDate: "Next Period Date",
    countdown: "Next period in {n} days",
    countdownToday: "Next period is today",
    needInfo: "Enter your last period date to begin.",
    inPhase: "You are in {phase} Phase today",
    phase: {
      period: "Period",
      follicular: "Follicular",
      ovulation: "Ovulation",
      luteal: "Luteal",
    },
    periodMeds: "Period Days Medicine",
    remindsOnly: "Reminds only on period days",
    reminderOn: "Reminder active today — period phase",
    medName: "Medicine Name",
    medNamePh: "e.g. Iron Tablet",
    time: "Time",
    add: "Add",
    emptyMeds: "No period medicine added yet.",
  },
  hi: {
    title: "पीरियड ट्रैकर",
    privateNote: "100% प्राइवेट — सिर्फ इसी डिवाइस पर रहता है।",
    lastDate: "पिछली पीरियड तारीख",
    cycleLen: "साइकिल लंबाई (दिन)",
    nextDate: "अगली पीरियड तारीख",
    countdown: "अगली पीरियड {n} दिन में",
    countdownToday: "अगली पीरियड आज है",
    needInfo: "शुरू करने के लिए पिछली पीरियड तारीख भरें।",
    inPhase: "आज आप {phase} फेज़ में हैं",
    phase: {
      period: "पीरियड",
      follicular: "फॉलिक्युलर",
      ovulation: "ओवुलेशन",
      luteal: "ल्यूटियल",
    },
    periodMeds: "पीरियड के दिनों की दवाई",
    remindsOnly: "सिर्फ पीरियड के दिनों में याद दिलाता है",
    reminderOn: "आज रिमाइंडर चालू है — पीरियड फेज़",
    medName: "दवाई का नाम",
    medNamePh: "जैसे: आयरन टैबलेट",
    time: "समय",
    add: "जोड़ें",
    emptyMeds: "अभी कोई पीरियड दवाई नहीं जोड़ी गई है।",
  },
  bn: {
    title: "পিরিয়ড ট্র্যাকার",
    privateNote: "100% প্রাইভেট — শুধু এই ডিভাইসেই থাকে।",
    lastDate: "শেষ পিরিয়ডের তারিখ",
    cycleLen: "সাইকেলের দৈর্ঘ্য (দিন)",
    nextDate: "পরের পিরিয়ডের তারিখ",
    countdown: "পরের পিরিয়ড {n} দিনে",
    countdownToday: "পরের পিরিয়ড আজ",
    needInfo: "শুরু করতে শেষ পিরিয়ডের তারিখ লিখুন।",
    inPhase: "আজ আপনি {phase} পর্যায়ে আছেন",
    phase: {
      period: "পিরিয়ড",
      follicular: "ফলিকুলার",
      ovulation: "ওভুলেশন",
      luteal: "লুটিয়াল",
    },
    periodMeds: "পিরিয়ডের দিনের ঔষধ",
    remindsOnly: "শুধু পিরিয়ডের দিনে মনে করিয়ে দেয়",
    reminderOn: "আজ রিমাইন্ডার চালু — পিরিয়ড পর্যায়",
    medName: "ঔষধের নাম",
    medNamePh: "যেমন: আয়রন ট্যাবলেট",
    time: "সময়",
    add: "যোগ করুন",
    emptyMeds: "এখনও কোনো পিরিয়ড ঔষধ যোগ করা হয়নি।",
  },
};

function parseDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function diffDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function phaseFor(cycleDay: number, cycle: number): Phase {
  const ovDay = Math.max(cycle - 14, 6);
  if (cycleDay <= 5) return "period";
  if (cycleDay < ovDay) return "follicular";
  if (cycleDay === ovDay) return "ovulation";
  return "luteal";
}

export function PeriodMode({
  lang,
  onLang,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
}) {
  const t = T[lang];
  const [lastDate, setLastDate] = useState<string>(() =>
    load(KEYS.last, "")
  );
  const [cycle, setCycle] = useState<number>(() => load(KEYS.cycle, 28));
  const [meds, setMeds] = useState<PeriodMed[]>(() => load(KEYS.meds, []));
  const [name, setName] = useState("");
  const [time, setTime] = useState("20:00");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => save(KEYS.last, lastDate), [lastDate]);
  useEffect(() => save(KEYS.cycle, cycle), [cycle]);
  useEffect(() => save(KEYS.meds, meds), [meds]);

  const last = lastDate ? parseDate(lastDate) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let info: { next: Date; countdown: number; phase: Phase } | null = null;
  if (last && cycle >= 15 && cycle <= 60) {
    const diff = diffDays(today, last);
    if (diff >= 0) {
      const r = diff % cycle;
      const cycleDay = r + 1;
      const countdown =
        diff === 0 ? cycle : r === 0 ? 0 : cycle - r;
      const next = countdown === 0 ? today : addDays(today, countdown);
      info = { next, countdown, phase: phaseFor(cycleDay, cycle) };
    }
  }

  function addMed() {
    if (!name.trim()) return;
    setMeds((prev) => [
      ...prev,
      { id: `${Date.now()}`, name: name.trim(), time },
    ]);
    setName("");
    setTime("20:00");
    setShowForm(false);
  }

  return (
    <div className="pt-4">
      <LanguageBar lang={lang} onLang={onLang} />

      <header className="mb-6 rounded-3xl bg-gradient-to-r from-rose-600 to-rose-400 p-6 text-center text-white shadow-lg">
        <h1 className="text-4xl font-extrabold">{t.title}</h1>
        <p className="mt-2 flex items-center justify-center gap-2 text-base font-medium text-rose-100">
          <Lock className="h-5 w-5" /> {t.privateNote}
        </p>
      </header>

      <section className="mb-6 rounded-3xl border-2 border-rose-200 bg-white p-5 shadow-sm">
        <label className="block">
          <span className="text-lg font-bold text-stone-800">{t.lastDate}</span>
          <input
            type="date"
            value={lastDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setLastDate(e.target.value)}
            className="mt-1 w-full rounded-2xl border-2 border-stone-300 bg-white px-4 py-4 text-xl outline-none focus:border-rose-500"
          />
        </label>
        <label className="mt-4 block">
          <span className="text-lg font-bold text-stone-800">{t.cycleLen}</span>
          <input
            type="number"
            min={15}
            max={60}
            value={cycle}
            onChange={(e) => setCycle(Number(e.target.value) || 0)}
            className="mt-1 w-full rounded-2xl border-2 border-stone-300 bg-white px-4 py-4 text-xl outline-none focus:border-rose-500"
          />
        </label>
      </section>

      {!info ? (
        <p className="mb-6 rounded-3xl bg-rose-50 px-5 py-6 text-center text-xl font-semibold text-rose-800">
          {t.needInfo}
        </p>
      ) : (
        <>
          <section className="mb-6 rounded-3xl border-2 border-rose-300 bg-rose-50 p-5 text-center shadow-sm">
            <p className="text-lg font-semibold text-stone-600">
              {t.nextDate}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-stone-900">
              {info.next.toLocaleDateString(DATE_LOCALE[lang], {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <p className="mt-4 text-3xl font-extrabold text-rose-700">
              {info.countdown === 0
                ? t.countdownToday
                : t.countdown.replace("{n}", String(info.countdown))}
            </p>
          </section>

          <section className="mb-6 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
            <div className="grid grid-cols-2 gap-3">
              {(["period", "follicular", "ovulation", "luteal"] as const).map(
                (p) => (
                  <div
                    key={p}
                    className={`rounded-2xl p-4 text-center text-lg font-extrabold text-white shadow ${
                      PHASE_BG[p]
                    } ${info.phase === p ? "ring-4 ring-stone-800 ring-offset-2" : "opacity-70"}`}
                  >
                    {t.phase[p]}
                  </div>
                )
              )}
            </div>
            <p className="mt-5 text-center text-2xl font-extrabold text-stone-900">
              {t.inPhase.replace("{phase}", t.phase[info.phase])}
            </p>
          </section>
        </>
      )}

      <section className="mb-6 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold text-stone-900">
            <Droplets className="h-7 w-7 text-rose-500" /> {t.periodMeds}
          </h2>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="flex items-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-lg font-bold text-white shadow transition hover:bg-rose-700"
          >
            <Plus className="h-6 w-6" /> {t.add}
          </button>
        </div>

        <p className="mb-4 flex items-center gap-2 rounded-xl bg-stone-100 px-4 py-3 text-base font-semibold text-stone-600">
          {info?.phase === "period" ? (
            <BellRing className="h-5 w-5 shrink-0 text-green-600" />
          ) : (
            <BellOff className="h-5 w-5 shrink-0" />
          )}
          {info?.phase === "period" ? t.reminderOn : t.remindsOnly}
        </p>

        {showForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMed();
            }}
            className="mb-5 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4"
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.medNamePh}
              className="w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-rose-500"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-3 w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-rose-500"
            />
            <button
              type="submit"
              disabled={!name.trim()}
              className="mt-4 w-full rounded-xl bg-rose-600 px-4 py-3 text-lg font-bold text-white transition enabled:hover:bg-rose-700 disabled:opacity-50"
            >
              {t.add}
            </button>
          </form>
        )}

        {meds.length === 0 ? (
          <p className="py-4 text-center text-lg text-stone-500">
            {t.emptyMeds}
          </p>
        ) : (
          <ul className="space-y-3">
            {meds.map((med) => (
              <li
                key={med.id}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-rose-100 bg-rose-50 p-4"
              >
                <div>
                  <p className="text-xl font-extrabold text-stone-900">
                    {med.name}
                  </p>
                  <p className="text-lg font-bold text-rose-700">
                    {format12h(med.time)}
                  </p>
                </div>
                <button
                  onClick={() =>
                    setMeds((prev) => prev.filter((m) => m.id !== med.id))
                  }
                  aria-label="Delete"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-red-200 bg-white text-red-500 transition hover:bg-red-50"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
