"use client";
import { useState } from "react";
import Avatar from "@/components/Avatar";
import Onboarding, { Primary } from "@/components/Onboarding";
import Session, { type SessionResult } from "@/components/Session";
import { LANGUAGES, LEVELS, SCENARIOS, TUTORS, type Scenario } from "@/lib/data";
import { recordSession, useAppState } from "@/lib/store";

type View = { name: "home" } | { name: "session"; scenario: Scenario } | { name: "summary"; result: SessionResult } | { name: "vocab" } | { name: "profile" };

type Ctx = Omit<ReturnType<typeof useAppState>, "ready">;

const LEVEL_ORDER = LEVELS.map((l) => l.id);

export default function Page() {
  const { state, update, ready } = useAppState();
  const [view, setView] = useState<View>({ name: "home" });

  return (
    <main className="mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden sm:my-4 sm:h-[calc(100dvh-2rem)] sm:rounded-[2.2rem] sm:border sm:border-white/10 sm:bg-black/20 sm:shadow-2xl">
      {!ready ? null : !state.profile ? (
        <Onboarding onDone={(p) => update((s) => ({ ...s, profile: p }))} />
      ) : view.name === "session" ? (
        <Session
          profile={state.profile}
          tutor={TUTORS.find((t) => t.id === state.profile!.tutorId) ?? TUTORS[0]}
          scenario={view.scenario}
          onExit={(r) => {
            if (!r) return setView({ name: "home" });
            update((s) => ({
              ...s,
              progress: recordSession(s.progress, r.xp, r.minutes, view.scenario.id),
              vocab: [...s.vocab, ...r.words.filter((w) => !s.vocab.some((v) => v.word.toLowerCase() === w.word.toLowerCase()))],
            }));
            setView({ name: "summary", result: r });
          }}
        />
      ) : (
        <>
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
            {view.name === "home" && <Home state={state} update={update} onStart={(scenario) => setView({ name: "session", scenario })} />}
            {view.name === "summary" && <Summary r={view.result} onDone={() => setView({ name: "home" })} />}
            {view.name === "vocab" && <Vocab state={state} update={update} />}
            {view.name === "profile" && <ProfileView state={state} update={update} />}
          </div>
          <nav className="grid grid-cols-3 border-t border-white/10 bg-black/30 py-2 text-xs backdrop-blur">
            {(
              [
                ["home", "🏠", "Leçons"],
                ["vocab", "📚", "Vocabulaire"],
                ["profile", "👤", "Profil"],
              ] as const
            ).map(([n, icon, label]) => (
              <button key={n} onClick={() => setView({ name: n } as View)} className={`flex flex-col items-center gap-0.5 py-1 ${view.name === n ? "text-white" : "text-white/45"}`}>
                <span className="text-xl">{icon}</span>
                {label}
              </button>
            ))}
          </nav>
        </>
      )}
    </main>
  );
}

function Stat({ icon, v }: { icon: string; v: number }) {
  return (
    <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">
      {icon} {v}
    </span>
  );
}
function Big({ v, l }: { v: React.ReactNode; l: string }) {
  return (
    <div className="rounded-2xl bg-white/5 p-3">
      <div className="text-2xl font-bold">{v}</div>
      <div className="text-xs text-white/50">{l}</div>
    </div>
  );
}

