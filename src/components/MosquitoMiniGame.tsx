import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFX } from '../game/audio/SoundFX';

export type MosquitoResult = 'won' | 'lost' | 'skipped';

interface MosquitoMiniGameProps {
  targetCount?: number;
  onFinish: (result: MosquitoResult) => void;
}

interface MosquitoEntity {
  id: number;
  x: number; // % of arena width (12..88)
  y: number; // % of arena height (14..86)
  vx: number;
  vy: number;
  mode: 'fly' | 'hover';
  modeTimer: number;
  wobblePhase: number;
  facingLeft: boolean;
  alive: boolean;
}

interface PopFx {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  hit: boolean;
}

type MosquitoDiff = 'biasa' | 'lincah' | 'ganas';

const MOSQUITO_DIFF_CONFIG: Record<
  MosquitoDiff,
  {
    label: string;
    badgeCls: string;
    durationSec: number;
    extraCount: number;
    speedMin: number;
    speedRange: number;
    hoverMin: number;
    hoverRange: number;
    flyMin: number;
    flyRange: number;
  }
> = {
  biasa: {
    label: 'Biasa',
    badgeCls: 'bg-[#2E7D47]',
    durationSec: 8.5,
    extraCount: 0,
    speedMin: 34,
    speedRange: 16,
    hoverMin: 0.58,
    hoverRange: 0.27,
    flyMin: 0.9,
    flyRange: 0.5,
  },
  lincah: {
    label: 'Lincah',
    badgeCls: 'bg-[#C97B1A]',
    durationSec: 8.0,
    extraCount: 1,
    speedMin: 44,
    speedRange: 20,
    hoverMin: 0.42,
    hoverRange: 0.23,
    flyMin: 0.95,
    flyRange: 0.5,
  },
  ganas: {
    label: 'Ganas',
    badgeCls: 'bg-[#B83227]',
    durationSec: 7.5,
    extraCount: 1,
    speedMin: 54,
    speedRange: 22,
    hoverMin: 0.3,
    hoverRange: 0.18,
    flyMin: 1.0,
    flyRange: 0.45,
  },
};

function createInitialMosquitoes(count: number): MosquitoEntity[] {
  const safeCount = Math.max(1, Math.min(6, Math.round(count)));
  return Array.from({ length: safeCount }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    return {
      id: i + 1,
      x: 20 + Math.random() * 60,
      y: 22 + Math.random() * 54,
      vx: Math.cos(angle) * 28,
      vy: Math.sin(angle) * 24,
      mode: i % 2 === 0 ? 'hover' : 'fly',
      modeTimer: 0.7 + Math.random() * 0.6,
      wobblePhase: Math.random() * Math.PI * 2,
      facingLeft: Math.cos(angle) < 0,
      alive: true,
    };
  });
}

/**
 * 9-second thumb-friendly reflex mini-game "Tepuk Nyamuk Kosan"
 * shown randomly before sleep in lower-tier boarding house rooms.
 */
