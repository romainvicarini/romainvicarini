"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { AvatarLook } from "@/lib/data";
import type { Viseme } from "@/lib/speech";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking";

// Mouth geometry per viseme: width, open height, roundness (0 flat → 1 round), teeth visible
const MOUTH: Record<Viseme, { w: number; h: number; teeth: boolean }> = {
  rest: { w: 13, h: 0, teeth: false },
  A: { w: 12, h: 9, teeth: true },
  E: { w: 15, h: 5, teeth: true },
  O: { w: 8, h: 8, teeth: false },
  U: { w: 6, h: 5, teeth: false },
  M: { w: 12, h: 0.6, teeth: false },
  F: { w: 12, h: 3, teeth: true },
  L: { w: 11, h: 5, teeth: true },
};

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  const r = c(n >> 16), g = c((n >> 8) & 255), b = c(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export default function Avatar({
  look,
  state,
  viseme,
  size = 280,
  ring = true,
}: {
  look: AvatarLook;
  state: AvatarState;
  viseme: Viseme;
  size?: number;
  ring?: boolean;
}) {
  const [blink, setBlink] = useState(false);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const ref = useRef<SVGSVGElement>(null);
  const id = `av${useId().replace(/:/g, "")}`;

  // natural random blinking
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 130);
        loop();
      }, 2200 + Math.random() * 3200);
    };
    loop();
    return () => clearTimeout(t);
  }, []);

  // eyes follow pointer
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      const dy = (e.clientY - (r.top + r.height * 0.4)) / window.innerHeight;
      setGaze({ x: Math.max(-1, Math.min(1, dx * 3)), y: Math.max(-1, Math.min(1, dy * 3)) });
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const m = MOUTH[state === "speaking" ? viseme : "rest"];
  const g = state === "thinking" ? { x: 0.7, y: -0.9 } : gaze;
  const browLift = state === "thinking" ? -3 : state === "listening" ? -2 : state === "speaking" && (viseme === "A" || viseme === "O") ? -1.5 : 0;
  const skinDark = shade(look.skin, -28);
  const hairLight = shade(look.hair, 30);
  const eyeClose = blink ? 0.08 : state === "listening" ? 1.08 : 1;

  return (
    <div className="relative select-none" style={{ width: size, height: size }}>
      {ring && (
        <div
          className={`absolute inset-0 rounded-full transition-all duration-500 ${
            state === "listening" ? "avatar-pulse" : state === "speaking" ? "avatar-glow" : ""
          }`}
          style={{ background: `linear-gradient(135deg, ${look.bg[0]}, ${look.bg[1]})` }}
        />
      )}
      <svg
        ref={ref}
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className="relative"
        style={{ clipPath: ring ? "circle(50%)" : undefined }}
        aria-label="Avatar du tuteur"
        role="img"
      >
        <defs>
          <radialGradient id={`${id}-skin`} cx="45%" cy="38%" r="70%">
            <stop offset="0%" stopColor={shade(look.skin, 18)} />
            <stop offset="100%" stopColor={look.skin} />
          </radialGradient>
          <linearGradient id={`${id}-shirt`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={shade(look.shirt, 25)} />
            <stop offset="100%" stopColor={shade(look.shirt, -20)} />
          </linearGradient>
          <clipPath id={`${id}-mouth`}>
            <ellipse cx="100" cy="132" rx={m.w} ry={Math.max(m.h, 0.01)} />
          </clipPath>
        </defs>

        <g className={`avatar-body avatar-${state}`}>
          {/* back hair */}
          {look.hairStyle === "long" && <path d="M52 92 Q48 160 64 182 L136 182 Q152 160 148 92 Z" fill={look.hair} />}
          {look.hairStyle === "curly" && (
            <g fill={look.hair}>
              {[...Array(9)].map((_, i) => (
                <circle key={i} cx={60 + i * 10} cy={62 - Math.sin((i / 8) * Math.PI) * 16} r="15" />
              ))}
            </g>
          )}

          {/* torso */}
          <path d="M30 200 Q34 160 70 152 L130 152 Q166 160 170 200 Z" fill={`url(#${id}-shirt)`} />
          <path d="M84 152 L100 172 L116 152 Z" fill={skinDark} opacity="0.55" />
          {/* neck */}
          <path d="M86 128 L86 156 Q100 166 114 156 L114 128 Z" fill={skinDark} />

          <g className="avatar-head">
            {/* ears */}
            <ellipse cx="57" cy="104" rx="8" ry="12" fill={look.skin} />
            <ellipse cx="143" cy="104" rx="8" ry="12" fill={look.skin} />
            {/* head */}
            <ellipse cx="100" cy="100" rx="43" ry="50" fill={`url(#${id}-skin)`} />
            {/* cheeks */}
            <ellipse cx="74" cy="120" rx="8" ry="5" fill="#ff7a7a" opacity="0.22" />
            <ellipse cx="126" cy="120" rx="8" ry="5" fill="#ff7a7a" opacity="0.22" />

            {/* beard */}
            {look.beard && (
              <path d="M62 112 Q64 150 100 154 Q136 150 138 112 Q130 132 118 138 Q100 128 82 138 Q70 132 62 112 Z" fill={look.hair} opacity="0.9" />
            )}

            {/* front hair */}
            {look.hairStyle === "long" && (
              <path d="M56 98 Q54 50 100 46 Q148 48 146 98 Q138 72 112 64 Q96 80 64 84 Q58 90 56 98 Z" fill={look.hair} />
            )}
            {look.hairStyle === "bun" && (
              <g fill={look.hair}>
                <circle cx="100" cy="40" r="17" />
                <path d="M57 96 Q56 52 100 50 Q144 52 143 96 Q134 70 100 66 Q70 68 57 96 Z" />
              </g>
            )}
            {look.hairStyle === "short" && <path d="M57 92 Q58 48 102 48 Q144 50 143 92 Q130 64 100 66 Q76 64 57 92 Z" fill={look.hair} />}
            {look.hairStyle === "curly" && (
              <g fill={look.hair}>
                {[...Array(7)].map((_, i) => (
                  <circle key={i} cx={66 + i * 11.3} cy={60 + Math.abs(i - 3) * 3} r="11" />
                ))}
              </g>
            )}
            {look.hairStyle === "buzz" && <path d="M58 90 Q60 50 100 50 Q140 50 142 90 Q132 64 100 62 Q68 64 58 90 Z" fill={look.hair} opacity="0.85" />}
            {look.hairStyle !== "buzz" && <path d="M78 58 Q100 50 122 58" stroke={hairLight} strokeWidth="2" fill="none" opacity="0.5" />}

            {/* brows */}
            <g style={{ transform: `translateY(${browLift}px)`, transition: "transform 180ms ease" }}>
              <path d="M70 84 Q80 78 90 83" stroke={look.hair} strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <path d="M110 83 Q120 78 130 84" stroke={look.hair} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </g>

            {/* eyes */}
            {[80, 120].map((cx) => (
              <g key={cx} style={{ transform: `scaleY(${eyeClose})`, transformOrigin: `${cx}px 98px`, transition: "transform 90ms ease" }}>
                <ellipse cx={cx} cy="98" rx="8.5" ry="7.5" fill="#fff" />
                <circle cx={cx + g.x * 3} cy={98 + g.y * 2.4} r="5" fill={look.eyes} style={{ transition: "cx 120ms, cy 120ms" }} />
                <circle cx={cx + g.x * 3} cy={98 + g.y * 2.4} r="2.3" fill="#0b0b0b" style={{ transition: "cx 120ms, cy 120ms" }} />
                <circle cx={cx + g.x * 3 + 1.8} cy={96 + g.y * 2.4} r="1.3" fill="#fff" />
                <path d={`M${cx - 9} 94 Q${cx} 88 ${cx + 9} 94`} stroke={skinDark} strokeWidth="1.2" fill="none" opacity="0.6" />
              </g>
            ))}

            {look.glasses && (
              <g stroke="#1a1a1a" strokeWidth="2.4" fill="rgba(255,255,255,0.08)">
                <rect x="67" y="88" width="26" height="20" rx="7" />
                <rect x="107" y="88" width="26" height="20" rx="7" />
                <path d="M93 97 Q100 93 107 97" fill="none" />
              </g>
            )}

            {/* nose */}
            <path d="M100 102 Q96 114 99 117 Q102 118 105 116" stroke={skinDark} strokeWidth="2" fill="none" strokeLinecap="round" />

            {/* mouth */}
            {m.h < 1 ? (
              <path
                d={
                  state === "listening" || state === "idle"
                    ? `M${100 - m.w} 131 Q100 ${139} ${100 + m.w} 131`
                    : `M${100 - m.w} 132 Q100 ${134} ${100 + m.w} 132`
                }
                stroke="#8a3b3b"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <g>
                <ellipse cx="100" cy="132" rx={m.w} ry={m.h} fill="#5a1f24" />
                <g clipPath={`url(#${id}-mouth)`}>
                  {m.teeth && <rect x="86" y={132 - m.h} width="28" height="3.6" rx="1.5" fill="#fdfdfd" />}
                  <ellipse cx="100" cy={132 + m.h * 0.75} rx={m.w * 0.6} ry={m.h * 0.45} fill="#d4626a" />
                </g>
                <ellipse cx="100" cy="132" rx={m.w} ry={m.h} fill="none" stroke="#a0454c" strokeWidth="2" />
              </g>
            )}
          </g>
        </g>
      </svg>

      {state === "thinking" && (
        <div className="absolute -top-1 right-2 flex gap-1 rounded-full bg-white/90 px-3 py-2 shadow-lg">
          {[0, 1, 2].map((i) => (
            <span key={i} className="typing-dot h-2 w-2 rounded-full bg-zinc-700" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      )}
    </div>
  );
}
