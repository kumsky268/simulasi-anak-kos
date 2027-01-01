import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  GraduationCap,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import {
  CHEF_INTERVIEW_OPENERS,
  CHEF_INTERVIEW_PASS_THRESHOLD,
  computeChefIpkScore,
  computeChefTotalScore,
  pickChefInterviewQuestions,
  type ChefInterviewContext,
  type ChefInterviewOption,
} from '../game/data/chefInterview';
import type { GameState, NpcExpression } from '../game/types';

interface ChefInterviewModalProps {
  open: boolean;
  context: ChefInterviewContext;
  state: GameState;
  onClose: () => void;
  onComplete: (result: {
    passed: boolean;
    totalScore: number;
    interviewScore: number;
    ipkScore: number;
    context: ChefInterviewContext;
  }) => void;
}

type StepPhase = 'intro' | 'question' | 'reaction' | 'summary';

export function ChefInterviewModal({
  open,
  context,
  state,
  onClose,
  onComplete,
}: ChefInterviewModalProps) {
  const opener = CHEF_INTERVIEW_OPENERS[context];
  const ipkScore = useMemo(() => computeChefIpkScore(state), [state]);
  const questions = useMemo(
    () =>
      pickChefInterviewQuestions(
        context,
        (state.totalDaysPlayed || 1) * 37 + state.hour * 11 + (context === 'kantin' ? 19 : 7)
      ),
    [state.totalDaysPlayed, state.hour, context, open]
  );

  const [step, setStep] = useState<StepPhase>('intro');
  const [introIdx, setIntroIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [rawAnswerPoints, setRawAnswerPoints] = useState(0);
  const [lastReaction, setLastReaction] = useState<{
    text: string;
    expression: NpcExpression;
    points: number;
    tier: 'best' | 'mid' | 'blunder';
  } | null>(null);

  // Reset modal flow whenever opened fresh
  useEffect(() => {
    if (!open) return;
    setStep('intro');
    setIntroIdx(0);
    setQIdx(0);
    setRawAnswerPoints(0);
    setLastReaction(null);
  }, [open, context]);

  if (!open) return null;

  const currentQuestion = questions[qIdx];
  const scoreSummary = computeChefTotalScore(rawAnswerPoints, ipkScore);
  const { interviewScore, totalScore, passed } = scoreSummary;
  const lowIpk = (state.ipk || 0) < 3.0;
  const targetVenueLabel = context === 'kantin' ? 'Kantin Nawa Corp' : 'Kafe Kopi Senja';
  const roleLabel = context === 'kantin' ? 'Head Chef' : 'Pastry & Line Cook';
  const altVenueLabel = context === 'kantin' ? 'Kafe Kopi Senja' : 'Kantin Nawa Corp';

  const portraitExpr: NpcExpression =
    step === 'intro'
      ? opener.expression
      : step === 'reaction' && lastReaction
        ? lastReaction.expression
        : step === 'summary'
          ? passed
            ? 'happy'
            : 'tired'
          : 'neutral';

  const portraitSrc = `/assets/characters/portraits/tegar_${portraitExpr}.png`;

  const handleAdvanceIntro = () => {
    soundFX.tap();
    if (introIdx + 1 < opener.greetingLines.length) {
      setIntroIdx((i) => i + 1);
    } else {
      setStep('question');
    }
  };

  const handlePickOption = (opt: ChefInterviewOption) => {
    if (opt.tier === 'best') {
      soundFX.coin();
    } else if (opt.tier === 'blunder') {
      soundFX.errorBuzz();
    } else {
      soundFX.tap();
    }
    setRawAnswerPoints((s) => s + opt.score);
    setLastReaction({
      text: opt.reaction,
      expression: opt.expression,
      points: opt.score,
      tier: opt.tier,
    });
    setStep('reaction');
  };

  const handleNextAfterReaction = () => {
    soundFX.tap();
    if (qIdx + 1 < questions.length) {
      setQIdx((i) => i + 1);
      setLastReaction(null);
      setStep('question');
    } else {
      if (scoreSummary.passed) {
        soundFX.fanfare();
      } else {
        soundFX.errorBuzz();
      }
      setStep('summary');
    }
  };

  const handleClaimSummary = () => {
    soundFX.tap();
    onComplete({
      passed,
      totalScore,
      interviewScore,
      ipkScore,
      context,
    });
  };

  const stopProp = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      onPointerDown={stopProp}
      onClick={stopProp}
      className="sak-modal-backdrop absolute inset-0 z-[70] bg-[#1A120D]/80 backdrop-blur-[3px] flex items-center justify-center p-3 select-none"
    >
      <div className="sak-modal-card w-full max-w-[440px] max-h-[92dvh] flex flex-col bg-[#FBF4E7] border-[3px] border-[#5D3D2A] rounded-2xl shadow-2xl overflow-hidden text-[#3E2618]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#5D3D2A] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#D9822B] flex items-center justify-center shrink-0 shadow-sm">
              <ChefHat className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base leading-tight truncate">
                Interview {roleLabel} · Bang Tegar
              </h2>
              <p className="text-[11px] text-[#EED9BD] truncate">
                {opener.venueTitle} · {opener.venueSubtitle}
              </p>
            </div>
          </div>
          {step !== 'summary' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup interview"
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto cozy-scroll space-y-3.5">
          {/* Portrait + Scoring Weight Info */}
          <div className="flex items-center gap-3.5">
            <div className="w-20 h-20 rounded-2xl border-2 border-[#5D3D2A]/30 bg-[#EFE0C7] overflow-hidden shrink-0 shadow-sm">
              <img
                src={portraitSrc}
                alt="Bang Tegar"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display font-bold text-sm text-[#3E2618]">
                  Bang Tegar
                </span>
                <span className="text-[11px] font-bold text-[#8A5A3C] tabular-nums">
                  {step === 'intro'
                    ? `Pembukaan ${introIdx + 1}/${opener.greetingLines.length}`
                    : step === 'summary'
                      ? `Skor ${totalScore}/100`
                      : `Soal ${qIdx + 1}/${questions.length}`}
                </span>
              </div>
              <p className="text-[11px] text-[#7A543E]">
                Pemilik Kafe Kopi Senja &amp; Kantin Nawa Corp
              </p>
              <p className="text-[10.5px] text-[#5C3D2B] tabular-nums pt-0.5 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-[#365775] shrink-0" />
                <span>
                  Bobot: Interview 70% + IPK {(state.ipk || 0).toFixed(2)} ({ipkScore}/30)
                </span>
              </p>
            </div>
          </div>

          <div className="h-px bg-[#5D3D2A]/12" />

          {/* INTRO STEP */}
          {step === 'intro' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#5D3D2A]/15 text-xs sm:text-[13px] leading-relaxed text-[#3E2618]">
                &ldquo;{opener.greetingLines[introIdx]}&rdquo;
              </div>

              {introIdx === opener.greetingLines.length - 1 && (
                <p className="text-[11px] text-[#7A543E] leading-relaxed">
                  Ambang kelulusan: <strong className="text-[#3E2618] tabular-nums">{CHEF_INTERVIEW_PASS_THRESHOLD}/100</strong> (Interview maks 70 + IPK maks 30). Semua opsi terdengar masuk akal—pilih strategi dapur paling solid!
                </p>
              )}

              <button
                type="button"
                onClick={handleAdvanceIntro}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#C96B36] hover:bg-[#B45B29] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
              >
                <span>
                  {introIdx + 1 < opener.greetingLines.length
                    ? 'Lanjut'
                    : 'Mulai 3 Pertanyaan Interview'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* QUESTION STEP */}
          {step === 'question' && currentQuestion && (
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-[#9A5B25]">
                  Pertanyaan {qIdx + 1} · {currentQuestion.topic}
                </p>
                <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#5D3D2A]/15 text-xs sm:text-[13px] font-semibold leading-relaxed text-[#3E2618]">
                  &ldquo;{currentQuestion.prompt}&rdquo;
                </div>
              </div>

              <div className="space-y-2">
                {currentQuestion.options.map((opt, idx) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handlePickOption(opt)}
                    className="w-full min-h-[44px] p-3 rounded-xl bg-[#F2E4CE] hover:bg-[#F8E2C2] active:scale-[0.985] border border-[#5D3D2A]/20 text-left text-xs leading-snug font-semibold text-[#3E2618] transition-all cursor-pointer flex items-start gap-2.5"
                  >
                    <span className="font-display font-bold text-[#9A5B25] shrink-0">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* REACTION STEP */}
          {step === 'reaction' && lastReaction && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#5D3D2A]/15 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span
                    className={
                      lastReaction.tier === 'best'
                        ? 'text-[#2F6842]'
                        : lastReaction.tier === 'mid'
                          ? 'text-[#9A5B06]'
                          : 'text-[#B54132]'
                    }
                  >
                    {lastReaction.tier === 'best'
                      ? 'Strategi Tepat & Matang'
                      : lastReaction.tier === 'mid'
                        ? 'Kurang Tepat untuk Skala Operasi'
                        : 'Berisiko / Blunder Dapur'}
                  </span>
                  <span className="tabular-nums text-[#5D3D2A]">
                    +{Number(lastReaction.points.toFixed(1))} poin
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#3E2618]">
                  &ldquo;{lastReaction.text}&rdquo;
                </p>
              </div>

              <button
                type="button"
                onClick={handleNextAfterReaction}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
              >
                <span>
                  {qIdx + 1 < questions.length
                    ? `Lanjut ke Soal ${qIdx + 2}`
                    : 'Lihat Hasil Evaluasi'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* SUMMARY STEP */}
          {step === 'summary' && (
            <div className="space-y-3">
              <div
                className={`p-3.5 rounded-xl border space-y-2.5 ${
                  passed
                    ? 'bg-[#E8F5EB] border-[#4E7A5B]/40'
                    : 'bg-[#FBEBE8] border-[#C45547]/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  {passed ? (
                    <CheckCircle2 className="w-5 h-5 text-[#2F6842] shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-[#B54132] shrink-0" />
                  )}
                  <h3 className="font-display font-bold text-sm text-[#3E2618]">
                    {passed
                      ? `Lolos! Hari Pertama Kerja di ${targetVenueLabel} Dimulai BESOK!`
                      : 'Belum Lolos Seleksi Kali Ini'}
                  </h3>
                </div>

                <p className="text-xs leading-relaxed text-[#4A3123]">
                  {passed
                    ? `“Mantap, skor akhir lo tembus ${totalScore}/100! Gue resmi terima lo jadi ${roleLabel} di ${targetVenueLabel} (Rp180.000/shift + bonus tip). Istirahat dulu hari ini ya, hari pertama kerja lo dimulai BESOK!”`
                    : lowIpk
                      ? `“Jujur aja ya, skor akhir lo baru ${totalScore}/100 (minimal ${CHEF_INTERVIEW_PASS_THRESHOLD}). Selain beberapa keputusan operasional tadi masih perlu diasah, nilai IPK lo (${(state.ipk || 0).toFixed(2)}) juga bikin kontribusi poin akademiknya agak tipis. Tenang, lo bisa lamar ulang di sini 2 hari lagi atau coba lamar posisi ${altVenueLabel} di NawaJobs.”`
                      : `“Jujur ya, IPK lo udah oke (${(state.ipk || 0).toFixed(2)}), tapi beberapa jawaban studi kasus tadi masih agak berisiko buat pegang posisi ${roleLabel} (skor ${totalScore}/${CHEF_INTERVIEW_PASS_THRESHOLD}). Pelajari lagi alur dapur, 2 hari lagi lo bisa lamar ulang di sini—atau langsung coba lamar ke ${altVenueLabel} lewat NawaJobs.”`}
                </p>

                <div className="pt-2 border-t border-black/10 grid grid-cols-3 gap-2 text-center tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#7A543E]">Interview (70%)</div>
                    <div className="font-display font-bold text-sm text-[#3E2618]">
                      {interviewScore}/70
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#7A543E]">IPK (30%)</div>
                    <div className="font-display font-bold text-sm text-[#284E73]">
                      {ipkScore}/30
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#7A543E]">
                      Total (Min {CHEF_INTERVIEW_PASS_THRESHOLD})
                    </div>
                    <div
                      className={`font-display font-bold text-sm ${
                        passed ? 'text-[#2F6842]' : 'text-[#B54132]'
                      }`}
                    >
                      {totalScore}/100
                    </div>
                  </div>
                </div>
              </div>

              {passed ? (
                <p className="text-[11px] text-[#2F6842] font-semibold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Status NawaJobs: Lolos — Mulai Kerja Besok. Tidur dulu untuk masuk hari pertama kerja!
                  </span>
                </p>
              ) : (
                <p className="text-[11px] text-[#7A543E] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C96B36] shrink-0" />
                  <span>
                    Cooldown 2 hari untuk {targetVenueLabel}. Kamu bisa langsung melamar ke {altVenueLabel} di NawaJobs!
                  </span>
                </p>
              )}

              <button
                type="button"
                onClick={handleClaimSummary}
                className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-display font-bold text-sm text-white shadow-sm flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] cursor-pointer ${
                  passed
                    ? 'bg-[#3F7A53] hover:bg-[#346645]'
                    : 'bg-[#6D4832] hover:bg-[#593A28]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {passed ? 'Siap! Mulai Kerja Besok' : 'Tutup & Cek NawaJobs'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
