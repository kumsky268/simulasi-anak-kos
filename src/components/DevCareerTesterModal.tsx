import { useEffect, useState } from 'react';
import { Briefcase, GraduationCap, MapPin, Rocket, Sparkles, X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { PLAYABLE_MAJORS } from '../game/data/majors';
import {
  CAREER_RANKS,
  formatRupiah,
  gameStore,
  getGraduationPredicate,
  NPCS,
} from '../game/state/GameStore';
import {
  OFFICE_CONTENT_PACK_IDS,
  OFFICE_CONTENT_PACK_META,
  OFFICE_MINIGAME_ENGINES,
  OFFICE_MINIGAME_META,
  resolveOfficeContentPack,
  type OfficeContentPackId,
  type OfficeMiniGameEngineId,
} from '../game/data/officeMiniGames';
import type { CalendarMonth, KosTier, LocationId, MajorId } from '../game/types';

const DEV_MODE_STORAGE_KEY = 'sak_dev_mode_v1';

/**
 * Mode DEV aktif otomatis saat `npm run dev`, atau bisa diaktifkan di build
 * produksi/preview dengan menambahkan `?dev=1` pada URL (matikan dengan `?dev=0`).
 */
export function isDevModeEnabled(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('dev');
    if (q === '1' || q === 'true') {
      window.localStorage.setItem(DEV_MODE_STORAGE_KEY, '1');
      return true;
    }
    if (q === '0' || q === 'false') {
      window.localStorage.removeItem(DEV_MODE_STORAGE_KEY);
      return false;
    }
    return window.localStorage.getItem(DEV_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export interface DevCareerJumpConfig {
  ipk: number;
  majorId: MajorId;
  careerLevel: number;
  location: LocationId;
  kosTier?: KosTier;
  unlockPartners: boolean;
  setMondayMorning: boolean;
  starterKit: boolean;
  playGraduationCg: boolean;
  preInterviewMode: boolean;
}

interface DevCareerTesterModalProps {
  open: boolean;
  initialMajorId: MajorId;
  initialIpk: number;
  initialCareerLevel: number;
  onClose: () => void;
  onApply: (config: DevCareerJumpConfig) => void;
  onTestOfficeEngine?: (engineId: OfficeMiniGameEngineId, contentPack: OfficeContentPackId) => void;
}

const IPK_PRESETS: { label: string; ipk: number; tag: string }[] = [
  { label: '2.40', ipk: 2.4, tag: 'Cukup' },
  { label: '2.80', ipk: 2.8, tag: 'Memuaskan' },
  { label: '3.25', ipk: 3.25, tag: 'Sangat (+10%)' },
  { label: '3.85', ipk: 3.85, tag: 'Cumlaude (+20%)' },
];

const TARGET_LOCATIONS: { id: LocationId; label: string; hint: string }[] = [
  {
    id: 'area_kantor',
    label: 'Kantin Nawa Corp & Area Kantor (09:30)',
    hint: 'Bang Tegar hadir · Interview Head Chef, Kantin & Lobby Nawa Corp',
  },
  {
    id: 'kafe',
    label: 'Kafe Kopi Senja (15:30)',
    hint: 'Bang Tegar hadir · Interview Pastry & Line Cook, Arfi & Gustavo',
  },
  {
    id: 'kantor_workspace',
    label: 'Ruang Kerja Nawa Corp',
    hint: 'Langsung tes kerja kantor penuh waktu & KPI',
  },
  {
    id: 'kos_tier3',
    label: 'Studio Cave (Kos Tier 3)',
    hint: 'Workstation remote, kerja kantor & studio desain',
  },
  {
    id: 'area_pasar',
    label: 'Pasar Nawasena',
    hint: 'Belanja bahan segar & pasar tradisional',
  },
];

export function DevCareerTesterModal({
  open,
  initialMajorId,
  initialIpk,
  initialCareerLevel,
  onClose,
  onApply,
  onTestOfficeEngine,
}: DevCareerTesterModalProps) {
  const [ipk, setIpk] = useState<number>(() =>
    initialIpk >= 1.5 ? Number(initialIpk.toFixed(2)) : 3.6
  );
  const [majorId, setMajorId] = useState<MajorId>(initialMajorId);
  const [careerLevel, setCareerLevel] = useState<number>(initialCareerLevel || 1);
  const [location, setLocation] = useState<LocationId>('area_kantor');
  const [setMondayMorning, setSetMondayMorning] = useState(true);
  const [unlockPartners, setUnlockPartners] = useState(true);
  const [starterKit, setStarterKit] = useState(true);
  const [playGraduationCg, setPlayGraduationCg] = useState(false);
  const [preInterviewMode, setPreInterviewMode] = useState(true);
  const [jumpMonth, setJumpMonth] = useState<CalendarMonth>(() => gameStore.getCalendarToday().calendarMonth);
  const [jumpDay, setJumpDay] = useState<number>(() => gameStore.getCalendarToday().calendarDay);
  const [jumpHour, setJumpHour] = useState<number>(9);
  const [skipPhaseCgs, setSkipPhaseCgs] = useState<boolean>(true);
  const [affTargetNpcId, setAffTargetNpcId] = useState<string>('all');
  const [devOfficePack, setDevOfficePack] = useState<OfficeContentPackId>(() =>
    resolveOfficeContentPack(initialMajorId)
  );

  useEffect(() => {
    if (!open) return;
    setMajorId(initialMajorId);
    setDevOfficePack(resolveOfficeContentPack(initialMajorId));
    setIpk(initialIpk >= 1.5 ? Number(initialIpk.toFixed(2)) : 3.6);
    setCareerLevel(Math.max(1, Math.min(CAREER_RANKS.length, initialCareerLevel || 1)));
  }, [open, initialMajorId, initialIpk, initialCareerLevel]);

  if (!isDevModeEnabled() || !open) return null;

  const pred = getGraduationPredicate(ipk);
  const selectedRank = CAREER_RANKS[Math.max(0, Math.min(CAREER_RANKS.length - 1, careerLevel - 1))];
  const effectiveDailyPay =
    pred.salaryBonusPct > 0
      ? Math.round((selectedRank.dailyBasePay * (1 + pred.salaryBonusPct / 100)) / 1000) * 1000
      : selectedRank.dailyBasePay;

  const stopProp = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      onPointerDown={stopProp}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="sak-modal-backdrop absolute inset-0 z-[75] bg-[#160F0B]/75 backdrop-blur-[2px] flex items-center justify-center p-3 select-none"
    >
      <div
        onClick={stopProp}
        className="sak-modal-card w-full max-w-[430px] max-h-[88dvh] flex flex-col bg-[#FBF4E7] border-[3px] border-[#6D4832] rounded-[22px] shadow-2xl overflow-hidden text-[#4A3123]"
      >
        <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#365775] text-[#FFF8EC] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-black/20 flex items-center justify-center shrink-0">
              <Rocket className="w-4 h-4 text-[#F9D276]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base leading-tight truncate">
                DEV Tester: Langsung Kerja (Fase 3)
              </h2>
              <p className="text-[10.5px] text-[#DCE6EE] truncate">
                Atur IPK lulus, jurusan, jabatan &amp; lokasi uji coba
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="sak-modal-body p-4 space-y-3.5 overflow-y-auto cozy-scroll text-xs">
          {/* IPK Section */}
          <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#4A3123] flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#C96B36]" />
                IPK Kelulusan
              </span>
              <span className="font-display font-bold text-base text-[#2E5D3C] tabular-nums">
                {ipk.toFixed(2)}
              </span>
            </div>

            <input
              type="range"
              min={1.5}
              max={4.0}
              step={0.05}
              value={ipk}
              onChange={(e) => setIpk(Number(e.target.value))}
              className="w-full accent-[#C96B36] cursor-pointer"
            />

            <div className="grid grid-cols-4 gap-1.5">
              {IPK_PRESETS.map((preset) => {
                const active = Math.abs(ipk - preset.ipk) < 0.01;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setIpk(preset.ipk);
                    }}
                    className={`px-1.5 py-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#C96B36] border-[#8F4616] text-white'
                        : 'bg-[#F4E7D1] hover:bg-[#ECD9BA] border-[#4A3123]/15 text-[#4A3123]'
                    }`}
                  >
                    <div className="font-bold text-[11px] tabular-nums">{preset.label}</div>
                    <div className="text-[9px] leading-tight opacity-90 truncate">{preset.tag}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg bg-[#F5EBDC] border border-[#C96B36]/25 px-2.5 py-2 text-[11px] space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Predikat Wisuda:</span>
                <span className="font-bold text-[#4A3123]">{pred.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Gaji Kantor ({selectedRank.title}):</span>
                <span className="font-bold text-[#2F6842] tabular-nums">
                  {formatRupiah(effectiveDailyPay)}/hari
                  {pred.salaryBonusPct > 0 ? ` (+${pred.salaryBonusPct}%)` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Hadiah Wisuda Ortu:</span>
                <span className="font-bold text-[#9A5B06] tabular-nums">
                  {pred.parentGiftMoney > 0 ? formatRupiah(pred.parentGiftMoney) : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Major Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#4A3123] block">Jurusan</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {PLAYABLE_MAJORS.map((m) => {
                const active = majorId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setMajorId(m.id);
                    }}
                    className={`px-2 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#365775] border-[#23394D] text-white'
                        : 'bg-[#FFFDF8] hover:bg-[#F4E7D1] border-[#4A3123]/15 text-[#4A3123]'
                    }`}
                  >
                    <div className="font-bold text-[11px] truncate">
                      {m.emoji} {m.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Career Rank Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#4A3123] flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#365775]" />
              Jabatan Kantor Awal
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {CAREER_RANKS.map((rank) => {
                const active = careerLevel === rank.level;
                return (
                  <button
                    key={rank.level}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setCareerLevel(rank.level);
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4E7A5B] border-[#355A40] text-white'
                        : 'bg-[#FFFDF8] hover:bg-[#F4E7D1] border-[#4A3123]/15 text-[#4A3123]'
                    }`}
                  >
                    <div className="font-bold text-[11px] truncate">
                      Lv.{rank.level} · {rank.title}
                    </div>
                    <div className="text-[10px] opacity-85 tabular-nums">
                      Pokok {formatRupiah(rank.dailyBasePay)}/hari
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spawn Location Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#4A3123] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C96B36]" />
              Spawn Langsung Ke
            </label>
            <div className="space-y-1.5">
              {TARGET_LOCATIONS.map((loc) => {
                const active = location === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setLocation(loc.id);
                    }}
                    className={`w-full px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F8E2C2] border-[#C96B36] text-[#4A3123]'
                        : 'bg-[#FFFDF8] hover:bg-[#F4E7D1] border-[#4A3123]/15 text-[#4A3123]'
                    }`}
                  >
                    <div className="font-bold text-[11.5px]">{loc.label}</div>
                    <div className="text-[10px] text-[#7A543E]">{loc.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Extra Toggles */}
          <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={preInterviewMode}
                onChange={(e) => setPreInterviewMode(e.target.checked)}
                className="accent-[#C96B36]"
              />
              <span className="text-[11px] font-bold text-[#8A4414]">
                Mulai sebelum dapat kerjaan (belum lulus interview kerja)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={setMondayMorning}
                onChange={(e) => setSetMondayMorning(e.target.checked)}
                className="accent-[#365775]"
              />
              <span className="text-[11px] font-semibold">
                Set hari Senin (09:30 Area Kantor / 15:30 Kafe / 08:00 lainnya) &amp; reset jatah shift
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={unlockPartners}
                onChange={(e) => setUnlockPartners(e.target.checked)}
                className="accent-[#365775]"
              />
              <span className="text-[11px] font-semibold">
                Akrab Arfi, Gustavo &amp; Tania (75) — buka bisnis &amp; bonus KPI
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={starterKit}
                onChange={(e) => setStarterKit(e.target.checked)}
                className="accent-[#365775]"
              />
              <span className="text-[11px] font-semibold">
                Bekal tester (Rp2,5 jt, Laptop Lv.3, Stat 100%)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={playGraduationCg}
                onChange={(e) => setPlayGraduationCg(e.target.checked)}
                className="accent-[#365775]"
              />
              <span className="text-[11px] font-semibold">
                Putar cutscene Wisuda (CG4A) dulu
              </span>
            </label>
          </div>
          {/* Jalur Kantor Quick Tester */}
          <div className="p-3 rounded-xl bg-[#EBF4FA] border border-[#4A5D6E]/35 space-y-2">
            <p className="text-[11px] font-extrabold text-[#284E6B]">
              Pintasan Tes Jalur Kantor (IT / Manajemen / Ilkom)
            </p>
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                gameStore.devSimulateKantorHire(careerLevel);
                onClose();
              }}
              className="w-full px-2 py-1.5 rounded-lg bg-[#4A5D6E] hover:bg-[#3B4B59] text-white text-[10.5px] font-bold cursor-pointer"
            >
              Simulasi Lolos Interview Pak Hendra (Nawa Corp)
            </button>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    gameStore.devSetKantorRank(lv);
                  }}
                  className="px-1.5 py-1.5 rounded-lg bg-[#FFFDF8] hover:bg-[#DCEAF5] border border-[#4A5D6E]/35 text-[#284E6B] text-[10px] font-bold cursor-pointer"
                >
                  Lv.{lv}
                </button>
              ))}
            </div>
            <div className="pt-1 border-t border-[#4A5D6E]/15 space-y-1.5">
              <p className="text-[10px] font-bold text-[#284E6B]">
                Simulasi Sesi Pagi → Istirahat → Siang:
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Pagi 08:30', hour: 8, reset: true },
                  { label: 'Istirahat 12:15', hour: 12, reset: false },
                  { label: 'Siang 13:30', hour: 13, reset: false },
                ].map((s) => (
                  <button
                    key={s.hour}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      gameStore.devSetOfficeHour(s.hour, s.reset);
                      onClose();
                    }}
                    className="px-1.5 py-1.5 rounded-lg bg-[#FFFDF8] hover:bg-[#DCEAF5] border border-[#4A5D6E]/30 text-[#284E6B] text-[10px] font-bold cursor-pointer"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              {onTestOfficeEngine && (
                <>
                  <p className="text-[10px] font-bold text-[#284E6B] pt-0.5">
                    Pilih Bank Konten Jurusan:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {OFFICE_CONTENT_PACK_IDS.map((packId) => {
                      const pm = OFFICE_CONTENT_PACK_META[packId];
                      const active = devOfficePack === packId;
                      return (
                        <button
                          key={packId}
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setDevOfficePack(packId);
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold truncate cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#284E6B] border-[#1B354A] text-white'
                              : 'bg-[#FFFDF8] hover:bg-[#DCEAF5] border-[#4A5D6E]/30 text-[#284E6B]'
                          }`}
                        >
                          {pm.emoji} {pm.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] font-bold text-[#284E6B] pt-0.5">
                    Uji Langsung 5 Engine Kantor ({OFFICE_CONTENT_PACK_META[devOfficePack].shortLabel}):
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {OFFICE_MINIGAME_ENGINES.map((engId) => {
                      const meta = OFFICE_MINIGAME_META[engId];
                      return (
                        <button
                          key={engId}
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            onTestOfficeEngine(engId, devOfficePack);
                            onClose();
                          }}
                          className={`px-2 py-1.5 rounded-lg ${meta.accentBg} hover:opacity-90 text-white text-[10px] font-bold truncate cursor-pointer`}
                        >
                          {meta.emoji} {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Tata Boga Quick Tester */}
          <div className="p-3 rounded-xl bg-[#FBEFE2] border border-[#C96B36]/35 space-y-2">
            <p className="text-[11px] font-extrabold text-[#7A3F1A]">
              Pintasan Pangkat Gaji S1 Tata Boga (Kantin + Kafe)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Lv.1 (0 shift)', shifts: 0 },
                { label: 'Lv.2 (8 shift)', shifts: 8 },
                { label: 'Lv.3 (16 shift)', shifts: 16 },
              ].map((preset) => (
                <button
                  key={preset.shifts}
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    gameStore.devSetBogaRank(preset.shifts);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-[#FFFDF8] hover:bg-[#F5DEC6] border border-[#C96B36]/35 text-[#7A3F1A] text-[10px] font-bold cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Seni Rupa Quick Tester */}
          <div className="p-3 rounded-xl bg-[#EEF1E4] border border-[#5E7350]/35 space-y-2">
            <p className="text-[11px] font-extrabold text-[#3E4E34]">
              Pintasan Tes S1 Seni Rupa &amp; Desain (NawaJobs)
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devSimulateSeniHire('seni_desainer_grafis');
                  onClose();
                }}
                className="px-2 py-1.5 rounded-lg bg-[#365775] hover:bg-[#2A455E] text-white text-[10.5px] font-bold cursor-pointer"
              >
                Terima Pak Hendra (Kantor)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devSimulateSeniHire('seni_ilustrator_stylist');
                  onClose();
                }}
                className="px-2 py-1.5 rounded-lg bg-[#9E5A63] hover:bg-[#854951] text-white text-[10.5px] font-bold cursor-pointer"
              >
                Terima Jessyln (Kafe)
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Lv.1 (0 shift)', shifts: 0 },
                { label: 'Lv.2 (8 shift)', shifts: 8 },
                { label: 'Lv.3 (16 shift)', shifts: 16 },
              ].map((preset) => (
                <button
                  key={preset.shifts}
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    gameStore.devSetSeniRank(preset.shifts);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-[#FFFDF8] hover:bg-[#E1E7D2] border border-[#5E7350]/35 text-[#3E4E34] text-[10px] font-bold cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kalender, Lompat Tanggal Bebas & 4 Event Bulanan */}
          <div className="p-3 rounded-xl bg-[#FDF2E9] border border-[#C96B36]/35 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold text-[#7A3B1E]">
                Lompat Tanggal &amp; 4 Event Bulanan
              </p>
              <label className="flex items-center gap-1 text-[10px] font-bold text-[#7A3B1E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipPhaseCgs}
                  onChange={(e) => setSkipPhaseCgs(e.target.checked)}
                  className="accent-[#C96B36]"
                />
                Lewati CG fase
              </label>
            </div>

            <div className="grid grid-cols-4 gap-1.5 items-end">
              <label className="text-[9.5px] font-bold text-[#6D4832]">
                Bulan
                <select
                  value={jumpMonth}
                  onChange={(e) => setJumpMonth(Number(e.target.value) as CalendarMonth)}
                  className="mt-0.5 w-full px-1.5 py-1 rounded-lg bg-white border border-[#C96B36]/35 text-[11px] font-bold"
                >
                  {[1, 2, 3, 4].map((m) => (
                    <option key={m} value={m}>
                      Bln {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[9.5px] font-bold text-[#6D4832]">
                Tanggal
                <select
                  value={jumpDay}
                  onChange={(e) => setJumpDay(Number(e.target.value))}
                  className="mt-0.5 w-full px-1.5 py-1 rounded-lg bg-white border border-[#C96B36]/35 text-[11px] font-bold"
                >
                  {Array.from({ length: 14 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      Tgl {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[9.5px] font-bold text-[#6D4832]">
                Jam
                <select
                  value={jumpHour}
                  onChange={(e) => setJumpHour(Number(e.target.value))}
                  className="mt-0.5 w-full px-1.5 py-1 rounded-lg bg-white border border-[#C96B36]/35 text-[11px] font-bold"
                >
                  {[7, 9, 12, 15, 18, 19, 21].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devJumpToCalendarDate(jumpMonth, jumpDay, jumpHour, { skipPhaseCgs });
                  onClose();
                }}
                className="py-1.5 px-2 rounded-lg bg-[#C96B36] hover:bg-[#B45C2B] text-white text-[10.5px] font-bold cursor-pointer"
              >
                Lompat
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {[
                { label: '+1 Hari', days: 1 },
                { label: '+7 Hari', days: 7 },
                { label: '+14 Hari', days: 14 },
              ].map((s) => (
                <button
                  key={s.days}
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    gameStore.devAdvanceDays(s.days, skipPhaseCgs);
                    onClose();
                  }}
                  className="py-1 rounded-lg bg-[#FFFDF8] hover:bg-[#F3E2CE] border border-[#C96B36]/30 text-[#7A3B1E] text-[10px] font-bold cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devJumpToCalendarDate(1, 1, 7, { skipPhaseCgs, yearOffset: 1 });
                  onClose();
                }}
                className="py-1 rounded-lg bg-[#FFFDF8] hover:bg-[#F3E2CE] border border-[#C96B36]/30 text-[#7A3B1E] text-[10px] font-bold cursor-pointer"
              >
                +1 Thn
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devJumpToCalendarDate(1, 8, 19, { skipPhaseCgs });
                  gameStore.travelTo('area_pasar');
                  onClose();
                }}
                className="px-2 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[10.5px] font-bold cursor-pointer"
              >
                🍈 Bln 1 Tgl 8 19:00 (Lomba Duren)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devJumpToCalendarDate(2, 4, 10, { skipPhaseCgs });
                  gameStore.travelTo('area_pasar');
                  onClose();
                }}
                className="px-2 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[10.5px] font-bold cursor-pointer"
              >
                🎊 Bln 2 Tgl 4 (HUT 20%)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devJumpToCalendarDate(3, 11, 10, { skipPhaseCgs });
                  gameStore.travelTo('gang_kos');
                  onClose();
                }}
                className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold cursor-pointer"
              >
                🇮🇩 Bln 3 Tgl 11 (17-an)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  gameStore.devJumpToCalendarDate(4, 14, 19, { skipPhaseCgs });
                  gameStore.travelTo('gang_kos');
                  onClose();
                }}
                className="px-2 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white text-[10.5px] font-bold cursor-pointer"
              >
                🎆 Bln 4 Tgl 14 (Tahun Baru)
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                gameStore.devResetSeasonalEventsForCurrentYear();
              }}
              className="w-full py-1.5 rounded-lg bg-[#FFFDF8] hover:bg-[#F3E2CE] border border-[#C96B36]/30 text-[#7A3B1E] text-[10px] font-bold cursor-pointer"
            >
              ↺ Reset Status Semua Event Tahun Ini
            </button>
          </div>

          {/* Atur Afinitas NPC Tester */}
          <div className="p-3 rounded-xl bg-[#FCEEF2] border border-[#C95C78]/35 space-y-2">
            <p className="text-[11px] font-extrabold text-[#7A2A42]">
              Atur Afinitas NPC (Tes Bab 1–3 &amp; Ultah)
            </p>
            <select
              value={affTargetNpcId}
              onChange={(e) => setAffTargetNpcId(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#C95C78]/35 text-[11px] font-bold text-[#4A2E1B]"
            >
              <option value="all">Semua NPC sekaligus</option>
              {NPCS.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({n.roleLabel || n.role})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '25 (Bab 1)', val: 25 },
                { label: '45 (Bab 2)', val: 45 },
                { label: '70 (Akrab)', val: 70 },
                { label: '100 (Maks)', val: 100 },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    gameStore.devSetNpcAffinity(affTargetNpcId, p.val);
                  }}
                  className="py-1.5 px-1 rounded-lg bg-[#FFFDF8] hover:bg-[#F7DCE4] border border-[#C95C78]/35 text-[#7A2A42] text-[10px] font-bold cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="sak-modal-footer px-4 py-3 bg-[#F3E6D3] border-t border-[#4A3123]/15 shrink-0 space-y-2">
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              gameStore.resetJobInterviewCooldowns();
            }}
            className="w-full py-1.5 rounded-xl bg-[#FFFDF8] hover:bg-[#EFE2CE] border border-[#6D4832]/30 text-[#5D3D2A] font-bold text-[11px] transition-colors cursor-pointer"
          >
            Reset Cooldown Interview NawaJobs
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onApply({
                ipk,
                majorId,
                careerLevel,
                location,
                unlockPartners,
                setMondayMorning,
                starterKit,
                playGraduationCg,
                preInterviewMode,
              });
            }}
            className="w-full py-2.5 rounded-xl bg-[#3F7A53] hover:bg-[#356947] active:scale-[0.98] border-2 border-[#2C563A] text-white font-display font-bold text-sm shadow-md flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {preInterviewMode ? 'Lulus & Tes Mulai Cari Kerja' : 'Langsung Masuk Tahap Kerja'}
          </button>
        </div>
      </div>
    </div>
  );
}
