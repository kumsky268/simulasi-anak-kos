import type {
  HealthPracticumDifficulty,
  HealthPracticumMode,
  LocationId,
  MajorId,
} from '../types';

export type ClassroomRoomId = 'campus_classroom' | 'campus_tata_boga' | 'campus_seni' | 'klinik';
export type ClassMiniGameKind = 'quiz' | 'tata_boga' | 'seni_desain';
export type QuizMajorTheme = 'it' | 'manajemen' | 'komunikasi' | 'kesehatan';
export type QuizTutorialPrefix = 'kuliah_it' | 'kuliah_mnj' | 'kuliah_kom' | 'kuliah_kes';

export interface MajorStatBonuses {
  /** Bonus Mood ekstra tiap selesai menghadiri kelas teori/praktik. */
  classMoodDelta?: number;
  /** Penghematan Energi tiap sesi kelas. */
  classEnergySave?: number;
  /** Pengali laju turun Hygiene (mis. 0.9 = lebih higienis 10%). */
  hygieneDecayMultiplier?: number;
  /** Ringkasan bonus stat yang ramah pemain. */
  label: string;
}

export interface MajorPracticumConfig {
  locationId: LocationId;
  locationLabel: string;
  mentorNpcId: string;
  mentorName: string;
  requiresMondayBriefing: boolean;
  briefingNodeId: string;
  modules: HealthPracticumMode[];
}

export interface MajorFutureCareerHooks {
  trackId: string;
  plannedJobs: Array<{
    id: string;
    title: string;
    locationId: LocationId;
    status: 'planned' | 'ready';
  }>;
  /** Hook opsional untuk diskon vitamin Klinik 24 Jam pada jalur karier Nakes mendatang. */
  clinicVitaminDiscountRate?: number;
}

export interface MajorTextAdaptation {
  /** Kata pengganti untuk istilah coding/teknik informatika pada teks dialog generik. */
  fieldName: string;
  shortFieldName: string;
  studyActivity: string;
  taskActivity: string;
  projectLabel: string;
  extraReplacements?: Array<[string, string]>;
}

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
  /** Judul tugas mingguan per semester (8 semester). */
  weeklyTitlesBySemester?: string[];
  /** Dosen penilai utama jurusan (tampil di layar hasil nilai & routing kelas). */
  lecturerName: string;
  lecturerRole: string;
  lecturerNpcId: string;
  /** Ruangan kuliah aktif jurusan (single source of truth untuk jadwal & portal). */
  classroomRoomId: ClassroomRoomId;
  classroomRoomName: string;
  classroomActionHint: string;
  /** Ruangan kuliah khusus jurusan (jika di luar Ruang Kelas Teori umum). */
  roomId?: 'campus_tata_boga' | 'campus_seni';
  /** Node dialog orientasi kelas pertama jurusan. */
  orientationNodeId: string;
  /** Suffix node dialog khusus saat keluar kos / diingatkan Bu Retno (jika ada). */
  kosExitNodeSuffix?: string;
  roomRemindNodeSuffix?: string;
  /** Tipe mini-game kelas reguler. */
  classMiniGameKind: ClassMiniGameKind;
  /** Tema bank soal teori & tutorial untuk kelas di Ruang Kelas Pak Bambang. */
  quizTheme?: QuizMajorTheme;
  quizTutorialPrefix?: QuizTutorialPrefix;
  /** Bonus stat pasif jurusan yang terhubung ke stat asli GameState. */
  statBonuses?: MajorStatBonuses;
  /** Konfigurasi praktikum lapangan/klinik terintegrasi (mis. Ilmu Kesehatan -> Klinik dr. Karin). */
  practicumConfig?: MajorPracticumConfig;
  /** Hook terstruktur untuk jalur karier jurusan mendatang (tidak menampilkan tombol belum jadi). */
  futureCareerHooks?: MajorFutureCareerHooks;
  /** Profil adaptasi teks generik agar bebas hardcode if/else di GameStore. */
  textAdaptation?: MajorTextAdaptation;
}