export function MosquitoMiniGame({ targetCount = 3, onFinish }: MosquitoMiniGameProps) {
  const diffRef = useRef<MosquitoDiff>(
    (['biasa', 'lincah', 'ganas'] as MosquitoDiff[])[Math.floor(Math.random() * 3)]
  );
  const diffCfg = MOSQUITO_DIFF_CONFIG[diffRef.current];
  const actualTarget = Math.min(6, targetCount + diffCfg.extraCount);

  const [mosquitoes, setMosquitoes] = useState<MosquitoEntity[]>(() =>
    createInitialMosquitoes(actualTarget)
  );
  const [timeLeft, setTimeLeft] = useState(diffCfg.durationSec);
  const [pops, setPops] = useState<PopFx[]>([]);
  const [result, setResult] = useState<MosquitoResult | null>(null);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const mosqRef = useRef<MosquitoEntity[]>(mosquitoes);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const popSeqRef = useRef(1);
  const elapsedRef = useRef(0);
  const finishedRef = useRef(false);
  const lastFrameRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const flushFinish = useCallback((outcome: MosquitoResult) => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    onFinishRef.current(outcome);
  }, []);

  const endGame = useCallback(
    (outcome: MosquitoResult, immediate = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      soundFX.stopMosquitoBuzz();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (outcome !== 'skipped') {
        soundFX.playMosquitoResult(outcome === 'won');
      }
      setResult(outcome);
      if (immediate) {
        flushFinish(outcome);
      } else {
        finishTimerRef.current = window.setTimeout(() => {
          flushFinish(outcome);
        }, 1050);
      }
    },
    [flushFinish]
  );

  // Start subtle mosquito buzz + main RAF loop + full cleanup
  useEffect(() => {
    soundFX.startMosquitoBuzz();

    const step = (now: number) => {
      if (finishedRef.current) return;
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      elapsedRef.current += dt;

      const updated = mosqRef.current.map((m) => {
        if (!m.alive) return m;
        let modeTimer = m.modeTimer - dt;
        let mode = m.mode;
        let vx = m.vx;
        let vy = m.vy;

        if (modeTimer <= 0) {
          if (mode === 'fly') {
            mode = 'hover';
            modeTimer = diffCfg.hoverMin + Math.random() * diffCfg.hoverRange;
          } else {
            mode = 'fly';
            modeTimer = diffCfg.flyMin + Math.random() * diffCfg.flyRange;
            const angle = Math.random() * Math.PI * 2;
            const speed = diffCfg.speedMin + Math.random() * diffCfg.speedRange;
            vx = Math.cos(angle) * speed;
            vy = Math.sin(angle) * speed;
          }
        }

        const wobblePhase = m.wobblePhase + dt * (mode === 'fly' ? 12 : 4.5);
        let x = m.x;
        let y = m.y;

        if (mode === 'fly') {
          x += (vx + Math.sin(wobblePhase) * 14) * dt;
          y += (vy + Math.cos(wobblePhase * 1.3) * 14) * dt;
        } else {
          // Gentle slow hover so mobile thumbs can tap cleanly
          x += Math.sin(wobblePhase) * 3.5 * dt;
          y += Math.cos(wobblePhase * 1.1) * 3.5 * dt;
        }

        // Clamp comfortably inside arena padding
        if (x < 12) {
          x = 12;
          vx = Math.abs(vx);
        } else if (x > 88) {
          x = 88;
          vx = -Math.abs(vx);
        }
        if (y < 14) {
          y = 14;
          vy = Math.abs(vy);
        } else if (y > 86) {
          y = 86;
          vy = -Math.abs(vy);
        }

        return {
          ...m,
          x,
          y,
          vx,
          vy,
          mode,
          modeTimer,
          wobblePhase,
          facingLeft: vx < 0,
        };
      });

      mosqRef.current = updated;
      setMosquitoes(updated);

      const remaining = Math.max(0, diffCfg.durationSec - elapsedRef.current);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        endGame('lost', false);
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      soundFX.stopMosquitoBuzz();
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    };
  }, [endGame]);

  const spawnPop = (xPct: number, yPct: number, text: string, hit: boolean) => {
    const id = popSeqRef.current++;
    setPops((prev) => [...prev, { id, xPct, yPct, text, hit }]);
    window.setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 520);
  };

  const handleArenaMiss = (e: React.PointerEvent<HTMLDivElement>) => {
    if (finishedRef.current || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));

    soundFX.playMosquitoSlap(false);
    spawnPop(xPct, yPct, 'Wush!', false);

    // Scare the nearest alive mosquito away!
    let nearestId = -1;
    let minDist = Infinity;
    for (const m of mosqRef.current) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - xPct, m.y - yPct);
      if (d < minDist) {
        minDist = d;
        nearestId = m.id;
      }
    }
    if (nearestId !== -1) {
      const next = mosqRef.current.map((m) => {
        if (m.id !== nearestId) return m;
        const dx = m.x - xPct || 1;
        const dy = m.y - yPct || -1;
        const len = Math.hypot(dx, dy) || 1;
        return {
          ...m,
          mode: 'fly' as const,
          modeTimer: 1.15,
          vx: (dx / len) * 44,
          vy: (dy / len) * 38,
          x: Math.max(12, Math.min(88, m.x + (dx / len) * 10)),
          y: Math.max(14, Math.min(86, m.y + (dy / len) * 10)),
        };
      });
      mosqRef.current = next;
      setMosquitoes(next);
    }
  };

  const handleSlapMosquito = (e: React.PointerEvent<HTMLButtonElement>, m: MosquitoEntity) => {
    e.stopPropagation();
    if (finishedRef.current || !m.alive) return;

    soundFX.playMosquitoSlap(true);
    spawnPop(m.x, m.y, 'PLAK!', true);

    const next = mosqRef.current.map((item) =>
      item.id === m.id ? { ...item, alive: false } : item
    );
    mosqRef.current = next;
    setMosquitoes(next);

    const remainingAlive = next.filter((x) => x.alive).length;
    if (remainingAlive === 0) {
      endGame('won', false);
    }
  };

  const aliveCount = mosquitoes.filter((m) => m.alive).length;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="sak-mg-overlay absolute inset-0 z-[65] bg-[#110C09]/88 backdrop-blur-xs flex items-center justify-center p-3 select-none touch-none"
    >
      <div className="sak-minigame-card sak-mg-mosq-card w-full max-w-[380px] rounded-3xl border-[3px] border-[#6D4832] bg-[#FBF4E7] text-[#4A2E1B] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="sak-mg-header px-4 py-3 bg-[#36241B] text-[#FFF8EC] flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#F0B462] flex items-center gap-1.5">
              <span>Gangguan Malam Kos</span>
              <span className={`px-1.5 py-0.5 rounded-full ${diffCfg.badgeCls} text-white normal-case tracking-normal text-[9px] font-extrabold`}>
                {diffCfg.label}
              </span>
            </p>
            <h2 className="font-display font-bold text-base leading-tight">
              Tepuk Nyamuk Kosan!
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-1 rounded-full bg-black/35 text-xs font-extrabold tabular-nums text-[#FFE0A3]">
              🦟 {aliveCount}/{actualTarget}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums ${
                timeLeft <= 3 ? 'bg-[#C94A38] text-white animate-pulse' : 'bg-[#E59843] text-[#3B2110]'
              }`}
            >
              {timeLeft.toFixed(1)}d
            </span>
          </div>
        </div>

        {/* Night Room Arena */}
        <div
          ref={arenaRef}
          onPointerDown={handleArenaMiss}
          className="sak-mg-mosq-arena relative w-full h-[380px] sm:h-[420px] overflow-hidden cursor-crosshair"
          style={{
            background:
              'radial-gradient(circle at 22% 18%, rgba(255, 200, 110, 0.24) 0%, rgba(45, 32, 26, 0.85) 38%, rgba(18, 13, 18, 0.98) 100%)',
          }}
        >
          {/* Subtle night bedroom silhouette details */}
          <div className="pointer-events-none absolute top-4 left-4 w-10 h-10 rounded-full bg-[#FFE2A6]/20 blur-md" />
          <div className="pointer-events-none absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-[#0B080A]/80 to-transparent" />
          <p className="pointer-events-none absolute top-3 right-3 text-[10px] font-semibold text-[#F5DEC0]/70">
            Ketuk cepat nyamuknya!
          </p>

          {/* Mosquitoes */}
          {mosquitoes.map(
            (m) =>
              m.alive && (
                <button
                  key={m.id}
                  type="button"
                  onPointerDown={(e) => handleSlapMosquito(e, m)}
                  aria-label="Tepuk nyamuk"
                  style={{
                    left: `${m.x}%`,
                    top: `${m.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute w-14 h-14 flex items-center justify-center rounded-full touch-none focus:outline-none"
                >
                  {/* Soft pulsing ring when hovering / resting so it's easy to spot */}
                  {m.mode === 'hover' && (
                    <span className="pointer-events-none absolute inset-1 rounded-full border-2 border-[#FCE277]/65 animate-ping" />
                  )}
                  <svg
                    viewBox="0 0 48 48"
                    className={`w-10 h-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] ${
                      m.facingLeft ? '' : '-scale-x-100'
                    }`}
                    aria-hidden="true"
                  >
                    {/* Flapping wings */}
                    <ellipse
                      cx="24"
                      cy="16"
                      rx="11"
                      ry="5"
                      fill="rgba(230,242,255,0.72)"
                      className="animate-pulse"
                    />
                    <ellipse
                      cx="27"
                      cy="14"
                      rx="9"
                      ry="4"
                      fill="rgba(255,255,255,0.58)"
                      className="animate-pulse"
                    />
                    {/* Legs */}
                    <path
                      d="M20 26 L14 35 M24 27 L24 37 M28 26 L34 34"
                      stroke="#1F1A17"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {/* Body */}
                    <ellipse cx="25" cy="24" rx="9" ry="4" fill="#3B312B" stroke="#F5E1C0" strokeWidth="1.2" />
                    {/* Striped abdomen */}
                    <line x1="27" y1="21" x2="27" y2="27" stroke="#D8C8B4" strokeWidth="1.2" />
                    <line x1="30" y1="21.5" x2="30" y2="26.5" stroke="#D8C8B4" strokeWidth="1.2" />
                    {/* Head & proboscis */}
                    <circle cx="16" cy="23" r="3.4" fill="#2A221E" stroke="#F5E1C0" strokeWidth="1" />
                    <line x1="13" y1="23" x2="6" y2="25" stroke="#FCE277" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              )
          )}

          {/* Pop texts: PLAK! / Wush! */}
          {pops.map((p) => (
            <div
              key={p.id}
              style={{
                left: `${p.xPct}%`,
                top: `${p.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`pointer-events-none absolute font-display font-extrabold tracking-wide animate-bounce ${
                p.hit
                  ? 'text-xl text-[#FCE277] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]'
                  : 'text-xs text-[#E5D3BC]/85'
              }`}
            >
              {p.text}
            </div>
          ))}

          {/* Result Banner Overlay (clickable to continue immediately) */}
          {result && result !== 'skipped' && (
            <button
              type="button"
              onClick={() => flushFinish(result)}
              className="absolute inset-0 bg-[#140E0B]/70 flex items-center justify-center p-4 cursor-pointer"
            >
              <div
                className={`px-5 py-4 rounded-2xl border-2 text-center text-white shadow-2xl ${
                  result === 'won'
                    ? 'bg-[#2E7D47] border-[#A7E6BA]'
                    : 'bg-[#9E3A2F] border-[#F2B1A8]'
                }`}
              >
                <p className="font-display font-bold text-lg">
                  {result === 'won'
                    ? 'Kamar Aman! Tidur Nyenyak 😴✨'
                    : 'Masih Ada Nyamuk... 🦟'}
                </p>
                <p className="text-xs opacity-95 mt-1">
                  {result === 'won'
                    ? '+10 Energi ekstra & +6 Mood besok pagi'
                    : '-8 Energi & -4 Mood gara-gara bentol'}
                </p>
                <p className="text-[10.5px] font-bold opacity-80 mt-2">
                  Ketuk untuk lanjut
                </p>
              </div>
            </button>
          )}
        </div>

        {/* Footer Skip Button */}
        <div className="sak-mg-mosq-footer p-3 bg-[#F5E8D3] border-t border-[#4A2E1B]/15">
          <button
            type="button"
            disabled={Boolean(result)}
            onClick={() => endGame('skipped', true)}
            className="sak-mg-mosq-skip w-full h-[40px] rounded-xl bg-[#EFE3D2] hover:bg-[#E2D1BA] active:scale-[0.98] border border-[#C4AE92] text-[#4A2E1B] text-xs font-bold transition-transform disabled:opacity-50"
          >
            Pasrah &amp; Langsung Tidur
          </button>
        </div>
      </div>
    </div>
  );
}
