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
  onFinish: (
    perf: MiniGamePerformance & { officeEngine: OfficeMiniGameEngineId; rawScore: number }
  ) => void;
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

const NODE_CORNERS: Array<{ x: number; y: number }> = [
  { x: 25, y: 27 },
  { x: 75, y: 27 },
  { x: 25, y: 73 },
  { x: 75, y: 73 },
];

const BIN_COLORS = [
  'bg-[#C85343] hover:bg-[#B04435] shadow-[0_3px_0_#8F3326]',
  'bg-[#365775] hover:bg-[#2B465F] shadow-[0_3px_0_#21374B]',
  'bg-[#C97A2B] hover:bg-[#B06720] shadow-[0_3px_0_#8F5216]',
];

const BIN_EMOJIS: Record<string, string> = {
  Bug: '🐛',
  Feature: '✨',
  Server: '🖥️',
  Finance: '💰',
  HR: '👥',
  Operasional: '📦',
  'Feed/Copy': '📝',
  'Reels/Video': '🎬',
  'Press Release': '📰',
  Sosmed: '📱',
  Cetak: '🖨️',
  'Brand Asset': '🏷️',
};

interface InnerProps {
  engineId: OfficeMiniGameEngineId;
  contentPack: OfficeContentPackId;
  careerLevel: number;
  sessionLabel: string;
  jobTitle: string;
  seed: number;
  onFinish: (
    perf: MiniGamePerformance & { officeEngine: OfficeMiniGameEngineId; rawScore: number }
  ) => void;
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
  const [shaking, setShaking] = useState(false);

  // Stempel stamp overlay
  const [stampState, setStampState] = useState<'none' | 'ok' | 'no'>('none');

  // Conveyor belt drop Y (percentage)
  const [beltY, setBeltY] = useState(5);
  const beltYRef = useRef(5);
  const rafRef = useRef<number | null>(null);

  // Glitch / Wasap per-round countdown bar (0..100)
  const [roundBar, setRoundBar] = useState(100);
  const [chatTyping, setChatTyping] = useState(false);
  const [lastPlayerReply, setLastPlayerReply] = useState<string | null>(null);

  // Sequence node picks
  const [seqPicked, setSeqPicked] = useState<number[]>([]);

