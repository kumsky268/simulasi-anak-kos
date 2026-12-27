import { useState } from 'react';
import { Package, PackageOpen, PlusCircle, Archive, RotateCcw, X } from 'lucide-react';
import { gameStore } from '../game/state/GameStore';
import { soundFX } from '../game/audio/SoundFX';
import type { PlacedFurniture } from '../game/types';

interface StorageBoxModalProps {
  roomKey: 'kos_tier1' | 'kos_tier2' | 'kos_tier3';
  roomItems: PlacedFurniture[];
  storedItems: PlacedFurniture[];
  onClose: () => void;
}

const FURNITURE_META: Record<string, { name: string; emoji: string; hint: string }> = {
  bed_single: { name: 'Kasur Anak Kos', emoji: '🛏️', hint: 'Untuk tidur & istirahat' },
  bed_comfy: { name: 'Dipan Kayu Nyaman', emoji: '🛏️', hint: 'Untuk tidur nyenyak' },
  bed_luxury: { name: 'Springbed Queen Studio', emoji: '🛏️', hint: 'Tidur mewah & pemulihan ekstra' },
  wardrobe: { name: 'Lemari Pakaian', emoji: '🚪', hint: 'Ganti outfit & tampilan' },
  study_desk: { name: 'Meja Belajar', emoji: '📚', hint: 'Belajar & kerjakan tugas' },
  kos_chair_wood: { name: 'Kursi Belajar Kayu', emoji: '🪑', hint: 'Bisa diduduki' },
  kos_chair_swivel: { name: 'Kursi Putar Belajar', emoji: '🪑', hint: 'Bisa diduduki' },
  kos_chair_ergo: { name: 'Kursi Ergonomis Studio', emoji: '🪑', hint: 'Bisa diduduki' },
  standing_fan: { name: 'Kipas Angin Berdiri', emoji: '🌀', hint: 'Bikin kamar adem' },
  plant_monstera: { name: 'Tanaman Pot Monstera', emoji: '🪴', hint: 'Dekorasi segar (+Mood)' },
  rug_cozy: { name: 'Karpet Rajut Hangat', emoji: '🧶', hint: 'Alas lantai (bisa diinjak)' },
  bookshelf: { name: 'Rak Buku Mini & Lampu', emoji: '📖', hint: 'Dekorasi kamar kos' },
  sofa_cozy: { name: 'Sofa Santai', emoji: '🛋️', hint: 'Bisa diduduki' },
  pc_workstation: { name: 'Meja PC Workstation', emoji: '🖥️', hint: 'Setup kerja & tugas' },
  wall_clock: { name: 'Jam Dinding Kayu', emoji: '🕒', hint: 'Tempel di dinding kamar' },
  wall_shelves: { name: 'Rak Dinding Gantung', emoji: '🖼️', hint: 'Tempel di dinding kamar' },
  wall_calendar: { name: 'Kalender Dinding Kos', emoji: '📅', hint: 'Tempel di dinding kamar' },
};

function getLayerBadge(item: PlacedFurniture): { label: string; cls: string } {
  if (item.layer === 'wall') {
    return { label: 'Dinding', cls: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]' };
  }
  if (item.layer === 'rug') {
    return { label: 'Alas', cls: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]' };
  }
  return { label: 'Lantai', cls: 'bg-[#F3E1C4] text-[#6D4832] border-[#DFC199]' };
}

function getFurnitureInfo(item: PlacedFurniture) {
  const meta = FURNITURE_META[item.type];
  if (meta) return meta;
  return {
    name: item.label || item.type.replace(/_/g, ' '),
    emoji: '📦',
    hint: item.layer === 'rug' ? 'Alas lantai' : 'Perabotan kamar',
  };
}

