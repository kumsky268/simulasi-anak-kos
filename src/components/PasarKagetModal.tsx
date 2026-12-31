import { Banknote, CheckCircle2, Sparkles, X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { formatRupiah, gameStore, getWalletBalances } from '../game/state/GameStore';
import type { GameState } from '../game/types';

export interface PasarKagetItemDef {
  id:
    | 'paket_dapur'
    | 'parfum_kos'
    | 'kipas_mini'
    | 'ikan_cupang'
    | 'treat_kucing'
    | 'kado_pasar'
    | 'bubur_gorengan';
  name: string;
  price: number;
  emoji: string;
  badge?: string;
  description: string;
  permanent?: boolean;
}

export const PASAR_KAGET_ITEMS: PasarKagetItemDef[] = [
  {
    id: 'paket_dapur',
    name: 'Paket Hemat Dapur',
    price: 10000,
    emoji: '🧺',
    badge: 'Diskon!',
    description: '+1 Mie Instan Mentah, +1 Telur Ayam & +1 Beras Pulen.',
  },
  {
    id: 'parfum_kos',
    name: 'Parfum Anak Kos',
    price: 12000,
    emoji: '🧴',
    description: 'Wangi seharian! Hygiene turun 40% lebih lambat hari ini.',
  },
  {
    id: 'kipas_mini',
    name: 'Kipas Angin Mini',
    price: 45000,
    emoji: '🌀',
    badge: 'Permanen',
    permanent: true,
    description: 'Mengurangi gangguan nyamuk di kamar kos secara permanen!',
  },
  {
    id: 'ikan_cupang',
    name: 'Ikan Cupang Halfmoon + Toples',
    price: 15000,
    emoji: '🐟',
    badge: 'Permanen',
    permanent: true,
    description: 'Peliharaan cupang cantik di atas meja Kamar Kos! Bisa diberi pelet tiap hari (+5 Mood).',
  },
  {
    id: 'treat_kucing',
    name: 'Treat Kucing Premium (isi 3)',
    price: 10000,
    emoji: '🍣',
    badge: 'Favorit Misty',
    description: '+3 stok Treat Premium untuk memanjakan Misty (kucing Jessyln) & Oyen!',
  },
  {
    id: 'kado_pasar',
    name: 'Kado Spesial Pasar Pagi',
    price: 15000,
    emoji: '🎁',
    badge: 'Hemat!',
    description: '+1 Granola & Buah Kering (nilai normal Rp28.000) buat hadiah NPC.',
  },
  {
    id: 'bubur_gorengan',
    name: 'Bubur & Gorengan Pagi',
    price: 6000,
    emoji: '🥣',
    description: 'Langsung makan hangat: +35 Hunger & +8 Mood.',
  },
];

interface PasarKagetModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

export function PasarKagetModal({ open, state, onClose }: PasarKagetModalProps) {
  if (!open) return null;
  const boughtSet = new Set(state.pasarKagetBoughtIds || []);
  const { cash, bankBalance } = getWalletBalances(state);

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
      className="sak-modal-backdrop absolute inset-0 z-[60] bg-[#1A120D]/80 backdrop-blur-xs flex items-center justify-center p-3 select-none"
    >
      <div className="sak-modal-card w-full max-w-[384px] max-h-[90%] rounded-3xl border-[3px] border-[#C96B36] bg-[#FBF4E7] text-[#4A2E1B] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="sak-modal-header px-4 py-3 bg-gradient-to-r from-[#C96B36] to-[#DF8B2E] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFF0C9] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Event Minggu Pagi · 06:00&ndash;11:30
            </p>
            <h2 className="font-display font-bold text-base leading-tight">
              🎪 Pasar Kaget Nawasena
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Saldo strip */}
        <div className="sak-modal-subheader px-4 py-2 bg-[#EFE0C7] border-b border-[#6D4832]/15 flex items-center justify-between gap-2 text-xs font-bold shrink-0">
          <span className="inline-flex items-center gap-1 text-[#6D4832]">
            <Banknote className="w-3.5 h-3.5 text-[#2E6E54] shrink-0" />
            Khusus Tunai (Cash) · 1×/Minggu
          </span>
          <span className="text-[#2F6842] tabular-nums shrink-0">{formatRupiah(cash)}</span>
        </div>

        {/* Low cash guidance */}
        {cash < 15000 && bankBalance >= 10000 && (
          <div className="px-3.5 py-2 bg-[#FDF1E7] border-b border-[#B4532A]/25 text-[11px] font-semibold text-[#8A3B1B] shrink-0">
            Pasar Kaget hanya menerima uang tunai (Cash). Saldo ATM-mu{' '}
            <strong className="tabular-nums">{formatRupiah(bankBalance)}</strong> — tarik tunai
            dulu di ATM Center atau menu HP → Dompet.
          </div>
        )}

        {/* Items list */}
        <div className="sak-modal-body sak-modal-grid-2 flex-1 overflow-y-auto cozy-scroll p-3 space-y-2.5">
          {PASAR_KAGET_ITEMS.map((item) => {
            const ownedPermanent =
              item.permanent &&
              ((item.id === 'kipas_mini' && Boolean(state.hasMiniFan)) ||
                (item.id === 'ikan_cupang' && Boolean(state.hasCupang)));
            const boughtThisWeek = boughtSet.has(item.id);
            const cashShort = cash < item.price;
            const disabled = ownedPermanent || boughtThisWeek;

            return (
              <div
                key={item.id}
                className={`p-3 rounded-2xl border flex items-center gap-3 ${
                  ownedPermanent || boughtThisWeek
                    ? 'bg-[#E9F4EC] border-[#4E7A5B]/40'
                    : 'bg-[#FFFDF8] border-[#4A2E1B]/15'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#F5E8D3] border border-[#4A2E1B]/10 flex items-center justify-center text-2xl shrink-0">
                  {item.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-extrabold text-[#4A2E1B]">{item.name}</span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#FCE8CE] text-[#9A471A] text-[9.5px] font-extrabold">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    const res = gameStore.buyPasarKagetItem(item.id);
                    if (!res.ok) gameStore.notify(res.message, 'warning');
                  }}
                  className={`px-2.5 py-2 rounded-xl text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap flex items-center gap-1 ${
                    ownedPermanent || boughtThisWeek
                      ? 'bg-[#CDE4D3] text-[#2B5A38] cursor-not-allowed'
                      : cashShort
                        ? 'bg-[#E2D6C5] hover:bg-[#D8C7B1] text-[#7A543E]'
                        : 'bg-[#C96B36] hover:bg-[#B45C2B] active:scale-95 text-white'
                  }`}
                >
                  {ownedPermanent ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Dimiliki
                    </>
                  ) : boughtThisWeek ? (
                    'Terbeli'
                  ) : (
                    formatRupiah(item.price)
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
