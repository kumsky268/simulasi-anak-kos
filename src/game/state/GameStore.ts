import dialoguesRaw from '../data/dialogues.json';
import familyArcRaw from '../data/family_arc.json';
import dailyGoalsConfigRaw from '../data/daily_goals.json';
import academicAndEndingRaw from '../data/academic_and_ending.json';
import interiorsRaw from '../data/interiors.json';
import {
  CAMPUS_INTERIOR_CONFIG,
  resolveCampusWorldPoint,
  type CampusRoomId,
} from '../data/campusInteriorConfig';
import {
  getActiveClassroomConfig,
  getHealthPracticumDifficultyForSemester,
  getHealthPracticumMinSemester,
  getHealthPracticumModuleTitle,
  getHealthPracticumWeekSchedule,
  getMajorDef,
  getScheduledHealthPracticumModule,
  isHealthPracticumDifficultyUnlocked,
  isScheduledHealthPracticumDay,
  normalizeMajorId,
  type HealthPracticumWeekSchedule,
} from '../data/majors';
import npcsRaw from '../data/npcs.json';
import { getJobListingById, getJobListingForVenue } from '../data/jobInterview';
import {
  pickOfficeMiniGameEngine,
  pickOfficeSessionEngineFromPool,
  type OfficeMiniGameEngineId,
  type OfficeSessionEngineId,
} from '../data/officeMiniGames';
import progressionRaw from '../data/progression.json';
import recipesRaw from '../data/recipes.json';
import {
  canTriggerRetnoCareMoment,
  getNextDayUnlockDayMap,
} from '../systems/NpcStorySystem';
import {
  hasRichConversationBank,
  pickNextNpcConversation,
  type ResolvedConversationChoice,
  type ResolvedNpcConversation,
} from '../systems/NpcConversationSystem';
import {
  DATE_SPOT_TELEPORT_CONFIG,
  NPC_AUTO_CONFESS_AFFINITY,
  NPC_AUTO_CONFESS_COOLDOWN_DAYS,
  datePaymentPreference,
  getNpcAutoConfessScript,
  resolveDatePaymentReaction,
  type DatePayOption,
  type DateSpotTeleportConfig,
} from '../data/romanceConfig';
import {
  DURIAN_HATERS,
  DURIAN_HUNT_SPOTS,
  DURIAN_LOVERS,
  DURIAN_PARTICIPANTS,
  getCalendarDateFromTotalDays,
  getCalendarDayKey,
  getEventsForCalendarDate,
  getSeasonPhase,
  isHutNawasenaDiscountDay,
  isRainyDayForSeason,
  isSameCalendarDate,
  rollDurianNpcScores,
  type CalendarDateInfo,
  type MonthlyCalendarEventConfig,
} from '../data/calendarEvents';
import type {
  ActiveInteraction,
  AffinityLevel,
  BagUpgradeConfig,
  CalendarDate,
  CalendarMonth,
  CharacterAppearance,
  DailyGoalKind,
  DialogueCondition,
  DialogueEffect,
  DialogueMood,
  DialogueNode,
  Direction,
  GameState,
  Gender,
  GenderTextEntry,
  HealthPracticumBestRecord,
  HealthPracticumDifficulty,
  HealthPracticumGrade,
  HealthPracticumMode,
  HealthPracticumResult,
  JobApplicationLocation,
  JobApplicationState,
  JobConfig,
  KosEventChoice,
  KosTier,
  KosTierConfig,
  LifePhase,
  LocationConfig,
  LocationId,
  MajorId,
  NpcConfig,
  NpcDialogueEntry,
  NpcExpression,
  NpcScheduleSlot,
  OutfitId,
  PaymentMethod,
  PlacedFurniture,
  RecipeConfig,
  RoomUpgradeConfig,
  ShopItem,
  UpgradeLevel,
  WalletSource,
  WalletTransaction,
  WasapMessage,
} from '../types';
import { soundFX } from '../audio/SoundFX';
import {
  HYGIENE_BATHROOM_TEXT,
  pickNpcHygieneReaction,
} from '../systems/HygieneHelper';
import {
  pickContextualBanter,
  pickMicroChoice,
  type MicroChoiceEntry,
  type MicroChoiceOption,
} from '../systems/LivingDialogueHelper';
import {
  normalizePlayerAppearance,
  STARTER_PAPER_DOLL_OUTFIT_IDS,
} from '../art/PaperDollSprites';
import {
  generateDailyGoals,
  getHangoutTemplate,
  getKosEventById,
  KOS_LIFE_EVENTS,
} from '../data/kosEvents';
import { SaveManager, type SaveSlotId } from '../../utils/SaveManager';

export interface MiniGamePerformance {
  grade: 'A' | 'B' | 'C' | 'D';
  scoreLabel: string;
  customTotalPay?: number;
  customBonusPay?: number;
  customMoodBonus?: number;
  bonusAffinities?: Record<string, number>;
  // Kuliah IT (S1 Teknik Informatika) structured grading fields
  classBaseGrade?: number;
  classFinalGrade?: number;
  classLateMinutes?: number;
  classLatePenalty?: number;
  classRendiBonus?: number;
  classPerfectWin?: boolean;
  classSkipped?: boolean;
  // Nawa Corp 2-session office minigame metadata
  officeEngine?: OfficeSessionEngineId;
  rawScore?: number;
}

export type OfficeShiftSession = 'morning' | 'break' | 'afternoon' | 'closed';

export function getCurrentOfficeSession(hour: number): OfficeShiftSession {
  if (hour >= 8 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 13) return 'break';
  if (hour >= 13 && hour < 17) return 'afternoon';
  return 'closed';
}

export const PLAYER_MAJOR = 'S1 Teknik Informatika (IT)';
export const CLASS_ON_TIME_MINUTES = 8 * 60 + 15; // 08:15 = 495 menit sejak 00:00 (toleransi 15 menit)
export const OFFICE_START_HOUR = 8; // 08:00
export const OFFICE_END_HOUR = 17; // 17:00
export const OFFICE_ON_TIME_MINUTES = 8 * 60 + 5; // 08:05 (toleransi 5 menit)
export const TOTAL_SEMESTERS = 8;
export const MEETINGS_PER_SEMESTER = 8;
export const TOTAL_CLASSES_TO_GRADUATE = TOTAL_SEMESTERS * MEETINGS_PER_SEMESTER; // 64
export const ALPA_SCORE = 0;
export const REMEDIAL_SCORE_CAP = 3.2;
export const REMEDIAL_MAX_ATTEMPTS = 1;
export const REMEDIAL_FEE = 0;
export const SMARTPHONE_UTILITY_ADMIN_FEE = 2000;

export type DateSpotId = 'kafe' | 'warkop' | 'taman';

export interface DateSpotDef {
  id: DateSpotId;
  name: string;
  subtitle: string;
  cost: number;
  moodGain: number;
  energyGain: number;
  hungerGain: number;
  getDialogue: (partnerName: string, playerName: string) => string;
}

export {
  DATE_SPOT_TELEPORT_CONFIG,
  NPC_AUTO_CONFESS_AFFINITY,
  NPC_AUTO_CONFESS_COOLDOWN_DAYS,
  datePaymentPreference,
  getNpcAutoConfessScript,
  type DatePayOption,
  type DateSpotTeleportConfig,
};

export interface ActiveDateSession {
  npcId: string;
  spotId: DateSpotId;
  locationId: LocationId;
  mcSpawn: { x: number; y: number; dir: Direction };
  partnerSpawn: { x: number; y: number; dir: Direction };
  /** True selama dialog/pembayaran kencan berlangsung (patroli NPC dinonaktifkan). */
  inDialog: boolean;
  /** True setelah kencan & pembayaran selesai dieksekusi. */
  completed: boolean;
}

/** Referensi runtime non-persisten agar getNpcsInLocation bisa menempatkan pasangan di lokasi kencan tanpa mencemari save file. */
let activeDateSessionRef: ActiveDateSession | null = null;

export const DATE_SPOTS: DateSpotDef[] = [
  {
    id: 'kafe',
    name: 'Ngopi di Kafe Kopi Senja',
    subtitle: 'Rp25.000 · Mood +18 · Energi +8 · 1 Jam',
    cost: 25000,
    moodGain: 18,
    energyGain: 8,
    hungerGain: 0,
    getDialogue: (_partnerName, playerName) =>
      `Aroma kopi di Kafe Kopi Senja jadi dua kali lebih enak kalau duduk berdua sama kamu, ${playerName}. Makasih udah ngajak aku ke sini hari ini!`,
  },
  {
    id: 'warkop',
    name: 'Mi Dokdok di Warkop Bang Den',
    subtitle: 'Rp15.000 · Mood +14 · Lapar +28 · 1 Jam',
    cost: 15000,
    moodGain: 14,
    energyGain: 0,
    hungerGain: 28,
    getDialogue: (_partnerName, playerName) =>
      `Haha, kencan makan mi dokdok panas bareng kamu di Warkop Bang Den tuh sederhana tapi paling bikin bahagia, ${playerName}! Perut kenyang, hati ikut hangat!`,
  },
  {
    id: 'taman',
    name: 'Jalan Sore di Gazebo Taman',
    subtitle: 'Gratis · Mood +12 · Energi +10 · 1 Jam',
    cost: 0,
    moodGain: 12,
    energyGain: 10,
    hungerGain: 0,
    getDialogue: (_partnerName, playerName) =>
      `Angin sore di taman adem banget ya, ${playerName}... Nggak perlu tempat mahal, cukup jalan santai sambil ngobrol berdua sama kamu udah bikin aku senang banget!`,
  },
];

export type UtilityTopupId = 'data_hemat' | 'data_bulanan' | 'token_20k' | 'token_50k';

export interface UtilityTopupItem {
  id: UtilityTopupId;
  kind: 'internet' | 'electricity';
  name: string;
  amount: number;
  price: number;
  description: string;
}

export const UTILITY_TOPUP_ITEMS: UtilityTopupItem[] = [
  {
    id: 'data_hemat',
    kind: 'internet',
    name: 'Paket Data Hemat',
    amount: 40,
    price: 20000,
    description: '+40% Kuota Internet',
  },
  {
    id: 'data_bulanan',
    kind: 'internet',
    name: 'Paket Data Bulanan',
    amount: 100,
    price: 45000,
    description: '+100% Kuota Internet (Penuh)',
  },
  {
    id: 'token_20k',
    kind: 'electricity',
    name: 'Token Listrik 20k',
    amount: 45,
    price: 20000,
    description: '+45% Token Listrik Kamar',
  },
  {
    id: 'token_50k',
    kind: 'electricity',
    name: 'Token Listrik 50k',
    amount: 100,
    price: 45000,
    description: '+100% Token Listrik (Penuh)',
  },
];

export const ONLINE_SHOP_SHIPPING_FEE = 12000;
export const MADURA_UTILITY_MARKUP = 1.2;

export function getMaduraUtilityPrice(basePrice: number): number {
  return Math.round((basePrice * MADURA_UTILITY_MARKUP) / 500) * 500;
}

export function hasFreeWifi(locationId: LocationId, _kosTier: KosTier): boolean {
  return (
    locationId === 'kafe' ||
    locationId === 'kantor' ||
    locationId === 'kantor_workspace' ||
    locationId === 'kantor_boss' ||
    locationId === 'kos_tier2' ||
    locationId === 'kos_tier3'
  );
}

export function hasIncludedElectricity(kosTier: KosTier): boolean {
  return kosTier === 3;
}

/**
 * Cuaca hujan sore–malam alami mengikuti 4 fase musim Indonesia
 * (Puncak Hujan 60%, Pancaroba Cerah 25%, Puncak Kemarau 10%, Pancaroba Hujan 45%),
 * pukul 15:00–20:59. Tetap kering di Hari ke-1 untuk pemain baru.
 */
export function isNaturalRainActive(state: GameState): boolean {
  if (!state.started || state.totalDaysPlayed < 2) return false;
  return isRainyDayForSeason(state.totalDaysPlayed) && state.hour >= 15 && state.hour < 21;
}

export interface ShopHoursConfig {
  name: string;
  openHour: number;
  closeHour: number; // exclusive (e.g. 21 means 06:00–20:59)
  label: string;
}

export const SHOP_OPENING_HOURS: Record<string, ShopHoursConfig> = {
  warteg: { name: 'Warteg Pak Joko', openHour: 6, closeHour: 21, label: '06:00–21:00' },
  warkop: { name: 'Warkop Bang Den', openHour: 14, closeHour: 5, label: '14:00–05:00' },
  kafe: { name: 'Kafe Kopi Senja', openHour: 8, closeHour: 22, label: '08:00–22:00' },
  toko_serba_ada: { name: 'Warung Madura', openHour: 0, closeHour: 24, label: 'Buka 24 Jam' },
  kantin_kantor: { name: 'Kantin Kantor', openHour: 8, closeHour: 17, label: '08:00–17:00' },
  ruko_fotokopi: { name: 'Ruko Fotokopi & Print', openHour: 8, closeHour: 20, label: '08:00–20:00' },
};

export function getShopOpenStatus(
  targetId: string,
  hour: number
): { isOpen: boolean; label?: string; message?: string } {
  const cfg = SHOP_OPENING_HOURS[targetId];
  if (!cfg) return { isOpen: true };
  const h = Math.floor(hour);
  const isOpen =
    cfg.closeHour > cfg.openHour
      ? h >= cfg.openHour && h < cfg.closeHour
      : h >= cfg.openHour || h < cfg.closeHour;
  return {
    isOpen,
    label: cfg.label,
    message: isOpen
      ? undefined
      : `${cfg.name} sedang tutup! Jam buka: ${cfg.label}.`,
  };
}

export interface CareerRankConfig {
  level: number;
  title: string;
  dailyBasePay: number;
  nextShiftsNeeded: number | null;
  nextKpiNeeded: number | null;
  description: string;
}

export const CAREER_RANKS: CareerRankConfig[] = [
  {
    level: 1,
    title: 'Junior Specialist',
    dailyBasePay: 180000,
    nextShiftsNeeded: 6,
    nextKpiNeeded: 75,
    description: 'Posisi awal pasca-wisuda. Gaji harian masuk slip gaji tiap Jumat (+bonus IPK).',
  },
  {
    level: 2,
    title: 'Mid-Level Specialist',
    dailyBasePay: 240000,
    nextShiftsNeeded: 14,
    nextKpiNeeded: 80,
    description: 'Dipercaya menangani fitur inti & proyek lintas tim dengan tunjangan lebih tinggi.',
  },
  {
    level: 3,
    title: 'Senior Tech Lead',
    dailyBasePay: 320000,
    nextShiftsNeeded: 24,
    nextKpiNeeded: 85,
    description: 'Memimpin arsitektur produk & review tim IT dengan gaji mingguan besar.',
  },
  {
    level: 4,
    title: 'Co-Founder & Partner',
    dailyBasePay: 420000,
    nextShiftsNeeded: null,
    nextKpiNeeded: null,
    description: 'Puncak karier profesional & kemitraan bisnis mandiri anak rantau!',
  },
];

export function getCareerRank(level: number): CareerRankConfig {
  const clamped = Math.max(1, Math.min(CAREER_RANKS.length, Math.floor(level || 1)));
  return CAREER_RANKS[clamped - 1];
}

export interface SeniCareerRankConfig {
  level: 1 | 2 | 3;
  title: string;
  dailyBasePay: number;
  minShifts: number;
  nextShiftsNeeded: number | null;
  description: string;
}

export const SENI_CAREER_RANKS: SeniCareerRankConfig[] = [
  {
    level: 1,
    title: 'Junior Designer / Illustrator',
    dailyBasePay: 180000,
    minShifts: 0,
    nextShiftsNeeded: 8,
    description: 'Posisi awal lulusan S1 Seni Rupa & Desain di Nawa Corp atau Kafe Kopi Senja.',
  },
  {
    level: 2,
    title: 'Senior Visual Designer',
    dailyBasePay: 240000,
    minShifts: 8,
    nextShiftsNeeded: 16,
    description: 'Berpengalaman menangani brand guideline, moodboard editorial & revisi klien besar.',
  },
  {
    level: 3,
    title: 'Art Director',
    dailyBasePay: 320000,
    minShifts: 16,
    nextShiftsNeeded: null,
    description: 'Puncak karier kreatif! Mengarahkan gaya visual & kualitas artistik lintas proyek.',
  },
];

export function getSeniCareerRank(totalShifts: number): SeniCareerRankConfig {
  const shifts = Math.max(0, Math.floor(totalShifts || 0));
  if (shifts >= 16) return SENI_CAREER_RANKS[2];
  if (shifts >= 8) return SENI_CAREER_RANKS[1];
  return SENI_CAREER_RANKS[0];
}

export interface BogaCareerRankConfig {
  level: 1 | 2 | 3;
  title: string;
  dailyBasePay: number;
  minShifts: number;
  nextShiftsNeeded: number | null;
  description: string;
}

export const BOGA_CAREER_RANKS: BogaCareerRankConfig[] = [
  {
    level: 1,
    title: 'Commis / Junior Cook',
    dailyBasePay: 180000,
    minShifts: 0,
    nextShiftsNeeded: 8,
    description: 'Posisi awal dapur Kantin Nawa Corp atau Kafe Kopi Senja bersama Bang Tegar.',
  },
  {
    level: 2,
    title: 'Chef de Partie',
    dailyBasePay: 240000,
    minShifts: 8,
    nextShiftsNeeded: 16,
    description: 'Kepala seksi dapur yang mengendalikan ritme rush hour & standar rasa konsisten.',
  },
  {
    level: 3,
    title: 'Executive Chef',
    dailyBasePay: 320000,
    minShifts: 16,
    nextShiftsNeeded: null,
    description: 'Puncak karier kuliner! Gaji pokok maksimal di Kantin & Kafe (+Tip & Bonus Bang Tegar).',
  },
];

export function getBogaCareerRank(totalShifts: number): BogaCareerRankConfig {
  const shifts = Math.max(0, Math.floor(totalShifts || 0));
  if (shifts >= 16) return BOGA_CAREER_RANKS[2];
  if (shifts >= 8) return BOGA_CAREER_RANKS[1];
  return BOGA_CAREER_RANKS[0];
}

export function getAcademicProgress(classesAttended: number): {
  completedSemesters: number;
  currentSemester: number;
  nextQ: number;
  isUas: boolean;
  isFinalUas: boolean;
  shortLabel: string;
  fullLabel: string;
} {
  const attended = Math.max(0, Math.min(TOTAL_CLASSES_TO_GRADUATE, classesAttended));
  const completedSemesters = Math.min(TOTAL_SEMESTERS, Math.floor(attended / MEETINGS_PER_SEMESTER));
  const currentSemester =
    attended >= TOTAL_CLASSES_TO_GRADUATE
      ? TOTAL_SEMESTERS
      : Math.floor(attended / MEETINGS_PER_SEMESTER) + 1;
  const nextQ =
    attended >= TOTAL_CLASSES_TO_GRADUATE
      ? MEETINGS_PER_SEMESTER
      : (attended % MEETINGS_PER_SEMESTER) + 1;
  const isUas = attended < TOTAL_CLASSES_TO_GRADUATE && nextQ === MEETINGS_PER_SEMESTER;
  const isFinalUas = attended === TOTAL_CLASSES_TO_GRADUATE - 1;
  const shortLabel = `Smt ${currentSemester} · Q${nextQ}`;
  const fullLabel = `Semester ${currentSemester} · Q${nextQ}${isUas ? ' (UAS)' : ''}`;
  return {
    completedSemesters,
    currentSemester,
    nextQ,
    isUas,
    isFinalUas,
    shortLabel,
    fullLabel,
  };
}

export function calculateLateness(
  hour: number,
  minute: number,
  isFirstClass = false
): {
  lateMinutes: number;
  latePenalty: number;
} {
  if (isFirstClass) {
    return { lateMinutes: 0, latePenalty: 0 };
  }
  const currentTimeInMinutes = Math.floor(hour) * 60 + Math.floor(minute);
  const lateMinutes = Math.max(0, currentTimeInMinutes - CLASS_ON_TIME_MINUTES);
  const latePenalty = Math.min(1.2, Number((lateMinutes * 0.008).toFixed(2)));
  return { lateMinutes, latePenalty };
}

/**
 * Office work schedule: 08:00 - 17:00 (5 min grace to 08:05).
 * Entering late proportionally deducts today's base daily salary (1%..60%).
 */
export function calculateOfficeLateness(
  hour: number,
  minute: number,
  baseDailyPay: number
): {
  lateMinutes: number;
  latePenaltyPct: number;
  deduction: number;
  adjustedBasePay: number;
} {
  const currentMinutes = Math.floor(hour) * 60 + Math.floor(minute);
  const lateMinutes = Math.max(0, currentMinutes - OFFICE_ON_TIME_MINUTES);
  if (lateMinutes <= 0) {
    return { lateMinutes: 0, latePenaltyPct: 0, deduction: 0, adjustedBasePay: baseDailyPay };
  }
  const latePenaltyPct = Math.max(1, Math.min(60, Math.round((lateMinutes / 535) * 100)));
  const rawDeduction = Math.round((baseDailyPay * (latePenaltyPct / 100)) / 1000) * 1000;
  const deduction = Math.max(2000, Math.min(Math.round(baseDailyPay * 0.6), rawDeduction));
  const adjustedBasePay = Math.max(Math.round(baseDailyPay * 0.4), baseDailyPay - deduction);
  return { lateMinutes, latePenaltyPct, deduction, adjustedBasePay };
}

/**
 * Weighted IPK across all recorded classes (Q1..Q7 weight 1, Q8 UAS weight 2).
 */
export function calculateIpk(grades: number[]): number {
  if (!grades.length) return 0;
  let weightedSum = 0;
  let totalWeight = 0;
  grades.forEach((g, idx) => {
    const weight = (idx + 1) % MEETINGS_PER_SEMESTER === 0 ? 2 : 1;
    weightedSum += g * weight;
    totalWeight += weight;
  });
  return totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(2)) : 0;
}

export function calculateSemesterSummaries(grades: number[]): {
  semester: number;
  grades: number[];
  ips: number | null;
  completed: boolean;
  uasGrade: number | null;
}[] {
  const list = [];
  for (let s = 0; s < TOTAL_SEMESTERS; s++) {
    const start = s * MEETINGS_PER_SEMESTER;
    const chunk = grades.slice(start, start + MEETINGS_PER_SEMESTER);
    const ips = chunk.length > 0 ? calculateIpk(chunk) : null;
    const completed = chunk.length >= MEETINGS_PER_SEMESTER;
    const uasGrade = completed ? chunk[MEETINGS_PER_SEMESTER - 1] : null;
    list.push({ semester: s + 1, grades: chunk, ips, completed, uasGrade });
  }
  return list;
}

export function getGraduationPredicate(ipk: number): {
  title: string;
  salaryBonusPct: number;
  parentGiftMoney: number;
} {
  if (ipk >= 3.5) {
    return { title: 'Cumlaude', salaryBonusPct: 20, parentGiftMoney: 250000 };
  }
  if (ipk >= 3.0) {
    return { title: 'Sangat Memuaskan', salaryBonusPct: 10, parentGiftMoney: 0 };
  }
  if (ipk >= 2.5) {
    return { title: 'Memuaskan', salaryBonusPct: 0, parentGiftMoney: 0 };
  }
  return { title: 'Cukup', salaryBonusPct: 0, parentGiftMoney: 0 };
}

function buildCampusLocationFromConfig(roomId: CampusRoomId): LocationConfig {
  const cfg = CAMPUS_INTERIOR_CONFIG[roomId];
  const walkPolygons = cfg.walkPolygonsRel.map((poly) =>
    poly.map((pt) => resolveCampusWorldPoint(cfg, pt.x, pt.y))
  );
  const spawn = resolveCampusWorldPoint(cfg, cfg.spawnRel.x, cfg.spawnRel.y);
  const portals = cfg.doorsRel.map((d) => {
    const p = resolveCampusWorldPoint(cfg, d.relX, d.relY);
    return {
      id: d.id,
      x: p.x,
      y: p.y,
      radius: d.radius,
      label: d.label,
      target: d.target,
      ...(d.spawnX !== undefined ? { spawnX: d.spawnX } : {}),
      ...(d.spawnY !== undefined ? { spawnY: d.spawnY } : {}),
    };
  });
  const hotspotFurniture: PlacedFurniture[] = cfg.propsRel.map((pr) => {
    const p = resolveCampusWorldPoint(cfg, pr.relX, pr.relY);
    return {
      uid: pr.id,
      type: pr.id,
      x: p.x,
      y: p.y,
      layer: 'hotspot',
      label: pr.label,
      action: pr.action,
      ...(pr.footprint ? { footprint: { ...pr.footprint } } : {}),
    };
  });
  const ySortedFurniture: PlacedFurniture[] = (cfg.furnitureRel || []).map((fr) => {
    const { relX, relY, ...rest } = fr;
    const p = resolveCampusWorldPoint(cfg, relX, relY);
    return {
      ...rest,
      x: p.x,
      y: p.y,
      ...(rest.footprint ? { footprint: { ...rest.footprint } } : {}),
    };
  });
  const defaultFurniture: PlacedFurniture[] = [...hotspotFurniture, ...ySortedFurniture];
  return {
    id: cfg.id,
    name: cfg.name,
    subtitle: cfg.subtitle,
    theme: cfg.id,
    bgTextureKey: cfg.bgTextureKey,
    width: cfg.worldWidth,
    height: cfg.worldHeight,
    spawn,
    walkPolygon: walkPolygons[0] || [],
    walkPolygons,
    portals,
    defaultFurniture,
  };
}

export const LOCATIONS: Record<LocationId, LocationConfig> = {
  ...(interiorsRaw.locations as unknown as Record<LocationId, LocationConfig>),
  campus_hallway: buildCampusLocationFromConfig('campus_hallway'),
  campus_classroom: buildCampusLocationFromConfig('campus_classroom'),
  campus_lab: buildCampusLocationFromConfig('campus_lab'),
  campus_tata_boga: buildCampusLocationFromConfig('campus_tata_boga'),
  campus_seni: buildCampusLocationFromConfig('campus_seni'),
};
export const NPCS = npcsRaw.npcs as NpcConfig[];
export const DIALOGUE_CONFIG = dialoguesRaw as {
  settings: { typewriterCharsPerSec: number };
  phoneTutorial: {
    ayahSenderName: string;
    ayahSenderRole: string;
    ayahMessageText: string;
    ayahQuickReplyLabel: string;
    ayahQuickReplyText: string;
    ayahFollowUp: string;
    objectiveText: string;
  };
  nodes: Record<string, DialogueNode>;
};
export const DIALOGUE_NODES = DIALOGUE_CONFIG.nodes;
export const PHONE_TUTORIAL_CONFIG = DIALOGUE_CONFIG.phoneTutorial;
export const DIALOGUE_TYPEWRITER_CPS = DIALOGUE_CONFIG.settings.typewriterCharsPerSec || 48;
export const FAMILY_ARC = familyArcRaw;
export const ACADEMIC_CONFIG = academicAndEndingRaw;
export const RECIPES: RecipeConfig[] = (recipesRaw as { recipes: RecipeConfig[] }).recipes;

/**
 * Menyelesaikan teks dialog yang mendukung variasi gender pemain ('cowok' | 'cewek').
 * Backward compatible: mendukung string biasa, { text, byGender?: { cowok?, cewek? } },
 * maupun { cowok, cewek }.
 */
export function resolveGenderText(
  entry: GenderTextEntry | NpcDialogueEntry | null | undefined,
  playerGender: Gender = 'cowok',
  playerName?: string
): string {
  if (!entry) return '';
  let resolved = '';
  if (typeof entry === 'string') {
    resolved = entry;
  } else {
    const gender: Gender = playerGender === 'cewek' ? 'cewek' : 'cowok';
    const fromByGender = entry.byGender?.[gender];
    if (typeof fromByGender === 'string' && fromByGender.length > 0) {
      resolved = fromByGender;
    } else {
      const direct = entry[gender];
      if (typeof direct === 'string' && direct.length > 0) {
        resolved = direct;
      } else if (typeof entry.text === 'string') {
        resolved = entry.text;
      } else {
        const fallbackOther =
          entry.byGender?.[gender === 'cewek' ? 'cowok' : 'cewek'] ??
          entry[gender === 'cewek' ? 'cowok' : 'cewek'];
        resolved = typeof fallbackOther === 'string' ? fallbackOther : '';
      }
    }
  }
  if (!playerName || !resolved) return resolved;
  const safeName = playerName.trim() || 'Kamu';
  return resolved.replace(/\{playerName\}|\[Nama\]/g, safeName);
}

export function getMajorLabel(majorId?: MajorId): string {
  return getMajorDef(majorId).name;
}

/**
 * Menyesuaikan teks dialog, chat Wasap, notifikasi, dan label UI agar selaras
 * dengan jurusan yang dipilih pemain ('it', 'manajemen', 'komunikasi', dll) secara modular.
 */
export function formatTextForMajor(text: string, majorId?: MajorId): string {
  if (!text || !majorId || majorId === 'it') return text;

  if (majorId === 'kesehatan') {
    const def = getMajorDef('kesehatan');
    return text
      .replace(/Prodi S1 Teknik Informatika/gi, `Prodi ${def.name}`)
      .replace(/S1 Teknik Informatika \(IT\)/gi, def.name)
      .replace(/S1 Teknik Informatika/gi, def.name)
      .replace(/Sarjana Teknik Informatika/gi, def.degreeTitle)
      .replace(/Teknik Informatika/gi, 'Ilmu Kesehatan & Keperawatan')
      .replace(/\bS1 TI\b/g, def.shortLabel)
      .replace(/Kuliah IT/g, 'Kuliah Ilmu Kesehatan')
      .replace(/kuliah IT/g, 'kuliah Ilmu Kesehatan')
      .replace(/Kuliah komputer/g, 'Kuliah Ilmu Kesehatan')
      .replace(/kuliah komputer/g, 'kuliah Ilmu Kesehatan')
      .replace(/jurusan IT/gi, 'jurusan Ilmu Kesehatan')
      .replace(/Dosen Praktikum IT/g, 'Pembimbing Praktikum Klinik')
      .replace(/dosen praktikum IT/g, 'pembimbing praktikum klinik')
      .replace(/praktikum IT/gi, 'praktikum klinik')
      .replace(/Senior IT/gi, 'Senior Tenaga Kesehatan')
      .replace(/kerja di kantor IT/gi, 'bertugas di klinik kesehatan')
      .replace(/kantor IT/gi, 'klinik kesehatan')
      .replace(/tim IT kami/gi, 'tim layanan kesehatan kami')
      .replace(/tim IT/gi, 'tim kesehatan')
      .replace(/Karier IT/gi, 'Karier Kesehatan')
      .replace(/magang IT/gi, 'magang klinik')
      .replace(/Angkatan Pejuang Kode/gi, 'Angkatan Tenaga Kesehatan Nawasena')
      .replace(/perang sama bug/gi, 'kejar hafalan anatomi & kasus klinis')
      .replace(
        /30 repo praktikum yang lupa nge-push file config/gi,
        '30 logbook praktikum klinik yang lupa dicatat tanda vitalnya'
      )
      .replace(/baca stack trace-nya/gi, 'cek ulang riwayat tanda vital pasiennya pelan-pelan')
      .replace(
        /kode yang gampang dibaca tim jauh lebih berharga daripada kode sok ribet/gi,
        'catatan medis yang jelas dan rapi jauh lebih berharga daripada istilah sok rumit'
      )
      .replace(/bukan cuma teknis kodenya/gi, 'termasuk empati dan keselamatan pasiennya')
      .replace(/kendala teknis di sprint/gi, 'kendala koordinasi shift klinis')
      .replace(/alur tiket sprint/gi, 'alur triase & penanganan pasien')
      .replace(/hambatan sprint/gi, 'hambatan jadwal jaga')
      .replace(/info soal sprint/gi, 'info soal jadwal praktikum')
      .replace(/proyek sampingan desain & sistem/gi, 'kegiatan penyuluhan kesehatan & klinik')
      .replace(
        /bug program nggak ketemu sampai subuh/gi,
        'catatan asuhan keperawatan dan hafalan farmakologi belum beres sampai subuh'
      )
      .replace(
        /Semua programmer pasti pernah lewat fase itu/gi,
        'Semua mahasiswa kesehatan pasti pernah lewat fase itu'
      )
      .replace(/error kode dan logika/gi, 'analisis kasus klinis dan dosis obat')
      .replace(/satu "bug" di kepalaku sendiri/gi, 'satu "catatan medis" di kepalaku sendiri')
      .replace(/Progres coding/gi, 'Progres belajar klinis')
      .replace(/latihan coding/gi, 'latihan kasus klinis')
      .replace(/ngoding/gi, 'belajar materi klinis')
      .replace(/coding/gi, 'materi klinis')
      .replace(/commit rutin/gi, 'catat logbook rutin')
      .replace(/kodenya error/gi, 'takarannya meleset')
      .replace(/kode error/gi, 'takaran meleset')
      .replace(/cek repo tugas akhirmu/gi, 'cek draf skripsi keperawatanmu')
      .replace(/Cek Repo/g, 'Cek Logbook')
      .replace(/Pendamping Repo/gi, 'Pendamping Tugas Akhir')
      .replace(/jago debugging/gi, 'teliti cek tanda vital')
      .replace(/debugging/gi, 'evaluasi klinis')
      .replace(/anak IT/gi, 'anak Kesehatan');
  }

  if (majorId === 'tata_boga' || majorId === 'seni_desain') {
    const isBoga = majorId === 'tata_boga';
    const full = isBoga ? 'S1 Tata Boga' : 'S1 Seni Rupa & Desain';
    const plain = isBoga ? 'Tata Boga' : 'Seni Rupa & Desain';
    const lecturer = isBoga ? 'Bu Endang' : 'Pak Gunawan';
    const roomName = isBoga ? 'Lab Dapur Kampus' : 'Studio Seni & Desain';
    return text
      .replace(/Prodi S1 Teknik Informatika/gi, `Prodi ${full}`)
      .replace(/S1 Teknik Informatika \(IT\)/gi, full)
      .replace(/S1 Teknik Informatika/gi, full)
      .replace(/Sarjana Teknik Informatika/gi, `Sarjana ${plain}`)
      .replace(/Teknik Informatika/gi, plain)
      .replace(/\bS1 TI\b/g, isBoga ? 'S1 Tata Boga' : 'S1 Seni & Desain')
      .replace(/Ruang Kelas Teori/gi, roomName)
      .replace(
        /Saya Pak Bambang, dosen wali Anda\./gi,
        `Saya Pak Bambang, dosen di kampus ini. Untuk jadwal dan praktik ${plain}, kamu banyak dibimbing ${lecturer}.`
      )
      .replace(/kelas Pak Bambang/gi, `kelas ${lecturer}`)
      .replace(/tugas Pak Bambang/gi, `tugas ${lecturer}`)
      .replace(/dari Pak Bambang/gi, `dari ${lecturer}`)
      .replace(/Akrab Pak Bambang/gi, `Akrab ${lecturer}`)
      .replace(/bimbingan Pak Bambang/gi, `bimbingan ${lecturer}`)
      .replace(/Kuliah IT/g, `Kuliah ${plain}`)
      .replace(/kuliah IT/g, `kuliah ${plain}`)
      .replace(/Kuliah komputer/g, `Kuliah ${plain}`)
      .replace(/kuliah komputer/g, `kuliah ${plain}`)
      .replace(/jurusan IT/gi, `jurusan ${plain}`)
      .replace(/Dosen Praktikum IT/g, isBoga ? 'Dosen Praktikum Kuliner' : 'Dosen Praktikum Studio')
      .replace(/dosen praktikum IT/g, isBoga ? 'dosen praktikum kuliner' : 'dosen praktikum studio')
      .replace(/praktikum IT/gi, `praktikum ${plain}`)
      .replace(/Senior IT/gi, isBoga ? 'Senior Kuliner' : 'Senior Desain')
      .replace(/kerja di kantor IT/gi, isBoga ? 'kerja di dapur profesional' : 'kerja di agensi kreatif')
      .replace(/kantor IT/gi, isBoga ? 'dapur profesional' : 'agensi kreatif')
      .replace(/tim IT kami/gi, isBoga ? 'tim dapur & kuliner kami' : 'tim desain & kreatif kami')
      .replace(/tim IT/gi, isBoga ? 'tim dapur' : 'tim kreatif')
      .replace(/Karier IT/gi, isBoga ? 'Karier Kuliner' : 'Karier Kreatif')
      .replace(/magang IT/gi, isBoga ? 'magang dapur' : 'magang desain')
      .replace(/Angkatan Pejuang Kode/gi, isBoga ? 'Angkatan Dapur Nawasena' : 'Angkatan Kreator Nawasena')
      .replace(/perang sama bug/gi, isBoga ? 'perang sama api kompor' : 'perang sama revisi desain')
      .replace(
        /30 repo praktikum yang lupa nge-push file config/gi,
        isBoga
          ? '30 berkas laporan resep praktikum yang lupa dicatat takarannya'
          : '30 berkas portofolio praktikum yang lupa dilampirkan file sumbernya'
      )
      .replace(
        /baca stack trace-nya/gi,
        isBoga ? 'cek urutan resep dan takarannya pelan-pelan' : 'cek komposisi dan detail karyanya pelan-pelan'
      )
      .replace(
        /kode yang gampang dibaca tim jauh lebih berharga daripada kode sok ribet/gi,
        isBoga
          ? 'resep yang jelas dan konsisten jauh lebih berharga daripada teknik sok ribet'
          : 'desain yang komunikatif dan rapi jauh lebih berharga daripada gaya sok ribet'
      )
      .replace(
        /bukan cuma teknis kodenya/gi,
        isBoga ? 'termasuk selera pasar dan penyajiannya' : 'termasuk sudut pandang klien dan audiensnya'
      )
      .replace(
        /kendala teknis di sprint/gi,
        isBoga ? 'kendala di jadwal produksi dapur' : 'kendala di jadwal produksi desain'
      )
      .replace(
        /alur tiket sprint/gi,
        isBoga ? 'alur pembagian tugas tim' : 'alur brief & revisi proyek'
      )
      .replace(
        /hambatan sprint/gi,
        isBoga ? 'hambatan produksi tim' : 'hambatan brief & revisi'
      )
      .replace(
        /info soal sprint/gi,
        isBoga ? 'info soal jadwal kerja tim' : 'info soal brief proyek tim'
      )
      .replace(
        /proyek sampingan desain & sistem/gi,
        isBoga ? 'proyek sampingan kuliner & katering' : 'proyek sampingan ilustrasi & branding'
      )
      .replace(
        /bug program nggak ketemu sampai subuh/gi,
        isBoga ? 'eksperimen resep praktikum nggak ketemu pasnya sampai subuh' : 'revisi sketsa dan warna karya nggak ketemu pasnya sampai subuh'
      )
      .replace(
        /Semua programmer pasti pernah lewat fase itu/gi,
        isBoga ? 'Semua pejuang dapur pasti pernah lewat fase itu' : 'Semua perajin karya pasti pernah lewat fase itu'
      )
      .replace(
        /error kode dan logika/gi,
        isBoga ? 'resep gagal dan takaran praktikum' : 'revisi karya dan komposisi visual'
      )
      .replace(
        /satu "bug" di kepalaku sendiri/gi,
        isBoga ? 'satu "resep rahasia" di kepalaku sendiri' : 'satu "sketsa" di kepalaku sendiri'
      )
      .replace(/Progres coding/gi, isBoga ? 'Progres praktik dapur' : 'Progres karya')
      .replace(/latihan coding/gi, isBoga ? 'latihan masak' : 'latihan menggambar')
      .replace(/ngoding/gi, isBoga ? 'masak' : 'berkarya')
      .replace(/coding/gi, isBoga ? 'praktik dapur' : 'berkarya')
      .replace(/commit rutin/gi, isBoga ? 'catat resep rutin' : 'simpan sketsa rutin')
      .replace(/kodenya error/gi, isBoga ? 'masakannya gagal' : 'warnanya meleset')
      .replace(/kode error/gi, isBoga ? 'masakan gagal' : 'warna meleset')
      .replace(/Cek Repo/g, isBoga ? 'Cek Resep' : 'Cek Karya')
      .replace(/cek repo tugas akhirmu/gi, isBoga ? 'cek draf menu tugas akhirmu' : 'cek draf karya tugas akhirmu')
      .replace(/Pendamping Repo/gi, 'Pendamping Tugas Akhir')
      .replace(/jago debugging/gi, isBoga ? 'jago olah dapur' : 'jago olah warna')
      .replace(/debugging/gi, isBoga ? 'koreksi resep' : 'koreksi karya')
      .replace(/anak IT/gi, isBoga ? 'anak Tata Boga' : 'anak Seni');
  }

  if (majorId === 'komunikasi') {
    return text
      .replace(/Prodi S1 Teknik Informatika/gi, 'Prodi S1 Ilmu Komunikasi & Media')
      .replace(/S1 Teknik Informatika \(IT\)/gi, 'S1 Ilmu Komunikasi & Media')
      .replace(/S1 Teknik Informatika/gi, 'S1 Ilmu Komunikasi & Media')
      .replace(/Sarjana Teknik Informatika/gi, 'Sarjana Ilmu Komunikasi & Media')
      .replace(/Teknik Informatika/gi, 'Ilmu Komunikasi & Media')
      .replace(/\bS1 TI\b/g, 'S1 Komunikasi')
      .replace(/Kuliah IT/g, 'Kuliah Komunikasi')
      .replace(/kuliah IT/g, 'kuliah Komunikasi')
      .replace(/Kuliah komputer/g, 'Kuliah Komunikasi')
      .replace(/kuliah komputer/g, 'kuliah Komunikasi')
      .replace(/jurusan IT/gi, 'jurusan Ilmu Komunikasi')
      .replace(/Dosen Praktikum IT/g, 'Dosen Praktikum Media')
      .replace(/dosen praktikum IT/g, 'dosen praktikum media')
      .replace(/praktikum IT/gi, 'praktikum Komunikasi')
      .replace(/Senior IT/gi, 'Senior Redaksi & Media')
      .replace(/kerja di kantor IT/gi, 'kerja di agensi media & kreatif')
      .replace(/kantor IT/gi, 'agensi media & kreatif')
      .replace(/tim IT kami/gi, 'tim kreatif & redaksi kami')
      .replace(/tim IT/gi, 'tim kreatif')
      .replace(/Karier IT/gi, 'Karier Media & PR')
      .replace(/magang IT/gi, 'magang media & PR')
      .replace(/Angkatan Pejuang Kode/gi, 'Angkatan Kreatif & Media')
      .replace(/perang sama bug/gi, 'kejar deadline naskah & liputan')
      .replace(
        /30 repo praktikum yang lupa nge-push file config/gi,
        '30 draf berita praktikum yang lupa dicek faktanya'
      )
      .replace(/baca stack trace-nya/gi, 'cek draf naskahnya pelan-pelan')
      .replace(
        /kode yang gampang dibaca tim jauh lebih berharga daripada kode sok ribet/gi,
        'pesan yang jelas dan jujur jauh lebih berharga daripada kalimat sok rumit'
      )
      .replace(/bukan cuma teknis kodenya/gi, 'termasuk sudut pandang audiensnya')
      .replace(/kendala teknis di sprint/gi, 'kendala produksi konten')
      .replace(/alur tiket sprint/gi, 'alur editorial konten')
      .replace(/hambatan sprint/gi, 'hambatan produksi media')
      .replace(/info soal sprint/gi, 'info soal jadwal konten')
      .replace(/proyek sampingan desain & sistem/gi, 'proyek sampingan konten & PR')
      .replace(
        /bug program nggak ketemu sampai subuh/gi,
        'naskah liputan dan revisi angle nggak ketemu pasnya sampai subuh'
      )
      .replace(
        /Semua programmer pasti pernah lewat fase itu/gi,
        'Semua praktisi media pasti pernah lewat fase itu'
      )
      .replace(/error kode dan logika/gi, 'revisi naskah dan strategi pesan')
      .replace(/satu "bug" di kepalaku sendiri/gi, 'satu "headline" di kepalaku sendiri')
      .replace(/Progres coding/gi, 'Progres penulisan naskah')
      .replace(/latihan coding/gi, 'latihan menulis & siaran')
      .replace(/commit rutin/gi, 'simpan draf rutin')
      .replace(/kodenya error/gi, 'naskahnya mentok')
      .replace(/kode error/gi, 'naskah mentok')
      .replace(/cek repo tugas akhirmu/gi, 'cek naskah tugas akhirmu')
      .replace(/Cek Repo/g, 'Cek Naskah')
      .replace(/Pendamping Repo/gi, 'Pendamping Tugas Akhir')
      .replace(/jago debugging/gi, 'jago menyunting & komunikasi')
      .replace(/debugging/gi, 'sunting naskah')
      .replace(/anak IT/gi, 'anak Komunikasi');
  }

  return text
    .replace(/Prodi S1 Teknik Informatika/gi, 'Prodi S1 Manajemen & Bisnis Digital')
    .replace(/S1 Teknik Informatika \(IT\)/gi, 'S1 Manajemen & Bisnis Digital')
    .replace(/S1 Teknik Informatika/gi, 'S1 Manajemen & Bisnis Digital')
    .replace(/Sarjana Teknik Informatika/gi, 'Sarjana Manajemen & Bisnis Digital')
    .replace(/Teknik Informatika/gi, 'Manajemen & Bisnis Digital')
    .replace(/\bS1 TI\b/g, 'S1 Manajemen')
    .replace(/Kuliah IT/g, 'Kuliah Manajemen')
    .replace(/kuliah IT/g, 'kuliah Manajemen')
    .replace(/Kuliah komputer/g, 'Kuliah Manajemen')
    .replace(/kuliah komputer/g, 'kuliah Manajemen')
    .replace(/jurusan IT/gi, 'jurusan Manajemen')
    .replace(/Dosen Praktikum IT/g, 'Dosen Praktikum Bisnis')
    .replace(/dosen praktikum IT/g, 'dosen praktikum bisnis')
    .replace(/praktikum IT/gi, 'praktikum Manajemen')
    .replace(/Senior IT/gi, 'Senior Bisnis Digital')
    .replace(/kerja di kantor IT/gi, 'kerja di agensi bisnis digital')
    .replace(/kantor IT/gi, 'agensi bisnis digital')
    .replace(/tim IT kami/gi, 'tim bisnis & pemasaran kami')
    .replace(/tim IT/gi, 'tim bisnis')
    .replace(/Karier IT/gi, 'Karier Bisnis')
    .replace(/magang IT/gi, 'magang bisnis digital')
    .replace(/Angkatan Pejuang Kode/gi, 'Angkatan Bisnis & Kreatif')
    .replace(/perang sama bug/gi, 'pusing sama laporan & proposal')
    .replace(
      /30 repo praktikum yang lupa nge-push file config/gi,
      '30 berkas laporan praktikum yang lupa dilampirkan datanya'
    )
    .replace(/baca stack trace-nya/gi, 'cek datanya pelan-pelan')
    .replace(
      /kode yang gampang dibaca tim jauh lebih berharga daripada kode sok ribet/gi,
      'laporan yang gampang dipahami tim jauh lebih berharga daripada analisis sok ribet'
    )
    .replace(/bukan cuma teknis kodenya/gi, 'termasuk angka operasionalnya')
    .replace(/kendala teknis di sprint/gi, 'kendala di proyek tim')
    .replace(/alur tiket sprint/gi, 'alur target proyek')
    .replace(/hambatan sprint/gi, 'hambatan target tim')
    .replace(/info soal sprint/gi, 'info soal proyek tim')
    .replace(/proyek sampingan desain & sistem/gi, 'proyek sampingan branding & bisnis')
    .replace(
      /bug program nggak ketemu sampai subuh/gi,
      'laporan keuangan studi kasus nggak balance sampai subuh'
    )
    .replace(
      /Semua programmer pasti pernah lewat fase itu/gi,
      'Semua analis bisnis pasti pernah lewat fase itu'
    )
    .replace(/error kode dan logika/gi, 'analisis data dan strategi bisnis')
    .replace(/satu "bug" di kepalaku sendiri/gi, 'satu "anomali" di kepalaku sendiri')
    .replace(/Progres coding/gi, 'Progres studi kasus')
    .replace(/latihan coding/gi, 'latihan olah data & presentasi')
    .replace(/commit rutin/gi, 'backup file rutin')
    .replace(/kodenya error/gi, 'laporannya error')
    .replace(/kode error/gi, 'laporan error')
    .replace(/cek repo tugas akhirmu/gi, 'cek draf tugas akhirmu')
    .replace(/Cek Repo/g, 'Cek Draf')
    .replace(/Pendamping Repo/gi, 'Pendamping Tugas Akhir')
    .replace(/jago debugging/gi, 'jago analisis bisnis & data')
    .replace(/debugging/gi, 'analisis data')
    .replace(/anak IT/gi, 'anak Manajemen');
}

export function getWeeklyAssignmentTitleForSemester(
  semester: number,
  majorId: MajorId = 'it'
): string {
  const def = getMajorDef(majorId);
  const titles =
    def.weeklyTitlesBySemester && def.weeklyTitlesBySemester.length > 0
      ? def.weeklyTitlesBySemester
      : ACADEMIC_CONFIG.weeklyAssignments.titlesBySemester;
  const idx = Math.max(0, Math.min(titles.length - 1, semester - 1));
  return titles[idx] || def.weeklyAssignmentFallback;
}

export function getThesisStageFromProgress(
  progress: number
): 'proposal' | 'implementasi' | 'revisi' | 'siap_sidang' {
  if (progress >= 90) return 'siap_sidang';
  if (progress >= 60) return 'revisi';
  if (progress >= 30) return 'implementasi';
  return 'proposal';
}

export function isInsideCampusBuilding(locId: LocationId): boolean {
  return (
    locId === 'campus_hallway' ||
    locId === 'campus_classroom' ||
    locId === 'campus_lab' ||
    locId === 'campus_tata_boga' ||
    locId === 'campus_seni' ||
    locId === 'kampus'
  );
}

export const NEW_GAME_CAMPUS_SPAWN = { x: 689, y: 368 };

export function getDialogueNode(nodeId?: string | null): DialogueNode | null {
  if (!nodeId) return null;
  return DIALOGUE_NODES[nodeId] ?? null;
}
export const STAT_BALANCE = {
  hygiene: {
    passiveDrainPerHour: 3.0, // ~45 poin selama 15 jam (07:00–22:00)
    rainOutdoorExtraPerHour: 5.0, // tambahan saat hujan di luar ruangan
    overnightSleepDrop: 12, // keringat malam saat bangun pagi
    classDrop: 10, // masuk kelas / kuliah
    workShiftDrop: 18, // shift kerja (warkop/kafe/dll)
    ojolClearDrop: 14, // narik ojol cerah
    ojolRainDrop: 22, // narik ojol hujan
    cookBurntDrop: 8, // masak gosong bau asap
    showerFreshThreshold: 75, // >=75 dianggap sudah bersih (mood mandi +0)
    showerMoodBonusWhenDirty: 6, // segar habis mandi saat hygiene < 75
  },
  mood: {
    passiveHungryPerHour: 3.0, // hunger < 25
    passiveTiredPerHour: 3.0, // energy < 20
    passiveApekPerHour: 2.5, // hygiene 15..39
    passiveBauPerHour: 5.0, // hygiene < 15
    passiveRainOutdoorPerHour: 2.0, // kehujanan di outdoor
    classStressDelta: -8, // stres rutinitas kuliah
    workShiftDelta: -12, // kelelahan mental shift kerja
    ojolRainPenalty: -3, // ekstra penalti mood saat narik hujan
    sleepNormalBonus: 6, // tidur normal (tidak lapar & tidak bau)
    sleepHungryPenalty: -8, // tidur dalam kondisi lapar (< 30)
    sleepSmellyPenalty: -8, // tidur dalam kondisi bau (< 30)
    wakeBrokePenalty: -5, // bangun tanggal tua (money < 15000)
    cookPerfectBonus: 6, // bonus ekstra untuk masak perfect
    cookBurntPenalty: -4, // penalti ekstra untuk masak gosong
  },
  rushMiniGame: {
    shiftSeconds: 45, // diperpanjang dari 35d -> 45d (+28.6%) agar adil di layar sentuh saat Jam Sibuk
    baristaMistakePenaltySec: 1, // diringankan dari -2d -> -1d agar 1 misclick tidak langsung gagalkan Grade A
    warkopMistakePenaltySec: 0, // Warkop tetap tanpa penalti detik (hanya reset streak & ulangi)
    shuffleDelayMs: 90, // jeda singkat visual tuang sebelum nampan diacak
    shuffleInputLockMs: 250, // anti-misclick lock tepat setelah tombol bahan diacak
  },
  klinikVitamin: {
    itemId: 'vitamin_klinik',
    basePrice: 25000,
    energyGain: 45,
    moodGain: 14,
    maxBuyPerDay: 2, // cegah penimbunan berlebih (termasuk saat gratis pacar dr. Karin)
    maxUsePerDay: 2, // cegah spam vitamin untuk bypass tidur/kelelahan
  },
} as const;

export const PROGRESSION = progressionRaw as {
  dayNames: string[];
  classDays: number[];
  classStartHour: number;
  classEndHour: number;
  classesToGraduate: number;
  monthlyParentAllowancePhase1: number;
  phases: { phase: 1 | 2 | 3; title: string; subtitle: string; goal: string }[];
  kosTiers: KosTierConfig[];
  bedUpgrades: RoomUpgradeConfig[];
  laptopUpgrades: RoomUpgradeConfig[];
  bagUpgrades: BagUpgradeConfig[];
  jobs: JobConfig[];
  shopItems: ShopItem[];
};

const SAVE_KEY = 'simulasi_anak_kos_save_v1';

export function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    const str = Number.isInteger(jt) ? String(jt) : jt.toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${sign}${str}jt`;
  }
  if (abs >= 10_000) {
    return `${sign}${Math.round(abs / 1_000)}rb`;
  }
  if (abs >= 1_000) {
    const rb = abs / 1_000;
    const str = Number.isInteger(rb) ? String(rb) : rb.toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${sign}${str}rb`;
  }
  return `${sign}${abs}`;
}

export const MAX_WALLET_HISTORY = 25;
export const DEFAULT_LEGACY_CASH_CAP = 150000;

export function getWalletBalances(
  state: Pick<GameState, 'money' | 'cash' | 'bankBalance'>
): { cash: number; bankBalance: number; total: number } {
  if (
    typeof state.cash === 'number' &&
    !Number.isNaN(state.cash) &&
    typeof state.bankBalance === 'number' &&
    !Number.isNaN(state.bankBalance)
  ) {
    const cash = Math.max(0, Math.round(state.cash));
    const bankBalance = Math.max(0, Math.round(state.bankBalance));
    return { cash, bankBalance, total: cash + bankBalance };
  }
  const total = Math.max(0, Math.round(Number(state.money) || 0));
  const cash = Math.min(total, DEFAULT_LEGACY_CASH_CAP);
  const bankBalance = Math.max(0, total - cash);
  return { cash, bankBalance, total: cash + bankBalance };
}

export function formatClock(
  state: Pick<GameState, 'month' | 'dayOfWeek' | 'hour' | 'minute'> & {
    totalDaysPlayed?: number;
  }
): string {
  const day = PROGRESSION.dayNames[(state.dayOfWeek - 1) % 7] || 'Sen';
  const hh = String(state.hour).padStart(2, '0');
  const mm = String(state.minute).padStart(2, '0');
  const cal = getCalendarDateFromTotalDays(state.totalDaysPlayed || 1);
  return `Bln ${cal.calendarMonth}, Tgl ${cal.calendarDay} • ${day} • ${hh}:${mm}`;
}

export const TEMAN_AFFINITY_THRESHOLD = 30;
export const OJOL_MAX_TRIPS_PER_DAY = 3;

export interface SanajekDestination {
  id: LocationId;
  name: string;
  subtitle: string;
  baseFare: number;
  spawn: { x: number; y: number };
}

export const SANAJEK_DESTINATIONS: SanajekDestination[] = [
  {
    id: 'gang_kos',
    name: 'Gang Kosan Bu Retno',
    subtitle: 'Kos Bu Retno, Warteg, Warkop & Toko',
    baseFare: 6000,
    spawn: { x: 412, y: 525 },
  },
  {
    id: 'area_kampus',
    name: 'Kawasan Kampus & Masjid',
    subtitle: 'Nawasena University, Fotokopi, ATM, Klinik & Masjid',
    baseFare: 8000,
    spawn: { x: 728, y: 428 },
  },
  {
    id: 'area_kafe',
    name: 'Jalan Kafe & Taman',
    subtitle: 'Kafe Kopi Senja, Kos Ci Popon & Cave',
    baseFare: 8000,
    spawn: { x: 345, y: 302 },
  },
  {
    id: 'area_kantor',
    name: 'Kawasan Perkantoran',
    subtitle: 'Gedung Kantor, Co-Working & Bank/ATM (Khusus Ojol)',
    baseFare: 8000,
    spawn: { x: 388, y: 418 },
  },
  {
    id: 'area_pasar',
    name: 'Pasar Nawasena',
    subtitle: 'Sayur, Ayam & Ikan, Sembako, Nasgor, Loak & Perabot',
    baseFare: 6000,
    spawn: { x: 248, y: 768 },
  },
];

export function isSaturday(dayOfWeek: number): boolean {
  return dayOfWeek === 6;
}

export function isSunday(dayOfWeek: number): boolean {
  return dayOfWeek === 7;
}

export function getAffinityLevel(score: number): AffinityLevel {
  if (score >= 70) return 'Akrab';
  if (score >= TEMAN_AFFINITY_THRESHOLD) return 'Teman';
  return 'Kenalan';
}

export function getNpcById(id: string): NpcConfig | undefined {
  return NPCS.find((n) => n.id === id);
}

export function getNpcActiveSlot(
  npc: NpcConfig,
  hour: number,
  dayOfWeek: number,
  phase: LifePhase = 1,
  graduated = false
) {
  const isPhase3 = phase >= 3 || graduated;
  const activeSchedule =
    isPhase3 && npc.phase3Schedule && npc.phase3Schedule.length > 0
      ? npc.phase3Schedule
      : npc.schedule;
  const phaseOk = (s: NpcScheduleSlot) =>
    (!s.minPhase || phase >= s.minPhase) && (!s.maxPhase || phase <= s.maxPhase);
  // Check day-specific slots first (e.g., Arfi weekend at Kafe, Pak Hendra Phase 3 Boss Office)
  const dayMatch = activeSchedule.find(
    (s) =>
      phaseOk(s) && s.days && s.days.includes(dayOfWeek) && hour >= s.startHour && hour <= s.endHour
  );
  if (dayMatch) return dayMatch;
  // Otherwise general schedule slot
  return (
    activeSchedule.find((s) => phaseOk(s) && !s.days && hour >= s.startHour && hour <= s.endHour) ||
    null
  );
}

export function resolveNpcIntroNodeId(
  npc: NpcConfig | undefined,
  location: LocationId
): string | undefined {
  if (!npc) return undefined;
  const byLoc = npc.introNodeByLocation?.[location];
  if (byLoc && getDialogueNode(byLoc)) return byLoc;
  if (npc.introPrimaryLocations && npc.introPrimaryLocations.length > 0) {
    if (npc.introPrimaryLocations.includes(location)) {
      return npc.introNodeId;
    }
    if (npc.offLocationIntroNodeId && getDialogueNode(npc.offLocationIntroNodeId)) {
      return npc.offLocationIntroNodeId;
    }
  }
  return npc.introNodeId;
}

export function isDialogueEntryAllowedAtLocation(
  entry: NpcDialogueEntry,
  location: LocationId
): boolean {
  if (typeof entry === 'string') return true;
  if (entry.locations && entry.locations.length > 0 && !entry.locations.includes(location)) {
    return false;
  }
  if (entry.excludeLocations && entry.excludeLocations.includes(location)) {
    return false;
  }
  return true;
}

export function filterDialoguesForLocation(
  entries: NpcDialogueEntry[] | undefined,
  location: LocationId
): NpcDialogueEntry[] {
  if (!entries || entries.length === 0) return [];
  return entries.filter((entry) => isDialogueEntryAllowedAtLocation(entry, location));
}

export const MAX_AFFINITY_GAINS_PER_DAY = 2;

export function getNpcsInLocation(
  location: LocationId,
  hour: number,
  dayOfWeek: number,
  state?: Pick<
    GameState,
    'storyFlags' | 'appearance' | 'totalDaysPlayed' | 'phase' | 'graduated' | 'metNpcs' | 'majorId'
  >
) {
  const isPhase3OrGrad = (state?.phase ?? 1) >= 3 || Boolean(state?.graduated);
  const day1BuddyInCampus =
    !isPhase3OrGrad &&
    Boolean(state?.storyFlags?.intro_buddy_campus_done) &&
    (state?.totalDaysPlayed ?? 1) === 1 &&
    hour >= 7 &&
    hour <= 15;
  const buddyId = state?.appearance?.gender === 'cewek' ? 'lia' : 'rendi';

  const activeClass = getActiveClassroomConfig(state?.majorId);
  const targetRoomId: CampusRoomId =
    activeClass.roomId === 'klinik' ? 'campus_classroom' : activeClass.roomId;
  const classroomCfg = CAMPUS_INTERIOR_CONFIG[targetRoomId];
  const fallbackClassroomSpots = [
    { relX: 312, relY: 432, dir: 'down_left' as const },
    { relX: 162, relY: 572, dir: 'up_right' as const },
    { relX: 434, relY: 534, dir: 'up_left' as const },
  ];
  let fallbackClassroomIdx = 0;
  const resolveClassroomNpcPos = (npcId: string) => {
    const anchor =
      classroomCfg.npcAnchorsRel[npcId] ||
      fallbackClassroomSpots[fallbackClassroomIdx++ % fallbackClassroomSpots.length];
    const pt = resolveCampusWorldPoint(classroomCfg, anchor.relX, anchor.relY);
    return { x: pt.x, y: pt.y, dir: anchor.dir };
  };

  const result = NPCS.map((npc) => {
    if (activeDateSessionRef && npc.id === activeDateSessionRef.npcId) {
      if (location === activeDateSessionRef.locationId) {
        return {
          npc,
          slot: {
            startHour: 0,
            endHour: 24,
            location,
            x: activeDateSessionRef.partnerSpawn.x,
            y: activeDateSessionRef.partnerSpawn.y,
            dir: activeDateSessionRef.partnerSpawn.dir,
            activity: 'Sedang kencan bersama kamu',
          },
        };
      }
      return null;
    }
    if (npc.minPhase && (state?.phase ?? 1) < npc.minPhase) {
      return null;
    }
    if (day1BuddyInCampus && npc.id === buddyId) {
      if (location === 'kampus' || location === targetRoomId) {
        const pos =
          location === targetRoomId
            ? resolveClassroomNpcPos(npc.id)
            : { x: 148, y: 526, dir: 'up_right' as const };
        return {
          npc,
          slot: {
            startHour: 7,
            endHour: 15,
            location,
            x: pos.x,
            y: pos.y,
            dir: pos.dir,
            activity: `Menunggu kuliah dimulai di ${activeClass.roomName}`,
          },
        };
      }
      return null;
    }
    // Arfi mystery arc: before first meeting, he only appears at night (19:00–01:59)
    if (npc.id === 'arfi' && !state?.metNpcs?.includes('arfi')) {
      const isArfiNight = hour >= 19 || hour <= 1;
      if (!isArfiNight) return null;
    }
    // Mentor senior (non-romanceable): hanya di ruang jurusannya, Senin–Kamis 07:00–16:00
    const mentorRoom = MENTOR_ROOMS[npc.id];
    if (mentorRoom) {
      if (location !== mentorRoom || dayOfWeek < 1 || dayOfWeek > 4 || hour < 7 || hour > 16) return null;
      const cfg = CAMPUS_INTERIOR_CONFIG[mentorRoom];
      const anchor = cfg.npcAnchorsRel[npc.id];
      const pt = resolveCampusWorldPoint(cfg, anchor.relX, anchor.relY);
      return {
        npc,
        slot: {
          startHour: 7,
          endHour: 16,
          days: [1, 2, 3, 4],
          location: mentorRoom as LocationId,
          x: pt.x,
          y: pt.y,
          dir: anchor.dir,
          activity: npc.schedule[0]?.activity || 'Membimbing mahasiswa',
        },
      };
    }
    const slot = getNpcActiveSlot(
      npc,
      hour,
      dayOfWeek,
      state?.phase ?? 1,
      Boolean(state?.graduated)
    );
    // Pak Bambang stays in campus_classroom (Senin–Kamis, 07:00–16:00)
    if (location === 'campus_classroom' && npc.id === 'pak_bambang') {
      if (dayOfWeek < 1 || dayOfWeek > 4 || hour < 7 || hour > 16) return null;
      const oldClassCfg = CAMPUS_INTERIOR_CONFIG.campus_classroom;
      const anchor = oldClassCfg.npcAnchorsRel.pak_bambang;
      const pt = resolveCampusWorldPoint(oldClassCfg, anchor.relX, anchor.relY);
      return {
        npc,
        slot: {
          startHour: 7,
          endHour: 16,
          days: [1, 2, 3, 4],
          location: 'campus_classroom' as LocationId,
          x: pt.x,
          y: pt.y,
          dir: anchor.dir,
          activity: slot?.activity || 'Menyiapkan materi kuliah & bimbingan',
        },
      };
    }
    // Campus classmates (Rendi, Lia, Dinda, etc.) spawn ONLY in the player's active classroom room
    if (location === targetRoomId && npc.id !== 'pak_bambang' && npc.id !== 'endang' && npc.id !== 'gunawan') {
      if (!slot || slot.location !== 'kampus') return null;
      const pos = resolveClassroomNpcPos(npc.id);
      return {
        npc,
        slot: {
          ...slot,
          location: targetRoomId as LocationId,
          x: pos.x,
          y: pos.y,
          dir: pos.dir,
        },
      };
    }
    if (!slot || slot.location !== location) return null;
    return { npc, slot };
  }).filter(
    (item): item is { npc: NpcConfig; slot: NonNullable<ReturnType<typeof getNpcActiveSlot>> } =>
      item !== null
  );

  return result;
}

const MENTOR_ROOMS: Record<string, 'campus_tata_boga' | 'campus_seni'> = {
  endang: 'campus_tata_boga',
  gunawan: 'campus_seni',
};

export function createInitialGameState(
  playerName = 'Budi',
  appearance?: CharacterAppearance,
  majorId: MajorId = 'it'
): GameState {
  const defaultAppearance: CharacterAppearance = normalizePlayerAppearance(
    appearance || {
      gender: 'cowok',
      skinTone: 'kuning_langsat',
      hairStyle: 'kasual_acak',
      hairColor: '#5A3E2B',
      outfit: 'hoodie_biru',
      outfitColor: '#87A6BD',
      pantsColor: '#4B5B6E',
      accessory: 'none',
      useCustomSprite: false,
    }
  );

  const affinity: Record<string, number> = {};
  NPCS.forEach((n) => {
    affinity[n.id] = 0;
  });

  const cloneFurn = (locId: 'kos_tier1' | 'kos_tier2' | 'kos_tier3') =>
    LOCATIONS[locId].defaultFurniture.map((f) => ({ ...f, footprint: f.footprint ? { ...f.footprint } : undefined }));

  const initialMessages: WasapMessage[] = [
    {
      id: 'msg_ayah_opening',
      npcId: 'ayah',
      sender: 'npc',
      text: PHONE_TUTORIAL_CONFIG.ayahMessageText,
      timestamp: 'Bln 1 • Sen • 07:00',
      sentDay: 1,
      unread: true,
      emergency: true,
      quickReplies: [
        {
          label: PHONE_TUTORIAL_CONFIG.ayahQuickReplyLabel,
          replyText: PHONE_TUTORIAL_CONFIG.ayahQuickReplyText,
          npcFollowUp: PHONE_TUTORIAL_CONFIG.ayahFollowUp,
        },
      ],
    },
  ];

  return {
    started: false,
    hasSeenIntro: false,
    hasCompletedPhoneTutorial: false,
    metNpcs: [],
    storyFlags: {},
    activeObjective: null,
    pendingStoryEventId: null,
    cg2MessageDispatched: false,
    lastStoryEventDay: undefined,
    familyAllowanceOverrideCycles: 0,
    hospitalDebtRemaining: 0,
    hospitalInstallmentAmount: 0,
    familySupportActive: false,
    playerName,
    appearance: defaultAppearance,
    month: 1,
    dayOfWeek: 1,
    hour: 7,
    minute: 0,
    money: 400000,
    cash: 150000,
    bankBalance: 250000,
    walletHistory: [],
    energy: 92,
    hunger: 85,
    mood: 84,
    hygiene: 100,
    internetQuota: 80,
    electricityToken: 80,
    phase: 1,
    kosTier: 1,
    location: 'area_kampus',
    majorId,
    major: getMajorLabel(majorId),
    classesAttended: 0,
    classesNeededToGraduate: TOTAL_CLASSES_TO_GRADUATE,
    grades: [],
    ipk: 0,
    graduationTitle: '',
    graduated: false,
    hasHealthPracticumBriefing: false,
    healthPracticumRuns: {},
    healthPracticumBest: {},
    healthPracticumExp: 0,
    healthPracticumTotalDone: 0,
    careerLevel: 1,
    careerYear: 1,
    careerQuarter: 1,
    careerTotalShifts: 0,
    careerKpiAvg: 0,
    weeklyWorkDays: 0,
    weeklyPendingSalary: 0,
    weeklyKpiScores: [],
    fridayPaidWeekKey: '',
    careerPaydaysCount: 0,
    currentJobId: null,
    partnerArfiActive: false,
    partnerGustavoActive: false,
    rentOverdueDays: 0,
    attendedClassToday: false,
    workedToday: false,
    workedJobIdsToday: [],
    hasWorkedOnce: false,
    totalPartTimeShifts: 0,
    totalOjolTrips: 0,
    ojolTripsToday: 0,
    vitaminsBoughtToday: 0,
    vitaminsUsedToday: 0,
    prayedToday: false,
    talkedToday: {},
    giftedToday: {},
    affinityGainsToday: {},
    dailyGoals: generateDailyGoals(1, 1, false, 1, majorId),
    dailyAllClaimedBonus: false,
    pendingKosEventId: null,
    activeKosEventBadge: null,
    kosEventTriggeredToday: false,
    seenKosEventIds: [],
    seenDialogueIds: {},
    affinity,
    partnerNpcId: null,
    datingDays: 0,
    lastDateDay: 0,
    npcConfessCooldownUntilDay: {},
    datePartnerTreatedCount: {},
    inventory: {
      kopi_sachet: 1,
      cemilan_gorengan: 1,
    },
    fridgeInventory: {},
    bagLevel: 1,
    discoveredFavoriteGifts: {},
    unlockedRecipes: [],
    ownedOutfits: [...STARTER_PAPER_DOLL_OUTFIT_IDS],
    pendingOnlineOrders: [],
    ownedFurnitureTypes: [],
    redeemedCodes: [],
    bedLevel: 1,
    laptopLevel: 0,
    weeklyAssignmentTitle: getWeeklyAssignmentTitleForSemester(1, majorId),
    weeklyAssignmentProgress: 0,
    weeklyAssignmentSemester: 1,
    weeklyAssignmentCompleted: false,
    weeklyAssignmentWeekKey: 'm1',
    campusWarningShownDay: 0,
    lastBilledSemester: 1,
    uktDueAmount: 0,
    uktOverdueCycles: 0,
    scholarshipDiscountActive: false,
    thesisStage: 'locked',
    thesisProgress: 0,
    hasSeenThesisLateNightCg: false,
    academicWarnings: 0,
    academicWarningReason: null,
    droppedOut: false,
    nonDegreeTrack: false,
    hasReachedEnding: false,
    endingId: null,
    endlessMode: false,
    roomFurniture: {
      kos_tier1: cloneFurn('kos_tier1'),
      kos_tier2: cloneFurn('kos_tier2'),
      kos_tier3: cloneFurn('kos_tier3'),
    },
    messages: initialMessages,
    totalDaysPlayed: 1,
  };
}

export interface ToastNotice {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

type Listener = () => void;

export const BASE_GAME_MINUTE_INTERVAL_MS = 1050;
export const EARLY_DAYS_TIME_PACING_FACTOR = 0.75; // Hari 1-2: 25% lebih santai (~1400ms / menit in-game)

export function getGameMinuteIntervalMs(totalDaysPlayed?: number): number {
  const day = Math.max(1, Math.floor(totalDaysPlayed || 1));
  if (day <= 2) {
    return Math.round(BASE_GAME_MINUTE_INTERVAL_MS / EARLY_DAYS_TIME_PACING_FACTOR);
  }
  return BASE_GAME_MINUTE_INTERVAL_MS;
}

class GameStore {
  public state: GameState;
  public activeInteraction: ActiveInteraction | null = null;
  public secondaryInteraction: ActiveInteraction | null = null;
  public decorMode = false;
  public storyBusy = false;
  public worldInputLocked = false;
  public inputCooldownUntilMs = 0;
  public toasts: ToastNotice[] = [];
  public pendingSpawn: { x: number; y: number } | null = null;
  /** Sesi kencan aktif (ephemeral/runtime-only, tidak ikut disimpan ke localStorage save file). */
  public activeDateSession: ActiveDateSession | null = null;

  private listeners = new Set<Listener>();
  private sceneSyncListeners = new Set<(reason: string) => void>();
  private toastSeq = 1;
  private hungerDrainAccum = 0;
  private energyDrainAccum = 0;
  private moodDrainAccum = 0;
  private hygieneDrainAccum = 0;
  private lastSmellMoodPenaltyMs = 0;
  private microChoiceDoneToday = new Set<string>();
  private unsavedMinutes = 0;
  // Ephemeral runtime pause flags (NEVER persisted to localStorage or Supabase)
  private manualPaused = false;
  private autoPaused = false;
  private isEventTimeFrozen = false;
  private durianBriefingActive = false;

  public setRuntimePauseFlags(flags: { manualPaused?: boolean; autoPaused?: boolean }): void {
    if (typeof flags.manualPaused === 'boolean') this.manualPaused = flags.manualPaused;
    if (typeof flags.autoPaused === 'boolean') this.autoPaused = flags.autoPaused;
  }

  public setEventTimeFrozen(frozen: boolean): void {
    this.isEventTimeFrozen = frozen;
  }

  public setDurianBriefingActive(active: boolean): void {
    this.durianBriefingActive = active;
    this.emit();
  }

  public isDurianBriefingActive(): boolean {
    return this.durianBriefingActive;
  }

  public isWorldClockPaused(): boolean {
    return this.manualPaused || this.autoPaused || this.isEventTimeFrozen;
  }
  private warnedLowHunger = false;
  private warnedLowEnergy = false;
  private warnedLowMood = false;
  private curfewWarnedDay = -1;
  private lastPortalTravelMs = 0;
  private isHandlingCollapse = false;

  constructor() {
    this.state = this.loadFromStorage() || createInitialGameState();
  }

  private resetRealtimeAccumulators() {
    this.hungerDrainAccum = 0;
    this.energyDrainAccum = 0;
    this.moodDrainAccum = 0;
    this.hygieneDrainAccum = 0;
    this.unsavedMinutes = 0;
    this.warnedLowHunger = this.state.hunger <= 15;
    this.warnedLowEnergy = this.state.energy <= 15;
    this.warnedLowMood = this.state.mood <= 15;
    this.curfewWarnedDay = -1;
  }

  public hasSavedGame(): boolean {
    return SaveManager.hasSave();
  }

  public clearSave() {
    SaveManager.clearSave();
  }

  public getCash(stateOverride?: GameState): number {
    return getWalletBalances(stateOverride || this.state).cash;
  }

  public getBankBalance(stateOverride?: GameState): number {
    return getWalletBalances(stateOverride || this.state).bankBalance;
  }

  public getWalletHistory(stateOverride?: GameState): WalletTransaction[] {
    const s = stateOverride || this.state;
    return Array.isArray(s.walletHistory) ? s.walletHistory : [];
  }

  private buildWalletPatch(
    base: GameState,
    source: WalletSource,
    delta: number,
    label: string
  ): Pick<GameState, 'cash' | 'bankBalance' | 'money' | 'walletHistory'> {
    const bal = getWalletBalances(base);
    const rounded = Math.round(delta);
    const prevHistory = Array.isArray(base.walletHistory) ? base.walletHistory : [];
    if (rounded === 0) {
      return {
        cash: bal.cash,
        bankBalance: bal.bankBalance,
        money: bal.total,
        walletHistory: prevHistory,
      };
    }
    const nextCash = source === 'cash' ? Math.max(0, bal.cash + rounded) : bal.cash;
    const nextBank = source === 'bank' ? Math.max(0, bal.bankBalance + rounded) : bal.bankBalance;
    const tx: WalletTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatClock(base),
      source,
      direction: rounded > 0 ? 'in' : 'out',
      amount: Math.abs(rounded),
      label,
    };
    return {
      cash: nextCash,
      bankBalance: nextBank,
      money: nextCash + nextBank,
      walletHistory: [tx, ...prevHistory].slice(0, MAX_WALLET_HISTORY),
    };
  }

  private spendBankFirstPatch(
    base: GameState,
    amount: number,
    label: string
  ): Pick<GameState, 'cash' | 'bankBalance' | 'money' | 'walletHistory'> {
    const needed = Math.max(0, Math.round(amount));
    const bal = getWalletBalances(base);
    const fromBank = Math.min(bal.bankBalance, needed);
    const fromCash = Math.min(bal.cash, Math.max(0, needed - fromBank));
    let cur = base;
    if (fromBank > 0) {
      cur = { ...cur, ...this.buildWalletPatch(cur, 'bank', -fromBank, label) };
    }
    if (fromCash > 0) {
      cur = { ...cur, ...this.buildWalletPatch(cur, 'cash', -fromCash, `${label} (Tunai)`) };
    }
    const finalBal = getWalletBalances(cur);
    return {
      cash: finalBal.cash,
      bankBalance: finalBal.bankBalance,
      money: finalBal.total,
      walletHistory: Array.isArray(cur.walletHistory) ? cur.walletHistory : [],
    };
  }

  private formatCashOnlyInsufficientMessage(
    price: number,
    locationName: string,
    options?: { suggestHpUtility?: boolean; hpUtilityCost?: number }
  ): string {
    const { cash, bankBalance } = getWalletBalances(this.state);
    if (options?.suggestHpUtility) {
      const hpCost = options.hpUtilityCost ?? price;
      if (bankBalance >= hpCost) {
        return `Uang tunai (Cash) kurang (butuh ${formatRupiah(price)}, Cash kamu ${formatRupiah(cash)}). ${locationName} hanya menerima tunai — tarik tunai dulu di ATM/Dompet, atau beli langsung lewat menu HP / M-Banking (Saldo ATM ${formatRupiah(bankBalance)})!`;
      }
      return `Uang tunai (Cash) kurang (butuh ${formatRupiah(price)}, Cash kamu ${formatRupiah(cash)}). ${locationName} hanya menerima tunai — tarik tunai dulu di ATM Center atau menu Dompet HP!`;
    }
    if (bankBalance >= price) {
      return `Uang tunai (Cash) kurang (butuh ${formatRupiah(price)}, Cash kamu ${formatRupiah(cash)}). ${locationName} hanya menerima pembayaran tunai — tarik tunai dulu dari saldo ATM (${formatRupiah(bankBalance)}) di ATM Center atau menu Dompet HP!`;
    }
    return `Uang tunai (Cash) kurang (butuh ${formatRupiah(price)}, Cash kamu ${formatRupiah(cash)}). ${locationName} hanya menerima pembayaran tunai.`;
  }

  private formatBankInsufficientMessage(price: number, purpose: string): string {
    const { cash, bankBalance } = getWalletBalances(this.state);
    if (cash >= price) {
      return `Saldo ATM / Rekening kurang untuk ${purpose} (butuh ${formatRupiah(price)}, Saldo ATM ${formatRupiah(bankBalance)}). Setor tunai dulu dari dompet Cash (${formatRupiah(cash)}) di ATM atau menu Dompet HP!`;
    }
    return `Saldo ATM / Rekening kurang untuk ${purpose} (butuh ${formatRupiah(price)}, Saldo ATM ${formatRupiah(bankBalance)}).`;
  }

  public transferCashBank(
    mode: 'withdraw' | 'deposit',
    rawAmount: number
  ): { ok: boolean; message: string } {
    const amount = Math.floor(Number(rawAmount) || 0);
    if (amount < 1000) {
      return { ok: false, message: 'Masukkan nominal minimal Rp1.000.' };
    }
    const bal = getWalletBalances(this.state);
    const prevHistory = Array.isArray(this.state.walletHistory) ? this.state.walletHistory : [];

    if (mode === 'withdraw') {
      if (bal.bankBalance < amount) {
        soundFX.errorBuzz();
        return {
          ok: false,
          message: `Saldo ATM tidak cukup (tersedia ${formatRupiah(bal.bankBalance)}).`,
        };
      }
      const nextBank = bal.bankBalance - amount;
      const nextCash = bal.cash + amount;
      const tx: WalletTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatClock(this.state),
        source: 'bank',
        direction: 'out',
        amount,
        label: 'Tarik Tunai → Dompet Cash',
      };
      this.state = {
        ...this.state,
        cash: nextCash,
        bankBalance: nextBank,
        money: nextCash + nextBank,
        walletHistory: [tx, ...prevHistory].slice(0, MAX_WALLET_HISTORY),
      };
      soundFX.coin();
      const msg = `Tarik tunai ${formatRupiah(amount)} berhasil! Cash sekarang ${formatRupiah(nextCash)}.`;
      this.notify(msg, 'success');
      this.emit();
      return { ok: true, message: msg };
    }

    if (bal.cash < amount) {
      soundFX.errorBuzz();
      return {
        ok: false,
        message: `Uang tunai (Cash) tidak cukup (tersedia ${formatRupiah(bal.cash)}).`,
      };
    }
    const nextCash = bal.cash - amount;
    const nextBank = bal.bankBalance + amount;
    const tx: WalletTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatClock(this.state),
      source: 'bank',
      direction: 'in',
      amount,
      label: 'Setor Tunai ← Dompet Cash',
    };
    this.state = {
      ...this.state,
      cash: nextCash,
      bankBalance: nextBank,
      money: nextCash + nextBank,
      walletHistory: [tx, ...prevHistory].slice(0, MAX_WALLET_HISTORY),
    };
    soundFX.coin();
    const msg = `Setor tunai ${formatRupiah(amount)} berhasil! Saldo ATM sekarang ${formatRupiah(nextBank)}.`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  private dayRolloverSyncHandler: ((slotId: SaveSlotId, state: GameState) => void) | null = null;

  public setDayRolloverSyncHandler(
    handler: ((slotId: SaveSlotId, state: GameState) => void) | null
  ) {
    this.dayRolloverSyncHandler = handler;
  }

  public loadSlot(slotId: SaveSlotId): boolean {
    const raw = SaveManager.loadSlot(slotId);
    if (!raw) return false;
    SaveManager.setActiveSlotId(slotId);
    const normalized = this.loadFromStorage(raw);
    if (!normalized) return false;
    this.state = { ...normalized, started: true };
    this.emit('location');
    return true;
  }

  public applyExternalState(raw: GameState, slotId?: SaveSlotId): boolean {
    const targetSlot = slotId ?? SaveManager.getActiveSlotId();
    const normalized = this.loadFromStorage(raw);
    if (!normalized) return false;
    SaveManager.setActiveSlotId(targetSlot);
    SaveManager.saveSlot(targetSlot, { ...normalized, started: true });
    this.state = { ...normalized, started: true };
    this.emit('location');
    return true;
  }

  private loadFromStorage(rawOverride?: GameState | null): GameState | null {
    try {
      const parsed = rawOverride !== undefined ? rawOverride : SaveManager.loadGame();
      if (!parsed || !parsed.appearance || !parsed.roomFurniture) return null;

      // Keep player-purchased decor items & preserve custom positions for movable built-in furniture
      const decorSpriteUpgrade: Record<
        string,
        { spriteKey: string; displayWidth: number; depthOffset: number; footprint?: { w: number; h: number; offsetY?: number } }
      > = {
        plant_monstera: { spriteKey: 'kos1_plant', displayWidth: 68, depthOffset: -8, footprint: { w: 36, h: 22, offsetY: -10 } },
        rug_cozy: { spriteKey: 'kos1_rug', displayWidth: 160, depthOffset: 0 },
        bookshelf: { spriteKey: 'kos1_bookshelf', displayWidth: 92, depthOffset: -12, footprint: { w: 62, h: 32, offsetY: -14 } },
        sofa_cozy: { spriteKey: 'kos3_sofa', displayWidth: 148, depthOffset: -18, footprint: { w: 88, h: 44, offsetY: -22 } },
        pc_workstation: { spriteKey: 'kos3_workstation', displayWidth: 170, depthOffset: -24, footprint: { w: 86, h: 42, offsetY: -24 } },
      };

      // Interactive metadata for existing room decor (fan, plant, bookshelf lamp, clock, calendar)
      const decorInteractiveMeta: Record<string, { action: string; label: string }> = {
        standing_fan: { action: 'toggle_fan', label: 'Nyalakan Kipas Angin' },
        plant_monstera: { action: 'water_plant', label: 'Siram Tanaman (+Mood)' },
        bookshelf: { action: 'toggle_lamp', label: 'Nyalakan Lampu Rak' },
        wall_clock: { action: 'check_clock', label: 'Cek Jam Dinding' },
        wall_calendar: { action: 'check_calendar', label: 'Cek Kalender Kos' },
      };

      const applyDecorUpgrades = (f: PlacedFurniture): PlacedFurniture => {
        const up = decorSpriteUpgrade[f.type];
        const inter = decorInteractiveMeta[f.type];
        return {
          ...f,
          ...(up
            ? {
                spriteKey: up.spriteKey,
                displayWidth: up.displayWidth,
                depthOffset: up.depthOffset,
                footprint: up.footprint ? { ...up.footprint } : undefined,
              }
            : {}),
          action: f.action || inter?.action,
          label: f.label || inter?.label,
        };
      };

      const savedStored: PlacedFurniture[] = Array.isArray(parsed.storedFurniture)
        ? parsed.storedFurniture.map((f) => applyDecorUpgrades(f))
        : [];
      const storedUidSet = new Set(savedStored.map((f) => f.uid));
      parsed.storedFurniture = savedStored;

      (['kos_tier1', 'kos_tier2', 'kos_tier3'] as const).forEach((roomKey) => {
        const savedList = parsed.roomFurniture[roomKey] || [];
        const boughtItems = savedList
          .filter((f) => f.uid.startsWith('bought_') && !storedUidSet.has(f.uid))
          .map((f) => applyDecorUpgrades(f));
        const freshBuiltins = LOCATIONS[roomKey].defaultFurniture
          .filter((f) => !storedUidSet.has(f.uid))
          .map((f) => {
            const savedMatch = savedList.find((s) => s.uid === f.uid);
            const preservePos = Boolean(savedMatch && savedMatch.movable && f.movable && savedMatch.spriteKey);
            return {
              ...f,
              x: preservePos && savedMatch ? savedMatch.x : f.x,
              y: preservePos && savedMatch ? savedMatch.y : f.y,
              flipX: preservePos && savedMatch ? savedMatch.flipX : f.flipX,
              footprint: f.footprint ? { ...f.footprint } : undefined,
              extraFootprints: f.extraFootprints ? f.extraFootprints.map((ef) => ({ ...ef })) : undefined,
            };
          });
        parsed.roomFurniture[roomKey] = [...freshBuiltins, ...boughtItems];
      });

      if (!parsed.bedLevel) parsed.bedLevel = 1;
      if (!parsed.bagLevel || parsed.bagLevel < 1 || parsed.bagLevel > 3) {
        parsed.bagLevel = 1;
      }
      if (!parsed.discoveredFavoriteGifts || typeof parsed.discoveredFavoriteGifts !== 'object') {
        parsed.discoveredFavoriteGifts = {};
      }
      if (!parsed.fridgeInventory || typeof parsed.fridgeInventory !== 'object') {
        parsed.fridgeInventory = {};
      }
      if (!Array.isArray(parsed.unlockedRecipes)) {
        parsed.unlockedRecipes = [];
      }
      if (typeof parsed.ojolTripsToday !== 'number' || Number.isNaN(parsed.ojolTripsToday)) {
        parsed.ojolTripsToday = 0;
      }
      if (typeof parsed.hygiene !== 'number' || Number.isNaN(parsed.hygiene)) {
        parsed.hygiene = 100;
      } else {
        parsed.hygiene = Math.max(0, Math.min(100, Math.round(parsed.hygiene)));
      }
      if ((parsed.joggingPlaysCount || 0) > 0 && !parsed.joggingUnlocked) {
        parsed.joggingUnlocked = true;
      }
      if (typeof parsed.laptopLevel !== 'number' || parsed.laptopLevel < 0 || parsed.laptopLevel > 3) {
        parsed.laptopLevel = 1;
      }
      // Migrate appearance & starter outfits cleanly to the 3-layer Paper Doll economy
      parsed.appearance = normalizePlayerAppearance(parsed.appearance);
      const validSavedOutfits = (parsed.ownedOutfits || []).filter((id) =>
        STARTER_PAPER_DOLL_OUTFIT_IDS.includes(id as (typeof STARTER_PAPER_DOLL_OUTFIT_IDS)[number]) ||
        PROGRESSION.shopItems.some((s) => s.outfitId === id)
      );
      const mergedOutfits = new Set<OutfitId>([
        ...STARTER_PAPER_DOLL_OUTFIT_IDS,
        ...validSavedOutfits,
        parsed.appearance.outfit,
      ]);
      parsed.ownedOutfits = Array.from(mergedOutfits);
      parsed.pendingOnlineOrders = Array.isArray(parsed.pendingOnlineOrders)
        ? parsed.pendingOnlineOrders.filter(
            (o) =>
              o &&
              typeof o.outfitId === 'string' &&
              typeof o.arrivalDay === 'number' &&
              PROGRESSION.shopItems.some((s) => s.outfitId === o.outfitId) &&
              !parsed.ownedOutfits.includes(o.outfitId)
          )
        : [];
      const collectedBoughtFurnTypes: string[] = [];
      (['kos_tier1', 'kos_tier2', 'kos_tier3'] as const).forEach((roomKey) => {
        (parsed.roomFurniture[roomKey] || []).forEach((f) => {
          if (f.uid.startsWith('bought_') && typeof f.type === 'string') {
            collectedBoughtFurnTypes.push(f.type);
          }
        });
      });
      (parsed.storedFurniture || []).forEach((f) => {
        if (f.uid.startsWith('bought_') && typeof f.type === 'string') {
          collectedBoughtFurnTypes.push(f.type);
        }
      });
      parsed.ownedFurnitureTypes = Array.from(
        new Set([
          ...(Array.isArray(parsed.ownedFurnitureTypes)
            ? parsed.ownedFurnitureTypes.filter((t) => typeof t === 'string')
            : []),
          ...collectedBoughtFurnTypes,
        ])
      );
      parsed.redeemedCodes = Array.isArray(parsed.redeemedCodes)
        ? parsed.redeemedCodes.filter((c) => typeof c === 'string')
        : [];

      // Migrate daily checklist & kos life events cleanly for existing saves
      const migratedMajorId: MajorId = normalizeMajorId(parsed.majorId);
      if (!Array.isArray(parsed.dailyGoals) || parsed.dailyGoals.length === 0) {
        parsed.dailyGoals = generateDailyGoals(
          parsed.totalDaysPlayed || 1,
          parsed.dayOfWeek || 1,
          Boolean(parsed.graduated),
          parsed.phase || 1,
          migratedMajorId
        );
      } else if (migratedMajorId !== 'it') {
        parsed.dailyGoals = parsed.dailyGoals.map((g) => ({
          ...g,
          title: formatTextForMajor(g.title, migratedMajorId),
          hint: formatTextForMajor(g.hint, migratedMajorId),
        }));
      }
      parsed.dailyAllClaimedBonus = Boolean(parsed.dailyAllClaimedBonus);
      parsed.pendingKosEventId = null;
      parsed.activeKosEventBadge = null;
      parsed.kosEventTriggeredToday = Boolean(parsed.kosEventTriggeredToday);
      parsed.seenKosEventIds = Array.isArray(parsed.seenKosEventIds) ? parsed.seenKosEventIds : [];
      if (!parsed.interviewsPassed || typeof parsed.interviewsPassed !== 'object') {
        parsed.interviewsPassed = {};
      }
      if (!parsed.interviewCooldownUntilDay || typeof parsed.interviewCooldownUntilDay !== 'object') {
        parsed.interviewCooldownUntilDay = {};
      }
      const alreadyWorkedHeadChef =
        Boolean(parsed.hasDoneHeadChefShift) ||
        parsed.currentJobId === 'boga_head_chef' ||
        (Array.isArray(parsed.workedJobIdsToday) &&
          parsed.workedJobIdsToday.includes('boga_head_chef'));
      if (alreadyWorkedHeadChef) {
        parsed.hasDoneHeadChefShift = true;
        parsed.interviewsPassed = {
          ...parsed.interviewsPassed,
          chef: true,
        };
        if (!parsed.jobApplication && normalizeMajorId(parsed.majorId) === 'tata_boga') {
          parsed.jobApplication = {
            targetJobId: 'boga_head_chef',
            location: 'kantin',
            appliedDay: 1,
            hiredDay: 1,
            status: 'hired',
          };
        }
      }
      if (!parsed.jobApplicationCooldowns || typeof parsed.jobApplicationCooldowns !== 'object') {
        parsed.jobApplicationCooldowns = {};
      }
      if (!parsed.jobApplications || typeof parsed.jobApplications !== 'object') {
        parsed.jobApplications = {};
      }
      if (!parsed.jobListingCooldowns || typeof parsed.jobListingCooldowns !== 'object') {
        parsed.jobListingCooldowns = {};
      }
      const normalizedLoadedMajor = normalizeMajorId(parsed.majorId);
      // Auto-migrate legacy Bang Tegar / Tata Boga application into generic Record<jobId, JobApplicationState>
      // ONLY if it has an active status AND belongs to the player's current major.
      if (parsed.jobApplication && typeof parsed.jobApplication === 'object') {
        const legacyStatus = parsed.jobApplication.status;
        const isActiveLegacyStatus =
          legacyStatus === 'applied' ||
          legacyStatus === 'interview_ready' ||
          legacyStatus === 'hired_pending' ||
          legacyStatus === 'hired';
        const legacyListing =
          (parsed.jobApplication.jobId
            ? getJobListingById(parsed.jobApplication.jobId)
            : undefined) ||
          getJobListingForVenue(
            parsed.jobApplication.location === 'kafe' ? 'kafe' : 'kantin'
          );
        const legacyJobId =
          parsed.jobApplication.jobId || legacyListing?.jobId || 'boga_kantin_head_chef';
        const matchesMajor = Boolean(
          legacyListing?.allowedMajors.includes(normalizedLoadedMajor)
        );
        if (isActiveLegacyStatus && matchesMajor && !parsed.jobApplications[legacyJobId]) {
          parsed.jobApplications[legacyJobId] = {
            ...parsed.jobApplication,
            jobId: legacyJobId,
          };
        }
        // Never keep legacy Bang Tegar field mirrored for non-Tata-Boga majors
        if (normalizedLoadedMajor !== 'tata_boga') {
          parsed.jobApplication = null;
        }
      }
      for (const venue of ['kantin', 'kafe'] as const) {
        const cdDay = parsed.jobApplicationCooldowns?.[venue];
        if (typeof cdDay === 'number' && cdDay > 0) {
          const listing = getJobListingForVenue(venue);
          if (listing && !parsed.jobListingCooldowns[listing.jobId]) {
            parsed.jobListingCooldowns[listing.jobId] = cdDay;
          }
        }
      }
      if (!parsed.completedShiftHistory || typeof parsed.completedShiftHistory !== 'object') {
        parsed.completedShiftHistory = {};
      }
      if (typeof parsed.seniTotalShifts !== 'number' || !Number.isFinite(parsed.seniTotalShifts)) {
        parsed.seniTotalShifts =
          (parsed.completedShiftHistory['seni_desainer_grafis'] || 0) +
          (parsed.completedShiftHistory['seni_ilustrator_stylist'] || 0);
      }
      // Backward compatibility: legacy Art Director status maps automatically to Lv.3
      const hadLegacyArtDirector =
        parsed.currentJobId === 'seni_art_director' ||
        (Array.isArray(parsed.workedJobIdsToday) &&
          parsed.workedJobIdsToday.includes('seni_art_director')) ||
        (parsed.completedShiftHistory['seni_art_director'] || 0) > 0;
      if (hadLegacyArtDirector && parsed.seniTotalShifts < 16) {
        parsed.seniTotalShifts = 16;
      }
      parsed.seniCareerLevel = getSeniCareerRank(parsed.seniTotalShifts).level;
      if (typeof parsed.bogaTotalShifts !== 'number' || !Number.isFinite(parsed.bogaTotalShifts)) {
        parsed.bogaTotalShifts =
          (parsed.completedShiftHistory['boga_head_chef'] || 0) +
          (parsed.completedShiftHistory['boga_kantin_head_chef'] || 0) +
          (parsed.completedShiftHistory['boga_kafe_pastry_cook'] || 0);
      }
      parsed.bogaCareerLevel = getBogaCareerRank(parsed.bogaTotalShifts).level;
      // Backward compatibility: legacy office workers in Nawa Corp do not need to re-interview
      const hadLegacyOfficeJob =
        (parsed.careerTotalShifts || 0) > 0 ||
        parsed.currentJobId === 'karir_profesional' ||
        (parsed.careerLevel || 1) > 1 ||
        (parsed.weeklyWorkDays || 0) > 0;
      if (hadLegacyOfficeJob && !parsed.jobApplications['kantor_junior_specialist']) {
        parsed.jobApplications['kantor_junior_specialist'] = {
          jobId: 'kantor_junior_specialist',
          targetJobId: 'karir_profesional',
          location: 'kantor',
          appliedDay: 1,
          hiredDay: 1,
          status: 'hired',
          firstDayReminderSent: true,
        };
      }
      // Backward compatibility: players who already worked >= 1 shift in a hired NawaJobs role
      // should NOT receive a sudden "hari pertama kerja" Wasap reminder upon loading.
      for (const [listingId, app] of Object.entries(parsed.jobApplications)) {
        if (!app || app.status !== 'hired' || app.firstDayReminderSent) continue;
        const listing = getJobListingById(listingId);
        const workJobId = listing?.workJobId || app.targetJobId;
        const hasWorkedThisRole =
          (workJobId ? (parsed.completedShiftHistory?.[workJobId] || 0) > 0 : false) ||
          (listingId === 'kantor_junior_specialist' && (parsed.careerTotalShifts || 0) > 0) ||
          ((listingId === 'boga_kantin_head_chef' || listingId === 'boga_kafe_pastry_cook') &&
            Boolean(parsed.hasDoneHeadChefShift));
        if (hasWorkedThisRole) {
          parsed.jobApplications[listingId] = { ...app, firstDayReminderSent: true };
        }
      }
      if (
        parsed.seenDialogueIds &&
        typeof parsed.seenDialogueIds === 'object' &&
        !Array.isArray(parsed.seenDialogueIds)
      ) {
        const normalizedSeen: Record<string, string[]> = {};
        for (const [npcKey, ids] of Object.entries(parsed.seenDialogueIds)) {
          if (Array.isArray(ids)) {
            normalizedSeen[npcKey] = ids
              .filter((item): item is string => typeof item === 'string' && item.length > 0)
              .slice(-80);
          }
        }
        parsed.seenDialogueIds = normalizedSeen;
      } else {
        parsed.seenDialogueIds = {};
      }

      // Migrate academic major, 8-semester structure & IPK history cleanly for existing saves
      parsed.major = PLAYER_MAJOR;
      parsed.classesNeededToGraduate = TOTAL_CLASSES_TO_GRADUATE;
      parsed.grades = Array.isArray(parsed.grades)
        ? parsed.grades.filter((g) => typeof g === 'number' && !Number.isNaN(g))
        : [];
      parsed.ipk =
        typeof parsed.ipk === 'number' && !Number.isNaN(parsed.ipk)
          ? Number(parsed.ipk.toFixed(2))
          : calculateIpk(parsed.grades);
      parsed.graduationTitle =
        typeof parsed.graduationTitle === 'string'
          ? parsed.graduationTitle
          : parsed.graduated
            ? getGraduationPredicate(parsed.ipk).title
            : '';

      // Migrate post-graduation Career & Friday Payday fields
      parsed.careerLevel =
        typeof parsed.careerLevel === 'number' && parsed.careerLevel >= 1 ? parsed.careerLevel : 1;
      parsed.careerYear =
        typeof parsed.careerYear === 'number' && parsed.careerYear >= 1 ? parsed.careerYear : 1;
      parsed.careerQuarter =
        typeof parsed.careerQuarter === 'number' && parsed.careerQuarter >= 1
          ? parsed.careerQuarter
          : 1;
      parsed.careerTotalShifts =
        typeof parsed.careerTotalShifts === 'number' ? parsed.careerTotalShifts : 0;
      parsed.careerKpiAvg = typeof parsed.careerKpiAvg === 'number' ? parsed.careerKpiAvg : 0;
      parsed.weeklyWorkDays = typeof parsed.weeklyWorkDays === 'number' ? parsed.weeklyWorkDays : 0;
      parsed.weeklyPendingSalary =
        typeof parsed.weeklyPendingSalary === 'number' ? parsed.weeklyPendingSalary : 0;
      parsed.weeklyKpiScores = Array.isArray(parsed.weeklyKpiScores) ? parsed.weeklyKpiScores : [];
      parsed.fridayPaidWeekKey =
        typeof parsed.fridayPaidWeekKey === 'string' ? parsed.fridayPaidWeekKey : '';

      // Migrate periodic bills & narrative/tutorial flags safely for old saves
      parsed.hasSeenIntro =
        typeof parsed.hasSeenIntro === 'boolean'
          ? parsed.hasSeenIntro
          : Boolean(parsed.started);
      const legacyObsoleteMsgIds = new Set([
        'msg_welcome_retno',
        'msg_welcome_rendi',
        'msg_welcome_bambang',
      ]);
      if (Array.isArray(parsed.messages)) {
        parsed.messages = parsed.messages.filter((m) => !legacyObsoleteMsgIds.has(m.id));
      }

      const hadTutorialField = typeof parsed.hasCompletedPhoneTutorial === 'boolean';
      const wasLegacyPastStart = Boolean(
        (parsed.totalDaysPlayed || 1) > 1 ||
          (parsed.hour || 7) > 7 ||
          (parsed.classesAttended || 0) > 0 ||
          (!hadTutorialField && parsed.location !== 'area_kampus')
      );
      parsed.hasCompletedPhoneTutorial = hadTutorialField
        ? parsed.hasCompletedPhoneTutorial
        : Boolean(
            parsed.hasSeenIntro ||
              wasLegacyPastStart ||
              parsed.location !== 'area_kampus'
          );
      parsed.metNpcs = Array.isArray(parsed.metNpcs) ? parsed.metNpcs : [];
      parsed.affinityGainsToday =
        parsed.affinityGainsToday && typeof parsed.affinityGainsToday === 'object'
          ? parsed.affinityGainsToday
          : {};
      parsed.mentorAffinity =
        parsed.mentorAffinity && typeof parsed.mentorAffinity === 'object'
          ? parsed.mentorAffinity
          : {};
      parsed.lastWorkVariantByMajor =
        parsed.lastWorkVariantByMajor && typeof parsed.lastWorkVariantByMajor === 'object'
          ? parsed.lastWorkVariantByMajor
          : {};
      parsed.alpaIndices = Array.isArray(parsed.alpaIndices)
        ? parsed.alpaIndices.filter((n) => typeof n === 'number' && n >= 0)
        : [];
      parsed.remedialUsedIndices = Array.isArray(parsed.remedialUsedIndices)
        ? parsed.remedialUsedIndices.filter((n) => typeof n === 'number' && n >= 0)
        : [];
      parsed.lastProcessedClassDay =
        typeof parsed.lastProcessedClassDay === 'number' ? parsed.lastProcessedClassDay : undefined;
      parsed.storyFlags =
        parsed.storyFlags && typeof parsed.storyFlags === 'object' ? parsed.storyFlags : {};
      parsed.partnerNpcId =
        typeof parsed.partnerNpcId === 'string' && parsed.partnerNpcId.length > 0
          ? parsed.partnerNpcId
          : null;
      parsed.datingDays = typeof parsed.datingDays === 'number' ? parsed.datingDays : 0;
      parsed.lastDateDay = typeof parsed.lastDateDay === 'number' ? parsed.lastDateDay : 0;
      parsed.npcConfessCooldownUntilDay =
        parsed.npcConfessCooldownUntilDay &&
        typeof parsed.npcConfessCooldownUntilDay === 'object'
          ? parsed.npcConfessCooldownUntilDay
          : {};
      parsed.datePartnerTreatedCount =
        parsed.datePartnerTreatedCount &&
        typeof parsed.datePartnerTreatedCount === 'object'
          ? parsed.datePartnerTreatedCount
          : {};
      parsed.majorId = normalizeMajorId(parsed.majorId);
      parsed.major = getMajorLabel(parsed.majorId);
      parsed.hasHealthPracticumBriefing = Boolean(parsed.hasHealthPracticumBriefing);
      parsed.healthPracticumRuns =
        parsed.healthPracticumRuns && typeof parsed.healthPracticumRuns === 'object'
          ? parsed.healthPracticumRuns
          : {};
      parsed.healthPracticumBest =
        parsed.healthPracticumBest && typeof parsed.healthPracticumBest === 'object'
          ? parsed.healthPracticumBest
          : {};
      parsed.healthPracticumExp =
        typeof parsed.healthPracticumExp === 'number' && !Number.isNaN(parsed.healthPracticumExp)
          ? Math.max(0, Math.round(parsed.healthPracticumExp))
          : 0;
      parsed.healthPracticumTotalDone =
        typeof parsed.healthPracticumTotalDone === 'number' && !Number.isNaN(parsed.healthPracticumTotalDone)
          ? Math.max(0, Math.round(parsed.healthPracticumTotalDone))
          : 0;
      // Safe dual-wallet migration for old saves: split legacy money (max Rp150.000 -> cash, rest -> bankBalance)
      const migratedWallet = getWalletBalances(parsed);
      parsed.cash = migratedWallet.cash;
      parsed.bankBalance = migratedWallet.bankBalance;
      parsed.money = migratedWallet.total;
      parsed.walletHistory = Array.isArray(parsed.walletHistory)
        ? parsed.walletHistory
            .filter(
              (tx): tx is WalletTransaction =>
                Boolean(tx) &&
                typeof tx.id === 'string' &&
                (tx.source === 'cash' || tx.source === 'bank') &&
                (tx.direction === 'in' || tx.direction === 'out') &&
                typeof tx.amount === 'number' &&
                typeof tx.label === 'string'
            )
            .slice(0, MAX_WALLET_HISTORY)
        : [];
      const curAcad = getAcademicProgress(parsed.classesAttended || 0);
      parsed.weeklyAssignmentSemester =
        typeof parsed.weeklyAssignmentSemester === 'number'
          ? parsed.weeklyAssignmentSemester
          : curAcad.currentSemester;
      parsed.weeklyAssignmentTitle =
        typeof parsed.weeklyAssignmentTitle === 'string'
          ? parsed.weeklyAssignmentTitle
          : parsed.graduated || parsed.nonDegreeTrack
            ? null
            : getWeeklyAssignmentTitleForSemester(curAcad.currentSemester, parsed.majorId);
      parsed.weeklyAssignmentProgress =
        typeof parsed.weeklyAssignmentProgress === 'number' ? parsed.weeklyAssignmentProgress : 0;
      parsed.weeklyAssignmentCompleted = Boolean(parsed.weeklyAssignmentCompleted);
      parsed.weeklyAssignmentWeekKey =
        typeof parsed.weeklyAssignmentWeekKey === 'string'
          ? parsed.weeklyAssignmentWeekKey
          : `m${parsed.month || 1}`;
      parsed.campusWarningShownDay =
        typeof parsed.campusWarningShownDay === 'number' ? parsed.campusWarningShownDay : 0;
      parsed.lastBilledSemester =
        typeof parsed.lastBilledSemester === 'number'
          ? parsed.lastBilledSemester
          : Math.max(1, curAcad.currentSemester);
      parsed.uktDueAmount = typeof parsed.uktDueAmount === 'number' ? parsed.uktDueAmount : 0;
      parsed.uktOverdueCycles =
        typeof parsed.uktOverdueCycles === 'number' ? parsed.uktOverdueCycles : 0;
      parsed.scholarshipDiscountActive = Boolean(parsed.scholarshipDiscountActive);
      parsed.thesisProgress = typeof parsed.thesisProgress === 'number' ? parsed.thesisProgress : 0;
      parsed.thesisStage =
        parsed.thesisStage ||
        (parsed.graduated
          ? 'selesai'
          : (parsed.classesAttended || 0) >= ACADEMIC_CONFIG.thesis.unlockAtClassesAttended
            ? getThesisStageFromProgress(parsed.thesisProgress)
            : 'locked');
      parsed.hasSeenThesisLateNightCg = Boolean(
        parsed.hasSeenThesisLateNightCg || parsed.storyFlags?.seen_cg4b_thesis_late_night
      );
      parsed.academicWarnings =
        typeof parsed.academicWarnings === 'number' ? parsed.academicWarnings : 0;
      parsed.academicWarningReason =
        typeof parsed.academicWarningReason === 'string' ? parsed.academicWarningReason : null;
      parsed.droppedOut = Boolean(parsed.droppedOut);
      parsed.nonDegreeTrack = Boolean(parsed.nonDegreeTrack);
      parsed.hasReachedEnding = Boolean(parsed.hasReachedEnding);
      parsed.endingId = typeof parsed.endingId === 'string' ? parsed.endingId : null;
      parsed.endlessMode = Boolean(parsed.endlessMode);
      if (wasLegacyPastStart && parsed.storyFlags.intro_retno_done === undefined) {
        parsed.storyFlags.intro_retno_done = true;
        parsed.storyFlags.intro_room_briefing_done = true;
        parsed.storyFlags.intro_buddy_campus_done = true;
      }
      parsed.activeObjective =
        typeof parsed.activeObjective === 'string' ? parsed.activeObjective : null;
      parsed.pendingStoryEventId =
        parsed.pendingStoryEventId === 'cg2' ||
        parsed.pendingStoryEventId === 'cg3' ||
        parsed.pendingStoryEventId === 'cg5'
          ? parsed.pendingStoryEventId
          : null;
      parsed.cg2MessageDispatched = Boolean(parsed.cg2MessageDispatched);
      parsed.lastStoryEventDay =
        typeof parsed.lastStoryEventDay === 'number' ? parsed.lastStoryEventDay : undefined;
      parsed.familyAllowanceOverrideCycles =
        typeof parsed.familyAllowanceOverrideCycles === 'number'
          ? Math.max(0, Math.floor(parsed.familyAllowanceOverrideCycles))
          : 0;
      parsed.hospitalDebtRemaining =
        typeof parsed.hospitalDebtRemaining === 'number'
          ? Math.max(0, Math.round(parsed.hospitalDebtRemaining))
          : 0;
      parsed.hospitalInstallmentAmount =
        typeof parsed.hospitalInstallmentAmount === 'number'
          ? Math.max(0, Math.round(parsed.hospitalInstallmentAmount))
          : 0;
      parsed.clinicDebtRemaining =
        typeof parsed.clinicDebtRemaining === 'number' && !Number.isNaN(parsed.clinicDebtRemaining)
          ? Math.max(0, Math.round(parsed.clinicDebtRemaining))
          : 0;
      parsed.familySupportActive = Boolean(parsed.familySupportActive);
      parsed.internetQuota =
        typeof parsed.internetQuota === 'number' && !Number.isNaN(parsed.internetQuota)
          ? Math.max(0, Math.min(100, Math.round(parsed.internetQuota)))
          : 80;
      parsed.electricityToken = hasIncludedElectricity(parsed.kosTier || 1)
        ? 100
        : typeof parsed.electricityToken === 'number' && !Number.isNaN(parsed.electricityToken)
          ? Math.max(0, Math.min(100, Math.round(parsed.electricityToken)))
          : 80;
      parsed.careerPaydaysCount =
        typeof parsed.careerPaydaysCount === 'number' ? parsed.careerPaydaysCount : 0;
      parsed.workedJobIdsToday = Array.isArray(parsed.workedJobIdsToday)
        ? parsed.workedJobIdsToday
        : parsed.workedToday && parsed.currentJobId
          ? [parsed.currentJobId]
          : [];
      parsed.vitaminsBoughtToday =
        typeof parsed.vitaminsBoughtToday === 'number' && !Number.isNaN(parsed.vitaminsBoughtToday)
          ? Math.max(0, Math.floor(parsed.vitaminsBoughtToday))
          : 0;
      parsed.vitaminsUsedToday =
        typeof parsed.vitaminsUsedToday === 'number' && !Number.isNaN(parsed.vitaminsUsedToday)
          ? Math.max(0, Math.floor(parsed.vitaminsUsedToday))
          : 0;

      // Idempotent backfill for Checklist Awal Anak Kos ("Coba kerja part-time atau narik Sanajek")
      // Saves stuck at 5/6 after day rollover automatically recover from persistent history signals.
      const prevPartTime =
        typeof parsed.totalPartTimeShifts === 'number' && !Number.isNaN(parsed.totalPartTimeShifts)
          ? Math.max(0, Math.floor(parsed.totalPartTimeShifts))
          : 0;
      const prevOjol =
        typeof parsed.totalOjolTrips === 'number' && !Number.isNaN(parsed.totalOjolTrips)
          ? Math.max(0, Math.floor(parsed.totalOjolTrips))
          : 0;
      const hasHistoricalPartTime = Boolean(
        (parsed.currentJobId && parsed.currentJobId !== 'karir_profesional') ||
          parsed.partnerArfiActive ||
          parsed.partnerGustavoActive ||
          (parsed.workedJobIdsToday || []).some((id) => id !== 'karir_profesional') ||
          (parsed.workedToday && parsed.careerTotalShifts === 0)
      );
      parsed.totalPartTimeShifts = Math.max(prevPartTime, hasHistoricalPartTime ? 1 : 0);
      parsed.totalOjolTrips = Math.max(prevOjol, parsed.ojolTripsToday || 0);
      const inferredWorkedOnce = Boolean(
        parsed.hasWorkedOnce ||
          parsed.totalPartTimeShifts > 0 ||
          parsed.totalOjolTrips > 0 ||
          (parsed.careerTotalShifts || 0) > 0 ||
          parsed.currentJobId ||
          parsed.workedToday ||
          (parsed.workedJobIdsToday || []).length > 0 ||
          (parsed.ojolTripsToday || 0) > 0 ||
          parsed.partnerArfiActive ||
          parsed.partnerGustavoActive ||
          (Array.isArray(parsed.dailyGoals) &&
            parsed.dailyGoals.some((g) => g.kind === 'work' && g.completed))
      );
      parsed.hasWorkedOnce = inferredWorkedOnce;

      return parsed;
    } catch {
      return null;
    }
  }

  public saveToStorage() {
    SaveManager.saveGame(this.state);
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public subscribeScene(listener: (reason: string) => void): () => void {
    this.sceneSyncListeners.add(listener);
    return () => this.sceneSyncListeners.delete(listener);
  }

  private emit(sceneReason?: string) {
    if (this.checkAndHandleCollapseToKlinik()) {
      return;
    }
    this.saveToStorage();
    this.listeners.forEach((l) => l());
    if (sceneReason) {
      this.sceneSyncListeners.forEach((l) => l(sceneReason));
    }
  }

  public notify(text: string, tone: ToastNotice['tone'] = 'info') {
    const id = this.toastSeq++;
    const adaptedText = formatTextForMajor(text, this.state.majorId);
    this.toasts = [...this.toasts.slice(-2), { id, text: adaptedText, tone }];
    this.listeners.forEach((l) => l());
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.listeners.forEach((l) => l());
    }, 3400);
  }

  public setActiveInteraction(
    interaction: ActiveInteraction | null,
    secondary: ActiveInteraction | null = null
  ) {
    const prevId = this.activeInteraction?.id ?? null;
    const nextId = interaction?.id ?? null;
    const prevSecId = this.secondaryInteraction?.id ?? null;
    const nextSecId = secondary?.id ?? null;
    if (
      prevId === nextId &&
      this.activeInteraction?.label === interaction?.label &&
      prevSecId === nextSecId &&
      this.secondaryInteraction?.label === secondary?.label
    ) {
      return;
    }
    this.activeInteraction = interaction;
    this.secondaryInteraction = secondary;
    this.listeners.forEach((l) => l());
  }

  public setDecorMode(enabled: boolean) {
    this.decorMode = enabled;
    this.emit('decor_mode');
  }

  public setStoryBusy(busy: boolean) {
    if (this.storyBusy === busy) return;
    this.storyBusy = busy;
    if (busy) {
      this.activeInteraction = null;
      this.secondaryInteraction = null;
    }
    this.listeners.forEach((l) => l());
  }

  public startNewGame(
    playerName: string,
    appearance: CharacterAppearance,
    majorId: MajorId = 'it',
    playerBirthday?: CalendarDate | null
  ) {
    const fresh = createInitialGameState(playerName.trim() || 'Budi', appearance, majorId);
    fresh.started = true;
    fresh.hasSeenIntro = false;
    fresh.hasCompletedPhoneTutorial = false;
    fresh.location = 'area_kampus';
    fresh.playerBirthday = playerBirthday ?? { month: 1, day: 1 };
    fresh.lastPlayerBirthdayCelebratedYear = 0;
    fresh.lastNpcBirthdayGiftYear = {};
    this.state = fresh;
    this.decorMode = false;
    this.setActiveDateSession(null);
    this.pendingSpawn = { ...NEW_GAME_CAMPUS_SPAWN };
    this.resetRealtimeAccumulators();
    soundFX.fanfare();
    this.emit('full_reload');
  }

  public setPlayerBirthday(birthday: CalendarDate): void {
    const safeMonth = (Math.min(4, Math.max(1, Math.floor(birthday.month))) as CalendarMonth);
    const safeDay = Math.min(14, Math.max(1, Math.floor(birthday.day)));
    this.state = {
      ...this.state,
      playerBirthday: { month: safeMonth, day: safeDay },
    };
    this.saveToStorage();
    soundFX.fanfare();
    this.notify(`Tanggal lahir disimpan: Bln ${safeMonth}, Tgl ${safeDay}! 🎂`, 'success');
    this.emit();
  }

  public getCalendarToday(s: GameState = this.state): CalendarDateInfo {
    return getCalendarDateFromTotalDays(s.totalDaysPlayed || 1);
  }

  public getCalendarAgendasForDate(
    month: CalendarMonth,
    day: number,
    s: GameState = this.state
  ): Array<{
    id: string;
    kind: 'event' | 'npc_birthday' | 'player_birthday' | 'payday' | 'rent' | 'assignment';
    emoji: string;
    title: string;
    subtitle: string;
    badgeColor: string;
    npcId?: string;
    eventConfig?: MonthlyCalendarEventConfig;
    priority: number;
  }> {
    const items: Array<{
      id: string;
      kind: 'event' | 'npc_birthday' | 'player_birthday' | 'payday' | 'rent' | 'assignment';
      emoji: string;
      title: string;
      subtitle: string;
      badgeColor: string;
      npcId?: string;
      eventConfig?: MonthlyCalendarEventConfig;
      priority: number;
    }> = [];

    const events = getEventsForCalendarDate(month, day);
    for (const ev of events) {
      items.push({
        id: `ev_${ev.id}`,
        kind: 'event',
        emoji: ev.emoji,
        title: ev.title,
        subtitle: `${ev.timeLabel ? `${ev.timeLabel} • ` : ''}${ev.locationLabel} — ${ev.description}`,
        badgeColor: 'bg-rose-500 text-white',
        eventConfig: ev,
        priority: 1,
      });
    }

    if (s.playerBirthday && s.playerBirthday.month === month && s.playerBirthday.day === day) {
      const sameDayNpc = NPCS.find(
        (n) => n.birthday && n.birthday.month === month && n.birthday.day === day
      );
      items.push({
        id: `player_bday_${month}_${day}`,
        kind: 'player_birthday',
        emoji: '🎉',
        title: 'Ulang Tahunmu!',
        subtitle: sameDayNpc
          ? `Selamat ulang tahun, ${s.playerName}! Barengan sama ${sameDayNpc.name} loh!`
          : `Selamat ulang tahun, ${s.playerName}! Cek Wasap pagi ini untuk ucapan teman-teman.`,
        badgeColor: 'bg-amber-500 text-white',
        priority: 2,
      });
    }

    for (const npc of NPCS) {
      if (npc.birthday && npc.birthday.month === month && npc.birthday.day === day) {
        items.push({
          id: `npc_bday_${npc.id}`,
          kind: 'npc_birthday',
          emoji: '🎂',
          title: `Ulang Tahun ${npc.name}`,
          subtitle: `${npc.roleLabel || npc.role} • Hadiah hari ini memberi 2x afinitas (1x/thn).`,
          badgeColor: 'bg-pink-500 text-white',
          npcId: npc.id,
          priority: 3,
        });
      }
    }

    // Rutinitas eksisting: Gajian Jumat (Tgl 5 & 12 di Fase 3+)
    const isFriday = day === 5 || day === 12;
    if (isFriday && (s.graduated || s.phase >= 3)) {
      items.push({
        id: `payday_${month}_${day}`,
        kind: 'payday',
        emoji: '💰',
        title: 'Gajian Jumat',
        subtitle: 'Pencairan gaji mingguan & bonus KPI ke saldo ATM.',
        badgeColor: 'bg-emerald-600 text-white',
        priority: 4,
      });
    }

    // Rutinitas eksisting: Batas Tugas Mingguan (Minggu Tgl 7 & 14 di Fase 1–2)
    const isSundayDate = day === 7 || day === 14;
    if (isSundayDate && !s.graduated && s.phase < 3) {
      items.push({
        id: `assignment_${month}_${day}`,
        kind: 'assignment',
        emoji: '📚',
        title: 'Batas Tugas Mingguan',
        subtitle: 'Selesaikan tugas mingguan sebelum pergantian pekan.',
        badgeColor: 'bg-sky-600 text-white',
        priority: 5,
      });
    }

    // Rutinitas eksisting: Bayar Kos setiap awal siklus 7 hari (Tgl 1 & 8)
    const isRentDay = day === 1 || day === 8;
    if (isRentDay) {
      items.push({
        id: `rent_${month}_${day}`,
        kind: 'rent',
        emoji: '🏠',
        title: 'Tagihan Kos & Kiriman',
        subtitle: 'Potong sewa kos otomatis via ATM (siklus 7 hari).',
        badgeColor: 'bg-amber-700 text-white',
        priority: 6,
      });
    }

    return items.sort((a, b) => a.priority - b.priority);
  }

  public hasCalendarBadgeToday(s: GameState = this.state): boolean {
    const cal = this.getCalendarToday(s);
    const agendas = this.getCalendarAgendasForDate(cal.calendarMonth, cal.calendarDay, s);
    return agendas.some(
      (a) => a.kind === 'event' || a.kind === 'npc_birthday' || a.kind === 'player_birthday'
    );
  }

  private applyDailyCalendarReminders(nextState: GameState): GameState {
    if (!nextState.started) return nextState;
    const cal = getCalendarDateFromTotalDays(nextState.totalDaysPlayed || 1);
    const dayKey = getCalendarDayKey(cal);
    if (nextState.lastCalendarReminderDayKey === dayKey) return nextState;

    const season = getSeasonPhase(cal.calendarMonth);
    const injected: WasapMessage[] = [];
    const baseTs = `Bln ${nextState.month} • 07:05`;
    const sentDay = nextState.totalDaysPlayed || 1;
    let updatedMood = nextState.mood;
    let lastPlayerBdayYear = nextState.lastPlayerBirthdayCelebratedYear || 0;

    // 1. Monthly events
    const todayEvents = getEventsForCalendarDate(cal.calendarMonth, cal.calendarDay);
    for (const ev of todayEvents) {
      injected.push({
        id: `msg_cal_ev_${ev.id}_${dayKey}`,
        npcId: ev.reminderNpcId || 'bu_retno',
        sender: 'npc',
        text: `${ev.emoji} ${ev.reminderText}`,
        timestamp: baseTs,
        sentDay,
        unread: true,
      });
      this.notify(`Event Hari Ini: ${ev.emoji} ${ev.title}! (${season.emoji} ${season.name})`, 'info');
    }

    // 2. NPC Birthdays
    const bdayNpcs = NPCS.filter(
      (n) => n.birthday && n.birthday.month === cal.calendarMonth && n.birthday.day === cal.calendarDay
    );
    for (const bNpc of bdayNpcs) {
      const sameAsPlayer =
        nextState.playerBirthday &&
        nextState.playerBirthday.month === cal.calendarMonth &&
        nextState.playerBirthday.day === cal.calendarDay;
      if (!sameAsPlayer) {
        injected.push({
          id: `msg_npc_bday_${bNpc.id}_${dayKey}`,
          npcId: 'bu_retno',
          sender: 'npc',
          text: `🎂 Info warga: hari ini ulang tahun ${bNpc.name}! Kalau mampir kasih kado favoritnya, pasti senang banget (2x afinitas hari ini).`,
          timestamp: baseTs,
          sentDay,
          unread: true,
        });
      }
      this.notify(`🎂 Hari ini ulang tahun ${bNpc.name}! Kasih kado untuk 2x afinitas.`, 'success');
    }

    // 3. Player Birthday celebration (once per calendarYear)
    if (
      nextState.playerBirthday &&
      nextState.playerBirthday.month === cal.calendarMonth &&
      nextState.playerBirthday.day === cal.calendarDay &&
      lastPlayerBdayYear < cal.calendarYear
    ) {
      lastPlayerBdayYear = cal.calendarYear;
      updatedMood = this.clampStat(updatedMood + 15);
      const sameDayNpcIds = new Set(bdayNpcs.map((n) => n.id));

      // Always send from Bu Retno
      injected.push({
        id: `msg_player_bday_bu_retno_${dayKey}`,
        npcId: 'bu_retno',
        sender: 'npc',
        text: sameDayNpcIds.has('bu_retno')
          ? `🎉 Selamat ulang tahun, ${nextState.playerName}! Eh, kita ultah barengan! Semoga sehat selalu & sukses terus ya, Nak!`
          : `🎉 Selamat ulang tahun, ${nextState.playerName}! Semoga sehat selalu, rezekinya lancar, dan betah terus ya di Kota Nawasena!`,
        timestamp: baseTs,
        sentDay,
        unread: true,
      });

      // Pick 2-3 highest-affinity NPCs (prioritize partner if any)
      const candidates = NPCS.filter((n) => n.id !== 'bu_retno')
        .sort((a, b) => {
          if (a.id === nextState.partnerNpcId) return -1;
          if (b.id === nextState.partnerNpcId) return 1;
          return (nextState.affinity[b.id] || 0) - (nextState.affinity[a.id] || 0);
        })
        .slice(0, 3);

      for (const npc of candidates) {
        const isPartner = npc.id === nextState.partnerNpcId;
        const sharedBday = sameDayNpcIds.has(npc.id);
        let text = sharedBday
          ? `🎂 Eh, kita ultah barengan! Happy birthday ${nextState.playerName}, semoga tahun ini makin seru buat kita berdua!`
          : isPartner
            ? `🎂 Selamat ulang tahun sayangku, ${nextState.playerName}! Semoga semua impianmu tercapai ya. Nanti ketemuan yuk!`
            : `🎂 Happy birthday, ${nextState.playerName}! Panjang umur, sehat terus, dan semangat jalani hari di Nawasena!`;
        injected.push({
          id: `msg_player_bday_${npc.id}_${dayKey}`,
          npcId: npc.id,
          sender: 'npc',
          text,
          timestamp: `Bln ${nextState.month} • 07:10`,
          sentDay,
          unread: true,
        });
      }

      soundFX.fanfare();
      this.notify(`🎉 Selamat ulang tahun, ${nextState.playerName}! (+15 Mood • Cek Wasap!)`, 'success');
    }

    return {
      ...nextState,
      mood: updatedMood,
      lastPlayerBirthdayCelebratedYear: lastPlayerBdayYear,
      lastCalendarReminderDayKey: dayKey,
      messages:
        injected.length > 0
          ? [...injected, ...nextState.messages].slice(0, 45)
          : nextState.messages,
    };
  }

  public getEventEarningsMultiplier(): number {
    return isHutNawasenaDiscountDay(this.state.totalDaysPlayed || 1) ? 1.25 : 1;
  }

  public startDurianHunt(): { ok: boolean; message: string; npcScores: Record<string, number> } {
    const cal = this.getCalendarToday();
    if (cal.calendarMonth !== 1 || cal.calendarDay !== 8 || this.state.hour < 19) {
      return {
        ok: false,
        message: 'Lomba Cari Duren baru dimulai pukul 19:00 di Pasar Nawasena!',
        npcScores: this.state.durianHuntNpcScores || {},
      };
    }
    if (this.state.durianHuntClaimedYear === cal.calendarYear) {
      return {
        ok: false,
        message: 'Kamu sudah ikut & klaim hadiah Lomba Cari Duren tahun ini!',
        npcScores: this.state.durianHuntNpcScores || {},
      };
    }
    const npcScores =
      this.state.durianHuntYear === cal.calendarYear && this.state.durianHuntNpcScores
        ? this.state.durianHuntNpcScores
        : rollDurianNpcScores(cal.calendarYear);
    this.isEventTimeFrozen = true;
    this.durianBriefingActive = false;
    this.state = {
      ...this.state,
      durianHuntActive: true,
      durianHuntYear: cal.calendarYear,
      durianHuntCollectedIds:
        this.state.durianHuntYear === cal.calendarYear
          ? this.state.durianHuntCollectedIds || []
          : [],
      durianHuntNpcScores: npcScores,
    };
    this.saveToStorage();
    soundFX.fanfare();
    this.notify('🍈 Lomba Cari Duren dimulai! Waktu: 90 detik (kecuali area Kantor).', 'success');
    this.emit('full_reload');
    return { ok: true, message: 'Lomba dimulai!', npcScores };
  }

  public collectDurianSpot(spotId: string): { ok: boolean; count: number; total: number } {
    if (!this.state.durianHuntActive) {
      return { ok: false, count: 0, total: DURIAN_HUNT_SPOTS.length };
    }
    const prev = this.state.durianHuntCollectedIds || [];
    if (prev.includes(spotId)) {
      return { ok: false, count: prev.length, total: DURIAN_HUNT_SPOTS.length };
    }
    const nextIds = [...prev, spotId];
    this.state = {
      ...this.state,
      durianHuntCollectedIds: nextIds,
      mood: this.clampStat(this.state.mood + 2),
    };
    this.saveToStorage();
    soundFX.coin();
    this.notify(
      `🍈 Duren ditemukan! (${nextIds.length}/${DURIAN_HUNT_SPOTS.length})`,
      'success'
    );
    this.emit();
    return { ok: true, count: nextIds.length, total: DURIAN_HUNT_SPOTS.length };
  }

  public claimDurianHuntReward(): {
    ok: boolean;
    rank: number;
    playerScore: number;
    durianPrize: number;
    cashPrize: number;
    title: string;
    leaderboard: Array<{ name: string; score: number; isPlayer: boolean }>;
  } {
    const cal = this.getCalendarToday();
    const playerScore = (this.state.durianHuntCollectedIds || []).length;
    const npcScores = this.state.durianHuntNpcScores || rollDurianNpcScores(cal.calendarYear);

    const leaderboard: Array<{ name: string; score: number; isPlayer: boolean }> = [
      { name: `${this.state.playerName} (Kamu)`, score: playerScore, isPlayer: true },
      ...DURIAN_PARTICIPANTS.map((p) => ({
        name: p.name,
        score: npcScores[p.npcId] ?? p.minScore,
        isPlayer: false,
      })),
    ].sort((a, b) => b.score - a.score || (a.isPlayer ? -1 : 1));

    const rank = leaderboard.findIndex((row) => row.isPlayer) + 1;
    let durianPrize = 1;
    let cashPrize = 15000;
    let moodBoost = 10;
    let title = 'Hadiah Partisipasi';
    if (rank === 1) {
      durianPrize = 5;
      cashPrize = 150000;
      moodBoost = 100;
      title = 'Juara 1 Lomba Duren! 🥇';
    } else if (rank === 2) {
      durianPrize = 3;
      cashPrize = 80000;
      moodBoost = 30;
      title = 'Juara 2 Lomba Duren! 🥈';
    } else if (rank === 3) {
      durianPrize = 1;
      cashPrize = 40000;
      moodBoost = 20;
      title = 'Juara 3 Lomba Duren! 🥉';
    }

    if (this.state.durianHuntClaimedYear !== cal.calendarYear) {
      const nextInv = {
        ...this.state.inventory,
        durian_item: (this.state.inventory.durian_item || 0) + durianPrize,
      };
      const wp = this.buildWalletPatch(this.state, 'cash', cashPrize, title);
      this.state = {
        ...this.state,
        ...wp,
        inventory: nextInv,
        mood: rank === 1 ? 100 : this.clampStat(this.state.mood + moodBoost),
        durianHuntActive: false,
        durianHuntClaimedYear: cal.calendarYear,
        durianHuntNpcScores: npcScores,
      };
      this.saveToStorage();
      soundFX.fanfare();
      this.notify(
        `${title} +${durianPrize} Durian Utuh & ${formatRupiah(cashPrize)}!`,
        'success'
      );
      this.emit();
    }

    return {
      ok: true,
      rank,
      playerScore,
      durianPrize,
      cashPrize,
      title,
      leaderboard,
    };
  }

  public finishDurianEventAndJumpTo21(): void {
    const cal = this.getCalendarToday();
    this.isEventTimeFrozen = false;
    this.durianBriefingActive = false;
    this.state = {
      ...this.state,
      durianHuntActive: false,
      durianEventCompletedYear: cal.calendarYear,
      hour: 21,
      minute: 0,
    };
    this.saveToStorage();
    soundFX.tap();
    this.notify(
      '🍈 Acara Hari Duren selesai! Sekarang pukul 21:00 — waktunya santai pulang ke kos.',
      'info'
    );
    this.emit('full_reload');
  }

  public claimHutQuizReward(correctCount: number): { ok: boolean; reward: number; passed: boolean } {
    const cal = this.getCalendarToday();
    const passed = correctCount >= 2;
    if (this.state.hutQuizClaimedYear === cal.calendarYear) {
      return { ok: false, reward: 0, passed };
    }
    const reward = passed ? 100000 : 15000;
    const wp = this.buildWalletPatch(
      this.state,
      'cash',
      reward,
      passed ? 'Juara Kuis HUT Nawasena' : 'Partisipasi Kuis HUT Nawasena'
    );
    this.state = {
      ...this.state,
      ...wp,
      mood: this.clampStat(this.state.mood + (passed ? 25 : 8)),
      hutQuizClaimedYear: cal.calendarYear,
    };
    this.saveToStorage();
    soundFX.fanfare();
    this.notify(
      passed
        ? `🎊 Hebat! Skor ${correctCount}/3 di Kuis HUT Nawasena! (+${formatRupiah(reward)}, +25 Mood)`
        : `Skor ${correctCount}/3. Hadiah hiburan +${formatRupiah(reward)}.`,
      passed ? 'success' : 'info'
    );
    this.emit();
    return { ok: true, reward, passed };
  }

  public claimPesta17Reward(gameName: string): { ok: boolean; reward: number } {
    const cal = this.getCalendarToday();
    if (this.state.pesta17ClaimedYear === cal.calendarYear) {
      return { ok: false, reward: 0 };
    }
    const reward = 120000;
    const nextInv = {
      ...this.state.inventory,
      pisang_goreng_hangat: (this.state.inventory.pisang_goreng_hangat || 0) + 1,
    };
    const nextAff = { ...this.state.affinity };
    for (const id of ['bu_retno', 'rendi', 'lia', 'dinda']) {
      nextAff[id] = Math.min(100, (nextAff[id] || 0) + 5);
    }
    const wp = this.buildWalletPatch(this.state, 'cash', reward, `Juara 17-an: ${gameName}`);
    this.state = {
      ...this.state,
      ...wp,
      inventory: nextInv,
      affinity: nextAff,
      mood: this.clampStat(this.state.mood + 30),
      pesta17ClaimedYear: cal.calendarYear,
    };
    this.saveToStorage();
    soundFX.fanfare();
    this.notify(
      `🇮🇩 Menang ${gameName}! +${formatRupiah(reward)}, Jajanan Gratis & +5 Afinitas Gang Kos!`,
      'success'
    );
    this.emit();
    return { ok: true, reward };
  }

  public celebrateNewYearEve(companionNpcId: string): void {
    const cal = this.getCalendarToday();
    const nextYear = cal.calendarYear + 1;
    const daysToAdd = Math.max(1, 57 - cal.dayInYear);
    const nextTotalDays = (this.state.totalDaysPlayed || 1) + daysToAdd;
    const companion = getNpcById(companionNpcId);
    const sentDay = nextTotalDays;

    const newMessages: WasapMessage[] = [
      {
        id: `msg_nye_retno_${nextYear}_${Date.now()}`,
        npcId: 'bu_retno',
        sender: 'npc',
        text: `🎆 Selamat Tahun Baru ke-${nextYear}, ${this.state.playerName}! Semoga tahun ini makin sehat, lancar kuliah/kerja, dan penuh berkah ya!`,
        timestamp: `Bln ${this.state.month + 1} • 07:00`,
        sentDay,
        unread: true,
      },
    ];
    if (companion && companion.id !== 'bu_retno') {
      newMessages.push({
        id: `msg_nye_${companion.id}_${nextYear}_${Date.now() + 1}`,
        npcId: companion.id,
        sender: 'npc',
        text: `🎆 Seru banget nonton kembang api bareng tadi malam! Happy New Year ${this.state.playerName}!`,
        timestamp: `Bln ${this.state.month + 1} • 07:05`,
        sentDay,
        unread: true,
      });
    }

    this.state = {
      ...this.state,
      totalDaysPlayed: nextTotalDays,
      month: this.state.month + 1,
      dayOfWeek: 1,
      hour: 7,
      minute: 0,
      energy: 100,
      mood: 100,
      durianHuntActive: false,
      lastNewYearCelebratedYear: cal.calendarYear,
      messages: [...newMessages, ...this.state.messages].slice(0, 45),
    };
    this.saveToStorage();
    soundFX.fanfare();
    this.notify(
      `🎆 Selamat Tahun Baru (Tahun ${nextYear})! Energi & Mood penuh kembali.`,
      'success'
    );
    this.emit('full_reload');
  }

  public devJumpToCalendarDate(
    month: CalendarMonth,
    day: number,
    hour = 9,
    options?: { skipPhaseCgs?: boolean; yearOffset?: number }
  ): void {
    const skipPhaseCgs = options?.skipPhaseCgs ?? true;
    const cal = this.getCalendarToday();
    const targetYear = Math.max(1, cal.calendarYear + (options?.yearOffset || 0));
    const safeMonth = Math.min(4, Math.max(1, Math.floor(month))) as CalendarMonth;
    const safeDay = Math.min(14, Math.max(1, Math.floor(day)));
    const safeHour = Math.min(23, Math.max(0, Math.floor(hour)));
    const targetDayInYear = (safeMonth - 1) * 14 + safeDay;
    const nextTotalDays = (targetYear - 1) * 56 + targetDayInYear;
    const nextDayOfWeek = ((safeDay - 1) % 7) + 1;
    const nextStoryFlags = skipPhaseCgs
      ? {
          ...(this.state.storyFlags || {}),
          [FAMILY_ARC.cg2.flagDone]: true,
          [FAMILY_ARC.cg3.flagDone]: true,
          [FAMILY_ARC.cg5.flagDone]: true,
          seen_cg4a_graduation: true,
        }
      : this.state.storyFlags;

    const isResetDurian = safeMonth === 1 && safeDay === 8;
    const isResetHut = safeMonth === 2 && safeDay === 4;
    const isReset17 = safeMonth === 3 && safeDay === 11;
    const isResetNye = safeMonth === 4 && safeDay === 14;

    let nextState: GameState = {
      ...this.state,
      totalDaysPlayed: nextTotalDays,
      dayOfWeek: nextDayOfWeek,
      month: Math.max(1, Math.ceil(nextTotalDays / 7)),
      hour: safeHour,
      minute: 0,
      durianHuntActive: false,
      ...(isResetDurian
        ? {
            durianHuntCollectedIds: [],
            durianHuntNpcScores: undefined,
            durianHuntClaimedYear: undefined,
            durianEventCompletedYear: undefined,
          }
        : {}),
      ...(isResetHut ? { hutQuizClaimedYear: undefined } : {}),
      ...(isReset17 ? { pesta17ClaimedYear: undefined } : {}),
      ...(isResetNye ? { lastNewYearCelebratedYear: undefined } : {}),
      ...(skipPhaseCgs
        ? {
            hasSeenIntro: true,
            pendingStoryEventId: null,
            cg2MessageDispatched: true,
            storyFlags: nextStoryFlags,
          }
        : {}),
    };
    this.isEventTimeFrozen = false;
    this.durianBriefingActive = false;
    nextState = this.applyDailyCalendarReminders(nextState);
    this.state = nextState;
    this.saveToStorage();
    this.notify(
      `DEV: Lompat ke Thn ${targetYear} Bln ${safeMonth}, Tgl ${safeDay} (${String(safeHour).padStart(2, '0')}:00)${skipPhaseCgs ? ' • CG dilewati' : ''}`,
      'info'
    );
    this.emit('full_reload');
  }

  public devResetSeasonalEventsForCurrentYear(): void {
    this.isEventTimeFrozen = false;
    this.durianBriefingActive = false;
    this.state = {
      ...this.state,
      durianHuntActive: false,
      durianHuntCollectedIds: [],
      durianHuntNpcScores: undefined,
      durianHuntClaimedYear: undefined,
      durianEventCompletedYear: undefined,
      hutQuizClaimedYear: undefined,
      pesta17ClaimedYear: undefined,
      lastNewYearCelebratedYear: undefined,
    };
    this.saveToStorage();
    this.notify('DEV: Semua status event bulanan tahun ini di-reset! Siap dites ulang.', 'success');
    this.emit('full_reload');
  }

  public devAdvanceDays(daysDelta: number, skipPhaseCgs = true): void {
    const targetTotal = Math.max(1, (this.state.totalDaysPlayed || 1) + daysDelta);
    const cal = getCalendarDateFromTotalDays(targetTotal);
    const nextStoryFlags = skipPhaseCgs
      ? {
          ...(this.state.storyFlags || {}),
          [FAMILY_ARC.cg2.flagDone]: true,
          [FAMILY_ARC.cg3.flagDone]: true,
          [FAMILY_ARC.cg5.flagDone]: true,
          seen_cg4a_graduation: true,
        }
      : this.state.storyFlags;

    let nextState: GameState = {
      ...this.state,
      totalDaysPlayed: targetTotal,
      dayOfWeek: cal.dayOfWeek,
      month: Math.max(1, Math.ceil(targetTotal / 7)),
      hour: 8,
      minute: 0,
      durianHuntActive: cal.calendarMonth === 1 && cal.calendarDay === 8 ? this.state.durianHuntActive : false,
      ...(skipPhaseCgs
        ? {
            hasSeenIntro: true,
            pendingStoryEventId: null,
            cg2MessageDispatched: true,
            storyFlags: nextStoryFlags,
          }
        : {}),
    };
    nextState = this.applyDailyCalendarReminders(nextState);
    this.state = nextState;
    this.saveToStorage();
    this.notify(
      `DEV: +${daysDelta} hari → Thn ${cal.calendarYear} Bln ${cal.calendarMonth}, Tgl ${cal.calendarDay}${skipPhaseCgs ? ' • CG dilewati' : ''}`,
      'info'
    );
    this.emit('full_reload');
  }

  public devSetNpcAffinity(target: string | 'all', value: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    const nextAff = { ...this.state.affinity };
    if (target === 'all') {
      for (const npc of NPCS) {
        nextAff[npc.id] = clamped;
      }
      this.state = {
        ...this.state,
        affinity: nextAff,
        affinityGainsToday: {},
      };
      this.saveToStorage();
      this.notify(`DEV: Afinitas SEMUA NPC diatur ke ${clamped}/100`, 'success');
    } else {
      const npc = getNpcById(target);
      nextAff[target] = clamped;
      this.state = {
        ...this.state,
        affinity: nextAff,
        affinityGainsToday: { ...(this.state.affinityGainsToday || {}), [target]: 0 },
      };
      this.saveToStorage();
      this.notify(
        `DEV: Afinitas ${npc?.name || target} diatur ke ${clamped}/100`,
        'success'
      );
    }
    this.emit();
  }

  public markIntroSeen() {
    if (this.state.hasSeenIntro) return;
    this.state = { ...this.state, hasSeenIntro: true };
    this.emit();
  }

  public markGraduationCgSeen() {
    if (this.state.storyFlags?.seen_cg4a_graduation) return;
    this.state = {
      ...this.state,
      storyFlags: { ...(this.state.storyFlags || {}), seen_cg4a_graduation: true },
    };
    this.emit();
  }

  /**
   * Central affinity helper with strict daily cap (max 2 gains/day/NPC) and
   * diminishing return curve (0-29: 100%, 30-69: 70%, 70-100: 50%, min +1).
   * Prevents any activity or daily reward from bypassing the daily quota.
   */
  private applyAffinityDeltaWithCap(
    affinityMap: Record<string, number>,
    gainsTodayMap: Record<string, number>,
    npcId: string,
    delta: number
  ): { applied: number; capped: boolean } {
    if (!npcId || delta === 0) return { applied: 0, capped: false };
    const prev = affinityMap[npcId] || 0;
    if (delta < 0) {
      const next = Math.max(0, Math.min(100, prev + delta));
      affinityMap[npcId] = next;
      return { applied: next - prev, capped: false };
    }
    const maxPerDay = ACADEMIC_CONFIG.affinityBalance.maxGainsPerDayPerNpc || MAX_AFFINITY_GAINS_PER_DAY;
    const usedToday = gainsTodayMap[npcId] || 0;
    if (usedToday >= maxPerDay) {
      return { applied: 0, capped: true };
    }
    const dr = ACADEMIC_CONFIG.affinityBalance.diminishingReturn;
    const mult = prev >= 70 ? dr['70-100'] : prev >= 30 ? dr['30-69'] : dr['0-29'];
    const scaledDelta = Math.max(1, Math.round(delta * mult));
    const next = Math.max(0, Math.min(100, prev + scaledDelta));
    affinityMap[npcId] = next;
    gainsTodayMap[npcId] = usedToday + 1;
    const nextReadyMap = getNextDayUnlockDayMap(
      this.state.npcStoryReadyAfterDay,
      npcId,
      prev,
      next,
      this.state.totalDaysPlayed || 1,
      this.state.appearance?.gender
    );
    if (nextReadyMap) {
      this.state = { ...this.state, npcStoryReadyAfterDay: nextReadyMap };
    }
    return { applied: next - prev, capped: false };
  }

  public completePhoneTutorial() {
    if (this.state.hasCompletedPhoneTutorial) return;
    const nextMessages = this.state.messages.map((m) =>
      m.npcId === 'ayah' ? { ...m, unread: false } : m
    );
    this.state = {
      ...this.state,
      hasCompletedPhoneTutorial: true,
      messages: nextMessages,
      activeObjective: PHONE_TUTORIAL_CONFIG.objectiveText,
    };
    this.emit();
  }

  public hasMetNpc(npcId: string): boolean {
    return (this.state.metNpcs || []).includes(npcId);
  }

  public markNpcMet(npcId: string) {
    if (this.hasMetNpc(npcId)) return;
    const npc = getNpcById(npcId);
    const nextMet = [...(this.state.metNpcs || []), npcId];
    const clearingKosObjective =
      npcId === 'bu_retno' &&
      this.state.activeObjective === PHONE_TUTORIAL_CONFIG.objectiveText;
    this.state = {
      ...this.state,
      metNpcs: nextMet,
      activeObjective: clearingKosObjective ? null : this.state.activeObjective,
    };
    soundFX.heart();
    this.notify(
      clearingKosObjective
        ? `Kenalan baru: ${npc?.name || npcId}! Tujuan awal tercapai.`
        : `Kenalan baru: ${npc?.name || npcId}`,
      'success'
    );
    this.emit();
  }

  public checkDialogueCondition(cond?: DialogueCondition): boolean {
    if (!cond) return true;
    const s = this.state;
    if (cond.minAffinity) {
      if ((s.affinity[cond.minAffinity.npcId] || 0) < cond.minAffinity.value) return false;
    }
    if (cond.minDay !== undefined && s.totalDaysPlayed < cond.minDay) return false;
    if (cond.minHour !== undefined && s.hour < cond.minHour) return false;
    if (cond.maxHour !== undefined && s.hour > cond.maxHour) return false;
    if (cond.requiredFlag && !s.storyFlags?.[cond.requiredFlag]) return false;
    if (cond.forbiddenFlag && s.storyFlags?.[cond.forbiddenFlag]) return false;
    if (cond.minMoney !== undefined && s.money < cond.minMoney) return false;
    if (cond.minEnergy !== undefined && s.energy < cond.minEnergy) return false;
    return true;
  }

  public applyDialogueEffect(effect?: DialogueEffect, defaultNpcId?: string) {
    if (!effect) return;
    const changes: string[] = [];
    const nextAffinity = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };

    if (effect.affinityDelta && defaultNpcId) {
      const npcName = getNpcById(defaultNpcId)?.name || defaultNpcId;
      if (effect.bypassAffinityCap) {
        const prev = nextAffinity[defaultNpcId] || 0;
        const nextVal = Math.max(0, Math.min(100, prev + effect.affinityDelta));
        const applied = nextVal - prev;
        nextAffinity[defaultNpcId] = nextVal;
        if (applied !== 0) {
          changes.push(`${applied > 0 ? '+' : ''}${applied} Afinitas ${npcName}`);
        }
      } else {
        const res = this.applyAffinityDeltaWithCap(
          nextAffinity,
          nextGainsToday,
          defaultNpcId,
          effect.affinityDelta
        );
        if (res.capped) {
          changes.push(`Afinitas ${npcName} maks hari ini (${MAX_AFFINITY_GAINS_PER_DAY}/${MAX_AFFINITY_GAINS_PER_DAY})`);
        } else if (res.applied !== 0) {
          changes.push(`${res.applied > 0 ? '+' : ''}${res.applied} Afinitas ${npcName}`);
        }
      }
    }

    let walletPatch: Pick<GameState, 'cash' | 'bankBalance' | 'money' | 'walletHistory'> | null = null;
    if (effect.moneyDelta) {
      const bal = getWalletBalances(this.state);
      const src: WalletSource =
        effect.moneyDelta > 0
          ? 'bank'
          : bal.cash >= Math.abs(effect.moneyDelta)
            ? 'cash'
            : 'bank';
      walletPatch = this.buildWalletPatch(
        this.state,
        src,
        effect.moneyDelta,
        effect.moneyDelta > 0 ? 'Bonus Cerita / Hadiah' : 'Pengeluaran Cerita'
      );
      changes.push(
        `${effect.moneyDelta > 0 ? '+' : '-'}${formatRupiah(Math.abs(effect.moneyDelta))}`
      );
    }

    let nextEnergy = this.state.energy;
    if (effect.energyDelta) {
      nextEnergy = this.clampStat(nextEnergy + effect.energyDelta);
      changes.push(`${effect.energyDelta > 0 ? '+' : ''}${effect.energyDelta} Energi`);
    }

    let nextHunger = this.state.hunger;
    if (effect.hungerDelta) {
      nextHunger = this.clampStat(nextHunger + effect.hungerDelta);
      changes.push(`${effect.hungerDelta > 0 ? '+' : ''}${effect.hungerDelta} Lapar`);
    }

    let nextMood = this.state.mood;
    if (effect.moodDelta) {
      nextMood = this.clampStat(nextMood + effect.moodDelta);
      changes.push(`${effect.moodDelta > 0 ? '+' : ''}${effect.moodDelta} Mood`);
    }

    let nextIpk = this.state.ipk;
    if (effect.ipkDelta) {
      nextIpk = Number(Math.max(0, Math.min(4, nextIpk + effect.ipkDelta)).toFixed(2));
      changes.push(`${effect.ipkDelta > 0 ? '+' : ''}${effect.ipkDelta.toFixed(2)} IPK`);
    }

    const nextFlags = { ...(this.state.storyFlags || {}) };
    if (effect.setFlag) {
      nextFlags[effect.setFlag] = true;
    }
    if (Array.isArray(effect.setFlags)) {
      effect.setFlags.forEach((flag) => {
        if (flag) nextFlags[flag] = true;
      });
    }

    const nextInv = { ...(this.state.inventory || {}) };
    if (effect.addItem) {
      nextInv[effect.addItem] = (nextInv[effect.addItem] || 0) + 1;
      const itemLabel =
        PROGRESSION.shopItems.find((s) => s.id === effect.addItem)?.name || effect.addItem;
      changes.push(`+1 ${itemLabel} (Masuk Tas)`);
    }

    const nextObjective =
      effect.setObjective !== undefined ? effect.setObjective : this.state.activeObjective;

    this.state = {
      ...this.state,
      ...(walletPatch || {}),
      affinity: nextAffinity,
      affinityGainsToday: nextGainsToday,
      energy: nextEnergy,
      hunger: nextHunger,
      mood: nextMood,
      ipk: nextIpk,
      inventory: nextInv,
      storyFlags: nextFlags,
      activeObjective: nextObjective,
    };

    if (changes.length > 0) {
      soundFX.heart();
      this.notify(changes.join(' · '), 'success');
    }
    this.emit();
  }

  public resetPhoneTutorialForDebug() {
    const legacyIds = new Set(['msg_welcome_retno', 'msg_welcome_rendi', 'msg_welcome_bambang']);
    const cleaned = this.state.messages.filter((m) => !legacyIds.has(m.id));
    const hasAyah = cleaned.some((m) => m.npcId === 'ayah');
    const nextMessages: WasapMessage[] = hasAyah
      ? cleaned.map((m) => (m.npcId === 'ayah' ? { ...m, unread: true } : m))
      : [
          {
            id: `msg_ayah_debug_${Date.now()}`,
            npcId: 'ayah',
            sender: 'npc',
            text: PHONE_TUTORIAL_CONFIG.ayahMessageText,
            timestamp: 'Bln 1 • Sen • 07:00',
            sentDay: 1,
            unread: true,
          },
          ...cleaned,
        ];
    const nextFlags = { ...(this.state.storyFlags || {}) };
    delete nextFlags.intro_retno_done;
    delete nextFlags.intro_room_briefing_done;
    delete nextFlags.intro_buddy_campus_done;
    this.state = {
      ...this.state,
      hasSeenIntro: true,
      hasCompletedPhoneTutorial: false,
      activeObjective: null,
      location: 'area_kampus',
      storyFlags: nextFlags,
      messages: nextMessages,
    };
    this.pendingSpawn = { ...NEW_GAME_CAMPUS_SPAWN };
    this.notify('Debug: Tutorial HP & alur pembuka kos direset!', 'info');
    this.emit('location');
  }

  public resetMetNpcsForDebug() {
    this.state = {
      ...this.state,
      metNpcs: [],
    };
    this.notify('Debug: Status kenalan (metNpcs) direset!', 'info');
    this.emit();
  }

  public continueSavedGame() {
    const loaded = this.loadFromStorage();
    if (loaded) {
      loaded.started = true;
      this.state = loaded;
      this.decorMode = false;
      this.setActiveDateSession(null);
      this.resetRealtimeAccumulators();
      this.evaluateFamilyArcTriggers();
      this.emit('full_reload');
    }
  }

  /**
   * Computes current monthly (7-day cycle) parent allowance based on Family Story Arc flags.
   * Replaces silent Phase 2 cutoff with narrative-driven progression:
   * 220k (initial) -> 120k (after cg2) -> 60k for 2 cycles or 0 (after cg3) -> 0 (graduated).
   */
  public getCurrentAllowance(s: GameState = this.state): number {
    if (s.graduated) return 0;
    const flags = s.storyFlags || {};
    if (flags[FAMILY_ARC.cg3.flagDone]) {
      return (s.familyAllowanceOverrideCycles || 0) > 0 ? FAMILY_ARC.cg3.tempAllowance : 0;
    }
    if (flags[FAMILY_ARC.cg2.flagDone]) {
      return FAMILY_ARC.cg2.newAllowance;
    }
    return FAMILY_ARC.settings.baseAllowance;
  }

  /**
   * Evaluates Family Story Arc thresholds (cg2 -> cg3 -> cg5) with strict sequential gating
   * and minDayGapBetweenEvents so legacy saves never chain multiple cutscenes on the same day.
   */
  public evaluateFamilyArcTriggers(opts?: {
    isDayRollover?: boolean;
    justGraduatedToday?: boolean;
  }) {
    const s = this.state;
    if (!s.started || !s.hasCompletedPhoneTutorial || !s.storyFlags?.intro_buddy_campus_done) {
      return;
    }
    if (s.pendingStoryEventId) return;

    const minGap = FAMILY_ARC.settings.minDayGapBetweenEvents ?? 1;
    if (
      typeof s.lastStoryEventDay === 'number' &&
      s.totalDaysPlayed - s.lastStoryEventDay < minGap
    ) {
      return;
    }

    const flags = s.storyFlags || {};

    // 1. CG2: Ayah berpulang
    if (!flags[FAMILY_ARC.cg2.flagDone]) {
      const hitCg2 =
        s.classesAttended >= FAMILY_ARC.cg2.thresholds.minClasses ||
        s.totalDaysPlayed >= FAMILY_ARC.cg2.thresholds.minDays;
      if (hitCg2) {
        if (!s.cg2MessageDispatched) {
          const urgentMsg: WasapMessage = {
            id: `msg_ibu_cg2_urgent_${Date.now()}`,
            npcId: 'ibu',
            sender: 'npc',
            text: FAMILY_ARC.cg2.urgentMessage.text,
            timestamp: formatClock(s),
            sentDay: s.totalDaysPlayed || 1,
            unread: true,
            emergency: true,
            quickReplies: FAMILY_ARC.cg2.urgentMessage.quickReplies,
          };
          this.state = {
            ...this.state,
            cg2MessageDispatched: true,
            activeObjective: this.state.activeObjective || FAMILY_ARC.cg2.urgentObjective,
            messages: [urgentMsg, ...this.state.messages].slice(0, 45),
          };
          soundFX.chat();
          this.notify('Pesan mendesak masuk dari Ibu di HP!', 'warning');
          this.emit();
        } else if (opts?.isDayRollover) {
          // Player rolled over to the next day without opening the urgent message -> queue CG2
          this.state = { ...this.state, pendingStoryEventId: 'cg2' };
          this.emit();
        }
      }
      return;
    }

    // 2. CG3: Dilema finansial Ibu (mesin jahit malam)
    if (!flags[FAMILY_ARC.cg3.flagDone]) {
      const hitCg3 =
        s.classesAttended >= FAMILY_ARC.cg3.thresholds.minClasses ||
        s.totalDaysPlayed >= FAMILY_ARC.cg3.thresholds.minDays;
      if (hitCg3) {
        this.state = { ...this.state, pendingStoryEventId: 'cg3' };
        this.emit();
      }
      return;
    }

    // 3. CG5: Krisis kesehatan Ibu di RS (never on same day as graduation meeting 64 / cg4a)
    if (!flags[FAMILY_ARC.cg5.flagDone]) {
      if (opts?.justGraduatedToday) return;
      const avoidGrad = FAMILY_ARC.cg5.thresholds.avoidGraduationClasses ?? 64;
      if (s.classesAttended === avoidGrad && !flags.seen_cg4a_graduation) return;
      const hitCg5 =
        s.classesAttended >= FAMILY_ARC.cg5.thresholds.minClasses ||
        s.phase >= FAMILY_ARC.cg5.thresholds.minPhase ||
        s.totalDaysPlayed >= FAMILY_ARC.cg5.thresholds.minDays;
      if (hitCg5) {
        this.state = { ...this.state, pendingStoryEventId: 'cg5' };
        this.emit();
      }
    }
  }

  /**
   * Called when SmartphoneModal closes. If Ibu's urgent CG2 message was read, queue CG2 now!
   */
  public onPhoneClosed() {
    const s = this.state;
    if (
      s.cg2MessageDispatched &&
      !s.storyFlags?.[FAMILY_ARC.cg2.flagDone] &&
      !s.pendingStoryEventId
    ) {
      const hasUnreadIbu = s.messages.some((m) => m.npcId === 'ibu' && m.unread);
      if (!hasUnreadIbu) {
        this.state = { ...this.state, pendingStoryEventId: 'cg2' };
        this.emit();
      }
    }
  }

  public clearPendingStoryEvent() {
    if (!this.state.pendingStoryEventId) return;
    this.state = { ...this.state, pendingStoryEventId: null };
    this.emit();
  }

  public completeFamilyCg2() {
    if (this.state.storyFlags?.[FAMILY_ARC.cg2.flagDone]) {
      this.clearPendingStoryEvent();
      return;
    }
    const followMsg: WasapMessage = {
      id: `msg_ibu_cg2_after_${Date.now()}`,
      npcId: 'ibu',
      sender: 'npc',
      text: FAMILY_ARC.cg2.followUpMessage.text,
      timestamp: formatClock(this.state),
      sentDay: this.state.totalDaysPlayed || 1,
      unread: true,
      emergency: true,
      quickReplies: FAMILY_ARC.cg2.followUpMessage.quickReplies,
    };
    const nextObjective =
      this.state.activeObjective === FAMILY_ARC.cg2.urgentObjective
        ? null
        : this.state.activeObjective;

    this.state = {
      ...this.state,
      pendingStoryEventId: null,
      cg2MessageDispatched: true,
      lastStoryEventDay: this.state.totalDaysPlayed,
      activeObjective: nextObjective,
      mood: this.clampStat(this.state.mood + FAMILY_ARC.cg2.moodDelta),
      energy: this.clampStat(Math.max(5, this.state.energy + FAMILY_ARC.cg2.energyDelta)),
      storyFlags: {
        ...(this.state.storyFlags || {}),
        [FAMILY_ARC.cg2.flagDone]: true,
      },
      messages: [followMsg, ...this.state.messages].slice(0, 45),
    };
    this.notify(
      `Kiriman keluarga kini ${formatRupiah(FAMILY_ARC.cg2.newAllowance)}/siklus. Tetap kuat demi Ibu.`,
      'info'
    );
    this.emit();
  }

  public prepareFamilyCg3() {
    const preMsg: WasapMessage = {
      id: `msg_ibu_cg3_pre_${Date.now()}`,
      npcId: 'ibu',
      sender: 'npc',
      text: FAMILY_ARC.cg3.preMessage.text,
      timestamp: formatClock(this.state),
      sentDay: this.state.totalDaysPlayed || 1,
      unread: false,
      emergency: true,
      quickReplies: FAMILY_ARC.cg3.preMessage.quickReplies,
    };
    this.state = {
      ...this.state,
      pendingStoryEventId: null,
      messages: [preMsg, ...this.state.messages].slice(0, 45),
    };
    this.emit();
  }

  public resolveFamilyCg3Choice(choice: 'send_help' | 'temp_help' | 'self_reliant') {
    let workingState: GameState = this.state;
    let nextMood = this.state.mood;
    let nextEnergy = this.state.energy;
    let nextOverrideCycles = 0;
    let nextSupportActive = Boolean(this.state.familySupportActive);
    let nextObjective = this.state.activeObjective;
    let replyText = FAMILY_ARC.cg3.replySelfReliant;
    let toastText = 'Kiriman Ibu dihentikan. Saatnya mandiri!';

    const totalAvail = getWalletBalances(this.state).total;
    if (choice === 'send_help' && totalAvail >= FAMILY_ARC.cg3.sendHelpAmount) {
      const wp = this.spendBankFirstPatch(
        workingState,
        FAMILY_ARC.cg3.sendHelpAmount,
        'Transfer Bantu Ibu'
      );
      workingState = { ...workingState, ...wp };
      nextMood = this.clampStat(nextMood + FAMILY_ARC.cg3.sendHelpMoodDelta);
      nextSupportActive = true;
      replyText = FAMILY_ARC.cg3.replySendHelp;
      toastText = `Kirim bantu Ibu ${formatRupiah(FAMILY_ARC.cg3.sendHelpAmount)} · Kiriman Rp0 · Mood +${FAMILY_ARC.cg3.sendHelpMoodDelta}`;
      soundFX.heart();
    } else if (choice === 'temp_help') {
      nextOverrideCycles = FAMILY_ARC.cg3.tempAllowanceCycles;
      nextMood = this.clampStat(nextMood + FAMILY_ARC.cg3.tempHelpMoodDelta);
      replyText = FAMILY_ARC.cg3.replyTempHelp;
      toastText = `Bantuan sementara ${formatRupiah(FAMILY_ARC.cg3.tempAllowance)} untuk ${FAMILY_ARC.cg3.tempAllowanceCycles} siklus · Mood ${FAMILY_ARC.cg3.tempHelpMoodDelta}`;
    } else {
      nextEnergy = this.clampStat(Math.max(5, nextEnergy + FAMILY_ARC.cg3.selfReliantEnergyDelta));
      nextObjective = nextObjective || FAMILY_ARC.cg3.selfReliantObjective;
      replyText = FAMILY_ARC.cg3.replySelfReliant;
      toastText = `Kiriman dihentikan (Rp0) · Energi ${FAMILY_ARC.cg3.selfReliantEnergyDelta}`;
    }

    const ibuReply: WasapMessage = {
      id: `msg_ibu_cg3_reply_${Date.now()}`,
      npcId: 'ibu',
      sender: 'npc',
      text: replyText,
      timestamp: formatClock(this.state),
      sentDay: this.state.totalDaysPlayed || 1,
      unread: true,
      emergency: true,
    };

    this.state = {
      ...workingState,
      mood: nextMood,
      energy: nextEnergy,
      familyAllowanceOverrideCycles: nextOverrideCycles,
      familySupportActive: nextSupportActive,
      activeObjective: nextObjective,
      lastStoryEventDay: this.state.totalDaysPlayed,
      storyFlags: {
        ...(this.state.storyFlags || {}),
        [FAMILY_ARC.cg3.flagDone]: true,
        [FAMILY_ARC.cg3.flagReflection]: true,
      },
      messages: [ibuReply, ...this.state.messages].slice(0, 45),
    };
    this.notify(toastText, choice === 'send_help' ? 'success' : 'info');
    this.emit();
  }

  public prepareFamilyCg5() {
    const emergencyMsg: WasapMessage = {
      id: `msg_ibu_cg5_emerg_${Date.now()}`,
      npcId: 'ibu',
      sender: 'npc',
      text: FAMILY_ARC.cg5.emergencyMessage.text,
      timestamp: formatClock(this.state),
      sentDay: this.state.totalDaysPlayed || 1,
      unread: false,
      emergency: true,
      quickReplies: FAMILY_ARC.cg5.emergencyMessage.quickReplies,
    };
    this.state = {
      ...this.state,
      pendingStoryEventId: null,
      messages: [emergencyMsg, ...this.state.messages].slice(0, 45),
    };
    this.emit();
  }

  public resolveFamilyCg5Choice(choice: 'pay_full' | 'installment' | 'partial') {
    let workingState: GameState = this.state;
    const totalAvail = getWalletBalances(this.state).total;
    let nextMood = this.state.mood;
    let nextDebt = 0;
    let nextInst = 0;
    let recovered = false;
    let replyText = FAMILY_ARC.cg5.replyInstallment;
    let toastText = '';

    if (choice === 'pay_full' && totalAvail >= FAMILY_ARC.cg5.totalBill) {
      const wp = this.spendBankFirstPatch(workingState, FAMILY_ARC.cg5.totalBill, 'Biaya RS Ibu (Lunas)');
      workingState = { ...workingState, ...wp };
      nextMood = this.clampStat(nextMood + FAMILY_ARC.cg5.fullPayMoodDelta);
      recovered = true;
      replyText = FAMILY_ARC.cg5.replyPaidFull;
      toastText = `Biaya RS Ibu lunas (${formatRupiah(FAMILY_ARC.cg5.totalBill)})! Mood +${FAMILY_ARC.cg5.fullPayMoodDelta}`;
      soundFX.fanfare();
    } else if (choice === 'partial' && totalAvail >= FAMILY_ARC.cg5.partialDownPayment) {
      const wp = this.spendBankFirstPatch(
        workingState,
        FAMILY_ARC.cg5.partialDownPayment,
        'DP Biaya RS Ibu'
      );
      workingState = { ...workingState, ...wp };
      nextDebt = FAMILY_ARC.cg5.partialRemainingDebt;
      nextInst = FAMILY_ARC.cg5.partialInstallmentAmount;
      replyText = FAMILY_ARC.cg5.replyPartial;
      toastText = `DP RS ${formatRupiah(FAMILY_ARC.cg5.partialDownPayment)} dibayar · Sisa cicilan ${formatRupiah(nextDebt)}`;
      soundFX.coin();
    } else {
      nextDebt = FAMILY_ARC.cg5.installmentTotal;
      nextInst = FAMILY_ARC.cg5.installmentAmount;
      replyText = FAMILY_ARC.cg5.replyInstallment;
      toastText = `Cicilan RS Ibu aktif: 3× ${formatRupiah(nextInst)}/siklus (Total ${formatRupiah(nextDebt)})`;
    }

    const ibuReply: WasapMessage = {
      id: `msg_ibu_cg5_reply_${Date.now()}`,
      npcId: 'ibu',
      sender: 'npc',
      text: replyText,
      timestamp: formatClock(this.state),
      sentDay: this.state.totalDaysPlayed || 1,
      unread: true,
      emergency: true,
    };

    this.state = {
      ...workingState,
      mood: nextMood,
      hospitalDebtRemaining: nextDebt,
      hospitalInstallmentAmount: nextInst,
      familySupportActive: true,
      lastStoryEventDay: this.state.totalDaysPlayed,
      storyFlags: {
        ...(this.state.storyFlags || {}),
        [FAMILY_ARC.cg5.flagDone]: true,
        ...(recovered ? { [FAMILY_ARC.cg5.flagRecovered]: true } : {}),
      },
      messages: [ibuReply, ...this.state.messages].slice(0, 45),
    };
    this.notify(toastText, recovered ? 'success' : 'info');
    this.emit();
  }

  public triggerFamilyArcForDebug(id: 'cg2' | 'cg3' | 'cg5') {
    const nextFlags = { ...(this.state.storyFlags || {}) };
    if (id === 'cg2') {
      delete nextFlags[FAMILY_ARC.cg2.flagDone];
      this.state = {
        ...this.state,
        storyFlags: nextFlags,
        cg2MessageDispatched: true,
        pendingStoryEventId: 'cg2',
      };
    } else if (id === 'cg3') {
      nextFlags[FAMILY_ARC.cg2.flagDone] = true;
      delete nextFlags[FAMILY_ARC.cg3.flagDone];
      delete nextFlags[FAMILY_ARC.cg3.flagReflection];
      this.state = {
        ...this.state,
        storyFlags: nextFlags,
        pendingStoryEventId: 'cg3',
      };
    } else if (id === 'cg5') {
      nextFlags[FAMILY_ARC.cg2.flagDone] = true;
      nextFlags[FAMILY_ARC.cg3.flagDone] = true;
      delete nextFlags[FAMILY_ARC.cg5.flagDone];
      delete nextFlags[FAMILY_ARC.cg5.flagRecovered];
      this.state = {
        ...this.state,
        storyFlags: nextFlags,
        pendingStoryEventId: 'cg5',
      };
    }
    this.notify(`Debug: Memicu Family Arc (${id.toUpperCase()})`, 'info');
    this.emit();
  }

  public resetFamilyArcForDebug() {
    const nextFlags = { ...(this.state.storyFlags || {}) };
    delete nextFlags[FAMILY_ARC.cg2.flagDone];
    delete nextFlags[FAMILY_ARC.cg3.flagDone];
    delete nextFlags[FAMILY_ARC.cg3.flagReflection];
    delete nextFlags[FAMILY_ARC.cg5.flagDone];
    delete nextFlags[FAMILY_ARC.cg5.flagRecovered];
    this.state = {
      ...this.state,
      storyFlags: nextFlags,
      pendingStoryEventId: null,
      cg2MessageDispatched: false,
      lastStoryEventDay: undefined,
      familyAllowanceOverrideCycles: 0,
      hospitalDebtRemaining: 0,
      hospitalInstallmentAmount: 0,
      familySupportActive: false,
      messages: this.state.messages.filter((m) => m.npcId !== 'ibu'),
    };
    this.notify('Debug: Seluruh Family Arc (CG2/CG3/CG5) direset!', 'info');
    this.emit();
  }

  public forceMonthlyCycleForDebug() {
    const nextMonth = this.state.month + 1;
    const updated = this.processMonthlyCycle({ ...this.state, month: nextMonth, dayOfWeek: 1 }, nextMonth);
    this.state = updated;
    this.emit();
  }

  public resetToTitle() {
    this.state = { ...this.state, started: false };
    this.decorMode = false;
    this.storyBusy = false;
    this.listeners.forEach((l) => l());
  }

  public updateAppearance(appearance: CharacterAppearance) {
    this.state = { ...this.state, appearance: normalizePlayerAppearance(appearance) };
    soundFX.tap();
    this.notify('Tampilan karakter berhasil diperbarui!', 'success');
    this.emit('appearance');
  }

  public getActiveKosLocation(): 'kos_tier1' | 'kos_tier2' | 'kos_tier3' {
    return this.state.kosTier === 3 ? 'kos_tier3' : this.state.kosTier === 2 ? 'kos_tier2' : 'kos_tier1';
  }

  public getActiveKosConfig(): KosTierConfig {
    return PROGRESSION.kosTiers.find((k) => k.tier === this.state.kosTier) || PROGRESSION.kosTiers[0];
  }

  public getActiveKosEntranceLocation(): LocationId {
    return this.state.kosTier === 3
      ? 'kos_tier3_common'
      : this.state.kosTier === 2
        ? 'kos_tier2_common'
        : 'kos_tier1_common';
  }

  private setActiveDateSession(session: ActiveDateSession | null) {
    this.activeDateSession = session;
    activeDateSessionRef = session;
  }

  public clearDateSession(emitRebuild = false) {
    if (!this.activeDateSession && !activeDateSessionRef) return;
    this.setActiveDateSession(null);
    if (emitRebuild) {
      this.emit('time');
    }
  }

  public startDateSession(
    npcId: string,
    spotId: DateSpotId
  ): { ok: boolean; message?: string; config?: DateSpotTeleportConfig } {
    const npc = getNpcById(npcId);
    if (!npc || this.state.partnerNpcId !== npcId) {
      return { ok: false, message: 'Bukan pasanganmu saat ini.' };
    }
    if (this.state.lastDateDay === this.state.totalDaysPlayed) {
      return { ok: false, message: `Kamu sudah kencan dengan ${npc.name} hari ini.` };
    }
    const cfg = DATE_SPOT_TELEPORT_CONFIG[spotId];
    if (!cfg) {
      return { ok: false, message: 'Lokasi kencan tidak ditemukan.' };
    }
    this.setActiveDateSession({
      npcId,
      spotId,
      locationId: cfg.locationId,
      mcSpawn: { ...cfg.mcSpawn },
      partnerSpawn: { ...cfg.partnerSpawn },
      inDialog: true,
      completed: false,
    });
    const moved = this.travelTo(
      cfg.locationId,
      { x: cfg.mcSpawn.x, y: cfg.mcSpawn.y },
      0,
      { bypassCooldown: true, preserveDateSession: true }
    );
    if (!moved) {
      this.setActiveDateSession(null);
      return { ok: false, message: 'Tidak bisa menuju lokasi kencan saat ini.' };
    }
    return { ok: true, config: cfg };
  }

  public finishDateDialogSession(npcId?: string) {
    const session = this.activeDateSession;
    if (!session) return;
    if (npcId && session.npcId !== npcId) return;
    if (!session.completed) {
      // Kencan dibatalkan sebelum selesai: langsung kembalikan jadwal normal NPC pasangan
      this.clearDateSession(true);
      return;
    }
    if (session.inDialog) {
      this.setActiveDateSession({ ...session, inDialog: false });
      this.emit('date_session');
    }
  }

  public travelTo(
    target: LocationId | 'active_kos',
    spawn?: { x: number; y: number },
    fare = 0,
    options?: { bypassCooldown?: boolean; preserveDateSession?: boolean }
  ) {
    const now = Date.now();
    if (!options?.bypassCooldown && fare === 0 && now - this.lastPortalTravelMs < 500) {
      return false;
    }
    this.lastPortalTravelMs = now;
    if (!options?.preserveDateSession && this.activeDateSession) {
      this.setActiveDateSession(null);
    }
    let dest: LocationId =
      target === 'active_kos' ? this.getActiveKosEntranceLocation() : target;

    // Gate Nawa Corp Ruang Kerja & Ruangan Bos until Phase 3 (Pasca-Lulus)
    if ((dest === 'kantor_workspace' || dest === 'kantor_boss') && this.state.phase < 3) {
      const roomLabel = dest === 'kantor_boss' ? 'Ruangan Bos' : 'Ruang Kerja';
      soundFX.errorBuzz();
      this.notify(
        `Akses ${roomLabel} Nawa Corp khusus karyawan! Baru terbuka setelah masuk Fase 3 (Pasca-Lulus).`,
        'warning'
      );
      return false;
    }

    // Enforce real kos gate curfew when trying to enter Kos Tier 1 (22:00) or Tier 2 (23:00) from outside
    const currentlyInsideTier1 =
      this.state.location === 'kos_tier1' || this.state.location === 'kos_tier1_common';
    const currentlyInsideTier2 =
      this.state.location === 'kos_tier2' || this.state.location === 'kos_tier2_common';
    const currentlyInsideTargetKos =
      dest === 'kos_tier1' || dest === 'kos_tier1_common'
        ? currentlyInsideTier1
        : dest === 'kos_tier2' || dest === 'kos_tier2_common'
          ? currentlyInsideTier2
          : this.state.location === dest;
    const h = this.state.hour;
    const isTier1Locked =
      (dest === 'kos_tier1' || dest === 'kos_tier1_common') && (h >= 22 || h < 5);
    const isTier2Locked =
      (dest === 'kos_tier2' || dest === 'kos_tier2_common') && (h >= 23 || h < 5);
    if (!currentlyInsideTargetKos && (isTier1Locked || isTier2Locked)) {
      const kosName = isTier1Locked ? 'Kos Bu Retno' : 'Kos Ci Popon';
      const curfewStr = isTier1Locked ? '22:00' : '23:00';
      soundFX.errorBuzz();
      this.notify(
        `Gerbang ${kosName} sudah dikunci (jam malam ${curfewStr})! Numpang tidur dulu di Warkop Bang Den atau Masjid Jami sampai pagi.`,
        'warning'
      );
      if (fare > 0) {
        // Ojol drops player safely outside the locked gate instead of teleporting inside
        dest = isTier1Locked ? 'gang_kos' : 'area_kafe';
        spawn = undefined;
      } else {
        return false;
      }
    }
    if (fare > 0) {
      if (this.getCash() < fare) {
        soundFX.errorBuzz();
        this.notify(
          this.formatCashOnlyInsufficientMessage(fare, 'Pangkalan Ojol Kang Epat'),
          'warning'
        );
        return false;
      }
      const destLabel = LOCATIONS[dest]?.name || dest;
      const wp = this.buildWalletPatch(this.state, 'cash', -fare, `Ojol: ke ${destLabel}`);
      this.state = { ...this.state, ...wp };
    }
    this.decorMode = false;
    const nextPending = null;
    const nextTriggered = this.state.kosEventTriggeredToday;

    let nextObjective = this.state.activeObjective;
    if (
      (dest === 'kampus' ||
        dest === 'campus_hallway' ||
        dest === 'campus_classroom' ||
        dest === 'campus_tata_boga' ||
        dest === 'campus_seni') &&
      this.state.storyFlags?.intro_buddy_campus_done &&
      nextObjective &&
      nextObjective.toLowerCase().includes('kampus')
    ) {
      nextObjective = null;
    }

    this.state = {
      ...this.state,
      location: dest,
      activeObjective: nextObjective,
      pendingKosEventId: nextPending,
      kosEventTriggeredToday: nextTriggered,
    };
    this.pendingSpawn = spawn || null;
    soundFX.door();
    this.emit('location');
    return true;
  }

  public getOjolFare(): number {
    const kangEpatAff = this.state.affinity.kang_epat || 0;
    return kangEpatAff >= 70 ? 5000 : 10000;
  }

  public pushWasapMessage(msg: Omit<WasapMessage, 'id' | 'timestamp'>) {
    const fullMsg: WasapMessage = {
      ...msg,
      text: formatTextForMajor(msg.text, this.state.majorId),
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatClock(this.state),
      sentDay: msg.sentDay ?? (this.state.totalDaysPlayed || 1),
      unread: msg.sender === 'npc',
    };
    this.state = {
      ...this.state,
      messages: [fullMsg, ...this.state.messages].slice(0, 45),
    };
    if (msg.sender === 'npc') {
      soundFX.chat();
    }
    this.emit();
  }

  public markChatRead(npcId: string) {
    let changed = false;
    const updated = this.state.messages.map((m) => {
      if (m.npcId === npcId && m.unread) {
        changed = true;
        return { ...m, unread: false };
      }
      return m;
    });
    if (changed) {
      this.state = { ...this.state, messages: updated };
      this.emit();
    }
  }

  public replyToWasap(messageId: string, replyIndex: number) {
    const target = this.state.messages.find((m) => m.id === messageId);
    if (!target || !target.quickReplies || !target.quickReplies[replyIndex]) return;
    const chosen = target.quickReplies[replyIndex];

    if (chosen.moneyDelta && chosen.moneyDelta < 0 && this.getBankBalance() < Math.abs(chosen.moneyDelta)) {
      this.notify(
        this.formatBankInsufficientMessage(Math.abs(chosen.moneyDelta), 'transfer lewat Wasap'),
        'warning'
      );
      return;
    }

    const updated = this.state.messages.map((m) =>
      m.id === messageId ? { ...m, quickReplies: undefined, unread: false } : m
    );
    const ts = formatClock(this.state);
    const playerMsg: WasapMessage = {
      id: `reply_${Date.now()}`,
      npcId: target.npcId,
      sender: 'player',
      text: chosen.replyText,
      timestamp: ts,
      sentDay: this.state.totalDaysPlayed || 1,
      unread: false,
    };
    const followMsg: WasapMessage = {
      id: `follow_${Date.now() + 1}`,
      npcId: target.npcId,
      sender: 'npc',
      text: chosen.npcFollowUp,
      timestamp: ts,
      sentDay: this.state.totalDaysPlayed || 1,
      unread: false,
      emergency: Boolean(target.emergency),
    };

    const nextAff = { ...this.state.affinity };
    if (chosen.affinityGain) {
      nextAff[target.npcId] = Math.min(100, (nextAff[target.npcId] || 0) + chosen.affinityGain);
      soundFX.heart();
    }

    const walletPatch = chosen.moneyDelta
      ? this.buildWalletPatch(
          this.state,
          'bank',
          chosen.moneyDelta,
          chosen.moneyDelta < 0 ? 'Transfer via Wasap' : 'Kiriman via Wasap'
        )
      : {};
    const nextMood = chosen.moodDelta
      ? this.clampStat(this.state.mood + chosen.moodDelta)
      : this.state.mood;

    if (chosen.moneyDelta && chosen.moneyDelta < 0) {
      soundFX.coin();
      this.notify(
        `Berhasil kirim ${formatRupiah(Math.abs(chosen.moneyDelta))} dari ATM!${chosen.moodDelta ? ` Mood +${chosen.moodDelta}` : ''}`,
        'success'
      );
    } else if (chosen.moodDelta && chosen.moodDelta > 0) {
      soundFX.heart();
      this.notify(`Balasan hangat terkirim! Mood +${chosen.moodDelta}`, 'success');
    }

    this.state = {
      ...this.state,
      ...walletPatch,
      mood: nextMood,
      affinity: nextAff,
      messages: [followMsg, playerMsg, ...updated].slice(0, 45),
    };
    this.emit();
  }

  private clampStat(v: number): number {
    return Math.max(0, Math.min(100, Math.round(v)));
  }

  private applyDayRollover(
    baseState: GameState,
    dayRoll: number,
    options?: { reason?: string }
  ): GameState {
    let nextState = { ...baseState };
    let { month, dayOfWeek, totalDaysPlayed } = nextState;

    for (let i = 0; i < dayRoll; i++) {
      // Auto-mark Alpa & advance Q slot if previous day was a scheduled class day and player skipped
      if (
        nextState.started &&
        !nextState.graduated &&
        PROGRESSION.classDays.includes(((dayOfWeek - 1) % 7) + 1) &&
        !nextState.attendedClassToday &&
        nextState.lastProcessedClassDay !== totalDaysPlayed &&
        nextState.classesAttended < nextState.classesNeededToGraduate
      ) {
        const slotIdx = nextState.classesAttended;
        const missedSem = Math.floor(slotIdx / MEETINGS_PER_SEMESTER) + 1;
        const missedQ = (slotIdx % MEETINGS_PER_SEMESTER) + 1;
        const isQ8 = missedQ === MEETINGS_PER_SEMESTER;
        const qMissed = isQ8 ? `Q${missedQ} UAS` : `Q${missedQ}`;
        const nextGrades = [...(nextState.grades || [])];
        nextGrades[slotIdx] = ALPA_SCORE;
        const nextAttended = Math.min(nextState.classesNeededToGraduate, slotIdx + 1);
        const nextQNum = (nextAttended % MEETINGS_PER_SEMESTER) + 1;
        const qNext = nextQNum === MEETINGS_PER_SEMESTER ? `Q${nextQNum} UAS` : `Q${nextQNum}`;
        const missedDayOfWeek = ((dayOfWeek - 1) % 7) + 1;
        const activeClass = getActiveClassroomConfig(nextState.majorId, missedDayOfWeek);

        nextState.grades = nextGrades;
        nextState.alpaIndices = Array.from(new Set([...(nextState.alpaIndices || []), slotIdx]));
        nextState.classesAttended = nextAttended;
        nextState.ipk = calculateIpk(nextGrades);
        nextState.lastProcessedClassDay = totalDaysPlayed;

        // Send anti-duplicated Wasap reminder alternating Lia (even Q) / Rendi (odd Q)
        const senderId: 'lia' | 'rendi' = missedQ % 2 === 0 ? 'lia' : 'rendi';
        const msgId = `alpa_${missedSem}_q${missedQ}_${totalDaysPlayed}`;
        if (!nextState.messages.some((m) => m.id === msgId)) {
          const broSist = nextState.appearance.gender === 'cewek' ? 'Sist' : 'Bro';
          const text =
            senderId === 'lia'
              ? isQ8
                ? `Yaahh kamu kelewat ${qMissed} hari ini 😔 Bobotnya 2x padahal di ${activeClass.roomName} bareng ${activeClass.lecturerName}. Cepat cek SIAKAD ya buat ikut remedial (maks 3.20) sebelum semester ditutup!`
                : `Eh, tadi kamu nggak kelihatan di ${activeClass.roomName} nih 😅 ${qMissed} jadi alpa deh. Untungnya masih bisa ikut remedial di SIAKAD (mentok 3.20). Jangan kelewat jadwal ${qNext} bareng ${activeClass.lecturerName} yaa!`
              : isQ8
                ? `${broSist}, hari ini kan UAS (${qMissed}) di ${activeClass.roomName}, kok nggak muncul? Bobotnya gede tuh 2x! Cek SIAKAD deh, mumpung masih bisa remedial (mentok 3.20) 😅`
                : `Woy, bolos ya tadi? Di absen ${activeClass.lecturerName} nama kamu kosong tuh (${qMissed} alpa) wkwk. Aman kok, masih bisa dikejar lewat remedial di SIAKAD (maks 3.20). Nanti ${qNext} di ${activeClass.roomName} jangan sampai lewat lagi!`;
          const reminderMsg: WasapMessage = {
            id: msgId,
            npcId: senderId,
            sender: 'npc',
            text,
            timestamp: formatClock(nextState),
            sentDay: nextState.totalDaysPlayed || 1,
            unread: true,
          };
          nextState.messages = [reminderMsg, ...nextState.messages].slice(0, 45);
        }

        this.notify(
          `Kelas ${qMissed} terlewat (Alpa). Jadwal berikutnya: ${qNext}. Bisa remedial (maks ${REMEDIAL_SCORE_CAP.toFixed(2)}) di SIAKAD.`,
          'warning'
        );
      }

      // If rolling over after finishing ONLY morning office shift (no afternoon shift), pay 50% proportional base pay
      if (nextState.officeMorningShiftDone && !nextState.officeAfternoonShiftDone) {
        const shiftJobId = nextState.officeShiftJobId || 'karir_profesional';
        const halfBase =
          shiftJobId === 'seni_desainer_grafis'
            ? Math.round(getSeniCareerRank(nextState.seniTotalShifts || 0).dailyBasePay * 0.5)
            : Math.round(getCareerRank(nextState.careerLevel).dailyBasePay * 0.5);
        if (shiftJobId === 'seni_desainer_grafis') {
          const bankPatch = this.buildWalletPatch(
            nextState,
            'bank',
            halfBase,
            'Gaji Proporsional Sesi Pagi (50%): Desainer Grafis'
          );
          nextState = { ...nextState, ...bankPatch };
          this.notify(
            `Sesi Pagi Nawa Corp kemarin dibayar proporsional 50% (+${formatRupiah(halfBase)} masuk ATM).`,
            'info'
          );
        } else {
          nextState.weeklyPendingSalary = (nextState.weeklyPendingSalary || 0) + halfBase;
          this.notify(
            `Sesi Pagi Nawa Corp kemarin masuk Slip Gaji Jumat proporsional 50% (+${formatRupiah(halfBase)}).`,
            'info'
          );
        }
      }

      // If rolling past Friday (day 5) with pending Friday career salary, disburse automatically!
      if (dayOfWeek === 5 && nextState.weeklyPendingSalary > 0) {
        nextState = this.disburseFridayPayroll(nextState, month);
      }

      dayOfWeek += 1;
      totalDaysPlayed += 1;
      nextState.attendedClassToday = false;
      nextState.workedToday = false;
      nextState.workedJobIdsToday = [];
      nextState.officeMorningShiftDone = false;
      nextState.officeAfternoonShiftDone = false;
      nextState.officeMorningMinigameId = null;
      nextState.officeAfternoonMinigameId = null;
      nextState.officeMorningScore = null;
      nextState.officeShiftJobId = null;
      nextState.ojolTripsToday = 0;
      nextState.vitaminsBoughtToday = 0;
      nextState.vitaminsUsedToday = 0;
      nextState.joggedToday = false;
      nextState.tidiedRoomToday = false;
      nextState.perfumeActiveToday = false;
      nextState.catFedToday = false;
      nextState.mistyInteractedToday = false;
      nextState.jagoInteractedToday = false;
      nextState.cupangFedToday = false;
      nextState.lovebirdInteractedToday = false;
      nextState.suitPlayedToday = false;
      nextState.studyHangoutToday = false;
      nextState.prayedToday = false;
      nextState.talkedToday = {};
      nextState.giftedToday = {};
      nextState.affinityGainsToday = {};
      this.microChoiceDoneToday.clear();
      this.setActiveDateSession(null);
      if (isSunday(dayOfWeek)) {
        nextState.pasarKagetBoughtIds = [];
        this.notify(
          '🎪 Pasar Kaget Minggu Pagi buka di Gang Kos (06:00–11:30)!',
          'info'
        );
      }

      // KosMart Online: Paket Outfit yang dipesan kemarin tiba pagi ini!
      const pendingOrders = nextState.pendingOnlineOrders || [];
      if (pendingOrders.length > 0) {
        const arrived = pendingOrders.filter((o) => o.arrivalDay <= totalDaysPlayed);
        if (arrived.length > 0) {
          const remaining = pendingOrders.filter((o) => o.arrivalDay > totalDaysPlayed);
          const mergedOwned = new Set<OutfitId>([
            ...nextState.ownedOutfits,
            ...arrived.map((o) => o.outfitId),
          ]);
          nextState.ownedOutfits = Array.from(mergedOwned);
          nextState.pendingOnlineOrders = remaining;
          const names = arrived.map((o) => o.name).join(', ');
          this.notify(
            `📦 Paket KosMart sampai! ${names} sudah masuk Lemari Kamar Kos.`,
            'success'
          );
        }
      }

      // NawaJobs 3-Day Recruitment Progression (H+1 Interview Ready -> H+2 Hari Pertama Kerja)
      // Single source of truth: ONLY iterate generic jobApplications and strictly validate allowedMajors.
      const activeMajorNow = normalizeMajorId(nextState.majorId);
      const nextJobApps: Record<string, JobApplicationState> = {
        ...(nextState.jobApplications || {}),
      };
      let nextLegacyApp =
        activeMajorNow === 'tata_boga' ? nextState.jobApplication || null : null;

      for (const [listingId, app] of Object.entries(nextJobApps)) {
        const listing = getJobListingById(listingId);
        // Never send Wasap invites for unknown listings or listings outside the player's current major
        if (!listing || !listing.allowedMajors.includes(activeMajorNow)) {
          continue;
        }
        const venueName = listing.workplaceName;
        const roleName = listing.title;
        const interviewerId = listing.interviewerNpcId;
        const interviewerName =
          interviewerId === 'hendra'
            ? 'Pak Hendra'
            : interviewerId === 'jessyln'
              ? 'Jessyln'
              : 'Bang Tegar';
        const inviteLocationHint =
          interviewerId === 'hendra'
            ? 'area kantor (07:00–09:00) atau Kantor Nawa Corp (09:00–12:00)'
            : interviewerId === 'jessyln'
              ? 'Kafe Kopi Senja (10:00–21:00)'
              : venueName;
        const isTataBogaListing =
          listingId === 'boga_kantin_head_chef' || listingId === 'boga_kafe_pastry_cook';

        if (app.status === 'applied' && totalDaysPlayed >= app.appliedDay + 1) {
          const updated: JobApplicationState = {
            ...app,
            jobId: listingId,
            status: 'interview_ready',
          };
          nextJobApps[listingId] = updated;
          if (isTataBogaListing) {
            nextLegacyApp = updated;
          }
          this.notify(
            `📩 NawaJobs: ${interviewerName} mengundangmu interview ${roleName} hari ini di ${venueName}!`,
            'info'
          );
          const msgId = `nawajobs_invite_${totalDaysPlayed}_${listingId}`;
          const alreadyHasInvite = nextState.messages.some((m) => m.id === msgId);
          if (!alreadyHasInvite) {
            const inviteText =
              interviewerId === 'hendra'
                ? `Selamat pagi. CV kamu di NawaJobs untuk posisi ${roleName} sudah saya tinjau. Jadwal interview dibuka hari ini—silakan temui saya di ${inviteLocationHint}, atau langsung mulai lewat aplikasi NawaJobs.`
                : interviewerId === 'jessyln'
                  ? `Hai! Aku udah cek CV & portofolio kamu di NawaJobs buat ${roleName}. Hari ini kita interview yuk! Temui aku di ${inviteLocationHint}, atau mulai langsung lewat aplikasi NawaJobs ya!`
                  : `Halo! CV kamu di NawaJobs sudah gue baca. Hari ini jadwal interview ${roleName} untuk ${venueName}. Bisa langsung temui gue di lokasi atau buka aplikasi NawaJobs di HP ya!`;
            nextState.messages = [
              ...nextState.messages,
              {
                id: msgId,
                npcId: interviewerId,
                sender: 'npc',
                text: inviteText,
                timestamp: `Bln ${month} • 07:15`,
                sentDay: totalDaysPlayed || 1,
                unread: true,
              },
            ];
          }
        } else if (
          app.status === 'hired_pending' &&
          typeof app.hiredDay === 'number' &&
          totalDaysPlayed >= app.hiredDay + 1
        ) {
          const updated: JobApplicationState = {
            ...app,
            jobId: listingId,
            status: 'hired',
          };
          nextJobApps[listingId] = updated;
          if (isTataBogaListing) {
            nextLegacyApp = updated;
          }
          this.notify(
            `🎉 Hari pertama kerja! Shift ${roleName} di ${listing.workplaceLabel} kini resmi dibuka!`,
            'success'
          );
        }

        // Unified one-time First-Day Work Wasap reminder (07:15) respecting active workDays
        const currentApp = nextJobApps[listingId];
        if (
          currentApp &&
          currentApp.status === 'hired' &&
          currentApp.firstDayReminderSent !== true
        ) {
          const activeWorkDays =
            Array.isArray(listing.workDays) && listing.workDays.length > 0
              ? listing.workDays
              : [1, 2, 3, 4, 5, 6, 7];
          if (activeWorkDays.includes(nextState.dayOfWeek)) {
            const firstDayMsgId = `nawajobs_firstday_${listingId}`;
            const alreadySent = nextState.messages.some((m) => m.id === firstDayMsgId);
            if (!alreadySent) {
              const template = listing.firstDayMessageTemplate;
              const reminderText = template
                ? template
                    .replace(/\{role\}/g, listing.title)
                    .replace(/\{workplace\}/g, listing.workplaceLabel)
                    .replace(/\{startHour\}/g, listing.startHourLabel)
                    .replace(/\{schedule\}/g, listing.scheduleLabel)
                : interviewerId === 'hendra'
                  ? `Selamat pagi. Hari ini hari pertama kamu sebagai ${listing.title} di ${listing.workplaceLabel}. Jam masuk pukul ${listing.startHourLabel}—mohon hadir tepat waktu ya.`
                  : interviewerId === 'jessyln'
                    ? `Hai! Jangan lupa hari ini hari pertama kamu sebagai ${listing.title} di ${listing.workplaceLabel} ya ✨ Masuk mulai pukul ${listing.startHourLabel}, ditunggu di lokasi!`
                    : `Pagi! Hari ini hari pertama shift kamu sebagai ${listing.title} di ${listing.workplaceLabel}. Mulai jam ${listing.startHourLabel} ya—sampai ketemu di lokasi!`;
              nextState.messages = [
                ...nextState.messages,
                {
                  id: firstDayMsgId,
                  npcId: interviewerId,
                  sender: 'npc',
                  text: reminderText,
                  timestamp: `Bln ${month} • 07:15`,
                  sentDay: totalDaysPlayed || 1,
                  unread: true,
                },
              ];
            }
            const marked: JobApplicationState = {
              ...currentApp,
              jobId: listingId,
              firstDayReminderSent: true,
            };
            nextJobApps[listingId] = marked;
            if (isTataBogaListing) {
              nextLegacyApp = marked;
            }
          }
        }
      }
      nextState.jobApplications = nextJobApps;
      nextState.jobApplication = nextLegacyApp;
      if ((nextState.catBond || 0) >= 3) {
        nextState.mood = this.clampStat(nextState.mood + 5);
        this.notify(
          'Oyen si kucing kosan nyambut kamu di depan pintu! (+5 Mood 🐱)',
          'success'
        );
      }
      if ((nextState.catBond || 0) >= 5 && Math.random() < 0.35) {
        if (Math.random() < 0.5) {
          const wp = this.buildWalletPatch(nextState, 'cash', 3000, 'Koin Hadiah dari Oyen');
          nextState = { ...nextState, ...wp };
        } else {
          nextState.mood = this.clampStat(nextState.mood + 4);
        }
        this.notify('Oyen naruh koin/hadiah kecil di depan pintu kos! 🐱✨', 'success');
      }

      // Bonus Akrab Bab 4 Bu Retno: Sarapan Minggu hangat di Kos Bu Retno
      if (
        isSunday(nextState.dayOfWeek) &&
        nextState.storyFlags?.story_retno_4_done &&
        nextState.kosTier === 1
      ) {
        nextState.hunger = this.clampStat(nextState.hunger + 18);
        nextState.mood = this.clampStat(nextState.mood + 6);
        this.notify(
          'Bu Retno menitipkan sarapan Minggu hangat di depan kamar! (+18 Lapar, +6 Mood 🍱)',
          'success'
        );
      }

      // Daily periodic utility consumption: Internet Quota & Electricity Token
      const quotaDailyUse = nextState.kosTier === 1 ? 15 : 5;
      nextState.internetQuota = Math.max(0, (nextState.internetQuota ?? 80) - quotaDailyUse);

      if (hasIncludedElectricity(nextState.kosTier)) {
        nextState.electricityToken = 100;
      } else {
        const tokenDailyUse =
          nextState.laptopLevel >= 3
            ? 20
            : nextState.laptopLevel === 2
              ? 15
              : nextState.laptopLevel === 1
                ? 12
                : 8;
        nextState.electricityToken = Math.max(
          0,
          (nextState.electricityToken ?? 80) - tokenDailyUse
        );
      }

      // Room decoration mood bonus each morning!
      const roomKey = this.getActiveKosLocation();
      const extraDecorCount = Math.max(0, nextState.roomFurniture[roomKey].length - 6);
      if (extraDecorCount > 0) {
        nextState.mood = this.clampStat(nextState.mood + Math.min(10, extraDecorCount * 2));
      }

      // 7 days = 1 month! Rent cycle & Phase 1 parent allowance
      if (dayOfWeek > 7) {
        dayOfWeek = 1;
        month += 1;
        nextState = this.processMonthlyCycle(nextState, month);
      }
    }

    nextState.month = month;
    nextState.dayOfWeek = dayOfWeek;
    nextState.totalDaysPlayed = totalDaysPlayed;
    if (nextState.started) {
      nextState = this.applyDailyCalendarReminders(nextState);
    }
    if (nextState.partnerNpcId) {
      nextState.datingDays = (nextState.datingDays || 0) + 1;
    }

    // Chat berkala dari 2 Adik (Dira & Bima) tiap 3 hari & chat perhatian dari Pacar tiap 2 hari
    if (nextState.started) {
      const injectedChats: WasapMessage[] = [];
      const siblingList = FAMILY_ARC.siblingChats || [];
      if (totalDaysPlayed >= 3 && totalDaysPlayed % 3 === 0 && siblingList.length > 0) {
        const sibIdx = Math.floor(totalDaysPlayed / 3 - 1) % siblingList.length;
        const sib = siblingList[sibIdx];
        injectedChats.push({
          id: `msg_sib_${totalDaysPlayed}_${Date.now()}`,
          npcId: sib.npcId,
          sender: 'npc',
          text: sib.text,
          timestamp: `Bln ${month} • 07:30`,
          sentDay: totalDaysPlayed || 1,
          unread: true,
          quickReplies: sib.quickReplies,
        });
      }
      const partnerChats = FAMILY_ARC.partnerDailyChats || [];
      if (
        nextState.partnerNpcId &&
        (nextState.datingDays || 0) >= 2 &&
        (nextState.datingDays || 0) % 2 === 0 &&
        partnerChats.length > 0
      ) {
        const pIdx = Math.floor((nextState.datingDays || 2) / 2 - 1) % partnerChats.length;
        const pc = partnerChats[pIdx];
        injectedChats.push({
          id: `msg_partner_${totalDaysPlayed}_${Date.now() + 1}`,
          npcId: nextState.partnerNpcId,
          sender: 'npc',
          text: pc.text,
          timestamp: `Bln ${month} • 07:15`,
          sentDay: totalDaysPlayed || 1,
          unread: true,
          quickReplies: pc.quickReplies,
        });
      }
      if (injectedChats.length > 0) {
        nextState.messages = [...injectedChats, ...nextState.messages].slice(0, 45);
      }
    }
    nextState.dailyGoals = generateDailyGoals(
      totalDaysPlayed,
      dayOfWeek,
      nextState.graduated,
      nextState.phase,
      nextState.majorId
    );
    nextState.dailyAllClaimedBonus = false;
    nextState.pendingKosEventId = null;
    nextState.activeKosEventBadge = null;
    nextState.kosEventTriggeredToday = false;
    this.curfewWarnedDay = -1;

    if (nextState.started) {
      if (
        nextState.internetQuota <= 20 &&
        !hasFreeWifi(nextState.location, nextState.kosTier)
      ) {
        this.notify(
          nextState.internetQuota === 0
            ? 'Kuota habis! Beli paket data dulu atau numpang WiFi di Kafe Kopi Senja.'
            : `Kuota menipis (${nextState.internetQuota}%)! Isi paket data di Toko atau HP.`,
          'warning'
        );
      }
      if (!hasIncludedElectricity(nextState.kosTier) && nextState.electricityToken <= 20) {
        this.notify(
          nextState.electricityToken === 0
            ? 'Listrik kamar habis! Isi token dulu di Warung Madura atau lewat HP.'
            : `Token listrik kos menipis (${nextState.electricityToken}%)!`,
          'warning'
        );
      }
    }

    if (this.dayRolloverSyncHandler && dayRoll > 0) {
      try {
        this.dayRolloverSyncHandler(SaveManager.getActiveSlotId(), nextState);
      } catch {
        // never interrupt gameplay on background cloud sync error
      }
    }
    return nextState;
  }

  public advanceTime(
    hours: number,
    options?: { skipDecay?: boolean; reason?: string; wakeMinute?: number }
  ) {
    let { hour, minute, energy, hunger, mood } = this.state;

    if (!options?.skipDecay) {
      hunger = this.clampStat(hunger - hours * 4);
      energy = this.clampStat(energy - hours * 2.5);
      mood = this.clampStat(mood - hours * (hunger <= 20 || energy <= 20 ? 3.5 : 1.5));
    }

    const totalMinutes = Math.floor(hour) * 60 + Math.floor(minute) + Math.round(hours * 60);
    const dayRoll = Math.floor(totalMinutes / 1440);
    const wrappedMinutes = ((totalMinutes % 1440) + 1440) % 1440;
    hour = Math.floor(wrappedMinutes / 60);
    minute =
      options?.reason === 'sleep'
        ? (options.wakeMinute ?? 0)
        : wrappedMinutes % 60;

    // Curfew check for Kos Tier 1 & 2 if staying out late
    const kosCfg = this.getActiveKosConfig();
    const activeKosLoc = this.getActiveKosLocation();
    const isInsideActiveKos =
      this.state.location === activeKosLoc ||
      (activeKosLoc === 'kos_tier1' && this.state.location === 'kos_tier1_common');
    if (
      dayRoll === 0 &&
      kosCfg.curfewHour !== null &&
      hour >= kosCfg.curfewHour &&
      !isInsideActiveKos &&
      options?.reason !== 'sleep' &&
      this.curfewWarnedDay !== this.state.totalDaysPlayed
    ) {
      this.curfewWarnedDay = this.state.totalDaysPlayed;
      this.notify(
        `Sudah lewat jam malam ${kosCfg.curfewHour}:00 (${kosCfg.name})! Segera pulang tidur ya.`,
        'warning'
      );
    }

    let nextState: GameState = {
      ...this.state,
      hour,
      minute,
      energy,
      hunger,
      mood,
    };

    let forcedKosWake = false;
    if (dayRoll > 0) {
      nextState = this.applyDayRollover(nextState, dayRoll, options);
      if (options?.reason !== 'sleep') {
        const kosLoc = this.getActiveKosLocation();
        const isPowerOut =
          (kosLoc === 'kos_tier1' || kosLoc === 'kos_tier2') &&
          !hasIncludedElectricity(nextState.kosTier) &&
          nextState.electricityToken === 0;
        const wakeEnergy = isPowerOut ? 48 : 68;
        nextState = {
          ...nextState,
          location: kosLoc,
          hour: 9,
          minute: 0,
          energy: this.clampStat(Math.max(nextState.energy, wakeEnergy)),
          hunger: this.clampStat(Math.max(8, nextState.hunger - 10)),
        };
        this.pendingSpawn = null;
        forcedKosWake = true;
        this.notify(
          `Ketiduran sampai ganti hari! Kamu terbangun di ${kosCfg.name} pukul 09:00.`,
          'warning'
        );
      }
    } else {
      // Friday evening automatic payroll disbursement (if player took Friday off after Mon-Thu work)
      if (
        nextState.dayOfWeek === 5 &&
        hour >= 18 &&
        nextState.weeklyPendingSalary > 0 &&
        nextState.fridayPaidWeekKey !== `m${nextState.month}`
      ) {
        nextState = this.disburseFridayPayroll(nextState, nextState.month);
      }
    }

    // Hard-stop clock at exact 22:00 while inside campus buildings (never overshoot to 23:00!)
    if (
      dayRoll === 0 &&
      isInsideCampusBuilding(nextState.location) &&
      (nextState.hour > ACADEMIC_CONFIG.campusCurfew.labCloseHour ||
        (nextState.hour === ACADEMIC_CONFIG.campusCurfew.labCloseHour && nextState.minute > 0))
    ) {
      nextState.hour = ACADEMIC_CONFIG.campusCurfew.labCloseHour;
      nextState.minute = 0;
    }

    this.state = nextState;
    if (this.checkAndHandleCollapseToKlinik()) {
      return;
    }
    this.checkCampusCurfew(nextState);
    if (this.state.hunger > 25) this.warnedLowHunger = false;
    if (this.state.energy > 25) this.warnedLowEnergy = false;
    if (this.state.mood > 25) this.warnedLowMood = false;
    if (dayRoll > 0) {
      this.evaluateFamilyArcTriggers({ isDayRollover: true });
    }
    if (forcedKosWake) {
      this.resetRealtimeAccumulators();
      soundFX.morningChime();
      this.emit('full_reload');
    } else {
      this.emit('time');
    }
  }

  /**
   * Advances in-game clock smoothly in real time and gradually drains Hunger, Energy, and Mood.
   * Only syncs Phaser scene ('time') on hour transitions so NPC walking stays silky-smooth.
   */
  public tickRealTime(minutesDelta = 1) {
    if (!this.state.started || minutesDelta <= 0 || this.manualPaused || this.autoPaused || this.isEventTimeFrozen) return;

    const prevHour = this.state.hour;
    const totalMinutes =
      Math.floor(this.state.hour) * 60 + Math.floor(this.state.minute) + minutesDelta;
    const dayRoll = Math.floor(totalMinutes / 1440);
    const wrappedMinutes = ((totalMinutes % 1440) + 1440) % 1440;
    const nextHour = Math.floor(wrappedMinutes / 60);
    const nextMinute = wrappedMinutes % 60;
    const hourChanged = nextHour !== prevHour || dayRoll > 0;

    // Gradual passive drain per in-game hour (driven by STAT_BALANCE)
    const isOutdoorLoc = LOCATIONS[this.state.location]?.theme === 'outdoor_gang';
    const isRainOutdoor = isOutdoorLoc && isNaturalRainActive(this.state);
    const curHyg = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const rawHygRate =
      STAT_BALANCE.hygiene.passiveDrainPerHour +
      (isRainOutdoor ? STAT_BALANCE.hygiene.rainOutdoorExtraPerHour : 0);
    const hygieneRatePerHour = this.state.perfumeActiveToday
      ? rawHygRate * 0.6
      : rawHygRate;
    const moodRatePerHour =
      (this.state.hunger < 25 ? STAT_BALANCE.mood.passiveHungryPerHour : 0) +
      (this.state.energy < 20 ? STAT_BALANCE.mood.passiveTiredPerHour : 0) +
      (curHyg < 15
        ? STAT_BALANCE.mood.passiveBauPerHour
        : curHyg < 40
          ? STAT_BALANCE.mood.passiveApekPerHour
          : 0) +
      (isRainOutdoor ? STAT_BALANCE.mood.passiveRainOutdoorPerHour : 0);

    const majorHygieneMult = getMajorDef(this.state.majorId).statBonuses?.hygieneDecayMultiplier ?? 1;
    this.hungerDrainAccum += (minutesDelta * 3.5) / 60;
    this.energyDrainAccum += (minutesDelta * 2) / 60;
    this.moodDrainAccum += (minutesDelta * moodRatePerHour) / 60;
    this.hygieneDrainAccum += (minutesDelta * hygieneRatePerHour * majorHygieneMult) / 60;

    let hunger = this.state.hunger;
    let energy = this.state.energy;
    let mood = this.state.mood;
    let hygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;

    if (this.hungerDrainAccum >= 1) {
      const drop = Math.floor(this.hungerDrainAccum);
      this.hungerDrainAccum -= drop;
      hunger = this.clampStat(hunger - drop);
    }
    if (this.energyDrainAccum >= 1) {
      const drop = Math.floor(this.energyDrainAccum);
      this.energyDrainAccum -= drop;
      energy = this.clampStat(energy - drop);
    }
    if (this.moodDrainAccum >= 1) {
      const drop = Math.floor(this.moodDrainAccum);
      this.moodDrainAccum -= drop;
      mood = this.clampStat(mood - drop);
    }
    if (this.hygieneDrainAccum >= 1) {
      const drop = Math.floor(this.hygieneDrainAccum);
      this.hygieneDrainAccum -= drop;
      hygiene = this.clampStat(hygiene - drop);
    }

    let nextState: GameState = {
      ...this.state,
      hour: nextHour,
      minute: nextMinute,
      hunger,
      energy,
      mood,
      hygiene,
    };

    let forcedKosWake = false;
    if (dayRoll > 0) {
      // Allow real-time play smoothly past midnight (00:00..01:59) without forced wake!
      // Day rollover happens ONCE right at 00:00.
      nextState = this.applyDayRollover(nextState, dayRoll);
    } else {
      if (
        hourChanged &&
        nextState.dayOfWeek === 5 &&
        nextHour >= 18 &&
        nextState.weeklyPendingSalary > 0 &&
        nextState.fridayPaidWeekKey !== `m${nextState.month}`
      ) {
        nextState = this.disburseFridayPayroll(nextState, nextState.month);
      }
    }

    // Batas begadang 02:00 pagi (saat energy > 0): pindah ke Warkop Bang Den jam 09:00 + dialog VN.
    // PENTING: jika energy <= 0 atau hunger <= 0, tetap masuk alur Klinik (tidak ditimpa!).
    const hitLateNightLimit =
      nextState.energy > 0 &&
      nextState.hunger > 0 &&
      prevHour < 2 &&
      nextHour >= 2 &&
      !nextState.hasReachedEnding;
    if (hitLateNightLimit) {
      this.state = nextState;
      // Prioritize Clinic collapse if energy/hunger already <= 0
      if (this.checkAndHandleCollapseToKlinik()) {
        return;
      }
      this.triggerLateNightPassOut({ advanceDayIfBeforeMidnight: false });
      return;
    }

    // Hard-stop clock at exact 22:00 while inside campus buildings (never overshoot to 23:00!)
    if (
      dayRoll === 0 &&
      isInsideCampusBuilding(nextState.location) &&
      (nextState.hour > ACADEMIC_CONFIG.campusCurfew.labCloseHour ||
        (nextState.hour === ACADEMIC_CONFIG.campusCurfew.labCloseHour && nextState.minute > 0))
    ) {
      nextState.hour = ACADEMIC_CONFIG.campusCurfew.labCloseHour;
      nextState.minute = 0;
    }

    this.state = nextState;
    if (this.checkAndHandleCollapseToKlinik()) {
      return;
    }
    this.checkCampusCurfew(nextState);

    // Gentle, one-shot threshold warnings so low needs feel alive without spamming
    if (hunger > 25) this.warnedLowHunger = false;
    if (energy > 25) this.warnedLowEnergy = false;
    if (mood > 25) this.warnedLowMood = false;

    if (hunger <= 15 && !this.warnedLowHunger) {
      this.warnedLowHunger = true;
      this.notify('Perut mulai keroncongan! Mampir ke Warteg atau Warkop yuk.', 'warning');
    } else if (energy <= 15 && !this.warnedLowEnergy) {
      this.warnedLowEnergy = true;
      this.notify('Energi mulai menipis! Istirahat di kos atau ngopi dulu ya.', 'warning');
    } else if (mood <= 15 && !this.warnedLowMood) {
      this.warnedLowMood = true;
      this.notify('Mood lagi turun nih! Santai di taman, ngobrol, atau ke Masjid yuk.', 'warning');
    }

    // Curfew reminder once per evening when crossing curfewHour outside kos
    if (hourChanged && dayRoll === 0) {
      const kosCfg = this.getActiveKosConfig();
      const activeKosLoc = this.getActiveKosLocation();
      const isInsideActiveKos =
        this.state.location === activeKosLoc ||
        (activeKosLoc === 'kos_tier1' && this.state.location === 'kos_tier1_common');
      if (
        kosCfg.curfewHour !== null &&
        nextHour >= kosCfg.curfewHour &&
        !isInsideActiveKos &&
        this.curfewWarnedDay !== this.state.totalDaysPlayed
      ) {
        this.curfewWarnedDay = this.state.totalDaysPlayed;
        this.notify(
          `Sudah jam malam ${kosCfg.curfewHour}:00 (${kosCfg.name})! Segera pulang tidur ya.`,
          'warning'
        );
      }
    }

    // Throttle localStorage writes to every 15 in-game minutes or on hour rollover
    this.unsavedMinutes += minutesDelta;
    if (hourChanged || this.unsavedMinutes >= 15) {
      this.unsavedMinutes = 0;
      this.saveToStorage();
    }

    this.listeners.forEach((l) => l());
    if (dayRoll > 0) {
      this.evaluateFamilyArcTriggers({ isDayRollover: true });
    }
    if (forcedKosWake) {
      this.sceneSyncListeners.forEach((l) => l('full_reload'));
    } else if (hourChanged) {
      this.sceneSyncListeners.forEach((l) => l('time'));
    }
  }

  private markDailyGoalComplete(kind: DailyGoalKind, targetNpcId?: string) {
    let completedTitle: string | null = null;
    const nextGoals = this.state.dailyGoals.map((g) => {
      if (g.completed || g.kind !== kind) return g;
      if (kind === 'hangout_npc' && g.targetNpcId && g.targetNpcId !== targetNpcId) return g;
      completedTitle = g.title;
      return { ...g, completed: true };
    });
    if (completedTitle) {
      this.state = { ...this.state, dailyGoals: nextGoals };
      this.saveToStorage();
      this.notify(`Agenda tercapai: "${completedTitle}"! Klaim hadiah di Agenda.`, 'info');
    }
  }

  public claimDailyGoal(goalId: string): { ok: boolean; message: string } {
    const target = this.state.dailyGoals.find((g) => g.id === goalId);
    if (!target || !target.completed || target.claimed) {
      return { ok: false, message: 'Agenda belum selesai atau sudah diklaim.' };
    }

    const nextGoals = this.state.dailyGoals.map((g) =>
      g.id === goalId ? { ...g, claimed: true } : g
    );
    const nextAff = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    if (target.targetNpcId && target.rewardAffinity) {
      this.applyAffinityDeltaWithCap(
        nextAff,
        nextGainsToday,
        target.targetNpcId,
        ACADEMIC_CONFIG.affinityBalance.gains.hangout
      );
    }

    const allDone = nextGoals.length > 0 && nextGoals.every((g) => g.claimed);
    const bonusMoney =
      allDone && !this.state.dailyAllClaimedBonus
        ? dailyGoalsConfigRaw.rewards.allClaimedBonusMoney
        : 0;
    const bonusMood =
      allDone && !this.state.dailyAllClaimedBonus
        ? dailyGoalsConfigRaw.rewards.allClaimedBonusMood
        : 0;

    const totalReward = target.rewardMoney + bonusMoney;
    const rewardPatch =
      totalReward > 0
        ? this.buildWalletPatch(
            this.state,
            'bank',
            totalReward,
            bonusMoney > 0 ? 'Bonus Agenda Harian (3/3)' : 'Hadiah Agenda Harian'
          )
        : {};
    this.state = {
      ...this.state,
      ...rewardPatch,
      mood: this.clampStat(this.state.mood + target.rewardMood + bonusMood),
      affinity: nextAff,
      dailyGoals: nextGoals,
      dailyAllClaimedBonus: this.state.dailyAllClaimedBonus || allDone,
    };

    if (bonusMoney > 0) {
      soundFX.fanfare();
      this.notify(
        `Semua 3 Agenda Harian beres! +${formatRupiah(target.rewardMoney + bonusMoney)} & Mood +${target.rewardMood + bonusMood}!`,
        'success'
      );
    } else {
      soundFX.coin();
      this.notify(
        `Hadiah Agenda diklaim: +${formatRupiah(target.rewardMoney)} & Mood +${target.rewardMood}!`,
        'success'
      );
    }
    this.emit();
    return { ok: true, message: 'Hadiah agenda berhasil diklaim!' };
  }

  public getActiveHangoutGoalForNpc(npcId: string) {
    return (
      this.state.dailyGoals.find(
        (g) => g.kind === 'hangout_npc' && g.targetNpcId === npcId && !g.completed
      ) || null
    );
  }

  public hangoutWithNpc(npcId: string): { ok: boolean; line: string; affinityGain: number } {
    const npc = getNpcById(npcId);
    const tpl = getHangoutTemplate(npcId);
    if (!npc) return { ok: false, line: 'NPC tidak ditemukan.', affinityGain: 0 };

    const nextAff = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    const prevScore = this.state.affinity[npcId] || 0;
    const affRes = this.applyAffinityDeltaWithCap(
      nextAff,
      nextGainsToday,
      npcId,
      ACADEMIC_CONFIG.affinityBalance.gains.hangout
    );
    const gain = affRes.applied;
    const nextScore = nextAff[npcId] || 0;

    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy - 5),
      mood: this.clampStat(this.state.mood + 14),
      talkedToday: { ...this.state.talkedToday, [npcId]: true },
      affinityGainsToday: nextGainsToday,
      affinity: nextAff,
    };
    this.advanceTime(1, { skipDecay: true });
    this.markDailyGoalComplete('hangout_npc', npcId);

    if (prevScore < 70 && nextScore >= 70) {
      soundFX.fanfare();
      this.notify(`Akrab dengan ${npc.name}! Perk aktif: ${npc.perkTitle}`, 'success');
    } else {
      soundFX.heart();
    }
    this.emit();

    return {
      ok: true,
      affinityGain: gain,
      line:
        tpl?.hangoutLine ||
        `Kamu menghabiskan waktu ngobrol hangat bareng ${npc.name}. Suasana hati jadi makin semangat!`,
    };
  }

  public resolveKosEvent(
    eventId: string,
    choiceIdx: number
  ): { ok: boolean; message: string; outcomeText?: string; choice?: KosEventChoice } {
    const ev = getKosEventById(eventId);
    if (!ev || !ev.choices[choiceIdx]) {
      return { ok: false, message: 'Pilihan kejadian tidak ditemukan.' };
    }
    const choice = ev.choices[choiceIdx];
    const cost = choice.costMoney || 0;
    if (cost > 0 && this.state.money < cost) {
      return { ok: false, message: `Uang tidak cukup (butuh ${formatRupiah(cost)}).` };
    }

    const nextAff = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    if (choice.affinityDeltas) {
      Object.entries(choice.affinityDeltas).forEach(([npcId, delta]) => {
        this.applyAffinityDeltaWithCap(
          nextAff,
          nextGainsToday,
          npcId,
          delta > 0 ? Math.min(2, delta) : delta
        );
      });
    }

    let nextSeen = Array.from(new Set([...this.state.seenKosEventIds, ev.id]));
    if (nextSeen.length >= KOS_LIFE_EVENTS.length) {
      nextSeen = [ev.id];
    }

    let workingState: GameState = this.state;
    if (cost > 0) {
      const bal = getWalletBalances(workingState);
      if (bal.cash >= cost) {
        workingState = {
          ...workingState,
          ...this.buildWalletPatch(workingState, 'cash', -cost, `Kejadian Kos: ${ev.title}`),
        };
      } else {
        workingState = {
          ...workingState,
          ...this.spendBankFirstPatch(workingState, cost, `Kejadian Kos: ${ev.title}`),
        };
      }
    }
    if (choice.gainMoney && choice.gainMoney > 0) {
      workingState = {
        ...workingState,
        ...this.buildWalletPatch(workingState, 'cash', choice.gainMoney, `Kejadian Kos: ${ev.title}`),
      };
    }

    this.state = {
      ...workingState,
      energy: this.clampStat(this.state.energy + (choice.energyDelta || 0)),
      hunger: this.clampStat(this.state.hunger + (choice.hungerDelta || 0)),
      mood: this.clampStat(this.state.mood + (choice.moodDelta || 0)),
      affinity: nextAff,
      pendingKosEventId: null,
      activeKosEventBadge: {
        id: ev.id,
        title: ev.title,
        summary: choice.label,
      },
      seenKosEventIds: nextSeen,
    };

    this.markDailyGoalComplete('kos_event');

    if (choice.wasapFromNpcId && choice.wasapText) {
      this.pushWasapMessage({
        npcId: choice.wasapFromNpcId,
        sender: 'npc',
        text: choice.wasapText,
      });
    } else {
      this.emit();
    }

    if (choice.gainMoney) {
      soundFX.coin();
    } else {
      soundFX.heart();
    }

    return {
      ok: true,
      message: ev.title,
      outcomeText: choice.outcomeText,
      choice,
    };
  }

  private processMonthlyCycle(s: GameState, newMonth: number): GameState {
    const kosCfg = PROGRESSION.kosTiers.find((k) => k.tier === s.kosTier) || PROGRESSION.kosTiers[0];
    const retnoDiscount = s.kosTier === 1 && (s.affinity.bu_retno || 0) >= 70 ? 0.85 : 1;
    const rentDue = Math.round(kosCfg.monthlyRent * retnoDiscount);

    // Monthly (7-day cycle) family allowance driven by Family Story Arc flags -> Digital (ATM)
    const allowance = this.getCurrentAllowance(s);
    if (allowance > 0) {
      const senderLabel = s.storyFlags?.[FAMILY_ARC.cg2.flagDone] ? 'Ibu' : 'Orang Tua';
      s = {
        ...s,
        ...this.buildWalletPatch(s, 'bank', allowance, `Kiriman ${senderLabel}`),
      };
      const usingTempSupport =
        Boolean(s.storyFlags?.[FAMILY_ARC.cg3.flagDone]) &&
        (s.familyAllowanceOverrideCycles || 0) > 0;
      if (usingTempSupport) {
        const remainingCycles = Math.max(0, (s.familyAllowanceOverrideCycles || 0) - 1);
        s.familyAllowanceOverrideCycles = remainingCycles;
        this.notify(
          remainingCycles > 0
            ? `Kiriman sementara Ibu masuk ke ATM: +${formatRupiah(allowance)} (sisa ${remainingCycles} siklus lagi).`
            : `Kiriman sementara terakhir dari Ibu masuk ke ATM: +${formatRupiah(allowance)}. Bulan depan sudah mandiri penuh!`,
          'info'
        );
      } else {
        this.notify(`Kiriman ${senderLabel.toLowerCase()} masuk ke ATM: +${formatRupiah(allowance)}`, 'success');
      }
    }

    // Hospital installment deduction (CG5) -> Digital (ATM)
    if ((s.hospitalDebtRemaining || 0) > 0) {
      const installmentDue = Math.min(
        s.hospitalDebtRemaining || 0,
        s.hospitalInstallmentAmount || FAMILY_ARC.cg5.installmentAmount
      );
      if (getWalletBalances(s).bankBalance >= installmentDue) {
        s = {
          ...s,
          ...this.buildWalletPatch(s, 'bank', -installmentDue, 'Cicilan RS Ibu'),
        };
        const remaining = Math.max(0, (s.hospitalDebtRemaining || 0) - installmentDue);
        s.hospitalDebtRemaining = remaining;
        if (remaining === 0) {
          s.hospitalInstallmentAmount = 0;
          s.storyFlags = { ...(s.storyFlags || {}), [FAMILY_ARC.cg5.flagRecovered]: true };
          soundFX.fanfare();
          this.notify('Alhamdulillah! Cicilan RS Ibu LUNAS seluruhnya!', 'success');
          s.messages = [
            {
              id: `ibu_rs_paid_off_${newMonth}_${Date.now()}`,
              npcId: 'ibu',
              sender: 'npc' as const,
              text: FAMILY_ARC.cg5.recoveredMessage,
              timestamp: `Bln ${newMonth} • Sen • 07:00`,
              sentDay: s.totalDaysPlayed || 1,
              unread: true,
              emergency: true,
            },
            ...s.messages,
          ].slice(0, 45);
        } else {
          this.notify(
            `Cicilan RS Ibu terbayar dari ATM (${formatRupiah(installmentDue)}). Sisa: ${formatRupiah(remaining)}.`,
            'info'
          );
        }
      } else {
        s.mood = this.clampStat(s.mood + FAMILY_ARC.cg5.graceMoodPenalty);
        this.notify(
          `Saldo ATM belum cukup untuk cicilan RS Ibu (${formatRupiah(installmentDue)}). Ditunda ke siklus berikutnya.`,
          'warning'
        );
        s.messages = [
          {
            id: `ibu_rs_grace_${newMonth}_${Date.now()}`,
            npcId: 'ibu',
            sender: 'npc' as const,
            text: FAMILY_ARC.cg5.graceReminderMessage,
            timestamp: `Bln ${newMonth} • Sen • 07:00`,
            sentDay: s.totalDaysPlayed || 1,
            unread: true,
            emergency: true,
          },
          ...s.messages,
        ].slice(0, 45);
      }
    }

    // Passive dividend if Gustavo partnership is active -> Digital (ATM)
    if (s.partnerGustavoActive) {
      const dividend = 320000;
      s = {
        ...s,
        ...this.buildWalletPatch(s, 'bank', dividend, 'Dividen Investasi Gustavo'),
      };
      this.notify(`Bagi hasil investasi Gustavo masuk ATM: +${formatRupiah(dividend)}`, 'success');
    }

    // Monthly Kos Rent -> Digital (ATM)
    if (getWalletBalances(s).bankBalance >= rentDue) {
      s = {
        ...s,
        ...this.buildWalletPatch(s, 'bank', -rentDue, `Sewa ${kosCfg.name} Bln ${newMonth}`),
      };
      s.rentOverdueDays = 0;
      this.notify(`Sewa ${kosCfg.name} Bulan ${newMonth} terbayar via ATM (${formatRupiah(rentDue)}).`, 'info');
      s.messages = [
        {
          id: `rent_paid_${newMonth}_${Date.now()}`,
          npcId: 'bu_retno',
          sender: 'npc' as const,
          text: `Terima kasih Nak, transfer sewa ${kosCfg.name} sebesar ${formatRupiah(rentDue)} untuk Bulan ${newMonth} sudah Ibu terima!`,
          timestamp: `Bln ${newMonth} • Sen • 07:00`,
          sentDay: s.totalDaysPlayed || 1,
          unread: true,
        },
        ...s.messages,
      ].slice(0, 45);
    } else {
      // Friendly grace period instead of harsh game over!
      s.rentOverdueDays += 1;
      s.mood = this.clampStat(s.mood - 12);
      const hasCashTip =
        getWalletBalances(s).cash >= rentDue
          ? ' Setor tunai dulu ke ATM ya!'
          : '';
      this.notify(
        `Saldo ATM kurang untuk sewa ${formatRupiah(rentDue)}!${hasCashTip} Bu Retno memberi kelonggaran sementara.`,
        'warning'
      );
      s.messages = [
        {
          id: `rent_warn_${newMonth}_${Date.now()}`,
          npcId: 'bu_retno',
          sender: 'npc' as const,
          text: `Nak, sewa bulan ini (${formatRupiah(rentDue)}) belum cukup ya? Ibu kasih kelonggaran dulu, yuk ambil part-time di Kafe/Warkop biar cepat lunas!`,
          timestamp: `Bln ${newMonth} • Sen • 07:00`,
          sentDay: s.totalDaysPlayed || 1,
          unread: true,
        },
        ...s.messages,
      ].slice(0, 45);
    }

    // Weekly College Assignment due evaluation + fresh week assignment (Phase 1-2, active students)
    if (!s.graduated && !s.nonDegreeTrack) {
      if (s.weeklyAssignmentTitle && !s.weeklyAssignmentCompleted) {
        const penalty = ACADEMIC_CONFIG.weeklyAssignments.missedPenaltyIpk;
        if (s.grades.length > 0) {
          s.ipk = Math.max(1.0, Number((s.ipk - penalty).toFixed(2)));
        }
        s.mood = this.clampStat(s.mood - 6);
        this.notify(
          `Tugas Mingguan belum tuntas! Penalti IPK -${penalty.toFixed(2)}.`,
          'warning'
        );
        s.messages = [
          {
            id: `wa_missed_assign_${newMonth}_${Date.now()}`,
            npcId: getMajorDef(s.majorId).lecturerNpcId,
            sender: 'npc' as const,
            text: `Pengingat akademik: "${s.weeklyAssignmentTitle}" minggu lalu belum selesai 100%. Minggu ini jangan lupa kerjakan di Lab Komputer atau Laptop kos ya!`,
            timestamp: `Bln ${newMonth} • Sen • 07:00`,
            sentDay: s.totalDaysPlayed || 1,
            unread: true,
          },
          ...s.messages,
        ].slice(0, 45);
      }
      const nextAcad = getAcademicProgress(s.classesAttended);
      s.weeklyAssignmentSemester = nextAcad.currentSemester;
      s.weeklyAssignmentTitle = getWeeklyAssignmentTitleForSemester(
        nextAcad.currentSemester,
        s.majorId || 'it'
      );
      s.weeklyAssignmentProgress = 0;
      s.weeklyAssignmentCompleted = false;
      s.weeklyAssignmentWeekKey = `m${newMonth}`;

      // UKT overdue cycle evaluation (non-softlock; raises SP after graceCycles)
      if ((s.uktDueAmount || 0) > 0) {
        const nextOverdue = (s.uktOverdueCycles || 0) + 1;
        if (nextOverdue >= ACADEMIC_CONFIG.ukt.graceCycles) {
          const nextWarn = Math.min(
            ACADEMIC_CONFIG.academicWarning.maxWarningsBeforeDo,
            (s.academicWarnings || 0) + 1
          );
          s.academicWarnings = nextWarn;
          s.academicWarningReason = 'Tunggakan UKT melewati masa tenggang';
          s.uktOverdueCycles = 0;
          if (nextWarn >= ACADEMIC_CONFIG.academicWarning.maxWarningsBeforeDo) {
            s.droppedOut = true;
          }
          this.notify(
            `Peringatan Akademik SP ${nextWarn}/3 karena UKT belum dibayar!`,
            'warning'
          );
          s.messages = [
            {
              id: `wa_ukt_sp_${newMonth}_${Date.now()}`,
              npcId: getMajorDef(s.majorId).lecturerNpcId,
              sender: 'npc' as const,
              text: `Perhatian: Tunggakan UKT (${formatRupiah(s.uktDueAmount || 0)}) melewati masa tenggang. Status akademikmu kini SP ${nextWarn}/3. Segera cicil atau lunasi di tab Profil HP!`,
              timestamp: `Bln ${newMonth} • Sen • 07:00`,
              sentDay: s.totalDaysPlayed || 1,
              unread: true,
              emergency: true,
            },
            ...s.messages,
          ].slice(0, 45);
        } else {
          s.uktOverdueCycles = nextOverdue;
          this.notify(
            `Tagihan UKT ${formatRupiah(s.uktDueAmount || 0)} masih belum lunas (masa tenggang ${nextOverdue}/${ACADEMIC_CONFIG.ukt.graceCycles}).`,
            'warning'
          );
        }
      }
    }

    return s;
  }

  private disburseFridayPayroll(s: GameState, cycleMonth: number): GameState {
    const payout = s.weeklyPendingSalary;
    if (payout <= 0) return s;

    const weekKey = `m${cycleMonth}`;
    const daysWorked = s.weeklyWorkDays;
    const weekKpiAvg =
      s.weeklyKpiScores.length > 0
        ? Math.round(s.weeklyKpiScores.reduce((a, b) => a + b, 0) / s.weeklyKpiScores.length)
        : s.careerKpiAvg;

    const nextPaydays = (s.careerPaydaysCount || 0) + 1;
    let nextQuarter = s.careerQuarter || 1;
    let nextYear = s.careerYear || 1;
    // Advance career quarter every 2 Friday paydays (2 weeks per quarter)
    if (nextPaydays % 2 === 0) {
      nextQuarter += 1;
      if (nextQuarter > 4) {
        nextQuarter = 1;
        nextYear += 1;
      }
    }

    // Check Career Promotion!
    let nextLevel = s.careerLevel || 1;
    const currentRank = getCareerRank(nextLevel);
    let promotedRank: CareerRankConfig | null = null;
    if (
      currentRank.nextShiftsNeeded !== null &&
      currentRank.nextKpiNeeded !== null &&
      s.careerTotalShifts >= currentRank.nextShiftsNeeded &&
      s.careerKpiAvg >= currentRank.nextKpiNeeded &&
      nextLevel < CAREER_RANKS.length
    ) {
      nextLevel += 1;
      promotedRank = getCareerRank(nextLevel);
    }

    const salaryPatch = this.buildWalletPatch(
      s,
      'bank',
      payout,
      `Gaji Jumat (${daysWorked} hari)`
    );
    const updated: GameState = {
      ...s,
      ...salaryPatch,
      weeklyWorkDays: 0,
      weeklyPendingSalary: 0,
      weeklyKpiScores: [],
      fridayPaidWeekKey: weekKey,
      careerPaydaysCount: nextPaydays,
      careerQuarter: nextQuarter,
      careerYear: nextYear,
      careerLevel: nextLevel,
    };

    const promoText = promotedRank
      ? ` PROMOSI JABATAN: ${promotedRank.title} (${formatRupiah(promotedRank.dailyBasePay)}/hari)!`
      : '';
    if (promotedRank) {
      soundFX.fanfare();
    } else {
      soundFX.coin();
    }

    this.notify(
      `GAJIAN JUMAT CAIR! +${formatRupiah(payout)} (${daysWorked} hari · KPI ${weekKpiAvg}).${promoText}`,
      'success'
    );

    updated.messages = [
      {
        id: `payroll_${cycleMonth}_${Date.now()}`,
        npcId: 'gustavo',
        sender: 'npc' as const,
        text: `Slip Gaji Jumat (${daysWorked} hari kerja · KPI ${weekKpiAvg}): Transfer ${formatRupiah(payout)} sudah masuk rekening! Periode kerja: Tahun ${nextYear} · Q${nextQuarter}.${promoText}`,
        timestamp: `Bln ${cycleMonth} • Jum • ${String(updated.hour).padStart(2, '0')}:${String(updated.minute).padStart(2, '0')}`,
        sentDay: updated.totalDaysPlayed || 1,
        unread: true,
      },
      ...updated.messages,
    ].slice(0, 45);

    return updated;
  }

  public getActiveBedUpgrade(): RoomUpgradeConfig {
    return (
      PROGRESSION.bedUpgrades.find((b) => b.level === this.state.bedLevel) ||
      PROGRESSION.bedUpgrades[0]
    );
  }

  public getActiveLaptopUpgrade(): RoomUpgradeConfig {
    if (this.state.laptopLevel === 0) {
      return {
        kind: 'laptop',
        level: 1,
        name: 'Meja Belajar Kosong (Belum Punya Laptop)',
        price: ACADEMIC_CONFIG.laptopPurchase.lv1Price,
        description:
          'Belum ada laptop di kamar kos. Kerjakan tugas penuh di Lab Komputer Kampus (gratis, tutup 22:00) atau beli Laptop Bekas di KosMart.',
        perks: ['Baca Catatan Manual (+10% tugas, gratis kuota & listrik)'],
        studyEnergyCost: 10,
        studyMoodBonus: 1,
        studyBonusPay: 0,
      };
    }
    return (
      PROGRESSION.laptopUpgrades.find((l) => l.level === this.state.laptopLevel) ||
      PROGRESSION.laptopUpgrades[0]
    );
  }

  public getUpgradePrice(cfg: RoomUpgradeConfig | BagUpgradeConfig): number {
    const jessylnDisc = (this.state.affinity.jessyln || 0) >= 70 ? 0.8 : 1;
    return Math.round(cfg.price * jessylnDisc);
  }

  public getActiveBagUpgrade(): BagUpgradeConfig {
    const lvl = this.state.bagLevel || 1;
    return (
      PROGRESSION.bagUpgrades.find((b) => b.level === lvl) ||
      PROGRESSION.bagUpgrades[0]
    );
  }

  public getBagCapacity(): number {
    return this.getActiveBagUpgrade().capacity;
  }

  public getBagUsedCount(): number {
    return Object.values(this.state.inventory || {}).reduce(
      (sum, qty) => sum + Math.max(0, Number(qty) || 0),
      0
    );
  }

  public isBagFull(extraQty = 1): boolean {
    return this.getBagUsedCount() + extraQty > this.getBagCapacity();
  }

  public upgradeBag(targetLevel: UpgradeLevel): { ok: boolean; message: string } {
    const currentLevel = this.state.bagLevel || 1;
    if (targetLevel <= currentLevel) {
      return { ok: false, message: 'Kamu sudah memakai tas level ini atau lebih besar.' };
    }
    const cfg = PROGRESSION.bagUpgrades.find((b) => b.level === targetLevel);
    if (!cfg) return { ok: false, message: 'Upgrade tas tidak ditemukan.' };
    const price = this.getUpgradePrice(cfg);
    if (this.getBankBalance() < price) {
      return { ok: false, message: this.formatBankInsufficientMessage(price, `beli ${cfg.name}`) };
    }
    const wp = this.buildWalletPatch(this.state, 'bank', -price, `KosMart: ${cfg.name}`);
    this.state = {
      ...this.state,
      ...wp,
      bagLevel: targetLevel,
      mood: this.clampStat(this.state.mood + 10),
    };
    soundFX.fanfare();
    this.notify(`${cfg.name} aktif! Kapasitas tas kini ${cfg.capacity} barang.`, 'success');
    this.emit();
    return { ok: true, message: `${cfg.name} aktif (${cfg.capacity} slot)!` };
  }

  public getSleepWakeTime(): { hour: number; minute: number; isLate: boolean; label: string } {
    const { hour } = this.state;
    const isLate = hour >= 23 || hour < 2;
    if (isLate) {
      return { hour: 7, minute: 55, isLate: true, label: '07:55' };
    }
    return { hour: 6, minute: 0, isLate: false, label: '06:00' };
  }

  public sleepInKos(): {
    energyRestored: number;
    moodGained: number;
    bedName: string;
    wakeLabel: string;
    wokeUpLate: boolean;
    powerOut: boolean;
  } {
    const kosCfg = this.getActiveKosConfig();
    const bedCfg = this.getActiveBedUpgrade();
    const wake = this.getSleepWakeTime();
    const nowMinutes = Math.floor(this.state.hour) * 60 + Math.floor(this.state.minute);
    const targetMinutes = wake.hour * 60 + wake.minute;
    const minutesUntilWake =
      this.state.hour >= 6
        ? 1440 - nowMinutes + targetMinutes
        : Math.max(1, targetMinutes - nowMinutes);
    const isPowerOut =
      (this.state.location === 'kos_tier1' || this.state.location === 'kos_tier2') &&
      !hasIncludedElectricity(this.state.kosTier) &&
      this.state.electricityToken === 0;
    const baseTargetEnergy = Math.min(100, kosCfg.sleepEnergyRestore + (bedCfg.sleepEnergyBonus || 0));
    const targetEnergy = isPowerOut ? Math.round(baseTargetEnergy * 0.7) : baseTargetEnergy;
    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const sleptHungry = this.state.hunger < 30;
    const sleptSmelly = curHygiene < 30;
    const wokeBroke = this.state.money < 15000;

    // Rebalanced sleep mood: normal +6 (not inflated), penalties for hungry/smelly/broke
    let moodBonus =
      !sleptHungry && !sleptSmelly ? STAT_BALANCE.mood.sleepNormalBonus : 0;
    if (sleptHungry) moodBonus += STAT_BALANCE.mood.sleepHungryPenalty;
    if (sleptSmelly) moodBonus += STAT_BALANCE.mood.sleepSmellyPenalty;
    if (wokeBroke) moodBonus += STAT_BALANCE.mood.wakeBrokePenalty;
    if (isPowerOut && moodBonus > 0) moodBonus = Math.round(moodBonus * 0.7);

    const nextHygiene = this.clampStat(curHygiene - STAT_BALANCE.hygiene.overnightSleepDrop);

    this.state = {
      ...this.state,
      energy: this.clampStat(Math.max(this.state.energy, targetEnergy)),
      mood: this.clampStat(this.state.mood + moodBonus),
      hunger: this.clampStat(Math.max(8, this.state.hunger - 12)),
      hygiene: nextHygiene,
    };
    this.resetRealtimeAccumulators();
    this.advanceTime(minutesUntilWake / 60, {
      skipDecay: true,
      reason: 'sleep',
      wakeMinute: wake.minute,
    });
    const wakeReasons: string[] = [];
    if (sleptHungry) wakeReasons.push('tidur lapar');
    if (sleptSmelly) wakeReasons.push('tidur belum mandi');
    if (wokeBroke) wakeReasons.push('stres tanggal tua');
    const moodSign = moodBonus >= 0 ? `+${moodBonus}` : `${moodBonus}`;
    const reasonSuffix = wakeReasons.length > 0 ? ` (${wakeReasons.join(', ')})` : '';
    this.notify(
      isPowerOut
        ? `Tidur gerah tanpa kipas/AC karena token habis. Bangun pukul ${wake.label} · Energi ${this.state.energy} & Mood ${moodSign}${reasonSuffix}.`
        : wake.isLate
          ? `Waduh, kesiangan jam 07:55 gara-gara begadang! Mepet banget sama kuliah pagi! 😱`
          : `Bangun pukul ${wake.label} di ${bedCfg.name}. Energi ${this.state.energy}, Mood ${moodSign}, Hygiene -${STAT_BALANCE.hygiene.overnightSleepDrop}${reasonSuffix}.`,
      isPowerOut || wake.isLate || moodBonus < 0 ? 'warning' : 'success'
    );
    return {
      energyRestored: this.state.energy,
      moodGained: moodBonus,
      bedName: bedCfg.name,
      wakeLabel: wake.label,
      wokeUpLate: wake.isLate,
      powerOut: isPowerOut,
    };
  }

  public canRemedialSlot(slotIdx: number): { ok: boolean; message: string } {
    if (this.state.graduated) {
      return { ok: false, message: 'Kamu sudah lulus, remedial tidak lagi tersedia.' };
    }
    if (slotIdx < 0 || slotIdx >= this.state.classesAttended) {
      return { ok: false, message: 'Slot pertemuan ini belum berlangsung.' };
    }
    if ((this.state.remedialUsedIndices || []).includes(slotIdx)) {
      return {
        ok: false,
        message: `Kesempatan remedial hanya ${REMEDIAL_MAX_ATTEMPTS}× per pertemuan.`,
      };
    }
    const oldScore = this.state.grades[slotIdx] ?? ALPA_SCORE;
    const isAlpa = (this.state.alpaIndices || []).includes(slotIdx);
    if (!isAlpa && oldScore >= REMEDIAL_SCORE_CAP) {
      return {
        ok: false,
        message: `Nilai sudah mencapai/di atas batas remedial (${REMEDIAL_SCORE_CAP.toFixed(2)}).`,
      };
    }
    if (REMEDIAL_FEE > 0 && this.getBankBalance() < REMEDIAL_FEE) {
      return {
        ok: false,
        message: this.formatBankInsufficientMessage(REMEDIAL_FEE, 'biaya remedial kuliah'),
      };
    }
    return { ok: true, message: '' };
  }

  public completeRemedial(
    slotIdx: number,
    perf: MiniGamePerformance
  ): { ok: boolean; message: string; finalScore: number } {
    const check = this.canRemedialSlot(slotIdx);
    if (!check.ok) return { ok: false, message: check.message, finalScore: 0 };

    const rawScore =
      typeof perf.classBaseGrade === 'number'
        ? perf.classBaseGrade
        : perf.grade === 'A'
          ? 4.0
          : perf.grade === 'B'
            ? 3.3
            : 2.5;
    const oldScore = this.state.grades[slotIdx] ?? ALPA_SCORE;
    const finalScore = Math.max(
      oldScore,
      Math.min(Number(rawScore.toFixed(2)), REMEDIAL_SCORE_CAP)
    );
    const nextGrades = [...(this.state.grades || [])];
    nextGrades[slotIdx] = finalScore;
    const nextRemedialUsed = Array.from(
      new Set([...(this.state.remedialUsedIndices || []), slotIdx])
    );
    const nextIpk = calculateIpk(nextGrades);
    const qNum = (slotIdx % MEETINGS_PER_SEMESTER) + 1;
    const qLabel = qNum === MEETINGS_PER_SEMESTER ? `Q${qNum} UAS` : `Q${qNum}`;
    const activeClass = getActiveClassroomConfig(this.state.majorId);

    const wp =
      REMEDIAL_FEE > 0
        ? this.buildWalletPatch(this.state, 'bank', -REMEDIAL_FEE, `Biaya Remedial ${qLabel}`)
        : {};
    this.state = {
      ...this.state,
      ...wp,
      grades: nextGrades,
      remedialUsedIndices: nextRemedialUsed,
      ipk: nextIpk,
    };
    soundFX.coin();
    const msg = `${activeClass.lecturerName}: "Remedial ${qLabel} selesai! Nilai dicatat ${finalScore.toFixed(2)} (batas maksimal remedial ${REMEDIAL_SCORE_CAP.toFixed(2)})."`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg, finalScore };
  }

  public canAttendClass(): { ok: boolean; message: string } {
    const activeClass = getActiveClassroomConfig(this.state.majorId, this.state.dayOfWeek);
    const inAnyClassroom =
      this.state.location === 'campus_classroom' ||
      this.state.location === 'campus_tata_boga' ||
      this.state.location === 'campus_seni';
    if (inAnyClassroom && this.state.location !== activeClass.roomId) {
      const schedulePrefix =
        activeClass.roomId === 'klinik'
          ? 'Hari ini (Selasa–Kamis) jadwal wajib '
          : 'Kelas ';
      return {
        ok: false,
        message: `${schedulePrefix}${this.state.major} berlangsung di ${activeClass.roomName} bersama ${activeClass.lecturerName}. Silakan pindah ke sana dulu!`,
      };
    }
    const { dayOfWeek, hour, graduated, attendedClassToday, energy, majorId } = this.state;
    const majorLabel = getMajorLabel(majorId);
    const shortMajor = getMajorDef(majorId).shortLabel;
    if (graduated) {
      return {
        ok: false,
        message: `Kamu sudah lulus ${majorLabel}! Sekarang waktunya fokus karier & kemitraan bisnis.`,
      };
    }
    if (!PROGRESSION.classDays.includes(dayOfWeek)) {
      return {
        ok: false,
        message: `Hari ini (Jumat–Minggu) tidak ada kelas reguler ${shortMajor}. Cocok untuk part-time & sosialisasi!`,
      };
    }
    if (hour < 7 || hour >= PROGRESSION.classEndHour) {
      return {
        ok: false,
        message: `Kelas reguler ${majorLabel} dibuka pukul 07:00–12:59 (tepat waktu ≤ 08:15, selesai 13:00).`,
      };
    }
    if (attendedClassToday) {
      return { ok: false, message: 'Kamu sudah mengikuti sesi kuliah hari ini.' };
    }
    if (energy < 15) {
      return { ok: false, message: 'Energi terlalu rendah untuk kuliah! Istirahat atau ngopi dulu.' };
    }
    return { ok: true, message: '' };
  }

  public getEffectiveJobPay(job: JobConfig): {
    pay: number;
    bonusPct: number;
    bonusLabel?: string;
    isFridayPayroll?: boolean;
    rankTitle?: string;
  } {
    if (job.id === 'seni_ilustrator' || job.id === 'seni_art_director') {
      const laptopCfg = this.getActiveLaptopUpgrade();
      const laptopBonus = laptopCfg.studyBonusPay || 0;
      if (laptopBonus > 0) {
        return {
          pay: job.pay + laptopBonus,
          bonusPct: Math.round((laptopBonus / job.pay) * 100),
          bonusLabel: `Bonus ${laptopCfg.name}`,
        };
      }
    }
    if (job.id === 'boga_head_chef') {
      const rank = getBogaCareerRank(this.state.bogaTotalShifts || 0);
      return {
        pay: rank.dailyBasePay,
        bonusPct: 0,
        rankTitle: rank.title,
      };
    }
    if (job.id === 'seni_desainer_grafis' || job.id === 'seni_ilustrator_stylist') {
      const rank = getSeniCareerRank(this.state.seniTotalShifts || 0);
      return {
        pay: rank.dailyBasePay,
        bonusPct: 0,
        rankTitle: rank.title,
      };
    }
    if (job.id === 'karir_profesional') {
      const rank = getCareerRank(this.state.careerLevel);
      const basePay = rank.dailyBasePay;
      if (this.state.graduated) {
        const pred = getGraduationPredicate(this.state.ipk);
        if (pred.salaryBonusPct > 0) {
          const boosted = Math.round((basePay * (1 + pred.salaryBonusPct / 100)) / 1000) * 1000;
          return {
            pay: boosted,
            bonusPct: pred.salaryBonusPct,
            bonusLabel: pred.title,
            isFridayPayroll: true,
            rankTitle: rank.title,
          };
        }
      }
      return {
        pay: basePay,
        bonusPct: 0,
        isFridayPayroll: true,
        rankTitle: rank.title,
      };
    }
    return { pay: job.pay, bonusPct: 0 };
  }

  public attendClass(perf?: MiniGamePerformance): {
    ok: boolean;
    message: string;
    bonusPay?: number;
    moodGain?: number;
    finalGrade?: number;
    newIpk?: number;
    justGraduated?: boolean;
  } {
    const check = this.canAttendClass();
    if (!check.ok) return check;

    const rendiAkrab = (this.state.affinity.rendi || 0) >= 70;
    const bambangAkrab = (this.state.affinity.pak_bambang || 0) >= 70;
    const rendiEnergySave = rendiAkrab ? 4 : 0;
    const bambangMood = bambangAkrab ? 8 : 0;

    // Compute academic grade (1.00 - 4.00) with Rendi perk (+0.25) and gradual lateness penalty (>08:15)
    const isFirstClass = this.state.classesAttended === 0;
    const { latePenalty } = calculateLateness(this.state.hour, this.state.minute, isFirstClass);
    const baseGrade =
      perf?.classBaseGrade !== undefined
        ? perf.classBaseGrade
        : perf?.grade === 'A'
          ? 4.0
          : perf?.grade === 'B'
            ? 3.0
            : perf?.grade === 'D'
              ? 2.0
              : 2.5;
    const rendiBonus = perf?.classRendiBonus !== undefined ? perf.classRendiBonus : rendiAkrab ? 0.25 : 0;
    const dimasAkrab = (this.state.affinity.dimas || 0) >= 70;
    const dimasBonus = dimasAkrab ? 0.1 : 0;
    const appliedLatePenalty = perf?.classLatePenalty !== undefined ? perf.classLatePenalty : latePenalty;
    const rawFinalGrade =
      perf?.classFinalGrade !== undefined
        ? perf.classFinalGrade
        : baseGrade + rendiBonus + dimasBonus - appliedLatePenalty;
    const finalGrade = Math.max(1.0, Math.min(4.0, Number(rawFinalGrade.toFixed(2))));

    const activeMajorBonuses = getMajorDef(this.state.majorId).statBonuses;
    const majorClassMoodBonus = activeMajorBonuses?.classMoodDelta ?? 0;
    const majorClassEnergySave = activeMajorBonuses?.classEnergySave ?? 0;
    const perfectMoodBonus = perf?.classPerfectWin ? 4 : baseGrade >= 4.0 ? 3 : 0;
    const totalMoodDelta =
      STAT_BALANCE.mood.classStressDelta + bambangMood + perfectMoodBonus + majorClassMoodBonus;
    const perfBambangAff = baseGrade >= 4.0 ? 3 : baseGrade >= 3.0 ? 1 : 0;

    const nextClasses = Math.min(this.state.classesNeededToGraduate, this.state.classesAttended + 1);
    const prevBaseIpk = this.state.grades.length > 0 ? calculateIpk(this.state.grades) : 0;
    const ipkAdjustment = this.state.grades.length > 0 ? this.state.ipk - prevBaseIpk : 0;
    const nextGrades = [...this.state.grades, finalGrade].slice(0, this.state.classesNeededToGraduate);
    const nextIpk = Number(
      Math.max(1.0, Math.min(4.0, calculateIpk(nextGrades) + ipkAdjustment)).toFixed(2)
    );
    const isGraduatingNow = nextClasses >= this.state.classesNeededToGraduate && !this.state.graduated;

    const activeClassToday = getActiveClassroomConfig(this.state.majorId, this.state.dayOfWeek);
    const lecturerAffinityId =
      activeClassToday.lecturerNpcId === 'karin' ? 'karin' : 'pak_bambang';
    const nextAffinity = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    this.applyAffinityDeltaWithCap(
      nextAffinity,
      nextGainsToday,
      lecturerAffinityId,
      Math.max(ACADEMIC_CONFIG.affinityBalance.gains.activity, perfBambangAff)
    );
    const classBuddyId = this.state.appearance.gender === 'cewek' ? 'lia' : 'rendi';
    this.applyAffinityDeltaWithCap(
      nextAffinity,
      nextGainsToday,
      classBuddyId,
      ACADEMIC_CONFIG.affinityBalance.gains.activity
    );

    // Jump time directly to 13:00 (PROGRESSION.classEndHour) so players have afternoon time to explore!
    // On graduation meeting (#64), prevent hunger/energy 0 faint so CG4A graduation plays cleanly.
    const rawClassEnergy = Math.max(1, 15 - rendiEnergySave - majorClassEnergySave);
    const classEnergyCost = this.state.joggedToday
      ? Math.max(1, Math.round(rawClassEnergy * 0.8))
      : rawClassEnergy;
    const postClassEnergy = this.clampStat(this.state.energy - classEnergyCost);
    const postClassHunger = this.clampStat(this.state.hunger - 10);
    const preClassHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    this.state = {
      ...this.state,
      hour: PROGRESSION.classEndHour,
      minute: 0,
      classesAttended: nextClasses,
      grades: nextGrades,
      ipk: nextIpk,
      attendedClassToday: true,
      energy: isGraduatingNow ? Math.max(10, postClassEnergy) : postClassEnergy,
      hunger: isGraduatingNow ? Math.max(10, postClassHunger) : postClassHunger,
      hygiene: this.clampStat(preClassHygiene - STAT_BALANCE.hygiene.classDrop),
      mood: this.clampStat(this.state.mood + totalMoodDelta),
      affinityGainsToday: nextGainsToday,
      affinity: nextAffinity,
    };
    this.resetRealtimeAccumulators();
    this.markDailyGoalComplete('attend_class');

    // Check Semester Completion (every 8 meetings = Q8 UAS!)
    const prevProg = getAcademicProgress(Math.max(0, nextClasses - 1));
    const finishedSemester =
      nextClasses > 0 &&
      nextClasses % MEETINGS_PER_SEMESTER === 0 &&
      nextClasses < this.state.classesNeededToGraduate;
    const completedSemNumber = Math.floor(nextClasses / MEETINGS_PER_SEMESTER);

    // End-of-semester SP/DO evaluation & next semester UKT billing
    if (finishedSemester) {
      const nextSemesterNum = completedSemNumber + 1;
      let nextWarnings = this.state.academicWarnings || 0;
      let nextWarningReason = this.state.academicWarningReason || null;
      let nextDroppedOut = Boolean(this.state.droppedOut);

      // Evaluate IPK standing from Semester 2 onwards
      if (completedSemNumber >= 2) {
        if (nextIpk < ACADEMIC_CONFIG.academicWarning.minIpkThreshold) {
          nextWarnings = Math.min(
            ACADEMIC_CONFIG.academicWarning.maxWarningsBeforeDo,
            nextWarnings + 1
          );
          nextWarningReason = `IPK akhir Semester ${completedSemNumber} (${nextIpk.toFixed(2)}) di bawah 2,00`;
          if (nextWarnings >= ACADEMIC_CONFIG.academicWarning.maxWarningsBeforeDo) {
            nextDroppedOut = true;
          }
          this.notify(`Peringatan Akademik SP ${nextWarnings}/3 (${nextWarningReason})!`, 'warning');
        } else if (
          (this.state.uktDueAmount || 0) === 0 &&
          nextIpk >= ACADEMIC_CONFIG.academicWarning.recoveryIpkThreshold &&
          nextWarnings > 0
        ) {
          nextWarnings = Math.max(0, nextWarnings - 1);
          nextWarningReason = nextWarnings > 0 ? nextWarningReason : null;
          this.notify(`Selamat! IPK ≥ 2,25 & UKT lunas — SP berkurang menjadi SP ${nextWarnings}/3.`, 'success');
        }
      }

      // Bill UKT for the new semester (Semester 2..8)
      let nextUktDue = this.state.uktDueAmount || 0;
      let nextLastBilled = this.state.lastBilledSemester || 1;
      let nextScholarship = false;
      if (
        nextSemesterNum >= ACADEMIC_CONFIG.ukt.startSemester &&
        nextSemesterNum <= TOTAL_SEMESTERS &&
        nextSemesterNum > nextLastBilled
      ) {
        const eligibleScholarship = nextIpk >= ACADEMIC_CONFIG.ukt.scholarshipIpkThreshold;
        const uktBill = eligibleScholarship
          ? Math.round(ACADEMIC_CONFIG.ukt.amountPerSemester * (1 - ACADEMIC_CONFIG.ukt.scholarshipDiscountRate))
          : ACADEMIC_CONFIG.ukt.amountPerSemester;
        nextUktDue += uktBill;
        nextLastBilled = nextSemesterNum;
        nextScholarship = eligibleScholarship;
        this.pushWasapMessage({
          npcId: getMajorDef(this.state.majorId).lecturerNpcId,
          sender: 'npc',
          emergency: true,
          text: eligibleScholarship
            ? `Tagihan UKT Semester ${nextSemesterNum} terbit dengan Beasiswa Prestasi -25% (IPK ${nextIpk.toFixed(2)}): ${formatRupiah(uktBill)}. Bayar lunas atau cicil di tab Profil HP!`
            : `Tagihan UKT Semester ${nextSemesterNum} telah terbit sebesar ${formatRupiah(uktBill)}. Kamu bisa bayar lunas atau cicil (min. Rp150.000) lewat tab Profil HP.`,
        });
      }

      this.state = {
        ...this.state,
        academicWarnings: nextWarnings,
        academicWarningReason: nextWarningReason,
        droppedOut: nextDroppedOut,
        uktDueAmount: nextUktDue,
        lastBilledSemester: nextLastBilled,
        scholarshipDiscountActive: nextScholarship,
      };
    }

    // Unlock Semester 8 Thesis at classesAttended >= 56
    if (
      nextClasses >= ACADEMIC_CONFIG.thesis.unlockAtClassesAttended &&
      !this.state.graduated &&
      (!this.state.thesisStage || this.state.thesisStage === 'locked')
    ) {
      this.state = {
        ...this.state,
        thesisStage: 'proposal',
        thesisProgress: 0,
      };
      this.notify('Semester 8 dimulai! Alur Skripsi resmi terbuka di Laptop & Lab Komputer.', 'info');
      this.pushWasapMessage({
        npcId: getMajorDef(this.state.majorId).lecturerNpcId,
        sender: 'npc',
        text: `Selamat memasuki Semester 8, ${this.state.playerName}! Saatnya menyusun Skripsi. Kerjakan progres skripsi di Laptop kos / Lab Komputer dan lakukan Bimbingan denganku atau Mas Dimas.`,
      });
    }

    // Check Phase 2 milestone (entering Semester 4 = 24 classes completed!)
    if (this.state.phase === 1 && nextClasses >= 24) {
      this.state = { ...this.state, phase: 2 };
      soundFX.fanfare();
      this.notify(
        'Naik ke Fase 2 (Semester 4)! Kerja Admin Kantor, Magang Digital & Kos Ci Popon terbuka!',
        'success'
      );
      this.pushWasapMessage({
        npcId: getMajorDef(this.state.majorId).lecturerNpcId,
        sender: 'npc',
        text: `Selamat ${this.state.playerName}, kamu resmi naik ke Semester 4 (Fase 2) dengan IPK sementara ${nextIpk.toFixed(2)}! Sekarang kamu bisa mulai magang & lanjutkan hingga Semester 8.`,
      });
    } else if (finishedSemester) {
      const semGrades = nextGrades.slice(
        (completedSemNumber - 1) * MEETINGS_PER_SEMESTER,
        completedSemNumber * MEETINGS_PER_SEMESTER
      );
      const semIps = calculateIpk(semGrades);
      soundFX.fanfare();
      this.pushWasapMessage({
        npcId: getMajorDef(this.state.majorId).lecturerNpcId,
        sender: 'npc',
        text: `UAS Semester ${completedSemNumber} selesai! IPS Semester ${completedSemNumber}: ${semIps.toFixed(2)} · IPK Kumulatif: ${nextIpk.toFixed(2)}. Semangat memasuki Semester ${completedSemNumber + 1}!`,
      });
    }

    // Check Graduation -> Phase 3 (Completed Semester 8 · Q8 = 64 classes)!
    if (nextClasses >= this.state.classesNeededToGraduate && !this.state.graduated) {
      const pred = getGraduationPredicate(nextIpk);
      const giftPatch =
        pred.parentGiftMoney > 0
          ? this.buildWalletPatch(this.state, 'bank', pred.parentGiftMoney, 'Hadiah Wisuda Orang Tua')
          : {};
      this.state = {
        ...this.state,
        ...giftPatch,
        graduated: true,
        graduationTitle: pred.title,
        phase: 3,
        mood: 100,
      };
      this.emit('time');
      soundFX.fanfare();

      const giftNote =
        pred.parentGiftMoney > 0
          ? ` Hadiah wisuda orang tua +${formatRupiah(pred.parentGiftMoney)}!`
          : '';
      const salaryNote =
        pred.salaryBonusPct > 0
          ? ` Gaji karier Junior Specialist otomatis naik +${pred.salaryBonusPct}%!`
          : '';

      const activeMajorLabel = getMajorLabel(this.state.majorId);
      const shortMajor = getMajorDef(this.state.majorId).shortLabel;
      this.notify(
        `SELAMAT WISUDA ${shortMajor} (8 Semester)! IPK ${nextIpk.toFixed(2)} (${pred.title}).${giftNote}${salaryNote}`,
        'success'
      );
      this.pushWasapMessage({
        npcId: getMajorDef(this.state.majorId).lecturerNpcId,
        sender: 'npc',
        text: `Selamat atas kelulusan ${activeMajorLabel} setelah 8 Semester penuh, ${this.state.playerName}! IPK akhir Anda ${nextIpk.toFixed(2)} (${pred.title}).${giftNote}${salaryNote}`,
      });
      this.pushWasapMessage({
        npcId: 'arfi',
        sender: 'npc',
        text: `Selamat lulus ${shortMajor}, ${this.state.playerName}! Sekarang sistem kerja kantoran aktif (Senin–Jumat, gajian tiap Jumat!) & kita juga bisa kolaborasi proyek di Kafe!`,
      });
      this.pushWasapMessage({
        npcId: 'gustavo',
        sender: 'npc',
        text: `Selamat atas kelulusannya (${pred.title}), ${this.state.playerName}. Masuk kerja penuh waktu Senin–Jumat untuk kejar KPI, gajian tiap Jumat, dan naik jabatan!`,
      });
      return {
        ok: true,
        bonusPay: pred.parentGiftMoney,
        moodGain: totalMoodDelta,
        finalGrade,
        newIpk: nextIpk,
        justGraduated: true,
        message: `Selamat Wisuda ${activeMajorLabel}! IPK ${nextIpk.toFixed(2)} (${pred.title}).${giftNote}${salaryNote}`,
      };
    }

    this.emit('time');
    this.evaluateFamilyArcTriggers({ justGraduatedToday: false });
    if (!finishedSemester) soundFX.coin();
    const sessionTag = `${prevProg.shortLabel}${prevProg.isUas ? ' (UAS)' : ''}`;
    const msg = finishedSemester
      ? `UAS Semester ${completedSemNumber} selesai (Nilai ${finalGrade.toFixed(2)} · IPK ${nextIpk.toFixed(2)})! Naik ke Semester ${completedSemNumber + 1} · Pukul 13:00.`
      : `${sessionTag} selesai (Nilai ${finalGrade.toFixed(2)} · IPK ${nextIpk.toFixed(2)})! Pukul 13:00.`;
    this.notify(msg, 'success');

    // Safety net: after completing Monday theory class as Ilmu Kesehatan, ensure Klinik practicum briefing is unlocked.
    if (
      this.state.majorId === 'kesehatan' &&
      !this.state.hasHealthPracticumBriefing &&
      this.state.dayOfWeek === 1
    ) {
      this.completeHealthPracticumBriefing('pak_bambang', false);
    }

    return {
      ok: true,
      moodGain: totalMoodDelta,
      finalGrade,
      newIpk: nextIpk,
      message: msg,
    };
  }

  /**
   * Unlocks Klinik 24 Jam practicum access after Pak Bambang's Monday theory briefing
   * (or dr. Karin's anti-soft-lock orientation fallback if Monday class window was missed).
   */
  public completeHealthPracticumBriefing(
    source: 'pak_bambang' | 'karin_fallback' = 'pak_bambang',
    silentToast = false
  ): void {
    if (this.state.majorId !== 'kesehatan') return;
    const alreadyDone = Boolean(this.state.hasHealthPracticumBriefing);
    const nextFlags: Record<string, boolean> = {
      ...(this.state.storyFlags || {}),
      seen_classroom_orientation: true,
    };
    const clearLegacyClinicObj =
      this.state.activeObjective?.includes('Klinik 24 Jam') ?? false;
    this.state = {
      ...this.state,
      hasHealthPracticumBriefing: true,
      storyFlags: nextFlags,
      activeObjective: clearLegacyClinicObj ? null : this.state.activeObjective,
    };
    if (!alreadyDone && !silentToast) {
      this.notify(
        source === 'pak_bambang'
          ? '🩺 Pengantar selesai! Senin: Teori di Ruang Kelas · Selasa–Kamis (07:00–12:59): Praktikum Wajib di Klinik 24 Jam bersama dr. Karin.'
          : '🩺 Orientasi Klinik selesai! Jadwal Praktikum Wajib berjalan Selasa–Kamis pukul 07:00–12:59 bersama dr. Karin.',
        'info'
      );
    }
    this.saveToStorage();
    this.emit('state');
  }

  /**
   * Evaluates whether the player can open dr. Karin's Praktikum Kesehatan panel,
   * including anti-soft-lock fallback if Monday morning class window has passed.
   */
  public getHealthPracticumAccessStatus(): {
    eligible: boolean;
    unlocked: boolean;
    needsMondayBriefing: boolean;
    canUseSoftLockFallback: boolean;
    reason: string;
  } {
    const isHealthMajor = this.state.majorId === 'kesehatan' && !this.state.graduated;
    if (!isHealthMajor) {
      return {
        eligible: false,
        unlocked: false,
        needsMondayBriefing: false,
        canUseSoftLockFallback: false,
        reason: 'Praktikum Kesehatan khusus mahasiswa S1 Ilmu Kesehatan & Keperawatan.',
      };
    }
    if (this.state.hasHealthPracticumBriefing) {
      return {
        eligible: true,
        unlocked: true,
        needsMondayBriefing: false,
        canUseSoftLockFallback: false,
        reason: 'Praktikum Kesehatan di Klinik 24 Jam sudah terbuka.',
      };
    }
    // Anti-soft-lock: only ask player to visit Pak Bambang first during active Monday theory window
    // before they've attended any class yet; otherwise dr. Karin can orient & unlock directly.
    const isMondayTheoryWindow =
      this.state.dayOfWeek === 1 &&
      this.state.hour < PROGRESSION.classEndHour &&
      !this.state.attendedClassToday &&
      this.state.classesAttended === 0;
    const canUseSoftLockFallback = !isMondayTheoryWindow;
    return {
      eligible: true,
      unlocked: false,
      needsMondayBriefing: true,
      canUseSoftLockFallback,
      reason: isMondayTheoryWindow
        ? 'Ikuti pengantar kelas teori Senin bersama Pak Bambang di Ruang Kelas terlebih dahulu ya!'
        : 'Jam kelas Senin sudah lewat—dr. Karin bisa langsung membimbing orientasi praktikum di Klinik.',
    };
  }

  public markVisitedHealthPracticumPanel(): void {
    if (this.state.storyFlags?.visited_health_practicum_panel) return;
    const shouldClearObj =
      this.state.activeObjective?.includes('Klinik 24 Jam') ?? false;
    this.state = {
      ...this.state,
      storyFlags: {
        ...(this.state.storyFlags || {}),
        visited_health_practicum_panel: true,
      },
      activeObjective: shouldClearObj ? null : this.state.activeObjective,
    };
    this.saveToStorage();
    this.emit('state');
  }

  public getHealthPracticumSessionInfo(): {
    semester: number;
    requiredDifficulty: HealthPracticumDifficulty;
    isScheduledPracticumDay: boolean;
    isMandatoryClassWindow: boolean;
    canAttendMandatory: boolean;
    mandatoryBlockReason: string;
    closedReason: string;
    todayScheduledMode: HealthPracticumMode | null;
    weekSchedule: HealthPracticumWeekSchedule;
    mandatoryEnergyCost: number;
  } {
    const acad = getAcademicProgress(this.state.classesAttended);
    const semester = acad.currentSemester;
    const requiredDifficulty = getHealthPracticumDifficultyForSemester(semester);
    const isScheduledPracticumDay = isScheduledHealthPracticumDay(
      this.state.majorId,
      this.state.dayOfWeek
    );
    const isMandatoryClassWindow =
      isScheduledPracticumDay &&
      !this.state.graduated &&
      !this.state.attendedClassToday &&
      this.state.hour >= 7 &&
      this.state.hour < PROGRESSION.classEndHour;

    const weekSchedule = getHealthPracticumWeekSchedule(this.state.classesAttended);
    const todayScheduledMode = isScheduledPracticumDay
      ? getScheduledHealthPracticumModule(this.state.classesAttended, this.state.dayOfWeek)
      : null;

    const jogMult = this.state.joggedToday ? 0.8 : 1;
    const rendiAkrab = (this.state.affinity.rendi || 0) >= 70;
    const rendiEnergySave = rendiAkrab ? 4 : 0;
    const majorEnergySave = getMajorDef(this.state.majorId).statBonuses?.classEnergySave ?? 0;
    const rawClassEnergy = Math.max(1, 15 - rendiEnergySave - majorEnergySave);
    const mandatoryEnergyCost = Math.max(1, Math.round(rawClassEnergy * jogMult));

    const classCheck = isMandatoryClassWindow
      ? this.canAttendClass()
      : { ok: false, message: '' };

    let closedReason = '';
    if (this.state.graduated) {
      closedReason = 'Kamu sudah lulus S1 Ilmu Kesehatan & Keperawatan!';
    } else if (this.state.dayOfWeek === 1) {
      closedReason =
        'Hari Senin jadwalmu adalah kelas Teori di Ruang Kelas bersama Pak Bambang (07:00–12:59). Praktikum Klinik bersama dr. Karin dibuka setiap Selasa–Kamis pukul 07:00–12:59 ya!';
    } else if (this.state.dayOfWeek >= 5) {
      closedReason =
        'Hari ini (Jumat–Minggu) tidak ada jadwal kuliah atau praktikum. Praktikum Klinik dr. Karin dibuka setiap Selasa–Kamis pukul 07:00–12:59!';
    } else if (this.state.attendedClassToday) {
      closedReason =
        'Kamu sudah menyelesaikan jadwal praktikum kuliah hari ini! Sampai ketemu di jadwal kuliah berikutnya ya.';
    } else if (this.state.hour < 7 || this.state.hour >= PROGRESSION.classEndHour) {
      closedReason =
        'Praktikum Klinik dr. Karin hanya dibuka pada jam kuliah Selasa–Kamis pukul 07:00–12:59 (tepat waktu ≤ 08:15).';
    }

    return {
      semester,
      requiredDifficulty,
      isScheduledPracticumDay,
      isMandatoryClassWindow,
      canAttendMandatory: Boolean(isMandatoryClassWindow && classCheck.ok),
      mandatoryBlockReason: isMandatoryClassWindow && !classCheck.ok ? classCheck.message : '',
      closedReason,
      todayScheduledMode,
      weekSchedule,
      mandatoryEnergyCost,
    };
  }

  public canStartHealthPracticum(
    difficulty: HealthPracticumDifficulty,
    mode?: HealthPracticumMode
  ): {
    ok: boolean;
    energyCost: number;
    isMandatoryClass: boolean;
    message: string;
  } {
    const session = this.getHealthPracticumSessionInfo();
    const diffLabel =
      difficulty === 'lanjut' ? 'Lanjut' : difficulty === 'menengah' ? 'Menengah' : 'Dasar';
    const reqLabel =
      session.requiredDifficulty === 'lanjut'
        ? 'Lanjut'
        : session.requiredDifficulty === 'menengah'
          ? 'Menengah'
          : 'Dasar';

    if (!session.isMandatoryClassWindow) {
      return {
        ok: false,
        energyCost: session.mandatoryEnergyCost,
        isMandatoryClass: false,
        message:
          session.closedReason ||
          'Praktikum Klinik dr. Karin hanya dibuka pada jadwal Selasa–Kamis pukul 07:00–12:59.',
      };
    }

    if (mode && session.todayScheduledMode && mode !== session.todayScheduledMode) {
      const todayTitle = getHealthPracticumModuleTitle(session.todayScheduledMode);
      return {
        ok: false,
        energyCost: session.mandatoryEnergyCost,
        isMandatoryClass: true,
        message: `Jadwal praktikum hari ini adalah ${todayTitle}. Modul lain mengikuti jadwal harian berikutnya!`,
      };
    }

    if (!isHealthPracticumDifficultyUnlocked(difficulty, session.semester, this.state.graduated)) {
      const minSem = getHealthPracticumMinSemester(difficulty);
      return {
        ok: false,
        energyCost: session.mandatoryEnergyCost,
        isMandatoryClass: true,
        message: `Tingkat ${diffLabel} terbuka mulai Semester ${minSem} (sekarang Semester ${session.semester}).`,
      };
    }

    if (difficulty !== session.requiredDifficulty) {
      return {
        ok: false,
        energyCost: session.mandatoryEnergyCost,
        isMandatoryClass: true,
        message: `Kuliah Praktikum Wajib Semester ${session.semester} menggunakan tingkat ${reqLabel}.`,
      };
    }

    if (!session.canAttendMandatory) {
      return {
        ok: false,
        energyCost: session.mandatoryEnergyCost,
        isMandatoryClass: true,
        message:
          session.mandatoryBlockReason ||
          'Energi terlalu rendah untuk kuliah praktikum wajib (butuh minimal 15 Energi).',
      };
    }

    return {
      ok: true,
      energyCost: session.mandatoryEnergyCost,
      isMandatoryClass: true,
      message: 'Siap memulai Kuliah Praktikum Wajib.',
    };
  }

  public completeHealthPracticum(result: HealthPracticumResult): {
    energyCost: number;
    academicProgressGain: number;
    expGain: number;
    moodGain: number;
    karinAffinityGain: number;
    ipkBonus: number;
    isNewBest: boolean;
    bestRecord: HealthPracticumBestRecord;
    totalExp: number;
    totalDone: number;
    countedAsMandatoryClass: boolean;
    finalGrade?: number;
    newIpk?: number;
    classMessage?: string;
  } {
    const session = this.getHealthPracticumSessionInfo();
    const diffMult =
      result.difficulty === 'lanjut' ? 1.5 : result.difficulty === 'menengah' ? 1.25 : 1;
    const baseExp =
      result.grade === 'A'
        ? 36
        : result.grade === 'B'
          ? 28
          : result.grade === 'C'
            ? 20
            : 12;
    const expGain = Math.round(baseExp * diffMult);

    const baseAcad =
      result.grade === 'A'
        ? 14
        : result.grade === 'B'
          ? 10
          : result.grade === 'C'
            ? 7
            : 4;
    const academicProgressGain = Math.min(20, Math.round(baseAcad * diffMult));

    const gradeRank: Record<HealthPracticumGrade, number> = {
      perlu_latihan: 1,
      C: 2,
      B: 3,
      A: 4,
    };
    const prevRuns = this.state.healthPracticumRuns?.[result.mode] || 0;
    const prevBest = this.state.healthPracticumBest?.[result.mode];
    const isNewBest = !prevBest || result.score > prevBest.bestScore;
    const bestRecord: HealthPracticumBestRecord = {
      bestScore: prevBest ? Math.max(prevBest.bestScore, result.score) : result.score,
      bestGrade:
        prevBest && gradeRank[prevBest.bestGrade] > gradeRank[result.grade]
          ? prevBest.bestGrade
          : result.grade,
      bestAccuracy: prevBest
        ? Math.max(prevBest.bestAccuracy, result.accuracyPct)
        : result.accuracyPct,
      runs: prevRuns + 1,
      lastDifficulty: result.difficulty,
    };
    const totalExp = (this.state.healthPracticumExp || 0) + expGain;
    const totalDone = (this.state.healthPracticumTotalDone || 0) + 1;

    // Scheduled Tue–Thu 07:00–12:59 mandatory practicum counts as official college attendance!
    if (session.isMandatoryClassWindow && this.canAttendClass().ok) {
      const preEnergy = this.state.energy;
      const preKarinAff = this.state.affinity.karin || 0;
      const perf: MiniGamePerformance = {
        grade:
          result.grade === 'A'
            ? 'A'
            : result.grade === 'B'
              ? 'B'
              : result.grade === 'C'
                ? 'C'
                : 'D',
        scoreLabel: `Praktikum ${result.mode.toUpperCase()} ${result.score}/100 (${result.accuracyPct}%)`,
        classBaseGrade:
          result.grade === 'A'
            ? 4.0
            : result.grade === 'B'
              ? 3.3
              : result.grade === 'C'
                ? 2.7
                : 2.0,
        classPerfectWin: result.grade === 'A' && result.score >= 95,
      };
      const classRes = this.attendClass(perf);

      const nextMentorAff = { ...(this.state.mentorAffinity || {}) };
      if (result.grade === 'A' || result.grade === 'B') {
        nextMentorAff.karin = (nextMentorAff.karin || 0) + 1;
      }
      const curWeekly = this.state.weeklyAssignmentProgress || 0;
      const nextWeekly =
        !this.state.graduated && this.state.weeklyAssignmentTitle
          ? Math.min(100, curWeekly + academicProgressGain)
          : curWeekly;
      const nextWeeklyDone = Boolean(
        this.state.weeklyAssignmentCompleted || (!this.state.graduated && nextWeekly >= 100)
      );

      this.state = {
        ...this.state,
        hasHealthPracticumBriefing: true,
        weeklyAssignmentProgress: nextWeekly,
        weeklyAssignmentCompleted: nextWeeklyDone,
        mentorAffinity: nextMentorAff,
        healthPracticumRuns: {
          ...(this.state.healthPracticumRuns || {}),
          [result.mode]: prevRuns + 1,
        },
        healthPracticumBest: {
          ...(this.state.healthPracticumBest || {}),
          [result.mode]: bestRecord,
        },
        healthPracticumExp: totalExp,
        healthPracticumTotalDone: totalDone,
      };
      this.saveToStorage();
      this.emit('time');

      return {
        energyCost: Math.max(0, Math.round(preEnergy - this.state.energy)),
        academicProgressGain:
          !this.state.graduated && this.state.weeklyAssignmentTitle ? academicProgressGain : 0,
        expGain,
        moodGain: Math.max(0, classRes.moodGain || 0),
        karinAffinityGain: Math.max(0, (this.state.affinity.karin || 0) - preKarinAff),
        ipkBonus: 0,
        isNewBest,
        bestRecord,
        totalExp,
        totalDone,
        countedAsMandatoryClass: true,
        finalGrade: classRes.finalGrade,
        newIpk: classRes.newIpk,
        classMessage: classRes.message,
      };
    }

    // Defensive guard: practicum is strictly scheduled (Tue–Thu 07:00–12:59, 1×/day)
    return {
      energyCost: 0,
      academicProgressGain: 0,
      expGain: 0,
      moodGain: 0,
      karinAffinityGain: 0,
      ipkBonus: 0,
      isNewBest: false,
      bestRecord: prevBest || bestRecord,
      totalExp: this.state.healthPracticumExp || 0,
      totalDone: this.state.healthPracticumTotalDone || 0,
      countedAsMandatoryClass: false,
    };
  }

  public canStudyAtDesk(): { ok: boolean; message: string } {
    const inTimedKosRoom =
      this.state.location === 'kos_tier1' || this.state.location === 'kos_tier2';
    if (
      inTimedKosRoom &&
      !hasIncludedElectricity(this.state.kosTier) &&
      this.state.electricityToken === 0
    ) {
      return {
        ok: false,
        message: 'Listrik kamar habis! Isi token dulu di Warung Madura atau lewat HP.',
      };
    }
    const needsInternetForMagang =
      this.state.phase >= 2 && !this.hasWorkedJobToday('desk_magang');
    if (
      needsInternetForMagang &&
      !hasFreeWifi(this.state.location, this.state.kosTier) &&
      this.state.internetQuota === 0
    ) {
      return {
        ok: false,
        message: 'Kuota habis! Beli paket data dulu atau numpang WiFi di Kafe Kopi Senja.',
      };
    }
    const laptopCfg = this.getActiveLaptopUpgrade();
    const reqEnergy = Math.max(12, (laptopCfg.studyEnergyCost || 16) + 2);
    if (this.state.energy < reqEnergy) {
      return { ok: false, message: 'Energi kurang untuk mengerjakan tugas. Tidur atau minum kopi dulu!' };
    }
    return { ok: true, message: '' };
  }

  public studyAtDesk(perf?: MiniGamePerformance): { ok: boolean; message: string; earned?: number } {
    const check = this.canStudyAtDesk();
    if (!check.ok) {
      return check;
    }
    const laptopCfg = this.getActiveLaptopUpgrade();
    const energyCost = laptopCfg.studyEnergyCost ?? 16;
    const dindaBonus = (this.state.affinity.dinda || 0) >= 70 ? 6 : 0;
    const perfMood = perf?.grade === 'A' ? 8 : perf?.grade === 'B' ? 3 : 0;
    const perfPay = perf?.grade === 'A' ? 35000 : perf?.grade === 'B' ? 15000 : 0;
    const bonusMood = (laptopCfg.studyMoodBonus ?? 2) + dindaBonus + perfMood;
    const laptopPayBonus = (laptopCfg.studyBonusPay || 0) + perfPay;
    const freeWifi = hasFreeWifi(this.state.location, this.state.kosTier);
    const nextQuota = freeWifi
      ? this.state.internetQuota
      : Math.max(0, this.state.internetQuota - 10);

    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy - energyCost),
      hunger: this.clampStat(this.state.hunger - 10),
      mood: this.clampStat(this.state.mood + bonusMood),
      internetQuota: nextQuota,
    };
    if (!freeWifi && nextQuota <= 20) {
      this.notify(
        nextQuota === 0 ? 'Kuota habis!' : `Kuota menipis (${nextQuota}%)!`,
        'warning'
      );
    }
    this.advanceTime(2, { skipDecay: true });
    this.markDailyGoalComplete('study');

    // In Phase 2+, desk can complete 1 internship freelance payout per day (independent of other workplaces!)
    if (this.state.phase >= 2 && !this.hasWorkedJobToday('desk_magang')) {
      const isPostGrad = this.state.phase >= 3 || Boolean(this.state.graduated);
      const magangPay = 140000 + laptopPayBonus;
      const nextWorked = [...(this.state.workedJobIdsToday || []), 'desk_magang'];
      const wp = this.buildWalletPatch(
        this.state,
        'bank',
        magangPay,
        isPostGrad ? 'Proyek Freelance' : 'Gaji Proyek Magang'
      );
      this.state = {
        ...this.state,
        ...wp,
        workedToday: true,
        workedJobIdsToday: nextWorked,
        hasWorkedOnce: true,
        totalPartTimeShifts: (this.state.totalPartTimeShifts || 0) + 1,
      };
      this.markDailyGoalComplete('work');
      soundFX.coin();
      this.notify(
        isPostGrad
          ? `Proyek freelance di ${laptopCfg.name} selesai! +${formatRupiah(magangPay)} masuk ATM`
          : `Tugas & proyek magang di ${laptopCfg.name} selesai! +${formatRupiah(magangPay)} masuk ATM`,
        'success'
      );
      return {
        ok: true,
        earned: magangPay,
        message: isPostGrad
          ? `Proyek freelance selesai! Dapat ${formatRupiah(magangPay)}.`
          : `Selesai tugas & proyek magang! Dapat ${formatRupiah(magangPay)}.`,
      };
    }

    if (laptopPayBonus > 0) {
      const wp = this.buildWalletPatch(this.state, 'bank', laptopPayBonus, 'Bonus Freelance Laptop');
      this.state = { ...this.state, ...wp };
      soundFX.coin();
      this.notify(
        `Tugas beres ngebut di ${laptopCfg.name}! Bonus freelance +${formatRupiah(laptopPayBonus)} masuk ATM`,
        'success'
      );
      return {
        ok: true,
        earned: laptopPayBonus,
        message: `Tugas selesai + bonus freelance ${formatRupiah(laptopPayBonus)}!`,
      };
    }

    soundFX.coin();
    this.notify(
      `Tugas selesai di ${laptopCfg.name}! Mood +${bonusMood}`,
      'success'
    );
    return { ok: true, message: `Tugas selesai! Mood +${bonusMood}.` };
  }

  public getFreelanceDeskEstimate(hours: number): {
    hours: number;
    pay: number;
    kpiGain: number;
    energyCost: number;
    hungerCost: number;
    quotaCost: number;
  } {
    const h = Math.max(1, Math.min(4, Math.floor(hours)));
    const lvl = this.state.laptopLevel || 1;
    const hourlyRate = lvl >= 3 ? 62000 : lvl === 2 ? 48000 : 35000;
    const majorBonus =
      this.state.majorId === 'it' || this.state.majorId === 'seni_desain' ? 5000 : 0;
    const energyPerHour = lvl >= 3 ? 6 : lvl === 2 ? 7 : 8;
    const kpiPerHour = lvl >= 3 ? 4 : lvl === 2 ? 3 : 2;
    return {
      hours: h,
      pay: (hourlyRate + majorBonus) * h,
      kpiGain: kpiPerHour * h,
      energyCost: energyPerHour * h,
      hungerCost: 4 * h,
      quotaCost: 5 * h,
    };
  }

  public workFreelanceAtDesk(hours: number): { ok: boolean; message: string; earned?: number } {
    if ((this.state.laptopLevel || 0) < 1) {
      return { ok: false, message: 'Kamu belum punya laptop di kamar kos.' };
    }
    const inTimedKos = this.state.location === 'kos_tier1' || this.state.location === 'kos_tier2';
    if (inTimedKos && !hasIncludedElectricity(this.state.kosTier) && this.state.electricityToken === 0) {
      return { ok: false, message: 'Listrik kamar habis! Isi token dulu di Warung Madura atau lewat HP.' };
    }
    if (!hasFreeWifi(this.state.location, this.state.kosTier) && this.state.internetQuota === 0) {
      return { ok: false, message: 'Kuota habis! Beli paket data dulu sebelum ambil proyek freelance.' };
    }
    const est = this.getFreelanceDeskEstimate(hours);
    if (this.state.energy < est.energyCost) {
      return {
        ok: false,
        message: `Energi kurang (butuh minimal ${est.energyCost} untuk ${est.hours} jam freelance).`,
      };
    }
    if (this.state.hunger < est.hungerCost) {
      return { ok: false, message: 'Terlalu lapar untuk kerja freelance. Makan dulu yuk!' };
    }
    const laptopCfg = this.getActiveLaptopUpgrade();
    const freeWifi = hasFreeWifi(this.state.location, this.state.kosTier);
    const nextQuota = freeWifi
      ? this.state.internetQuota
      : Math.max(0, this.state.internetQuota - est.quotaCost);
    const wp = this.buildWalletPatch(
      this.state,
      'bank',
      est.pay,
      `Proyek Freelance (${est.hours} Jam)`
    );
    this.state = {
      ...this.state,
      ...wp,
      energy: this.clampStat(this.state.energy - est.energyCost),
      hunger: this.clampStat(this.state.hunger - est.hungerCost),
      mood: this.clampStat(this.state.mood + Math.max(2, est.hours)),
      internetQuota: nextQuota,
      workedToday: true,
      hasWorkedOnce: true,
      totalPartTimeShifts: (this.state.totalPartTimeShifts || 0) + 1,
    };
    this.advanceTime(est.hours, { skipDecay: true });
    this.markDailyGoalComplete('work');
    this.saveToStorage();
    soundFX.coin();
    this.notify(
      `Proyek freelance (${est.hours} jam) di ${laptopCfg.name} selesai! +${formatRupiah(est.pay)} masuk ATM`,
      'success'
    );
    return {
      ok: true,
      earned: est.pay,
      message: `Proyek freelance selesai! +${formatRupiah(est.pay)}`,
    };
  }

  public upskillAtDesk(hours: number): { ok: boolean; message: string; kpiGain?: number } {
    if ((this.state.laptopLevel || 0) < 1) {
      return { ok: false, message: 'Kamu belum punya laptop di kamar kos.' };
    }
    const inTimedKos = this.state.location === 'kos_tier1' || this.state.location === 'kos_tier2';
    if (inTimedKos && !hasIncludedElectricity(this.state.kosTier) && this.state.electricityToken === 0) {
      return { ok: false, message: 'Listrik kamar habis! Isi token dulu di Warung Madura atau lewat HP.' };
    }
    if (!hasFreeWifi(this.state.location, this.state.kosTier) && this.state.internetQuota === 0) {
      return { ok: false, message: 'Kuota habis! Beli paket data dulu sebelum upskill online.' };
    }
    const est = this.getFreelanceDeskEstimate(hours);
    const energyCost = Math.max(5, est.energyCost - 2);
    if (this.state.energy < energyCost) {
      return {
        ok: false,
        message: `Energi kurang (butuh minimal ${energyCost} untuk upskill ${est.hours} jam).`,
      };
    }
    if (this.state.hunger < est.hungerCost) {
      return { ok: false, message: 'Terlalu lapar untuk upskill. Makan dulu yuk!' };
    }
    const laptopCfg = this.getActiveLaptopUpgrade();
    const freeWifi = hasFreeWifi(this.state.location, this.state.kosTier);
    const nextQuota = freeWifi
      ? this.state.internetQuota
      : Math.max(0, this.state.internetQuota - est.quotaCost);
    const prevKpi = this.state.careerKpiAvg || 0;
    const nextKpi = Math.min(100, Math.round((prevKpi + est.kpiGain) * 10) / 10);
    const actualGain = Math.round((nextKpi - prevKpi) * 10) / 10;
    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy - energyCost),
      hunger: this.clampStat(this.state.hunger - est.hungerCost),
      mood: this.clampStat(this.state.mood + est.hours * 2),
      careerKpiAvg: nextKpi,
      internetQuota: nextQuota,
    };
    this.advanceTime(est.hours, { skipDecay: true });
    this.saveToStorage();
    soundFX.coin();
    this.notify(
      actualGain > 0
        ? `Upskill & portofolio di ${laptopCfg.name} selesai! KPI karier +${actualGain} (sekarang ${nextKpi})`
        : `Portofolio di ${laptopCfg.name} makin matang! Mood +${est.hours * 2}`,
      'success'
    );
    return {
      ok: true,
      kpiGain: actualGain,
      message: `Upskill selesai! KPI karier ${nextKpi}/100`,
    };
  }

  public hasWorkedJobToday(jobId: string): boolean {
    return (this.state.workedJobIdsToday || []).includes(jobId);
  }

  public getJobApplicationsMap(): Record<string, JobApplicationState> {
    const today = this.state.totalDaysPlayed || 1;
    const activeMajor = normalizeMajorId(this.state.majorId);
    const rawMap: Record<string, JobApplicationState> = {
      ...(this.state.jobApplications || {}),
    };
    // Fallback compatibility: ensure legacy single Tata Boga jobApplication is represented only for Tata Boga
    if (this.state.jobApplication && activeMajor === 'tata_boga') {
      const s = this.state.jobApplication.status;
      if (s === 'applied' || s === 'interview_ready' || s === 'hired_pending' || s === 'hired') {
        const legacyListing =
          (this.state.jobApplication.jobId
            ? getJobListingById(this.state.jobApplication.jobId)
            : undefined) ||
          getJobListingForVenue(
            this.state.jobApplication.location === 'kafe' ? 'kafe' : 'kantin'
          );
        const legacyJobId =
          this.state.jobApplication.jobId || legacyListing?.jobId || 'boga_kantin_head_chef';
        if (!rawMap[legacyJobId]) {
          rawMap[legacyJobId] = { ...this.state.jobApplication, jobId: legacyJobId };
        }
      }
    }
    const resolved: Record<string, JobApplicationState> = {};
    for (const [id, app] of Object.entries(rawMap)) {
      if (app.status === 'applied' && today >= app.appliedDay + 1) {
        resolved[id] = { ...app, status: 'interview_ready' };
      } else if (
        app.status === 'hired_pending' &&
        typeof app.hiredDay === 'number' &&
        today >= app.hiredDay + 1
      ) {
        resolved[id] = { ...app, status: 'hired' };
      } else {
        resolved[id] = app;
      }
    }
    return resolved;
  }

  public getJobApplicationByListing(jobId: string): JobApplicationState | null {
    return this.getJobApplicationsMap()[jobId] || null;
  }

  public getJobListingCooldownDaysLeft(jobId: string): number {
    const today = this.state.totalDaysPlayed || 1;
    const until = this.state.jobListingCooldowns?.[jobId] || 0;
    return Math.max(0, until - today);
  }

  public resetJobInterviewCooldowns(): void {
    this.state = {
      ...this.state,
      jobApplicationCooldowns: {},
      jobListingCooldowns: {},
    };
    this.saveToStorage();
    this.emit();
    this.notify('[DEV] Semua cooldown interview NawaJobs direset.', 'info');
  }

  public isJobListingHired(jobId: string): boolean {
    const app = this.getJobApplicationByListing(jobId);
    return app?.status === 'hired';
  }

  public applyForJob(jobId: string): { ok: boolean; message: string } {
    const listing = getJobListingById(jobId);
    if (!listing) {
      return { ok: false, message: 'Lowongan tidak ditemukan di NawaJobs.' };
    }
    const majorId = normalizeMajorId(this.state.majorId);
    if (!listing.allowedMajors.includes(majorId)) {
      return {
        ok: false,
        message: `Lowongan ${listing.title} di ${listing.workplaceName} khusus jurusan terkait.`,
      };
    }
    if (this.state.phase < 3 && !this.state.graduated) {
      return {
        ok: false,
        message: 'Lulus kuliah (Fase 3) dulu sebelum melamar posisi di NawaJobs.',
      };
    }
    // Delegate Tata Boga listings through existing helper so legacy fields stay 100% synced
    if (jobId === 'boga_kantin_head_chef' || jobId === 'boga_kafe_pastry_cook') {
      return this.applyForChefJob(jobId === 'boga_kantin_head_chef' ? 'kantin' : 'kafe');
    }

    const existing = this.getJobApplicationByListing(jobId);
    if (existing?.status === 'hired') {
      return {
        ok: false,
        message: `Kamu sudah aktif bekerja sebagai ${listing.title} di ${listing.workplaceName}!`,
      };
    }
    if (
      existing &&
      (existing.status === 'applied' ||
        existing.status === 'interview_ready' ||
        existing.status === 'hired_pending')
    ) {
      return {
        ok: false,
        message: 'Lamaran untuk posisi ini sedang diproses di NawaJobs.',
      };
    }
    const cdLeft = this.getJobListingCooldownDaysLeft(jobId);
    if (cdLeft > 0) {
      return {
        ok: false,
        message: `Lowongan ini masih cooldown ${cdLeft} hari lagi setelah interview terakhir.`,
      };
    }

    const today = this.state.totalDaysPlayed || 1;
    const interviewerName =
      listing.interviewerNpcId === 'hendra'
        ? 'Pak Hendra'
        : listing.interviewerNpcId === 'jessyln'
          ? 'Jessyln'
          : 'Bang Tegar';
    const nextApp: JobApplicationState = {
      jobId,
      targetJobId: listing.workJobId,
      location: listing.venue || 'kantor',
      appliedDay: today,
      status: 'applied',
    };
    const nextApps: Record<string, JobApplicationState> = {
      ...(this.state.jobApplications || {}),
      [jobId]: nextApp,
    };
    this.state = {
      ...this.state,
      jobApplications: nextApps,
    };
    this.saveToStorage();
    this.emit();
    const msg = `CV terkirim ke ${interviewerName}! Cek undangan interview besok di NawaJobs & Wasap.`;
    this.notify(msg, 'success');
    return { ok: true, message: msg };
  }

  public canStartJobInterview(jobId: string): {
    ok: boolean;
    reason?: string;
    alreadyPassed?: boolean;
    cooldownDaysLeft?: number;
  } {
    const listing = getJobListingById(jobId);
    if (!listing) {
      return { ok: false, reason: 'Lowongan tidak ditemukan.' };
    }
    if (jobId === 'boga_kantin_head_chef' || jobId === 'boga_kafe_pastry_cook') {
      return this.canStartChefInterview(jobId === 'boga_kantin_head_chef' ? 'kantin' : 'kafe');
    }
    if (!listing.allowedMajors.includes(normalizeMajorId(this.state.majorId))) {
      return { ok: false, reason: 'Lowongan ini bukan untuk jurusanmu saat ini.' };
    }
    if (this.state.phase < 3 && !this.state.graduated) {
      return {
        ok: false,
        reason: 'Selesaikan kuliah hingga lulus (Fase 3) dulu sebelum interview di NawaJobs.',
      };
    }
    const app = this.getJobApplicationByListing(jobId);
    if (!app) {
      return {
        ok: false,
        reason: `Kirim CV untuk ${listing.title} dulu lewat aplikasi NawaJobs di HP.`,
      };
    }
    if (app.status === 'applied') {
      return {
        ok: false,
        reason: `CV sudah terkirim untuk ${listing.title}! Jadwal interview dibuka BESOK.`,
      };
    }
    if (app.status === 'hired_pending') {
      return {
        ok: false,
        alreadyPassed: true,
        reason: `Lolos! Hari pertama kerja sebagai ${listing.title} dimulai besok.`,
      };
    }
    if (app.status === 'hired') {
      return {
        ok: false,
        alreadyPassed: true,
        reason: `Kamu sudah diterima & aktif sebagai ${listing.title}!`,
      };
    }
    if (app.status === 'rejected') {
      const cdLeft = this.getJobListingCooldownDaysLeft(jobId);
      return {
        ok: false,
        cooldownDaysLeft: cdLeft,
        reason:
          cdLeft > 0
            ? `Belum lolos interview (cooldown ${cdLeft} hari lagi).`
            : 'Kirim lamaran ulang lewat aplikasi NawaJobs di HP.',
      };
    }
    return { ok: true };
  }

  public completeJobInterview(
    jobId: string,
    result: {
      passed: boolean;
      totalScore: number;
      interviewScore?: number;
      ipkScore?: number;
      context?: 'kafe' | 'kantin' | 'phone';
    }
  ): void {
    const listing = getJobListingById(jobId);
    if (jobId === 'boga_kantin_head_chef' || jobId === 'boga_kafe_pastry_cook') {
      this.completeChefInterview({
        passed: result.passed,
        totalScore: result.totalScore,
        interviewScore: result.interviewScore,
        ipkScore: result.ipkScore,
        context: result.context || (jobId === 'boga_kantin_head_chef' ? 'kantin' : 'kafe'),
      });
      return;
    }
    if (!listing) return;

    const today = this.state.totalDaysPlayed || 1;
    const prevApp = this.getJobApplicationByListing(jobId);
    const interviewerId = listing.interviewerNpcId;
    const nextMet = Array.from(new Set([...(this.state.metNpcs || []), interviewerId]));
    const nextAff = { ...this.state.affinity };
    nextAff[interviewerId] = Math.min(100, (nextAff[interviewerId] || 0) + (result.passed ? 8 : 2));
    const nextInterviews = { ...(this.state.interviewsPassed || {}) };
    const nextListingCooldowns = { ...(this.state.jobListingCooldowns || {}) };
    const cooldownDays = listing.cooldownDays ?? 2;

    let nextApp: JobApplicationState;
    if (result.passed) {
      nextInterviews[jobId] = true;
      delete nextListingCooldowns[jobId];
      nextApp = {
        jobId,
        targetJobId: listing.workJobId,
        location: listing.venue || 'kantor',
        appliedDay: prevApp?.appliedDay || today,
        hiredDay: today,
        status: 'hired_pending',
        lastScore: result.totalScore,
        lastInterviewScore: result.interviewScore,
        lastIpkScore: result.ipkScore,
      };
    } else {
      const cdUntil = today + cooldownDays;
      nextListingCooldowns[jobId] = cdUntil;
      nextApp = {
        jobId,
        targetJobId: listing.workJobId,
        location: listing.venue || 'kantor',
        appliedDay: prevApp?.appliedDay || today,
        cooldownUntilDay: cdUntil,
        status: 'rejected',
        lastScore: result.totalScore,
        lastInterviewScore: result.interviewScore,
        lastIpkScore: result.ipkScore,
      };
    }

    const nextApps: Record<string, JobApplicationState> = {
      ...(this.state.jobApplications || {}),
      [jobId]: nextApp,
    };

    const isKantorPass = result.passed && jobId === 'kantor_junior_specialist';
    this.state = {
      ...this.state,
      metNpcs: nextMet,
      affinity: nextAff,
      mood: this.clampStat(this.state.mood + (result.passed ? 6 : -4)),
      interviewsPassed: nextInterviews,
      jobApplications: nextApps,
      jobListingCooldowns: nextListingCooldowns,
      ...(isKantorPass
        ? {
            currentJobId: 'karir_profesional',
            careerLevel: Math.max(1, this.state.careerLevel || 1),
          }
        : {}),
    };
    this.saveToStorage();
    this.emit();

    if (result.passed) {
      this.notify(
        `Lolos Interview ${listing.title} (${result.totalScore}/100)! Hari pertama kerja di ${listing.workplaceName} dimulai BESOK.`,
        'success'
      );
    } else {
      this.notify(
        `Belum lolos interview ${listing.title} (${result.totalScore}/100). Cooldown ${cooldownDays} hari untuk posisi ini.`,
        'warning'
      );
    }
  }

  public devSimulateSeniHire(jobId: 'seni_desainer_grafis' | 'seni_ilustrator_stylist'): void {
    const listing = getJobListingById(jobId);
    if (!listing) return;
    const today = this.state.totalDaysPlayed || 1;
    // Clear previous major's applications so no stray Wasap invite fires on day change
    const nextApps: Record<string, JobApplicationState> = {
      [jobId]: {
        jobId,
        targetJobId: listing.workJobId,
        location: listing.venue || 'kantor',
        appliedDay: Math.max(1, today - 2),
        hiredDay: Math.max(1, today - 1),
        status: 'hired',
        lastScore: 88,
        firstDayReminderSent: true,
      },
    };
    const nextInterviews = { [jobId]: true };
    this.state = {
      ...this.state,
      majorId: 'seni_desain',
      phase: 3,
      graduated: true,
      currentJobId: listing.workJobId,
      workedJobIdsToday: (this.state.workedJobIdsToday || []).filter(
        (id) => id !== listing.workJobId
      ),
      jobApplication: null,
      jobApplicationCooldowns: {},
      jobApplications: nextApps,
      interviewsPassed: nextInterviews,
      jobListingCooldowns: {},
      hour: jobId === 'seni_desainer_grafis' ? 9 : 13,
      minute: 0,
      dayOfWeek: 1,
      location: listing.locationId,
    };
    this.saveToStorage();
    this.emit('location');
    this.notify(`[DEV] Diterima & aktif sebagai ${listing.title} di ${listing.workplaceName}!`, 'success');
  }

  public devSetSeniRank(shifts: number): void {
    const safeShifts = Math.max(0, Math.floor(shifts));
    const rank = getSeniCareerRank(safeShifts);
    this.state = {
      ...this.state,
      majorId: 'seni_desain',
      seniTotalShifts: safeShifts,
      seniCareerLevel: rank.level,
      ...(this.state.majorId !== 'seni_desain'
        ? {
            jobApplication: null,
            jobApplicationCooldowns: {},
            jobApplications: {},
            jobListingCooldowns: {},
          }
        : {}),
    };
    this.saveToStorage();
    this.emit();
    this.notify(
      `[DEV] Pangkat Seni Rupa diset ke Lv.${rank.level} · ${rank.title} (${safeShifts} shift).`,
      'info'
    );
  }

  public devSimulateKantorHire(level: number = 1): void {
    const today = this.state.totalDaysPlayed || 1;
    const clampedLevel = Math.max(1, Math.min(CAREER_RANKS.length, Math.floor(level || 1)));
    // Clear previous major's applications so no stray Wasap invite fires on day change
    const nextApps: Record<string, JobApplicationState> = {
      kantor_junior_specialist: {
        jobId: 'kantor_junior_specialist',
        targetJobId: 'karir_profesional',
        location: 'kantor',
        appliedDay: Math.max(1, today - 2),
        hiredDay: Math.max(1, today - 1),
        status: 'hired',
        lastScore: 88,
        firstDayReminderSent: true,
      },
    };
    const targetMajor =
      this.state.majorId === 'tata_boga' || this.state.majorId === 'seni_desain'
        ? 'it'
        : this.state.majorId;
    this.state = {
      ...this.state,
      majorId: targetMajor,
      phase: 3,
      graduated: true,
      careerLevel: clampedLevel,
      currentJobId: 'karir_profesional',
      workedJobIdsToday: (this.state.workedJobIdsToday || []).filter(
        (id) => id !== 'karir_profesional'
      ),
      jobApplication: null,
      jobApplicationCooldowns: {},
      jobApplications: nextApps,
      jobListingCooldowns: {},
      interviewsPassed: {
        kantor_junior_specialist: true,
      },
      hour: 9,
      minute: 0,
      dayOfWeek: 1,
      location: 'kantor_workspace',
    };
    this.saveToStorage();
    this.emit('location');
    const rank = getCareerRank(clampedLevel);
    this.notify(
      `[DEV] Diterima di Nawa Corp! Lv.${rank.level} · ${rank.title} (${formatRupiah(rank.dailyBasePay)}/hari).`,
      'success'
    );
  }

  public devSetBogaRank(shifts: number): void {
    const safeShifts = Math.max(0, Math.floor(shifts));
    const rank = getBogaCareerRank(safeShifts);
    this.state = {
      ...this.state,
      majorId: 'tata_boga',
      bogaTotalShifts: safeShifts,
      bogaCareerLevel: rank.level,
    };
    this.saveToStorage();
    this.emit();
    this.notify(
      `[DEV] Pangkat Tata Boga diset ke Lv.${rank.level} · ${rank.title} (${safeShifts} shift · ${formatRupiah(rank.dailyBasePay)}/shift).`,
      'info'
    );
  }

  public devSetKantorRank(level: number): void {
    const clampedLevel = Math.max(1, Math.min(CAREER_RANKS.length, Math.floor(level || 1)));
    const rank = getCareerRank(clampedLevel);
    this.state = {
      ...this.state,
      careerLevel: clampedLevel,
    };
    this.saveToStorage();
    this.emit();
    this.notify(
      `[DEV] Pangkat Kantor diset ke Lv.${rank.level} · ${rank.title} (${formatRupiah(rank.dailyBasePay)}/hari).`,
      'info'
    );
  }

  public getJobApplication(): JobApplicationState | null {
    const app = this.state.jobApplication;
    if (app) {
      const today = this.state.totalDaysPlayed || 1;
      if (app.status === 'applied' && today >= app.appliedDay + 1) {
        return { ...app, status: 'interview_ready' };
      }
      if (
        app.status === 'hired_pending' &&
        typeof app.hiredDay === 'number' &&
        today >= app.hiredDay + 1
      ) {
        return { ...app, status: 'hired' };
      }
      return app;
    }
    // Fall back to first active record in generic map if present
    const all = Object.values(this.getJobApplicationsMap());
    return all.length > 0 ? all[0] : null;
  }

  public getLocationCooldownDaysLeft(location: JobApplicationLocation): number {
    const today = this.state.totalDaysPlayed || 1;
    const listing = getJobListingForVenue(location);
    const genericUntil = listing ? this.state.jobListingCooldowns?.[listing.jobId] || 0 : 0;
    const legacyUntil = this.state.jobApplicationCooldowns?.[location] || 0;
    return Math.max(0, Math.max(genericUntil, legacyUntil) - today);
  }

  public applyForChefJob(location: JobApplicationLocation): { ok: boolean; message: string } {
    if (normalizeMajorId(this.state.majorId) !== 'tata_boga') {
      return {
        ok: false,
        message: 'Lowongan Head Chef / Pastry & Line Cook di NawaJobs khusus untuk lulusan S1 Tata Boga.',
      };
    }
    if (this.state.phase < 3 && !this.state.graduated) {
      return {
        ok: false,
        message: 'Lulus kuliah (Fase 3) dulu sebelum melamar posisi di NawaJobs.',
      };
    }
    const currentApp = this.getJobApplication();
    if (currentApp && currentApp.status === 'hired' && currentApp.location === location) {
      return {
        ok: false,
        message: `Kamu sudah aktif bekerja di ${
          location === 'kantin' ? 'Kantin Nawa Corp' : 'Kafe Kopi Senja'
        }!`,
      };
    }
    if (
      currentApp &&
      (currentApp.status === 'applied' ||
        currentApp.status === 'interview_ready' ||
        currentApp.status === 'hired_pending') &&
      currentApp.location === location
    ) {
      return {
        ok: false,
        message: 'Lamaran untuk lokasi ini sedang diproses di NawaJobs.',
      };
    }
    const cdLeft = this.getLocationCooldownDaysLeft(location);
    if (cdLeft > 0) {
      return {
        ok: false,
        message: `Lokasi ini masih cooldown ${cdLeft} hari lagi setelah penolakan terakhir. Kamu bisa melamar ke lokasi satunya!`,
      };
    }

    const today = this.state.totalDaysPlayed || 1;
    const listing = getJobListingForVenue(location);
    const jobId = listing?.jobId || (location === 'kantin' ? 'boga_kantin_head_chef' : 'boga_kafe_pastry_cook');
    const nextApp: JobApplicationState = {
      jobId,
      targetJobId: 'boga_head_chef',
      location,
      appliedDay: today,
      status: 'applied',
    };
    const nextApps: Record<string, JobApplicationState> = {
      ...(this.state.jobApplications || {}),
      [jobId]: nextApp,
    };
    this.state = {
      ...this.state,
      jobApplication: nextApp,
      jobApplications: nextApps,
    };
    this.saveToStorage();
    this.emit();
    const msg = 'CV terkirim ke Bang Tegar! Cek jadwal interview besok di NawaJobs.';
    this.notify(msg, 'success');
    return { ok: true, message: msg };
  }

  public isChefInterviewPassed(venue?: JobApplicationLocation): boolean {
    const app = this.getJobApplication();
    if (app) {
      if (app.status === 'hired') {
        return venue ? app.location === venue : true;
      }
      if (app.status === 'hired_pending') {
        return false; // Belum hari pertama kerja (mulai besok)
      }
      return false;
    }
    // Backward compatibility untuk save lama yang sudah pernah shift Head Chef
    return Boolean(
      this.state.interviewsPassed?.chef ||
        this.state.hasDoneHeadChefShift ||
        this.state.currentJobId === 'boga_head_chef'
    );
  }

  public canStartChefInterview(venue?: JobApplicationLocation): {
    ok: boolean;
    reason?: string;
    alreadyPassed?: boolean;
    cooldownDaysLeft?: number;
    location?: JobApplicationLocation;
  } {
    if (normalizeMajorId(this.state.majorId) !== 'tata_boga') {
      return {
        ok: false,
        reason: 'Interview Head Chef khusus untuk lulusan S1 Tata Boga.',
      };
    }
    if (this.state.phase < 3 && !this.state.graduated) {
      return {
        ok: false,
        reason: 'Selesaikan kuliah hingga lulus (Fase 3) dulu sebelum melamar posisi Head Chef.',
      };
    }
    const app = this.getJobApplication();
    if (!app) {
      if (this.isChefInterviewPassed()) {
        return {
          ok: false,
          alreadyPassed: true,
          reason: 'Kamu sudah aktif sebagai Head Chef bersama Bang Tegar!',
        };
      }
      return {
        ok: false,
        reason:
          'Kirim CV dulu melalui aplikasi NawaJobs di HP untuk memilih lokasi (Kantin Nawa Corp atau Kafe Kopi Senja).',
      };
    }
    const appVenueName =
      app.location === 'kantin' ? 'Kantin Nawa Corp' : 'Kafe Kopi Senja';
    if (app.status === 'applied') {
      return {
        ok: false,
        reason: `CV sudah terkirim untuk ${appVenueName}! Jadwal interview Bang Tegar dibuka BESOK (cek NawaJobs).`,
      };
    }
    if (app.status === 'hired_pending') {
      return {
        ok: false,
        alreadyPassed: true,
        reason: `Lolos! Hari pertama kerja di ${appVenueName} dimulai besok.`,
      };
    }
    if (app.status === 'hired') {
      return {
        ok: false,
        alreadyPassed: true,
        reason: `Kamu sudah diterima & aktif sebagai Head Chef di ${appVenueName}!`,
      };
    }
    if (app.status === 'rejected') {
      const cdLeft = this.getLocationCooldownDaysLeft(app.location);
      return {
        ok: false,
        cooldownDaysLeft: cdLeft,
        reason:
          cdLeft > 0
            ? `Lamaran di ${appVenueName} belum lolos (cooldown ${cdLeft} hari). Kamu bisa melamar lokasi satunya di NawaJobs!`
            : 'Kirim lamaran ulang lewat aplikasi NawaJobs di HP.',
      };
    }
    if (venue && venue !== app.location) {
      return {
        ok: false,
        reason: `Undangan interview hari ini adalah untuk ${appVenueName}.`,
      };
    }
    return { ok: true, location: app.location };
  }

  public completeChefInterview(result: {
    passed: boolean;
    totalScore: number;
    interviewScore?: number;
    ipkScore?: number;
    context: 'kafe' | 'kantin' | 'phone';
  }): void {
    const today = this.state.totalDaysPlayed || 1;
    const prevApp = this.getJobApplication();
    const loc: JobApplicationLocation =
      prevApp?.location || (result.context === 'kafe' ? 'kafe' : 'kantin');
    const venueName = loc === 'kantin' ? 'Kantin Nawa Corp' : 'Kafe Kopi Senja';
    const nextMet = Array.from(new Set([...(this.state.metNpcs || []), 'tegar']));
    const nextAff = { ...this.state.affinity };
    nextAff.tegar = Math.min(100, (nextAff.tegar || 0) + (result.passed ? 8 : 2));
    const nextInterviews = { ...(this.state.interviewsPassed || {}) };
    const nextCooldowns = { ...(this.state.jobApplicationCooldowns || {}) };
    const nextListingCooldowns = { ...(this.state.jobListingCooldowns || {}) };
    const listing = getJobListingForVenue(loc);
    const jobId = listing?.jobId || (loc === 'kantin' ? 'boga_kantin_head_chef' : 'boga_kafe_pastry_cook');
    const cooldownDays = listing?.cooldownDays ?? 2;

    let nextApp: JobApplicationState;
    if (result.passed) {
      nextInterviews.chef = true;
      delete nextCooldowns[loc];
      delete nextListingCooldowns[jobId];
      nextApp = {
        jobId,
        targetJobId: 'boga_head_chef',
        location: loc,
        appliedDay: prevApp?.appliedDay || today,
        hiredDay: today,
        status: 'hired_pending',
        lastScore: result.totalScore,
        lastInterviewScore: result.interviewScore,
        lastIpkScore: result.ipkScore,
      };
    } else {
      const cdUntil = today + cooldownDays;
      nextCooldowns[loc] = cdUntil;
      nextListingCooldowns[jobId] = cdUntil;
      nextApp = {
        jobId,
        targetJobId: 'boga_head_chef',
        location: loc,
        appliedDay: prevApp?.appliedDay || today,
        cooldownUntilDay: cdUntil,
        status: 'rejected',
        lastScore: result.totalScore,
        lastInterviewScore: result.interviewScore,
        lastIpkScore: result.ipkScore,
      };
    }

    const nextApps: Record<string, JobApplicationState> = {
      ...(this.state.jobApplications || {}),
      [jobId]: nextApp,
    };

    this.state = {
      ...this.state,
      metNpcs: nextMet,
      affinity: nextAff,
      mood: this.clampStat(this.state.mood + (result.passed ? 6 : -4)),
      interviewsPassed: nextInterviews,
      jobApplication: nextApp,
      jobApplicationCooldowns: nextCooldowns,
      jobApplications: nextApps,
      jobListingCooldowns: nextListingCooldowns,
    };
    this.saveToStorage();
    this.emit();

    if (result.passed) {
      this.notify(
        `Lolos Interview (${result.totalScore}/100)! Hari pertama kerja di ${venueName} dimulai BESOK.`,
        'success'
      );
    } else {
      this.notify(
        `Belum lolos interview (${result.totalScore}/100). Cooldown 2 hari untuk ${venueName}, atau lamar lokasi satunya di NawaJobs.`,
        'warning'
      );
    }
  }

  public canPerformJob(
    jobId: string,
    opts?: { venue?: 'kantin' | 'kafe' | 'remote' }
  ): { ok: boolean; message: string; job?: JobConfig; needsInterview?: boolean } {
    const job = PROGRESSION.jobs.find((j) => j.id === jobId);
    if (!job) return { ok: false, message: 'Pekerjaan tidak ditemukan.' };
    if (job.majorId && job.majorId !== normalizeMajorId(this.state.majorId)) {
      return {
        ok: false,
        message: 'Pekerjaan ini khusus untuk jurusan terkait.',
      };
    }
    if (this.hasWorkedJobToday(jobId)) {
      return {
        ok: false,
        message:
          'Kamu sudah bekerja di tempat ini hari ini (maks. 1x/hari per tempat). Coba tempat kerja lain atau lanjut besok!',
      };
    }
    if (this.state.phase < job.minPhase) {
      return {
        ok: false,
        message:
          job.minPhase === 2
            ? 'Pekerjaan ini terbuka mulai Fase 2 (Semester 4).'
            : `Pekerjaan ini terbuka mulai Fase ${job.minPhase} (Pasca-Lulus).`,
      };
    }
    if (job.id === 'boga_head_chef') {
      const app = this.getJobApplication();
      const isLegacyHired = !app && this.isChefInterviewPassed();
      if (!isLegacyHired) {
        if (!app || app.status === 'rejected') {
          return {
            ok: false,
            message:
              'Lamar posisi Head Chef (Kantin Nawa Corp) atau Pastry & Line Cook (Kafe Kopi Senja) dulu lewat aplikasi NawaJobs di HP!',
          };
        }
        const appVenueName =
          app.location === 'kantin' ? 'Kantin Nawa Corp' : 'Kafe Kopi Senja';
        if (app.status === 'applied') {
          return {
            ok: false,
            message: `CV untuk ${appVenueName} sudah dikirim! Tunggu jadwal interview besok di NawaJobs.`,
          };
        }
        if (app.status === 'interview_ready') {
          if (!opts?.venue || opts.venue === 'remote' || opts.venue === app.location) {
            return {
              ok: false,
              needsInterview: true,
              message: `Undangan interview Bang Tegar untuk ${appVenueName} siap hari ini!`,
            };
          }
          return {
            ok: false,
            message: `Undangan interview hari ini ada di ${appVenueName}, bukan di lokasi ini.`,
          };
        }
        if (app.status === 'hired_pending') {
          return {
            ok: false,
            message: `Lolos! Hari pertama kerja di ${appVenueName} dimulai besok.`,
          };
        }
        if (app.status === 'hired') {
          if (opts?.venue && opts.venue !== 'remote' && opts.venue !== app.location) {
            return {
              ok: false,
              message: `Kontrak Head Chef aktifmu di ${appVenueName}. Ingin pindah? Kirim CV baru di NawaJobs.`,
            };
          }
        }
      }
    }
    if (job.id === 'boga_head_chef' && opts?.venue === 'kantin' && this.state.dayOfWeek > 5) {
      return {
        ok: false,
        message:
          'Kantin Nawa Corp buka Senin–Jumat! Di akhir pekan kamu bisa istirahat atau ganti penempatan lewat NawaJobs.',
      };
    }
    if (job.id === 'boga_head_chef' && opts?.venue === 'kantin') {
      if (this.state.hour < 8 || this.state.hour >= 14) {
        return {
          ok: false,
          message: 'Shift Head Chef di Kantin Nawa Corp hanya dibuka jam 08:00–14:00 (Senin–Jumat).',
        };
      }
    }
    if (job.id === 'boga_head_chef' && opts?.venue === 'kafe') {
      if (this.state.hour < 12 || this.state.hour >= 20) {
        return {
          ok: false,
          message: 'Shift Pastry & Line Cook di Kafe Kopi Senja hanya dibuka jam 12:00–20:00.',
        };
      }
    }
    if (job.id === 'seni_desainer_grafis' || job.id === 'seni_ilustrator_stylist') {
      const listing = getJobListingById(job.id);
      const app = this.getJobApplicationByListing(job.id);
      if (!app || app.status === 'rejected') {
        return {
          ok: false,
          message: `Lamar posisi ${listing?.title || job.name} dulu lewat aplikasi NawaJobs di HP!`,
        };
      }
      if (app.status === 'applied') {
        return {
          ok: false,
          message: `CV untuk ${listing?.title || job.name} sudah terkirim! Tunggu jadwal interview besok di NawaJobs.`,
        };
      }
      if (app.status === 'interview_ready') {
        return {
          ok: false,
          needsInterview: true,
          message: `Undangan interview ${listing?.title || job.name} siap hari ini!`,
        };
      }
      if (app.status === 'hired_pending') {
        return {
          ok: false,
          message: `Lolos! Hari pertama kerja sebagai ${listing?.title || job.name} dimulai besok.`,
        };
      }
      if (job.id === 'seni_desainer_grafis') {
        if (this.state.dayOfWeek > 5) {
          return {
            ok: false,
            message: 'Divisi Desain Nawa Corp buka Senin–Jumat! Istirahat dulu di akhir pekan ya.',
          };
        }
        const session = getCurrentOfficeSession(this.state.hour);
        if (session === 'closed') {
          return {
            ok: false,
            message: 'Jam kantor Nawa Corp: Sesi Pagi 08:00–12:00 & Sesi Siang 13:00–17:00 (Sen–Jum).',
          };
        }
        if (this.state.officeMorningShiftDone && this.state.officeAfternoonShiftDone) {
          return {
            ok: false,
            message: 'Kamu sudah menyelesaikan Sesi Pagi & Sesi Siang hari ini!',
          };
        }
        if (session === 'break' || (session === 'morning' && this.state.officeMorningShiftDone)) {
          return {
            ok: false,
            message: 'Jam Istirahat (12:00–13:00)! Makan atau ngobrol dulu — Sesi Siang dibuka pukul 13:00.',
          };
        }
        if (session === 'afternoon' && this.state.officeAfternoonShiftDone) {
          return {
            ok: false,
            message: 'Sesi Siang sudah selesai hari ini!',
          };
        }
      } else if (job.id === 'seni_ilustrator_stylist') {
        if (this.state.hour < 11 || this.state.hour >= 19) {
          return {
            ok: false,
            message: 'Shift Ilustrator & Visual Stylist di Kafe Kopi Senja dibuka pukul 11:00–19:00.',
          };
        }
      }
    }
    if (job.id === 'karir_profesional') {
      const hasLegacyOfficeHistory =
        (this.state.careerTotalShifts || 0) > 0 ||
        (this.state.careerLevel || 1) > 1 ||
        (this.state.weeklyWorkDays || 0) > 0;
      const kantorApp = this.getJobApplicationByListing('kantor_junior_specialist');
      if (!hasLegacyOfficeHistory && kantorApp?.status !== 'hired') {
        if (!kantorApp || kantorApp.status === 'rejected') {
          return {
            ok: false,
            message:
              'Lamar posisi Junior Specialist — Nawa Corp dulu lewat aplikasi NawaJobs di HP!',
          };
        }
        if (kantorApp.status === 'applied') {
          return {
            ok: false,
            message:
              'CV untuk Junior Specialist (Nawa Corp) sudah terkirim! Tunggu jadwal interview Pak Hendra besok.',
          };
        }
        if (kantorApp.status === 'interview_ready') {
          return {
            ok: false,
            needsInterview: true,
            message: 'Undangan interview Pak Hendra untuk Nawa Corp siap hari ini!',
          };
        }
        if (kantorApp.status === 'hired_pending') {
          return {
            ok: false,
            message: 'Lolos interview! Hari pertama kerja di Nawa Corp dimulai besok.',
          };
        }
      }
      if (this.state.dayOfWeek > 5) {
        return {
          ok: false,
          message:
            'Hari ini akhir pekan (Sabtu–Minggu), kantor libur! Kamu tetap bisa jalankan proyek Arfi/Gustavo atau part-time lain.',
        };
      }
      const session = getCurrentOfficeSession(this.state.hour);
      if (session === 'closed') {
        return {
          ok: false,
          message: 'Jam kerja kantor: Sesi Pagi 08:00–12:00 & Sesi Siang 13:00–17:00 (Sen–Jum).',
        };
      }
      if (this.state.officeMorningShiftDone && this.state.officeAfternoonShiftDone) {
        return {
          ok: false,
          message: 'Kamu sudah menyelesaikan Sesi Pagi & Sesi Siang hari ini!',
        };
      }
      if (session === 'break' || (session === 'morning' && this.state.officeMorningShiftDone)) {
        return {
          ok: false,
          message: 'Jam Istirahat (12:00–13:00)! Makan siang dulu — Sesi Siang dibuka pukul 13:00.',
        };
      }
      if (session === 'afternoon' && this.state.officeAfternoonShiftDone) {
        return {
          ok: false,
          message: 'Sesi Siang sudah selesai hari ini!',
        };
      }
    }
    if (job.requiredNpcId && job.requiredAffinity) {
      const aff = this.state.affinity[job.requiredNpcId] || 0;
      if (aff < job.requiredAffinity) {
        const npcName = getNpcById(job.requiredNpcId)?.name || 'NPC';
        return { ok: false, message: `Butuh afinitas Akrab (${job.requiredAffinity}+) dengan ${npcName}.` };
      }
    }
    const inTimedKosRoom =
      this.state.location === 'kos_tier1' || this.state.location === 'kos_tier2';
    const isLaptopRoomJob =
      job.id === 'magang_digital' ||
      job.location === 'kos_tier1' ||
      job.location === 'kos_tier2' ||
      job.location === 'kos_tier3';
    if (
      inTimedKosRoom &&
      !hasIncludedElectricity(this.state.kosTier) &&
      this.state.electricityToken === 0
    ) {
      return {
        ok: false,
        message: 'Listrik kamar habis! Isi token dulu di Warung Madura atau lewat HP.',
      };
    }
    if (
      isLaptopRoomJob &&
      !hasFreeWifi(this.state.location, this.state.kosTier) &&
      this.state.internetQuota === 0
    ) {
      return {
        ok: false,
        message: 'Kuota habis! Beli paket data dulu atau numpang WiFi di Kafe Kopi Senja.',
      };
    }
    const taniaEnergySave =
      job.id === 'karir_profesional' && (this.state.affinity.tania || 0) >= 70 ? 5 : 0;
    const effectiveEnergyCost = Math.max(10, job.energyCost - taniaEnergySave);
    if (this.state.energy < effectiveEnergyCost) {
      return { ok: false, message: `Energi kurang (butuh minimal ${effectiveEnergyCost}).` };
    }
    if (this.state.hunger < job.hungerCost) {
      return { ok: false, message: `Terlalu lapar untuk kerja! Makan dulu di Warteg/Warkop.` };
    }
    return { ok: true, message: '', job };
  }

  public pickOfficeSessionEngine(
    session: 'morning' | 'afternoon',
    jobId?: string | null
  ): OfficeSessionEngineId {
    const seed =
      (this.state.totalDaysPlayed || 1) * 13 +
      (this.state.dayOfWeek || 1) * 7 +
      (session === 'afternoon' ? 19 : 3);
    const includeDesignBonus = jobId === 'seni_desainer_grafis';
    if (session === 'afternoon') {
      return pickOfficeSessionEngineFromPool(
        seed,
        this.state.officeMorningMinigameId,
        includeDesignBonus
      );
    }
    return pickOfficeSessionEngineFromPool(seed, null, includeDesignBonus);
  }

  public devSetOfficeHour(hour: number, resetSessions = false): void {
    const clampedHour = Math.max(0, Math.min(23, Math.floor(hour)));
    this.state = {
      ...this.state,
      hour: clampedHour,
      minute: clampedHour === 8 ? 30 : clampedHour === 12 ? 15 : clampedHour === 13 ? 30 : 0,
      dayOfWeek: Math.min(5, Math.max(1, this.state.dayOfWeek || 1)),
      ...(resetSessions
        ? {
            officeMorningShiftDone: false,
            officeAfternoonShiftDone: false,
            officeMorningMinigameId: null,
            officeAfternoonMinigameId: null,
            officeMorningScore: null,
            officeShiftJobId: null,
            workedJobIdsToday: (this.state.workedJobIdsToday || []).filter(
              (id) => id !== 'karir_profesional' && id !== 'seni_desainer_grafis'
            ),
          }
        : {}),
    };
    this.saveToStorage();
    this.emit('time');
    this.notify(
      `[DEV] Jam diset ke ${String(clampedHour).padStart(2, '0')}:${String(this.state.minute).padStart(2, '0')}.`,
      'info'
    );
  }

  public performJob(
    jobId: string,
    perf?: MiniGamePerformance,
    opts?: { venue?: 'kantin' | 'kafe' | 'remote' }
  ): { ok: boolean; message: string; earned?: number; bonusPay?: number } {
    const check = this.canPerformJob(jobId, opts);
    if (!check.ok || !check.job) return { ok: false, message: check.message };
    const job = check.job;

    const effectivePayInfo = this.getEffectiveJobPay(job);
    const effectiveBasePay = effectivePayInfo.pay;
    const isFridayCareerJob = job.id === 'karir_profesional';
    const isTwoSessionOfficeJob =
      job.id === 'karir_profesional' || job.id === 'seni_desainer_grafis';
    const officeSessionNow = isTwoSessionOfficeJob
      ? getCurrentOfficeSession(this.state.hour)
      : 'closed';
    const sessionScore =
      typeof perf?.rawScore === 'number'
        ? perf.rawScore
        : perf?.grade === 'A'
          ? 92
          : perf?.grade === 'B'
            ? 78
            : 60;

    // 2-Session Office Flow: Sesi Pagi (08:00-12:00) -> Jam Istirahat (12:00)
    if (
      isTwoSessionOfficeJob &&
      officeSessionNow === 'morning' &&
      !this.state.officeMorningShiftDone
    ) {
      const taniaSave =
        job.id === 'karir_profesional' && (this.state.affinity.tania || 0) >= 70 ? 3 : 0;
      const halfEnergy = Math.max(8, Math.round(job.energyCost * 0.5) - taniaSave);
      const halfHunger = Math.max(6, Math.round(job.hungerCost * 0.5));
      this.state = {
        ...this.state,
        hour: 12,
        minute: 0,
        energy: this.clampStat(this.state.energy - halfEnergy),
        hunger: this.clampStat(this.state.hunger - halfHunger),
        mood: this.clampStat(this.state.mood + (perf?.grade === 'A' ? 4 : 2)),
        officeMorningShiftDone: true,
        officeMorningScore: sessionScore,
        officeMorningMinigameId: perf?.officeEngine || this.pickOfficeSessionEngine('morning'),
        officeShiftJobId: job.id,
        hasWorkedOnce: true,
        workedToday: true,
      };
      this.resetRealtimeAccumulators();
      soundFX.coin();
      this.saveToStorage();
      this.emit('time');
      const msg = `Sesi Pagi selesai (KPI ${sessionScore})! Istirahat 12:00–13:00 — lanjut Sesi Siang pukul 13:00 untuk gaji penuh.`;
      this.notify(msg, 'success');
      return { ok: true, message: msg };
    }

    const combinedAfternoonScore =
      isTwoSessionOfficeJob && typeof this.state.officeMorningScore === 'number'
        ? Math.round((this.state.officeMorningScore + sessionScore) / 2)
        : sessionScore;
    const nextWorkedIds = Array.from(new Set([...(this.state.workedJobIdsToday || []), job.id]));

    // Full-time Career (Phase 3): Senin-Jumat 08:00-17:00, lateness cuts daily pay, pays out every Friday!
    if (isFridayCareerJob) {
      const officeLate = calculateOfficeLateness(
        this.state.officeMorningShiftDone ? 8 : this.state.hour,
        this.state.officeMorningShiftDone ? 0 : this.state.minute,
        effectiveBasePay
      );
      const dailyBaseAfterLate = officeLate.adjustedBasePay;
      const hendraKpiBonus = (this.state.affinity.hendra || 0) >= 70 ? 5 : 0;
      const taniaEnergySave = (this.state.affinity.tania || 0) >= 70 ? 5 : 0;
      const baseKpiScore = combinedAfternoonScore;
      const kpiScore = Math.min(100, baseKpiScore + hendraKpiBonus);
      const kpiBonusPct = kpiScore >= 85 ? 0.25 : kpiScore >= 68 ? 0.1 : 0;
      const bonusPay = Math.round((dailyBaseAfterLate * kpiBonusPct) / 1000) * 1000;
      const dailyTotal = dailyBaseAfterLate + bonusPay;
      const perfMood = perf?.grade === 'A' ? 8 : perf?.grade === 'B' ? 3 : 0;

      const prevShifts = this.state.careerTotalShifts || 0;
      const nextShifts = prevShifts + 1;
      const nextKpiAvg = Math.round(
        ((this.state.careerKpiAvg || kpiScore) * prevShifts + kpiScore) / nextShifts
      );
      const nextPending = (this.state.weeklyPendingSalary || 0) + dailyTotal;
      const nextWorkDays = (this.state.weeklyWorkDays || 0) + 1;
      const nextWeekKpis = [...(this.state.weeklyKpiScores || []), kpiScore];

      // Full-time office workday ends cleanly at 17:00!
      let nextState: GameState = {
        ...this.state,
        hour: OFFICE_END_HOUR,
        minute: 0,
        energy: this.clampStat(this.state.energy - Math.max(10, job.energyCost - taniaEnergySave)),
        hunger: this.clampStat(this.state.hunger - job.hungerCost),
        mood: this.clampStat(this.state.mood + job.moodDelta + perfMood),
        workedToday: true,
        workedJobIdsToday: nextWorkedIds,
        hasWorkedOnce: true,
        currentJobId: job.id,
        careerTotalShifts: nextShifts,
        careerKpiAvg: nextKpiAvg,
        weeklyWorkDays: nextWorkDays,
        weeklyPendingSalary: nextPending,
        weeklyKpiScores: nextWeekKpis,
        officeAfternoonShiftDone: true,
        officeAfternoonMinigameId: perf?.officeEngine || this.pickOfficeSessionEngine('afternoon'),
        officeShiftJobId: job.id,
      };

      const isFridayNow = this.state.dayOfWeek === 5;
      if (isFridayNow) {
        nextState = this.disburseFridayPayroll(nextState, nextState.month);
      }

      this.state = nextState;
      this.resetRealtimeAccumulators();
      this.markDailyGoalComplete('work');
      this.emit('time');

      const lateNote =
        officeLate.lateMinutes > 0
          ? ` (Telat ${officeLate.lateMinutes} mnt, potong -${formatRupiah(officeLate.deduction)})`
          : '';

      if (!isFridayNow) {
        soundFX.coin();
        const msg = `${effectivePayInfo.rankTitle || 'Kerja Kantor'} selesai pukul 17:00${lateNote}! +${formatRupiah(dailyTotal)} masuk Slip Gaji Jumat (Total: ${formatRupiah(nextPending)} · ${nextWorkDays} hari).`;
        this.notify(msg, officeLate.lateMinutes > 0 ? 'warning' : 'success');
        return { ok: true, message: msg, earned: dailyTotal, bonusPay };
      }

      return {
        ok: true,
        message: `Shift Jumat selesai pukul 17:00${lateNote} & Gaji Jumat ${formatRupiah(nextPending)} cair!`,
        earned: nextPending,
        bonusPay,
      };
    }

    const bonusMultiplier = perf?.grade === 'A' ? 0.35 : perf?.grade === 'B' ? 0.15 : 0;
    const defaultBonusPay = Math.round((effectiveBasePay * bonusMultiplier) / 1000) * 1000;
    const tegarPerkExtra =
      job.id === 'boga_head_chef' &&
      (this.state.affinity.tegar || 0) >= 70 &&
      perf?.customTotalPay === undefined
        ? Math.round((effectiveBasePay * 0.15) / 1000) * 1000
        : 0;
    const jessylnPerkExtra =
      job.id === 'seni_ilustrator_stylist' && (this.state.affinity.jessyln || 0) >= 70
        ? Math.round((effectiveBasePay * 0.15) / 1000) * 1000
        : 0;
    const hendraPerkExtra =
      job.id === 'seni_desainer_grafis' && (this.state.affinity.hendra || 0) >= 70
        ? Math.round((effectiveBasePay * 0.05) / 1000) * 1000
        : 0;
    const seniExtraTip = jessylnPerkExtra + hendraPerkExtra;
    const bogaBaseDelta =
      job.id === 'boga_head_chef' && perf?.customTotalPay !== undefined
        ? Math.max(0, effectiveBasePay - job.pay)
        : 0;
    const totalPay =
      perf?.customTotalPay !== undefined
        ? perf.customTotalPay + bogaBaseDelta + seniExtraTip
        : effectiveBasePay + defaultBonusPay + tegarPerkExtra + seniExtraTip;
    const bonusPay =
      perf?.customBonusPay !== undefined
        ? perf.customBonusPay + seniExtraTip
        : Math.max(0, totalPay - effectiveBasePay);
    const perfMood =
      perf?.customMoodBonus !== undefined
        ? perf.customMoodBonus
        : perf?.grade === 'A'
          ? 8
          : perf?.grade === 'B'
            ? 3
            : 0;

    const nextAff = { ...this.state.affinity };
    const nextMetNpcs = new Set(this.state.metNpcs || []);
    if (job.requiredNpcId) {
      nextAff[job.requiredNpcId] = Math.min(100, (nextAff[job.requiredNpcId] || 0) + 6);
    }
    if (job.id === 'boga_head_chef') {
      nextAff.tegar = Math.min(100, (nextAff.tegar || 0) + 4);
      nextMetNpcs.add('tegar');
    }
    if (job.id === 'seni_desainer_grafis') {
      nextAff.hendra = Math.min(100, (nextAff.hendra || 0) + 4);
      nextMetNpcs.add('hendra');
    }
    if (job.id === 'seni_ilustrator_stylist') {
      nextAff.jessyln = Math.min(100, (nextAff.jessyln || 0) + 4);
      nextMetNpcs.add('jessyln');
    }
    if (perf?.bonusAffinities) {
      for (const [npcId, delta] of Object.entries(perf.bonusAffinities)) {
        if (typeof delta === 'number' && delta !== 0) {
          nextAff[npcId] = Math.max(0, Math.min(100, (nextAff[npcId] || 0) + delta));
          nextMetNpcs.add(npcId);
        }
      }
    }

    const isSeniCareerJob =
      job.id === 'seni_desainer_grafis' || job.id === 'seni_ilustrator_stylist';
    const prevSeniShifts = this.state.seniTotalShifts || 0;
    const prevSeniRank = getSeniCareerRank(prevSeniShifts);
    const nextSeniShifts = isSeniCareerJob ? prevSeniShifts + 1 : prevSeniShifts;
    const nextSeniRank = getSeniCareerRank(nextSeniShifts);
    const seniPromoted = isSeniCareerJob && nextSeniRank.level > prevSeniRank.level;

    const isBogaCareerJob = job.id === 'boga_head_chef';
    const prevBogaShifts = this.state.bogaTotalShifts || 0;
    const prevBogaRank = getBogaCareerRank(prevBogaShifts);
    const nextBogaShifts = isBogaCareerJob ? prevBogaShifts + 1 : prevBogaShifts;
    const nextBogaRank = getBogaCareerRank(nextBogaShifts);
    const bogaPromoted = isBogaCareerJob && nextBogaRank.level > prevBogaRank.level;

    const isLaptopRoomJob =
      job.id === 'magang_digital' ||
      job.location === 'kos_tier1' ||
      job.location === 'kos_tier2' ||
      job.location === 'kos_tier3';
    const freeWifiNow = hasFreeWifi(this.state.location, this.state.kosTier);
    const nextQuotaAfterJob =
      isLaptopRoomJob && !freeWifiNow
        ? Math.max(0, this.state.internetQuota - 10)
        : this.state.internetQuota;

    const hygieneShiftDrop = STAT_BALANCE.hygiene.workShiftDrop;
    const currentHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const shiftMoodDelta = STAT_BALANCE.mood.workShiftDelta + perfMood;

    const shiftEnergyCost = this.state.joggedToday
      ? Math.max(1, Math.round(job.energyCost * 0.8))
      : job.energyCost;

    const payTargetWallet: WalletSource =
      job.location === 'warkop' || job.location === 'warteg' ? 'cash' : 'bank';
    const workPayPatch =
      totalPay > 0
        ? this.buildWalletPatch(
            this.state,
            payTargetWallet,
            totalPay,
            payTargetWallet === 'cash' ? `Upah Tunai: ${job.name}` : `Gaji: ${job.name}`
          )
        : {};
    const nextInterviews =
      job.id === 'boga_head_chef'
        ? { ...(this.state.interviewsPassed || {}), chef: true }
        : this.state.interviewsPassed;
    this.state = {
      ...this.state,
      ...workPayPatch,
      energy: this.clampStat(this.state.energy - shiftEnergyCost),
      hunger: this.clampStat(this.state.hunger - job.hungerCost),
      mood: this.clampStat(this.state.mood + shiftMoodDelta),
      hygiene: this.clampStat(currentHygiene - hygieneShiftDrop),
      internetQuota: nextQuotaAfterJob,
      workedToday: true,
      workedJobIdsToday: nextWorkedIds,
      hasWorkedOnce: true,
      totalPartTimeShifts: (this.state.totalPartTimeShifts || 0) + 1,
      currentJobId: job.id,
      hasDoneHeadChefShift: this.state.hasDoneHeadChefShift || job.id === 'boga_head_chef',
      interviewsPassed: nextInterviews,
      seniTotalShifts: nextSeniShifts,
      seniCareerLevel: nextSeniRank.level,
      bogaTotalShifts: nextBogaShifts,
      bogaCareerLevel: nextBogaRank.level,
      ...(job.id === 'seni_desainer_grafis'
        ? {
            officeAfternoonShiftDone: true,
            officeAfternoonMinigameId: perf?.officeEngine || this.pickOfficeSessionEngine('afternoon'),
            officeShiftJobId: job.id,
            hour: OFFICE_END_HOUR,
            minute: 0,
          }
        : {}),
      completedShiftHistory: {
        ...(this.state.completedShiftHistory || {}),
        [job.id]: ((this.state.completedShiftHistory || {})[job.id] || 0) + 1,
      },
      partnerArfiActive: this.state.partnerArfiActive || job.id === 'proyek_arfi',
      partnerGustavoActive: this.state.partnerGustavoActive || job.id === 'bisnis_gustavo',
      affinity: nextAff,
      metNpcs: Array.from(nextMetNpcs),
    };
    if (isLaptopRoomJob && !freeWifiNow && nextQuotaAfterJob <= 20) {
      this.notify(
        nextQuotaAfterJob === 0 ? 'Kuota habis!' : `Kuota menipis (${nextQuotaAfterJob}%)!`,
        'warning'
      );
    }
    if (job.id === 'seni_desainer_grafis') {
      this.resetRealtimeAccumulators();
      this.emit('time');
    } else {
      this.advanceTime(job.durationHours, { skipDecay: true });
    }
    this.markDailyGoalComplete('work');
    soundFX.coin();
    const tipText = bonusPay > 0 ? ` (termasuk bonus/tip +${formatRupiah(bonusPay)})` : '';
    const walletTag = payTargetWallet === 'cash' ? 'Cash' : 'masuk ATM';
    const msg = `${job.name} selesai! +${formatRupiah(totalPay)} (${walletTag})${tipText}`;
    this.notify(msg, 'success');
    if (seniPromoted) {
      this.notify(
        `🎉 Naik Pangkat! Kini kamu Lv.${nextSeniRank.level} · ${nextSeniRank.title} (gaji dasar ${formatRupiah(nextSeniRank.dailyBasePay)}/shift)!`,
        'success'
      );
    }
    if (bogaPromoted) {
      this.notify(
        `🎉 Naik Pangkat Kuliner! Kini kamu Lv.${nextBogaRank.level} · ${nextBogaRank.title} (gaji dasar ${formatRupiah(nextBogaRank.dailyBasePay)}/shift + Tip)!`,
        'success'
      );
    }
    return { ok: true, message: msg, earned: totalPay, bonusPay };
  }

  public prayAtMasjid() {
    const hajiBonus = (this.state.affinity.pak_haji_dede || 0) >= 70 ? 45 : 28;
    const nextAffinity = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    this.applyAffinityDeltaWithCap(
      nextAffinity,
      nextGainsToday,
      'pak_haji_dede',
      this.state.prayedToday ? 1 : 6
    );
    this.state = {
      ...this.state,
      mood: this.clampStat(this.state.mood + hajiBonus),
      energy: this.clampStat(this.state.energy + 6),
      prayedToday: true,
      affinityGainsToday: nextGainsToday,
      affinity: nextAffinity,
    };
    this.advanceTime(1, { skipDecay: true });
    this.markDailyGoalComplete('relax_or_pray');
    soundFX.heart();
    this.notify(`Hati terasa tenang di Masjid Jami. Mood +${hajiBonus}!`, 'success');
  }

  public getKlinikCost(service: 'vitamin' | 'checkup'): number {
    if (this.state.partnerNpcId === 'karin') return 0;
    const base = service === 'checkup' ? 55000 : 25000;
    const karinAff = this.state.affinity.karin || 0;
    if (karinAff >= 70) return Math.round(base * 0.75);
    return base;
  }

  /**
   * Hitung biaya perawatan darurat Klinik saat Energi/Lapar habis:
   * - Dasar: Rp100.000
   * - Pacar dr. Karin: GRATIS (Rp0)
   * - Akrab (>=70): Diskon 50% (Rp50.000)
   * - Teman (>=35): Diskon 25% (Rp75.000)
   */
  public getEmergencyKlinikCost(): {
    cost: number;
    discountPct: number;
    isPartnerFree: boolean;
    label: string;
  } {
    const base = 100000;
    if (this.state.partnerNpcId === 'karin') {
      return {
        cost: 0,
        discountPct: 100,
        isPartnerFree: true,
        label: 'Gratis (Pacar dr. Karin)',
      };
    }
    const karinAff = this.state.affinity.karin || 0;
    if (karinAff >= 70) {
      return {
        cost: Math.round(base * 0.5),
        discountPct: 50,
        isPartnerFree: false,
        label: 'Diskon Akrab dr. Karin -50%',
      };
    }
    if (karinAff >= 35) {
      return {
        cost: Math.round(base * 0.75),
        discountPct: 25,
        isPartnerFree: false,
        label: 'Diskon Teman dr. Karin -25%',
      };
    }
    return {
      cost: base,
      discountPct: 0,
      isPartnerFree: false,
      label: 'Tarif Normal',
    };
  }

  /**
   * Jika Energi <= 0 atau Lapar <= 0, pemain pingsan dan langsung di-teleport
   * pagi hari (08:00) ke Klinik 24 Jam dengan biaya Rp100.000 (diskon sesuai kedekatan dr. Karin / gratis jika pacar).
   */
  private checkAndHandleCollapseToKlinik(): boolean {
    if (this.isHandlingCollapse || !this.state.started) return false;
    const energyEmpty = this.state.energy <= 0;
    const hungerEmpty = this.state.hunger <= 0;
    if (!energyEmpty && !hungerEmpty) return false;

    this.isHandlingCollapse = true;
    try {
      const causeText =
        energyEmpty && hungerEmpty
          ? 'kelelahan dan kelaparan'
          : energyEmpty
            ? 'kehabisan energi'
            : 'kelaparan';

      const feeInfo = this.getEmergencyKlinikCost();
      const needsNextDay = this.state.hour > 6 || (this.state.hour === 6 && this.state.minute > 0);
      let nextState = needsNextDay ? this.applyDayRollover(this.state, 1) : { ...this.state };

      const availBal = getWalletBalances(nextState).total;
      const actualPaid = Math.min(availBal, feeInfo.cost);
      const unpaidRemainder = Math.max(0, feeInfo.cost - actualPaid);
      const nextClinicDebt = (nextState.clinicDebtRemaining || 0) + unpaidRemainder;
      const emergencyWalletPatch =
        actualPaid > 0
          ? this.spendBankFirstPatch(nextState, actualPaid, 'Perawatan IGD Klinik 24 Jam')
          : {};

      nextState = {
        ...nextState,
        ...emergencyWalletPatch,
        location: 'klinik',
        hour: 6,
        minute: 0,
        clinicDebtRemaining: nextClinicDebt,
        energy: 50,
        hunger: this.clampStat(Math.max(nextState.hunger, 50)),
        mood: this.clampStat(nextState.mood - 15),
      };

      this.state = nextState;
      this.pendingSpawn = { x: 356, y: 562 };
      this.resetRealtimeAccumulators();
      if (needsNextDay) {
        this.evaluateFamilyArcTriggers({ isDayRollover: true });
      }
      soundFX.morningChime();

      let feeSummary: string;
      if (feeInfo.isPartnerFree) {
        feeSummary = 'Biaya GRATIS karena kamu pacar dr. Karin ❤️';
      } else if (unpaidRemainder > 0) {
        const discText = feeInfo.discountPct > 0 ? ` (${feeInfo.label})` : '';
        feeSummary = `Bayar ${formatRupiah(actualPaid)}${discText}, sisa ${formatRupiah(unpaidRemainder)} masuk Kasbon Klinik (lunasi di HP → Dompet).`;
      } else if (feeInfo.discountPct > 0) {
        feeSummary = `Biaya ${formatRupiah(actualPaid)} (${feeInfo.label}).`;
      } else {
        feeSummary = `Biaya perawatan ${formatRupiah(actualPaid)}.`;
      }

      this.notify(
        `Sadar di Klinik 24 Jam (06:00 WIB)! ${feeSummary}`,
        feeInfo.isPartnerFree ? 'info' : 'warning'
      );

      this.pushWasapMessage({
        npcId: 'karin',
        sender: 'npc',
        emergency: true,
        text: feeInfo.isPartnerFree
          ? `Untung kamu cepat dibawa ke klinik, ${this.state.playerName}! Jangan sampai ${causeText} lagi ya, aku khawatir banget. Biayanya gratis buat kamu, yang penting sekarang makan & istirahat cukup!`
          : `Halo ${this.state.playerName}, kamu barusan dirawat di Klinik 24 Jam karena ${causeText}. ${feeSummary} Lain kali jangan dipaksa terus, jaga makan dan istirahat ya!`,
      });

      const karinAff = this.state.affinity.karin || 0;
      const dialogueNodeId =
        this.state.partnerNpcId === 'karin'
          ? 'klinik_collapse_karin_pacar'
          : karinAff >= 70
            ? 'klinik_collapse_karin_akrab'
            : karinAff >= TEMAN_AFFINITY_THRESHOLD
              ? 'klinik_collapse_karin_teman'
              : 'klinik_collapse_karin_kenalan';

      this.saveToStorage();
      // Defer scene teleport until Phase 2 (screen fully black) in PassOutTransitionOverlay
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('sak-emergency-klinik', { detail: { dialogueNodeId } })
        );
      } else {
        this.listeners.forEach((l) => l());
        this.sceneSyncListeners.forEach((l) => l('full_reload'));
      }
      return true;
    } finally {
      this.isHandlingCollapse = false;
    }
  }

  public payClinicDebt(amount?: number, payWith: WalletSource = 'bank'): { ok: boolean; message: string } {
    const debt = this.state.clinicDebtRemaining || 0;
    if (debt <= 0) {
      return { ok: false, message: 'Tidak ada tagihan kasbon klinik.' };
    }
    const targetPay = Math.min(debt, amount && amount > 0 ? Math.round(amount) : debt);
    const bal = getWalletBalances(this.state);
    const avail = payWith === 'cash' ? bal.cash : bal.bankBalance;
    if (avail < targetPay) {
      soundFX.errorBuzz();
      const msg =
        payWith === 'cash'
          ? `Uang tunai (Cash) kurang (${formatRupiah(bal.cash)}). Coba bayar pakai Scan QR / NawaPay atau tarik tunai dulu!`
          : this.formatBankInsufficientMessage(targetPay, 'lunasi kasbon klinik');
      this.notify(msg, 'warning');
      return { ok: false, message: msg };
    }
    const remaining = Math.max(0, debt - targetPay);
    const wp = this.buildWalletPatch(
      this.state,
      payWith,
      -targetPay,
      payWith === 'bank' ? 'Kasbon Klinik (Scan QR / NawaPay)' : 'Kasbon Klinik (Cash)'
    );
    this.state = {
      ...this.state,
      ...wp,
      clinicDebtRemaining: remaining,
      mood: remaining === 0 ? this.clampStat(this.state.mood + 6) : this.state.mood,
    };
    soundFX.coin();
    const msg =
      remaining === 0
        ? 'Kasbon Klinik 24 Jam LUNAS! Pikiran jadi lega (+6 Mood ✨)'
        : `Membayar kasbon klinik ${formatRupiah(targetPay)}. Sisa ${formatRupiah(remaining)}.`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public visitKlinik(
    service: 'vitamin' | 'checkup',
    payWith: WalletSource = 'cash'
  ): { ok: boolean; message: string } {
    const cost = this.getKlinikCost(service);
    const discountNote =
      this.state.partnerNpcId === 'karin'
        ? ' (Gratis Pacar dr. Karin!)'
        : (this.state.affinity.karin || 0) >= 70
          ? ' (Diskon dr. Karin -25%)'
          : '';
    const bal = getWalletBalances(this.state);
    const selectedAvail = payWith === 'cash' ? bal.cash : bal.bankBalance;
    const altAvail = payWith === 'cash' ? bal.bankBalance : bal.cash;
    const altLabel = payWith === 'cash' ? 'Scan QR / NawaPay' : 'Cash';
    const methodSuffix = payWith === 'bank' ? ' (Scan QR / NawaPay)' : '';

    if (service === 'vitamin') {
      const cfg = STAT_BALANCE.klinikVitamin;
      const boughtToday = this.state.vitaminsBoughtToday || 0;
      if (boughtToday >= cfg.maxBuyPerDay) {
        soundFX.errorBuzz();
        const msg = `Batas beli vitamin harian sudah tercapai (${boughtToday}/${cfg.maxBuyPerDay}). Besok lagi ya!`;
        this.notify(msg, 'warning');
        return { ok: false, message: msg };
      }
      if (this.isBagFull(1)) {
        soundFX.errorBuzz();
        const msg = `Tas penuh (${this.getBagUsedCount()}/${this.getBagCapacity()})! Kosongkan tas atau upgrade Tas di KosMart sebelum beli vitamin.`;
        this.notify(msg, 'warning');
        return { ok: false, message: msg };
      }
      if (cost > 0 && selectedAvail < cost) {
        soundFX.errorBuzz();
        const tip = altAvail >= cost ? ` Coba ganti ke ${altLabel}!` : '';
        const msg = `${payWith === 'cash' ? 'Uang tunai (Cash)' : 'Saldo ATM / NawaPay'} tidak cukup (butuh ${formatRupiah(cost)}).${tip}`;
        this.notify(msg, 'warning');
        return { ok: false, message: msg };
      }
      const nextQty = (this.state.inventory[cfg.itemId] || 0) + 1;
      const wp =
        cost > 0
          ? this.buildWalletPatch(this.state, payWith, -cost, `Klinik: Vitamin & Elektrolit${methodSuffix}`)
          : {};
      this.state = {
        ...this.state,
        ...wp,
        inventory: {
          ...this.state.inventory,
          [cfg.itemId]: nextQty,
        },
        vitaminsBoughtToday: boughtToday + 1,
      };
      soundFX.coin();
      const msg = `Paket Vitamin & Elektrolit masuk ke Tas (${this.getBagUsedCount()}/${this.getBagCapacity()})${discountNote}! Minum lewat Tas saat butuh stamina.`;
      this.notify(msg, 'success');
      this.emit();
      return { ok: true, message: msg };
    }

    if (cost > 0 && selectedAvail < cost) {
      soundFX.errorBuzz();
      const tip = altAvail >= cost ? ` Coba ganti ke ${altLabel}!` : '';
      return {
        ok: false,
        message: `${payWith === 'cash' ? 'Uang tunai (Cash)' : 'Saldo ATM / NawaPay'} tidak cukup (butuh ${formatRupiah(cost)}).${tip}`,
      };
    }
    const moodGain = 30;
    const wp =
      cost > 0
        ? this.buildWalletPatch(this.state, payWith, -cost, `Klinik: Periksa & Infus${methodSuffix}`)
        : {};
    this.state = {
      ...this.state,
      ...wp,
      energy: this.clampStat(100),
      mood: this.clampStat(this.state.mood + moodGain),
    };
    this.advanceTime(1, { skipDecay: true });
    soundFX.heart();
    const msg = `Periksa kesehatan & infus vitamin selesai${discountNote}! Energi penuh 100 & Mood +30.`;
    this.notify(msg, 'success');
    return { ok: true, message: msg };
  }

  public confessToNpc(npcId: string): { ok: boolean; message: string } {
    const npc = getNpcById(npcId);
    if (!npc || !npc.romanceable || npcId === 'endang' || npcId === 'gunawan') {
      return { ok: false, message: 'Dosen/mentor senior ini tidak dapat diajak pacaran.' };
    }
    if (this.state.appearance.gender === npc.appearance.gender) {
      return { ok: false, message: 'Saat ini fitur pacaran hanya tersedia untuk lawan jenis.' };
    }
    if (this.state.partnerNpcId) {
      const current = getNpcById(this.state.partnerNpcId)?.name || 'pasanganmu';
      return {
        ok: false,
        message: `Kamu sudah berpacaran dengan ${current}. Hanya bisa punya 1 pasangan tetap.`,
      };
    }
    const score = this.state.affinity[npcId] || 0;
    if (score < 80) {
      return { ok: false, message: `Butuh afinitas minimal 80 untuk menyatakan perasaan (saat ini ${score}).` };
    }
    this.state = {
      ...this.state,
      partnerNpcId: npcId,
      datingDays: 1,
      mood: this.clampStat(this.state.mood + 12),
    };
    this.pushWasapMessage({
      npcId,
      sender: 'npc',
      text: `Makasih udah jujur sama perasaanmu, ${this.state.playerName}! Aku senang banget sekarang kita resmi pacaran. Jangan lupa jaga kesehatan ya!`,
    });
    soundFX.fanfare();
    const msg = `Selamat! Kamu dan ${npc.name} resmi berpacaran! (Mood +12)`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public canNpcAutoConfessToPlayer(npcId: string): boolean {
    if (this.state.appearance.gender !== 'cewek') return false;
    if (this.state.partnerNpcId) return false;
    const npc = getNpcById(npcId);
    if (!npc || !npc.romanceable || npc.appearance.gender !== 'cowok') return false;
    const score = this.state.affinity[npcId] || 0;
    if (score < NPC_AUTO_CONFESS_AFFINITY) return false;
    const curDay = this.state.totalDaysPlayed || 1;
    const cooldownUntil = this.state.npcConfessCooldownUntilDay?.[npcId] || 0;
    return curDay >= cooldownUntil;
  }

  public respondToNpcConfession(
    npcId: string,
    accept: boolean
  ): { ok: boolean; accepted: boolean; message: string; dialogueLine: string } {
    const npc = getNpcById(npcId);
    if (!npc || !npc.romanceable) {
      return { ok: false, accepted: false, message: 'NPC tidak tersedia.', dialogueLine: '' };
    }
    const script = getNpcAutoConfessScript(npcId);
    if (!accept) {
      const curDay = this.state.totalDaysPlayed || 1;
      const nextCooldowns = {
        ...(this.state.npcConfessCooldownUntilDay || {}),
        [npcId]: curDay + NPC_AUTO_CONFESS_COOLDOWN_DAYS,
      };
      this.state = {
        ...this.state,
        npcConfessCooldownUntilDay: nextCooldowns,
      };
      const line = script.getThinkLaterLine(this.state.playerName);
      const msg = `Kamu meminta waktu dulu kepada ${npc.name}. Ia menghargai keputusanmu.`;
      this.notify(msg, 'info');
      this.emit();
      return { ok: true, accepted: false, message: msg, dialogueLine: line };
    }

    if (this.state.partnerNpcId) {
      const current = getNpcById(this.state.partnerNpcId)?.name || 'pasanganmu';
      return {
        ok: false,
        accepted: false,
        message: `Kamu sudah berpacaran dengan ${current}.`,
        dialogueLine: '',
      };
    }

    const nextAff = {
      ...this.state.affinity,
      [npcId]: Math.min(100, (this.state.affinity[npcId] || 0) + 4),
    };
    const nextCooldowns = { ...(this.state.npcConfessCooldownUntilDay || {}) };
    delete nextCooldowns[npcId];

    this.state = {
      ...this.state,
      partnerNpcId: npcId,
      datingDays: 1,
      affinity: nextAff,
      npcConfessCooldownUntilDay: nextCooldowns,
      mood: this.clampStat(this.state.mood + 14),
    };
    this.pushWasapMessage({
      npcId,
      sender: 'npc',
      text: `Makasih udah menerima perasaanku, ${this.state.playerName}! Mulai hari ini aku bakal selalu ada buat kamu. Jaga kesehatan ya!`,
    });
    soundFX.fanfare();
    const msg = `Selamat! Kamu dan ${npc.name} resmi berpacaran! (Mood +14, Afinitas +4)`;
    this.notify(msg, 'success');
    this.emit();
    return {
      ok: true,
      accepted: true,
      message: msg,
      dialogueLine: script.getAcceptLine(this.state.playerName),
    };
  }

  public datePartner(
    npcId: string,
    spotId: DateSpotId = 'taman',
    payWith: WalletSource = 'cash',
    payOption?: DatePayOption
  ): {
    ok: boolean;
    message: string;
    dialogueLine?: string;
    reactionMood?: DialogueMood;
    affinityDelta?: number;
    actualCost?: number;
  } {
    const npc = getNpcById(npcId);
    if (!npc || this.state.partnerNpcId !== npcId) {
      return { ok: false, message: 'Bukan pasanganmu saat ini.' };
    }
    if (this.state.lastDateDay === this.state.totalDaysPlayed) {
      return { ok: false, message: `Kamu sudah kencan dengan ${npc.name} hari ini.` };
    }
    const spot = DATE_SPOTS.find((d) => d.id === spotId) || DATE_SPOTS[2];
    const playerGender = this.state.appearance.gender;
    const isPaidSpot = spot.cost > 0;
    const effectivePayOption: DatePayOption =
      payOption || (playerGender === 'cewek' ? 'partner_pays_all' : 'mc_pays_all');
    const actualCost = !isPaidSpot
      ? 0
      : effectivePayOption === 'mc_pays_all'
        ? spot.cost
        : effectivePayOption === 'split_bill'
          ? Math.round(spot.cost / 2)
          : 0;

    if (actualCost > 0) {
      const bal = getWalletBalances(this.state);
      const selectedAvail = payWith === 'cash' ? bal.cash : bal.bankBalance;
      const altAvail = payWith === 'cash' ? bal.bankBalance : bal.cash;
      const altLabel = payWith === 'cash' ? 'Scan QR / NawaPay' : 'Cash';
      if (selectedAvail < actualCost) {
        const tip = altAvail >= actualCost ? ` Coba bayar pakai ${altLabel}!` : '';
        return {
          ok: false,
          message: `${payWith === 'cash' ? 'Uang tunai (Cash)' : 'Saldo ATM / NawaPay'} kurang untuk kencan di ${spot.name} (butuh ${formatRupiah(actualCost)}).${tip}`,
        };
      }
    }

    const nextAff = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    const nextTreatedMap = { ...(this.state.datePartnerTreatedCount || {}) };
    const treatedBefore = nextTreatedMap[npcId] || 0;

    let affinityDelta: number = ACADEMIC_CONFIG.affinityBalance.gains.date;
    let extraMoodDelta = 0;
    let reactionMood: DialogueMood = 'happy';
    let reactionLine = spot.getDialogue(npc.name, this.state.playerName);

    if (isPaidSpot) {
      const reaction = resolveDatePaymentReaction(
        npcId,
        playerGender,
        effectivePayOption,
        treatedBefore
      );
      affinityDelta = reaction.affinityDelta;
      extraMoodDelta = reaction.moodDelta;
      reactionMood = reaction.reactionMood;
      reactionLine = reaction.getLine(this.state.playerName, spot.name);

      if (playerGender === 'cowok' && effectivePayOption === 'partner_pays_all') {
        nextTreatedMap[npcId] = treatedBefore + 1;
      }
    }

    if (affinityDelta > 0) {
      this.applyAffinityDeltaWithCap(nextAff, nextGainsToday, npcId, affinityDelta);
    } else if (affinityDelta < 0) {
      // Penurunan tipis (mis. Gustavo/Arfi sungkan atau Lia/Dinda/Tania canggung), tidak merusak status pacaran
      nextAff[npcId] = Math.max(0, (nextAff[npcId] || 0) + affinityDelta);
    }

    const payTag =
      effectivePayOption === 'split_bill'
        ? 'Split Bill'
        : effectivePayOption === 'mc_pays_all'
          ? 'Traktir'
          : 'Ditraktir';
    const wp =
      actualCost > 0
        ? this.buildWalletPatch(
            this.state,
            payWith,
            -actualCost,
            `Kencan (${payTag}): ${spot.name}${payWith === 'bank' ? ' · NawaPay' : ''}`
          )
        : {};
    const totalMoodGain = spot.moodGain + extraMoodDelta;

    this.state = {
      ...this.state,
      ...wp,
      mood: this.clampStat(this.state.mood + totalMoodGain),
      energy: this.clampStat(this.state.energy + spot.energyGain),
      hunger: this.clampStat(this.state.hunger + spot.hungerGain),
      lastDateDay: this.state.totalDaysPlayed,
      affinity: nextAff,
      affinityGainsToday: nextGainsToday,
      datePartnerTreatedCount: nextTreatedMap,
    };
    if (this.activeDateSession && this.activeDateSession.npcId === npcId) {
      this.setActiveDateSession({ ...this.activeDateSession, completed: true });
    }
    this.advanceTime(1, { skipDecay: true });
    if (reactionMood === 'sad') {
      soundFX.tap();
    } else {
      soundFX.heart();
    }

    const affNote =
      affinityDelta > 0
        ? `Afinitas +${affinityDelta}`
        : affinityDelta < 0
          ? `Afinitas ${affinityDelta}`
          : '';
    const costNote =
      actualCost > 0
        ? `-${formatRupiah(actualCost)} (${payWith === 'cash' ? 'Cash' : 'ATM'})`
        : isPaidSpot
          ? 'Rp0 (Ditraktir)'
          : 'Gratis';
    const bonuses = [
      totalMoodGain >= 0 ? `Mood +${totalMoodGain}` : `Mood ${totalMoodGain}`,
      spot.energyGain > 0 ? `Energi +${spot.energyGain}` : '',
      spot.hungerGain > 0 ? `Lapar +${spot.hungerGain}` : '',
      affNote,
    ]
      .filter(Boolean)
      .join(' · ');
    const msg = `Kencan di ${spot.name} bareng ${npc.name} (${costNote})! ${bonuses}.`;
    const dialogueLine = `${reactionLine}\n(${spot.name} · ${costNote} · ${bonuses})`;
    this.notify(msg, reactionMood === 'sad' ? 'warning' : 'success');
    this.emit();
    return {
      ok: true,
      message: msg,
      dialogueLine,
      reactionMood,
      affinityDelta,
      actualCost,
    };
  }

  public breakUpWithPartner(): { ok: boolean; message: string } {
    if (!this.state.partnerNpcId) {
      return { ok: false, message: 'Kamu belum memiliki pasangan.' };
    }
    const prevName = getNpcById(this.state.partnerNpcId)?.name || 'pasanganmu';
    this.state = {
      ...this.state,
      partnerNpcId: null,
      datingDays: 0,
      lastDateDay: 0,
      mood: this.clampStat(this.state.mood - 10),
    };
    const msg = `Hubungan dengan ${prevName} berakhir secara baik-baik. (Mood -10)`;
    this.notify(msg, 'warning');
    this.emit();
    return { ok: true, message: msg };
  }

  public relaxAtTaman() {
    this.state = {
      ...this.state,
      mood: this.clampStat(this.state.mood + 24),
      energy: this.clampStat(this.state.energy + 12),
    };
    this.advanceTime(1, { skipDecay: true });
    this.markDailyGoalComplete('relax_or_pray');
    soundFX.heart();
    this.notify('Santai menikmati angin sore di Gazebo Taman! Mood +24, Energi +12.', 'success');
  }

  public drinkOfficeCoffee() {
    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy + 14),
      mood: this.clampStat(this.state.mood + 8),
    };
    this.advanceTime(0.5, { skipDecay: true });
    soundFX.heart();
    this.notify('Menyeduh kopi gratis di pantry Nawa Corp! Energi +14, Mood +8.', 'success');
  }

  public useFotokopiService(
    service: 'fotokopi_diktat' | 'print_tugas' | 'cetak_cv'
  ): { ok: boolean; message: string } {
    const config = {
      fotokopi_diktat: {
        cost: 8000,
        label: 'Fotokopi Diktat',
        moodGain: 12,
        energyCost: 4,
        npcId: 'rendi',
        affinityGain: 3,
        msg: 'Fotokopi diktat & catatan kuliah selesai! Mood +12, Akrab Rendi +3.',
      },
      print_tugas: {
        cost: 12000,
        label: 'Print & Jilid Tugas',
        moodGain: 16,
        energyCost: 4,
        npcId: getMajorDef(this.state.majorId).lecturerNpcId,
        affinityGain: 2,
        msg: `Print warna & jilid mika laporan selesai rapi! Mood +16, Akrab ${getMajorDef(this.state.majorId).lecturerName} +2.`,
      },
      cetak_cv: {
        cost: 18000,
        label: 'Cetak CV & Portofolio',
        moodGain: 20,
        energyCost: 4,
        npcId: 'gustavo',
        affinityGain: 3,
        msg: 'Cetak CV & portofolio kertas tebal selesai! Mood +20, Akrab Gustavo +3.',
      },
    }[service];

    if (this.getCash() < config.cost) {
      soundFX.errorBuzz();
      return {
        ok: false,
        message: this.formatCashOnlyInsufficientMessage(config.cost, 'Ruko Fotokopi'),
      };
    }

    const nextAff = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    const affRes = this.applyAffinityDeltaWithCap(
      nextAff,
      nextGainsToday,
      config.npcId,
      config.affinityGain
    );

    const wp = this.buildWalletPatch(this.state, 'cash', -config.cost, config.label);
    this.state = {
      ...this.state,
      ...wp,
      energy: this.clampStat(this.state.energy - config.energyCost),
      mood: this.clampStat(this.state.mood + config.moodGain),
      affinityGainsToday: nextGainsToday,
      affinity: nextAff,
    };
    this.advanceTime(1, { skipDecay: true });
    soundFX.coin();
    const finalMsg = affRes.capped
      ? `${config.msg.split(', Akrab')[0]} (afinitas harian sudah 2/2).`
      : config.msg;
    this.notify(finalMsg, 'success');
    return { ok: true, message: finalMsg };
  }

  public getEstimatedMonthlyRent(): { rent: number; hasDiscount: boolean; kosName: string } {
    const kosCfg = PROGRESSION.kosTiers.find((k) => k.tier === this.state.kosTier) || PROGRESSION.kosTiers[0];
    const hasDiscount = this.state.kosTier === 1 && (this.state.affinity.bu_retno || 0) >= 70;
    return {
      rent: Math.round(kosCfg.monthlyRent * (hasDiscount ? 0.85 : 1)),
      hasDiscount,
      kosName: kosCfg.name,
    };
  }

  public talkToNpc(
    npcId: string,
    lastLine?: string | null
  ): {
    line: string;
    affinityGain: number;
    bonusText?: string;
    expression: NpcExpression;
    triggerNodeId?: string;
    microChoice?: MicroChoiceEntry;
    conversation?: ResolvedNpcConversation;
    isContextual?: boolean;
  } {
    const npc = getNpcById(npcId);
    if (!npc) return { line: 'Halo!', affinityGain: 0, expression: 'neutral' };

    const currentHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    // Bau Darurat (< 15): NPC menyindir, tidak menambah afinitas, mood turun tipis dengan cooldown
    if (currentHygiene < 15) {
      const now = Date.now();
      let nextMood = this.state.mood;
      let moodNote = '';
      if (now - this.lastSmellMoodPenaltyMs >= 10000) {
        this.lastSmellMoodPenaltyMs = now;
        nextMood = this.clampStat(this.state.mood - 2);
        moodNote = ' (Mood -2)';
      }
      this.state = {
        ...this.state,
        mood: nextMood,
      };
      this.emit();
      return {
        line: pickNpcHygieneReaction(npcId, 'bau', npc.name),
        affinityGain: 0,
        bonusText: `Bau badan darurat! Mandi dulu di kos agar afinitas bisa naik${moodNote}.`,
        expression: 'tired',
      };
    }

    const isApek = currentHygiene < 40;
    const prevScore = this.state.affinity[npcId] || 0;

    // 5 NPC Recipe Gift Gate: trigger VN dialogue when affinity >= Teman (30)
    // (Rendi's 'mie_instan' is exclusively granted by the Day 1 Night scripted scene)
    const RECIPE_GIFT_NPCS = new Set(['bu_retno', 'bang_den', 'pak_joko', 'lia', 'karin']);
    if (RECIPE_GIFT_NPCS.has(npcId) && prevScore >= TEMAN_AFFINITY_THRESHOLD) {
      const npcRecipe = RECIPES.find((r) => r.unlockNpcId === npcId);
      const currentRecipes = Array.isArray(this.state.unlockedRecipes)
        ? this.state.unlockedRecipes
        : [];
      if (npcRecipe && !currentRecipes.includes(npcRecipe.id)) {
        return {
          line: '',
          affinityGain: 0,
          expression: 'happy',
          triggerNodeId: `recipe_gift_${npcId}_1`,
        };
      }
    }

    // Kang Epat Ojol unlock gate (requires tier Teman & hygiene >= 15)
    if (
      npcId === 'kang_epat' &&
      prevScore >= TEMAN_AFFINITY_THRESHOLD &&
      !this.state.storyFlags?.ojol_unlocked
    ) {
      return {
        line: '',
        affinityGain: 0,
        expression: 'happy',
        triggerNodeId: 'ojol_unlock_kang_epat_1',
      };
    }

    // Cerita Bertahap / Heart Events kini dipicu murni lewat scene NPC nyamperin di IsoWorldScene.ts.

    // Momen Perhatian Khas Bu Retno saat tanggal tua / lapar berat
    if (npcId === 'bu_retno' && canTriggerRetnoCareMoment(this.state)) {
      this.state = {
        ...this.state,
        retnoLastCareDay: this.state.totalDaysPlayed || 1,
        talkedToday: { ...this.state.talkedToday, [npcId]: true },
      };
      this.markDailyGoalComplete('hangout_npc', npcId);
      this.emit();
      return {
        line: '',
        affinityGain: 0,
        expression: 'tired',
        triggerNodeId: 'retno_care_broke_1',
      };
    }

    const alreadyTalked = Boolean(this.state.talkedToday[npcId]);
    const hasRichBank = hasRichConversationBank(npcId);

    // Lapis 2 — Obrolan Harian Hidup (prioritas di bawah hygiene < 15, intro, resep & ojol unlock)
    // 1) Micro-Choice Harian (~35% peluang, maks 1x per NPC per hari) untuk NPC tanpa bank percakapan khusus
    if (!hasRichBank && !this.microChoiceDoneToday.has(npcId) && Math.random() < 0.35) {
      const microChoice = pickMicroChoice(
        npcId,
        this.state.appearance.gender,
        this.state.playerName
      );
      if (microChoice) {
        this.microChoiceDoneToday.add(npcId);
        this.state = {
          ...this.state,
          talkedToday: { ...this.state.talkedToday, [npcId]: true },
        };
        this.markDailyGoalComplete('hangout_npc', npcId);
        this.emit();
        return {
          line: microChoice.prompt,
          affinityGain: 0,
          expression: microChoice.expression,
          microChoice,
        };
      }
    }

    const isNight = this.state.hour >= 21 || this.state.hour < 5;
    const isPartner = this.state.partnerNpcId === npcId;
    const prevLevel = getAffinityLevel(prevScore);

    // Pilih percakapan data-driven (sadar gender MC vs NPC, sadar lokasi, dan anti-ulang persisten)
    const { conversation, nextSeenForNpc } = pickNextNpcConversation({
      npc,
      state: this.state,
      affinityScore: prevScore,
      affinityLevel: prevLevel,
      isNight,
      isPartner,
      defaultExpression: isNight ? 'tired' : 'happy',
      lastLine: lastLine || undefined,
    });
    const nextSeenDialogueIds: Record<string, string[]> = {
      ...(this.state.seenDialogueIds || {}),
      [npcId]: nextSeenForNpc,
    };

    // Jika entri terpilih adalah pertanyaan / debat interaktif (punya pilihan balasan MC),
    // efek afinitas/mood/energi akan diterapkan saat pemain memilih balasan agar tidak ganda.
    if (conversation.choices && conversation.choices.length > 0) {
      this.state = {
        ...this.state,
        talkedToday: { ...this.state.talkedToday, [npcId]: true },
        seenDialogueIds: nextSeenDialogueIds,
      };
      this.markDailyGoalComplete('hangout_npc', npcId);
      this.emit();
      return {
        line: conversation.lines[0],
        affinityGain: 0,
        expression: conversation.expression,
        conversation,
      };
    }

    const nextAffinityMap = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    const rawTalkGain = ACADEMIC_CONFIG.affinityBalance.gains.talk;
    // Saat Apek (15..39), bonus afinitas saat ngobrol dikurangi sekitar setengah
    const effectiveTalkGain = isApek
      ? rawTalkGain <= 1
        ? Math.random() < 0.5
          ? 1
          : 0
        : Math.max(1, Math.floor(rawTalkGain * 0.5))
      : rawTalkGain;
    const affRes =
      effectiveTalkGain > 0
        ? this.applyAffinityDeltaWithCap(nextAffinityMap, nextGainsToday, npcId, effectiveTalkGain)
        : { applied: 0, capped: false };
    const gain = affRes.applied;
    const canGainAffinity = !affRes.capped;
    const nextScore = nextAffinityMap[npcId] || prevScore;
    const level = getAffinityLevel(nextScore);

    // 2) Contextual Banter sesuai situasi hidup pemain (peluang lebih ringan untuk NPC ber-bank khusus)
    let isContextual = false;
    let contextualLine: string | null = null;
    if (Math.random() < (hasRichBank ? 0.2 : 0.45)) {
      const partnerName = this.state.partnerNpcId
        ? getNpcById(this.state.partnerNpcId)?.name
        : undefined;
      contextualLine = pickContextualBanter(
        npcId,
        this.state,
        isNaturalRainActive(this.state),
        partnerName
      );
      if (contextualLine) {
        isContextual = true;
      }
    }

    const line = contextualLine || conversation.lines[0];
    const expression: NpcExpression = isContextual
      ? isNight
        ? 'tired'
        : isPartner
          ? 'happy'
          : 'neutral'
      : conversation.expression ||
        (isNight ? 'tired' : gain > 0 ? 'happy' : 'neutral');

    let moodGain = alreadyTalked ? 2 : 7;
    let energyGain = 0;
    let bonusText: string | undefined;

    if (!alreadyTalked && level === 'Akrab') {
      if (npcId === 'lia') {
        moodGain += 12;
        bonusText = 'Bonus Akrab Lia: Mood +12!';
      } else if (npcId === 'ferry' && this.state.hour <= 10) {
        energyGain += 12;
        bonusText = 'Bonus Akrab Ferry: Energi +12!';
      } else if (npcId === 'dinda') {
        moodGain += 8;
        bonusText = 'Bonus Akrab Dinda: Mood +8!';
      }
    }

    if (!canGainAffinity && !bonusText) {
      bonusText = `Afinitas ${npc.name} sudah maksimal hari ini (${MAX_AFFINITY_GAINS_PER_DAY}/${MAX_AFFINITY_GAINS_PER_DAY}).`;
    } else if (isApek && !bonusText) {
      bonusText = 'Badan agak apek — bonus afinitas ngobrol berkurang setengah.';
    }

    this.state = {
      ...this.state,
      mood: this.clampStat(this.state.mood + moodGain),
      energy: this.clampStat(this.state.energy + energyGain),
      talkedToday: { ...this.state.talkedToday, [npcId]: true },
      affinityGainsToday: nextGainsToday,
      affinity: nextAffinityMap,
      seenDialogueIds: isContextual ? this.state.seenDialogueIds || {} : nextSeenDialogueIds,
    };

    this.markDailyGoalComplete('hangout_npc', npcId);

    if (prevScore < 70 && nextScore >= 70) {
      soundFX.fanfare();
      this.notify(`Kamu sekarang Akrab dengan ${npc.name}! Perk aktif: ${npc.perkTitle}`, 'success');
    } else {
      soundFX.heart();
    }
    this.emit();
    return {
      line,
      affinityGain: gain,
      bonusText,
      expression,
      conversation: isContextual ? undefined : conversation,
      isContextual,
    };
  }

  public applyConversationChoiceOutcome(npcId: string, choice: ResolvedConversationChoice) {
    const npc = getNpcById(npcId);
    const prevScore = this.state.affinity[npcId] || 0;
    const nextAffinityMap = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    const currentHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const rawDelta =
      currentHygiene < 40 && choice.affinityDelta > 0
        ? Math.max(1, Math.floor(choice.affinityDelta * 0.5))
        : choice.affinityDelta;

    const affRes =
      rawDelta !== 0
        ? this.applyAffinityDeltaWithCap(nextAffinityMap, nextGainsToday, npcId, rawDelta)
        : { applied: 0, capped: false };
    const nextScore = nextAffinityMap[npcId] || prevScore;
    const nextMood = this.clampStat(this.state.mood + (choice.moodDelta || 0));
    const nextEnergy = this.clampStat(this.state.energy + (choice.energyDelta || 0));

    this.state = {
      ...this.state,
      mood: nextMood,
      energy: nextEnergy,
      affinity: nextAffinityMap,
      affinityGainsToday: nextGainsToday,
    };

    if (npc && prevScore < 70 && nextScore >= 70) {
      soundFX.fanfare();
      this.notify(`Kamu sekarang Akrab dengan ${npc.name}! Perk aktif: ${npc.perkTitle}`, 'success');
    } else if (affRes.applied > 0) {
      soundFX.heart();
    }
    this.emit();
    return {
      affinityApplied: affRes.applied,
      moodDelta: choice.moodDelta || 0,
      energyDelta: choice.energyDelta || 0,
      capped: affRes.capped,
    };
  }

  public applyMicroChoiceOutcome(npcId: string, option: MicroChoiceOption) {
    const npc = getNpcById(npcId);
    const prevScore = this.state.affinity[npcId] || 0;
    const nextAffinityMap = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    const currentHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const rawDelta =
      currentHygiene < 40 && option.affinityDelta > 0
        ? Math.max(1, Math.floor(option.affinityDelta * 0.5))
        : option.affinityDelta;

    const affRes =
      rawDelta !== 0
        ? this.applyAffinityDeltaWithCap(nextAffinityMap, nextGainsToday, npcId, rawDelta)
        : { applied: 0, capped: false };
    const nextScore = nextAffinityMap[npcId] || prevScore;
    const nextMood = this.clampStat(this.state.mood + (option.moodDelta || 0));

    this.state = {
      ...this.state,
      mood: nextMood,
      affinity: nextAffinityMap,
      affinityGainsToday: nextGainsToday,
    };

    if (npc && prevScore < 70 && nextScore >= 70) {
      soundFX.fanfare();
      this.notify(`Kamu sekarang Akrab dengan ${npc.name}! Perk aktif: ${npc.perkTitle}`, 'success');
    } else if (affRes.applied > 0) {
      soundFX.heart();
    }
    this.emit();
    return { affinityApplied: affRes.applied, moodDelta: option.moodDelta || 0 };
  }

  public getContextualBanterForDebug(npcId: string): string | null {
    const partnerName = this.state.partnerNpcId
      ? getNpcById(this.state.partnerNpcId)?.name
      : undefined;
    return pickContextualBanter(
      npcId,
      this.state,
      isNaturalRainActive(this.state),
      partnerName
    );
  }

  public getMicroChoiceForDebug(npcId: string): MicroChoiceEntry | null {
    return pickMicroChoice(npcId, this.state.appearance.gender, this.state.playerName);
  }

  public giveGiftToNpc(
    npcId: string,
    itemId: string
  ): { ok: boolean; reaction: string; gain: number; expression: NpcExpression } {
    const npc = getNpcById(npcId);
    const count = this.state.inventory[itemId] || 0;
    if (!npc || count <= 0) {
      return { ok: false, reaction: 'Kamu tidak punya item itu di tas.', gain: 0, expression: 'tired' };
    }
    if (this.state.giftedToday[npcId]) {
      return {
        ok: false,
        reaction: `Kamu sudah memberi hadiah ke ${npc.name} hari ini.`,
        gain: 0,
        expression: 'tired',
      };
    }
    const isFav = npc.favoriteGifts.includes(itemId);
    const isDurianGift = itemId === 'durian_item' || itemId === 'es_duren' || itemId === 'ketan_duren';
    if (isDurianGift && DURIAN_HATERS[npcId]) {
      soundFX.tap();
      return {
        ok: false,
        reaction: `${DURIAN_HATERS[npcId]} (${npc.name} menolak hadiah durian!)`,
        gain: 0,
        expression: 'tired',
      };
    }
    const isDurianLoverBonus = isDurianGift && DURIAN_LOVERS.has(npcId);
    const cal = this.getCalendarToday();
    const isNpcBirthdayToday = isSameCalendarDate(npc.birthday, {
      month: cal.calendarMonth,
      day: cal.calendarDay,
    });
    const birthdayBonusEligible =
      isNpcBirthdayToday &&
      (this.state.lastNpcBirthdayGiftYear?.[npcId] || 0) < cal.calendarYear;
    const rawGiftGain = isFav || isDurianLoverBonus
      ? ACADEMIC_CONFIG.affinityBalance.gains.giftFavorite + (isDurianLoverBonus && !isFav ? 4 : 0)
      : ACADEMIC_CONFIG.affinityBalance.gains.giftNormal;
    const baseGiftGain = birthdayBonusEligible ? rawGiftGain * 2 : rawGiftGain;
    const nextAff = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    const prevScore = this.state.affinity[npcId] || 0;
    const affRes = this.applyAffinityDeltaWithCap(nextAff, nextGainsToday, npcId, baseGiftGain);
    if (affRes.capped) {
      return {
        ok: false,
        reaction: `Afinitas dengan ${npc.name} sudah maksimal hari ini (${MAX_AFFINITY_GAINS_PER_DAY}/${MAX_AFFINITY_GAINS_PER_DAY}). Beri hadiah besok saja ya!`,
        gain: 0,
        expression: 'neutral',
      };
    }
    const gain = affRes.applied;
    const nextScore = nextAff[npcId] || prevScore;

    const nextInv = { ...this.state.inventory, [itemId]: count - 1 };
    if (nextInv[itemId] <= 0) delete nextInv[itemId];

    const prevDiscovered = this.state.discoveredFavoriteGifts || {};
    const prevNpcFavs = Array.isArray(prevDiscovered[npcId]) ? prevDiscovered[npcId] : [];
    const newlyDiscoveredFav = isFav && !prevNpcFavs.includes(itemId);
    const nextDiscovered = newlyDiscoveredFav
      ? { ...prevDiscovered, [npcId]: [...prevNpcFavs, itemId] }
      : prevDiscovered;

    const nextLastNpcBirthdayGiftYear = birthdayBonusEligible
      ? { ...(this.state.lastNpcBirthdayGiftYear || {}), [npcId]: cal.calendarYear }
      : this.state.lastNpcBirthdayGiftYear;

    this.state = {
      ...this.state,
      inventory: nextInv,
      mood: this.clampStat(this.state.mood + (birthdayBonusEligible ? 14 : isFav || isDurianLoverBonus ? 10 : 4)),
      giftedToday: { ...this.state.giftedToday, [npcId]: true },
      affinityGainsToday: nextGainsToday,
      affinity: nextAff,
      discoveredFavoriteGifts: nextDiscovered,
      lastNpcBirthdayGiftYear: nextLastNpcBirthdayGiftYear,
    };

    this.markDailyGoalComplete('give_gift');

    if (prevScore < 70 && nextScore >= 70) {
      soundFX.fanfare();
      this.notify(`Akrab dengan ${npc.name}! Perk aktif: ${npc.perkTitle}`, 'success');
    } else if (birthdayBonusEligible) {
      soundFX.fanfare();
      this.notify(`🎂 Kado ulang tahun untuk ${npc.name}! Bonus 2x afinitas (+${gain}).`, 'success');
    } else if (newlyDiscoveredFav) {
      soundFX.heart();
      this.notify(`Kesukaan ${npc.name} tercatat di Wasap → Kontak!`, 'success');
    } else {
      soundFX.heart();
    }
    this.emit();

    return {
      ok: true,
      gain,
      expression: isFav || isDurianLoverBonus || birthdayBonusEligible ? 'happy' : 'neutral',
      reaction: birthdayBonusEligible
        ? isFav
          ? `"Astaga! Kamu ingat ulang tahunku dan bawa kesukaanku lagi?! Makasih banget, ${this.state.playerName}!" (🎂 2x Bonus! +${gain} Afinitas${newlyDiscoveredFav ? ' • Tercatat di Kontak!' : ''})`
          : `"Wah, makasih banyak udah ingat ulang tahunku, ${this.state.playerName}! Jadi terharu nih." (🎂 2x Bonus! +${gain} Afinitas)`
        : isDurianLoverBonus
          ? `"MELTING BANGET! Durennya wangi dan legit parah! Makasih banyak, ${this.state.playerName}!" (🍈 Pecinta Duren! +${gain} Afinitas)`
          : isFav
            ? `"Wah! Kok tahu ini kesukaanku?! Terima kasih banyak ya, ${this.state.playerName}!" (+${gain} Afinitas${newlyDiscoveredFav ? ' • Tercatat di Kontak!' : ''})`
            : `"Makasih banyak hadiahnya, ${this.state.playerName}! Baik banget deh." (+${gain} Afinitas)`,
    };
  }

  public getItemPrice(item: ShopItem): number {
    let mult = 1;
    if (item.vendor === 'warteg' && (this.state.affinity.pak_joko || 0) >= 70) mult = 0.75;
    if (item.vendor === 'warkop' && (this.state.affinity.bang_den || 0) >= 70) mult = 0.75;
    if ((item.category === 'outfit' || item.category === 'furnitur') && (this.state.affinity.jessyln || 0) >= 70) {
      mult = 0.8;
    }
    // Event 2 — Hari Jadi Kota Nawasena (Bulan 2, Tgl 4): Diskon 20% otomatis
    if (
      isHutNawasenaDiscountDay(this.state.totalDaysPlayed || 1) &&
      (item.vendor === 'pasar' || item.vendor === 'toko' || item.vendor === 'warkop' || item.source === 'online')
    ) {
      mult *= 0.8;
    }
    return Math.round(item.price * mult);
  }

  public buyShopItem(
    itemId: string,
    options?: {
      online?: boolean;
      takeHome?: boolean;
      paymentMethod?: PaymentMethod;
      payWith?: WalletSource;
      locationName?: string;
    }
  ): { ok: boolean; message: string } {
    const item = PROGRESSION.shopItems.find((i) => i.id === itemId);
    if (!item) return { ok: false, message: 'Item tidak ditemukan.' };
    const isOnline = Boolean(options?.online || item.source === 'online');
    const freeWifi = hasFreeWifi(this.state.location, this.state.kosTier);
    if (options?.online && !freeWifi && this.state.internetQuota === 0) {
      return {
        ok: false,
        message: 'Kuota habis! Beli paket data dulu atau numpang WiFi di Kafe Kopi Senja.',
      };
    }
    const price = this.getItemPrice(item);

    // Resolve allowed payment method & active wallet
    const resolvedMethod: PaymentMethod = isOnline
      ? 'bank'
      : options?.paymentMethod
        ? options.paymentMethod
        : item.vendor === 'kafe' || item.vendor === 'kantin' || item.vendor === 'klinik'
          ? 'both'
          : 'cash';
    const payWallet: WalletSource =
      resolvedMethod === 'bank'
        ? 'bank'
        : resolvedMethod === 'cash'
          ? 'cash'
          : options?.payWith || 'cash';
    const locationLabel =
      options?.locationName ||
      (isOnline
        ? 'KosMart Online'
        : item.vendor === 'toko'
          ? 'Warung Madura'
          : item.vendor === 'warteg'
            ? 'Warteg Bu Dewi'
            : item.vendor === 'warkop'
              ? 'Warkop Bang Den'
              : item.vendor === 'kafe'
                ? 'Kafe Kopi Senja'
                : item.vendor === 'kantin'
                  ? 'Kantin Kantor'
                  : item.vendor === 'fotokopi'
                    ? 'Ruko Fotokopi'
                    : item.vendor === 'klinik'
                      ? 'Klinik 24 Jam'
                      : item.vendor === 'pasar' || item.source === 'pasar'
                        ? 'Pasar Tradisional'
                        : 'Toko Lokal');

    const checkWalletBalance = (needed: number): { ok: boolean; message: string } => {
      const bal = getWalletBalances(this.state);
      if (payWallet === 'cash') {
        if (bal.cash < needed) {
          soundFX.errorBuzz();
          if (resolvedMethod === 'cash') {
            return {
              ok: false,
              message: this.formatCashOnlyInsufficientMessage(needed, locationLabel),
            };
          }
          const tip = bal.bankBalance >= needed ? ' Coba pilih bayar pakai Scan QR / NawaPay!' : '';
          return {
            ok: false,
            message: `Uang tunai (Cash) tidak cukup (butuh ${formatRupiah(needed)}, Cash ${formatRupiah(bal.cash)}).${tip}`,
          };
        }
        return { ok: true, message: '' };
      }
      if (bal.bankBalance < needed) {
        soundFX.errorBuzz();
        if (resolvedMethod === 'bank') {
          return {
            ok: false,
            message: this.formatBankInsufficientMessage(needed, `beli ${item.name}`),
          };
        }
        const tip = bal.cash >= needed ? ' Coba pilih bayar pakai Cash!' : '';
        return {
          ok: false,
          message: `Saldo ATM / NawaPay tidak cukup (butuh ${formatRupiah(needed)}, Saldo ATM ${formatRupiah(bal.bankBalance)}).${tip}`,
        };
      }
      return { ok: true, message: '' };
    };

    const txLabelFor = (baseName: string): string => {
      if (isOnline) return `KosMart: ${baseName}`;
      if (payWallet === 'bank') return `${baseName} (Scan QR / NawaPay)`;
      return `${locationLabel}: ${baseName}`;
    };

    const isOnlineOutfit = item.category === 'outfit' && Boolean(item.outfitId) && isOnline;
    if (!isOnlineOutfit) {
      const balCheck = checkWalletBalance(price);
      if (!balCheck.ok) return balCheck;
    }

    const consumeOnlineQuota = () => {
      if (!options?.online || freeWifi) return;
      const nextQuota = Math.max(0, this.state.internetQuota - 5);
      this.state = { ...this.state, internetQuota: nextQuota };
      if (nextQuota <= 20) {
        this.notify(
          nextQuota === 0 ? 'Kuota habis!' : `Kuota menipis (${nextQuota}%)!`,
          'warning'
        );
      }
    };

    if (item.category === 'makanan' || item.category === 'minuman') {
      if (options?.takeHome) {
        if (this.isBagFull()) {
          soundFX.errorBuzz();
          const msg = `Tas penuh (${this.getBagUsedCount()}/${this.getBagCapacity()})! Simpan barang ke kulkas kos atau upgrade Tas di KosMart.`;
          this.notify(msg, 'warning');
          return { ok: false, message: msg };
        }
        const wp = this.buildWalletPatch(this.state, payWallet, -price, txLabelFor(item.name));
        this.state = {
          ...this.state,
          ...wp,
          inventory: {
            ...this.state.inventory,
            [item.id]: (this.state.inventory[item.id] || 0) + 1,
          },
        };
        consumeOnlineQuota();
        soundFX.coin();
        this.notify(`${item.name} dibungkus ke tas! (${this.getBagUsedCount()}/${this.getBagCapacity()})`, 'success');
        this.emit();
        return { ok: true, message: `${item.name} dibungkus!` };
      }
      const eff = item.effects || {};
      const wp = this.buildWalletPatch(this.state, payWallet, -price, txLabelFor(item.name));
      this.state = {
        ...this.state,
        ...wp,
        hunger: this.clampStat(this.state.hunger + (eff.hunger || 0)),
        energy: this.clampStat(this.state.energy + (eff.energy || 0)),
        mood: this.clampStat(this.state.mood + (eff.mood || 0)),
      };
      consumeOnlineQuota();
      this.markDailyGoalComplete('eat_meal');
      soundFX.coin();
      this.notify(`Menikmati ${item.name}!`, 'success');
      this.emit();
      return { ok: true, message: `Berhasil memesan ${item.name}!` };
    }

    if (item.category === 'hadiah' || item.category === 'bahan') {
      if (this.isBagFull()) {
        soundFX.errorBuzz();
        const msg = `Tas penuh (${this.getBagUsedCount()}/${this.getBagCapacity()})! Simpan makanan/bahan di kulkas kos, kasih hadiah ke warga, atau upgrade Tas di KosMart.`;
        this.notify(msg, 'warning');
        return { ok: false, message: msg };
      }
      const wp = this.buildWalletPatch(this.state, payWallet, -price, txLabelFor(item.name));
      this.state = {
        ...this.state,
        ...wp,
        inventory: {
          ...this.state.inventory,
          [item.id]: (this.state.inventory[item.id] || 0) + 1,
        },
      };
      consumeOnlineQuota();
      soundFX.coin();
      this.notify(
        item.category === 'bahan'
          ? `${item.name} masuk tas (${this.getBagUsedCount()}/${this.getBagCapacity()})! Bisa dimasak atau disimpan di kulkas.`
          : `${item.name} masuk ke tas (${this.getBagUsedCount()}/${this.getBagCapacity()})!`,
        'success'
      );
      this.emit();
      return { ok: true, message: `${item.name} dibeli!` };
    }

    if (item.category === 'outfit' && item.outfitId) {
      if (this.state.ownedOutfits.includes(item.outfitId)) {
        return { ok: false, message: 'Outfit ini sudah kamu miliki di lemari!' };
      }
      const isOnlineOrder = Boolean(options?.online || item.source === 'online');
      if (isOnlineOrder) {
        const pending = this.state.pendingOnlineOrders || [];
        if (pending.some((o) => o.outfitId === item.outfitId)) {
          return { ok: false, message: 'Outfit ini sedang dalam pengiriman!' };
        }
        const totalCost = price + ONLINE_SHOP_SHIPPING_FEE;
        const balCheck = checkWalletBalance(totalCost);
        if (!balCheck.ok) return balCheck;
        const nextOrder = {
          id: `order_${item.outfitId}_${Date.now()}`,
          outfitId: item.outfitId as OutfitId,
          name: item.name,
          price,
          shippingFee: ONLINE_SHOP_SHIPPING_FEE,
          orderedDay: this.state.totalDaysPlayed,
          arrivalDay: this.state.totalDaysPlayed + 1,
        };
        const wp = this.buildWalletPatch(this.state, 'bank', -totalCost, `KosMart: ${item.name}`);
        this.state = {
          ...this.state,
          ...wp,
          pendingOnlineOrders: [...pending, nextOrder],
        };
        consumeOnlineQuota();
        soundFX.coin();
        this.notify(
          `📦 "${item.name}" sedang dikirim! (Ongkir ${formatRupiah(ONLINE_SHOP_SHIPPING_FEE)}) • Tiba besok pagi.`,
          'success'
        );
        this.emit();
        return { ok: true, message: `${item.name} sedang dikirim, tiba besok pagi!` };
      }
      const wp = this.buildWalletPatch(this.state, payWallet, -price, txLabelFor(item.name));
      this.state = {
        ...this.state,
        ...wp,
        ownedOutfits: [...this.state.ownedOutfits, item.outfitId as OutfitId],
      };
      consumeOnlineQuota();
      soundFX.coin();
      this.notify(`Outfit "${item.name}" terbuka di Lemari Kos!`, 'success');
      this.emit();
      return { ok: true, message: `${item.name} tersedia di Lemari Kamar Kos!` };
    }

    if (item.category === 'furnitur' && item.furnitureType) {
      const roomKey = this.getActiveKosLocation();
      const loc = LOCATIONS[roomKey];
      const illustratedDecorMap: Record<
        string,
        { spriteKey: string; displayWidth: number; depthOffset: number; footprint?: { w: number; h: number; offsetY?: number } }
      > = {
        plant_monstera: { spriteKey: 'kos1_plant', displayWidth: 68, depthOffset: -8, footprint: { w: 36, h: 22, offsetY: -10 } },
        rug_cozy: { spriteKey: 'kos1_rug', displayWidth: 160, depthOffset: 0 },
        bookshelf: { spriteKey: 'kos1_bookshelf', displayWidth: 92, depthOffset: -12, footprint: { w: 62, h: 32, offsetY: -14 } },
        sofa_cozy: { spriteKey: 'kos3_sofa', displayWidth: 148, depthOffset: -18, footprint: { w: 88, h: 44, offsetY: -22 } },
        pc_workstation: { spriteKey: 'kos3_workstation', displayWidth: 170, depthOffset: -24, footprint: { w: 86, h: 42, offsetY: -24 } },
      };
      const illu = illustratedDecorMap[item.furnitureType];
      const interactiveMeta: Record<string, { action: string; label: string }> = {
        standing_fan: { action: 'toggle_fan', label: 'Nyalakan Kipas Angin' },
        plant_monstera: { action: 'water_plant', label: 'Siram Tanaman (+Mood)' },
        bookshelf: { action: 'toggle_lamp', label: 'Nyalakan Lampu Rak' },
        wall_clock: { action: 'check_clock', label: 'Cek Jam Dinding' },
        wall_calendar: { action: 'check_calendar', label: 'Cek Kalender Kos' },
      };
      const inter = interactiveMeta[item.furnitureType];
      const isWall = item.furnitureLayer === 'wall';
      const spawnX = isWall ? Math.round(loc.width * 0.32) : loc.spawn.x - 40;
      const spawnY = isWall ? Math.round(loc.height * 0.38) : loc.spawn.y - 30;
      const newFurn: PlacedFurniture = {
        uid: `bought_${item.furnitureType}_${Date.now()}`,
        type: item.furnitureType,
        spriteKey: illu?.spriteKey,
        displayWidth: illu?.displayWidth,
        depthOffset: illu?.depthOffset,
        x: spawnX,
        y: spawnY,
        layer: item.furnitureLayer || 'floor',
        label:
          item.furnitureLayer === 'chair_back_away'
            ? `Duduk di ${item.name}`
            : inter?.label,
        action:
          item.furnitureLayer === 'chair_back_away'
            ? 'sit'
            : inter?.action,
        seatDir: item.seatDir,
        movable: true,
        footprint: isWall
          ? undefined
          : illu
            ? illu.footprint
              ? { ...illu.footprint }
              : undefined
            : item.furnitureLayer === 'rug'
              ? undefined
              : { w: 34, h: 18 },
      };
      const wp = this.buildWalletPatch(this.state, payWallet, -price, txLabelFor(item.name));
      this.state = {
        ...this.state,
        ...wp,
        mood: this.clampStat(this.state.mood + 10),
        ownedFurnitureTypes: [...this.state.ownedFurnitureTypes, item.furnitureType],
        roomFurniture: {
          ...this.state.roomFurniture,
          [roomKey]: [...this.state.roomFurniture[roomKey], newFurn],
        },
      };
      consumeOnlineQuota();
      soundFX.coin();
      this.notify(`${item.name} dipasang di kamarmu! Gunakan Mode Dekor untuk memindahkan.`, 'success');
      this.emit('furniture');
      return { ok: true, message: `${item.name} sudah masuk ke kamarmu!` };
    }

    return { ok: false, message: 'Tidak dapat membeli item.' };
  }

  public redeemSupporterCode(rawCode: string): { ok: boolean; message: string } {
    const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      return { ok: false, message: 'Masukkan kode redeem terlebih dahulu.' };
    }
    const redeemed = this.state.redeemedCodes || [];
    if (redeemed.includes(code)) {
      return { ok: false, message: `Kode "${code}" sudah pernah ditukarkan di save ini.` };
    }

    const catalog: Record<
      string,
      { money: number; mood?: number; itemId?: string; itemQty?: number; label: string }
    > = {
      NAWASENA: {
        money: 100000,
        itemId: 'kopi_arabika',
        itemQty: 1,
        label: '+Rp100.000 & 1× Biji Kopi Arabika Nusantara',
      },
      ANAKKOS: {
        money: 50000,
        itemId: 'cemilan_gorengan',
        itemQty: 2,
        label: '+Rp50.000 & 2× Sekotak Gorengan Hangat',
      },
      KOPIHANGAT: {
        money: 75000,
        itemId: 'kue_artisan',
        itemQty: 1,
        label: '+Rp75.000 & 1× Kue Artisan Kotak',
      },
      SUPPORTER: {
        money: 150000,
        mood: 20,
        label: '+Rp150.000 & +20 Mood',
      },
    };

    const reward = catalog[code];
    if (!reward) {
      return { ok: false, message: 'Kode tidak valid. Cek lagi ejaan kode Supporter-mu ya!' };
    }

    const nextInv = { ...this.state.inventory };
    if (reward.itemId && reward.itemQty) {
      nextInv[reward.itemId] = (nextInv[reward.itemId] || 0) + reward.itemQty;
    }

    const wp = this.buildWalletPatch(this.state, 'bank', reward.money, `Kode Redeem ${code}`);
    this.state = {
      ...this.state,
      ...wp,
      mood: reward.mood ? this.clampStat(this.state.mood + reward.mood) : this.state.mood,
      inventory: nextInv,
      redeemedCodes: [...redeemed, code],
    };
    soundFX.coin();
    this.notify(`🎁 Kode ${code} berhasil ditukar! (${reward.label})`, 'success');
    this.emit();
    this.saveToStorage();
    return { ok: true, message: `Berhasil! Hadiah diterima: ${reward.label}.` };
  }

  public buyUtilityTopup(
    itemId: UtilityTopupId,
    viaSmartphone = false
  ): { ok: boolean; message: string } {
    const item = UTILITY_TOPUP_ITEMS.find((u) => u.id === itemId);
    if (!item) return { ok: false, message: 'Paket tidak ditemukan.' };
    if (item.kind === 'electricity' && hasIncludedElectricity(this.state.kosTier)) {
      return { ok: false, message: 'Listrik sudah termasuk (Included) di Cave!' };
    }

    const totalCost = viaSmartphone
      ? item.price + SMARTPHONE_UTILITY_ADMIN_FEE
      : getMaduraUtilityPrice(item.price);
    const payWallet: WalletSource = viaSmartphone ? 'bank' : 'cash';

    if (viaSmartphone) {
      if (this.getBankBalance() < totalCost) {
        soundFX.errorBuzz();
        return {
          ok: false,
          message: this.formatBankInsufficientMessage(totalCost, `beli ${item.name} lewat HP`),
        };
      }
    } else if (this.getCash() < totalCost) {
      soundFX.errorBuzz();
      return {
        ok: false,
        message: this.formatCashOnlyInsufficientMessage(totalCost, 'Warung Madura', {
          suggestHpUtility: true,
          hpUtilityCost: item.price + SMARTPHONE_UTILITY_ADMIN_FEE,
        }),
      };
    }

    const txLabel = viaSmartphone ? `M-Banking: ${item.name}` : `Warung Madura: ${item.name}`;
    const wp = this.buildWalletPatch(this.state, payWallet, -totalCost, txLabel);

    if (item.kind === 'internet') {
      const nextQuota = Math.min(100, (this.state.internetQuota ?? 0) + item.amount);
      this.state = {
        ...this.state,
        ...wp,
        internetQuota: nextQuota,
      };
      soundFX.coin();
      const msg = `${item.name} aktif! Kuota Internet sekarang ${nextQuota}%.`;
      this.notify(msg, 'success');
      this.emit();
      return { ok: true, message: msg };
    }

    const nextToken = Math.min(100, (this.state.electricityToken ?? 0) + item.amount);
    this.state = {
      ...this.state,
      ...wp,
      electricityToken: nextToken,
    };
    soundFX.coin();
    const msg = `${item.name} berhasil diisi! Token Listrik sekarang ${nextToken}%.`;
    this.notify(msg, 'success');
    this.emit('time');
    return { ok: true, message: msg };
  }

  public upgradeKosTier(targetTier: KosTier): { ok: boolean; message: string } {
    if (targetTier === this.state.kosTier) {
      return { ok: false, message: 'Kamu sudah menempati kos ini.' };
    }
    const cfg = PROGRESSION.kosTiers.find((k) => k.tier === targetTier);
    if (!cfg) return { ok: false, message: 'Tier kos tidak valid.' };
    const isMovingBack = targetTier < this.state.kosTier;
    if (targetTier === 3 && !this.state.graduated) {
      return { ok: false, message: 'Cave (Tier 3) terbuka setelah lulus kuliah (Fase 3)!' };
    }
    const fee = isMovingBack ? 0 : cfg.moveInCost;
    if (fee > 0 && this.getBankBalance() < fee) {
      return {
        ok: false,
        message: this.formatBankInsufficientMessage(fee, `pindah ke ${cfg.name}`),
      };
    }

    const nextPhase = isMovingBack
      ? this.state.phase
      : (Math.max(this.state.phase, targetTier === 2 ? 2 : 3) as 1 | 2 | 3);
    const wp =
      fee > 0
        ? this.buildWalletPatch(this.state, 'bank', -fee, `Pindah Kos: ${cfg.name}`)
        : {};
    this.state = {
      ...this.state,
      ...wp,
      kosTier: targetTier,
      phase: nextPhase,
      mood: isMovingBack ? this.clampStat(this.state.mood + 10) : 100,
      location: cfg.locationId,
      electricityToken: hasIncludedElectricity(targetTier) ? 100 : this.state.electricityToken,
    };
    this.pendingSpawn = null;
    soundFX.fanfare();
    this.notify(
      isMovingBack
        ? `Berhasil pindah kembali ke ${cfg.name}!`
        : `Selamat pindah ke ${cfg.name}!`,
      'success'
    );
    this.pushWasapMessage({
      npcId: 'bu_retno',
      sender: 'npc',
      text: isMovingBack
        ? targetTier === 1
          ? `Alhamdulillah, balik ngekos lagi di sini ya, ${this.state.playerName}! Kamarmu selalu Ibu siapin buat kamu.`
          : `Oh kamu pindah ke ${cfg.name} ya, ${this.state.playerName}? Semoga makin betah ya, Nak!`
        : `Wah selamat menempati ${cfg.name}, ${this.state.playerName}! Ibu ikut bangga lihat kemajuanmu!`,
    });
    this.emit('location');
    return { ok: true, message: `Berhasil pindah ke ${cfg.name}!` };
  }

  public upgradeBed(targetLevel: UpgradeLevel): { ok: boolean; message: string } {
    if (targetLevel <= this.state.bedLevel) {
      return { ok: false, message: 'Kamu sudah memiliki kasur level ini atau lebih tinggi.' };
    }
    const cfg = PROGRESSION.bedUpgrades.find((b) => b.level === targetLevel);
    if (!cfg) return { ok: false, message: 'Upgrade kasur tidak ditemukan.' };
    const price = this.getUpgradePrice(cfg);
    if (this.getBankBalance() < price) {
      return { ok: false, message: this.formatBankInsufficientMessage(price, `beli ${cfg.name}`) };
    }
    const wp = this.buildWalletPatch(this.state, 'bank', -price, `KosMart: ${cfg.name}`);
    this.state = {
      ...this.state,
      ...wp,
      bedLevel: targetLevel,
      mood: this.clampStat(this.state.mood + 15),
    };
    soundFX.fanfare();
    this.notify(`${cfg.name} langsung terpasang di kamar kosmu!`, 'success');
    this.emit('furniture');
    return { ok: true, message: `${cfg.name} terpasang!` };
  }

  public upgradeLaptop(targetLevel: UpgradeLevel): { ok: boolean; message: string } {
    if (targetLevel <= this.state.laptopLevel) {
      return { ok: false, message: 'Kamu sudah memiliki laptop level ini atau lebih tinggi.' };
    }
    const cfg = PROGRESSION.laptopUpgrades.find((l) => l.level === targetLevel);
    if (!cfg) return { ok: false, message: 'Upgrade laptop tidak ditemukan.' };
    const price = this.getUpgradePrice(cfg);
    if (this.getBankBalance() < price) {
      return { ok: false, message: this.formatBankInsufficientMessage(price, `beli ${cfg.name}`) };
    }
    const wp = this.buildWalletPatch(this.state, 'bank', -price, `KosMart: ${cfg.name}`);
    this.state = {
      ...this.state,
      ...wp,
      laptopLevel: targetLevel,
      mood: this.clampStat(this.state.mood + 15),
    };
    soundFX.fanfare();
    this.notify(`${cfg.name} sudah terpasang di meja belajarmu!`, 'success');
    this.emit('furniture');
    return { ok: true, message: `${cfg.name} terpasang!` };
  }

  public moveRoomFurniture(roomKey: 'kos_tier1' | 'kos_tier2' | 'kos_tier3', uid: string, x: number, y: number) {
    const list = this.state.roomFurniture[roomKey].map((f) =>
      f.uid === uid ? { ...f, x: Math.round(x), y: Math.round(y) } : f
    );
    this.state = {
      ...this.state,
      roomFurniture: {
        ...this.state.roomFurniture,
        [roomKey]: list,
      },
    };
    this.saveToStorage();
  }

  public flipRoomFurniture(roomKey: 'kos_tier1' | 'kos_tier2' | 'kos_tier3', uid: string, flipX?: boolean) {
    const list = this.state.roomFurniture[roomKey].map((f) =>
      f.uid === uid ? { ...f, flipX: flipX !== undefined ? flipX : !f.flipX } : f
    );
    this.state = {
      ...this.state,
      roomFurniture: {
        ...this.state.roomFurniture,
        [roomKey]: list,
      },
    };
    this.saveToStorage();
  }

  public storeRoomFurniture(roomKey: 'kos_tier1' | 'kos_tier2' | 'kos_tier3', uid: string, displayName?: string) {
    const current = this.state.roomFurniture[roomKey] || [];
    const target = current.find((f) => f.uid === uid);
    if (!target || !target.movable) return;
    const nextRoomList = current.filter((f) => f.uid !== uid);
    const prevStored = this.state.storedFurniture || [];
    const nextStored = [...prevStored.filter((f) => f.uid !== uid), { ...target }];
    this.state = {
      ...this.state,
      roomFurniture: {
        ...this.state.roomFurniture,
        [roomKey]: nextRoomList,
      },
      storedFurniture: nextStored,
    };
    soundFX.tap();
    this.notify(`${displayName || 'Perabotan'} disimpan ke Kardus 📦`, 'info');
    this.emit('furniture');
  }

  public placeStoredFurniture(roomKey: 'kos_tier1' | 'kos_tier2' | 'kos_tier3', uid: string, displayName?: string) {
    const prevStored = this.state.storedFurniture || [];
    const target = prevStored.find((f) => f.uid === uid);
    if (!target) return;
    const loc = LOCATIONS[roomKey];
    const isWall = target.layer === 'wall';
    const placed: PlacedFurniture = {
      ...target,
      x: isWall ? Math.round(loc.width * 0.32) : Math.round(loc.spawn.x - 35),
      y: isWall ? Math.round(loc.height * 0.38) : Math.round(loc.spawn.y - 45),
    };
    const nextStored = prevStored.filter((f) => f.uid !== uid);
    const current = this.state.roomFurniture[roomKey] || [];
    this.state = {
      ...this.state,
      roomFurniture: {
        ...this.state.roomFurniture,
        [roomKey]: [...current.filter((f) => f.uid !== uid), placed],
      },
      storedFurniture: nextStored,
    };
    soundFX.tap();
    this.notify(`${displayName || 'Perabotan'} dikeluarkan ke kamar! Geser di Mode Dekor.`, 'success');
    this.emit('furniture');
  }

  public resetRoomLayout(roomKey: 'kos_tier1' | 'kos_tier2' | 'kos_tier3') {
    const loc = LOCATIONS[roomKey];
    const freshBuiltins = loc.defaultFurniture.map((f) => ({
      ...f,
      footprint: f.footprint ? { ...f.footprint } : undefined,
      extraFootprints: f.extraFootprints ? f.extraFootprints.map((ef) => ({ ...ef })) : undefined,
    }));
    const builtinUidSet = new Set(freshBuiltins.map((f) => f.uid));
    const currentBought = (this.state.roomFurniture[roomKey] || []).filter((f) =>
      f.uid.startsWith('bought_')
    );
    // Return any built-in items that were tucked into storage back to their default room positions
    const nextStored = (this.state.storedFurniture || []).filter(
      (f) => !builtinUidSet.has(f.uid)
    );
    this.state = {
      ...this.state,
      roomFurniture: {
        ...this.state.roomFurniture,
        [roomKey]: [...freshBuiltins, ...currentBought],
      },
      storedFurniture: nextStored,
    };
    soundFX.tap();
    this.notify('Tata letak kamar dirapikan ke posisi default! ✨', 'success');
    this.emit('furniture');
  }

  public toggleRoomFan() {
    const nextOn = !this.state.roomFanOn;
    this.state = {
      ...this.state,
      roomFanOn: nextOn,
      mood: nextOn ? this.clampStat(this.state.mood + 1) : this.state.mood,
    };
    soundFX.tap();
    this.notify(
      nextOn
        ? 'Kipas angin menyala — kamar jadi adem! 🌀'
        : 'Kipas angin dimatikan (hemat listrik).',
      nextOn ? 'success' : 'info'
    );
    this.emit('furniture');
  }

  public toggleRoomLamp() {
    const nextOn = !this.state.roomLampOn;
    this.state = {
      ...this.state,
      roomLampOn: nextOn,
    };
    soundFX.tap();
    this.notify(
      nextOn
        ? 'Lampu rak dinyalakan — suasana kamar makin hangat! 💡'
        : 'Lampu rak dimatikan.',
      'info'
    );
    this.emit('furniture');
  }

  public waterRoomPlant() {
    const today = this.state.totalDaysPlayed || 1;
    if (this.state.plantWateredDay === today) {
      soundFX.tap();
      this.notify('Tanaman sudah disiram hari ini, daunnya masih segar! 🌿', 'info');
      return;
    }
    this.state = {
      ...this.state,
      plantWateredDay: today,
      mood: this.clampStat(this.state.mood + 5),
    };
    soundFX.tap();
    this.notify('Tanaman selesai disiram! Kamar terasa segar (+5 Mood 💧)', 'success');
    this.emit('furniture');
  }

  public buyPasarItem(item: {
    id: string;
    name: string;
    price: number;
    kind: 'inventory' | 'meal' | 'cupang' | 'minifan' | 'hygiene' | 'mood' | 'furniture' | 'outfit';
    hunger?: number;
    energy?: number;
    mood?: number;
    hygiene?: number;
    outfitId?: OutfitId;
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
  }): { ok: boolean; message: string } {
    if (this.getCash() < item.price) {
      soundFX.errorBuzz();
      const msg = this.formatCashOnlyInsufficientMessage(item.price, 'Pasar Tradisional');
      this.notify(msg, 'warning');
      return { ok: false, message: msg };
    }
    if (item.kind === 'cupang' && this.state.hasCupang) {
      this.notify('Kamu sudah punya Ikan Cupang di kamar kos! 🐟', 'info');
      return { ok: false, message: 'Sudah punya Ikan Cupang!' };
    }
    if (item.kind === 'minifan' && this.state.hasMiniFan) {
      this.notify('Kamu sudah punya Kipas Angin anti-nyamuk di kamar! 🌀', 'info');
      return { ok: false, message: 'Sudah punya Kipas!' };
    }
    if (item.kind === 'outfit' && item.outfitId && this.state.ownedOutfits.includes(item.outfitId)) {
      this.notify('Outfit ini sudah ada di lemari kosanmu!', 'info');
      return { ok: false, message: 'Sudah dimiliki!' };
    }

    if (item.kind === 'inventory' && this.isBagFull()) {
      soundFX.errorBuzz();
      const msg = `Tas penuh (${this.getBagUsedCount()}/${this.getBagCapacity()})! Kosongkan tas dulu atau upgrade Tas di KosMart.`;
      this.notify(msg, 'warning');
      return { ok: false, message: msg };
    }

    const nextInv = { ...(this.state.inventory || {}) };
    if (item.kind === 'inventory') {
      nextInv[item.id] = (nextInv[item.id] || 0) + 1;
    }

    const nextOwnedOutfits =
      item.kind === 'outfit' && item.outfitId
        ? Array.from(new Set([...this.state.ownedOutfits, item.outfitId]))
        : this.state.ownedOutfits;

    let nextRoomFurniture = this.state.roomFurniture;
    const roomKey = this.getActiveKosLocation();
    const roomLoc = LOCATIONS[roomKey];
    const baseSpawnX = roomLoc ? Math.round(roomLoc.spawn.x - 24) : 340;
    const baseSpawnY = roomLoc ? Math.round(roomLoc.spawn.y - 34) : 470;
    if (item.kind === 'furniture' && item.furniture) {
      const existingList = this.state.roomFurniture[roomKey] || [];
      const offsetIdx = existingList.length % 4;
      const newFurn: PlacedFurniture = {
        uid: `bought_${item.id}_${Date.now()}`,
        type: item.furniture.type,
        spriteKey: item.furniture.spriteKey,
        displayWidth: item.furniture.displayWidth,
        depthOffset: item.furniture.depthOffset,
        x: baseSpawnX + (offsetIdx - 1) * 24,
        y: baseSpawnY + (offsetIdx - 1) * 16,
        layer: item.furniture.layer,
        label: item.furniture.label,
        action: item.furniture.action,
        movable: true,
        footprint: item.furniture.footprint,
      };
      nextRoomFurniture = {
        ...this.state.roomFurniture,
        [roomKey]: [...existingList, newFurn],
      };
    } else if (item.kind === 'minifan') {
      const existingList = this.state.roomFurniture[roomKey] || [];
      const hasFanSprite = existingList.some((f) => f.type === 'standing_fan');
      if (!hasFanSprite) {
        const fanFurn: PlacedFurniture = {
          uid: `bought_loak_kipas_${Date.now()}`,
          type: 'standing_fan',
          spriteKey: 'kos1_fan',
          displayWidth: 74,
          depthOffset: -8,
          x: baseSpawnX + 36,
          y: baseSpawnY + 8,
          layer: 'floor',
          label: 'Kipas Angin Vintage',
          action: 'toggle_fan',
          movable: true,
          footprint: { w: 42, h: 28, offsetY: -8 },
        };
        nextRoomFurniture = {
          ...this.state.roomFurniture,
          [roomKey]: [...existingList, fanFurn],
        };
      }
    }

    const wp = this.buildWalletPatch(this.state, 'cash', -item.price, `Pasar: ${item.name}`);
    this.state = {
      ...this.state,
      ...wp,
      inventory: nextInv,
      ownedOutfits: nextOwnedOutfits,
      roomFurniture: nextRoomFurniture,
      hunger: this.clampStat(this.state.hunger + (item.hunger || 0)),
      energy: this.clampStat(this.state.energy + (item.energy || 0)),
      mood: this.clampStat(this.state.mood + (item.mood || 0)),
      hygiene: this.clampStat((this.state.hygiene ?? 100) + (item.hygiene || 0)),
      hasCupang: item.kind === 'cupang' ? true : this.state.hasCupang,
      hasMiniFan: item.kind === 'minifan' ? true : this.state.hasMiniFan,
    };

    soundFX.coin();
    const msg =
      item.kind === 'cupang'
        ? `${item.name} sekarang menghuni meja Kamar Kosmu! 🐟`
        : item.kind === 'minifan'
          ? `${item.name} terpasang di Kamar Kos — nyamuk malam berkurang! 🌀`
          : item.kind === 'furniture'
            ? `${item.name} sudah dipasang di Kamar Kos! Geser & atur di Mode Dekor ✨`
            : item.kind === 'outfit'
              ? `${item.name} masuk ke Lemari Kamar Kosmu! 👕`
              : item.kind === 'inventory'
                ? `${item.name} masuk ke tas belanja!`
                : `Membeli ${item.name}!`;
    this.notify(msg, 'success');
    this.emit('furniture');
    return { ok: true, message: msg };
  }

  // ============================================================================
  // BATCH C+: CAMPUS CURFEW, WEEKLY ASSIGNMENTS, UKT, THESIS (CG4B), SP/DO, ENDING
  // ============================================================================

  private checkCampusCurfew(s: GameState) {
    if (!s.started || !isInsideCampusBuilding(s.location)) return;
    const cfg = ACADEMIC_CONFIG.campusCurfew;
    if (s.hour >= cfg.labCloseHour) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sak-campus-curfew-22'));
      }
      return;
    }
    if (
      s.hour === cfg.warningHour &&
      s.minute >= cfg.warningMinute &&
      s.campusWarningShownDay !== s.totalDaysPlayed
    ) {
      this.state = { ...this.state, campusWarningShownDay: s.totalDaysPlayed };
      this.notify(cfg.warningMessage, 'warning');
    }
  }

  public readManualNotesInRoom(): { ok: boolean; message: string } {
    if (this.state.energy < 10) {
      return { ok: false, message: 'Energi kurang untuk membaca catatan. Istirahat dulu ya!' };
    }
    const gain = ACADEMIC_CONFIG.weeklyAssignments.manualNotesProgress;
    const curProg = this.state.weeklyAssignmentProgress || 0;
    const nextProg = Math.min(100, curProg + gain);
    const justCompleted =
      !this.state.graduated &&
      !this.state.nonDegreeTrack &&
      !this.state.weeklyAssignmentCompleted &&
      nextProg >= 100;

    let nextIpk = this.state.ipk;
    let extraMood = 0;
    if (justCompleted) {
      if (this.state.grades.length > 0) {
        nextIpk = Math.min(4.0, Number((nextIpk + ACADEMIC_CONFIG.weeklyAssignments.completedRewardIpk).toFixed(2)));
      }
      extraMood = ACADEMIC_CONFIG.weeklyAssignments.completedRewardMood;
    }

    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy - 10),
      hunger: this.clampStat(this.state.hunger - 5),
      mood: this.clampStat(this.state.mood + 2 + extraMood),
      ipk: nextIpk,
      weeklyAssignmentProgress: nextProg,
      weeklyAssignmentCompleted: Boolean(this.state.weeklyAssignmentCompleted || justCompleted),
    };
    this.advanceTime(1, { skipDecay: true });
    this.markDailyGoalComplete('study');
    soundFX.pop();
    const msg = justCompleted
      ? `Catatan manual selesai — Tugas Mingguan tuntas 100%! (+0,05 IPK, Mood +${extraMood})`
      : `Baca Catatan Manual selesai (+${gain}% Tugas Mingguan, total ${nextProg}%). Untuk progres penuh (+35%), gunakan Lab Komputer Kampus atau beli Laptop Bekas di KosMart!`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public workOnWeeklyAssignment(
    source: 'room' | 'lab',
    requestedHours = 2
  ): {
    ok: boolean;
    message: string;
    curfewTriggered?: boolean;
    completedNow?: boolean;
    partialSaved?: boolean;
  } {
    const closeHour = ACADEMIC_CONFIG.campusCurfew.labCloseHour;
    const curMinutes = this.state.hour * 60 + this.state.minute;
    const remainingMinutesBeforeClose = Math.max(0, closeHour * 60 - curMinutes);

    if (source === 'lab' && remainingMinutesBeforeClose <= 0) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sak-campus-curfew-22'));
      }
      return {
        ok: false,
        curfewTriggered: true,
        message: 'Lab Komputer tutup pukul 22:00! Kang Igap meminta mahasiswa segera pulang.',
      };
    }

    if (source === 'room') {
      if (this.state.laptopLevel < 1) {
        return {
          ok: false,
          message: `Belum punya laptop di kamar kos! Gunakan Lab Komputer Kampus atau beli Laptop Bekas (${formatRupiah(ACADEMIC_CONFIG.laptopPurchase.lv1Price)}) di KosMart.`,
        };
      }
      const inTimedKos = this.state.location === 'kos_tier1' || this.state.location === 'kos_tier2';
      if (inTimedKos && !hasIncludedElectricity(this.state.kosTier) && this.state.electricityToken === 0) {
        return { ok: false, message: 'Listrik kamar habis! Isi token dulu di Warung Madura atau lewat HP.' };
      }
      if (!hasFreeWifi(this.state.location, this.state.kosTier) && this.state.internetQuota === 0) {
        return { ok: false, message: 'Kuota habis! Beli paket data dulu atau nugas gratis di Lab Komputer Kampus.' };
      }
    }

    const clampedReqHours = Math.max(1, Math.min(4, Math.round(requestedHours)));
    const requestedMinutes = clampedReqHours * 60;
    const hitCurfew = source === 'lab' && requestedMinutes >= remainingMinutesBeforeClose;
    const actualMinutes =
      source === 'lab' ? Math.min(requestedMinutes, remainingMinutesBeforeClose) : requestedMinutes;
    const actualHours = actualMinutes / 60;

    const wa = ACADEMIC_CONFIG.weeklyAssignments;
    const energyPerHour =
      source === 'lab'
        ? wa.energyCostPerHourLab || 7
        : this.state.laptopLevel >= 3
          ? 5
          : this.state.laptopLevel === 2
            ? 6
            : 8;
    const energyCost = Math.max(4, Math.round(energyPerHour * actualHours));
    if (this.state.energy < energyCost) {
      return {
        ok: false,
        message: `Energi kurang untuk ${clampedReqHours} jam (butuh minimal ${energyCost} Energi). Coba pilih durasi lebih singkat atau istirahat dulu!`,
      };
    }

    const bonusMap = wa.laptopBonusProgress as Record<string, number>;
    const laptopBonusPerHour = source === 'room' ? (bonusMap[String(this.state.laptopLevel)] || 0) : 0;
    const ratePerHour = (wa.progressPerHour || 10) + laptopBonusPerHour;
    const gain = Math.max(1, Math.round(ratePerHour * actualHours));
    const prevProg = this.state.weeklyAssignmentProgress || 0;
    const nextProg = Math.min(wa.targetProgress, prevProg + gain);
    const justCompleted = !this.state.weeklyAssignmentCompleted && nextProg >= wa.targetProgress;

    const freeWifi = source === 'lab' || hasFreeWifi(this.state.location, this.state.kosTier);
    const quotaCost = freeWifi ? 0 : Math.max(2, Math.round(wa.quotaCostPerSession * actualHours));
    const nextQuota = Math.max(0, this.state.internetQuota - quotaCost);
    const hungerCost = Math.max(3, Math.round(4 * actualHours));

    let nextIpk = this.state.ipk;
    let bonusMood = Math.max(1, Math.round((source === 'lab' ? 2 : 1.5) * actualHours));
    if (justCompleted) {
      if (this.state.grades.length > 0) {
        nextIpk = Math.min(4.0, Number((nextIpk + wa.completedRewardIpk).toFixed(2)));
      }
      bonusMood += wa.completedRewardMood;
    }

    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy - energyCost),
      hunger: this.clampStat(this.state.hunger - hungerCost),
      mood: this.clampStat(this.state.mood + bonusMood),
      internetQuota: nextQuota,
      ipk: nextIpk,
      weeklyAssignmentProgress: nextProg,
      weeklyAssignmentCompleted: Boolean(this.state.weeklyAssignmentCompleted || justCompleted),
    };

    if (hitCurfew) {
      // Stop strictly at 22:00, save partial progress, and trigger Kang Igap curfew (unless player fainted to Klinik)!
      this.state = { ...this.state, hour: closeHour, minute: 0 };
      this.resetRealtimeAccumulators();
      this.markDailyGoalComplete('study');
      const collapsed = this.state.energy <= 0 || this.state.hunger <= 0;
      if (collapsed) {
        this.emit('time');
        return {
          ok: true,
          message: 'Kamu kelelahan saat mengerjakan tugas di Lab dan dibawa ke Klinik 24 Jam.',
          partialSaved: true,
          completedNow: justCompleted,
        };
      }
      soundFX.pop();
      const partialMsg = `Sudah pukul 22:00! Progres sebagian (+${gain}% → ${nextProg}%) berhasil disimpan sebelum Lab ditutup.`;
      this.notify(partialMsg, 'warning');
      this.emit('time');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sak-campus-curfew-22'));
      }
      return {
        ok: true,
        message: partialMsg,
        curfewTriggered: true,
        partialSaved: true,
        completedNow: justCompleted,
      };
    }

    this.advanceTime(actualHours, { skipDecay: true });
    this.markDailyGoalComplete('study');
    soundFX.fanfare();
    const locNote = source === 'lab' ? 'di Lab Komputer (Gratis Kuota & Token)' : 'di Laptop Kos';
    const msg = justCompleted
      ? `Tugas Mingguan selesai 100% (${clampedReqHours} jam ${locNote})! IPK +${wa.completedRewardIpk.toFixed(2)} & Mood +${bonusMood}.`
      : `Tugas Mingguan +${gain}% → ${nextProg}% (${clampedReqHours} jam ${locNote})!`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg, completedNow: justCompleted };
  }

  public payUkt(mode: 'full' | 'installment'): { ok: boolean; message: string } {
    const due = this.state.uktDueAmount || 0;
    if (due <= 0) {
      return { ok: false, message: 'Tidak ada tagihan UKT aktif saat ini.' };
    }
    const payAmount =
      mode === 'full' ? due : Math.min(due, ACADEMIC_CONFIG.ukt.minInstallment);
    if (this.getBankBalance() < payAmount) {
      return {
        ok: false,
        message: this.formatBankInsufficientMessage(payAmount, 'bayar UKT kuliah'),
      };
    }
    const remaining = Math.max(0, due - payAmount);
    const wp = this.buildWalletPatch(
      this.state,
      'bank',
      -payAmount,
      remaining === 0 ? 'Bayar UKT Kampus (Lunas)' : 'Cicilan UKT Kampus'
    );
    this.state = {
      ...this.state,
      ...wp,
      uktDueAmount: remaining,
      uktOverdueCycles: remaining === 0 ? 0 : this.state.uktOverdueCycles,
      mood: this.clampStat(this.state.mood + (remaining === 0 ? 8 : 3)),
    };
    soundFX.coin();
    const msg =
      remaining === 0
        ? `UKT LUNAS sebesar ${formatRupiah(payAmount)}! Status keuangan akademik aman.`
        : `Cicilan UKT ${formatRupiah(payAmount)} diterima! Sisa tagihan: ${formatRupiah(remaining)}.`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public workOnThesis(
    source: 'room' | 'lab',
    requestedHours = 2
  ): {
    ok: boolean;
    message: string;
    shouldTriggerCg4b?: boolean;
    curfewTriggered?: boolean;
    partialSaved?: boolean;
  } {
    if (this.state.graduated || !this.state.thesisStage || this.state.thesisStage === 'locked') {
      return { ok: false, message: 'Skripsi baru terbuka saat memasuki Semester 8 (56 pertemuan).' };
    }
    const closeHour = ACADEMIC_CONFIG.campusCurfew.labCloseHour;
    const curMinutes = this.state.hour * 60 + this.state.minute;
    const remainingMinutesBeforeClose = Math.max(0, closeHour * 60 - curMinutes);

    if (source === 'lab' && remainingMinutesBeforeClose <= 0) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sak-campus-curfew-22'));
      }
      return {
        ok: false,
        curfewTriggered: true,
        message: 'Lab Komputer tutup pukul 22:00! Lanjutkan revisi di kamar kos atau besok ya.',
      };
    }
    if (source === 'room') {
      if (this.state.laptopLevel < 1) {
        return {
          ok: false,
          message: 'Butuh Laptop minimal Lv. 1 untuk mengerjakan Skripsi dari kamar kos.',
        };
      }
      const inTimedKos = this.state.location === 'kos_tier1' || this.state.location === 'kos_tier2';
      if (inTimedKos && !hasIncludedElectricity(this.state.kosTier) && this.state.electricityToken === 0) {
        return { ok: false, message: 'Listrik kamar habis! Isi token dulu sebelum ngerjain Skripsi.' };
      }
    }

    const clampedReqHours = Math.max(1, Math.min(4, Math.round(requestedHours)));
    const requestedMinutes = clampedReqHours * 60;
    const hitCurfew = source === 'lab' && requestedMinutes >= remainingMinutesBeforeClose;
    const actualMinutes =
      source === 'lab' ? Math.min(requestedMinutes, remainingMinutesBeforeClose) : requestedMinutes;
    const actualHours = actualMinutes / 60;

    const energyCost = Math.max(6, Math.round(8 * actualHours));
    if (this.state.energy < energyCost) {
      return { ok: false, message: `Energi kurang untuk menyusun Skripsi (butuh minimal ${energyCost}).` };
    }

    const th = ACADEMIC_CONFIG.thesis;
    const laptopExtraPerHour = source === 'room' ? (this.state.laptopLevel >= 3 ? 4 : this.state.laptopLevel === 2 ? 2 : 0) : 0;
    const gainPerHour = 10 + laptopExtraPerHour;
    const gain = Math.max(1, Math.round(gainPerHour * actualHours));
    const prevStage = this.state.thesisStage;
    const nextProg = Math.min(th.targetProgress, (this.state.thesisProgress || 0) + gain);
    const nextStage = getThesisStageFromProgress(nextProg);

    const isLateNightRoom =
      source === 'room' &&
      (this.state.hour >= th.lateNightStartHour || this.state.hour < th.lateNightEndHour);
    const enteredRevisi = prevStage !== th.lateNightTriggerStage && nextStage === th.lateNightTriggerStage;
    const shouldTriggerCg4b =
      !this.state.hasSeenThesisLateNightCg &&
      !this.state.storyFlags?.seen_cg4b_thesis_late_night &&
      (enteredRevisi || isLateNightRoom);

    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy - energyCost),
      hunger: this.clampStat(this.state.hunger - Math.max(4, Math.round(5 * actualHours))),
      mood: this.clampStat(this.state.mood + 2),
      thesisProgress: nextProg,
      thesisStage: nextStage,
    };

    const collapsedDuringThesis = this.state.energy <= 0 || this.state.hunger <= 0;

    if (hitCurfew) {
      this.state = { ...this.state, hour: closeHour, minute: 0 };
      this.resetRealtimeAccumulators();
      if (collapsedDuringThesis) {
        this.emit('time');
        return {
          ok: true,
          message: 'Kamu kelelahan saat mengerjakan Skripsi di Lab dan dibawa ke Klinik 24 Jam.',
          partialSaved: true,
        };
      }
      soundFX.pop();
      const partialMsg = `Sudah pukul 22:00! Progres sebagian Skripsi (+${gain}% → ${nextProg}%) berhasil disimpan sebelum Lab ditutup.`;
      this.notify(partialMsg, 'warning');
      this.emit('time');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sak-campus-curfew-22'));
      }
      return { ok: true, message: partialMsg, curfewTriggered: true, partialSaved: true };
    }

    if (collapsedDuringThesis) {
      this.emit();
      return {
        ok: true,
        message: 'Kamu kelelahan saat mengerjakan Skripsi dan dibawa ke Klinik 24 Jam.',
        shouldTriggerCg4b: false,
      };
    }

    this.advanceTime(actualHours, { skipDecay: true });
    const collapsedAfterAdvance = this.state.location === 'klinik';
    if (!collapsedAfterAdvance) {
      soundFX.pop();
      const msg = `Progres Skripsi +${gain}% → ${nextProg}% (${clampedReqHours} jam · Tahap: ${nextStage.replace('_', ' ')}).`;
      this.notify(msg, 'success');
      this.emit();
      return { ok: true, message: msg, shouldTriggerCg4b };
    }
    return { ok: true, message: 'Dibawa ke Klinik 24 Jam.', shouldTriggerCg4b: false };
  }

  public completeThesisCg4b() {
    const th = ACADEMIC_CONFIG.thesis;
    this.state = {
      ...this.state,
      hasSeenThesisLateNightCg: true,
      storyFlags: { ...(this.state.storyFlags || {}), seen_cg4b_thesis_late_night: true },
      energy: this.clampStat(Math.max(5, this.state.energy + th.lateNightEnergyDelta)),
      mood: this.clampStat(this.state.mood + th.lateNightMoodDelta),
    };
    this.emit();
  }

  public doThesisGuidance(
    npcId: 'pak_bambang' | 'dimas' | 'endang' | 'gunawan'
  ): { ok: boolean; message: string } {
    if (this.state.graduated || !this.state.thesisStage || this.state.thesisStage === 'locked') {
      return { ok: false, message: 'Skripsi belum terbuka.' };
    }
    const flagKey = `thesis_guidance_d${this.state.totalDaysPlayed}`;
    if (this.state.storyFlags?.[flagKey]) {
      return { ok: false, message: 'Kamu sudah melakukan Bimbingan Skripsi hari ini.' };
    }
    const gain = ACADEMIC_CONFIG.thesis.guidanceProgress;
    const nextProg = Math.min(100, (this.state.thesisProgress || 0) + gain);
    const nextStage = getThesisStageFromProgress(nextProg);
    const npcName =
      npcId === 'dimas'
        ? 'Mas Dimas'
        : npcId === 'endang'
          ? 'Bu Endang'
          : npcId === 'gunawan'
            ? 'Pak Gunawan'
            : 'Pak Bambang';
    this.state = {
      ...this.state,
      thesisProgress: nextProg,
      thesisStage: nextStage,
      mood: this.clampStat(this.state.mood + 6),
      storyFlags: { ...(this.state.storyFlags || {}), [flagKey]: true },
    };
    this.advanceTime(1, { skipDecay: true });
    soundFX.heart();
    const msg = `Bimbingan Skripsi bersama ${npcName} selesai! Progres +${gain}% (${nextProg}% · ${nextStage.replace('_', ' ')}).`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public reloadLastSave(): boolean {
    const loaded = this.loadFromStorage();
    if (!loaded) return false;
    this.state = loaded;
    this.emit('location');
    return true;
  }

  public chooseNonDegreeTrack() {
    this.state = {
      ...this.state,
      droppedOut: false,
      nonDegreeTrack: true,
      phase: Math.max(2, this.state.phase) as 1 | 2 | 3,
      weeklyAssignmentTitle: null,
      uktDueAmount: 0,
      mood: this.clampStat(this.state.mood - 5),
    };
    this.notify('Kamu memilih bangkit melalui Jalur Non-Sarjana! Kerja & bisnis tetap terbuka.', 'info');
    this.emit();
  }

  public computeEndingId(s: GameState = this.state): string {
    if (s.droppedOut || s.nonDegreeTrack) return 'drop_out';
    if (s.graduated && s.ipk >= 3.3 && (s.money >= 1500000 || s.kosTier >= 2)) {
      return 'sukses_gemilang';
    }
    if (s.familySupportActive || s.storyFlags?.ibu_recovered) {
      return 'pejuang_keluarga';
    }
    if (s.money >= 300000 && s.rentOverdueDays === 0) {
      return 'stabil_bertahan';
    }
    return 'terjebak_tuntutan';
  }

  public markEndingReached(endingId?: string) {
    const resolved = endingId || this.computeEndingId(this.state);
    this.state = {
      ...this.state,
      hasReachedEnding: true,
      endingId: resolved,
    };
    this.emit();
  }

  public enterEndlessMode() {
    this.state = {
      ...this.state,
      hasReachedEnding: true,
      endlessMode: true,
    };
    this.notify('Endless Mode aktif! Nikmati kehidupan di kos tanpa batas hari.', 'success');
    this.emit();
  }

  // Dev debug helpers (Batch C+)
  public sleepEmergency(spot: 'warkop' | 'masjid'): { ok: boolean; message: string } {
    const { hour, minute } = this.state;
    if (hour >= 6 && hour < 21) {
      return {
        ok: false,
        message: 'Numpang tidur di luar kos hanya tersedia saat malam hari (mulai pukul 21:00).',
      };
    }

    const isWarkop = spot === 'warkop';
    const minEnergy = isWarkop ? 62 : 58;
    const moodGain = isWarkop ? 4 : 6;
    const npcId = isWarkop ? 'bang_den' : 'pak_haji_dede';

    const curMinutes = hour * 60 + minute;
    const targetMinutes = 7 * 60 + 55; // 07:55 next morning
    const diffMinutes =
      curMinutes >= targetMinutes
        ? 24 * 60 - curMinutes + targetMinutes
        : targetMinutes - curMinutes;
    const hoursToWake = Math.max(1, diffMinutes / 60);

    const nextAff = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    this.applyAffinityDeltaWithCap(
      nextAff,
      nextGainsToday,
      npcId,
      ACADEMIC_CONFIG.affinityBalance.gains.activity
    );

    this.state = {
      ...this.state,
      energy: this.clampStat(Math.max(this.state.energy + 25, minEnergy)),
      mood: this.clampStat(this.state.mood + moodGain),
      hunger: this.clampStat(Math.max(8, this.state.hunger - 12)),
      affinity: nextAff,
      affinityGainsToday: nextGainsToday,
    };

    this.advanceTime(hoursToWake, { skipDecay: true, reason: 'sleep', wakeMinute: 55 });
    soundFX.sleep();
    const msg = isWarkop
      ? 'Numpang tidur di bangku Warkop Bang Den — terbangun pukul 07:55! Buruan siap-siap kalau ada kelas pagi!'
      : 'Numpang istirahat di serambi Masjid Jami — terbangun pukul 07:55!';
    this.notify(msg, 'info');
    this.emit('time');
    return { ok: true, message: msg };
  }

  public debugSetLaptopLevel(level: 0 | 1 | 2 | 3) {
    this.state = { ...this.state, laptopLevel: level };
    this.emit('furniture');
  }

  public debugSetTime(hour: number, minute = 0) {
    const h = Math.max(0, Math.min(23, Math.floor(hour)));
    const m = Math.max(0, Math.min(59, Math.floor(minute)));
    this.state = { ...this.state, hour: h, minute: m };
    this.checkCampusCurfew(this.state);
    this.emit('time');
  }

  public debugSetWeeklyAssignmentProgress(progress: number) {
    const p = Math.max(0, Math.min(100, Math.round(progress)));
    this.state = {
      ...this.state,
      weeklyAssignmentTitle:
        this.state.weeklyAssignmentTitle ||
        getWeeklyAssignmentTitleForSemester(getAcademicProgress(this.state.classesAttended).currentSemester),
      weeklyAssignmentProgress: p,
      weeklyAssignmentCompleted: p >= 100,
    };
    this.emit();
  }

  public debugBillNextUkt() {
    const nextSem = Math.min(TOTAL_SEMESTERS, Math.max(2, (this.state.lastBilledSemester || 1) + 1));
    const eligible = this.state.ipk >= ACADEMIC_CONFIG.ukt.scholarshipIpkThreshold;
    const bill = eligible
      ? Math.round(ACADEMIC_CONFIG.ukt.amountPerSemester * (1 - ACADEMIC_CONFIG.ukt.scholarshipDiscountRate))
      : ACADEMIC_CONFIG.ukt.amountPerSemester;
    this.state = {
      ...this.state,
      lastBilledSemester: nextSem,
      uktDueAmount: (this.state.uktDueAmount || 0) + bill,
      scholarshipDiscountActive: eligible,
    };
    this.notify(`[DEV] Tagihan UKT Smt ${nextSem} diterbitkan: ${formatRupiah(bill)}`, 'info');
    this.emit();
  }

  private advanceMinutesWithoutDecay(baseState: GameState, minutesDelta: number): GameState {
    const totalMinutes =
      Math.floor(baseState.hour) * 60 + Math.floor(baseState.minute) + Math.max(0, Math.round(minutesDelta));
    const dayRoll = Math.floor(totalMinutes / 1440);
    const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
    const nextHour = Math.floor(wrapped / 60);
    const nextMinute = wrapped % 60;
    let next: GameState = {
      ...baseState,
      hour: nextHour,
      minute: nextMinute,
    };
    if (dayRoll > 0) {
      next = this.applyDayRollover(next, dayRoll);
    }
    return next;
  }

  public takeFullShower(): { ok: boolean; alreadyClean?: boolean; message: string } {
    const current = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    if (current >= 90) {
      this.notify(HYGIENE_BATHROOM_TEXT.already_clean, 'info');
      return { ok: false, alreadyClean: true, message: HYGIENE_BATHROOM_TEXT.already_clean };
    }
    const showerMoodGain =
      current < STAT_BALANCE.hygiene.showerFreshThreshold
        ? STAT_BALANCE.hygiene.showerMoodBonusWhenDirty
        : 0;
    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        hygiene: 100,
        mood: this.clampStat(this.state.mood + showerMoodGain),
      },
      20
    );
    this.state = updated;
    this.hygieneDrainAccum = 0;
    this.notify(HYGIENE_BATHROOM_TEXT.mandi_toast, 'success');
    this.emit('time');
    return { ok: true, message: HYGIENE_BATHROOM_TEXT.mandi_toast };
  }

  public washFaceQuick(): { ok: boolean; alreadyClean?: boolean; message: string } {
    const current = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    if (current >= 90) {
      this.notify(HYGIENE_BATHROOM_TEXT.already_clean, 'info');
      return { ok: false, alreadyClean: true, message: HYGIENE_BATHROOM_TEXT.already_clean };
    }
    const nextHygiene = current >= 60 ? current : Math.min(60, current + 20);
    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        hygiene: this.clampStat(nextHygiene),
      },
      5
    );
    this.state = updated;
    this.hygieneDrainAccum = 0;
    soundFX.playShowerWater(650);
    this.notify(HYGIENE_BATHROOM_TEXT.cuci_muka_toast, 'info');
    this.emit('time');
    return { ok: true, message: HYGIENE_BATHROOM_TEXT.cuci_muka_toast };
  }

  public setHygieneForDebug(value: number) {
    const clamped = this.clampStat(Math.round(Number(value) || 0));
    this.state = {
      ...this.state,
      hygiene: clamped,
    };
    this.hygieneDrainAccum = 0;
    this.notify(`[DEV] Hygiene diset ke ${clamped}/100`, 'info');
    this.emit();
  }

  public isFridgeCompatibleItem(item: ShopItem): boolean {
    if (item.id === STAT_BALANCE.klinikVitamin.itemId) return false;
    if (item.category === 'makanan' || item.category === 'minuman' || item.category === 'bahan') {
      return true;
    }
    const edibleGifts = new Set([
      'kopi_sachet',
      'cemilan_gorengan',
      'kopi_hitam_botol',
      'teh_tarik_botol',
      'cokelat_klasik',
      'matcha_latte_botol',
      'kopi_arabika',
      'snack_sehat',
      'kue_artisan',
    ]);
    return item.category === 'hadiah' && edibleGifts.has(item.id);
  }

  public isConsumableFromBag(item: ShopItem): boolean {
    return item.category === 'makanan' || item.category === 'minuman';
  }

  private getEdibleEffects(item: ShopItem): { hunger: number; energy: number; mood: number } {
    if (item.effects) {
      return {
        hunger: item.effects.hunger || 0,
        energy: item.effects.energy || 0,
        mood: item.effects.mood || 0,
      };
    }
    if (item.id === 'cemilan_gorengan') return { hunger: 18, energy: 6, mood: 8 };
    if (item.id === 'kue_artisan') return { hunger: 22, energy: 8, mood: 14 };
    if (item.id === 'snack_sehat') return { hunger: 20, energy: 10, mood: 8 };
    if (item.id === 'cokelat_klasik') return { hunger: 12, energy: 10, mood: 14 };
    if (item.id === 'matcha_latte_botol') return { hunger: 10, energy: 20, mood: 14 };
    if (item.id === 'teh_tarik_botol') return { hunger: 8, energy: 16, mood: 10 };
    if (item.id === 'kopi_hitam_botol' || item.id === 'kopi_sachet' || item.id === 'kopi_arabika') {
      return { hunger: 4, energy: 22, mood: 8 };
    }
    return { hunger: 8, energy: 6, mood: 6 };
  }

  public consumeItemFromBag(itemId: string): { ok: boolean; message: string } {
    const item = PROGRESSION.shopItems.find((i) => i.id === itemId);
    if (!item || !this.isConsumableFromBag(item)) {
      return { ok: false, message: 'Barang ini tidak bisa langsung dikonsumsi.' };
    }
    const owned = this.state.inventory[itemId] || 0;
    if (owned <= 0) {
      return { ok: false, message: `${item.name} tidak ada di tas.` };
    }
    const isKlinikVitamin = itemId === STAT_BALANCE.klinikVitamin.itemId;
    if (isKlinikVitamin) {
      const usedToday = this.state.vitaminsUsedToday || 0;
      const maxUse = STAT_BALANCE.klinikVitamin.maxUsePerDay;
      if (usedToday >= maxUse) {
        soundFX.errorBuzz();
        const msg = `Batas minum vitamin hari ini sudah maksimal (${usedToday}/${maxUse}). Istirahat dulu biar tetap sehat!`;
        return { ok: false, message: msg };
      }
    }
    const nextInv = { ...this.state.inventory, [itemId]: owned - 1 };
    if (nextInv[itemId] <= 0) delete nextInv[itemId];
    const eff = this.getEdibleEffects(item);
    const nextVitUsed = isKlinikVitamin
      ? (this.state.vitaminsUsedToday || 0) + 1
      : this.state.vitaminsUsedToday || 0;
    this.state = {
      ...this.state,
      inventory: nextInv,
      hunger: this.clampStat(this.state.hunger + eff.hunger),
      energy: this.clampStat(this.state.energy + eff.energy),
      mood: this.clampStat(this.state.mood + eff.mood),
      ...(isKlinikVitamin ? { vitaminsUsedToday: nextVitUsed } : {}),
    };
    if (isKlinikVitamin) {
      soundFX.heart();
      const effectParts = [
        eff.energy ? `Energi +${eff.energy}` : '',
        eff.mood ? `Mood +${eff.mood}` : '',
      ].filter(Boolean);
      const msg = `Minum ${item.name}! ${effectParts.join(' · ')} (${nextVitUsed}/${STAT_BALANCE.klinikVitamin.maxUsePerDay} hari ini).`;
      this.notify(msg, 'success');
      this.emit();
      return { ok: true, message: msg };
    }
    this.markDailyGoalComplete('eat_meal');
    soundFX.coin();
    const verb = item.category === 'minuman' ? 'Minum' : 'Menikmati';
    this.notify(`${verb} ${item.name} dari tas!`, 'success');
    this.emit();
    return { ok: true, message: `${verb} ${item.name}!` };
  }

  public storeItemInFridge(itemId: string): { ok: boolean; message: string } {
    const item = PROGRESSION.shopItems.find((i) => i.id === itemId);
    if (!item || !this.isFridgeCompatibleItem(item)) {
      return { ok: false, message: 'Barang ini tidak bisa disimpan di kulkas.' };
    }
    const owned = this.state.inventory[itemId] || 0;
    if (owned <= 0) {
      return { ok: false, message: `Tidak ada ${item.name} di tas.` };
    }
    const nextInv = { ...this.state.inventory, [itemId]: owned - 1 };
    if (nextInv[itemId] <= 0) delete nextInv[itemId];
    const currentFridge = { ...(this.state.fridgeInventory || {}) };
    currentFridge[itemId] = (currentFridge[itemId] || 0) + 1;
    this.state = {
      ...this.state,
      inventory: nextInv,
      fridgeInventory: currentFridge,
    };
    soundFX.pop();
    this.notify(`${item.name} disimpan ke kulkas kos.`, 'success');
    this.emit();
    return { ok: true, message: `${item.name} disimpan.` };
  }

  public takeItemFromFridge(itemId: string): { ok: boolean; message: string } {
    const item = PROGRESSION.shopItems.find((i) => i.id === itemId);
    if (!item) return { ok: false, message: 'Item tidak ditemukan.' };
    if (this.isBagFull()) {
      soundFX.errorBuzz();
      const msg = `Tas penuh (${this.getBagUsedCount()}/${this.getBagCapacity()})! Kosongkan tas atau upgrade Tas di KosMart.`;
      this.notify(msg, 'warning');
      return { ok: false, message: msg };
    }
    const currentFridge = { ...(this.state.fridgeInventory || {}) };
    const inFridge = currentFridge[itemId] || 0;
    if (inFridge <= 0) {
      return { ok: false, message: `${item.name} sudah habis di kulkas.` };
    }
    currentFridge[itemId] = inFridge - 1;
    if (currentFridge[itemId] <= 0) delete currentFridge[itemId];
    this.state = {
      ...this.state,
      inventory: {
        ...this.state.inventory,
        [itemId]: (this.state.inventory[itemId] || 0) + 1,
      },
      fridgeInventory: currentFridge,
    };
    soundFX.pop();
    this.notify(`${item.name} diambil ke tas.`, 'info');
    this.emit();
    return { ok: true, message: `${item.name} diambil.` };
  }

  public consumeItemFromFridge(itemId: string): { ok: boolean; message: string } {
    const item = PROGRESSION.shopItems.find((i) => i.id === itemId);
    if (!item) return { ok: false, message: 'Item tidak ditemukan.' };
    const currentFridge = { ...(this.state.fridgeInventory || {}) };
    const inFridge = currentFridge[itemId] || 0;
    if (inFridge <= 0) {
      return { ok: false, message: `${item.name} tidak ada di kulkas.` };
    }
    currentFridge[itemId] = inFridge - 1;
    if (currentFridge[itemId] <= 0) delete currentFridge[itemId];
    const eff = this.getEdibleEffects(item);
    this.state = {
      ...this.state,
      fridgeInventory: currentFridge,
      hunger: this.clampStat(this.state.hunger + eff.hunger),
      energy: this.clampStat(this.state.energy + eff.energy),
      mood: this.clampStat(this.state.mood + eff.mood),
    };
    this.markDailyGoalComplete('eat_meal');
    soundFX.coin();
    this.notify(`Menikmati ${item.name} dari kulkas!`, 'success');
    this.emit();
    return { ok: true, message: `Menikmati ${item.name}!` };
  }

  public getIngredientCount(itemId: string): { bag: number; fridge: number; total: number } {
    const bag = this.state.inventory[itemId] || 0;
    const fridge = (this.state.fridgeInventory || {})[itemId] || 0;
    return { bag, fridge, total: bag + fridge };
  }

  public canCookRecipe(recipeId: string): { ok: boolean; reason?: string } {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, reason: 'Resep tidak ditemukan.' };
    const unlocked = this.state.unlockedRecipes || [];
    if (!unlocked.includes(recipe.id)) {
      return {
        ok: false,
        reason: `Ngobrol dengan ${recipe.unlockNpcName} untuk membuka resep ini.`,
      };
    }
    for (const ing of recipe.ingredients) {
      const counts = this.getIngredientCount(ing.itemId);
      if (counts.total < ing.qty) {
        const itemDef = PROGRESSION.shopItems.find((s) => s.id === ing.itemId);
        return {
          ok: false,
          reason: `Kurang ${itemDef?.name || ing.itemId} (punya ${counts.total}/${ing.qty}).`,
        };
      }
    }
    return { ok: true };
  }

  public cookRecipe(
    recipeId: string,
    quality: 'perfect' | 'normal' | 'burnt' = 'normal'
  ): { ok: boolean; message: string } {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, message: 'Resep tidak ditemukan.' };
    const check = this.canCookRecipe(recipeId);
    if (!check.ok) {
      return { ok: false, message: check.reason || 'Tidak bisa memasak sekarang.' };
    }

    const nextInv = { ...this.state.inventory };
    const nextFridge = { ...(this.state.fridgeInventory || {}) };

    // Deduct from fridge first (use up stored groceries), then from bag
    for (const ing of recipe.ingredients) {
      let remaining = ing.qty;
      const inFridge = nextFridge[ing.itemId] || 0;
      if (inFridge > 0) {
        const take = Math.min(inFridge, remaining);
        nextFridge[ing.itemId] = inFridge - take;
        if (nextFridge[ing.itemId] <= 0) delete nextFridge[ing.itemId];
        remaining -= take;
      }
      if (remaining > 0) {
        const inBag = nextInv[ing.itemId] || 0;
        const take = Math.min(inBag, remaining);
        nextInv[ing.itemId] = inBag - take;
        if (nextInv[ing.itemId] <= 0) delete nextInv[ing.itemId];
      }
    }

    const eff = recipe.effects;
    const baseHunger = eff.hunger || 0;
    const baseEnergy = eff.energy || 0;
    const baseMood = eff.mood || 0;

    let hungerDelta = baseHunger;
    let moodDelta = baseMood;
    let hygieneDelta = 0;
    let msg = `Berhasil memasak & menikmati ${recipe.name}!`;
    let toastTone: 'success' | 'info' | 'warning' = 'success';

    if (quality === 'perfect') {
      hungerDelta = Math.ceil(baseHunger * 1.2);
      moodDelta = baseMood + STAT_BALANCE.mood.cookPerfectBonus;
      msg = 'Matang sempurna! Aromanya bikin satu kosan ngiler ✨';
      toastTone = 'success';
    } else if (quality === 'burnt') {
      hungerDelta = Math.max(0, Math.round(baseHunger * 0.7));
      moodDelta = baseMood + STAT_BALANCE.mood.cookBurntPenalty;
      hygieneDelta = -STAT_BALANCE.hygiene.cookBurntDrop;
      msg = `Agak gosong sih, tapi masih bisa dimakan... baju jadi bau asap (-${STAT_BALANCE.hygiene.cookBurntDrop} Hygiene)!`;
      toastTone = 'warning';
    }

    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        inventory: nextInv,
        fridgeInventory: nextFridge,
        hunger: this.clampStat(this.state.hunger + hungerDelta),
        energy: this.clampStat(this.state.energy + baseEnergy),
        mood: this.clampStat(this.state.mood + moodDelta),
        hygiene: this.clampStat(curHygiene + hygieneDelta),
      },
      recipe.durationMinutes
    );

    this.state = updated;
    this.markDailyGoalComplete('eat_meal');
    soundFX.playCookResult(quality);
    this.notify(msg, toastTone);
    this.emit('time');
    return { ok: true, message: msg };
  }

  public completeRecipeGift(npcId: string) {
    const npcRecipe = RECIPES.find((r) => r.unlockNpcId === npcId);
    if (!npcRecipe || npcId === 'rendi') return;
    const currentRecipes = Array.isArray(this.state.unlockedRecipes)
      ? this.state.unlockedRecipes
      : [];
    if (currentRecipes.includes(npcRecipe.id)) return;

    const alreadyTalked = Boolean(this.state.talkedToday[npcId]);
    const nextAffinityMap = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    this.applyAffinityDeltaWithCap(
      nextAffinityMap,
      nextGainsToday,
      npcId,
      ACADEMIC_CONFIG.affinityBalance.gains.talk
    );

    this.state = {
      ...this.state,
      unlockedRecipes: [...currentRecipes, npcRecipe.id],
      mood: this.clampStat(this.state.mood + (alreadyTalked ? 4 : 8)),
      talkedToday: { ...this.state.talkedToday, [npcId]: true },
      affinityGainsToday: nextGainsToday,
      affinity: nextAffinityMap,
    };
    this.markDailyGoalComplete('hangout_npc', npcId);
    soundFX.fanfare();
    this.notify(`Resep baru terbuka: ${npcRecipe.name}!`, 'success');
    this.emit();
  }

  public completeRendiMieNight() {
    const currentRecipes = Array.isArray(this.state.unlockedRecipes)
      ? this.state.unlockedRecipes
      : [];
    const nextRecipes = currentRecipes.includes('mie_instan')
      ? currentRecipes
      : [...currentRecipes, 'mie_instan'];
    const metSet = new Set(this.state.metNpcs || []);
    metSet.add('rendi');
    const nextInv = {
      ...this.state.inventory,
      bahan_mie: (this.state.inventory.bahan_mie || 0) + 1,
    };
    this.state = {
      ...this.state,
      storyFlags: {
        ...this.state.storyFlags,
        rendi_mie_night_done: true,
      },
      metNpcs: Array.from(metSet),
      unlockedRecipes: nextRecipes,
      inventory: nextInv,
    };
    soundFX.fanfare();
    this.notify('Resep terbuka: Mie Instan! (+1 Bahan Mie dari Rendi)', 'success');
    this.emit();
  }

  public debugTriggerRendiMieNight() {
    const nextFlags = { ...this.state.storyFlags };
    delete nextFlags.rendi_mie_night_done;
    const nextRecipes = (this.state.unlockedRecipes || []).filter((id) => id !== 'mie_instan');
    const inKos =
      this.state.location === 'kos_tier1_common' || this.state.location === 'kos_tier1';
    this.state = {
      ...this.state,
      hour: 19,
      minute: 30,
      storyFlags: nextFlags,
      unlockedRecipes: nextRecipes,
      location: inKos ? this.state.location : 'kos_tier1_common',
    };
    this.emit('location');
    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('sak-story-action', { detail: { action: 'rendi_day1_night_mie' } })
      );
    }, 350);
  }

  public debugTestRecipeGift(npcId: string) {
    const npcRecipe = RECIPES.find((r) => r.unlockNpcId === npcId);
    const nextRecipes = npcRecipe
      ? (this.state.unlockedRecipes || []).filter((id) => id !== npcRecipe.id)
      : this.state.unlockedRecipes || [];
    const curAff = this.state.affinity[npcId] || 0;
    this.state = {
      ...this.state,
      affinity: {
        ...this.state.affinity,
        [npcId]: Math.max(30, curAff),
      },
      unlockedRecipes: nextRecipes,
    };
    this.notify(
      `[DEV] Afinitas ${npcId} diset ≥30 (Teman) & resep di-reset. Silakan klik Ngobrol!`,
      'info'
    );
    this.emit();
  }

  public completeOjolUnlock() {
    if (this.state.storyFlags?.ojol_unlocked) return;
    const alreadyTalked = Boolean(this.state.talkedToday.kang_epat);
    const nextAffinityMap = { ...this.state.affinity };
    const nextGainsToday = { ...(this.state.affinityGainsToday || {}) };
    this.applyAffinityDeltaWithCap(
      nextAffinityMap,
      nextGainsToday,
      'kang_epat',
      ACADEMIC_CONFIG.affinityBalance.gains.talk
    );
    this.state = {
      ...this.state,
      storyFlags: {
        ...this.state.storyFlags,
        ojol_unlocked: true,
      },
      mood: this.clampStat(this.state.mood + (alreadyTalked ? 3 : 6)),
      talkedToday: { ...this.state.talkedToday, kang_epat: true },
      affinityGainsToday: nextGainsToday,
      affinity: nextAffinityMap,
    };
    this.markDailyGoalComplete('hangout_npc', 'kang_epat');
    soundFX.fanfare();
    this.notify('Terbuka: Pinjam Motor Kang Epat untuk Narik Sanajek! 🛵', 'success');
    this.emit();
  }

  public canStartOjolShift(): { ok: boolean; reason?: string; remaining: number } {
    const used = this.state.ojolTripsToday || 0;
    const remaining = Math.max(0, OJOL_MAX_TRIPS_PER_DAY - used);
    if (!this.state.storyFlags?.ojol_unlocked) {
      return { ok: false, reason: 'Ngobrol dengan Kang Epat sampai akrab (Teman) dulu.', remaining };
    }
    if (remaining <= 0) {
      return { ok: false, reason: 'Kuota narik hari ini sudah habis (3/3). Besok lagi ya!', remaining };
    }
    if (this.state.hour < 6 || this.state.hour >= 22) {
      return { ok: false, reason: 'Jam operasional narik Sanajek pukul 06:00–22:00.', remaining };
    }
    if (this.state.energy < 20) {
      return { ok: false, reason: 'Energi kurang (butuh minimal 20 Energi).', remaining };
    }
    return { ok: true, remaining };
  }

  public completeOjolShift(
    order: { title: string; basePay: number; isRaining: boolean },
    result: { stars: number; bonusCoins: number; completed: boolean }
  ): { totalPay: number; starBonus: number; coinBonus: number; rainBonus: number } {
    const stars = Math.max(1, Math.min(5, Math.round(result.stars)));
    const starBonus = stars === 5 ? 5000 : stars === 4 ? 2000 : 0;
    const coinBonus = Math.max(0, result.bonusCoins) * 1500;
    const subtotal = order.basePay + starBonus + coinBonus;
    const rainBonus = order.isRaining
      ? Math.round((subtotal * 0.3) / 500) * 500
      : 0;
    const isMorningRush = this.state.hour >= 6 && this.state.hour < 8;
    const morningRushBonus = isMorningRush ? 2500 : 0;
    const totalPay = subtotal + rainBonus + morningRushBonus;

    const baseOjolMood = stars >= 5 ? 2 : stars === 4 ? 0 : stars === 3 ? -4 : -8;
    const moodDelta = baseOjolMood + (order.isRaining ? STAT_BALANCE.mood.ojolRainPenalty : 0);
    const hygieneDrop = order.isRaining
      ? STAT_BALANCE.hygiene.ojolRainDrop
      : STAT_BALANCE.hygiene.ojolClearDrop;
    const ojolEnergyCost = this.state.joggedToday ? Math.max(1, Math.round(15 * 0.8)) : 15;
    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;

    const ojolPayPatch = this.buildWalletPatch(this.state, 'bank', totalPay, 'Pendapatan Narik Sanajek');
    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        ...ojolPayPatch,
        ojolTripsToday: (this.state.ojolTripsToday || 0) + 1,
        totalOjolTrips: (this.state.totalOjolTrips || 0) + 1,
        hasWorkedOnce: true,
        energy: this.clampStat(this.state.energy - ojolEnergyCost),
        hygiene: this.clampStat(curHygiene - hygieneDrop),
        mood: this.clampStat(this.state.mood + moodDelta),
      },
      45
    );
    this.state = updated;
    this.markDailyGoalComplete('work');
    const rainNote = rainBonus > 0 ? ` · Hujan +${formatRupiah(rainBonus)}` : '';
    const rushNote = morningRushBonus > 0 ? ` · Bonus Jam Sibuk Pagi +${formatRupiah(morningRushBonus)}` : '';
    this.notify(
      `Narik selesai! ${'★'.repeat(stars)} • +${formatRupiah(totalPay)} (masuk ATM)${rushNote}${rainNote}`,
      stars >= 3 ? 'success' : 'warning'
    );
    this.emit('time');
    return { totalPay, starBonus, coinBonus, rainBonus };
  }

  // ============================================================================
  // BATCH 1: AKTIVITAS PAGI (06:00+), KUCING OYEN, SUIT JAWA, BELAJAR BARENG & PASAR KAGET
  // ============================================================================

  public isPasarKagetOpen(): boolean {
    const { dayOfWeek, hour, minute } = this.state;
    if (!isSunday(dayOfWeek)) return false;
    return hour >= 6 && (hour < 11 || (hour === 11 && minute <= 30));
  }

  public tidyRoomMorning(): { ok: boolean; message: string } {
    if (this.state.tidiedRoomToday) {
      return { ok: false, message: 'Kamar sudah diberesin hari ini.' };
    }
    if (this.state.hour < 6 || this.state.hour >= 9) {
      return { ok: false, message: 'Beresin kamar pagi tersedia pukul 06:00–09:00.' };
    }
    if (this.state.energy < 6) {
      return { ok: false, message: 'Energi kurang (minimal 6).' };
    }
    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        energy: this.clampStat(this.state.energy - 4),
        hygiene: this.clampStat(curHygiene - 3),
        mood: this.clampStat(this.state.mood + 6),
        tidiedRoomToday: true,
      },
      15
    );
    this.state = updated;
    const msg = 'Kamar rapi, pikiran ikut adem! (+6 Mood ✨)';
    this.notify(msg, 'success');
    this.emit('time');
    return { ok: true, message: msg };
  }

  public jogMorning(): { ok: boolean; message: string } {
    if (this.state.joggedToday) {
      return { ok: false, message: 'Kamu sudah jogging pagi hari ini.' };
    }
    const mins = this.state.hour * 60 + this.state.minute;
    if (mins < 360 || mins > 510) {
      return { ok: false, message: 'Jogging pagi tersedia pukul 06:00–08:30.' };
    }
    if (this.state.energy < 15) {
      return { ok: false, message: 'Energi kurang untuk jogging (minimal 15).' };
    }
    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        energy: this.clampStat(this.state.energy - 10),
        hygiene: this.clampStat(curHygiene - 14),
        mood: this.clampStat(this.state.mood + 8),
        joggedToday: true,
      },
      30
    );
    this.state = updated;
    const msg = 'Segar habis jogging pagi! Energi lebih awet seharian — waktunya mandi! 🏃';
    this.notify(msg, 'success');
    this.emit('time');
    return { ok: true, message: msg };
  }

  public interactWithCat(mode: 'feed' | 'pet'): { ok: boolean; message: string } {
    if (this.state.catFedToday) {
      return { ok: false, message: 'Oyen sudah kenyang & senang hari ini!' };
    }
    if (this.state.hour < 6 || this.state.hour >= 21) {
      return { ok: false, message: 'Oyen lagi tidur malam (aktif 06:00–21:00).' };
    }
    const prevBond = this.state.catBond || 0;
    if (mode === 'feed') {
      if (this.getCash() < 3000) {
        return {
          ok: false,
          message: this.formatCashOnlyInsufficientMessage(3000, 'Jajanan Pakan Oyen'),
        };
      }
      const nextBond = Math.min(5, prevBond + 1);
      const wp = this.buildWalletPatch(this.state, 'cash', -3000, 'Pakan Kucing Oyen');
      this.state = {
        ...this.state,
        ...wp,
        mood: this.clampStat(this.state.mood + 6),
        catBond: nextBond,
        catFedToday: true,
      };
      const msg = `Oyen makan lahap! Keakraban ${nextBond}/5 (+6 Mood 🐱)`;
      this.notify(msg, 'success');
      this.emit();
      return { ok: true, message: msg };
    }

    const bonded = Math.random() < 0.5;
    const nextBond = bonded ? Math.min(5, prevBond + 1) : prevBond;
    this.state = {
      ...this.state,
      mood: this.clampStat(this.state.mood + 3),
      catBond: nextBond,
      catFedToday: true,
    };
    const msg = bonded
      ? `Oyen mendengkur senang dielus! Keakraban ${nextBond}/5 (+3 Mood 🐱)`
      : 'Oyen menikmati elusan pelanmu! (+3 Mood 🐱)';
    this.notify(msg, 'info');
    this.emit();
    return { ok: true, message: msg };
  }

  public completeSuitGame(
    npcId: string,
    outcome: 'win' | 'draw' | 'lose'
  ): { ok: boolean; moodGain: number; affinityGain: number } {
    const moodGain = outcome === 'win' ? 12 : outcome === 'draw' ? 7 : 4;
    const affRaw = outcome === 'win' ? 4 : outcome === 'draw' ? 3 : 2;
    const nextAff = { ...this.state.affinity };
    const nextGains = { ...(this.state.affinityGainsToday || {}) };
    const affRes = this.applyAffinityDeltaWithCap(nextAff, nextGains, npcId, affRaw);
    const eCost = this.state.joggedToday ? Math.max(1, Math.round(6 * 0.8)) : 6;

    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        energy: this.clampStat(this.state.energy - eCost),
        mood: this.clampStat(this.state.mood + moodGain),
        affinity: nextAff,
        affinityGainsToday: nextGains,
        suitPlayedToday: true,
      },
      20
    );
    this.state = updated;
    const npc = getNpcById(npcId);
    const label = outcome === 'win' ? 'Menang!' : outcome === 'draw' ? 'Seri!' : 'Kalah tipis!';
    this.notify(
      `Adu Suit Jawa vs ${npc?.name || npcId}: ${label} (+${moodGain} Mood, +${affRes.applied} Afinitas)`,
      outcome === 'win' ? 'success' : 'info'
    );
    this.emit('time');
    return { ok: true, moodGain, affinityGain: affRes.applied };
  }

  public studyWithNpc(npcId: string): { ok: boolean; message: string } {
    if (this.state.graduated || this.state.phase >= 3) {
      return { ok: false, message: 'Kamu sudah lulus kuliah, tidak ada tugas kuliah lagi.' };
    }
    if (this.state.studyHangoutToday) {
      return { ok: false, message: 'Sudah belajar bareng hari ini.' };
    }
    if (this.state.hour < 7 || this.state.hour >= 21) {
      return { ok: false, message: 'Belajar bareng tersedia pukul 07:00–21:00.' };
    }
    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    if (curHygiene < 15) {
      return { ok: false, message: 'Mandi dulu ya, hygiene terlalu rendah!' };
    }
    if (this.state.energy < 15) {
      return { ok: false, message: 'Energi kurang (minimal 15).' };
    }
    const eCost = this.state.joggedToday ? Math.max(1, Math.round(12 * 0.8)) : 12;
    const nextAff = { ...this.state.affinity };
    const nextGains = { ...(this.state.affinityGainsToday || {}) };
    const affRes = this.applyAffinityDeltaWithCap(nextAff, nextGains, npcId, 4);
    const curProg = this.state.weeklyAssignmentProgress || 0;
    const nextProg = Math.min(100, curProg + 18);

    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        energy: this.clampStat(this.state.energy - eCost),
        hygiene: this.clampStat(curHygiene - 5),
        mood: this.clampStat(this.state.mood + 6),
        affinity: nextAff,
        affinityGainsToday: nextGains,
        weeklyAssignmentProgress: nextProg,
        weeklyAssignmentCompleted: Boolean(this.state.weeklyAssignmentCompleted || nextProg >= 100),
        studyHangoutToday: true,
      },
      45
    );
    this.state = updated;
    const npc = getNpcById(npcId);
    const msg = `Belajar bareng ${npc?.name || npcId} seru! (+18% Tugas, +6 Mood, +${affRes.applied} Afinitas)`;
    this.notify(msg, 'success');
    this.emit('time');
    return { ok: true, message: msg };
  }

  public buyPasarKagetItem(
    itemId:
      | 'paket_dapur'
      | 'parfum_kos'
      | 'kipas_mini'
      | 'ikan_cupang'
      | 'treat_kucing'
      | 'kado_pasar'
      | 'bubur_gorengan'
  ): { ok: boolean; message: string } {
    const bought = Array.isArray(this.state.pasarKagetBoughtIds)
      ? this.state.pasarKagetBoughtIds
      : [];
    if (bought.includes(itemId)) {
      return { ok: false, message: 'Item ini sudah dibeli minggu ini.' };
    }
    const prices: Record<typeof itemId, number> = {
      paket_dapur: 10000,
      parfum_kos: 12000,
      kipas_mini: 45000,
      ikan_cupang: 15000,
      treat_kucing: 10000,
      kado_pasar: 15000,
      bubur_gorengan: 6000,
    };
    const price = prices[itemId];
    if (this.getCash() < price) {
      soundFX.errorBuzz();
      return {
        ok: false,
        message: this.formatCashOnlyInsufficientMessage(price, 'Pasar Kaget'),
      };
    }
    if (itemId === 'kipas_mini' && this.state.hasMiniFan) {
      return { ok: false, message: 'Kipas Angin Mini sudah dimiliki!' };
    }
    if (itemId === 'ikan_cupang' && this.state.hasCupang) {
      return { ok: false, message: 'Ikan Cupang sudah ada di kamar kosmu!' };
    }

    const nextInv = { ...this.state.inventory };
    let msg = '';
    const extraPatch: Partial<GameState> = {};
    const pasarKagetLabels: Record<typeof itemId, string> = {
      paket_dapur: 'Paket Hemat Dapur',
      parfum_kos: 'Parfum Kosan',
      kipas_mini: 'Kipas Angin Mini',
      ikan_cupang: 'Ikan Cupang',
      treat_kucing: 'Treat Kucing Premium',
      kado_pasar: 'Granola & Buah Kering',
      bubur_gorengan: 'Bubur & Gorengan',
    };

    if (itemId === 'paket_dapur') {
      nextInv.bahan_mie = (nextInv.bahan_mie || 0) + 1;
      nextInv.bahan_telur = (nextInv.bahan_telur || 0) + 1;
      nextInv.bahan_beras = (nextInv.bahan_beras || 0) + 1;
      msg = 'Paket Hemat Dapur masuk tas! (+1 Mie, +1 Telur, +1 Beras)';
    } else if (itemId === 'parfum_kos') {
      extraPatch.perfumeActiveToday = true;
      msg = 'Wangi seharian! Hygiene turun 40% lebih lambat ✨';
    } else if (itemId === 'kipas_mini') {
      extraPatch.hasMiniFan = true;
      msg = 'Kipas Angin Mini terpasang! Nyamuk di kamar kos jauh berkurang 🌀';
    } else if (itemId === 'ikan_cupang') {
      extraPatch.hasCupang = true;
      msg = 'Ikan Cupang Halfmoon kini menghiasi meja kamar kosmu! 🐟✨';
    } else if (itemId === 'treat_kucing') {
      extraPatch.catTreatCount = (this.state.catTreatCount || 0) + 3;
      msg = '+3 Treat Kucing Premium masuk stok! Favorit Misty & Oyen 🍣';
    } else if (itemId === 'kado_pasar') {
      nextInv.snack_sehat = (nextInv.snack_sehat || 0) + 1;
      msg = 'Dapat Granola & Buah Kering hemat buat hadiah NPC! 🎁';
    } else {
      extraPatch.hunger = this.clampStat(this.state.hunger + 35);
      extraPatch.mood = this.clampStat(this.state.mood + 8);
      msg = 'Bubur & gorengan pagi mantap! (+35 Hunger, +8 Mood)';
    }

    const wp = this.buildWalletPatch(
      this.state,
      'cash',
      -price,
      `Pasar Kaget: ${pasarKagetLabels[itemId]}`
    );
    this.state = {
      ...this.state,
      ...wp,
      inventory: nextInv,
      pasarKagetBoughtIds: [...bought, itemId],
      ...extraPatch,
    };
    soundFX.coin();
    this.notify(msg, 'success');
    this.emit(itemId === 'ikan_cupang' ? 'full_reload' : undefined);
    return { ok: true, message: msg };
  }

  public interactWithMisty(mode: 'pet' | 'treat'): { ok: boolean; message: string } {
    if (this.state.mistyInteractedToday) {
      return { ok: false, message: 'Misty sudah puas main hari ini!' };
    }
    const prevBond = this.state.mistyBond || 0;
    const nextAff = { ...this.state.affinity };
    const nextGains = { ...(this.state.affinityGainsToday || {}) };

    if (mode === 'treat') {
      const treats = this.state.catTreatCount || 0;
      let nextTreats = treats;
      let walletPatch: Partial<GameState> = {};
      if (treats > 0) {
        nextTreats = treats - 1;
      } else {
        if (this.getCash() < 6000) {
          return {
            ok: false,
            message: this.formatCashOnlyInsufficientMessage(6000, 'Jajanan Treat Misty'),
          };
        }
        walletPatch = this.buildWalletPatch(this.state, 'cash', -6000, 'Treat Kucing Misty');
      }
      const nextBond = Math.min(5, prevBond + 1);
      this.applyAffinityDeltaWithCap(nextAff, nextGains, 'jessyln', 2);
      this.state = {
        ...this.state,
        ...walletPatch,
        catTreatCount: nextTreats,
        mood: this.clampStat(this.state.mood + 7),
        mistyBond: nextBond,
        mistyInteractedToday: true,
        affinity: nextAff,
        affinityGainsToday: nextGains,
      };
      const toast =
        "Jessyln tersenyum: 'Wah, jarang banget Misty mau langsung akrab sama orang baru!' ✨";
      this.notify(toast, 'success');
      this.emit();
      return {
        ok: true,
        message: `Misty lahap banget makan treat! Bond ${nextBond}/5 (+7 Mood, +2 Afinitas Jessyln)`,
      };
    }

    if (prevBond < 2) {
      const bonded = Math.random() < 0.5;
      const nextBond = bonded ? prevBond + 1 : prevBond;
      this.state = {
        ...this.state,
        mood: this.clampStat(this.state.mood + 2),
        mistyBond: nextBond,
        mistyInteractedToday: true,
      };
      const msg = bonded
        ? `Misty agak jaim, tapi akhirnya mau dielus pelan! Bond ${nextBond}/5 (+2 Mood)`
        : 'Misty melirik elegan lalu menjauh tipis... (+2 Mood)';
      this.notify(msg, 'info');
      this.emit();
      return { ok: true, message: msg };
    }

    const nextBond = Math.min(5, prevBond + 1);
    this.applyAffinityDeltaWithCap(nextAff, nextGains, 'jessyln', 1);
    this.state = {
      ...this.state,
      mood: this.clampStat(this.state.mood + 5),
      mistyBond: nextBond,
      mistyInteractedToday: true,
      affinity: nextAff,
      affinityGainsToday: nextGains,
    };
    const msg = `Misty langsung manja & mendengkur! Bond ${nextBond}/5 (+5 Mood, +1 Afinitas Jessyln)`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public interactWithJago(mode: 'feed' | 'tease'): { ok: boolean; message: string } {
    if (this.state.jagoInteractedToday) {
      return { ok: false, message: 'Si Jago sudah kenyang & sibuk patroli hari ini!' };
    }
    if (mode === 'feed') {
      this.state = {
        ...this.state,
        mood: this.clampStat(this.state.mood + 4),
        jagoInteractedToday: true,
      };
      const msg = 'Si Jago mematuk remah nasi dengan semangat! (+4 Mood 🐓)';
      this.notify(msg, 'success');
      this.emit();
      return { ok: true, message: msg };
    }
    this.state = {
      ...this.state,
      energy: this.clampStat(this.state.energy - 2),
      mood: this.clampStat(this.state.mood + 5),
      jagoInteractedToday: true,
    };
    const msg = 'Hahaha dikejar Si Jago sebentar! (-2 Energi, +5 Mood ngakak 🐓)';
    this.notify(msg, 'info');
    this.emit();
    return { ok: true, message: msg };
  }

  public feedCupang(): { ok: boolean; message: string } {
    if (this.state.cupangFedToday) {
      return { ok: false, message: 'Ikan Cupang sudah diberi pelet hari ini!' };
    }
    const nextInv = { ...(this.state.inventory || {}) };
    const hasPellet = (nextInv.pakan_cupang || 0) > 0;
    if (hasPellet) {
      nextInv.pakan_cupang = Math.max(0, (nextInv.pakan_cupang || 0) - 1);
      if (nextInv.pakan_cupang === 0) delete nextInv.pakan_cupang;
    }
    const moodGain = hasPellet ? 8 : 5;
    this.state = {
      ...this.state,
      inventory: nextInv,
      mood: this.clampStat(this.state.mood + moodGain),
      cupangFedToday: true,
    };
    const msg = hasPellet
      ? `Cupangmu lahap makan Pelet Pakan! (+${moodGain} Mood 🐟✨)`
      : `Cupangmu berenang lincah! (+${moodGain} Mood 🐟)`;
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public interactWithLovebird(): { ok: boolean; message: string } {
    if (this.state.lovebirdInteractedToday) {
      return { ok: false, message: 'Lovebird sudah berkicau ceria hari ini!' };
    }
    if (this.state.hour < 6 || this.state.hour >= 11) {
      return { ok: false, message: 'Lovebird aktif pagi hari (06:00–11:00).' };
    }
    const nextAff = { ...this.state.affinity };
    const nextGains = { ...(this.state.affinityGainsToday || {}) };
    this.applyAffinityDeltaWithCap(nextAff, nextGains, 'pak_joko', 1);
    this.state = {
      ...this.state,
      mood: this.clampStat(this.state.mood + 5),
      lovebirdInteractedToday: true,
      affinity: nextAff,
      affinityGainsToday: nextGains,
    };
    const msg = 'Lovebird membalas siulanmu dengan merdu! (+5 Mood, +1 Afinitas Pak Joko 🦜)';
    this.notify(msg, 'success');
    this.emit();
    return { ok: true, message: msg };
  }

  public debugGiveCupang() {
    this.state = { ...this.state, hasCupang: true };
    this.notify('[DEV] Ikan Cupang Halfmoon terpasang di meja Kamar Kos! 🐟', 'success');
    this.emit('full_reload');
  }

  public debugSetAnimalBonds(oyen = 5, misty = 3) {
    this.state = {
      ...this.state,
      catBond: Math.max(0, Math.min(5, Math.round(oyen))),
      mistyBond: Math.max(0, Math.min(5, Math.round(misty))),
      catTreatCount: 5,
    };
    this.notify(`[DEV] Bond Oyen=${oyen}/5, Misty=${misty}/5, Treat=5.`, 'info');
    this.emit();
  }

  public unlockFerryJogging() {
    const metSet = new Set(this.state.metNpcs || []);
    metSet.add('ferry');
    this.state = {
      ...this.state,
      joggingUnlocked: true,
      metNpcs: Array.from(metSet),
    };
    this.saveToStorage();
    this.emit();
  }

  public completeJogging(
    outcome: 'win' | 'lose' | 'tie' | 'quick',
    returnContext?: { location?: LocationId; spawn?: { x: number; y: number } | null }
  ): { ok: boolean; message: string } {
    if (this.state.joggedToday) {
      return { ok: false, message: 'Kamu sudah jogging pagi hari ini.' };
    }
    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const moodGain =
      outcome === 'win' ? 10 : outcome === 'tie' ? 8 : outcome === 'quick' ? 7 : 5;
    const affRaw = outcome === 'win' ? 4 : outcome === 'tie' ? 3 : 2;
    const nextAff = { ...this.state.affinity };
    const nextGains = { ...(this.state.affinityGainsToday || {}) };
    const affRes = this.applyAffinityDeltaWithCap(nextAff, nextGains, 'ferry', affRaw);
    const metSet = new Set(this.state.metNpcs || []);
    metSet.add('ferry');

    const fallbackLoc = this.state.location || this.getActiveKosLocation();
    const desiredLocation: LocationId =
      returnContext?.location && LOCATIONS[returnContext.location]
        ? returnContext.location
        : fallbackLoc;
    const needsLocationRestore = desiredLocation !== this.state.location;

    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        location: desiredLocation,
        energy: this.clampStat(this.state.energy - 10),
        hygiene: this.clampStat(curHygiene - 14),
        mood: this.clampStat(this.state.mood + moodGain),
        affinity: nextAff,
        affinityGainsToday: nextGains,
        metNpcs: Array.from(metSet),
        joggedToday: true,
        joggingUnlocked: true,
        joggingPlaysCount: (this.state.joggingPlaysCount || 0) + 1,
      },
      30
    );
    this.state = updated;
    if (needsLocationRestore) {
      this.pendingSpawn = returnContext?.spawn ? { ...returnContext.spawn } : null;
    }
    const label =
      outcome === 'win'
        ? 'Menang sprint bareng Ferry!'
        : outcome === 'tie'
          ? 'Seri foto finish bareng Ferry!'
          : outcome === 'quick'
            ? 'Jogging cepat selesai!'
            : 'Jogging pagi selesai!';
    const msg = `${label} (+${moodGain} Mood, +${affRes.applied} Afinitas · Buff Energi -20% aktif! 🏃)`;
    this.notify(msg, 'success');
    this.emit(needsLocationRestore ? 'location' : 'time');
    return { ok: true, message: msg };
  }

  public debugTriggerFerryJoggingIntro() {
    this.state = {
      ...this.state,
      location: 'gang_kos',
      dayOfWeek: 6,
      hour: 7,
      minute: 0,
      joggingUnlocked: false,
      joggedToday: false,
    };
    this.pendingSpawn = { x: 472, y: 420 };
    this.saveToStorage();
    this.listeners.forEach((l) => l());
    this.sceneSyncListeners.forEach((l) => l('full_reload'));
    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('sak-story-action', { detail: { action: 'ferry_jogging_intro' } })
      );
    }, 350);
  }

  public debugSetCatBond(level = 3) {
    const clamped = Math.max(0, Math.min(5, Math.round(level)));
    this.state = { ...this.state, catBond: clamped };
    this.notify(`[DEV] Keakraban Oyen diset ke ${clamped}/5.`, 'info');
    this.emit();
  }

  /**
   * Batas begadang jam 02:00 pagi (saat energy > 0):
   * Terbangun jam 09:00 di Warkop Bang Den (spawn aman { x: 400, y: 544 })
   * dan memutar dialog VN `bang_den_passout_1`.
   * Tidak memicu alur Klinik (yang khusus energy <= 0 / hunger <= 0) maupun MosquitoMiniGame.
   */
  public triggerLateNightPassOut(options?: { advanceDayIfBeforeMidnight?: boolean }) {
    const shouldRoll =
      options?.advanceDayIfBeforeMidnight ??
      (this.state.hour >= 5); // sebelum 00:00 -> rollover +1 hari
    let nextState = shouldRoll
      ? this.applyDayRollover(this.state, 1, { reason: 'late_night_passout' })
      : { ...this.state };

    const curHygiene = typeof nextState.hygiene === 'number' ? nextState.hygiene : 100;
    const metSet = new Set(nextState.metNpcs || []);
    metSet.add('bang_den');

    nextState = {
      ...nextState,
      location: 'warkop',
      hour: 9,
      minute: 0,
      energy: 55,
      hygiene: this.clampStat(curHygiene - 12),
      mood: this.clampStat(nextState.mood - 10),
      metNpcs: Array.from(metSet),
    };

    this.state = nextState;
    this.pendingSpawn = { x: 400, y: 544 };
    this.resetRealtimeAccumulators();
    soundFX.morningChime();
    this.saveToStorage();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sak-late-night-passout'));
    } else {
      this.listeners.forEach((l) => l());
      this.sceneSyncListeners.forEach((l) => l('full_reload'));
    }
  }

  public flushPassOutSceneReload() {
    this.listeners.forEach((l) => l());
    this.sceneSyncListeners.forEach((l) => l('full_reload'));
  }

  public completeBangDenPassOut() {
    this.state = {
      ...this.state,
      hunger: this.clampStat(this.state.hunger + 10),
    };
    this.notify(
      'Terbangun jam 09:00 di Warkop Bang Den (Teh hangat +10 Lapar, Energi 55) ☕',
      'warning'
    );
    this.emit();
  }

  public bookSanajekRide(destId: LocationId): {
    ok: boolean;
    message: string;
    destName?: string;
    fare?: number;
    kangEpatDriver?: boolean;
  } {
    const dest = SANAJEK_DESTINATIONS.find((d) => d.id === destId);
    if (!dest) return { ok: false, message: 'Tujuan tidak valid.' };
    if (this.state.location === dest.id) {
      return { ok: false, message: 'Kamu sudah berada di area ini.' };
    }
    const isRaining = isNaturalRainActive(this.state);
    const fare = dest.baseFare + (isRaining ? 2000 : 0);
    if (this.getCash() < fare) {
      soundFX.errorBuzz();
      return {
        ok: false,
        message: this.formatCashOnlyInsufficientMessage(fare, 'Sanajek (Transport Lokal)'),
      };
    }

    const metKangEpat = (this.state.metNpcs || []).includes('kang_epat');
    const kangEpatDriver = metKangEpat && Math.random() < 0.2;
    const nextAffinity = { ...this.state.affinity };
    if (kangEpatDriver) {
      nextAffinity.kang_epat = Math.min(100, (nextAffinity.kang_epat || 0) + 1);
    }

    const curHygiene = typeof this.state.hygiene === 'number' ? this.state.hygiene : 100;
    const wp = this.buildWalletPatch(this.state, 'cash', -fare, `Sanajek: ke ${dest.name}`);
    const updated = this.advanceMinutesWithoutDecay(
      {
        ...this.state,
        ...wp,
        location: dest.id,
        hygiene: isRaining ? this.clampStat(curHygiene - 2) : curHygiene,
        affinity: nextAffinity,
      },
      5
    );
    this.pendingSpawn = { ...dest.spawn };
    this.state = updated;
    soundFX.playOjolOrderBell();
    if (kangEpatDriver) {
      this.notify(
        'Dapat driver Kang Epat! Ngobrol sebentar di jalan (+1 Afinitas)',
        'success'
      );
    } else {
      this.notify(`Tiba di ${dest.name} naik Sanajek (-${formatRupiah(fare)})`, 'info');
    }
    this.emit('location');
    return { ok: true, message: `Menuju ${dest.name}...`, destName: dest.name, fare, kangEpatDriver };
  }

  public debugTestOjolUnlock() {
    const nextFlags = { ...this.state.storyFlags, ojol_unlocked: false };
    this.state = {
      ...this.state,
      affinity: {
        ...this.state.affinity,
        kang_epat: Math.max(TEMAN_AFFINITY_THRESHOLD, this.state.affinity.kang_epat || 0),
      },
      storyFlags: nextFlags,
    };
    this.notify(
      '[DEV] Afinitas Kang Epat diset ≥30 (Teman) & ojol_unlocked di-reset. Klik Ngobrol dengan Kang Epat!',
      'info'
    );
    this.emit();
  }

  public applyMosquitoSleepOutcome(result: 'won' | 'lost' | 'skipped') {
    if (result === 'won') {
      this.state = {
        ...this.state,
        energy: this.clampStat(this.state.energy + 10),
        mood: this.clampStat(this.state.mood + 6),
      };
      this.notify('Tidur super nyenyak tanpa bunyi ngiing! ✨', 'success');
      this.emit();
    } else if (result === 'lost') {
      this.state = {
        ...this.state,
        energy: Math.max(15, this.clampStat(this.state.energy - 8)),
        mood: this.clampStat(this.state.mood - 4),
      };
      this.notify('Bangun sambil garuk-garuk bentol semalaman... 🦟', 'warning');
      this.emit();
    } else {
      this.notify('Pasrah digigit nyamuk yang penting tidur.', 'info');
    }
  }

  public debugSetAcademicWarnings(warnings: number) {
    const w = Math.max(0, Math.min(3, Math.floor(warnings)));
    this.state = {
      ...this.state,
      academicWarnings: w,
      academicWarningReason: w > 0 ? '[DEV] Simulasi Surat Peringatan Akademik' : null,
      droppedOut: w >= 3,
    };
    this.emit();
  }

  public debugJumpToCareerStage(opts?: {
    ipk?: number;
    majorId?: MajorId;
    careerLevel?: number;
    location?: LocationId;
    kosTier?: KosTier;
    unlockPartners?: boolean;
    setMondayMorning?: boolean;
    starterKit?: boolean;
    playGraduationCg?: boolean;
    preInterviewMode?: boolean;
  }) {
    const rawIpk = typeof opts?.ipk === 'number' && !Number.isNaN(opts.ipk) ? opts.ipk : 3.6;
    const clampedIpk = Number(Math.max(1.5, Math.min(4.0, rawIpk)).toFixed(2));
    const majorId = normalizeMajorId(opts?.majorId || this.state.majorId);
    const pred = getGraduationPredicate(clampedIpk);
    const targetLocation: LocationId = opts?.location || 'kantor_workspace';
    const nextCareerLevel = Math.max(
      1,
      Math.min(CAREER_RANKS.length, Math.floor(opts?.careerLevel ?? 1))
    );
    const setMondayMorning = opts?.setMondayMorning ?? true;
    const unlockPartners = opts?.unlockPartners ?? true;
    const starterKit = opts?.starterKit ?? true;
    const preInterviewMode = opts?.preInterviewMode ?? true;

    const nextKosTier: KosTier =
      opts?.kosTier ??
      (targetLocation === 'kos_tier3' || targetLocation === 'kos_tier3_common'
        ? 3
        : (Math.max(this.state.kosTier || 1, 2) as KosTier));

    const nextAffinity = { ...this.state.affinity };
    const nextMet = new Set<string>(this.state.metNpcs || []);
    if (unlockPartners) {
      (['arfi', 'gustavo', 'tania', 'pak_bambang'] as const).forEach((npcId) => {
        nextAffinity[npcId] = Math.max(75, nextAffinity[npcId] || 0);
        nextMet.add(npcId);
      });
    }

    // Pilih jam Senin yang pas: di area_kantor -> 09:30 (Bang Tegar standby di Kantin),
    // di kafe -> 15:30 (Bang Tegar standby di Kafe), lainnya -> 08:00.
    const nextDayOfWeek = setMondayMorning ? 1 : this.state.dayOfWeek;
    const nextHour = setMondayMorning
      ? targetLocation === 'area_kantor'
        ? 9
        : targetLocation === 'kafe'
          ? 15
          : 8
      : this.state.hour;
    const nextMinute = setMondayMorning
      ? targetLocation === 'area_kantor' || targetLocation === 'kafe'
        ? 30
        : 0
      : this.state.minute;
    const nextTotalDays = Math.max(this.state.totalDaysPlayed || 1, 65);
    const nextGrades = Array.from({ length: TOTAL_CLASSES_TO_GRADUATE }, () => clampedIpk);

    const nextStoryFlags: Record<string, boolean> = {
      ...(this.state.storyFlags || {}),
      intro_day1_done: true,
      intro_buddy_campus_done: true,
      seen_cg1_intro: true,
      seen_cg4a_graduation: !opts?.playGraduationCg,
      ojol_unlocked: true,
    };

    this.decorMode = false;
    this.pendingSpawn = null;

    this.state = {
      ...this.state,
      started: true,
      majorId,
      major: getMajorLabel(majorId),
      phase: 3,
      graduated: true,
      graduationTitle: pred.title,
      classesAttended: TOTAL_CLASSES_TO_GRADUATE,
      classesNeededToGraduate: TOTAL_CLASSES_TO_GRADUATE,
      grades: nextGrades,
      ipk: clampedIpk,
      careerLevel: preInterviewMode ? 1 : nextCareerLevel,
      careerTotalShifts: preInterviewMode ? 0 : this.state.careerTotalShifts,
      currentJobId: preInterviewMode ? null : this.state.currentJobId,
      hasDoneHeadChefShift: preInterviewMode ? false : majorId === 'tata_boga',
      interviewsPassed: preInterviewMode
        ? {}
        : majorId === 'tata_boga'
          ? { chef: true }
          : {},
      interviewCooldownUntilDay: {},
      jobApplication: preInterviewMode
        ? null
        : majorId === 'tata_boga'
          ? {
              jobId: targetLocation === 'kafe' ? 'boga_kafe_pastry_cook' : 'boga_kantin_head_chef',
              targetJobId: 'boga_head_chef',
              location: targetLocation === 'kafe' ? 'kafe' : 'kantin',
              appliedDay: Math.max(1, nextTotalDays - 2),
              hiredDay: Math.max(1, nextTotalDays - 1),
              status: 'hired',
              lastScore: 88,
              lastInterviewScore: 62,
              lastIpkScore: Math.min(30, Number(((clampedIpk / 4.0) * 30).toFixed(1))),
              firstDayReminderSent: true,
            }
          : null,
      jobApplicationCooldowns: {},
      jobApplications:
        !preInterviewMode && majorId === 'tata_boga'
          ? {
              [targetLocation === 'kafe' ? 'boga_kafe_pastry_cook' : 'boga_kantin_head_chef']: {
                jobId: targetLocation === 'kafe' ? 'boga_kafe_pastry_cook' : 'boga_kantin_head_chef',
                targetJobId: 'boga_head_chef',
                location: targetLocation === 'kafe' ? 'kafe' : 'kantin',
                appliedDay: Math.max(1, nextTotalDays - 2),
                hiredDay: Math.max(1, nextTotalDays - 1),
                status: 'hired',
                lastScore: 88,
                lastInterviewScore: 62,
                lastIpkScore: Math.min(30, Number(((clampedIpk / 4.0) * 30).toFixed(1))),
                firstDayReminderSent: true,
              },
            }
          : !preInterviewMode && majorId !== 'seni_desain'
            ? {
                kantor_junior_specialist: {
                  jobId: 'kantor_junior_specialist',
                  targetJobId: 'karir_profesional',
                  location: 'kantor',
                  appliedDay: Math.max(1, nextTotalDays - 2),
                  hiredDay: Math.max(1, nextTotalDays - 1),
                  status: 'hired',
                  lastScore: 88,
                  lastInterviewScore: 62,
                  lastIpkScore: Math.min(30, Number(((clampedIpk / 4.0) * 30).toFixed(1))),
                  firstDayReminderSent: true,
                },
              }
            : {},
      jobListingCooldowns: {},
      thesisStage: 'selesai',
      thesisProgress: 100,
      uktDueAmount: 0,
      uktOverdueCycles: 0,
      weeklyAssignmentTitle: null,
      weeklyAssignmentCompleted: true,
      academicWarnings: 0,
      academicWarningReason: null,
      droppedOut: false,
      nonDegreeTrack: false,
      kosTier: nextKosTier,
      laptopLevel: starterKit ? 3 : this.state.laptopLevel,
      cash: starterKit ? Math.max(this.getCash(), 350000) : this.getCash(),
      bankBalance: starterKit ? Math.max(this.getBankBalance(), 2150000) : this.getBankBalance(),
      money: starterKit
        ? Math.max(this.getCash(), 350000) + Math.max(this.getBankBalance(), 2150000)
        : this.getCash() + this.getBankBalance(),
      energy: starterKit ? 100 : this.state.energy,
      hunger: starterKit ? 100 : this.state.hunger,
      mood: starterKit ? 100 : this.state.mood,
      hygiene: starterKit ? 100 : this.state.hygiene,
      dayOfWeek: nextDayOfWeek,
      hour: nextHour,
      minute: nextMinute,
      totalDaysPlayed: nextTotalDays,
      workedToday: false,
      workedJobIdsToday: [],
      attendedClassToday: false,
      location: targetLocation,
      affinity: nextAffinity,
      metNpcs: Array.from(nextMet),
      storyFlags: nextStoryFlags,
      dailyGoals: generateDailyGoals(nextTotalDays, nextDayOfWeek, true, 3, majorId),
      activeObjective: null,
      pendingKosEventId: null,
    };

    this.resetRealtimeAccumulators();
    this.saveToStorage();
    soundFX.fanfare();
    const rank = getCareerRank(preInterviewMode ? 1 : nextCareerLevel);
    const bonusNote =
      pred.salaryBonusPct > 0 ? ` (+${pred.salaryBonusPct}% gaji)` : ' (tanpa bonus IPK)';
    const stageNote = preInterviewMode ? ' · Belum Interview' : ` · ${rank.title}`;
    this.notify(
      `[DEV] Lompat ke Fase 3 (${getMajorDef(majorId).shortLabel} · IPK ${clampedIpk.toFixed(2)} ${pred.title}${bonusNote}${stageNote})`,
      'success'
    );
    this.emit('location');
  }
}

export const gameStore = new GameStore();
