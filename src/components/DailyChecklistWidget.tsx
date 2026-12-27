import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ClipboardList,
  Sparkles,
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

  return (
    <div className="relative pointer-events-auto">
      {/* Expanded Cozy Parchment Checklist Drawer (Opens Upward) */}
      {expanded && (
        <div className="sak-checklist-drawer absolute bottom-12 left-1/2 -translate-x-1/2 w-[252px] rounded-2xl bg-[#FBF4E7]/97 border-2 border-[#6D4832] shadow-2xl p-2.5 text-[#4A3123] space-y-2 backdrop-blur-xs z-30">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-extrabold text-[#5D3D2A] flex items-center gap-1">
              <ClipboardList className="w-3.5 h-3.5 text-[#C96B36]" />
              Agenda Hari Ini ({completedCount}/{goals.length})
            </span>
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                setExpanded(false);
              }}
              className="text-[10px] font-bold text-[#8A5A3C] hover:text-[#4A3123] px-1.5 py-0.5 rounded-md bg-[#EFE0C7]"
            >
              Tutup
            </button>
          </div>

          {/* Pending or Active Kos Event Banner */}
          {pendingEvent ? (
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                setExpanded(false);
                onOpenPendingEvent();
              }}
              className="w-full px-2.5 py-2 rounded-xl bg-[#FCE277] hover:bg-[#F7D559] border border-[#C96B36] text-left flex items-center justify-between gap-2 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#8A441E] flex items-center gap-1">
                  <Zap className="w-3 h-3 shrink-0" />
                  Kejadian Kosan!
                </p>
                <p className="text-[11px] font-bold text-[#4A3123] truncate">
                  {pendingEvent.title}
                </p>
              </div>
              <span className="text-[10px] font-extrabold text-[#8A441E] shrink-0">Buka</span>
            </button>
          ) : state.activeKosEventBadge ? (
            <div className="px-2.5 py-1.5 rounded-xl bg-[#EFE0C7] border border-[#4A3123]/12">
              <p className="text-[9px] font-extrabold uppercase tracking-wide text-[#8A5A3C]">
                Kejadian Hari Ini
              </p>
              <p className="text-[11px] font-bold text-[#4A3123] truncate">
                {state.activeKosEventBadge.title}
              </p>
            </div>
          ) : null}

          {/* 3 Daily Goals & NPC Hangout Quest */}
          <div className="sak-checklist-goals space-y-1.5">
            {goals.map((g) => (
              <div
                key={g.id}
                className={`p-2 rounded-xl border flex items-start justify-between gap-2 ${
                  g.claimed
                    ? 'bg-[#E9F4EC]/75 border-[#4E7A5B]/35 text-[#4E6B56]'
                    : g.completed
                      ? 'bg-[#FFF5DE] border-[#C96B36]/60'
                      : 'bg-[#FFFDF8] border-[#4A3123]/12'
                }`}
              >
                <div className="flex items-start gap-1.5 min-w-0 flex-1">
                  {g.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-[#B5926E] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-[11px] font-bold leading-tight ${
                        g.claimed ? 'line-through opacity-75' : ''
                      }`}
                    >
                      {g.title}
                    </p>
                    <p className="text-[9.5px] text-[#7A543E] leading-tight mt-0.5">
                      {g.hint}
                    </p>
                  </div>
                </div>

                {g.completed && !g.claimed ? (
                  <button
                    type="button"
                    onClick={() => gameStore.claimDailyGoal(g.id)}
                    className="px-2 py-1 rounded-lg bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-[10px] font-extrabold shrink-0 whitespace-nowrap active:scale-95 transition-transform"
                  >
                    Klaim
                  </button>
                ) : !g.claimed ? (
                  <span className="text-[9.5px] font-bold text-[#8A5A3C] tabular-nums shrink-0">
                    +{formatRupiah(g.rewardMoney).replace('Rp', '')}
                  </span>
                ) : null}
              </div>
            ))}
          </div>

          {/* All-3 Bonus Strip */}
          <div className="pt-1 border-t border-[#4A3123]/10 flex items-center justify-between text-[10px] font-bold text-[#6D4832]">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#C96B36]" />
              Bonus Komplit 3/3
            </span>
            <span className={state.dailyAllClaimedBonus ? 'text-[#3E7A50]' : 'text-[#8A5A3C]'}>
              {state.dailyAllClaimedBonus
                ? 'Terklaim!'
                : `+${formatRupiah(dailyGoalsConfig.rewards.allClaimedBonusMoney)}`}
            </span>
          </div>
        </div>
      )}

      {/* Compact Bottom-Dock Icon Trigger */}
      <button
        type="button"
        onClick={() => {
          soundFX.tap();
          setExpanded((v) => !v);
        }}
        title={`Agenda Harian (${completedCount}/${goals.length})`}
        aria-label={`Agenda Harian (${completedCount}/${goals.length})`}
        className={`relative h-10 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 shadow-lg active:scale-95 transition-all ${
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
        <span className="tabular-nums">{completedCount}/{goals.length}</span>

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
