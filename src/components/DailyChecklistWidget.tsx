import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Circle,
  ClipboardList,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { getKosEventById } from '../game/data/kosEvents';
import { formatRupiah, gameStore } from '../game/state/GameStore';
import dailyGoalsConfig from '../game/data/daily_goals.json';
import type { GameState } from '../game/types';
import { soundFX } from '../game/audio/SoundFX';

interface Props {
  state: GameState;
  onOpenPendingEvent: () => void;
}

export function DailyChecklistWidget({ state, onOpenPendingEvent }: Props) {
  const [expanded, setExpanded] = useState(false);

  const goals = state.dailyGoals || [];
  const completedCount = goals.filter((g) => g.completed).length;
  const claimableCount = goals.filter((g) => g.completed && !g.claimed).length;
  const pendingEvent = getKosEventById(state.pendingKosEventId);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  const modalPortal =
    expanded && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Misi Harian"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) {
                soundFX.tap();
                setExpanded(false);
              }
            }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-[#1A120E]/60 backdrop-blur-[2px]"
          >
            <div className="w-full max-w-md max-h-[80dvh] flex flex-col overflow-hidden rounded-2xl bg-[#FBF4E7] border-2 border-[#6D4832] shadow-2xl text-[#4A3123]">
              {/* Header */}
              <div className="px-3.5 py-2.5 bg-[#5D3D2A] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
                <span className="font-display font-bold text-sm flex items-center gap-1.5 min-w-0 truncate">
                  <ClipboardList className="w-4 h-4 text-[#F8D38C] shrink-0" />
                  <span className="truncate">
                    Misi Harian ({completedCount}/{goals.length})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setExpanded(false);
                  }}
                  aria-label="Tutup Misi Harian"
                  className="px-2 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-[#FFF8EC] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <span>Tutup</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Scrollable Body (1-column vertical list for crisp mobile & landscape readability) */}
              <div className="flex-1 overflow-y-auto cozy-scroll p-3 space-y-2.5">
                {/* Pending or Active Kos Event Banner */}
                {pendingEvent ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setExpanded(false);
                      onOpenPendingEvent();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FCE277] hover:bg-[#F7D559] border border-[#C96B36] text-left flex items-center justify-between gap-2.5 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-[#8A441E] flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 shrink-0" />
                        Kejadian Kosan!
                      </p>
                      <p className="text-xs font-bold text-[#4A3123] leading-snug mt-0.5 break-words">
                        {pendingEvent.title}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#8A441E] text-[#FFF8EC] text-[11px] font-extrabold shrink-0">
                      Buka
                    </span>
                  </button>
                ) : state.activeKosEventBadge ? (
                  <div className="px-3 py-2 rounded-xl bg-[#EFE0C7] border border-[#4A3123]/12">
                    <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#8A5A3C]">
                      Kejadian Hari Ini
                    </p>
                    <p className="text-xs font-bold text-[#4A3123] leading-snug mt-0.5 break-words">
                      {state.activeKosEventBadge.title}
                    </p>
                  </div>
                ) : null}

                {/* Daily Goals — strictly 1 vertical column so descriptions never wrap word-by-word */}
                <div className="flex flex-col gap-2">
                  {goals.map((g) => (
                    <div
                      key={g.id}
                      className={`p-2.5 sm:p-3 rounded-xl border flex items-start justify-between gap-2.5 ${
                        g.claimed
                          ? 'bg-[#E9F4EC]/75 border-[#4E7A5B]/35 text-[#4E6B56]'
                          : g.completed
                            ? 'bg-[#FFF5DE] border-[#C96B36]/60'
                            : 'bg-[#FFFDF8] border-[#4A3123]/12'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        {g.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-[#4E7A5B] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#B5926E] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-xs font-bold leading-snug break-words ${
                              g.claimed ? 'line-through opacity-75' : ''
                            }`}
                          >
                            {g.title}
                          </p>
                          <p className="text-[11px] text-[#7A543E] leading-relaxed mt-0.5 break-words">
                            {g.hint}
                          </p>
                        </div>
                      </div>

                      {g.completed && !g.claimed ? (
                        <button
                          type="button"
                          onClick={() => gameStore.claimDailyGoal(g.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-[11px] font-extrabold shrink-0 whitespace-nowrap active:scale-95 transition-transform"
                        >
                          Klaim
                        </button>
                      ) : !g.claimed ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#F3E5CE] text-[10.5px] font-bold text-[#7A4B2A] tabular-nums shrink-0 whitespace-nowrap">
                          +{formatRupiah(g.rewardMoney)}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-[#4E7A5B] shrink-0 whitespace-nowrap">
                          Selesai
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer: All-3 Bonus Strip */}
              <div className="px-3.5 py-2.5 bg-[#EFE3CE] border-t border-[#4A3123]/15 flex items-center justify-between gap-2 text-xs font-bold text-[#5D3D2A] shrink-0">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C96B36] shrink-0" />
                  Bonus Komplit 3/3
                </span>
                <span
                  className={
                    state.dailyAllClaimedBonus
                      ? 'text-[#2F6842] font-extrabold'
                      : 'text-[#8A5A3C] tabular-nums'
                  }
                >
                  {state.dailyAllClaimedBonus
                    ? 'Terklaim!'
                    : `+${formatRupiah(dailyGoalsConfig.rewards.allClaimedBonusMoney)}`}
                </span>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative pointer-events-auto">
      {modalPortal}

      {/* Compact Bottom-Dock Icon Trigger */}
      <button
        type="button"
        onClick={() => {
          soundFX.tap();
          setExpanded((v) => !v);
        }}
        title={`Misi Harian (${completedCount}/${goals.length})`}
        aria-label={`Misi Harian (${completedCount}/${goals.length})`}
        className={`relative h-11 min-w-[44px] px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 shadow-lg active:scale-95 transition-all shrink-0 ${
          pendingEvent
            ? 'bg-[#A65327]/95 border-[#FCE277] text-[#FFF8EC]'
            : claimableCount > 0
              ? 'bg-[#3D744E]/95 border-[#B7E3C3] text-white'
              : expanded
                ? 'bg-[#835B40]/95 border-[#FCE277] text-[#FFF8EC]'
                : 'bg-[#5B3D2A]/90 border-[#D8B994]/65 text-[#FFF8EC]'
        }`}
      >
        <ClipboardList className="w-4 h-4 text-[#F8D38C] shrink-0" />
        <span className="tabular-nums">
          {completedCount}/{goals.length}
        </span>

        {pendingEvent ? (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#FCE277] ring-2 ring-[#5B3D2A] animate-ping" />
        ) : claimableCount > 0 ? (
          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FCE277] text-[#3B2314] text-[9px] font-extrabold flex items-center justify-center shadow">
            {claimableCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}
