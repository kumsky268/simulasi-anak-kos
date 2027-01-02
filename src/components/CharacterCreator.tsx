import { useEffect, useState } from 'react';
import { Footprints, Lock, RotateCcw, RotateCw, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  getHairsForGender,
  getOutfitsForGender,
  getPaperDollHairDef,
  getPaperDollOutfitDef,
  normalizePlayerAppearance,
  PAPER_DOLL_HAIR_COLORS,
  preloadAllPaperDollSprites,
  STARTER_PAPER_DOLL_OUTFIT_IDS,
  type PaperDollOutfitId,
} from '../game/art/PaperDollSprites';
import type { CardinalDir } from '../game/art/WalksheetLoader';
import { formatRupiah } from '../game/state/GameStore';
import {
  getMajorDef,
  PLAYABLE_MAJORS,
  UPCOMING_MAJOR_TEASERS,
} from '../game/data/majors';
import { getSeasonPhase } from '../game/data/calendarEvents';
import type {
  CalendarDate,
  CalendarMonth,
  CharacterAppearance,
  Gender,
  MajorId,
  OutfitId,
} from '../game/types';
import { soundFX } from '../game/audio/SoundFX';
import { SpriteSheetPreview } from './SpriteSheetPreview';

interface Props {
  mode: 'create' | 'wardrobe';
  initialName?: string;
  initialAppearance: CharacterAppearance;
  initialMajorId?: MajorId;
  initialBirthday?: CalendarDate | null;
  ownedOutfits: OutfitId[];
  hasSavedGame?: boolean;
  onContinueSaved?: () => void;
  onConfirm: (
    name: string,
    appearance: CharacterAppearance,
    majorId: MajorId,
    playerBirthday?: CalendarDate
  ) => void;
  onClose?: () => void;
  onBackToTitle?: () => void;
  onOpenShop?: () => void;
}

const CARDINAL_ORDER: CardinalDir[] = ['down', 'right', 'up', 'left'];
const CARDINAL_LABELS: Record<CardinalDir, string> = {
  down: 'Depan',
  right: 'Samping Kanan',
  up: 'Belakang',
  left: 'Samping Kiri',
};

