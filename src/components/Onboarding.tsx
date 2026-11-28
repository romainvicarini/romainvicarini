"use client";
import { useState } from "react";
import { GOALS, LANGUAGES, LEVELS, TUTORS, type LangCode, type Level } from "@/lib/data";
import type { Profile } from "@/lib/store";
import Avatar from "./Avatar";

const STEPS = ["target", "native", "level", "goal", "tutor", "name"] as const;

export default function Onboarding({ onDone }: { onDone: (p: Profile) => void }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ name: "", native: "fr", target: "en", level: "A2", goal: GOALS[0], tutorId: TUTORS[0].id });
  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : onDone(p));
  const set = <K extends keyof Profile>(k: K, v: Profile[K], advance = true) => {
    setP((x) => ({ ...x, [k]: v }));
    if (advance) setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 180);
  };
  const s = STEPS[step];
  const tutor = TUTORS.find((t) => t.id === p.tutorId)!;

  return (
    <div className="flex min-h-full flex-1 flex-col px-5 pb-8 pt-6">
      <div className="mb-6 flex items-center gap-3">
        {step > 0 && (
          <button onClick={() => setStep(step - 1)} className="rounded-full bg-white/10 px-3 py-1 text-sm" aria-label="Retour">
            ←
          </button>
        )}
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400 transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div key={s} className="fade-up flex flex-1 flex-col">
        {s === "target" && (
          <>
            <Title k="Quelle langue veux-tu apprendre ?" />
            <Grid>
              {(Object.keys(LANGUAGES) as LangCode[]).map((c) => (
                <Choice key={c} active={p.target === c} onClick={() => set("target", c)}>
                  <span className="text-3xl">{LANGUAGES[c].flag}</span>
                  <span className="font-semibold">{LANGUAGES[c].native}</span>
                </Choice>
              ))}
            </Grid>
          </>
        )}
        {s === "native" && (
          <>
            <Title k="Quelle est ta langue maternelle ?" sub="Pour les traductions et explications." />
            <Grid>
              {(Object.keys(LANGUAGES) as LangCode[])
                .filter((c) => c !== p.target)
                .map((c) => (
                  <Choice key={c} active={p.native === c} onClick={() => set("native", c)}>
                    <span className="text-3xl">{LANGUAGES[c].flag}</span>
                    <span className="font-semibold">{LANGUAGES[c].native}</span>
                  </Choice>
                ))}
            </Grid>
          </>
        )}
        {s === "level" && (
          <>
            <Title k="Quel est ton niveau ?" />
            <div className="flex flex-col gap-3">
              {LEVELS.map((l) => (
                <Choice key={l.id} row active={p.level === l.id} onClick={() => set("level", l.id as Level)}>
                  <span className="w-10 rounded-lg bg-white/10 py-1 text-center text-sm font-bold">{l.id}</span>
                  <span className="flex flex-col text-left">
                    <span className="font-semibold">{l.label}</span>
                    <span className="text-sm text-white/60">{l.desc}</span>
                  </span>
                </Choice>
              ))}
            </div>
          </>
        )}
        {s === "goal" && (
          <>
            <Title k="Pourquoi apprends-tu ?" />
            <div className="flex flex-col gap-3">
              {GOALS.map((g) => (
                <Choice key={g} row active={p.goal === g} onClick={() => set("goal", g)}>
                  <span className="font-semibold">{g}</span>
                </Choice>
              ))}
            </div>
          </>
        )}
        {s === "tutor" && (
          <>
            <Title k="Choisis ton tuteur IA" sub="Tu pourras en changer à tout moment." />
            <div className="mb-4 flex justify-center">
              <Avatar look={tutor.look} state="idle" viseme="rest" size={180} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {TUTORS.map((t) => (
                <Choice key={t.id} active={p.tutorId === t.id} onClick={() => set("tutorId", t.id, false)}>
                  <Avatar look={t.look} state="idle" viseme="rest" size={64} />
                  <span className="font-semibold">{t.name}</span>
                  <span className="text-xs text-white/60">{t.tagline}</span>
                </Choice>
              ))}
            </div>
            <Primary onClick={next}>Continuer avec {tutor.name}</Primary>
          </>
        )}
        {s === "name" && (
          <>
            <Title k="Comment t'appelles-tu ?" sub={`${tutor.name} aimerait savoir comment t'appeler.`} />
            <input
              autoFocus
              value={p.name}
              onChange={(e) => setP({ ...p, name: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && p.name.trim() && next()}
              placeholder="Ton prénom"
              className="rounded-2xl border border-white/15 bg-white/5 px-4 py-4 text-lg outline-none focus:border-violet-400"
            />
            <Primary disabled={!p.name.trim()} onClick={next}>
              C&apos;est parti 🚀
            </Primary>
          </>
        )}
      </div>
    </div>
  );
}

function Title({ k, sub }: { k: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold leading-tight">{k}</h1>
      {sub && <p className="mt-1 text-white/60">{sub}</p>}
    </div>
  );
}
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}
function Choice({ children, active, onClick, row }: { children: React.ReactNode; active: boolean; onClick: () => void; row?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex ${row ? "flex-row items-center gap-3 px-4 py-3" : "flex-col items-center gap-2 p-4"} rounded-2xl border transition active:scale-[.98] ${
        active ? "border-violet-400 bg-violet-500/20" : "border-white/10 bg-white/5 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}
export function Primary({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className="mt-auto w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 py-4 text-lg font-semibold shadow-lg shadow-fuchsia-500/20 transition active:scale-[.98] disabled:opacity-40"
      style={{ marginTop: "auto" }}
    >
      {children}
    </button>
  );
}
