import type { CalendarDate, CalendarMonth } from '../types';

export const CALENDAR_DAYS_PER_MONTH = 14;
export const CALENDAR_MONTHS_PER_YEAR = 4;
export const CALENDAR_DAYS_PER_YEAR = CALENDAR_DAYS_PER_MONTH * CALENDAR_MONTHS_PER_YEAR; // 56

export interface CalendarDateInfo {
  totalDays: number;
  dayInYear: number; // 1..56
  calendarYear: number; // 1+
  calendarMonth: CalendarMonth; // 1..4
  calendarDay: number; // 1..14
  dayOfWeek: number; // 1=Sen ... 7=Min
  weekInMonth: 1 | 2; // 1 = Tgl 1..7, 2 = Tgl 8..14
}

export interface SeasonPhaseConfig {
  id: 'puncak_hujan' | 'pancaroba_cerah' | 'puncak_kemarau' | 'pancaroba_hujan';
  month: CalendarMonth;
  name: string;
  seasonGroup: 'Musim Hujan' | 'Musim Kemarau';
  emoji: string;
  shortDesc: string;
  /** Bobot probabilitas hari hujan (0..1) untuk fase musim ini. */
  rainProbability: number;
  badgeClass: string;
  cellTintClass: string;
}

export const SEASON_PHASES: Record<CalendarMonth, SeasonPhaseConfig> = {
  1: {
    id: 'puncak_hujan',
    month: 1,
    name: 'Puncak Hujan',
    seasonGroup: 'Musim Hujan',
    emoji: '🌧️',
    shortDesc: 'Sering hujan & mendung sejuk',
    rainProbability: 0.6,
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300/70',
    cellTintClass: 'from-sky-50 to-blue-50/70',
  },
  2: {
    id: 'pancaroba_cerah',
    month: 2,
    name: 'Pancaroba Cerah',
    seasonGroup: 'Musim Kemarau',
    emoji: '⛅',
    shortDesc: 'Berawan, gerimis sesekali',
    rainProbability: 0.25,
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300/70',
    cellTintClass: 'from-amber-50/70 to-emerald-50/50',
  },
  3: {
    id: 'puncak_kemarau',
    month: 3,
    name: 'Puncak Kemarau',
    seasonGroup: 'Musim Kemarau',
    emoji: '☀️',
    shortDesc: 'Cerah terik, golden hour pekat',
    rainProbability: 0.1,
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300/70',
    cellTintClass: 'from-orange-50/80 to-amber-50/60',
  },
  4: {
    id: 'pancaroba_hujan',
    month: 4,
    name: 'Pancaroba Hujan',
    seasonGroup: 'Musim Hujan',
    emoji: '🌦️',
    shortDesc: 'Sejuk, mendung & hujan sore',
    rainProbability: 0.45,
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300/70',
    cellTintClass: 'from-indigo-50/70 to-sky-50/60',
  },
};

export interface MonthlyCalendarEventConfig {
  id: string;
  month: CalendarMonth;
  day: number;
  title: string;
  shortTitle: string;
  emoji: string;
  description: string;
  timeLabel?: string;
  locationLabel: string;
  /** Penanda kesiapan ekspansi Tahap 2 (mini-game & CG event). */
  tahap2Ready?: boolean;
  reminderNpcId?: string;
  reminderText: string;
}

