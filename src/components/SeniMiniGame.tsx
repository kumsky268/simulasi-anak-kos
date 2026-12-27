import { useMemo, useState } from 'react';
import { Award, GraduationCap, Palette, Sparkles } from 'lucide-react';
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

export interface SeniMiniGameProps {
  mode: 'kuliah' | 'kerja';
  state: GameState;
  job?: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}

interface Pigments {
  r: number; // Merah 0..100
  y: number; // Kuning 0..100
  b: number; // Biru 0..100
  w: number; // Putih 0..100
}

interface TargetColor {
  name: string;
  target: Pigments;
}

const KULIAH_TARGETS: TargetColor[] = [
  { name: 'Oranye Senja', target: { r: 80, y: 70, b: 10, w: 20 } },
  { name: 'Hijau Sage', target: { r: 10, y: 65, b: 55, w: 45 } },
  { name: 'Lavender Lembut', target: { r: 55, y: 10, b: 70, w: 65 } },
];

const KERJA_TARGETS: TargetColor[] = [
  { name: 'Terakota Klien', target: { r: 78, y: 42, b: 18, w: 22 } },
  { name: 'Teal Editorial', target: { r: 8, y: 52, b: 76, w: 28 } },
  { name: 'Mawar Pastel', target: { r: 72, y: 24, b: 28, w: 68 } },
];

/**
 * Intuitive pigment mixing (Merah, Kuning, Biru, Putih) -> RGB.
 * Easy to reason about for players: yellow+blue=green, red+yellow=orange,
 * red+blue=purple, white lightens towards canvas cream.
 */
function mixPigmentsToRgb(p: Pigments): [number, number, number] {
  const totalColor = p.r + p.y + p.b;
  if (totalColor < 1) {
    // Pure canvas/white base
    const base = 242;
    return [base, base - 4, base - 10];
  }
  const nr = p.r / totalColor;
  const ny = p.y / totalColor;
  const nb = p.b / totalColor;

  // Subtractive-inspired base RGB anchors for Red, Yellow, Blue
  let r = nr * 218 + ny * 244 + nb * 48;
  let g = nr * 58 + ny * 204 + nb * 112;
  let b = nr * 52 + ny * 46 + nb * 208;

  // Slight earthy green shift when mixing yellow + blue
  const greenBoost = Math.min(ny, nb) * 1.1;
  g = Math.min(255, g + greenBoost * 36);
  r = Math.max(0, r - greenBoost * 18);

  // White mixes smoothly toward off-white
  const whiteRatio = Math.max(0, Math.min(0.85, (p.w / 100) * 0.78));
  r = r * (1 - whiteRatio) + 250 * whiteRatio;
  g = g * (1 - whiteRatio) + 247 * whiteRatio;
  b = b * (1 - whiteRatio) + 240 * whiteRatio;

  return [Math.round(r), Math.round(g), Math.round(b)];
}

function rgbToCss([r, g, b]: [number, number, number]): string {
  return `rgb(${r}, ${g}, ${b})`;
}

function computeAccuracy(mix: Pigments, target: Pigments, strict: boolean): number {
  const [r1, g1, b1] = mixPigmentsToRgb(mix);
  const [r2, g2, b2] = mixPigmentsToRgb(target);
  const dist = Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
  const maxDist = strict ? 155 : 210;
  return Math.max(0, Math.min(100, Math.round((1 - dist / maxDist) * 100)));
}

