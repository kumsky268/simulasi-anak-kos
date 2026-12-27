import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  ChefHat,
  Clock,
  Flame,
  GraduationCap,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import {
  getSemesterDifficulty,
  getWorkDifficulty,
  TATA_BOGA_VARIANT_LABELS,
  type DifficultyMeta,
  type TataBogaVariant,
} from '../game/data/majorMiniGameDifficulty';
import { getMajorDef } from '../game/data/majors';
import {
  calculateIpk,
  calculateLateness,
  formatRupiah,
  getAcademicProgress,
  getGraduationPredicate,
  TOTAL_SEMESTERS,
  type MiniGamePerformance,
} from '../game/state/GameStore';
import type { GameState, JobConfig } from '../game/types';

export interface TataBogaMiniGameProps {
  mode: 'kuliah' | 'kerja';
  variant?: TataBogaVariant;
  state: GameState;
  job?: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}

const ENDANG_EVAL_A: Record<TataBogaVariant, string> = {
  kontrol_api:
    'Nah, begini baru mantap! Apimu stabil, matangnya pas tanpa gosong sedikit pun.',
  plating_resep:
    'Penataannya rapi dan berurutan! Ibu sampai pengen langsung ambil sendok nih, Nak.',
  potong_bahan:
    'Potonganmu rata dan cepat, ukurannya seragam. Kerja persiapan dapur jadi ringan!',
  racik_bumbu:
    'Bumbunya seimbang banget, rasanya pas di lidah! Ini sudah sekelas chef dapur utama.',
};

const ENDANG_EVAL_LOW: Record<TataBogaVariant, string> = {
  kontrol_api:
    'Nggak apa-apa, namanya belajar. Lain kali matanya jangan lepas dari kompor ya, Nak.',
  plating_resep:
    'Urutannya sempat terlewat tadi. Tenang, baca kartu pesanan pelan-pelan sebelum menata.',
  potong_bahan:
    'Irama pisaunya masih agak meleset. Ikuti garis targetnya, jangan buru-buru.',
  racik_bumbu:
    'Takaran bumbunya masih terlalu berani. Cicipi sedikit demi sedikit biar rasanya nyatu.',
};

