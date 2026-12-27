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
  /** Judul tugas mingguan per semester (opsional; fallback ke daftar IT). */
  weeklyTitlesBySemester?: string[];
  /** Dosen penilai utama jurusan (tampil di layar hasil nilai). */
  lecturerName: string;
  lecturerRole: string;
  lecturerNpcId: string;
  /** Ruangan kuliah khusus jurusan (jika ada). */
  roomId?: 'campus_tata_boga' | 'campus_seni';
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
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali',
    lecturerNpcId: 'pak_bambang',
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
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali',
    lecturerNpcId: 'pak_bambang',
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
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali',
    lecturerNpcId: 'pak_bambang',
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
  tata_boga: {
    id: 'tata_boga',
    lecturerName: 'Bu Endang',
    lecturerRole: 'Kepala Lab Dapur',
    lecturerNpcId: 'endang',
    roomId: 'campus_tata_boga',
    name: 'S1 Tata Boga',
    shortLabel: 'S1 Tata Boga',
    degreeTitle: 'Sarjana Tata Boga',
    emoji: '🍳',
    difficultyLabel: 'Seru · Presisi',
    accentBg: 'bg-[#FBEFE2]',
    accentBorder: 'border-[#B5573A]',
    accentText: 'text-[#5A2A1B]',
    badgeBg: 'bg-[#B5573A]/15',
    badgeText: 'text-[#8A3F27]',
    summary: 'Cocok buat kamu yang suka masak, kue, dan penataan hidangan. Praktik di Lab Dapur Kampus bareng Bu Endang.',
    strengths: '4 praktik: Kontrol Api, Plating Resep, Potong Bahan, & Racik Bumbu. Karier: Prep Cook → Head Chef/Katering.',
    challenge: 'Butuh tangan tenang menjaga suhu api & urutan plating yang tepat waktu.',
    classroomTopicsByYear: [
      'Dasar Teknik Dapur & Sanitasi',
      'Pastry, Bakery & Menu Nusantara',
      'Manajemen Dapur & Kuliner Katering',
      'Riset Menu & Tugas Akhir Kuliner',
    ],
    weeklyAssignmentFallback: 'Tugas Mingguan Tata Boga',
    weeklyTitlesBySemester: [
      'Laporan Sanitasi & Teknik Potong',
      'Resep Dasar Saus & Kaldu',
      'Eksperimen Adonan & Pastry',
      'Menu Nusantara Modern',
      'Costing & Harga Pokok Menu',
      'Manajemen Dapur & Katering',
      'Riset Inovasi Menu',
      'Proposal Tugas Akhir Kuliner',
    ],
  },
  seni_desain: {
    id: 'seni_desain',
    lecturerName: 'Pak Gunawan',
    lecturerRole: 'Pembimbing Studio',
    lecturerNpcId: 'gunawan',
    roomId: 'campus_seni',
    name: 'S1 Seni Rupa & Desain',
    shortLabel: 'S1 Seni & Desain',
    degreeTitle: 'Sarjana Seni Rupa & Desain',
    emoji: '🎨',
    difficultyLabel: 'Santai · Kreatif',
    accentBg: 'bg-[#EEF1E4]',
    accentBorder: 'border-[#7C8F66]',
    accentText: 'text-[#3E3426]',
    badgeBg: 'bg-[#7C8F66]/20',
    badgeText: 'text-[#52633F]',
    summary: 'Cocok buat kamu yang peka warna dan suka berkarya. Berlatih di Studio Seni & Desain bareng Pak Gunawan.',
    strengths: '4 praktik: Racik Pigmen, Jiplak Sketsa, Komposisi Grid 3×3, & Uji Harmoni Warna. Karier: Ilustrator → Art Director.',
    challenge: 'Butuh mata peka mencocokkan warna target dengan takaran pigmen yang pas.',
    classroomTopicsByYear: [
      'Dasar Rupa, Warna & Komposisi',
      'Ilustrasi & Desain Grafis',
      'Desain Komunikasi Visual & Branding',
      'Riset Seni & Tugas Akhir Karya',
    ],
    weeklyAssignmentFallback: 'Tugas Mingguan Seni Rupa & Desain',
    weeklyTitlesBySemester: [
      'Sketsa Bentuk & Gelap-Terang',
      'Teori Warna & Palet',
      'Komposisi & Tata Letak',
      'Ilustrasi Karakter',
      'Desain Grafis & Tipografi',
      'Branding & Identitas Visual',
      'Pameran & Portofolio',
      'Proposal Karya Tugas Akhir',
    ],
  },
};

export const PLAYABLE_MAJORS: MajorDefinition[] = [
  MAJOR_REGISTRY.it,
  MAJOR_REGISTRY.manajemen,
  MAJOR_REGISTRY.komunikasi,
  MAJOR_REGISTRY.tata_boga,
  MAJOR_REGISTRY.seni_desain,
];

/**
 * Planned majors for future updates (displayed as a compact roadmap teaser in New Game).
 */
export const UPCOMING_MAJOR_TEASERS: UpcomingMajorTeaser[] = [
  { id: 'psikologi', name: 'Psikologi', emoji: '🧠', note: 'Segera Hadir' },
];

export function normalizeMajorId(raw?: string | null): MajorId {
  if (raw === 'manajemen') return 'manajemen';
  if (raw === 'komunikasi') return 'komunikasi';
  if (raw === 'tata_boga') return 'tata_boga';
  if (raw === 'seni_desain') return 'seni_desain';
  return 'it';
}

export function getMajorDef(majorId?: MajorId | string | null): MajorDefinition {
  return MAJOR_REGISTRY[normalizeMajorId(majorId)];
}

export interface ActiveClassroomConfig {
  roomId: 'campus_classroom' | 'campus_tata_boga' | 'campus_seni';
  roomName: string;
  lecturerNpcId: string;
  lecturerName: string;
  lecturerRole: string;
  actionHint: string;
}

/**
 * Centralized routing helper mapping a player's active major to the single
 * classroom/studio/lab room, lecturer NPC, and interaction hint for daily classes.
 */
export function getActiveClassroomConfig(
  majorId?: MajorId | string | null
): ActiveClassroomConfig {
  const def = getMajorDef(majorId);
  if (def.id === 'tata_boga') {
    return {
      roomId: 'campus_tata_boga',
      roomName: 'Lab Dapur Kampus',
      lecturerNpcId: 'endang',
      lecturerName: 'Bu Endang',
      lecturerRole: 'Kepala Lab Dapur',
      actionHint: 'Ketuk Meja Kompor / Bu Endang untuk mulai praktik',
    };
  }
  if (def.id === 'seni_desain') {
    return {
      roomId: 'campus_seni',
      roomName: 'Studio Seni & Desain',
      lecturerNpcId: 'gunawan',
      lecturerName: 'Pak Gunawan',
      lecturerRole: 'Pembimbing Studio',
      actionHint: 'Ketuk Easel / Pak Gunawan untuk mulai studio',
    };
  }
  return {
    roomId: 'campus_classroom',
    roomName: 'Ruang Kelas',
    lecturerNpcId: 'pak_bambang',
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali',
    actionHint: 'Ketuk Papan Tulis / Podium untuk mulai kelas',
  };
}
