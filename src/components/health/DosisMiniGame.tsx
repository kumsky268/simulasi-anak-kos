import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Minus, Plus } from 'lucide-react';
import {
  computePracticumGrade,
  DOSIS_DIFFICULTY_CONFIG,
  DOSIS_QUESTIONS,
  type DosisQuestion,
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

/**
 * Cozy 2.5D amber syrup bottle + interactive transparent measuring cup with live liquid level.
 */
function SyrupCupSvg({ valueMl, maxMl }: { valueMl: number; maxMl: number }) {
  const ratio = Math.max(0, Math.min(1, valueMl / Math.max(1, maxMl)));
  const liquidTopY = 98 - ratio * 58; // cup interior y=40..98
  const liquidHeight = 98 - liquidTopY;

  return (
    <svg viewBox="0 0 180 116" fill="none" className="w-full max-w-[195px] h-auto mx-auto" aria-hidden="true">
      <rect x="4" y="6" width="172" height="104" rx="16" fill="#EBF3F1" stroke="#4A2E1B" strokeWidth="2.2" />
      <ellipse cx="90" cy="100" rx="68" ry="6" fill="#4A2E1B" fillOpacity="0.11" />

      {/* Amber Syrup Bottle (left) */}
      <rect x="28" y="16" width="24" height="10" rx="3" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2" />
      <path
        d="M32 26H48L56 38V92C56 96 52.8 99 49 99H31C27.2 99 24 96 24 92V38L32 26Z"
        fill="#C97E4B"
        stroke="#4A2E1B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="25" y="48" width="30" height="32" rx="3" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="1.6" />
      <rect x="37.5" y="55" width="5" height="18" rx="1.4" fill="#3F7D6A" />
      <rect x="31" y="61.5" width="18" height="5" rx="1.4" fill="#3F7D6A" />

      {/* Measuring Cup (right) */}
      <defs>
        <clipPath id="sak_dosis_cup_clip">
          <path d="M84 36H150L142 96C141.6 98.4 139.6 100 137.2 100H96.8C94.4 100 92.4 98.4 92 96L84 36Z" />
        </clipPath>
      </defs>

      {/* Cup glass back */}
      <path
        d="M84 36H150L142 96C141.6 98.4 139.6 100 137.2 100H96.8C94.4 100 92.4 98.4 92 96L84 36Z"
        fill="#FFFDF8"
        stroke="#4A2E1B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Animated pastel teal liquid fill */}
      <g clipPath="url(#sak_dosis_cup_clip)">
        <rect
          x="80"
          y={liquidTopY}
          width="74"
          height={Math.max(0, liquidHeight + 4)}
          fill="#6EB4A0"
          style={{ transition: 'y 180ms ease-out, height 180ms ease-out' }}
        />
        {ratio > 0.02 && (
          <ellipse
            cx="117"
            cy={liquidTopY}
            rx="32"
            ry="3.6"
            fill="#9BD4C4"
            style={{ transition: 'cy 180ms ease-out' }}
          />
        )}
      </g>

      {/* Cup graduation lines & labels */}
      {[20, 15, 10, 5].map((mark) => {
        const y = 98 - (mark / 20) * 58;
        return (
          <g key={mark}>
            <line x1="94" y1={y} x2="110" y2={y} stroke="#4A2E1B" strokeWidth="1.6" strokeLinecap="round" />
            <text
              x="114"
              y={y + 3.5}
              fill="#4A2E1B"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              {mark} ml
            </text>
          </g>
        );
      })}

      {/* Cup crisp outline on top */}
      <path
        d="M84 36H150L142 96C141.6 98.4 139.6 100 137.2 100H96.8C94.4 100 92.4 98.4 92 96L84 36Z"
        stroke="#4A2E1B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Cozy 2.5D pastel tablet/capsule blister strip supporting whole & half (0.5) tablets.
 */
function TabletStripSvg({ valueTabs, maxTabs }: { valueTabs: number; maxTabs: number }) {
  const slots = Math.max(4, Math.ceil(maxTabs));
  const fullCount = Math.floor(valueTabs);
  const hasHalf = Math.abs(valueTabs - fullCount - 0.5) < 0.05;

  return (
    <svg viewBox="0 0 190 100" fill="none" className="w-full max-w-[205px] h-auto mx-auto" aria-hidden="true">
      <rect x="4" y="8" width="182" height="84" rx="16" fill="#EBF3F1" stroke="#4A2E1B" strokeWidth="2.2" />
      {/* Blister foil tray */}
      <rect x="14" y="18" width="162" height="64" rx="12" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2" />

      {Array.from({ length: slots }).map((_, idx) => {
        const colW = 148 / slots;
        const cx = 21 + colW * idx + colW / 2;
        const cy = 50;
        const isFull = idx < fullCount;
        const isHalf = idx === fullCount && hasHalf;

        return (
          <g key={idx}>
            {/* Empty blister pocket */}
            <circle
              cx={cx}
              cy={cy}
              r="14"
              fill="#EFE4D2"
              stroke="#4A2E1B"
              strokeOpacity="0.35"
              strokeWidth="1.6"
            />
            {isFull && (
              <g>
                <circle cx={cx} cy={cy} r="11.5" fill="#5D9A86" stroke="#4A2E1B" strokeWidth="2" />
                <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} stroke="#EBF3F1" strokeWidth="1.6" strokeLinecap="round" />
                <path d={`M${cx - 6} ${cy - 5}A7 7 0 0 1 ${cx + 3} ${cy - 7}`} stroke="#B5DFCF" strokeWidth="1.6" strokeLinecap="round" />
              </g>
            )}
            {isHalf && (
              <g>
                <path
                  d={`M${cx} ${cy - 11.5}A11.5 11.5 0 0 0 ${cx} ${cy + 11.5}Z`}
                  fill="#D69632"
                  stroke="#4A2E1B"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <line x1={cx} y1={cy - 11.5} x2={cx} y2={cy + 11.5} stroke="#4A2E1B" strokeWidth="2" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function DosisMiniGame({ difficulty, onFinish }: Props) {
  const cfg = DOSIS_DIFFICULTY_CONFIG[difficulty];

  const questions = useMemo<DosisQuestion[]>(() => {
    const pool = DOSIS_QUESTIONS.filter((q) => q.difficulty === difficulty);
    return shuffle(pool).slice(0, cfg.count);
  }, [cfg.count, difficulty]);

  const [qIdx, setQIdx] = useState(0);
  const [value, setValue] = useState(0);
  const [timeLeft, setTimeLeft] = useState(cfg.totalTimeSec);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [locked, setLocked] = useState(false);
  const finishedRef = useRef(false);

  const current = questions[qIdx];

  const conclude = (finalCorrect: number, remainingSec: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const total = questions.length;
    const accuracyPct = Math.round((finalCorrect / Math.max(1, total)) * 100);
    const speedBonus = finalCorrect === total ? Math.min(8, Math.round((remainingSec / cfg.totalTimeSec) * 8)) : 0;
    const score = Math.min(100, Math.round(accuracyPct + speedBonus));
    const grade = computePracticumGrade(score);
    soundFX.playPracticumGrade(grade);
    onFinish({
      mode: 'dosis',
      difficulty,
      score,
      accuracyPct,
      grade,
      summaryLine: `${finalCorrect} dari ${total} resep simulasi ditakar tepat!`,
      detailStats: `Akurasi ${accuracyPct}% · sisa waktu ${remainingSec} dtk`,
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
      conclude(correctCount, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  if (!current) return null;

  const adjustValue = (delta: number) => {
    if (locked) return;
    soundFX.tap();
    setValue((prev) => {
      const next = Math.max(current.min, Math.min(current.max, Number((prev + delta).toFixed(2))));
      return next;
    });
  };

  const handleConfirm = () => {
    if (locked || finishedRef.current) return;
    setLocked(true);
    const isRight = Math.abs(value - current.answer) < 0.05;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;

    if (isRight) {
      soundFX.playCprHit('tepat');
      setCorrectCount(nextCorrect);
      setFeedback({ ok: true, text: `Tepat! ${current.explanation}` });
    } else {
      soundFX.playCprHit('meleset');
      setFeedback({
        ok: false,
        text: `Kurang pas (jawaban tepat: ${current.answer} ${current.unit}). ${current.explanation}`,
      });
    }

    window.setTimeout(() => {
      if (qIdx + 1 >= questions.length) {
        conclude(nextCorrect, timeLeft);
      } else {
        setQIdx((i) => i + 1);
        setValue(0);
        setFeedback(null);
        setLocked(false);
      }
    }, isRight ? 850 : 1350);
  };

  const quickPresets =
    current.kind === 'syrup'
      ? current.step === 5
        ? [5, 10, 15, 20]
        : [5, 7.5, 10, 12.5, 15]
      : current.step === 1
        ? [1, 2, 3, 4]
        : [0.5, 1, 1.5, 2, 2.5];

  return (
    <div className="space-y-3">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#204542]">
          Resep {qIdx + 1}/{questions.length} · <span className="text-[#6E5340] font-semibold">Simulasi Fiksi</span>
        </span>
        <div
          className={`flex items-center gap-1 font-bold px-2.5 py-1 rounded-xl border ${
            timeLeft <= 12
              ? 'bg-[#FCE8E6] border-[#C85346] text-[#8E2A20]'
              : 'bg-[#FFF8EC] border-[#4A2E1B]/25 text-[#4A2E1B]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{timeLeft} dtk</span>
        </div>
      </div>

      <div className="grid grid-cols-1 landscape:grid-cols-2 sm:grid-cols-2 gap-3 items-start">
        {/* Left: Prescription Card + Interactive Visual */}
        <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#4D7C78]/70 p-3 space-y-2.5">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#3F7D6A]">
              {current.patientLabel}
            </div>
            <div className="font-display font-bold text-[13.5px] text-[#3E2414] leading-snug mt-0.5">
              {current.prescriptionTitle}
            </div>
            <div className="text-[11px] text-[#5E4230] mt-0.5">{current.stockNote}</div>
          </div>

          {current.kind === 'syrup' ? (
            <SyrupCupSvg valueMl={value} maxMl={current.max} />
          ) : (
            <TabletStripSvg valueTabs={value} maxTabs={current.max} />
          )}

          {feedback && (
            <div
              className={`rounded-xl px-3 py-2 text-[11.5px] font-semibold border ${
                feedback.ok
                  ? 'bg-[#E5F2EB] border-[#3F7D6A] text-[#1F463B]'
                  : 'bg-[#FCE8E6] border-[#C85346] text-[#7A2018]'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        {/* Right: Tactile Controls */}
        <div className="rounded-2xl bg-[#F3E9D8] border border-[#4A2E1B]/20 p-3 space-y-3">
          <p className="text-xs font-semibold text-[#4A2E1B] leading-snug">{current.instruction}</p>

          {/* Large Value Readout + Stepper */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={locked || value <= current.min}
              onClick={() => adjustValue(-current.step)}
              className="w-12 h-12 rounded-2xl bg-[#FFFDF8] hover:bg-[#FAF0E0] border-2 border-[#4A2E1B] flex items-center justify-center text-[#3E2414] active:scale-95 disabled:opacity-45 shrink-0"
              aria-label="Kurangi takaran"
            >
              <Minus className="w-5 h-5" />
            </button>

            <div className="flex-1 text-center rounded-2xl bg-[#FFFDF8] border-2 border-[#3F7D6A]/60 py-2 px-3">
              <div className="font-display font-extrabold text-xl text-[#1F463B] leading-none">
                {value} <span className="text-sm font-bold">{current.unit}</span>
              </div>
              <div className="text-[10px] text-[#6A503E] mt-0.5">
                Langkah ±{current.step} {current.unit}
              </div>
            </div>

            <button
              type="button"
              disabled={locked || value >= current.max}
              onClick={() => adjustValue(current.step)}
              className="w-12 h-12 rounded-2xl bg-[#FFFDF8] hover:bg-[#FAF0E0] border-2 border-[#4A2E1B] flex items-center justify-center text-[#3E2414] active:scale-95 disabled:opacity-45 shrink-0"
              aria-label="Tambah takaran"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {/* Smooth Slider for Syrup */}
          {current.kind === 'syrup' && (
            <div className="space-y-1">
              <input
                type="range"
                min={current.min}
                max={current.max}
                step={current.step}
                value={value}
                disabled={locked}
                onChange={(e) => setValue(Number(e.target.value))}
                className="w-full accent-[#3F7D6A] h-2 cursor-pointer"
                aria-label="Geser level gelas takar sirup"
              />
              <div className="flex justify-between text-[10px] font-bold text-[#6B503D]">
                <span>0 ml</span>
                <span>10 ml</span>
                <span>{current.max} ml</span>
              </div>
            </div>
          )}

          {/* Quick-tap preset buttons */}
          <div className="flex flex-wrap gap-1.5">
            {quickPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={locked}
                onClick={() => {
                  soundFX.tap();
                  setValue(preset);
                }}
                className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold border transition-colors ${
                  Math.abs(value - preset) < 0.05
                    ? 'bg-[#3F7D6A] text-white border-[#275547]'
                    : 'bg-[#FFFDF8] text-[#4A2E1B] border-[#4A2E1B]/25 hover:bg-[#F8EFE2]'
                }`}
              >
                {preset} {current.unit}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={locked}
            onClick={handleConfirm}
            className="w-full min-h-[46px] rounded-2xl bg-[#3F7D6A] hover:bg-[#326656] active:scale-[0.985] text-white font-display font-bold text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-55 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Konfirmasi Takaran</span>
          </button>
        </div>
      </div>
    </div>
  );
}