export interface UpcomingMajorTeaser {
  id: string;
  name: string;
  emoji: string;
  note: string;
}

export interface HealthPracticumModuleMeta {
  mode: HealthPracticumMode;
  title: string;
  subtitle: string;
  focusTag: string;
  durationLabel: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  description: string;
}

export const HEALTH_PRACTICUM_MODULES: HealthPracticumModuleMeta[] = [
  {
    mode: 'osce',
    title: 'OSCE Pemeriksaan',
    subtitle: 'Stetoskop & Tensi',
    focusTag: 'Tanda Vital',
    durationLabel: '3–4 Menit',
    accentBg: 'bg-[#E9F3EE]',
    accentBorder: 'border-[#3F7D6A]',
    accentText: 'text-[#1F463B]',
    description: 'Latihan urutan pemeriksaan fisik, auskultasi stetoskop, dan ukur tekanan darah pasien secara teliti.',
  },
  {
    mode: 'triase',
    title: 'Triase IGD',
    subtitle: 'Prioritas Pasien',
    focusTag: 'Kegawatdaruratan',
    durationLabel: '3–4 Menit',
    accentBg: 'bg-[#F8EFE4]',
    accentBorder: 'border-[#C56E4B]',
    accentText: 'text-[#5A2D1D]',
    description: 'Pilahkan kode warna Merah, Kuning, dan Hijau dengan cepat dan tepat sesuai kondisi darurat.',
  },
  {
    mode: 'cpr',
    title: 'Ritme CPR',
    subtitle: 'Kompresi Jantung',
    focusTag: 'Bantuan Hidup Dasar',
    durationLabel: '2–3 Menit',
    accentBg: 'bg-[#F5EBE8]',
    accentBorder: 'border-[#B8574E]',
    accentText: 'text-[#58221F]',
    description: 'Jaga tempo kompresi dada 100–120 bpm secara stabil untuk menyelamatkan pasien henti jantung.',
  },
  {
    mode: 'dosis',
    title: 'Cek Dosis Obat',
    subtitle: 'Takaran & Resep',
    focusTag: 'Farmakologi Klinis',
    durationLabel: '3–4 Menit',
    accentBg: 'bg-[#EBF2F1]',
    accentBorder: 'border-[#4D7C78]',
    accentText: 'text-[#204542]',
    description: 'Hitung takaran sirup, kapsul, dan jadwal minum obat sesuai prinsip 6 Benar keselamatan pasien.',
  },
];

export const HEALTH_PRACTICUM_DIFFICULTIES: Array<{
  id: HealthPracticumDifficulty;
  label: string;
  semesterLabel: string;
  minSemester: number;
  hint: string;
}> = [
  {
    id: 'dasar',
    label: 'Dasar',
    semesterLabel: 'Smt 1–2',
    minSemester: 1,
    hint: 'Semester 1–2 · tempo santai & panduan lengkap',
  },
  {
    id: 'menengah',
    label: 'Menengah',
    semesterLabel: 'Smt 3–5',
    minSemester: 3,
    hint: 'Semester 3–5 · kasus bervariasi & distraktor',
  },
  {
    id: 'lanjut',
    label: 'Lanjut',
    semesterLabel: 'Smt 6–8',
    minSemester: 6,
    hint: 'Semester 6–8 · simulasi intensif & presisi tinggi',
  },
];

export function getHealthPracticumDifficultyForSemester(
  semester: number
): HealthPracticumDifficulty {
  if (semester >= 6) return 'lanjut';
  if (semester >= 3) return 'menengah';
  return 'dasar';
}

export function getHealthPracticumMinSemester(
  difficulty: HealthPracticumDifficulty
): number {
  if (difficulty === 'lanjut') return 6;
  if (difficulty === 'menengah') return 3;
  return 1;
}

export function isHealthPracticumDifficultyUnlocked(
  difficulty: HealthPracticumDifficulty,
  semester: number,
  graduated = false
): boolean {
  if (graduated) return true;
  return semester >= getHealthPracticumMinSemester(difficulty);
}

