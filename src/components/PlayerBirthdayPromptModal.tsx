import { useState } from 'react';
import { Cake, Calendar } from 'lucide-react';
import { getSeasonPhase } from '../game/data/calendarEvents';
import { soundFX } from '../game/audio/SoundFX';
import type { CalendarDate, CalendarMonth } from '../game/types';

interface Props {
  playerName: string;
  onSave: (birthday: CalendarDate) => void;
  onDismiss: () => void;
}

const MONTHS: CalendarMonth[] = [1, 2, 3, 4];
const DAYS = Array.from({ length: 14 }, (_, i) => i + 1);

export function PlayerBirthdayPromptModal({ playerName, onSave, onDismiss }: Props) {
  const [month, setMonth] = useState<CalendarMonth>(1);
  const [day, setDay] = useState<number>(6);
  const season = getSeasonPhase(month);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[#2A1B12]/60 backdrop-blur-[2px] p-3"
    >
      <div className="w-full max-w-[380px] max-h-[94dvh] rounded-3xl bg-[#FFF8EC] border-2 border-[#6D4832] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 bg-[#6D4832] text-[#FFF8EC] flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-2xl bg-[#FFF8EC]/15 flex items-center justify-center shrink-0">
            <Cake className="w-5 h-5 text-amber-200" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base leading-tight truncate">
              Atur Tanggal Ulang Tahunmu! 🎂
            </h2>
            <p className="text-[11px] text-[#EED9BD] leading-tight">
              Untuk kalender Kota Nawasena &amp; ucapan Wasap
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 space-y-3 overflow-hidden">
          <p className="text-xs text-[#6B4A35] leading-snug">
            Hai <strong className="font-bold text-[#4A2E1B]">{playerName}</strong>! Pilih tanggal lahir karaktermu di siklus 4 bulan (1–14 tiap bulan).
          </p>

          {/* Month selector */}
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-[#6B4A35] flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#C96B36]" />
              Bulan
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {MONTHS.map((m) => {
                const s = getSeasonPhase(m);
                const active = month === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setMonth(m);
                    }}
                    className={`py-1.5 px-1 rounded-xl border-2 text-center transition-colors ${
                      active
                        ? 'bg-[#C96B36] border-[#A95424] text-white shadow-xs'
                        : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#5D3F2D] hover:bg-[#F5E6CC]'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold leading-tight">Bln {m}</div>
                    <div className="text-[10px] leading-tight opacity-90">{s.emoji}</div>
                  </button>
                );
              })}
            </div>
            <div
              className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-lg border w-fit ${season.badgeClass}`}
            >
              {season.emoji} {season.name} • {season.shortDesc}
            </div>
          </div>

          {/* Day selector */}
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-[#6B4A35]">Tanggal (1–14)</span>
            <div className="grid grid-cols-7 gap-1">
              {DAYS.map((d) => {
                const active = day === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setDay(d);
                    }}
                    className={`h-8 rounded-lg border text-xs font-extrabold tabular-nums transition-colors ${
                      active
                        ? 'bg-[#C96B36] border-[#A95424] text-white shadow-xs'
                        : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#5D3F2D] hover:bg-[#F5E6CC]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary & CTA */}
          <div className="pt-1 space-y-1.5">
            <button
              type="button"
              onClick={() => onSave({ month, day })}
              className="w-full py-2.5 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] active:scale-[0.98] text-white font-display font-bold text-sm shadow-sm transition-all"
            >
              Simpan (Bln {month}, Tgl {day})
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onDismiss();
              }}
              className="w-full py-1.5 rounded-lg text-[11px] font-semibold text-[#8B654E] hover:text-[#5D3F2D] transition-colors"
            >
              Nanti saja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
