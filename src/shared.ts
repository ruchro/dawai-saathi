export type Lang = "en" | "hi" | "bn";
export type Mode = "elderly" | "young" | "period";

export const SPEECH_LOCALE: Record<Lang, string> = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
};

export const DATE_LOCALE: Record<Lang, string> = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
};

export const MODE_LABELS: Record<Mode, Record<Lang, string>> = {
  elderly: { en: "Elderly", hi: "बुज़ुर्ग", bn: "বয়স্ক" },
  young: { en: "Young", hi: "युवा", bn: "যুবক" },
  period: { en: "Period", hi: "पीरियड", bn: "পিরিয়ড" },
};

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable — app still works for this session
  }
}

export function format12h(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

export function now12h(): string {
  const d = new Date();
  const period = d.getHours() >= 12 ? "PM" : "AM";
  const hour = d.getHours() % 12 === 0 ? 12 : d.getHours() % 12;
  return `${hour}:${String(d.getMinutes()).padStart(2, "0")} ${period}`;
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

// Bengali often has no installed voice: try any "bn" voice first, then a
// Hindi voice to speak the Bengali text (never silent), then the default.
function pickVoice(
  voices: SpeechSynthesisVoice[],
  lang: Lang
): SpeechSynthesisVoice | undefined {
  const langs =
    lang === "bn" ? ["bn", "hi"] : [SPEECH_LOCALE[lang].split("-")[0]];
  for (const prefix of langs) {
    const match = voices.find((v) =>
      v.lang.replace("_", "-").toLowerCase().startsWith(prefix)
    );
    if (match) return match;
  }
  return undefined;
}

export function speak(text: string, language: string) {
  if (!("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  console.log(
    "[Dawai Saathi] available voices:",
    voices.map((v) => `${v.name} (${v.lang})`)
  );
  synth.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const lang = (SPEECH_LOCALE as Record<string, string>)[language] ?? language;
  utter.lang = lang;
  const voice = pickVoice(voices, language as Lang);
  if (voice) {
    utter.voice = voice;
    console.log(
      `[Dawai Saathi] speaking "${text}" with voice: ${voice.name} (${voice.lang})`
    );
  } else {
    console.log(
      `[Dawai Saathi] no matching voice, default voice speaks "${text}"`
    );
  }
  utter.rate = 0.85;
  utter.volume = 1;
  utter.pitch = 1;
  // Chrome drops utterances queued immediately after cancel()
  window.setTimeout(() => synth.speak(utter), 60);
}
