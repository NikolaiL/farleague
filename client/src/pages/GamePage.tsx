import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { createTarget, GAME_DURATION, isExpired, targetAge, type Target } from "@/lib/game";
import { cn } from "@/lib/utils";
import { FarcasterUser } from "@/lib/farcaster";

interface Props {
  user: FarcasterUser;
  onGameEnd: (score: number) => void;
}

interface FloatingScore {
  id: string;
  x: number;
  y: number;
  value: number;
  combo: number;
}

const SPAWN_INTERVAL_MS = 700;
const COMBO_WINDOW_MS = 800;

export default function GamePage({ user, onGameEnd }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [targets, setTargets] = useState<Target[]>([]);
  const [phase, setPhase] = useState<"countdown" | "playing" | "done">("countdown");
  const [countdown, setCountdown] = useState(3);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);

  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const lastHitRef = useRef(0);
  const phaseRef = useRef<"countdown" | "playing" | "done">("countdown");
  const animRef = useRef<number>(0);
  const spawnRef = useRef<ReturnType<typeof setInterval>>();
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const floatIdRef = useRef(0);

  const getBoardSize = () => {
    const el = boardRef.current;
    if (!el) return { w: 340, h: 500 };
    return { w: el.clientWidth, h: el.clientHeight };
  };

  // Countdown
  useEffect(() => {
    if (phase !== "countdown") return;
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          setPhase("playing");
          phaseRef.current = "playing";
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Spawn targets
  useEffect(() => {
    if (phase !== "playing") return;
    const spawn = () => {
      const { w, h } = getBoardSize();
      setTargets((prev) => {
        if (prev.filter((t) => !t.hit && !t.missed).length >= 8) return prev;
        return [...prev, createTarget(w, h)];
      });
    };
    spawn();
    spawnRef.current = setInterval(spawn, SPAWN_INTERVAL_MS);
    return () => clearInterval(spawnRef.current);
  }, [phase]);

  // Countdown timer
  useEffect(() => {
    if (phase !== "playing") return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          setPhase("done");
          phaseRef.current = "done";
          clearInterval(spawnRef.current);
          // Notify parent after brief delay
          setTimeout(() => {
            onGameEnd(scoreRef.current);
          }, 800);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase, onGameEnd]);

  // Animation loop — expire missed targets
  useEffect(() => {
    if (phase !== "playing") return;
    const loop = () => {
      setTargets((prev) =>
        prev.map((t) => {
          if (!t.hit && !t.missed && isExpired(t)) {
            comboRef.current = 0;
            setCombo(0);
            return { ...t, missed: true };
          }
          return t;
        }).filter((t) => {
          // Remove old completed targets after 500ms
          if ((t.hit || t.missed) && performance.now() - t.born > t.lifetime + 600) return false;
          return true;
        })
      );
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [phase]);

  const hitTarget = useCallback((t: Target, e: React.PointerEvent) => {
    if (t.hit || t.missed || phaseRef.current !== "playing") return;

    const now = performance.now();
    const age = targetAge(t);
    // Combo: hit within COMBO_WINDOW_MS of last hit
    const isCombo = now - lastHitRef.current < COMBO_WINDOW_MS;
    const newCombo = isCombo ? comboRef.current + 1 : 1;
    comboRef.current = newCombo;
    lastHitRef.current = now;

    const basePoints = Math.max(1, Math.round((1 - age) * 3) + 1); // 1-4 based on speed
    const comboBonus = newCombo >= 3 ? Math.floor(newCombo / 3) : 0;
    const points = basePoints + comboBonus;

    scoreRef.current += points;
    setScore(scoreRef.current);
    setCombo(newCombo);
    if (newCombo > maxComboRef.current) {
      maxComboRef.current = newCombo;
      setMaxCombo(newCombo);
    }

    // Floating score indicator
    const rect = boardRef.current?.getBoundingClientRect();
    if (rect) {
      const fx = t.x - rect.left;
      const fy = t.y - rect.top;
      const fid = `f-${++floatIdRef.current}`;
      setFloatingScores((prev) => [...prev, { id: fid, x: t.x, y: t.y, value: points, combo: newCombo }]);
      setTimeout(() => setFloatingScores((prev) => prev.filter((f) => f.id !== fid)), 800);
    }

    setTargets((prev) => prev.map((tgt) => tgt.id === t.id ? { ...tgt, hit: true } : tgt));
  }, []);

  const timerColor = timeLeft <= 5 ? "text-coral" : timeLeft <= 10 ? "text-amber" : "text-emerald";
  const timerPct = timeLeft / GAME_DURATION;

  return (
    <div className="flex flex-col h-dvh bg-background select-none" style={{ userSelect: "none", WebkitUserSelect: "none" }}>
      {/* Header HUD */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
        {/* Timer ring */}
        <div className="relative flex items-center justify-center">
          <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90">
            <circle cx="28" cy="28" r="23" fill="none" stroke="hsl(240 15% 14%)" strokeWidth="4" />
            <circle
              cx="28" cy="28" r="23"
              fill="none"
              stroke={timeLeft <= 5 ? "hsl(0 75% 62%)" : timeLeft <= 10 ? "hsl(38 95% 55%)" : "hsl(142 71% 55%)"}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="144.5"
              strokeDashoffset={144.5 * (1 - timerPct)}
              style={{ transition: "stroke-dashoffset 0.9s linear, stroke 0.3s ease" }}
            />
          </svg>
          <span className={cn("absolute font-display font-bold text-lg leading-none", timerColor)}>
            {timeLeft}
          </span>
        </div>

        {/* Score */}
        <div className="text-center">
          <div className="font-display font-black text-3xl leading-none text-white tabular-nums" data-testid="score-display">
            {score}
          </div>
          <div className="text-xs text-foreground/60 font-body mt-0.5 font-medium tracking-wider">SCORE</div>
        </div>

        {/* Combo */}
        <div className={cn(
          "flex flex-col items-center justify-center w-14 h-14 rounded-xl border transition-all duration-200",
          combo >= 3
            ? "border-violet/50 bg-violet/10 text-violet"
            : "border-border bg-muted/30 text-muted-foreground"
        )}>
          <span className="font-display font-bold text-lg leading-none">{combo}×</span>
          <span className="text-xs font-body mt-0.5 font-medium tracking-wider text-foreground/60">COMBO</span>
        </div>
      </div>

      {/* Game board */}
      <div
        ref={boardRef}
        className="relative flex-1 mx-3 mb-3 rounded-2xl overflow-hidden"
        style={{ background: "hsl(240 25% 6%)", border: "1px solid hsl(240 15% 12%)" }}
        data-testid="game-board"
      >
        {/* Countdown overlay */}
        {phase === "countdown" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-background/80 backdrop-blur-sm">
            <div className={cn(
              "font-display font-black text-[5rem] leading-none gradient-text animate-countdown",
              countdown === 0 && "text-emerald"
            )}>
              {countdown > 0 ? countdown : "GO!"}
            </div>
            <p className="text-foreground/80 font-body mt-4 text-sm font-medium">Tap the circles before they vanish</p>
          </div>
        )}

        {/* Done overlay */}
        {phase === "done" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-background/70 backdrop-blur-sm animate-fade-in">
            <div className="font-display font-black text-4xl gradient-text mb-2">Time's up!</div>
            <div className="font-display font-black text-6xl text-white">{score}</div>
            <p className="text-muted-foreground mt-1">taps scored</p>
          </div>
        )}

        {/* Targets */}
        {targets.map((t) => (
          <GameTarget
            key={t.id}
            target={t}
            onHit={(e) => hitTarget(t, e)}
          />
        ))}

        {/* Floating score labels */}
        {floatingScores.map((f) => (
          <div
            key={f.id}
            className="absolute pointer-events-none font-display font-black text-lg"
            style={{
              left: f.x,
              top: f.y,
              transform: "translate(-50%, -50%)",
              animation: "score-pop 0.8s cubic-bezier(0.16, 1, 0.3, 1) both",
              color: f.combo >= 3 ? "hsl(263 85% 75%)" : "hsl(142 71% 65%)",
              textShadow: "0 0 12px currentColor",
              zIndex: 10,
            }}
          >
            +{f.value}{f.combo >= 3 ? " 🔥" : ""}
          </div>
        ))}

        {/* Background grid hint */}
        {phase === "playing" && targets.filter(t => !t.hit && !t.missed).length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-muted-foreground/40 text-sm">Circles incoming...</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Target Component ──────────────────────────────────── */
function GameTarget({ target, onHit }: { target: Target; onHit: (e: React.PointerEvent) => void }) {
  const age = targetAge(target);
  const circumference = 2 * Math.PI * 34; // r=34

  if (target.missed) return null;

  return (
    <div
      onPointerDown={onHit}
      className="absolute"
      style={{
        left: target.x,
        top: target.y,
        width: target.radius * 2,
        height: target.radius * 2,
        transform: "translate(-50%, -50%)",
        animation: target.hit
          ? "target-hit 0.4s cubic-bezier(0.16, 1, 0.3, 1) both"
          : "target-pop 0.25s cubic-bezier(0.16, 1, 0.3, 1) both",
        cursor: "pointer",
        touchAction: "none",
        zIndex: 5,
      }}
      data-testid={`target-${target.id}`}
    >
      {/* Outer ring (timer) */}
      <svg
        width={target.radius * 2}
        height={target.radius * 2}
        viewBox={`0 0 ${target.radius * 2} ${target.radius * 2}`}
        className="absolute inset-0 -rotate-90"
        style={{ pointerEvents: "none" }}
      >
        <circle
          cx={target.radius} cy={target.radius} r={34}
          fill="none"
          stroke="hsl(240 15% 16%)"
          strokeWidth="3"
        />
        <circle
          cx={target.radius} cy={target.radius} r={34}
          fill="none"
          stroke={age < 0.5 ? "hsl(142 71% 55%)" : age < 0.75 ? "hsl(38 95% 55%)" : "hsl(0 75% 62%)"}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * age}
          style={{ transition: "stroke 0.2s ease" }}
        />
      </svg>

      {/* Inner circle */}
      <div
        className="absolute rounded-full flex items-center justify-center"
        style={{
          inset: 5,
          background: target.hit
            ? "hsl(142 71% 55%)"
            : "linear-gradient(135deg, hsl(263 85% 65%), hsl(200 85% 60%))",
          boxShadow: target.hit
            ? "0 0 20px hsl(142 71% 55% / 0.5)"
            : "0 0 16px hsl(263 85% 65% / 0.35), inset 0 1px 0 hsl(0 0% 100% / 0.2)",
          transition: "background 0.15s ease",
        }}
      >
        {/* Ripple */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: "radial-gradient(circle at 35% 30%, hsl(0 0% 100% / 0.25), transparent 60%)",
          }}
        />
      </div>
    </div>
  );
}