/**
 * Opsi A schedule for S1 Ilmu Kesehatan & Keperawatan:
 * - Senin (dayOfWeek === 1): Teori di Ruang Kelas bersama Pak Bambang
 * - Selasa–Kamis (dayOfWeek 2, 3, 4): Praktikum Wajib harian di Klinik 24 Jam bersama dr. Karin
 */
export function isScheduledHealthPracticumDay(
  majorId?: MajorId | string | null,
  dayOfWeek?: number
): boolean {
  return (
    normalizeMajorId(majorId) === 'kesehatan' &&
    typeof dayOfWeek === 'number' &&
    (dayOfWeek === 2 || dayOfWeek === 3 || dayOfWeek === 4)
  );
}

export const HEALTH_PRACTICUM_ROTATION_ORDER: HealthPracticumMode[] = [
  'osce',
  'triase',
  'cpr',
  'dosis',
];

export interface HealthPracticumWeekSchedule {
  weekIndex: number;
  selasa: HealthPracticumMode;
  rabu: HealthPracticumMode;
  kamis: HealthPracticumMode;
}

/**
 * Deterministic daily module rotation across Tue–Thu so all 4 modules
 * (OSCE, Triase IGD, Ritme CPR, Cek Dosis) rotate evenly every semester.
 * Week 1 (Q1–Q4): Sel OSCE · Rab Triase · Kam CPR
 * Week 2 (Q5–Q8): Sel Dosis · Rab OSCE · Kam Triase (then continues cycling cleanly).
 */
export function getHealthPracticumWeekSchedule(
  classesAttended: number
): HealthPracticumWeekSchedule {
  const weekIndex = Math.max(0, Math.floor((classesAttended || 0) / 4));
  const base = weekIndex * 3;
  const order = HEALTH_PRACTICUM_ROTATION_ORDER;
  return {
    weekIndex,
    selasa: order[base % order.length],
    rabu: order[(base + 1) % order.length],
    kamis: order[(base + 2) % order.length],
  };
}

export function getScheduledHealthPracticumModule(
  classesAttended: number,
  dayOfWeek: number
): HealthPracticumMode | null {
  const week = getHealthPracticumWeekSchedule(classesAttended);
  if (dayOfWeek === 2) return week.selasa;
  if (dayOfWeek === 3) return week.rabu;
  if (dayOfWeek === 4) return week.kamis;
  return null;
}

export function getHealthPracticumModuleTitle(mode: HealthPracticumMode): string {
  return HEALTH_PRACTICUM_MODULES.find((m) => m.mode === mode)?.title || mode.toUpperCase();
}

/**
 * Single Source of Truth for all playable college majors at Nawasena University.
 * Adding a new major only requires registering its metadata here and plugging its
 * theory/practicum bank without scattering hardcoded major conditionals.
 */
