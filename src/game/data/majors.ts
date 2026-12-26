import type { MajorId } from '../types';

export interface MajorDefinition {
  id: MajorId;
  name: string;
  shortLabel: string;
  degreeTitle: string;
  emoji: string;
  difficultyLabel: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  summary: string;
  strengths: string;
  challenge: string;
  classroomTopicsByYear: [string, string, string, string];
  weeklyAssignmentFallback: string;
}

export interface UpcomingMajorTeaser {
  id: string;
  name: string;
  emoji: string;
  note: string;
}

/**
 * Modular registry of all playable college majors at Nawasena University.
 * Adding a new major only requires registering its metadata here, adding its
 * semester assignment titles in academic_and_ending.json, and plugging its
 * question bank into KuliahITMiniGame.
 */
export const MAJOR_REGISTRY: Record<MajorId, MajorDefinition> = {
  it: {
    id: 'it',
    name: 'S1 Teknik Informatika (IT)',
    shortLabel: 'S1 TI',
    degreeTitle: 'Sarjana Teknik Informatika',
    emoji: '💻',
    difficultyLabel: 'Menantang · Logika',
    accentBg: 'bg-[#E9F1F7]',
    accentBorder: 'border-[#3D6582]',
    accentText: 'text-[#244156]',
    badgeBg: 'bg-[#3D6582]/15',
    badgeText: 'text-[#284C66]',
    summary: 'Cocok buat kamu yang suka pemecahan masalah teknis, coding ringan, dan logika.',
    strengths: 'Mini-game seru: cari bug kode, susun algoritma, sambung jaringan, & poin IT.',
    challenge: 'Tempo soal paling cepat dibanding jurusan lain — seru untuk kejar IPK tinggi!',
    classroomTopicsByYear: [
      'Algoritma & Logika Dasar',
      'Struktur Data',
      'Rekayasa Perangkat Lunak',
      'Metodologi & Tugas Akhir',
    ],
    weeklyAssignmentFallback: 'Tugas Mingguan Teknik Informatika',
  },
  manajemen: {
    id: 'manajemen',
    name: 'S1 Manajemen & Bisnis Digital',
    shortLabel: 'S1 Manajemen',
    degreeTitle: 'Sarjana Manajemen & Bisnis Digital',
    emoji: '📊',
    difficultyLabel: 'Santai · Strategi',
    accentBg: 'bg-[#F8EAE0]',
    accentBorder: 'border-[#C96B36]',
    accentText: 'text-[#4A2E1B]',
    badgeBg: 'bg-[#C96B36]/15',
    badgeText: 'text-[#9A471A]',
    summary: 'Cocok buat kamu yang ingin main lebih rileks sambil belajar bisnis & pemasaran UMKM.',
    strengths: 'Timer kelas lebih lega: audit proposal, alur kampanye, distribusi tim, & ide bisnis.',
    challenge: 'Butuh ketelitian membaca angka laporan & memilih strategi usaha yang tepat.',
    classroomTopicsByYear: [
      'Pengantar Manajemen & Bisnis Digital',
      'Strategi Branding & Perilaku Konsumen',
      'Manajemen Keuangan UMKM & Pemasaran',
      'Metodologi Riset & Skripsi Bisnis',
    ],
    weeklyAssignmentFallback: 'Tugas Mingguan Manajemen Bisnis',
  },
  komunikasi: {
    id: 'komunikasi',
    name: 'S1 Ilmu Komunikasi & Media',
    shortLabel: 'S1 Komunikasi',
    degreeTitle: 'Sarjana Ilmu Komunikasi & Media',
    emoji: '🎙️',
    difficultyLabel: 'Seimbang · Kreatif',
    accentBg: 'bg-[#EEF4EA]',
    accentBorder: 'border-[#4E7A5B]',
    accentText: 'text-[#24432E]',
    badgeBg: 'bg-[#4E7A5B]/15',
    badgeText: 'text-[#2E5D3C]',
    summary: 'Cocok buat kamu yang suka dunia konten kreatif, jurnalistik, PR, dan media sosial.',
    strengths: 'Soal verbal ramah pemula: edit naskah siaran pers, alur konten, & brief media.',
    challenge: 'Menjaga fokus pada kata kunci editorial & urutan produksi konten yang tepat.',
    classroomTopicsByYear: [
      'Pengantar Ilmu Komunikasi & Media',
      'Jurnalistik & Penulisan Kreatif',
      'Public Relations & Strategi Media Sosial',
      'Metodologi Riset Media & Tugas Akhir',
    ],
    weeklyAssignmentFallback: 'Tugas Mingguan Ilmu Komunikasi',
  },
};

export const PLAYABLE_MAJORS: MajorDefinition[] = [
  MAJOR_REGISTRY.it,
  MAJOR_REGISTRY.manajemen,
  MAJOR_REGISTRY.komunikasi,
];

/**
 * Planned majors for future updates (displayed as a compact roadmap teaser in New Game).
 */
export const UPCOMING_MAJOR_TEASERS: UpcomingMajorTeaser[] = [
  { id: 'dkv', name: 'DKV', emoji: '🎨', note: 'Segera Hadir' },
  { id: 'psikologi', name: 'Psikologi', emoji: '🧠', note: 'Segera Hadir' },
];

export function normalizeMajorId(raw?: string | null): MajorId {
  if (raw === 'manajemen') return 'manajemen';
  if (raw === 'komunikasi') return 'komunikasi';
  return 'it';
}

export function getMajorDef(majorId?: MajorId | string | null): MajorDefinition {
  return MAJOR_REGISTRY[normalizeMajorId(majorId)];
}