export const MONTHLY_CALENDAR_EVENTS: MonthlyCalendarEventConfig[] = [
  {
    id: 'hari_duren_sedunia',
    month: 1,
    day: 8,
    title: 'Hari Duren Sedunia',
    shortTitle: 'Hari Duren',
    emoji: '🍈',
    description: 'Acara Pak Joko! Kumpul warga & Lomba Cari Duren (90 detik).',
    timeLabel: '19:00',
    locationLabel: 'Pasar Nawasena',
    tahap2Ready: true,
    reminderNpcId: 'bu_retno',
    reminderText:
      'Pagi Nak! Malam ini pukul 19:00 ada Hari Duren Sedunia di Pasar Nawasena! Acara Pak Joko — kumpul warga & Lomba Cari Duren (90 detik).',
  },
  {
    id: 'hari_jadi_nawasena',
    month: 2,
    day: 4,
    title: 'Hari Jadi Kota Nawasena',
    shortTitle: 'HUT Nawasena',
    emoji: '🎊',
    description: 'Pesta diskon belanja & perayaan ulang tahun Kota Nawasena.',
    timeLabel: 'Seharian',
    locationLabel: 'Alun-alun & Pertokoan',
    tahap2Ready: true,
    reminderNpcId: 'bu_retno',
    reminderText:
      'Selamat Hari Jadi Kota Nawasena! Hari ini suasana kota ramai banget, banyak perayaan dan promo diskon di sekitar kota.',
  },
  {
    id: 'pesta_rakyat_17an',
    month: 3,
    day: 11,
    title: 'Pesta Rakyat / 17-an Gang Kos',
    shortTitle: 'Pesta 17-an',
    emoji: '🇮🇩',
    description: 'Lomba 17-an warga gang kos bareng tetangga & anak kos!',
    timeLabel: '09:00–17:00',
    locationLabel: 'Gang Kos Bu Retno',
    tahap2Ready: true,
    reminderNpcId: 'bu_retno',
    reminderText:
      'Pagi Nak! Hari ini Pesta Rakyat / 17-an di Gang Kos! Jangan lupa ikut meramaikan lomba bareng warga kos ya!',
  },
  {
    id: 'malam_tahun_baru',
    month: 4,
    day: 14,
    title: 'Malam Tahun Baru',
    shortTitle: 'Tahun Baru',
    emoji: '🎆',
    description: 'Perayaan malam akhir tahun mulai 18.00+ & pesta kembang api.',
    timeLabel: '18:00–23:59',
    locationLabel: 'Kota Nawasena',
    tahap2Ready: true,
    reminderNpcId: 'bu_retno',
    reminderText:
      'Hari terakhir di tahun ini, Nak! Nanti malam mulai jam 18.00 ada perayaan Malam Tahun Baru dan kembang api di Kota Nawasena!',
  },
];

export const CALENDAR_DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export function getCalendarDateFromTotalDays(totalDaysPlayed: number): CalendarDateInfo {
  const totalDays = Math.max(1, Math.floor(totalDaysPlayed || 1));
  const dayInYear = ((totalDays - 1) % CALENDAR_DAYS_PER_YEAR) + 1;
  const calendarYear = Math.floor((totalDays - 1) / CALENDAR_DAYS_PER_YEAR) + 1;
  const calendarMonth = (Math.floor((dayInYear - 1) / CALENDAR_DAYS_PER_MONTH) + 1) as CalendarMonth;
  const calendarDay = ((dayInYear - 1) % CALENDAR_DAYS_PER_MONTH) + 1;
  const dayOfWeek = ((calendarDay - 1) % 7) + 1;
  const weekInMonth: 1 | 2 = calendarDay <= 7 ? 1 : 2;
  return {
    totalDays,
    dayInYear,
    calendarYear,
    calendarMonth,
    calendarDay,
    dayOfWeek,
    weekInMonth,
  };
}

export function getSeasonPhase(month: CalendarMonth): SeasonPhaseConfig {
  return SEASON_PHASES[month] || SEASON_PHASES[1];
}

export function getMonthLabel(month: CalendarMonth): string {
  return `Bulan ${month}`;
}

export function formatCalendarDate(date: CalendarDate): string {
  return `Bln ${date.month}, Tgl ${date.day}`;
}

export function isSameCalendarDate(a?: CalendarDate | null, b?: CalendarDate | null): boolean {
  if (!a || !b) return false;
  return a.month === b.month && a.day === b.day;
}

export function getEventsForCalendarDate(
  month: CalendarMonth,
  day: number
): MonthlyCalendarEventConfig[] {
  return MONTHLY_CALENDAR_EVENTS.filter((ev) => ev.month === month && ev.day === day);
}

/**
 * Deterministic daily weather roll based on the active seasonal phase.
 * Returns true if today is a rainy day (afternoon-evening rain window).
 */
export function isRainyDayForSeason(totalDaysPlayed: number): boolean {
  if (totalDaysPlayed < 2) return false;
  const cal = getCalendarDateFromTotalDays(totalDaysPlayed);
  const season = getSeasonPhase(cal.calendarMonth);
  // Deterministic hash in [0, 1) so weather never flickers mid-day or on reload
  const seed = Math.sin(totalDaysPlayed * 12.9898 + cal.calendarMonth * 78.233) * 43758.5453;
  const roll = seed - Math.floor(seed);
  return roll < season.rainProbability;
}

