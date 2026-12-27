import { useState } from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { gameStore } from '../game/state/GameStore';
import type { GameState } from '../game/types';

export type AnimalId = 'oyen' | 'misty' | 'jago' | 'cupang' | 'lovebird';

interface AnimalInteractionModalProps {
  animalId: AnimalId | null;
  state: GameState;
  onClose: () => void;
}

const ANIMAL_META: Record<
  AnimalId,
  {
    name: string;
    subtitle: string;
    neutralPortrait: string;
    happyPortrait: string;
    emoji: string;
  }
> = {
  oyen: {
    name: 'Oyen si Kucing Kosan',
    subtitle: 'Kucing Kampung Gang Kos',
    neutralPortrait: '/assets/animal/oyen/oyen_neutral.png',
    happyPortrait: '/assets/animal/oyen/oyen_happy.png',
    emoji: '🐱',
  },
  misty: {
    name: 'Misty',
    subtitle: 'Maine Coon Milik Jessyln',
    neutralPortrait: '/assets/animal/misty/misty_neutral.png',
    happyPortrait: '/assets/animal/misty/misty_happy.png',
    emoji: '🐈',
  },
  jago: {
    name: 'Si Jago',
    subtitle: 'Ayam Jago Kampung Gang Kos',
    neutralPortrait: '/assets/animal/jago/jago_neutral.png',
    happyPortrait: '/assets/animal/jago/jago_happy.png',
    emoji: '🐓',
  },
  cupang: {
    name: 'Ikan Cupang Halfmoon',
    subtitle: 'Peliharaan Meja Kamar Kos',
    neutralPortrait: '/assets/animal/cupang/cupang_portrait.png',
    happyPortrait: '/assets/animal/cupang/cupang_portrait.png',
    emoji: '🐟',
  },
  lovebird: {
    name: 'Burung Lovebird',
    subtitle: 'Sangkar Teras Warteg Pak Joko',
    neutralPortrait: '/assets/animal/lovebird/lovebird_portrait.png',
    happyPortrait: '/assets/animal/lovebird/lovebird_portrait.png',
    emoji: '🦜',
  },
};

