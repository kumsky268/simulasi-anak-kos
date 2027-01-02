export type Direction = 'down_right' | 'down_left' | 'up_right' | 'up_left';

export type Gender = 'cowok' | 'cewek';

export type WalletSource = 'cash' | 'bank';

export type PaymentMethod = 'cash' | 'bank' | 'both';

export interface WalletTransaction {
  id: string;
  timestamp: string;
  source: WalletSource;
  direction: 'in' | 'out';
  amount: number;
  label: string;
}

export type SkinToneId = 'cerah' | 'kuning_langsat' | 'sawo_matang' | 'cokelat_hangat' | 'gelap';

export type HairStyleId =
  | 'kasual_acak'
  | 'cepak_rapi'
  | 'two_block'
  | 'bergelombang'
  | 'bob_pendek'
  | 'kuncir_kuda'
  | 'panjang_gelombang'
  | 'hijab_pashmina'
  | 'wolfcut'
  | 'cepol_dua'
  | 'kepang_samping'
  | 'kuncir_dua'
  | 'cepak'
  | 'berantakan'
  | 'belah_tengah'
  | 'gondrong'
  | 'bob'
  | 'panjang'
  | 'ponytail'
  | 'hijab'
  | 'sanggul'
  | 'peci';

export type OutfitId =
  | 'flannel_merah'
  | 'kaos_navy'
  | 'hoodie_biru'
  | 'varsity_olive'
  | 'jaket_denim'
  | 'gamis_pink'
  | 'tunik_sage'
  | 'cardigan_rok'
  | 'sweater_mustard'
  | 'kaos_peach_jeans'
  | 'rajut_lavender_kulot'
  | 'kemeja_kuning_navy'
  | 'hoodie_biru_cargo'
  | 'kaos_garis_overall_denim'
  | 'vest_rajut_sage_chino'
  | 'blus_kuning_overall_denim'
  | 'hoodie_pink_jogger'
  | 'kardigan_kelinci_lilac'
  | 'kardigan_sage_rok_krem'
  | 'pinafore_beruang_coklat'
  | 'sailor_stroberi_pink'
  | 'kaos_santai'
  | 'jaket_terbuka'
  | 'hoodie'
  | 'sweater_pastel'
  | 'kemeja_kuliah'
  | 'cardigan_blus'
  | 'jaket_outdoor'
  | 'sporty_lari'
  | 'smart_polo'
  | 'blazer_modis'
  | 'daster_batik'
  | 'celemek_warteg'
  | 'batik_dosen'
  | 'baju_koko'
  | 'kaos_warkop'
  | 'jaket_ojol';

export type AccessoryId = 'none' | 'glasses' | 'backpack' | 'totebag' | 'headband' | 'helmet' | 'towel' | 'watch' | 'hijab_pin';

export interface CharacterAppearance {
  gender: Gender;
  skinTone: SkinToneId;
  hairStyle: HairStyleId;
  hairColor: string;
  outfit: OutfitId;
  outfitColor: string;
  pantsColor: string;
  accessory?: AccessoryId;
  useCustomSprite?: boolean;
}

export type LocationId =
  | 'gang_kos'
  | 'area_kafe'
  | 'area_kampus'
  | 'area_kantor'
  | 'area_pasar'
  | 'kos_tier1'
  | 'kos_tier1_common'
  | 'kos_tier2'
  | 'kos_tier2_common'
  | 'kos_tier3'
  | 'kos_tier3_common'
  | 'kampus'
  | 'campus_hallway'
  | 'campus_classroom'
  | 'campus_lab'
  | 'campus_tata_boga'
  | 'campus_seni'
  | 'kafe'
  | 'warteg'
  | 'warkop'
  | 'masjid'
  | 'kantor'
  | 'kantor_workspace'
  | 'kantor_boss'
  | 'klinik';

