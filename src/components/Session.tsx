"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LANGUAGES, type Scenario, type Tutor } from "@/lib/data";
import type { Profile, VocabItem } from "@/lib/store";
import { listen, loadVoices, recognitionSupported, speak, visemesFor, type Viseme } from "@/lib/speech";
import Avatar, { type AvatarState } from "./Avatar";

type Turn = {
  role: "user" | "assistant";
  content: string;
  translation?: string;
  correction?: { hasError: boolean; corrected: string; explanation: string };
};
type ApiTurn = {
  reply: string;
  translation: string;
  correction: { hasError: boolean; corrected: string; explanation: string };
  suggestions: string[];
  newWords: { word: string; meaning: string }[];
  scenarioComplete: boolean;
  demo?: boolean;
};

export type SessionResult = { xp: number; minutes: number; words: VocabItem[]; mistakes: number; turns: number };

export default function Session({
  profile,
  tutor,
  scenario,
  onExit,
}: {
  profile: Profile;
  tutor: Tutor;
  scenario: Scenario;
  onExit: (r: SessionResult | null) => void;
}) {
  const lang = LANGUAGES[profile.target];
  const [turns, setTurns] = useState<Turn[]>([]);
  const [state, setState] = useState<AvatarState>("thinking");
  const [viseme, setViseme] = useState<Viseme>("rest");
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [words, setWords] = useState<VocabItem[]>([]);
  const [showText, setShowText] = useState(true);
  const [slow, setSlow] = useState(profile.level === "A1" || profile.level === "A2");
  const [openTr, setOpenTr] = useState<number | null>(null);
  const [demo, setDemo] = useState(false);
  const [done, setDone] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const started = useRef(0);
  const stopSpeak = useRef<() => void>(() => {});
  const stopListen = useRef<() => void>(() => {});
  const visemeTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const scroller = useRef<HTMLDivElement>(null);
  const turnsRef = useRef<Turn[]>([]);
  const canListen = useRef(false);

  useEffect(() => {
    canListen.current = recognitionSupported();
    started.current = Date.now();
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [turns, state]);

  const animateWord = useCallback((word: string, rate: number) => {
    clearInterval(visemeTimer.current);
    const seq = visemesFor(word);
    let i = 0;
    const step = Math.max(55, 85 / rate);
    setViseme(seq[0]);
    visemeTimer.current = setInterval(() => {
      i++;
      if (i < seq.length) setViseme(seq[i]);
      else {
        setViseme("M");
        clearInterval(visemeTimer.current);
      }
    }, step);
  }, []);

  const say = useCallback(
    (text: string) => {
      const rate = slow ? 0.78 : 0.98;
      stopSpeak.current();
      setState("speaking");
      stopSpeak.current = speak(
        text,
        { locale: lang.locale, gender: tutor.voiceGender, pitch: tutor.voicePitch, rate },
        {
          onWord: (w) => animateWord(w, rate),
          onEnd: () => {
            clearInterval(visemeTimer.current);
            setViseme("rest");
            setState("idle");
          },
        },
      );
    },
    [slow, lang.locale, tutor, animateWord],
  );

  const ask = useCallback(
    async (history: Turn[]) => {
      setState("thinking");
      setSuggestions([]);
      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            tutorId: tutor.id,
            scenarioId: scenario.id,
            target: profile.target,
            native: profile.native,
            level: profile.level,
            learnerName: profile.name,
            history: history.slice(-40).map((t) => ({ role: t.role, content: t.content })),
          }),
        });
        const data: ApiTurn = await res.json();
        if (data.demo) setDemo(true);
        setTurns((prev) => {
          const copy = [...prev];
          const lastUser = copy.findLastIndex((t) => t.role === "user");
          if (lastUser >= 0 && data.correction?.hasError) copy[lastUser] = { ...copy[lastUser], correction: data.correction };
          const next = [...copy, { role: "assistant" as const, content: data.reply, translation: data.translation }];
          turnsRef.current = next;
          return next;
        });
        setSuggestions(data.suggestions?.slice(0, 3) ?? []);
        if (data.newWords?.length) {
          setWords((w) => [
            ...w,
            ...data.newWords
              .filter((n) => !w.some((x) => x.word.toLowerCase() === n.word.toLowerCase()))
              .map((n) => ({ ...n, lang: profile.target, addedAt: Date.now(), box: 0 })),
          ]);
        }
        if (data.scenarioComplete) setDone(true);
        say(data.reply);
      } catch {
        setState("idle");
        setTurns((t) => [...t, { role: "assistant", content: "⚠️ Connexion perdue. Réessaie." }]);
      }
    },
    [profile, scenario.id, tutor.id, say],
  );

  // opening line
  useEffect(() => {
    loadVoices().then(() => ask([]));
    return () => {
      stopSpeak.current();
      stopListen.current();
      clearInterval(visemeTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || state === "thinking") return;
    stopSpeak.current();
    setInput("");
    const next = [...turnsRef.current, { role: "user" as const, content: t }];
    turnsRef.current = next;
    setTurns(next);
    ask(next);
  };

  const toggleMic = () => {
    setMicError(null);
    if (state === "listening") {
      stopListen.current();
      return;
    }
    if (!canListen.current) {
      setMicError("La reconnaissance vocale n'est pas supportée par ce navigateur (essaie Chrome ou Edge). Tu peux écrire ta réponse.");
      return;
    }
    stopSpeak.current();
    setState("listening");
    setInput("");
    stopListen.current = listen(lang.locale, {
      onInterim: setInput,
      onFinal: (t) => send(t),
      onEnd: () => setState((s) => (s === "listening" ? "idle" : s)),
      onError: (e) => {
        setState("idle");
        if (e !== "no-speech" && e !== "aborted") setMicError(e === "not-allowed" ? "Autorise l'accès au micro pour parler." : `Micro : ${e}`);
      },
    });
  };

  const finish = () => {
    stopSpeak.current();
    stopListen.current();
    const userTurns = turns.filter((t) => t.role === "user");
    const mistakes = userTurns.filter((t) => t.correction?.hasError).length;
    const minutes = Math.max(1, Math.round((Date.now() - started.current) / 60000));
    if (!userTurns.length) return onExit(null);
    onExit({ xp: userTurns.length * 10 + (done ? 30 : 0) + words.length * 2, minutes, words, mistakes, turns: userTurns.length });
  };

  const lastAssistant = [...turns].reverse().find((t) => t.role === "assistant");

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* header */}
      <div className="flex items-center justify-between px-4 pt-4">
        <button onClick={finish} className="rounded-full bg-white/10 px-3 py-1.5 text-sm" aria-label="Terminer">
          ✕
        </button>
        <div className="text-center">
          <div className="text-sm font-semibold">
            {scenario.emoji} {scenario.title}
          </div>
          <div className="text-xs text-white/50">
            {tutor.name} · {lang.flag} {lang.native} · {profile.level}
          </div>
        </div>
        <button onClick={() => setShowText((v) => !v)} className="rounded-full bg-white/10 px-3 py-1.5 text-xs" title="Afficher / masquer le texte">
          {showText ? "Aa" : "🎧"}
        </button>
      </div>

      {/* avatar stage */}
      <div className="relative flex flex-col items-center pb-2 pt-4">
        <Avatar look={tutor.look} state={state} viseme={viseme} size={showText ? 190 : 270} />
        <div className="mt-3 h-6 text-sm text-white/60">
          {state === "listening" && (
            <span className="wave flex items-end gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="inline-block h-4 w-1 rounded bg-fuchsia-400" style={{ animationDelay: `${i * 0.1}s` }} />
              ))}
              <span className="ml-2">Je t&apos;écoute…</span>
            </span>
          )}
          {state === "thinking" && `${tutor.name} réfléchit…`}
          {state === "speaking" && `${tutor.name} parle`}
        </div>
        {!showText && lastAssistant && state !== "thinking" && (
          <button onClick={() => say(lastAssistant.content)} className="mt-2 rounded-full bg-white/10 px-4 py-2 text-sm">
            🔁 Répéter
          </button>
        )}
        {demo && (
          <div className="mt-2 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] text-amber-200">
            Mode démo — ajoute AI_GATEWAY_API_KEY pour l&apos;IA réelle
          </div>
        )}
      </div>

      {/* transcript */}
      <div ref={scroller} className={`no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 ${showText ? "" : "hidden"}`}>
        <div className="flex flex-col gap-3 pb-4">
          {turns.map((t, i) =>
            t.role === "assistant" ? (
              <div key={i} className="fade-up max-w-[85%] self-start">
                <div className="rounded-2xl rounded-tl-md bg-white/10 px-4 py-3">
                  <p>{t.content}</p>
                  {openTr === i && t.translation && <p className="mt-2 border-t border-white/10 pt-2 text-sm text-white/60">{t.translation}</p>}
                </div>
                <div className="mt-1 flex gap-3 pl-2 text-xs text-white/50">
                  <button onClick={() => say(t.content)}>🔊 Réécouter</button>
                  {t.translation && <button onClick={() => setOpenTr(openTr === i ? null : i)}>🌐 Traduire</button>}
                </div>
              </div>
            ) : (
              <div key={i} className="fade-up max-w-[85%] self-end">
                <div className="rounded-2xl rounded-tr-md bg-gradient-to-br from-violet-500 to-fuchsia-500 px-4 py-3">{t.content}</div>
                {t.correction?.hasError && (
                  <div className="mt-2 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-sm">
                    <div className="text-amber-200">
                      ✏️ <span className="font-semibold">{t.correction.corrected}</span>
                    </div>
                    <div className="mt-1 text-white/70">{t.correction.explanation}</div>
                  </div>
                )}
              </div>
            ),
          )}
          {done && (
            <div className="fade-up rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-center text-sm">
              🎉 Objectif du scénario atteint ! Continue ou termine la leçon.
              <button onClick={finish} className="mt-2 block w-full rounded-xl bg-emerald-500 py-2 font-semibold">
                Terminer & voir mon bilan
              </button>
            </div>
          )}
        </div>
      </div>

      {/* controls */}
      <div className="border-t border-white/10 bg-black/20 px-4 pb-5 pt-3 backdrop-blur">
        {suggestions.length > 0 && state !== "listening" && (
          <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
            <span className="shrink-0 self-center text-xs text-white/40">💡</span>
            {suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10">
                {s}
              </button>
            ))}
          </div>
        )}
        {micError && <p className="mb-2 text-xs text-rose-300">{micError}</p>}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSlow((v) => !v)}
            className={`h-11 shrink-0 rounded-full px-3 text-xs ${slow ? "bg-violet-500/30 text-violet-100" : "bg-white/10"}`}
            title="Vitesse de parole"
          >
            {slow ? "🐢 Lent" : "🐇 Normal"}
          </button>
          <form
            className="flex min-w-0 flex-1 items-center rounded-full border border-white/15 bg-white/5 pl-4"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Réponds en ${lang.native}…`}
              className="min-w-0 flex-1 bg-transparent py-3 outline-none placeholder:text-white/35"
            />
            {input && (
              <button type="submit" className="mr-1 rounded-full bg-white/15 px-3 py-2 text-sm" aria-label="Envoyer">
                ➤
              </button>
            )}
          </form>
          <button
            onClick={toggleMic}
            disabled={state === "thinking"}
            aria-label="Parler"
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl shadow-lg transition active:scale-95 disabled:opacity-40 ${
              state === "listening" ? "avatar-pulse bg-rose-500" : "bg-gradient-to-br from-violet-500 to-fuchsia-500"
            }`}
          >
            {state === "listening" ? "■" : "🎙️"}
          </button>
        </div>
      </div>
    </div>
  );
}
