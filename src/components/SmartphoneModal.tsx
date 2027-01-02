import { useEffect, useState } from 'react';
import {
  Armchair,
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Backpack,
  Banknote,
  BedDouble,
  Bike,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChefHat,
  ChevronLeft,
  CloudRain,
  Coffee,
  CreditCard,
  ExternalLink,
  Gift,
  GraduationCap,
  Heart,
  History,
  Laptop,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Minus,
  Package,
  Plus,
  Receipt,
  Shirt,
  ShoppingBag,
  Signal,
  Sparkles,
  Sun,
  Ticket,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  Palette,
  X,
  Zap,
} from 'lucide-react';
import {
  isTrakteerSupportVisible,
  LOCAL_SAVE_NOTE_TEXT,
  openTrakteerSupport,
  SUPPORT_PITCH_TEXT,
} from '../config/support';
import { getPaperDollOutfitDef } from '../game/art/PaperDollSprites';
import {
  CHEF_INTERVIEW_PASS_THRESHOLD,
  computeChefIpkScore,
  type ChefInterviewContext,
} from '../game/data/chefInterview';
import {
  getJobListingsForMajor,
  type JobListingConfig,
} from '../game/data/jobInterview';
import { getHealthPracticumModuleTitle, getMajorDef } from '../game/data/majors';
import {
  CAREER_RANKS,
  calculateSemesterSummaries,
  FAMILY_ARC,
  formatCompactRupiah,
  formatRupiah,
  formatTextForMajor,
  gameStore,
  getAcademicProgress,
  getAffinityLevel,
  getCareerRank,
  getGraduationPredicate,
  getNpcActiveSlot,
  getNpcById,
  BOGA_CAREER_RANKS,
  getBogaCareerRank,
  getSeniCareerRank,
  SENI_CAREER_RANKS,
  getWalletBalances,
  hasFreeWifi,
  hasIncludedElectricity,
  isNaturalRainActive,
  LOCATIONS,
  MEETINGS_PER_SEMESTER,
  NPCS,
  ONLINE_SHOP_SHIPPING_FEE,
  PHONE_TUTORIAL_CONFIG,
  PLAYER_MAJOR,
  PROGRESSION,
  SANAJEK_DESTINATIONS,
  SMARTPHONE_UTILITY_ADMIN_FEE,
  TOTAL_SEMESTERS,
  UTILITY_TOPUP_ITEMS,
} from '../game/state/GameStore';
import type { GameState, KosTier, LocationConfig, LocationId } from '../game/types';
import { soundFX } from '../game/audio/SoundFX';
import { ChibiPreviewCanvas } from './ChibiPreviewCanvas';
import { CityMinimapContent } from './CityMinimapModal';
import { resolveItemImageUrl } from './ItemThumb';
import { CalendarApp } from './CalendarApp';

export type PhoneTab =
  | 'home'
  | 'peta'
  | 'wasap'
  | 'sanajek'
  | 'kampus'
  | 'dompet'
  | 'nawajobs'
  | 'karier'
  | 'toko'
  | 'kalender'
  | 'dukung';

export type PhoneShopFilter = 'outfit' | 'upgrade' | 'furnitur';
export type WasapSubTab = 'chat' | 'kontak';
export type DompetSubTab = 'keuangan' | 'kuota';
export type KampusSubTab = 'siakad' | 'ukt';
export type NawaJobsSubTab = 'lowongan' | 'cv' | 'status';

const WEEKDAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

interface Props {
  open: boolean;
  state: GameState;
  currentLoc?: LocationConfig;
  getPlayerPosition?: () => { x: number; y: number } | null;
  initialTab?: PhoneTab;
  initialShopFilter?: PhoneShopFilter;
  initialWasapSubTab?: WasapSubTab;
  initialDompetSubTab?: DompetSubTab;
  initialKampusSubTab?: KampusSubTab;
  initialChatNpc?: string | null;
  onClose: () => void;
  onBookSanajek?: (destId: LocationId, destName: string) => void;
  onStartRemedial?: (slotIndex: number) => void;
  onOpenChefInterview?: (context: ChefInterviewContext) => void;
  onOpenJobInterview?: (jobId: string) => void;
}

function formatWasapTimeOnly(timestamp?: string): string {
  if (!timestamp) return '';
  const timeMatch = timestamp.match(/\b(\d{1,2}:\d{2})\b/);
  if (timeMatch) return timeMatch[1].padStart(5, '0');
  const tail = timestamp.split('•').pop()?.trim();
  return tail || timestamp;
}

function formatWasapDateLabel(
  msg: { sentDay?: number; timestamp?: string },
  currentTotalDays: number
): string {
  const monthMatch = msg.timestamp?.match(/Bln\s+\d+/i);
  const monthLabel = monthMatch ? monthMatch[0] : '';

  if (typeof msg.sentDay === 'number' && Number.isFinite(msg.sentDay)) {
    const diff = Math.max(0, Math.floor(currentTotalDays - msg.sentDay));
    if (diff === 0) return 'Hari Ini';
    if (diff === 1) return 'Kemarin';
    if (monthLabel) return `${monthLabel} • ${diff} hari lalu`;
    return `${diff} hari lalu`;
  }

  return monthLabel || 'Sebelumnya';
}

function formatWasapListTimestamp(
  msg: { sentDay?: number; timestamp?: string },
  currentTotalDays: number
): string {
  if (typeof msg.sentDay === 'number' && Number.isFinite(msg.sentDay)) {
    const diff = Math.max(0, Math.floor(currentTotalDays - msg.sentDay));
    if (diff === 0) return formatWasapTimeOnly(msg.timestamp);
    if (diff === 1) return 'Kemarin';
    const monthMatch = msg.timestamp?.match(/Bln\s+\d+/i);
    return monthMatch ? monthMatch[0] : `${diff} hr lalu`;
  }
  const monthMatch = msg.timestamp?.match(/Bln\s+\d+/i);
  return monthMatch ? monthMatch[0] : formatWasapTimeOnly(msg.timestamp);
}

