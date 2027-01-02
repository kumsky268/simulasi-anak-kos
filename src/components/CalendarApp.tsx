import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import {
  CALENDAR_DAY_HEADERS,
  getSeasonPhase,
} from '../game/data/calendarEvents';
import { gameStore } from '../game/state/GameStore';
import { soundFX } from '../game/audio/SoundFX';
import type { CalendarMonth, GameState } from '../game/types';

interface Props {
  state: GameState;
}

const MONTH_DAYS = Array.from({ length: 14 }, (_, i) => i + 1);

export function CalendarApp({ state }: Props) {
  const today = useMemo(() => gameStore.getCalendarToday(state), [state.totalDaysPlayed]);
  const [viewMonth, setViewMonth] = useState<CalendarMonth>(today.calendarMonth);
  const [selectedDay, setSelectedDay] = useState<number>(today.calendarDay);

  const season = getSeasonPhase(viewMonth);

  const agendasByDay = useMemo(() => {
    const map: Record<number, ReturnType<typeof gameStore.getCalendarAgendasForDate>> = {};
    for (const d of MONTH_DAYS) {
      map[d] = gameStore.getCalendarAgendasForDate(viewMonth, d, state);
    }
    return map;
  }, [viewMonth, state]);

  const selectedAgendas = agendasByDay[selectedDay] || [];
  const isSelectedToday =
    viewMonth === today.calendarMonth && selectedDay === today.calendarDay;

  const shiftMonth = (delta: -1 | 1) => {
    soundFX.tap();
    const next = (((viewMonth - 1 + delta + 4) % 4) + 1) as CalendarMonth;
    setViewMonth(next);
    setSelectedDay(next === today.calendarMonth ? today.calendarDay : 1);
  };

  return (
    <div className="flex flex-col h-full min-h-0 gap-2 overflow-hidden">
      {/* Header Bulan, Musim & Tahun */}
      <div className={`rounded-2xl border border-[#4A3123]/15 bg-gradient-to-r ${season.cellTintClass} px-2.5 py-2 shrink-0`}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Bulan sebelumnya"
            className="w-7 h-7 rounded-lg bg-[#FFFDF8] border border-[#4A3123]/20 flex items-center justify-center text-[#4A2E1B] hover:bg-[#F5E6CC] active:scale-95 transition-transform shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="text-center min-w-0 flex-1">
            <div className="font-display font-bold text-[13px] text-[#3E271A] leading-tight truncate">
              Bulan {viewMonth} • Tahun {today.calendarYear}
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold leading-none ${season.badgeClass}`}
              >
                {season.emoji} {season.name}
              </span>
              {viewMonth !== today.calendarMonth && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setViewMonth(today.calendarMonth);
                    setSelectedDay(today.calendarDay);
                  }}
                  className="text-[9.5px] font-bold text-[#C96B36] underline"
                >
                  Hari Ini
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Bulan berikutnya"
            className="w-7 h-7 rounded-lg bg-[#FFFDF8] border border-[#4A3123]/20 flex items-center justify-center text-[#4A2E1B] hover:bg-[#F5E6CC] active:scale-95 transition-transform shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid Kalender 2 baris × 7 kolom (Sen–Min; Tgl 1–14) */}
      <div className="rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 p-2 shrink-0">
        <div className="grid grid-cols-7 gap-1 mb-1">
          {CALENDAR_DAY_HEADERS.map((h, idx) => (
            <div
              key={h}
              className={`text-center text-[9.5px] font-extrabold tracking-wide ${
                idx === 6 ? 'text-rose-600' : idx === 4 ? 'text-emerald-700' : 'text-[#7A543E]'
              }`}
            >
              {h}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {MONTH_DAYS.map((d) => {
            const agendas = agendasByDay[d] || [];
            const primary = agendas[0];
            const extraCount = Math.max(0, agendas.length - 1);
            const isTodayCell = viewMonth === today.calendarMonth && d === today.calendarDay;
            const isSelected = selectedDay === d;
            const hasSpecial = agendas.some(
              (a) => a.kind === 'event' || a.kind === 'npc_birthday' || a.kind === 'player_birthday'
            );

            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setSelectedDay(d);
                }}
                className={`relative h-[44px] rounded-xl border flex flex-col items-center justify-between py-0.5 px-0.5 transition-all active:scale-95 ${
                  isSelected
                    ? 'bg-[#C96B36] border-[#A95424] text-white shadow-sm'
                    : isTodayCell
                      ? 'bg-[#FFF3CC] border-[#D99B26] text-[#4A2E1B] ring-1 ring-[#D99B26]/60'
                      : hasSpecial
                        ? 'bg-[#FFF1F3] border-rose-300/70 text-[#4A2E1B]'
                        : 'bg-[#FBF4E7] border-[#4A3123]/12 text-[#5D3F2D] hover:bg-[#F3E5CE]'
                }`}
              >
                <span className="text-[10px] font-extrabold leading-none tabular-nums">
                  {d}
                </span>
                <span className="text-[13px] leading-none h-[15px] flex items-center justify-center">
                  {primary ? primary.emoji : ''}
                </span>
                {extraCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8.5px] font-black flex items-center justify-center leading-none shadow-xs ${
                      isSelected
                        ? 'bg-[#FFF8EC] text-[#C96B36] ring-1 ring-[#C96B36]'
                        : 'bg-rose-600 text-white ring-1 ring-[#FFFDF8]'
                    }`}
                  >
                    +{extraCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Mini legend */}
        <div className="mt-1.5 pt-1 border-t border-[#4A3123]/10 flex items-center justify-between gap-1 text-[9px] font-semibold text-[#7A543E]">
          <span>🍈/🎆 Event</span>
          <span>🎂 Ultah</span>
          <span>{state.graduated || state.phase >= 3 ? '💰 Gajian' : '📚 Tugas'}</span>
          <span>🏠 Kos</span>
        </div>
      </div>

      {/* Panel Detail Multi-Agenda Tanggal Terpilih */}
      <div className="flex-1 min-h-0 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 p-2 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-[#4A3123]/10 shrink-0">
          <span className="text-[11px] font-extrabold text-[#3E271A] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#C96B36]" />
            Bln {viewMonth}, Tgl {selectedDay}
            {isSelectedToday && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-black">
                Hari Ini
              </span>
            )}
          </span>
          <span className="text-[9.5px] font-bold text-[#7A543E]">
            {selectedAgendas.length} agenda
          </span>
        </div>

        {selectedAgendas.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-center text-[11px] text-[#8B654E] px-2">
            Tidak ada agenda khusus di tanggal ini. ({season.emoji} {season.shortDesc})
          </div>
        ) : (
          <div className="flex-1 min-h-0 space-y-1.5 overflow-y-auto cozy-scroll pr-0.5">
            {selectedAgendas.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2 p-1.5 rounded-xl bg-[#FBF4E7] border border-[#4A3123]/10"
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs shrink-0 ${item.badgeColor}`}
                >
                  {item.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-extrabold text-[#3E271A] leading-tight">
                    {item.title}
                  </div>
                  <div className="text-[9.5px] text-[#6B4A35] leading-snug">
                    {item.subtitle}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
