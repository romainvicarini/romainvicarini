"use client";

export type Viseme = "rest" | "A" | "E" | "O" | "U" | "M" | "F" | "L";

const VISEME_OF: Record<string, Viseme> = {
  a: "A", á: "A", à: "A", â: "A", ä: "A", h: "A",
  e: "E", é: "E", è: "E", ê: "E", i: "E", í: "E", y: "E", s: "E", z: "E", c: "E", x: "E", g: "E", k: "E",
  o: "O", ó: "O", ô: "O", ö: "O", r: "O",
  u: "U", ú: "U", ü: "U", w: "U", q: "U",
  m: "M", b: "M", p: "M",
  f: "F", v: "F",
  l: "L", t: "L", d: "L", n: "L", j: "L",
};

export function visemesFor(word: string): Viseme[] {
  const out: Viseme[] = [];
  for (const ch of word.toLowerCase()) {
    const v = VISEME_OF[ch];
    if (v) out.push(v);
    else if (/\p{L}/u.test(ch)) out.push(["A", "E", "O"][ch.charCodeAt(0) % 3] as Viseme);
  }
  return out.length ? out : ["A"];
}

let voicesCache: SpeechSynthesisVoice[] = [];
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return Promise.resolve([]);
  const v = speechSynthesis.getVoices();
  if (v.length) return Promise.resolve((voicesCache = v));
  return new Promise((res) => {
    const done = () => res((voicesCache = speechSynthesis.getVoices()));
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1200);
  });
}

const FEMALE = /female|woman|samantha|victoria|karen|moira|tessa|amelie|am[eé]lie|audrey|marie|monica|paulina|luciana|anna|alice|kyoko|yuna|google.*(fran|españ|deutsch|ital)/i;
const MALE = /male|man|daniel|alex|thomas|jorge|diego|luca|yuri|otoya|rocko|fred/i;

export function pickVoice(locale: string, gender: "f" | "m"): SpeechSynthesisVoice | undefined {
  const lang = locale.slice(0, 2);
  const matches = voicesCache.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang));
  if (!matches.length) return undefined;
  const exact = matches.filter((v) => v.lang.replace("_", "-").toLowerCase() === locale.toLowerCase());
  const pool = exact.length ? exact : matches;
  const re = gender === "f" ? FEMALE : MALE;
  const natural = pool.filter((v) => /natural|neural|premium|enhanced|google/i.test(v.name));
  return natural.find((v) => re.test(v.name)) ?? pool.find((v) => re.test(v.name)) ?? natural[0] ?? pool[0];
}

export type SpeakHandlers = {
  onStart?: () => void;
  onWord?: (word: string) => void;
  onEnd?: () => void;
};

export function speak(
  text: string,
  opts: { locale: string; gender: "f" | "m"; pitch: number; rate: number },
  h: SpeakHandlers,
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    h.onEnd?.();
    return () => {};
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = opts.locale;
  const voice = pickVoice(opts.locale, opts.gender);
  if (voice) u.voice = voice;
  u.pitch = opts.pitch;
  u.rate = opts.rate;
  let gotBoundary = false;
  let fallback: ReturnType<typeof setInterval> | undefined;
  const words = text.split(/\s+/).filter(Boolean);
  u.onstart = () => {
    h.onStart?.();
    // Some voices never fire boundary events: drive the mouth from an estimated word clock.
    let i = 0;
    fallback = setInterval(() => {
      if (gotBoundary) return clearInterval(fallback);
      if (i < words.length) h.onWord?.(words[i++]);
    }, 330 / opts.rate);
  };
  u.onboundary = (e) => {
    if (e.name && e.name !== "word") return;
    gotBoundary = true;
    const rest = text.slice(e.charIndex);
    const m = rest.match(/^[^\s.,!?;:¿¡"]+/);
    if (m) h.onWord?.(m[0]);
  };
  const end = () => {
    clearInterval(fallback);
    h.onEnd?.();
  };
  u.onend = end;
  u.onerror = end;
  speechSynthesis.speak(u);
  return () => {
    clearInterval(fallback);
    speechSynthesis.cancel();
  };
}

/* ---------------- Speech recognition ---------------- */
type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

export function recognitionSupported() {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function listen(
  locale: string,
  h: { onInterim: (t: string) => void; onFinal: (t: string) => void; onEnd: () => void; onError: (e: string) => void },
) {
  const w = window as unknown as Record<string, new () => SR>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    h.onError("unsupported");
    return () => {};
  }
  const rec = new Ctor();
  rec.lang = locale;
  rec.interimResults = true;
  rec.continuous = false;
  let finalText = "";
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    h.onInterim((finalText + " " + interim).trim());
  };
  rec.onerror = (e) => h.onError(e.error);
  rec.onend = () => {
    if (finalText.trim()) h.onFinal(finalText.trim());
    h.onEnd();
  };
  rec.start();
  return () => rec.stop();
}