  const advanceTimerRef = useRef<number | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const shakeTimersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);

  const triagePool = useMemo(
    () =>
      deterministicShuffle(bank.triage, seed + 1).slice(
        0,
        Math.min(scaling.targetItems, bank.triage.length)
      ),
    [bank.triage, seed, scaling.targetItems]
  );
  const kanbanPool = useMemo(
    () =>
      deterministicShuffle(bank.kanban, seed + 2).slice(
        0,
        Math.min(scaling.targetItems, bank.kanban.length)
      ),
    [bank.kanban, seed, scaling.targetItems]
  );
  const spotPool = useMemo(
    () =>
      deterministicShuffle(bank.spot_error, seed + 3).slice(
        0,
        Math.min(scaling.targetItems, bank.spot_error.length)
      ),
    [bank.spot_error, seed, scaling.targetItems]
  );
  const seqPool = useMemo(
    () =>
      deterministicShuffle(bank.sequence, seed + 4).slice(
        0,
        Math.min(scaling.targetItems, bank.sequence.length)
      ),
    [bank.sequence, seed, scaling.targetItems]
  );
  const chatPool = useMemo(
    () =>
      deterministicShuffle(bank.boss_chat, seed + 5).slice(
        0,
        Math.min(scaling.targetItems, bank.boss_chat.length)
      ),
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
  const currentChatItem = chatPool[Math.min(index, chatPool.length - 1)];
  const shuffledChatOptions = useMemo(() => {
    if (engineId !== 'boss_chat' || !currentChatItem) return [];
    return deterministicShuffle([...currentChatItem.options], seed + index * 29 + 13);
  }, [engineId, currentChatItem, seed, index]);

  const positionedSeqNodes = useMemo(() => {
    if (engineId !== 'sequence' || !currentSeqItem) return [];
    const indexed = currentSeqItem.steps.map((text, correctIdx) => ({ text, correctIdx }));
    const shuffled = deterministicShuffle(indexed, seed + index * 17 + 9);
    return shuffled.map((item, posIdx) => ({
      ...item,
      x: NODE_CORNERS[posIdx % 4].x,
      y: NODE_CORNERS[posIdx % 4].y,
    }));
  }, [engineId, currentSeqItem, seed, index]);

  const triggerShake = () => {
    shakeTimersRef.current.forEach((id) => window.clearTimeout(id));
    shakeTimersRef.current = [];
    setShaking(false);
    const t1 = window.setTimeout(() => {
      if (mountedRef.current) setShaking(true);
    }, 10);
    const t2 = window.setTimeout(() => {
      if (mountedRef.current) setShaking(false);
    }, 300);
    shakeTimersRef.current.push(t1, t2);
  };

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
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
      if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
      shakeTimersRef.current.forEach((id) => window.clearTimeout(id));
      shakeTimersRef.current = [];
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Global countdown timer (independent of world clock auto-pause)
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

  const advanceRound = (ok: boolean, pointsEarned: number, text: string, delayMs = 520) => {
    if (feedback || finishedScore !== null) return;
    if (ok) soundFX.coin();
    else {
      soundFX.tap();
      triggerShake();
    }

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
      setStampState('none');
      setLastPlayerReply(null);
      setRoundBar(100);
      beltYRef.current = 5;
      setBeltY(5);
      if (index + 1 >= totalRounds) {
        finishGame(nextPoints, nextAnswered);
      } else {
        setIndex((i) => i + 1);
      }
    }, delayMs);
  };

  // Conveyor belt animation loop (kanban engine)
  useEffect(() => {
    if (engineId !== 'kanban' || finishedScore !== null || feedback) return;
    beltYRef.current = 5;
    setBeltY(5);
    let lastTs = performance.now();
    const speedPerSec = 10 + Math.min(10, combo * 2.1) + (careerLevel - 1) * 1.8;

    const tick = (now: number) => {
      if (!mountedRef.current) return;
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      beltYRef.current += speedPerSec * dt;
      setBeltY(beltYRef.current);
      if (beltYRef.current >= 73) {
        advanceRound(false, 10, 'Keburu jatuh di garis merah!');
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineId, index, finishedScore, feedback]);

  // Wasap typing intro & per-round bar (spot_error + boss_chat)
  useEffect(() => {
    if (finishedScore !== null || feedback) return;
    if (engineId === 'boss_chat') {
      setChatTyping(true);
      setRoundBar(100);
      if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) setChatTyping(false);
      }, 280);
    } else if (engineId === 'spot_error') {
      setRoundBar(100);
    }
    if (engineId !== 'boss_chat' && engineId !== 'spot_error') return;

    const drainPerTick = engineId === 'boss_chat' ? 1.55 + (careerLevel - 1) * 0.25 : 1.7 + (careerLevel - 1) * 0.3;
    const timer = window.setInterval(() => {
      setRoundBar((prev) => {
        const next = Math.max(0, prev - drainPerTick);
        if (next <= 0) {
          window.clearInterval(timer);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineId, index, finishedScore, feedback, careerLevel]);

  useEffect(() => {
    if (
      (engineId === 'boss_chat' || engineId === 'spot_error') &&
      roundBar === 0 &&
      !feedback &&
      finishedScore === null
    ) {
      advanceRound(
        false,
        10,
        engineId === 'boss_chat' ? 'Keburu Read Doang!' : 'Scan timeout!'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundBar, engineId, feedback, finishedScore]);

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
    <div
      className={`w-full h-full max-h-[96dvh] flex flex-col overflow-hidden bg-[#FBF4E7] text-[#3E2618] select-none ${
        shaking ? 'sak-office-shake' : ''
      }`}
    >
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
      <div
        className={`flex-1 min-h-0 p-2.5 flex flex-col justify-between gap-2 overflow-hidden relative ${
          engineId === 'triage'
            ? 'bg-[radial-gradient(circle_at_50%_20%,#8D5D3B,#5E3A22_85%)]'
            : ''
        }`}
      >
        {/* Feedback toast pill */}
        {feedback && (
          <div
            className={`absolute top-2 left-1/2 -translate-x-1/2 z-20 max-w-[92%] px-3 py-1 rounded-full border text-[11px] font-extrabold flex items-center gap-1 shadow-md ${
              feedback.ok
                ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#166534]'
                : 'bg-[#FEE2E2] border-[#F87171] text-[#991B1B]'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{feedback.text}</span>
          </div>
        )}

        {/* ENGINE 1: 📑 STEMPEL BERKAS (Papers Please Lite) */}
        {engineId === 'triage' &&
          (() => {
            const item = triagePool[Math.min(index, triagePool.length - 1)];
            return (
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
                <div className="flex-1 flex items-center justify-center px-1">
                  <div
                    key={item.id}
                    className="sak-paper-in w-full max-w-[330px] bg-[#FFFDF6] border-2 border-[#C8B496] rounded-xl p-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.3)] relative"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#CBB597] pb-2 mb-2 text-[10px] font-bold text-[#6B503D]">
                      <span className="truncate">Dari: {item.sender}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EFE4D2] text-[#4A3123] shrink-0">
                        DOK #{index + 1}
                      </span>
                    </div>
                    <p className="font-display font-extrabold text-[14.5px] leading-snug text-[#2B1A10] mb-1.5">
                      {item.title}
                    </p>
                    <p className="text-[11.5px] leading-relaxed text-[#5C3D2B] bg-[#F7EFE2] rounded-lg px-2.5 py-2 mb-2.5">
                      {item.detail}
                    </p>
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#6B503D]">
                      <span>Tanda Tangan:</span>
                      <span className="px-2 py-0.5 rounded border border-[#B59E80] bg-[#FFFCF4] italic">
                        Menunggu Cap
                      </span>
                    </div>

                    {stampState !== 'none' && (
                      <div
                        className={`sak-stamp-slam absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3.5 py-1 border-4 rounded-lg font-display font-black text-2xl tracking-wider pointer-events-none ${
                          stampState === 'ok'
                            ? 'text-[#247A46] border-[#247A46] bg-[#DCF8E5]/90'
                            : 'text-[#B83227] border-[#B83227] bg-[#FEE4E2]/90'
                        }`}
                      >
                        {stampState === 'ok' ? 'ACC' : 'DITOLAK'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const ok = !item.shouldApprove;
                      setStampState('no');
                      if (ok) triggerShake();
                      advanceRound(
                        ok,
                        ok ? 100 : 10,
                        ok ? `Tepat! ${item.reason}` : `Salah cap: ${item.reason}`,
                        560
                      );
                    }}
                    className="min-h-[50px] rounded-xl bg-[#C85343] hover:bg-[#AD4435] active:translate-y-0.5 text-white font-display font-black text-sm shadow-[0_4px_0_#8F3326] cursor-pointer disabled:opacity-60"
                  >
                    ✖ TOLAK
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      const ok = item.shouldApprove;
                      setStampState('ok');
                      if (ok) triggerShake();
                      advanceRound(
                        ok,
                        ok ? 100 : 10,
                        ok ? `Tepat! ${item.reason}` : `Salah cap: ${item.reason}`,
                        560
                      );
                    }}
                    className="min-h-[50px] rounded-xl bg-[#3F7A53] hover:bg-[#326443] active:translate-y-0.5 text-white font-display font-black text-sm shadow-[0_4px_0_#285236] cursor-pointer disabled:opacity-60"
                  >
                    ✔ ACC
                  </button>
                </div>
              </div>
            );
          })()}

        {/* ENGINE 2: ⚙️ BAN BERJALAN TIKET (Conveyor Sort) */}
        {engineId === 'kanban' &&
          (() => {
            const item = kanbanPool[Math.min(index, kanbanPool.length - 1)];
            return (
              <div className="flex-1 min-h-0 flex flex-col gap-2">
                <div className="flex-1 min-h-[160px] rounded-2xl border-2 border-[#2A221D] relative overflow-hidden bg-[repeating-linear-gradient(to_bottom,#3A322D_0px,#3A322D_18px,#4A4039_18px,#4A4039_22px)]">
                  <div
                    style={{ top: `${beltY}%` }}
                    className="absolute left-1/2 -translate-x-1/2 w-[86%] max-w-[300px] bg-[#FFFDF8] border-2 border-[#4A3123] rounded-xl px-3 py-2 shadow-lg text-center"
                  >
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#F4E4C8] text-[#5C3A21] text-[9.5px] font-extrabold mb-1">
                      #{item.tag}
                    </span>
                    <p className="font-display font-extrabold text-[12.5px] leading-snug text-[#2D1D14]">
                      {item.ticket}
                    </p>
                  </div>
                  <div className="absolute left-0 right-0 bottom-0 h-2.5 bg-[repeating-linear-gradient(45deg,#D9534F_0_8px,#FCD5D3_8px_16px)]" />
                </div>

                <div
                  className={`grid gap-2 shrink-0 ${
                    item.columns.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                  }`}
                >
                  {item.columns.map((col, colIdx) => (
                    <button
                      key={col}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        const ok = col === item.correctColumn;
                        advanceRound(
                          ok,
                          ok ? 100 : 15,
                          ok ? `Masuk ${col}!` : `Harusnya ${item.correctColumn}`,
                          400
                        );
                      }}
                      className={`min-h-[50px] px-2 py-1.5 rounded-xl text-white font-display font-extrabold text-[11px] leading-tight flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 cursor-pointer disabled:opacity-60 ${
                        BIN_COLORS[colIdx % BIN_COLORS.length]
                      }`}
                    >
                      <span className="text-base leading-none">{BIN_EMOJIS[col] || '📁'}</span>
                      <span className="truncate max-w-full">{col}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

        {/* ENGINE 3: 🖥️ INSPEKSI GLITCH (QC Monitor) */}
        {engineId === 'spot_error' &&
          (() => {
            const item = spotPool[Math.min(index, spotPool.length - 1)];
            return (
              <div className="flex-1 min-h-0 flex flex-col bg-[#1B262C] border-4 border-[#3C4D56] rounded-2xl p-2.5 gap-2">
                <div className="shrink-0 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#FDE68A]">
                    <span className="truncate">{item.title}</span>
                    <span className="tabular-nums shrink-0">{Math.ceil(roundBar)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#4ADE80] via-[#FACC15] to-[#F87171] transition-[width] duration-100"
                      style={{ width: `${roundBar}%` }}
                    />
                  </div>
                </div>
                <div className="flex-1 min-h-0 grid grid-cols-1 gap-1.5 content-center">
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
                          ok ? `Glitch ketangkep! ${item.hint}` : `Bukan itu. ${item.hint}`,
                          560
                        );
                      }}
                      className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[#243640] hover:bg-[#314A58] border border-white/18 text-left text-[11.5px] font-bold text-[#E2F1F8] flex items-center gap-2 active:scale-[0.985] cursor-pointer disabled:opacity-60"
                    >
                      <span className="w-5 h-5 rounded-md bg-[#FBBF24]/20 text-[#FDE68A] text-[10px] font-black flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="leading-snug">{line}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

        {/* ENGINE 4: 🔌 SAMBUNG NODE ALUR (Circuit SOP) */}
        {engineId === 'sequence' && currentSeqItem && (
          <div className="flex-1 min-h-0 flex flex-col gap-1.5">
            <div className="shrink-0 flex items-center justify-between text-xs font-extrabold text-[#5E548E] px-1">
              <span className="truncate">{currentSeqItem.title}</span>
              <span className="tabular-nums shrink-0">
                {seqPicked.length}/{currentSeqItem.steps.length}
              </span>
            </div>
            <div className="flex-1 min-h-[200px] bg-[#232033] border-[3px] border-[#4A436B] rounded-2xl relative overflow-hidden">
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {seqPicked.slice(0, -1).map((fromIdx, i) => {
                  const toIdx = seqPicked[i + 1];
                  const a = positionedSeqNodes.find((n) => n.correctIdx === fromIdx);
                  const b = positionedSeqNodes.find((n) => n.correctIdx === toIdx);
                  if (!a || !b) return null;
                  return (
                    <line
                      key={`${fromIdx}-${toIdx}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#4ADE80"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              {positionedSeqNodes.map((opt) => {
                const pickedOrder = seqPicked.indexOf(opt.correctIdx);
                const isPicked = pickedOrder !== -1;
                return (
                  <button
                    key={opt.correctIdx}
                    type="button"
                    disabled={Boolean(feedback) || isPicked}
                    style={{ left: `${opt.x}%`, top: `${opt.y}%` }}
                    onClick={() => {
                      soundFX.tap();
                      const expected = seqPicked.length;
                      if (opt.correctIdx !== expected) {
                        advanceRound(
                          false,
                          20,
                          `Mulai dari: "${currentSeqItem.steps[0]}"`,
                          560
                        );
                        return;
                      }
                      const nextPicked = [...seqPicked, opt.correctIdx];
                      setSeqPicked(nextPicked);
                      if (nextPicked.length === currentSeqItem.steps.length) {
                        advanceRound(true, 100, 'Alur tersambung sempurna!', 520);
                      }
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-[44%] max-w-[148px] min-h-[62px] px-2 py-2 rounded-2xl border-2 text-center text-[10.5px] font-extrabold leading-tight shadow-lg transition-colors cursor-pointer ${
                      isPicked
                        ? 'bg-[#2F7A52] border-[#86EFAC] text-white'
                        : 'bg-[#352F52] hover:bg-[#443C69] border-[#8E82C4] text-[#F4F1FF]'
                    }`}
                  >
                    {isPicked && (
                      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#FBBF24] text-[#3E2618] text-[10px] font-black flex items-center justify-center">
                        {pickedOrder + 1}
                      </span>
                    )}
                    {opt.text}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ENGINE 5: 📱 WASAP SPRINT (Real-Time Chat) */}
        {engineId === 'boss_chat' &&
          (() => {
            const item = chatPool[Math.min(index, chatPool.length - 1)];
            return (
              <div className="flex-1 min-h-0 flex flex-col gap-2">
                <div className="flex-1 min-h-[110px] bg-[#EAE2D3] border-2 border-[#8C7A65] rounded-2xl flex flex-col overflow-hidden">
                  <div className="shrink-0 bg-[#2C6E7F] text-white px-3 py-1.5 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold leading-tight truncate">
                        {item.senderName}
                      </p>
                      <p className="text-[9.5px] opacity-90 leading-none truncate">
                        {chatTyping ? 'mengetik...' : item.senderRole}
                      </p>
                    </div>
                    <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-white/15 shrink-0">
                      ONLINE
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#D2C6B2] overflow-hidden shrink-0">
                    <div
                      className={`h-full transition-[width] duration-100 ${
                        roundBar < 35
                          ? 'bg-[#EF4444]'
                          : roundBar < 65
                            ? 'bg-[#F59E0B]'
                            : 'bg-[#22C55E]'
                      }`}
                      style={{ width: `${roundBar}%` }}
                    />
                  </div>
                  <div className="flex-1 p-2.5 flex flex-col justify-end gap-1.5 overflow-hidden">
                    {!chatTyping && (
                      <div className="max-w-[88%] px-3 py-1.5 rounded-xl rounded-bl-sm bg-[#FFFDF8] text-[#2D1D14] text-[11.5px] font-semibold leading-snug shadow-xs self-start">
                        {item.message}
                      </div>
                    )}
                    {lastPlayerReply && (
                      <div className="max-w-[88%] px-3 py-1.5 rounded-xl rounded-br-sm bg-[#DCF2D8] text-[#1E3A20] text-[11px] font-semibold leading-snug shadow-xs self-end">
                        {lastPlayerReply}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 shrink-0">
                  {shuffledChatOptions.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={Boolean(feedback) || chatTyping}
                      onClick={() => {
                        setLastPlayerReply(opt.label);
                        advanceRound(opt.score >= 80, opt.score, opt.reply, 620);
                      }}
                      className="w-full min-h-[42px] px-3 py-1.5 rounded-xl bg-[#FFFDF8] hover:bg-[#E1F1F5] active:scale-[0.99] border border-[#2C6E7F]/30 text-left text-[11px] font-bold leading-snug text-[#1C3540] cursor-pointer disabled:opacity-60"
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
      <div className="sak-minigame-card w-full max-w-[460px] h-[min(560px,94dvh)] max-h-[95dvh] bg-[#FBF4E7] border-2 border-[#4A2E1B] rounded-2xl shadow-2xl overflow-hidden text-[#4A2E1B] flex flex-col">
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