export const MAJOR_REGISTRY: Record<MajorId, MajorDefinition> = {
  it: {
    id: 'it',
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali',
    lecturerNpcId: 'pak_bambang',
    classroomRoomId: 'campus_classroom',
    classroomRoomName: 'Ruang Kelas',
    classroomActionHint: 'Ketuk Papan Tulis / Podium untuk mulai kelas',
    orientationNodeId: 'pak_bambang_classroom_orientation',
    classMiniGameKind: 'quiz',
    quizTheme: 'it',
    quizTutorialPrefix: 'kuliah_it',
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
    weeklyTitlesBySemester: [
      'Praktikum Algoritma & Logika Dasar',
      'Tugas Struktur Data & Linked List',
      'Desain Basis Data Relasional',
      'Implementasi Rekayasa Perangkat Lunak',
      'Analisis Jaringan & Keamanan Web',
      'Proyek Sistem Terdistribusi',
      'Proposal Riset & Metodologi IT',
      'Finalisasi Laporan & Publikasi Tugas Akhir',
    ],
  },
  manajemen: {
    id: 'manajemen',
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali',
    lecturerNpcId: 'pak_bambang',
    classroomRoomId: 'campus_classroom',
    classroomRoomName: 'Ruang Kelas',
    classroomActionHint: 'Ketuk Papan Tulis / Podium untuk mulai kelas',
    orientationNodeId: 'pak_bambang_classroom_orientation',
    classMiniGameKind: 'quiz',
    quizTheme: 'manajemen',
    quizTutorialPrefix: 'kuliah_mnj',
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
    weeklyTitlesBySemester: [
      'Analisis Keuangan UMKM Sekitar Kampus',
      'Riset Pasar & Perilaku Konsumen Anak Kos',
      'Strategi Branding Kafe Kopi Senja',
      'Perencanaan Arus Kas & Budgeting Bisnis',
      'Kampanye Digital Marketing & Konten Sosial',
      'Manajemen Operasional & Rantai Pasok',
      'Proposal Bisnis & Pitch Deck UMKM',
      'Finalisasi Skripsi Strategi Bisnis Digital',
    ],
    textAdaptation: {
      fieldName: 'Manajemen & Bisnis Digital',
      shortFieldName: 'Manajemen',
      studyActivity: 'bedah studi kasus',
      taskActivity: 'menyusun proposal bisnis',
      projectLabel: 'proyek bisnis',
    },
  },
  komunikasi: {
    id: 'komunikasi',
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali',
    lecturerNpcId: 'pak_bambang',
    classroomRoomId: 'campus_classroom',
    classroomRoomName: 'Ruang Kelas',
    classroomActionHint: 'Ketuk Papan Tulis / Podium untuk mulai kelas',
    orientationNodeId: 'pak_bambang_classroom_orientation',
    classMiniGameKind: 'quiz',
    quizTheme: 'komunikasi',
    quizTutorialPrefix: 'kuliah_kom',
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
    weeklyTitlesBySemester: [
      'Dasar Jurnalistik & Penulisan Berita Kampus',
      'Produksi Konten Visual & Media Sosial',
      'Strategi Public Relations & Siaran Pers',
      'Komunikasi Antarpribadi & Presentasi Publik',
      'Manajemen Krisis Media & Opini Publik',
      'Produksi Podcast & Kampanye Digital Kreatif',
      'Proposal Riset Audiens & Media Massa',
      'Finalisasi Skripsi Strategi Komunikasi Digital',
    ],
    textAdaptation: {
      fieldName: 'Ilmu Komunikasi & Media',
      shortFieldName: 'Komunikasi',
      studyActivity: 'menyunting naskah',
      taskActivity: 'menyusun brief konten',
      projectLabel: 'proyek media',
    },
  },
  tata_boga: {
    id: 'tata_boga',
    lecturerName: 'Bu Endang',
    lecturerRole: 'Kepala Lab Dapur',
    lecturerNpcId: 'endang',
    roomId: 'campus_tata_boga',
    classroomRoomId: 'campus_tata_boga',
    classroomRoomName: 'Lab Dapur Kampus',
    classroomActionHint: 'Ketuk Meja Kompor / Bu Endang untuk mulai praktik',
    orientationNodeId: 'endang_lab_orientation',
    kosExitNodeSuffix: 'tata_boga',
    roomRemindNodeSuffix: 'tata_boga',
    classMiniGameKind: 'tata_boga',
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
    strengths: '4 praktik: Kontrol Api, Plating Resep, Potong Bahan, & Racik Bumbu. Karier: Head Chef (Kantin) / Pastry & Line Cook (Kafe) via NawaJobs.',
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
    textAdaptation: {
      fieldName: 'Tata Boga',
      shortFieldName: 'Tata Boga',
      studyActivity: 'latihan resep',
      taskActivity: 'meracik menu',
      projectLabel: 'proyek kuliner',
    },
  },
  seni_desain: {
    id: 'seni_desain',
    lecturerName: 'Pak Gunawan',
    lecturerRole: 'Pembimbing Studio',
    lecturerNpcId: 'gunawan',
    roomId: 'campus_seni',
    classroomRoomId: 'campus_seni',
    classroomRoomName: 'Studio Seni & Desain',
    classroomActionHint: 'Ketuk Easel / Pak Gunawan untuk mulai studio',
    orientationNodeId: 'gunawan_studio_orientation',
    kosExitNodeSuffix: 'seni_desain',
    roomRemindNodeSuffix: 'seni_desain',
    classMiniGameKind: 'seni_desain',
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
    textAdaptation: {
      fieldName: 'Seni Rupa & Desain',
      shortFieldName: 'Seni & Desain',
      studyActivity: 'sketsa & desain',
      taskActivity: 'merancang karya visual',
      projectLabel: 'proyek karya',
    },
  },
  kesehatan: {
    id: 'kesehatan',
    lecturerName: 'Pak Bambang',
    lecturerRole: 'Dosen Wali (Teori)',
    lecturerNpcId: 'pak_bambang',
    classroomRoomId: 'campus_classroom',
    classroomRoomName: 'Ruang Kelas',
    classroomActionHint: 'Ketuk Papan Tulis / Pak Bambang (Teori) · Praktikum di Klinik dr. Karin',
    orientationNodeId: 'pak_bambang_health_monday_briefing',
    classMiniGameKind: 'quiz',
    quizTheme: 'kesehatan',
    quizTutorialPrefix: 'kuliah_kes',
    name: 'S1 Ilmu Kesehatan & Keperawatan',
    shortLabel: 'S1 Kesehatan',
    degreeTitle: 'Sarjana Ilmu Kesehatan & Keperawatan',
    emoji: '🩺',
    difficultyLabel: 'Teliti · Empati',
    accentBg: 'bg-[#E9F3EE]',
    accentBorder: 'border-[#3F7D6A]',
    accentText: 'text-[#1F463B]',
    badgeBg: 'bg-[#3F7D6A]/15',
    badgeText: 'text-[#285E4E]',
    summary: 'Cocok buat kamu yang teliti, peduli sesama, dan tertarik dunia medis. Kuliah Senin teori bersama Pak Bambang, lalu Selasa–Kamis praktikum wajib bersama dr. Karin di Klinik 24 Jam.',
    strengths: 'Bonus empati (+2 Mood & hemat 1 Energi kelas, higienitas lebih terjaga) + 4 modul Praktikum Klinik (OSCE, Triase, CPR, Cek Dosis).',
    challenge: 'Butuh ketelitian membaca tanda vital, prioritas darurat, serta menjaga ritme istirahat sendiri.',
    classroomTopicsByYear: [
      'Anatomi, Fisiologi & Tanda Vital Dasar',
      'Asuhan Keperawatan & Komunikasi Terapeutik',
      'Farmakologi Klinis & Kegawatdaruratan IGD',
      'Metodologi Riset Kesehatan & Uji Kompetensi',
    ],
    weeklyAssignmentFallback: 'Tugas Mingguan Ilmu Kesehatan',
    weeklyTitlesBySemester: [
      'Laporan Anatomi & Tanda Vital Dasar',
      'Asuhan Keperawatan & Etika Pasien',
      'Studi Kasus Farmakologi & Dosis Klinis',
      'Simulasi Triase & Gawat Darurat IGD',
      'Penyuluhan Kesehatan Masyarakat Kos',
      'Logbook Praktikum Klinis OSCE',
      'Proposal Riset Keperawatan',
      'Revisi Skripsi & Uji Kompetensi Nakes',
    ],
    statBonuses: {
      classMoodDelta: 2,
      classEnergySave: 1,
      hygieneDecayMultiplier: 0.9,
      label: '+2 Mood empati kelas · hemat 1 Energi · higienitas +10% lebih awet',
    },
    practicumConfig: {
      locationId: 'klinik',
      locationLabel: 'Klinik 24 Jam',
      mentorNpcId: 'karin',
      mentorName: 'dr. Karin',
      requiresMondayBriefing: true,
      briefingNodeId: 'pak_bambang_health_monday_briefing',
      modules: ['osce', 'triase', 'cpr', 'dosis'],
    },
    futureCareerHooks: {
      trackId: 'nakes',
      plannedJobs: [
        { id: 'nakes_asisten_klinik', title: 'Asisten Klinik', locationId: 'klinik', status: 'planned' },
        { id: 'nakes_homecare', title: 'Perawat Homecare', locationId: 'area_kantor', status: 'planned' },
      ],
      clinicVitaminDiscountRate: 0.25,
    },
    textAdaptation: {
      fieldName: 'Ilmu Kesehatan & Keperawatan',
      shortFieldName: 'Kesehatan',
      studyActivity: 'belajar anatomi & klinis',
      taskActivity: 'menyusun laporan asuhan klinis',
      projectLabel: 'praktikum klinik',
    },
  },
};

