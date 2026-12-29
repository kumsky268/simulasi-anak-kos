import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CloudRain, Star, X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';

export type OjolDifficulty = 'normal' | 'ramai' | 'ekstrem';

const OJOL_DIFF_CONFIG: Record<
  OjolDifficulty,
  {
    label: string;
    badgeCls: string;
    baseSpeed: number;
    fastSpeed: number;
    baseSpawn: number;
    fastSpawn: number;
    doubleObsChance: number;
    hitMargin: number;
  }
> = {
  normal: {
    label: 'Normal',
    badgeCls: 'bg-[#2E7D47]',
    baseSpeed: 54,
    fastSpeed: 70,
    baseSpawn: 1.22,
    fastSpawn: 0.95,
    doubleObsChance: 0.6,
    hitMargin: 8.5,
  },
  ramai: {
    label: 'Ramai',
    badgeCls: 'bg-[#C97B1A]',
    baseSpeed: 62,
    fastSpeed: 80,
    baseSpawn: 1.02,
    fastSpawn: 0.8,
    doubleObsChance: 0.72,
    hitMargin: 9.0,
  },
  ekstrem: {
    label: 'Ekstrem',
    badgeCls: 'bg-[#B83227]',
    baseSpeed: 72,
    fastSpeed: 92,
    baseSpawn: 0.86,
    fastSpawn: 0.68,
    doubleObsChance: 0.82,
    hitMargin: 9.5,
  },
};

export interface OjolOrder {
  title: string;
  route: string;
  basePay: number;
  isRaining: boolean;
  difficulty?: OjolDifficulty;
}

export interface OjolResult {
  stars: number;
  bonusCoins: number;
  completed: boolean;
}

interface OjolMiniGameProps {
  order: OjolOrder;
  onFinish: (result: OjolResult) => void;
  onCancel: () => void;
  embedded?: boolean;
}

type ObstacleKind = 'pothole' | 'angkot' | 'motor';

interface RoadEntity {
  id: number;
  kind: ObstacleKind | 'coin';
  lane: 0 | 1 | 2;
  y: number; // % of road height (0 top .. 100 bottom)
  collected?: boolean;
  hit?: boolean;
}

const TOTAL_SECONDS = 14.0;
const PLAYER_Y = 82; // % from top

export const OJOL_ORDER_POOL: { title: string; route: string }[] = [
  { title: 'Antar Mahasiswa Buru-Buru', route: 'Gang Kos → Nawasena Univ' },
  { title: 'Antar Pesanan Kopi Senja', route: 'Jalan Kafe → Kantor' },
  { title: 'Antar Paket Skripsi', route: 'Kos Bu Retno → Ruko Fotokopi' },
  { title: 'Antar Nasi Bungkus', route: 'Warteg Pak Joko → Lab Kampus' },
  { title: 'Jemput Pulang Kuliah', route: 'Gerbang Kampus → Gang Kos' },
];

export function createRandomOjolOrder(isRaining: boolean): OjolOrder {
  const picked = OJOL_ORDER_POOL[Math.floor(Math.random() * OJOL_ORDER_POOL.length)];
  const basePay = 12000 + Math.floor(Math.random() * 7) * 1000; // 12k..18k
  const diffPool: OjolDifficulty[] = ['normal', 'ramai', 'ekstrem'];
  const difficulty = diffPool[Math.floor(Math.random() * diffPool.length)];
  return {
    title: picked.title,
    route: picked.route,
    basePay,
    isRaining,
    difficulty,
  };
}

/**
 * 14-second 3-lane top-down Sanajek mini-game ("Narik Ojol").
 * Guaranteed at least 1 safe lane per obstacle wave, 1.0s blink invulnerability
 * on crash, full pointer/keyboard safety, and ref-guarded finish callback.
 */
