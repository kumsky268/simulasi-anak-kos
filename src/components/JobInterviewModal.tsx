import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import npcsRaw from '../game/data/npcs.json';
import {
  computeInterviewIpkScore,
  computeInterviewTotalScore,
  getJobListingById,
  getJobListingsForMajor,
  pickJobInterviewQuestions,
  type JobInterviewOption,
} from '../game/data/jobInterview';
import { formatRupiah } from '../game/state/GameStore';
import type { GameState, NpcExpression } from '../game/types';

export interface JobInterviewCompleteResult {
  jobId: string;
  passed: boolean;
  totalScore: number;
  interviewScore: number;
  ipkScore: number;
  affinityBonus: number;
}

interface JobInterviewModalProps {
  open: boolean;
  jobId: string;
  state: GameState;
  onClose: () => void;
  onComplete: (result: JobInterviewCompleteResult) => void;
}

type StepPhase = 'intro' | 'question' | 'reaction' | 'summary';

interface NpcSummary {
  id: string;
  name: string;
  role: string;
}

const NPC_LIST: NpcSummary[] = (() => {
  const raw = npcsRaw as { npcs?: Array<{ id: string; name: string; role?: string; roleLabel?: string }> };
  const list = Array.isArray(raw?.npcs) ? raw.npcs : [];
  return list.map((n) => ({
    id: n.id,
    name: n.name,
    role: n.role || n.roleLabel || 'Pewawancara NawaJobs',
  }));
})();

