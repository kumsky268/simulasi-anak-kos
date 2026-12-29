import { useEffect, useState } from 'react';
import {
  Backpack,
  Briefcase,
  Coffee,
  Droplets,
  Gift,
  HeartPulse,
  MapPin,
  Printer,
  Shirt,
  Sparkles,
  Store,
  Utensils,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { getPaperDollOutfitDef } from '../game/art/PaperDollSprites';
import {
  calculateOfficeLateness,
  formatRupiah,
  formatTextForMajor,
  gameStore,
  hasIncludedElectricity,
  OFFICE_END_HOUR,
  OFFICE_START_HOUR,
  PROGRESSION,
  RECIPES,
  STAT_BALANCE,
  getMaduraUtilityPrice,
  UTILITY_TOPUP_ITEMS,
} from '../game/state/GameStore';
import type { CampusPopupContent } from '../game/data/campusInterior';
import { HYGIENE_BATHROOM_TEXT } from '../game/systems/HygieneHelper';
import type { GameState, RecipeConfig } from '../game/types';
import { CookingMiniGame } from './CookingMiniGame';
import { ItemThumb } from './ItemThumb';
import { VisualNovelDialogModal } from './VisualNovelDialogModal';

export type ModalRequest =
  | { type: 'npc'; npcId: string }
  | { type: 'dialogue_node'; nodeId: string; npcId?: string }
  | { type: 'campus_popup'; content: CampusPopupContent }
  | { type: 'vendor'; vendor: 'warteg' | 'warkop' | 'kafe' | 'kantin' }
  | { type: 'ojol' }
  | { type: 'remote_work' }
  | { type: 'office_work'; source: 'kantor' | 'coworking' }
  | { type: 'bank_atm' }
  | { type: 'ruko_fotokopi' }
  | { type: 'toko_serba_ada' }
  | { type: 'klinik_24_jam' }
  | { type: 'study_desk' }
  | { type: 'bathroom' }
  | { type: 'fridge' }
  | { type: 'stove' }
  | {
      type: 'pasar_stall';
      stall:
        | 'pasar_sayur'
        | 'pasar_ayam_ikan'
        | 'pasar_sembako'
        | 'pasar_nasgor'
        | 'pasar_loak'
        | 'pasar_baju'
        | 'pasar_perabot'
        | 'pasar_cupang';
    }
  | null;

interface Props {
  modal: ModalRequest;
  state: GameState;
  onClose: () => void;
  onRunRemoteJob?: (jobId: string, jobName: string) => void;
  onStartClassMiniGame?: () => void;
  onStartJobMiniGame?: (jobId: string) => void;
  onStartLabStudy?: () => void;
  onTakeFullShower?: () => void;
}

function FoodThumb({
  id,
  alt,
  size = 'md',
  muted = false,
}: {
  id: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  muted?: boolean;
}) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  if (size === 'xs') {
    return (
      <img
        src={`./assets/items/food/${id}.png`}
        alt={alt}
        draggable={false}
        onError={() => setHidden(true)}
        className="w-3.5 h-3.5 object-contain shrink-0"
      />
    );
  }
  const boxCls =
    size === 'lg'
      ? 'w-12 h-12 rounded-xl'
      : size === 'sm'
        ? 'w-9 h-9 rounded-lg'
        : 'w-11 h-11 rounded-xl';
  return (
    <div
      className={`${boxCls} bg-[#FAF2E4] border border-[#4A3123]/12 flex items-center justify-center p-1 shrink-0 ${
        muted ? 'grayscale opacity-55' : ''
      }`}
    >
      <img
        src={`./assets/items/food/${id}.png`}
        alt={alt}
        draggable={false}
        onError={() => setHidden(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function InteractionModals({
  modal,
  state,
  onClose,
  onRunRemoteJob,
  onStartClassMiniGame,
  onStartJobMiniGame,
  onStartLabStudy,
  onTakeFullShower,
}: Props) {
  const [tokoTab, setTokoTab] = useState<'utilitas' | 'bahan' | 'hadiah'>('utilitas');
  const [studyHours, setStudyHours] = useState<number>(2);
  const [activeCookRecipe, setActiveCookRecipe] = useState<RecipeConfig | null>(null);

  useEffect(() => {
    if (!modal || modal.type !== 'stove') {
      setActiveCookRecipe(null);
    }
  }, [modal]);

  if (!modal) return null;

  if (modal.type === 'npc') {
    return (
      <VisualNovelDialogModal
        npcId={modal.npcId}
        state={state}
        onClose={onClose}
        onStartClassMiniGame={onStartClassMiniGame}
        onStartJobMiniGame={onStartJobMiniGame}
      />
    );
  }

  if (modal.type === 'dialogue_node') {
    return (
      <VisualNovelDialogModal
        npcId={modal.npcId}
        initialNodeId={modal.nodeId}
        state={state}
        onClose={onClose}
        onStartClassMiniGame={onStartClassMiniGame}
        onStartJobMiniGame={onStartJobMiniGame}
      />
    );
  }

  if (modal.type === 'campus_popup') {
    const { content } = modal;
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#1B120D]/55 backdrop-blur-[2px] flex items-end justify-center p-3 select-none"
      >
        <div className="sak-modal-card-md w-full max-w-[430px] rounded-3xl bg-[#FAF5EE] border-[2.5px] border-[#4A2E1B] shadow-2xl overflow-hidden text-[#3E2414]">
          <div className="sak-modal-header px-4 py-3 bg-[#6E4B32] text-[#FFF8EC] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base leading-tight truncate">
                {content.title}
              </h2>
              {content.subtitle && (
                <p className="text-[10.5px] text-[#EED9BD] truncate">{content.subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-split-center p-4 space-y-3">
            <div className="space-y-2.5">
              {content.speaker && (
                <div className="flex items-center gap-2.5">
                  {content.npcId ? (
                    <img
                      src={`/assets/characters/portraits/${content.npcId}_neutral.png`}
                      alt={content.speaker}
                      className="w-12 h-12 rounded-xl object-cover object-top border-2 border-[#4A2E1B] bg-[#F4E6CE] shrink-0"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#486882] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {content.speaker.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span className="font-display font-bold text-sm text-[#4A2E1B]">
                    {content.speaker}
                  </span>
                </div>
              )}

              <div className="rounded-2xl bg-[#FFFDF9] border border-[#D8C2A6] px-3.5 py-3 text-[13px] leading-relaxed text-[#3E2414] whitespace-pre-line">
                {content.body}
              </div>
            </div>

            <div className="space-y-2">
              {content.actionKind === 'study_lab' && (
                <>
                  <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#5C3D2B]">
                      <span>Pilih Durasi Nugas di Lab</span>
                      <span className="text-[#3D6582]">
                        {studyHours} Jam · +{studyHours * 10}% (Tutup 22:00)
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setStudyHours(h)}
                          className={`py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            studyHours === h
                              ? 'bg-[#3D6582] text-white border-[#2E4F68]'
                              : 'bg-[#F4E9D7] text-[#4A3123] border-[#D4BEA0]'
                          }`}
                        >
                          {h} Jam
                        </button>
                      ))}
                    </div>
                  </div>
                  {!state.graduated && !state.nonDegreeTrack && state.weeklyAssignmentTitle && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = gameStore.workOnWeeklyAssignment('lab', studyHours);
                        if (!res.ok && !res.curfewTriggered) {
                          gameStore.notify(res.message, 'warning');
                        }
                        onClose();
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#3D6582] hover:bg-[#30536C] text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      Kerjakan Tugas Mingguan ({studyHours} Jam · +{studyHours * 10}% · Gratis Kuota)
                    </button>
                  )}
                  {!state.graduated &&
                    state.thesisStage &&
                    state.thesisStage !== 'locked' &&
                    state.thesisStage !== 'selesai' && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = gameStore.workOnThesis('lab', studyHours);
                          if (!res.ok && !res.curfewTriggered) {
                            gameStore.notify(res.message, 'warning');
                          }
                          onClose();
                        }}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#6B4E8A] hover:bg-[#583E73] text-white text-xs font-bold shadow-sm transition-colors"
                      >
                        Kerjakan Skripsi di Lab ({studyHours} Jam · +{studyHours * 10}% · Tutup 22:00)
                      </button>
                    )}
                </>
              )}
              <div className="flex items-center gap-2">
                {content.actionKind === 'attend_class' && onStartClassMiniGame && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartClassMiniGame();
                    }}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    {content.actionLabel || 'Mulai Kuliah Sekarang'}
                  </button>
                )}
                {content.actionKind === 'study_lab' && onStartLabStudy && (
                  <button
                    type="button"
                    onClick={() => {
                      if (state.hour >= 22) {
                        window.dispatchEvent(new CustomEvent('sak-campus-curfew-22'));
                        onClose();
                        return;
                      }
                      onClose();
                      onStartLabStudy();
                    }}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    {content.actionLabel || 'Praktikum di Lab'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className={`${
                    (content.actionKind === 'study_lab' && onStartLabStudy) ||
                    (content.actionKind === 'attend_class' && onStartClassMiniGame)
                      ? 'px-4'
                      : 'w-full'
                  } min-h-[44px] py-2 rounded-xl bg-[#C96A2B] hover:bg-[#B45C22] text-white text-xs font-bold shadow-sm transition-colors`}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'vendor') {
    const allVendorItems = PROGRESSION.shopItems.filter((i) => i.vendor === modal.vendor);
    const items = allVendorItems.filter((i) => i.category === 'makanan' || i.category === 'minuman');
    const giftItems = allVendorItems.filter((i) => i.category === 'hadiah');
    const bagUsed = gameStore.getBagUsedCount();
    const bagCap = gameStore.getBagCapacity();
    const jobs = PROGRESSION.jobs.filter((j) => {
      if (j.majorId && j.majorId !== state.majorId) return false;
      if (modal.vendor === 'kafe') return j.location === 'kafe';
      if (modal.vendor === 'warkop') return j.location === 'warkop';
      if (modal.vendor === 'warteg') return j.location === 'warteg';
      return false;
    });

    const titles = {
      warteg: { title: 'Warteg Pak Joko', sub: 'Lauk rumahan hemat untuk anak kos' },
      warkop: { title: 'Warkop Bang Den', sub: 'Kopi, mi instan, oleh-oleh & shift malam' },
      kafe: { title: 'Kafe Kopi Senja', sub: 'Kopi artisan, oleh-oleh kafe & part-time barista' },
      kantin: { title: 'Kantin Kantor', sub: 'Nasi box & kopi karyawan kawasan perkantoran' },
    };

    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card w-full max-w-[420px] max-h-[82%] flex flex-col bg-[#FBF4E7] border-2 border-[#6D4832] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#6D4832] text-[#FFF8EC]">
            <div>
              <h2 className="font-display font-bold text-base">{titles[modal.vendor].title}</h2>
              <p className="text-[11px] text-[#EED9BD]">
                {titles[modal.vendor].sub} • Tas {bagUsed}/{bagCap}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#573826] flex items-center justify-center"
              aria-label="Tutup menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body p-4 overflow-y-auto cozy-scroll space-y-3">
            {modal.vendor === 'warkop' && (state.hour >= 21 || state.hour < 6) && (
              <div className="p-3 rounded-xl bg-[#EFE6FA] border border-[#6B4E8A]/35 space-y-2">
                <p className="text-[11px] font-bold text-[#4A2E66]">
                  Gerbang kosan sudah dikunci? Bang Den izinkan kamu numpang tidur sampai pagi!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const res = gameStore.sleepEmergency('warkop');
                    if (!res.ok) gameStore.notify(res.message, 'warning');
                    onClose();
                  }}
                  className="w-full min-h-[42px] py-2 px-3 rounded-xl bg-[#5A3D78] hover:bg-[#493063] text-white text-xs font-bold shadow-sm"
                >
                  Numpang Tidur di Warkop Bang Den (Bangun 07:55)
                </button>
              </div>
            )}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                {modal.vendor === 'warteg' || modal.vendor === 'kantin' ? (
                  <Utensils className="w-3.5 h-3.5" />
                ) : (
                  <Coffee className="w-3.5 h-3.5" />
                )}
                Menu Makanan &amp; Minuman
              </p>
              <div className="sak-modal-grid-2 space-y-2">
              {items.map((item) => {
                const price = gameStore.getItemPrice(item);
                const discounted = price < item.price;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15"
                  >
                    <ItemThumb
                      itemId={item.id}
                      name={item.name}
                      imageUrl={item.imageUrl}
                      category={item.category}
                      sizeClass="w-11 h-11"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{item.name}</p>
                      <p className="text-[10.5px] text-[#7A543E] mt-0.5">
                        {item.effects?.hunger ? `Lapar +${item.effects.hunger} ` : ''}
                        {item.effects?.energy ? `· Energi +${item.effects.energy} ` : ''}
                        {item.effects?.mood ? `· Mood +${item.effects.mood}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const res = gameStore.buyShopItem(item.id, { takeHome: true });
                          if (!res.ok) gameStore.notify(res.message, 'warning');
                        }}
                        className="px-2 py-2 rounded-lg bg-[#EFE3D2] hover:bg-[#E4D3BC] border border-[#C4AE92] text-[#4A3123] text-[10.5px] font-bold whitespace-nowrap"
                        title="Bungkus & simpan di tas (bisa ditaruh di kulkas kos)"
                      >
                        Bungkus
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = gameStore.buyShopItem(item.id);
                          if (!res.ok) gameStore.notify(res.message, 'warning');
                        }}
                        className="px-2.5 py-2 rounded-lg bg-[#C96B36] hover:bg-[#B45C2B] text-white text-xs font-bold tabular-nums whitespace-nowrap"
                      >
                        {formatRupiah(price)}
                        {discounted ? ' *' : ''}
                      </button>
                    </div>
                  </div>
                );
              })}
              </div>
            </div>

            {giftItems.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#4A3123]/12">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 text-[#B4532A]" />
                    Oleh-Oleh &amp; Hadiah
                  </p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFE3D2] text-[#6D4832] flex items-center gap-1 tabular-nums">
                    <Backpack className="w-3 h-3" />
                    Tas {bagUsed}/{bagCap}
                  </span>
                </div>
                <div className="sak-modal-grid-2 space-y-2">
                  {giftItems.map((item) => {
                    const price = gameStore.getItemPrice(item);
                    const discounted = price < item.price;
                    const inBag = state.inventory[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15"
                      >
                        <ItemThumb
                          itemId={item.id}
                          name={item.name}
                          imageUrl={item.imageUrl}
                          category="hadiah"
                          sizeClass="w-11 h-11"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-bold leading-snug">{item.name}</p>
                            {inBag > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#E9F4EC] text-[#2F5B3D] text-[9.5px] font-extrabold tabular-nums">
                                Di tas: {inBag}
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = gameStore.buyShopItem(item.id);
                            if (!res.ok) gameStore.notify(res.message, 'warning');
                          }}
                          className="px-2.5 py-2 rounded-lg bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
                        >
                          {formatRupiah(price)}
                          {discounted ? ' *' : ''}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {jobs.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#4A3123]/12">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    Kerja &amp; Kolaborasi
                  </p>
                  <span className="text-[10px] font-bold text-[#3E7A50]">
                    Maks. 1x/hari per tempat
                  </span>
                </div>
                <div className="sak-modal-grid-2 space-y-2">
                {jobs.map((job) => {
                  const lockedPhase = state.phase < job.minPhase;
                  const lockedNpc =
                    job.requiredNpcId &&
                    job.requiredAffinity &&
                    (state.affinity[job.requiredNpcId] || 0) < job.requiredAffinity;
                  const workedHere = gameStore.hasWorkedJobToday(job.id);
                  const locked = Boolean(lockedPhase || lockedNpc || workedHere);
                  return (
                    <div
                      key={job.id}
                      className="p-3 rounded-xl bg-[#F4E7D1] border border-[#4A3123]/15 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold">
                            {formatTextForMajor(job.name, state.majorId)}
                          </p>
                          <p className="text-[11px] text-[#7A543E]">
                            {formatTextForMajor(job.description, state.majorId)}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#3E7A50] tabular-nums whitespace-nowrap">
                          +{formatRupiah(job.pay)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#6D4832]">
                        <span>
                          {job.durationHours} jam &middot; Energi -{job.energyCost} &middot; Lapar -{job.hungerCost}
                        </span>
                        <button
                          disabled={locked}
                          onClick={() => {
                            if (onStartJobMiniGame) {
                              onStartJobMiniGame(job.id);
                            } else {
                              const res = gameStore.performJob(job.id);
                              if (res.ok) onClose();
                              else gameStore.notify(res.message, 'warning');
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                            locked
                              ? 'bg-[#C9B8A3] text-[#7A6A5B] cursor-not-allowed'
                              : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                          }`}
                        >
                          {lockedPhase
                            ? job.minPhase === 2
                              ? 'Smt 4 (F2)'
                              : `Fase ${job.minPhase}`
                            : lockedNpc
                              ? 'Butuh Akrab'
                              : workedHere
                                ? 'Sudah Shift'
                                : 'Mulai Shift'}
                        </button>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'ojol') {
    const fare = gameStore.getOjolFare();
    const activeKosName =
      state.kosTier === 3
        ? 'Cave (Tier 3)'
        : state.kosTier === 2
          ? 'Kos Ci Popon (Menengah)'
          : 'Kos Bu Retno (Murah)';
    const destinations: {
      id: string;
      target: 'active_kos' | 'gang_kos' | 'area_pasar' | 'area_kafe' | 'area_kampus' | 'area_kantor';
      title: string;
      subtitle: string;
      fareOverride?: number;
      timeMins?: number;
      spawn?: { x: number; y: number };
      isCurrent?: boolean;
    }[] = [
      {
        id: 'dest_gang',
        target: 'gang_kos',
        title: 'Gang Kosan & Warkop Bang Den',
        subtitle: 'Kos Bu Retno, Warteg Pak Joko, Warung Madura & Warkop',
        spawn: { x: 242, y: 818 },
        isCurrent: state.location === 'gang_kos',
      },
      {
        id: 'dest_pasar',
        target: 'area_pasar',
        title: 'Pasar Nawasena',
        subtitle: 'Sayur, Ayam/Ikan, Sembako, Nasgor, Loak, Baju & Perabot',
        fareOverride: 6000,
        spawn: { x: 248, y: 768 },
        isCurrent: state.location === 'area_pasar',
      },
      {
        id: 'dest_kafe',
        target: 'area_kafe',
        title: 'Jalan Kafe, Kos Ci Popon & Taman',
        subtitle: 'Kafe Kopi Senja, Kos Ci Popon (Menengah), Cave & Gazebo',
        spawn: { x: 208, y: 775 },
        isCurrent: state.location === 'area_kafe',
      },
      {
        id: 'dest_kampus',
        target: 'area_kampus',
        title: 'Kawasan Kampus, Klinik & Masjid',
        subtitle: 'Kampus Universitas, Klinik 24 Jam & Masjid Jami',
        spawn: { x: 218, y: 882 },
        isCurrent: state.location === 'area_kampus',
      },
      {
        id: 'dest_kantor',
        target: 'area_kantor',
        title: 'Kawasan Perkantoran & Co-Working',
        subtitle: 'Akses khusus Ojol • +15 menit perjalanan (Rp8.000)',
        fareOverride: 8000,
        timeMins: 15,
        spawn: { x: 224, y: 882 },
        isCurrent: state.location === 'area_kantor',
      },
      {
        id: 'dest_kos',
        target: 'active_kos',
        title: `Pulang Langsung ke ${activeKosName}`,
        subtitle: 'Antar langsung sampai depan kamar kos aktifmu',
      },
    ];
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card w-full max-w-[420px] bg-[#FBF4E7] border-2 border-[#3B7A57] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#3B7A57] text-white">
            <div>
              <h2 className="font-display font-bold text-base">Pangkalan Ojol Kang Epat</h2>
              <p className="text-[11px] text-[#DDF3E4]">
                Antar cepat antar area • Ongkos {formatRupiah(fare)}
                {fare === 5000 ? ' (Diskon Akrab 50%!)' : ''}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-grid-2 p-4 space-y-2.5 max-h-[70vh] overflow-y-auto cozy-scroll">
            {destinations.map((dest) => {
              const destFare = dest.fareOverride ?? fare;
              return (
              <button
                key={dest.id}
                disabled={dest.isCurrent}
                onClick={() => {
                  if (gameStore.travelTo(dest.target, dest.spawn, destFare)) {
                    if (dest.timeMins) {
                      gameStore.advanceTime(dest.timeMins / 60, { skipDecay: true });
                    }
                    onClose();
                  }
                }}
                className={`w-full p-3.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                  dest.isCurrent
                    ? 'bg-[#EFE6D5] border-[#4A3123]/10 opacity-65 cursor-not-allowed'
                    : 'bg-[#FFFDF8] hover:bg-[#F3E6CE] border-[#4A3123]/15'
                }`}
              >
                <div>
                  <p className="font-bold text-sm flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#C96B36] shrink-0" />
                    {dest.title}
                  </p>
                  <p className="text-[11px] text-[#7A543E] mt-0.5">{dest.subtitle}</p>
                </div>
                <span className="text-xs font-bold text-[#3B7A57] tabular-nums shrink-0">
                  {dest.isCurrent ? 'Di sini' : formatRupiah(destFare)}
                </span>
              </button>
              );
            })}
            {!state.storyFlags?.ojol_unlocked && (
              <div className="sak-modal-span-2 px-3.5 py-2.5 rounded-xl bg-[#F4EAD6] border border-[#C9B393]/60 text-[11px] text-[#6B4A34] leading-relaxed italic">
                &ldquo;Katanya di pangkalan sini kadang ada motor nganggur yang bisa dipinjam buat narik Sanajek... tapi biasanya cuma dikasih ke yang udah kenal dekat sama orang lama pangkalan.&rdquo;
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'remote_work') {
    const remoteJobs = PROGRESSION.jobs.filter((j) => j.type === 'full_time' || j.type === 'business');
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card w-full max-w-[420px] bg-[#FBF4E7] border-2 border-[#6D4832] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#4A5D6E] text-white">
            <div>
              <h2 className="font-display font-bold text-base">Workstation Cave</h2>
              <p className="text-[11px] text-[#DCE6EE]">Karier penuh waktu & kelola proyek bisnis</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="sak-modal-body sak-modal-grid-2 p-4 space-y-2.5">
            {state.graduated && (
              <div className="sak-modal-span-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#EBF4FA] border border-[#3D6582]/30 text-[11px] font-bold text-[#284E6B] tabular-nums">
                <span>
                  Tahun {state.careerYear} &middot; Q{state.careerQuarter} &middot; {state.weeklyWorkDays}/5 hari
                </span>
                <span className="text-[#2F6842]">
                  Slip Jumat: {formatRupiah(state.weeklyPendingSalary)}
                </span>
              </div>
            )}
            {remoteJobs.map((job) => {
              const lockedNpc =
                job.requiredNpcId &&
                job.requiredAffinity &&
                (state.affinity[job.requiredNpcId] || 0) < job.requiredAffinity;
              const isOfficeJob = job.id === 'karir_profesional';
              const isWeekendClosed = isOfficeJob && state.dayOfWeek > 5;
              const isBeforeOfficeHours = isOfficeJob && !isWeekendClosed && state.hour < OFFICE_START_HOUR;
              const isAfterOfficeHours = isOfficeJob && !isWeekendClosed && state.hour >= OFFICE_END_HOUR;
              const workedHere = gameStore.hasWorkedJobToday(job.id);
              const disabled = Boolean(
                lockedNpc || workedHere || isWeekendClosed || isBeforeOfficeHours || isAfterOfficeHours
              );
              const payInfo = gameStore.getEffectiveJobPay(job);
              const hasIpkBonus = payInfo.bonusPct > 0;
              const officeLate =
                isOfficeJob && !isWeekendClosed && !isBeforeOfficeHours && !isAfterOfficeHours
                  ? calculateOfficeLateness(state.hour, state.minute, payInfo.pay)
                  : null;
              return (
                <div
                  key={job.id}
                  className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold">
                        {formatTextForMajor(
                          payInfo.rankTitle ? `${job.name} · ${payInfo.rankTitle}` : job.name,
                          state.majorId
                        )}
                      </p>
                      {hasIpkBonus && (
                        <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#FFF3CC] text-[#9A5B06] border border-[#E5AE3C]/50">
                          +{payInfo.bonusPct}% {payInfo.bonusLabel || state.graduationTitle || 'IPK'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#7A543E] tabular-nums">
                      {isOfficeJob ? '08:00–17:00' : `${job.durationHours} jam`} &middot; Energi -{job.energyCost} &middot; +{formatRupiah(payInfo.pay)}
                      {payInfo.isFridayPayroll ? '/hari · Cair Jumat' : ''}
                    </p>
                    {officeLate && officeLate.lateMinutes > 0 && !workedHere && (
                      <p className="text-[10px] font-bold text-[#B84A39] mt-0.5 tabular-nums">
                        Telat {officeLate.lateMinutes} mnt (-{officeLate.latePenaltyPct}% / -{formatRupiah(officeLate.deduction)})
                      </p>
                    )}
                  </div>
                  <button
                    disabled={disabled}
                    onClick={() => {
                      if (onStartJobMiniGame) {
                        onStartJobMiniGame(job.id);
                      } else if (onRunRemoteJob) {
                        onRunRemoteJob(job.id, job.name);
                      } else {
                        const res = gameStore.performJob(job.id);
                        if (res.ok) onClose();
                        else gameStore.notify(res.message, 'warning');
                      }
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${
                      disabled
                        ? 'bg-[#C9B8A3] text-[#7A6A5B] cursor-not-allowed'
                        : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                    }`}
                  >
                    {lockedNpc
                      ? 'Butuh Akrab'
                      : isWeekendClosed
                        ? 'Libur (Sab–Min)'
                        : isBeforeOfficeHours
                          ? 'Buka 08:00'
                          : isAfterOfficeHours
                            ? 'Tutup (17:00)'
                            : workedHere
                              ? 'Sudah Shift'
                              : 'Kerjakan'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'toko_serba_ada') {
    const bahanMasak = PROGRESSION.shopItems.filter((i) => i.category === 'bahan');
    const warungGifts = PROGRESSION.shopItems.filter(
      (i) => i.category === 'hadiah' && i.vendor === 'toko'
    );
    const bagUsed = gameStore.getBagUsedCount();
    const bagCap = gameStore.getBagCapacity();
    const elecIncluded = hasIncludedElectricity(state.kosTier);
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card w-full max-w-[420px] max-h-[82%] flex flex-col bg-[#FBF4E7] border-2 border-[#4B749F] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#4B749F] text-white">
            <div>
              <h2 className="font-display font-bold text-base flex items-center gap-1.5">
                <Store className="w-4 h-4" />
                Warung Madura
              </h2>
              <p className="text-[11px] text-[#DCEBF8]">
                Buka 24 Jam • Saldo {formatRupiah(state.money)} • Tas {bagUsed}/{bagCap}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-subheader grid grid-cols-3 gap-1.5 px-4 pt-3 pb-1 shrink-0">
            <button
              type="button"
              onClick={() => setTokoTab('utilitas')}
              className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                tokoTab === 'utilitas'
                  ? 'bg-[#2E6E54] text-white'
                  : 'bg-[#EFE0C7] text-[#6D4832] hover:bg-[#E5D1B1]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Kuota
            </button>
            <button
              type="button"
              onClick={() => setTokoTab('bahan')}
              className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                tokoTab === 'bahan'
                  ? 'bg-[#B4532A] text-white'
                  : 'bg-[#EFE0C7] text-[#6D4832] hover:bg-[#E5D1B1]'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              Bahan
            </button>
            <button
              type="button"
              onClick={() => setTokoTab('hadiah')}
              className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                tokoTab === 'hadiah'
                  ? 'bg-[#4E7A5B] text-white'
                  : 'bg-[#EFE0C7] text-[#6D4832] hover:bg-[#E5D1B1]'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              Hadiah
            </button>
          </div>

          <div className="sak-modal-body p-4 pt-2.5 overflow-y-auto cozy-scroll space-y-2">
            {tokoTab === 'utilitas' ? (
              <div className="sak-modal-grid-2 space-y-2">
                <div className="sak-modal-span-2 p-2.5 rounded-xl bg-[#F5EBDC] border border-[#4A3123]/12 flex items-center justify-between text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-[#2E6E54]">
                    <Wifi className="w-3.5 h-3.5" />
                    Kuota: {state.internetQuota}%
                  </span>
                  <span className="flex items-center gap-1 text-[#B4532A]">
                    <Zap className="w-3.5 h-3.5" />
                    Listrik: {elecIncluded ? 'Included' : `${state.electricityToken}%`}
                  </span>
                </div>
                <p className="sak-modal-span-2 text-[10.5px] text-[#7A543E]">
                  Buka 24 jam! Harga sedikit lebih mahal (+20%) sebagai penyelamat darurat tengah malam.
                </p>
                {UTILITY_TOPUP_ITEMS.map((item) => {
                  const disabled = item.kind === 'electricity' && elecIncluded;
                  const maduraPrice = getMaduraUtilityPrice(item.price);
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold flex items-center gap-1.5">
                          {item.kind === 'internet' ? (
                            <Wifi className="w-3.5 h-3.5 text-[#2E6E54] shrink-0" />
                          ) : (
                            <Zap className="w-3.5 h-3.5 text-[#D9822B] shrink-0" />
                          )}
                          <span className="truncate">{item.name}</span>
                        </p>
                        <p className="text-[11px] text-[#7A543E]">{item.description}</p>
                      </div>
                      <button
                        disabled={disabled}
                        onClick={() => {
                          const res = gameStore.buyUtilityTopup(item.id, false);
                          if (!res.ok) gameStore.notify(res.message, 'warning');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums shrink-0 whitespace-nowrap ${
                          disabled
                            ? 'bg-[#D6CFC5] text-[#6D5F52] cursor-not-allowed'
                            : item.kind === 'internet'
                              ? 'bg-[#2E6E54] hover:bg-[#235843] text-white'
                              : 'bg-[#C96B36] hover:bg-[#B45C2B] text-white'
                        }`}
                      >
                        {disabled ? 'Included' : formatRupiah(maduraPrice)}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : tokoTab === 'bahan' ? (
              <div className="sak-modal-grid-2 space-y-2">
              {bahanMasak.map((item) => {
                const price = gameStore.getItemPrice(item);
                const counts = gameStore.getIngredientCount(item.id);
                return (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12 flex items-center justify-between gap-2.5"
                  >
                    <FoodThumb id={item.id} alt={item.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">
                        {item.name} {counts.total > 0 ? `(Punya: ${counts.total})` : ''}
                      </p>
                      <p className="text-[11px] text-[#7A543E] leading-snug">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = gameStore.buyShopItem(item.id);
                        if (!res.ok) gameStore.notify(res.message, 'warning');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#B4532A] hover:bg-[#994522] text-white text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
                    >
                      {formatRupiah(price)}
                    </button>
                  </div>
                );
              })}
              </div>
            ) : (
              <div className="sak-modal-grid-2 space-y-2">
                {warungGifts.map((item) => {
                  const price = gameStore.getItemPrice(item);
                  const inBag = state.inventory[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12 flex items-center justify-between gap-2.5"
                    >
                      <ItemThumb
                        itemId={item.id}
                        name={item.name}
                        imageUrl={item.imageUrl}
                        category="hadiah"
                        sizeClass="w-11 h-11"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-bold leading-snug">{item.name}</p>
                          {inBag > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E9F4EC] text-[#2F5B3D] text-[9.5px] font-extrabold tabular-nums">
                              Di tas: {inBag}
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                          {item.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = gameStore.buyShopItem(item.id);
                          if (!res.ok) gameStore.notify(res.message, 'warning');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
                      >
                        {formatRupiah(price)}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'klinik_24_jam') {
    const vitCost = gameStore.getKlinikCost('vitamin');
    const checkupCost = gameStore.getKlinikCost('checkup');
    const isKarinPartner = state.partnerNpcId === 'karin';
    const hasKarinDiscount = !isKarinPartner && (state.affinity.karin || 0) >= 70;
    const bagUsed = gameStore.getBagUsedCount();
    const bagCap = gameStore.getBagCapacity();
    const bagFull = bagUsed >= bagCap;
    const vitCfg = STAT_BALANCE.klinikVitamin;
    const vitBoughtToday = state.vitaminsBoughtToday || 0;
    const vitRemaining = Math.max(0, vitCfg.maxBuyPerDay - vitBoughtToday);
    const vitOwned = state.inventory[vitCfg.itemId] || 0;
    const vitBlocked = vitRemaining <= 0 || bagFull;
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card-md w-full max-w-[420px] bg-[#FBF4E7] border-2 border-[#3E8E7E] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#3E8E7E] text-white">
            <div>
              <h2 className="font-display font-bold text-base flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4" />
                Klinik 24 Jam
              </h2>
              <p className="text-[11px] text-[#D8F3EC]">
                Balai Kesehatan • Tas {bagUsed}/{bagCap} barang
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-grid-2 p-4 space-y-2.5">
            {isKarinPartner ? (
              <div className="sak-modal-span-2 px-3 py-1.5 rounded-xl bg-[#FCEBF0] border border-[#D87A96]/40 text-[11px] font-bold text-[#8E2B49]">
                Perawatan &amp; vitamin GRATIS khusus buat pacar dr. Karin!
              </div>
            ) : (
              hasKarinDiscount && (
                <div className="sak-modal-span-2 px-3 py-1.5 rounded-xl bg-[#E5F4EC] border border-[#3E8E7E]/40 text-[11px] font-bold text-[#256355]">
                  Perk Akrab dr. Karin aktif: Diskon -25% semua layanan klinik!
                </div>
              )
            )}
            <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-xs font-bold">Paket Vitamin &amp; Elektrolit</p>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#E5F4EC] text-[#256355] text-[9.5px] font-bold">
                    Masuk Tas
                  </span>
                </div>
                <p className="text-[11px] text-[#7A543E] mt-0.5">
                  Energi +{vitCfg.energyGain} · Mood +{vitCfg.moodGain} · Minum dari Tas
                </p>
                <p className="text-[10px] text-[#5F7B6C] font-semibold mt-0.5 tabular-nums">
                  Sisa beli hari ini: {vitRemaining}/{vitCfg.maxBuyPerDay}
                  {vitOwned > 0 ? ` · Di tas: ×${vitOwned}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  gameStore.visitKlinik('vitamin');
                }}
                className={`px-3 py-2 rounded-lg text-xs font-bold tabular-nums shrink-0 transition-colors ${
                  vitBlocked
                    ? 'bg-[#C8B9A6] hover:bg-[#BCA993] text-[#5C4636]'
                    : 'bg-[#3E8E7E] hover:bg-[#327568] text-white'
                }`}
              >
                {vitRemaining <= 0
                  ? 'Batas 2/2'
                  : bagFull
                    ? 'Tas Penuh'
                    : vitCost === 0
                      ? 'Gratis'
                      : formatRupiah(vitCost)}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold">Periksa Dokter &amp; Infus Vitamin</p>
                <p className="text-[11px] text-[#7A543E] mt-0.5">
                  Langsung pulih · Energi Penuh 100 · Mood +30 · 1 Jam
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = gameStore.visitKlinik('checkup');
                  if (res.ok) onClose();
                  else gameStore.notify(res.message, 'warning');
                }}
                className="px-3 py-2 rounded-lg bg-[#C96B36] hover:bg-[#B45C2B] text-white text-xs font-bold tabular-nums shrink-0"
              >
                {checkupCost === 0 ? 'Gratis' : formatRupiah(checkupCost)}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'office_work') {
    const officeJobs = PROGRESSION.jobs.filter(
      (j) =>
        (!j.majorId || j.majorId === state.majorId) &&
        j.majorId !== 'tata_boga' &&
        (j.location === 'kantor' ||
          j.location === 'kantor_workspace' ||
          j.id === 'magang_desain' ||
          j.id === 'seni_desainer' ||
          j.type === 'full_time' ||
          j.type === 'business')
    );
    const isCoworking = modal.source === 'coworking';
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card w-full max-w-[420px] max-h-[82%] flex flex-col bg-[#FBF4E7] border-2 border-[#4A5D6E] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#4A5D6E] text-white">
            <div>
              <h2 className="font-display font-bold text-base">
                {isCoworking ? 'Co-Working & Studio Kreatif' : 'Ruang Kerja Nawa Corp'}
              </h2>
              <p className="text-[11px] text-[#DCE6EE]">
                {isCoworking
                  ? 'Kerja lepas, proyek kolaborasi & jejaring profesional'
                  : 'Karier profesional, magang kantor & proyek bisnis'}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="sak-modal-body sak-modal-grid-2 p-4 space-y-2.5 overflow-y-auto cozy-scroll">
            {state.graduated && (
              <div className="sak-modal-span-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#EBF4FA] border border-[#3D6582]/30 text-[11px] font-bold text-[#284E6B] tabular-nums">
                <span>
                  Tahun {state.careerYear} &middot; Q{state.careerQuarter} &middot; {state.weeklyWorkDays}/5 hari
                </span>
                <span className="text-[#2F6842]">
                  Slip Jumat: {formatRupiah(state.weeklyPendingSalary)}
                </span>
              </div>
            )}
            {officeJobs.map((job) => {
              const lockedPhase = state.phase < job.minPhase;
              const lockedNpc =
                job.requiredNpcId &&
                job.requiredAffinity &&
                (state.affinity[job.requiredNpcId] || 0) < job.requiredAffinity;
              const isOfficeJob = job.id === 'karir_profesional';
              const isWeekendClosed = isOfficeJob && state.dayOfWeek > 5;
              const isBeforeOfficeHours = isOfficeJob && !isWeekendClosed && state.hour < OFFICE_START_HOUR;
              const isAfterOfficeHours = isOfficeJob && !isWeekendClosed && state.hour >= OFFICE_END_HOUR;
              const workedHere = gameStore.hasWorkedJobToday(job.id);
              const disabled =
                lockedPhase ||
                Boolean(lockedNpc) ||
                workedHere ||
                isWeekendClosed ||
                isBeforeOfficeHours ||
                isAfterOfficeHours;
              const payInfo = gameStore.getEffectiveJobPay(job);
              const hasIpkBonus = payInfo.bonusPct > 0;
              const officeLate =
                isOfficeJob && !lockedPhase && !isWeekendClosed && !isBeforeOfficeHours && !isAfterOfficeHours
                  ? calculateOfficeLateness(state.hour, state.minute, payInfo.pay)
                  : null;
              return (
                <div
                  key={job.id}
                  className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold">
                        {formatTextForMajor(
                          payInfo.rankTitle ? `${job.name} · ${payInfo.rankTitle}` : job.name,
                          state.majorId
                        )}
                      </p>
                      {hasIpkBonus && (
                        <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#FFF3CC] text-[#9A5B06] border border-[#E5AE3C]/50">
                          +{payInfo.bonusPct}% {payInfo.bonusLabel || state.graduationTitle || 'IPK'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#7A543E] mt-0.5">
                      {formatTextForMajor(job.description, state.majorId)}
                    </p>
                    <p className="text-[11px] font-bold text-[#3E7A50] mt-1 tabular-nums">
                      {isOfficeJob ? '08:00–17:00' : `${job.durationHours} jam`} &middot; Energi -{job.energyCost} &middot; +{formatRupiah(payInfo.pay)}
                      {payInfo.isFridayPayroll ? '/hari · Cair Jumat' : ''}
                    </p>
                    {officeLate && officeLate.lateMinutes > 0 && !workedHere && (
                      <p className="text-[10px] font-bold text-[#B84A39] mt-0.5 tabular-nums">
                        Telat {officeLate.lateMinutes} mnt (-{officeLate.latePenaltyPct}% / -{formatRupiah(officeLate.deduction)})
                      </p>
                    )}
                  </div>
                  <button
                    disabled={disabled}
                    onClick={() => {
                      if (onStartJobMiniGame) {
                        onStartJobMiniGame(job.id);
                        onClose();
                      } else if (onRunRemoteJob) {
                        onClose();
                        onRunRemoteJob(job.id, job.name);
                      } else {
                        const res = gameStore.performJob(job.id);
                        if (!res.ok) gameStore.notify(res.message, 'warning');
                        else onClose();
                      }
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap ${
                      disabled
                        ? 'bg-[#E5D7BF] text-[#8E6A52] cursor-not-allowed'
                        : 'bg-[#4A5D6E] hover:bg-[#3B4B59] text-white'
                    }`}
                  >
                    {lockedPhase
                      ? job.minPhase === 2
                        ? 'Smt 4 (F2)'
                        : 'Lulus (F3)'
                      : lockedNpc
                        ? 'Perlu Akrab'
                        : isWeekendClosed
                          ? 'Libur'
                          : isBeforeOfficeHours
                            ? 'Buka 08:00'
                            : isAfterOfficeHours
                              ? 'Tutup 17:00'
                              : workedHere
                                ? 'Sudah Shift'
                                : 'Kerja'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'bank_atm') {
    const rentInfo = gameStore.getEstimatedMonthlyRent();
    const daysUntilRent = Math.max(0, 7 - state.dayOfWeek);
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card-md w-full max-w-[420px] bg-[#FBF4E7] border-2 border-[#2D5E7E] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#2D5E7E] text-white">
            <div>
              <h2 className="font-display font-bold text-base">Bank & ATM Center</h2>
              <p className="text-[11px] text-[#D7EBF7]">Cek saldo, estimasi sewa & kondisi keuangan kos</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-split p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#2D5E7E]/20">
                <p className="text-[11px] text-[#7A543E] font-medium">Saldo Rekening & Dompet Aktif</p>
                <p className="text-xl font-display font-bold text-[#2D5E7E] tabular-nums mt-0.5">
                  {formatRupiah(state.money)}
                </p>
                <p className="text-[11px] text-[#7A543E] mt-1">
                  Status: {state.money >= rentInfo.rent ? 'Aman untuk sewa bulan ini' : 'Perlu tambah tabungan sebelum hari Minggu'}
                </p>
              </div>

              <p className="text-[11px] text-[#7A543E] bg-[#FFFDF8] border border-[#4A3123]/10 rounded-xl p-3">
                Tips Gustavo: Sisihkan minimal Rp100.000 per minggu dari kerja part-time atau magang kantor supaya cepat naik ke Kos Ci Popon dan Cave.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F5EBDC] border border-[#4A3123]/12 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Hunian Aktif</span>
                <span className="font-bold">{rentInfo.kosName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Tagihan Sewa Mingguan</span>
                <span className="font-bold tabular-nums text-[#B4532A]">
                  {formatRupiah(rentInfo.rent)}
                  {rentInfo.hasDiscount ? ' (-15%)' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Jatuh Tempo</span>
                <span className="font-bold">
                  {daysUntilRent === 0 ? 'Hari ini (Minggu malam)' : `${daysUntilRent} hari lagi`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'study_desk') {
    const hasLaptop = state.laptopLevel >= 1;
    const lapCfg = gameStore.getActiveLaptopUpgrade();
    const canShowWeekly = !state.graduated && !state.nonDegreeTrack && Boolean(state.weeklyAssignmentTitle);
    const canShowThesis =
      !state.graduated &&
      Boolean(state.thesisStage && state.thesisStage !== 'locked' && state.thesisStage !== 'selesai');

    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card-md w-full max-w-[420px] bg-[#FBF4E7] border-2 border-[#6D4832] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#6D4832] text-[#FFF8EC]">
            <div>
              <h2 className="font-display font-bold text-base">
                {hasLaptop ? `Meja Belajar · ${lapCfg.name}` : 'Meja Belajar Kos (Belum Ada Laptop)'}
              </h2>
              <p className="text-[11px] text-[#EED9BD]">
                {hasLaptop
                  ? `Laptop Lv.${state.laptopLevel} siap dipakai nugas, skripsi & freelance`
                  : 'Beli Laptop Bekas (Rp1.500.000) di KosMart atau nugas gratis di Lab Komputer!'}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-split-center p-4 space-y-2.5">
            {!hasLaptop ? (
              <>
                <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#C96B36]/35 text-xs text-[#5C3D2B] leading-relaxed">
                  Kamu belum punya laptop di kamar kos. Untuk progres tugas penuh (<strong>+10%/jam</strong>, gratis kuota &amp; token), kunjungi <strong>Lab Komputer Kampus</strong> (tutup pukul <strong>22:00</strong>) atau tabung untuk beli <strong>Laptop Bekas Lv. 1 (Rp1.500.000)</strong> di menu <strong>HP → Toko → Upgrade</strong>.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = gameStore.readManualNotesInRoom();
                    if (!res.ok) gameStore.notify(res.message, 'warning');
                    onClose();
                  }}
                  className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-xs font-bold shadow-sm"
                >
                  Baca Catatan Manual (+10% Tugas Mingguan · Tanpa Kuota/Token · 1 Jam)
                </button>
              </>
            ) : (
              <>
                <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#5C3D2B]">
                    <span>Pilih Durasi Nugas</span>
                    <span className="text-[#3D6582]">
                      {studyHours} Jam · +
                      {studyHours *
                        (10 + (state.laptopLevel >= 3 ? 4 : state.laptopLevel === 2 ? 2 : 0))}
                      %
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setStudyHours(h)}
                        className={`py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          studyHours === h
                            ? 'bg-[#3D6582] text-white border-[#2E4F68]'
                            : 'bg-[#F4E9D7] text-[#4A3123] border-[#D4BEA0]'
                        }`}
                      >
                        {h} Jam
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {canShowWeekly && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = gameStore.workOnWeeklyAssignment('room', studyHours);
                        if (!res.ok) gameStore.notify(res.message, 'warning');
                        onClose();
                      }}
                      className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#3D6582] hover:bg-[#30536C] text-white text-xs font-bold shadow-sm"
                    >
                      Kerjakan Tugas Mingguan ({studyHours} Jam · Progres {state.weeklyAssignmentProgress || 0}%)
                    </button>
                  )}
                  {canShowThesis && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = gameStore.workOnThesis('room', studyHours);
                        if (!res.ok) {
                          gameStore.notify(res.message, 'warning');
                          onClose();
                          return;
                        }
                        onClose();
                        if (res.shouldTriggerCg4b) {
                          window.dispatchEvent(new CustomEvent('sak-trigger-thesis-cg4b'));
                        }
                      }}
                      className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#6B4E8A] hover:bg-[#583E73] text-white text-xs font-bold shadow-sm"
                    >
                      Kerjakan Skripsi ({studyHours} Jam · {state.thesisProgress || 0}% · {state.thesisStage?.replace('_', ' ')})
                    </button>
                  )}
                  {onStartLabStudy && (
                    <button
                      type="button"
                      onClick={() => {
                        const check = gameStore.canStudyAtDesk();
                        if (!check.ok) {
                          gameStore.notify(check.message, 'warning');
                          return;
                        }
                        onClose();
                        onStartLabStudy();
                      }}
                      className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] text-white text-xs font-bold shadow-sm"
                    >
                      Belajar Fokus / Proyek Magang (Mini-Game · 2 Jam)
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'ruko_fotokopi') {
    const fotokopiGifts = PROGRESSION.shopItems.filter(
      (i) => i.category === 'hadiah' && i.vendor === 'fotokopi'
    );
    const bagUsed = gameStore.getBagUsedCount();
    const bagCap = gameStore.getBagCapacity();
    const services = [
      {
        id: 'fotokopi_diktat' as const,
        title: 'Fotokopi Diktat & Catatan Kuliah',
        desc: 'Mood +12 · Energi -4 · Akrab Rendi +3 · 1 Jam',
        price: 8000,
        btnClass: 'bg-[#3D6582] hover:bg-[#31526A]',
      },
      {
        id: 'print_tugas' as const,
        title: 'Print Warna & Jilid Mika Tugas',
        desc: formatTextForMajor(
          'Mood +16 · Energi -4 · Akrab Pak Bambang +2 · 1 Jam',
          state.majorId
        ),
        price: 12000,
        btnClass: 'bg-[#C96B36] hover:bg-[#B45C2B]',
      },
      {
        id: 'cetak_cv' as const,
        title: 'Cetak CV & Portofolio Kilat',
        desc: 'Mood +20 · Energi -4 · Akrab Gustavo +3 · 1 Jam',
        price: 18000,
        btnClass: 'bg-[#4E7A5B] hover:bg-[#3E6349]',
      },
    ];

    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card w-full max-w-[420px] max-h-[82%] flex flex-col bg-[#FBF4E7] border-2 border-[#3D6582] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#3D6582] text-white shrink-0">
            <div>
              <h2 className="font-display font-bold text-base flex items-center gap-1.5">
                <Printer className="w-4 h-4" />
                Ruko Fotokopi &amp; Print
              </h2>
              <p className="text-[11px] text-[#D7E8F5]">
                Jasa print, alat tulis &amp; buku hadiah • Tas {bagUsed}/{bagCap}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body p-4 overflow-y-auto cozy-scroll space-y-3">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#3D6582] flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" />
                Layanan Fotokopi &amp; Print
              </p>
              <div className="sak-modal-grid-2 space-y-2">
                {services.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold">{svc.title}</p>
                      <p className="text-[11px] text-[#7A543E] mt-0.5">{svc.desc}</p>
                    </div>
                    <button
                      onClick={() => {
                        const res = gameStore.useFotokopiService(svc.id);
                        if (res.ok) onClose();
                        else gameStore.notify(res.message, 'warning');
                      }}
                      className={`px-3 py-2 rounded-lg text-white text-xs font-bold tabular-nums shrink-0 ${svc.btnClass}`}
                    >
                      {formatRupiah(svc.price)}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {fotokopiGifts.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#4A3123]/12">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 text-[#3D6582]" />
                    ATK &amp; Buku (Hadiah)
                  </p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFE3D2] text-[#6D4832] flex items-center gap-1 tabular-nums">
                    <Backpack className="w-3 h-3" />
                    Tas {bagUsed}/{bagCap}
                  </span>
                </div>
                <div className="sak-modal-grid-2 space-y-2">
                  {fotokopiGifts.map((item) => {
                    const price = gameStore.getItemPrice(item);
                    const inBag = state.inventory[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2.5"
                      >
                        <ItemThumb
                          itemId={item.id}
                          name={item.name}
                          imageUrl={item.imageUrl}
                          category="hadiah"
                          sizeClass="w-11 h-11"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-bold leading-snug">{item.name}</p>
                            {inBag > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#E9F4EC] text-[#2F5B3D] text-[9.5px] font-extrabold tabular-nums">
                                Di tas: {inBag}
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = gameStore.buyShopItem(item.id);
                            if (!res.ok) gameStore.notify(res.message, 'warning');
                          }}
                          className="px-2.5 py-2 rounded-lg bg-[#3D6582] hover:bg-[#31526A] text-white text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
                        >
                          {formatRupiah(price)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'bathroom') {
    const hygiene = typeof state.hygiene === 'number' ? state.hygiene : 100;
    const isAlreadyClean = hygiene >= 90;
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="sak-modal-backdrop absolute inset-0 z-50 bg-[#1B120C]/68 backdrop-blur-xs flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="sak-modal-card-md w-full max-w-[348px] bg-[#FBF4E7] text-[#4A3123] rounded-3xl border-2 border-[#6D4832] shadow-2xl overflow-hidden"
        >
          <div className="sak-modal-header px-4 py-3.5 bg-[#6D4832] text-[#FFF8EC] flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-[#9EE2F5]" />
                {HYGIENE_BATHROOM_TEXT.title}
              </h2>
              <p className="text-[11px] text-[#EED9BD] leading-snug mt-0.5">
                {HYGIENE_BATHROOM_TEXT.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-split-center p-4 space-y-3">
            {/* Current Hygiene Status Bar */}
            <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#6D4832] flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-[#3B8EA5]" />
                  Kebersihan Badan
                </span>
                <span className="tabular-nums text-[#4A3123]">{hygiene}/100</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E9DAC3] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${hygiene}%`,
                    backgroundColor:
                      hygiene >= 75
                        ? '#38BDF8'
                        : hygiene >= 40
                          ? '#7EC878'
                          : hygiene >= 15
                            ? '#F59E0B'
                            : '#E05A47',
                  }}
                />
              </div>
              {isAlreadyClean && (
                <p className="text-[11px] text-[#3E7A50] font-semibold">
                  {HYGIENE_BATHROOM_TEXT.already_clean}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {/* Action 1: Mandi Penuh */}
              <button
                type="button"
                onClick={() => {
                  if (isAlreadyClean) {
                    gameStore.takeFullShower();
                    onClose();
                    return;
                  }
                  if (onTakeFullShower) {
                    onTakeFullShower();
                  } else {
                    gameStore.takeFullShower();
                    onClose();
                  }
                }}
                className="w-full p-3.5 rounded-2xl bg-[#C96A2B] hover:bg-[#B45B20] active:scale-[0.98] text-white text-left shadow-sm transition-all flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-display font-bold text-sm flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#FFE6A3]" />
                    {HYGIENE_BATHROOM_TEXT.mandi_label}
                  </p>
                  <p className="text-[11px] text-[#FFE8D1] mt-0.5">
                    {HYGIENE_BATHROOM_TEXT.mandi_detail}
                  </p>
                </div>
                <span className="text-[11px] font-extrabold px-2 py-1 rounded-lg bg-black/20 shrink-0">
                  Mandi
                </span>
              </button>

              {/* Action 2: Cuci Muka Cepat */}
              <button
                type="button"
                onClick={() => {
                  gameStore.washFaceQuick();
                  onClose();
                }}
                className="w-full p-3.5 rounded-2xl bg-[#EFE3D2] hover:bg-[#E4D3BC] active:scale-[0.98] border border-[#C4AE92] text-[#4A3123] text-left transition-all flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-display font-bold text-sm">
                    {HYGIENE_BATHROOM_TEXT.cuci_muka_label}
                  </p>
                  <p className="text-[11px] text-[#7A543E] mt-0.5">
                    {HYGIENE_BATHROOM_TEXT.cuci_muka_detail}
                  </p>
                </div>
                <span className="text-[11px] font-extrabold px-2 py-1 rounded-lg bg-[#4A3123]/10 text-[#4A3123] shrink-0">
                  Bilas
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'fridge') {
    const fridgeMap = state.fridgeInventory || {};
    const fridgeEntries = Object.entries(fridgeMap)
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({
        item: PROGRESSION.shopItems.find((s) => s.id === id),
        count,
      }))
      .filter((e): e is { item: (typeof PROGRESSION.shopItems)[number]; count: number } =>
        Boolean(e.item)
      );

    const bagEntries = Object.entries(state.inventory || {})
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({
        item: PROGRESSION.shopItems.find((s) => s.id === id),
        count,
      }))
      .filter(
        (e): e is { item: (typeof PROGRESSION.shopItems)[number]; count: number } =>
          Boolean(e.item && gameStore.isFridgeCompatibleItem(e.item))
      );

    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="sak-modal-backdrop absolute inset-0 z-50 bg-[#1B120C]/68 backdrop-blur-xs flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="sak-modal-card w-full max-w-[360px] max-h-[84dvh] flex flex-col bg-[#FBF4E7] text-[#4A3123] rounded-3xl border-2 border-[#6D4832] shadow-2xl overflow-hidden"
        >
          <div className="sak-modal-header px-4 py-3.5 bg-[#3D6582] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="font-display font-bold text-base">🧊 Kulkas Bersama</h2>
              <p className="text-[11px] text-[#DCEBF7]">
                Simpan, ambil, atau langsung makan stok makananmu
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-split-equal p-4 space-y-4 overflow-y-auto cozy-scroll">
            {/* Section 1: Isi Kulkas */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#2F536E]">Isi Kulkas</p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCEBF7] text-[#2F536E] tabular-nums">
                  {fridgeEntries.reduce((s, e) => s + e.count, 0)} item
                </span>
              </div>

              {fridgeEntries.length === 0 ? (
                <div className="p-3 rounded-xl bg-[#FFFDF8] border border-dashed border-[#4A3123]/20 text-[11px] text-[#7A543E] text-center">
                  Kulkas masih kosong. Masukkan makanan dari tas, atau pilih <strong>Bungkus</strong> saat beli di Warteg / Warkop / Kafe!
                </div>
              ) : (
                <div className="space-y-1.5">
                  {fridgeEntries.map(({ item, count }) => (
                    <div
                      key={item.id}
                      className="p-2 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2"
                    >
                      <ItemThumb
                        itemId={item.id}
                        name={item.name}
                        imageUrl={item.imageUrl}
                        category={item.category}
                        sizeClass="w-9 h-9"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">
                          {item.name} <span className="text-[#3D6582]">×{count}</span>
                        </p>
                        <p className="text-[10px] text-[#7A543E]">
                          {item.effects?.hunger ? `Lapar +${item.effects.hunger} ` : ''}
                          {item.effects?.energy ? `· Energi +${item.effects.energy} ` : ''}
                          {item.effects?.mood ? `· Mood +${item.effects.mood}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => gameStore.takeItemFromFridge(item.id)}
                          className="px-2 py-1.5 rounded-lg bg-[#EFE3D2] hover:bg-[#E2D1BA] border border-[#C4AE92] text-[#4A3123] text-[10.5px] font-bold"
                        >
                          Ambil
                        </button>
                        <button
                          type="button"
                          onClick={() => gameStore.consumeItemFromFridge(item.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#C96B36] hover:bg-[#B45C2B] text-white text-[10.5px] font-bold"
                        >
                          Makan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section 2: Dari Tas (Masukin ke Kulkas) */}
            <div className="sak-modal-split-divider space-y-2 pt-2 border-t border-[#4A3123]/12">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#6D4832]">Dari Tas (Masukin ke Kulkas)</p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFE3D2] text-[#6D4832] tabular-nums">
                  {bagEntries.reduce((s, e) => s + e.count, 0)} item
                </span>
              </div>

              {bagEntries.length === 0 ? (
                <div className="p-3 rounded-xl bg-[#F6ECDC] border border-[#4A3123]/10 text-[11px] text-[#7A543E] text-center">
                  Tidak ada bahan makanan / camilan di tas saat ini.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {bagEntries.map(({ item, count }) => (
                    <div
                      key={item.id}
                      className="p-2 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2"
                    >
                      <ItemThumb
                        itemId={item.id}
                        name={item.name}
                        imageUrl={item.imageUrl}
                        category={item.category}
                        sizeClass="w-9 h-9"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate">
                          {item.name} <span className="text-[#8C6242]">×{count}</span>
                        </p>
                        <p className="text-[10px] text-[#7A543E]">
                          {item.category === 'hadiah' ? 'Camilan / Hadiah' : 'Siap disimpan'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => gameStore.storeItemInFridge(item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#3D6582] hover:bg-[#30536C] text-white text-[10.5px] font-bold shrink-0"
                      >
                        Masukin
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'stove') {
    if (activeCookRecipe) {
      return (
        <CookingMiniGame
          recipe={activeCookRecipe}
          onCancel={() => setActiveCookRecipe(null)}
          onFinish={(quality) => {
            const recipeId = activeCookRecipe.id;
            setActiveCookRecipe(null);
            const res = gameStore.cookRecipe(recipeId, quality);
            if (!res.ok) gameStore.notify(res.message, 'warning');
          }}
        />
      );
    }
    const unlockedSet = new Set(state.unlockedRecipes || []);
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="sak-modal-backdrop absolute inset-0 z-50 bg-[#1B120C]/68 backdrop-blur-xs flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="sak-modal-card w-full max-w-[368px] max-h-[85dvh] flex flex-col bg-[#FBF4E7] text-[#4A3123] rounded-3xl border-2 border-[#6D4832] shadow-2xl overflow-hidden"
        >
          <div className="sak-modal-header px-4 py-3.5 bg-[#B4532A] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="font-display font-bold text-base">🍳 Kompor Kos (Memasak)</h2>
              <p className="text-[11px] text-[#FFE4D4]">
                Resep terbuka: {unlockedSet.size}/{RECIPES.length} • Bahan diambil dari Kulkas &amp; Tas
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body sak-modal-grid-2 p-4 space-y-2.5 overflow-y-auto cozy-scroll">
            {RECIPES.map((recipe) => {
              const isUnlocked = unlockedSet.has(recipe.id);
              const cookCheck = gameStore.canCookRecipe(recipe.id);
              return (
                <div
                  key={recipe.id}
                  className={`p-3 rounded-2xl border space-y-2 ${
                    isUnlocked
                      ? 'bg-[#FFFDF8] border-[#4A3123]/15'
                      : 'bg-[#F3E9D8]/80 border-dashed border-[#4A3123]/20 opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <FoodThumb
                      id={recipe.id}
                      alt={recipe.name}
                      size="lg"
                      muted={!isUnlocked}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-sm leading-tight">
                        {isUnlocked ? recipe.name : `🔒 ${recipe.name}`}
                      </p>
                      <p className="text-[10.5px] text-[#7A543E] mt-0.5 leading-snug">
                        {isUnlocked
                          ? recipe.description
                          : `Ngobrol dengan ${recipe.unlockNpcName} untuk membuka resep ini!`}
                      </p>
                    </div>
                  </div>

                  {isUnlocked && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1">
                        {recipe.ingredients.map((ing) => {
                          const itemDef = PROGRESSION.shopItems.find((s) => s.id === ing.itemId);
                          const counts = gameStore.getIngredientCount(ing.itemId);
                          const enough = counts.total >= ing.qty;
                          return (
                            <span
                              key={ing.itemId}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                                enough
                                  ? 'bg-[#E6F4EA] border-[#81C784] text-[#2E6B3A]'
                                  : 'bg-[#FDECEC] border-[#E59A9A] text-[#9A2E2E]'
                              }`}
                            >
                              <FoodThumb id={ing.itemId} alt={itemDef?.name || ing.itemId} size="xs" />
                              <span>
                                {itemDef?.name || ing.itemId}: {counts.total}/{ing.qty}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                      <p className="text-[10px] font-semibold text-[#6D4832]">
                        {recipe.durationMinutes} mnt · Lapar +{recipe.effects.hunger || 0} · Energi +{recipe.effects.energy || 0} · Mood +{recipe.effects.mood || 0}
                      </p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          disabled={!cookCheck.ok}
                          onClick={() => setActiveCookRecipe(recipe)}
                          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-transform ${
                            cookCheck.ok
                              ? 'bg-[#C96B36] hover:bg-[#B45C2B] active:scale-[0.98] text-white shadow-xs'
                              : 'bg-[#D8CBB8] text-[#7A6B5C] cursor-not-allowed'
                          }`}
                        >
                          Masak (Atur Api)
                        </button>
                        <button
                          type="button"
                          disabled={!cookCheck.ok}
                          onClick={() => {
                            const res = gameStore.cookRecipe(recipe.id, 'normal');
                            if (!res.ok) gameStore.notify(res.message, 'warning');
                          }}
                          className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition-transform ${
                            cookCheck.ok
                              ? 'bg-[#EFE3D2] hover:bg-[#E2D1BA] border-[#C4AE92] text-[#4A3123] active:scale-[0.98]'
                              : 'bg-[#EFE7DC] border-[#D8CBB8] text-[#9C8D7E] cursor-not-allowed'
                          }`}
                        >
                          Masak Cepat
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <p className="sak-modal-span-2 text-[10.5px] text-center text-[#7A543E] pt-1">
              Beli bahan masak di <strong>Warung Madura → tab Bahan</strong>, lalu simpan di Kulkas atau langsung masak di sini!
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (modal.type === 'pasar_stall') {
    const isDayStallOpen = state.hour >= 6 && state.hour < 17;
    const isNightNasgorOpen =
      state.hour >= 17 && (state.hour < 23 || (state.hour === 23 && state.minute <= 30));
    const dayClosedMsg = !isDayStallOpen
      ? 'Lapak sudah tutup (buka jam 06:00 – 17:00 WIB). Kalau malam hanya Gerobak Nasi Goreng yang buka!'
      : undefined;

    const BAJU_CATALOG: Array<{
      id: string;
      name: string;
      desc: string;
      price: number;
      imageUrl: string;
      outfitId: import('../game/types').OutfitId;
    }> = [
      {
        id: 'outfit_tunik_sage',
        name: 'Tunik Sage Adem',
        desc: 'Masuk Lemari Kamar Kos • Hijab-friendly & santai',
        price: 115000,
        imageUrl: '/assets/items/pasar/outfit_cewek_hijab_tunik_sage.png',
        outfitId: 'tunik_sage',
      },
      {
        id: 'outfit_sweater_mustard',
        name: 'Sweater Mustard Hangat',
        desc: 'Masuk Lemari Kamar Kos • Hijab-friendly & nyaman',
        price: 130000,
        imageUrl: '/assets/items/pasar/outfit_cewek_hijab_sweater_mustard.png',
        outfitId: 'sweater_mustard',
      },
      {
        id: 'outfit_flannel_merah',
        name: 'Flannel Merah Kasual',
        desc: 'Masuk Lemari Kamar Kos • Outfit kasual hangat cowok',
        price: 140000,
        imageUrl: '/assets/items/pasar/outfit_cowok_flannel_merah.png',
        outfitId: 'flannel_merah',
      },
      {
        id: 'outfit_kemeja_kuning_navy',
        name: 'Kemeja Kuning & Navy',
        desc: 'Masuk Lemari Kamar Kos • Smart-casual kuliah & magang',
        price: 145000,
        imageUrl: '/assets/items/pasar/outfit_cewek_kemeja_kuning_navy.png',
        outfitId: 'kemeja_kuning_navy',
      },
      {
        id: 'outfit_rajut_lavender_kulot',
        name: 'Rajut Lavender & Kulot',
        desc: 'Masuk Lemari Kamar Kos • Paduan rajut pastel trendi',
        price: 175000,
        imageUrl: '/assets/items/pasar/outfit_cewek_rajut_lavender_kulot.png',
        outfitId: 'rajut_lavender_kulot',
      },
      {
        id: 'outfit_gamis_pink',
        name: 'Gamis Dusty Pink',
        desc: 'Masuk Lemari Kamar Kos • Lembut, anggun & hijab-friendly',
        price: 210000,
        imageUrl: '/assets/items/pasar/outfit_cewek_hijab_gamis_pink.png',
        outfitId: 'gamis_pink',
      },
    ];
    const unownedBajuItems = BAJU_CATALOG.filter(
      (b) => !state.ownedOutfits.includes(b.outfitId)
    ).map((b) => ({
      id: b.id,
      name: b.name,
      desc: b.desc,
      price: b.price,
      imageUrl: b.imageUrl,
      kind: 'outfit' as const,
      outfitId: b.outfitId,
    }));

    const STALL_DATA: Record<
      typeof modal.stall,
      {
        title: string;
        subtitle: string;
        emoji: string;
        closedMessage?: string;
        emptyMessage?: string;
        items: Array<{
          id: string;
          name: string;
          desc: string;
          price: number;
          imageUrl: string;
          kind: 'inventory' | 'meal' | 'cupang' | 'minifan' | 'hygiene' | 'mood' | 'furniture' | 'outfit';
          hunger?: number;
          energy?: number;
          mood?: number;
          hygiene?: number;
          owned?: boolean;
          outfitId?: import('../game/types').OutfitId;
          furniture?: {
            type: string;
            spriteKey: string;
            displayWidth: number;
            depthOffset: number;
            layer: 'floor' | 'rug' | 'wall';
            label: string;
            action: string;
            footprint?: { w: number; h: number; offsetX?: number; offsetY?: number };
          };
        }>;
      }
    > = {
      pasar_sayur: {
        title: 'Penjual Sayuran Segar — Bu Sari',
        subtitle: 'Buka 06:00 – 17:00 • Bahan masak langsung dari petani',
        emoji: '🥬',
        closedMessage: dayClosedMsg,
        items: [
          { id: 'bahan_sayur', name: 'Sayuran Segar', desc: 'Masuk tas & kulkas • Bahan Omelet / Sup', price: 4000, imageUrl: '/assets/items/food/bahan_sayur.png', kind: 'inventory' },
          { id: 'bahan_bumbu', name: 'Bumbu Racik & Kecap', desc: 'Masuk tas & kulkas • Bahan Nasgor / Sup', price: 3500, imageUrl: '/assets/items/food/bahan_bumbu.png', kind: 'inventory' },
          { id: 'gorengan_tempe', name: 'Omelet Sayur Hangat', desc: 'Langsung dimakan (+24 Kenyang, +5 Mood)', price: 6000, imageUrl: '/assets/items/food/omelet_sayur.png', kind: 'meal', hunger: 24, mood: 5 },
        ],
      },
      pasar_ayam_ikan: {
        title: 'Los Ayam & Ikan Segar — Kang Asep',
        subtitle: 'Buka 06:00 – 17:00 • Lauk protein harga pasar',
        emoji: '🍗',
        closedMessage: dayClosedMsg,
        items: [
          { id: 'bahan_telur', name: 'Telur Ayam', desc: 'Masuk tas & kulkas • Bahan Ceplok / Indomie', price: 5000, imageUrl: '/assets/items/food/bahan_telur.png', kind: 'inventory' },
          { id: 'bahan_kornet', name: 'Kornet Sapi Kaleng', desc: 'Masuk tas & kulkas • Bahan Indomie Kornet', price: 11000, imageUrl: '/assets/items/food/bahan_kornet.png', kind: 'inventory' },
          { id: 'ikan_bakar_pasar', name: 'Nasi Telor Ceplok Hangat', desc: 'Langsung dimakan (+38 Kenyang, +10 Energy)', price: 12000, imageUrl: '/assets/items/food/nasi_telor_ceplok.png', kind: 'meal', hunger: 38, energy: 10, mood: 5 },
        ],
      },
      pasar_sembako: {
        title: 'Toko Sembako — Koh Hendro',
        subtitle: 'Buka 06:00 – 17:00 • Kebutuhan pokok & camilan murah',
        emoji: '🛒',
        closedMessage: dayClosedMsg,
        items: [
          { id: 'bahan_mie', name: 'Mie Instan', desc: 'Masuk tas & kulkas • Penyelamat tanggal tua', price: 3000, imageUrl: '/assets/items/food/bahan_mie.png', kind: 'inventory' },
          { id: 'bahan_beras', name: 'Beras Kantong Kecil', desc: 'Masuk tas & kulkas • Bahan Nasi Telor / Nasgor', price: 8000, imageUrl: '/assets/items/food/bahan_beras.png', kind: 'inventory' },
          { id: 'jajanan_pasar', name: 'Mie Instan Kuah Hangat', desc: 'Langsung dimakan (+24 Kenyang, +8 Energy, +6 Mood)', price: 6000, imageUrl: '/assets/items/food/mie_instan.png', kind: 'meal', hunger: 24, energy: 8, mood: 6 },
        ],
      },
      pasar_nasgor: {
        title: 'Nasi Goreng Malam — Mang Ujang',
        subtitle: 'Buka jam 17:00 – 23:30 WIB',
        emoji: '🍳',
        closedMessage: !isNightNasgorOpen
          ? 'Gerobak Nasi Goreng Malam baru buka jam 17:00 – 23:30. Mampir lagi sore/malam ya!'
          : undefined,
        items: [
          { id: 'nasgor_biasa', name: 'Nasi Goreng Kampung', desc: '+42 Kenyang, +12 Energy, +8 Mood', price: 12000, imageUrl: '/assets/items/food/nasi_goreng_spesial.png', kind: 'meal', hunger: 42, energy: 12, mood: 8 },
          { id: 'nasgor_spesial', name: 'Nasi Goreng Spesial Telor', desc: '+58 Kenyang, +16 Energy, +12 Mood', price: 17000, imageUrl: '/assets/items/food/nasi_goreng_spesial.png', kind: 'meal', hunger: 58, energy: 16, mood: 12 },
        ],
      },
      pasar_loak: {
        title: 'Lapak Barang Bekas — Bang Tarjo',
        subtitle: 'Buka 06:00 – 17:00 • Langsung terpasang & bisa diatur di Kamar Kos!',
        emoji: '📻',
        closedMessage: dayClosedMsg,
        items: [
          {
            id: 'loak_lampu_estetik',
            name: 'Lampu & Rak Estetik Loak',
            desc: 'Terpasang di kamar • Klik untuk nyalakan lampu hangat!',
            price: 38000,
            imageUrl: '/assets/items/pasar/lampu_estetik.png',
            kind: 'furniture',
            furniture: {
              type: 'bookshelf',
              spriteKey: 'kos1_bookshelf',
              displayWidth: 96,
              depthOffset: -12,
              layer: 'floor',
              label: 'Lampu & Rak Estetik',
              action: 'toggle_lamp',
              footprint: { w: 66, h: 36, offsetY: -12 },
            },
          },
          {
            id: 'loak_kipas_mini',
            name: 'Kipas Angin Vintage',
            desc: 'Terpasang di kamar • Klik nyala & anti-nyamuk permanen!',
            price: 35000,
            imageUrl: '/assets/items/pasar/kipas_vintage.png',
            kind: 'minifan',
            owned: Boolean(state.hasMiniFan),
          },
          {
            id: 'loak_meja_lipat',
            name: 'Meja Belajar Kayu Bekas',
            desc: 'Terpasang di kamar • Bisa digeser & dipakai nugas!',
            price: 32000,
            imageUrl: '/assets/items/pasar/meja_kayu.png',
            kind: 'furniture',
            furniture: {
              type: 'study_desk',
              spriteKey: 'kos1_desk',
              displayWidth: 118,
              depthOffset: -14,
              layer: 'floor',
              label: 'Meja Belajar Kayu',
              action: 'study',
              footprint: { w: 88, h: 42, offsetY: -14 },
            },
          },
        ],
      },
      pasar_baju: {
        title: 'Penjual Baju & Daster — Teh Nining',
        subtitle: 'Buka 06:00 – 17:00 • Hanya menjual baju yang belum kamu punya!',
        emoji: '👕',
        closedMessage: dayClosedMsg,
        emptyMessage: 'Semua koleksi baju pasar sudah ada di Lemari Kamar Kosmu! ✨',
        items: unownedBajuItems,
      },
      pasar_perabot: {
        title: 'Perabotan, Tanaman & Suvenir — Mas Bowo',
        subtitle: 'Buka 06:00 – 17:00 • Dekorasi kos, tanaman hias & hadiah!',
        emoji: '🪴',
        closedMessage: dayClosedMsg,
        items: [
          {
            id: 'tanaman_hias',
            name: 'Pot Kaktus Mini',
            desc: 'Hadiah masuk tas • Kaktus mungil berbunga dalam pot terakota mini',
            price: 38000,
            imageUrl: '/assets/items/gifts/tanaman_hias.png',
            kind: 'inventory',
          },
          {
            id: 'buket_bunga_kering',
            name: 'Buket Bunga Kering Mini',
            desc: 'Hadiah masuk tas • Rangkaian bunga kering lavender & baby breath awet',
            price: 42000,
            imageUrl: '/assets/items/gifts/buket_bunga_kering.png',
            kind: 'inventory',
          },
          {
            id: 'perabot_karpet',
            name: 'Karpet & Keset Tenun Estetik',
            desc: 'Terpasang di lantai Kamar Kos • Bisa digeser!',
            price: 22000,
            imageUrl: '/assets/items/pasar/karpet_tenun.png',
            kind: 'furniture',
            furniture: {
              type: 'rug_cozy',
              spriteKey: 'kos1_rug',
              displayWidth: 160,
              depthOffset: 0,
              layer: 'rug',
              label: 'Karpet Tenun Estetik',
              action: 'none',
            },
          },
          {
            id: 'perabot_tanaman',
            name: 'Tanaman Monstera Pot',
            desc: 'Terpasang di kamar • Klik untuk siram (+5 Mood/hari)!',
            price: 26000,
            imageUrl: '/assets/items/pasar/tanaman_monstera.png',
            kind: 'furniture',
            furniture: {
              type: 'plant_monstera',
              spriteKey: 'kos1_plant',
              displayWidth: 68,
              depthOffset: -8,
              layer: 'floor',
              label: 'Tanaman Monstera',
              action: 'water_plant',
              footprint: { w: 36, h: 22, offsetY: -10 },
            },
          },
          {
            id: 'perabot_sabun_ember',
            name: 'Paket Ember & Sabun Wangi',
            desc: 'Langsung bersih & wangi (+25 Hygiene, +6 Mood)',
            price: 18000,
            imageUrl: '/assets/items/pasar/sabun_ember.png',
            kind: 'hygiene',
            hygiene: 25,
            mood: 6,
          },
        ],
      },
      pasar_cupang: {
        title: 'Ikan Cupang & Pakan — Mas Bowo',
        subtitle: 'Buka 06:00 – 17:00 • Teman kecil di meja kos',
        emoji: '🐟',
        closedMessage: dayClosedMsg,
        items: [
          { id: 'cupang_hias', name: 'Ikan Cupang Halfmoon + Toples', desc: 'Hidup & berenang di meja Kamar Kosmu!', price: 15000, imageUrl: '/assets/animal/cupang/cupang_portrait.png', kind: 'cupang', owned: Boolean(state.hasCupang) },
          { id: 'pakan_cupang', name: 'Pelet Pakan Ikan Cupang', desc: 'Masuk tas • Rawat & kasih makan cupang di kamar', price: 5000, imageUrl: '/assets/items/pasar/pakan_cupang.png', kind: 'inventory' },
        ],
      },
    };

    const stall = STALL_DATA[modal.stall];
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card w-full max-w-[420px] bg-[#FBF4E7] border-2 border-[#6D4832] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#6D4832] text-[#FFF8EC]">
            <div className="flex items-center gap-2">
              <span className="text-xl">{stall.emoji}</span>
              <div>
                <h2 className="font-display font-bold text-base leading-tight">{stall.title}</h2>
                <p className="text-[11px] text-[#E6D3B8]">{stall.subtitle}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/25 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="sak-modal-body sak-modal-grid-2 p-4 space-y-2.5 max-h-[65vh] overflow-y-auto cozy-scroll">
            {stall.closedMessage ? (
              <div className="sak-modal-span-2 py-6 text-center text-sm font-bold text-[#8A5A3A]">
                {stall.closedMessage}
              </div>
            ) : stall.items.length === 0 ? (
              <div className="sak-modal-span-2 py-6 text-center text-sm font-bold text-[#6B8E5C]">
                {stall.emptyMessage || 'Stok sedang kosong hari ini.'}
              </div>
            ) : (
              stall.items.map((it) => (
                <div
                  key={it.id}
                  className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2.5"
                >
                  <div className="w-12 h-12 shrink-0 rounded-xl bg-[#F4EAD6] border border-[#6D4832]/15 flex items-center justify-center p-1 overflow-hidden">
                    <img
                      src={it.imageUrl}
                      alt={it.name}
                      className="w-full h-full object-contain"
                      draggable={false}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm leading-tight truncate">{it.name}</p>
                    <p className="text-[11px] text-[#7A543E] leading-snug mt-0.5">{it.desc}</p>
                  </div>
                  <button
                    disabled={it.owned}
                    onClick={() => gameStore.buyPasarItem(it)}
                    className={`shrink-0 px-3 py-2 rounded-xl text-xs font-extrabold tabular-nums transition-colors ${
                      it.owned
                        ? 'bg-[#EFE6D5] text-[#8A7565] cursor-not-allowed'
                        : 'bg-[#D97736] hover:bg-[#C26528] text-white shadow-xs active:scale-95'
                    }`}
                  >
                    {it.owned ? 'Dimiliki' : formatRupiah(it.price)}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
