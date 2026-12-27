import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import type { CharacterAppearance } from '../game/types';
import { ChibiPreviewCanvas } from './ChibiPreviewCanvas';
import { SpriteSheetPreview } from './SpriteSheetPreview';

export interface JoggingResult {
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
const PLAYER_X = 24; // % from left
const GRAVITY = 210; // % height / s^2 (crisp arc, ~0.88s hang time)
const JUMP_VEL = 92; // % height / s (~20.2% max height — cleanly clears obstacles!)

const FERRY_BUBBLES = [
  'Awas genangan bro!',
  'Santai, napas atur!',
  'Kucing oyen nggak mau minggir tuh!',
  'Mantap, langkahnya stabil!',
];

export function JoggingMiniGame({
  playerAppearance,
  onFinish,
  onCancel,
}: JoggingMiniGameProps) {
  const [phase, setPhase] = useState<1 | 2>(1);
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [bgScrollPx, setBgScrollPx] = useState(0);
  const [bgFailed, setBgFailed] = useState(false);
  const [playerY, setPlayerY] = useState(0); // jump elevation %
  const [ferryY, setFerryY] = useState(0);
  const [ferryX, setFerryX] = useState(40); // % from left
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

  const playerYRef = useRef(0);
  const playerVelRef = useRef(0);
  const jumpBufferRef = useRef(0);
  const ferryYRef = useRef(0);
  const ferryVelRef = useRef(0);
  const ferryXRef = useRef(40);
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
      sprintPlayerRef.current = Math.min(100, sprintPlayerRef.current + 6.5);
      setSprintPlayer(sprintPlayerRef.current);
      soundFX.playJogSprintTap();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        triggerActionTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerActionTap]);

  useEffect(() => {
    const obsPool: ObstacleKind[] = ['puddle', 'cat', 'bump'];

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
        setBubble('Woi, gerbang kos udah kelihatan—yang nyampe belakangan kalah!');
        sprintPlayerRef.current = Math.min(24, waterRef.current * 4);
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
            if (Math.abs(nx - PLAYER_X) < 8.5 && playerYRef.current > 5) {
              waterRef.current += 1;
              setWaterCount(waterRef.current);
              soundFX.playJogPickup();
              continue;
            }
          } else if (!ent.hit && stumbleTimerRef.current <= 0) {
            if (Math.abs(nx - PLAYER_X) < 5.5 && playerYRef.current < 7.5) {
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
        // Phase 2: Adu Sprint!
        sprintFerryRef.current = Math.min(100, sprintFerryRef.current + 21.5 * dt);
        setSprintFerry(sprintFerryRef.current);
        const targetFerryX = 28 + (sprintFerryRef.current - sprintPlayerRef.current) * 0.28;
        ferryXRef.current = Math.max(16, Math.min(72, targetFerryX));
        setFerryX(ferryXRef.current);
      }

      if (remaining <= 0) {
        finishedRef.current = true;
        const wonSprint =
          sprintPlayerRef.current >= sprintFerryRef.current || hitsRef.current <= 1;
        const score = Math.max(
          0,
          waterRef.current * 150 + (wonSprint ? 300 : 100) - hitsRef.current * 60
        );
        soundFX.playJogFinish(wonSprint);
        setResult({
          wonSprint,
          score,
          waterCollected: waterRef.current,
          hits: hitsRef.current,
        });
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const wonOutcome = result?.wonSprint ?? false;
  const tileWidth = 512;
  const offset = bgScrollPx % (tileWidth * 2);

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
              {phase === 1 ? 'Fase 1 · Lari & Lompat' : 'Fase 2 · ADU SPRINT!'}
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
                phase === 2 ? 'bg-[#E0463A] animate-pulse' : 'bg-black/30'
              }`}
            >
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

          {/* Ferry Speech Bubble */}
          {bubble && !result && (
            <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-center z-20">
              <div className="px-3 py-1 rounded-2xl bg-[#FFFDF8]/95 border-2 border-[#6D4832]/60 text-[11px] font-bold text-[#4A2E1B] shadow-md text-center">
                <span className="text-[#C96B36]">Ferry:</span> {bubble}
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

          {/* Finish Gate on Phase 2 */}
          {phase === 2 && (
            <div
              style={{ right: `${Math.max(4, (timeLeft / PHASE2_SECONDS) * 26)}%`, bottom: '6%' }}
              className="pointer-events-none absolute flex flex-col items-center z-10"
            >
              <span className="px-1.5 py-0.5 rounded bg-[#C96B36] text-white text-[9px] font-extrabold shadow">
                FINISH
              </span>
              <div className="w-2 h-16 bg-repeating-linear-gradient bg-white border border-[#4A2E1B]" />
            </div>
          )}

          {/* Ferry Sprite (running beside/ahead with forward jog lean & dust puff) */}
          <div
            style={{
              left: `${ferryX}%`,
              bottom: `${8 + ferryY}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 z-10 flex flex-col items-center"
          >
            <div
              style={{
                transform: `translateY(${ferryY <= 0.5 ? -strideBob : 0}px) rotate(${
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

          {/* Player Real 3-Layer Paper Doll Sprite (matched to Ferry's exact height) */}
          <div
            style={{
              left: `${PLAYER_X}%`,
              bottom: `${8 + playerY}%`,
            }}
            className={`pointer-events-none absolute -translate-x-1/2 z-20 flex flex-col items-center ${
              stumble ? 'opacity-50 animate-barista-shake' : ''
            }`}
          >
            <div
              style={{
                transform: `translateY(${playerY <= 0.5 ? -strideBob : 0}px) rotate(${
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
                    src={`/assets/characters/portraits/ferry_${wonOutcome ? 'happy' : 'neutral'}.png`}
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
                  {wonOutcome ? 'Menang Sprint! 🎉' : 'Kalah Tipis! 😄'}
                </h3>
                <p className="text-[11px] text-[#7A543E]">
                  {wonOutcome
                    ? 'Ferry ngaku kalah: "Gila, napas lu kuat banget bro!"'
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
                  {wonOutcome ? '+10M · +4A' : '+5M · +2A'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onFinishRef.current(result)}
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