export type LifePhase = 1 | 2 | 3;
export type KosTier = 1 | 2 | 3;
export type UpgradeLevel = 1 | 2 | 3;
export type LaptopLevel = 0 | 1 | 2 | 3;
export type MajorId = 'it' | 'manajemen' | 'komunikasi' | 'tata_boga' | 'seni_desain' | 'kesehatan';
export type HealthPracticumMode = 'osce' | 'triase' | 'cpr' | 'dosis';
export type HealthPracticumDifficulty = 'dasar' | 'menengah' | 'lanjut';
export type HealthPracticumGrade = 'A' | 'B' | 'C' | 'perlu_latihan';
export interface HealthPracticumLaunchRequest {
  mode: HealthPracticumMode;
  difficulty: HealthPracticumDifficulty;
}
export interface HealthPracticumBestRecord {
  bestScore: number;
  bestGrade: HealthPracticumGrade;
  bestAccuracy: number;
  runs: number;
  lastDifficulty: HealthPracticumDifficulty;
}
export interface HealthPracticumResult {
  mode: HealthPracticumMode;
  difficulty: HealthPracticumDifficulty;
  score: number;
  accuracyPct: number;
  grade: HealthPracticumGrade;
  summaryLine: string;
  detailStats: string;
}
export type ThesisStage =
  | 'locked'
  | 'proposal'
  | 'implementasi'
  | 'revisi'
  | 'siap_sidang'
  | 'selesai';

export type AffinityLevel = 'Kenalan' | 'Teman' | 'Akrab';

export type JobApplicationLocation = 'kantin' | 'kafe' | 'kantor';
export type JobApplicationStatus =
  | 'applied'
  | 'interview_ready'
  | 'hired_pending'
  | 'hired'
  | 'rejected';

export interface JobApplicationState {
  /** Generic NawaJobs listing ID (contoh: 'boga_kantin_head_chef') */
  jobId?: string;
  targetJobId: string;
  location: JobApplicationLocation;
  appliedDay: number;
  hiredDay?: number;
  cooldownUntilDay?: number;
  status: JobApplicationStatus;
  lastScore?: number;
  lastInterviewScore?: number;
  lastIpkScore?: number;
  /** True once the one-time first-day work Wasap reminder has been sent */
  firstDayReminderSent?: boolean;
}

export interface RoomUpgradeConfig {
  kind: 'bed' | 'laptop';
  level: UpgradeLevel;
  name: string;
  price: number;
  description: string;
  perks: string[];
  imageUrl?: string;
  textureKey?: string;
  sleepEnergyBonus?: number;
  sleepMoodBonus?: number;
  studyEnergyCost?: number;
  studyMoodBonus?: number;
  studyBonusPay?: number;
}

export interface BagUpgradeConfig {
  level: UpgradeLevel;
  name: string;
  price: number;
  capacity: number;
  description: string;
  perks: string[];
}

export interface Point2D {
  x: number;
  y: number;
}

export interface FurnitureFootprint {
  w: number;
  h: number;
  offsetX?: number;
  offsetY?: number;
  iso?: boolean;
}

export interface PlacedFurniture {
  uid: string;
  type: string;
  x: number;
  y: number;
  layer?: 'floor' | 'wall' | 'rug' | 'chair_back_away' | 'hotspot';
  label?: string;
  action?: string;
  seatDir?: Direction;
  seatOffsetX?: number;
  seatOffsetY?: number;
  footprint?: FurnitureFootprint;
  extraFootprints?: FurnitureFootprint[];
  movable?: boolean;
  spriteKey?: string;
  displayWidth?: number;
  flipX?: boolean;
  depthOffset?: number;
}

export interface MapSpritePlacement {
  uid: string;
  textureKey: string;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight?: number;
  originX?: number;
  depthOffset?: number;
  glowAtNight?: boolean;
  footprint?: FurnitureFootprint;
  extraFootprints?: FurnitureFootprint[];
}

export interface LocationPortal {
  id: string;
  x: number;
  y: number;
  radius: number;
  label: string;
  signText?: string;
  target:
    | LocationId
    | 'active_kos'
    | 'kos_ci_popon_portal'
    | 'kos_tier2_room_door'
    | 'kos_mewah_portal'
    | 'kos_tier3_room_door'
    | 'ojol_menu'
    | 'toko_serba_ada'
    | 'klinik_24_jam'
    | 'taman_santai'
    | 'coworking_hub'
    | 'kantin_kantor'
    | 'bank_atm'
    | 'ruko_fotokopi'
    | 'campus_dosen_door'
    | 'pasar_sayur'
    | 'pasar_ayam_ikan'
    | 'pasar_sembako'
    | 'pasar_nasgor'
    | 'pasar_loak'
    | 'pasar_baju'
    | 'pasar_perabot'
    | 'pasar_cupang'
    | 'pasar_duren';
  spawnX?: number;
  spawnY?: number;
}