export function StorageBoxModal({
  roomKey,
  roomItems,
  storedItems,
  onClose,
}: StorageBoxModalProps) {
  const [tab, setTab] = useState<'stored' | 'room'>(storedItems.length > 0 ? 'stored' : 'room');
  const [confirmReset, setConfirmReset] = useState(false);
  const movableInRoom = roomItems.filter((f) => f.movable);

  return (
    <div
      className="sak-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="sak-modal-card w-full max-w-[360px] rounded-2xl border-2 border-[#6D4832] bg-[#FFF8EC] text-[#4A3123] shadow-2xl overflow-hidden flex flex-col max-h-[78dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#F3E1C4] border-b border-[#D8B994]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#D97736] text-white flex items-center justify-center shadow-sm">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold leading-tight">Kardus Penyimpanan</h3>
              <p className="text-[11px] text-[#7A563E]">Simpan atau keluarkan perabotan kamar</p>
            </div>
          </div>
          <button
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            aria-label="Tutup Kardus"
            className="w-8 h-8 rounded-xl bg-[#E7D0B0] hover:bg-[#DFC199] text-[#5B3D2A] flex items-center justify-center active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="sak-modal-subheader grid grid-cols-2 gap-1.5 p-2.5 bg-[#FAF0DE] border-b border-[#E7D4B5]">
          <button
            onClick={() => {
              soundFX.tap();
              setTab('stored');
            }}
            className={`py-2 px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              tab === 'stored'
                ? 'bg-[#D97736] text-white shadow-sm'
                : 'bg-[#FFF8EC] text-[#6D4832] border border-[#D8B994]'
            }`}
          >
            <PackageOpen className="w-3.5 h-3.5" />
            <span>Di Kardus ({storedItems.length})</span>
          </button>
          <button
            onClick={() => {
              soundFX.tap();
              setTab('room');
            }}
            className={`py-2 px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
              tab === 'room'
                ? 'bg-[#D97736] text-white shadow-sm'
                : 'bg-[#FFF8EC] text-[#6D4832] border border-[#D8B994]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Di Kamar ({movableInRoom.length})</span>
          </button>
        </div>

        {/* Content list */}
        <div className="sak-modal-body sak-modal-grid-2 p-3 overflow-y-auto space-y-2 flex-1">
          {tab === 'stored' ? (
            storedItems.length === 0 ? (
              <div className="sak-modal-span-2 py-8 text-center space-y-1.5">
                <div className="text-3xl">📦</div>
                <p className="text-xs font-bold text-[#6D4832]">Kardus masih kosong</p>
                <p className="text-[11px] text-[#8A684E] px-4">
                  Buka tab <strong>Di Kamar</strong> untuk memasukkan perabotan yang belum ingin dipakai ke dalam kardus.
                </p>
              </div>
            ) : (
              storedItems.map((item) => {
                const info = getFurnitureInfo(item);
                const badge = getLayerBadge(item);
                return (
                  <div
                    key={item.uid}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-white border border-[#E5D2B5] shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#FAF0DE] border border-[#E5D2B5] flex items-center justify-center text-lg shrink-0">
                        {info.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#4A3123] truncate">
                            {info.name}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded-md border text-[9px] font-extrabold shrink-0 ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#8A684E] truncate">{info.hint}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => gameStore.placeStoredFurniture(roomKey, item.uid, info.name)}
                      className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#4E9A57] hover:bg-[#42844A] text-white text-[11px] font-extrabold flex items-center gap-1 shadow-xs active:scale-95"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Pasang</span>
                    </button>
                  </div>
                );
              })
            )
          ) : movableInRoom.length === 0 ? (
            <div className="sak-modal-span-2 py-8 text-center space-y-1.5">
              <div className="text-3xl">🧹</div>
              <p className="text-xs font-bold text-[#6D4832]">Kamar sedang kosong melompong!</p>
              <p className="text-[11px] text-[#8A684E]">
                Keluarkan perabotanmu lagi dari tab <strong>Di Kardus</strong>.
              </p>
            </div>
          ) : (
            movableInRoom.map((item) => {
              const info = getFurnitureInfo(item);
              const badge = getLayerBadge(item);
              return (
                <div
                  key={item.uid}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-white border border-[#E5D2B5] shadow-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#FAF0DE] border border-[#E5D2B5] flex items-center justify-center text-lg shrink-0">
                      {info.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#4A3123] truncate">
                          {info.name}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded-md border text-[9px] font-extrabold shrink-0 ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#8A684E] truncate">{info.hint}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => gameStore.storeRoomFurniture(roomKey, item.uid, info.name)}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#B86A35] hover:bg-[#9E5728] text-white text-[11px] font-extrabold flex items-center gap-1 shadow-xs active:scale-95"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer: Reset layout preset */}
        <div className="sak-modal-footer px-3 py-2.5 bg-[#FAF0DE] border-t border-[#E7D4B5]">
          {confirmReset ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#6D4832]">
                Kembalikan posisi default?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => {
                    soundFX.tap();
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#E7D0B0] text-[#5B3D2A] text-[11px] font-bold active:scale-95"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    gameStore.resetRoomLayout(roomKey);
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#D97736] hover:bg-[#C26528] text-white text-[11px] font-extrabold shadow-xs active:scale-95"
                >
                  Ya, Reset
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                soundFX.tap();
                setConfirmReset(true);
              }}
              className="w-full py-2 px-3 rounded-xl bg-[#FFF8EC] hover:bg-[#F3E1C4] border border-[#D8B994] text-[#6D4832] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Rapikan ke Tata Letak Default</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
