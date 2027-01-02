import { useEffect, useState } from 'react';
import { Compass, MapPin, Navigation, X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import type { LocationConfig, LocationId } from '../game/types';

interface Props {
  open: boolean;
  onClose: () => void;
  currentLoc: LocationConfig;
  getPlayerPosition: () => { x: number; y: number } | null;
}

type DistrictId = 'gang_kos' | 'area_kampus' | 'area_kafe' | 'area_pasar' | 'area_kantor';

const LOCATION_TO_DISTRICT: Record<LocationId, DistrictId> = {
  gang_kos: 'gang_kos',
  kos_tier1: 'gang_kos',
  kos_tier1_common: 'gang_kos',
  warteg: 'gang_kos',
  warkop: 'gang_kos',
  area_kampus: 'area_kampus',
  kampus: 'area_kampus',
  campus_hallway: 'area_kampus',
  campus_classroom: 'area_kampus',
  campus_lab: 'area_kampus',
  campus_tata_boga: 'area_kampus',
  campus_seni: 'area_kampus',
  masjid: 'area_kampus',
  klinik: 'area_kampus',
  area_kafe: 'area_kafe',
  kafe: 'area_kafe',
  kos_tier2: 'area_kafe',
  kos_tier2_common: 'area_kafe',
  kos_tier3: 'area_kafe',
  kos_tier3_common: 'area_kafe',
  area_pasar: 'area_pasar',
  area_kantor: 'area_kantor',
  kantor: 'area_kantor',
  kantor_workspace: 'area_kantor',
  kantor_boss: 'area_kantor',
};

const CITY_DISTRICTS: Array<{
  id: DistrictId;
  title: string;
  landmarks: string;
  x: number;
  y: number;
}> = [
  {
    id: 'area_kafe',
    title: 'Jl. Kafe & Kos T2/T3',
    landmarks: 'Kafe Senja · Kos Ci Popon · Cave · Taman',
    x: 74,
    y: 20,
  },
  {
    id: 'gang_kos',
    title: 'Gang Kosan Bu Retno',
    landmarks: 'Kos Bu Retno · Warteg · Warkop · Warung',
    x: 48,
    y: 50,
  },
  {
    id: 'area_pasar',
    title: 'Pasar Nawasena',
    landmarks: 'Sayur · Sembako · Nasgor · Cupang · Loak',
    x: 82,
    y: 62,
  },
  {
    id: 'area_kampus',
    title: 'Kampus & Masjid',
    landmarks: 'Universitas · Fotokopi · ATM · Klinik · Masjid',
    x: 22,
    y: 78,
  },
  {
    id: 'area_kantor',
    title: 'Kawasan Kantor',
    landmarks: 'Nawa Corp · Co-Working · Bank/ATM (via Ojol)',
    x: 20,
    y: 22,
  },
];

function shortPortalPin(target: string, fallback: string): { icon: string; name: string; isRoad: boolean } {
  const map: Record<string, { icon: string; name: string; isRoad?: boolean }> = {
    active_kos: { icon: '🏠', name: 'Kos Bu Retno' },
    kos_tier1: { icon: '🚪', name: 'Kamar Kos' },
    kos_tier1_common: { icon: '🚪', name: 'R. Bersama' },
    kos_tier2_common: { icon: '🚪', name: 'R. Tamu T2' },
    kos_tier2_room_door: { icon: '🏠', name: 'Kamar T2' },
    kos_tier3_common: { icon: '🚪', name: 'Lobby Cave' },
    kos_tier3_room_door: { icon: '🏢', name: 'Lift Cave' },
    kos_ci_popon_portal: { icon: '🏠', name: 'Kos Ci Popon' },
    kos_mewah_portal: { icon: '🏢', name: 'Cave T3' },
    warteg: { icon: '🍚', name: 'Warteg' },
    warkop: { icon: '☕', name: 'Warkop' },
    toko_serba_ada: { icon: '🏪', name: 'Warung' },
    ojol_menu: { icon: '🛵', name: 'Ojol' },
    kafe: { icon: '☕', name: 'Kafe Senja' },
    taman_santai: { icon: '🌿', name: 'Gazebo' },
    campus_hallway: { icon: '🎓', name: 'Kampus' },
    campus_classroom: { icon: '📘', name: 'R. Teori' },
    campus_lab: { icon: '💻', name: 'Lab Kom' },
    campus_tata_boga: { icon: '🍳', name: 'Lab Dapur' },
    campus_seni: { icon: '🎨', name: 'Studio Seni & Desain' },
    campus_dosen_door: { icon: '📋', name: 'R. Dosen' },
    ruko_fotokopi: { icon: '🖨️', name: 'Fotokopi' },
    klinik: { icon: '🏥', name: 'Klinik' },
    masjid: { icon: '🕌', name: 'Masjid' },
    kantor: { icon: '🏢', name: 'Nawa Corp' },
    kantor_workspace: { icon: '💼', name: 'R. Kerja' },
    kantor_boss: { icon: '👔', name: 'R. Bos' },
    coworking_hub: { icon: '💼', name: 'Co-Work' },
    kantin_kantor: { icon: '🍽️', name: 'Kantin' },
    bank_atm: { icon: '🏧', name: 'Bank/ATM' },
    pasar_sayur: { icon: '🥬', name: 'Sayur' },
    pasar_ayam_ikan: { icon: '🐟', name: 'Ayam/Ikan' },
    pasar_sembako: { icon: '🛒', name: 'Sembako' },
    pasar_nasgor: { icon: '🍳', name: 'Nasgor' },
    pasar_loak: { icon: '🧰', name: 'Loak' },
    pasar_baju: { icon: '👕', name: 'Baju' },
    pasar_perabot: { icon: '🪑', name: 'Perabot' },
    pasar_cupang: { icon: '🐠', name: 'Cupang' },
    pasar_duren: { icon: '🍈', name: 'Toko Duren' },
    gang_kos: { icon: '➡️', name: 'Gang Kos', isRoad: true },
    area_kafe: { icon: '↗️', name: 'Jl. Kafe', isRoad: true },
    area_kampus: { icon: '↙️', name: 'Kampus', isRoad: true },
    area_pasar: { icon: '➡️', name: 'Pasar', isRoad: true },
    area_kantor: { icon: '➡️', name: 'Kantor', isRoad: true },
  };
  const found = map[target];
  if (found) return { icon: found.icon, name: found.name, isRoad: Boolean(found.isRoad) };
  return { icon: '📍', name: fallback.slice(0, 14), isRoad: false };
}

/**
 * Lightweight SVG/DOM city & local area minimap modal.
 * Zero render cost while closed; polls player coordinates at 4 Hz only while open.
 */
export function CityMinimapContent({
  currentLoc,
  getPlayerPosition,
}: {
  currentLoc: LocationConfig;
  getPlayerPosition: () => { x: number; y: number } | null;
}) {
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const sync = () => {
      setPlayerPos(getPlayerPosition() || currentLoc.spawn);
    };
    sync();
    const timer = window.setInterval(sync, 250);
    return () => window.clearInterval(timer);
  }, [currentLoc, getPlayerPosition]);

  const activeDistrict = LOCATION_TO_DISTRICT[currentLoc.id] || 'gang_kos';
  const pos = playerPos || currentLoc.spawn;
  const pxPct = Math.max(4, Math.min(96, (pos.x / Math.max(1, currentLoc.width)) * 100));
  const pyPct = Math.max(6, Math.min(94, (pos.y / Math.max(1, currentLoc.height)) * 100));

  return (
    <div className="sak-minimap-grid space-y-3">
          {/* 1. Local Area Real-Time Minimap */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#5C3A22]">
              <span className="flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-[#C96A2B]" />
                Denah {currentLoc.name}
              </span>
              <span className="text-[10px] font-semibold text-[#8A6244]">
                Titik oranye = Kamu
              </span>
            </div>

            <div className="sak-minimap-local-box relative w-full aspect-square rounded-2xl bg-[#EFE1C6] border-2 border-[#B99870] overflow-hidden shadow-inner">
              {/* Subtle lightweight isometric grid & diagonal avenue guide */}
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
                aria-hidden="true"
              >
                <defs>
                  <pattern id="miniGrid" width="12.5" height="12.5" patternUnits="userSpaceOnUse">
                    <path
                      d="M 12.5 0 L 0 0 0 12.5"
                      fill="none"
                      stroke="#B3926B"
                      strokeWidth="0.4"
                    />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#miniGrid)" />
                {currentLoc.theme === 'outdoor_gang' && (
                  <path
                    d="M 10 92 L 90 12"
                    stroke="#D6BE96"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                )}
              </svg>

              {/* Portal / Building Pins */}
              {currentLoc.portals.map((portal) => {
                const leftPct = Math.max(8, Math.min(92, (portal.x / Math.max(1, currentLoc.width)) * 100));
                const topPct = Math.max(8, Math.min(92, (portal.y / Math.max(1, currentLoc.height)) * 100));
                const pin = shortPortalPin(portal.target, portal.label);
                return (
                  <div
                    key={portal.id}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold leading-none whitespace-nowrap shadow-xs ${
                        pin.isRoad
                          ? 'bg-[#2E6244]/92 border-[#A7DFBA] text-white'
                          : 'bg-[#FFF9ED]/95 border-[#8E6242] text-[#3E2414]'
                      }`}
                    >
                      {pin.icon} {pin.name}
                    </span>
                  </div>
                );
              })}

              {/* Real-Time Player Marker */}
              <div
                style={{ left: `${pxPct}%`, top: `${pyPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center pointer-events-none"
              >
                <span className="relative flex h-4 w-4 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E66A25] opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#D95B16] border-2 border-white shadow" />
                </span>
                <span className="mt-0.5 px-1.5 py-0.5 rounded bg-[#4A2E1B] text-[#FFE8B8] text-[8.5px] font-extrabold leading-none shadow">
                  Kamu
                </span>
              </div>
            </div>
          </div>

          {/* 2. City District Overview */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#5C3A22]">
              <MapPin className="w-3.5 h-3.5 text-[#3F7A53]" />
              <span>Jaringan Area Kota Nawasena</span>
            </div>

            <div className="sak-minimap-city-box relative w-full h-[142px] rounded-2xl bg-[#F4E7CF] border-2 border-[#C7AA84] overflow-hidden">
              {/* Road connections */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <line x1="22" y1="78" x2="48" y2="50" stroke="#9B7553" strokeWidth="2.2" />
                <line x1="48" y1="50" x2="74" y2="20" stroke="#9B7553" strokeWidth="2.2" />
                <line x1="48" y1="50" x2="82" y2="62" stroke="#9B7553" strokeWidth="2.2" />
                <line
                  x1="48"
                  y1="50"
                  x2="20"
                  y2="22"
                  stroke="#9B7553"
                  strokeWidth="1.6"
                  strokeDasharray="3 2.5"
                />
              </svg>

              {CITY_DISTRICTS.map((d) => {
                const isHere = d.id === activeDistrict;
                return (
                  <div
                    key={d.id}
                    style={{ left: `${d.x}%`, top: `${d.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-lg border text-center shadow-xs max-w-[116px] ${
                      isHere
                        ? 'bg-[#C96A2B] border-[#FFF2D2] text-white ring-2 ring-[#FCE277]/70 z-10'
                        : 'bg-[#FFFBF2]/95 border-[#A6825E] text-[#4A2E1B]'
                    }`}
                  >
                    <p className="text-[9px] font-extrabold leading-tight whitespace-nowrap">
                      {isHere ? '📍 ' : ''}
                      {d.title}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Landmark Directory */}
            <div className="sak-minimap-dir grid grid-cols-1 gap-1 pt-0.5">
              {CITY_DISTRICTS.map((d) => {
                const isHere = d.id === activeDistrict;
                return (
                  <div
                    key={`dir_${d.id}`}
                    className={`px-2.5 py-1.5 rounded-xl border text-[10px] leading-snug ${
                      isHere
                        ? 'bg-[#FFF3DC] border-[#D98842] text-[#4A2E1B]'
                        : 'bg-[#FFFBF4]/80 border-[#DEC8A8] text-[#6B4A32]'
                    }`}
                  >
                    <span className="font-bold">
                      {isHere ? '📍 ' : '• '}
                      {d.title}:
                    </span>{' '}
                    <span>{d.landmarks}</span>
                  </div>
                );
              })}
            </div>
          </div>
    </div>
  );
}

export function CityMinimapModal({ open, onClose, currentLoc, getPlayerPosition }: Props) {
  if (!open) return null;

  return (
    <div
      onClick={() => {
        soundFX.tap();
        onClose();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className="sak-modal-backdrop absolute inset-0 z-45 bg-[#160F0B]/72 backdrop-blur-[2px] flex items-center justify-center p-3.5 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sak-minimap-card w-full max-w-[362px] max-h-[88dvh] flex flex-col rounded-[24px] bg-[#FAF2E4] border-[3px] border-[#6D4832] shadow-2xl overflow-hidden text-[#3E2414]"
      >
        <div className="sak-modal-header px-4 py-3 bg-[#4A2E1B] text-[#FFF7E8] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[#F8D38C] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm leading-tight truncate">
                Peta Kota Nawasena
              </h2>
              <p className="text-[10px] text-[#E9D4B5] truncate">
                Posisi saat ini: {currentLoc.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            aria-label="Tutup Peta"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="sak-modal-body flex-1 overflow-y-auto cozy-scroll p-3.5">
          <CityMinimapContent currentLoc={currentLoc} getPlayerPosition={getPlayerPosition} />
        </div>
      </div>
    </div>
  );
}
