import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Backpack,
  Banknote,
  Briefcase,
  Coffee,
  CreditCard,
  Droplets,
  Gift,
  HeartPulse,
  History,
  MapPin,
  Minus,
  Plus,
  Printer,
  QrCode,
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
  getVendorAfterBuyLine,
  getVendorGreeting,
  type VendorDialogueKey,
} from '../game/data/communityDialogueConfig';
import { getHealthPracticumModuleTitle } from '../game/data/majors';
import {
  calculateOfficeLateness,
  formatCompactRupiah,
  formatRupiah,
  formatTextForMajor,
  gameStore,
  getWalletBalances,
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
import type { ChefInterviewContext } from '../game/data/chefInterview';
import { HYGIENE_BATHROOM_TEXT } from '../game/systems/HygieneHelper';
import type { GameState, RecipeConfig, WalletSource } from '../game/types';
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
  onStartJobMiniGame?: (jobId: string, venue?: 'kantin' | 'kafe' | 'remote') => void;
  onOpenChefInterview?: (context: ChefInterviewContext) => void;
  onOpenJobInterview?: (jobId: string) => void;
  onOpenNawaJobs?: () => void;
  onStartLabStudy?: () => void;
  onTakeFullShower?: () => void;
  onOpenHealthPracticumPanel?: () => void;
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
  onOpenChefInterview,
  onOpenJobInterview,
  onOpenNawaJobs,
  onStartLabStudy,
  onTakeFullShower,
  onOpenHealthPracticumPanel,
}: Props) {
  const [tokoTab, setTokoTab] = useState<'utilitas' | 'bahan' | 'hadiah'>('utilitas');
  const [studyHours, setStudyHours] = useState<number>(2);
  const [activeCookRecipe, setActiveCookRecipe] = useState<RecipeConfig | null>(null);
  const [payWith, setPayWith] = useState<WalletSource>('cash');
  const [atmMode, setAtmMode] = useState<'withdraw' | 'deposit'>('withdraw');
  const [atmManualInput, setAtmManualInput] = useState('');
  const [atmFeedback, setAtmFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [bajuGenderFilter, setBajuGenderFilter] = useState<'cewek' | 'cowok' | 'all'>(
    state.appearance.gender
  );
  const [vendorSpeech, setVendorSpeech] = useState<{ speaker: string; text: string } | null>(null);
  const [vendorSpeechTick, setVendorSpeechTick] = useState(0);

  useEffect(() => {
    if (!modal || modal.type !== 'stove') {
      setActiveCookRecipe(null);
    }
    if (modal?.type === 'pasar_stall' && modal.stall === 'pasar_baju') {
      setBajuGenderFilter(state.appearance.gender);
    }
    setAtmFeedback(null);
    setVendorSpeech(null);
  }, [modal, state.appearance.gender]);

  if (!modal) return null;

  const { cash, bankBalance } = getWalletBalances(state);

  const triggerVendorAfterBuy = (key: VendorDialogueKey) => {
    const nextTick = vendorSpeechTick + 1;
    setVendorSpeechTick(nextTick);
    setVendorSpeech(
      getVendorAfterBuyLine(
        key,
        state.appearance.gender,
        state.playerName,
        state.totalDaysPlayed + state.hour + nextTick
      )
    );
  };

  const renderVendorSpeechBubble = (key: VendorDialogueKey) => {
    const speech =
      vendorSpeech ||
      getVendorGreeting(
        key,
        state.appearance.gender,
        state.playerName,
        state.totalDaysPlayed + state.hour
      );
    return (
      <div className="sak-modal-span-2 px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#C99B6B]/40 shadow-2xs space-y-0.5">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A5A2B]">
          {speech.speaker}
        </p>
        <p className="text-[11.5px] leading-snug text-[#4A3123] font-medium">
          &ldquo;{speech.text}&rdquo;
        </p>
      </div>
    );
  };

  const renderDualPaymentBar = (accentCls = 'border-[#4A3123]/15') => (
    <div className={`sak-modal-span-2 p-2.5 rounded-xl bg-[#F5EBDC] border ${accentCls} space-y-1.5`}>
      <div className="flex items-center justify-between text-[10.5px] font-bold text-[#6D4832]">
        <span>Metode Pembayaran</span>
        <span className="text-[10px] font-semibold text-[#7A543E]">Pilih Cash atau Scan QR</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setPayWith('cash')}
          className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
            payWith === 'cash'
              ? 'bg-[#2E6E54] border-[#1F513D] text-white shadow-xs'
              : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#4A3123] hover:bg-[#FAF2E3]'
          }`}
        >
          <Banknote className="w-4 h-4 shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] font-extrabold">Cash</div>
            <div className={`text-[9.5px] tabular-nums truncate ${payWith === 'cash' ? 'text-[#D6F5E6]' : 'text-[#7A543E]'}`}>
              {formatRupiah(cash)}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setPayWith('bank')}
          className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
            payWith === 'bank'
              ? 'bg-[#2D5E7E] border-[#1F455E] text-white shadow-xs'
              : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#4A3123] hover:bg-[#FAF2E3]'
          }`}
        >
          <QrCode className="w-4 h-4 shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] font-extrabold truncate">Scan QR / NawaPay</div>
            <div className={`text-[9.5px] tabular-nums truncate ${payWith === 'bank' ? 'text-[#D7ECF9]' : 'text-[#7A543E]'}`}>
              ATM {formatRupiah(bankBalance)}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  if (modal.type === 'npc') {
    return (
      <VisualNovelDialogModal
        npcId={modal.npcId}
        state={state}
        onClose={onClose}
        onStartClassMiniGame={onStartClassMiniGame}
        onStartJobMiniGame={onStartJobMiniGame}
        onOpenChefInterview={onOpenChefInterview}
        onOpenJobInterview={onOpenJobInterview}
        onOpenNawaJobs={onOpenNawaJobs}
        onOpenHealthPracticumPanel={onOpenHealthPracticumPanel}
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
        onOpenChefInterview={onOpenChefInterview}
        onOpenJobInterview={onOpenJobInterview}
        onOpenNawaJobs={onOpenNawaJobs}
        onOpenHealthPracticumPanel={onOpenHealthPracticumPanel}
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
    const jobs = PROGRESSION.jobs
      .filter((j) => {
        if (j.majorId && j.majorId !== state.majorId) return false;
        if (modal.vendor === 'kafe') return j.location === 'kafe' || j.id === 'boga_head_chef';
        if (modal.vendor === 'kantin') return j.id === 'boga_head_chef';
        if (modal.vendor === 'warkop') return j.location === 'warkop';
        if (modal.vendor === 'warteg') return j.location === 'warteg';
        return false;
      })
      .sort((a, b) => {
        if (modal.vendor === 'kafe' && gameStore.isChefInterviewPassed('kafe')) {
          if (a.id === 'boga_head_chef') return -1;
          if (b.id === 'boga_head_chef') return 1;
        }
        if (modal.vendor === 'kafe' && gameStore.isJobListingHired('seni_ilustrator_stylist')) {
          if (a.id === 'seni_ilustrator_stylist') return -1;
          if (b.id === 'seni_ilustrator_stylist') return 1;
        }
        return 0;
      });

    const titles = {
      warteg: { title: 'Warteg Pak Joko', sub: 'Lauk rumahan hemat untuk anak kos' },
      warkop: { title: 'Warkop Bang Den', sub: 'Kopi, mi instan, oleh-oleh & shift malam' },
      kafe: { title: 'Kafe Kopi Senja', sub: 'Kopi artisan milik Bang Tegar, oleh-oleh & dapur kafe' },
      kantin: { title: 'Kantin Nawa Corp', sub: 'Usaha katering Bang Tegar • Nasi box & shift Head Chef' },
    };

    const supportsDigital = modal.vendor === 'kafe' || modal.vendor === 'kantin';
    const vendorPayMethod = supportsDigital ? 'both' : 'cash';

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
                {supportsDigital
                  ? `Cash ${formatCompactRupiah(cash)} · ATM ${formatCompactRupiah(bankBalance)} • Tas ${bagUsed}/${bagCap}`
                  : `Khusus Tunai • Cash ${formatRupiah(cash)} • Tas ${bagUsed}/${bagCap}`}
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
            {renderVendorSpeechBubble(modal.vendor)}
            {supportsDigital ? (
              renderDualPaymentBar()
            ) : (
              <div className="px-3 py-2 rounded-xl bg-[#F5EBDC] border border-[#4A3123]/12 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#6D4832] flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5 text-[#2E6E54]" />
                  Hanya Menerima Tunai (Cash)
                </span>
                <span className="font-extrabold text-[#2E6E54] tabular-nums">
                  {formatRupiah(cash)}
                </span>
              </div>
            )}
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
                          const res = gameStore.buyShopItem(item.id, {
                            takeHome: true,
                            paymentMethod: vendorPayMethod,
                            payWith: supportsDigital ? payWith : 'cash',
                            locationName: titles[modal.vendor].title,
                          });
                          if (!res.ok) gameStore.notify(res.message, 'warning');
                          else triggerVendorAfterBuy(modal.vendor);
                        }}
                        className="px-2 py-2 rounded-lg bg-[#EFE3D2] hover:bg-[#E4D3BC] border border-[#C4AE92] text-[#4A3123] text-[10.5px] font-bold whitespace-nowrap"
                        title="Bungkus & simpan di tas (bisa ditaruh di kulkas kos)"
                      >
                        Bungkus
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = gameStore.buyShopItem(item.id, {
                            paymentMethod: vendorPayMethod,
                            payWith: supportsDigital ? payWith : 'cash',
                            locationName: titles[modal.vendor].title,
                          });
                          if (!res.ok) gameStore.notify(res.message, 'warning');
                          else triggerVendorAfterBuy(modal.vendor);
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
                            const res = gameStore.buyShopItem(item.id, {
                              paymentMethod: vendorPayMethod,
                              payWith: supportsDigital ? payWith : 'cash',
                              locationName: titles[modal.vendor].title,
                            });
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
                  const isHeadChef = job.id === 'boga_head_chef';
                  const isSeniStylist = job.id === 'seni_ilustrator_stylist';
                  const venue: 'kantin' | 'kafe' | undefined = isHeadChef
                    ? modal.vendor === 'kantin'
                      ? 'kantin'
                      : 'kafe'
                    : undefined;
                  const jobApp = isHeadChef
                    ? gameStore.getJobApplication()
                    : isSeniStylist
                      ? gameStore.getJobApplicationByListing('seni_ilustrator_stylist')
                      : null;
                  const hiredAtThisVenue = isHeadChef
                    ? gameStore.isChefInterviewPassed(venue)
                    : isSeniStylist
                      ? jobApp?.status === 'hired'
                      : false;
                  const isInterviewReadyHere =
                    (isHeadChef &&
                      !lockedPhase &&
                      jobApp?.status === 'interview_ready' &&
                      jobApp.location === venue) ||
                    (isSeniStylist && !lockedPhase && jobApp?.status === 'interview_ready');
                  const isAppliedHere =
                    (isHeadChef &&
                      !lockedPhase &&
                      jobApp?.status === 'applied' &&
                      jobApp.location === venue) ||
                    (isSeniStylist && !lockedPhase && jobApp?.status === 'applied');
                  const isHiredPendingHere =
                    (isHeadChef &&
                      !lockedPhase &&
                      jobApp?.status === 'hired_pending' &&
                      jobApp.location === venue) ||
                    (isSeniStylist && !lockedPhase && jobApp?.status === 'hired_pending');
                  const isHiredOtherVenue =
                    isHeadChef &&
                    !lockedPhase &&
                    jobApp?.status === 'hired' &&
                    jobApp.location !== venue;
                  const needsApplyViaNawaJobs =
                    (isHeadChef || isSeniStylist) &&
                    !lockedPhase &&
                    !hiredAtThisVenue &&
                    !isInterviewReadyHere &&
                    !isAppliedHere &&
                    !isHiredPendingHere &&
                    !isHiredOtherVenue;
                  const kantinWeekendClosed =
                    isHeadChef && modal.vendor === 'kantin' && state.dayOfWeek > 5;
                  const locked = isInterviewReadyHere
                    ? false
                    : needsApplyViaNawaJobs
                      ? !onOpenNawaJobs
                      : isAppliedHere || isHiredPendingHere || isHiredOtherVenue
                        ? true
                        : Boolean(lockedPhase || lockedNpc || workedHere || kantinWeekendClosed);
                  const otherVenueName =
                    jobApp?.location === 'kantin' ? 'Kantin Nawa Corp' : 'Kafe Kopi Senja';
                  const payInfo = gameStore.getEffectiveJobPay(job);
                  return (
                    <div
                      key={job.id}
                      className="p-3 rounded-xl bg-[#F4E7D1] border border-[#4A3123]/15 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold">
                            {isHeadChef
                              ? modal.vendor === 'kantin'
                                ? 'Head Chef'
                                : 'Pastry & Line Cook'
                              : formatTextForMajor(
                                  payInfo.rankTitle ? `${job.name} · ${payInfo.rankTitle}` : job.name,
                                  state.majorId
                                )}
                          </p>
                          <p className="text-[11px] text-[#7A543E]">
                            {isHeadChef && modal.vendor === 'kantin'
                              ? 'Shift katering & lunch rush Kantin Nawa Corp (Sen–Jum, 08:00–14:00) · Minigame 2 fase drag-and-drop.'
                              : isHeadChef && modal.vendor === 'kafe'
                                ? 'Shift golden hour Dapur & Kopi Kafe Kopi Senja (12:00–20:00, wajib interview NawaJobs) · Minigame klik cepat.'
                                : formatTextForMajor(job.description, state.majorId)}
                          </p>
                          {isHiredPendingHere && (
                            <p className="text-[10px] font-bold text-[#2F6842] mt-0.5">
                              Lolos! Hari pertama kerja dimulai besok.
                            </p>
                          )}
                          {isAppliedHere && (
                            <p className="text-[10px] font-bold text-[#1E4F7A] mt-0.5">
                              CV terkirim ke {isSeniStylist ? 'Jessyln' : 'Bang Tegar'}! Jadwal interview aktif besok di NawaJobs.
                            </p>
                          )}
                          {isInterviewReadyHere && (
                            <p className="text-[10px] font-bold text-[#9A4B16] mt-0.5">
                              Jadwal Interview {isSeniStylist ? 'Jessyln' : 'Bang Tegar'} siap hari ini!
                            </p>
                          )}
                          {isHiredOtherVenue && (
                            <p className="text-[10px] font-bold text-[#7A543E] mt-0.5">
                              Saat ini kamu aktif bekerja sebagai{' '}
                              {jobApp?.location === 'kantin' ? 'Head Chef' : 'Pastry & Line Cook'} di{' '}
                              {otherVenueName}.
                            </p>
                          )}
                          {needsApplyViaNawaJobs && (
                            <p className="text-[10px] font-bold text-[#1E4F7A] mt-0.5">
                              Kirim CV lewat aplikasi NawaJobs di HP terlebih dahulu (proses 3 hari).
                            </p>
                          )}
                          {kantinWeekendClosed && hiredAtThisVenue && (
                            <p className="text-[10px] font-bold text-[#8A5A3A] mt-0.5">
                              Kantin Nawa Corp buka Senin–Jumat.
                            </p>
                          )}
                        </div>
                        <span className="text-xs font-bold text-[#3E7A50] tabular-nums whitespace-nowrap">
                          +{formatRupiah(payInfo.pay)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#6D4832]">
                        <span>
                          {job.durationHours} jam &middot; Energi -{job.energyCost} &middot; Lapar -{job.hungerCost}
                        </span>
                        <button
                          disabled={locked}
                          onClick={() => {
                            if (isInterviewReadyHere) {
                              if (isSeniStylist) {
                                onOpenJobInterview?.('seni_ilustrator_stylist');
                              } else if (venue) {
                                onOpenChefInterview?.(venue);
                              }
                              return;
                            }
                            if (needsApplyViaNawaJobs) {
                              onOpenNawaJobs?.();
                              return;
                            }
                            if (onStartJobMiniGame) {
                              onStartJobMiniGame(job.id, venue);
                            } else {
                              const res = gameStore.performJob(job.id, undefined, { venue });
                              if (res.ok) onClose();
                              else gameStore.notify(res.message, 'warning');
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                            locked
                              ? 'bg-[#C9B8A3] text-[#7A6A5B] cursor-not-allowed'
                              : isInterviewReadyHere
                                ? 'bg-[#C96B36] hover:bg-[#B25A28] text-white'
                                : needsApplyViaNawaJobs
                                  ? 'bg-[#1E4F7A] hover:bg-[#173E61] text-white'
                                  : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                          }`}
                        >
                          {lockedPhase
                            ? job.minPhase === 2
                              ? 'Smt 4 (F2)'
                              : `Fase ${job.minPhase}`
                            : isHiredPendingHere
                              ? 'Mulai Kerja Besok'
                              : isAppliedHere
                                ? 'Interview Besok'
                                : isInterviewReadyHere
                                  ? isSeniStylist
                                    ? 'Mulai Interview'
                                    : 'Interview Bang Tegar'
                                  : isHiredOtherVenue
                                    ? `Aktif di ${jobApp?.location === 'kantin' ? 'Kantin' : 'Kafe'}`
                                    : needsApplyViaNawaJobs
                                      ? 'Lamar via NawaJobs'
                                      : lockedNpc
                                        ? 'Butuh Akrab'
                                        : kantinWeekendClosed
                                          ? 'Buka Sen–Jum'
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
        spawn: { x: 551, y: 882 },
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
                Khusus Tunai • Cash {formatRupiah(cash)} • Ongkos {formatRupiah(fare)}
                {fare === 5000 ? ' (Diskon 50%!)' : ''}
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
    const remoteJobs = PROGRESSION.jobs.filter(
      (j) =>
        (!j.majorId || j.majorId === state.majorId) &&
        (j.type === 'full_time' || j.type === 'business')
    );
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
              const isHeadChef = job.id === 'boga_head_chef';
              const jobApp = isHeadChef ? gameStore.getJobApplication() : null;
              const isChefHired = isHeadChef && gameStore.isChefInterviewPassed();
              const isChefInterviewReady = isHeadChef && jobApp?.status === 'interview_ready';
              const isChefPendingTomorrow = isHeadChef && jobApp?.status === 'hired_pending';
              const isChefAppliedTomorrow = isHeadChef && jobApp?.status === 'applied';
              const needsChefNawaJobs =
                isHeadChef &&
                !isChefHired &&
                !isChefInterviewReady &&
                !isChefPendingTomorrow &&
                !isChefAppliedTomorrow;
              const isWeekendClosed = isOfficeJob && state.dayOfWeek > 5;
              const isBeforeOfficeHours = isOfficeJob && !isWeekendClosed && state.hour < OFFICE_START_HOUR;
              const isAfterOfficeHours = isOfficeJob && !isWeekendClosed && state.hour >= OFFICE_END_HOUR;
              const workedHere = gameStore.hasWorkedJobToday(job.id);
              const disabled = isChefInterviewReady
                ? false
                : needsChefNawaJobs
                  ? !onOpenNawaJobs
                  : isChefPendingTomorrow || isChefAppliedTomorrow
                    ? true
                    : Boolean(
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
                    {isChefPendingTomorrow && (
                      <p className="text-[10px] font-bold text-[#2F6842] mt-0.5">
                        Lolos! Hari pertama kerja dimulai besok.
                      </p>
                    )}
                    {isChefAppliedTomorrow && (
                      <p className="text-[10px] font-bold text-[#1E4F7A] mt-0.5">
                        CV terkirim! Jadwal interview aktif besok di NawaJobs.
                      </p>
                    )}
                    {isChefInterviewReady && (
                      <p className="text-[10px] font-bold text-[#9A4B16] mt-0.5">
                        Interview {jobApp?.location === 'kafe' ? 'Pastry & Line Cook' : 'Head Chef'} Bang Tegar siap hari ini!
                      </p>
                    )}
                    {needsChefNawaJobs && (
                      <p className="text-[10px] font-bold text-[#1E4F7A] mt-0.5">
                        Kirim CV via NawaJobs di HP terlebih dahulu.
                      </p>
                    )}
                    {officeLate && officeLate.lateMinutes > 0 && !workedHere && (
                      <p className="text-[10px] font-bold text-[#B84A39] mt-0.5 tabular-nums">
                        Telat {officeLate.lateMinutes} mnt (-{officeLate.latePenaltyPct}% / -{formatRupiah(officeLate.deduction)})
                      </p>
                    )}
                  </div>
                  <button
                    disabled={disabled}
                    onClick={() => {
                      if (isChefInterviewReady && jobApp) {
                        onOpenChefInterview?.(jobApp.location === 'kafe' ? 'kafe' : 'kantin');
                        return;
                      }
                      if (needsChefNawaJobs) {
                        onOpenNawaJobs?.();
                        return;
                      }
                      if (onStartJobMiniGame) {
                        onStartJobMiniGame(job.id, isHeadChef ? 'remote' : undefined);
                      } else if (onRunRemoteJob) {
                        onRunRemoteJob(job.id, job.name);
                      } else {
                        const res = gameStore.performJob(job.id, undefined, {
                          venue: isHeadChef ? 'remote' : undefined,
                        });
                        if (res.ok) onClose();
                        else gameStore.notify(res.message, 'warning');
                      }
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${
                      disabled
                        ? 'bg-[#C9B8A3] text-[#7A6A5B] cursor-not-allowed'
                        : isChefInterviewReady
                          ? 'bg-[#C96B36] hover:bg-[#B25A28] text-white'
                          : needsChefNawaJobs
                            ? 'bg-[#1E4F7A] hover:bg-[#173E61] text-white'
                            : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                    }`}
                  >
                    {isChefPendingTomorrow
                      ? 'Mulai Besok'
                      : isChefAppliedTomorrow
                        ? 'Interview Besok'
                        : isChefInterviewReady
                          ? 'Interview'
                          : needsChefNawaJobs
                            ? 'NawaJobs'
                            : lockedNpc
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
                Khusus Tunai • Cash {formatRupiah(cash)} • Tas {bagUsed}/{bagCap}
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
            {renderVendorSpeechBubble('warung_madura')}
            <div className="px-3 py-2 rounded-xl bg-[#FFF6EB] border border-[#C96B36]/30 flex items-center justify-between gap-2 text-[10.5px] text-[#7A3F1D]">
              <span className="font-bold flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-[#B4532A] shrink-0" />
                Warung Madura hanya menerima tunai (Cash)
              </span>
              <span className="font-extrabold tabular-nums text-[#2E6E54] shrink-0">
                {formatRupiah(cash)}
              </span>
            </div>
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
                  Beli kuota &amp; token tunai 24 jam (+20%). Kalau uang tunai kurang tapi saldo ATM cukup, bisa beli langsung lewat menu <strong>HP → Dompet</strong>!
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
                          else triggerVendorAfterBuy('warung_madura');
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
                        const res = gameStore.buyShopItem(item.id, {
                          paymentMethod: 'cash',
                          locationName: 'Warung Madura',
                        });
                        if (!res.ok) gameStore.notify(res.message, 'warning');
                        else triggerVendorAfterBuy('warung_madura');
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
                          const res = gameStore.buyShopItem(item.id, {
                            paymentMethod: 'cash',
                            locationName: 'Warung Madura',
                          });
                          if (!res.ok) gameStore.notify(res.message, 'warning');
                          else triggerVendorAfterBuy('warung_madura');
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
            {state.majorId === 'kesehatan' && !state.graduated && (() => {
              const access = gameStore.getHealthPracticumAccessStatus();
              const session = gameStore.getHealthPracticumSessionInfo();
              const todayTitle = session.todayScheduledMode
                ? getHealthPracticumModuleTitle(session.todayScheduledMode)
                : null;
              return (
                <div
                  className={`sak-modal-span-2 p-3 rounded-xl border-2 flex items-center justify-between gap-3 ${
                    session.isMandatoryClassWindow
                      ? 'bg-[#E2F5EC] border-[#2D7A5E]'
                      : 'bg-[#F4ECE1] border-[#4A3123]/20'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-extrabold ${
                        session.isMandatoryClassWindow ? 'text-[#164A37]' : 'text-[#5C3D2B]'
                      }`}
                    >
                      {session.isMandatoryClassWindow && todayTitle
                        ? `🩺 Praktikum Wajib Hari Ini: ${todayTitle}`
                        : '📅 Jadwal Praktikum Klinik (Sel–Kam · 07:00–12:59)'}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        session.isMandatoryClassWindow ? 'text-[#285746]' : 'text-[#73513C]'
                      }`}
                    >
                      {session.isMandatoryClassWindow
                        ? `Semester ${session.semester} · Selesaikan modul hari ini untuk absen & nilai kuliah (selesai 13:00).`
                        : session.closedReason}
                    </p>
                  </div>
                  {session.isMandatoryClassWindow && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!access.unlocked && access.canUseSoftLockFallback) {
                          gameStore.completeHealthPracticumBriefing('karin_fallback', false);
                        }
                        onClose();
                        onOpenHealthPracticumPanel?.();
                      }}
                      className="px-3 py-2 rounded-lg text-xs font-bold shrink-0 bg-[#366B5B] hover:bg-[#2A5648] text-white transition-colors"
                    >
                      Mulai Kuliah
                    </button>
                  )}
                </div>
              );
            })()}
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
            {!isKarinPartner && renderDualPaymentBar('border-[#3E8E7E]/30')}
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
                  gameStore.visitKlinik('vitamin', payWith);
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
                  const res = gameStore.visitKlinik('checkup', payWith);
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
    const officeJobs = PROGRESSION.jobs
      .filter(
        (j) =>
          (!j.majorId || j.majorId === state.majorId) &&
          j.majorId !== 'tata_boga' &&
          (j.location === 'kantor' ||
            j.location === 'kantor_workspace' ||
            j.id === 'magang_desain' ||
            j.id === 'seni_desainer_grafis' ||
            j.type === 'full_time' ||
            j.type === 'business')
      )
      .sort((a, b) => {
        if (gameStore.isJobListingHired('seni_desainer_grafis')) {
          if (a.id === 'seni_desainer_grafis') return -1;
          if (b.id === 'seni_desainer_grafis') return 1;
        }
        return 0;
      });
    const isCoworking = modal.source === 'coworking';
    const isSeniHiredAtNawa = gameStore.isJobListingHired('seni_desainer_grafis');
    const isKantorHiredAtNawa =
      state.majorId !== 'seni_desain' &&
      (gameStore.isJobListingHired('kantor_junior_specialist') ||
        ((state.phase >= 3 || Boolean(state.graduated)) &&
          ((state.careerTotalShifts || 0) > 0 ||
            (state.careerLevel || 1) > 1 ||
            (state.weeklyWorkDays || 0) > 0)));
    const fullTimeOfficeJob = !isCoworking
      ? officeJobs.find((j) =>
          isSeniHiredAtNawa ? j.id === 'seni_desainer_grafis' : j.id === 'karir_profesional'
        )
      : undefined;
    const isFocusedFullTime = Boolean(
      !isCoworking && (isSeniHiredAtNawa || isKantorHiredAtNawa) && fullTimeOfficeJob
    );
    const visibleOfficeJobs =
      isFocusedFullTime && fullTimeOfficeJob ? [fullTimeOfficeJob] : officeJobs;
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div
          className={`${
            isFocusedFullTime ? 'sak-modal-card-md' : 'sak-modal-card'
          } w-full max-w-[420px] max-h-[82%] flex flex-col bg-[#FBF4E7] border-2 border-[#4A5D6E] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]`}
        >
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#4A5D6E] text-white">
            <div>
              <h2 className="font-display font-bold text-base">
                {isCoworking
                  ? 'Co-Working & Studio Kreatif'
                  : isFocusedFullTime
                    ? 'Ruang Kerja Nawa Corp'
                    : 'Ruang Kerja Nawa Corp'}
              </h2>
              <p className="text-[11px] text-[#DCE6EE]">
                {isCoworking
                  ? 'Kerja lepas, proyek kolaborasi & jejaring profesional'
                  : isFocusedFullTime
                    ? 'Kerja Penuh Waktu · Shift Pagi (08–12) & Siang (13–17)'
                    : 'Karier profesional, magang kantor & proyek bisnis'}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div
            className={`sak-modal-body ${
              isFocusedFullTime ? 'flex flex-col gap-2.5' : 'sak-modal-grid-2 space-y-2.5'
            } p-3.5 overflow-y-auto cozy-scroll`}
          >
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
            {visibleOfficeJobs.map((job) => {
              const lockedPhase = state.phase < job.minPhase;
              const lockedNpc =
                job.requiredNpcId &&
                job.requiredAffinity &&
                (state.affinity[job.requiredNpcId] || 0) < job.requiredAffinity;
              const isOfficeJob = job.id === 'karir_profesional';
              const isSeniDesainer = job.id === 'seni_desainer_grafis';
              const nawaListingId = isSeniDesainer
                ? 'seni_desainer_grafis'
                : isOfficeJob
                  ? 'kantor_junior_specialist'
                  : null;
              const nawaApp = nawaListingId
                ? gameStore.getJobApplicationByListing(nawaListingId)
                : null;
              const hasLegacyOfficeHistory =
                isOfficeJob &&
                ((state.careerTotalShifts || 0) > 0 ||
                  (state.careerLevel || 1) > 1 ||
                  (state.weeklyWorkDays || 0) > 0);
              const isNawaHired =
                Boolean(nawaListingId) && (hasLegacyOfficeHistory || nawaApp?.status === 'hired');
              const isNawaInterviewReady =
                Boolean(nawaListingId) &&
                !lockedPhase &&
                !isNawaHired &&
                nawaApp?.status === 'interview_ready';
              const isNawaApplied =
                Boolean(nawaListingId) && !lockedPhase && !isNawaHired && nawaApp?.status === 'applied';
              const isNawaPending =
                Boolean(nawaListingId) &&
                !lockedPhase &&
                !isNawaHired &&
                nawaApp?.status === 'hired_pending';
              const needsNawaJobs =
                Boolean(nawaListingId) &&
                !lockedPhase &&
                !isNawaHired &&
                !isNawaInterviewReady &&
                !isNawaApplied &&
                !isNawaPending;
              const isTwoSessionOffice = isOfficeJob || isSeniDesainer;
              const isWeekendClosed = isTwoSessionOffice && state.dayOfWeek > 5;
              const isBeforeOfficeHours =
                isTwoSessionOffice && !isWeekendClosed && state.hour < OFFICE_START_HOUR;
              const isAfterOfficeHours =
                isTwoSessionOffice && !isWeekendClosed && state.hour >= OFFICE_END_HOUR;
              const isLunchBreak =
                isTwoSessionOffice &&
                !isWeekendClosed &&
                (state.hour === 12 || (state.hour >= 8 && state.hour < 12 && state.officeMorningShiftDone));
              const isBothSessionsDone =
                isTwoSessionOffice &&
                Boolean(state.officeMorningShiftDone && state.officeAfternoonShiftDone);
              const workedHere =
                gameStore.hasWorkedJobToday(job.id) || isBothSessionsDone;
              const disabled = isNawaInterviewReady
                ? false
                : needsNawaJobs
                  ? !onOpenNawaJobs
                  : isNawaApplied || isNawaPending
                    ? true
                    : lockedPhase ||
                      Boolean(lockedNpc) ||
                      workedHere ||
                      isWeekendClosed ||
                      isBeforeOfficeHours ||
                      isAfterOfficeHours ||
                      isLunchBreak;
              const payInfo = gameStore.getEffectiveJobPay(job);
              const hasIpkBonus = payInfo.bonusPct > 0;
              const officeLate =
                isOfficeJob &&
                isNawaHired &&
                !state.officeMorningShiftDone &&
                !lockedPhase &&
                !isWeekendClosed &&
                !isBeforeOfficeHours &&
                !isAfterOfficeHours
                  ? calculateOfficeLateness(state.hour, state.minute, payInfo.pay)
                  : null;
              return (
                <div
                  key={job.id}
                  className={`${
                    isFocusedFullTime
                      ? 'p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#4A5D6E]/25 flex flex-col gap-3 shadow-xs'
                      : 'p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className={isFocusedFullTime ? 'text-sm font-display font-bold text-[#284E6B]' : 'text-xs font-bold'}>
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
                      {isTwoSessionOffice ? '08:00–12:00 · 13:00–17:00' : `${job.durationHours} jam`} &middot; Energi -{job.energyCost} &middot; +{formatRupiah(payInfo.pay)}
                      {payInfo.isFridayPayroll ? '/hari · Cair Jumat' : isSeniDesainer ? '/hari' : ''}
                    </p>
                    {isTwoSessionOffice && state.officeMorningShiftDone && !state.officeAfternoonShiftDone && (
                      <p className="text-[10.5px] font-bold text-[#9A5B06] mt-1">
                        ✓ Sesi Pagi selesai (KPI {state.officeMorningScore ?? 0}) · Lanjut Sesi Siang pukul 13:00!
                      </p>
                    )}
                    {isTwoSessionOffice && isBothSessionsDone && (
                      <p className="text-[10.5px] font-bold text-[#2F6842] mt-1">
                        ✓ Sesi Pagi &amp; Siang hari ini sudah selesai!
                      </p>
                    )}
                    {isNawaPending && (
                      <p className="text-[10px] font-bold text-[#2F6842] mt-0.5">
                        Lolos! Hari pertama kerja dimulai besok.
                      </p>
                    )}
                    {isNawaApplied && (
                      <p className="text-[10px] font-bold text-[#1E4F7A] mt-0.5">
                        CV terkirim ke Pak Hendra! Interview dibuka besok.
                      </p>
                    )}
                    {isNawaInterviewReady && (
                      <p className="text-[10px] font-bold text-[#9A4B16] mt-0.5">
                        Jadwal interview Pak Hendra siap hari ini!
                      </p>
                    )}
                    {needsNawaJobs && (
                      <p className="text-[10px] font-bold text-[#1E4F7A] mt-0.5">
                        Kirim CV lewat aplikasi NawaJobs di HP terlebih dahulu.
                      </p>
                    )}
                    {officeLate && officeLate.lateMinutes > 0 && !workedHere && (
                      <p className="text-[10px] font-bold text-[#B84A39] mt-0.5 tabular-nums">
                        Telat {officeLate.lateMinutes} mnt (-{officeLate.latePenaltyPct}% / -{formatRupiah(officeLate.deduction)})
                      </p>
                    )}
                  </div>
                  <button
                    disabled={disabled}
                    onClick={() => {
                      if (isNawaInterviewReady && nawaListingId) {
                        onOpenJobInterview?.(nawaListingId);
                        return;
                      }
                      if (needsNawaJobs) {
                        onOpenNawaJobs?.();
                        return;
                      }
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
                    className={`${
                      isFocusedFullTime
                        ? 'w-full min-h-[46px] py-2.5 px-4 rounded-xl text-sm shadow-sm'
                        : 'px-3 py-2 rounded-lg text-xs shrink-0 whitespace-nowrap'
                    } font-bold transition-colors ${
                      disabled
                        ? 'bg-[#E5D7BF] text-[#8E6A52] cursor-not-allowed'
                        : isNawaInterviewReady
                          ? 'bg-[#C96B36] hover:bg-[#B25A28] text-white'
                          : needsNawaJobs
                            ? 'bg-[#1E4F7A] hover:bg-[#173E61] text-white'
                            : 'bg-[#4A5D6E] hover:bg-[#3B4B59] text-white'
                    }`}
                  >
                    {lockedPhase
                      ? job.minPhase === 2
                        ? 'Smt 4 (F2)'
                        : 'Lulus (F3)'
                      : isNawaPending
                        ? 'Mulai Besok'
                        : isNawaApplied
                          ? 'Interview Besok'
                          : isNawaInterviewReady
                            ? 'Mulai Interview'
                            : needsNawaJobs
                              ? 'NawaJobs'
                              : lockedNpc
                                ? 'Perlu Akrab'
                                : isWeekendClosed
                                  ? 'Libur'
                                  : isBeforeOfficeHours
                                    ? 'Buka 08:00'
                                    : isAfterOfficeHours
                                      ? 'Tutup 17:00'
                                      : workedHere
                                        ? 'Selesai'
                                        : isLunchBreak
                                          ? 'Istirahat (13:00)'
                                          : isTwoSessionOffice
                                            ? state.hour >= 13
                                              ? 'Mulai Sesi Siang'
                                              : 'Mulai Sesi Pagi'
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
    const recentHistory = (Array.isArray(state.walletHistory) ? state.walletHistory : []).slice(0, 6);
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="sak-modal-backdrop absolute inset-0 z-40 bg-[#231914]/65 backdrop-blur-[2px] flex items-end justify-center p-3"
      >
        <div className="sak-modal-card-md w-full max-w-[440px] max-h-[84%] flex flex-col bg-[#FBF4E7] border-2 border-[#2D5E7E] rounded-2xl shadow-2xl overflow-hidden text-[#4A3123]">
          <div className="sak-modal-header flex items-center justify-between px-4 py-3 bg-[#2D5E7E] text-white shrink-0">
            <div>
              <h2 className="font-display font-bold text-base">Bank &amp; ATM Center</h2>
              <p className="text-[11px] text-[#D7EBF7]">Tarik &amp; setor tunai, cek saldo ATM &amp; sewa kos</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="sak-modal-body p-4 overflow-y-auto cozy-scroll space-y-3">
            {/* Dual wallet readout */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#2D5E7E]/25">
                <p className="text-[10.5px] text-[#2D5E7E] font-bold flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" />
                  Saldo ATM / Bank
                </p>
                <p className="text-base font-display font-extrabold text-[#2D5E7E] tabular-nums mt-0.5">
                  {formatRupiah(bankBalance)}
                </p>
                <p className="text-[9.5px] text-[#7A543E] mt-0.5">Sewa kos, UKT, NawaPay</p>
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#2E6E54]/25">
                <p className="text-[10.5px] text-[#2E6E54] font-bold flex items-center gap-1">
                  <Banknote className="w-3.5 h-3.5" />
                  Uang Tunai (Cash)
                </p>
                <p className="text-base font-display font-extrabold text-[#2E6E54] tabular-nums mt-0.5">
                  {formatRupiah(cash)}
                </p>
                <p className="text-[9.5px] text-[#7A543E] mt-0.5">Pasar, Warung, Warkop</p>
              </div>
            </div>

            {/* Tarik / Setor Tunai */}
            <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE4D2]">
                <button
                  type="button"
                  onClick={() => {
                    setAtmMode('withdraw');
                    setAtmFeedback(null);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                    atmMode === 'withdraw'
                      ? 'bg-[#2E6E54] text-white shadow-xs'
                      : 'text-[#5C3D2B] hover:bg-white/40'
                  }`}
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                  Tarik Tunai
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAtmMode('deposit');
                    setAtmFeedback(null);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                    atmMode === 'deposit'
                      ? 'bg-[#2D5E7E] text-white shadow-xs'
                      : 'text-[#5C3D2B] hover:bg-white/40'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Setor Tunai
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[50000, 100000, 250000, 500000].map((preset) => {
                  const maxAvail = atmMode === 'withdraw' ? bankBalance : cash;
                  const canDo = maxAvail >= preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={!canDo}
                      onClick={() => {
                        const res = gameStore.transferCashBank(atmMode, preset);
                        setAtmFeedback({ ok: res.ok, text: res.message });
                      }}
                      className={`min-h-[38px] py-1.5 px-1 rounded-xl text-xs font-extrabold tabular-nums border transition-all ${
                        canDo
                          ? atmMode === 'withdraw'
                            ? 'bg-[#EAF5EE] hover:bg-[#D7ECDF] active:scale-95 border-[#2E6E54]/30 text-[#235742]'
                            : 'bg-[#EAF3FA] hover:bg-[#D8E9F7] active:scale-95 border-[#2D5E7E]/30 text-[#214A66]'
                          : 'bg-[#F2ECE1] border-[#4A3123]/10 text-[#A8927E] cursor-not-allowed'
                      }`}
                    >
                      {preset / 1000}rb
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1000}
                  step={1000}
                  value={atmManualInput}
                  onChange={(e) => setAtmManualInput(e.target.value)}
                  placeholder="Nominal manual (mis. 75000)"
                  className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#F8F1E5] border border-[#4A3123]/20 text-xs font-bold text-[#3B2618] placeholder:text-[#9D836E] placeholder:font-normal focus:outline-none focus:border-[#2D5E7E]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const parsedNum = Number(atmManualInput.replace(/[^\d]/g, ''));
                    const res = gameStore.transferCashBank(atmMode, parsedNum);
                    setAtmFeedback({ ok: res.ok, text: res.message });
                    if (res.ok) setAtmManualInput('');
                  }}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl text-white text-xs font-extrabold active:scale-95 shrink-0 ${
                    atmMode === 'withdraw'
                      ? 'bg-[#2E6E54] hover:bg-[#245A44]'
                      : 'bg-[#2D5E7E] hover:bg-[#224A64]'
                  }`}
                >
                  {atmMode === 'withdraw' ? 'Tarik' : 'Setor'}
                </button>
              </div>

              {atmFeedback && (
                <p
                  className={`text-[10.5px] font-semibold px-2.5 py-1.5 rounded-lg ${
                    atmFeedback.ok
                      ? 'bg-[#E9F6EE] text-[#235C44]'
                      : 'bg-[#FDEEE9] text-[#A63D24]'
                  }`}
                >
                  {atmFeedback.text}
                </p>
              )}
            </div>

            {/* Rent summary */}
            <div className="p-3 rounded-xl bg-[#F5EBDC] border border-[#4A3123]/12 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Hunian Aktif</span>
                <span className="font-bold">{rentInfo.kosName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A543E]">Sewa Bulanan (Potong ATM)</span>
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
              <p className="text-[10.5px] pt-1 border-t border-[#4A3123]/10 text-[#6D4832]">
                Status ATM:{' '}
                <strong className={bankBalance >= rentInfo.rent ? 'text-[#2E6E54]' : 'text-[#B4532A]'}>
                  {bankBalance >= rentInfo.rent
                    ? 'Aman untuk sewa bulan ini'
                    : cash >= rentInfo.rent
                      ? 'Setor tunai dulu ke ATM sebelum Minggu'
                      : 'Perlu tambah tabungan sebelum hari Minggu'}
                </strong>
              </p>
            </div>

            {/* Compact recent mutations */}
            {recentHistory.length > 0 && (
              <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12 space-y-1.5">
                <p className="text-[11px] font-bold text-[#2D5E7E] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  Mutasi Terakhir
                </p>
                <div className="space-y-1">
                  {recentHistory.map((tx) => {
                    const isIn = tx.direction === 'in';
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-2 text-[10.5px] py-1 border-b border-[#4A3123]/8 last:border-b-0"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                              isIn ? 'bg-[#E3F3EA] text-[#2E6E54]' : 'bg-[#FBEAE3] text-[#B4532A]'
                            }`}
                          >
                            {isIn ? <Plus className="w-2.5 h-2.5 stroke-[3]" /> : <Minus className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span className="truncate font-semibold text-[#3B2618]">{tx.label}</span>
                          <span className="px-1 rounded text-[8.5px] font-bold bg-[#EFE4D2] text-[#6B4A34] shrink-0">
                            {tx.source === 'cash' ? 'Cash' : 'ATM'}
                          </span>
                        </div>
                        <span
                          className={`font-extrabold tabular-nums shrink-0 ${
                            isIn ? 'text-[#2E6E54]' : 'text-[#B4532A]'
                          }`}
                        >
                          {isIn ? '+' : '-'}
                          {formatRupiah(tx.amount)}
                        </span>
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

  if (modal.type === 'study_desk') {
    const isPostGrad = state.phase >= 3 || Boolean(state.graduated);
    const hasLaptop = state.laptopLevel >= 1;
    const lapCfg = gameStore.getActiveLaptopUpgrade();
    const canShowWeekly = !isPostGrad && !state.nonDegreeTrack && Boolean(state.weeklyAssignmentTitle);
    const canShowThesis =
      !isPostGrad &&
      Boolean(state.thesisStage && state.thesisStage !== 'locked' && state.thesisStage !== 'selesai');
    const freelanceEst = gameStore.getFreelanceDeskEstimate(studyHours);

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
                {isPostGrad
                  ? hasLaptop
                    ? `Meja Kerja · ${lapCfg.name}`
                    : 'Meja Kerja Kos (Belum Ada Laptop)'
                  : hasLaptop
                    ? `Meja Belajar · ${lapCfg.name}`
                    : 'Meja Belajar Kos (Belum Ada Laptop)'}
              </h2>
              <p className="text-[11px] text-[#EED9BD]">
                {isPostGrad
                  ? hasLaptop
                    ? `Laptop Lv.${state.laptopLevel} siap dipakai proyek freelance & upskill karier`
                    : 'Beli Laptop Bekas (Rp1.500.000) di HP → Toko → Upgrade untuk kerja freelance!'
                  : hasLaptop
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
              isPostGrad ? (
                <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#C96B36]/35 text-xs text-[#5C3D2B] leading-relaxed">
                  Kamu belum punya laptop di kamar kos. Tabung untuk beli{' '}
                  <strong>Laptop Bekas Lv. 1 (Rp1.500.000)</strong> di menu{' '}
                  <strong>HP → Toko → Upgrade</strong> supaya bisa mengambil{' '}
                  <strong>proyek freelance</strong> dan <strong>upskill portofolio</strong> langsung dari kamar!
                </div>
              ) : (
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
              )
            ) : isPostGrad ? (
              <>
                <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#5C3D2B]">
                    <span>Pilih Durasi Kerja Sampingan</span>
                    <span className="text-[#2F6842] tabular-nums">
                      {studyHours} Jam · +{formatRupiah(freelanceEst.pay)}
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
                            ? 'bg-[#365775] text-white border-[#253C52]'
                            : 'bg-[#F4E9D7] text-[#4A3123] border-[#D4BEA0]'
                        }`}
                      >
                        {h} Jam
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = gameStore.workFreelanceAtDesk(studyHours);
                      if (!res.ok) gameStore.notify(res.message, 'warning');
                      onClose();
                    }}
                    className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#3F7A53] hover:bg-[#336645] text-white text-xs font-bold shadow-sm"
                  >
                    Ambil Proyek Freelance ({studyHours} Jam · +{formatRupiah(freelanceEst.pay)} · Energi -{freelanceEst.energyCost})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = gameStore.upskillAtDesk(studyHours);
                      if (!res.ok) gameStore.notify(res.message, 'warning');
                      onClose();
                    }}
                    className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#365775] hover:bg-[#2A455E] text-white text-xs font-bold shadow-sm"
                  >
                    Upskill / Lembur Portofolio ({studyHours} Jam · KPI +{freelanceEst.kpiGain} · Energi -{Math.max(5, freelanceEst.energyCost - 2)})
                  </button>
                </div>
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
                Khusus Tunai • Cash {formatRupiah(cash)} • Tas {bagUsed}/{bagCap}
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
                            const res = gameStore.buyShopItem(item.id, {
                              paymentMethod: 'cash',
                              locationName: 'Ruko Fotokopi',
                            });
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
      gender: 'cewek' | 'cowok' | 'unisex';
      colorLabel: string;
      colorHex: string;
      styleLabel: string;
    }> = [
      {
        id: 'outfit_tunik_sage',
        name: 'Tunik Sage Adem',
        desc: 'Masuk Lemari Kamar Kos • Potongan longgar adem buat kuliah',
        price: 115000,
        imageUrl: '/assets/items/pasar/outfit_cewek_hijab_tunik_sage.png',
        outfitId: 'tunik_sage',
        gender: 'cewek',
        colorLabel: 'Hijau Sage',
        colorHex: '#8FB59B',
        styleLabel: 'Hijab-Friendly',
      },
      {
        id: 'outfit_sweater_mustard',
        name: 'Sweater Mustard Hangat',
        desc: 'Masuk Lemari Kamar Kos • Rajut hangat nyaman dipakai sore',
        price: 130000,
        imageUrl: '/assets/items/pasar/outfit_cewek_hijab_sweater_mustard.png',
        outfitId: 'sweater_mustard',
        gender: 'cewek',
        colorLabel: 'Kuning Mustard',
        colorHex: '#D89E32',
        styleLabel: 'Hijab-Friendly',
      },
      {
        id: 'outfit_flannel_merah',
        name: 'Flannel Merah Kasual',
        desc: 'Masuk Lemari Kamar Kos • Kemeja flanel kotak hangat kasual',
        price: 140000,
        imageUrl: '/assets/items/pasar/outfit_cowok_flannel_merah.png',
        outfitId: 'flannel_merah',
        gender: 'cowok',
        colorLabel: 'Merah Kotak',
        colorHex: '#C2463A',
        styleLabel: 'Kasual',
      },
      {
        id: 'outfit_kemeja_kuning_navy',
        name: 'Kemeja Kuning & Navy',
        desc: 'Masuk Lemari Kamar Kos • Rapi untuk presentasi & magang',
        price: 145000,
        imageUrl: '/assets/items/pasar/outfit_cewek_kemeja_kuning_navy.png',
        outfitId: 'kemeja_kuning_navy',
        gender: 'cewek',
        colorLabel: 'Kuning & Navy',
        colorHex: '#334E73',
        styleLabel: 'Smart-Casual',
      },
      {
        id: 'outfit_rajut_lavender_kulot',
        name: 'Rajut Lavender & Kulot',
        desc: 'Masuk Lemari Kamar Kos • Paduan rajut pastel & celana kulot',
        price: 175000,
        imageUrl: '/assets/items/pasar/outfit_cewek_rajut_lavender_kulot.png',
        outfitId: 'rajut_lavender_kulot',
        gender: 'cewek',
        colorLabel: 'Lavender Pastel',
        colorHex: '#A78CC8',
        styleLabel: 'Trendi',
      },
      {
        id: 'outfit_gamis_pink',
        name: 'Gamis Dusty Pink',
        desc: 'Masuk Lemari Kamar Kos • Potongan jatuh lembut & anggun',
        price: 210000,
        imageUrl: '/assets/items/pasar/outfit_cewek_hijab_gamis_pink.png',
        outfitId: 'gamis_pink',
        gender: 'cewek',
        colorLabel: 'Dusty Pink',
        colorHex: '#D88FA0',
        styleLabel: 'Anggun • Hijab',
      },
    ];
    const unownedAllBaju = BAJU_CATALOG.filter(
      (b) => !state.ownedOutfits.includes(b.outfitId)
    );
    const matchesBajuGender = (
      g: 'cewek' | 'cowok' | 'unisex',
      filter: 'cewek' | 'cowok' | 'all'
    ) => filter === 'all' || g === 'unisex' || g === filter;

    const unownedBajuItems = unownedAllBaju
      .filter((b) => matchesBajuGender(b.gender, bajuGenderFilter))
      .map((b) => ({
        id: b.id,
        name: b.name,
        desc: b.desc,
        price: b.price,
        imageUrl: b.imageUrl,
        kind: 'outfit' as const,
        outfitId: b.outfitId,
        gender: b.gender,
        colorLabel: b.colorLabel,
        colorHex: b.colorHex,
        styleLabel: b.styleLabel,
      }));
    const bajuTabCounts = {
      cewek: unownedAllBaju.filter((b) => matchesBajuGender(b.gender, 'cewek')).length,
      cowok: unownedAllBaju.filter((b) => matchesBajuGender(b.gender, 'cowok')).length,
      all: unownedAllBaju.length,
    };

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
          gender?: 'cewek' | 'cowok' | 'unisex';
          colorLabel?: string;
          colorHex?: string;
          styleLabel?: string;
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
          <div className="px-4 py-2 bg-[#EFE0C7] border-b border-[#6D4832]/15 flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-[#6D4832] flex items-center gap-1.5">
              <Banknote className="w-3.5 h-3.5 text-[#2E6E54]" />
              Pasar hanya menerima tunai (Cash)
            </span>
            <span className="text-[#2E6E54] tabular-nums">{formatRupiah(cash)}</span>
          </div>
          {!stall.closedMessage && (
            <div className="px-3.5 pt-2.5 pb-1 bg-[#FBF4E7]">
              {renderVendorSpeechBubble(modal.stall)}
            </div>
          )}
          {modal.stall === 'pasar_baju' && !stall.closedMessage && (
            <div className="px-4 py-2 bg-[#F6ECDC] border-b border-[#6D4832]/15 flex items-center gap-1.5">
              {(
                [
                  { id: 'cewek', label: `Cewek (${bajuTabCounts.cewek})` },
                  { id: 'cowok', label: `Cowok (${bajuTabCounts.cowok})` },
                  { id: 'all', label: `Semua (${bajuTabCounts.all})` },
                ] as const
              ).map((tabOpt) => (
                <button
                  key={tabOpt.id}
                  type="button"
                  onClick={() => setBajuGenderFilter(tabOpt.id)}
                  className={`flex-1 min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition-colors ${
                    bajuGenderFilter === tabOpt.id
                      ? 'bg-[#6D4832] border-[#4A3123] text-[#FFF8EC] shadow-xs'
                      : 'bg-[#FFFDF8] border-[#6D4832]/20 text-[#6D4832] hover:bg-[#EFE0C7]'
                  }`}
                >
                  {tabOpt.label}
                </button>
              ))}
            </div>
          )}
          <div className="sak-modal-body sak-modal-grid-2 p-4 space-y-2.5 max-h-[65vh] overflow-y-auto cozy-scroll">
            {stall.closedMessage ? (
              <div className="sak-modal-span-2 py-6 text-center text-sm font-bold text-[#8A5A3A]">
                {stall.closedMessage}
              </div>
            ) : stall.items.length === 0 ? (
              <div className="sak-modal-span-2 py-6 text-center space-y-2">
                <p className="text-sm font-bold text-[#6B8E5C]">
                  {modal.stall === 'pasar_baju' && bajuTabCounts.all > 0
                    ? `Semua koleksi baju ${bajuGenderFilter === 'cowok' ? 'Cowok' : 'Cewek'} di Pasar sudah kamu miliki!`
                    : stall.emptyMessage || 'Stok sedang kosong hari ini.'}
                </p>
                {modal.stall === 'pasar_baju' && bajuTabCounts.all > 0 && bajuGenderFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setBajuGenderFilter('all')}
                    className="px-3.5 py-2 rounded-xl bg-[#6D4832] text-[#FFF8EC] text-xs font-bold"
                  >
                    Lihat Semua Baju ({bajuTabCounts.all})
                  </button>
                )}
              </div>
            ) : (
              stall.items.map((it) => {
                const isOutfitItem = it.kind === 'outfit';
                return (
                  <div
                    key={it.id}
                    className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 flex items-center justify-between gap-2.5"
                  >
                    <div
                      className={`${
                        isOutfitItem ? 'w-16 h-16 rounded-2xl p-1.5' : 'w-12 h-12 rounded-xl p-1'
                      } shrink-0 bg-[#F4EAD6] border border-[#6D4832]/15 flex items-center justify-center overflow-hidden`}
                    >
                      <img
                        src={it.imageUrl}
                        alt={it.name}
                        className="w-full h-full object-contain"
                        draggable={false}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm leading-tight truncate">{it.name}</p>
                      {isOutfitItem && (it.gender || it.colorLabel || it.styleLabel) && (
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          {it.gender && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold uppercase tracking-wide ${
                                it.gender === 'cewek'
                                  ? 'bg-[#FCE8EE] text-[#9A3352]'
                                  : it.gender === 'cowok'
                                    ? 'bg-[#E5F0F8] text-[#265475]'
                                    : 'bg-[#E7F2EA] text-[#2E6E54]'
                              }`}
                            >
                              {it.gender === 'cewek'
                                ? 'Cewek'
                                : it.gender === 'cowok'
                                  ? 'Cowok'
                                  : 'Unisex'}
                            </span>
                          )}
                          {it.colorLabel && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#F4EAD6] text-[#5C3D2B] text-[9.5px] font-bold">
                              {it.colorHex && (
                                <span
                                  className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: it.colorHex }}
                                />
                              )}
                              {it.colorLabel}
                            </span>
                          )}
                          {it.styleLabel && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#EFE7DB] text-[#6D4832] text-[9.5px] font-bold">
                              {it.styleLabel}
                            </span>
                          )}
                        </div>
                      )}
                      <p className="text-[11px] text-[#7A543E] leading-snug mt-0.5">{it.desc}</p>
                    </div>
                    <button
                      disabled={it.owned}
                      onClick={() => {
                        const res = gameStore.buyPasarItem(it);
                        if (res.ok) triggerVendorAfterBuy(modal.stall);
                      }}
                      className={`shrink-0 px-3 py-2 rounded-xl text-xs font-extrabold tabular-nums transition-colors ${
                        it.owned
                          ? 'bg-[#EFE6D5] text-[#8A7565] cursor-not-allowed'
                          : 'bg-[#D97736] hover:bg-[#C26528] text-white shadow-xs active:scale-95'
                      }`}
                    >
                      {it.owned ? 'Dimiliki' : formatRupiah(it.price)}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