export function AnimalInteractionModal({
  animalId,
  state,
  onClose,
}: AnimalInteractionModalProps) {
  const [happy, setHappy] = useState(false);
  const [reaction, setReaction] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState(false);

  if (!animalId) return null;
  const meta = ANIMAL_META[animalId];
  const portraitSrc = happy ? meta.happyPortrait : meta.neutralPortrait;

  const oyenBond = state.catBond || 0;
  const mistyBond = state.mistyBond || 0;
  const treatCount = state.catTreatCount || 0;
  const isMorningBird = state.hour >= 6 && state.hour < 11;

  const bondText =
    animalId === 'oyen'
      ? `Keakraban: ${oyenBond}/5 · ${
          oyenBond >= 5 ? 'Sobat Oyen ✨' : oyenBond >= 3 ? 'Sahabat Kosan' : oyenBond >= 1 ? 'Mulai Akrab' : 'Masih Malu-malu'
        }`
      : animalId === 'misty'
        ? `Keakraban: ${mistyBond}/5 · ${
            mistyBond >= 4 ? 'Manja Banget' : mistyBond >= 2 ? 'Mulai Percaya' : 'Agak Jaim'
          }`
        : meta.subtitle;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          soundFX.tap();
          onClose();
        }
      }}
      className="sak-modal-backdrop absolute inset-0 z-[60] bg-[#1A120D]/75 backdrop-blur-xs flex items-center justify-center p-4 select-none"
    >
      <div className="sak-modal-card-md w-full max-w-[344px] rounded-3xl border-[3px] border-[#6D4832] bg-[#FBF4E7] text-[#4A2E1B] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="sak-modal-header px-4 py-3 bg-[#6D4832] text-[#FFF8EC] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-base leading-tight truncate">
              {meta.name}
            </h3>
            <p className="text-[10.5px] text-[#F2D9BC] truncate">{bondText}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Portrait & Reaction */}
        <div className="sak-modal-body sak-modal-split-center p-4 flex flex-col items-center gap-3 text-center">
          <div className="flex flex-col items-center gap-2.5 w-full">
            <div className="relative">
              <div className="sak-animal-portrait w-28 h-28 rounded-2xl bg-[#EFE0C7] border-2 border-[#6D4832]/35 overflow-hidden flex items-center justify-center shadow-inner">
                {!imgErr ? (
                  <img
                    src={portraitSrc}
                    alt={meta.name}
                    onError={() => setImgErr(true)}
                    className={`w-full h-full object-cover transition-transform duration-200 ${
                      happy ? 'scale-105' : ''
                    }`}
                  />
                ) : (
                  <span className="text-5xl">{meta.emoji}</span>
                )}
              </div>
              {happy && (
                <div className="pointer-events-none absolute -top-2 -right-2 text-2xl animate-bounce">
                  ❤️
                </div>
              )}
            </div>

            {reaction && (
              <div className="w-full px-3 py-2 rounded-2xl bg-[#FFFDF8] border border-[#D4BEA0] text-xs font-semibold text-[#4A2E1B] flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#D9822B] shrink-0" />
                <span>{reaction}</span>
              </div>
            )}
          </div>

          {/* Action Buttons per Animal */}
          <div className="w-full space-y-2">
            {animalId === 'oyen' && (
              <>
                <button
                  type="button"
                  disabled={Boolean(state.catFedToday)}
                  onClick={() => {
                    soundFX.playCatMeow();
                    const res = gameStore.interactWithCat('pet');
                    if (res.ok) {
                      setHappy(true);
                      setReaction(res.message);
                    } else {
                      setReaction(res.message);
                    }
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold ${
                    state.catFedToday
                      ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                      : 'bg-[#EFE0C7] hover:bg-[#E4D1B3] border border-[#6D4832]/25 text-[#4A2E1B]'
                  }`}
                >
                  ✋ Elus Pelan (Gratis) · +3 Mood &amp; 50% +1 Akrab
                </button>
                <button
                  type="button"
                  disabled={Boolean(state.catFedToday)}
                  onClick={() => {
                    soundFX.playCatMeow();
                    const res = gameStore.interactWithCat('feed');
                    if (res.ok) {
                      setHappy(true);
                      setReaction(res.message);
                    } else {
                      gameStore.notify(res.message, 'warning');
                      setReaction(res.message);
                    }
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold ${
                    state.catFedToday
                      ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                      : 'bg-[#C96B36] hover:bg-[#B45C2B] text-white'
                  }`}
                >
                  🐟 Kasih Ikan / Makan (Rp3.000) · +1 Akrab &amp; +6 Mood
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playCatMeow();
                    setHappy(true);
                    setReaction('Meooong~! Oyen langsung menggesekkan kepalanya ke kakimu!');
                    window.dispatchEvent(
                      new CustomEvent('sak-animal-react', {
                        detail: { animalId: 'oyen', bubble: 'Meooong~ ❤️' },
                      })
                    );
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-[#FFFDF8] hover:bg-[#FCEFD9] border border-[#C96B36]/35 text-[#9A471A] text-xs font-bold"
                >
                  💬 Pspsps! (Santai · Gratis)
                </button>
              </>
            )}

            {animalId === 'misty' && (
              <>
                <button
                  type="button"
                  disabled={Boolean(state.mistyInteractedToday)}
                  onClick={() => {
                    soundFX.playCatMeow();
                    const res = gameStore.interactWithMisty('pet');
                    if (res.ok) setHappy(true);
                    setReaction(res.message);
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold ${
                    state.mistyInteractedToday
                      ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                      : 'bg-[#EFE0C7] hover:bg-[#E4D1B3] border border-[#6D4832]/25 text-[#4A2E1B]'
                  }`}
                >
                  ✋ Elus Pelan (Gratis) · {mistyBond >= 2 ? '+5 Mood & +1 Afinitas Jessyln' : 'Agak jaim (+2 Mood)'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(state.mistyInteractedToday)}
                  onClick={() => {
                    soundFX.playCatMeow();
                    const res = gameStore.interactWithMisty('treat');
                    if (res.ok) {
                      setHappy(true);
                      setReaction(res.message);
                    } else {
                      gameStore.notify(res.message, 'warning');
                      setReaction(res.message);
                    }
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 ${
                    state.mistyInteractedToday
                      ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                      : 'bg-[#C84B68] hover:bg-[#B23D58] text-white'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5 fill-white" />
                  <span>
                    {treatCount > 0
                      ? `Kasih Treat Premium (Stok: ${treatCount}) · +2 Jessyln`
                      : 'Beli & Kasih Treat Premium (Rp6.000) · +2 Jessyln'}
                  </span>
                </button>
              </>
            )}

            {animalId === 'jago' && (
              <>
                <button
                  type="button"
                  disabled={Boolean(state.jagoInteractedToday)}
                  onClick={() => {
                    soundFX.playRoosterCrow();
                    const res = gameStore.interactWithJago('feed');
                    if (res.ok) setHappy(true);
                    setReaction(res.message);
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold ${
                    state.jagoInteractedToday
                      ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                      : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                  }`}
                >
                  🍚 Kasih Remah Nasi (Gratis) · +4 Mood
                </button>
                <button
                  type="button"
                  disabled={Boolean(state.jagoInteractedToday)}
                  onClick={() => {
                    soundFX.playRoosterCrow();
                    const res = gameStore.interactWithJago('tease');
                    if (res.ok) {
                      onClose();
                      window.dispatchEvent(
                        new CustomEvent('sak-animal-react', {
                          detail: { animalId: 'jago', bubble: 'KROK!! 💢', chase: true },
                        })
                      );
                    } else {
                      setReaction(res.message);
                    }
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold ${
                    state.jagoInteractedToday
                      ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                      : 'bg-[#C96B36] hover:bg-[#B45C2B] text-white'
                  }`}
                >
                  😜 Isengin Si Jago (-2 Energi · +5 Mood ngakak!)
                </button>
              </>
            )}

            {animalId === 'cupang' && (() => {
              const pelletCount = state.inventory?.pakan_cupang || 0;
              return (
                <>
                  <button
                    type="button"
                    disabled={Boolean(state.cupangFedToday)}
                    onClick={() => {
                      soundFX.playWaterBubble();
                      const res = gameStore.feedCupang();
                      if (res.ok) setHappy(true);
                      setReaction(res.message);
                    }}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold ${
                      state.cupangFedToday
                        ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                        : 'bg-[#2B7A9E] hover:bg-[#226280] text-white'
                    }`}
                  >
                    {pelletCount > 0
                      ? `🐟 Kasih Pelet Pakan Pasar (Stok: ${pelletCount}) · +8 Mood`
                      : '🐟 Kasih Pelet Ikan (Gratis) · +5 Mood'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playWaterBubble();
                      setHappy(true);
                      setReaction('Blub... blub... Sirip cupangmu berkibar cantik di dalam toples!');
                      window.dispatchEvent(
                        new CustomEvent('sak-animal-react', {
                          detail: { animalId: 'cupang', bubble: 'Blub... blub... 🫧' },
                        })
                      );
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-[#EFE0C7] hover:bg-[#E4D1B3] text-[#4A2E1B] text-xs font-bold"
                  >
                    👀 Amati Sebentar
                  </button>
                </>
              );
            })()}

            {animalId === 'lovebird' && (
              <>
                {isMorningBird ? (
                  <button
                    type="button"
                    disabled={Boolean(state.lovebirdInteractedToday)}
                    onClick={() => {
                      soundFX.playBirdChirp();
                      const res = gameStore.interactWithLovebird();
                      if (res.ok) setHappy(true);
                      setReaction(res.message);
                    }}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold ${
                      state.lovebirdInteractedToday
                        ? 'bg-[#E2D6C5] text-[#8A7562] cursor-not-allowed'
                        : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                    }`}
                  >
                    🎵 Siulin &amp; Kasih Biji (Gratis) · +5 Mood &amp; +1 Pak Joko
                  </button>
                ) : (
                  <div className="px-3 py-2.5 rounded-xl bg-[#EFE0C7] text-[11px] font-semibold text-[#6D4832]">
                    Lovebird lagi santai/istirahat, ajak main lagi besok pagi (06:00–11:00) ya!
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