export function OjolMiniGame({
  order,
  onFinish,
  onCancel,
  embedded = false,
}: OjolMiniGameProps) {
  const diffKeyRef = useRef<OjolDifficulty>(
    order.difficulty ||
      (['normal', 'ramai', 'ekstrem'][Math.floor(Math.random() * 3)] as OjolDifficulty)
  );
  const diffCfg = OJOL_DIFF_CONFIG[diffKeyRef.current];

  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [progress, setProgress] = useState(0); // 0..100
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [stars, setStars] = useState(5);
  const [coins, setCoins] = useState(0);
  const [roadOffset, setRoadOffset] = useState(0);
  const [entities, setEntities] = useState<RoadEntity[]>([]);
  const [invuln, setInvuln] = useState(false);
  const [doneResult, setDoneResult] = useState<OjolResult | null>(null);

  const laneRef = useRef<0 | 1 | 2>(1);
  const starsRef = useRef(5);
  const coinsRef = useRef(0);
  const entitiesRef = useRef<RoadEntity[]>([]);
  const nextIdRef = useRef(1);
  const elapsedRef = useRef(0);
  const roadOffsetRef = useRef(0);
  const spawnTimerRef = useRef(0.5);
  const coinsSpawnedRef = useRef(0);
  const invulnTimerRef = useRef(0);
  const finishedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const moveLane = useCallback((delta: -1 | 1) => {
    if (finishedRef.current) return;
    const next = Math.max(0, Math.min(2, laneRef.current + delta)) as 0 | 1 | 2;
    if (next !== laneRef.current) {
      laneRef.current = next;
      setLane(next);
      soundFX.playOjolMove();
    }
  }, []);

  const flushFinish = useCallback((res: OjolResult) => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    onFinishRef.current(res);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveLane(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveLane]);

  // Main RAF road loop
  useEffect(() => {
    const obsKinds: ObstacleKind[] = ['pothole', 'angkot', 'motor'];

    const step = (now: number) => {
      if (finishedRef.current) return;
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      elapsedRef.current += dt;
      const remaining = Math.max(0, TOTAL_SECONDS - elapsedRef.current);
      const speed = remaining <= 5 ? diffCfg.fastSpeed : diffCfg.baseSpeed;

      roadOffsetRef.current = (roadOffsetRef.current + speed * 2.2 * dt) % 64;
      setRoadOffset(roadOffsetRef.current);

      if (invulnTimerRef.current > 0) {
        invulnTimerRef.current = Math.max(0, invulnTimerRef.current - dt);
        if (invulnTimerRef.current === 0) setInvuln(false);
      }

      // Spawn obstacle wave (ALWAYS leaves at least 1 safe lane!)
      spawnTimerRef.current -= dt;
      if (spawnTimerRef.current <= 0 && remaining > 1.4) {
        spawnTimerRef.current = remaining <= 5 ? diffCfg.fastSpawn : diffCfg.baseSpawn;
        const safeLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
        const blockedLanes: (0 | 1 | 2)[] = ([0, 1, 2] as (0 | 1 | 2)[]).filter(
          (l) => l !== safeLane
        );
        // Spawn 1 obstacle always, 2nd obstacle scaled by difficulty (still 1 safe lane guaranteed!)
        const count = Math.random() < diffCfg.doubleObsChance ? 2 : 1;
        const chosen =
          count === 2
            ? blockedLanes
            : [blockedLanes[Math.floor(Math.random() * blockedLanes.length)]];

        const spawned: RoadEntity[] = chosen.map((l) => ({
          id: nextIdRef.current++,
          kind: obsKinds[Math.floor(Math.random() * obsKinds.length)],
          lane: l,
          y: -12,
        }));

        // Spawn 4-5 tip coins safely in the guaranteed safe lane
        if (coinsSpawnedRef.current < 5 && Math.random() < 0.65) {
          coinsSpawnedRef.current += 1;
          spawned.push({
            id: nextIdRef.current++,
            kind: 'coin',
            lane: safeLane,
            y: -10,
          });
        }
        entitiesRef.current = [...entitiesRef.current, ...spawned];
      }

      // Move entities & check fair collisions
      const nextList: RoadEntity[] = [];
      for (const ent of entitiesRef.current) {
        const ny = ent.y + speed * dt;
        if (ny > 115 || ent.collected) continue;

        if (ent.kind === 'coin') {
          if (ent.lane === laneRef.current && Math.abs(ny - PLAYER_Y) < 9.5) {
            coinsRef.current += 1;
            setCoins(coinsRef.current);
            soundFX.playOjolCoin();
            continue;
          }
        } else if (!ent.hit && invulnTimerRef.current <= 0) {
          if (ent.lane === laneRef.current && Math.abs(ny - PLAYER_Y) < diffCfg.hitMargin) {
            ent.hit = true;
            starsRef.current = Math.max(1, starsRef.current - 1);
            setStars(starsRef.current);
            invulnTimerRef.current = 1.0;
            setInvuln(true);
            soundFX.playOjolCrash();
          }
        }
        nextList.push({ ...ent, y: ny });
      }
      entitiesRef.current = nextList;
      setEntities(nextList);

      const pct = Math.min(100, (elapsedRef.current / TOTAL_SECONDS) * 100);
      setProgress(pct);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        finishedRef.current = true;
        const res: OjolResult = {
          stars: starsRef.current,
          bonusCoins: coinsRef.current,
          completed: true,
        };
        soundFX.playOjolFinish(res.stars);
        setDoneResult(res);
        finishTimerRef.current = window.setTimeout(() => {
          flushFinish(res);
        }, 1600);
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
    };
  }, [flushFinish]);

  const starBonusPreview = stars === 5 ? 5000 : stars === 4 ? 2000 : 0;
  const coinBonusPreview = coins * 1500;
  const subtotalPreview = order.basePay + starBonusPreview + coinBonusPreview;
  const rainBonusPreview = order.isRaining
    ? Math.round((subtotalPreview * 0.3) / 500) * 500
    : 0;
  const totalPreview = subtotalPreview + rainBonusPreview;

  const content = (
    <>
        {/* Green Sanajek Header */}
        <div className="sak-mg-header px-3.5 py-2.5 bg-[#1F8A4C] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm leading-tight truncate">
                🛵 {order.title}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full ${diffCfg.badgeCls} text-[9.5px] font-extrabold shrink-0`}
              >
                {diffCfg.label}
              </span>
              {order.isRaining && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#2E5E7E] text-[9.5px] font-extrabold inline-flex items-center gap-0.5 shrink-0">
                  <CloudRain className="w-2.5 h-2.5" />
                  +30%
                </span>
              )}
            </div>
            <p className="text-[10.5px] text-[#DCF7E6] truncate">{order.route}</p>
          </div>
          {!doneResult && (
            <button
              type="button"
              onClick={onCancel}
              className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center shrink-0"
              aria-label="Batal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Status Bar: Distance, Rating Stars, Coins */}
        <div className="sak-mg-ojol-status px-3.5 py-2 bg-[#EEF8F1] border-b border-[#1F8A4C]/20 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold shrink-0">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-3.5 h-3.5 ${
                    n <= stars
                      ? 'text-[#F59E0B] fill-[#F59E0B]'
                      : 'text-[#C9B8A3]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[#1F6E43] tabular-nums">
              🪙 {coins} Tip · {timeLeft.toFixed(1)}d
            </span>
          </div>
          <div className="w-full flex-1 h-2 rounded-full bg-[#D1E8D8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1F8A4C] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Road + Controls Stage (portrait: road on top, 2 buttons below; landscape: KIRI | road | KANAN) */}
        <div className="sak-mg-ojol-stage">
          {/* 3-Lane Asphalt Road Arena */}
          <div
            onPointerDown={(e) => {
              if (finishedRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / rect.width;
              if (relX < 0.48) moveLane(-1);
              else if (relX > 0.52) moveLane(1);
            }}
            className="sak-mg-ojol-road relative w-full h-[350px] sm:h-[385px] bg-[#3E3A37] overflow-hidden"
          >
          {/* Side Curbs */}
          <div className="absolute inset-y-0 left-0 w-3 bg-[#7D9B76] border-r-2 border-[#C7C1BA]" />
          <div className="absolute inset-y-0 right-0 w-3 bg-[#7D9B76] border-l-2 border-[#C7C1BA]" />

          {/* Dashed Lane Dividers */}
          <div
            className="absolute inset-y-0 left-1/3 w-1 -translate-x-1/2"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, #F4EAD5 0px, #F4EAD5 28px, transparent 28px, transparent 64px)',
              backgroundPositionY: `${roadOffset}px`,
            }}
          />
          <div
            className="absolute inset-y-0 left-2/3 w-1 -translate-x-1/2"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, #F4EAD5 0px, #F4EAD5 28px, transparent 28px, transparent 64px)',
              backgroundPositionY: `${roadOffset}px`,
            }}
          />

          {/* Subtle CSS Rain Overlay when raining */}
          {order.isRaining && (
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(108deg, transparent 0px, transparent 18px, rgba(200,230,255,0.45) 19px, transparent 21px)',
                backgroundPositionY: `${roadOffset * 2}px`,
              }}
            />
          )}

          {/* Road Entities (Obstacles & Coins) */}
          {entities.map((ent) => {
            const leftPct = ent.lane * 33.333 + 16.666;
            return (
              <div
                key={ent.id}
                style={{
                  left: `${leftPct}%`,
                  top: `${ent.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="pointer-events-none absolute flex items-center justify-center"
              >
                {ent.kind === 'coin' && (
                  <div className="w-8 h-8 rounded-full bg-[#FBBF24] border-2 border-[#78350F] shadow-md flex items-center justify-center text-sm font-extrabold text-[#78350F] animate-bounce">
                    Rp
                  </div>
                )}
                {ent.kind === 'pothole' && (
                  <div className="w-12 h-8 rounded-full bg-[#1E1A18] border-[3px] border-[#6E6762] shadow-inner flex items-center justify-center">
                    <div className="w-6 h-3 rounded-full bg-[#0E0C0B]" />
                  </div>
                )}
                {ent.kind === 'angkot' && (
                  <div className="w-11 h-16 rounded-xl bg-[#3B82F6] border-2 border-[#1E3A5F] shadow-lg flex flex-col items-center justify-between py-1">
                    <div className="w-8 h-3 rounded bg-[#DBEAFE]" />
                    <span className="text-[7.5px] font-black text-white tracking-tight">
                      ANGKOT
                    </span>
                    <div className="w-8 h-2.5 rounded bg-[#BFDBFE]" />
                  </div>
                )}
                {ent.kind === 'motor' && (
                  <div className="w-7 h-12 rounded-lg bg-[#DC2626] border-2 border-[#7F1D1D] shadow-md flex flex-col items-center justify-between py-1">
                    <div className="w-5 h-3.5 rounded-full bg-[#1F2937]" />
                    <div className="w-2 h-2 rounded-full bg-[#FDE047] animate-ping" />
                  </div>
                )}
              </div>
            );
          })}

          {/* Player Sanajek Bike (SVG top-down) */}
          <div
            style={{
              left: `${lane * 33.333 + 16.666}%`,
              top: `${PLAYER_Y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`pointer-events-none absolute transition-[left] duration-100 ease-out ${
              invuln ? 'opacity-45 animate-pulse' : ''
            }`}
          >
            <svg viewBox="0 0 44 64" className="w-11 h-16 drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]" aria-hidden="true">
              {/* Bike body */}
              <rect x="13" y="8" width="18" height="48" rx="8" fill="#1F2937" stroke="#E5E7EB" strokeWidth="1.5" />
              {/* Handlebar */}
              <line x1="6" y1="20" x2="38" y2="20" stroke="#9CA3AF" strokeWidth="4" strokeLinecap="round" />
              {/* Headlight glow */}
              <ellipse cx="22" cy="8" rx="5" ry="2.5" fill="#FEF08A" />
              {/* Rider Sanajek green jacket */}
              <rect x="10" y="22" width="24" height="20" rx="8" fill="#1F8A4C" stroke="#0F4D2A" strokeWidth="2" />
              {/* Rider Helmet */}
              <circle cx="22" cy="24" r="8.5" fill="#22C55E" stroke="#0F4D2A" strokeWidth="2" />
              <rect x="16" y="17" width="12" height="5" rx="2" fill="#111827" />
              {/* Passenger tail box */}
              <rect x="14" y="42" width="16" height="10" rx="4" fill="#15803D" stroke="#DCFCE7" strokeWidth="1.2" />
            </svg>
          </div>

          {/* Result Summary Overlay (tap anywhere to continue right away) */}
          {doneResult && (
            <button
              type="button"
              onClick={() => flushFinish(doneResult)}
              className="absolute inset-0 bg-[#0F1B14]/82 flex items-center justify-center p-4 cursor-pointer"
            >
              <div className="sak-mg-ojol-result w-full max-w-[290px] rounded-2xl bg-[#FBF4E7] border-[3px] border-[#1F8A4C] p-4 text-center text-[#3B2618] shadow-2xl space-y-2">
                <p className="font-display font-bold text-lg text-[#1F6E43]">
                  Order Selesai! 🎉
                </p>
                <div className="flex items-center justify-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-5 h-5 ${
                        n <= doneResult.stars
                          ? 'text-[#F59E0B] fill-[#F59E0B]'
                          : 'text-[#D4C4B0]'
                      }`}
                    />
                  ))}
                </div>
                <div className="text-xs space-y-1 bg-[#FFFDF8] border border-[#1F8A4C]/20 rounded-xl p-2.5 text-left tabular-nums">
                  <div className="flex justify-between">
                    <span>Tarif Dasar</span>
                    <span className="font-bold">Rp{order.basePay.toLocaleString('id-ID')}</span>
                  </div>
                  {starBonusPreview > 0 && (
                    <div className="flex justify-between text-[#1F6E43]">
                      <span>Bonus Rating ({doneResult.stars}★)</span>
                      <span className="font-bold">+Rp{starBonusPreview.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {coinBonusPreview > 0 && (
                    <div className="flex justify-between text-[#B4532A]">
                      <span>Tip Koin ({doneResult.bonusCoins}×)</span>
                      <span className="font-bold">+Rp{coinBonusPreview.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {rainBonusPreview > 0 && (
                    <div className="flex justify-between text-[#2E5E7E]">
                      <span>Bonus Hujan (+30%)</span>
                      <span className="font-bold">+Rp{rainBonusPreview.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-[#4A2E1B]/15 text-sm font-extrabold text-[#1F6E43]">
                    <span>Total</span>
                    <span>Rp{totalPreview.toLocaleString('id-ID')}</span>
                  </div>
                </div>
                <p className="text-[10.5px] font-bold text-[#7A543E]">
                  Ketuk untuk lanjut
                </p>
              </div>
            </button>
          )}
          </div>

          {/* Left Thumb Control */}
          <div className="sak-mg-ojol-left">
            <button
              type="button"
              disabled={Boolean(doneResult)}
              onPointerDown={(e) => {
                e.preventDefault();
                moveLane(-1);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className="sak-mg-ojol-btn w-full h-[52px] rounded-2xl bg-[#1F8A4C] hover:bg-[#19743F] active:scale-[0.96] text-white font-display font-bold text-base shadow-md flex items-center justify-center gap-1 touch-none select-none disabled:opacity-50"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>KIRI</span>
            </button>
          </div>

          {/* Right Thumb Control */}
          <div className="sak-mg-ojol-right">
            <button
              type="button"
              disabled={Boolean(doneResult)}
              onPointerDown={(e) => {
                e.preventDefault();
                moveLane(1);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className="sak-mg-ojol-btn w-full h-[52px] rounded-2xl bg-[#1F8A4C] hover:bg-[#19743F] active:scale-[0.96] text-white font-display font-bold text-base shadow-md flex items-center justify-center gap-1 touch-none select-none disabled:opacity-50"
            >
              <span>KANAN</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
    </>
  );

  if (embedded) {
    return content;
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="sak-mg-overlay absolute inset-0 z-[65] bg-[#140F0B]/88 backdrop-blur-xs flex items-center justify-center p-3 select-none touch-none"
    >
      <div className="sak-minigame-card sak-mg-ojol-card w-full max-w-[380px] rounded-3xl border-[3px] border-[#1F6E43] bg-[#FBF4E7] text-[#3B2618] shadow-2xl overflow-hidden flex flex-col">
        {content}
      </div>
    </div>
  );
}