export function TataBogaMiniGame({
  mode,
  variant = 'kontrol_api',
  state,
  job,
  onFinish,
  onCancel,
}: TataBogaMiniGameProps) {
  const majorDef = getMajorDef(state.majorId);
  const acad = getAcademicProgress(state.classesAttended);
  const diff: DifficultyMeta = useMemo(
    () =>
      mode === 'kuliah'
        ? getSemesterDifficulty(acad.currentSemester, TOTAL_SEMESTERS)
        : getWorkDifficulty(job),
    [mode, acad.currentSemester, job]
  );

  const endangAffinity = Math.max(
    state.mentorAffinity?.endang || 0,
    state.affinity?.endang || 0
  );
  const endangAkrab = endangAffinity >= 70;
  const isFirstClass = state.classesAttended === 0;
  const { lateMinutes, latePenalty } = useMemo(
    () =>
      mode === 'kuliah'
        ? calculateLateness(state.hour, state.minute, isFirstClass)
        : { lateMinutes: 0, latePenalty: 0 },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [roundDetails, setRoundDetails] = useState<{ label: string; score: number }[]>([]);

  const handleComplete = (score: number, details: { label: string; score: number }[]) => {
    soundFX.coin();
    setFinalScore(Math.max(0, Math.min(100, Math.round(score))));
    setRoundDetails(details);
  };

  const computeGrade = (score: number): { letter: 'A' | 'B' | 'C'; numeric: number } => {
    if (score >= diff.gradeAThreshold) return { letter: 'A', numeric: 4.0 };
    if (score >= diff.gradeBThreshold) return { letter: 'B', numeric: 3.3 };
    return { letter: 'C', numeric: 2.5 };
  };

  if (finalScore !== null) {
    const g = computeGrade(finalScore);
    const finalGrade =
      mode === 'kuliah'
        ? Math.max(1.0, Math.min(4.0, Number((g.numeric - latePenalty).toFixed(2))))
        : g.numeric;
    const isGraduatingNow =
      mode === 'kuliah' && state.classesAttended + 1 >= state.classesNeededToGraduate;
    const gradPred = isGraduatingNow
      ? getGraduationPredicate(calculateIpk([...state.grades, finalGrade]))
      : null;

    const basePay = job?.pay || 70000;
    const gradeMult = g.letter === 'A' ? 0.35 : g.letter === 'B' ? 0.15 : 0;
    const tierBonusPct = diff.rewardBonusPct / 100;
    const mentorBonus = mode === 'kerja' && endangAkrab ? 10000 : 0;
    const bonusPay =
      Math.round((basePay * (gradeMult + tierBonusPct)) / 1000) * 1000 + mentorBonus;
    const totalPay = basePay + bonusPay;

    const quote = g.letter === 'A' ? ENDANG_EVAL_A[variant] : ENDANG_EVAL_LOW[variant];

    return (
      <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#FBEFE2] text-[#5A2A1B] select-none">
        <div className="sak-mg-header flex items-center justify-between gap-2 px-4 py-2.5 bg-[#B5573A] text-[#FFF8F0] border-b-2 border-[#7E3722]">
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
                {TATA_BOGA_VARIANT_LABELS[variant]}
              </h2>
              <p className="text-[11px] text-[#FFE8D2] truncate">
                {mode === 'kuliah' ? `${majorDef.name} · ${diff.badgeText}` : `${job?.name || 'Shift Dapur'} · ${diff.badgeText}`}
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
                  Bu Endang · Kepala Lab Dapur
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
                <span>Rata-rata Skor</span>
                <span className="font-bold tabular-nums">{finalScore}% (Grade {g.letter})</span>
              </div>
              {roundDetails.map((d, i) => (
                <div key={i} className="flex justify-between text-[11px] text-[#7D4B3A]">
                  <span className="truncate pr-2">{d.label}</span>
                  <span className="font-bold tabular-nums">{d.score}%</span>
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
                  {mode === 'kuliah' ? `${finalGrade.toFixed(2)} / 4.00` : formatRupiah(totalPay)}
                </span>
              </div>
              {diff.rewardBonusPct > 0 && (
                <p className="text-[10.5px] font-semibold text-[#3E7A50]">
                  Bonus Tingkat {diff.label}: +{diff.rewardBonusPct}%
                  {mentorBonus > 0 ? ` · Bu Endang +${formatRupiah(mentorBonus)}` : ''}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (mode === 'kuliah') {
                  onFinish({
                    grade: g.letter,
                    scoreLabel: `${TATA_BOGA_VARIANT_LABELS[variant]} ${finalScore}% (Nilai ${finalGrade.toFixed(2)})`,
                    classBaseGrade: g.numeric,
                    classFinalGrade: finalGrade,
                    classLateMinutes: lateMinutes,
                    classLatePenalty: latePenalty,
                    classRendiBonus: 0,
                    classPerfectWin: finalScore >= 95,
                    customMoodBonus: endangAkrab ? 8 : 0,
                  });
                } else {
                  onFinish({
                    grade: g.letter,
                    scoreLabel: `${TATA_BOGA_VARIANT_LABELS[variant]} ${finalScore}%`,
                    customTotalPay: totalPay,
                    customBonusPay: bonusPay,
                    customMoodBonus: g.letter === 'A' ? 8 : g.letter === 'B' ? 3 : 0,
                  });
                }
              }}
              className="sak-mg-cta-btn w-full py-2.5 rounded-xl bg-[#B5573A] hover:bg-[#9D482E] text-white font-display font-bold text-sm border-2 border-[#5A2A1B] flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {mode === 'kuliah'
                ? 'Catat Nilai & Keluar (13:00)'
                : `Ambil Bayaran ${formatRupiah(totalPay)}`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const VariantIcon =
    variant === 'kontrol_api'
      ? Flame
      : variant === 'plating_resep'
        ? Utensils
        : variant === 'potong_bahan'
          ? Scissors
          : SlidersHorizontal;

  return (
    <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#FBEFE2] text-[#5A2A1B] select-none">
      <div className="sak-mg-header flex items-center justify-between gap-2 px-3 py-2 bg-[#B5573A] text-[#FFF8F0] border-b-2 border-[#7E3722] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <VariantIcon className="w-4 h-4 text-[#FFE1B3] shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-xs sm:text-sm truncate">
              {TATA_BOGA_VARIANT_LABELS[variant]}
            </h2>
            <p className="text-[10px] text-[#FFE8D2] truncate">{diff.badgeText}</p>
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

      {variant === 'kontrol_api' && (
        <KontrolApiView tier={diff.tier} endangAkrab={endangAkrab} onDone={handleComplete} />
      )}
      {variant === 'plating_resep' && (
        <PlatingResepView tier={diff.tier} endangAkrab={endangAkrab} onDone={handleComplete} />
      )}
      {variant === 'potong_bahan' && (
        <PotongBahanView tier={diff.tier} onDone={handleComplete} />
      )}
      {variant === 'racik_bumbu' && (
        <RacikBumbuView tier={diff.tier} onDone={handleComplete} />
      )}
    </div>
  );
}

/* =========================== 1. KONTROL API KOMPOR =========================== */
const HEAT_RECIPES = [
  { name: 'Nasi Goreng Kampung', emoji: '🍛' },
  { name: 'Ayam Rica Kemangi', emoji: '🍗' },
  { name: 'Soto Lamongan', emoji: '🍜' },
];

function KontrolApiView({
  tier,
  endangAkrab,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  endangAkrab: boolean;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const zoneWidth = tier === 1 ? 36 : tier === 2 ? 28 : tier === 3 ? 22 : 17;
  const holdSeconds = tier === 1 ? 2.4 : tier === 2 ? 2.8 : tier === 3 ? 3.2 : 3.5;
  const driftAmp = tier === 1 ? 2 : tier === 2 ? 5 : tier === 3 ? 9 : 13;
  const riseRate = 40 + tier * 5;
  const coolRate = 22 + tier * 4;
  const burnPenalty = tier === 1 ? 10 : tier === 2 ? 14 : tier === 3 ? 18 : 22;

  const [roundIdx, setRoundIdx] = useState(0);
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);
  const [temp, setTemp] = useState(26);
  const [progress, setProgress] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [heating, setHeating] = useState(false);

  const heatingRef = useRef(false);
  const tempRef = useRef(26);
  const progressRef = useRef(0);
  const mistakeRef = useRef(0);
  const coolRef = useRef(0);

  const zoneMin = 48 - zoneWidth / 2 + roundIdx * 4;
  const zoneMax = zoneMin + zoneWidth;

  useEffect(() => {
    heatingRef.current = heating;
  }, [heating]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      const drift = Math.sin(now / (440 - tier * 35)) * driftAmp;
      let next = tempRef.current + (heatingRef.current ? riseRate : -coolRate) * dt + drift * dt;
      next = Math.max(0, Math.min(100, next));
      tempRef.current = next;

      if (next >= zoneMin && next <= zoneMax) {
        progressRef.current = Math.min(100, progressRef.current + (100 / holdSeconds) * dt);
      } else if (next > zoneMax + 6 || (next < zoneMin - 14 && progressRef.current > 15)) {
        coolRef.current -= dt;
        if (coolRef.current <= 0) {
          mistakeRef.current += 1;
          coolRef.current = 0.8;
          setMistakes(mistakeRef.current);
          soundFX.errorBuzz();
        }
        progressRef.current = Math.max(0, progressRef.current - (4 + tier) * dt);
      }

      setTemp(next);
      setProgress(progressRef.current);

      if (progressRef.current >= 100) {
        heatingRef.current = false;
        setHeating(false);
        const rScore = Math.max(35, 100 - mistakeRef.current * burnPenalty);
        const rec = HEAT_RECIPES[roundIdx];
        const nextScores = [...scores, { label: `${rec.emoji} ${rec.name}`, score: rScore }];
        setScores(nextScores);
        if (roundIdx + 1 >= HEAT_RECIPES.length) {
          const avg = nextScores.reduce((a, b) => a + b.score, 0) / nextScores.length;
          onDone(avg, nextScores);
        } else {
          soundFX.coin();
          tempRef.current = 26;
          progressRef.current = 0;
          mistakeRef.current = 0;
          setTemp(26);
          setProgress(0);
          setMistakes(0);
          setRoundIdx((i) => i + 1);
        }
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIdx, tier, zoneMin, zoneMax]);

  const inGreen = temp >= zoneMin && temp <= zoneMax;
  const rec = HEAT_RECIPES[roundIdx];

  return (
    <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="flex items-center gap-2 p-2 rounded-xl bg-[#F4DFCC] border border-[#B5573A]/25">
          <img
            src="/assets/characters/portraits/endang_neutral.png"
            alt="Bu Endang"
            className="w-10 h-10 rounded-lg object-cover border border-[#B5573A] shrink-0"
          />
          <p className="text-[11px] leading-snug">
            {endangAkrab
              ? 'Tips Bu Endang: Tap-tahan pendek supaya jarum tenang di hijau ya, Nak!'
              : `Ronde ${roundIdx + 1}/3: ${rec.emoji} ${rec.name}. Tahan tombol agar jarum tetap di zona hijau!`}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#FFF9F2] border border-[#B5573A]/25 text-xs space-y-1">
          <div className="flex justify-between font-bold">
            <span>Progres Matang</span>
            <span className="tabular-nums">{Math.round(progress)}%</span>
          </div>
          <div className="h-3 rounded-full bg-[#EFE0D0] border border-[#5A2A1B]/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#5BA165] to-[#3B7F46]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[10.5px] text-[#7D4B3A]">Kesalahan suhu: {mistakes}</p>
        </div>
      </div>

      <div className="sak-mg-split-right flex flex-col justify-center space-y-3">
        <div className="p-3 rounded-2xl bg-[#FFF9F2] border-2 border-[#B5573A]/30 space-y-2.5">
          <div className="relative h-8 rounded-full overflow-hidden border-2 border-[#5A2A1B] bg-[#DCE8F2]">
            <div className="absolute inset-y-0 left-0 bg-[#7CB2D9]/65" style={{ width: `${zoneMin}%` }} />
            <div
              className="absolute inset-y-0 bg-[#5BA165]/85"
              style={{ left: `${zoneMin}%`, width: `${zoneMax - zoneMin}%` }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-[#D9533D]/80"
              style={{ width: `${100 - zoneMax}%` }}
            />
            <div
              className="absolute inset-y-0 w-1.5 -ml-[3px] bg-[#2D140C] rounded-full shadow"
              style={{ left: `${temp}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold text-[#7D4B3A]">
            <span>Mentah</span>
            <span className={inGreen ? 'text-[#2E7D3E]' : ''}>
              {inGreen ? 'PAS! Tahan!' : temp > zoneMax + 6 ? 'GOSONG!' : 'Optimal'}
            </span>
            <span>Gosong</span>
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
            className={`w-full py-3 rounded-xl font-display font-bold text-sm border-2 border-[#5A2A1B] touch-none ${
              heating ? 'bg-[#D9533D] text-white scale-[0.98]' : 'bg-[#F5A623] text-[#4A2E1B]'
            }`}
          >
            <Flame className="w-4 h-4 inline mr-1.5" />
            {heating ? 'Memanaskan...' : 'Tahan: Panaskan'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================== 2. PLATING & RESEP JURI =========================== */
interface PlateItem {
  id: string;
  label: string;
  emoji: string;
  color: string;
}

const PLATE_POOL: PlateItem[] = [
  { id: 'karbo', label: 'Karbo', emoji: '🍚', color: '#F4E3C2' },
  { id: 'protein', label: 'Protein', emoji: '🍗', color: '#F5D6CE' },
  { id: 'lauk', label: 'Lauk', emoji: '🥦', color: '#D8EBD2' },
  { id: 'saus', label: 'Saus', emoji: '🥣', color: '#EFE0D0' },
  { id: 'garnish', label: 'Garnish', emoji: '🌿', color: '#E1F0DC' },
];
const DISTRACTORS: PlateItem[] = [
  { id: 'garam_lebih', label: 'Keripik', emoji: '🥔', color: '#F6EBC9' },
  { id: 'es_batu', label: 'Es Batu', emoji: '🧊', color: '#DCEEF7' },
];

const PLATE_TITLES = ['Bento Nusantara', 'Piring Juri Utama', 'Set Fine Dining'];

function PlatingResepView({
  tier,
  endangAkrab,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  endangAkrab: boolean;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const itemCount = tier === 1 ? 3 : tier === 2 ? 4 : 5;
  const distractorCount = tier >= 4 ? 2 : tier === 3 ? 1 : 0;
  const timePerRound = (tier === 1 ? 15 : tier === 2 ? 13 : tier === 3 ? 11 : 10) + (endangAkrab ? 2 : 0);

  const rounds = useMemo(() => {
    return PLATE_TITLES.map((title, rIdx) => {
      const rotated = [...PLATE_POOL.slice(rIdx % 3), ...PLATE_POOL.slice(0, rIdx % 3)];
      const order = rotated.slice(0, itemCount);
      const options = [...order, ...DISTRACTORS.slice(0, distractorCount)].sort((a, b) =>
        a.id.localeCompare(b.id)
      );
      return { title, order, options };
    });
  }, [itemCount, distractorCount]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timePerRound);
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const flashRef = useRef<number | null>(null);

  const current = rounds[roundIdx];

  useEffect(() => {
    return () => {
      if (flashRef.current !== null) window.clearTimeout(flashRef.current);
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 0.1) {
          const rScore = Math.round((stepIdx / current.order.length) * 65);
          const next = [...scores, { label: `🍽️ ${current.title}`, score: rScore }];
          setScores(next);
          if (roundIdx + 1 >= rounds.length) {
            onDone(next.reduce((a, b) => a + b.score, 0) / next.length, next);
          } else {
            setRoundIdx((i) => i + 1);
            setStepIdx(0);
            setMistakes(0);
            setTimeLeft(timePerRound);
          }
          return timePerRound;
        }
        return Number((t - 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIdx, stepIdx]);

  const handleTap = (item: PlateItem) => {
    const expected = current.order[stepIdx];
    if (item.id === expected.id) {
      soundFX.tap();
      const nextStep = stepIdx + 1;
      setStepIdx(nextStep);
      if (nextStep >= current.order.length) {
        const rScore = Math.max(40, 100 - mistakes * 16);
        const next = [...scores, { label: `🍽️ ${current.title}`, score: rScore }];
        setScores(next);
        if (roundIdx + 1 >= rounds.length) {
          onDone(next.reduce((a, b) => a + b.score, 0) / next.length, next);
        } else {
          soundFX.coin();
          setRoundIdx((i) => i + 1);
          setStepIdx(0);
          setMistakes(0);
          setTimeLeft(timePerRound);
        }
      }
    } else {
      soundFX.errorBuzz();
      setMistakes((m) => m + 1);
      setWrongId(item.id);
      if (flashRef.current !== null) window.clearTimeout(flashRef.current);
      flashRef.current = window.setTimeout(() => setWrongId(null), 280);
    }
  };

  return (
    <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#F4DFCC] border border-[#B5573A]/25 text-xs font-bold">
          <span>
            Ronde {roundIdx + 1}/3 · {current.title}
          </span>
          <span className="tabular-nums text-[#B5573A] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {timeLeft.toFixed(1)}d
          </span>
        </div>

        {/* SVG Plate showing placed items */}
        <div className="flex items-center justify-center p-2 rounded-2xl bg-[#FFF9F2] border border-[#B5573A]/25">
          <svg viewBox="0 0 180 120" className="w-44 h-28">
            <ellipse cx="90" cy="62" rx="80" ry="48" fill="#EFE8DD" stroke="#8A644B" strokeWidth="3" />
            <ellipse cx="90" cy="62" rx="60" ry="34" fill="#FFFDF8" stroke="#C9B6A2" strokeWidth="2" />
            {current.order.slice(0, stepIdx).map((it, idx) => {
              const angle = (idx / Math.max(1, current.order.length)) * Math.PI * 2 - Math.PI / 2;
              const cx = 90 + Math.cos(angle) * 30;
              const cy = 62 + Math.sin(angle) * 18;
              return (
                <g key={it.id}>
                  <circle cx={cx} cy={cy} r="14" fill={it.color} stroke="#5A2A1B" strokeWidth="1.5" />
                  <text x={cx} y={cy + 5} textAnchor="middle" fontSize="13">
                    {it.emoji}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap gap-1 justify-center">
          {current.order.map((it, idx) => (
            <span
              key={it.id}
              className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                idx < stepIdx
                  ? 'bg-[#DCEBD4] border-[#5E8A55] text-[#284722] line-through'
                  : idx === stepIdx
                    ? 'bg-[#FFE5B8] border-[#B5573A] text-[#5A2A1B] ring-1 ring-[#B5573A]'
                    : 'bg-[#FFF9F2] border-[#B5573A]/20 text-[#7D4B3A]'
              }`}
            >
              {idx + 1}. {it.emoji} {it.label}
            </span>
          ))}
        </div>
      </div>

      <div className="sak-mg-split-right flex flex-col justify-center">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {current.options.map((it) => {
            const placed = current.order.slice(0, stepIdx).some((o) => o.id === it.id);
            const isWrong = wrongId === it.id;
            return (
              <button
                key={it.id}
                type="button"
                disabled={placed}
                onClick={() => handleTap(it)}
                className={`p-2 rounded-xl border-2 text-center transition-all ${
                  placed
                    ? 'opacity-40 border-[#C4B7A6] bg-[#EAE2D6]'
                    : isWrong
                      ? 'bg-[#F9CEC8] border-[#C23B2B] scale-[0.96]'
                      : 'bg-[#FFF9F2] border-[#B5573A]/35 hover:bg-[#F7E9DA] active:scale-[0.96]'
                }`}
              >
                <div className="text-lg">{it.emoji}</div>
                <div className="text-[10.5px] font-bold">{it.label}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* =========================== 3. PREP & POTONG BAHAN =========================== */
const CHOP_ITEMS = [
  { name: 'Wortel', emoji: '🥕', color: '#E88A44' },
  { name: 'Bawang Merah', emoji: '🧅', color: '#B46A8E' },
  { name: 'Daun Bawang', emoji: '🌿', color: '#5E9A54' },
  { name: 'Cabai Merah', emoji: '🌶️', color: '#D24B3B' },
];

function PotongBahanView({
  tier,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const totalRounds = 3;
  const cutsPerRound = tier === 1 ? 3 : tier === 2 ? 4 : tier === 3 ? 5 : 6;
  const zoneWidth = tier === 1 ? 30 : tier === 2 ? 23 : tier === 3 ? 18 : 14;
  const speed = 72 + tier * 26;

  const [roundIdx, setRoundIdx] = useState(0);
  const [cutIdx, setCutIdx] = useState(0);
  const [pos, setPos] = useState(10);
  const [hits, setHits] = useState<number[]>([]);
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);
  const [feedback, setFeedback] = useState<string>('Tap saat garis pas di zona hijau!');
  const posRef = useRef(10);
  const dirRef = useRef(1);

  const item = CHOP_ITEMS[roundIdx % CHOP_ITEMS.length];
  const zoneStart = 50 - zoneWidth / 2;
  const zoneEnd = 50 + zoneWidth / 2;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;
      let next = posRef.current + dirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      posRef.current = next;
      setPos(next);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [speed, roundIdx]);

  const handleChop = () => {
    const dist = Math.abs(posRef.current - 50);
    const inTarget = posRef.current >= zoneStart && posRef.current <= zoneEnd;
    const cutScore = inTarget
      ? dist <= zoneWidth * 0.22
        ? 100
        : 88
      : Math.max(25, Math.round(80 - dist * 1.4));
    if (inTarget) {
      soundFX.tap();
      setFeedback(cutScore === 100 ? 'Pas Tengah! Presisi!' : 'Bagus! Rapi!');
    } else {
      soundFX.errorBuzz();
      setFeedback('Agak meleset—tunggu garis masuk hijau.');
    }

    const nextHits = [...hits, cutScore];
    const nextCut = cutIdx + 1;
    if (nextCut >= cutsPerRound) {
      const rAvg = Math.round(nextHits.reduce((a, b) => a + b, 0) / nextHits.length);
      const nextScores = [...scores, { label: `${item.emoji} ${item.name}`, score: rAvg }];
      if (roundIdx + 1 >= totalRounds) {
        onDone(nextScores.reduce((a, b) => a + b.score, 0) / nextScores.length, nextScores);
      } else {
        soundFX.coin();
        setScores(nextScores);
        setHits([]);
        setCutIdx(0);
        setRoundIdx((i) => i + 1);
      }
    } else {
      setHits(nextHits);
      setCutIdx(nextCut);
    }
  };

  return (
    <div className="sak-mg-split-body p-3 space-y-3 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="p-3 rounded-2xl bg-[#FFF9F2] border border-[#B5573A]/25 text-center space-y-1">
          <p className="text-[11px] font-bold text-[#7D4B3A]">
            Ronde {roundIdx + 1}/{totalRounds} · Potongan {cutIdx + 1}/{cutsPerRound}
          </p>
          <div className="text-4xl">{item.emoji}</div>
          <p className="font-display font-bold text-sm">{item.name}</p>
          <p className="text-[11px] text-[#7D4B3A]">{feedback}</p>
        </div>
      </div>

      <div className="sak-mg-split-right flex flex-col justify-center space-y-3">
        <div className="p-3 rounded-2xl bg-[#D9B896] border-2 border-[#6B4628] space-y-2">
          <div className="relative h-10 rounded-xl overflow-hidden border-2 border-[#4A2E1B] bg-[#F2DEC4]">
            <div
              className="absolute inset-y-0 opacity-30"
              style={{ left: '12%', right: '12%', backgroundColor: item.color }}
            />
            <div
              className="absolute inset-y-0 bg-[#5BA165]/70 border-x-2 border-[#2D6E39]"
              style={{ left: `${zoneStart}%`, width: `${zoneWidth}%` }}
            />
            <div
              className="absolute inset-y-0 w-1.5 -ml-[3px] bg-[#2D140C] shadow"
              style={{ left: `${pos}%` }}
            />
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleChop();
            }}
            className="w-full py-3 rounded-xl bg-[#B5573A] hover:bg-[#9D482E] active:scale-[0.97] text-white font-display font-bold text-sm border-2 border-[#4A2E1B] touch-none"
          >
            <Scissors className="w-4 h-4 inline mr-1.5" />
            POTONG SEKARANG!
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================== 4. RACIK BUMBU & RASIO RASA =========================== */
interface SpiceMix {
  garam: number;
  gula: number;
  asam: number;
  cabai: number;
}

const SPICE_BRIEFS: { name: string; desc: string; target: SpiceMix }[] = [
  { name: 'Gurih Pedas', desc: 'Tegas asin-gurih & pedas hangat.', target: { garam: 70, gula: 25, asam: 20, cabai: 80 } },
  { name: 'Asam Segar', desc: 'Segar asam jeruk dengan sentuhan manis tipis.', target: { garam: 45, gula: 35, asam: 85, cabai: 30 } },
  { name: 'Manis Legit', desc: 'Karamel manis gurih, sedikit pedas lembut.', target: { garam: 35, gula: 85, asam: 25, cabai: 25 } },
];

function RacikBumbuView({
  tier,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const activeKeys: (keyof SpiceMix)[] =
    tier <= 1 ? ['garam', 'gula', 'cabai'] : ['garam', 'gula', 'asam', 'cabai'];
  const maxDist = tier === 1 ? 190 : tier === 2 ? 155 : tier === 3 ? 130 : 110;

  const [roundIdx, setRoundIdx] = useState(0);
  const [mix, setMix] = useState<SpiceMix>({ garam: 50, gula: 50, asam: 50, cabai: 50 });
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);

  const brief = SPICE_BRIEFS[roundIdx];
  const dist = Math.sqrt(
    activeKeys.reduce((acc, k) => acc + (mix[k] - brief.target[k]) ** 2, 0)
  );
  const liveAcc = Math.max(0, Math.min(100, Math.round((1 - dist / maxDist) * 100)));

  const labels: Record<keyof SpiceMix, { text: string; accent: string }> = {
    garam: { text: 'Garam / Gurih', accent: 'accent-[#7E746B]' },
    gula: { text: 'Gula / Manis', accent: 'accent-[#D49731]' },
    asam: { text: 'Asam / Jeruk', accent: 'accent-[#6E9B47]' },
    cabai: { text: 'Cabai / Pedas', accent: 'accent-[#C94333]' },
  };

  const lockRound = () => {
    const nextScores = [...scores, { label: `🥣 ${brief.name}`, score: liveAcc }];
    if (roundIdx + 1 >= SPICE_BRIEFS.length) {
      onDone(nextScores.reduce((a, b) => a + b.score, 0) / nextScores.length, nextScores);
    } else {
      soundFX.coin();
      setScores(nextScores);
      setMix({ garam: 50, gula: 50, asam: 50, cabai: 50 });
      setRoundIdx((i) => i + 1);
    }
  };

  return (
    <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="p-3 rounded-2xl bg-[#F4DFCC] border border-[#B5573A]/30 space-y-1">
          <p className="text-[10.5px] font-bold text-[#8A3F27]">
            Brief Rasa {roundIdx + 1}/3
          </p>
          <p className="font-display font-bold text-base">{brief.name}</p>
          <p className="text-[11px] text-[#5A2A1B]">{brief.desc}</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#FFF9F2] border border-[#B5573A]/25 flex justify-between items-center text-xs font-bold">
          <span>Kesesuaian Rasa</span>
          <span className={`tabular-nums ${liveAcc >= 80 ? 'text-[#2E7D3E]' : 'text-[#B5573A]'}`}>
            {liveAcc}%
          </span>
        </div>
        <p className="text-[10.5px] text-[#7D4B3A] px-1">
          Petunjuk: {activeKeys.map((k) => `${labels[k].text.split(' ')[0]} ~${Math.round(brief.target[k] / 10) * 10}%`).join(' · ')}
        </p>
      </div>

      <div className="sak-mg-split-right flex flex-col justify-center space-y-2.5">
        <div className="p-3 rounded-2xl bg-[#FFF9F2] border-2 border-[#B5573A]/30 space-y-2.5">
          {activeKeys.map((k) => (
            <div key={k} className="space-y-0.5">
              <div className="flex justify-between text-[11px] font-bold">
                <span>{labels[k].text}</span>
                <span className="tabular-nums">{mix[k]}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={mix[k]}
                onChange={(e) => setMix((p) => ({ ...p, [k]: Number(e.target.value) }))}
                className={`w-full h-2.5 cursor-pointer ${labels[k].accent}`}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={lockRound}
          className="w-full py-2.5 rounded-xl bg-[#B5573A] hover:bg-[#9D482E] text-white font-display font-bold text-sm border-2 border-[#5A2A1B]"
        >
          Cicipi &amp; Kunci ({roundIdx + 1}/3)
        </button>
      </div>
    </div>
  );
}
