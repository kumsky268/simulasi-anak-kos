import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import {
  computePracticumGrade,
  OSCE_SCENARIOS,
  type OsceStepOption,
} from '../../game/data/healthPracticumData';
import { soundFX } from '../../game/audio/SoundFX';
import type { HealthPracticumDifficulty, HealthPracticumResult } from '../../game/types';

interface Props {
  difficulty: HealthPracticumDifficulty;
  onFinish: (result: HealthPracticumResult) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function StepIconBadge({ icon }: { icon: OsceStepOption['icon'] }) {
  const map: Record<OsceStepOption['icon'], string> = {
    greet: '👋',
    wash: '🧼',
    vital: '🌡️',
    listen: '🩺',
    record: '📋',
    educate: '💬',
    wrong: '⚠️',
  };
  return (
    <span className="w-7 h-7 rounded-lg bg-[#FFF8EC] border border-[#4A2E1B]/30 flex items-center justify-center text-sm shrink-0">
      {map[icon]}
    </span>
  );
}

/**
 * Custom cozy 2.5D stethoscope + tensimeter clinical banner illustration.
 */
function OsceDeskSvg({ progressRatio }: { progressRatio: number }) {
  const gaugeAngle = -55 + progressRatio * 110;
  return (
    <svg viewBox="0 0 180 62" fill="none" className="w-full max-w-[190px] h-14 shrink-0" aria-hidden="true">
      <rect x="2" y="4" width="176" height="54" rx="14" fill="#E6F2EC" stroke="#4A2E1B" strokeWidth="2.2" />
      {/* Desk mat */}
      <ellipse cx="90" cy="49" rx="74" ry="5" fill="#4A2E1B" fillOpacity="0.1" />
      {/* Stethoscope left */}
      <path d="M26 14V26C26 34 32 39 40 39C48 39 54 34 54 26V14" stroke="#4A2E1B" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M26 14V26C26 34 32 39 40 39C48 39 54 34 54 26V14" stroke="#3F7D6A" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="26" cy="13.5" r="3" fill="#D4724E" stroke="#4A2E1B" strokeWidth="1.6" />
      <circle cx="54" cy="13.5" r="3" fill="#D4724E" stroke="#4A2E1B" strokeWidth="1.6" />
      <path d="M40 39V44C40 48 45 50 51 50C57 50 61 47 61 42" stroke="#4A2E1B" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="66" cy="41" r="7.5" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2.1" />
      <circle cx="66" cy="41" r="3.6" fill="#7EB29E" stroke="#4A2E1B" strokeWidth="1.4" />
      {/* Tensimeter cuff & live dial right */}
      <rect x="92" y="21" width="38" height="26" rx="6" fill="#5D9A86" stroke="#4A2E1B" strokeWidth="2.1" />
      <rect x="97" y="26" width="28" height="7" rx="2.5" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="1.5" />
      <line x1="99" y1="39" x2="123" y2="39" stroke="#E6F2EC" strokeWidth="2" strokeLinecap="round" />
      <line x1="99" y1="43" x2="117" y2="43" stroke="#E6F2EC" strokeWidth="2" strokeLinecap="round" />
      {/* Dial responding to progress */}
      <circle cx="151" cy="31" r="15" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2.2" />
      <circle cx="151" cy="31" r="10.5" fill="#E6F2EC" />
      <g transform={`translate(151 31) rotate(${gaugeAngle})`}>
        <line x1="0" y1="2" x2="0" y2="-8.5" stroke="#C95848" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <circle cx="151" cy="31" r="2.2" fill="#4A2E1B" />
    </svg>
  );
}

export function OsceMiniGame({ difficulty, onFinish }: Props) {
  const session = useMemo(() => {
    const scenario = OSCE_SCENARIOS[Math.floor(Math.random() * OSCE_SCENARIOS.length)];
    const cfg = scenario.stepsByDifficulty[difficulty];
    const pool = shuffle([...cfg.steps, ...cfg.distractors]);
    return { scenario, steps: cfg.steps, pool, timeSec: cfg.timeSec };
  }, [difficulty]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(session.timeSec);
  const finishedRef = useRef(false);

  const finishGame = (completedCount: number, totalMistakes: number, remainingSec: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const totalSteps = session.steps.length;
    const stepRatio = completedCount / totalSteps;
    const accuracyPct = Math.round(
      Math.max(0, Math.min(100, (completedCount / Math.max(1, completedCount + totalMistakes)) * 100))
    );
    const timeBonus = completedCount === totalSteps ? Math.min(10, Math.round((remainingSec / session.timeSec) * 10)) : 0;
    const rawScore = Math.round(
      Math.max(0, Math.min(100, stepRatio * 88 + timeBonus - totalMistakes * 9))
    );
    const grade = computePracticumGrade(rawScore);
    soundFX.playPracticumGrade(grade);
    onFinish({
      mode: 'osce',
      difficulty,
      score: rawScore,
      accuracyPct,
      grade,
      summaryLine:
        completedCount === totalSteps
          ? `Urutan ${totalSteps} langkah SOP pasien selesai!`
          : `Waktu habis (${completedCount}/${totalSteps} langkah tepat).`,
      detailStats: `${completedCount}/${totalSteps} langkah · ${totalMistakes} salah · sisa ${remainingSec} dtk`,
    });
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finishedRef.current) {
      finishGame(selectedIds.length, mistakes, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const handleTapOption = (opt: OsceStepOption) => {
    if (finishedRef.current) return;
    if (selectedIds.includes(opt.id)) return;

    const expected = session.steps[selectedIds.length];
    if (opt.distractor || opt.id !== expected.id) {
      soundFX.playCprHit('meleset');
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setWrongId(opt.id);
      setFeedback(
        opt.distractor
          ? 'Langkah pengecoh! Hindari tindakan yang melanggar SOP.'
          : `Belum urutannya — fokus ke langkah #${selectedIds.length + 1} dulu!`
      );
      window.setTimeout(() => setWrongId((curr) => (curr === opt.id ? null : curr)), 480);
      return;
    }

    soundFX.playCprHit('tepat');
    const nextSelected = [...selectedIds, opt.id];
    setSelectedIds(nextSelected);
    setFeedback(`Tepat! Langkah #${nextSelected.length}: ${opt.label}`);

    if (nextSelected.length >= session.steps.length) {
      window.setTimeout(() => {
        finishGame(nextSelected.length, mistakes, timeLeft);
      }, 360);
    }
  };

  const progressRatio = selectedIds.length / session.steps.length;

  return (
    <div className="space-y-3">
      {/* Top Status Strip */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#1F463B]">
          <Sparkles className="w-4 h-4 text-[#3F7D6A] shrink-0" />
          <span>
            Urutan SOP: {selectedIds.length}/{session.steps.length}
          </span>
        </div>
        <div
          className={`flex items-center gap-1 font-bold px-2.5 py-1 rounded-xl border ${
            timeLeft <= 10
              ? 'bg-[#FCE8E6] border-[#C95848] text-[#8E2A20]'
              : 'bg-[#FFF8EC] border-[#4A2E1B]/25 text-[#4A2E1B]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{timeLeft} dtk</span>
        </div>
      </div>

      {/* Landscape 2-column / Portrait stacked */}
      <div className="grid grid-cols-1 landscape:grid-cols-2 sm:grid-cols-2 gap-3 items-start">
        {/* Left: Patient Scenario & Progress Slots */}
        <div className="space-y-2.5">
          <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#3F7D6A]/60 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#3F7D6A]">
                  Skenario Pasien (Simulasi)
                </div>
                <div className="font-display font-bold text-sm text-[#3E2414] leading-tight">
                  {session.scenario.patientName}
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#4A3123]">{session.scenario.complaint}</p>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <OsceDeskSvg progressRatio={progressRatio} />
            </div>
          </div>

          {/* Ordered SOP Slots */}
          <div className="rounded-2xl bg-[#F2E9D8] border border-[#4A2E1B]/20 p-2.5 space-y-1.5">
            <div className="text-[10.5px] font-bold text-[#5C3D2B]">
              Susunan Langkah Terpilih:
            </div>
            <div className="space-y-1">
              {session.steps.map((step, idx) => {
                const done = idx < selectedIds.length;
                const isCurrent = idx === selectedIds.length;
                return (
                  <div
                    key={step.id}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11.5px] transition-all ${
                      done
                        ? 'bg-[#E5F2EB] border-[#3F7D6A] text-[#1F463B] font-bold'
                        : isCurrent
                          ? 'bg-[#FFFDF8] border-[#C96A2B] border-dashed text-[#7A4424] font-semibold'
                          : 'bg-[#FAF4E8]/70 border-[#4A2E1B]/12 text-[#8C7461]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                        done
                          ? 'bg-[#3F7D6A] text-white'
                          : isCurrent
                            ? 'bg-[#C96A2B] text-white'
                            : 'bg-[#DFD2BD] text-[#6B5342]'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3" /> : idx + 1}
                    </span>
                    <span className="truncate">
                      {done ? step.label : isCurrent ? 'Ketuk langkah berikutnya →' : `Langkah #${idx + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Tappable Step Options */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#5C3D2B]">
            <span>Pilih Langkah Sesuai Urutan SOP</span>
            {mistakes > 0 && (
              <span className="text-[#B8473B] flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> {mistakes} salah
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            {session.pool.map((opt) => {
              const used = selectedIds.includes(opt.id);
              const isWrong = wrongId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={used}
                  onClick={() => handleTapOption(opt)}
                  className={`w-full min-h-[48px] text-left px-3 py-2 rounded-2xl border-2 transition-all flex items-center gap-2.5 active:scale-[0.985] ${
                    used
                      ? 'bg-[#E5F2EB]/65 border-[#3F7D6A]/40 text-[#5C7E71] opacity-65 cursor-default'
                      : isWrong
                        ? 'bg-[#FCE8E6] border-[#C95848] text-[#7A2018] translate-x-1'
                        : 'bg-[#FFFDF8] hover:bg-[#F5EFE2] border-[#4A2E1B]/35 text-[#3E2414] shadow-sm'
                  }`}
                >
                  <StepIconBadge icon={opt.icon} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs leading-snug">{opt.label}</div>
                    <div className="text-[10.5px] text-[#6E5340] leading-tight truncate">
                      {opt.shortHint}
                    </div>
                  </div>
                  {used && <Check className="w-4 h-4 text-[#3F7D6A] shrink-0" />}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div className="rounded-xl bg-[#EFE5D4] border border-[#4A2E1B]/20 px-3 py-2 text-[11px] font-semibold text-[#4A2E1B] flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-[#3F7D6A] shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
