"use client";
import { useCallback, useEffect, useState } from "react";
import type { LangCode, Level } from "./data";

export type VocabItem = { word: string; meaning: string; lang: LangCode; addedAt: number; box: number };
export type Profile = {
  name: string;
  native: LangCode;
  target: LangCode;
  level: Level;
  goal: string;
  tutorId: string;
};
export type Progress = {
  xp: number;
  streak: number;
  lastDay: string | null;
  sessions: number;
  minutes: number;
  completed: string[];
};
export type AppState = { profile: Profile | null; progress: Progress; vocab: VocabItem[] };

const KEY = "lingua-avatar:v1";
const initial: AppState = {
  profile: null,
  progress: { xp: 0, streak: 0, lastDay: null, sessions: 0, minutes: 0, completed: [] },
  vocab: [],
};

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial, ...JSON.parse(raw) };
  } catch {}
  return initial;
}

export function useAppState() {
  const [state, setState] = useState<AppState>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(load());
    setReady(true);
  }, []);
  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);
  return { state, update, ready };
}

const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

export function recordSession(p: Progress, xp: number, minutes: number, scenarioId: string): Progress {
  const today = dayKey();
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  const streak = p.lastDay === today ? p.streak : p.lastDay === yesterday ? p.streak + 1 : 1;
  return {
    xp: p.xp + xp,
    streak,
    lastDay: today,
    sessions: p.sessions + 1,
    minutes: p.minutes + minutes,
    completed: p.completed.includes(scenarioId) ? p.completed : [...p.completed, scenarioId],
  };
}
