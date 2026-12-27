import type { JobConfig } from '../types';

export type DifficultyTier = 1 | 2 | 3 | 4;

export interface DifficultyMeta {
  tier: DifficultyTier;
  label: string;
  badgeText: string;
  rewardBonusPct: number;
  gradeAThreshold: number;
  gradeBThreshold: number;
}

export const TATA_BOGA_VARIANTS = [
  'kontrol_api',
  'plating_resep',
  'potong_bahan',
  'racik_bumbu',
] as const;
export type TataBogaVariant = (typeof TATA_BOGA_VARIANTS)[number];

export const SENI_VARIANTS = [
  'racik_pigmen',
  'jiplak_sketsa',
  'komposisi_grid',
  'harmoni_warna',
] as const;
export type SeniVariant = (typeof SENI_VARIANTS)[number];

export const TATA_BOGA_VARIANT_LABELS: Record<TataBogaVariant, string> = {
  kontrol_api: 'Kontrol Api Kompor',
  plating_resep: 'Plating & Resep Juri',
  potong_bahan: 'Prep & Potong Bahan',
  racik_bumbu: 'Racik Bumbu & Rasa',
};

export const SENI_VARIANT_LABELS: Record<SeniVariant, string> = {
  racik_pigmen: 'Lab Racik Pigmen',
  jiplak_sketsa: 'Jiplak Sketsa Kanvas',
  komposisi_grid: 'Komposisi & Grid 3×3',
  harmoni_warna: 'Uji Harmoni & Kontras',
};

const TIER_LABELS: Record<DifficultyTier, string> = {
  1: 'Dasar',
  2: 'Menengah',
  3: 'Lanjut',
  4: 'Tugas Akhir',
};

/**
 * Centralized 4-tier difficulty helper mapped dynamically to the repo's
 * semester count (default 8 semesters in Nawasena University).
 * - Tier 1 (Dasar): Sem 1–2
 * - Tier 2 (Menengah): Sem 3–4
 * - Tier 3 (Lanjut): Sem 5–6
 * - Tier 4 (Tugas Akhir): Sem 7–8
 */
export function getSemesterDifficulty(
  semester: number,
  maxSemester = 8
): DifficultyMeta {
  const safeMax = Math.max(4, maxSemester);
  const clampedSem = Math.max(1, Math.min(safeMax, Math.floor(semester || 1)));
  const ratio = clampedSem / safeMax;
  const tier: DifficultyTier =
    ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
  return {
    tier,
    label: TIER_LABELS[tier],
    badgeText: `Sem ${clampedSem} · ${TIER_LABELS[tier]}`,
    rewardBonusPct: tier === 1 ? 0 : tier === 2 ? 10 : tier === 3 ? 20 : 30,
    gradeAThreshold: tier === 1 ? 78 : tier === 2 ? 82 : tier === 3 ? 86 : 89,
    gradeBThreshold: tier === 1 ? 58 : tier === 2 ? 62 : tier === 3 ? 66 : 70,
  };
}

/**
 * Maps career job rank / minPhase to equivalent difficulty tier for work mode:
 * - Entry (minPhase 1) -> Tier 2 (Menengah)
 * - Mid (minPhase 2) -> Tier 3 (Lanjut)
 * - Top (minPhase 3) -> Tier 4 (Ahli)
 */
export function getWorkDifficulty(job?: JobConfig): DifficultyMeta {
  const minPhase = job?.minPhase ?? 1;
  const tier: DifficultyTier = minPhase >= 3 ? 4 : minPhase === 2 ? 3 : 2;
  const label = tier === 4 ? 'Ahli' : TIER_LABELS[tier];
  return {
    tier,
    label,
    badgeText: `Shift Kerja · ${label}`,
    rewardBonusPct: tier === 2 ? 10 : tier === 3 ? 20 : 30,
    gradeAThreshold: tier === 2 ? 82 : tier === 3 ? 86 : 90,
    gradeBThreshold: tier === 2 ? 62 : tier === 3 ? 66 : 70,
  };
}

export function pickDailyVariant<T extends string>(
  variants: readonly T[],
  sessionIndex: number
): T {
  const idx = Math.abs(Math.floor(sessionIndex || 0)) % variants.length;
  return variants[idx];
}

export function pickWorkVariant<T extends string>(
  variants: readonly T[],
  lastVariant?: string | null,
  seed = 0
): T {
  const start = Math.abs(Math.floor(seed)) % variants.length;
  const candidate = variants[start];
  if (!lastVariant || candidate !== lastVariant) return candidate;
  return variants[(start + 1) % variants.length];
}