export function SeniMiniGame({
  mode,
  state,
  job,
  onFinish,
  onCancel,
}: SeniMiniGameProps) {
  const targets = useMemo(
    () => (mode === 'kerja' ? KERJA_TARGETS : KULIAH_TARGETS),
    [mode]
  );
  const majorDef = getMajorDef(state.majorId);
  const acad = getAcademicProgress(state.classesAttended);
  const isFirstClass = state.classesAttended === 0;
  const gunawanAffinity = Math.max(
    state.mentorAffinity?.gunawan || 0,
    state.affinity?.gunawan || 0
  );
  const gunawanAkrab = gunawanAffinity >= 70;
  const { lateMinutes, latePenalty } = useMemo(
    () =>
      mode === 'kuliah'
        ? calculateLateness(state.hour, state.minute, isFirstClass)
        : { lateMinutes: 0, latePenalty: 0 },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [mix, setMix] = useState<Pigments>({ r: 50, y: 50, b: 50, w: 30 });
  const [roundScores, setRoundScores] = useState<number[]>([]);
  const [done, setDone] = useState(false);

  const current = targets[roundIdx] || targets[0];
  const strict = mode === 'kerja';
  const liveAccuracy = computeAccuracy(mix, current.target, strict);
  const targetRgb = mixPigmentsToRgb(current.target);
  const mixRgb = mixPigmentsToRgb(mix);

  const avgScore = useMemo(() => {
    if (roundScores.length === 0) return 0;
    return Math.round(roundScores.reduce((a, b) => a + b, 0) / roundScores.length);
  }, [roundScores]);

  const computeGrade = (score: number): { letter: 'A' | 'B' | 'C'; numeric: number } => {
    if (score >= 82) return { letter: 'A', numeric: 4.0 };
    if (score >= 62) return { letter: 'B', numeric: 3.3 };
    return { letter: 'C', numeric: 2.5 };
  };

  const lockRound = () => {
    soundFX.coin();
    const nextScores = [...roundScores, liveAccuracy];
    setRoundScores(nextScores);
    if (roundIdx + 1 >= targets.length) {
      setDone(true);
    } else {
      setRoundIdx((i) => i + 1);
      setMix({ r: 40, y: 40, b: 40, w: 35 });
    }
  };

  const finishGame = () => {
    const g = computeGrade(avgScore);
    if (mode === 'kuliah') {
      const finalGrade = Math.max(1.0, Math.min(4.0, Number((g.numeric - latePenalty).toFixed(2))));
      onFinish({
        grade: g.letter,
        scoreLabel: `Akurasi Warna ${avgScore}% (Nilai ${finalGrade.toFixed(2)})`,
        classBaseGrade: g.numeric,
        classFinalGrade: finalGrade,
        classLateMinutes: lateMinutes,
        classLatePenalty: latePenalty,
        classRendiBonus: 0,
        classPerfectWin: avgScore >= 94,
        customMoodBonus: gunawanAkrab ? 8 : 0,
      });
    } else {
      const basePay = job?.pay || 95000;
      const mult = g.letter === 'A' ? 0.35 : g.letter === 'B' ? 0.15 : 0;
      const mentorBonus = gunawanAkrab ? 12000 : 0;
      const bonusPay = Math.round((basePay * mult) / 1000) * 1000 + mentorBonus;
      onFinish({
        grade: g.letter,
        scoreLabel: `Komisi Desain ${avgScore}%`,
        customTotalPay: basePay + bonusPay,
        customBonusPay: bonusPay,
        customMoodBonus: g.letter === 'A' ? 8 : g.letter === 'B' ? 3 : 0,
      });
    }
  };

  if (done) {
    const g = computeGrade(avgScore);
    const finalGrade =
      mode === 'kuliah'
        ? Math.max(1.0, Math.min(4.0, Number((g.numeric - latePenalty).toFixed(2))))
        : g.numeric;
    const isGraduatingNow =
      mode === 'kuliah' && state.classesAttended + 1 >= state.classesNeededToGraduate;
    const gradPred = isGraduatingNow
      ? getGraduationPredicate(calculateIpk([...state.grades, finalGrade]))
      : null;
    const basePay = job?.pay || 95000;
    const mult = g.letter === 'A' ? 0.35 : g.letter === 'B' ? 0.15 : 0;
    const mentorBonus = mode === 'kerja' && gunawanAkrab ? 12000 : 0;
    const bonusPay = Math.round((basePay * mult) / 1000) * 1000 + mentorBonus;

    const quote =
      g.letter === 'A'
        ? 'Bagus sekali, transisi warnanya hidup dan terasa hangat. Bapak sampai nggak ada catatan revisi buat karyamu hari ini.'
        : 'Idenya sudah kelihatan, cuma takaran pigmennya masih agak terlalu berani meleset. Yuk, pelan-pelan dilatih lagi kepekaan matanya.';

    return (
      <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#EEF1E4] text-[#3E3426] select-none">
        <div className="sak-mg-header flex items-center justify-between px-4 py-2.5 bg-[#5E7350] text-[#F7F6EE] border-b-2 border-[#3E4E34]">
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
                {mode === 'kuliah' ? 'Hasil Studio Seni & Desain' : 'Laporan Komisi Klien'}
              </h2>
              <p className="text-[11px] text-[#E4ECD7] truncate">
                {mode === 'kuliah'
                  ? `${majorDef.name} · Semester ${acad.currentSemester}/${TOTAL_SEMESTERS}`
                  : `${job?.name || 'Komisi Ilustrasi'} · 3 Palet`}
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
                  Pak Gunawan (Pembimbing Studio)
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
                <span>Rata-rata Akurasi</span>
                <span className="font-bold tabular-nums">{avgScore}% (Grade {g.letter})</span>
              </div>
              {roundScores.map((s, i) => (
                <div key={i} className="flex justify-between text-[11px] text-[#5C6650]">
                  <span>🎨 {targets[i]?.name}</span>
                  <span className="font-bold tabular-nums">{s}%</span>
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
                  {mode === 'kuliah'
                    ? `${finalGrade.toFixed(2)} / 4.00`
                    : formatRupiah(basePay + bonusPay)}
                </span>
              </div>
              {mode === 'kerja' && mentorBonus > 0 && (
                <p className="text-[10.5px] font-semibold text-[#3E7A50]">
                  Termasuk bonus kurasi Pak Gunawan +{formatRupiah(mentorBonus)}!
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={finishGame}
              className="sak-mg-cta-btn w-full py-2.5 rounded-xl bg-[#5E7350] hover:bg-[#4D6041] text-white font-display font-bold text-sm border-2 border-[#3E3426] flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {mode === 'kuliah'
                ? 'Catat Nilai & Keluar (13:00)'
                : `Terima Bayaran ${formatRupiah(basePay + bonusPay)}`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sliderDefs: { key: keyof Pigments; label: string; color: string }[] = [
    { key: 'r', label: 'Merah', color: 'accent-[#C9443A]' },
    { key: 'y', label: 'Kuning', color: 'accent-[#D8A827]' },
    { key: 'b', label: 'Biru', color: 'accent-[#356FB5]' },
    { key: 'w', label: 'Putih', color: 'accent-[#8E8A7E]' },
  ];

  return (
    <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#EEF1E4] text-[#3E3426] select-none">
      <div className="sak-mg-header flex items-center justify-between gap-2 px-3 py-2 bg-[#5E7350] text-[#F7F6EE] border-b-2 border-[#3E4E34] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Palette className="w-4 h-4 text-[#DCE8C8] shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-xs sm:text-sm truncate">
              Lab Racik Pigmen &amp; Komposisi
            </h2>
            <p className="text-[10px] text-[#E4ECD7] truncate">
              Palet {roundIdx + 1}/{targets.length} · {current.name}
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

      <div className="sak-mg-split-body p-3 space-y-2.5 overflow-y-auto cozy-scroll flex-1">
        {/* Left column: target & mix swatches */}
        <div className="sak-mg-split-left space-y-2">
          <div className="flex items-center gap-2 p-2 rounded-xl bg-[#E1E7D2] border border-[#7C8F66]/35">
            <img
              src="/assets/characters/portraits/gunawan_neutral.png"
              alt="Pak Gunawan"
              className="w-10 h-10 rounded-lg object-cover border border-[#5E7350] shrink-0"
            />
            <p className="text-[11px] leading-snug text-[#3E3426]">
              {gunawanAkrab
                ? `Tips Pak Gunawan: Mulai dari takaran Merah ${Math.round(current.target.r / 10) * 10}%, lalu selaraskan warna lainnya.`
                : 'Sesuaikan 4 takaran pigmen hingga kanvas campuran sedekat mungkin dengan warna target.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2 rounded-xl bg-[#FAF9F3] border-2 border-[#7C8F66]/35 text-center space-y-1">
              <div
                className="h-16 sm:h-20 rounded-lg border-2 border-[#3E3426]/60 shadow-inner"
                style={{ backgroundColor: rgbToCss(targetRgb) }}
              />
              <p className="text-[10.5px] font-bold">Warna Target</p>
            </div>
            <div className="p-2 rounded-xl bg-[#FAF9F3] border-2 border-[#7C8F66]/35 text-center space-y-1">
              <div
                className="h-16 sm:h-20 rounded-lg border-2 border-[#3E3426]/60 shadow-inner transition-colors duration-75"
                style={{ backgroundColor: rgbToCss(mixRgb) }}
              />
              <p className="text-[10.5px] font-bold">Kanvas Campuran</p>
            </div>
          </div>

          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#FAF9F3] border border-[#7C8F66]/30 text-xs font-bold">
            <span>Akurasi Kemiripan</span>
            <span
              className={`tabular-nums ${
                liveAccuracy >= 82
                  ? 'text-[#2E7D3E]'
                  : liveAccuracy >= 62
                    ? 'text-[#A0741A]'
                    : 'text-[#B54334]'
              }`}
            >
              {liveAccuracy}%
            </span>
          </div>
        </div>

        {/* Right column: 4 pigment sliders + CTA */}
        <div className="sak-mg-split-right flex flex-col justify-center space-y-2.5">
          <div className="p-3 rounded-2xl bg-[#FAF9F3] border-2 border-[#7C8F66]/35 space-y-2.5">
            {sliderDefs.map(({ key, label, color }) => (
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
                  onChange={(e) =>
                    setMix((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                  }
                  className={`w-full h-2.5 cursor-pointer ${color}`}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={lockRound}
            className="sak-mg-cta-btn w-full py-2.5 rounded-xl bg-[#5E7350] hover:bg-[#4D6041] text-white font-display font-bold text-sm border-2 border-[#3E3426] flex items-center justify-center gap-1.5"
          >
            <Palette className="w-4 h-4" />
            Pulaskan ({roundIdx + 1}/{targets.length})
          </button>
        </div>
      </div>
    </div>
  );
}
