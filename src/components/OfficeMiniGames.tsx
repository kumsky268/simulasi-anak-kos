import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flame, X, XCircle } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import {
  getOfficeRankScaling,
  OFFICE_CONTENT_BANKS,
  OFFICE_CONTENT_PACK_META,
  OFFICE_MINIGAME_META,
  type OfficeContentPackId,
  type OfficeMiniGameEngineId,
} from '../game/data/officeMiniGames';
import type { MiniGamePerformance } from '../game/state/GameStore';
import { MiniGameTutorialGate } from './MiniGameTutorialGate';

export interface OfficeMiniGameModalProps {
  engineId: OfficeMiniGameEngineId;
  contentPack?: OfficeContentPackId;
  careerLevel?: number;
  sessionLabel?: string;
  jobTitle?: string;
  seed?: number;
  onFinish: (perf: MiniGamePerformance & { officeEngine: OfficeMiniGameEngineId; rawScore: number }) => void;
  onCancel: () => void;
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = Math.abs(Math.floor(seed)) || 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = nextRand() % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function scoreToGrade(score: number): 'A' | 'B' | 'C' {
  if (score >= 82) return 'A';
  if (score >= 58) return 'B';
  return 'C';
}

interface InnerProps {
  engineId: OfficeMiniGameEngineId;
  contentPack: OfficeContentPackId;
  careerLevel: number;
  sessionLabel: string;
  jobTitle: string;
  seed: number;
  onFinish: (perf: MiniGamePerformance & { officeEngine: OfficeMiniGameEngineId; rawScore: number }) => void;
  onCancel: () => void;
}

function OfficeMiniGameInner({
  engineId,
  contentPack,
  careerLevel,
  sessionLabel,
  jobTitle,
  seed,
  onFinish,
  onCancel,
}: InnerProps) {
  const meta = OFFICE_MINIGAME_META[engineId];
  const packMeta = OFFICE_CONTENT_PACK_META[contentPack];
  const bank = OFFICE_CONTENT_BANKS[contentPack];
  const scaling = useMemo(() => getOfficeRankScaling(careerLevel), [careerLevel]);
  const [timeLeft, setTimeLeft] = useState(scaling.durationSeconds);
  const [index, setIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finishedScore, setFinishedScore] = useState<number | null>(null);

  // Sequence engine local picks
  const [seqPicked, setSeqPicked] = useState<number[]>([]);
  const advanceTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const triagePool = useMemo(
    () => deterministicShuffle(bank.triage, seed + 1).slice(0, Math.min(scaling.targetItems, bank.triage.length)),
    [bank.triage, seed, scaling.targetItems]
  );
  const kanbanPool = useMemo(
    () => deterministicShuffle(bank.kanban, seed + 2).slice(0, Math.min(scaling.targetItems, bank.kanban.length)),
    [bank.kanban, seed, scaling.targetItems]
  );
  const spotPool = useMemo(
    () => deterministicShuffle(bank.spot_error, seed + 3).slice(0, Math.min(scaling.targetItems, bank.spot_error.length)),
    [bank.spot_error, seed, scaling.targetItems]
  );
  const seqPool = useMemo(
    () => deterministicShuffle(bank.sequence, seed + 4).slice(0, Math.min(scaling.targetItems, bank.sequence.length)),
    [bank.sequence, seed, scaling.targetItems]
  );
  const chatPool = useMemo(
    () => deterministicShuffle(bank.boss_chat, seed + 5).slice(0, Math.min(scaling.targetItems, bank.boss_chat.length)),
    [bank.boss_chat, seed, scaling.targetItems]
  );

  const totalRounds =
    engineId === 'triage'
      ? triagePool.length
      : engineId === 'kanban'
        ? kanbanPool.length
        : engineId === 'spot_error'
          ? spotPool.length
          : engineId === 'sequence'
            ? seqPool.length
            : chatPool.length;

  const currentSeqItem = seqPool[Math.min(index, seqPool.length - 1)];
  const shuffledSeqOptions = useMemo(() => {
    if (engineId !== 'sequence' || !currentSeqItem) return [];
    const indexed = currentSeqItem.steps.map((text, correctIdx) => ({ text, correctIdx }));
    return deterministicShuffle(indexed, seed + index * 17 + 9);
  }, [engineId, currentSeqItem, seed, index]);

  const finishGame = (accPoints: number, count: number) => {
    const avg = count > 0 ? Math.round(accPoints / Math.max(totalRounds, count)) : 0;
    const clamped = Math.max(0, Math.min(100, avg));
    setFinishedScore(clamped);
    soundFX.coin();
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  // Internal countdown timer (independent of world clock auto-pause)
  useEffect(() => {
    if (finishedScore !== null) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [finishedScore]);

  useEffect(() => {
    if (timeLeft === 0 && finishedScore === null) {
      finishGame(totalPoints, answeredCount);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, finishedScore]);

  const advanceRound = (ok: boolean, pointsEarned: number, text: string) => {
    if (feedback || finishedScore !== null) return;
    if (ok) soundFX.coin();
    else soundFX.tap();

    const nextCombo = ok ? combo + 1 : 0;
    const comboBonus = ok && nextCombo >= 2 ? Math.min(10, (nextCombo - 1) * 3) : 0;
    const nextPoints = totalPoints + Math.min(100, pointsEarned + comboBonus);
    const nextAnswered = answeredCount + 1;

    setCombo(nextCombo);
    setBestCombo((b) => Math.max(b, nextCombo));
    setTotalPoints(nextPoints);
    setAnsweredCount(nextAnswered);
    setFeedback({ ok, text });

    if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return;
      setFeedback(null);
      setSeqPicked([]);
      if (index + 1 >= totalRounds) {
        finishGame(nextPoints, nextAnswered);
      } else {
        setIndex((i) => i + 1);
      }
    }, 520);
  };

  if (finishedScore !== null) {
    const grade = scoreToGrade(finishedScore);
    return (
      <div className="w-full h-full flex flex-col justify-between p-4 gap-3 bg-[#FBF4E7] text-[#3E2618]">
        <div className="flex items-center justify-between border-b border-[#4A3123]/15 pb-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#4A5D6E]">
              {sessionLabel} · {meta.label}
            </p>
            <h3 className="font-display font-bold text-base truncate">{jobTitle}</h3>
          </div>
          <span
            className={`px-3 py-1 rounded-full font-display font-bold text-sm border shrink-0 ${
              grade === 'A'
                ? 'bg-[#DFF2E5] text-[#235734] border-[#3C7A52]/40'
                : grade === 'B'
                  ? 'bg-[#FFF3CC] text-[#9A5B06] border-[#E5AE3C]/50'
                  : 'bg-[#FBE7E4] text-[#9A3024] border-[#C85343]/35'
            }`}
          >
            KPI {finishedScore} · {grade}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12">
            <div className="font-display font-bold text-lg tabular-nums">{finishedScore}</div>
            <div className="text-[10px] text-[#7A543E]">Skor KPI</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12">
            <div className="font-display font-bold text-lg tabular-nums">
              {answeredCount}/{totalRounds}
            </div>
            <div className="text-[10px] text-[#7A543E]">Selesai</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12">
            <div className="font-display font-bold text-lg text-[#C96B36] tabular-nums">
              {bestCombo}×
            </div>
            <div className="text-[10px] text-[#7A543E]">Best Combo</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.tap();
            onFinish({
              grade,
              scoreLabel: `${meta.label} · KPI ${finishedScore}/100 · Combo ${bestCombo}×`,
              officeEngine: engineId,
              rawScore: finishedScore,
            });
          }}
          className="w-full min-h-[46px] py-2.5 rounded-xl bg-[#3F7A53] hover:bg-[#356947] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm transition-transform cursor-pointer"
        >
          Simpan Hasil &amp; Lanjut
        </button>
      </div>
    );
  }

