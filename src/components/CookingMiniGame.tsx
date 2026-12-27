import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import type { RecipeConfig } from '../game/types';

export type CookQuality = 'perfect' | 'normal' | 'burnt';

interface CookingMiniGameProps {
  recipe: RecipeConfig;
  iconPath?: string;
  onFinish: (quality: CookQuality) => void;
  onCancel: () => void;
}

const TOTAL_COOK_SECONDS = 6.0;

/**
 * 6-second thumb-friendly "Tahan & Lepas Api" cooking mini-game.
 * Uses requestAnimationFrame with clamped dt and full pointer/window blur safety
 * so the flame button can never get stuck pressed on mobile touchscreens.
 */
export function CookingMiniGame({
  recipe,
  iconPath,
  onFinish,
  onCancel,
}: CookingMiniGameProps) {
  // Random flame difficulty stacked on top of recipe complexity (tighter & livelier)
  const zone = useMemo(() => {
    const isAdvanced = recipe.ingredients.length >= 3 || recipe.durationMinutes >= 20;
    const roll = Math.random();
    const diff =
      roll < 0.34
        ? { label: 'Tenang', badgeCls: 'bg-[#2E7D47]', shrink: 0, wobbleMult: 1.0, accelMult: 1.0, coolMult: 1.0, velCap: 48 }
        : roll < 0.68
          ? { label: 'Sedang', badgeCls: 'bg-[#C97B1A]', shrink: 2, wobbleMult: 1.45, accelMult: 1.18, coolMult: 1.15, velCap: 54 }
          : { label: 'Api Nakal', badgeCls: 'bg-[#A63A2E]', shrink: 4, wobbleMult: 1.95, accelMult: 1.34, coolMult: 1.28, velCap: 60 };
    const base = isAdvanced
      ? { min: 41, max: 66, wobbleAmp: 10.5, heatAccel: 86, coolRate: 34 }
      : { min: 35, max: 71, wobbleAmp: 5.5, heatAccel: 76, coolRate: 30 };
    return {
      label: diff.label,
      badgeCls: diff.badgeCls,
      min: base.min + diff.shrink,
      max: base.max - diff.shrink,
      wobbleAmp: base.wobbleAmp * diff.wobbleMult,
      heatAccel: base.heatAccel * diff.accelMult,
      coolRate: base.coolRate * diff.coolMult,
      velCap: diff.velCap,
    };
  }, [recipe.ingredients.length, recipe.durationMinutes]);

  const [timeLeft, setTimeLeft] = useState(TOTAL_COOK_SECONDS);
  const [heat, setHeat] = useState(25);
  const [holding, setHolding] = useState(false);
  const [iconHidden, setIconHidden] = useState(false);
  const [result, setResult] = useState<CookQuality | null>(null);

  const holdingRef = useRef(false);
  const heatRef = useRef(25);
  const heatVelRef = useRef(0);
  const elapsedRef = useRef(0);
  const sweetTimeRef = useRef(0);
  const burnTimeRef = useRef(0);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const lastFrameRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const setHoldingSafe = useCallback((next: boolean) => {
    holdingRef.current = next;
    setHolding(next);
  }, []);

  const commitFinish = useCallback((quality: CookQuality) => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    onFinishRef.current(quality);
  }, []);

  // Main RAF simulation loop
  useEffect(() => {
    const step = (now: number) => {
      if (finishedRef.current) return;
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      elapsedRef.current += dt;
      const wobble =
        zone.wobbleAmp > 0
          ? Math.sin(elapsedRef.current * 4.4) * zone.wobbleAmp * dt * 2.2
          : 0;

      // Momentum-based stove heat physics
      if (holdingRef.current) {
        heatVelRef.current = Math.min(zone.velCap, heatVelRef.current + zone.heatAccel * dt);
        soundFX.playCookSizzle();
      } else {
        heatVelRef.current = Math.max(-zone.coolRate, heatVelRef.current - 98 * dt);
      }

      const nextHeat = Math.max(
        0,
        Math.min(100, heatRef.current + heatVelRef.current * dt + wobble)
      );
      heatRef.current = nextHeat;

      if (nextHeat >= zone.min && nextHeat <= zone.max) {
        sweetTimeRef.current += dt;
      } else if (nextHeat > zone.max) {
        burnTimeRef.current += dt;
      }

      const remaining = Math.max(0, TOTAL_COOK_SECONDS - elapsedRef.current);
      setHeat(nextHeat);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        finishedRef.current = true;
        setHoldingSafe(false);
        const total = Math.max(0.1, elapsedRef.current);
        const sweetRatio = sweetTimeRef.current / total;
        const burnRatio = burnTimeRef.current / total;
        const quality: CookQuality =
          sweetRatio >= 0.65 && burnRatio < 0.15
            ? 'perfect'
            : burnRatio >= 0.35 || sweetRatio < 0.3
              ? 'burnt'
              : 'normal';
        setResult(quality);
        finishTimerRef.current = window.setTimeout(() => {
          commitFinish(quality);
        }, 1150);
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    };
  }, [zone, setHoldingSafe, commitFinish]);

  // Global release safety (touch slide-off, tab switch, blur) + desktop Space support
  useEffect(() => {
    const release = () => setHoldingSafe(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !finishedRef.current) {
        e.preventDefault();
        setHoldingSafe(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setHoldingSafe(false);
      }
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setHoldingSafe]);

  const inSweetZone = heat >= zone.min && heat <= zone.max;
  const isBurning = heat > zone.max;
  const resolvedIcon = iconPath || `./assets/items/food/${recipe.id}.png`;

  const resultCopy =
    result === 'perfect'
      ? { label: 'Matang Sempurna! ✨', sub: '+20% Kenyang & +5 Mood Ekstra', cls: 'bg-[#2E7D47] border-[#A7E6BA]' }
      : result === 'burnt'
        ? { label: 'Agak Gosong... 💨', sub: '-30% Kenyang · -3 Mood · -6 Hygiene', cls: 'bg-[#A63A2E] border-[#F2B1A8]' }
        : { label: 'Lumayan Enak! 🍳', sub: 'Efek standar resep diterapkan', cls: 'bg-[#C96A2B] border-[#FAD7B2]' };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="sak-mg-overlay absolute inset-0 z-[55] bg-[#1B120C]/78 backdrop-blur-xs flex items-center justify-center p-4 select-none touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="sak-minigame-card w-full max-w-[356px] bg-[#FBF4E7] text-[#4A3123] rounded-3xl border-[3px] border-[#6D4832] shadow-2xl overflow-hidden flex flex-col">
        {/* Top Header */}
        <div className="sak-mg-header px-4 py-3 bg-[#B4532A] text-[#FFF8EC] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFE2CE] flex items-center gap-1.5">
              <span>Tahan &amp; Lepas Api</span>
              <span className={`px-1.5 py-0.5 rounded-full ${zone.badgeCls} text-white normal-case tracking-normal text-[9px] font-extrabold`}>
                {zone.label}
              </span>
            </p>
            <h2 className="font-display font-bold text-base leading-tight truncate">
              {recipe.name}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-black/25 text-xs font-extrabold tabular-nums">
              {timeLeft.toFixed(1)}d
            </span>
            {!result && (
              <button
                type="button"
                onClick={onCancel}
                className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center"
                aria-label="Batal"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Visual Pan & Flame Stage */}
        <div className="sak-mg-cooking-split relative px-4 pt-5 pb-4 flex flex-col items-center gap-4 bg-gradient-to-b from-[#FAF0DE] to-[#F3E4CA]">
          {/* Pan + Dish Icon + Steam/Smoke */}
          <div
            className={`sak-mg-cooking-pan relative w-44 h-36 flex flex-col items-center justify-center ${
              isBurning ? 'animate-barista-shake' : ''
            }`}
          >
            {/* Subtle steam (sweet zone) or dark smoke (burning) */}
            {inSweetZone && (
              <div className="absolute -top-2 flex gap-3 pointer-events-none">
                <span className="w-3 h-7 rounded-full bg-white/75 blur-[2px] animate-bounce" />
                <span className="w-3.5 h-8 rounded-full bg-white/65 blur-[2px] animate-pulse" />
                <span className="w-3 h-6 rounded-full bg-white/70 blur-[2px] animate-bounce" />
              </div>
            )}
            {isBurning && (
              <div className="absolute -top-3 flex gap-2 pointer-events-none">
                <span className="w-6 h-6 rounded-full bg-[#4A4340]/60 blur-[3px] animate-ping" />
                <span className="w-5 h-5 rounded-full bg-[#2B2523]/65 blur-[2px] animate-bounce" />
              </div>
            )}

            {/* Dish Icon floating nicely above the pan */}
            <div className="relative z-10 w-20 h-20 rounded-2xl bg-[#FFFDF8]/90 border-2 border-[#6D4832]/20 shadow-md flex items-center justify-center p-1.5 mb-[-16px]">
              {!iconHidden ? (
                <img
                  src={resolvedIcon}
                  alt={recipe.name}
                  draggable={false}
                  onError={() => setIconHidden(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Sparkles className="w-8 h-8 text-[#C96A2B]" />
              )}
            </div>

            {/* Simple SVG Frying Pan */}
            <svg viewBox="0 0 180 48" className="w-40 h-11 z-0" aria-hidden="true">
              <rect x="128" y="18" width="46" height="8" rx="4" fill="#6D4832" stroke="#3D2618" strokeWidth="2" />
              <ellipse cx="78" cy="24" rx="56" ry="15" fill="#4A423E" stroke="#2D2623" strokeWidth="3" />
              <ellipse cx="78" cy="21" rx="48" ry="10" fill="#685E58" />
            </svg>

            {/* Stove Flame under Pan */}
            <div className="h-9 flex items-start justify-center -mt-2">
              <Flame
                className="transition-all duration-100"
                style={{
                  width: holding ? 40 : 22,
                  height: holding ? 40 : 22,
                  color: isBurning ? '#E03E2D' : holding ? '#F59E0B' : '#94A3B8',
                  fill: isBurning ? '#FF7043' : holding ? '#FDE047' : '#CBD5E1',
                }}
              />
            </div>
          </div>

          <div className="sak-mg-result-col w-full space-y-3">
            {/* Horizontal Heat Bar */}
            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#5C3D2B]">
                  Status:{' '}
                  <span
                    className={
                      isBurning
                        ? 'text-[#B83227]'
                        : inSweetZone
                          ? 'text-[#2E7D47]'
                          : 'text-[#3D6582]'
                    }
                  >
                    {isBurning ? 'Terlalu Panas!' : inSweetZone ? 'Suhu Pas ✨' : 'Masih Dingin'}
                  </span>
                </span>
                <span className="tabular-nums text-[#7A543E]">{Math.round(heat)}°</span>
              </div>

              <div className="relative w-full h-5 rounded-full overflow-hidden border-2 border-[#4A2E1B] bg-[#DCE8F2] shadow-inner">
                {/* Green/Gold Sweet Zone */}
                <div
                  className="absolute top-0 bottom-0 bg-gradient-to-r from-[#52B788] via-[#74C69D] to-[#E9C46A]"
                  style={{
                    left: `${zone.min}%`,
                    width: `${zone.max - zone.min}%`,
                  }}
                />
                {/* Red Burn Zone */}
                <div
                  className="absolute top-0 bottom-0 right-0 bg-gradient-to-r from-[#E76F51] to-[#C0392B]"
                  style={{
                    left: `${zone.max}%`,
                  }}
                />
                {/* Real-time Needle Indicator */}
                <div
                  className="absolute top-[-2px] bottom-[-2px] w-2 rounded-full bg-[#2B1B13] border border-white shadow-md -translate-x-1/2"
                  style={{ left: `${heat}%` }}
                />
              </div>

              <div className="flex justify-between text-[9.5px] font-bold text-[#7A543E]">
                <span>Dingin</span>
                <span className="text-[#2E7D47]">
                  Zona Pas ({zone.min}–{zone.max})
                </span>
                <span className="text-[#B83227]">Gosong</span>
              </div>
            </div>

            {/* Big Thumb-Friendly Hold Button OR Result Banner */}
            {result ? (
              <button
                type="button"
                onClick={() => commitFinish(result)}
                className={`w-full py-3.5 px-4 rounded-2xl border-2 text-white text-center shadow-lg ${resultCopy.cls}`}
              >
                <p className="font-display font-bold text-base">{resultCopy.label}</p>
                <p className="text-[11px] opacity-95 mt-0.5">{resultCopy.sub}</p>
              </button>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setHoldingSafe(true);
                }}
                onPointerUp={() => setHoldingSafe(false)}
                onPointerCancel={() => setHoldingSafe(false)}
                onPointerLeave={() => setHoldingSafe(false)}
                onContextMenu={(e) => e.preventDefault()}
                className={`w-full h-[58px] rounded-2xl font-display font-bold text-lg tracking-wide border-[3px] shadow-md transition-transform select-none touch-none ${
                  holding
                    ? 'bg-[#E65100] border-[#FFF3D6] text-white scale-[0.97]'
                    : 'bg-[#C96A2B] border-[#8F4616] text-white active:scale-[0.97]'
                }`}
              >
                {holding ? 'API MENYALA 🔥' : 'TAHAN API 🔥'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
