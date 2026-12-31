import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BatteryCharging,
  BookOpen,
  GraduationCap,
  Heart,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  HEALTH_PRACTICUM_DIFFICULTIES,
  HEALTH_PRACTICUM_MODULES,
} from '../game/data/majors';
import {
  getGradeLabel,
  KARIN_PRACTICUM_FEEDBACK,
} from '../game/data/healthPracticumData';
import { soundFX } from '../game/audio/SoundFX';
import { gameStore } from '../game/state/GameStore';
import type {
  GameState,
  HealthPracticumGrade,
  HealthPracticumLaunchRequest,
  HealthPracticumMode,
  HealthPracticumResult,
} from '../game/types';
import { HealthPracticumIcon } from './HealthPracticumIcons';
import { OsceMiniGame } from './health/OsceMiniGame';
import { TriaseMiniGame } from './health/TriaseMiniGame';
import { CprMiniGame } from './health/CprMiniGame';
import { DosisMiniGame } from './health/DosisMiniGame';

interface Props {
  request: HealthPracticumLaunchRequest | null;
  state: GameState;
  onCloseToClinic: () => void;
  onChangeDifficulty: (mode: HealthPracticumMode) => void;
}

type PracticumRewardSummary = ReturnType<typeof gameStore.completeHealthPracticum>;

function getGradePalette(grade: HealthPracticumGrade) {
  switch (grade) {
    case 'A':
      return {
        badgeBg: 'bg-[#366B5B]',
        badgeText: 'text-[#FFF8EC]',
        cardBg: 'bg-[#E9F5EF]',
        cardBorder: 'border-[#366B5B]',
        letter: 'A',
      };
    case 'B':
      return {
        badgeBg: 'bg-[#2E7480]',
        badgeText: 'text-[#FFF8EC]',
        cardBg: 'bg-[#E8F4F6]',
        cardBorder: 'border-[#2E7480]',
        letter: 'B',
      };
    case 'C':
      return {
        badgeBg: 'bg-[#C97B2B]',
        badgeText: 'text-[#FFF8EC]',
        cardBg: 'bg-[#FDF4E3]',
        cardBorder: 'border-[#C97B2B]',
        letter: 'C',
      };
    case 'perlu_latihan':
      return {
        badgeBg: 'bg-[#B35C44]',
        badgeText: 'text-[#FFF8EC]',
        cardBg: 'bg-[#FAEDE8]',
        cardBorder: 'border-[#B35C44]',
        letter: 'L',
      };
  }
}