export interface LocationConfig {
  id: LocationId;
  name: string;
  subtitle: string;
  theme:
    | 'outdoor_gang'
    | 'kos_murah'
    | 'kos_tengah'
    | 'kos_mewah'
    | 'kampus'
    | 'campus_hallway'
    | 'campus_classroom'
    | 'campus_lab'
    | 'campus_tata_boga'
    | 'campus_seni'
    | 'kafe'
    | 'warteg'
    | 'warkop'
    | 'masjid'
    | 'kantor'
    | 'klinik';
  width: number;
  height: number;
  spawn: Point2D;
  walkPolygon: Point2D[];
  walkPolygons?: Point2D[][];
  blockedZones?: { x: number; y: number; rx: number; ry: number }[];
  portals: LocationPortal[];
  defaultFurniture: PlacedFurniture[];
  customSprites?: MapSpritePlacement[];
  bgTextureKey?: string;
  isEditable?: boolean;
}

export interface NpcScheduleSlot {
  startHour: number;
  endHour: number;
  location: LocationId;
  x: number;
  y: number;
  dir: Direction;
  activity: string;
  days?: number[]; // 1=Sen ... 7=Min; omitted = every day
  minPhase?: LifePhase;
  maxPhase?: LifePhase;
}

export type NpcExpression = 'neutral' | 'happy' | 'tired';
export type DialogueMood = 'normal' | 'happy' | 'serious' | 'sad' | 'neutral' | 'tired';

export interface DialogueCondition {
  minAffinity?: { npcId: string; value: number };
  minDay?: number;
  minHour?: number;
  maxHour?: number;
  requiredFlag?: string;
  forbiddenFlag?: string;
  minMoney?: number;
  minEnergy?: number;
}

export interface DialogueEffect {
  affinityDelta?: number;
  bypassAffinityCap?: boolean;
  moneyDelta?: number;
  energyDelta?: number;
  hungerDelta?: number;
  moodDelta?: number;
  ipkDelta?: number;
  addItem?: string;
  setFlag?: string;
  setFlags?: string[];
  setObjective?: string | null;
  triggerAction?: string;
}

export type GenderTextEntry =
  | string
  | {
      text?: string;
      byGender?: Partial<Record<Gender, string>>;
      cowok?: string;
      cewek?: string;
    };

export interface DialogueChoice {
  label: GenderTextEntry;
  nextNodeId?: string | null;
  conditions?: DialogueCondition;
  effects?: DialogueEffect;
  triggerCutsceneId?: string;
}

export interface DialogueNode {
  id: string;
  speaker: string; // NPC name/role, 'player', or 'narrator'
  npcId?: string;
  mood?: DialogueMood;
  revealName?: boolean;
  text?: GenderTextEntry;
  lines?: GenderTextEntry[];
  nextNodeId?: string | null;
  choices?: DialogueChoice[];
  conditions?: DialogueCondition;
  effects?: DialogueEffect;
  triggerCutsceneId?: string;
  triggerAction?: string;
  pauseClock?: boolean;
  isIntro?: boolean;
  skippable?: boolean;
}

export type DialogueAudience = 'same_gender' | 'opposite_gender' | 'any';
export type NpcDialogueType = 'chat' | 'question' | 'debate';

export interface NpcDialogueChoiceEffect {
  affinityDelta?: number;
  moodDelta?: number;
  energyDelta?: number;
}

export interface NpcDialogueChoice {
  label: GenderTextEntry;
  reply: GenderTextEntry;
  replyExpression?: NpcExpression;
  stance?: 'agree' | 'debate' | 'playful';
  effects?: NpcDialogueChoiceEffect;
  affinityDelta?: number;
  moodDelta?: number;
  energyDelta?: number;
}

export interface NpcConversationEntry {
  id: string;
  audience?: DialogueAudience;
  type?: NpcDialogueType;
  locations?: LocationId[];
  excludeLocations?: LocationId[];
  minAffinity?: number;
  expression?: NpcExpression;
  lines: GenderTextEntry[];
  choices?: NpcDialogueChoice[];
}

