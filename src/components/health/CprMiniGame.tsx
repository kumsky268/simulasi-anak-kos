import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Volume2, VolumeX } from 'lucide-react';
import {
  computePracticumGrade,
  CPR_DIFFICULTY_CONFIG,
} from '../../game/data/healthPracticumData';
import { soundFX } from '../../game/audio/SoundFX';
import type { HealthPracticumDifficulty, HealthPracticumResult } from '../../game/types';

interface Props {
  difficulty: HealthPracticumDifficulty;
  onFinish: (result: HealthPracticumResult) => void;
}

type HitRating = 'tepat' | 'bagus' | 'meleset';

/**
 * Cozy 2.5D CPR practice mannequin chest with pulsing heart & live converging beat ring.
 */
function CprMannequinSvg({
  beatPhase,
  compressing,
  lastRating,
}: {
  beatPhase: number; // 0..1 where 0 / 1 is exact beat moment
  compressing: boolean;
  lastRating: HitRating | null;
}) {
  // Distance from beat peak (0 at beat, 1 at midpoint)
  const distFromPeak = Math.min(beatPhase, 1 - beatPhase) * 2;
  const heartScale = compressing ? 0.88 : 1 + (1 - distFromPeak) * 0.14;
  // Converging ring shrinks from outer (r=44) to target (r=26) as beat approaches
  const ringRadius = 26 + (1 - beatPhase) * 20;
  const ringColor =
    lastRating === 'tepat'
      ? '#3F7D6A'
      : lastRating === 'bagus'
        ? '#D69632'
        : lastRating === 'meleset'
          ? '#C85346'
          : '#5D9A86';

  return (
    <svg viewBox="0 0 220 144" fill="none" className="w-full max-w-[230px] h-auto mx-auto select-none" aria-hidden="true">
      {/* Training mat */}
      <rect x="10" y="10" width="200" height="124" rx="22" fill="#E8F2EC" stroke="#4A2E1B" strokeWidth="2.4" />
      <ellipse cx="110" cy="118" rx="76" ry="9" fill="#4A2E1B" fillOpacity="0.1" />

      {/* Practice mannequin shoulders & torso (cozy stylized 2.5D) */}
      <path
        d="M46 116V70C46 51 64 39 88 39H132C156 39 174 51 174 70V116C174 121 170 124 164 124H56C50 124 46 121 46 116Z"
        fill="#F6E9D7"
        stroke="#4A2E1B"
        strokeWidth="2.4"
      />
      {/* Training jersey collar */}
      <path
        d="M84 39C90 50 130 50 136 39"
        fill="#DDECE5"
        stroke="#4A2E1B"
        strokeWidth="2.2"
      />
      {/* Practice head silhouette top */}
      <ellipse cx="110" cy="27" rx="18" ry="13" fill="#EED9BF" stroke="#4A2E1B" strokeWidth="2.2" />

      {/* Target zone guide circle */}
      <circle
        cx="110"
        cy="82"
        r="26"
        fill="#FFF8EC"
        fillOpacity="0.88"
        stroke="#4A2E1B"
        strokeWidth="2"
        strokeDasharray="5 3"
      />

      {/* Converging beat timing ring */}
      <circle
        cx="110"
        cy="82"
        r={ringRadius}
        stroke={ringColor}
        strokeWidth="3.2"
        strokeOpacity={0.35 + beatPhase * 0.65}
      />

      {/* Pulsing cozy heart center */}
      <g transform={`translate(110 82) scale(${heartScale.toFixed(3)})`}>
        <path
          d="M0 16C0 16 -18 5.5 -18 -5.5C-18 -11 -13.6 -15.2 -8.4 -15.2C-4.8 -15.2 -1.6 -13.2 0 -10.5C1.6 -13.2 4.8 -15.2 8.4 -15.2C13.6 -15.2 18 -11 18 -5.5C18 5.5 0 16 0 16Z"
          fill="#D6685B"
          stroke="#4A2E1B"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path
          d="M-12 -6C-12 -8.8 -10 -10.6 -7.4 -10.6"
          stroke="#FFE6DE"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Crisp ECG line */}
        <path
          d="M-14 -1H-6L-3.5 -7L0.5 5.5L4 -5.5L6.5 -1H14"
          stroke="#FFFDF8"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function CprMiniGame({ difficulty, onFinish }: Props) {
  const cfg = CPR_DIFFICULTY_CONFIG[difficulty];
  const beatIntervalMs = 60000 / cfg.bpm;

  const [started, setStarted] = useState(false);
  const [beatSoundOn, setBeatSoundOn] = useState(true);
  const [beatPhase, setBeatPhase] = useState(0);
  const [compressing, setCompressing] = useState(false);
  const [progressBeats, setProgressBeats] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [goodCount, setGoodCount] = useState(0);
  const [missCount, setMissCount] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<{
    rating: HitRating;
    label: string;
    seq: number;
  } | null>(null);

  const startTimeRef = useRef<number>(0);
  const lastSoundBeatRef = useRef<number>(-1);
  const judgedBeatsRef = useRef<Set<number>>(new Set());
  const statsRef = useRef({ perfect: 0, good: 0, miss: 0 });
  const finishedRef = useRef(false);
  const beatSoundOnRef = useRef(beatSoundOn);
  beatSoundOnRef.current = beatSoundOn;

  const finishSession = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const { perfect, good, miss } = statsRef.current;
    const total = cfg.targetBeats;
    const weighted = perfect * 1.0 + good * 0.72;
    const score = Math.round(Math.max(0, Math.min(100, (weighted / total) * 100)));
    const hitCount = perfect + good;
    const accuracyPct = Math.round((hitCount / Math.max(1, total)) * 100);
    const grade = computePracticumGrade(score);
    soundFX.playPracticumGrade(grade);
    onFinish({
      mode: 'cpr',
      difficulty,
      score,
      accuracyPct,
      grade,
      summaryLine: `${perfect} TEPAT · ${good} BAGUS dari ${total} ketukan (${cfg.bpm} BPM).`,
      detailStats: `Tepat ${perfect} · Bagus ${good} · Meleset ${miss}`,
    });
  }, [cfg.bpm, cfg.targetBeats, difficulty, onFinish]);

  // Smooth rAF rhythm loop
  useEffect(() => {
    if (!started || finishedRef.current) return;
    let rafId = 0;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const elapsed = now - startTimeRef.current;
      const exactBeat = elapsed / beatIntervalMs; // Beat 1 is at exactBeat = 1.0
      const phase = ((elapsed % beatIntervalMs) + beatIntervalMs) % beatIntervalMs / beatIntervalMs;
      setBeatPhase(phase);

      // Play soft metronome beep right as each integer beat 1..targetBeats crosses
      const currentIntBeat = Math.floor(exactBeat);
      if (
        currentIntBeat >= 1 &&
        currentIntBeat <= cfg.targetBeats &&
        currentIntBeat > lastSoundBeatRef.current
      ) {
        lastSoundBeatRef.current = currentIntBeat;
        if (beatSoundOnRef.current) {
          soundFX.playCprBeat(currentIntBeat % 4 === 1);
        }
      }

      // Auto-register missed beats once past their goodWindowMs
      for (let b = 1; b <= cfg.targetBeats; b++) {
        if (judgedBeatsRef.current.has(b)) continue;
        const beatTimeMs = b * beatIntervalMs;
        if (elapsed - beatTimeMs > cfg.goodWindowMs) {
          judgedBeatsRef.current.add(b);
          statsRef.current.miss += 1;
          setMissCount(statsRef.current.miss);
          setProgressBeats(judgedBeatsRef.current.size);
          setLastFeedback({ rating: 'meleset', label: 'MELESET', seq: b * 10 + 1 });
        }
      }

      if (judgedBeatsRef.current.size >= cfg.targetBeats) {
        finishSession();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [started, beatIntervalMs, cfg.goodWindowMs, cfg.targetBeats, finishSession]);

  const handleCompressTap = useCallback(() => {
    if (finishedRef.current) return;

    if (!started) {
      // First tap starts the rhythm cleanly (unlocks browser Web Audio too)
      soundFX.tap();
      startTimeRef.current = performance.now();
      lastSoundBeatRef.current = 0;
      judgedBeatsRef.current = new Set();
      statsRef.current = { perfect: 0, good: 0, miss: 0 };
      setStarted(true);
      if (beatSoundOnRef.current) {
        soundFX.playCprBeat(true);
      }
      return;
    }

    setCompressing(true);
    window.setTimeout(() => setCompressing(false), 110);

    const elapsed = performance.now() - startTimeRef.current;
    // Find nearest unjudged beat in 1..targetBeats
    const nearestBeat = Math.max(1, Math.min(cfg.targetBeats, Math.round(elapsed / beatIntervalMs)));
    if (judgedBeatsRef.current.has(nearestBeat)) {
      // Extra double-tap on already judged beat -> gentle miss warning without locking
      soundFX.playCprHit('meleset');
      setLastFeedback({ rating: 'meleset', label: 'TERLALU CEPAT', seq: Date.now() });
      return;
    }

    const deltaMs = Math.abs(elapsed - nearestBeat * beatIntervalMs);
    judgedBeatsRef.current.add(nearestBeat);

    let rating: HitRating;
    let label: string;
    if (deltaMs <= cfg.perfectWindowMs) {
      rating = 'tepat';
      label = 'TEPAT!';
      statsRef.current.perfect += 1;
      setPerfectCount(statsRef.current.perfect);
    } else if (deltaMs <= cfg.goodWindowMs) {
      rating = 'bagus';
      label = 'BAGUS!';
      statsRef.current.good += 1;
      setGoodCount(statsRef.current.good);
    } else {
      rating = 'meleset';
      label = 'MELESET';
      statsRef.current.miss += 1;
      setMissCount(statsRef.current.miss);
    }

    soundFX.playCprHit(rating);
    setProgressBeats(judgedBeatsRef.current.size);
    setLastFeedback({ rating, label, seq: Date.now() });

    if (judgedBeatsRef.current.size >= cfg.targetBeats) {
      window.setTimeout(() => finishSession(), 240);
    }
  }, [started, beatIntervalMs, cfg.goodWindowMs, cfg.perfectWindowMs, cfg.targetBeats, finishSession]);

  // Desktop Space key support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleCompressTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCompressTap]);

  const progressPct = Math.round((progressBeats / cfg.targetBeats) * 100);

  return (
    <div className="space-y-3">
      {/* Top Status Bar */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#58221F]">
          <Activity className="w-4 h-4 text-[#C85346] shrink-0" />
          <span>
            Target {cfg.bpm} BPM · {progressBeats}/{cfg.targetBeats} Ketukan
          </span>
        </div>
        <button
          type="button"
          onClick={() => setBeatSoundOn((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFF8EC] border border-[#4A2E1B]/25 text-[11px] font-bold text-[#4A2E1B]"
          aria-label="Toggle bunyi ketukan CPR"
        >
          {beatSoundOn ? <Volume2 className="w-3.5 h-3.5 text-[#3F7D6A]" /> : <VolumeX className="w-3.5 h-3.5 text-[#8A7566]" />}
          <span>{beatSoundOn ? 'Ketukan ON' : 'Senyap'}</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full rounded-full bg-[#EADCD3] overflow-hidden border border-[#4A2E1B]/15">
        <div
          className="h-full bg-[#C85346] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 landscape:grid-cols-2 sm:grid-cols-2 gap-3 items-center">
        {/* Left: Practice Mannequin & Floating Rating Pill */}
        <div className="relative rounded-2xl bg-[#FFFDF8] border-2 border-[#4A2E1B]/30 p-3 flex flex-col items-center justify-center">
          <CprMannequinSvg
            beatPhase={started ? beatPhase : 0.15}
            compressing={compressing}
            lastRating={lastFeedback?.rating ?? null}
          />

          <div className="h-7 mt-1.5 flex items-center justify-center">
            {lastFeedback ? (
              <span
                key={lastFeedback.seq}
                className={`px-3 py-0.5 rounded-full text-xs font-extrabold tracking-wide border shadow-sm ${
                  lastFeedback.rating === 'tepat'
                    ? 'bg-[#E5F2EB] border-[#3F7D6A] text-[#1F463B]'
                    : lastFeedback.rating === 'bagus'
                      ? 'bg-[#FBF1DA] border-[#D69632] text-[#6B460B]'
                      : 'bg-[#FCE8E6] border-[#C85346] text-[#7A2018]'
                }`}
              >
                {lastFeedback.label}
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-[#6E5340]">
                {started ? 'Ikuti ring mengecil ke lingkaran hati!' : 'Ketuk tombol di samping untuk mulai ritme'}
              </span>
            )}
          </div>
        </div>

        {/* Right: Single Big Ergonomic Tap Pad + Mini Counters */}
        <div className="space-y-2.5 flex flex-col items-stretch">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleCompressTap();
            }}
            className={`w-full min-h-[104px] rounded-3xl border-[2.5px] border-[#4A2E1B] shadow-md transition-transform flex flex-col items-center justify-center gap-1 select-none touch-manipulation ${
              compressing ? 'scale-[0.96]' : 'active:scale-[0.96]'
            } ${
              started
                ? 'bg-[#C85346] hover:bg-[#B4463A] text-[#FFF8EC]'
                : 'bg-[#3F7D6A] hover:bg-[#326656] text-[#FFF8EC]'
            }`}
          >
            <span className="font-display font-extrabold text-lg tracking-wide">
              {started ? 'TEKAN KOMPRESI' : 'MULAI RITME CPR'}
            </span>
            <span className="text-[11px] text-[#FFF8EC]/90 font-semibold">
              {started
                ? 'Ketuk layar atau tekan [Spasi] tepat pada beat'
                : `Simulasi ${cfg.targetBeats} ketukan · ${cfg.bpm} BPM`}
            </span>
          </button>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl bg-[#E5F2EB] border border-[#3F7D6A]/40 py-1.5 px-2">
              <div className="text-[10px] font-bold text-[#285E4E]">TEPAT</div>
              <div className="font-display font-bold text-base text-[#1F463B]">{perfectCount}</div>
            </div>
            <div className="rounded-xl bg-[#FBF1DA] border border-[#D69632]/40 py-1.5 px-2">
              <div className="text-[10px] font-bold text-[#7A5110]">BAGUS</div>
              <div className="font-display font-bold text-base text-[#63400B]">{goodCount}</div>
            </div>
            <div className="rounded-xl bg-[#FCE8E6] border border-[#C85346]/40 py-1.5 px-2">
              <div className="text-[10px] font-bold text-[#8E2A20]">MELESET</div>
              <div className="font-display font-bold text-base text-[#6A2019]">{missCount}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