export function HealthPracticumRunnerModal({
  request,
  state,
  onCloseToClinic,
  onChangeDifficulty,
}: Props) {
  const [runNonce, setRunNonce] = useState(0);
  const [result, setResult] = useState<HealthPracticumResult | null>(null);
  const [reward, setReward] = useState<PracticumRewardSummary | null>(null);
  const rewardClaimedRef = useRef(false);

  useEffect(() => {
    rewardClaimedRef.current = false;
    setResult(null);
    setReward(null);
    setRunNonce((n) => n + 1);
  }, [request?.mode, request?.difficulty]);

  if (!request) return null;

  const moduleMeta =
    HEALTH_PRACTICUM_MODULES.find((m) => m.mode === request.mode) ||
    HEALTH_PRACTICUM_MODULES[0];
  const diffMeta =
    HEALTH_PRACTICUM_DIFFICULTIES.find((d) => d.id === request.difficulty) ||
    HEALTH_PRACTICUM_DIFFICULTIES[0];

  const handleFinish = (res: HealthPracticumResult) => {
    // Strictly prevent duplicate reward claim on rapid taps/timers
    if (rewardClaimedRef.current) return;
    rewardClaimedRef.current = true;
    const summary = gameStore.completeHealthPracticum(res);
    soundFX.playPracticumGrade(res.grade);
    setResult(res);
    setReward(summary);
  };

  const handleBackToClinic = () => {
    soundFX.tap();
    onCloseToClinic();
  };

  const gradeStyle = result ? getGradePalette(result.grade) : null;
  const karinPortrait =
    result?.grade === 'perlu_latihan'
      ? '/assets/characters/portraits/karin_neutral.png'
      : '/assets/characters/portraits/karin_happy.png';

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 10px)' }}
      className="sak-modal-backdrop fixed inset-0 z-[60] bg-[#1B120D]/72 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4 select-none"
    >
      <div className="w-full max-w-[740px] max-h-[90dvh] flex flex-col rounded-3xl bg-[#FBF4E7] border-[2.5px] border-[#4A2E1B] shadow-2xl overflow-hidden text-[#3E2414]">
        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#366B5B] text-[#FFF8EC] border-b-2 border-[#4A2E1B] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#FFF8EC]/15 border border-[#FFF8EC]/30 flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4 text-[#E8F7F1]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display font-bold text-xs sm:text-sm leading-tight truncate">
                  {moduleMeta.title}
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-[#FFF8EC]/18 border border-[#FFF8EC]/30 text-[10px] font-bold">
                  {diffMeta.label}
                </span>
              </div>
              <p className="text-[10.5px] text-[#D7EFE6] truncate">
                {result
                  ? 'Evaluasi Praktikum · Klinik 24 Jam'
                  : `${moduleMeta.subtitle} · Energi ${Math.round(state.energy)}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBackToClinic}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            aria-label="Kembali ke Klinik"
            title="Kembali ke Klinik"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {!result ? (
          <div className="p-3 sm:p-4 overflow-y-auto cozy-scroll flex-1">
            {request.mode === 'osce' && (
              <OsceMiniGame
                key={`osce_${request.difficulty}_${runNonce}`}
                difficulty={request.difficulty}
                onFinish={handleFinish}
              />
            )}
            {request.mode === 'triase' && (
              <TriaseMiniGame
                key={`triase_${request.difficulty}_${runNonce}`}
                difficulty={request.difficulty}
                onFinish={handleFinish}
              />
            )}
            {request.mode === 'cpr' && (
              <CprMiniGame
                key={`cpr_${request.difficulty}_${runNonce}`}
                difficulty={request.difficulty}
                onFinish={handleFinish}
              />
            )}
            {request.mode === 'dosis' && (
              <DosisMiniGame
                key={`dosis_${request.difficulty}_${runNonce}`}
                difficulty={request.difficulty}
                onFinish={handleFinish}
              />
            )}
          </div>
        ) : (
          <>
            {/* Unified Result Screen (responsive 1-col portrait, 2-col sm/landscape) */}
            <div className="p-3.5 sm:p-4 overflow-y-auto cozy-scroll flex-1 space-y-3">
              {reward?.countedAsMandatoryClass && (
                <div className="rounded-2xl bg-[#DFF3E9] border-2 border-[#2D7A5E] px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap shadow-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <GraduationCap className="w-5 h-5 text-[#1F5C45] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#164A37]">
                        Absensi Kuliah Praktikum Tercatat!
                      </div>
                      <div className="text-[11px] text-[#245946]">
                        Nilai Pertemuan:{' '}
                        <strong>{(reward.finalGrade ?? 0).toFixed(2)}</strong> · IPK:{' '}
                        <strong>{(reward.newIpk ?? state.ipk).toFixed(2)}</strong> · Selesai 13:00
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#2D7A5E] text-[#FFF8EC] text-[10px] font-bold shrink-0">
                    Hadir Resmi
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-2 gap-3">
                {/* Score & Grade Card */}
                <div
                  className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-2.5 ${gradeStyle?.cardBg} ${gradeStyle?.cardBorder}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl border-2 border-[#4A2E1B] flex items-center justify-center font-display font-extrabold text-2xl shadow-sm shrink-0 ${gradeStyle?.badgeBg} ${gradeStyle?.badgeText}`}
                      >
                        {gradeStyle?.letter}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm leading-tight text-[#2E1A0E]">
                          {getGradeLabel(result.grade)}
                        </div>
                        <div className="text-[11px] font-semibold text-[#5A3F2D] mt-0.5">
                          Skor {result.score}/100 · Akurasi {result.accuracyPct}%
                        </div>
                      </div>
                    </div>
                    {reward?.isNewBest && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FCE277] border border-[#6D4832] text-[#4A2E1B] text-[10px] font-extrabold shrink-0">
                        <Sparkles className="w-3 h-3" />
                        REKOR!
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl bg-[#FFFDF8]/85 border border-[#4A2E1B]/15 px-3 py-2 text-[11px] text-[#4A3123] font-semibold">
                    {result.detailStats}
                  </div>

                  {/* Rewards Summary */}
                  {reward && (
                    <div className="flex flex-wrap gap-1.5 text-[10.5px] font-bold">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFF8EC] border border-[#4A2E1B]/20 text-[#7A3B22]">
                        <BatteryCharging className="w-3 h-3" />
                        -{reward.energyCost} Energi
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E4F3EC] border border-[#366B5B]/35 text-[#1F463B]">
                        <Award className="w-3 h-3" />
                        +{reward.expGain} EXP Jurusan
                      </span>
                      {reward.academicProgressGain > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E8F1FA] border border-[#3A6D99]/35 text-[#234869]">
                          <BookOpen className="w-3 h-3" />
                          +{reward.academicProgressGain}% Tugas
                        </span>
                      )}
                      {reward.ipkBonus > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FCEEC7] border border-[#B07A1C]/40 text-[#6B460A]">
                          +{reward.ipkBonus.toFixed(2)} IPK
                        </span>
                      )}
                      {reward.moodGain > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FBEBE5] border border-[#C96B36]/35 text-[#8A3E1D]">
                          +{reward.moodGain} Mood
                        </span>
                      )}
                      {reward.karinAffinityGain > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FDE8EC] border border-[#C25972]/35 text-[#8C2D46]">
                          <Heart className="w-3 h-3" />
                          +{reward.karinAffinityGain} dr. Karin
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* dr. Karin Feedback & Module Best Record */}
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#4A2E1B]/25 p-3.5 flex flex-col justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <img
                      src={karinPortrait}
                      alt="dr. Karin"
                      className="w-12 h-12 rounded-xl object-cover object-top border-2 border-[#4A2E1B] bg-[#F4E6CE] shrink-0"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#1F463B]">
                        Komentar dr. Karin
                      </div>
                      <p className="text-[11.5px] leading-relaxed text-[#3E2414] mt-0.5">
                        &ldquo;{KARIN_PRACTICUM_FEEDBACK[result.mode][result.grade]}&rdquo;
                      </p>
                    </div>
                  </div>

                  {reward && (
                    <div className="rounded-xl bg-[#F3E7D4]/80 border border-[#4A2E1B]/15 px-3 py-2 flex items-center justify-between gap-2 text-[10.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <HealthPracticumIcon
                          mode={request.mode}
                          className="w-7 h-7 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#4A2E1B] truncate">
                            Rekor Terbaik: {reward.bestRecord.bestScore}/100 (
                            {reward.bestRecord.bestGrade === 'perlu_latihan'
                              ? 'Latihan'
                              : `Grade ${reward.bestRecord.bestGrade}`}
                            )
                          </div>
                          <div className="text-[#6B4B36]">
                            Total EXP Kesehatan: {reward.totalExp} · {reward.totalDone}× selesai
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Educational Fiction Disclaimer */}
              <div className="text-center text-[10px] text-[#7A5B47]">
                Simulasi edukatif fiksi di dalam game — bukan panduan atau tindakan medis nyata.
              </div>
            </div>

            {/* Result Action Footer */}
            <div className="px-3.5 sm:px-4 py-2.5 bg-[#F3E7D4] border-t border-[#4A2E1B]/15 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[10.5px] text-[#6A4A35]">
                Jadwal praktikum berikutnya: Selasa–Kamis · 07:00–12:59
              </span>
              <button
                type="button"
                onClick={handleBackToClinic}
                className="min-h-[40px] px-4 rounded-xl bg-[#C96A2B] hover:bg-[#B45C22] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer active:scale-[0.98]"
              >
                Kembali ke Klinik
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
