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
    description: 'Lomba cari duren keliling Kota Nawasena (kecuali area kantor).',
    timeLabel: '08:00–20:00',
    locationLabel: 'Seluruh Kota (non-kantor)',
    tahap2Ready: true,
    reminderNpcId: 'bu_retno',
    reminderText:
      'Pagi Nak! Hari ini Hari Duren Sedunia di Kota Nawasena! Katanya ada lomba cari duren keliling kota (kecuali area kantor). Seru nih!',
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