export function getCalendarDayKey(cal: CalendarDateInfo): string {
  return `y${cal.calendarYear}_m${cal.calendarMonth}_d${cal.calendarDay}`;
}

// ---------------------------------------------------------------------------
// TAHAP 2 — TOKO DUREN MUSIMAN, LOMBA CARI DUREN, HUT, 17-AN & TAHUN BARU
// ---------------------------------------------------------------------------

export interface SeasonalShopItemRef {
  itemId: string;
  month: CalendarMonth;
}

export const SEASONAL_SHOP_ITEM_IDS: Record<CalendarMonth, string[]> = {
  1: ['durian_item', 'es_duren', 'ketan_duren'],
  2: ['mangga_harum', 'rujak_segar'],
  3: ['semangka_dingin', 'es_kelapa_muda'],
  4: ['pisang_goreng_hangat', 'wedang_jahe'],
};

export const SEASONAL_SHOP_TITLE: Record<CalendarMonth, string> = {
  1: 'Toko Duren Pasar Nawasena',
  2: 'Toko Musiman • Buah Tropis',
  3: 'Toko Musiman • Segar Kemarau',
  4: 'Toko Musiman • Jajanan Hangat',
};

export interface DurianHuntSpot {
  id: string;
  location: 'gang_kos' | 'area_pasar' | 'area_kampus' | 'area_kafe';
  x: number;
  y: number;
  label: string;
}

/** 10 spot outdoor tersebar di seluruh kota KECUALI area/interior Kantor Nawa Corp (semua di dalam walkPolygon). */
export const DURIAN_HUNT_SPOTS: DurianHuntSpot[] = [
  { id: 'duren_pasar_1', location: 'area_pasar', x: 365, y: 725, label: 'Duren dekat Gerbang Pasar' },
  { id: 'duren_pasar_2', location: 'area_pasar', x: 635, y: 515, label: 'Duren di Tengah Pasar' },
  { id: 'duren_pasar_3', location: 'area_pasar', x: 445, y: 420, label: 'Duren dekat Los Ikan' },
  { id: 'duren_gang_1', location: 'gang_kos', x: 325, y: 515, label: 'Duren di Gang Kos' },
  { id: 'duren_gang_2', location: 'gang_kos', x: 555, y: 530, label: 'Duren dekat Warkop' },
  { id: 'duren_gang_3', location: 'gang_kos', x: 685, y: 545, label: 'Duren Ujung Gang Kos' },
  { id: 'duren_kampus_1', location: 'area_kampus', x: 520, y: 540, label: 'Duren di Taman Kampus' },
  { id: 'duren_kampus_2', location: 'area_kampus', x: 720, y: 480, label: 'Duren dekat Gerbang Kampus' },
  { id: 'duren_kafe_1', location: 'area_kafe', x: 245, y: 675, label: 'Duren dekat Kafe Senja' },
  { id: 'duren_kafe_2', location: 'area_kafe', x: 435, y: 295, label: 'Duren di Trotoar Jl. Kafe' },
];

export interface DurianParticipantDef {
  npcId: string;
  name: string;
  minScore: number;
  maxScore: number;
}

export const DURIAN_PARTICIPANTS: DurianParticipantDef[] = [
  { npcId: 'rendi', name: 'Rendi', minScore: 2, maxScore: 5 },
  { npcId: 'gustavo', name: 'Gustavo', minScore: 3, maxScore: 6 },
  { npcId: 'dinda', name: 'Dinda', minScore: 1, maxScore: 4 },
  { npcId: 'tania', name: 'Tania', minScore: 2, maxScore: 5 },
  { npcId: 'ferry', name: 'Ferry', minScore: 1, maxScore: 4 },
];

export const DURIAN_HATERS: Record<string, string> = {
  karin: '"Aduh, baunya sampai mana-mana! Aku nunggu di luar pasar aja ya, pusing!"',
  jessyln: '"Nggak sudi pegang duren, baunya nggak hilang seminggu!"',
  dimas: '"Skip dulu deh, lihat durinya aja udah merinding apalagi cium baunya!"',
};

