import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  ChefHat,
  Clock,
  Flame,
  GraduationCap,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import {
  calculateIpk,
  calculateLateness,
  formatRupiah,
  getAcademicProgress,
  getGraduationPredicate,
  TOTAL_SEMESTERS,
  type MiniGamePerformance,
} from '../game/state/GameStore';
import { getMajorDef } from '../game/data/majors';
import type { GameState, JobConfig } from '../game/types';

export interface TataBogaMiniGameProps {
  mode: 'kuliah' | 'kerja';
  state: GameState;
  job?: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}

type Stage = 'heat' | 'plating' | 'round_done' | 'summary';
type DishSlot = 'Karbo' | 'Protein' | 'Saus' | 'Garnish';

interface Recipe {
  name: string;
  emoji: string;
  order: DishSlot[];
  items: Record<DishSlot, string>;
  /** Green zone min/max (0-100) */
  zoneMin: number;
  zoneMax: number;
  /** Seconds needed inside green zone */
  holdSeconds: number;
  /** Seconds allowed for plating */
  plateSeconds: number;
}

const KULIAH_RECIPES: Recipe[] = [
  {
    name: 'Nasi Goreng Kampung',
    emoji: '🍛',
    order: ['Karbo', 'Protein', 'Saus', 'Garnish'],
    items: {
      Karbo: 'Nasi Putih',
      Protein: 'Telur Ceplok',
      Saus: 'Kecap Pedas',
      Garnish: 'Bawang Goreng',
    },
    zoneMin: 40,
    zoneMax: 72,
    holdSeconds: 2.8,
    plateSeconds: 14,
  },
  {
    name: 'Ayam Rica Kemangi',
    emoji: '🍗',
    order: ['Protein', 'Saus', 'Karbo', 'Garnish'],
    items: {
      Karbo: 'Nasi Hangat',
      Protein: 'Ayam Panggang',
      Saus: 'Sambal Rica',
      Garnish: 'Daun Kemangi',
    },
    zoneMin: 44,
    zoneMax: 74,
    holdSeconds: 3.0,
    plateSeconds: 13,
  },
  {
    name: 'Soto Lamongan',
    emoji: '🍜',
    order: ['Karbo', 'Protein', 'Garnish', 'Saus'],
    items: {
      Karbo: 'Soun & Nasi',
      Protein: 'Suwiran Ayam',
      Saus: 'Kuah Kunyit',
      Garnish: 'Koya & Jeruk',
    },
    zoneMin: 46,
    zoneMax: 74,
    holdSeconds: 3.2,
    plateSeconds: 12,
  },
];

const KERJA_RECIPES: Recipe[] = [
  {
    name: 'Beef Teriyaki Bento',
    emoji: '🍱',
    order: ['Karbo', 'Protein', 'Saus', 'Garnish'],
    items: {
      Karbo: 'Nasi Jepang',
      Protein: 'Slice Beef',
      Saus: 'Glaze Teriyaki',
      Garnish: 'Wijen Sangrai',
    },
    zoneMin: 46,
    zoneMax: 72,
    holdSeconds: 3.0,
    plateSeconds: 11,
  },
  {
    name: 'Croissant Salmon Platter',
    emoji: '🥐',
    order: ['Karbo', 'Saus', 'Protein', 'Garnish'],
    items: {
      Karbo: 'Croissant Hangat',
      Protein: 'Smoked Salmon',
      Saus: 'Cream Cheese',
      Garnish: 'Dill & Lemon',
    },
    zoneMin: 48,
    zoneMax: 72,
    holdSeconds: 3.2,
    plateSeconds: 10,
  },
  {
    name: 'Steak Sambal Matah',
    emoji: '🥩',
    order: ['Protein', 'Karbo', 'Saus', 'Garnish'],
    items: {
      Karbo: 'Potato Wedges',
      Protein: 'Sirloin Seared',
      Saus: 'Sambal Matah',
      Garnish: 'Microgreens',
    },
    zoneMin: 50,
    zoneMax: 72,
    holdSeconds: 3.3,
    plateSeconds: 10,
  },
];

