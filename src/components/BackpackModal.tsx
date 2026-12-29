import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpCircle,
  Backpack,
  Gift,
  Package,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { gameStore, PROGRESSION, STAT_BALANCE } from '../game/state/GameStore';
import type { GameState, ShopItem } from '../game/types';
import { ItemThumb } from './ItemThumb';

type BagFilter = 'semua' | 'hadiah' | 'makanan' | 'bahan';

interface BagEntry {
  id: string;
  name: string;
  description: string;
  category: 'hadiah' | 'makanan' | 'minuman' | 'bahan' | 'lainnya';
  qty: number;
  imageUrl?: string;
  effects?: ShopItem['effects'];
}

const SPECIAL_BAG_ITEMS: Record<
  string,
  { name: string; description: string; imageUrl: string }
> = {
  pakan_cupang: {
    name: 'Pelet Pakan Ikan Cupang',
    description: 'Pakan khusus untuk memberi makan Ikan Cupang peliharaan di kamar kos.',
    imageUrl: '/assets/items/pasar/pakan_cupang.png',
  },
};

interface Props {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onOpenUpgradeBag: () => void;
}

export function BackpackModal({ open, state, onClose, onOpenUpgradeBag }: Props) {
  const [filter, setFilter] = useState<BagFilter>('semua');

  const entries = useMemo<BagEntry[]>(() => {
    const list: BagEntry[] = [];
    for (const [id, rawQty] of Object.entries(state.inventory || {})) {
      const qty = Math.max(0, Number(rawQty) || 0);
      if (qty <= 0) continue;
      const shopItem = PROGRESSION.shopItems.find((s) => s.id === id);
      if (shopItem) {
        const cat =
          shopItem.category === 'hadiah' ||
          shopItem.category === 'makanan' ||
          shopItem.category === 'minuman' ||
          shopItem.category === 'bahan'
            ? shopItem.category
            : 'lainnya';
        list.push({
          id: shopItem.id,
          name: shopItem.name,
          description: shopItem.description,
          category: cat,
          qty,
          imageUrl: shopItem.imageUrl,
          effects: shopItem.effects,
        });
      } else {
        const special = SPECIAL_BAG_ITEMS[id];
        list.push({
          id,
          name: special?.name || id.replace(/_/g, ' '),
          description: special?.description || 'Barang simpanan di dalam tas.',
          category: 'lainnya',
          qty,
          imageUrl: special?.imageUrl,
        });
      }
    }
    const order: Record<BagEntry['category'], number> = {
      hadiah: 0,
      makanan: 1,
      minuman: 2,
      bahan: 3,
      lainnya: 4,
    };
    return list.sort((a, b) => order[a.category] - order[b.category] || a.name.localeCompare(b.name));
  }, [state.inventory]);

  if (!open) return null;

  const bagCfg = gameStore.getActiveBagUpgrade();
  const used = gameStore.getBagUsedCount();
  const cap = bagCfg.capacity;
  const pct = Math.min(100, Math.round((used / Math.max(1, cap)) * 100));
  const isNearFull = pct >= 80 && used < cap;
  const isFull = used >= cap;
  const canUpgrade = (state.bagLevel || 1) < 3;

  const filtered = entries.filter((e) => {
    if (filter === 'semua') return true;
    if (filter === 'makanan') return e.category === 'makanan' || e.category === 'minuman';
    return e.category === filter;
  });

  const giftCount = entries
    .filter((e) => e.category === 'hadiah')
    .reduce((s, e) => s + e.qty, 0);
  const foodCount = entries
    .filter((e) => e.category === 'makanan' || e.category === 'minuman')
    .reduce((s, e) => s + e.qty, 0);
  const bahanCount = entries
    .filter((e) => e.category === 'bahan')
    .reduce((s, e) => s + e.qty, 0);

  const badgeLabel = (entry: BagEntry) => {
    if (entry.id === STAT_BALANCE.klinikVitamin.itemId) {
      return { text: 'Vitamin', cls: 'bg-[#E5F4EC] text-[#256355] border-[#9AD2BE]' };
    }
    if (entry.category === 'hadiah') return { text: 'Hadiah', cls: 'bg-[#FFF1F3] text-[#9A334B] border-[#E7B5C0]' };
    if (entry.category === 'makanan' || entry.category === 'minuman')
      return { text: 'Bungkusan', cls: 'bg-[#FFF5E2] text-[#9A5B14] border-[#E5C992]' };
    if (entry.category === 'bahan') return { text: 'Bahan Masak', cls: 'bg-[#EBF5EE] text-[#2F6143] border-[#BBD9C4]' };
    return { text: 'Barang', cls: 'bg-[#EFE6D6] text-[#6D4832] border-[#D6C1A6]' };
  };

  return createPortal(
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[80] bg-[#1E140E]/65 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] flex flex-col bg-[#FBF4E7] border-2 border-[#6D4832] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#6D4832] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base flex items-center gap-1.5 truncate">
              <Backpack className="w-4 h-4 text-[#F6C87A] shrink-0" />
              <span className="truncate">{bagCfg.name}</span>
            </h2>
            <p className="text-[11px] text-[#EED9BD] tabular-nums">
              Terisi {used} dari {cap} barang (Lv.{bagCfg.level})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center shrink-0"
            aria-label="Tutup tas"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Capacity bar + Upgrade shortcut */}
        <div className="px-4 pt-3 pb-2 bg-[#F5EAD7] border-b border-[#4A3123]/12 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className={isFull ? 'text-[#B83B2A]' : isNearFull ? 'text-[#A86214]' : 'text-[#5A3D28]'}>
                  {isFull ? 'Tas Penuh!' : isNearFull ? 'Tas Hampir Penuh' : 'Kapasitas Tas'}
                </span>
                <span className="tabular-nums text-[#6D4832]">
                  {used}/{cap}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E3D1B7] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isFull ? 'bg-[#C94B38]' : isNearFull ? 'bg-[#D98B2B]' : 'bg-[#4E7A5B]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            {canUpgrade && (
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  onOpenUpgradeBag();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-[11px] font-bold flex items-center gap-1 shrink-0 shadow-xs"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                Upgrade Tas
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#EAD8BE]">
            {(
              [
                { id: 'semua', label: 'Semua', count: used },
                { id: 'hadiah', label: 'Hadiah', count: giftCount },
                { id: 'makanan', label: 'Makan', count: foodCount },
                { id: 'bahan', label: 'Bahan', count: bahanCount },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setFilter(tab.id);
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10.5px] font-bold transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                    active
                      ? 'bg-[#6D4832] text-[#FFF8EC] shadow-xs'
                      : 'text-[#6D4832] hover:bg-white/40'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`text-[9px] px-1 rounded-full tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-[#DCC4A3] text-[#5C3A26]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Item List (Always 1-column vertical, scrollable) */}
        <div className="flex-1 overflow-y-auto cozy-scroll p-3 space-y-2">
          {filtered.length === 0 ? (
            <div className="py-8 px-4 rounded-xl bg-[#FFFDF8] border border-dashed border-[#4A3123]/20 text-center space-y-2">
              <div className="w-10 h-10 mx-auto rounded-full bg-[#EFE3D0] text-[#8A6144] flex items-center justify-center">
                {filter === 'hadiah' ? (
                  <Gift className="w-5 h-5" />
                ) : filter === 'makanan' ? (
                  <UtensilsCrossed className="w-5 h-5" />
                ) : (
                  <Package className="w-5 h-5" />
                )}
              </div>
              <p className="text-xs font-bold text-[#5A3D28]">
                {filter === 'semua'
                  ? 'Tas masih kosong!'
                  : filter === 'hadiah'
                    ? 'Belum ada hadiah di tas.'
                    : filter === 'makanan'
                      ? 'Belum ada makanan bungkus di tas.'
                      : 'Belum ada bahan masak di tas.'}
              </p>
              <p className="text-[11px] text-[#7A543E] leading-relaxed">
                {filter === 'hadiah'
                  ? 'Beli aneka hadiah di Warkop Bang Den, Warung Madura, Kafe Kopi Senja, Ruko Fotokopi, atau Pasar Nawasena!'
                  : 'Beli bahan di Warung Madura, bungkus makanan di warung, atau cari hadiah di toko-toko sekitar kota.'}
              </p>
            </div>
          ) : (
            filtered.map((entry) => {
              const badge = badgeLabel(entry);
              const isEdible = entry.category === 'makanan' || entry.category === 'minuman';
              const isVitamin = entry.id === STAT_BALANCE.klinikVitamin.itemId;
              const vitUsedToday = state.vitaminsUsedToday || 0;
              const vitMaxUse = STAT_BALANCE.klinikVitamin.maxUsePerDay;
              const vitLimitReached = isVitamin && vitUsedToday >= vitMaxUse;
              const effectParts = entry.effects
                ? [
                    entry.effects.hunger ? `Lapar +${entry.effects.hunger}` : '',
                    entry.effects.energy ? `Energi +${entry.effects.energy}` : '',
                    entry.effects.mood ? `Mood +${entry.effects.mood}` : '',
                  ].filter(Boolean)
                : [];
              return (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center gap-2.5"
                >
                  <ItemThumb
                    itemId={entry.id}
                    name={entry.name}
                    imageUrl={entry.imageUrl}
                    category={entry.category}
                    sizeClass="w-12 h-12"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-[#3F281A] leading-snug">
                        {entry.name}
                      </p>
                      <span className="px-1.5 py-0.5 rounded-md bg-[#EFE3D2] text-[#5C3A26] text-[10px] font-extrabold tabular-nums">
                        ×{entry.qty}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                    </div>
                    {isEdible && effectParts.length > 0 ? (
                      <p className="text-[10.5px] font-semibold text-[#4E7A5B] mt-0.5">
                        {effectParts.join(' · ')}
                        {isVitamin ? ` · Pakai ${vitUsedToday}/${vitMaxUse} hari ini` : ''}
                      </p>
                    ) : (
                      <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                        {entry.description}
                      </p>
                    )}
                  </div>
                  {isEdible && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = gameStore.consumeItemFromBag(entry.id);
                        if (!res.ok) gameStore.notify(res.message, 'warning');
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition-colors ${
                        vitLimitReached
                          ? 'bg-[#C8B9A6] hover:bg-[#BCA993] text-[#5C4636]'
                          : isVitamin
                            ? 'bg-[#3E8E7E] hover:bg-[#327568] text-white'
                            : 'bg-[#C96B36] hover:bg-[#B45C2B] text-white'
                      }`}
                    >
                      {vitLimitReached
                        ? `Batas ${vitMaxUse}/${vitMaxUse}`
                        : entry.category === 'minuman'
                          ? 'Minum'
                          : 'Makan'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer tip */}
        <div className="px-4 py-2 bg-[#F5EAD7] border-t border-[#4A3123]/10 text-[10px] text-[#7A543E] text-center shrink-0">
          Simpan makanan &amp; bahan di Kulkas Kos biar tas tetap lega, atau berikan hadiah ke warga!
        </div>
      </div>
    </div>,
    document.body
  );
}