export const DURIAN_LOVERS = new Set(['rendi', 'gustavo', 'bu_retno', 'tania', 'ferry', 'bang_den']);

export function rollDurianNpcScores(year: number): Record<string, number> {
  const scores: Record<string, number> = {};
  DURIAN_PARTICIPANTS.forEach((p, idx) => {
    const seed = Math.sin((year * 97 + idx * 31 + 13) * 12.9898) * 43758.5453;
    const r = seed - Math.floor(seed);
    scores[p.npcId] = p.minScore + Math.floor(r * (p.maxScore - p.minScore + 1));
  });
  return scores;
}

export interface HutQuizQuestion {
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
}

export const HUT_NAWASENA_QUIZ: HutQuizQuestion[] = [
  {
    question: 'Kapan Hari Jadi Kota Nawasena dirayakan setiap tahunnya?',
    options: ['Bulan 1, Tanggal 8', 'Bulan 2, Tanggal 4', 'Bulan 3, Tanggal 11'],
    correctIndex: 1,
  },
  {
    question: 'Berapa total hari dalam 1 tahun kalender Kota Nawasena?',
    options: ['28 hari', '56 hari', '112 hari'],
    correctIndex: 1,
  },
  {
    question: 'Toko musiman di Pasar Nawasena berubah menjadi Toko Duren saat fase musim apa?',
    options: ['Puncak Hujan (Bulan 1)', 'Puncak Kemarau (Bulan 3)', 'Pancaroba Hujan (Bulan 4)'],
    correctIndex: 0,
  },
];

export function isHutNawasenaDiscountDay(totalDaysPlayed: number): boolean {
  const cal = getCalendarDateFromTotalDays(totalDaysPlayed);
  return cal.calendarMonth === 2 && cal.calendarDay === 4;
}

export function isDurianEventDay(totalDaysPlayed: number): boolean {
  const cal = getCalendarDateFromTotalDays(totalDaysPlayed);
  return cal.calendarMonth === 1 && cal.calendarDay === 8;
}

export function isDurianEventActiveTime(totalDaysPlayed: number, hour: number): boolean {
  return isDurianEventDay(totalDaysPlayed) && hour >= 19;
}

export function isPesta17Day(totalDaysPlayed: number): boolean {
  const cal = getCalendarDateFromTotalDays(totalDaysPlayed);
  return cal.calendarMonth === 3 && cal.calendarDay === 11;
}

export function isNewYearEveWindow(totalDaysPlayed: number, hour: number): boolean {
  const cal = getCalendarDateFromTotalDays(totalDaysPlayed);
  return cal.calendarMonth === 4 && cal.calendarDay === 14 && hour >= 18;
}

export const DURIAN_HUNT_DURATION_SECONDS = 90;

export const DURIAN_BRIEFING_PARTICIPANT_IDS = [
  'rendi',
  'lia',
  'kang_epat',
  'gustavo',
  'tania',
  'dinda',
  'ferry',
] as const;

export interface DurianBriefingLine {
  speaker: string;
  npcId?: string;
  text: string;
}

export const DURIAN_BRIEFING_LINES: DurianBriefingLine[] = [
  {
    speaker: 'Pak Joko',
    npcId: 'pak_joko',
    text: 'Perhatian semuanya! Malam ini Kota Nawasena merayakan Hari Duren Sedunia! Waktu pencarian kita tepat 90 detik.',
  },
  {
    speaker: 'Pak Joko',
    npcId: 'pak_joko',
    text: 'Duren sudah disebar di seluruh sudut kota—Gang Kos, Kampus, Kafe, dan Pasar—KECUALI kawasan Kantor Nawa Corp.',
  },
  {
    speaker: 'Pak Joko',
    npcId: 'pak_joko',
    text: 'Juara 1 bawa pulang 5 Durian Utuh, Juara 2 dapat 3 Duren, dan Juara 3 dapat 1 Duren!',
  },
  {
    speaker: 'Rendi',
    npcId: 'rendi',
    text: 'Mantap! Jangan sampai kalah duluan nih, aku udah hafal aroma duren matang!',
  },
  {
    speaker: 'Lia',
    npcId: 'lia',
    text: 'Ayo gas! Yang paling cepat dapat banyak, traktir es teh ya!',
  },
  {
    speaker: 'Pak Joko',
    npcId: 'pak_joko',
    text: 'Siap di posisi masing-masing... Satu... dua... tiga... MULAI!',
  },
];