const SLOT_COLORS: Record<DishSlot, string> = {
  Karbo: 'bg-[#F4E3C2] border-[#C69C53] text-[#5C4115]',
  Protein: 'bg-[#F5D6CE] border-[#C0614C] text-[#642519]',
  Saus: 'bg-[#EFE0D0] border-[#9A5B32] text-[#4E2A14]',
  Garnish: 'bg-[#DFEBD8] border-[#5E8A55] text-[#284722]',
};

const ALL_SLOTS: DishSlot[] = ['Karbo', 'Protein', 'Saus', 'Garnish'];

export function TataBogaMiniGame({
  mode,
  state,
  job,
  onFinish,
  onCancel,
}: TataBogaMiniGameProps) {
  const recipes = useMemo(
    () => (mode === 'kerja' ? KERJA_RECIPES : KULIAH_RECIPES),
    [mode]
  );

  const majorDef = getMajorDef(state.majorId);
  const acad = getAcademicProgress(state.classesAttended);
  const isFirstClass = state.classesAttended === 0;
  const endangAffinity = Math.max(
    state.mentorAffinity?.endang || 0,
    state.affinity?.endang || 0
  );
  const endangAkrab = endangAffinity >= 70;
  const { lateMinutes, latePenalty } = useMemo(
    () =>
      mode === 'kuliah'
        ? calculateLateness(state.hour, state.minute, isFirstClass)
        : { lateMinutes: 0, latePenalty: 0 },
    // Snapshot once when mini-game opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [stage, setStage] = useState<Stage>('heat');
  const [roundScores, setRoundScores] = useState<number[]>([]);

  // Stage A: Temperature control
  const [temp, setTemp] = useState(28);
  const [heatProgress, setHeatProgress] = useState(0); // 0..100
  const [burnMistakes, setBurnMistakes] = useState(0);
  const [heating, setHeating] = useState(false);
  const heatingRef = useRef(false);
  const tempRef = useRef(28);
  const heatProgressRef = useRef(0);
  const burnCountRef = useRef(0);
  const overheatCooldownRef = useRef(0);
  const coldWarnRef = useRef(0);

  // Stage B: Plating
  const [plateIdx, setPlateIdx] = useState(0);
  const [plateMistakes, setPlateMistakes] = useState(0);
  const [plateTimeLeft, setPlateTimeLeft] = useState(recipes[0].plateSeconds);
  const [wrongFlash, setWrongFlash] = useState<DishSlot | null>(null);
  const [lastRoundScore, setLastRoundScore] = useState(0);
  const flashTimerRef = useRef<number | null>(null);

  const currentRecipe = recipes[roundIdx] || recipes[0];

  useEffect(() => {
    heatingRef.current = heating;
  }, [heating]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  // Temperature simulation loop via requestAnimationFrame (cleanly canceled on unmount/stage change)
  useEffect(() => {
    if (stage !== 'heat') return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      const riseRate = mode === 'kerja' ? 48 : 42;
      const coolRate = mode === 'kerja' ? 28 : 24;
      const drift = Math.sin(now / 420) * (mode === 'kerja' ? 5 : 3);
      let nextTemp =
        tempRef.current + (heatingRef.current ? riseRate : -coolRate) * dt + drift * dt;
      nextTemp = Math.max(0, Math.min(100, nextTemp));
      tempRef.current = nextTemp;

      const inGreen = nextTemp >= currentRecipe.zoneMin && nextTemp <= currentRecipe.zoneMax;
      const inRed = nextTemp > currentRecipe.zoneMax + 8;
      const inCold = nextTemp < currentRecipe.zoneMin - 16 && heatProgressRef.current > 15;

      if (inGreen) {
        const fillRate = 100 / currentRecipe.holdSeconds;
        heatProgressRef.current = Math.min(100, heatProgressRef.current + fillRate * dt);
      } else if (inRed) {
        overheatCooldownRef.current -= dt;
        if (overheatCooldownRef.current <= 0) {
          burnCountRef.current += 1;
          overheatCooldownRef.current = 0.85;
          setBurnMistakes(burnCountRef.current);
          soundFX.errorBuzz();
        }
        heatProgressRef.current = Math.max(0, heatProgressRef.current - 6 * dt);
      } else if (inCold) {
        coldWarnRef.current -= dt;
        if (coldWarnRef.current <= 0) {
          burnCountRef.current += 1;
          coldWarnRef.current = 1.2;
          setBurnMistakes(burnCountRef.current);
        }
        heatProgressRef.current = Math.max(0, heatProgressRef.current - 4 * dt);
      }

      setTemp(nextTemp);
      setHeatProgress(heatProgressRef.current);

      if (heatProgressRef.current >= 100) {
        heatingRef.current = false;
        setHeating(false);
        soundFX.coin();
        setPlateIdx(0);
        setPlateMistakes(0);
        setPlateTimeLeft(currentRecipe.plateSeconds + (endangAkrab ? 2 : 0));
        setStage('plating');
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [stage, roundIdx, mode, currentRecipe, endangAkrab]);

  // Plating countdown timer
  useEffect(() => {
    if (stage !== 'plating') return;
    const timer = window.setInterval(() => {
      setPlateTimeLeft((prev) => {
        if (prev <= 0.1) {
          window.clearInterval(timer);
          // Finish round with penalty for unfinished plating
          const heatScore = Math.max(40, 100 - burnCountRef.current * 14);
          const donePct = plateIdx / 4;
          const plateScore = Math.round(donePct * 65);
          const score = Math.round(heatScore * 0.5 + plateScore * 0.5);
          setLastRoundScore(score);
          setRoundScores((prevScores) => [...prevScores, score]);
          setStage('round_done');
          return 0;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, roundIdx, plateIdx]);

  const handlePlateTap = (slot: DishSlot) => {
    if (stage !== 'plating') return;
    const expected = currentRecipe.order[plateIdx];
    if (slot === expected) {
      soundFX.tap?.();
      const nextIdx = plateIdx + 1;
      setPlateIdx(nextIdx);
      if (nextIdx >= currentRecipe.order.length) {
        const heatScore = Math.max(40, 100 - burnCountRef.current * 14);
        const plateScore = Math.max(45, 100 - plateMistakes * 15);
        const score = Math.round(heatScore * 0.5 + plateScore * 0.5);
        soundFX.coin();
        setLastRoundScore(score);
        setRoundScores((prevScores) => [...prevScores, score]);
        setStage('round_done');
      }
    } else {
      soundFX.errorBuzz();
      setPlateMistakes((m) => m + 1);
      setWrongFlash(slot);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setWrongFlash(null), 320);
    }
  };

  const goNextRound = () => {
    if (roundIdx + 1 >= recipes.length) {
      setStage('summary');
      return;
    }
    const nextIdx = roundIdx + 1;
    setRoundIdx(nextIdx);
    tempRef.current = 26;
    heatProgressRef.current = 0;
    burnCountRef.current = 0;
    overheatCooldownRef.current = 0;
    coldWarnRef.current = 0;
    setTemp(26);
    setHeatProgress(0);
    setBurnMistakes(0);
    setHeating(false);
    setStage('heat');
  };

  const avgScore = useMemo(() => {
    if (roundScores.length === 0) return 0;
    return Math.round(roundScores.reduce((a, b) => a + b, 0) / roundScores.length);
  }, [roundScores]);

  const computeGrade = (score: number): {
    letter: 'A' | 'B' | 'C';
    numeric: number;
  } => {
    if (score >= 85) return { letter: 'A', numeric: 4.0 };
    if (score >= 65) return { letter: 'B', numeric: 3.3 };
    return { letter: 'C', numeric: 2.5 };
  };

  const finishGame = () => {
    const g = computeGrade(avgScore);
    if (mode === 'kuliah') {
      const finalGrade = Math.max(1.0, Math.min(4.0, Number((g.numeric - latePenalty).toFixed(2))));
      const nextGrades = [...state.grades, finalGrade].slice(0, state.classesNeededToGraduate);
      const nextIpk = calculateIpk(nextGrades);
      onFinish({
        grade: g.letter,
        scoreLabel: `Skor Dapur ${avgScore}% (Nilai ${finalGrade.toFixed(2)})`,
        classBaseGrade: g.numeric,
        classFinalGrade: finalGrade,
        classLateMinutes: lateMinutes,
        classLatePenalty: latePenalty,
        classRendiBonus: 0,
        classPerfectWin: avgScore >= 95,
        customMoodBonus: endangAkrab ? 8 : 0,
      });
      void nextIpk;
    } else {
      const basePay = job?.pay || 70000;
      const mult = g.letter === 'A' ? 0.35 : g.letter === 'B' ? 0.15 : 0;
      const mentorBonus = endangAkrab ? 10000 : 0;
      const bonusPay = Math.round((basePay * mult) / 1000) * 1000 + mentorBonus;
      onFinish({
        grade: g.letter,
        scoreLabel: `Layanan Dapur ${avgScore}%`,
        customTotalPay: basePay + bonusPay,
        customBonusPay: bonusPay,
        customMoodBonus: g.letter === 'A' ? 8 : g.letter === 'B' ? 3 : 0,
      });
    }
  };

  const isInGreen = temp >= currentRecipe.zoneMin && temp <= currentRecipe.zoneMax;
  const isInRed = temp > currentRecipe.zoneMax + 8;

  // SUMMARY SCREEN
  if (stage === 'summary') {
    const g = computeGrade(avgScore);
    const finalGrade =
      mode === 'kuliah'
        ? Math.max(1.0, Math.min(4.0, Number((g.numeric - latePenalty).toFixed(2))))
        : g.numeric;
    const isGraduatingNow =
      mode === 'kuliah' && state.classesAttended + 1 >= state.classesNeededToGraduate;
    const gradPred = isGraduatingNow ? getGraduationPredicate(calculateIpk([...state.grades, finalGrade])) : null;
    const basePay = job?.pay || 70000;
    const mult = g.letter === 'A' ? 0.35 : g.letter === 'B' ? 0.15 : 0;
    const mentorBonus = mode === 'kerja' && endangAkrab ? 10000 : 0;
    const bonusPay = Math.round((basePay * mult) / 1000) * 1000 + mentorBonus;

    const quote =
      g.letter === 'A'
        ? 'Nah, begini baru mantap! Matangnya pas, penataannya rapi. Ibu sampai pengen nambah sepiring nih.'
        : 'Nggak apa-apa, namanya juga belajar. Lain kali matanya jangan lepas dari kompor ya, biar nggak kalah cepat sama gosongnya.';

    return (
      <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#FBEFE2] text-[#5A2A1B] select-none">
        <div className="sak-mg-header flex items-center justify-between px-4 py-2.5 bg-[#B5573A] text-[#FFF8F0] border-b-2 border-[#7E3722]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              {mode === 'kuliah' ? (
                <GraduationCap className="w-4 h-4 text-[#FFE1B3]" />
              ) : (
                <ChefHat className="w-4 h-4 text-[#FFE1B3]" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm truncate">
                {mode === 'kuliah' ? 'Hasil Praktik Lab Dapur' : 'Laporan Shift Dapur'}
              </h2>
              <p className="text-[11px] text-[#FFE8D2] truncate">
                {mode === 'kuliah'
                  ? `${majorDef.name} · Semester ${acad.currentSemester}/${TOTAL_SEMESTERS}`
                  : `${job?.name || 'Shift Dapur'} · 3 Hidangan`}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FFF8F0] text-[#B5573A] font-display font-bold text-xs shrink-0">
            Grade {g.letter}
          </span>
        </div>

        <div className="sak-mg-result-split p-3.5 space-y-3 overflow-y-auto cozy-scroll">
          <div className="sak-mg-result-col space-y-2.5">
            <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4DFCC] border border-[#B5573A]/30">
              <img
                src={`/assets/characters/portraits/endang_${g.letter === 'A' ? 'happy' : 'tired'}.png`}
                alt="Bu Endang"
                className="w-14 h-14 rounded-xl object-cover border-2 border-[#B5573A] shrink-0 bg-[#FFF8F0]"
              />
              <div className="min-w-0 flex-1 bg-[#FFF9F2] rounded-xl p-2 border border-[#B5573A]/20">
                <p className="text-[10px] font-bold text-[#8A3F27]">
                  Bu Endang (Kepala Lab Dapur)
                </p>
                <p className="text-[11.5px] leading-snug text-[#5A2A1B] mt-0.5">
                  &ldquo;{quote}&rdquo;
                </p>
              </div>
            </div>

            {gradPred && (
              <div className="p-2 rounded-xl bg-[#FFF1D6] border border-[#D9822B] text-center text-xs font-bold text-[#5A2A1B]">
                <Award className="w-4 h-4 inline mr-1 text-[#B5573A]" />
                Wisuda {majorDef.shortLabel} · {gradPred.title}!
              </div>
            )}
          </div>

          <div className="sak-mg-result-col space-y-2.5">
            <div className="p-3 rounded-xl bg-[#FFF9F2] border border-[#B5573A]/25 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Rata-rata 3 Ronde</span>
                <span className="font-bold tabular-nums">{avgScore}% (Grade {g.letter})</span>
              </div>
              {roundScores.map((s, i) => (
                <div key={i} className="flex justify-between text-[11px] text-[#7D4B3A]">
                  <span>
                    {recipes[i]?.emoji} {recipes[i]?.name}
                  </span>
                  <span className="font-bold tabular-nums">{s}%</span>
                </div>
              ))}
              {mode === 'kuliah' && lateMinutes > 0 && (
                <div className="flex justify-between text-[#C24535]">
                  <span>Penalti Telat ({lateMinutes} mnt)</span>
                  <span className="font-bold tabular-nums">-{latePenalty.toFixed(2)}</span>
                </div>
              )}
              <div className="pt-1.5 border-t border-dashed border-[#B5573A]/25 flex justify-between font-bold text-sm">
                <span>{mode === 'kuliah' ? 'Nilai Akhir' : 'Total Bayaran'}</span>
                <span className="text-[#B5573A] tabular-nums">
                  {mode === 'kuliah'
                    ? `${finalGrade.toFixed(2)} / 4.00`
                    : formatRupiah(basePay + bonusPay)}
                </span>
              </div>
              {mode === 'kerja' && mentorBonus > 0 && (
                <p className="text-[10.5px] font-semibold text-[#3E7A50]">
                  Termasuk bonus rekomendasi Bu Endang +{formatRupiah(mentorBonus)}!
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={finishGame}
              className="sak-mg-cta-btn w-full py-2.5 rounded-xl bg-[#B5573A] hover:bg-[#9D482E] text-white font-display font-bold text-sm border-2 border-[#5A2A1B] flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {mode === 'kuliah'
                ? 'Catat Nilai & Keluar (13:00)'
                : `Ambil Bayaran ${formatRupiah(basePay + bonusPay)}`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#FBEFE2] text-[#5A2A1B] select-none">
      {/* Header */}
      <div className="sak-mg-header flex items-center justify-between gap-2 px-3 py-2 bg-[#B5573A] text-[#FFF8F0] border-b-2 border-[#7E3722] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ChefHat className="w-4 h-4 text-[#FFE1B3] shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-xs sm:text-sm truncate">
              Kontrol Api &amp; Plating Juri
            </h2>
            <p className="text-[10px] text-[#FFE8D2] truncate">
              Ronde {roundIdx + 1}/{recipes.length} · {currentRecipe.emoji} {currentRecipe.name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-[10.5px] font-bold px-2 py-1 rounded-lg bg-black/20 hover:bg-black/30 shrink-0"
        >
          Batal
        </button>
      </div>

      {/* Body */}
      <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
        {/* Left column: context / tip / recipe card */}
        <div className="sak-mg-split-left space-y-2">
          <div className="flex items-center gap-2 p-2 rounded-xl bg-[#F4DFCC] border border-[#B5573A]/25">
            <img
              src="/assets/characters/portraits/endang_neutral.png"
              alt="Bu Endang"
              className="w-10 h-10 rounded-lg object-cover border border-[#B5573A] shrink-0"
            />
            <p className="text-[11px] leading-snug text-[#5A2A1B]">
              {stage === 'heat'
                ? endangAkrab
                  ? 'Tips Bu Endang: Tahan tombol sebentar-sebentar supaya jarum anteng di hijau ya, Nak!'
                  : 'Jaga jarum suhu di zona hijau sampai penuh. Jangan sampai gosong!'
                : 'Susun 4 elemen hidangan sesuai urutan kartu pesanan sebelum waktu habis!'}
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-[#FFF9F2] border border-[#B5573A]/25 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5 text-[#B5573A]" />
                Kartu Pesanan
              </span>
              {stage === 'plating' && (
                <span className="flex items-center gap-1 tabular-nums text-[#B5573A]">
                  <Clock className="w-3 h-3" />
                  {plateTimeLeft.toFixed(1)}d
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {currentRecipe.order.map((slot, idx) => {
                const done = stage === 'plating' ? idx < plateIdx : stage === 'round_done';
                const current = stage === 'plating' && idx === plateIdx;
                return (
                  <div
                    key={slot}
                    className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold flex items-center justify-between ${
                      done
                        ? 'bg-[#DCEBD4] border-[#5E8A55] text-[#284722] line-through opacity-80'
                        : current
                          ? 'bg-[#FFE5B8] border-[#C96B36] text-[#5A2A1B] ring-2 ring-[#B5573A]/40'
                          : 'bg-[#F8EFE5] border-[#B5573A]/20 text-[#7D4B3A]'
                    }`}
                  >
                    <span>
                      {idx + 1}. {slot}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: interactive controls */}
        <div className="sak-mg-split-right flex flex-col justify-center space-y-2.5">
          {stage === 'heat' && (
            <div className="p-3 rounded-2xl bg-[#FFF9F2] border-2 border-[#B5573A]/30 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1">
                  <Flame className="w-4 h-4 text-[#C94D2D]" />
                  Tahap A: Kontrol Api
                </span>
                <span className="tabular-nums text-[11px] text-[#7D4B3A]">
                  Salah: {burnMistakes}
                </span>
              </div>

              {/* Thermometer bar */}
              <div className="space-y-1">
                <div className="relative h-7 rounded-full overflow-hidden border-2 border-[#5A2A1B] bg-[#DCE8F2]">
                  {/* Cold zone */}
                  <div
                    className="absolute inset-y-0 left-0 bg-[#7CB2D9]/65"
                    style={{ width: `${currentRecipe.zoneMin}%` }}
                  />
                  {/* Green optimal zone */}
                  <div
                    className="absolute inset-y-0 bg-[#5BA165]/80"
                    style={{
                      left: `${currentRecipe.zoneMin}%`,
                      width: `${currentRecipe.zoneMax - currentRecipe.zoneMin}%`,
                    }}
                  />
                  {/* Hot/Red zone */}
                  <div
                    className="absolute inset-y-0 right-0 bg-[#D9533D]/80"
                    style={{ width: `${100 - currentRecipe.zoneMax}%` }}
                  />
                  {/* Needle */}
                  <div
                    className="absolute inset-y-0 w-1.5 -ml-[3px] bg-[#2D140C] rounded-full shadow"
                    style={{ left: `${temp}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-bold text-[#7D4B3A]">
                  <span>Mentah</span>
                  <span className={isInGreen ? 'text-[#2E7D3E]' : ''}>
                    {isInGreen ? 'PAS! Tahan!' : isInRed ? 'GOSONG!' : 'Optimal'}
                  </span>
                  <span>Gosong</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px] font-bold">
                  <span>Progres Matang</span>
                  <span className="tabular-nums">{Math.round(heatProgress)}%</span>
                </div>
                <div className="h-3 rounded-full bg-[#EFE0D0] border border-[#5A2A1B]/40 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#5BA165] to-[#3B7F46] transition-[width] duration-75"
                    style={{ width: `${heatProgress}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setHeating(true);
                }}
                onPointerUp={() => setHeating(false)}
                onPointerLeave={() => setHeating(false)}
                onPointerCancel={() => setHeating(false)}
                className={`w-full py-3 rounded-xl font-display font-bold text-sm border-2 border-[#5A2A1B] transition-transform touch-none ${
                  heating
                    ? 'bg-[#D9533D] text-white scale-[0.98]'
                    : 'bg-[#F5A623] text-[#4A2E1B] hover:brightness-105'
                }`}
              >
                <Flame className="w-4 h-4 inline mr-1.5" />
                {heating ? 'Memanaskan...' : 'Tahan: Panaskan'}
              </button>
            </div>
          )}

          {stage === 'plating' && (
            <div className="p-3 rounded-2xl bg-[#FFF9F2] border-2 border-[#B5573A]/30 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Tahap B: Plating ({plateIdx}/4)</span>
                <span className="text-[11px] text-[#7D4B3A] tabular-nums">
                  Salah: {plateMistakes}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ALL_SLOTS.map((slot) => {
                  const used = currentRecipe.order.slice(0, plateIdx).includes(slot);
                  const isWrong = wrongFlash === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={used}
                      onClick={() => handlePlateTap(slot)}
                      className={`p-2.5 rounded-xl border-2 text-left transition-all ${
                        used
                          ? 'bg-[#E9E2D8] border-[#C4B7A6] text-[#8E7F70] opacity-60 cursor-default'
                          : isWrong
                            ? 'bg-[#F9CEC8] border-[#C23B2B] text-[#781F15] scale-[0.97]'
                            : `${SLOT_COLORS[slot]} hover:brightness-95 active:scale-[0.97]`
                      }`}
                    >
                      <div className="text-[11px] font-extrabold">{slot}</div>
                      <div className="text-[10px] opacity-85 truncate">
                        {currentRecipe.items[slot]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {stage === 'round_done' && (
            <div className="p-3.5 rounded-2xl bg-[#FFF9F2] border-2 border-[#B5573A]/30 text-center space-y-2.5">
              <p className="text-2xl">{currentRecipe.emoji}</p>
              <p className="font-display font-bold text-sm">
                {currentRecipe.name} Selesai!
              </p>
              <p className="text-xs text-[#7D4B3A]">
                Skor ronde ini: <strong className="text-[#B5573A]">{lastRoundScore}%</strong>
              </p>
              <button
                type="button"
                onClick={goNextRound}
                className="w-full py-2.5 rounded-xl bg-[#B5573A] hover:bg-[#9D482E] text-white font-display font-bold text-sm border-2 border-[#5A2A1B]"
              >
                {roundIdx + 1 >= recipes.length ? 'Lihat Penilaian Juri' : 'Lanjut Hidangan Berikutnya'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