function Home({ state, onStart }: Ctx & { onStart: (s: Scenario) => void }) {
  const p = state.profile!;
  const tutor = TUTORS.find((t) => t.id === p.tutorId) ?? TUTORS[0];
  const lang = LANGUAGES[p.target];
  const lvl = LEVEL_ORDER.indexOf(p.level);
  return (
    <div className="px-5 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-white/50">Salut {p.name} 👋</p>
          <h1 className="text-2xl font-bold">
            {lang.flag} {lang.native}
          </h1>
        </div>
        <div className="flex gap-2 text-sm">
          <Stat icon="🔥" v={state.progress.streak} />
          <Stat icon="⚡" v={state.progress.xp} />
        </div>
      </div>

      <button
        onClick={() => onStart(SCENARIOS[0])}
        className="relative mt-5 flex w-full items-center gap-4 overflow-hidden rounded-3xl p-4 text-left shadow-xl transition active:scale-[.99]"
        style={{ background: `linear-gradient(135deg, ${tutor.look.bg[0]}, ${tutor.look.bg[1]})` }}
      >
        <Avatar look={tutor.look} state="idle" viseme="rest" size={110} ring={false} />
        <div className="text-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Appel vidéo</p>
          <p className="text-xl font-bold">Parler avec {tutor.name}</p>
          <p className="text-sm opacity-80">Conversation libre, à ton rythme</p>
          <span className="mt-2 inline-block rounded-full bg-black/80 px-4 py-1.5 text-sm font-semibold text-white">📞 Démarrer</span>
        </div>
      </button>

      <h2 className="mb-3 mt-7 text-lg font-bold">Scénarios de la vie réelle</h2>
      <div className="grid grid-cols-2 gap-3">
        {SCENARIOS.slice(1).map((s) => {
          const locked = s.minLevel && LEVEL_ORDER.indexOf(s.minLevel) > lvl;
          const doneS = state.progress.completed.includes(s.id);
          return (
            <button
              key={s.id}
              onClick={() => onStart(s)}
              className="relative flex flex-col items-start rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition hover:bg-white/10 active:scale-[.98]"
            >
              <span className="text-3xl">{s.emoji}</span>
              <span className="mt-2 font-semibold leading-tight">{s.title}</span>
              <span className="text-xs text-white/50">{s.desc}</span>
              {doneS && <span className="absolute right-3 top-3 text-emerald-400">✓</span>}
              {locked && <span className="absolute right-3 top-3 rounded-full bg-white/10 px-2 text-[10px]">{s.minLevel}+</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Summary({ r, onDone }: { r: SessionResult; onDone: () => void }) {
  return (
    <div className="flex min-h-full flex-col px-5 pb-6 pt-10 text-center">
      <div className="text-6xl">🏆</div>
      <h1 className="mt-3 text-2xl font-bold">Bien joué !</h1>
      <p className="text-white/60">Leçon terminée</p>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <Big v={`+${r.xp}`} l="XP" />
        <Big v={r.turns} l="Répliques" />
        <Big v={r.mistakes} l="Corrections" />
      </div>
      {r.words.length > 0 && (
        <div className="mt-6 rounded-2xl bg-white/5 p-4 text-left">
          <p className="mb-2 font-semibold">📚 Nouveaux mots ({r.words.length})</p>
          {r.words.map((w) => (
            <div key={w.word} className="flex justify-between border-t border-white/5 py-2 text-sm">
              <span className="font-medium">{w.word}</span>
              <span className="text-white/60">{w.meaning}</span>
            </div>
          ))}
        </div>
      )}
      <div className="mt-8 flex flex-1 flex-col">
        <Primary onClick={onDone}>Continuer</Primary>
      </div>
    </div>
  );
}

function Vocab({ state, update }: Ctx) {
  const items = state.vocab.filter((v) => v.lang === state.profile!.target);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const due = [...items].sort((a, b) => a.box - b.box);
  const card = due[i % Math.max(1, due.length)];
  const grade = (ok: boolean) => {
    update((s) => ({
      ...s,
      vocab: s.vocab.map((v) => (v.word === card.word && v.lang === card.lang ? { ...v, box: ok ? Math.min(5, v.box + 1) : 0 } : v)),
    }));
    setFlip(false);
    setI((x) => x + 1);
  };
  return (
    <div className="px-5 pb-6 pt-6">
      <h1 className="text-2xl font-bold">Vocabulaire</h1>
      <p className="text-sm text-white/50">{items.length} mots appris en conversation</p>
      {!items.length ? (
        <p className="mt-10 text-center text-white/50">Discute avec ton tuteur : les mots utiles apparaîtront ici.</p>
      ) : (
        <>
          <button onClick={() => setFlip((f) => !f)} className="mt-6 flex h-48 w-full flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500/40 to-fuchsia-500/30 p-6 text-center">
            <span className="text-2xl font-bold">{card.word}</span>
            {flip ? <span className="mt-3 text-white/80">{card.meaning}</span> : <span className="mt-3 text-xs text-white/50">Touche pour révéler</span>}
          </button>
          {flip && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button onClick={() => grade(false)} className="rounded-2xl bg-rose-500/30 py-3 font-semibold">
                À revoir
              </button>
              <button onClick={() => grade(true)} className="rounded-2xl bg-emerald-500/30 py-3 font-semibold">
                Je savais ✓
              </button>
            </div>
          )}
          <div className="mt-6 divide-y divide-white/5 rounded-2xl bg-white/5">
            {items.map((w) => (
              <div key={w.word} className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="font-medium">{w.word}</span>
                <span className="flex items-center gap-2 text-white/60">
                  {w.meaning}
                  <span className="flex gap-0.5">
                    {[0, 1, 2, 3, 4].map((b) => (
                      <span key={b} className={`h-1.5 w-1.5 rounded-full ${b < w.box ? "bg-emerald-400" : "bg-white/15"}`} />
                    ))}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ProfileView({ state, update }: Ctx) {
  const p = state.profile!;
  return (
    <div className="px-5 pb-6 pt-6">
      <h1 className="text-2xl font-bold">Profil</h1>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <Big v={state.progress.sessions} l="Leçons" />
        <Big v={state.progress.minutes} l="Minutes" />
        <Big v={state.progress.streak} l="Jours 🔥" />
      </div>
      <h2 className="mb-3 mt-6 font-semibold">Mon tuteur</h2>
      <div className="grid grid-cols-4 gap-2">
        {TUTORS.map((t) => (
          <button
            key={t.id}
            onClick={() => update((s) => ({ ...s, profile: { ...s.profile!, tutorId: t.id } }))}
            className={`flex flex-col items-center rounded-2xl border p-2 text-xs ${p.tutorId === t.id ? "border-violet-400 bg-violet-500/20" : "border-white/10"}`}
          >
            <Avatar look={t.look} state="idle" viseme="rest" size={56} />
            {t.name}
          </button>
        ))}
      </div>
      <h2 className="mb-3 mt-6 font-semibold">Niveau</h2>
      <div className="flex gap-2">
        {LEVELS.map((l) => (
          <button
            key={l.id}
            onClick={() => update((s) => ({ ...s, profile: { ...s.profile!, level: l.id } }))}
            className={`flex-1 rounded-xl py-2 text-sm font-semibold ${p.level === l.id ? "bg-violet-500" : "bg-white/10"}`}
          >
            {l.id}
          </button>
        ))}
      </div>
      <h2 className="mb-3 mt-6 font-semibold">Langue apprise</h2>
      <div className="grid grid-cols-4 gap-2">
        {(Object.keys(LANGUAGES) as (keyof typeof LANGUAGES)[])
          .filter((c) => c !== p.native)
          .map((c) => (
            <button
              key={c}
              onClick={() => update((s) => ({ ...s, profile: { ...s.profile!, target: c } }))}
              className={`rounded-xl py-2 text-2xl ${p.target === c ? "bg-violet-500/40 ring-1 ring-violet-300" : "bg-white/5"}`}
              title={LANGUAGES[c].name}
            >
              {LANGUAGES[c].flag}
            </button>
          ))}
      </div>
      <button
        onClick={() => {
          if (confirm("Réinitialiser toute ta progression ?")) update(() => ({ profile: null, progress: { xp: 0, streak: 0, lastDay: null, sessions: 0, minutes: 0, completed: [] }, vocab: [] }));
        }}
        className="mt-8 w-full rounded-2xl border border-rose-400/30 py-3 text-sm text-rose-300"
      >
        Réinitialiser
      </button>
    </div>
  );
}