export const PLAYABLE_MAJORS: MajorDefinition[] = [
  MAJOR_REGISTRY.it,
  MAJOR_REGISTRY.manajemen,
  MAJOR_REGISTRY.komunikasi,
  MAJOR_REGISTRY.tata_boga,
  MAJOR_REGISTRY.seni_desain,
  MAJOR_REGISTRY.kesehatan,
];

/**
 * Planned majors for future updates (displayed as a compact roadmap teaser in New Game).
 */
export const UPCOMING_MAJOR_TEASERS: UpcomingMajorTeaser[] = [
  { id: 'psikologi', name: 'Psikologi', emoji: '🧠', note: 'Segera Hadir' },
];

export function getMajorList(): MajorDefinition[] {
  return PLAYABLE_MAJORS;
}

export function normalizeMajorId(raw?: string | null): MajorId {
  if (raw && Object.prototype.hasOwnProperty.call(MAJOR_REGISTRY, raw)) {
    return raw as MajorId;
  }
  return 'it';
}

export function getMajorDef(majorId?: MajorId | string | null): MajorDefinition {
  return MAJOR_REGISTRY[normalizeMajorId(majorId)];
}

export function getHealthPracticumConfig(
  majorId?: MajorId | string | null
): MajorPracticumConfig | null {
  return getMajorDef(majorId).practicumConfig ?? null;
}