export function SmartphoneModal({
  open,
  state,
  currentLoc,
  getPlayerPosition,
  initialTab,
  initialShopFilter,
  initialWasapSubTab,
  initialDompetSubTab,
  initialKampusSubTab,
  initialChatNpc,
  onClose,
  onBookSanajek,
  onStartRemedial,
  onOpenChefInterview,
  onOpenJobInterview,
}: Props) {
  const [tab, setTab] = useState<PhoneTab>(initialTab || 'home');
  const [activeChatNpc, setActiveChatNpc] = useState<string | null>(initialChatNpc || null);
  const [wasapSubTab, setWasapSubTab] = useState<WasapSubTab>(initialWasapSubTab || 'chat');
  const [dompetSubTab, setDompetSubTab] = useState<DompetSubTab>(initialDompetSubTab || 'keuangan');
  const [kampusSubTab, setKampusSubTab] = useState<KampusSubTab>(initialKampusSubTab || 'siakad');
  const [nawaJobsSubTab, setNawaJobsSubTab] = useState<NawaJobsSubTab>('lowongan');
  const [shopFilter, setShopFilter] = useState<PhoneShopFilter>(initialShopFilter || 'outfit');
  const [redeemInput, setRedeemInput] = useState('');
  const [redeemFeedback, setRedeemFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [atmMode, setAtmMode] = useState<'withdraw' | 'deposit'>('withdraw');
  const [atmManualInput, setAtmManualInput] = useState('');
  const [atmFeedback, setAtmFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'cash' | 'bank'>('all');
  const [outfitGenderFilter, setOutfitGenderFilter] = useState<'cewek' | 'cowok' | 'all'>(
    state.appearance.gender
  );

  useEffect(() => {
    if (!open) return;
    setTab(initialTab || 'home');
    setShopFilter(initialShopFilter || 'outfit');
    setWasapSubTab(initialWasapSubTab || 'chat');
    setDompetSubTab(initialDompetSubTab || 'keuangan');
    setKampusSubTab(initialKampusSubTab || 'siakad');
    const activeApp = gameStore.getJobApplication();
    setNawaJobsSubTab(
      activeApp && (activeApp.status === 'interview_ready' || activeApp.status === 'hired_pending')
        ? 'status'
        : 'lowongan'
    );
    setOutfitGenderFilter(state.appearance.gender);
    setRedeemFeedback(null);
    setAtmFeedback(null);
    if (initialChatNpc) {
      gameStore.markChatRead(initialChatNpc);
      setActiveChatNpc(initialChatNpc);
      setWasapSubTab('chat');
    } else {
      setActiveChatNpc(null);
    }
  }, [
    open,
    initialTab,
    initialShopFilter,
    initialWasapSubTab,
    initialDompetSubTab,
    initialKampusSubTab,
    initialChatNpc,
  ]);

  if (!open) return null;

  const { cash, bankBalance, total: totalMoney } = getWalletBalances(state);
  const walletHistory = Array.isArray(state.walletHistory) ? state.walletHistory : [];
  const unreadCount = state.messages.filter((m) => m.unread).length;
  const onFreeWifi = hasFreeWifi(state.location, state.kosTier);
  const elecIncluded = hasIncludedElectricity(state.kosTier);
  const hasInternetAccess = onFreeWifi || state.internetQuota > 0;
  const isRainingNow = isNaturalRainActive(state);
  const phoneClock = `${String(Math.floor(state.hour)).padStart(2, '0')}:${String(
    Math.floor(state.minute)
  ).padStart(2, '0')}`;
  const weekdayLabel = WEEKDAY_NAMES[(Math.max(1, state.dayOfWeek) - 1) % 7] || 'Senin';
  const batteryPct = Math.max(12, Math.min(100, Math.round(state.energy)));
  const metNpcSet = new Set(state.metNpcs || []);
  const knownContacts = NPCS.filter((npc) => metNpcSet.has(npc.id));
  const uktDue = state.uktDueAmount || 0;
  const utilityLow = !hasInternetAccess || (!elecIncluded && state.electricityToken <= 20);
  const pendingOnlineOrders = state.pendingOnlineOrders || [];
  const showTrakteer = isTrakteerSupportVisible();

  const appHeaderStyle =
    tab === 'peta'
      ? { bg: 'bg-[#4A2E1B]', sub: 'text-[#E9D4B5]', title: 'Peta Kota Nawasena' }
      : tab === 'wasap'
        ? {
            bg: 'bg-[#1F6B50]',
            sub: 'text-[#CBEFE1]',
            title:
              wasapSubTab === 'kontak'
                ? `Wasap • Kontak (${knownContacts.length})`
                : 'Wasap',
          }
        : tab === 'sanajek'
          ? { bg: 'bg-[#1F8A4C]', sub: 'text-[#DCF7E6]', title: 'Sanajek — Ojek Online' }
          : tab === 'kampus'
            ? {
                bg: kampusSubTab === 'ukt' ? 'bg-[#A65A1A]' : 'bg-[#284E73]',
                sub: kampusSubTab === 'ukt' ? 'text-[#FDE4C8]' : 'text-[#CFE3F7]',
                title: kampusSubTab === 'ukt' ? 'Kampus • Tagihan UKT' : 'Kampus • SIAKAD',
              }
            : tab === 'dompet'
              ? {
                  bg: dompetSubTab === 'kuota' ? 'bg-[#946414]' : 'bg-[#1E6B5D]',
                  sub: dompetSubTab === 'kuota' ? 'text-[#FBE8BF]' : 'text-[#CCF0E8]',
                  title:
                    dompetSubTab === 'kuota' ? 'Dompet • Kuota & Token' : 'Dompet • Keuangan',
                }
              : tab === 'nawajobs'
                ? { bg: 'bg-[#1E4F7A]', sub: 'text-[#CBE4FA]', title: 'NawaJobs • Karier' }
                : tab === 'karier'
                  ? { bg: 'bg-[#5D3F2E]', sub: 'text-[#EED9BD]', title: 'Profil, Karier & Kos' }
                  : tab === 'toko'
                    ? { bg: 'bg-[#B8592A]', sub: 'text-[#FDE2D1]', title: 'KosMart Online' }
                    : tab === 'kalender'
                      ? { bg: 'bg-[#A14D3B]', sub: 'text-[#FDE2D9]', title: 'Kalender Kota Nawasena' }
                      : tab === 'dukung'
                        ? { bg: 'bg-[#9A3D4F]', sub: 'text-[#FDE0E6]', title: 'Dukung & Redeem' }
                        : { bg: 'bg-transparent', sub: 'text-white/85', title: '' };

  // Group Wasap threads by NPC (non-map family contacts + met NPCs)
  const threadNpcIds = Array.from(new Set(state.messages.map((m) => m.npcId)));
  const ayahIsMemorial = Boolean(state.storyFlags?.[FAMILY_ARC.cg2.flagDone]);
  const isEmergencyThread = (npcId: string) =>
    state.messages.some((m) => m.npcId === npcId && Boolean(m.emergency));
  const emergencyThreadIds = threadNpcIds.filter((id) => isEmergencyThread(id));
  const canOpenActiveChat = Boolean(
    activeChatNpc && (hasInternetAccess || isEmergencyThread(activeChatNpc))
  );
  const currentAllowance = gameStore.getCurrentAllowance(state);
  const hospitalDebt = state.hospitalDebtRemaining || 0;
  const hospitalInst = state.hospitalInstallmentAmount || FAMILY_ARC.cg5.installmentAmount;
  const clinicDebt = state.clinicDebtRemaining || 0;

  // Count owned furniture across all kos rooms + storage box so player sees live counts
  const furnitureOwnedCount = (furnitureType: string): number => {
    let count = 0;
    (['kos_tier1', 'kos_tier2', 'kos_tier3'] as const).forEach((rk) => {
      (state.roomFurniture[rk] || []).forEach((f) => {
        if (f.uid.startsWith('bought_') && f.type === furnitureType) count += 1;
      });
    });
    (state.storedFurniture || []).forEach((f) => {
      if (f.uid.startsWith('bought_') && f.type === furnitureType) count += 1;
    });
    return count;
  };

  const renderQuickUtilityTopupCard = (emergencyMode = false) => (
    <div
      className={`p-3 rounded-2xl border space-y-2 ${
        emergencyMode
          ? 'bg-[#FFF5F0] border-[#D95C4C]/55'
          : 'bg-[#FFFDF8] border-[#4A3123]/15'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-display font-bold text-[#4A3123] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#D9822B]" />
            {emergencyMode ? 'Beli Paket Data Darurat & Token' : 'Isi Kuota & Token PLN'}
          </p>
          <p className="text-[10px] text-[#7A543E]">
            Bayar via M-Banking (ATM {formatRupiah(bankBalance)}) · Admin HP +{formatRupiah(SMARTPHONE_UTILITY_ADMIN_FEE)}
          </p>
        </div>
        <div className="text-right text-[10px] font-bold shrink-0 tabular-nums">
          <div
            className={
              onFreeWifi
                ? 'text-[#2E6E54]'
                : state.internetQuota <= 20
                  ? 'text-[#C24535]'
                  : 'text-[#4A3123]'
            }
          >
            {onFreeWifi ? 'WiFi Gratis' : `Kuota ${state.internetQuota}%`}
          </div>
          <div
            className={
              elecIncluded
                ? 'text-[#2C5B82]'
                : state.electricityToken <= 20
                  ? 'text-[#C24535]'
                  : 'text-[#7A543E]'
            }
          >
            {elecIncluded ? 'Listrik Included' : `Token ${state.electricityToken}%`}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {UTILITY_TOPUP_ITEMS.map((item) => {
          const total = item.price + SMARTPHONE_UTILITY_ADMIN_FEE;
          const disabled = item.kind === 'electricity' && elecIncluded;
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                const res = gameStore.buyUtilityTopup(item.id, true);
                if (!res.ok) gameStore.notify(res.message, 'warning');
              }}
              className={`p-2 rounded-xl border text-left transition-colors ${
                disabled
                  ? 'bg-[#EFE8DD] border-[#4A3123]/10 text-[#9B8572] cursor-not-allowed'
                  : item.kind === 'internet'
                    ? 'bg-[#EDF7F1] hover:bg-[#DCF0E4] border-[#4E7A5B]/35 text-[#255034]'
                    : 'bg-[#FFF7E8] hover:bg-[#FCECD0] border-[#D9822B]/35 text-[#6D3F14]'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-bold leading-tight">
                {item.kind === 'internet' ? (
                  <Wifi className="w-3 h-3 shrink-0" />
                ) : (
                  <Zap className="w-3 h-3 shrink-0" />
                )}
                <span className="truncate">{item.name}</span>
              </div>
              <div className="text-[9.5px] opacity-85 mt-0.5">{item.description}</div>
              <div className="text-[10.5px] font-extrabold tabular-nums mt-1">
                {disabled ? 'Included (Cave)' : formatRupiah(total)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const openDompetKuota = () => {
    soundFX.tap();
    setActiveChatNpc(null);
    setDompetSubTab('kuota');
    setTab('dompet');
  };

  const openKampusUkt = () => {
    soundFX.tap();
    setActiveChatNpc(null);
    setKampusSubTab('ukt');
    setTab('kampus');
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-[#1A130F]/80 backdrop-blur-[4px] flex items-center justify-center p-2.5 sm:p-4"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          soundFX.tap();
          onClose();
        }
      }}
    >
      {/* Realistic Smartphone Hardware Frame */}
      <div className="sak-phone-frame relative w-full max-w-[382px] h-[93%] max-h-[710px] rounded-[44px] bg-gradient-to-b from-[#4B4643] via-[#2B2725] to-[#1B1817] p-[3px] shadow-[0_24px_60px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.12)_inset] flex">
        {/* Left hardware buttons */}
        <div
          className="sak-phone-hw-btn pointer-events-none absolute -left-[4px] top-[96px] w-[3px] h-[22px] rounded-l-sm bg-gradient-to-b from-[#66605C] to-[#3A3532]"
          aria-hidden="true"
        />
        <div
          className="sak-phone-hw-btn pointer-events-none absolute -left-[4px] top-[134px] w-[3px] h-[44px] rounded-l-sm bg-gradient-to-b from-[#66605C] to-[#3A3532]"
          aria-hidden="true"
        />
        <div
          className="sak-phone-hw-btn pointer-events-none absolute -left-[4px] top-[188px] w-[3px] h-[44px] rounded-l-sm bg-gradient-to-b from-[#66605C] to-[#3A3532]"
          aria-hidden="true"
        />

        {/* Right hardware button: Power / Lock */}
        <button
          type="button"
          onClick={() => {
            soundFX.tap();
            onClose();
          }}
          aria-label="Kunci layar HP"
          title="Tutup HP"
          className="sak-phone-hw-btn absolute -right-[5px] top-[148px] w-[4px] h-[64px] rounded-r-sm bg-gradient-to-b from-[#6E6762] to-[#3A3532] hover:brightness-125 transition-all"
        />

        {/* Inner Black Glass Bezel */}
        <div className="sak-phone-bezel flex-1 rounded-[41px] bg-[#0D0C0C] p-[8px] flex flex-col overflow-hidden">
          {/* Active Phone Display Screen */}
          <div className="sak-phone-screen relative flex-1 rounded-[33px] bg-[#FBF4E7] text-[#4A3123] flex flex-col overflow-hidden shadow-inner">
            {/* Family Wallpaper Background (visible on Home Screen) */}
            {tab === 'home' && (
              <>
                <img
                  src="/assets/ui/phone_wallpaper_family.webp"
                  alt="Wallpaper Keluarga"
                  className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-[50%_26%]"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1A120D]/55 via-transparent via-40% to-[#1A120D]/80"
                  aria-hidden="true"
                />
              </>
            )}

            {/* Realistic Top Phone Status Bar + Dynamic Island */}
            <div
              className={`sak-phone-statusbar relative z-10 px-5 pt-2.5 pb-1.5 ${appHeaderStyle.bg} text-white flex items-center justify-between text-[10.5px] font-bold select-none shrink-0`}
            >
              <span className="tabular-nums tracking-tight w-[64px] drop-shadow-xs">
                {phoneClock}
              </span>

              <div
                className="w-[88px] h-[20px] rounded-full bg-[#09090A] border border-white/10 shadow-inner flex items-center justify-end pr-2 gap-1.5"
                aria-hidden="true"
              >
                <span className="w-6 h-[3px] rounded-full bg-[#242428]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#152033] border border-[#2D4466] flex items-center justify-center">
                  <span className="w-1 h-1 rounded-full bg-[#4E7AB8]/80" />
                </span>
              </div>

              <div className="flex items-center justify-end gap-1.5 w-[72px] tabular-nums drop-shadow-xs">
                {onFreeWifi ? (
                  <Wifi className="w-3.5 h-3.5 text-[#A7F3D0]" />
                ) : state.internetQuota === 0 ? (
                  <WifiOff className="w-3.5 h-3.5 text-[#FCA5A5]" />
                ) : (
                  <span className="flex items-center gap-0.5 text-[9.5px]">
                    <Signal className="w-3 h-3" />
                    <span>4G</span>
                  </span>
                )}
                <div className="flex items-center" title={`Baterai ${batteryPct}%`}>
                  <div className="w-[20px] h-[10px] rounded-[3px] border border-white/80 p-[1.5px] flex items-center">
                    <div
                      className={`h-full rounded-[1.5px] ${
                        batteryPct <= 20
                          ? 'bg-[#F87171]'
                          : batteryPct <= 45
                            ? 'bg-[#FBBF24]'
                            : 'bg-[#86EFAC]'
                      }`}
                      style={{ width: `${batteryPct}%` }}
                    />
                  </div>
                  <div className="w-[2px] h-[4.5px] rounded-r-xs bg-white/75 ml-[1px]" />
                </div>
              </div>
            </div>

            {/* Active App Navigation Header */}
            {tab !== 'home' && (
              <div
                className={`sak-phone-appbar relative z-10 px-3 pt-1 pb-2.5 ${appHeaderStyle.bg} text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0 shadow-sm`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setActiveChatNpc(null);
                      setTab('home');
                    }}
                    className="w-7 h-7 rounded-full bg-black/15 hover:bg-black/25 flex items-center justify-center shrink-0 transition-colors"
                    aria-label="Kembali ke beranda HP"
                    title="Beranda HP"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-[14.5px] leading-tight truncate">
                      {appHeaderStyle.title}
                    </h2>
                    <p
                      className={`text-[10px] ${appHeaderStyle.sub} tabular-nums flex items-center gap-1.5 truncate`}
                    >
                      <span>
                        Cash {formatCompactRupiah(cash)} &middot; ATM {formatCompactRupiah(bankBalance)}
                      </span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{onFreeWifi ? 'WiFi' : `Kuota ${state.internetQuota}%`}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    onClose();
                  }}
                  className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center shrink-0 transition-colors"
                  aria-label="Tutup HP"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Content Area */}
            <div
              className={`relative z-10 flex-1 min-h-0 ${
                tab === 'home'
                  ? 'overflow-y-auto cozy-scroll p-3 flex flex-col justify-between'
                  : tab === 'kalender'
                    ? 'overflow-hidden p-2.5 flex flex-col'
                    : 'overflow-y-auto cozy-scroll p-3'
              }`}
            >
              {/* HOME SCREEN: Wallpaper + Clock Widget + 4×1 App Grid */}
              {tab === 'home' && (
                <>
                  {/* Top Clock & Quick Info Widget */}
                  <div className="flex items-start justify-between gap-2 pt-0.5">
                    <div className="px-3 py-1.5 rounded-2xl bg-[#1A120D]/35 backdrop-blur-[6px] border border-white/15 text-white shadow-sm">
                      <div className="font-display font-extrabold text-[22px] leading-none tabular-nums tracking-tight drop-shadow-xs">
                        {phoneClock}
                      </div>
                      <div className="text-[10px] font-semibold text-white/90 mt-0.5 flex items-center gap-1.5">
                        <span>
                          {weekdayLabel}, Hari {state.totalDaysPlayed}
                        </span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="inline-flex items-center gap-0.5">
                          {isRainingNow ? (
                            <CloudRain className="w-3 h-3 text-[#93C5FD]" />
                          ) : (
                            <Sun className="w-3 h-3 text-[#FDE047]" />
                          )}
                          {isRainingNow ? 'Hujan' : 'Cerah'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onClose();
                      }}
                      className="w-8 h-8 rounded-full bg-[#1A120D]/40 hover:bg-[#1A120D]/60 backdrop-blur-[6px] border border-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
                      aria-label="Tutup HP"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Middle breathing space so the family wallpaper stays clearly visible */}
                  <div className="sak-phone-home-spacer flex-1 min-h-[120px]" aria-hidden="true" />

                  {/* Main Screen App Grid */}
                  <div className="pt-3 pb-1 sak-phone-home-grid-wrap">
                    <div className="sak-phone-home-grid grid grid-cols-4 gap-y-2.5 gap-x-2">
                      {(() => {
                        const majorListingIds = new Set(
                          getJobListingsForMajor(state.majorId).map((l) => l.jobId)
                        );
                        const appsMap = gameStore.getJobApplicationsMap();
                        const appsList = Object.entries(appsMap)
                          .filter(([id]) => majorListingIds.has(id))
                          .map(([, app]) => app);
                        const nawaJobsBadge = appsList.some((a) => a.status === 'interview_ready')
                          ? '!'
                          : appsList.some((a) => a.status === 'hired_pending')
                            ? '✓'
                            : null;
                        return (
                          [
                            {
                              id: 'dompet',
                              label: 'Dompet',
                              icon: Wallet,
                              iconBg: 'from-[#2BA187] to-[#176856]',
                              badge:
                                hospitalDebt > 0 || clinicDebt > 0 || utilityLow ? '!' : null,
                            },
                            {
                              id: 'kampus',
                              label: 'Kampus',
                              icon: GraduationCap,
                              iconBg: 'from-[#3B73A8] to-[#214568]',
                              badge:
                                (state.academicWarnings || 0) > 0
                                  ? '!'
                                  : uktDue > 0
                                    ? '1'
                                    : null,
                            },
                            {
                              id: 'nawajobs',
                              label: 'NawaJobs',
                              icon: Briefcase,
                              iconBg: 'from-[#27689E] to-[#143B5E]',
                              badge: nawaJobsBadge,
                            },
                            {
                              id: 'karier',
                              label: 'Profil',
                              icon: Award,
                              iconBg: 'from-[#8F6143] to-[#563826]',
                              badge: null,
                            },
                            {
                              id: 'kalender',
                              label: 'Kalender',
                              icon: Calendar,
                              iconBg: 'from-[#C95C46] to-[#8C3625]',
                              badge: gameStore.hasCalendarBadgeToday(state) ? '!' : null,
                            },
                            {
                              id: 'dukung',
                              label: 'Dukung',
                              icon: Gift,
                              iconBg: 'from-[#D96077] to-[#9A354A]',
                              badge: null,
                            },
                          ] as const
                        );
                      })().map((app) => {
                        const Icon = app.icon;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              setActiveChatNpc(null);
                              if (app.id === 'dompet') {
                                setDompetSubTab(
                                  utilityLow && hospitalDebt === 0 && clinicDebt === 0
                                    ? 'kuota'
                                    : 'keuangan'
                                );
                              } else if (app.id === 'kampus') {
                                setKampusSubTab('siakad');
                              }
                              setTab(app.id);
                            }}
                            className="group flex flex-col items-center gap-1 focus:outline-none active:scale-95 transition-transform"
                          >
                            <span
                              className={`relative w-[52px] h-[52px] rounded-[16px] bg-gradient-to-b ${app.iconBg} text-white flex items-center justify-center shadow-[0_6px_14px_rgba(0,0,0,0.38)] ring-1 ring-white/25 group-hover:brightness-110 transition-all`}
                            >
                              <Icon className="w-6 h-6 drop-shadow-xs" />
                              {app.badge && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E0463A] text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#FFF8EC] shadow-xs">
                                  {app.badge}
                                </span>
                              )}
                            </span>
                            <span className="text-[10.5px] font-bold text-white leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                              {app.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* APP 1 (DOCK): WASAP (2 TAB: CHAT & KONTAK) */}
              {tab === 'wasap' && (
                <div className="space-y-2.5">
                  {!(wasapSubTab === 'chat' && canOpenActiveChat && activeChatNpc) && (
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE0C7]">
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          setWasapSubTab('chat');
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          wasapSubTab === 'chat'
                            ? 'bg-[#1F6B50] text-white shadow-xs'
                            : 'text-[#5C3D2B] hover:bg-white/40'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat</span>
                        {unreadCount > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-extrabold ${
                              wasapSubTab === 'chat'
                                ? 'bg-white text-[#1F6B50]'
                                : 'bg-[#E0463A] text-white'
                            }`}
                          >
                            {unreadCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          setActiveChatNpc(null);
                          setWasapSubTab('kontak');
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          wasapSubTab === 'kontak'
                            ? 'bg-[#1F6B50] text-white shadow-xs'
                            : 'text-[#5C3D2B] hover:bg-white/40'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Kontak ({knownContacts.length})</span>
                      </button>
                    </div>
                  )}

                  {wasapSubTab === 'chat' ? (
                    canOpenActiveChat && activeChatNpc ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveChatNpc(null)}
                            className="text-xs font-bold text-[#C96B36] hover:underline"
                          >
                            &larr; Kembali ke Daftar Chat
                          </button>
                          {activeChatNpc === 'ayah' && ayahIsMemorial && (
                            <span className="px-2 py-0.5 rounded-full bg-[#E8DFD5] border border-[#B8A695] text-[#6B5A4C] text-[10px] font-bold">
                              {FAMILY_ARC.contacts.ayah.memorialLabel}
                            </span>
                          )}
                        </div>

                        {activeChatNpc === 'ayah' && ayahIsMemorial && (
                          <div className="px-3 py-2 rounded-xl bg-[#F2EBE2] border border-[#CBBBA8] text-[11px] text-[#6B5443] leading-relaxed">
                            Pesan-pesan terakhir dari Ayah tersimpan di sini sebagai kenangan.
                          </div>
                        )}

                        <div className="space-y-2.5">
                          {(() => {
                            const curDays = Math.max(1, state.totalDaysPlayed || 1);
                            const chatMsgs = state.messages
                              .filter((m) => m.npcId === activeChatNpc)
                              .slice()
                              .reverse();
                            let prevDateLabel = '';
                            return chatMsgs.map((msg) => {
                              const dateLabel = formatWasapDateLabel(msg, curDays);
                              const showDatePill = dateLabel !== prevDateLabel;
                              prevDateLabel = dateLabel;
                              return (
                                <div key={msg.id} className="space-y-2">
                                  {showDatePill && (
                                    <div className="flex justify-center pt-1 pb-0.5">
                                      <span className="px-2.5 py-0.5 rounded-full bg-[#EDE2CF] border border-[#4A3123]/12 text-[10px] font-bold text-[#6E523E] shadow-xs">
                                        {dateLabel}
                                      </span>
                                    </div>
                                  )}
                                  <div
                                    className={`flex flex-col ${
                                      msg.sender === 'player' ? 'items-end' : 'items-start'
                                    }`}
                                  >
                                    <div
                                      className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                                        msg.sender === 'player'
                                          ? 'bg-[#DCF2D8] text-[#2A422B] rounded-br-sm'
                                          : 'bg-[#FFFDF8] border border-[#4A3123]/15 text-[#4A3123] rounded-bl-sm'
                                      }`}
                                    >
                                      {formatTextForMajor(msg.text, state.majorId)}
                                      <div className="text-[10px] text-[#8B6F5B] mt-1 text-right tabular-nums">
                                        {formatWasapTimeOnly(msg.timestamp)}
                                      </div>
                                    </div>

                                    {msg.quickReplies && msg.quickReplies.length > 0 && (
                                      <div className="mt-2 flex flex-col gap-1.5 w-full">
                                        {msg.quickReplies.map((qr, idx) => (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => gameStore.replyToWasap(msg.id, idx)}
                                            className="px-3 py-2 rounded-xl bg-[#4E8254] hover:bg-[#3F6B44] text-white text-xs font-semibold text-left"
                                          >
                                            Balas: &ldquo;{formatTextForMajor(qr.label, state.majorId)}
                                            &rdquo;
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {!hasInternetAccess && (
                          <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#D95C4C]/40 text-center space-y-2">
                            <div className="w-9 h-9 mx-auto rounded-full bg-[#FCE2DD] text-[#B84A39] flex items-center justify-center">
                              <WifiOff className="w-4 h-4" />
                            </div>
                            <h3 className="font-display font-bold text-xs text-[#4A3123]">
                              Chat Reguler Terkunci (Kuota 0%)
                            </h3>
                            <p className="text-[11px] text-[#7A543E] leading-relaxed">
                              Kuota habis! Beli paket data dulu lewat Dompet atau numpang WiFi di
                              Kafe Kopi Senja.
                              {emergencyThreadIds.length > 0
                                ? ' Pesan darurat keluarga tetap bisa dibuka di bawah.'
                                : ''}
                            </p>
                            <button
                              type="button"
                              onClick={openDompetKuota}
                              className="mt-0.5 px-3.5 py-1.5 rounded-xl bg-[#2E6E54] hover:bg-[#235843] text-white text-[11px] font-bold inline-flex items-center gap-1.5"
                            >
                              <Wifi className="w-3.5 h-3.5" />
                              Beli Kuota di Dompet
                            </button>
                          </div>
                        )}

                        <div className="space-y-2">
                          {(hasInternetAccess ? threadNpcIds : emergencyThreadIds).map((npcId) => {
                            const npc = getNpcById(npcId);
                            const isAyah = npcId === 'ayah';
                            const isIbu = npcId === 'ibu';
                            const isDira = npcId === 'dira';
                            const isBima = npcId === 'bima';
                            const isFamily = isAyah || isIbu || isDira || isBima;
                            const latest = state.messages.find((m) => m.npcId === npcId);
                            const hasUnread = state.messages.some(
                              (m) => m.npcId === npcId && m.unread
                            );
                            if ((!npc && !isFamily) || !latest) return null;
                            const displayName = isAyah
                              ? PHONE_TUTORIAL_CONFIG.ayahSenderName
                              : isIbu
                                ? FAMILY_ARC.contacts.ibu.name
                                : isDira
                                  ? FAMILY_ARC.contacts.dira.name
                                  : isBima
                                    ? FAMILY_ARC.contacts.bima.name
                                    : npc!.name;
                            const familyInitial = isAyah
                              ? FAMILY_ARC.contacts.ayah.initials
                              : isIbu
                                ? FAMILY_ARC.contacts.ibu.initials
                                : isDira
                                  ? FAMILY_ARC.contacts.dira.initials
                                  : FAMILY_ARC.contacts.bima.initials;
                            const familyRole = isIbu
                              ? FAMILY_ARC.contacts.ibu.role
                              : isDira
                                ? FAMILY_ARC.contacts.dira.role
                                : FAMILY_ARC.contacts.bima.role;
                            const avatarBg = isAyah
                              ? ayahIsMemorial
                                ? 'bg-[#E2D9CE] text-[#635448]'
                                : 'bg-[#EFE0C7] text-[#5D3F2E]'
                              : isIbu
                                ? 'bg-[#F6DFD7] text-[#8E3F2E]'
                                : isDira
                                  ? 'bg-[#FCE3EC] text-[#A23B61]'
                                  : isBima
                                    ? 'bg-[#DCEBF7] text-[#2F5B84]'
                                    : 'bg-[#EFE0C7]';
                            return (
                              <button
                                key={npcId}
                                type="button"
                                onClick={() => {
                                  soundFX.tap();
                                  gameStore.markChatRead(npcId);
                                  setActiveChatNpc(npcId);
                                }}
                                className="w-full p-2.5 rounded-xl bg-[#FFFDF8] hover:bg-[#F5E9D3] border border-[#4A3123]/12 flex items-center gap-3 text-left transition-colors"
                              >
                                <div
                                  className={`w-11 h-11 rounded-full flex items-center justify-center overflow-hidden shrink-0 ${avatarBg}`}
                                >
                                  {isFamily ? (
                                    <span className="font-display font-bold text-base">
                                      {familyInitial}
                                    </span>
                                  ) : (
                                    <ChibiPreviewCanvas
                                      appearance={npc!.appearance}
                                      walksheetId={npc!.id}
                                      fallbackInitials={npc!.name.slice(0, 1)}
                                      dir="down_right"
                                      cardinalDir="down"
                                      width={48}
                                      height={60}
                                    />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-xs truncate flex items-center gap-1.5">
                                      <span>{displayName}</span>
                                      {isAyah && ayahIsMemorial ? (
                                        <span className="px-1.5 py-0.2 rounded-full bg-[#EAE2D8] text-[#6B5A4C] text-[9px] font-bold">
                                          {FAMILY_ARC.contacts.ayah.memorialLabel}
                                        </span>
                                      ) : isFamily ? (
                                        <span className="text-[9.5px] font-semibold text-[#7A543E]">
                                          ({familyRole})
                                        </span>
                                      ) : state.partnerNpcId === npcId ? (
                                        <span className="px-1.5 py-0.2 rounded-full bg-[#FCE3EA] text-[#B83B5E] text-[9px] font-bold">
                                          ♥ Pasangan
                                        </span>
                                      ) : null}
                                    </span>
                                    <span className="text-[10px] text-[#8B6F5B] shrink-0 tabular-nums">
                                      {formatWasapListTimestamp(
                                        latest,
                                        Math.max(1, state.totalDaysPlayed || 1)
                                      )}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#7A543E] truncate mt-0.5">
                                    {formatTextForMajor(latest.text, state.majorId)}
                                  </p>
                                </div>
                                {hasUnread && (
                                  <span className="w-5 h-5 rounded-full bg-[#4E8254] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                    !
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )
                  ) : (
                    /* WASAP SUB-TAB 2: KONTAK */
                    <div className="space-y-2.5">
                      {knownContacts.length === 0 ? (
                        <div className="p-5 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/12 text-center space-y-1.5">
                          <div className="w-10 h-10 mx-auto rounded-full bg-[#E9DFCE] text-[#6B4A35] flex items-center justify-center">
                            <Users className="w-5 h-5" />
                          </div>
                          <p className="font-display font-bold text-xs text-[#4A3123]">
                            Belum Ada Kontak Tersimpan
                          </p>
                          <p className="text-[11px] text-[#7A543E] leading-relaxed">
                            Sapa dan kenalan dengan warga kos, teman kampus, atau pemilik warung
                            agar kontak mereka muncul di sini.
                          </p>
                        </div>
                      ) : (
                        knownContacts.map((npc) => {
                          const score = state.affinity[npc.id] || 0;
                          const level = getAffinityLevel(score);
                          const buddyId = state.appearance.gender === 'cewek' ? 'lia' : 'rendi';
                          const isDay1BuddyAtCampus =
                            state.phase < 3 &&
                            !state.graduated &&
                            Boolean(state.storyFlags?.intro_buddy_campus_done) &&
                            state.totalDaysPlayed === 1 &&
                            state.hour >= 7 &&
                            state.hour <= 15 &&
                            npc.id === buddyId;
                          const slot = getNpcActiveSlot(
                            npc,
                            state.hour,
                            state.dayOfWeek,
                            state.phase,
                            state.graduated
                          );
                          const locName = isDay1BuddyAtCampus
                            ? LOCATIONS.kampus?.name || 'Kampus Universitas'
                            : slot
                              ? LOCATIONS[slot.location]?.name
                              : 'Istirahat di kamar';
                          const discoveredIds = state.discoveredFavoriteGifts?.[npc.id] || [];
                          const favSlots = npc.favoriteGifts || [];
                          const discoveredCount = favSlots.filter((gid) =>
                            discoveredIds.includes(gid)
                          ).length;
                          return (
                            <div
                              key={npc.id}
                              className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12 space-y-2"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl bg-[#F3E5CE] flex items-center justify-center overflow-hidden shrink-0">
                                  <ChibiPreviewCanvas
                                    appearance={npc.appearance}
                                    walksheetId={npc.id}
                                    dir="down_right"
                                    cardinalDir="down"
                                    width={52}
                                    height={64}
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-xs truncate flex items-center gap-1.5">
                                      <span className="truncate">{npc.name}</span>
                                      {state.partnerNpcId === npc.id && (
                                        <span className="px-1.5 py-0.5 rounded-full bg-[#FCE3EA] text-[#B83B5E] text-[9px] font-extrabold shrink-0">
                                          Pasangan
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#C95C4B] flex items-center gap-1 shrink-0 tabular-nums">
                                      <Heart className="w-3 h-3 fill-[#C95C4B]" />
                                      {level} ({score})
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#7A543E] truncate">
                                    {formatTextForMajor(npc.role, state.majorId)}
                                  </p>
                                  <p className="text-[10px] text-[#4E7A5B] font-semibold mt-0.5 flex items-center gap-1 truncate">
                                    <MapPin className="w-3 h-3 shrink-0" />
                                    Sekarang: {locName}
                                  </p>
                                </div>
                              </div>
                              {favSlots.length > 0 && (
                                <div className="pt-1.5 border-t border-[#4A3123]/10 space-y-1">
                                  <div className="flex items-center justify-between text-[9.5px] font-bold text-[#7A543E]">
                                    <span className="flex items-center gap-1">
                                      <Gift className="w-3 h-3 text-[#C95C4B]" />
                                      Hadiah Kesukaan
                                    </span>
                                    <span className="tabular-nums text-[#8B6347]">
                                      {discoveredCount}/{favSlots.length} ditemukan
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {favSlots.map((giftId, idx) => {
                                      const revealed = discoveredIds.includes(giftId);
                                      const giftObj = revealed
                                        ? PROGRESSION.shopItems.find((s) => s.id === giftId)
                                        : null;
                                      const imgSrc = revealed
                                        ? resolveItemImageUrl(giftId, giftObj?.imageUrl)
                                        : null;
                                      if (!revealed) {
                                        return (
                                          <span
                                            key={`${npc.id}_fav_hidden_${idx}`}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F1E6D6] border border-dashed border-[#CBB499] text-[10px] font-bold text-[#9A7E65]"
                                            title="Berikan hadiah yang disukai untuk membuka catatan ini"
                                          >
                                            ???
                                          </span>
                                        );
                                      }
                                      return (
                                        <span
                                          key={`${npc.id}_fav_${giftId}`}
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#FFF3F5] border border-[#E29BA9]/50 text-[10px] font-bold text-[#7A283A]"
                                        >
                                          {imgSrc && (
                                            <img
                                              src={imgSrc}
                                              alt={giftObj?.name || giftId}
                                              className="w-4 h-4 object-contain shrink-0"
                                            />
                                          )}
                                          <span>{giftObj?.name || giftId}</span>
                                        </span>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* APP 2 (DOCK): PETA KOTA NAWASENA */}
              {tab === 'peta' && (
                <div className="space-y-2">
                  {currentLoc && getPlayerPosition ? (
                    <CityMinimapContent
                      currentLoc={currentLoc}
                      getPlayerPosition={getPlayerPosition}
                    />
                  ) : (
                    <div className="p-4 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 text-center text-xs text-[#7A543E]">
                      Peta belum tersedia di lokasi ini.
                    </div>
                  )}
                </div>
              )}

              {/* APP 3 (DOCK): SANAJEK */}
              {tab === 'sanajek' &&
                (() => {
                  const isRaining = isNaturalRainActive(state);
                  const rainSurcharge = isRaining ? 2000 : 0;
                  return (
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#1F8A4C] to-[#156436] text-white shadow-sm space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                              <Bike className="w-4 h-4 text-white" />
                            </span>
                            <div>
                              <p className="font-display font-bold text-sm leading-tight">
                                Sanajek
                              </p>
                              <p className="text-[10px] text-[#DCF7E6]">
                                Ojek Online Nawasena • Cepat &amp; Hemat
                              </p>
                            </div>
                          </div>
                          {isRaining && (
                            <span className="px-2 py-0.5 rounded-full bg-[#2E5E7E] text-[9.5px] font-extrabold inline-flex items-center gap-1 shrink-0">
                              <CloudRain className="w-3 h-3" />
                              Tarif Hujan
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-[#E6F9EE] pt-1">
                          Cash (Tunai):{' '}
                          <strong className="tabular-nums">{formatRupiah(cash)}</strong> ·
                          Transport lokal bayar tunai · <strong>+5 mnt</strong>
                          {isRaining ? ' (+Rp2.000 hujan)' : ''}
                        </p>
                      </div>

                      {cash < 5000 && bankBalance >= 5000 && (
                        <div className="p-2.5 rounded-xl bg-[#FFF6EB] border border-[#C96B36]/35 flex items-center justify-between gap-2 text-[10.5px] text-[#7A3F1D]">
                          <span>Cash kamu tipis, tapi saldo ATM cukup ({formatRupiah(bankBalance)}).</span>
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              setDompetSubTab('keuangan');
                              setTab('dompet');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#1E6B5D] text-white font-bold shrink-0 whitespace-nowrap"
                          >
                            Tarik Tunai
                          </button>
                        </div>
                      )}

                      <div className="space-y-2">
                        {SANAJEK_DESTINATIONS.map((dest) => {
                          const isHere = state.location === dest.id;
                          const fare = dest.baseFare + rainSurcharge;
                          const canAfford = cash >= fare;
                          const disabled = isHere || !canAfford;
                          return (
                            <div
                              key={dest.id}
                              className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                                isHere
                                  ? 'bg-[#EAF5EE] border-[#1F8A4C]/35'
                                  : 'bg-[#FFFDF8] border-[#4A3123]/12'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-display font-bold text-xs text-[#3B2618] flex items-center gap-1 truncate">
                                  <MapPin className="w-3.5 h-3.5 text-[#1F8A4C] shrink-0" />
                                  <span className="truncate">{dest.name}</span>
                                </p>
                                <p className="text-[10.5px] text-[#7A543E] truncate mt-0.5">
                                  {dest.subtitle}
                                </p>
                                <p className="text-[10px] font-bold text-[#1F6E43] mt-0.5 tabular-nums">
                                  {isHere
                                    ? 'Kamu sedang berada di area ini'
                                    : `+5 mnt · Tunai ${formatRupiah(fare)}${
                                        isRaining ? ' (Hujan)' : ''
                                      }`}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                  if (disabled) return;
                                  if (onBookSanajek) {
                                    onBookSanajek(dest.id, dest.name);
                                  } else {
                                    const res = gameStore.bookSanajekRide(dest.id);
                                    if (res.ok) onClose();
                                    else gameStore.notify(res.message, 'warning');
                                  }
                                }}
                                className={`px-3 py-2 rounded-xl text-[11px] font-bold shrink-0 whitespace-nowrap transition-transform ${
                                  isHere
                                    ? 'bg-[#CDE8D6] text-[#1F6E43] cursor-not-allowed'
                                    : !canAfford
                                      ? 'bg-[#E5D7BF] text-[#8E6A52] cursor-not-allowed'
                                      : 'bg-[#1F8A4C] hover:bg-[#19743F] active:scale-95 text-white shadow-xs'
                                }`}
                              >
                                {isHere
                                  ? 'Lokasi Saat Ini'
                                  : !canAfford
                                    ? 'Cash Kurang'
                                    : 'Pesan Sanajek'}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {!state.storyFlags?.ojol_unlocked ? (
                        <div className="p-3 rounded-2xl bg-[#F6EEDC] border border-[#C9B393]/60 text-[11px] text-[#6B4A34] leading-relaxed italic">
                          &ldquo;Lowongan mitra driver di aplikasi lagi penuh... dengar-dengar anak kos sini biasanya bisa mulai narik kalau udah kenal dekat sama driver lama di sekitar pangkalan gang.&rdquo;
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-2xl bg-[#EAF5EE] border border-[#1F8A4C]/30 text-[11px] text-[#1F6E43] font-semibold flex items-center justify-between gap-2">
                          <span>🛵 Mitra Pinjaman Kang Epat</span>
                          <span className="tabular-nums font-bold">
                            Sisa {Math.max(0, 3 - (state.ojolTripsToday || 0))}/3 hari ini
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}

              {/* APP 4 (HOME): DOMPET (2 TAB: KEUANGAN & KUOTA/TOKEN) */}
              {tab === 'dompet' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE0C7]">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setDompetSubTab('keuangan');
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        dompetSubTab === 'keuangan'
                          ? 'bg-[#1E6B5D] text-white shadow-xs'
                          : 'text-[#5C3D2B] hover:bg-white/40'
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      <span>Keuangan</span>
                      {(clinicDebt > 0 || hospitalDebt > 0) && (
                        <span className="w-2 h-2 rounded-full bg-[#E0463A]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setDompetSubTab('kuota');
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        dompetSubTab === 'kuota'
                          ? 'bg-[#946414] text-white shadow-xs'
                          : 'text-[#5C3D2B] hover:bg-white/40'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Kuota &amp; Token</span>
                      {utilityLow && <span className="w-2 h-2 rounded-full bg-[#E0463A]" />}
                    </button>
                  </div>

                  {dompetSubTab === 'keuangan' ? (
                    <div className="space-y-3">
                      {/* Dual-Wallet Overview: Cash + ATM/Bank */}
                      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#1E6B5D] to-[#134B41] text-white shadow-sm space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10.5px] font-bold text-[#CCF0E8]">
                            Total Saldo (Cash + ATM)
                          </span>
                          <span className="text-[11px] font-extrabold tabular-nums text-[#E8FCF7]">
                            {formatRupiah(totalMoney)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2.5 rounded-xl bg-white/12 border border-white/15 space-y-0.5">
                            <div className="flex items-center gap-1 text-[10px] font-bold text-[#FFE8C8]">
                              <Banknote className="w-3.5 h-3.5 shrink-0" />
                              <span>Uang Tunai (Cash)</span>
                            </div>
                            <div className="font-display font-extrabold text-[15px] tabular-nums leading-tight">
                              {formatRupiah(cash)}
                            </div>
                            <div className="text-[9px] text-[#D8F5EE]/85 leading-tight">
                              Pasar, Warung, Warkop, Ojol
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white/12 border border-white/15 space-y-0.5">
                            <div className="flex items-center gap-1 text-[10px] font-bold text-[#A7F3D0]">
                              <CreditCard className="w-3.5 h-3.5 shrink-0" />
                              <span>Saldo ATM / Bank</span>
                            </div>
                            <div className="font-display font-extrabold text-[15px] tabular-nums leading-tight">
                              {formatRupiah(bankBalance)}
                            </div>
                            <div className="text-[9px] text-[#D8F5EE]/85 leading-tight">
                              Gaji, UKT, Sewa, NawaPay
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[10.5px] text-[#D8F5EE]">
                          <span>Kiriman Keluarga / Siklus (ke ATM)</span>
                          <span className="font-bold tabular-nums">
                            {currentAllowance > 0
                              ? `${formatRupiah(currentAllowance)}${
                                  (state.familyAllowanceOverrideCycles || 0) > 0
                                    ? ` (${state.familyAllowanceOverrideCycles}× lagi)`
                                    : ''
                                }`
                              : 'Rp0 (Mandiri)'}
                          </span>
                        </div>
                      </div>

                      {/* Tarik Tunai & Setor Tunai Panel */}
                      <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-2.5">
                        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE4D2]">
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              setAtmMode('withdraw');
                              setAtmFeedback(null);
                            }}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                              atmMode === 'withdraw'
                                ? 'bg-[#2E6E54] text-white shadow-xs'
                                : 'text-[#5C3D2B] hover:bg-white/40'
                            }`}
                          >
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            <span>Tarik Tunai</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              setAtmMode('deposit');
                              setAtmFeedback(null);
                            }}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                              atmMode === 'deposit'
                                ? 'bg-[#2D5E7E] text-white shadow-xs'
                                : 'text-[#5C3D2B] hover:bg-white/40'
                            }`}
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Setor Tunai</span>
                          </button>
                        </div>

                        <p className="text-[10px] text-[#7A543E]">
                          {atmMode === 'withdraw'
                            ? `Pindahkan dari Saldo ATM (${formatRupiah(bankBalance)}) ke Dompet Cash.`
                            : `Simpan Uang Tunai (${formatRupiah(cash)}) ke Saldo ATM / Rekening.`}
                        </p>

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
                                className={`min-h-[36px] py-1.5 px-1 rounded-xl text-[11px] font-extrabold tabular-nums border transition-all ${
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
                            className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#F8F1E5] border border-[#4A3123]/20 text-xs font-bold text-[#3B2618] placeholder:text-[#9D836E] placeholder:font-normal focus:outline-none focus:border-[#2E6E54]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const parsedNum = Number(atmManualInput.replace(/[^\d]/g, ''));
                              const res = gameStore.transferCashBank(atmMode, parsedNum);
                              setAtmFeedback({ ok: res.ok, text: res.message });
                              if (res.ok) setAtmManualInput('');
                            }}
                            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-white text-xs font-extrabold active:scale-95 shrink-0 ${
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

                      {/* Status Kasbon Klinik 24 Jam */}
                      {clinicDebt > 0 && (
                        <div className="p-3 rounded-2xl border bg-[#FFF5F2] border-[#C95C4B]/45 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-display font-bold text-[#A63426]">
                              🏥 Kasbon Klinik 24 Jam
                            </span>
                            <span className="text-xs font-extrabold tabular-nums text-[#A63426]">
                              {formatRupiah(clinicDebt)}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-[#7A543E]">
                            Sisa biaya darurat saat pingsan (bayar via Saldo ATM).
                          </p>
                          <div className="flex items-center gap-2">
                            {clinicDebt > 25000 && (
                              <button
                                type="button"
                                onClick={() => gameStore.payClinicDebt(25000, 'bank')}
                                className="flex-1 py-2 px-2.5 rounded-xl bg-[#EFE3D2] hover:bg-[#E2D0B7] text-[#4A3123] text-[11px] font-bold active:scale-95"
                              >
                                Cicil Rp25.000
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => gameStore.payClinicDebt(undefined, 'bank')}
                              className="flex-1 py-2 px-2.5 rounded-xl bg-[#2BA187] hover:bg-[#22856F] text-white text-[11px] font-extrabold active:scale-95"
                            >
                              Lunasi Semua
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Status Cicilan RS Ibu */}
                      {(hospitalDebt > 0 ||
                        state.storyFlags?.[FAMILY_ARC.cg2.flagDone] ||
                        state.familySupportActive) && (
                        <div
                          className={`p-3 rounded-2xl border space-y-1.5 ${
                            hospitalDebt > 0
                              ? 'bg-[#FFF5F2] border-[#C95C4B]/45'
                              : 'bg-[#FFFDF8] border-[#4A3123]/15'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-display font-bold text-[#4A3123] flex items-center gap-1.5">
                              <Heart className="w-3.5 h-3.5 text-[#C95C4B] fill-[#C95C4B]" />
                              Keuangan Keluarga
                            </span>
                            {state.familySupportActive && (
                              <span className="px-2 py-0.5 rounded-full bg-[#E5F4E9] text-[#2F6842] text-[9.5px] font-extrabold">
                                Mandiri &amp; Bantu Ibu
                              </span>
                            )}
                          </div>
                          {hospitalDebt > 0 && (
                            <div className="pt-1 flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-[#A63426]">Cicilan RS Ibu</span>
                              <span className="font-extrabold tabular-nums text-[#A63426]">
                                Sisa {formatRupiah(hospitalDebt)} ({formatRupiah(hospitalInst)}
                                /siklus)
                              </span>
                            </div>
                          )}
                          {hospitalDebt === 0 &&
                            state.storyFlags?.[FAMILY_ARC.cg5.flagRecovered] && (
                              <div className="pt-0.5 text-[10.5px] font-bold text-[#2F6842]">
                                ✓ Biaya RS Ibu sudah lunas &amp; Ibu pulih.
                              </div>
                            )}
                        </div>
                      )}

                      {/* Shortcut Keuangan */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={openKampusUkt}
                          className="p-3 rounded-2xl bg-[#FFF6EB] hover:bg-[#FCE8CE] border border-[#C96B36]/30 text-left space-y-1 transition-colors"
                        >
                          <Receipt className="w-4 h-4 text-[#A65A1A]" />
                          <div className="text-xs font-bold text-[#4A3123]">Tagihan UKT</div>
                          <div className="text-[10px] font-semibold text-[#9A471A] tabular-nums">
                            {uktDue > 0 ? formatRupiah(uktDue) : 'Tidak ada tagihan'}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setDompetSubTab('kuota');
                          }}
                          className="p-3 rounded-2xl bg-[#FFF9E6] hover:bg-[#FCEFC5] border border-[#D9822B]/30 text-left space-y-1 transition-colors"
                        >
                          <Zap className="w-4 h-4 text-[#B57B14]" />
                          <div className="text-xs font-bold text-[#4A3123]">Kuota &amp; Token</div>
                          <div className="text-[10px] font-semibold text-[#7A543E] tabular-nums">
                            {onFreeWifi ? 'WiFi' : `${state.internetQuota}%`} &middot;{' '}
                            {elecIncluded ? 'Included' : `${state.electricityToken}%`}
                          </div>
                        </button>
                      </div>

                      {/* Riwayat Mutasi (maks 25 transaksi terakhir) */}
                      <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-display font-bold text-[#4A3123] flex items-center gap-1.5">
                            <History className="w-3.5 h-3.5 text-[#1E6B5D]" />
                            Riwayat Mutasi
                          </span>
                          <div className="flex items-center gap-1">
                            {(['all', 'cash', 'bank'] as const).map((f) => (
                              <button
                                key={f}
                                type="button"
                                onClick={() => setHistoryFilter(f)}
                                className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold transition-colors ${
                                  historyFilter === f
                                    ? 'bg-[#4A3123] text-[#FFF8EC]'
                                    : 'bg-[#F1E6D4] text-[#6B4A34] hover:bg-[#E7D8C0]'
                                }`}
                              >
                                {f === 'all' ? 'Semua' : f === 'cash' ? 'Cash' : 'ATM'}
                              </button>
                            ))}
                          </div>
                        </div>

                        {(() => {
                          const filtered = walletHistory
                            .filter((tx) => historyFilter === 'all' || tx.source === historyFilter)
                            .slice(0, 25);
                          if (filtered.length === 0) {
                            return (
                              <p className="text-[10.5px] text-[#8B6A53] text-center py-3">
                                Belum ada mutasi transaksi tercatat.
                              </p>
                            );
                          }
                          return (
                            <div className="space-y-1.5 max-h-[210px] overflow-y-auto cozy-scroll pr-0.5">
                              {filtered.map((tx) => {
                                const isIn = tx.direction === 'in';
                                return (
                                  <div
                                    key={tx.id}
                                    className="px-2.5 py-2 rounded-xl bg-[#FAF4E8] border border-[#4A3123]/10 flex items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <span
                                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                                          isIn
                                            ? 'bg-[#E3F3EA] text-[#2E6E54]'
                                            : 'bg-[#FBEAE3] text-[#B4532A]'
                                        }`}
                                      >
                                        {isIn ? (
                                          <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                                        ) : (
                                          <Minus className="w-3.5 h-3.5 stroke-[2.75]" />
                                        )}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-[11px] font-bold text-[#3B2618] truncate leading-tight">
                                          {tx.label}
                                        </p>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                          <span
                                            className={`px-1.5 py-[1px] rounded text-[8.5px] font-extrabold uppercase tracking-wide ${
                                              tx.source === 'cash'
                                                ? 'bg-[#F4E3C5] text-[#7D4B16]'
                                                : 'bg-[#DCEEF5] text-[#215270]'
                                            }`}
                                          >
                                            {tx.source === 'cash' ? 'Cash' : 'ATM'}
                                          </span>
                                          <span className="text-[9.5px] text-[#8B6A53] truncate">
                                            {tx.timestamp}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <span
                                      className={`text-[11px] font-extrabold tabular-nums shrink-0 ${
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
                          );
                        })()}
                      </div>
                    </div>
                  ) : (
                    /* DOMPET SUB-TAB 2: KUOTA & TOKEN PLN */
                    <div className="space-y-3">
                      {renderQuickUtilityTopupCard(utilityLow)}
                      <div className="p-3 rounded-2xl bg-[#EDF7F1] border border-[#4E7A5B]/25 text-[11px] text-[#2F5B3D] leading-relaxed">
                        <strong>Tips Hemat:</strong> Numpang WiFi gratis di{' '}
                        <strong>Kafe Kopi Senja</strong> atau upgrade ke{' '}
                        <strong>Kos Tier 2/3</strong> untuk internet tanpa kuota!
                        {elecIncluded && (
                          <span className="block mt-1 font-semibold text-[#2C5B82]">
                            Listrik di Cave (Tier 3) sudah termasuk biaya sewa, jadi token listrik
                            tidak perlu dibeli lagi.
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* APP 5 (HOME): KAMPUS (2 TAB: SIAKAD & UKT) */}
              {tab === 'kampus' &&
                (() => {
                  const ipkValue = Number.isFinite(state.ipk) ? state.ipk : 0;
                  const ipkPct = Math.max(0, Math.min(100, (ipkValue / 4) * 100));
                  const predicateInfo = getGraduationPredicate(ipkValue);
                  const isCumlaude = ipkValue >= 3.5;
                  const isGood = ipkValue >= 3.0;
                  const acad = getAcademicProgress(state.classesAttended);
                  const semSummaries = calculateSemesterSummaries(state.grades);
                  const activeSemSummary =
                    semSummaries[Math.min(TOTAL_SEMESTERS - 1, acad.currentSemester - 1)];
                  const barColor =
                    state.grades.length === 0
                      ? 'bg-[#B99E84]'
                      : isCumlaude
                        ? 'bg-gradient-to-r from-[#E69A28] to-[#F5C04C]'
                        : isGood
                          ? 'bg-[#4E7A5B]'
                          : 'bg-[#C96B36]';

                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE0C7]">
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setKampusSubTab('siakad');
                          }}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                            kampusSubTab === 'siakad'
                              ? 'bg-[#284E73] text-white shadow-xs'
                              : 'text-[#5C3D2B] hover:bg-white/40'
                          }`}
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>SIAKAD</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setKampusSubTab('ukt');
                          }}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                            kampusSubTab === 'ukt'
                              ? 'bg-[#A65A1A] text-white shadow-xs'
                              : 'text-[#5C3D2B] hover:bg-white/40'
                          }`}
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>UKT</span>
                          {uktDue > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-[#E0463A] text-white text-[9.5px] font-extrabold">
                              1
                            </span>
                          )}
                        </button>
                      </div>

                      {kampusSubTab === 'siakad' ? (
                        <div className="space-y-3">
                          {/* Alert Shortcut ke sub-tab UKT jika ada tagihan */}
                          {uktDue > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                soundFX.tap();
                                setKampusSubTab('ukt');
                              }}
                              className="w-full p-2.5 rounded-2xl bg-[#FFF6EB] hover:bg-[#FCE8CE] border-2 border-[#C96B36]/50 flex items-center justify-between gap-2 text-left transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-[11px] font-extrabold text-[#9A471A]">
                                  Tagihan UKT Semester {state.lastBilledSemester || 2}
                                </div>
                                <div className="text-[10px] text-[#7A543E] tabular-nums">
                                  {formatRupiah(uktDue)} &middot; Ketuk untuk bayar / cicil
                                </div>
                              </div>
                              <span className="px-2.5 py-1 rounded-xl bg-[#C96B36] text-white text-[10.5px] font-bold shrink-0">
                                Bayar →
                              </span>
                            </button>
                          )}

                          {/* Peringatan Akademik SP */}
                          {(state.academicWarnings || 0) > 0 && (
                            <div className="px-3 py-2 rounded-xl bg-[#FCE8E4] border border-[#B84A39]/40 text-[11px] font-bold text-[#8E2B1E]">
                              Peringatan Akademik: SP {state.academicWarnings}/3
                              {state.academicWarningReason
                                ? ` — ${state.academicWarningReason}`
                                : ''}
                            </div>
                          )}

                          {/* Alumni Ijazah vs Mahasiswa Aktif */}
                          {state.graduated ? (
                            <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#284E73]/30 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <Award className="w-5 h-5 text-[#C9851E] shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-xs font-extrabold truncate text-[#4A2E1B]">
                                      Alumni {state.major || PLAYER_MAJOR}
                                    </p>
                                    <p className="text-[10.5px] text-[#7A543E]">
                                      8 Semester Selesai &middot;{' '}
                                      {state.graduationTitle || predicateInfo.title}
                                    </p>
                                  </div>
                                </div>
                                <span className="font-display font-extrabold text-sm text-[#4A2E1B] tabular-nums shrink-0">
                                  IPK {ipkValue.toFixed(2)}
                                </span>
                              </div>
                              <div className="grid grid-cols-4 gap-1">
                                {semSummaries.map((sm) => (
                                  <div
                                    key={sm.semester}
                                    className="px-1 py-1 rounded-lg bg-[#F7F1E6] border border-[#4A2E1B]/10 text-center tabular-nums"
                                  >
                                    <div className="text-[8.5px] font-bold text-[#8B6A53]">
                                      Smt {sm.semester}
                                    </div>
                                    <div className="text-[10.5px] font-extrabold text-[#4A2E1B]">
                                      {sm.ips !== null ? sm.ips.toFixed(2) : '—'}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <>
                              {state.majorId === 'kesehatan' && (() => {
                                const hs = gameStore.getHealthPracticumSessionInfo();
                                const tierLabel =
                                  hs.requiredDifficulty === 'lanjut'
                                    ? 'Lanjut (Smt 6–8)'
                                    : hs.requiredDifficulty === 'menengah'
                                      ? 'Menengah (Smt 3–5)'
                                      : 'Dasar (Smt 1–2)';
                                const ws = hs.weekSchedule;
                                const isToday = (day: 2 | 3 | 4) => state.dayOfWeek === day;
                                return (
                                  <div className="p-2.5 rounded-2xl bg-[#E9F5EF] border border-[#3F7D6A]/45 text-[10.5px] text-[#1F463B] space-y-1.5">
                                    <div className="font-extrabold flex items-center justify-between gap-2">
                                      <span>🩺 Jadwal Ilmu Kesehatan</span>
                                      <span className="px-1.5 py-0.5 rounded-md bg-[#366B5B] text-[#FFF8EC] text-[9.5px]">
                                        Tingkat: {tierLabel}
                                      </span>
                                    </div>
                                    <div className="text-[#2C5849] leading-snug">
                                      <strong>Senin (07:00–12:59):</strong> Teori di Ruang Kelas (Pak Bambang)
                                      <br />
                                      <strong>Sel–Kam (07:00–12:59):</strong> Praktikum Wajib di Klinik 24 Jam (dr. Karin · 1×/hari)
                                    </div>
                                    <div className="grid grid-cols-3 gap-1 pt-0.5">
                                      {([
                                        { day: 2 as const, short: 'Selasa', mode: ws.selasa },
                                        { day: 3 as const, short: 'Rabu', mode: ws.rabu },
                                        { day: 4 as const, short: 'Kamis', mode: ws.kamis },
                                      ]).map((slot) => (
                                        <div
                                          key={slot.day}
                                          className={`rounded-lg px-1.5 py-1 border text-center leading-tight ${
                                            isToday(slot.day)
                                              ? 'bg-[#366B5B] text-[#FFF8EC] border-[#264E42]'
                                              : 'bg-[#FFFDF8] text-[#1F463B] border-[#3F7D6A]/30'
                                          }`}
                                        >
                                          <div className="text-[8.5px] font-bold opacity-85">
                                            {slot.short}
                                            {isToday(slot.day) ? ' •' : ''}
                                          </div>
                                          <div className="text-[9.5px] font-extrabold truncate">
                                            {getHealthPracticumModuleTitle(slot.mode)}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })()}

                              {/* Kartu IPK Kumulatif & Transkrip */}
                              <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#284E73]/30 shadow-sm space-y-2.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCEBF7] text-[#234565] text-[10px] font-extrabold">
                                        <GraduationCap className="w-3 h-3 text-[#284E73]" />
                                        {formatTextForMajor('S1 TI', state.majorId)}
                                      </span>
                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                          acad.isUas
                                            ? 'bg-[#FCE2DD] text-[#A83223] border border-[#D95C4C]/50'
                                            : 'bg-[#FFF3CC] text-[#8A510A] border border-[#E5AE3C]/50'
                                        }`}
                                      >
                                        {acad.shortLabel}
                                        {acad.isUas ? ' · UAS!' : ''}
                                      </span>
                                    </div>
                                    <h3 className="font-display font-bold text-sm text-[#4A2E1B] mt-1">
                                      IPK Kumulatif
                                    </h3>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <div className="font-display font-extrabold text-xl leading-none text-[#4A2E1B] tabular-nums">
                                      {ipkValue.toFixed(2)}
                                      <span className="text-[11px] font-bold text-[#8B6A53]">
                                        {' '}
                                        / 4.00
                                      </span>
                                    </div>
                                    <span
                                      className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold mt-1 px-1.5 py-0.5 rounded-md ${
                                        state.grades.length === 0
                                          ? 'bg-[#EFE5D6] text-[#7A5D48]'
                                          : isCumlaude
                                            ? 'bg-[#FFF3CC] text-[#9A5B06] border border-[#E5AE3C]/50'
                                            : isGood
                                              ? 'bg-[#E5F4E9] text-[#2F6842]'
                                              : 'bg-[#FBEAD6] text-[#9B4F22]'
                                      }`}
                                    >
                                      {state.grades.length === 0
                                        ? 'Belum ada nilai'
                                        : `Proyeksi: ${predicateInfo.title}`}
                                    </span>
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <div className="h-2.5 w-full rounded-full bg-[#EFE0C7] overflow-hidden border border-[#4A2E1B]/10">
                                    <div
                                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                                      style={{ width: `${ipkPct}%` }}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#7A543E] tabular-nums">
                                    <span>
                                      Semester {acad.currentSemester}/{TOTAL_SEMESTERS} &middot;
                                      Total {state.classesAttended}/{state.classesNeededToGraduate}
                                    </span>
                                    <span>Q8 = UAS (2&times;)</span>
                                  </div>
                                </div>

                                <div className="space-y-1 pt-0.5">
                                  <div className="flex items-center justify-between text-[10px] font-bold text-[#6D4832]">
                                    <span>Progres Semester {acad.currentSemester} (Q1&ndash;Q8)</span>
                                    <span className="tabular-nums text-[#7A543E]">
                                      IPS:{' '}
                                      {activeSemSummary?.ips !== null
                                        ? activeSemSummary.ips.toFixed(2)
                                        : '—'}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-4 gap-1.5">
                                    {Array.from({ length: MEETINGS_PER_SEMESTER }).map((_, i) => {
                                      const g = activeSemSummary?.grades[i];
                                      const globalSlotIdx =
                                        (acad.currentSemester - 1) * MEETINGS_PER_SEMESTER + i;
                                      const hasGrade = typeof g === 'number';
                                      const isAlpa =
                                        hasGrade &&
                                        (state.alpaIndices || []).includes(globalSlotIdx);
                                      const isRemUsed = (state.remedialUsedIndices || []).includes(
                                        globalSlotIdx
                                      );
                                      const canRem =
                                        hasGrade &&
                                        !isRemUsed &&
                                        (isAlpa || g < 3.2) &&
                                        !state.graduated;
                                      const isQ8 = i === MEETINGS_PER_SEMESTER - 1;
                                      const isNext = i + 1 === acad.nextQ;
                                      return (
                                        <div
                                          key={i}
                                          className={`px-1 py-1 rounded-lg border text-center tabular-nums flex flex-col justify-between gap-0.5 ${
                                            hasGrade
                                              ? isAlpa && !isRemUsed
                                                ? 'bg-[#FCE8E2] border-[#D66B4F] text-[#9A3820]'
                                                : g >= 3.5
                                                  ? 'bg-[#FFF6DB] border-[#E3AE3D]/60 text-[#7A4908]'
                                                  : g >= 3.0
                                                    ? 'bg-[#EBF6EE] border-[#4E7A5B]/35 text-[#2F5B3D]'
                                                    : 'bg-[#F7ECE0] border-[#C96B36]/30 text-[#8D4A22]'
                                              : isNext
                                                ? isQ8
                                                  ? 'bg-[#FCE2DD] border-[#D95C4C] text-[#A83223]'
                                                  : 'bg-[#FFF7DC] border-[#E5AE3C] text-[#8A510A]'
                                                : isQ8
                                                  ? 'bg-[#FBF0E4] border-dashed border-[#D9822B]/60 text-[#A86B2D]'
                                                  : 'bg-[#F7F1E6] border-[#4A2E1B]/10 text-[#A8927E]'
                                          }`}
                                        >
                                          <div className="text-[9px] font-bold opacity-85 flex items-center justify-center gap-0.5">
                                            <span>{isQ8 ? 'Q8 UAS' : `Q${i + 1}`}</span>
                                            {isRemUsed && (
                                              <span className="px-1 rounded bg-[#4E7A5B]/20 text-[#2E5D3C] text-[7.5px] font-extrabold">
                                                Rem
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-[11px] font-extrabold leading-tight">
                                            {hasGrade
                                              ? isAlpa && !isRemUsed
                                                ? 'Alpa'
                                                : g.toFixed(2)
                                              : isNext
                                                ? 'Berikut'
                                                : '—'}
                                          </div>
                                          {canRem && onStartRemedial && (
                                            <button
                                              type="button"
                                              onClick={() => onStartRemedial(globalSlotIdx)}
                                              className="mt-0.5 px-1 py-0.5 rounded bg-[#C96B36] hover:bg-[#AD5727] text-white text-[8px] font-bold leading-none cursor-pointer"
                                            >
                                              Remedial
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                  {acad.currentSemester > 1 && (() => {
                                    const prevQ8Idx =
                                      (acad.currentSemester - 1) * MEETINGS_PER_SEMESTER - 1;
                                    const prevQ8CanRem =
                                      prevQ8Idx >= 0 &&
                                      gameStore.canRemedialSlot(prevQ8Idx).ok;
                                    if (!prevQ8CanRem || !onStartRemedial) return null;
                                    return (
                                      <div className="mt-1.5 px-2 py-1.5 rounded-lg bg-[#FCE8E2] border border-[#D66B4F]/60 flex items-center justify-between gap-2 text-[9.5px] text-[#8F311B]">
                                        <span className="font-bold">
                                          Smt {acad.currentSemester - 1} Q8 UAS masih bisa remedial (maks 3.20)
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => onStartRemedial(prevQ8Idx)}
                                          className="px-2 py-1 rounded bg-[#C96B36] hover:bg-[#AD5727] text-white font-bold shrink-0 cursor-pointer"
                                        >
                                          Remedial Q8
                                        </button>
                                      </div>
                                    );
                                  })()}
                                </div>

                                <div className="space-y-1 pt-1 border-t border-[#4A2E1B]/10">
                                  <p className="text-[10px] font-bold text-[#6D4832]">
                                    Transkrip 8 Semester (IPS per Semester)
                                  </p>
                                  <div className="grid grid-cols-4 gap-1">
                                    {semSummaries.map((sm) => {
                                      const isCurr = sm.semester === acad.currentSemester;
                                      return (
                                        <div
                                          key={sm.semester}
                                          className={`px-1 py-1 rounded-lg border text-center tabular-nums ${
                                            sm.completed
                                              ? 'bg-[#EBF6EE] border-[#4E7A5B]/40 text-[#2F5B3D]'
                                              : isCurr
                                                ? 'bg-[#FFF6DB] border-[#E3AE3D] text-[#7A4908]'
                                                : 'bg-[#F7F1E6] border-[#4A2E1B]/10 text-[#A8927E]'
                                          }`}
                                        >
                                          <div className="text-[8.5px] font-bold">
                                            Smt {sm.semester}
                                            {sm.semester === 4 && !sm.completed && !isCurr
                                              ? ' ★'
                                              : ''}
                                          </div>
                                          <div className="text-[10.5px] font-extrabold leading-tight">
                                            {sm.ips !== null ? sm.ips.toFixed(2) : '—'}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="p-2 rounded-xl bg-[#F7ECDA] border border-[#4A2E1B]/10 flex items-center gap-1.5 text-[10px] font-semibold text-[#6D4832]">
                                  <Sparkles className="w-3.5 h-3.5 text-[#D9822B] shrink-0" />
                                  <span>
                                    Smt 4 buka Fase 2 (Magang &amp; Kos Menengah) &middot; Cumlaude
                                    (&ge;3.50): +Rp250rb &amp; +20% gaji karier Jumat!
                                  </span>
                                </div>
                              </div>

                              {/* Tugas Mingguan */}
                              {!state.nonDegreeTrack && state.weeklyAssignmentTitle && (
                                <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#3D6582]/30 shadow-sm space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10.5px] font-bold text-[#2E5470]">
                                      Tugas Mingguan (Deadline Minggu 23:59)
                                    </span>
                                    <span
                                      className={`text-[10.5px] font-extrabold tabular-nums ${
                                        state.weeklyAssignmentCompleted
                                          ? 'text-[#2F6842]'
                                          : 'text-[#C96B36]'
                                      }`}
                                    >
                                      {state.weeklyAssignmentProgress || 0}%
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-[#4A2E1B]">
                                    {state.weeklyAssignmentTitle}
                                  </p>
                                  <div className="w-full h-2 rounded-full bg-[#E8DFD1] overflow-hidden">
                                    <div
                                      className={`h-full transition-all ${
                                        state.weeklyAssignmentCompleted
                                          ? 'bg-[#4E7A5B]'
                                          : 'bg-[#3D6582]'
                                      }`}
                                      style={{
                                        width: `${Math.min(100, state.weeklyAssignmentProgress || 0)}%`,
                                      }}
                                    />
                                  </div>
                                  <p className="text-[10px] text-[#7A543E]">
                                    {state.laptopLevel === 0
                                      ? 'Belum punya laptop: kerjakan gratis di Lab Komputer (tutup 22:00) atau beli Laptop Bekas di KosMart!'
                                      : 'Bisa dikerjakan di Laptop Kos atau gratis di Lab Komputer Kampus.'}
                                  </p>
                                </div>
                              )}

                              {/* Skripsi Semester 8 */}
                              {state.thesisStage &&
                                state.thesisStage !== 'locked' &&
                                state.thesisStage !== 'selesai' && (
                                  <div className="p-3 rounded-2xl bg-[#F8F3FC] border border-[#6B4E8A]/35 shadow-sm space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10.5px] font-bold text-[#5A3D78]">
                                        Skripsi Semester 8 ·{' '}
                                        {state.thesisStage.replace('_', ' ').toUpperCase()}
                                      </span>
                                      <span className="text-[10.5px] font-extrabold text-[#5A3D78] tabular-nums">
                                        {state.thesisProgress || 0}%
                                      </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-[#E6DDF0] overflow-hidden">
                                      <div
                                        className="h-full bg-[#6B4E8A] transition-all"
                                        style={{
                                          width: `${Math.min(100, state.thesisProgress || 0)}%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                )}
                            </>
                          )}
                        </div>
                      ) : (
                        /* KAMPUS SUB-TAB 2: UKT */
                        <div className="space-y-3">
                          {uktDue > 0 ? (
                            <div className="p-4 rounded-2xl bg-[#FFF6EB] border-2 border-[#C96B36]/55 shadow-sm space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FCE2DD] text-[#A83223] text-[10px] font-extrabold">
                                    Tagihan Aktif
                                  </span>
                                  <h3 className="font-display font-bold text-sm text-[#4A2E1B] mt-1">
                                    UKT Semester {state.lastBilledSemester || 2}
                                  </h3>
                                </div>
                                <span className="font-display font-extrabold text-lg text-[#B84A39] tabular-nums">
                                  {formatRupiah(uktDue)}
                                </span>
                              </div>

                              {state.scholarshipDiscountActive && (
                                <p className="text-[10.5px] font-bold text-[#2F6842] bg-[#E5F4E9] px-2.5 py-1.5 rounded-xl">
                                  ✓ Termasuk diskon Beasiswa Prestasi -25% (IPK ≥ 3,75)!
                                </p>
                              )}

                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = gameStore.payUkt('full');
                                    if (!res.ok) gameStore.notify(res.message, 'warning');
                                  }}
                                  className="py-2 px-3 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] text-white text-xs font-bold shadow-xs"
                                >
                                  Bayar Lunas
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = gameStore.payUkt('installment');
                                    if (!res.ok) gameStore.notify(res.message, 'warning');
                                  }}
                                  className="py-2 px-3 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] text-white text-xs font-bold shadow-xs"
                                >
                                  Cicil Rp150rb
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="p-4 rounded-2xl bg-[#E9F4EC] border border-[#4E7A5B]/40 text-center space-y-1.5">
                              <div className="w-10 h-10 mx-auto rounded-full bg-[#4E7A5B] text-white flex items-center justify-center">
                                <CheckCircle2 className="w-5 h-5" />
                              </div>
                              <h3 className="font-display font-bold text-sm text-[#244D32]">
                                Tidak Ada Tagihan UKT
                              </h3>
                              <p className="text-[11px] text-[#356344] leading-relaxed">
                                {state.graduated
                                  ? 'Selamat! Kamu sudah lulus dan bebas tagihan UKT.'
                                  : acad.currentSemester < 2
                                    ? 'Semester 1 sudah lunas. Tagihan UKT mulai terbit di Semester 2.'
                                    : 'UKT semester ini sudah lunas. Status akademikmu aman!'}
                              </p>
                            </div>
                          )}

                          {(state.academicWarnings || 0) > 0 && (
                            <div className="px-3 py-2.5 rounded-xl bg-[#FCE8E4] border border-[#B84A39]/40 text-[11px] font-bold text-[#8E2B1E]">
                              Peringatan Akademik: SP {state.academicWarnings}/3
                              {state.academicWarningReason
                                ? ` — ${state.academicWarningReason}`
                                : ''}
                            </div>
                          )}

                          <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-1.5 text-[11px] text-[#6D4832]">
                            <p className="font-display font-bold text-xs text-[#4A2E1B]">
                              Ketentuan UKT Nawasena University
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-[10.5px] leading-relaxed">
                              <li>
                                Tagihan terbit tiap awal <strong>Semester 2&ndash;8</strong> sebesar{' '}
                                <strong>Rp450.000</strong>.
                              </li>
                              <li>
                                <strong>Beasiswa Prestasi:</strong> IPK &ge; 3,75 otomatis dapat
                                diskon <strong>25%</strong> (Rp337.500).
                              </li>
                              <li>
                                Bisa <strong>bayar lunas</strong> atau <strong>cicil</strong>{' '}
                                minimal Rp150.000.
                              </li>
                              <li>
                                Tunggakan melewati masa tenggang (2 siklus) akan menambah{' '}
                                <strong>SP +1</strong>.
                              </li>
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

              {/* APP 6 (HOME): PROFIL, KARIER & UPGRADE KOS */}
              {tab === 'karier' && (
                <div className="space-y-3">
                  {/* STATUS HUBUNGAN / PASANGAN */}
                  {(() => {
                    const partnerNpc = state.partnerNpcId ? getNpcById(state.partnerNpcId) : null;
                    const datedToday = state.lastDateDay === state.totalDaysPlayed;
                    return (
                      <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#C84B68]/25 shadow-sm flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-bold text-[#A63D57] flex items-center gap-1">
                            <Heart className="w-3 h-3 fill-[#C84B68] text-[#C84B68]" />
                            Status Hubungan
                          </p>
                          {partnerNpc ? (
                            <>
                              <p className="font-display font-bold text-xs text-[#4A2E1B] truncate mt-0.5">
                                Berpacaran dengan {partnerNpc.name}
                              </p>
                              <p className="text-[10.5px] text-[#7A543E]">
                                Hari ke-{state.datingDays || 1} &middot;{' '}
                                {datedToday
                                  ? 'Sudah kencan hari ini'
                                  : 'Kencan harian tersedia (Mood +10)'}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="font-display font-bold text-xs text-[#4A2E1B] mt-0.5">
                                Lajang
                              </p>
                              <p className="text-[10.5px] text-[#7A543E]">
                                Capai afinitas 80+ dengan NPC romanceable untuk Konfesi.
                              </p>
                            </>
                          )}
                        </div>
                        {partnerNpc && (
                          <span className="px-2 py-1 rounded-full bg-[#FCE3EA] text-[#B83B5E] text-[10px] font-extrabold shrink-0">
                            Pasangan
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {/* Shortcut ke App Kampus, UKT, Dompet */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setKampusSubTab('siakad');
                        setTab('kampus');
                      }}
                      className="p-2 rounded-xl bg-[#EAF2F9] hover:bg-[#DCEAF5] border border-[#284E73]/20 text-[10.5px] font-bold text-[#234565] flex flex-col items-center gap-1 transition-colors"
                    >
                      <GraduationCap className="w-4 h-4 text-[#284E73]" />
                      <span>Kampus</span>
                    </button>
                    <button
                      type="button"
                      onClick={openKampusUkt}
                      className="relative p-2 rounded-xl bg-[#FFF6EB] hover:bg-[#FCE8CE] border border-[#C96B36]/25 text-[10.5px] font-bold text-[#9A471A] flex flex-col items-center gap-1 transition-colors"
                    >
                      <Receipt className="w-4 h-4 text-[#A65A1A]" />
                      <span>Bayar UKT</span>
                      {uktDue > 0 && (
                        <span className="absolute top-1 right-1.5 w-2 h-2 rounded-full bg-[#E0463A]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        setDompetSubTab('keuangan');
                        setTab('dompet');
                      }}
                      className="p-2 rounded-xl bg-[#EAF5F2] hover:bg-[#D7ECE6] border border-[#1E6B5D]/20 text-[10.5px] font-bold text-[#1B574C] flex flex-col items-center gap-1 transition-colors"
                    >
                      <Wallet className="w-4 h-4 text-[#1E6B5D]" />
                      <span>Dompet</span>
                    </button>
                  </div>

                  {/* DASHBOARD KARIER & GAJI JUMAT (SETELAH LULUS) */}
                  {state.graduated &&
                    (() => {
                      const rank = getCareerRank(state.careerLevel);
                      const nextRank =
                        rank.level < CAREER_RANKS.length ? CAREER_RANKS[rank.level] : null;
                      const careerJob = PROGRESSION.jobs.find((j) => j.id === 'karir_profesional');
                      const payInfo = careerJob
                        ? gameStore.getEffectiveJobPay(careerJob)
                        : { pay: rank.dailyBasePay, bonusPct: 0, rankTitle: rank.title };
                      const shiftPct =
                        rank.nextShiftsNeeded && rank.nextShiftsNeeded > 0
                          ? Math.min(
                              100,
                              Math.round((state.careerTotalShifts / rank.nextShiftsNeeded) * 100)
                            )
                          : 100;
                      const workDayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'];

                      return (
                        <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#3D6582]/40 shadow-sm space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCEBF7] text-[#284E6B] text-[10px] font-extrabold">
                                  <Briefcase className="w-3 h-3" />
                                  Tahun {state.careerYear} &middot; Q{state.careerQuarter}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5F4E9] text-[#2F6842] text-[10px] font-extrabold">
                                  Gajian Tiap Jumat
                                </span>
                              </div>
                              <h3 className="font-display font-bold text-sm text-[#4A2E1B] mt-1">
                                {rank.title}
                              </h3>
                              <p className="text-[10.5px] text-[#7A543E]">
                                Lv.{rank.level}/{CAREER_RANKS.length} &middot;{' '}
                                {formatRupiah(payInfo.pay)}/hari
                                {payInfo.bonusPct > 0 ? ` (+${payInfo.bonusPct}% IPK)` : ''}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-[10px] font-bold text-[#7A543E]">
                                KPI Rata-rata
                              </div>
                              <div className="font-display font-extrabold text-lg leading-tight text-[#2D5E7E] tabular-nums">
                                {state.careerKpiAvg}
                                <span className="text-[10px] font-bold text-[#8B6A53]">/100</span>
                              </div>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-xl bg-[#F4EFE4] border border-[#4A2E1B]/15 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#5C3D2B] flex items-center gap-1">
                                <Wallet className="w-3.5 h-3.5 text-[#3E7A50]" />
                                Slip Gaji Jumat Ini
                              </span>
                              <span className="font-display font-extrabold text-sm text-[#3E7A50] tabular-nums">
                                {formatRupiah(state.weeklyPendingSalary)}
                              </span>
                            </div>
                            <div className="grid grid-cols-5 gap-1">
                              {workDayLabels.map((label, idx) => {
                                const filled = idx < state.weeklyWorkDays;
                                const isFriday = idx === 4;
                                return (
                                  <div
                                    key={label}
                                    className={`py-1 rounded-lg border text-center text-[10px] font-bold ${
                                      filled
                                        ? 'bg-[#E5F4E9] border-[#4E7A5B]/50 text-[#2F5B3D]'
                                        : isFriday
                                          ? 'bg-[#FFF5D6] border-[#E5AE3C]/60 text-[#9A5B06]'
                                          : 'bg-[#FFFDF8] border-[#4A2E1B]/10 text-[#9B826E]'
                                    }`}
                                  >
                                    {label}
                                  </div>
                                );
                              })}
                            </div>
                            <p className="text-[10px] text-[#7A543E] flex items-center gap-1">
                              <CalendarClock className="w-3 h-3 shrink-0 text-[#C96B36]" />
                              <span>
                                Jam kantor 08:00&ndash;17:00 (Sen&ndash;Jum, {state.weeklyWorkDays}
                                /5 hari). Cair tiap Jumat!
                              </span>
                            </p>
                          </div>

                          {nextRank && rank.nextShiftsNeeded && rank.nextKpiNeeded ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10.5px] font-bold text-[#4A2E1B]">
                                <span className="flex items-center gap-1">
                                  <TrendingUp className="w-3.5 h-3.5 text-[#C96B36]" />
                                  Promosi ke {nextRank.title}
                                </span>
                                <span className="tabular-nums text-[#7A543E]">
                                  {state.careerTotalShifts}/{rank.nextShiftsNeeded} shift
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-[#EFE0C7] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#3D6582] to-[#4E7A5B] transition-all duration-500"
                                  style={{ width: `${shiftPct}%` }}
                                />
                              </div>
                              <p className="text-[10px] text-[#7A543E]">
                                Syarat: {rank.nextShiftsNeeded} shift &amp; KPI rata-rata &ge;{' '}
                                {rank.nextKpiNeeded}.
                              </p>
                            </div>
                          ) : (
                            <div className="p-2 rounded-xl bg-[#FFF6DB] border border-[#E5AE3C]/60 flex items-center gap-1.5 text-[10.5px] font-bold text-[#8A510A]">
                              <Sparkles className="w-3.5 h-3.5 text-[#D9822B] shrink-0" />
                              <span>
                                Jabatan Puncak tercapai! Target Sukses: Cave + Tabungan Rp5.000.000.
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                  {/* S1 Tata Boga: Ringkasan Rekrutmen Head Chef via NawaJobs */}
                  {state.majorId === 'tata_boga' &&
                    (state.phase >= 3 || state.graduated) &&
                    (() => {
                      const jobApp = gameStore.getJobApplication();
                      const venueLabel =
                        jobApp?.location === 'kantin'
                          ? 'Kantin Nawa Corp'
                          : jobApp?.location === 'kafe'
                            ? 'Kafe Kopi Senja'
                            : 'Belum Memilih';
                      const roleLabel =
                        jobApp?.location === 'kantin'
                          ? 'Head Chef'
                          : jobApp?.location === 'kafe'
                            ? 'Pastry & Line Cook'
                            : 'Head Chef / Pastry & Line Cook';
                      const statusPill =
                        jobApp?.status === 'hired'
                          ? { label: 'Diterima / Aktif', cls: 'bg-[#E5F4E9] text-[#2F6842] border-[#4E7A5B]/35' }
                          : jobApp?.status === 'hired_pending'
                            ? { label: 'Mulai Besok', cls: 'bg-[#E5F4E9] text-[#2F6842] border-[#4E7A5B]/35' }
                            : jobApp?.status === 'interview_ready'
                              ? { label: 'Siap Interview', cls: 'bg-[#FFF3CC] text-[#9A5B06] border-[#E5AE3C]/55' }
                              : jobApp?.status === 'applied'
                                ? { label: 'Interview Besok', cls: 'bg-[#E5F0FA] text-[#1E4F7A] border-[#3B73A8]/35' }
                                : jobApp?.status === 'rejected'
                                  ? { label: 'Ditolak', cls: 'bg-[#FBE7E4] text-[#9A3024] border-[#C85343]/35' }
                                  : { label: 'Lamar di NawaJobs', cls: 'bg-[#FFF3CC] text-[#9A5B06] border-[#E5AE3C]/45' };
                      const totalBogaShifts = state.bogaTotalShifts || 0;
                      const bogaRank = getBogaCareerRank(totalBogaShifts);
                      const nextBogaTarget = bogaRank.nextShiftsNeeded;
                      const bogaProgressPct = nextBogaTarget
                        ? Math.min(
                            100,
                            Math.round(
                              ((totalBogaShifts - bogaRank.minShifts) /
                                (nextBogaTarget - bogaRank.minShifts)) *
                                100
                            )
                          )
                        : 100;
                      return (
                        <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#C96B36]/45 shadow-xs space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-[#C96B36] text-white flex items-center justify-center shrink-0">
                                <ChefHat className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A4B16]">
                                  Jalur Karier S1 Tata Boga
                                </p>
                                <p className="text-xs font-extrabold text-[#4A2E1B] truncate">
                                  Lv.{bogaRank.level} · {bogaRank.title}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${statusPill.cls}`}
                            >
                              {statusPill.label}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10.5px] font-bold text-[#7A3F1A] tabular-nums">
                              <span>
                                Gaji: {formatRupiah(bogaRank.dailyBasePay)}/shift + Tip
                              </span>
                              <span>
                                {nextBogaTarget
                                  ? `${totalBogaShifts}/${nextBogaTarget} shift ke Lv.${bogaRank.level + 1}`
                                  : `${totalBogaShifts} shift · Puncak`}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#F5DEC6] overflow-hidden">
                              <div
                                className="h-full bg-[#C96B36] transition-all"
                                style={{ width: `${bogaProgressPct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[9.5px] text-[#8A5A3A]">
                              {BOGA_CAREER_RANKS.map((r) => (
                                <span
                                  key={r.level}
                                  className={r.level <= bogaRank.level ? 'font-bold text-[#7A3F1A]' : ''}
                                >
                                  Lv.{r.level} ({r.dailyBasePay / 1000}rb)
                                </span>
                              ))}
                            </div>
                          </div>

                          <p className="text-[11px] text-[#5C3D2B] leading-relaxed">
                            {jobApp?.status === 'hired'
                              ? `Aktif sebagai ${roleLabel} di ${venueLabel} (${formatRupiah(bogaRank.dailyBasePay)}/shift + Tip${(state.affinity.tegar || 0) >= 70 ? ', Bonus Bang Tegar +15% aktif' : ''}).`
                              : jobApp?.status === 'hired_pending'
                                ? `Lolos interview! Hari pertama kerja di ${venueLabel} dimulai besok.`
                                : jobApp?.status === 'interview_ready'
                                  ? `Jadwal interview ${roleLabel} (${venueLabel}) bersama Bang Tegar sudah aktif hari ini!`
                                  : jobApp?.status === 'applied'
                                    ? `CV sudah dikirim untuk ${venueLabel}. Jadwal interview dibuka besok di NawaJobs.`
                                    : 'Pilih 1 lowongan (Head Chef di Kantin Nawa Corp atau Pastry & Line Cook di Kafe Kopi Senja) dan kirim CV lewat aplikasi NawaJobs.'}
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              if (jobApp?.status === 'interview_ready') {
                                onClose();
                                onOpenChefInterview?.(jobApp.location === 'kafe' ? 'kafe' : 'kantin');
                              } else {
                                setNawaJobsSubTab(jobApp ? 'status' : 'lowongan');
                                setTab('nawajobs');
                              }
                            }}
                            className="w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 bg-[#1E4F7A] hover:bg-[#173E61] active:scale-[0.98] text-white shadow-sm transition-transform"
                          >
                            <Briefcase className="w-4 h-4 shrink-0" />
                            <span>
                              {jobApp?.status === 'interview_ready'
                                ? `Mulai Interview Bang Tegar (${venueLabel})`
                                : 'Buka Aplikasi NawaJobs'}
                            </span>
                          </button>
                        </div>
                      );
                    })()}

                  {state.majorId === 'seni_desain' &&
                    (state.phase >= 3 || state.graduated) &&
                    (() => {
                      const totalShifts = state.seniTotalShifts || 0;
                      const seniRank = getSeniCareerRank(totalShifts);
                      const dgApp = gameStore.getJobApplicationByListing('seni_desainer_grafis');
                      const ilApp = gameStore.getJobApplicationByListing('seni_ilustrator_stylist');
                      const activeApps = [dgApp, ilApp].filter(Boolean);
                      const readyApp = activeApps.find((a) => a?.status === 'interview_ready');
                      const hiredApp = activeApps.find((a) => a?.status === 'hired');
                      const pendingApp = activeApps.find((a) => a?.status === 'hired_pending');
                      const nextTarget = seniRank.nextShiftsNeeded;
                      const prevMin = seniRank.minShifts;
                      const progressPct = nextTarget
                        ? Math.min(100, Math.round(((totalShifts - prevMin) / (nextTarget - prevMin)) * 100))
                        : 100;
                      const pill = hiredApp
                        ? { label: `Lv.${seniRank.level} Aktif`, cls: 'bg-[#DFF2E5] text-[#235734] border-[#3C7A52]/40' }
                        : readyApp
                          ? { label: 'Siap Interview', cls: 'bg-[#FFF3CC] text-[#9A5B06] border-[#E5AE3C]/55' }
                          : pendingApp
                            ? { label: 'Mulai Besok', cls: 'bg-[#E5F4E9] text-[#2F6842] border-[#4E7A5B]/35' }
                            : { label: 'Lamar di NawaJobs', cls: 'bg-[#FFF3CC] text-[#9A5B06] border-[#E5AE3C]/45' };
                      return (
                        <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#5E7350]/45 shadow-xs space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-[#5E7350] text-white flex items-center justify-center shrink-0">
                                <Palette className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#52633F]">
                                  Jalur Karier S1 Seni Rupa &amp; Desain
                                </p>
                                <p className="text-xs font-extrabold text-[#3E3426] truncate">
                                  Lv.{seniRank.level} · {seniRank.title}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${pill.cls}`}
                            >
                              {pill.label}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10.5px] font-bold text-[#52633F] tabular-nums">
                              <span>
                                Gaji Dasar: {formatRupiah(seniRank.dailyBasePay)}/shift
                              </span>
                              <span>
                                {nextTarget
                                  ? `${totalShifts}/${nextTarget} shift ke Lv.${seniRank.level + 1}`
                                  : `${totalShifts} shift · Puncak`}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#E1E7D2] overflow-hidden">
                              <div
                                className="h-full bg-[#5E7350] transition-all"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[9.5px] text-[#6E7861]">
                              {SENI_CAREER_RANKS.map((r) => (
                                <span
                                  key={r.level}
                                  className={r.level <= seniRank.level ? 'font-bold text-[#3E4E34]' : ''}
                                >
                                  Lv.{r.level} ({r.dailyBasePay / 1000}rb)
                                </span>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              if (readyApp?.jobId) {
                                onClose();
                                onOpenJobInterview?.(readyApp.jobId);
                              } else {
                                setNawaJobsSubTab(activeApps.length > 0 ? 'status' : 'lowongan');
                                setTab('nawajobs');
                              }
                            }}
                            className="w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 bg-[#1E4F7A] hover:bg-[#173E61] active:scale-[0.98] text-white shadow-sm transition-transform"
                          >
                            <Briefcase className="w-4 h-4 shrink-0" />
                            <span>
                              {readyApp
                                ? 'Mulai Interview NawaJobs'
                                : 'Buka Aplikasi NawaJobs'}
                            </span>
                          </button>
                        </div>
                      );
                    })()}

                  {/* Life Phase Card */}
                  <div className="p-3 rounded-xl bg-[#EFE0C7] border border-[#4A3123]/15 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#6D4832]">
                        {PROGRESSION.phases[state.phase - 1].title}
                      </span>
                      <span className="text-[11px] font-bold text-[#4E7A5B]">
                        {formatTextForMajor(
                          state.graduated ? 'Sarjana S1 TI' : 'Mahasiswa S1 TI',
                          state.majorId
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C3D2B]">
                      {PROGRESSION.phases[state.phase - 1].goal}
                    </p>
                  </div>

                  {/* Kosan Tier Upgrades */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      Pilihan Kelas Kosan (3 Tier)
                    </p>
                    {PROGRESSION.kosTiers.map((tier) => {
                      const isCurrent = state.kosTier === tier.tier;
                      const isLower = tier.tier < state.kosTier;
                      const needsGrad = tier.tier === 3 && !state.graduated;
                      return (
                        <div
                          key={tier.tier}
                          className={`p-3 rounded-xl border ${
                            isCurrent
                              ? 'bg-[#E9F4EC] border-[#4E7A5B]'
                              : 'bg-[#FFFDF8] border-[#4A3123]/15'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold flex items-center gap-1">
                                {tier.name}
                                {isCurrent && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4E7A5B]" />
                                )}
                              </p>
                              <p className="text-[11px] text-[#7A543E] tabular-nums">
                                Sewa {formatRupiah(tier.monthlyRent)}/bln ·{' '}
                                {tier.curfewHour
                                  ? `Jam malam ${tier.curfewHour}:00`
                                  : 'Akses 24 Jam'}
                              </p>
                            </div>
                            {!isCurrent && (
                              <button
                                type="button"
                                disabled={needsGrad}
                                onClick={() => {
                                  const res = gameStore.upgradeKosTier(tier.tier as KosTier);
                                  if (res.ok) onClose();
                                  else gameStore.notify(res.message, 'warning');
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                                  needsGrad
                                    ? 'bg-[#C9B8A3] text-[#7A6A5B]'
                                    : isLower
                                      ? 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                                      : 'bg-[#C96B36] hover:bg-[#B45C2B] text-white'
                                }`}
                              >
                                {needsGrad
                                  ? 'Lulus Dulu'
                                  : isLower
                                    ? 'Pindah Balik (Gratis)'
                                    : `Pindah (${formatRupiah(tier.moveInCost)})`}
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6D4832] mt-1">{tier.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* APP 6B (HOME): KALENDER KOTA NAWASENA */}
              {tab === 'kalender' && <CalendarApp state={state} />}

              {/* APP 7 (HOME): DUKUNG & REDEEM SUPPORTER */}
              {tab === 'dukung' && (
                <div className="space-y-3">
                  {/* Kode Redeem Supporter */}
                  <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#C96B36]/30 shadow-sm space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-[#FCE8CE] text-[#A85315] flex items-center justify-center shrink-0">
                        <Ticket className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-xs text-[#4A2E1B]">
                          Kode Redeem Supporter
                        </h3>
                        <p className="text-[10.5px] text-[#7A543E]">
                          Tukarkan kode apresiasi untuk bonus uang saku &amp; bingkisan kos!
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        soundFX.tap();
                        const res = gameStore.redeemSupporterCode(redeemInput);
                        setRedeemFeedback({ ok: res.ok, text: res.message });
                        if (res.ok) setRedeemInput('');
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={redeemInput}
                        onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                        placeholder="Masukkan kode (cth: NAWASENA)"
                        maxLength={24}
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#FBF4E7] border border-[#4A3123]/20 text-xs font-bold tracking-wider text-[#4A2E1B] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#9A7F68] focus:outline-none focus:border-[#C96B36]"
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] active:scale-95 text-white text-xs font-bold shrink-0 whitespace-nowrap transition-transform"
                      >
                        Tukar
                      </button>
                    </form>

                    {redeemFeedback && (
                      <div
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold ${
                          redeemFeedback.ok
                            ? 'bg-[#E9F4EC] border border-[#4E7A5B]/35 text-[#244D32]'
                            : 'bg-[#FCE8E4] border border-[#B84A39]/35 text-[#8E2B1E]'
                        }`}
                      >
                        {redeemFeedback.text}
                      </div>
                    )}

                    {(state.redeemedCodes?.length || 0) > 0 && (
                      <div className="pt-1 border-t border-[#4A3123]/10 space-y-1">
                        <p className="text-[10px] font-bold text-[#7A543E]">
                          Kode sudah diklaim ({state.redeemedCodes!.length}):
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {state.redeemedCodes!.map((code) => (
                            <span
                              key={code}
                              className="px-2 py-0.5 rounded-md bg-[#E9F4EC] border border-[#4E7A5B]/30 text-[10px] font-extrabold text-[#2F5B3D]"
                            >
                              ✓ {code}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Trakteer Support Card */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#FFF4F6] to-[#FCE8CE] border border-[#D96077]/35 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-[#BE1E2D] text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Coffee className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-xs text-[#4A2E1B]">
                          Dukung Simulasi Anak Kos
                        </h3>
                        <p className="text-[10px] text-[#7A543E]">
                          Traktir kopi developer via Trakteer
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#5C3D2B] leading-relaxed">
                      {SUPPORT_PITCH_TEXT}
                    </p>
                    {showTrakteer ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          openTrakteerSupport();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#BE1E2D] hover:bg-[#9E1724] active:scale-[0.98] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-transform"
                      >
                        <Heart className="w-3.5 h-3.5 fill-white" />
                        <span>Traktir via Trakteer</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-85" />
                      </button>
                    ) : (
                      <div className="px-3 py-2 rounded-xl bg-white/75 border border-[#4A3123]/12 text-[10.5px] text-[#6D4832]">
                        Terima kasih sudah bermain &amp; mendukung Simulasi Anak Kos! Tautan
                        Trakteer tersedia di versi web resmi.
                      </div>
                    )}
                    <p className="text-[10px] text-[#7A543E] leading-relaxed">
                      {LOCAL_SAVE_NOTE_TEXT}
                    </p>
                  </div>
                </div>
              )}

              {/* APP 8 (DOCK): KOSMART ONLINE — 3 PURE SHOPPING TABS (OUTFIT, UPGRADE, FURNITUR) */}
              {tab === 'toko' && (
                <div className="space-y-3">
                  {/* 3 Pure Shopping Tabs */}
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EFE0C7]">
                    {(
                      [
                        {
                          id: 'outfit',
                          label: 'Outfit',
                          icon: Shirt,
                          badge: pendingOnlineOrders.length,
                        },
                        { id: 'upgrade', label: 'Upgrade', icon: Laptop, badge: 0 },
                        { id: 'furnitur', label: 'Furnitur', icon: Armchair, badge: 0 },
                      ] as const
                    ).map((f) => {
                      const Icon = f.icon;
                      const active = shopFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            setShopFilter(f.id);
                          }}
                          className={`relative py-1.5 px-1 rounded-lg text-[10.5px] font-bold transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
                            active
                              ? 'bg-[#B8592A] text-white shadow-xs'
                              : 'text-[#6D4832] hover:bg-white/40'
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{f.label}</span>
                          {f.badge > 0 && (
                            <span
                              className={`min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center ${
                                active ? 'bg-white text-[#B8592A]' : 'bg-[#E0463A] text-white'
                              }`}
                            >
                              {f.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!hasInternetAccess ? (
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#D95C4C]/40 text-center space-y-2">
                        <div className="w-9 h-9 mx-auto rounded-full bg-[#FCE2DD] text-[#B84A39] flex items-center justify-center">
                          <WifiOff className="w-4 h-4" />
                        </div>
                        <h3 className="font-display font-bold text-xs text-[#4A3123]">
                          KosMart Butuh Internet
                        </h3>
                        <p className="text-[11px] text-[#7A543E] leading-relaxed">
                          Kuota habis! Beli paket data dulu lewat Dompet atau numpang WiFi gratis
                          di Kafe Kopi Senja.
                        </p>
                        <button
                          type="button"
                          onClick={openDompetKuota}
                          className="px-3.5 py-1.5 rounded-xl bg-[#946414] hover:bg-[#7A5210] text-white text-[11px] font-bold inline-flex items-center gap-1.5"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          Buka Dompet → Kuota &amp; Token
                        </button>
                      </div>
                      {renderQuickUtilityTopupCard(true)}
                    </div>
                  ) : shopFilter === 'outfit' ? (
                    /* KOSMART TAB 1: OUTFIT (10 KOLEKSI ONLINE) */
                    <div className="space-y-2.5">
                      <div className="p-2.5 rounded-xl bg-[#FDF1F3] border border-[#D96077]/35 flex items-start gap-2 text-[10.5px] text-[#6E2736]">
                        <Truck className="w-4 h-4 text-[#B24B5E] shrink-0 mt-0.5" />
                        <div className="leading-snug">
                          <p className="font-bold">
                            Buka 24 Jam • Ongkir {formatRupiah(ONLINE_SHOP_SHIPPING_FEE)}/transaksi
                          </p>
                          <p className="opacity-85">
                            Pesanan berstatus <strong>Sedang Dikirim</strong> &amp;{' '}
                            <strong>tiba besok pagi</strong> otomatis masuk Lemari Kamar Kos.
                          </p>
                        </div>
                      </div>

                      {pendingOnlineOrders.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-[#FFF7E3] border border-[#D99B3B]/45 space-y-1.5">
                          <p className="text-[10.5px] font-extrabold text-[#7A4F10] flex items-center gap-1.5">
                            <Package className="w-3.5 h-3.5" />
                            Sedang Dikirim ({pendingOnlineOrders.length} paket)
                          </p>
                          {pendingOnlineOrders.map((ord) => (
                            <div
                              key={ord.id}
                              className="flex items-center justify-between gap-2 text-[10.5px] text-[#5C3D12] bg-white/75 rounded-lg px-2 py-1 border border-[#E5C992]/60"
                            >
                              <span className="font-bold truncate">{ord.name}</span>
                              <span className="text-[9.5px] font-bold text-[#9A6314] shrink-0 whitespace-nowrap">
                                Tiba Hari {ord.arrivalDay}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {(() => {
                        const onlineOutfits = PROGRESSION.shopItems.filter(
                          (i) => i.category === 'outfit' && i.source === 'online'
                        );
                        const matchGender = (
                          item: (typeof onlineOutfits)[number],
                          filter: 'cewek' | 'cowok' | 'all'
                        ) => {
                          if (filter === 'all') return true;
                          const def = item.outfitId
                            ? getPaperDollOutfitDef(item.outfitId, state.appearance.gender)
                            : null;
                          if (!def) return true;
                          return def.gender === 'unisex' || def.gender === filter;
                        };
                        const counts = {
                          cewek: onlineOutfits.filter((i) => matchGender(i, 'cewek')).length,
                          cowok: onlineOutfits.filter((i) => matchGender(i, 'cowok')).length,
                          all: onlineOutfits.length,
                        };
                        const filteredOutfits = onlineOutfits.filter((i) =>
                          matchGender(i, outfitGenderFilter)
                        );
                        return (
                          <>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { id: 'cewek', label: `Cewek (${counts.cewek})` },
                                  { id: 'cowok', label: `Cowok (${counts.cowok})` },
                                  { id: 'all', label: `Semua (${counts.all})` },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setOutfitGenderFilter(opt.id)}
                                  className={`min-h-[32px] px-2 py-1 rounded-xl text-[10.5px] font-extrabold border transition-colors ${
                                    outfitGenderFilter === opt.id
                                      ? 'bg-[#B8592A] border-[#8F411B] text-white shadow-xs'
                                      : 'bg-[#FFFDF8] border-[#4A3123]/15 text-[#6D4832] hover:bg-[#F3E5CE]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>

                            <div className="space-y-2">
                              {filteredOutfits.map((item) => {
                                const price = gameStore.getItemPrice(item);
                                const discounted = price < item.price;
                                const totalWithShip = price + ONLINE_SHOP_SHIPPING_FEE;
                                const alreadyOwned = Boolean(
                                  item.outfitId && state.ownedOutfits.includes(item.outfitId)
                                );
                                const isShipping = Boolean(
                                  item.outfitId &&
                                    pendingOnlineOrders.some((o) => o.outfitId === item.outfitId)
                                );
                                const outfitDef = item.outfitId
                                  ? getPaperDollOutfitDef(item.outfitId, state.appearance.gender)
                                  : null;
                                const thumbUrl = outfitDef
                                  ? outfitDef.url.replace('/sprites/', '/assets/items/pasar/')
                                  : null;
                                return (
                                  <div
                                    key={item.id}
                                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                                      alreadyOwned
                                        ? 'bg-[#E9F4EC] border-[#4E7A5B]/50'
                                        : isShipping
                                          ? 'bg-[#FFF7E3] border-[#D99B3B]/55'
                                          : 'bg-[#FFFDF8] border-[#4A3123]/12'
                                    }`}
                                  >
                                    {outfitDef && (
                                      <div className="relative w-16 h-16 rounded-2xl bg-[#F3E5CE] border border-[#4A3123]/15 p-1 flex items-center justify-center overflow-hidden shrink-0">
                                        <img
                                          src={thumbUrl || outfitDef.url}
                                          alt={outfitDef.label}
                                          className="w-full h-full object-contain pointer-events-none select-none"
                                          draggable={false}
                                        />
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <p className="text-xs font-bold leading-tight truncate">
                                          {item.name}
                                        </p>
                                        {outfitDef && (
                                          <span
                                            className={`text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-md shrink-0 ${
                                              outfitDef.gender === 'cewek'
                                                ? 'bg-[#FCE8EE] text-[#9A3352]'
                                                : outfitDef.gender === 'cowok'
                                                  ? 'bg-[#E5F0F8] text-[#265475]'
                                                  : 'bg-[#E7F2EA] text-[#2E6E54]'
                                            }`}
                                          >
                                            {outfitDef.gender === 'unisex'
                                              ? 'Unisex'
                                              : outfitDef.gender === 'cewek'
                                                ? 'Cewek'
                                                : 'Cowok'}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                                        {item.description}
                                      </p>
                                      {!alreadyOwned && !isShipping && (
                                        <p className="text-[9.5px] font-semibold text-[#9A5362] mt-0.5">
                                          {formatRupiah(price)}
                                          {discounted ? ' (Diskon ★)' : ''} + Ongkir{' '}
                                          {formatRupiah(ONLINE_SHOP_SHIPPING_FEE)}
                                        </p>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      disabled={alreadyOwned || isShipping}
                                      onClick={() => {
                                        const res = gameStore.buyShopItem(item.id, { online: true });
                                        if (!res.ok) gameStore.notify(res.message, 'warning');
                                      }}
                                      className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                                        alreadyOwned
                                          ? 'bg-[#D6CFC5] text-[#6D5F52]'
                                          : isShipping
                                            ? 'bg-[#E5A94C] text-white'
                                            : 'bg-[#B8592A] hover:bg-[#9D4A21] text-white'
                                      }`}
                                    >
                                      {alreadyOwned
                                        ? 'Dimiliki'
                                        : isShipping
                                          ? 'Sedang Dikirim'
                                          : formatRupiah(totalWithShip)}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  ) : shopFilter === 'upgrade' ? (
                    /* KOSMART TAB 2: UPGRADE TAS, KASUR & LAPTOP */
                    <div className="space-y-4">
                      {/* Upgrade Tas / Ransel */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                            <Backpack className="w-3.5 h-3.5 text-[#4E7A5B]" />
                            Upgrade Kapasitas Tas
                          </p>
                          <span className="text-[11px] text-[#7A543E] tabular-nums">
                            Lv.{state.bagLevel || 1} · Maks {gameStore.getBagCapacity()} barang
                          </span>
                        </div>

                        {PROGRESSION.bagUpgrades
                          .filter((b) => b.level > 1)
                          .map((bag) => {
                            const currentLvl = state.bagLevel || 1;
                            const owned = currentLvl >= bag.level;
                            const isCurrent = currentLvl === bag.level;
                            const price = gameStore.getUpgradePrice(bag);
                            return (
                              <div
                                key={`bag_${bag.level}`}
                                className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${
                                  isCurrent
                                    ? 'bg-[#E9F4EC] border-[#4E7A5B]'
                                    : 'bg-[#FFFDF8] border-[#4A3123]/12'
                                }`}
                              >
                                <div className="w-12 h-12 rounded-xl bg-[#F2E9D8] border border-[#4A3123]/12 shrink-0 flex flex-col items-center justify-center text-[#4E7A5B]">
                                  <Backpack className="w-5 h-5" />
                                  <span className="text-[9px] font-extrabold tabular-nums">
                                    {bag.capacity} slot
                                  </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold truncate flex items-center gap-1">
                                    Lv.{bag.level} {bag.name}
                                    {isCurrent && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0" />
                                    )}
                                  </p>
                                  <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                                    {bag.perks.join(' · ')}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={owned}
                                  onClick={() => {
                                    const res = gameStore.upgradeBag(bag.level);
                                    if (!res.ok) gameStore.notify(res.message, 'warning');
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                                    owned
                                      ? 'bg-[#D6CFC5] text-[#6D5F52]'
                                      : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                                  }`}
                                >
                                  {isCurrent
                                    ? 'Dipakai'
                                    : owned
                                      ? 'Dimiliki'
                                      : formatRupiah(price)}
                                </button>
                              </div>
                            );
                          })}
                      </div>

                      {/* Upgrade Kasur */}
                      <div className="space-y-2 pt-2 border-t border-[#4A3123]/12">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                            <BedDouble className="w-3.5 h-3.5 text-[#C96B36]" />
                            Upgrade Kasur Kos
                          </p>
                          <span className="text-[11px] text-[#7A543E]">
                            Lv.{state.bedLevel} · {gameStore.getActiveBedUpgrade().name}
                          </span>
                        </div>

                        {PROGRESSION.bedUpgrades
                          .filter((b) => b.level > 1)
                          .map((bed) => {
                            const owned = state.bedLevel >= bed.level;
                            const isCurrent = state.bedLevel === bed.level;
                            const price = gameStore.getUpgradePrice(bed);
                            return (
                              <div
                                key={`bed_${bed.level}`}
                                className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${
                                  isCurrent
                                    ? 'bg-[#E9F4EC] border-[#4E7A5B]'
                                    : 'bg-[#FFFDF8] border-[#4A3123]/12'
                                }`}
                              >
                                {bed.imageUrl && (
                                  <div className="w-14 h-14 rounded-lg bg-white border border-[#4A3123]/10 overflow-hidden shrink-0 flex items-center justify-center p-1">
                                    <img
                                      src={bed.imageUrl}
                                      alt={bed.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold truncate flex items-center gap-1">
                                    Lv.{bed.level} {bed.name}
                                    {isCurrent && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0" />
                                    )}
                                  </p>
                                  <p className="text-[11px] text-[#7A543E] leading-snug mt-0.5">
                                    {bed.perks.slice(0, 2).join(' · ')}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={owned}
                                  onClick={() => {
                                    const res = gameStore.upgradeBed(bed.level);
                                    if (!res.ok) gameStore.notify(res.message, 'warning');
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                                    owned
                                      ? 'bg-[#D6CFC5] text-[#6D5F52]'
                                      : 'bg-[#4E7A5B] hover:bg-[#3F654B] text-white'
                                  }`}
                                >
                                  {isCurrent
                                    ? 'Terpasang'
                                    : owned
                                      ? 'Dimiliki'
                                      : formatRupiah(price)}
                                </button>
                              </div>
                            );
                          })}
                      </div>

                      {/* Upgrade Laptop */}
                      <div className="space-y-2 pt-2 border-t border-[#4A3123]/12">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-[#6D4832] flex items-center gap-1.5">
                            <Laptop className="w-3.5 h-3.5 text-[#3D6582]" />
                            Upgrade Laptop &amp; Setup
                          </p>
                          <span className="text-[11px] text-[#7A543E]">
                            Lv.{state.laptopLevel} · {gameStore.getActiveLaptopUpgrade().name}
                          </span>
                        </div>

                        {PROGRESSION.laptopUpgrades.map((lap) => {
                          const owned = state.laptopLevel >= lap.level;
                          const isCurrent = state.laptopLevel === lap.level;
                          const price = gameStore.getUpgradePrice(lap);
                          return (
                            <div
                              key={`lap_${lap.level}`}
                              className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${
                                isCurrent
                                  ? 'bg-[#E9F4EC] border-[#4E7A5B]'
                                  : 'bg-[#FFFDF8] border-[#4A3123]/12'
                              }`}
                            >
                              <div className="w-14 h-14 rounded-lg bg-white border border-[#4A3123]/10 overflow-hidden shrink-0 flex items-center justify-center p-1">
                                {lap.imageUrl ? (
                                  <img
                                    src={lap.imageUrl}
                                    alt={lap.name}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <div className="w-full h-full rounded-md bg-[#EEF4F8] flex flex-col items-center justify-center text-[#3D6582]">
                                    <Laptop className="w-6 h-6" />
                                    <span className="text-[9px] font-extrabold mt-0.5">
                                      Lv.{lap.level}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold leading-snug line-clamp-2 flex items-start gap-1">
                                  <span>
                                    Lv.{lap.level} {lap.name}
                                  </span>
                                  {isCurrent && (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0 mt-0.5" />
                                  )}
                                </p>
                                <p className="text-[11px] text-[#7A543E] leading-snug mt-0.5">
                                  {lap.perks.slice(0, 2).join(' · ')}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={owned}
                                onClick={() => {
                                  const res = gameStore.upgradeLaptop(lap.level);
                                  if (!res.ok) gameStore.notify(res.message, 'warning');
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                                  owned
                                    ? 'bg-[#D6CFC5] text-[#6D5F52]'
                                    : 'bg-[#3D6582] hover:bg-[#30536C] text-white'
                                }`}
                              >
                                {isCurrent
                                  ? 'Terpasang'
                                  : owned
                                    ? 'Dimiliki'
                                    : formatRupiah(price)}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* KOSMART TAB 4: FURNITUR KAMAR KOS */
                    <div className="space-y-2.5">
                      <div className="p-2.5 rounded-xl bg-[#F4EFE4] border border-[#4A3123]/15 flex items-start gap-2 text-[10.5px] text-[#5C3D2B]">
                        <Armchair className="w-4 h-4 text-[#B8592A] shrink-0 mt-0.5" />
                        <div className="leading-snug">
                          <p className="font-bold">Dekorasi Kamar Kos (+10 Mood saat beli)</p>
                          <p className="opacity-85">
                            Furnitur langsung masuk ke kamarmu. Pindahkan atau simpan kapan saja
                            lewat <strong>Mode Dekor</strong> di kamar!
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {PROGRESSION.shopItems
                          .filter((i) => i.category === 'furnitur')
                          .map((item) => {
                            const price = gameStore.getItemPrice(item);
                            const discounted = price < item.price;
                            const ownedQty = item.furnitureType
                              ? furnitureOwnedCount(item.furnitureType)
                              : 0;
                            const layerLabel =
                              item.furnitureLayer === 'wall'
                                ? 'Dinding'
                                : item.furnitureLayer === 'rug'
                                  ? 'Karpet'
                                  : item.furnitureLayer === 'chair_back_away'
                                    ? 'Duduk'
                                    : 'Lantai';
                            return (
                              <div
                                key={item.id}
                                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                                  ownedQty > 0
                                    ? 'bg-[#E9F4EC]/75 border-[#4E7A5B]/45'
                                    : 'bg-[#FFFDF8] border-[#4A3123]/12'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-xs font-bold text-[#4A2E1B] truncate">
                                      {item.name}
                                    </p>
                                    <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#EFE0C7] text-[#6D4832] shrink-0">
                                      {layerLabel}
                                    </span>
                                    {ownedQty > 0 && (
                                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#4E7A5B] text-white shrink-0">
                                        Dimiliki {ownedQty > 1 ? `×${ownedQty}` : '✓'}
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
                                    const res = gameStore.buyShopItem(item.id, { online: true });
                                    if (!res.ok) gameStore.notify(res.message, 'warning');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#B8592A] hover:bg-[#9D4A21] text-white text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap"
                                >
                                  {`${formatRupiah(price)}${discounted ? ' ★' : ''}`}
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* APP NAWAJOBS: LOWONGAN KERJA, CV SAYA & STATUS LAMARAN */}
              {tab === 'nawajobs' &&
                (() => {
                  const majorCfg = getMajorDef(state.majorId);
                  const isTataBoga = state.majorId === 'tata_boga';
                  const majorListings: JobListingConfig[] = getJobListingsForMajor(state.majorId);
                  const allApps = gameStore.getJobApplicationsMap();
                  const majorApps = majorListings
                    .map((l) => allApps[l.jobId])
                    .filter((a): a is NonNullable<typeof a> => Boolean(a));
                  const jobApp = isTataBoga
                    ? gameStore.getJobApplication()
                    : majorApps.find((a) => a.status === 'interview_ready') ||
                      majorApps.find((a) => a.status === 'hired_pending') ||
                      majorApps.find((a) => a.status === 'applied') ||
                      majorApps.find((a) => a.status === 'hired') ||
                      majorApps[0] ||
                      null;
                  const activeListing =
                    (jobApp?.jobId ? majorListings.find((l) => l.jobId === jobApp.jobId) : undefined) ||
                    (isTataBoga ? majorListings.find((l) => l.venue === jobApp?.location) : undefined);
                  const activeInterviewerName =
                    activeListing?.interviewerNpcId === 'hendra'
                      ? 'Pak Hendra'
                      : activeListing?.interviewerNpcId === 'jessyln'
                        ? 'Jessyln'
                        : 'Bang Tegar';
                  const activeVenueName = activeListing?.workplaceName || 'Nawa Corp';
                  const activeRoleName = activeListing?.title || 'Lowongan';
                  const activeCardTitle = activeListing
                    ? `${activeListing.title} — ${activeListing.workplaceName}`
                    : `${activeRoleName} — ${activeVenueName}`;
                  const isPhase3Unlocked = state.phase >= 3 || state.graduated;
                  const ipkPoints = computeChefIpkScore(state);
                  const shiftHistory = Array.isArray(state.completedShiftHistory)
                    ? state.completedShiftHistory
                    : [];

                  const statusMeta = !jobApp
                    ? {
                        label: 'Belum Ada Lamaran',
                        pill: 'bg-[#EFE0C7] text-[#6D4832] border-[#4A3123]/15',
                        desc: 'Pilih 1 lowongan di tab Lowongan lalu klik Kirim CV untuk memulai proses rekrutmen 3 hari.',
                      }
                    : jobApp.status === 'applied'
                      ? {
                          label: 'Menunggu Interview Besok',
                          pill: 'bg-[#E5F0FA] text-[#1E4F7A] border-[#3B73A8]/35',
                          desc: `CV kamu untuk ${activeCardTitle} sedang direview ${activeInterviewerName}. Tidur / lanjut ke hari berikutnya untuk membuka jadwal interview!`,
                        }
                      : jobApp.status === 'interview_ready'
                        ? {
                            label: 'Siap Interview Hari Ini',
                            pill: 'bg-[#FFF3CC] text-[#9A5B06] border-[#E5AE3C]/55',
                            desc: `${activeInterviewerName} sudah menunggu untuk sesi Interview ${activeCardTitle}. Bisa mulai langsung dari sini atau temui ${activeInterviewerName} di lokasi!`,
                          }
                        : jobApp.status === 'hired_pending'
                          ? {
                              label: 'Lolos — Mulai Kerja Besok',
                              pill: 'bg-[#E5F4E9] text-[#2F6842] border-[#4E7A5B]/35',
                              desc: `Selamat! Kamu diterima sebagai ${activeRoleName} di ${activeVenueName}. Istirahat dulu—hari pertama kerja resmi dimulai besok!`,
                            }
                          : jobApp.status === 'hired'
                            ? {
                                label: 'Diterima / Aktif',
                                pill: 'bg-[#DFF2E5] text-[#235734] border-[#3C7A52]/40',
                                desc: `Kamu aktif sebagai ${activeRoleName} di ${activeVenueName} · ${activeListing?.scheduleLabel || 'cek jadwal lokasi'}. Datangi lokasi untuk bekerja!`,
                              }
                            : {
                                label: 'Ditolak',
                                pill: 'bg-[#FBE7E4] text-[#9A3024] border-[#C85343]/35',
                                desc: `Lamaran ${activeRoleName} di ${activeVenueName} belum lolos (butuh skor ≥ ${CHEF_INTERVIEW_PASS_THRESHOLD}/100). Posisi tersebut cooldown 2 hari, tapi kamu bisa mencoba lowongan lainnya!`,
                              };

                  return (
                    <div className="space-y-3">
                      {/* Sub-tab navigation */}
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EFE0C7]">
                        {(
                          [
                            { id: 'lowongan', label: 'Lowongan' },
                            { id: 'cv', label: 'CV Saya' },
                            { id: 'status', label: 'Status' },
                          ] as const
                        ).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              setNawaJobsSubTab(st.id);
                            }}
                            className={`relative py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                              nawaJobsSubTab === st.id
                                ? 'bg-[#1E4F7A] text-white shadow-xs'
                                : 'text-[#5C3D2B] hover:bg-white/40'
                            }`}
                          >
                            {st.label}
                            {st.id === 'status' &&
                              (jobApp?.status === 'interview_ready' ||
                                jobApp?.status === 'hired_pending') && (
                                <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-[#FBBF24] align-middle" />
                              )}
                          </button>
                        ))}
                      </div>

                      {/* TAB 1: LOWONGAN */}
                      {nawaJobsSubTab === 'lowongan' && (
                        <div className="space-y-2.5">
                          <div className="p-3 rounded-2xl bg-gradient-to-br from-[#1E4F7A] to-[#13324F] text-white shadow-sm flex items-center gap-2.5">
                            <div className="w-11 h-11 rounded-xl overflow-hidden border-2 border-white/30 bg-[#EFE0C7] shrink-0">
                              <img
                                src={
                                  isTataBoga
                                    ? './assets/characters/portraits/tegar_happy.png'
                                    : './assets/characters/portraits/hendra_neutral.png'
                                }
                                alt={isTataBoga ? 'Bang Tegar' : 'Pak Hendra'}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#93C5FD]">
                                NawaJobs Portal · Rekrutmen 3 Hari
                              </p>
                              <p className="text-xs font-extrabold leading-snug">
                                Kirim CV (Hari 0) → Interview (H+1) → Mulai Kerja (H+2)
                              </p>
                              <p className="text-[10px] text-[#DBEAFE] mt-0.5">
                                Bobot seleksi: Interview 70% + IPK 30% (Lulus ≥ {CHEF_INTERVIEW_PASS_THRESHOLD}/100)
                              </p>
                            </div>
                          </div>

                          {!isPhase3Unlocked && (
                            <div className="p-2.5 rounded-xl bg-[#FFF5D6] border border-[#E5AE3C]/55 text-[11px] text-[#8A510A] font-bold flex items-center gap-1.5">
                              <span>🔒</span>
                              <span>Terkunci — Lulus Kuliah Dulu (Terbuka di Fase 3)</span>
                            </div>
                          )}

                          {(() => {
                            const majorListings: JobListingConfig[] = getJobListingsForMajor(state.majorId);
                            if (majorListings.length === 0) {
                              return (
                                <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-extrabold text-[#4A2E1B]">
                                      Lowongan Jurusan {majorCfg.name}
                                    </p>
                                    <span className="px-2 py-0.5 rounded-full bg-[#EFE3CE] text-[#6D4832] text-[9.5px] font-bold whitespace-nowrap">
                                      {isPhase3Unlocked ? 'Segera Hadir' : 'Preview'}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#6D4832] leading-relaxed">
                                    Lowongan interview khusus <strong>{majorCfg.name}</strong> akan
                                    ditambahkan berikutnya. Saat ini kamu tetap bisa mengambil jalur
                                    kerja jurusanmu langsung di Kantor Nawa Corp / Klinik / Studio!
                                  </p>
                                </div>
                              );
                            }

                            const allApps = gameStore.getJobApplicationsMap();
                            const seniRank =
                              state.majorId === 'seni_desain'
                                ? getSeniCareerRank(state.seniTotalShifts || 0)
                                : null;
                            const bogaRank = isTataBoga
                              ? getBogaCareerRank(state.bogaTotalShifts || 0)
                              : null;
                            const kantorRank =
                              !isTataBoga && state.majorId !== 'seni_desain'
                                ? getCareerRank(state.careerLevel)
                                : null;

                            return (
                              <div className="space-y-2.5">
                                {majorListings.map((listing) => {
                                  const app = allApps[listing.jobId] || null;
                                  const cooldown = isTataBoga && listing.venue && (listing.venue === 'kantin' || listing.venue === 'kafe')
                                    ? gameStore.getLocationCooldownDaysLeft(listing.venue)
                                    : gameStore.getJobListingCooldownDaysLeft(listing.jobId);
                                  const isHiredHere = app?.status === 'hired';
                                  const isPendingHere =
                                    app?.status === 'applied' ||
                                    app?.status === 'interview_ready' ||
                                    app?.status === 'hired_pending';
                                  const hasActiveOtherTataBoga =
                                    isTataBoga &&
                                    Boolean(jobApp) &&
                                    jobApp?.location !== listing.venue &&
                                    (jobApp?.status === 'applied' ||
                                      jobApp?.status === 'interview_ready' ||
                                      jobApp?.status === 'hired_pending');
                                  const canApply =
                                    isPhase3Unlocked &&
                                    !isHiredHere &&
                                    !isPendingHere &&
                                    !hasActiveOtherTataBoga &&
                                    cooldown <= 0;

                                  const interviewerLabel =
                                    listing.interviewerNpcId === 'hendra'
                                      ? 'Pak Hendra'
                                      : listing.interviewerNpcId === 'jessyln'
                                        ? 'Jessyln'
                                        : 'Bang Tegar';
                                  const isKantorListing = listing.jobId === 'kantor_junior_specialist';
                                  const displaySalary = bogaRank
                                    ? bogaRank.dailyBasePay
                                    : seniRank
                                      ? seniRank.dailyBasePay
                                      : isKantorListing && kantorRank
                                        ? kantorRank.dailyBasePay
                                        : listing.baseSalary;

                                  let btnLabel = 'Kirim CV';
                                  if (!isPhase3Unlocked) btnLabel = 'Terkunci (Fase 3)';
                                  else if (isHiredHere) btnLabel = 'Aktif Bekerja Di Sini';
                                  else if (app?.status === 'applied')
                                    btnLabel = 'CV Terkirim · Interview Besok';
                                  else if (app?.status === 'interview_ready')
                                    btnLabel = 'Siap Interview Hari Ini';
                                  else if (app?.status === 'hired_pending')
                                    btnLabel = 'Lolos · Mulai Besok';
                                  else if (hasActiveOtherTataBoga) btnLabel = 'Lamaran Lain Berjalan';
                                  else if (cooldown > 0) btnLabel = `Cooldown ${cooldown} Hari`;

                                  return (
                                    <div
                                      key={listing.jobId}
                                      className={`p-3 rounded-2xl border-2 space-y-2 shadow-xs ${
                                        isHiredHere
                                          ? 'bg-[#F0FAF3] border-[#4E7A5B]/55'
                                          : isPendingHere
                                            ? 'bg-[#FFFBF0] border-[#D9822B]/55'
                                            : 'bg-[#FFFDF8] border-[#4A3123]/15'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2 min-w-0">
                                          <div
                                            className={`w-8 h-8 rounded-xl ${listing.accentBg} text-white flex items-center justify-center shrink-0 mt-0.5`}
                                          >
                                            {isTataBoga ? (
                                              <ChefHat className="w-4 h-4" />
                                            ) : state.majorId === 'seni_desain' ? (
                                              <Palette className="w-4 h-4" />
                                            ) : (
                                              <Briefcase className="w-4 h-4" />
                                            )}
                                          </div>
                                          <div className="min-w-0">
                                            <p className="text-xs font-extrabold text-[#3E2414] leading-tight">
                                              {listing.title} — {listing.workplaceName}
                                            </p>
                                            <p className="text-[10.5px] text-[#7A543E] leading-snug mt-0.5">
                                              {listing.subtitle}
                                            </p>
                                          </div>
                                        </div>
                                        <span className="text-[11px] font-extrabold text-[#2F6842] bg-[#E5F4E9] px-2 py-0.5 rounded-lg whitespace-nowrap shrink-0 tabular-nums">
                                          Rp{Math.round(displaySalary / 1000)}rb/{isKantorListing ? 'hari' : 'shift'}
                                        </span>
                                      </div>

                                      <div className="text-[10px] text-[#6D4832] bg-[#F5ECDC] rounded-xl px-2.5 py-1.5 space-y-0.5">
                                        <p className="font-bold">🕒 {listing.scheduleLabel}</p>
                                        <p>{listing.gameplayHint}</p>
                                        <p className="text-[9.5px] text-[#7A543E]">
                                          Pewawancara: <strong>{interviewerLabel}</strong>
                                          {listing.hasTip ? ' · +Bonus/Tip Kinerja' : ''}
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        {app?.status === 'interview_ready' ? (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              soundFX.tap();
                                              onClose();
                                              if (
                                                isTataBoga &&
                                                (listing.venue === 'kantin' || listing.venue === 'kafe')
                                              ) {
                                                onOpenChefInterview?.(listing.venue);
                                              } else {
                                                onOpenJobInterview?.(listing.jobId);
                                              }
                                            }}
                                            className="w-full py-2 px-3 rounded-xl bg-[#C96B36] hover:bg-[#B25A28] active:scale-[0.98] text-white text-xs font-extrabold shadow-xs transition-transform"
                                          >
                                            Mulai Interview {interviewerLabel}
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            disabled={!canApply}
                                            onClick={() => {
                                              soundFX.tap();
                                              const res = gameStore.applyForJob(listing.jobId);
                                              if (res.ok) {
                                                gameStore.saveToStorage();
                                                setNawaJobsSubTab('status');
                                              } else {
                                                gameStore.notify(res.message, 'warning');
                                              }
                                            }}
                                            className={`w-full py-2 px-3 rounded-xl text-xs font-extrabold transition-transform ${
                                              canApply
                                                ? 'bg-[#1E4F7A] hover:bg-[#173E61] active:scale-[0.98] text-white shadow-xs'
                                                : 'bg-[#D8CBB8] text-[#7A6A5B] cursor-not-allowed'
                                            }`}
                                          >
                                            {btnLabel}
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </div>
                      )}

                      {/* TAB 2: CV SAYA */}
                      {nawaJobsSubTab === 'cv' && (
                        <div className="space-y-2.5">
                          <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-2.5 shadow-xs">
                            <div className="flex items-center justify-between gap-2 border-b border-[#4A3123]/10 pb-2">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#1E4F7A]">
                                  Curriculum Vitae · Otomatis
                                </p>
                                <p className="text-sm font-extrabold text-[#3E2414]">
                                  {state.playerName}
                                </p>
                                <p className="text-[11px] text-[#7A543E]">
                                  {majorCfg.name} ·{' '}
                                  {state.graduated
                                    ? `Lulus (${state.graduationTitle || 'Sarjana'})`
                                    : `Semester ${getAcademicProgress(state.classesAttended).currentSemester} · Fase ${state.phase}`}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-[9.5px] font-bold uppercase text-[#7A543E] block">
                                  IPK Kumulatif
                                </span>
                                <span className="text-lg font-extrabold text-[#1E4F7A] tabular-nums">
                                  {state.ipk.toFixed(2)}
                                </span>
                              </div>
                            </div>

                            {/* Proyeksi Poin IPK */}
                            <div className="p-2.5 rounded-xl bg-[#F3F8FC] border border-[#3B73A8]/25 space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-bold text-[#1E4F7A]">
                                <span>Bobot IPK Seleksi (30%)</span>
                                <span className="tabular-nums">
                                  {ipkPoints.toFixed(1)} / 30.0 poin
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#DCE9F5] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#27689E] to-[#34A853]"
                                  style={{ width: `${Math.min(100, (ipkPoints / 30) * 100)}%` }}
                                />
                              </div>
                              <p className="text-[10px] text-[#4C6882] leading-snug">
                                {state.ipk >= 3.2
                                  ? 'IPK kuat! Cukup jawab akurat di interview untuk tembus skor ≥ 72/100.'
                                  : 'IPK agak tipis—kamu butuh jawaban interview yang sangat tepat agar total skor ≥ 72/100.'}
                              </p>
                            </div>

                            {/* Riwayat Shift */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <p className="text-[11px] font-extrabold text-[#4A2E1B]">
                                  Riwayat Pengalaman Shift
                                </p>
                                <span className="text-[10px] font-bold text-[#7A543E]">
                                  Total: {Math.max(shiftHistory.length, state.careerTotalShifts)} shift
                                </span>
                              </div>
                              {shiftHistory.length === 0 ? (
                                <p className="text-[10.5px] text-[#8A6B52] bg-[#F6EFE2] rounded-xl p-2.5">
                                  Belum ada riwayat shift tercatat di CV. Ambil shift di Warteg, Kafe, atau Kantin untuk memperkaya pengalamanmu!
                                </p>
                              ) : (
                                <div className="space-y-1 max-h-[160px] overflow-y-auto pr-0.5">
                                  {shiftHistory.slice(0, 8).map((item, idx) => (
                                    <div
                                      key={`${item.jobId}-${item.day}-${idx}`}
                                      className="px-2.5 py-1.5 rounded-xl bg-[#F6EFE2] border border-[#4A3123]/10 flex items-center justify-between gap-2 text-[10.5px]"
                                    >
                                      <div className="min-w-0">
                                        <p className="font-bold text-[#3E2414] truncate">
                                          {item.jobName}
                                        </p>
                                        <p className="text-[9.5px] text-[#7A543E]">
                                          {item.venue} · Hari {item.day}
                                        </p>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <span className="font-extrabold text-[#2F6842] block tabular-nums">
                                          +{formatCompactRupiah(item.pay)}
                                        </span>
                                        {item.grade && (
                                          <span className="text-[9.5px] font-bold text-[#9A5B06]">
                                            Nilai {item.grade}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 3: STATUS LAMARAN */}
                      {nawaJobsSubTab === 'status' && (
                        <div className="space-y-2.5">
                          <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/15 space-y-3 shadow-xs">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A543E]">
                                  Status Lamaran Aktif
                                </p>
                                <p className="text-xs font-extrabold text-[#3E2414] mt-0.5">
                                  {jobApp ? activeCardTitle : 'Belum Melamar'}
                                </p>
                              </div>
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${statusMeta.pill}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>

                            <p className="text-[11px] text-[#5C3D2B] leading-relaxed">
                              {statusMeta.desc}
                            </p>

                            {/* 3-Day Recruitment Progress Bar */}
                            {jobApp && (
                              <div className="grid grid-cols-3 gap-1.5 pt-1">
                                {(
                                  [
                                    {
                                      step: 'Hari 0',
                                      title: 'Kirim CV',
                                      done: true,
                                      active: jobApp.status === 'applied',
                                    },
                                    {
                                      step: 'H+1',
                                      title: 'Interview',
                                      done:
                                        jobApp.status === 'hired_pending' ||
                                        jobApp.status === 'hired',
                                      active: jobApp.status === 'interview_ready',
                                      failed: jobApp.status === 'rejected',
                                    },
                                    {
                                      step: 'H+2',
                                      title: 'Mulai Kerja',
                                      done: jobApp.status === 'hired',
                                      active: jobApp.status === 'hired_pending',
                                    },
                                  ] as Array<{
                                    step: string;
                                    title: string;
                                    done: boolean;
                                    active: boolean;
                                    failed?: boolean;
                                  }>
                                ).map((s) => (
                                  <div
                                    key={s.step}
                                    className={`p-2 rounded-xl border text-center ${
                                      s.failed
                                        ? 'bg-[#FBE7E4] border-[#C85343]/45 text-[#9A3024]'
                                        : s.done
                                          ? 'bg-[#E5F4E9] border-[#4E7A5B]/45 text-[#2F6842]'
                                          : s.active
                                            ? 'bg-[#FFF5D6] border-[#E5AE3C]/65 text-[#8A510A]'
                                            : 'bg-[#F6EFE2] border-[#4A3123]/10 text-[#9B826E]'
                                    }`}
                                  >
                                    <div className="text-[9.5px] font-extrabold uppercase">
                                      {s.step}
                                    </div>
                                    <div className="text-[10.5px] font-bold leading-tight mt-0.5">
                                      {s.title}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Last Interview Score Breakdown */}
                            {jobApp && typeof jobApp.lastScore === 'number' && (
                              <div className="p-2.5 rounded-xl bg-[#F5ECDC] border border-[#4A3123]/12 space-y-1 text-[10.5px]">
                                <p className="font-extrabold text-[#4A2E1B]">
                                  Hasil Seleksi Terakhir
                                </p>
                                <div className="flex justify-between text-[#6D4832]">
                                  <span>Interview (70%)</span>
                                  <span className="font-bold tabular-nums">
                                    {(jobApp.lastInterviewScore ?? 0).toFixed(1)} / 70
                                  </span>
                                </div>
                                <div className="flex justify-between text-[#6D4832]">
                                  <span>Bobot IPK (30%)</span>
                                  <span className="font-bold tabular-nums">
                                    {(jobApp.lastIpkScore ?? 0).toFixed(1)} / 30
                                  </span>
                                </div>
                                <div className="flex justify-between font-extrabold text-[#3E2414] border-t border-[#4A3123]/15 pt-1">
                                  <span>Total Skor (Syarat ≥ {CHEF_INTERVIEW_PASS_THRESHOLD})</span>
                                  <span
                                    className={`tabular-nums ${
                                      jobApp.lastScore >= CHEF_INTERVIEW_PASS_THRESHOLD
                                        ? 'text-[#2F6842]'
                                        : 'text-[#B84A39]'
                                    }`}
                                  >
                                    {jobApp.lastScore.toFixed(1)} / 100
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Action Button */}
                            {jobApp?.status === 'interview_ready' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFX.tap();
                                  onClose();
                                  if (
                                    isTataBoga &&
                                    (jobApp.location === 'kantin' || jobApp.location === 'kafe')
                                  ) {
                                    onOpenChefInterview?.(jobApp.location);
                                  } else if (activeListing) {
                                    onOpenJobInterview?.(activeListing.jobId);
                                  }
                                }}
                                className="w-full py-2.5 px-3 rounded-xl bg-[#C96B36] hover:bg-[#B25A28] active:scale-[0.98] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-transform"
                              >
                                {isTataBoga ? (
                                  <ChefHat className="w-4 h-4 shrink-0" />
                                ) : (
                                  <Palette className="w-4 h-4 shrink-0" />
                                )}
                                <span>Mulai Interview {activeInterviewerName} Sekarang</span>
                              </button>
                            ) : !jobApp || jobApp.status === 'rejected' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFX.tap();
                                  setNawaJobsSubTab('lowongan');
                                }}
                                className="w-full py-2 px-3 rounded-xl bg-[#1E4F7A] hover:bg-[#173E61] text-white text-xs font-extrabold"
                              >
                                {jobApp?.status === 'rejected'
                                  ? 'Lihat Lowongan Cabang Lain'
                                  : 'Pilih Lowongan Sekarang'}
                              </button>
                            ) : null}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
            </div>

            {/* Bottom App Dock (4 Main Apps: Wasap, Peta, Sanajek, KosMart) + Home Indicator */}
            <div
              className={`sak-phone-dock relative z-10 px-2 pt-2 pb-1.5 shrink-0 ${
                tab === 'home'
                  ? 'mx-2.5 mb-2 rounded-[26px] bg-white/20 backdrop-blur-[10px] border border-white/25 shadow-lg'
                  : 'bg-[#EFE3CE]/95 backdrop-blur-xs border-t border-[#4A3123]/12'
              }`}
            >
              {tab === 'home' ? (
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      {
                        id: 'wasap',
                        label: 'Wasap',
                        icon: MessageSquare,
                        badge: unreadCount,
                        iconBg: 'from-[#34A853] to-[#1E7E45]',
                      },
                      {
                        id: 'peta',
                        label: 'Peta',
                        icon: MapIcon,
                        badge: 0,
                        iconBg: 'from-[#3F8B6B] to-[#215740]',
                      },
                      {
                        id: 'sanajek',
                        label: 'Sanajek',
                        icon: Bike,
                        badge: 0,
                        iconBg: 'from-[#22A45A] to-[#156C3B]',
                      },
                      {
                        id: 'toko',
                        label: 'KosMart',
                        icon: ShoppingBag,
                        badge: pendingOnlineOrders.length,
                        iconBg: 'from-[#DF6E38] to-[#B4461E]',
                      },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          soundFX.tap();
                          setActiveChatNpc(null);
                          if (item.id === 'wasap') setWasapSubTab('chat');
                          if (item.id === 'toko') setShopFilter('outfit');
                          setTab(item.id);
                        }}
                        className="flex flex-col items-center justify-center gap-0.5 py-0.5 active:scale-95 transition-transform"
                        title={item.label}
                      >
                        <span
                          className={`relative w-[48px] h-[48px] rounded-[15px] bg-gradient-to-b ${item.iconBg} text-white flex items-center justify-center shadow-[0_5px_12px_rgba(0,0,0,0.35)] ring-1 ring-white/25`}
                        >
                          <Icon className="w-5 h-5" />
                          {item.badge > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E0463A] text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#FFF8EC]">
                              {item.badge}
                            </span>
                          )}
                        </span>
                        <span className="text-[9.5px] font-bold text-white leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="pt-0.5 pb-0.5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      setActiveChatNpc(null);
                      setTab('home');
                    }}
                    aria-label="Kembali ke beranda HP"
                    title="Ketuk untuk kembali ke beranda HP"
                    className="w-28 h-1.5 rounded-full bg-[#4A3123]/35 hover:bg-[#4A3123]/60 transition-colors"
                  />
                </div>
              )}
            </div>
            {tab === 'home' && (
              <div className="relative z-10 pb-2 -mt-0.5 flex justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    onClose();
                  }}
                  aria-label="Tutup HP"
                  title="Ketuk untuk menutup HP"
                  className="w-28 h-1.5 rounded-full bg-white/70 hover:bg-white transition-colors shadow-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