export function CharacterCreator({
  mode,
  initialName = '',
  initialAppearance,
  initialMajorId = 'it',
  initialBirthday,
  ownedOutfits,
  hasSavedGame,
  onContinueSaved,
  onConfirm,
  onClose,
  onBackToTitle,
  onOpenShop,
}: Props) {
  const [name, setName] = useState(() =>
    mode === 'create'
      ? initialAppearance.gender === 'cewek'
        ? 'Nadia'
        : 'Raka'
      : initialName || 'Raka'
  );
  const [appearance, setAppearance] = useState<CharacterAppearance>(() =>
    normalizePlayerAppearance(initialAppearance)
  );
  const [majorId, setMajorId] = useState<MajorId>(initialMajorId);
  const [birthday, setBirthday] = useState<CalendarDate>(
    () => initialBirthday || { month: 1, day: 6 }
  );
  const [dirIdx, setDirIdx] = useState(0);
  const [previewWalk, setPreviewWalk] = useState(true);
  const [tab, setTab] = useState<'dasar' | 'rambut' | 'baju'>(
    mode === 'wardrobe' ? 'rambut' : 'dasar'
  );
  const [lockedHint, setLockedHint] = useState<{ label: string; price: number; source?: 'starter' | 'pasar' | 'online' } | null>(null);

  // Preload all paper-doll PNG sprite sheets in background so wardrobe switching never flickers
  useEffect(() => {
    preloadAllPaperDollSprites();
  }, []);

  const currentCardinal = CARDINAL_ORDER[dirIdx];

  const isOutfitUnlocked = (outfitId: PaperDollOutfitId) => {
    if (mode === 'create') {
      return STARTER_PAPER_DOLL_OUTFIT_IDS.includes(outfitId);
    }
    return ownedOutfits.includes(outfitId);
  };

  const rotate = (delta: number) => {
    soundFX.tap();
    setDirIdx((prev) => (prev + delta + CARDINAL_ORDER.length) % CARDINAL_ORDER.length);
  };

  const setGender = (gender: Gender) => {
    if (mode !== 'create' || appearance.gender === gender) return;
    soundFX.tap();
    setLockedHint(null);
    if (mode === 'create') {
      setName((prevName) => {
        const trimmed = prevName.trim();
        if (gender === 'cewek' && (trimmed === 'Raka' || trimmed === 'Budi' || trimmed === '')) {
          return 'Nadia';
        }
        if (gender === 'cowok' && (trimmed === 'Nadia' || trimmed === '')) {
          return 'Raka';
        }
        return prevName;
      });
    }
    setAppearance((prev) => {
      const currentHair = getPaperDollHairDef(prev.hairStyle, prev.gender);
      const currentOutfit = getPaperDollOutfitDef(prev.outfit, prev.gender);

      const nextHairStyle =
        currentHair.gender === 'unisex' || currentHair.gender === gender
          ? currentHair.id
          : gender === 'cewek'
            ? 'bob_pendek'
            : 'kasual_acak';

      const canKeepOutfit =
        (currentOutfit.gender === 'unisex' || currentOutfit.gender === gender) &&
        isOutfitUnlocked(currentOutfit.id);

      const nextOutfit = canKeepOutfit
        ? currentOutfit.id
        : gender === 'cewek'
          ? 'cardigan_rok'
          : 'hoodie_biru';

      return normalizePlayerAppearance({
        ...prev,
        gender,
        hairStyle: nextHairStyle,
        outfit: nextOutfit,
      });
    });
  };

  const genderHairs = getHairsForGender(appearance.gender);
  const allGenderOutfits = getOutfitsForGender(appearance.gender);
  const visibleOutfits = [...allGenderOutfits].sort((a, b) => {
    const aUnlocked = isOutfitUnlocked(a.id) ? 0 : 1;
    const bUnlocked = isOutfitUnlocked(b.id) ? 0 : 1;
    return aUnlocked - bUnlocked;
  });
  const unlockedCount = allGenderOutfits.filter((o) => isOutfitUnlocked(o.id)).length;

  const activeColorLabel =
    PAPER_DOLL_HAIR_COLORS.find(
      (c) => c.hex.toLowerCase() === appearance.hairColor.toLowerCase()
    )?.label || 'Kustom';

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="w-full h-full flex flex-col bg-[#FBF4E7] text-[#4A3123] overflow-hidden select-none"
    >
      {/* Header */}
      <div
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)' }}
        className="sak-creator-header flex items-center justify-between px-4 pb-3 bg-[#6D4832] text-[#FFF8EC] shrink-0"
      >
        <div className="sak-creator-title-group flex flex-col">
          <h1 className="sak-creator-title font-display text-lg font-bold leading-tight">
            {mode === 'create' ? 'Simulasi Anak Kos' : 'Lemari Pakaian'}
          </h1>
          <p className="sak-creator-subtitle text-[11px] text-[#EED9BD]">
            {mode === 'create'
              ? 'Mahasiswa Kelas Reguler • Buat Karaktermu'
              : 'Ganti gaya rambut, hijab & outfit'}
          </p>
        </div>
        {mode === 'create' && onBackToTitle && (
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onBackToTitle();
            }}
            className="sak-creator-close-btn px-3 py-1.5 rounded-xl bg-[#573826] hover:bg-[#492E1F] text-xs font-bold flex items-center gap-1 active:scale-95 transition-transform"
            aria-label="Kembali ke Menu"
          >
            <X className="w-4 h-4" />
            <span>Menu</span>
          </button>
        )}
        {mode === 'wardrobe' && onClose && (
          <button
            onClick={onClose}
            className="sak-creator-close-btn w-9 h-9 rounded-full bg-[#573826] flex items-center justify-center hover:bg-[#492E1F] active:scale-95 transition-transform"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Responsive Body: Vertical in Portrait, 2-Column Side-by-Side in Landscape */}
      <div className="sak-creator-body flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Live 4-Direction 3-Layer Paper Doll Stage */}
      <div className="sak-creator-preview relative flex flex-col items-center justify-center py-3 bg-gradient-to-b from-[#EFE0C7] to-[#FBF4E7] border-b border-[#4A3123]/12 shrink-0">
        <div className="sak-creator-stage-row flex items-center gap-4">
          <button
            type="button"
            onClick={() => rotate(-1)}
            className="sak-creator-rotate-btn w-10 h-10 rounded-full bg-[#FFF9EF] border-2 border-[#4A3123]/25 flex items-center justify-center text-[#4A3123] hover:bg-[#F5E6CC] active:scale-95 transition-transform shrink-0"
            aria-label="Putar Kiri"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="relative flex flex-col items-center">
            <SpriteSheetPreview
              appearance={appearance}
              cardinalDir={currentCardinal}
              animateWalk={previewWalk}
              fps={7}
            />
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[11px] font-medium text-[#7A543E]">
                {CARDINAL_LABELS[currentCardinal]}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setPreviewWalk((w) => !w);
                }}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 border transition-colors ${
                  previewWalk
                    ? 'bg-[#C96B36] text-white border-[#C96B36]'
                    : 'bg-[#FFF9EF] text-[#6B4A35] border-[#4A3123]/20'
                }`}
              >
                <Footprints className="w-3 h-3" />
                {previewWalk ? 'Jalan' : 'Diam'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => rotate(1)}
            className="sak-creator-rotate-btn w-10 h-10 rounded-full bg-[#FFF9EF] border-2 border-[#4A3123]/25 flex items-center justify-center text-[#4A3123] hover:bg-[#F5E6CC] active:scale-95 transition-transform shrink-0"
            aria-label="Putar Kanan"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {mode === 'create' && (() => {
          const chosen = getMajorDef(majorId);
          return (
            <div className="sak-creator-major-chip-left hidden mt-2 px-2.5 py-1 rounded-lg bg-[#FFFDF8] border border-[#4A3123]/15 text-[10px] font-bold text-[#4A2E1B] max-w-[92%] truncate">
              {chosen.emoji} {chosen.name}
            </div>
          );
        })()}
      </div>

      {/* Right Column in Landscape: Tabs + Form + CTA */}
      <div className="sak-creator-panel flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Category Tabs */}
      <div className="sak-creator-tabs flex gap-1.5 px-4 pt-3 pb-2 shrink-0">
        {(mode === 'create'
          ? ([
              { id: 'dasar', label: 'Identitas' },
              { id: 'rambut', label: 'Rambut & Hijab' },
              { id: 'baju', label: 'Outfit' },
            ] as const)
          : ([
              { id: 'rambut', label: 'Rambut & Hijab' },
              { id: 'baju', label: 'Outfit' },
            ] as const)
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundFX.tap();
              setTab(t.id);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#C96B36] text-[#FFFDF8] shadow-sm'
                : 'bg-[#EFE2CC] text-[#6B4A35] hover:bg-[#E7D4B6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Customization Controls */}
      <div className="sak-creator-scroll flex-1 min-h-0 overflow-y-auto cozy-scroll px-4 py-2 space-y-4">
        {mode === 'create' && tab === 'dasar' && (
          <>
            {mode === 'create' && (
              <div>
                <label className="block text-xs font-semibold text-[#6B4A35] mb-1.5">
                  Nama Karakter
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan namamu..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border-2 border-[#4A3123]/20 text-sm font-semibold text-[#4A3123] focus:outline-none focus:border-[#C96B36]"
                />
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-[#6B4A35] mb-1.5">
                Gender & Base Karakter
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['cowok', 'cewek'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-colors ${
                      appearance.gender === g
                        ? 'bg-[#F8E2C2] border-[#C96B36] text-[#4A3123]'
                        : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#7A543E]'
                    }`}
                  >
                    {g === 'cowok' ? 'Cowok' : 'Cewek'}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#8B654E] mt-2 leading-relaxed">
                Mengganti gender otomatis menyesuaikan base tubuh, rambut, dan outfit default. Item unisex tetap bisa dipakai keduanya.
              </p>
            </div>

            {mode === 'create' && (() => {
              const season = getSeasonPhase(birthday.month);
              return (
                <div className="p-3 rounded-2xl bg-[#FFFDF8] border-2 border-[#4A3123]/15 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#4A2E1B]">
                      🎂 Tanggal Lahir
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${season.badgeClass}`}>
                      Bln {birthday.month}, Tgl {birthday.day} • {season.emoji} {season.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([1, 2, 3, 4] as CalendarMonth[]).map((m) => {
                      const s = getSeasonPhase(m);
                      const active = birthday.month === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setBirthday((prev) => ({ ...prev, month: m }));
                          }}
                          className={`py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                            active
                              ? 'bg-[#C96B36] border-[#A95424] text-white'
                              : 'bg-[#FBF4E7] border-[#4A3123]/15 text-[#6B4A35] hover:bg-[#EFE0C7]'
                          }`}
                        >
                          Bln {m} {s.emoji}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: 14 }, (_, i) => i + 1).map((d) => {
                      const active = birthday.day === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setBirthday((prev) => ({ ...prev, day: d }));
                          }}
                          className={`h-7 rounded-md border text-[11px] font-extrabold tabular-nums transition-colors ${
                            active
                              ? 'bg-[#C96B36] border-[#A95424] text-white'
                              : 'bg-[#FBF4E7] border-[#4A3123]/15 text-[#6B4A35] hover:bg-[#EFE0C7]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {mode === 'create' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#4A2E1B]">
                    🎓 Pilih Jurusan Kuliah (Nawasena University)
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFE0C7] text-[#7A543E]">
                    {PLAYABLE_MAJORS.length} Jurusan
                  </span>
                </div>
                <p className="text-[10.5px] text-[#7A543E] leading-snug">
                  Pilihan jurusan menentukan materi kelas, jenis mini-game kuliah, &amp; tugas mingguanmu. Pilih yang paling cocok!
                </p>

                <div className="grid grid-cols-1 gap-2">
                  {PLAYABLE_MAJORS.map((m) => {
                    const selected = majorId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          setMajorId(m.id);
                        }}
                        className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                          selected
                            ? `${m.accentBg} ${m.accentBorder} ${m.accentText} shadow-sm ring-2 ring-offset-1 ring-[#C96B36]/30`
                            : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#6B4A35] hover:border-[#C96B36]/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-xs flex items-center gap-1.5">
                            <span className="text-base leading-none">{m.emoji}</span>
                            <span>{m.name}</span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold shrink-0 ${m.badgeBg} ${m.badgeText}`}
                          >
                            {m.difficultyLabel}
                          </span>
                        </div>
                        <p className="text-[10.5px] mt-1 leading-snug font-medium opacity-90">
                          {m.summary}
                        </p>
                        <div className="mt-1.5 pt-1.5 border-t border-current/10 space-y-0.5 text-[10px] opacity-85">
                          <p>
                            <strong className="font-bold">Kelebihan:</strong> {m.strengths}
                          </p>
                          <p>
                            <strong className="font-bold">Tantangan:</strong> {m.challenge}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] text-[#8B654E]">
                  <span className="font-semibold">Update berikutnya:</span>
                  {UPCOMING_MAJOR_TEASERS.map((t) => (
                    <span
                      key={t.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFE5D4] border border-[#C9B39A]/70 font-semibold text-[#6D4832]"
                    >
                      <span>{t.emoji}</span>
                      <span>{t.name}</span>
                      <span className="opacity-70">({t.note})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'rambut' && (
          <>
            <div>
              <span className="block text-xs font-semibold text-[#6B4A35] mb-1.5">
                Model Rambut / Hijab ({genderHairs.length} gaya)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {genderHairs.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setAppearance((p) => ({
                        ...p,
                        hairStyle: h.id,
                        hairColor:
                          h.isHijab && p.hairColor === '#2B2625'
                            ? '#EEDCC6'
                            : p.hairColor,
                        useCustomSprite: false,
                      }));
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border-2 text-left transition-colors flex items-center justify-between gap-1 ${
                      appearance.hairStyle === h.id
                        ? 'bg-[#F8E2C2] border-[#C96B36] text-[#4A3123]'
                        : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#7A543E]'
                    }`}
                  >
                    <span className="truncate">{h.label}</span>
                    {h.gender === 'unisex' && (
                      <span className="text-[9px] font-bold uppercase tracking-wide text-[#9A6E52] shrink-0">
                        Unisex
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#6B4A35]">
                  Warna Rambut / Hijab
                </span>
                <span className="text-[11px] font-semibold text-[#9A6E52]">
                  {activeColorLabel}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {PAPER_DOLL_HAIR_COLORS.map((c) => {
                  const isActive =
                    appearance.hairColor.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setAppearance((p) => ({
                          ...p,
                          hairColor: c.hex,
                          useCustomSprite: false,
                        }));
                      }}
                      className={`w-9 h-9 rounded-full border-2 transition-transform ${
                        isActive
                          ? 'border-[#C96B36] scale-110 ring-2 ring-[#C96B36]/35'
                          : 'border-[#4A3123]/30 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                      aria-label={c.label}
                    />
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'baju' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B4A35]">
                Koleksi Outfit ({unlockedCount}/{allGenderOutfits.length} dimiliki)
              </span>
              {mode === 'wardrobe' && onOpenShop && unlockedCount < allGenderOutfits.length && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    onOpenShop();
                  }}
                  className="text-[11px] font-bold text-[#C96B36] hover:underline flex items-center gap-1"
                >
                  <ShoppingBag className="w-3 h-3" />
                  Beli di KosMart
                </button>
              )}
            </div>

            {lockedHint && (
              <div className="p-2.5 rounded-xl bg-[#EFE0C7] border border-[#C96B36]/45 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#4A3123] truncate">
                    {lockedHint.label} terkunci ({formatRupiah(lockedHint.price)})
                  </p>
                  <p className="text-[10px] text-[#7A543E]">
                    {lockedHint.source === 'pasar'
                      ? 'Beli di Pasar Teh Nining (buka 06:00–17:00). Langsung masuk lemari!'
                      : 'Beli di HP → KosMart (+ongkir Rp12.000, tiba besok pagi).'}
                  </p>
                </div>
                {mode === 'wardrobe' && onOpenShop && lockedHint.source !== 'pasar' && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      onOpenShop();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#C96B36] hover:bg-[#B45C2B] text-white text-[10px] font-bold shrink-0 whitespace-nowrap"
                  >
                    Beli di KosMart
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {visibleOutfits.map((o) => {
                const unlocked = isOutfitUnlocked(o.id);
                const selected = appearance.outfit === o.id;
                const sourceLabel =
                  o.source === 'pasar' ? 'Beli di Pasar' : 'Beli di KosMart';
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      if (!unlocked) {
                        setLockedHint({
                          label: o.label,
                          price: o.price ?? 115000,
                          source: o.source,
                        });
                        return;
                      }
                      setLockedHint(null);
                      setAppearance((p) => ({
                        ...p,
                        outfit: o.id,
                        useCustomSprite: false,
                      }));
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border-2 text-left transition-colors flex flex-col gap-0.5 ${
                      selected
                        ? 'bg-[#F8E2C2] border-[#C96B36] text-[#4A3123]'
                        : unlocked
                          ? 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#7A543E]'
                          : 'bg-[#F3E9D8]/75 border-[#4A3123]/10 text-[#967A66]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="truncate">{o.label}</span>
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-[#A5856F] shrink-0" />
                      ) : o.gender === 'unisex' ? (
                        <span className="text-[9px] font-bold uppercase tracking-wide text-[#9A6E52] shrink-0">
                          Unisex
                        </span>
                      ) : null}
                    </div>
                    {!unlocked && (
                      <span className="text-[10px] font-bold text-[#A66A3E] tabular-nums">
                        {mode === 'create'
                          ? sourceLabel
                          : `${sourceLabel} • ${formatRupiah(o.price ?? 115000)}`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer CTA */}
      <div
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
        className="sak-creator-footer px-4 pt-3 bg-[#F5E8D3] border-t border-[#4A3123]/15 space-y-2 shrink-0"
      >
        {mode === 'create' && (() => {
          const chosen = getMajorDef(majorId);
          return (
            <div className="sak-creator-major-chip-footer flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 text-[11px]">
              <span className="text-[#7A543E] font-semibold">Jurusan dipilih:</span>
              <span className="font-display font-bold text-[#4A2E1B] truncate">
                {chosen.emoji} {chosen.name}
              </span>
            </div>
          );
        })()}
        <div className="sak-creator-cta-row flex flex-col gap-2">
          <button
            type="button"
            onClick={() =>
              onConfirm(
                name.trim() || (appearance.gender === 'cewek' ? 'Nadia' : 'Raka'),
                normalizePlayerAppearance(appearance),
                majorId,
                mode === 'create' ? birthday : undefined
              )
            }
            className="sak-creator-cta-primary w-full py-3 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] active:scale-[0.98] text-[#FFFDF8] font-display font-bold text-base shadow-md flex items-center justify-center gap-2 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            {mode === 'create' ? 'Mulai Hari Pertama di Kos' : 'Simpan Tampilan'}
          </button>

          {mode === 'create' && hasSavedGame && onContinueSaved && (
            <button
              type="button"
              onClick={onContinueSaved}
              className="sak-creator-cta-secondary w-full py-2.5 rounded-xl bg-[#FFF9EF] hover:bg-[#EFE0C7] border border-[#4A3123]/25 text-[#4A3123] text-xs font-bold transition-colors whitespace-nowrap"
            >
              Lanjutkan Permainan Tersimpan
            </button>
          )}
        </div>
      </div>
      </div>
      </div>
    </div>
  );
}