export type NpcDialogueEntry =
  | string
  | {
      id?: string;
      audience?: DialogueAudience;
      type?: NpcDialogueType;
      text?: string;
      lines?: GenderTextEntry[];
      byGender?: Partial<Record<Gender, string>>;
      cowok?: string;
      cewek?: string;
      expression?: NpcExpression;
      locations?: LocationId[];
      excludeLocations?: LocationId[];
      minAffinity?: number;
      choices?: NpcDialogueChoice[];
    };

export type CalendarMonth = 1 | 2 | 3 | 4;

export interface CalendarDate {
  month: CalendarMonth;
  day: number; // 1..14
}

export interface NpcConfig {
  id: string;
  name: string;
  role: string;
  roleLabel?: string;
  introNodeId?: string;
  introPrimaryLocations?: LocationId[];
  introNodeByLocation?: Partial<Record<LocationId, string>>;
  offLocationIntroNodeId?: string;
  romanceable?: boolean;
  minPhase?: LifePhase;
  group: 'kos_tier1' | 'kos_tier2' | 'kos_tier3' | 'khusus' | 'publik';
  bio: string;
  favoriteGifts: string[];
  appearance: CharacterAppearance;
  perkTitle: string;
  perkDescription: string;
  birthday?: CalendarDate;
  schedule: NpcScheduleSlot[];
  /** Opsional: jadwal khusus pasca-wisuda (Fase 3 / graduated). */
  phase3Schedule?: NpcScheduleSlot[];
  dialogues: {
    kenalan: NpcDialogueEntry[];
    teman: NpcDialogueEntry[];
    akrab: NpcDialogueEntry[];
    pacaran?: NpcDialogueEntry[];
    night?: NpcDialogueEntry[];
  };
}

export interface PendingOnlineOrder {
  id: string;
  outfitId: OutfitId;
  name: string;
  price: number;
  shippingFee: number;
  orderedDay: number;
  arrivalDay: number;
}

export interface ShopItem {
  id: string;
  name: string;
  category: 'makanan' | 'minuman' | 'bahan' | 'hadiah' | 'outfit' | 'furnitur';
  price: number;
  description: string;
  vendor?: 'warteg' | 'warkop' | 'kafe' | 'toko' | 'kantin' | 'fotokopi' | 'pasar' | 'klinik';
  source?: 'pasar' | 'online';
  imageUrl?: string;
  effects?: {
    energy?: number;
    hunger?: number;
    mood?: number;
  };
  outfitId?: OutfitId;
  outfitColor?: string;
  furnitureType?: string;
  furnitureLayer?: 'floor' | 'wall' | 'rug' | 'chair_back_away';
  seatDir?: Direction;
}

export interface RecipeConfig {
  id: string;
  name: string;
  unlockNpcId: string;
  unlockNpcName: string;
  durationMinutes: number;
  description: string;
  ingredients: { itemId: string; qty: number }[];
  effects: {
    energy?: number;
    hunger?: number;
    mood?: number;
  };
}

export interface JobConfig {
  id: string;
  name: string;
  type: 'part_time' | 'full_time' | 'business';
  location: LocationId;
  minPhase: LifePhase;
  requiredNpcId?: string;
  requiredAffinity?: number;
  /** Jika diisi, pekerjaan hanya tampil untuk jurusan ini (rute karier jurusan). */
  majorId?: MajorId;
  pay: number;
  durationHours: number;
  energyCost: number;
  hungerCost: number;
  moodDelta: number;
  description: string;
}

export interface KosTierConfig {
  tier: KosTier;
  name: string;
  locationId: LocationId;
  monthlyRent: number;
  moveInCost: number;
  curfewHour: number | null; // null = 24 jam
  sleepEnergyRestore: number;
  sleepMoodBonus: number;
  description: string;
  perks: string[];
}

export interface WasapMessage {
  id: string;
  npcId: string;
  sender: 'npc' | 'player';
  text: string;
  timestamp: string;
  /** Total hari berjalan in-game (`totalDaysPlayed`) saat pesan dikirim. Opsional agar save lama tetap kompatibel. */
  sentDay?: number;
  unread?: boolean;
  emergency?: boolean;
  quickReplies?: {
    label: string;
    replyText: string;
    affinityGain?: number;
    moneyDelta?: number;
    moodDelta?: number;
    npcFollowUp: string;
  }[];
}

