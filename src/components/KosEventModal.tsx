import { useEffect, useState } from 'react';
import {
  CloudRain,
  Coffee,
  Gift,
  Home,
  Sparkles,
  Wallet,
  X,
  ZapOff,
} from 'lucide-react';
import { getKosEventById } from '../game/data/kosEvents';
import { formatRupiah, gameStore } from '../game/state/GameStore';
import type { KosEventChoice, KosLifeEvent } from '../game/types';
import { soundFX } from '../game/audio/SoundFX';

interface Props {
  eventId: string | null;
  playerMoney: number;
  onDismissTemporarily: () => void;
  onResolved: () => void;
}

const THEME_STYLES: Record<
  KosLifeEvent['theme'],
  { headerBg: string; border: string; icon: typeof ZapOff; accentText: string }
> = {
  power: {
    headerBg: 'bg-[#4E3A2A]',
    border: 'border-[#D99B43]',
    icon: ZapOff,
    accentText: 'text-[#FCE277]',
  },
  budget: {
    headerBg: 'bg-[#7A4432]',
    border: 'border-[#C96B36]',
    icon: Wallet,
    accentText: 'text-[#F8D38C]',
  },
  rain: {
    headerBg: 'bg-[#3D5B70]',
    border: 'border-[#7EA4BE]',
    icon: CloudRain,
    accentText: 'text-[#CFE9FA]',
  },
  package: {
    headerBg: 'bg-[#4E7A5B]',
    border: 'border-[#8FC29D]',
    icon: Gift,
    accentText: 'text-[#E1F7E7]',
  },
  kos: {
    headerBg: 'bg-[#6D4832]',
    border: 'border-[#C9A77F]',
    icon: Home,
    accentText: 'text-[#F8DFBA]',
  },
  social: {
    headerBg: 'bg-[#8A5438]',
    border: 'border-[#E2A96B]',
    icon: Coffee,
    accentText: 'text-[#FFE6C2]',
  },
};

export function KosEventModal({
  eventId,
  playerMoney,
  onDismissTemporarily,
  onResolved,
}: Props) {
  const [outcome, setOutcome] = useState<{
    title: string;
    tag: string;
    theme: KosLifeEvent['theme'];
    text: string;
    choice: KosEventChoice;
  } | null>(null);

  useEffect(() => {
    if (eventId) {
      setOutcome(null);
    }
  }, [eventId]);

  const ev = getKosEventById(eventId);
  if (!ev && !outcome) return null;

  const activeTheme = outcome ? outcome.theme : ev?.theme || 'kos';
  const style = THEME_STYLES[activeTheme];
  const Icon = style.icon;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="sak-modal-backdrop absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[3px] flex items-center justify-center p-4"
    >
      <div
        className={`sak-modal-card-md w-full max-w-[375px] rounded-2xl bg-[#FBF4E7] border-2 ${style.border} shadow-2xl overflow-hidden text-[#4A3123]`}
      >
        {/* Thematic Story Header */}
        <div className={`sak-modal-header px-4 py-3.5 ${style.headerBg} text-[#FFF8EC] flex items-start justify-between gap-2`}>
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-black/20 flex items-center justify-center shrink-0 mt-0.5">
              <Icon className={`w-5 h-5 ${style.accentText}`} />
            </div>
            <div className="min-w-0">
              <p className={`text-[10px] font-extrabold uppercase tracking-wider ${style.accentText}`}>
                {outcome ? outcome.tag : ev?.tag || 'Kejadian Kosan'}
              </p>
              <h2 className="font-display font-bold text-base leading-snug">
                {outcome ? outcome.title : ev?.title}
              </h2>
            </div>
          </div>

          {!outcome && (
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onDismissTemporarily();
              }}
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0"
              aria-label="Nanti saja"
              title="Tunda sebentar (buka lagi lewat Agenda HUD)"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        {outcome ? (
          <div className="sak-modal-body sak-modal-split-center p-4 space-y-3.5">
            <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 text-xs leading-relaxed text-[#4A3123]">
              {outcome.text}
            </div>

            <div className="space-y-2.5">
              <div className="px-3 py-2 rounded-xl bg-[#EFE0C7] text-[11px] font-semibold text-[#5C3D2B] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C96B36] shrink-0" />
                <span>{outcome.choice.sublabel}</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setOutcome(null);
                  onResolved();
                }}
                className="w-full py-2.5 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] text-white font-display font-bold text-sm shadow-sm active:scale-[0.98] transition-transform"
              >
                Lanjut Aktivitas
              </button>
            </div>
          </div>
        ) : ev ? (
          <div className="sak-modal-body sak-modal-split-center p-4 space-y-3">
            <p className="text-xs leading-relaxed text-[#5C3D2B] bg-[#FFFDF8] border border-[#4A3123]/12 rounded-xl p-3">
              {ev.description}
            </p>

            <div className="space-y-2">
              {ev.choices.map((ch, idx) => {
                const tooExpensive = Boolean(ch.costMoney && playerMoney < ch.costMoney);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={tooExpensive}
                    onClick={() => {
                      const res = gameStore.resolveKosEvent(ev.id, idx);
                      if (!res.ok) {
                        gameStore.notify(res.message, 'warning');
                        return;
                      }
                      if (res.outcomeText && res.choice) {
                        setOutcome({
                          title: ev.title,
                          tag: ev.tag,
                          theme: ev.theme,
                          text: res.outcomeText,
                          choice: res.choice,
                        });
                      } else {
                        onResolved();
                      }
                    }}
                    className={`w-full p-3 rounded-xl border-2 text-left transition-all ${
                      tooExpensive
                        ? 'bg-[#EFE6D8] border-[#4A3123]/10 text-[#9A8170] cursor-not-allowed'
                        : 'bg-[#FFFDF8] hover:bg-[#FCEFD9] border-[#4A3123]/20 hover:border-[#C96B36] active:scale-[0.99]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold leading-snug">{ch.label}</span>
                      {ch.costMoney ? (
                        <span
                          className={`text-[10px] font-extrabold tabular-nums shrink-0 ${
                            tooExpensive ? 'text-[#B84A39]' : 'text-[#C96B36]'
                          }`}
                        >
                          -{formatRupiah(ch.costMoney)}
                        </span>
                      ) : ch.gainMoney ? (
                        <span className="text-[10px] font-extrabold tabular-nums text-[#3E7A50] shrink-0">
                          +{formatRupiah(ch.gainMoney)}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-[#4E7A5B] shrink-0">
                          Gratis
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#7A543E] mt-1">{ch.sublabel}</p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
