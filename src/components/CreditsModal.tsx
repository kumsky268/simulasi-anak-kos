import { Coffee, ExternalLink, Heart, Sparkles, X } from 'lucide-react';
import { isTrakteerSupportVisible, TRAKTEER_URL } from '../config/support';
import { CREDITS_INFO, SUPPORTERS } from '../data/credits';
import { soundFX } from '../game/audio/SoundFX';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CreditsModal({ open, onClose }: Props) {
  if (!open) return null;

  const showTrakteer = isTrakteerSupportVisible() && Boolean(TRAKTEER_URL);

  return (
    <div
      onClick={() => {
        soundFX.tap();
        onClose();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className="sak-modal-backdrop fixed inset-0 z-50 bg-[#1B120D]/72 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-card-md w-full max-w-[380px] max-h-[82dvh] flex flex-col rounded-3xl bg-[#FAF5EE] border-[2.5px] border-[#4A2E1B] shadow-[0_18px_48px_rgba(16,10,6,0.55)] overflow-hidden text-[#3E2414]"
      >
        {/* Header */}
        <div className="sak-modal-header px-4 py-3 bg-[#4A2E1B] text-[#FFF7E8] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#F5A623] shrink-0" />
            <h2 className="font-display font-bold text-base truncate">
              Credits &amp; Special Thanks
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition-colors"
            aria-label="Tutup Credits"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="sak-modal-body sak-modal-split flex-1 overflow-y-auto cozy-scroll p-4 space-y-3.5">
          {/* Left column in landscape: Creator + optional Trakteer */}
          <div className="space-y-3">
            {/* Creator Card */}
            <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#D8C2A6] space-y-1 text-center">
              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#B86327]">
                {CREDITS_INFO.gameTitle} &middot; {CREDITS_INFO.edition}
              </p>
              <p className="font-display font-bold text-sm text-[#3E2414]">
                {CREDITS_INFO.creatorLine}
              </p>
              <p className="text-[11px] text-[#7A543E] leading-relaxed">
                Dibuat dengan penuh kehangatan untuk semua perantau &amp; anak kos di seluruh Indonesia.
              </p>
            </div>

            {/* Subtle Trakteer Link (Web Only) */}
            {showTrakteer && TRAKTEER_URL && (
              <div className="p-3 rounded-2xl bg-[#FFF6E8] border border-[#E2B47D] flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#5D351A]">
                    Ikut dukung pengembangan game?
                  </p>
                  <p className="text-[10px] text-[#835838] leading-snug">
                    Opsional &amp; 100% tanpa paywall.
                  </p>
                </div>
                <a
                  href={TRAKTEER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => soundFX.tap()}
                  className="px-3 py-1.5 rounded-xl bg-[#C96A2B] hover:bg-[#B25A20] text-white text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 shadow-sm transition-colors"
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Trakteer</span>
                  <ExternalLink className="w-3 h-3 opacity-85" />
                </a>
              </div>
            )}
          </div>

          {/* Right column in landscape: Supporters List */}
          <div className="p-3.5 rounded-2xl bg-[#F5EBDC] border border-[#D4BEA0] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#4A2E1B]">
              <Heart className="w-3.5 h-3.5 text-[#C84B68] fill-[#C84B68]" />
              <span>Special Thanks (Pendukung)</span>
            </div>

            {SUPPORTERS.length === 0 ? (
              <p className="text-xs text-[#6D4832] leading-relaxed">
                Belum ada nama terdaftar. Terima kasih sudah ikut mencoba versi Web Early Access!
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTERS.map((name, idx) => (
                  <span
                    key={`${name}-${idx}`}
                    className="px-2.5 py-1 rounded-full bg-[#FFFDF8] border border-[#C9B39A] text-xs font-semibold text-[#4A2E1B]"
                  >
                    {name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="sak-modal-footer px-4 py-3 bg-[#F3E7D5] border-t border-[#D8C2A6] shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="w-full py-2.5 rounded-xl bg-[#4A2E1B] hover:bg-[#3A2314] text-[#FFF7E8] font-display font-bold text-xs transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