export interface ActiveInteraction {
  id: string;
  kind: 'npc' | 'portal' | 'furniture' | 'animal';
  label: string;
  sublabel?: string;
  targetId: string;
  action?: string;
  x: number;
  y: number;
  seatDir?: Direction;
  /** Opsional: saat pemain sedang duduk dekat meja belajar/kerja/kantor, simpan target meja agar tombol ganda bisa tampil. */
  seatedDeskTarget?: ActiveInteraction;
}

export type DailyGoalKind =
  | 'attend_class'
  | 'study'
  | 'work'
  | 'hangout_npc'
  | 'eat_meal'
  | 'give_gift'
  | 'relax_or_pray'
  | 'kos_event';

export interface DailyGoal {
  id: string;
  kind: DailyGoalKind;
  title: string;
  hint: string;
  targetNpcId?: string;
  rewardMoney: number;
  rewardMood: number;
  rewardAffinity?: number;
  completed: boolean;
  claimed: boolean;
}

export interface KosEventChoice {
  label: string;
  sublabel: string;
  costMoney?: number;
  gainMoney?: number;
  energyDelta?: number;
  hungerDelta?: number;
  moodDelta?: number;
  affinityDeltas?: Record<string, number>;
  outcomeText: string;
  wasapFromNpcId?: string;
  wasapText?: string;
}

export interface KosLifeEvent {
  id: string;
  title: string;
  tag: string;
  theme: 'power' | 'budget' | 'rain' | 'package' | 'kos' | 'social';
  description: string;
  preferLateWeekOrLowMoney?: boolean;
  choices: KosEventChoice[];
}

export type CgTone = 'warm' | 'quiet' | 'somber';

export interface CgFrameConfig {
  id: string;
  imagePath: string;
  title?: string;
  description?: string;
  placeholderTitle?: string;
  placeholderDesc?: string;
  lines: string[];
  autoAdvanceMs?: number;
}

export interface CgCutsceneGroup {
  id: string;
  title: string;
  tone: CgTone;
  transitionMs: number;
  frames: CgFrameConfig[];
}

