import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import type { CharacterAppearance } from '../game/types';
import { ChibiPreviewCanvas } from './ChibiPreviewCanvas';
import { SpriteSheetPreview } from './SpriteSheetPreview';

export type JoggingOutcome = 'win' | 'lose' | 'tie';

export interface JoggingResult {
  outcome: JoggingOutcome;
  wonSprint: boolean;
  score: number;
  waterCollected: number;
  hits: number;
}

interface JoggingMiniGameProps {
  playerAppearance: CharacterAppearance;
  onFinish: (result: JoggingResult) => void;
  onCancel: () => void;
}

type ObstacleKind = 'puddle' | 'cat' | 'bump';

interface JogEntity {
  id: number;
  kind: ObstacleKind | 'water';
  x: number; // % from left (0..115)
  hit?: boolean;
  collected?: boolean;
}

const PHASE1_SECONDS = 14.0;
const PHASE2_SECONDS = 4.0;
const TOTAL_SECONDS = PHASE1_SECONDS + PHASE2_SECONDS;
const PHASE1_PLAYER_X = 24; // % from left during Phase 1
const PHASE1_FERRY_X = 40; // % from left during Phase 1
const FINISH_LINE_X = 65; // % from left when sprint reaches finish
const TRACK_START_X = 16; // % from left at 0% sprint progress
const FERRY_SPRINT_RATE = 21.0; // %/s (12 -> 96 in 4.0s)
const PLAYER_TAP_GAIN = 6.8; // % per tap
const TIE_EPSILON = 1.5; // % difference treated as photo-finish tie
const GRAVITY = 210; // % height / s^2 (crisp arc, ~0.88s hang time)
const JUMP_VEL = 92; // % height / s (~20.2% max height — cleanly clears obstacles!)

const FERRY_BUBBLES = [
  'Awas genangan bro!',
  'Santai, napas atur!',
  'Kucing oyen nggak mau minggir tuh!',
  'Mantap, langkahnya stabil!',
];

function sprintProgressToTrackX(progress: number): number {
  const clamped = Math.max(0, Math.min(100, progress));
  return TRACK_START_X + (clamped / 100) * (FINISH_LINE_X - TRACK_START_X);
}

function getFinalFinishPose(outcome: JoggingOutcome): {
  playerX: number;
  ferryX: number;
  playerBottom: number;
  ferryBottom: number;
} {
  if (outcome === 'win') {
    return {
      playerX: 81,
      ferryX: 44,
      playerBottom: 8,
      ferryBottom: 9,
    };
  }
  if (outcome === 'lose') {
    return {
      playerX: 44,
      ferryX: 81,
      playerBottom: 9,
      ferryBottom: 8,
    };
  }
  // Photo-finish tie: both straddle just across the 65% finish line on distinct vertical lanes
  return {
    playerX: 72,
    ferryX: 70,
    playerBottom: 6,
    ferryBottom: 20,
  };
}