  return (
    <div className="w-full h-full max-h-[96dvh] flex flex-col overflow-hidden bg-[#FBF4E7] text-[#3E2618] select-none">
      {/* Compact Header */}
      <div
        className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2 ${meta.accentBg} text-white`}
      >
        <div className="min-w-0 flex items-center gap-2">
          <span className="text-base shrink-0">{meta.emoji}</span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/80 leading-none truncate">
              {sessionLabel} · {packMeta.shortLabel} Lv.{careerLevel} · {index + 1}/{totalRounds}
            </p>
            <h3 className="font-display font-bold text-sm leading-tight truncate">{meta.label}</h3>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {combo >= 2 && (
            <span className="px-2 py-0.5 rounded-full bg-[#FBBF24] text-[#3E2618] text-[10px] font-extrabold flex items-center gap-0.5">
              <Flame className="w-3 h-3" /> {combo}×
            </span>
          )}
          <span className="px-2 py-0.5 rounded-full bg-black/25 text-xs font-bold tabular-nums flex items-center gap-1">
            <Clock className="w-3 h-3" /> {timeLeft}d
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer"
            aria-label="Batal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Body — Zero-scroll flex container */}
      <div className="flex-1 min-h-0 p-3 [@media(orientation:landscape)_and_(max-height:520px)]:p-2 flex flex-col justify-center gap-2.5 overflow-hidden">
        {feedback && (
          <div
            className={`shrink-0 px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              feedback.ok
                ? 'bg-[#DFF2E5] border-[#3C7A52]/40 text-[#235734]'
                : 'bg-[#FBE7E4] border-[#C85343]/40 text-[#9A3024]'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{feedback.text}</span>
          </div>
        )}

        {/* ENGINE 1: TRIAGE */}
        {engineId === 'triage' && (() => {
          const item = triagePool[Math.min(index, triagePool.length - 1)];
          return (
            <div className="flex-1 min-h-0 flex flex-col justify-center gap-3">
              <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#365775]/25 shadow-xs space-y-1.5">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#E5F0FA] text-[#1E4F7A] text-[10px] font-bold">
                  Dari: {item.sender}
                </span>
                <p className="font-display font-bold text-base leading-snug text-[#2D1D14]">
                  {item.title}
                </p>
                <p className="text-xs text-[#6D4832] leading-relaxed">{item.detail}</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() =>
                    advanceRound(
                      !item.shouldApprove,
                      !item.shouldApprove ? 100 : 10,
                      !item.shouldApprove ? `Tepat! ${item.reason}` : `Kurang tepat: ${item.reason}`
                    )
                  }
                  className="min-h-[50px] rounded-xl bg-[#C85343] hover:bg-[#AD4435] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm cursor-pointer disabled:opacity-60"
                >
                  Tolak
                </button>
                <button
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() =>
                    advanceRound(
                      item.shouldApprove,
                      item.shouldApprove ? 100 : 10,
                      item.shouldApprove ? `Tepat! ${item.reason}` : `Kurang tepat: ${item.reason}`
                    )
                  }
                  className="min-h-[50px] rounded-xl bg-[#3F7A53] hover:bg-[#326443] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm cursor-pointer disabled:opacity-60"
                >
                  Setujui
                </button>
              </div>
            </div>
          );
        })()}

        {/* ENGINE 2: KANBAN */}
        {engineId === 'kanban' && (() => {
          const item = kanbanPool[Math.min(index, kanbanPool.length - 1)];
          return (
            <div className="flex-1 min-h-0 flex flex-col justify-center gap-3">
              <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#4E7A5B]/25 shadow-xs space-y-1.5">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#E5F4E9] text-[#2F6842] text-[10px] font-bold">
                  #{item.tag}
                </span>
                <p className="font-display font-bold text-sm sm:text-base leading-snug text-[#2D1D14]">
                  {item.ticket}
                </p>
              </div>
              <div
                className={`grid gap-2 shrink-0 ${
                  item.columns.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                }`}
              >
                {item.columns.map((col) => (
                  <button
                    key={col}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const ok = col === item.correctColumn;
                      advanceRound(
                        ok,
                        ok ? 100 : 15,
                        ok ? `Masuk kolom ${col}!` : `Seharusnya: ${item.correctColumn}`
                      );
                    }}
                    className="min-h-[46px] px-2 py-2 rounded-xl bg-[#F4E7D1] hover:bg-[#E8D5B6] active:scale-[0.98] border border-[#4A3123]/20 text-[11px] font-extrabold text-[#3E2618] leading-tight cursor-pointer disabled:opacity-60"
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ENGINE 3: SPOT ERROR */}
        {engineId === 'spot_error' && (() => {
          const item = spotPool[Math.min(index, spotPool.length - 1)];
          return (
            <div className="flex-1 min-h-0 flex flex-col justify-center gap-2">
              <p className="text-xs font-extrabold text-[#9A4B16] truncate">
                {item.title} — Ketuk baris yang salah:
              </p>
              <div className="space-y-1.5">
                {item.lines.map((line, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const ok = i === item.errorIndex;
                      advanceRound(
                        ok,
                        ok ? 100 : 10,
                        ok ? `Jeli! ${item.hint}` : `Bukan baris itu. ${item.hint}`
                      );
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FFFDF8] hover:bg-[#FCEAD9] active:scale-[0.99] border border-[#4A3123]/20 text-left text-xs font-semibold text-[#3E2618] cursor-pointer disabled:opacity-60"
                  >
                    <span className="text-[#9A4B16] font-extrabold mr-1.5">{i + 1}.</span>
                    {line}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ENGINE 4: SEQUENCE */}
        {engineId === 'sequence' && currentSeqItem && (
          <div className="flex-1 min-h-0 flex flex-col justify-center gap-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#5E548E]">
              <span className="truncate">{currentSeqItem.title}</span>
              <span className="shrink-0 tabular-nums">
                {seqPicked.length}/{currentSeqItem.steps.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {shuffledSeqOptions.map((opt) => {
                const pickedOrder = seqPicked.indexOf(opt.correctIdx);
                const isPicked = pickedOrder !== -1;
                return (
                  <button
                    key={opt.correctIdx}
                    type="button"
                    disabled={Boolean(feedback) || isPicked}
                    onClick={() => {
                      soundFX.tap();
                      const expected = seqPicked.length;
                      if (opt.correctIdx !== expected) {
                        advanceRound(
                          false,
                          20,
                          `Urutan keliru! Mulai dari: "${currentSeqItem.steps[0]}"`
                        );
                        return;
                      }
                      const nextPicked = [...seqPicked, opt.correctIdx];
                      setSeqPicked(nextPicked);
                      if (nextPicked.length === currentSeqItem.steps.length) {
                        advanceRound(true, 100, 'Urutan SOP tepat sempurna!');
                      }
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isPicked
                        ? 'bg-[#E5F4E9] border-[#3C7A52]/40 text-[#235734]'
                        : 'bg-[#FFFDF8] hover:bg-[#EFEAF8] border-[#4A3123]/20 text-[#3E2618]'
                    }`}
                  >
                    <span className="truncate">{opt.text}</span>
                    {isPicked && (
                      <span className="w-5 h-5 rounded-full bg-[#3C7A52] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                        {pickedOrder + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ENGINE 5: BOSS CHAT */}
        {engineId === 'boss_chat' && (() => {
          const item = chatPool[Math.min(index, chatPool.length - 1)];
          return (
            <div className="flex-1 min-h-0 flex flex-col justify-center gap-2">
              <div className="p-3 rounded-2xl bg-[#EBF4FA] border border-[#2C6E7F]/30 space-y-0.5">
                <p className="text-[10px] font-extrabold text-[#2C6E7F]">
                  {item.senderName} · {item.senderRole}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold leading-snug text-[#1C3540]">
                  &ldquo;{item.message}&rdquo;
                </p>
              </div>
              <div className="space-y-1.5">
                {item.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() =>
                      advanceRound(opt.score >= 80, opt.score, opt.reply)
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FFFDF8] hover:bg-[#E1F1F5] active:scale-[0.99] border border-[#2C6E7F]/25 text-left text-[11.5px] font-semibold leading-snug text-[#2D1D14] cursor-pointer disabled:opacity-60"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Compact Footer */}
      <div className="shrink-0 px-3 py-1.5 bg-[#EFE0C7] border-t border-[#4A3123]/12 text-[10.5px] text-[#6D4832] text-center truncate">
        {meta.instruction}
      </div>
    </div>
  );
}

export function OfficeMiniGames({
  engineId,
  contentPack = 'manajemen',
  careerLevel = 1,
  sessionLabel = 'Sesi Kantor',
  jobTitle = 'Nawa Corp',
  seed = 1,
  onFinish,
  onCancel,
}: OfficeMiniGameModalProps) {
  const meta = OFFICE_MINIGAME_META[engineId];
  return (
    <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-3">
      <div className="sak-minigame-card w-full max-w-[460px] max-h-[95dvh] bg-[#FBF4E7] border-2 border-[#4A2E1B] rounded-2xl shadow-2xl overflow-hidden text-[#4A2E1B] flex flex-col">
        <MiniGameTutorialGate tutorialId={meta.tutorialId} onCancel={onCancel}>
          <OfficeMiniGameInner
            engineId={engineId}
            contentPack={contentPack}
            careerLevel={careerLevel}
            sessionLabel={sessionLabel}
            jobTitle={jobTitle}
            seed={seed}
            onFinish={onFinish}
            onCancel={onCancel}
          />
        </MiniGameTutorialGate>
      </div>
    </div>
  );
}