export interface GameState {
  started: boolean;
  hasSeenIntro: boolean;
  hasCompletedPhoneTutorial: boolean;
  metNpcs: string[];
  storyFlags: Record<string, boolean>;
  activeObjective: string | null;
  // Family Story Arc (cg2, cg3, cg5) & Sandwich Generation Economy
  pendingStoryEventId?: 'cg2' | 'cg3' | 'cg5' | null;
  cg2MessageDispatched?: boolean;
  lastStoryEventDay?: number;
  familyAllowanceOverrideCycles?: number;
  hospitalDebtRemaining?: number;
  hospitalInstallmentAmount?: number;
  familySupportActive?: boolean;
  playerName: string;
  appearance: CharacterAppearance;
  month: number; // 1+
  dayOfWeek: number; // 1=Sen ... 7=Min (7 hari = 1 bulan)
  hour: number; // 0..23
  minute: number; // 0..59
  money: number;
  /** Physical cash in player's pocket wallet (backward-compatible optional for old saves). */
  cash?: number;
  /** Digital bank / ATM balance used for M-Banking, Scan QR / NawaPay, salary, rent, and UKT. */
  bankBalance?: number;
  /** Up to 25 latest wallet mutation records (Cash & ATM). */
  walletHistory?: WalletTransaction[];
  energy: number; // 0..100
  hunger: number; // 0..100
  mood: number; // 0..100
  hygiene: number; // 0..100
  internetQuota: number; // 0..100
  electricityToken: number; // 0..100
  phase: LifePhase;
  kosTier: KosTier;
  location: LocationId;
  // Academic & career progression
  majorId?: MajorId;
  major: string;
  classesAttended: number;
  classesNeededToGraduate: number;
  grades: number[]; // 0..64 class grades (8 semesters x 8 meetings Q1..Q8; Q8 = UAS)
  alpaIndices?: number[]; // class slot indices (0..63) marked Alpa
  remedialUsedIndices?: number[]; // class slot indices (0..63) already remediated (max 1x)
  lastProcessedClassDay?: number; // totalDaysPlayed already processed for Alpa
  ipk: number; // 0.00 - 4.00 rounded to 2 decimals
  graduationTitle: string;
  graduated: boolean;
  /** Ilmu Kesehatan Monday theory briefing status (Pak Bambang -> Klinik dr. Karin). Defaults to false for old saves. */
  hasHealthPracticumBriefing?: boolean;
  /** Counters per Health Practicum module. */
  healthPracticumRuns?: Partial<Record<HealthPracticumMode, number>>;
  /** Best score & grade records per Health Practicum module (safe optional for old saves). */
  healthPracticumBest?: Partial<Record<HealthPracticumMode, HealthPracticumBestRecord>>;
  /** Accumulated EXP Jurusan from Ilmu Kesehatan Clinic practicums. */
  healthPracticumExp?: number;
  /** Total completed Clinic practicum sessions. */
  healthPracticumTotalDone?: number;
  // Post-graduation Career & Friday Payday System (Phase 3)
  careerLevel: number; // 1..4
  careerYear: number; // 1+
  careerQuarter: number; // 1..4
  careerTotalShifts: number;
  careerKpiAvg: number; // 0..100
  weeklyWorkDays: number; // 0..5 logged in current Mon-Fri cycle
  weeklyPendingSalary: number; // pays out every Friday!
  weeklyKpiScores: number[];
  fridayPaidWeekKey: string;
  careerPaydaysCount: number;
  currentJobId: string | null;
  interviewsPassed?: {
    chef?: boolean;
    [key: string]: boolean | undefined;
  };
  interviewCooldownUntilDay?: Record<string, number>;
  hasDoneHeadChefShift?: boolean;
  jobApplication?: JobApplicationState | null;
  jobApplicationCooldowns?: Partial<Record<JobApplicationLocation, number>>;
  /** Generic NawaJobs application records indexed by listing jobId */
  jobApplications?: Record<string, JobApplicationState>;
  /** Generic interview rejection cooldowns indexed by listing jobId */
  jobListingCooldowns?: Record<string, number>;
  /** Total completed shifts across S1 Seni Rupa & Desain NawaJobs roles */
  seniTotalShifts?: number;
  /** Current S1 Seni Rupa & Desain career rank level (1-3) */
  seniCareerLevel?: number;
  /** Total completed shifts across S1 Tata Boga NawaJobs roles (Kantin + Kafe) */
  bogaTotalShifts?: number;
  /** Current S1 Tata Boga career rank level (1-3) */
  bogaCareerLevel?: number;
  /** 2-session Nawa Corp office shift trackers (reset daily) */
  officeMorningShiftDone?: boolean;
  officeAfternoonShiftDone?: boolean;
  officeMorningMinigameId?: string | null;
  officeAfternoonMinigameId?: string | null;
  officeMorningScore?: number | null;
  officeShiftJobId?: string | null;
  completedShiftHistory?: Record<string, number>;
  partnerArfiActive: boolean;
  partnerGustavoActive: boolean;
  rentOverdueDays: number;
  // Daily cooldown trackers
  attendedClassToday: boolean;
  workedToday: boolean;
  workedJobIdsToday: string[];
  hasWorkedOnce?: boolean;
  totalPartTimeShifts?: number;
  totalOjolTrips?: number;
  ojolTripsToday?: number;
  vitaminsBoughtToday?: number;
  vitaminsUsedToday?: number;
  joggedToday?: boolean;
  joggingUnlocked?: boolean;
  joggingPlaysCount?: number;
  tidiedRoomToday?: boolean;
  perfumeActiveToday?: boolean;
  hasMiniFan?: boolean;
  catBond?: number; // 0..5 Kucing Oyen Kosan
  catFedToday?: boolean;
  mistyBond?: number; // 0..5 Maine Coon milik Jessyln
  mistyInteractedToday?: boolean;
  jagoInteractedToday?: boolean;
  hasCupang?: boolean; // permanen: Ikan Cupang di kamar kos
  cupangFedToday?: boolean;
  lovebirdInteractedToday?: boolean;
  catTreatCount?: number; // stok Treat Kucing Premium
  suitPlayedToday?: boolean;
  studyHangoutToday?: boolean;
  pasarKagetBoughtIds?: string[];
  prayedToday: boolean;
  talkedToday: Record<string, boolean>;
  giftedToday: Record<string, boolean>;
  affinityGainsToday: Record<string, number>;
  // Daily checklist, hangout quests & kos life events
  dailyGoals: DailyGoal[];
  dailyAllClaimedBonus: boolean;
  pendingKosEventId: string | null;
  activeKosEventBadge: { id: string; title: string; summary: string } | null;
  kosEventTriggeredToday: boolean;
  seenKosEventIds: string[];
  /** Per-NPC list of seen dialogue IDs for anti-repeat conversation selection */
  seenDialogueIds?: Record<string, string[]>;
  // Social & inventory
  affinity: Record<string, number>;
  mentorAffinity?: Record<string, number>;
  lastWorkVariantByMajor?: Record<string, string>;
  // Optional Romance / 1 Steady Partner System
  partnerNpcId?: string | null;
  datingDays?: number;
  lastDateDay?: number;
  /** Cooldown day per NPC when female MC chooses "Dipikir-pikir Dulu" */
  npcConfessCooldownUntilDay?: Record<string, number>;
  /** Count of times male MC asked a partner to treat on a paid date */
  datePartnerTreatedCount?: Record<string, number>;
  inventory: Record<string, number>; // gift/consumable counts
  fridgeInventory?: Record<string, number>; // shared kos fridge storage
  bagLevel?: UpgradeLevel; // 1=10 slots, 2=18 slots, 3=28 slots
  discoveredFavoriteGifts?: Record<string, string[]>; // npcId -> discovered favorite gift itemIds
  unlockedRecipes?: string[]; // cooking recipes unlocked from NPC chats
  ownedOutfits: OutfitId[];
  pendingOnlineOrders?: PendingOnlineOrder[];
  ownedFurnitureTypes: string[];
  bedLevel: UpgradeLevel;
  laptopLevel: LaptopLevel;
  // Weekly College Assignments & Campus Curfew
  weeklyAssignmentTitle?: string | null;
  weeklyAssignmentProgress?: number; // 0..100
  weeklyAssignmentSemester?: number;
  weeklyAssignmentCompleted?: boolean;
  weeklyAssignmentWeekKey?: string;
  campusWarningShownDay?: number;
  // Semester UKT Billing
  lastBilledSemester?: number;
  uktDueAmount?: number;
  uktOverdueCycles?: number;
  scholarshipDiscountActive?: boolean;
  // Semester 8 Thesis & Late-night CG4B
  thesisStage?: ThesisStage;
  thesisProgress?: number; // 0..100
  hasSeenThesisLateNightCg?: boolean;
  // Academic Warnings (SP 1, SP 2, DO)
  academicWarnings?: number; // 0..3
  academicWarningReason?: string | null;
  droppedOut?: boolean;
  nonDegreeTrack?: boolean;
  // 8-Year Ending (112 days) & Endless Mode
  hasReachedEnding?: boolean;
  endingId?: string | null;
  endlessMode?: boolean;
  roomFurniture: Record<'kos_tier1' | 'kos_tier2' | 'kos_tier3', PlacedFurniture[]>;
  storedFurniture?: PlacedFurniture[];
  // Interactive room decor states
  roomFanOn?: boolean;
  roomLampOn?: boolean;
  plantWateredDay?: number;
  // Emergency clinic debt (kasbon pingsan)
  clinicDebtRemaining?: number;
  // Bu Retno situational care cooldown tracker
  retnoLastCareDay?: number;
  /** Menyimpan hari (`totalDaysPlayed`) paling awal setiap Bab cerita NPC boleh terpicu (hari esok setelah afinitas cukup). */
  npcStoryReadyAfterDay?: Record<string, number>;
  // Smartphone
  messages: WasapMessage[];
  redeemedCodes?: string[];
  // Calendar, Seasons & Birthdays (Tahap 1)
  playerBirthday?: CalendarDate | null;
  lastPlayerBirthdayCelebratedYear?: number;
  lastNpcBirthdayGiftYear?: Record<string, number>;
  lastCalendarReminderDayKey?: string;
  // Tahap 2: Seasonal Events State
  durianHuntActive?: boolean;
  durianHuntYear?: number;
  durianHuntCollectedIds?: string[];
  durianHuntNpcScores?: Record<string, number>;
  durianHuntClaimedYear?: number;
  durianEventCompletedYear?: number;
  hutQuizClaimedYear?: number;
  pesta17ClaimedYear?: number;
  lastNewYearCelebratedYear?: number;
  // UI stats
  totalDaysPlayed: number;
}
