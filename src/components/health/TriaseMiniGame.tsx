import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Flame, ShieldAlert } from 'lucide-react';
import {
  computePracticumGrade,
  TRIASE_CASES,
  TRIASE_DIFFICULTY_CONFIG,
  TRIASE_PRIORITY_META,
  type TriaseCase,
  type TriasePriority,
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

function TriaseHeaderArt() {
  return (
    <svg viewBox="0 0 112 52" fill="none" className="w-24 h-11 shrink-0" aria-hidden="true">
      {/* Clipboard */}
      <rect x="4" y="8" width="44" height="40" rx="7" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2.1" />
      <rect x="16" y="4" width="20" height="7" rx="2.5" fill="#B57A50" stroke="#4A2E1B" strokeWidth="1.8" />
      <rect x="10" y="16" width="8" height="6" rx="1.6" fill="#C85346" stroke="#4A2E1B" strokeWidth="1.2" />
      <line x1="22" y1="19" x2="41" y2="19" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />
      <rect x="10" y="25" width="8" height="6" rx="1.6" fill="#D69632" stroke="#4A2E1B" strokeWidth="1.2" />
      <line x1="22" y1="28" x2="41" y2="28" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />
      <rect x="10" y="34" width="8" height="6" rx="1.6" fill="#46866A" stroke="#4A2E1B" strokeWidth="1.2" />
      <line x1="22" y1="37" x2="41" y2="37" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />
      {/* P3K Kit */}
      <path d="M72 16V13C72 11.3 73.3 10 75 10H87C88.7 10 90 11.3 90 13V16" stroke="#4A2E1B" strokeWidth="2.2" />
      <rect x="57" y="16" width="48" height="32" rx="7" fill="#FFFDF8" stroke="#4A2E1B" strokeWidth="2.2" />
      <rect x="57" y="40" width="48" height="8" rx="3" fill="#EBDAC4" />
      <rect x="57" y="16" width="48" height="32" rx="7" stroke="#4A2E1B" strokeWidth="2.2" />
      <rect x="78" y="22" width="6" height="18" rx="1.6" fill="#C85346" />
      <rect x="72" y="28" width="18" height="6" rx="1.6" fill="#C85346" />
    </svg>
  );
}

export function TriaseMiniGame({ difficulty, onFinish }: Props) {
  const cfg = TRIASE_DIFFICULTY_CONFIG[difficulty];

  const queue = useMemo<TriaseCase[]>(() => {
    const allowed = cfg.includeAbu
      ? TRIASE_CASES
      : TRIASE_CASES.filter((c) => c.priority !== 'abu');
    // Ensure balanced mix across priorities
    const byP: Record<TriasePriority, TriaseCase[]> = {
      merah: shuffle(allowed.filter((c) => c.priority === 'merah')),
      kuning: shuffle(allowed.filter((c) => c.priority === 'kuning')),
      hijau: shuffle(allowed.filter((c) => c.priority === 'hijau')),
      abu: shuffle(allowed.filter((c) => c.priority === 'abu')),
    };
    const picked: TriaseCase[] = [];
    const order: TriasePriority[] = cfg.includeAbu
      ? ['merah', 'kuning', 'hijau', 'abu']
      : ['merah', 'kuning', 'hijau'];
    let idx = 0;
    while (picked.length < cfg.count) {
      const p = order[idx % order.length];
      const item = byP[p].shift();
      if (item) picked.push(item);
      else {
        const rest = shuffle(allowed.filter((c) => !picked.includes(c)));
        if (rest.length === 0) break;
        picked.push(rest[0]);
      }
      idx++;
    }
    return shuffle(picked);
  }, [cfg.count, cfg.includeAbu]);

  const [caseIdx, setCaseIdx] = useState(0);
  const [cardTime, setCardTime] = useState(cfg.secPerPatient);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [comboBonus, setComboBonus] = useState(0);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    expected: TriasePriority;
  } | null>(null);
  const [locked, setLocked] = useState(false);
  const finishedRef = useRef(false);

  const currentCase = queue[caseIdx];

  const conclude = (finalCorrect: number, finalBestStreak: number, finalComboBonus: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const total = queue.length;
    const accuracyPct = Math.round((finalCorrect / Math.max(1, total)) * 100);
    const score = Math.min(100, Math.round(accuracyPct + finalComboBonus));
    const grade = computePracticumGrade(score);
    soundFX.playPracticumGrade(grade);
    onFinish({
      mode: 'triase',
      difficulty,
      score,
      accuracyPct,
      grade,
      summaryLine: `${finalCorrect} dari ${total} pasien dipilah dengan tepat!`,
      detailStats: `Akurasi ${accuracyPct}% · Combo maks ${finalBestStreak}×`,
    });
  };

  const advanceNext = (nextCorrect: number, nextBestStreak: number, nextComboBonus: number) => {
    if (caseIdx + 1 >= queue.length) {
      conclude(nextCorrect, nextBestStreak, nextComboBonus);
      return;
    }
    setCaseIdx((i) => i + 1);
    setCardTime(cfg.secPerPatient);
    setFeedback(null);
    setLocked(false);
  };

  // Per-patient smooth timer (ticks every 100ms)
  useEffect(() => {
    if (locked || finishedRef.current) return;
    const id = window.setInterval(() => {
      setCardTime((prev) => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(1)));
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [locked, caseIdx]);

  useEffect(() => {
    if (cardTime <= 0 && !locked && currentCase && !finishedRef.current) {
      setLocked(true);
      soundFX.playCprHit('meleset');
      setStreak(0);
      setFeedback({
        ok: false,
        text: `Waktu habis! Seharusnya ${TRIASE_PRIORITY_META[currentCase.priority].label}.`,
        expected: currentCase.priority,
      });
      const t = window.setTimeout(() => advanceNext(correctCount, bestStreak, comboBonus), 950);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardTime, locked]);

  const handleSelectPriority = (choice: TriasePriority) => {
    if (locked || !currentCase || finishedRef.current) return;
    setLocked(true);
    const isRight = choice === currentCase.priority;

    let nextCorrect = correctCount;
    let nextStreak = 0;
    let nextBestStreak = bestStreak;
    let nextComboBonus = comboBonus;

    if (isRight) {
      soundFX.playCprHit('tepat');
      nextCorrect += 1;
      nextStreak = streak + 1;
      nextBestStreak = Math.max(bestStreak, nextStreak);
      if (difficulty === 'lanjut' && nextStreak >= 3) {
        nextComboBonus = Math.min(10, comboBonus + 2);
      }
      setCorrectCount(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setComboBonus(nextComboBonus);
      setFeedback({
        ok: true,
        text:
          difficulty === 'lanjut' && nextStreak >= 3
            ? `Tepat! Combo ${nextStreak}× (+Bonus)`
            : `Tepat! ${currentCase.reason}`,
        expected: currentCase.priority,
      });
    } else {
      soundFX.playCprHit('meleset');
      setStreak(0);
      setFeedback({
        ok: false,
        text: `Kurang tepat — seharusnya ${TRIASE_PRIORITY_META[currentCase.priority].label}. ${currentCase.reason}`,
        expected: currentCase.priority,
      });
    }

    window.setTimeout(() => {
      advanceNext(nextCorrect, nextBestStreak, nextComboBonus);
    }, isRight ? 720 : 1150);
  };

  if (!currentCase) return null;

  const pctTime = Math.max(0, Math.min(100, (cardTime / cfg.secPerPatient) * 100));
  const buttons: TriasePriority[] = ['merah', 'kuning', 'hijau', 'abu'];

  return (
    <div className="space-y-3">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-bold text-[#4A2E1B]">
          <span>
            Pasien {caseIdx + 1}/{queue.length}
          </span>
          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FCEBD5] border border-[#C96B36]/50 text-[#9A471A] text-[10.5px]">
              <Flame className="w-3 h-3" /> {streak}× Beruntun
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 font-bold text-[#5C3D2B]">
          <Clock className="w-3.5 h-3.5 text-[#C96A2B]" />
          <span>{cardTime.toFixed(1)} dtk</span>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div className="h-2 w-full rounded-full bg-[#E8DAC5] overflow-hidden border border-[#4A2E1B]/15">
        <div
          className={`h-full transition-all duration-100 ${
            pctTime <= 28 ? 'bg-[#C85346]' : pctTime <= 55 ? 'bg-[#D69632]' : 'bg-[#3F7D6A]'
          }`}
          style={{ width: `${pctTime}%` }}
        />
      </div>

      <div className="grid grid-cols-1 landscape:grid-cols-2 sm:grid-cols-2 gap-3 items-start">
        {/* Patient Complaint Card */}
        <div
          key={currentCase.id}
          className="rounded-2xl bg-[#FFFDF8] border-2 border-[#4A2E1B] p-3.5 shadow-sm space-y-2.5 animate-[fadeIn_0.22s_ease-out]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#9A471A]">
                Kartu Triase Masuk
              </div>
              <div className="font-display font-bold text-sm text-[#3E2414]">
                {currentCase.patientTag}
              </div>
            </div>
            <TriaseHeaderArt />
          </div>

          <p className="text-[12.5px] leading-relaxed text-[#3E2414] bg-[#FBF4E7] border border-[#4A2E1B]/15 rounded-xl p-2.5">
            {currentCase.symptom}
          </p>

          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#2E594B]">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-[#3F7D6A]" />
            <span>{currentCase.vitalBadge}</span>
          </div>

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

        {/* 4 Priority Color Tabs */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-[#5C3D2B]">
            Ketuk Prioritas Papan Triase:
          </div>
          <div className="grid grid-cols-1 gap-2">
            {buttons.map((priority) => {
              const meta = TRIASE_PRIORITY_META[priority];
              const isExpectedReveal = feedback && feedback.expected === priority;
              return (
                <button
                  key={priority}
                  type="button"
                  disabled={locked}
                  onClick={() => handleSelectPriority(priority)}
                  className={`w-full min-h-[50px] px-3.5 py-2 rounded-2xl border-2 text-left transition-all flex items-center gap-3 active:scale-[0.98] ${
                    isExpectedReveal
                      ? `${meta.activeBg} text-white border-[#4A2E1B] shadow-md`
                      : `${meta.bg} ${meta.border} ${meta.text} hover:brightness-[0.97] shadow-sm`
                  } ${locked && !isExpectedReveal ? 'opacity-65' : ''}`}
                >
                  <span
                    className="w-5 h-5 rounded-full border-2 border-[#4A2E1B] shrink-0"
                    style={{ backgroundColor: isExpectedReveal ? '#FFF8EC' : meta.dot }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-bold text-sm leading-tight">
                      {meta.label}
                    </div>
                    <div
                      className={`text-[11px] leading-tight ${
                        isExpectedReveal ? 'text-[#FFF8EC]/90' : 'opacity-85'
                      }`}
                    >
                      {meta.shortDesc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