export function getFutureCareerHooks(
  majorId?: MajorId | string | null
): MajorFutureCareerHooks | null {
  return getMajorDef(majorId).futureCareerHooks ?? null;
}

export interface ActiveClassroomConfig {
  roomId: ClassroomRoomId;
  roomName: string;
  lecturerNpcId: string;
  lecturerName: string;
  lecturerRole: string;
  actionHint: string;
}

/**
 * Centralized routing helper mapping a player's active major (and optional dayOfWeek)
 * to the active classroom/studio/lab/clinic room, lecturer/mentor NPC, and interaction hint.
 * For Ilmu Kesehatan: Monday = Theory in Ruang Kelas (Pak Bambang), Tue–Thu = Mandatory Practicum in Klinik 24 Jam (dr. Karin).
 */
export function getActiveClassroomConfig(
  majorId?: MajorId | string | null,
  dayOfWeek?: number
): ActiveClassroomConfig {
  const def = getMajorDef(majorId);
  if (isScheduledHealthPracticumDay(def.id, dayOfWeek)) {
    return {
      roomId: 'klinik',
      roomName: 'Klinik 24 Jam',
      lecturerNpcId: 'karin',
      lecturerName: 'dr. Karin',
      lecturerRole: 'Pembimbing Praktikum Klinik',
      actionHint: 'Temui dr. Karin / Meja Klinik untuk Praktikum Wajib',
    };
  }
  return {
    roomId: def.classroomRoomId,
    roomName: def.classroomRoomName,
    lecturerNpcId: def.lecturerNpcId,
    lecturerName: def.lecturerName,
    lecturerRole: def.lecturerRole,
    actionHint: def.classroomActionHint,
  };
}