export function JoggingMiniGame({
  playerAppearance,
  onFinish,
  onCancel,
}: JoggingMiniGameProps) {
  const [phase, setPhase] = useState<1 | 2>(1);
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [bgScrollPx, setBgScrollPx] = useState(0);
  const [bgFailed, setBgFailed] = useState(false);
  const [playerX, setPlayerX] = useState(PHASE1_PLAYER_X);
  const [playerY, setPlayerY] = useState(0); // jump elevation %
  const [ferryY, setFerryY] = useState(0);
  const [ferryX, setFerryX] = useState(PHASE1_FERRY_X);
  const [finishLineX, setFinishLineX] = useState(96);
  const [strideBob, setStrideBob] = useState(0); // px running bounce
  const [stumble, setStumble] = useState(false);
  const [entities, setEntities] = useState<JogEntity[]>([]);
  const [waterCount, setWaterCount] = useState(0);
  const [hits, setHits] = useState(0);
  const [bubble, setBubble] = useState<string | null>('Yuk pemanasan dulu!');
  const [sprintPlayer, setSprintPlayer] = useState(0); // 0..100
  const [sprintFerry, setSprintFerry] = useState(0); // 0..100
  const [result, setResult] = useState<JoggingResult | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const playerXRef = useRef(PHASE1_PLAYER_X);
  const playerYRef = useRef(0);
  const playerVelRef = useRef(0);
  const jumpBufferRef = useRef(0);
  const ferryYRef = useRef(0);
  const ferryVelRef = useRef(0);
  const ferryXRef = useRef(PHASE1_FERRY_X);
  const stumbleTimerRef = useRef(0);
  const elapsedRef = useRef(0);
  const scrollRef = useRef(0);
  const spawnTimerRef = useRef(1.2);
  const bubbleTimerRef = useRef(3.2);
  const nextIdRef = useRef(1);
  const entitiesRef = useRef<JogEntity[]>([]);
  const waterRef = useRef(0);
  const hitsRef = useRef(0);
  const phaseRef = useRef<1 | 2>(1);
  const sprintPlayerRef = useRef(0);
  const sprintFerryRef = useRef(0);
  const finishedRef = useRef(false);
  const finishSubmittedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const triggerActionTap = useCallback(() => {
    if (finishedRef.current) return;
    if (phaseRef.current === 1) {
      if (playerYRef.current <= 1.2) {
        playerVelRef.current = JUMP_VEL;
        jumpBufferRef.current = 0;
        soundFX.playJogJump();
      } else {
        // 140ms jump buffer so tapping right before landing still jumps cleanly
        jumpBufferRef.current = 0.14;
      }
    } else {
      sprintPlayerRef.current = Math.min(100, sprintPlayerRef.current + PLAYER_TAP_GAIN);
      setSprintPlayer(sprintPlayerRef.current);
      soundFX.playJogSprintTap();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        triggerActionTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerActionTap]);

  useEffect(() => {
    const obsPool: ObstacleKind[] = ['puddle', 'cat', 'bump'];

    const concludeSprint = (outcome: JoggingOutcome) => {
      finishedRef.current = true;
      const pose = getFinalFinishPose(outcome);
      playerXRef.current = pose.playerX;
      ferryXRef.current = pose.ferryX;
      playerYRef.current = 0;
      ferryYRef.current = 0;
      playerVelRef.current = 0;
      ferryVelRef.current = 0;

      setPlayerX(pose.playerX);
      setFerryX(pose.ferryX);
      setPlayerY(0);
      setFerryY(0);
      setFinishLineX(FINISH_LINE_X);
      setStrideBob(0);
      setStumble(false);
      setTimeLeft(0);

      const wonSprint = outcome === 'win';
      const bonusScore = outcome === 'win' ? 300 : outcome === 'tie' ? 200 : 100;
      const score = Math.max(0, waterRef.current * 150 + bonusScore - hitsRef.current * 60);
      soundFX.playJogFinish(outcome !== 'lose');
      setResult({
        outcome,
        wonSprint,
        score,
        waterCollected: waterRef.current,
        hits: hitsRef.current,
      });
    };

    const step = (now: number) => {
      if (finishedRef.current) return;
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      elapsedRef.current += dt;
      const t = elapsedRef.current;
      const remaining = Math.max(0, TOTAL_SECONDS - t);
      setTimeLeft(remaining);

      // Enter Phase 2 ("Adu Sprint!") at 14.0s
      if (phaseRef.current === 1 && t >= PHASE1_SECONDS) {
        phaseRef.current = 2;
        setPhase(2);
        entitiesRef.current = [];
        setEntities([]);
        setBubble('Woi, garis finish udah kelihatan—yang nyampe belakangan kalah!');
        // Clean Phase 1 run rewards a fair head start in Phase 2 instead of overriding a Phase 2 loss
        const cleanStartBonus = hitsRef.current === 0 ? 8 : hitsRef.current === 1 ? 4 : 0;
        sprintPlayerRef.current = Math.min(28, waterRef.current * 4 + cleanStartBonus);
        sprintFerryRef.current = 12;
        setSprintPlayer(sprintPlayerRef.current);
        setSprintFerry(sprintFerryRef.current);
      }

      const scrollSpeed = phaseRef.current === 2 ? 290 : 195;
      scrollRef.current = (scrollRef.current + scrollSpeed * dt) % 1024;
      setBgScrollPx(scrollRef.current);
      // Energetic jogging stride bounce while feet are on asphalt
      const cadence = phaseRef.current === 2 ? 19 : 14;
      setStrideBob(Math.abs(Math.sin(t * cadence)) * 4.2);

      if (stumbleTimerRef.current > 0) {
        stumbleTimerRef.current = Math.max(0, stumbleTimerRef.current - dt);
        if (stumbleTimerRef.current === 0) setStumble(false);
      }

      if (jumpBufferRef.current > 0) {
        jumpBufferRef.current = Math.max(0, jumpBufferRef.current - dt);
      }

      // Player vertical jump physics
      if (playerYRef.current > 0 || playerVelRef.current > 0) {
        playerVelRef.current -= GRAVITY * dt;
        playerYRef.current += playerVelRef.current * dt;
        if (playerYRef.current <= 0) {
          playerYRef.current = 0;
          playerVelRef.current = 0;
          if (jumpBufferRef.current > 0 && phaseRef.current === 1) {
            playerVelRef.current = JUMP_VEL;
            jumpBufferRef.current = 0;
            soundFX.playJogJump();
          }
        }
        setPlayerY(playerYRef.current);
      }

      // Ferry vertical jump physics (auto-jumps incoming obstacles)
      if (ferryYRef.current > 0 || ferryVelRef.current > 0) {
        ferryVelRef.current -= GRAVITY * dt;
        ferryYRef.current += ferryVelRef.current * dt;
        if (ferryYRef.current <= 0) {
          ferryYRef.current = 0;
          ferryVelRef.current = 0;
        }
        setFerryY(ferryYRef.current);
      }

      if (phaseRef.current === 1) {
        // Bubble rotation
        bubbleTimerRef.current -= dt;
        if (bubbleTimerRef.current <= 0) {
          bubbleTimerRef.current = 3.4 + Math.random() * 1.4;
          setBubble(FERRY_BUBBLES[Math.floor(Math.random() * FERRY_BUBBLES.length)]);
        }

        // Spawn obstacles & water bottles
        spawnTimerRef.current -= dt;
        if (spawnTimerRef.current <= 0 && t < PHASE1_SECONDS - 1.6) {
          spawnTimerRef.current = 1.45 + Math.random() * 0.65;
          const kind = obsPool[Math.floor(Math.random() * obsPool.length)];
          const batch: JogEntity[] = [{ id: nextIdRef.current++, kind, x: 108 }];
          if (Math.random() < 0.58) {
            batch.push({ id: nextIdRef.current++, kind: 'water', x: 108 });
          }
          entitiesRef.current = [...entitiesRef.current, ...batch];
        }

        const nextList: JogEntity[] = [];
        for (const ent of entitiesRef.current) {
          const nx = ent.x - 58 * dt;
          if (nx < -14 || ent.collected) continue;

          // Ferry auto-jump when approaching obstacle
          if (
            ent.kind !== 'water' &&
            ferryYRef.current <= 0.5 &&
            nx > ferryXRef.current + 3 &&
            nx < ferryXRef.current + 14
          ) {
            ferryVelRef.current = JUMP_VEL * 0.92;
          }

          // Water pickup check (floating along jump arc)
          if (ent.kind === 'water') {
            if (Math.abs(nx - PHASE1_PLAYER_X) < 8.5 && playerYRef.current > 5) {
              waterRef.current += 1;
              setWaterCount(waterRef.current);
              soundFX.playJogPickup();
              continue;
            }
          } else if (!ent.hit && stumbleTimerRef.current <= 0) {
            if (Math.abs(nx - PHASE1_PLAYER_X) < 5.5 && playerYRef.current < 7.5) {
              ent.hit = true;
              hitsRef.current += 1;
              setHits(hitsRef.current);
              stumbleTimerRef.current = 0.45;
              setStumble(true);
              soundFX.playJogStumble();
            }
          }
          nextList.push({ ...ent, x: nx });
        }
        entitiesRef.current = nextList;
        setEntities(nextList);
      } else {
        // Phase 2: Adu Sprint — both runners advance directly according to their sprint progress
        sprintFerryRef.current = Math.min(100, sprintFerryRef.current + FERRY_SPRINT_RATE * dt);
        setSprintFerry(sprintFerryRef.current);

        const p2Elapsed = Math.max(0, t - PHASE1_SECONDS);
        const p2Ratio = Math.min(1, p2Elapsed / PHASE2_SECONDS);
        const blend = Math.min(1, p2Elapsed / 0.45);

        const targetPlayerX = sprintProgressToTrackX(sprintPlayerRef.current);
        const targetFerryX = sprintProgressToTrackX(sprintFerryRef.current);
        playerXRef.current = PHASE1_PLAYER_X + (targetPlayerX - PHASE1_PLAYER_X) * blend;
        ferryXRef.current = PHASE1_FERRY_X + (targetFerryX - PHASE1_FERRY_X) * blend;
        setPlayerX(playerXRef.current);
        setFerryX(ferryXRef.current);

        const liveFinishX = 96 - p2Ratio * (96 - FINISH_LINE_X);
        setFinishLineX(liveFinishX);

        // Immediate photo-finish when either runner hits 100% on the sprint bar
        if (sprintPlayerRef.current >= 100 || sprintFerryRef.current >= 100) {
          const outcome: JoggingOutcome =
            sprintPlayerRef.current >= 100 && sprintFerryRef.current >= 100
              ? 'tie'
              : sprintPlayerRef.current >= 100
                ? 'win'
                : 'lose';
          concludeSprint(outcome);
          return;
        }
      }

      if (remaining <= 0) {
        const diff = sprintPlayerRef.current - sprintFerryRef.current;
        const outcome: JoggingOutcome =
          Math.abs(diff) <= TIE_EPSILON ? 'tie' : diff > 0 ? 'win' : 'lose';
        concludeSprint(outcome);
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const outcome = result?.outcome ?? null;
  const finishPose = outcome ? getFinalFinishPose(outcome) : null;
  const renderedPlayerX = finishPose ? finishPose.playerX : playerX;
  const renderedFerryX = finishPose ? finishPose.ferryX : ferryX;
  const renderedPlayerBottom = finishPose ? finishPose.playerBottom : 8 + playerY;
  const renderedFerryBottom = finishPose ? finishPose.ferryBottom : 8 + ferryY;
  const playerZClass = outcome === 'lose' ? 'z-10' : 'z-20';
  const ferryZClass = outcome === 'lose' ? 'z-20' : 'z-10';

  const tileWidth = 512;
  const offset = bgScrollPx % (tileWidth * 2);

  const handleConfirmFinish = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!result || finishSubmittedRef.current) return;
    finishSubmittedRef.current = true;
    onFinishRef.current(result);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="sak-mg-overlay absolute inset-0 z-[65] bg-[#140F0B]/90 backdrop-blur-xs flex items-center justify-center p-2.5 select-none touch-none"
    >
      <div className="sak-minigame-card sak-mg-jog-card w-full max-w-[390px] rounded-3xl border-[3px] border-[#6D4832] bg-[#FBF4E7] text-[#4A2E1B] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="sak-mg-header px-4 py-2.5 bg-gradient-to-r from-[#2E6E54] to-[#42926F] text-white flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#D2F5E5]">
              {result
                ? 'Hasil Adu Sprint'
                : phase === 1
                  ? 'Fase 1 · Lari & Lompat'
                  : 'Fase 2 · ADU SPRINT!'}
            </p>
            <h2 className="font-display font-bold text-sm leading-tight truncate">
              🏃 Jogging Pagi Bareng Ferry
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-black/25 text-[11px] font-extrabold tabular-nums">
              💧 {waterCount}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                phase === 2 && !result ? 'bg-[#E0463A] animate-pulse' : 'bg-black/30'
              }`}
            >
              {timeLeft.toFixed(1)}d
            </span>
            {!result && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCancel();
                }}
                className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center"
                aria-label="Batal"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Phase 2 Dual Sprint Progress Bar */}
        {phase === 2 && !result && (
          <div className="sak-mg-jog-sprintbar px-3 py-1.5 bg-[#FFF2D9] border-b border-[#D9822B]/30 space-y-1 text-[10px] font-extrabold">
            <div className="flex items-center gap-2">
              <span className="w-11 text-[#2E6E54]">Kamu</span>
              <div className="flex-1 h-2 rounded-full bg-[#E5D5BA] overflow-hidden">
                <div
                  className="h-full bg-[#2E6E54] transition-all duration-75"
                  style={{ width: `${sprintPlayer}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-11 text-[#C96B36]">Ferry</span>
              <div className="flex-1 h-2 rounded-full bg-[#E5D5BA] overflow-hidden">
                <div
                  className="h-full bg-[#C96B36] transition-all duration-75"
                  style={{ width: `${sprintFerry}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Side-Scrolling Arena (tap anywhere to jump or sprint!) */}
        <div
          onPointerDown={() => {
            if (!result) triggerActionTap();
          }}
          className="sak-mg-jog-arena relative w-full h-[290px] sm:h-[310px] overflow-hidden bg-gradient-to-b from-[#FDE2C4] via-[#F9C69B] to-[#575452] cursor-pointer"
        >
          {/* Seamless Mirrored Looping Background */}
          {!bgFailed && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 flex h-full"
              style={{
                width: `${tileWidth * 4}px`,
                transform: `translate3d(-${offset}px, 0, 0)`,
              }}
            >
              {[0, 1, 2, 3].map((idx) => (
                <img
                  key={idx}
                  src="/assets/backgrounds/jogging_morning_bg.png"
                  alt=""
                  draggable={false}
                  onError={() => setBgFailed(true)}
                  className="h-full shrink-0 object-cover max-w-none"
                  style={{
                    width: `${tileWidth}px`,
                    transform: idx % 2 === 1 ? 'scaleX(-1)' : 'none',
                  }}
                />
              ))}
            </div>
          )}

          {/* Fallback road strip if image fails */}
          {bgFailed && (
            <div className="pointer-events-none absolute bottom-0 inset-x-0 h-[22%] bg-[#4D4B4A] border-t-4 border-[#9A958E]" />
          )}

          {/* Ferry Speech Bubble during active run */}
          {bubble && !result && (
            <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-center z-20">
              <div className="px-3 py-1 rounded-2xl bg-[#FFFDF8]/95 border-2 border-[#6D4832]/60 text-[11px] font-bold text-[#4A2E1B] shadow-md text-center">
                <span className="text-[#C96B36]">Ferry:</span> {bubble}
              </div>
            </div>
          )}

          {/* Result Banner inside Arena for instant 1-second readability */}
          {outcome && (
            <div className="pointer-events-none absolute top-2.5 inset-x-3 flex justify-center z-30">
              <div
                className={`px-3 py-1 rounded-full border-2 text-[11px] font-extrabold shadow-md ${
                  outcome === 'win'
                    ? 'bg-[#2E6E54]/95 border-[#FCE277] text-white'
                    : outcome === 'tie'
                      ? 'bg-[#4A2E1B]/95 border-[#FCE277] text-[#FFF6DC]'
                      : 'bg-[#C96B36]/95 border-[#FFF0D8] text-white'
                }`}
              >
                {outcome === 'win'
                  ? '🏆 KAMU LEBIH DULU LEWAT GARIS FINISH!'
                  : outcome === 'tie'
                    ? '🤝 SERI FOTO FINISH!'
                    : '🏁 FERRY LEBIH DULU LEWAT GARIS FINISH!'}
              </div>
            </div>
          )}

          {/* Obstacles & Water Bottles on Asphalt */}
          {entities.map((ent) => {
            if (ent.kind === 'water') {
              return (
                <div
                  key={ent.id}
                  style={{ left: `${ent.x}%`, bottom: '32%' }}
                  className="pointer-events-none absolute -translate-x-1/2 text-xl drop-shadow-md animate-bounce"
                >
                  💧
                </div>
              );
            }
            const icon = ent.kind === 'puddle' ? '🌊' : ent.kind === 'cat' ? '🐈' : '🪨';
            return (
              <div
                key={ent.id}
                style={{ left: `${ent.x}%`, bottom: '6.5%' }}
                className="pointer-events-none absolute -translate-x-1/2 flex flex-col items-center"
              >
                <span className="text-2xl drop-shadow-md leading-none">{icon}</span>
                <span className="w-7 h-1.5 rounded-full bg-black/30 -mt-0.5" />
              </div>
            );
          })}

          {/* Finish Gate & Asphalt Line on Phase 2 & Result */}
          {phase === 2 && (
            <div
              style={{ left: `${finishLineX}%`, bottom: '5%' }}
              className={`pointer-events-none absolute -translate-x-1/2 flex flex-col items-center z-[15] ${
                result ? 'transition-[left] duration-500 ease-out' : ''
              }`}
            >
              <span className="px-1.5 py-0.5 rounded bg-[#C96B36] border border-[#FFF4DC] text-white text-[9px] font-extrabold tracking-wider shadow">
                FINISH
              </span>
              <div className="w-2.5 h-16 bg-[repeating-linear-gradient(180deg,#4A2E1B_0_5px,#FFFDF8_5px_10px)] border border-[#4A2E1B] shadow-sm" />
              <div className="w-3 h-4 -mt-1 bg-white/85 border-x border-[#4A2E1B]/50 -skew-x-12" />
            </div>
          )}

          {/* Ferry Sprite */}
          <div
            style={{
              left: `${renderedFerryX}%`,
              bottom: `${renderedFerryBottom}%`,
            }}
            className={`pointer-events-none absolute -translate-x-1/2 ${ferryZClass} flex flex-col items-center ${
              result ? 'transition-[left,bottom] duration-500 ease-out' : ''
            }`}
          >
            {outcome && (
              <span
                className={`mb-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none shadow border whitespace-nowrap ${
                  outcome === 'lose'
                    ? 'bg-[#C96B36] text-white border-[#FCE277]'
                    : outcome === 'tie'
                      ? 'bg-[#FFF5DF]/95 text-[#6D4832] border-[#C96B36] -translate-x-4'
                      : 'bg-[#FFF5DF]/90 text-[#6D4832] border-[#6D4832]/40'
                }`}
              >
                {outcome === 'lose' ? '👑 FERRY' : 'FERRY'}
              </span>
            )}
            <div
              style={{
                transform: result
                  ? 'none'
                  : `translateY(${ferryY <= 0.5 ? -strideBob : 0}px) rotate(${
                      ferryY > 1 ? -5 : phase === 2 ? 10 : 6
                    }deg)`,
              }}
              className="relative flex items-end"
            >
              {ferryY <= 0.5 && !result && (
                <span className="absolute -left-3 bottom-1 text-xs opacity-65 animate-ping">💨</span>
              )}
              <ChibiPreviewCanvas
                walksheetId="ferry"
                fallbackInitials="FE"
                cardinalDir="right"
                animateWalk={!result}
                frameMs={phase === 2 ? 68 : 88}
                width={66}
                height={84}
              />
            </div>
            <span
              className="w-7 h-1.5 rounded-full bg-black/30 -mt-1.5 transition-transform"
              style={{ transform: `scale(${Math.max(0.55, 1 - ferryY / 45)})` }}
            />
          </div>

          {/* Player Real 3-Layer Paper Doll Sprite */}
          <div
            style={{
              left: `${renderedPlayerX}%`,
              bottom: `${renderedPlayerBottom}%`,
            }}
            className={`pointer-events-none absolute -translate-x-1/2 ${playerZClass} flex flex-col items-center ${
              stumble ? 'opacity-50 animate-barista-shake' : ''
            } ${result ? 'transition-[left,bottom] duration-500 ease-out' : ''}`}
          >
            {outcome && (
              <span
                className={`mb-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none shadow border whitespace-nowrap ${
                  outcome === 'win'
                    ? 'bg-[#2E6E54] text-white border-[#FCE277]'
                    : outcome === 'tie'
                      ? 'bg-[#2E6E54]/95 text-white border-[#FCE277] translate-x-4'
                      : 'bg-[#FFF5DF]/90 text-[#4A2E1B] border-[#6D4832]/40'
                }`}
              >
                {outcome === 'win' ? '👑 KAMU' : 'KAMU'}
              </span>
            )}
            <div
              style={{
                transform: result
                  ? 'none'
                  : `translateY(${playerY <= 0.5 ? -strideBob : 0}px) rotate(${
                      playerY > 1 ? -7 : phase === 2 ? 11 : 7
                    }deg)`,
              }}
              className="relative w-[68px] h-[72px] flex items-end justify-center overflow-visible"
            >
              {playerY <= 0.5 && !result && (
                <span className="absolute -left-2 bottom-1 text-xs opacity-75 animate-ping">💨</span>
              )}
              <div className="origin-bottom scale-[0.40]">
                <SpriteSheetPreview
                  appearance={playerAppearance}
                  cardinalDir="right"
                  animateWalk={!result}
                  fps={phase === 2 ? 15 : 11}
                />
              </div>
            </div>
            <span
              className="w-7 h-1.5 rounded-full bg-black/30 -mt-1 transition-transform"
              style={{ transform: `scale(${Math.max(0.55, 1 - playerY / 45)})` }}
            />
          </div>

          {/* Tap hint footer inside arena */}
          {!result && (
            <div className="pointer-events-none absolute bottom-1.5 inset-x-0 flex justify-center z-30">
              <span className="px-2.5 py-0.5 rounded-full bg-black/55 text-white text-[10px] font-bold">
                {phase === 1
                  ? 'Tap layar / Space untuk LOMPAT!'
                  : 'TAP CEPAT buat kalahin Ferry!'}
              </span>
            </div>
          )}
        </div>

        {/* Result Screen */}
        {result ? (
          <div className="sak-mg-jog-result p-4 space-y-3 bg-[#FBF4E7]">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[#E9D4B5] border-2 border-[#6D4832] overflow-hidden shrink-0 flex items-center justify-center font-display font-bold text-lg text-[#4A2E1B]">
                {!portraitFailed ? (
                  <img
                    src={`/assets/characters/portraits/ferry_${
                      result.outcome === 'lose' ? 'neutral' : 'happy'
                    }.png`}
                    alt="Ferry"
                    onError={() => setPortraitFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  'FE'
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-extrabold text-base text-[#4A2E1B]">
                  {result.outcome === 'win'
                    ? 'Menang Sprint! 🎉'
                    : result.outcome === 'tie'
                      ? 'Seri Foto Finish! 🤝'
                      : 'Kalah Tipis! 😄'}
                </h3>
                <p className="text-[11px] text-[#7A543E]">
                  {result.outcome === 'win'
                    ? 'Ferry ngaku kalah: "Gila, napas lu kuat banget bro!"'
                    : result.outcome === 'tie'
                      ? 'Ferry ngos-ngosan: "Wih imbang tipis banget, lu makin kenceng bro!"'
                      : 'Ferry ketawa: "Lumayan bro, besok rematch lagi ya!"'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold">
              <div className="p-2 rounded-xl bg-[#EEF6FB] border border-[#3B6D96]/25">
                <div className="text-[9.5px] text-[#5B7A94]">Botol Air</div>
                <div className="text-sm font-extrabold text-[#2B587A]">💧 {result.waterCollected}</div>
              </div>
              <div className="p-2 rounded-xl bg-[#FFF3EB] border border-[#C96B36]/25">
                <div className="text-[9.5px] text-[#8F5B3A]">Kesandung</div>
                <div className="text-sm font-extrabold text-[#B84A39]">{result.hits}×</div>
              </div>
              <div className="p-2 rounded-xl bg-[#EBF6EE] border border-[#4E7A5B]/30">
                <div className="text-[9.5px] text-[#3E6A4C]">Bonus</div>
                <div className="text-[11px] font-extrabold text-[#244D32]">
                  {result.outcome === 'win'
                    ? '+10M · +4A'
                    : result.outcome === 'tie'
                      ? '+8M · +3A'
                      : '+5M · +2A'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleConfirmFinish}
              className="w-full py-2.5 px-5 rounded-2xl bg-[#2E6E54] hover:bg-[#235843] text-white font-display font-bold text-sm shadow-md"
            >
              Selesai
            </button>
          </div>
        ) : (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerActionTap();
            }}
            className={`sak-mg-jog-cta w-full py-3.5 text-white font-display font-extrabold text-sm tracking-wide active:brightness-95 transition-all ${
              phase === 2 ? 'bg-[#C94A38]' : 'bg-[#2E6E54]'
            }`}
          >
            {phase === 1 ? '⬆️ LOMPAT' : '🔥 TAP SPRINT!'}
          </button>
        )}
      </div>
    </div>
  );
}
