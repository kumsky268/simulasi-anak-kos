import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Clock,
  Eye,
  GraduationCap,
  Grid3X3,
  Palette,
  PenTool,
  Sparkles,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import {
  getSemesterDifficulty,
  getWorkDifficulty,
  SENI_VARIANT_LABELS,
  type DifficultyMeta,
  type DifficultyTier,
  type SeniVariant,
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

export interface SeniMiniGameProps {
  mode: 'kuliah' | 'kerja';
  variant?: SeniVariant;
  state: GameState;
  job?: JobConfig;
  forcedTier?: DifficultyTier;
  customTitle?: string;
  customSubtitle?: string;
  customBasePay?: number;
  onFinish: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}

const GUNAWAN_EVAL_A: Record<SeniVariant, string> = {
  racik_pigmen:
    'Transisi warnanya hidup dan terasa hangat. Bapak sampai nggak ada catatan revisi hari ini.',
  jiplak_sketsa:
    'Tarikannya mantap dan luwes! Proporsi sketsamu terasa percaya diri sekali.',
  komposisi_grid:
    'Keseimbangan ruangnya enak dipandang. Mata langsung tertuju ke fokus utama.',
  harmoni_warna:
    'Kepekaan matamu luar biasa tajam! Perbedaan nada tipis pun langsung tertangkap.',
};

const GUNAWAN_EVAL_LOW: Record<SeniVariant, string> = {
  racik_pigmen:
    'Idenya sudah kelihatan, cuma takaran pigmennya masih agak berani meleset. Yuk latih lagi.',
  jiplak_sketsa:
    'Tanganmu masih agak tegang tadi. Tarik napas pelan, lalu ikuti titik panduan dengan tenang.',
  komposisi_grid:
    'Titik fokusnya masih agak berebut perhatian. Coba beri ruang bernapas untuk subjek utama.',
  harmoni_warna:
    'Beda nada tipis memang butuh pembiasaan. Pelan-pelan mata akan makin peka melihat kontras.',
};

export function SeniMiniGame({
  mode,
  variant = 'racik_pigmen',
  state,
  job,
  forcedTier,
  customTitle,
  customSubtitle,
  customBasePay,
  onFinish,
  onCancel,
}: SeniMiniGameProps) {
  const majorDef = getMajorDef(state.majorId);
  const acad = getAcademicProgress(state.classesAttended);
  const diff: DifficultyMeta = useMemo(() => {
    if (forcedTier) {
      const label = forcedTier === 4 ? 'Ahli' : 'Lanjut';
      return {
        tier: forcedTier,
        label,
        badgeText: `Shift Kerja · ${label}`,
        rewardBonusPct: forcedTier === 4 ? 30 : 20,
        gradeAThreshold: forcedTier === 4 ? 90 : 86,
        gradeBThreshold: forcedTier === 4 ? 70 : 66,
      };
    }
    return mode === 'kuliah'
      ? getSemesterDifficulty(acad.currentSemester, TOTAL_SEMESTERS)
      : getWorkDifficulty(job);
  }, [mode, acad.currentSemester, job, forcedTier]);

  const gunawanAffinity = Math.max(
    state.mentorAffinity?.gunawan || 0,
    state.affinity?.gunawan || 0
  );
  const gunawanAkrab = gunawanAffinity >= 70;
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

    const basePay = customBasePay ?? (job?.pay || 95000);
    const gradeMult = g.letter === 'A' ? 0.35 : g.letter === 'B' ? 0.15 : 0;
    const tierBonusPct = diff.rewardBonusPct / 100;
    const mentorBonus = mode === 'kerja' && gunawanAkrab ? 12000 : 0;
    const bonusPay =
      Math.round((basePay * (gradeMult + tierBonusPct)) / 1000) * 1000 + mentorBonus;
    const totalPay = basePay + bonusPay;

    const quote = g.letter === 'A' ? GUNAWAN_EVAL_A[variant] : GUNAWAN_EVAL_LOW[variant];

    return (
      <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#EEF1E4] text-[#3E3426] select-none">
        <div className="sak-mg-header flex items-center justify-between gap-2 px-4 py-2.5 bg-[#5E7350] text-[#F7F6EE] border-b-2 border-[#3E4E34]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              {mode === 'kuliah' ? (
                <GraduationCap className="w-4 h-4 text-[#DCE8C8]" />
              ) : (
                <Palette className="w-4 h-4 text-[#DCE8C8]" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm truncate">
                {customTitle || SENI_VARIANT_LABELS[variant]}
              </h2>
              <p className="text-[11px] text-[#E4ECD7] truncate">
                {customSubtitle ||
                  (mode === 'kuliah'
                    ? `${majorDef.name} · ${diff.badgeText}`
                    : `${job?.name || 'Komisi Desain'} · ${diff.badgeText}`)}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#F7F6EE] text-[#5E7350] font-display font-bold text-xs shrink-0">
            Grade {g.letter}
          </span>
        </div>

        <div className="sak-mg-result-split p-3.5 space-y-3 overflow-y-auto cozy-scroll">
          <div className="sak-mg-result-col space-y-2.5">
            <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#E1E7D2] border border-[#7C8F66]/40">
              <img
                src={`/assets/characters/portraits/gunawan_${g.letter === 'A' ? 'happy' : 'tired'}.png`}
                alt="Pak Gunawan"
                className="w-14 h-14 rounded-xl object-cover border-2 border-[#5E7350] shrink-0 bg-[#F7F6EE]"
              />
              <div className="min-w-0 flex-1 bg-[#FAF9F3] rounded-xl p-2 border border-[#7C8F66]/25">
                <p className="text-[10px] font-bold text-[#52633F]">
                  Pak Gunawan · Pembimbing Studio
                </p>
                <p className="text-[11.5px] leading-snug text-[#3E3426] mt-0.5">
                  &ldquo;{quote}&rdquo;
                </p>
              </div>
            </div>
            {gradPred && (
              <div className="p-2 rounded-xl bg-[#F4EAD2] border border-[#9E7C44] text-center text-xs font-bold text-[#3E3426]">
                <Award className="w-4 h-4 inline mr-1 text-[#7C5A28]" />
                Wisuda {majorDef.shortLabel} · {gradPred.title}!
              </div>
            )}
          </div>

          <div className="sak-mg-result-col space-y-2.5">
            <div className="p-3 rounded-xl bg-[#FAF9F3] border border-[#7C8F66]/30 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Rata-rata Skor</span>
                <span className="font-bold tabular-nums">{finalScore}% (Grade {g.letter})</span>
              </div>
              {roundDetails.map((d, i) => (
                <div key={i} className="flex justify-between text-[11px] text-[#5C6650]">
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
              <div className="pt-1.5 border-t border-dashed border-[#7C8F66]/35 flex justify-between font-bold text-sm">
                <span>{mode === 'kuliah' ? 'Nilai Akhir' : 'Total Bayaran'}</span>
                <span className="text-[#52633F] tabular-nums">
                  {mode === 'kuliah' ? `${finalGrade.toFixed(2)} / 4.00` : formatRupiah(totalPay)}
                </span>
              </div>
              {diff.rewardBonusPct > 0 && (
                <p className="text-[10.5px] font-semibold text-[#3E7A50]">
                  Bonus Tingkat {diff.label}: +{diff.rewardBonusPct}%
                  {mentorBonus > 0 ? ` · Pak Gunawan +${formatRupiah(mentorBonus)}` : ''}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (mode === 'kuliah') {
                  onFinish({
                    grade: g.letter,
                    scoreLabel: `${SENI_VARIANT_LABELS[variant]} ${finalScore}% (Nilai ${finalGrade.toFixed(2)})`,
                    classBaseGrade: g.numeric,
                    classFinalGrade: finalGrade,
                    classLateMinutes: lateMinutes,
                    classLatePenalty: latePenalty,
                    classRendiBonus: 0,
                    classPerfectWin: finalScore >= 94,
                    customMoodBonus: gunawanAkrab ? 8 : 0,
                  });
                } else {
                  onFinish({
                    grade: g.letter,
                    scoreLabel: `${SENI_VARIANT_LABELS[variant]} ${finalScore}%`,
                    customTotalPay: totalPay,
                    customBonusPay: bonusPay,
                    customMoodBonus: g.letter === 'A' ? 8 : g.letter === 'B' ? 3 : 0,
                  });
                }
              }}
              className="sak-mg-cta-btn w-full py-2.5 rounded-xl bg-[#5E7350] hover:bg-[#4D6041] text-white font-display font-bold text-sm border-2 border-[#3E3426] flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {mode === 'kuliah'
                ? 'Catat Nilai & Keluar (13:00)'
                : `Terima Bayaran ${formatRupiah(totalPay)}`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const VariantIcon =
    variant === 'racik_pigmen'
      ? Palette
      : variant === 'jiplak_sketsa'
        ? PenTool
        : variant === 'komposisi_grid'
          ? Grid3X3
          : Eye;

  return (
    <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#EEF1E4] text-[#3E3426] select-none">
      <div className="sak-mg-header flex items-center justify-between gap-2 px-3 py-2 bg-[#5E7350] text-[#F7F6EE] border-b-2 border-[#3E4E34] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <VariantIcon className="w-4 h-4 text-[#DCE8C8] shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-xs sm:text-sm truncate">
              {SENI_VARIANT_LABELS[variant]}
            </h2>
            <p className="text-[10px] text-[#E4ECD7] truncate">{diff.badgeText}</p>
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

      {variant === 'racik_pigmen' && (
        <RacikPigmenView tier={diff.tier} gunawanAkrab={gunawanAkrab} onDone={handleComplete} />
      )}
      {variant === 'jiplak_sketsa' && (
        <JiplakSketsaView tier={diff.tier} onDone={handleComplete} />
      )}
      {variant === 'komposisi_grid' && (
        <KomposisiGridView tier={diff.tier} onDone={handleComplete} />
      )}
      {variant === 'harmoni_warna' && (
        <HarmoniWarnaView tier={diff.tier} onDone={handleComplete} />
      )}
    </div>
  );
}

/* =========================== 1. LAB RACIK PIGMEN =========================== */
interface Pigments {
  r: number;
  y: number;
  b: number;
  w: number;
}

const TARGETS_EASY = [
  { name: 'Oranye Senja', target: { r: 80, y: 75, b: 0, w: 10 } },
  { name: 'Hijau Daun', target: { r: 0, y: 70, b: 65, w: 15 } },
  { name: 'Ungu Cerah', target: { r: 70, y: 0, b: 75, w: 15 } },
];
const TARGETS_HARD = [
  { name: 'Terakota Muted', target: { r: 78, y: 42, b: 18, w: 26 } },
  { name: 'Teal Editorial', target: { r: 10, y: 52, b: 76, w: 28 } },
  { name: 'Mawar Pastel', target: { r: 72, y: 24, b: 28, w: 66 } },
];

function mixPigmentsToRgb(p: Pigments): [number, number, number] {
  const total = p.r + p.y + p.b;
  if (total < 1) return [242, 238, 232];
  const nr = p.r / total;
  const ny = p.y / total;
  const nb = p.b / total;
  let r = nr * 218 + ny * 244 + nb * 48;
  let g = nr * 58 + ny * 204 + nb * 112;
  let b = nr * 52 + ny * 46 + nb * 208;
  const greenBoost = Math.min(ny, nb) * 1.1;
  g = Math.min(255, g + greenBoost * 36);
  r = Math.max(0, r - greenBoost * 18);
  const wRatio = Math.max(0, Math.min(0.85, (p.w / 100) * 0.78));
  r = r * (1 - wRatio) + 250 * wRatio;
  g = g * (1 - wRatio) + 247 * wRatio;
  b = b * (1 - wRatio) + 240 * wRatio;
  return [Math.round(r), Math.round(g), Math.round(b)];
}

function RacikPigmenView({
  tier,
  gunawanAkrab,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  gunawanAkrab: boolean;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const targets = tier <= 1 ? TARGETS_EASY : TARGETS_HARD;
  const maxDist = tier === 1 ? 220 : tier === 2 ? 190 : tier === 3 ? 160 : 140;

  const [roundIdx, setRoundIdx] = useState(0);
  const [mix, setMix] = useState<Pigments>({ r: 50, y: 50, b: 50, w: 30 });
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);

  const cur = targets[roundIdx];
  const [r1, g1, b1] = mixPigmentsToRgb(mix);
  const [r2, g2, b2] = mixPigmentsToRgb(cur.target);
  const dist = Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
  const acc = Math.max(0, Math.min(100, Math.round((1 - dist / maxDist) * 100)));

  const sliders: { key: keyof Pigments; label: string; color: string }[] = [
    { key: 'r', label: 'Merah', color: 'accent-[#C9443A]' },
    { key: 'y', label: 'Kuning', color: 'accent-[#D8A827]' },
    { key: 'b', label: 'Biru', color: 'accent-[#356FB5]' },
    { key: 'w', label: 'Putih', color: 'accent-[#8E8A7E]' },
  ];

  const lock = () => {
    const next = [...scores, { label: `🎨 ${cur.name}`, score: acc }];
    if (roundIdx + 1 >= targets.length) {
      onDone(next.reduce((a, b) => a + b.score, 0) / next.length, next);
    } else {
      soundFX.coin();
      setScores(next);
      setMix({ r: 40, y: 40, b: 40, w: 35 });
      setRoundIdx((i) => i + 1);
    }
  };

  return (
    <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="flex items-center gap-2 p-2 rounded-xl bg-[#E1E7D2] border border-[#7C8F66]/35">
          <img
            src="/assets/characters/portraits/gunawan_neutral.png"
            alt="Pak Gunawan"
            className="w-10 h-10 rounded-lg object-cover border border-[#5E7350] shrink-0"
          />
          <p className="text-[11px] leading-snug">
            {gunawanAkrab
              ? `Tips: Merah sekitar ${Math.round(cur.target.r / 10) * 10}% untuk "${cur.name}".`
              : `Palet ${roundIdx + 1}/3: ${cur.name}.`}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-2 rounded-xl bg-[#FAF9F3] border-2 border-[#7C8F66]/35 text-center space-y-1">
            <div className="h-16 rounded-lg border border-[#3E3426]/60" style={{ backgroundColor: `rgb(${r2},${g2},${b2})` }} />
            <p className="text-[10.5px] font-bold">Warna Target</p>
          </div>
          <div className="p-2 rounded-xl bg-[#FAF9F3] border-2 border-[#7C8F66]/35 text-center space-y-1">
            <div className="h-16 rounded-lg border border-[#3E3426]/60" style={{ backgroundColor: `rgb(${r1},${g1},${b1})` }} />
            <p className="text-[10.5px] font-bold">Kanvas Campuran</p>
          </div>
        </div>
        <div className="flex justify-between px-3 py-1.5 rounded-xl bg-[#FAF9F3] border border-[#7C8F66]/30 text-xs font-bold">
          <span>Akurasi</span>
          <span className="tabular-nums">{acc}%</span>
        </div>
      </div>

      <div className="sak-mg-split-right flex flex-col justify-center space-y-2.5">
        <div className="p-3 rounded-2xl bg-[#FAF9F3] border-2 border-[#7C8F66]/35 space-y-2">
          {sliders.map(({ key, label, color }) => (
            <div key={key} className="space-y-0.5">
              <div className="flex justify-between text-[11px] font-bold">
                <span>{label}</span>
                <span className="tabular-nums">{mix[key]}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={mix[key]}
                onChange={(e) => setMix((p) => ({ ...p, [key]: Number(e.target.value) }))}
                className={`w-full h-2.5 cursor-pointer ${color}`}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={lock}
          className="w-full py-2.5 rounded-xl bg-[#5E7350] hover:bg-[#4D6041] text-white font-display font-bold text-sm border-2 border-[#3E3426]"
        >
          Pulaskan ({roundIdx + 1}/3)
        </button>
      </div>
    </div>
  );
}

/* =========================== 2. JIPLAK SKETSA KANVAS =========================== */
interface TraceShape {
  name: string;
  pts: [number, number][]; // normalized in 240x160 SVG space
}

const TRACE_SHAPES_BY_TIER: Record<1 | 2 | 3 | 4, TraceShape[]> = {
  1: [
    { name: 'Segitiga Dasar', pts: [[120, 26], [190, 130], [50, 130], [120, 26]] },
    { name: 'Bingkai Kotak', pts: [[60, 32], [180, 32], [180, 128], [60, 128]] },
  ],
  2: [
    { name: 'Daun Tropis', pts: [[50, 124], [86, 60], [156, 36], [194, 48], [158, 108], [94, 128]] },
    { name: 'Cangkir Kopi', pts: [[68, 42], [164, 42], [156, 124], [76, 124], [68, 42]] },
  ],
  3: [
    { name: 'Atap Rumah Kos', pts: [[40, 88], [120, 26], [200, 88], [180, 88], [180, 134], [60, 134], [60, 88]] },
    { name: 'Vas Bunga', pts: [[92, 30], [148, 30], [134, 62], [166, 98], [142, 134], [98, 134], [74, 98]] },
  ],
  4: [
    { name: 'Bintang Ornamen', pts: [[120, 20], [144, 66], [196, 72], [156, 104], [168, 146], [120, 122], [72, 146], [84, 104]] },
    { name: 'Siluet Vas Detail', pts: [[96, 26], [144, 26], [132, 54], [174, 88], [158, 136], [82, 136], [66, 88], [108, 54]] },
  ],
};

function JiplakSketsaView({
  tier,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const shapes = TRACE_SHAPES_BY_TIER[tier];
  const hitRadius = tier === 1 ? 26 : tier === 2 ? 22 : tier === 3 ? 19 : 16;

  const [roundIdx, setRoundIdx] = useState(0);
  const [hitIdx, setHitIdx] = useState(0);
  const [strokePts, setStrokePts] = useState<[number, number][]>([]);
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);
  const drawingRef = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const shape = shapes[roundIdx];

  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>): [number, number] | null => {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return [((e.clientX - rect.left) / rect.width) * 240, ((e.clientY - rect.top) / rect.height) * 160];
  };

  const checkHit = (x: number, y: number) => {
    const target = shape.pts[hitIdx];
    if (!target) return;
    if (Math.hypot(x - target[0], y - target[1]) <= hitRadius) {
      soundFX.tap();
      setHitIdx((i) => i + 1);
    }
  };

  const finishRound = () => {
    const pct = Math.round((Math.min(hitIdx, shape.pts.length) / shape.pts.length) * 100);
    const next = [...scores, { label: `✏️ ${shape.name}`, score: pct }];
    if (roundIdx + 1 >= shapes.length) {
      onDone(next.reduce((a, b) => a + b.score, 0) / next.length, next);
    } else {
      soundFX.coin();
      setScores(next);
      setHitIdx(0);
      setStrokePts([]);
      setRoundIdx((i) => i + 1);
    }
  };

  return (
    <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="p-2.5 rounded-xl bg-[#E1E7D2] border border-[#7C8F66]/35 space-y-1">
          <p className="text-[11px] font-bold">
            Sketsa {roundIdx + 1}/{shapes.length}: {shape.name}
          </p>
          <p className="text-[11px] text-[#3E3426]">
            Telusuri titik bernomor 1 → {shape.pts.length} secara berurutan di kanvas!
          </p>
        </div>
        <p className="text-xs font-bold px-2">
          Checkpoint: <span className="tabular-nums text-[#52633F]">{Math.min(hitIdx, shape.pts.length)}/{shape.pts.length}</span>
        </p>
        <button
          type="button"
          onClick={finishRound}
          className="w-full py-2.5 rounded-xl bg-[#5E7350] hover:bg-[#4D6041] text-white font-display font-bold text-sm border-2 border-[#3E3426]"
        >
          {roundIdx + 1 >= shapes.length ? 'Selesai & Nilai' : 'Lanjut Sketsa Berikutnya'}
        </button>
      </div>

      <div className="sak-mg-split-right flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox="0 0 240 160"
          className="w-full max-w-[300px] aspect-[3/2] bg-[#FAF9F3] border-2 border-[#5E7350] rounded-2xl shadow-inner touch-none cursor-crosshair"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            e.preventDefault();
            drawingRef.current = true;
            const pt = getSvgCoords(e);
            if (pt) {
              setStrokePts([pt]);
              checkHit(pt[0], pt[1]);
            }
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            e.preventDefault();
            const pt = getSvgCoords(e);
            if (pt) {
              setStrokePts((prev) => [...prev.slice(-120), pt]);
              checkHit(pt[0], pt[1]);
            }
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
          }}
          onPointerLeave={() => {
            drawingRef.current = false;
          }}
        >
          <polyline
            fill="none"
            stroke="#B6BFA8"
            strokeWidth="2.5"
            strokeDasharray="5 5"
            points={shape.pts.map((p) => p.join(',')).join(' ')}
          />
          {strokePts.length > 1 && (
            <polyline
              fill="none"
              stroke="#3E5C34"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={strokePts.map((p) => p.join(',')).join(' ')}
            />
          )}
          {shape.pts.map(([px, py], idx) => {
            const done = idx < hitIdx;
            const active = idx === hitIdx;
            return (
              <g key={idx}>
                <circle
                  cx={px}
                  cy={py}
                  r={active ? 11 : 8}
                  fill={done ? '#5E7350' : active ? '#E8A842' : '#E8E4D8'}
                  stroke="#3E3426"
                  strokeWidth="1.5"
                />
                <text
                  x={px}
                  y={py + 3.5}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="bold"
                  fill={done ? '#FFFFFF' : '#3E3426'}
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* =========================== 3. KOMPOSISI & GRID 3×3 =========================== */
interface CompItem {
  id: string;
  label: string;
  emoji: string;
  validCells: number[]; // 0..8
}

const COMP_BRIEFS: { title: string; desc: string; items: CompItem[] }[] = [
  {
    title: 'Poster Kafe Senja',
    desc: 'Subjek di tengah/kiri-atas, Judul di atas, Cahaya di kanan-atas, Aksen di bawah.',
    items: [
      { id: 'subjek', label: 'Subjek Utama', emoji: '☕', validCells: [3, 4, 5] },
      { id: 'judul', label: 'Judul', emoji: '📝', validCells: [0, 1, 2] },
      { id: 'cahaya', label: 'Cahaya', emoji: '✨', validCells: [2, 5] },
      { id: 'aksen', label: 'Aksen Visual', emoji: '🌿', validCells: [6, 7, 8] },
    ],
  },
  {
    title: 'Sampul Majalah',
    desc: 'Judul di baris atas, Subjek di tengah, Aksen di kiri-bawah, Cahaya di kanan-atas.',
    items: [
      { id: 'judul', label: 'Judul', emoji: '📰', validCells: [0, 1] },
      { id: 'subjek', label: 'Subjek Utama', emoji: '🎨', validCells: [4, 7] },
      { id: 'aksen', label: 'Aksen Visual', emoji: '🌸', validCells: [6, 3] },
      { id: 'cahaya', label: 'Cahaya', emoji: '💡', validCells: [2] },
    ],
  },
];

function KomposisiGridView({
  tier,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const itemCount = tier === 1 ? 2 : tier === 2 ? 3 : 4;
  const timeLimit = tier === 1 ? 25 : tier === 2 ? 22 : tier === 3 ? 19 : 16;

  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string>(COMP_BRIEFS[0].items[0].id);
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);

  const brief = COMP_BRIEFS[roundIdx];
  const activeItems = brief.items.slice(0, itemCount);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          submitRound(placed);
          return timeLimit;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIdx, placed]);

  const submitRound = (curPlaced: Record<string, number>) => {
    let correct = 0;
    for (const it of activeItems) {
      if (curPlaced[it.id] !== undefined && it.validCells.includes(curPlaced[it.id])) {
        correct += 1;
      }
    }
    const rScore = Math.round((correct / activeItems.length) * 100);
    const next = [...scores, { label: `📐 ${brief.title}`, score: rScore }];
    if (roundIdx + 1 >= COMP_BRIEFS.length) {
      onDone(next.reduce((a, b) => a + b.score, 0) / next.length, next);
    } else {
      soundFX.coin();
      setScores(next);
      setPlaced({});
      setSelectedItemId(COMP_BRIEFS[roundIdx + 1].items[0].id);
      setTimeLeft(timeLimit);
      setRoundIdx((i) => i + 1);
    }
  };

  return (
    <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="p-2.5 rounded-xl bg-[#E1E7D2] border border-[#7C8F66]/35 space-y-1">
          <div className="flex justify-between text-[11px] font-bold">
            <span>{brief.title}</span>
            <span className="tabular-nums text-[#52633F] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {timeLeft}d
            </span>
          </div>
          <p className="text-[11px]">{brief.desc}</p>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {activeItems.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setSelectedItemId(it.id)}
              className={`p-1.5 rounded-lg border-2 text-[10.5px] font-bold ${
                selectedItemId === it.id
                  ? 'bg-[#5E7350] text-white border-[#3E3426]'
                  : 'bg-[#FAF9F3] border-[#7C8F66]/35 text-[#3E3426]'
              }`}
            >
              {it.emoji} {it.label}
              {placed[it.id] !== undefined ? ' ✓' : ''}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => submitRound(placed)}
          className="w-full py-2 rounded-xl bg-[#5E7350] hover:bg-[#4D6041] text-white font-display font-bold text-xs border-2 border-[#3E3426]"
        >
          Kunci Komposisi ({roundIdx + 1}/{COMP_BRIEFS.length})
        </button>
      </div>

      <div className="sak-mg-split-right flex items-center justify-center">
        <div className="grid grid-cols-3 gap-1.5 w-full max-w-[240px] aspect-square p-2 rounded-2xl bg-[#FAF9F3] border-2 border-[#5E7350]">
          {Array.from({ length: 9 }).map((_, cellIdx) => {
            const occupant = activeItems.find((it) => placed[it.id] === cellIdx);
            return (
              <button
                key={cellIdx}
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setPlaced((p) => {
                    const copy = { ...p };
                    // clear existing occupant in this cell
                    for (const k of Object.keys(copy)) {
                      if (copy[k] === cellIdx) delete copy[k];
                    }
                    copy[selectedItemId] = cellIdx;
                    return copy;
                  });
                }}
                className="rounded-xl border-2 border-dashed border-[#7C8F66]/45 bg-[#F2F4EC] hover:bg-[#E4EAD8] flex flex-col items-center justify-center text-[10px] font-bold"
              >
                {occupant ? (
                  <>
                    <span className="text-lg">{occupant.emoji}</span>
                    <span className="truncate max-w-full px-1">{occupant.label.split(' ')[0]}</span>
                  </>
                ) : (
                  <span className="opacity-35">{cellIdx + 1}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* =========================== 4. UJI HARMONI & KONTRAS =========================== */
const HARMONY_MOODS = [
  { name: 'Hangat Senja', hue: 26, sat: 64, light: 54 },
  { name: 'Sejuk Tenang', hue: 195, sat: 46, light: 56 },
  { name: 'Sage Studio', hue: 98, sat: 28, light: 52 },
  { name: 'Lavender Sore', hue: 268, sat: 40, light: 60 },
];

function HarmoniWarnaView({
  tier,
  onDone,
}: {
  tier: 1 | 2 | 3 | 4;
  onDone: (score: number, details: { label: string; score: number }[]) => void;
}) {
  const gridDim = tier === 1 ? 2 : tier === 2 ? 3 : 4;
  const deltaLight = tier === 1 ? 18 : tier === 2 ? 12 : tier === 3 ? 8 : 5;
  const totalRounds = 4;

  const [roundIdx, setRoundIdx] = useState(0);
  const [scores, setScores] = useState<{ label: string; score: number }[]>([]);
  const oddIdx = useMemo(
    () => Math.floor(Math.random() * gridDim * gridDim),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundIdx, gridDim]
  );

  const mood = HARMONY_MOODS[roundIdx % HARMONY_MOODS.length];
  const baseColor = `hsl(${mood.hue}, ${mood.sat}%, ${mood.light}%)`;
  const oddColor = `hsl(${mood.hue}, ${mood.sat}%, ${mood.light + deltaLight}%)`;

  const pick = (idx: number) => {
    const ok = idx === oddIdx;
    if (ok) soundFX.tap();
    else soundFX.errorBuzz();
    const rScore = ok ? 100 : 25;
    const next = [...scores, { label: `👁️ ${mood.name}`, score: rScore }];
    if (roundIdx + 1 >= totalRounds) {
      onDone(next.reduce((a, b) => a + b.score, 0) / next.length, next);
    } else {
      setScores(next);
      setRoundIdx((i) => i + 1);
    }
  };

  return (
    <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
      <div className="sak-mg-split-left space-y-2">
        <div className="p-3 rounded-2xl bg-[#E1E7D2] border border-[#7C8F66]/35 space-y-1">
          <p className="text-[10.5px] font-bold text-[#52633F]">
            Ronde {roundIdx + 1}/{totalRounds} · {gridDim}×{gridDim}
          </p>
          <p className="font-display font-bold text-sm">{mood.name}</p>
          <p className="text-[11px]">
            Temukan <strong>1 petak warna</strong> yang sedikit lebih terang dari lainnya!
          </p>
        </div>
      </div>

      <div className="sak-mg-split-right flex items-center justify-center">
        <div
          className="grid gap-2 w-full max-w-[240px] aspect-square p-2 rounded-2xl bg-[#FAF9F3] border-2 border-[#5E7350]"
          style={{ gridTemplateColumns: `repeat(${gridDim}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: gridDim * gridDim }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => pick(idx)}
              className="rounded-xl border border-[#3E3426]/25 shadow-sm active:scale-[0.95] transition-transform"
              style={{ backgroundColor: idx === oddIdx ? oddColor : baseColor }}
              aria-label={`Petak warna ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