export const DURIAN_SEARCH_BUBBLES: string[] = [
  'Eh jangan ambil yang di situ!',
  'Aduh, baunya ketemu tapi buahnya di mana?!',
  'Kayaknya tadi ada di dekat sini deh...',
  'Gas terus! Tinggal dikit lagi!',
  'Wangi banget, pasti di balik pot!',
  'Jangan rebutan ya!',
];

export interface DurianScatterNpcPoint {
  npcId: string;
  location: 'area_pasar' | 'gang_kos' | 'area_kampus' | 'area_kafe';
  x: number;
  y: number;
}

/** Titik sebar peserta NPC selama Lomba Cari Duren (semua di dalam walkPolygon, TIDAK di Kantor). */
export const DURIAN_SCATTER_NPC_SPOTS: DurianScatterNpcPoint[] = [
  { npcId: 'gustavo', location: 'area_pasar', x: 520, y: 500 },
  { npcId: 'kang_epat', location: 'area_pasar', x: 420, y: 675 },
  { npcId: 'rendi', location: 'gang_kos', x: 455, y: 510 },
  { npcId: 'dinda', location: 'gang_kos', x: 645, y: 495 },
  { npcId: 'lia', location: 'area_kampus', x: 560, y: 495 },
  { npcId: 'tania', location: 'area_kafe', x: 255, y: 590 },
  { npcId: 'ferry', location: 'area_kafe', x: 350, y: 295 },
];

export interface DurianMingleSpot {
  npcId: string;
  x: number;
  y: number;
  dir: 'up_left' | 'up_right' | 'down_left' | 'down_right';
  isHater?: boolean;
}

/** Semua warga berkumpul mencar di Pasar sebelum briefing dimulai (termasuk yang tidak suka duren). */
export const DURIAN_PASAR_MINGLING_SPOTS: DurianMingleSpot[] = [
  { npcId: 'rendi', x: 365, y: 670, dir: 'up_right' },
  { npcId: 'lia', x: 410, y: 650, dir: 'down_left' },
  { npcId: 'gustavo', x: 540, y: 560, dir: 'down_left' },
  { npcId: 'tania', x: 485, y: 440, dir: 'down_right' },
  { npcId: 'dinda', x: 575, y: 450, dir: 'down_left' },
  { npcId: 'ferry', x: 650, y: 560, dir: 'up_left' },
  { npcId: 'kang_epat', x: 335, y: 535, dir: 'down_right' },
  // Tim anti-duren tetap hadir di pinggiran pasar, jauh dari lapak duren
  { npcId: 'karin', x: 735, y: 490, dir: 'down_left', isHater: true },
  { npcId: 'jessyln', x: 775, y: 520, dir: 'up_left', isHater: true },
  { npcId: 'dimas', x: 690, y: 645, dir: 'up_left', isHater: true },
];

export const DURIAN_PRE_BRIEFING_CHAT: Record<string, string> = {
  rendi: '"Woy! Malam ini aku yakin juara 1. Udah latihan nyium bau duren dari gang sebelah!"',
  lia: '"Seru banget Pasar ramai malam-malam! Jangan lupa ngobrol dulu sebelum Pak Joko mulai lombanya."',
  gustavo: '"Strategi juara tuh cek sudut-sudut kota dulu. Aku udah siapin kantong buat 5 duren!"',
  tania: '"Hati-hati ya, katanya durennya nggak ada di area Kantor Nawa Corp—cuma di sekitar kota!"',
  dinda: '"Keren banget lampu-lampunya! Semoga kebagian minimal 1 duren buat oleh-oleh!"',
  ferry: '"Sini-sini, kalau nanti ketemu duren di dekat Warkop jangan berebut ya haha!"',
  kang_epat: '"Siap gas keliling kota! Ojol kalah cepat sama pencari duren malam ini!"',
  karin: '"Aduh, baunya sampai sini... Aku nunggu di pinggiran pasar aja ya, pusing banget!"',
  jessyln: '"Nggak sudi pegang duren, baunya nggak hilang seminggu! Aku cuma nemenin lihat keramaian."',
  dimas: '"Skip lomba dulu deh, lihat durinya aja udah merinding apalagi cium baunya!"',
};