export function JobInterviewModal({
  open,
  jobId,
  state,
  onClose,
  onComplete,
}: JobInterviewModalProps) {
  const listing = getJobListingById(jobId);
  const interviewer = useMemo(() => {
    const id = listing?.interviewerNpcId || 'tegar';
    return (
      NPC_LIST.find((n) => n.id === id) || {
        id,
        name: id,
        role: 'Pewawancara NawaJobs',
      }
    );
  }, [listing?.interviewerNpcId]);

  const altListing = useMemo(() => {
    if (!listing) return undefined;
    const sameMajor = getJobListingsForMajor(state.majorId);
    return sameMajor.find((l) => l.jobId !== listing.jobId);
  }, [listing, state.majorId]);

  const opener = listing?.opener;
  const ipkScore = useMemo(() => computeInterviewIpkScore(state), [state]);
  const questions = useMemo(
    () =>
      listing
        ? pickJobInterviewQuestions(
            listing.jobId,
            (state.totalDaysPlayed || 1) * 37 +
              state.hour * 11 +
              listing.jobId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
          )
        : [],
    [state.totalDaysPlayed, state.hour, listing, open]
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

  useEffect(() => {
    if (!open) return;
    setStep('intro');
    setIntroIdx(0);
    setQIdx(0);
    setRawAnswerPoints(0);
    setLastReaction(null);
  }, [open, jobId]);

  if (!open || !listing || !opener) return null;

  const currentQuestion = questions[qIdx];
  const scoreSummary = computeInterviewTotalScore(
    rawAnswerPoints,
    ipkScore,
    listing.passThreshold,
    0
  );
  const { interviewScore, totalScore, passed, affinityBonus } = scoreSummary;
  const lowIpk = (state.ipk || 0) < 3.0;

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

  const portraitSrc = `./assets/characters/portraits/${interviewer.id}_${portraitExpr}.png`;

  const handleAdvanceIntro = () => {
    soundFX.tap();
    if (introIdx + 1 < opener.greetingLines.length) {
      setIntroIdx((i) => i + 1);
    } else {
      setStep('question');
    }
  };

  const handlePickOption = (opt: JobInterviewOption) => {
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
      jobId: listing.jobId,
      passed,
      totalScore,
      interviewScore,
      ipkScore,
      affinityBonus,
    });
  };

  const stopProp = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      onPointerDown={stopProp}
      onClick={stopProp}
      className="sak-modal-backdrop absolute inset-0 z-[70] bg-[#1A120D]/80 backdrop-blur-[3px] flex items-center justify-center p-2 sm:p-3 select-none overflow-hidden"
    >
      <div className="sak-modal-card w-full max-w-[460px] max-h-[94dvh] flex flex-col bg-[#FBF4E7] border-[3px] border-[#5D3D2A] rounded-2xl shadow-2xl overflow-hidden text-[#3E2618]">
        {/* Header */}
        <div className="px-3.5 py-2.5 bg-[#5D3D2A] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl ${listing.accentBg || 'bg-[#D9822B]'} flex items-center justify-center shrink-0 shadow-sm`}
            >
              <Briefcase className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-xs sm:text-sm leading-tight truncate">
                Interview {listing.title} · {interviewer.name}
              </h2>
              <p className="text-[10.5px] text-[#EED9BD] truncate">
                {opener.venueTitle} · {opener.venueSubtitle}
              </p>
            </div>
          </div>
          {step !== 'summary' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup interview"
              className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body (responsive, fits portrait 390x844 & landscape 844x390 cleanly) */}
        <div className="p-3 sm:p-4 flex-1 min-h-0 overflow-y-auto cozy-scroll space-y-2.5 sm:space-y-3">
          {/* Portrait + Scoring Weight */}
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#5D3D2A]/30 bg-[#EFE0C7] overflow-hidden shrink-0 shadow-sm">
              <img
                src={portraitSrc}
                alt={interviewer.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display font-bold text-sm text-[#3E2618] truncate">
                  {interviewer.name}
                </span>
                <span className="text-[10.5px] font-bold text-[#8A5A3C] tabular-nums shrink-0">
                  {step === 'intro'
                    ? `Pembukaan ${introIdx + 1}/${opener.greetingLines.length}`
                    : step === 'summary'
                      ? `Skor ${totalScore}/100`
                      : `Soal ${qIdx + 1}/${questions.length}`}
                </span>
              </div>
              <p className="text-[10.5px] text-[#7A543E] truncate">{interviewer.role}</p>
              <p className="text-[10px] text-[#5C3D2B] tabular-nums pt-0.5 flex items-center gap-1">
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
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#5D3D2A]/15 text-xs leading-relaxed text-[#3E2618]">
                &ldquo;{opener.greetingLines[introIdx]}&rdquo;
              </div>

              {introIdx === opener.greetingLines.length - 1 && (
                <p className="text-[10.5px] text-[#7A543E] leading-relaxed">
                  Ambang kelulusan:{' '}
                  <strong className="text-[#3E2618] tabular-nums">
                    {listing.passThreshold}/100
                  </strong>{' '}
                  (Interview maks 70 + IPK maks 30). Pilih jawaban paling solid!
                </p>
              )}

              <button
                type="button"
                onClick={handleAdvanceIntro}
                className="w-full min-h-[42px] py-2 px-4 rounded-xl bg-[#C96B36] hover:bg-[#B45B29] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
              >
                <span>
                  {introIdx + 1 < opener.greetingLines.length
                    ? 'Lanjut'
                    : `Mulai ${questions.length} Pertanyaan Interview`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* QUESTION STEP */}
          {step === 'question' && currentQuestion && (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#EFE0C7] text-[#6D4832] text-[10px] font-bold">
                  {currentQuestion.topic}
                </span>
                <p className="text-xs leading-relaxed font-semibold text-[#3E2618]">
                  {currentQuestion.prompt}
                </p>
              </div>

              <div className="space-y-1.5">
                {currentQuestion.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePickOption(opt)}
                    className="w-full text-left p-2.5 rounded-xl bg-[#FFFDF8] hover:bg-[#F5E8D2] border border-[#5D3D2A]/20 hover:border-[#C96B36]/60 text-[11.5px] leading-snug text-[#3E2618] transition-colors cursor-pointer"
                  >
                    <span className="font-extrabold text-[#9A4B16] mr-1.5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* REACTION STEP */}
          {step === 'reaction' && lastReaction && (
            <div className="space-y-2.5">
              <div
                className={`p-3 rounded-xl border space-y-1.5 ${
                  lastReaction.tier === 'best'
                    ? 'bg-[#EAF6ED] border-[#3F7A53]/35'
                    : lastReaction.tier === 'mid'
                      ? 'bg-[#FFF7E2] border-[#C9822B]/35'
                      : 'bg-[#FBEAE7] border-[#B54132]/35'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-extrabold">
                  <span
                    className={
                      lastReaction.tier === 'best'
                        ? 'text-[#2F6842]'
                        : lastReaction.tier === 'mid'
                          ? 'text-[#9A5B06]'
                          : 'text-[#A23527]'
                    }
                  >
                    {lastReaction.tier === 'best'
                      ? 'Jawaban Tepat!'
                      : lastReaction.tier === 'mid'
                        ? 'Kurang Tepat'
                        : 'Berisiko / Blunder'}
                  </span>
                  <span className="tabular-nums">+{lastReaction.points.toFixed(1)} poin</span>
                </div>
                <p className="text-xs leading-relaxed text-[#3E2618]">
                  &ldquo;{lastReaction.text}&rdquo;
                </p>
              </div>

              <button
                type="button"
                onClick={handleNextAfterReaction}
                className="w-full min-h-[42px] py-2 px-4 rounded-xl bg-[#5D3D2A] hover:bg-[#4B3122] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
              >
                <span>
                  {qIdx + 1 < questions.length ? 'Pertanyaan Berikutnya' : 'Lihat Hasil Seleksi'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* SUMMARY STEP */}
          {step === 'summary' && (
            <div className="space-y-2.5">
              <div
                className={`p-3 rounded-xl border-2 space-y-2 ${
                  passed
                    ? 'bg-[#EAF6ED] border-[#3F7A53]/45'
                    : 'bg-[#FBEAE7] border-[#B54132]/40'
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
                      ? `Lolos! Hari Pertama di ${listing.workplaceName} Dimulai BESOK!`
                      : 'Belum Lolos Seleksi Kali Ini'}
                  </h3>
                </div>

                <p className="text-xs leading-relaxed text-[#4A3123]">
                  {passed
                    ? `“Mantap, skor akhir kamu tembus ${totalScore}/100! Kamu resmi diterima sebagai ${listing.title} di ${listing.workplaceName} (${formatRupiah(listing.baseSalary)}/shift${listing.hasTip ? ' + bonus tip' : ''}). Istirahat dulu hari ini ya, hari pertama kerja dimulai BESOK!”`
                    : lowIpk
                      ? `“Jujur aja ya, skor akhir kamu baru ${totalScore}/100 (minimal ${listing.passThreshold}). Selain jawaban operasional tadi masih perlu diasah, nilai IPK (${(state.ipk || 0).toFixed(2)}) juga bikin kontribusi poin akademiknya tipis. Tenang, kamu bisa lamar ulang ${listing.cooldownDays} hari lagi${altListing ? ` atau coba lamar posisi ${altListing.title} di ${altListing.workplaceName} lewat NawaJobs` : ''}.”`
                      : `“Jujur ya, IPK kamu udah oke (${(state.ipk || 0).toFixed(2)}), tapi beberapa jawaban studi kasus tadi masih agak berisiko buat posisi ${listing.title} (skor ${totalScore}/${listing.passThreshold}). Pelajari lagi ya, ${listing.cooldownDays} hari lagi bisa lamar ulang${altListing ? `—atau coba lamar ke ${altListing.workplaceName} lewat NawaJobs` : ''}.”`}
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
                      Total (Min {listing.passThreshold})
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
                    Status NawaJobs: Lolos — Mulai Kerja Besok. Tidur dulu untuk masuk hari pertama!
                  </span>
                </p>
              ) : (
                <p className="text-[11px] text-[#7A543E] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C96B36] shrink-0" />
                  <span>
                    Cooldown {listing.cooldownDays} hari untuk {listing.workplaceName}.
                    {altListing ? ` Kamu bisa langsung melamar ke ${altListing.workplaceName} di NawaJobs!` : ''}
                  </span>
                </p>
              )}

              <button
                type="button"
                onClick={handleClaimSummary}
                className={`w-full min-h-[42px] py-2 px-4 rounded-xl font-display font-bold text-sm text-white shadow-sm flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] cursor-pointer ${
                  passed
                    ? 'bg-[#3F7A53] hover:bg-[#346645]'
                    : 'bg-[#6D4832] hover:bg-[#593A28]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>{passed ? 'Siap! Mulai Kerja Besok' : 'Tutup & Cek NawaJobs'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
