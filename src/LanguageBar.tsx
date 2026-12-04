import { type Lang } from "./shared";

const LABELS: Record<Lang, string> = {
  en: "English",
  hi: "हिन्दी",
  bn: "বাংলা",
};

export default function LanguageBar({
  lang,
  onLang,
}: {
  lang: Lang;
  onLang: (l: Lang) => void;
}) {
  return (
    <div className="mb-5 flex justify-center">
      <div className="flex rounded-2xl border-2 border-stone-200 bg-white p-1 shadow-sm">
        {(["en", "hi", "bn"] as const).map((code) => (
          <button
            key={code}
            onClick={() => onLang(code)}
            className={`rounded-xl px-4 py-2 text-base font-bold transition ${
              lang === code
                ? "bg-teal-600 text-white"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            {LABELS[code]}
          </button>
        ))}
      </div>
    </div>
  );
}
