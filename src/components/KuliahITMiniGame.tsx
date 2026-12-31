import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Bug,
  Check,
  Clock,
  Cpu,
  FastForward,
  GitBranch,
  GraduationCap,
  KeyRound,
  Laptop,
  Layout,
  Network,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Wifi,
  ZapOff,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import {
  calculateIpk,
  calculateLateness,
  formatTextForMajor,
  getAcademicProgress,
  getGraduationPredicate,
  MEETINGS_PER_SEMESTER,
  TOTAL_SEMESTERS,
  type MiniGamePerformance,
} from '../game/state/GameStore';
import {
  KOMUNIKASI_DEBUG_SNIPPETS,
  KOMUNIKASI_FLOWCHART_POOL,
  KOMUNIKASI_MODE_META,
  KOMUNIKASI_NOTES_TOPICS,
} from '../game/data/komunikasiBank';
import {
  KESEHATAN_DEBUG_SNIPPETS,
  KESEHATAN_FLOWCHART_POOL,
  KESEHATAN_MODE_META,
  KESEHATAN_NOTES_TOPICS,
} from '../game/data/kesehatanBank';
import { getMajorDef } from '../game/data/majors';
import type { GameState } from '../game/types';

type KuliahMode = 'debug' | 'flowchart' | 'cable' | 'notes';
type BambangMood = 'teaching' | 'happy' | 'stern';
type OutcomeKind = 'win' | 'timeout' | 'skipped';

interface KuliahITMiniGameProps {
  state: GameState;
  onFinish: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}

const MODE_META: Record<
  KuliahMode,
  {
    title: string;
    dayLabel: string;
    subject: string;
    baseTimer: number;
    ctaLabel: string;
    promptHeadline: string;
  }
> = {
  debug: {
    title: 'Kuliah IT: Cari Bug',
    dayLabel: 'Senin',
    subject: 'Debugging Kilat · 3 File',
    baseTimer: 34,
    ctaLabel: 'Selesai Debug!',
    promptHeadline: 'Tangkap Bug Tersembunyi di 3 File!',
  },
  flowchart: {
    title: 'Kuliah IT: Susun Flowchart',
    dayLabel: 'Selasa',
    subject: 'Algoritma · 4 Ronde + Pengecoh',
    baseTimer: 36,
    ctaLabel: 'Selesai Susun!',
    promptHeadline: 'Susun Alur Program & Hindari Jebakan!',
  },
  cable: {
    title: 'Kuliah IT: Sambung Kabel 4×4',
    dayLabel: 'Rabu',
    subject: 'Jaringan Komputer · 3 Labirin',
    baseTimer: 42,
    ctaLabel: 'Selesai Praktikum!',
    promptHeadline: 'Sambung Router ke Laptop, Hindari Korslet!',
  },
  notes: {
    title: 'Kuliah IT: Catat Poin Kuliah',
    dayLabel: 'Kamis',
    subject: 'Tap Sprint 3×3 · 3 Materi',
    baseTimer: 34,
    ctaLabel: 'Selesai Catat!',
    promptHeadline: 'Pilih 3 Poin Tepat (Posisi Diacak)!',
  },
};

const MANAJEMEN_MODE_META: Record<
  KuliahMode,
  {
    title: string;
    dayLabel: string;
    subject: string;
    baseTimer: number;
    ctaLabel: string;
    promptHeadline: string;
  }
> = {
  debug: {
    title: 'Manajemen: Cek Laporan & Proposal',
    dayLabel: 'Senin',
    subject: 'Audit Ringan · 3 Dokumen',
    baseTimer: 40,
    ctaLabel: 'Selesai Cek!',
    promptHeadline: 'Temukan Angka Janggal & Typo di Proposal!',
  },
  flowchart: {
    title: 'Manajemen: Alur Kampanye Marketing',
    dayLabel: 'Selasa',
    subject: 'Strategi Pemasaran · 3 Ronde',
    baseTimer: 42,
    ctaLabel: 'Selesai Susun!',
    promptHeadline: 'Susun Urutan Kampanye & Hindari Langkah Keliru!',
  },
  cable: {
    title: 'Manajemen: Saluran Distribusi Tim',
    dayLabel: 'Rabu',
    subject: 'Operasional · 2 Jalur Santai',
    baseTimer: 48,
    ctaLabel: 'Selesai Hubungkan!',
    promptHeadline: 'Hubungkan Jalur Distribusi Gudang ke Toko!',
  },
  notes: {
    title: 'Manajemen: Rangkum Rapat & Ide Bisnis',
    dayLabel: 'Kamis',
    subject: 'Rangkuman Bisnis · 3 Topik',
    baseTimer: 38,
    ctaLabel: 'Selesai Rangkum!',
    promptHeadline: 'Pilih 3 Poin Rapat Bisnis yang Tepat!',
  },
};

const MANAJEMEN_REPORT_SNIPPETS: DebugSnippet[] = [
  {
    filename: 'proposal_branding.doc',
    difficulty: 1,
    lines: [
      { clean: 'Brand: Kopi Senja Kampus', buggy: 'Brnd: Kopi Senja Kampuz' },
      { clean: 'Target: Mahasiswa 18-24 th', buggy: 'Target: Mahasiswa 180-240 th' },
      { clean: 'Kanal: Instagram & TikTok', buggy: 'Kanal: Instgram & TikTko' },
      { clean: 'Diskon Promo: 15%', buggy: 'Diskon Promo: 999%' },
      { clean: 'Jadwal Posting: 3x/minggu', buggy: 'Jadwal Posting: 300x/detik' },
      { clean: 'KPI: 500 klik per pekan', buggy: 'KPI: -500 klik per pekan' },
    ],
  },
  {
    filename: 'evaluasi_penjualan.doc',
    difficulty: 1,
    lines: [
      { clean: 'Menu Terlaris: Es Kopi Susu', buggy: 'Menu Terlariz: Es Kopi Zuzu' },
      { clean: 'Rating Pembeli: 4.9 / 5.0', buggy: 'Rating Pembeli: 49 / 5.0' },
      { clean: 'Repeat Order: 62%', buggy: 'Repeat Order: 620%' },
      { clean: 'Waktu Saji: 4 Menit', buggy: 'Waktu Saji: 400 Jam' },
      { clean: 'Stok Kemasan: Aman', buggy: 'Stok Kemazan: Amannn' },
      { clean: 'Rekomendasi: Tambah Varian', buggy: 'Rekomendazi: Hapus Semua' },
    ],
  },
  {
    filename: 'laporan_kas_umkm.doc',
    difficulty: 2,
    lines: [
      { clean: 'Periode: Bulan Berjalan', buggy: 'Perioed: Bullan Berjalan' },
      { clean: 'Omzet Kafe: Rp2.500.000', buggy: 'Omzet Kafe: Rp-2.500.000' },
      { clean: 'Biaya Bahan: Rp1.100.000', buggy: 'Biaya Bahan: Rp11.000.000' },
      { clean: 'Margin Laba: 28%', buggy: 'Margin Laba: 2800%' },
      { clean: 'Status Kas: Surplus', buggy: 'Statuz Kas: Surpluz' },
      { clean: 'Catatan: Arus kas sehat', buggy: 'Catatan: Arus kas 404' },
    ],
  },
  {
    filename: 'anggaran_event.doc',
    difficulty: 3,
    lines: [
      { clean: 'Acara: Bazar UMKM Kampus', buggy: 'Acra: Bazzar UMKM Kampuz' },
      { clean: 'Sewa Booth: Rp350.000', buggy: 'Sewa Booth: Rp350.000.000' },
      { clean: 'Konsumsi Tim: Rp150.000', buggy: 'Konzumsi Tim: Rp-150.000' },
      { clean: 'Cetak Banner: Rp80.000', buggy: 'Cetak Baner: Rp80.000.000' },
      { clean: 'Sponsor Masuk: 3 Mitra', buggy: 'Sponzor Masuk: 0.003 Mitra' },
      { clean: 'PIC Acara: Divisi Humas', buggy: 'PIC Acra: Divizi Humaz' },
    ],
  },
];

const MANAJEMEN_FLOWCHART_POOL: FlowchartRound[] = [
  {
    title: 'Alur: Kampanye Promo Kafe',
    difficulty: 1,
    steps: [
      { id: 'm_riset', label: 'Riset Selera Pembeli', icon: 'book' },
      { id: 'm_konten', label: 'Buat Konten Visual', icon: 'layout' },
      { id: 'm_promo', label: 'Jalankan Promo & Evaluasi', icon: 'check' },
    ],
    distractors: [
      { id: 'md_tutup', label: 'Tutup Toko Mendadak', icon: 'flame', distractor: true },
      { id: 'md_harga', label: 'Naikkan Harga 5× Lipat', icon: 'key', distractor: true },
      { id: 'md_tidur', label: 'Lupa Balas Chat Klien', icon: 'bowl', distractor: true },
    ],
  },
  {
    title: 'Alur: Peluncuran Produk Baru',
    difficulty: 1,
    steps: [
      { id: 'm_survei', label: 'Survei Kebutuhan Pasar', icon: 'book' },
      { id: 'm_tester', label: 'Uji Coba Tester ke Pelanggan', icon: 'layout' },
      { id: 'm_launch', label: 'Rilis Resmi & Cek Feedback', icon: 'check' },
    ],
    distractors: [
      { id: 'md_skip', label: 'Jual Tanpa Cek Kualitas', icon: 'flame', distractor: true },
      { id: 'md_copy', label: 'Jiplaq Logo Kompetitor', icon: 'key', distractor: true },
      { id: 'md_diam', label: 'Tidak Promosi Sama Sekali', icon: 'wifi', distractor: true },
    ],
  },
  {
    title: 'Alur: Kelola Arus Kas UMKM',
    difficulty: 2,
    steps: [
      { id: 'm_catat', label: 'Catat Pemasukan Harian', icon: 'book' },
      { id: 'm_pisah', label: 'Pisahkan Modal & Laba', icon: 'shield' },
      { id: 'm_rekap', label: 'Evaluasi Laporan Bulanan', icon: 'check' },
    ],
    distractors: [
      { id: 'md_jajan', label: 'Belanja Impulsif Pakai Modal', icon: 'bowl', distractor: true },
      { id: 'md_hilang', label: 'Buang Semua Struk Belanja', icon: 'flame', distractor: true },
      { id: 'md_utang', label: 'Tunda Bayar Supplier', icon: 'wifi', distractor: true },
    ],
  },
  {
    title: 'Alur: Pitching Proposal Sponsor',
    difficulty: 3,
    steps: [
      { id: 'm_deck', label: 'Susun Pitch Deck Singkat', icon: 'layout' },
      { id: 'm_pres', label: 'Presentasi Nilai Kerja Sama', icon: 'shield' },
      { id: 'm_follow', label: 'Follow-Up & Tanda Tangan MoU', icon: 'check' },
    ],
    distractors: [
      { id: 'md_telat', label: 'Datang Telat 1 Jam', icon: 'flame', distractor: true },
      { id: 'md_lupa', label: 'Lupa Bawa Proposal', icon: 'book', distractor: true },
      { id: 'md_ngopi', label: 'Nongkrong Tanpa Agenda', icon: 'bowl', distractor: true },
    ],
  },
];

const MANAJEMEN_NOTES_TOPICS: NoteTopicRound[] = [
  {
    topicTitle: 'Loyalitas & Layanan Pelanggan',
    boardHeader: 'RAPAT BISNIS: CUSTOMER CARE',
    difficulty: 1,
    cards: [
      { id: 'ml_ramah', label: 'Respon Cepat & Ramah', correct: true, emoji: '😊' },
      { id: 'ml_member', label: 'Kartu Member Poin', correct: true, emoji: '💳' },
      { id: 'ml_review', label: 'Evaluasi Ulasan', correct: true, emoji: '⭐' },
      { id: 'ml_d1', label: 'Tutup Pintu Rapat', correct: false, emoji: '🚪' },
      { id: 'ml_d2', label: 'Salah Kirim Chat', correct: false, emoji: '📱' },
      { id: 'ml_d3', label: 'Jemuran Kehujanan', correct: false, emoji: '👕' },
      { id: 'ml_d4', label: 'Antre Warteg Panjang', correct: false, emoji: '🍛' },
      { id: 'ml_d5', label: 'WiFi Kos Lemot', correct: false, emoji: '📡' },
      { id: 'ml_d6', label: 'Kopi Tumpah', correct: false, emoji: '☕' },
    ],
  },
  {
    topicTitle: 'Pemasaran Digital & Konten',
    boardHeader: 'RAPAT BISNIS: DIGITAL MARKETING',
    difficulty: 1,
    cards: [
      { id: 'md_copy', label: 'Copywriting Menarik', correct: true, emoji: '✍️' },
      { id: 'md_eng', label: 'Engagement Konten', correct: true, emoji: '💬' },
      { id: 'md_promo', label: 'Promo Bundling', correct: true, emoji: '🎁' },
      { id: 'md_d1', label: 'Lupa Cas HP', correct: false, emoji: '🔋' },
      { id: 'md_d2', label: 'Sandal Tertukar', correct: false, emoji: '🩴' },
      { id: 'md_d3', label: 'Hujan Deras Sore', correct: false, emoji: '🌧️' },
      { id: 'md_d4', label: 'Token Listrik Bunyi', correct: false, emoji: '⚡' },
      { id: 'md_d5', label: 'Kipas Angin Rusak', correct: false, emoji: '🌀' },
      { id: 'md_d6', label: 'Telat Bangun Pagi', correct: false, emoji: '⏰' },
    ],
  },
  {
    topicTitle: 'Strategi Branding Kafe',
    boardHeader: 'RAPAT BISNIS: BRANDING KAFE',
    difficulty: 2,
    cards: [
      { id: 'mb_logo', label: 'Identitas Visual', correct: true, emoji: '🎨' },
      { id: 'mb_target', label: 'Target Audiens', correct: true, emoji: '🎯' },
      { id: 'mb_story', label: 'Brand Storytelling', correct: true, emoji: '✨' },
      { id: 'mb_d1', label: 'Kabel LAN Putus', correct: false, emoji: '🔌' },
      { id: 'mb_d2', label: 'Beli Kasur Baru', correct: false, emoji: '🛏️' },
      { id: 'mb_d3', label: 'Gorengan Dingin', correct: false, emoji: '🥟' },
      { id: 'mb_d4', label: 'Tunda Bayar Kos', correct: false, emoji: '💸' },
      { id: 'mb_d5', label: 'Cuci Baju Besok', correct: false, emoji: '🧺' },
      { id: 'mb_d6', label: 'Rebahan Sore', correct: false, emoji: '😴' },
    ],
  },
  {
    topicTitle: 'Keuangan & Arus Kas UMKM',
    boardHeader: 'RAPAT BISNIS: ARUS KAS UMKM',
    difficulty: 3,
    cards: [
      { id: 'mk_margin', label: 'Margin Keuntungan', correct: true, emoji: '📈' },
      { id: 'mk_cash', label: 'Catatan Cashflow', correct: true, emoji: '📒' },
      { id: 'mk_hpp', label: 'Hitung HPP Produk', correct: true, emoji: '🧮' },
      { id: 'mk_d1', label: 'Mabar Sampai Pagi', correct: false, emoji: '🎮' },
      { id: 'mk_d2', label: 'Beli Kopi 5 Gelas', correct: false, emoji: '☕' },
      { id: 'mk_d3', label: 'Diskon Tanpa Hitung', correct: false, emoji: '🏷️' },
      { id: 'mk_d4', label: 'Nonton Drakor', correct: false, emoji: '📺' },
      { id: 'mk_d5', label: 'Kunci Motor Hilang', correct: false, emoji: '🛵' },
      { id: 'mk_d6', label: 'Makan Mie Tengah Malam', correct: false, emoji: '🍜' },
    ],
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects questions progressively by semester difficulty:
 * - Semester 1–2: prioritizes Tier 1 (friendly intro), gently backfills Tier 2 if needed
 * - Semester 3–5: Tier 1–2 (and Tier 3 on UAS)
 * - Semester 6–8: prioritizes Tier 2–3, full bank unlocked
 */
function pickBySemesterTier<T extends { difficulty: 1 | 2 | 3 }>(
  pool: T[],
  semesterNum: number,
  count: number,
  isUas: boolean
): T[] {
  const tier1 = shuffleArray(pool.filter((x) => x.difficulty === 1));
  const tier2 = shuffleArray(pool.filter((x) => x.difficulty === 2));
  const tier3 = shuffleArray(pool.filter((x) => x.difficulty === 3));

  let ordered: T[];
  if (semesterNum <= 2) {
    ordered = isUas ? [...tier1, ...tier2, ...tier3] : [...tier1, ...tier2, ...tier3];
  } else if (semesterNum <= 5) {
    ordered = isUas
      ? [...shuffleArray([...tier2, ...tier3]), ...tier1]
      : [...shuffleArray([...tier1, ...tier2]), ...tier3];
  } else {
    ordered = [...shuffleArray([...tier2, ...tier3]), ...tier1];
  }
  return ordered.slice(0, Math.min(count, ordered.length));
}

// ============================================================================
// DATA: A. SENIN — CARI BUG (3 RONDE, 6 BARIS, BUG NYATA + RADAR BERPINDAH)
// ============================================================================
interface DebugLineDef {
  clean: string;
  buggy: string;
}

interface DebugSnippet {
  filename: string;
  difficulty: 1 | 2 | 3;
  lines: DebugLineDef[];
}

const DEBUG_SNIPPETS: DebugSnippet[] = [
  {
    filename: 'halo_kampus.ts',
    difficulty: 1,
    lines: [
      { clean: 'const kampus = "Nawasena";', buggy: 'cons kampus = "Nawasena";' },
      { clean: 'const semester = 1;', buggy: 'const semester = -100;' },
      { clean: 'const nama = "Mahasiswa";', buggy: 'const nama = "Mahasiswwa";' },
      { clean: 'console.log("Halo!");', buggy: 'consol.log("Halo!");' },
      { clean: 'let semangat = true;', buggy: 'let semangat = truu;' },
      { clean: 'return "Siap Kuliah";', buggy: 'retrun "Siap Kuliah";' },
    ],
  },
  {
    filename: 'jadwal_kos.ts',
    difficulty: 1,
    lines: [
      { clean: 'const hari = "Senin";', buggy: 'const hari = "Seninnn";' },
      { clean: 'const jamKelas = 8;', buggy: 'const jamKelas = 99;' },
      { clean: 'let sarapan = "Nasi";', buggy: 'let sarapan = 404;' },
      { clean: 'function berangkat() {', buggy: 'funtion berangkat() {' },
      { clean: '  console.log("Gas!");', buggy: '  consoel.log("Gas!");' },
      { clean: '  return true;', buggy: '  return flase;' },
    ],
  },
  {
    filename: 'absen_kuliah.ts',
    difficulty: 2,
    lines: [
      { clean: 'const nama = "Anak Kos";', buggy: 'cons nama = "Anak Kos";' },
      { clean: 'let hadir = 0;', buggy: 'let hadir == 0;' },
      { clean: 'if (jam <= 8.15) {', buggy: 'if (jam =< 8.15) {' },
      { clean: '  hadir += 1;', buggy: '  hadir =- 1;' },
      { clean: '  console.log("Hadir!");', buggy: '  consol.log("Hadir!");' },
      { clean: '  return hadir;', buggy: '  retrun hadir;' },
    ],
  },
  {
    filename: 'order_kopi.ts',
    difficulty: 2,
    lines: [
      { clean: 'function pesanKopi(m) {', buggy: 'funtion pesanKopi(m) {' },
      { clean: '  const harga = 18000;', buggy: '  const harga = "18rb";' },
      { clean: '  if (saldo >= harga) {', buggy: '  if (saldo => harga) {' },
      { clean: '    saldo -= harga;', buggy: '    saldo += harga;' },
      { clean: '    buatMinuman(m);', buggy: '    buatMinuman(null);' },
      { clean: '    return "Kopi Siap!";', buggy: '    return "Kopi Siap!;' },
    ],
  },
  {
    filename: 'hitung_ipk.ts',
    difficulty: 3,
    lines: [
      { clean: 'const nilai = [4.0, 3.5];', buggy: 'const nilai = [4.0, 3.5);' },
      { clean: 'let total = 0;', buggy: 'let total = "nol";' },
      { clean: 'for (const n of nilai) {', buggy: 'for (const n in nilai) {' },
      { clean: '  total += n;', buggy: '  total =+ n;' },
      { clean: 'const avg = total / 2;', buggy: 'const avg = total / 0;' },
      { clean: 'return avg.toFixed(2);', buggy: 'return avg.toFix(2);' },
    ],
  },
  {
    filename: 'bayar_kos.ts',
    difficulty: 3,
    lines: [
      { clean: 'const sewa = 500000;', buggy: 'const sewa = -500000;' },
      { clean: 'if (hari === "Minggu") {', buggy: 'if (hari = "Minggu") {' },
      { clean: '  dompet -= sewa;', buggy: '  dompet == sewa;' },
      { clean: '  kirimStruk("Bu Retno");', buggy: '  kirimStruk(undefined);' },
      { clean: '  status = "Lunas";', buggy: '  status := "Lunas";' },
      { clean: '  return true;', buggy: '  return flase;' },
    ],
  },
];

// ============================================================================
// DATA: B. SELASA — SUSUN FLOWCHART (3 LANGKAH + PENGECOH BERTAHAP PER SEMESTER)
// ============================================================================
interface FlowchartStep {
  id: string;
  label: string;
  icon: 'key' | 'shield' | 'layout' | 'flame' | 'bowl' | 'check' | 'wifi' | 'book';
  distractor?: boolean;
}

interface FlowchartRound {
  title: string;
  difficulty: 1 | 2 | 3;
  steps: [FlowchartStep, FlowchartStep, FlowchartStep];
  distractors: [FlowchartStep, FlowchartStep, FlowchartStep];
}

const FLOWCHART_POOL: FlowchartRound[] = [
  {
    title: 'Alur: Simpan File Tugas',
    difficulty: 1,
    steps: [
      { id: 'sv_open', label: 'Buka Aplikasi Editor', icon: 'layout' },
      { id: 'sv_type', label: 'Ketik Isi Tugas', icon: 'book' },
      { id: 'sv_save', label: 'Klik Simpan (Ctrl+S)', icon: 'check' },
    ],
    distractors: [
      { id: 'd_del2', label: 'Hapus Semua File', icon: 'flame', distractor: true },
      { id: 'd_sleep2', label: 'Tutup Laptop Langsung', icon: 'bowl', distractor: true },
      { id: 'd_unp2', label: 'Cabut Listrik Kos', icon: 'key', distractor: true },
    ],
  },
  {
    title: 'Alur: Login Aplikasi',
    difficulty: 1,
    steps: [
      { id: 'in_user', label: 'Input Username & Pass', icon: 'key' },
      { id: 'val_acc', label: 'Cek Validasi Akun', icon: 'shield' },
      { id: 'go_dash', label: 'Masuk ke Dashboard', icon: 'layout' },
    ],
    distractors: [
      { id: 'd_off', label: 'Matikan Komputer', icon: 'flame', distractor: true },
      { id: 'd_del', label: 'Hapus Database', icon: 'book', distractor: true },
      { id: 'd_rent', label: 'Bayar Kos Bulanan', icon: 'bowl', distractor: true },
    ],
  },
  {
    title: 'Alur: Absen Kuliah QR',
    difficulty: 1,
    steps: [
      { id: 'open_app', label: 'Buka Portal Kampus', icon: 'wifi' },
      { id: 'scan_qr', label: 'Scan QR Pak Bambang', icon: 'shield' },
      { id: 'confirm', label: 'Status Hadir Tercatat', icon: 'check' },
    ],
    distractors: [
      { id: 'd_logout', label: 'Logout Sebelum Scan', icon: 'key', distractor: true },
      { id: 'd_kantin', label: 'Pesan Es Teh Kantin', icon: 'bowl', distractor: true },
      { id: 'd_air', label: 'Aktifkan Mode Pesawat', icon: 'flame', distractor: true },
    ],
  },
  {
    title: 'Alur: Reset Password Akun',
    difficulty: 2,
    steps: [
      { id: 'rp_req', label: 'Kirim Kode OTP Email', icon: 'wifi' },
      { id: 'rp_ver', label: 'Verifikasi Kode OTP', icon: 'shield' },
      { id: 'rp_save', label: 'Simpan Password Baru', icon: 'key' },
    ],
    distractors: [
      { id: 'd_share', label: 'Share OTP ke Grup', icon: 'book', distractor: true },
      { id: 'd_clear', label: 'Uninstall Browser', icon: 'flame', distractor: true },
      { id: 'd_bday', label: 'Pakai 123456 Saja', icon: 'bowl', distractor: true },
    ],
  },
  {
    title: 'Alur: Deploy Web Kampus',
    difficulty: 3,
    steps: [
      { id: 'dep_test', label: 'Jalankan Unit Test', icon: 'shield' },
      { id: 'dep_build', label: 'Build Bundle Produksi', icon: 'bowl' },
      { id: 'dep_live', label: 'Rilis ke Server Live', icon: 'wifi' },
    ],
    distractors: [
      { id: 'd_fmt', label: 'Format Harddisk', icon: 'flame', distractor: true },
      { id: 'd_nap', label: 'Tidur Siang Dulu', icon: 'layout', distractor: true },
      { id: 'd_unplug', label: 'Cabut Kabel LAN', icon: 'key', distractor: true },
    ],
  },
  {
    title: 'Alur: Git Push Tugas IT',
    difficulty: 3,
    steps: [
      { id: 'git_add', label: 'Stage File (git add)', icon: 'book' },
      { id: 'git_com', label: 'Tulis Pesan Commit', icon: 'key' },
      { id: 'git_push', label: 'Kirim ke Repo (push)', icon: 'wifi' },
    ],
    distractors: [
      { id: 'd_rm', label: 'Hapus Folder Proyek', icon: 'flame', distractor: true },
      { id: 'd_clone', label: 'Tutup Terminal Dulu', icon: 'layout', distractor: true },
      { id: 'd_kopi', label: 'Seduh Kopi Sachet', icon: 'bowl', distractor: true },
    ],
  },
];

// ============================================================================
// DATA: C. RABU — SAMBUNG KABEL JARINGAN 4×4 (STRAIGHT, CORNER, TEE, HAZARD)
// ============================================================================
type CableType = 'straight' | 'corner' | 'tee' | 'hazard';
type PortDir = 'top' | 'right' | 'bottom' | 'left';

interface CableTile {
  type: CableType;
  rotation: number; // 0, 90, 180, 270
}

/**
 * Canonical ports at rotation = 0:
 * - straight: ['left', 'right']        (rot 90 => ['top', 'bottom'])
 * - corner:   ['top', 'right']         (rot 90 => ['right', 'bottom'], 180 => ['bottom', 'left'], 270 => ['left', 'top'])
 * - tee:      ['top', 'right', 'left'] (rot 90 => T-R-B, 180 => R-B-L, 270 => B-L-T)
 * - hazard:   []                       (Kabel korslet: tidak mengalir & kurangi -2d jika di-tap!)
 */
function getTilePorts(type: CableType, rotation: number): PortDir[] {
  if (type === 'hazard') return [];
  const dirs: PortDir[] = ['top', 'right', 'bottom', 'left'];
  const steps = (((rotation / 90) % 4) + 4) % 4;
  const base: PortDir[] =
    type === 'straight'
      ? ['left', 'right']
      : type === 'corner'
        ? ['top', 'right']
        : ['top', 'right', 'left'];
  return base.map((d) => dirs[(dirs.indexOf(d) + steps) % 4]);
}

const CABLE_GRID_SIZE = 4;

function evaluateCableGrid(tiles: CableTile[]): {
  poweredIndices: Set<number>;
  connected: boolean;
} {
  const powered = new Set<number>();
  // Router enters LEFT edge of cell 0 (row 0, col 0)
  if (!getTilePorts(tiles[0].type, tiles[0].rotation).includes('left')) {
    return { poweredIndices: powered, connected: false };
  }

  const queue: number[] = [0];
  powered.add(0);

  const neighborCheck: { dir: PortDir; opp: PortDir; dr: number; dc: number }[] = [
    { dir: 'top', opp: 'bottom', dr: -1, dc: 0 },
    { dir: 'right', opp: 'left', dr: 0, dc: 1 },
    { dir: 'bottom', opp: 'top', dr: 1, dc: 0 },
    { dir: 'left', opp: 'right', dr: 0, dc: -1 },
  ];

  while (queue.length > 0) {
    const idx = queue.shift()!;
    const r = Math.floor(idx / CABLE_GRID_SIZE);
    const c = idx % CABLE_GRID_SIZE;
    const ports = getTilePorts(tiles[idx].type, tiles[idx].rotation);

    for (const n of neighborCheck) {
      if (!ports.includes(n.dir)) continue;
      const nr = r + n.dr;
      const nc = c + n.dc;
      if (nr < 0 || nr >= CABLE_GRID_SIZE || nc < 0 || nc >= CABLE_GRID_SIZE) continue;
      const nIdx = nr * CABLE_GRID_SIZE + nc;
      if (powered.has(nIdx)) continue;
      const nPorts = getTilePorts(tiles[nIdx].type, tiles[nIdx].rotation);
      if (nPorts.includes(n.opp)) {
        powered.add(nIdx);
        queue.push(nIdx);
      }
    }
  }

  // Laptop receives from RIGHT edge of cell 15 (row 3, col 3)
  const lastIdx = CABLE_GRID_SIZE * CABLE_GRID_SIZE - 1;
  const connected =
    powered.has(lastIdx) && getTilePorts(tiles[lastIdx].type, tiles[lastIdx].rotation).includes('right');

  return { poweredIndices: powered, connected };
}

/**
 * 4×4 Verified Solvable Cable Presets (all start unsolved; each has 2 hazard tiles to avoid):
 *
 * Preset 1 (Zig-Zag S-Curve):
 *  0(LR) -> 1(LB) -> 5(TB) -> 9(TR) -> 10(LB) -> 14(TR) -> 15(LR)
 *  Hazards at 4, 11
 *
 * Preset 2 (Snake Around Hazards):
 *  0(LB) -> 4(TR) -> 5(LR) -> 6(LB) -> 10(TB) -> 14(TR) -> 15(LR)
 *  Wait let's make it longer (9 tiles!):
 *  0(LR) -> 1(LR) -> 2(LB) -> 6(LT) -> 5(RB) -> 9(TB) -> 13(TR) -> 14(LR) -> 15(LR)
 *  Verify connections:
 *  0(LR) right-> 1(LR) right-> 2(LB) bottom-> 6(LT) left-> 5(RB) bottom-> 9(TB) bottom-> 13(TR) right-> 14(LR) right-> 15(LR) right-> LAPTOP!
 *  Hazards at 4, 10
 *
 * Preset 3 (Deep U-Loop + Tee Junction):
 *  0(LB) -> 4(TB) -> 8(TR) -> 9(LT) -> 5(RB) -> 6(LR) -> 7(LB) -> 11(TB) -> 15(TR)
 *  Verify connections:
 *  0(LB: left->bottom) -> 4(TB: top->bottom) -> 8(TR: top->right) -> 9(LT: left->top) -> 5(RB: bottom->right)
 *  -> 6(tee R-L-B: left->right) -> 7(LB: left->bottom) -> 11(TB: top->bottom) -> 15(TR: top->right) -> LAPTOP!
 *  Hazards at 2, 13
 *
 * Preset 4 (Switchback Maze):
 *  0(LR) -> 1(LB) -> 5(TR) -> 6(LB) -> 10(LT) -> 9(RB) -> 13(TR) -> 14(LR) -> 15(LR)
 *  Wait check 5->6->10->9:
 *  0(LR) -> 1(LB: 180) -> 5(TR: 0) -> 6(LB: 180) -> 10(LT: 270) -> 9(RB: 90) -> 13(TR: 0) -> 14(tee 0: T-R-L) -> 15(LR: 0) -> LAPTOP!
 *  Wait: 10(LT) goes left to 9; 9 needs right+bottom (RB = corner rot 90)! 9 goes bottom to 13(TR = corner rot 0)!
 *  Hazards at 3, 8
 */
interface CablePuzzlePreset {
  difficulty: 1 | 2 | 3;
  tiles: CableTile[];
}

const CABLE_PUZZLE_PRESETS: CablePuzzlePreset[] = [
  // Preset 0 (Tier 1 Beginner L-Path, 1 hazard): 0(LR)->1(LR)->2(LR)->3(LB)->7(TB)->11(TB)->15(TR)
  {
    difficulty: 1,
    tiles: [
      { type: 'straight', rotation: 90 }, // 0 solve: 0 (LR)
      { type: 'straight', rotation: 0 }, // 1 already LR
      { type: 'straight', rotation: 90 }, // 2 solve: 0 (LR)
      { type: 'corner', rotation: 90 }, // 3 solve: 180 (LB)
      { type: 'corner', rotation: 0 }, // 4 filler
      { type: 'straight', rotation: 0 }, // 5 filler
      { type: 'corner', rotation: 270 }, // 6 filler
      { type: 'straight', rotation: 90 }, // 7 already TB
      { type: 'straight', rotation: 90 }, // 8 filler
      { type: 'hazard', rotation: 0 }, // 9 HAZARD (single, out of the way)
      { type: 'corner', rotation: 180 }, // 10 filler
      { type: 'straight', rotation: 0 }, // 11 solve: 90 (TB)
      { type: 'corner', rotation: 0 }, // 12 filler
      { type: 'straight', rotation: 0 }, // 13 filler
      { type: 'corner', rotation: 90 }, // 14 filler
      { type: 'corner', rotation: 270 }, // 15 solve: 0 (TR)
    ],
  },
  // Preset 1 (Tier 1/2 S-Curve + Tee): 0(LR)->1(LB)->5(TB)->9(TR)->10(LB)->14(TR)->15(LR)
  {
    difficulty: 1,
    tiles: [
      { type: 'straight', rotation: 90 }, // 0 solve: 0 (LR)
      { type: 'corner', rotation: 0 }, // 1 solve: 180 (LB)
      { type: 'corner', rotation: 90 }, // 2 filler
      { type: 'straight', rotation: 90 }, // 3 filler
      { type: 'hazard', rotation: 0 }, // 4 HAZARD
      { type: 'straight', rotation: 0 }, // 5 solve: 90 (TB)
      { type: 'tee', rotation: 90 }, // 6 filler
      { type: 'corner', rotation: 180 }, // 7 filler
      { type: 'corner', rotation: 270 }, // 8 filler
      { type: 'corner', rotation: 180 }, // 9 solve: 0 (TR)
      { type: 'tee', rotation: 0 }, // 10 solve: 180 (RBL) or 270 (BLT) -> needs L+B!
      { type: 'hazard', rotation: 0 }, // 11 HAZARD
      { type: 'straight', rotation: 0 }, // 12 filler
      { type: 'corner', rotation: 0 }, // 13 filler
      { type: 'corner', rotation: 90 }, // 14 solve: 0 (TR)
      { type: 'straight', rotation: 90 }, // 15 solve: 0 (LR)
    ],
  },
  // Preset 2 (Tier 2 9-tile Snake): 0(LR)->1(LR)->2(LB)->6(LT)->5(RB)->9(TB)->13(TR)->14(LR)->15(LR)
  {
    difficulty: 2,
    tiles: [
      { type: 'straight', rotation: 90 }, // 0 solve: 0
      { type: 'straight', rotation: 90 }, // 1 solve: 0
      { type: 'corner', rotation: 90 }, // 2 solve: 180 (LB)
      { type: 'corner', rotation: 270 }, // 3 filler
      { type: 'hazard', rotation: 0 }, // 4 HAZARD
      { type: 'corner', rotation: 270 }, // 5 solve: 90 (RB)
      { type: 'corner', rotation: 90 }, // 6 solve: 270 (LT)
      { type: 'straight', rotation: 0 }, // 7 filler
      { type: 'corner', rotation: 0 }, // 8 filler
      { type: 'straight', rotation: 0 }, // 9 solve: 90 (TB)
      { type: 'hazard', rotation: 0 }, // 10 HAZARD
      { type: 'corner', rotation: 180 }, // 11 filler
      { type: 'straight', rotation: 90 }, // 12 filler
      { type: 'corner', rotation: 180 }, // 13 solve: 0 (TR)
      { type: 'tee', rotation: 90 }, // 14 solve: 0 or 180 (has L+R)
      { type: 'straight', rotation: 90 }, // 15 solve: 0 (LR)
    ],
  },
  // Preset 3 (Tier 3 Deep U-Loop): 0(LB)->4(TB)->8(TR)->9(LT)->5(RB)->6(tee)->7(LB)->11(TB)->15(TR)
  {
    difficulty: 3,
    tiles: [
      { type: 'corner', rotation: 0 }, // 0 solve: 180 (LB)
      { type: 'straight', rotation: 90 }, // 1 filler
      { type: 'hazard', rotation: 0 }, // 2 HAZARD
      { type: 'corner', rotation: 180 }, // 3 filler
      { type: 'straight', rotation: 0 }, // 4 solve: 90 (TB)
      { type: 'corner', rotation: 180 }, // 5 solve: 90 (RB)
      { type: 'tee', rotation: 90 }, // 6 solve: 0 or 180 (L+R)
      { type: 'corner', rotation: 0 }, // 7 solve: 180 (LB)
      { type: 'corner', rotation: 90 }, // 8 solve: 0 (TR)
      { type: 'corner', rotation: 0 }, // 9 solve: 270 (LT)
      { type: 'corner', rotation: 90 }, // 10 filler
      { type: 'straight', rotation: 0 }, // 11 solve: 90 (TB)
      { type: 'straight', rotation: 0 }, // 12 filler
      { type: 'hazard', rotation: 0 }, // 13 HAZARD
      { type: 'corner', rotation: 270 }, // 14 filler
      { type: 'corner', rotation: 180 }, // 15 solve: 0 (TR)
    ],
  },
  // Preset 4 (Tier 3 Switchback): 0(LR)->1(LB)->5(TR)->6(LB)->10(LT)->9(RB)->13(TR)->14(LR)->15(LR)
  {
    difficulty: 3,
    tiles: [
      { type: 'straight', rotation: 90 }, // 0 solve: 0 (LR)
      { type: 'corner', rotation: 270 }, // 1 solve: 180 (LB)
      { type: 'straight', rotation: 0 }, // 2 filler
      { type: 'hazard', rotation: 0 }, // 3 HAZARD
      { type: 'corner', rotation: 90 }, // 4 filler
      { type: 'corner', rotation: 180 }, // 5 solve: 0 (TR)
      { type: 'corner', rotation: 0 }, // 6 solve: 180 (LB)
      { type: 'straight', rotation: 90 }, // 7 filler
      { type: 'hazard', rotation: 0 }, // 8 HAZARD
      { type: 'corner', rotation: 270 }, // 9 solve: 90 (RB)
      { type: 'corner', rotation: 90 }, // 10 solve: 270 (LT)
      { type: 'corner', rotation: 0 }, // 11 filler
      { type: 'straight', rotation: 90 }, // 12 filler
      { type: 'corner', rotation: 90 }, // 13 solve: 0 (TR)
      { type: 'tee', rotation: 270 }, // 14 solve: 0 or 180 (L+R)
      { type: 'straight', rotation: 90 }, // 15 solve: 0 (LR)
    ],
  },
];

// ============================================================================
// DATA: D. KAMIS — CATAT POIN KULIAH (GRID 3×3 BERTAHAP PER SEMESTER)
// ============================================================================
interface NoteCardItem {
  id: string;
  label: string;
  correct: boolean;
  emoji: string;
}

interface NoteTopicRound {
  topicTitle: string;
  boardHeader: string;
  difficulty: 1 | 2 | 3;
  cards: NoteCardItem[];
}

const NOTES_TOPICS: NoteTopicRound[] = [
  {
    topicTitle: 'Pengenalan Komputer',
    boardHeader: 'PAPAN MATERI: DASAR KOMPUTER',
    difficulty: 1,
    cards: [
      { id: 'pc_cpu', label: 'Prosesor CPU', correct: true, emoji: '🖥️' },
      { id: 'pc_ram', label: 'Memori RAM', correct: true, emoji: '⚡' },
      { id: 'pc_kb', label: 'Keyboard & Mouse', correct: true, emoji: '⌨️' },
      { id: 'pc_d1', label: 'Mie Instan', correct: false, emoji: '🍜' },
      { id: 'pc_d2', label: 'Tidur Siang', correct: false, emoji: '🛏️' },
      { id: 'pc_d3', label: 'Gorengan Panas', correct: false, emoji: '🥟' },
      { id: 'pc_d4', label: 'Laundry Kos', correct: false, emoji: '🧺' },
      { id: 'pc_d5', label: 'Kopi Sachet', correct: false, emoji: '☕' },
      { id: 'pc_d6', label: 'Sandal Jepit', correct: false, emoji: '🩴' },
    ],
  },
  {
    topicTitle: 'Dasar Internet & Web',
    boardHeader: 'PAPAN MATERI: INTERNET DASAR',
    difficulty: 1,
    cards: [
      { id: 'iw_br', label: 'Web Browser', correct: true, emoji: '🌐' },
      { id: 'iw_url', label: 'Alamat Website', correct: true, emoji: '🔗' },
      { id: 'iw_mail', label: 'Email Kampus', correct: true, emoji: '📧' },
      { id: 'iw_d1', label: 'Es Teh Manis', correct: false, emoji: '🧋' },
      { id: 'iw_d2', label: 'Kasur Busa', correct: false, emoji: '🛋️' },
      { id: 'iw_d3', label: 'Kipas Angin', correct: false, emoji: '🌀' },
      { id: 'iw_d4', label: 'Nasi Orek', correct: false, emoji: '🍛' },
      { id: 'iw_d5', label: 'Promo Ojol', correct: false, emoji: '🏍️' },
      { id: 'iw_d6', label: 'Jemur Handuk', correct: false, emoji: '🧺' },
    ],
  },
  {
    topicTitle: 'Desain UI/UX',
    boardHeader: 'PAPAN MATERI: UI/UX',
    difficulty: 2,
    cards: [
      { id: 'wire', label: 'Wireframe', correct: true, emoji: '📐' },
      { id: 'kontras', label: 'Kontras Teks', correct: true, emoji: '🎨' },
      { id: 'flow', label: 'User Flow', correct: true, emoji: '🧭' },
      { id: 'tcp', label: 'TCP/IP Port', correct: false, emoji: '🔌' },
      { id: 'hash', label: 'Bcrypt Hash', correct: false, emoji: '🔐' },
      { id: 'idx', label: 'Index Tabel', correct: false, emoji: '🗂️' },
      { id: 'goreng', label: 'Gorengan', correct: false, emoji: '🥟' },
      { id: 'kasur', label: 'Kasur Busa', correct: false, emoji: '🛋️' },
      { id: 'cuci', label: 'Laundry Kos', correct: false, emoji: '🧺' },
    ],
  },
  {
    topicTitle: 'Dasar Database',
    boardHeader: 'PAPAN MATERI: DATABASE',
    difficulty: 2,
    cards: [
      { id: 'pk', label: 'Primary Key', correct: true, emoji: '🔑' },
      { id: 'rel', label: 'Foreign Key', correct: true, emoji: '🗂️' },
      { id: 'sql', label: 'Query SQL', correct: true, emoji: '🗄️' },
      { id: 'css', label: 'CSS Flexbox', correct: false, emoji: '🎨' },
      { id: 'dns', label: 'Router Wi-Fi', correct: false, emoji: '📡' },
      { id: 'fps', label: 'Frame Rate', correct: false, emoji: '🎮' },
      { id: 'mie', label: 'Mie Instan', correct: false, emoji: '🍜' },
      { id: 'nap', label: 'Tidur Siang', correct: false, emoji: '🛏️' },
      { id: 'moto', label: 'Cicil Motor', correct: false, emoji: '🛵' },
    ],
  },
  {
    topicTitle: 'Pemrograman Web',
    boardHeader: 'PAPAN MATERI: WEB DEV',
    difficulty: 2,
    cards: [
      { id: 'dom', label: 'HTML & DOM', correct: true, emoji: '💻' },
      { id: 'api', label: 'REST API', correct: true, emoji: '🔌' },
      { id: 'state', label: 'State React', correct: true, emoji: '⚡' },
      { id: 'subnet', label: 'Subnet Mask', correct: false, emoji: '📡' },
      { id: 'bios', label: 'BIOS Firmware', correct: false, emoji: '🖥️' },
      { id: 'raid', label: 'RAID Disk', correct: false, emoji: '💾' },
      { id: 'teh', label: 'Es Teh Manis', correct: false, emoji: '🧋' },
      { id: 'jemur', label: 'Jemur Handuk', correct: false, emoji: '🧺' },
      { id: 'begad', label: 'Mabar Malam', correct: false, emoji: '🎮' },
    ],
  },
  {
    topicTitle: 'Jaringan Komputer',
    boardHeader: 'PAPAN MATERI: NETWORK',
    difficulty: 3,
    cards: [
      { id: 'ip', label: 'IP Address', correct: true, emoji: '🌐' },
      { id: 'dns2', label: 'DNS Server', correct: true, emoji: '📡' },
      { id: 'tcp2', label: 'Protokol TCP', correct: true, emoji: '🔌' },
      { id: 'font', label: 'Tipografi UI', correct: false, emoji: '🔤' },
      { id: 'norm', label: 'Normalisasi DB', correct: false, emoji: '🗄️' },
      { id: 'jsx', label: 'Komponen JSX', correct: false, emoji: '⚛️' },
      { id: 'orek', label: 'Nasi Orek', correct: false, emoji: '🍛' },
      { id: 'kipas', label: 'Kipas Angin', correct: false, emoji: '🌀' },
      { id: 'ojol', label: 'Promo Ojol', correct: false, emoji: '🏍️' },
    ],
  },
  {
    topicTitle: 'Keamanan Siber',
    boardHeader: 'PAPAN MATERI: CYBERSEC',
    difficulty: 3,
    cards: [
      { id: 'enc', label: 'Enkripsi AES', correct: true, emoji: '🔐' },
      { id: '2fa', label: 'Otentikasi 2FA', correct: true, emoji: '🛡️' },
      { id: 'salt', label: 'Hash & Salt', correct: true, emoji: '🧩' },
      { id: 'wire', label: 'Wireframe UI', correct: false, emoji: '📐' },
      { id: 'join', label: 'SQL Inner Join', correct: false, emoji: '🗄️' },
      { id: 'anim', label: 'Keyframe CSS', correct: false, emoji: '✨' },
      { id: 'bday', label: 'Tanggal Lahir', correct: false, emoji: '🎂' },
      { id: 'kopi', label: 'Kopi Sachet', correct: false, emoji: '☕' },
      { id: 'utang', label: 'Nunggak Kos', correct: false, emoji: '💸' },
    ],
  },
];

// ============================================================================
// COZY PAK BAMBANG CHIBI PORTRAIT SVG
// ============================================================================
function PakBambangPortrait({ mood }: { mood: BambangMood }) {
  return (
    <div
      className={`relative w-[72px] h-[80px] shrink-0 select-none transition-transform duration-300 ${
        mood === 'happy'
          ? 'animate-barista-hop'
          : mood === 'stern'
            ? 'animate-barista-shake'
            : ''
      }`}
    >
      <svg viewBox="0 0 110 120" className="w-full h-full drop-shadow-sm overflow-visible">
        {/* Batik shirt torso */}
        <path
          d="M20 118 C20 93, 35 84, 55 84 C75 84, 90 93, 90 118 Z"
          fill="#9B663B"
          stroke="#4A2E1B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g stroke="#E9C386" strokeWidth="1.6" fill="none" opacity="0.85">
          <circle cx="38" cy="103" r="4" />
          <circle cx="72" cy="103" r="4" />
          <path d="M50 99 L55 94 L60 99 L55 104 Z" />
          <path d="M32 114 Q42 108 50 114" />
          <path d="M60 114 Q68 108 78 114" />
        </g>
        <path
          d="M44 84 L55 96 L66 84 Z"
          fill="#6E4424"
          stroke="#4A2E1B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect
          x="48"
          y="76"
          width="14"
          height="11"
          rx="5"
          fill="#E4B48C"
          stroke="#4A2E1B"
          strokeWidth="2.5"
        />
        <circle cx="24" cy="54" r="6.5" fill="#E4B48C" stroke="#4A2E1B" strokeWidth="2.5" />
        <circle cx="86" cy="54" r="6.5" fill="#E4B48C" stroke="#4A2E1B" strokeWidth="2.5" />
        <ellipse
          cx="55"
          cy="51"
          rx="30"
          ry="28"
          fill="#E8BC96"
          stroke="#4A2E1B"
          strokeWidth="3"
        />
        <path
          d="M24 47 C23 23, 39 14, 56 14 C74 14, 87 24, 86 47 C81 36, 73 31, 63 32 C54 27, 42 29, 34 36 C29 39, 26 43, 24 47 Z"
          fill="#7D7872"
          stroke="#4A2E1B"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M36 22 Q54 17 71 23"
          fill="none"
          stroke="#C5C0B8"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse cx="36" cy="60" rx="5" ry="2.8" fill="#E59180" opacity={mood === 'happy' ? 0.72 : 0.4} />
        <ellipse cx="74" cy="60" rx="5" ry="2.8" fill="#E59180" opacity={mood === 'happy' ? 0.72 : 0.4} />

        {mood === 'teaching' && (
          <>
            <path d="M38 52 Q43 47 48 52" fill="none" stroke="#3A2215" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M62 52 Q67 47 72 52" fill="none" stroke="#3A2215" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M47 64 Q55 71 63 64" fill="none" stroke="#4A2E1B" strokeWidth="2.6" strokeLinecap="round" />
          </>
        )}

        {mood === 'happy' && (
          <>
            <path d="M37 52 Q43 45 49 52" fill="none" stroke="#3A2215" strokeWidth="3" strokeLinecap="round" />
            <path d="M61 52 Q67 45 73 52" fill="none" stroke="#3A2215" strokeWidth="3" strokeLinecap="round" />
            <path
              d="M46 62 Q55 72 64 62 Z"
              fill="#D9665B"
              stroke="#4A2E1B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M12 24 L14.5 18 L17 24 L23 26.5 L17 29 L14.5 35 L12 29 L6 26.5 Z"
              fill="#F5A623"
              stroke="#4A2E1B"
              strokeWidth="1.2"
            />
          </>
        )}

        {mood === 'stern' && (
          <>
            <line x1="36" y1="44" x2="48" y2="46" stroke="#4A2E1B" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="74" y1="44" x2="62" y2="46" stroke="#4A2E1B" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="43" cy="53" r="3.4" fill="#3A2215" />
            <circle cx="67" cy="53" r="3.4" fill="#3A2215" />
            <path d="M48 66 Q55 63 62 66" fill="none" stroke="#4A2E1B" strokeWidth="2.5" strokeLinecap="round" />
            <path
              d="M86 30 C86 30, 91 36, 91 39 C91 42, 88.5 44, 86 44 C83.5 44, 81 42, 81 39 C81 36, 86 30, 86 30 Z"
              fill="#8FD3F4"
              stroke="#4A2E1B"
              strokeWidth="1.6"
            />
          </>
        )}

        <g stroke="#4A2E1B" strokeWidth="2.2" fill="rgba(255,255,255,0.2)">
          <rect x="33.5" y="45.5" width="17" height="12.5" rx="4" />
          <rect x="59.5" y="45.5" width="17" height="12.5" rx="4" />
          <line x1="50.5" y1="51.5" x2="59.5" y2="51.5" />
        </g>

        <rect
          x="12"
          y="108"
          width="86"
          height="11"
          rx="3"
          fill="#B67B48"
          stroke="#4A2E1B"
          strokeWidth="2.4"
        />
      </svg>
    </div>
  );
}

// ============================================================================
// CABLE TILE SVG COMPONENT (STRAIGHT, CORNER, TEE, HAZARD)
// ============================================================================
function CableTileSvg({
  type,
  rotation,
  powered,
  connected,
}: {
  type: CableType;
  rotation: number;
  powered: boolean;
  connected: boolean;
}) {
  if (type === 'hazard') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-[#C24535]">
        <ZapOff className="w-5 h-5 stroke-[2.4]" />
        <span className="text-[7.5px] font-extrabold uppercase tracking-tight mt-0.5 leading-none">
          Korslet
        </span>
      </div>
    );
  }

  const wireColor = connected ? '#39A96B' : powered ? '#F5A623' : '#5B8FB9';
  const wireHighlight = connected ? '#9DF0B8' : powered ? '#FFE099' : '#9DC3E2';
  const plugColor = connected ? '#2C7F51' : powered ? '#D9822B' : '#4A6E8C';

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full h-full transition-transform duration-150 ease-out"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      {type === 'straight' && (
        <g>
          <line x1="14" y1="50" x2="86" y2="50" stroke="#4A2E1B" strokeWidth="18" />
          <line x1="14" y1="50" x2="86" y2="50" stroke={wireColor} strokeWidth="12" />
          <line
            x1="18"
            y1="47"
            x2="82"
            y2="47"
            stroke={wireHighlight}
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          <rect x="2" y="38" width="15" height="24" rx="3" fill={plugColor} stroke="#4A2E1B" strokeWidth="2.6" />
          <rect x="83" y="38" width="15" height="24" rx="3" fill={plugColor} stroke="#4A2E1B" strokeWidth="2.6" />
        </g>
      )}

      {type === 'corner' && (
        <g>
          <path d="M 50 14 L 50 38 Q 50 50 62 50 L 86 50" fill="none" stroke="#4A2E1B" strokeWidth="18" />
          <path d="M 50 14 L 50 38 Q 50 50 62 50 L 86 50" fill="none" stroke={wireColor} strokeWidth="12" />
          <path
            d="M 48 18 L 48 38 Q 48 48 60 48 L 82 48"
            fill="none"
            stroke={wireHighlight}
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.85"
          />
          <rect x="38" y="2" width="24" height="15" rx="3" fill={plugColor} stroke="#4A2E1B" strokeWidth="2.6" />
          <rect x="83" y="38" width="15" height="24" rx="3" fill={plugColor} stroke="#4A2E1B" strokeWidth="2.6" />
        </g>
      )}

      {type === 'tee' && (
        <g>
          {/* Left-Right bar + Top stem */}
          <line x1="14" y1="50" x2="86" y2="50" stroke="#4A2E1B" strokeWidth="18" />
          <line x1="50" y1="14" x2="50" y2="52" stroke="#4A2E1B" strokeWidth="18" />
          <line x1="14" y1="50" x2="86" y2="50" stroke={wireColor} strokeWidth="12" />
          <line x1="50" y1="14" x2="50" y2="52" stroke={wireColor} strokeWidth="12" />
          <circle cx="50" cy="50" r="8" fill={wireHighlight} opacity="0.55" />
          <rect x="2" y="38" width="15" height="24" rx="3" fill={plugColor} stroke="#4A2E1B" strokeWidth="2.6" />
          <rect x="83" y="38" width="15" height="24" rx="3" fill={plugColor} stroke="#4A2E1B" strokeWidth="2.6" />
          <rect x="38" y="2" width="24" height="15" rx="3" fill={plugColor} stroke="#4A2E1B" strokeWidth="2.6" />
        </g>
      )}
    </svg>
  );
}

function KuliahAssetIcon({
  src,
  alt,
  className,
  fallback,
}: {
  src: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      onError={() => setFailed(true)}
      className={className || 'w-5 h-5 object-contain'}
    />
  );
}

function FlowchartIcon({ icon }: { icon: FlowchartStep['icon'] }) {
  switch (icon) {
    case 'key':
      return <KeyRound className="w-3.5 h-3.5 text-[#C96B36]" />;
    case 'shield':
      return <ShieldCheck className="w-3.5 h-3.5 text-[#3D7A54]" />;
    case 'layout':
      return <Layout className="w-3.5 h-3.5 text-[#3D6582]" />;
    case 'flame':
      return <Sparkles className="w-3.5 h-3.5 text-[#DF6E15]" />;
    case 'bowl':
      return <Cpu className="w-3.5 h-3.5 text-[#8B5A2B]" />;
    case 'wifi':
      return <Wifi className="w-3.5 h-3.5 text-[#3D6582]" />;
    case 'book':
      return <BookOpen className="w-3.5 h-3.5 text-[#6D4832]" />;
    default:
      return <Check className="w-3.5 h-3.5 text-[#3D7A54]" />;
  }
}

export function KuliahITMiniGame({ state, onFinish, onCancel }: KuliahITMiniGameProps) {
  const sessionConfig = useMemo(() => {
    const day = state.dayOfWeek;
    const isReview = day < 1 || day > 4;
    const modes: KuliahMode[] = ['debug', 'flowchart', 'cable', 'notes'];
    const mode: KuliahMode =
      day === 1
        ? 'debug'
        : day === 2
          ? 'flowchart'
          : day === 3
            ? 'cable'
            : day === 4
              ? 'notes'
              : modes[Math.floor(Math.random() * modes.length)];
    const majorDef = getMajorDef(state.majorId);
    const quizTheme = majorDef.quizTheme ?? 'it';
    const isManajemen = quizTheme === 'manajemen';
    const isKomunikasi = quizTheme === 'komunikasi';
    const isKesehatan = quizTheme === 'kesehatan';
    const meta = (
      isManajemen
        ? MANAJEMEN_MODE_META
        : isKomunikasi
          ? KOMUNIKASI_MODE_META
          : isKesehatan
            ? KESEHATAN_MODE_META
            : MODE_META
    )[mode];
    const acad = getAcademicProgress(state.classesAttended);
    const isUas = acad.isUas;
    const isFinalUas = acad.isFinalUas;
    const semesterNum = Math.max(1, Math.min(8, acad.currentSemester || 1));
    const semStep = semesterNum - 1; // 0..7 progressive difficulty scaling per semester
    const bambangAkrab = (state.affinity.pak_bambang || 0) >= 70;
    const rendiAkrab = (state.affinity.rendi || 0) >= 70;
    const isFirstClass = state.classesAttended === 0;
    const { lateMinutes, latePenalty } = calculateLateness(state.hour, state.minute, isFirstClass);
    const uasBaseTimers: Record<KuliahMode, number> = isManajemen
      ? { debug: 46, flowchart: 48, cable: 54, notes: 44 }
      : isKomunikasi || isKesehatan
        ? { debug: 44, flowchart: 46, cable: 52, notes: 42 }
        : { debug: 40, flowchart: 42, cable: 48, notes: 38 };
    const semTimerPenalty = Math.floor(semStep * (isManajemen || isKomunikasi || isKesehatan ? 0.5 : 1));
    const firstClassBonus = isFirstClass ? 6 : 0;
    const rawTimer =
      (isUas ? uasBaseTimers[mode] : meta.baseTimer) +
      (bambangAkrab ? 5 : 0) +
      firstClassBonus;
    const totalTimer = Math.max(24, rawTimer - semTimerPenalty);
    const meetingNumber = Math.min(state.classesNeededToGraduate, state.classesAttended + 1);

    return {
      isManajemen,
      isKomunikasi,
      isKesehatan,
      majorDef,
      mode,
      isReview,
      meta,
      acad,
      semesterNum,
      isUas,
      isFinalUas,
      isFirstClass,
      bambangAkrab,
      rendiAkrab,
      rendiBonus: rendiAkrab ? 0.25 : 0,
      dimasBonus: (state.affinity.dimas || 0) >= 70 ? 0.1 : 0,
      lateMinutes,
      latePenalty,
      totalTimer,
      meetingNumber,
      prevIpk: state.ipk,
      prevGrades: state.grades,
      totalNeeded: state.classesNeededToGraduate,
    };
    // Lock snapshot on modal open so live clock/stats never mutate mid-session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    isManajemen,
    isKomunikasi,
    isKesehatan,
    majorDef,
    mode,
    isReview,
    meta,
    acad,
    semesterNum,
    isUas,
    isFinalUas,
    isFirstClass,
    bambangAkrab,
    rendiAkrab,
    rendiBonus,
    dimasBonus,
    lateMinutes,
    latePenalty,
    totalTimer,
    meetingNumber,
    prevIpk,
    prevGrades,
    totalNeeded,
  } = sessionConfig;

  const [timeLeft, setTimeLeft] = useState(totalTimer);
  const [mistakes, setMistakes] = useState(0);
  const [allSolved, setAllSolved] = useState(false);
  const [outcome, setOutcome] = useState<OutcomeKind | null>(null);
  const [bambangMood, setBambangMood] = useState<BambangMood>(
    lateMinutes > 0 ? 'stern' : 'teaching'
  );
  const [shaking, setShaking] = useState(false);
  const [penaltyFlash, setPenaltyFlash] = useState(false);
  const [floatingNotice, setFloatingNotice] = useState<{ text: string; key: number } | null>(null);
  const [sparkleKey, setSparkleKey] = useState(0);

  // --- Mode A: Debug / Proposal Audit / Editorial state (gentle skill-based scaling for mobile) ---
  const debugWrongPenaltySec = semesterNum >= 7 ? 2 : 1;
  const allowBugRadar = semesterNum <= 3;
  const debugRounds = useMemo(() => {
    const pool = isManajemen
      ? MANAJEMEN_REPORT_SNIPPETS
      : isKomunikasi
        ? KOMUNIKASI_DEBUG_SNIPPETS
        : isKesehatan
          ? KESEHATAN_DEBUG_SNIPPETS
          : DEBUG_SNIPPETS;
    const count = isUas ? 4 : isFirstClass ? 2 : 3;
    const bugsPerDoc =
      isFirstClass || (!isUas && semesterNum <= 2) ? 2 : 3;
    return pickBySemesterTier(pool, semesterNum, count, isUas).map((snippet) => {
      const indices = shuffleArray(snippet.lines.map((_, i) => i)).slice(0, bugsPerDoc);
      return { snippet, bugIndices: new Set<number>(indices), bugList: indices };
    });
  }, [isUas, isManajemen, isKomunikasi, isKesehatan, semesterNum, isFirstClass]);
  const [debugRoundIdx, setDebugRoundIdx] = useState(0);
  const [fixedBugLines, setFixedBugLines] = useState<number[]>([]);
  const [wrongLineIdx, setWrongLineIdx] = useState<number | null>(null);
  const [debugTransitioning, setDebugTransitioning] = useState(false);
  const [peekBugLine, setPeekBugLine] = useState<number | null>(() =>
    allowBugRadar ? debugRounds[0].bugList[0] : null
  );

  // --- Mode B: Flowchart / Campaign / Media Production / Nursing Flow state ---
  const flowDistractorCount = semesterNum <= 2 && !isUas ? 2 : 3;
  const flowchartRounds = useMemo(() => {
    const pool = isManajemen
      ? MANAJEMEN_FLOWCHART_POOL
      : isKomunikasi
        ? KOMUNIKASI_FLOWCHART_POOL
        : isKesehatan
          ? KESEHATAN_FLOWCHART_POOL
          : FLOWCHART_POOL;
    const count =
      isFirstClass
        ? 2
        : semesterNum <= 2 && !isUas
          ? 3
          : isManajemen || isKomunikasi || isKesehatan
            ? isUas
              ? 4
              : 3
            : isUas
              ? 5
              : 4;
    return pickBySemesterTier(pool, semesterNum, count, isUas);
  }, [isUas, isManajemen, isKomunikasi, isKesehatan, isFirstClass, semesterNum]);
  const [flowRoundIdx, setFlowRoundIdx] = useState(0);
  const [flowFilled, setFlowFilled] = useState<FlowchartStep[]>([]);
  const [flowTray, setFlowTray] = useState<FlowchartStep[]>(() =>
    shuffleArray([
      ...flowchartRounds[0].steps,
      ...flowchartRounds[0].distractors.slice(0, flowDistractorCount),
    ])
  );
  const [flowWrongId, setFlowWrongId] = useState<string | null>(null);
  const [flowTransitioning, setFlowTransitioning] = useState(false);

  // --- Mode C: Cable / Distribution / Broadcast / Clinic Line state ---
  const cableRounds = useMemo(() => {
    const count = Math.min(
      CABLE_PUZZLE_PRESETS.length,
      isFirstClass
        ? 2
        : semesterNum <= 2 && !isUas
          ? 2
          : isManajemen || isKomunikasi || isKesehatan
            ? isUas
              ? 3
              : 2
            : isUas
              ? 4
              : 3
    );
    return pickBySemesterTier(CABLE_PUZZLE_PRESETS, semesterNum, count, isUas).map(
      (preset) => preset.tiles
    );
  }, [isUas, isManajemen, isKomunikasi, isKesehatan, isFirstClass, semesterNum]);
  const [cableRoundIdx, setCableRoundIdx] = useState(0);
  const [cableGrid, setCableGrid] = useState<CableTile[]>(() =>
    cableRounds[0].map((t) => ({ ...t }))
  );
  const [cableHazardHitIdx, setCableHazardHitIdx] = useState<number | null>(null);
  const [cableTransitioning, setCableTransitioning] = useState(false);

  // --- Mode D: Notes / Business Meeting / Media Brief / Health Notes state ---
  const noteRounds = useMemo(() => {
    const pool = isManajemen
      ? MANAJEMEN_NOTES_TOPICS
      : isKomunikasi
        ? KOMUNIKASI_NOTES_TOPICS
        : isKesehatan
          ? KESEHATAN_NOTES_TOPICS
          : NOTES_TOPICS;
    const count = isFirstClass ? 2 : isUas ? 4 : 3;
    return pickBySemesterTier(pool, semesterNum, count, isUas);
  }, [isUas, isManajemen, isKomunikasi, isKesehatan, isFirstClass, semesterNum]);
  const [noteRoundIdx, setNoteRoundIdx] = useState(0);
  const [noteCards, setNoteCards] = useState<NoteCardItem[]>(() =>
    shuffleArray([...noteRounds[0].cards])
  );
  const [noteSelectedIds, setNoteSelectedIds] = useState<string[]>([]);
  const [noteWrongId, setNoteWrongId] = useState<string | null>(null);
  const [noteTransitioning, setNoteTransitioning] = useState(false);

  const timersRef = useRef<number[]>([]);
  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Bug peek radar for Mode A: only active in Semester 1–2 (slower 2.2s); disabled from Semester 3+
  useEffect(() => {
    if (mode !== 'debug' || outcome !== null || allSolved || debugTransitioning) return;
    if (!allowBugRadar) {
      setPeekBugLine(null);
      return;
    }
    const currentRound = debugRounds[debugRoundIdx];
    const remaining = currentRound.bugList.filter((idx) => !fixedBugLines.includes(idx));
    if (remaining.length === 0) {
      setPeekBugLine(null);
      return;
    }
    let cursor = 0;
    setPeekBugLine(remaining[0]);
    const interval = window.setInterval(() => {
      cursor = (cursor + 1) % remaining.length;
      setPeekBugLine(remaining[cursor]);
    }, 2200);
    return () => window.clearInterval(interval);
  }, [mode, outcome, allSolved, debugTransitioning, debugRoundIdx, fixedBugLines, debugRounds, allowBugRadar]);

  // Countdown timer
  useEffect(() => {
    if (outcome !== null || allSolved) return;
    if (timeLeft <= 0) {
      soundFX.errorBuzz();
      setBambangMood('stern');
      setOutcome('timeout');
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [timeLeft, outcome, allSolved]);

  // Auto-advance to the result screen shortly after finishing the last round
  // so players on short/landscape screens never think the mini-game is stuck.
  useEffect(() => {
    if (!allSolved || outcome !== null) return;
    const id = window.setTimeout(() => {
      soundFX.fanfare();
      setOutcome('win');
    }, 700);
    return () => window.clearTimeout(id);
  }, [allSolved, outcome]);

  const triggerShake = () => {
    setShaking(false);
    window.requestAnimationFrame(() => setShaking(true));
    schedule(() => setShaking(false), 360);
  };

  const triggerTimePenalty = (seconds = 2) => {
    setTimeLeft((s) => Math.max(0, s - seconds));
    setPenaltyFlash(true);
    schedule(() => setPenaltyFlash(false), 450);
  };

  const triggerFloating = (text: string) => {
    const nextKey = Date.now();
    setFloatingNotice({ text, key: nextKey });
    setSparkleKey((k) => k + 1);
    schedule(() => {
      setFloatingNotice((prev) => (prev?.key === nextKey ? null : prev));
    }, 900);
  };

  const cableEval = useMemo(() => evaluateCableGrid(cableGrid), [cableGrid]);

  // ============================================================================
  // HANDLERS: A. SENIN — DEBUG (3 ROUNDS)
  // ============================================================================
  const handleTapDebugLine = (lineIdx: number) => {
    if (outcome || allSolved || debugTransitioning) return;
    if (fixedBugLines.includes(lineIdx)) return;

    const currentRound = debugRounds[debugRoundIdx];
    if (currentRound.bugIndices.has(lineIdx)) {
      soundFX.pop();
      const nextFixed = [...fixedBugLines, lineIdx];
      setFixedBugLines(nextFixed);
      setBambangMood('happy');
      triggerFloating(isManajemen ? '+1 Laporan Beres!' : '+1 Bug Diperbaiki!');

      if (nextFixed.length >= currentRound.bugList.length) {
        soundFX.coin();
        if (debugRoundIdx + 1 < debugRounds.length) {
          setDebugTransitioning(true);
          const nextIdx = debugRoundIdx + 1;
          schedule(() => {
            setDebugRoundIdx(nextIdx);
            setFixedBugLines([]);
            setDebugTransitioning(false);
            setBambangMood('teaching');
          }, 520);
        } else {
          setAllSolved(true);
        }
      } else {
        schedule(() => setBambangMood('teaching'), 420);
      }
    } else {
      soundFX.errorBuzz();
      triggerShake();
      triggerTimePenalty(debugWrongPenaltySec);
      setMistakes((m) => m + 1);
      setBambangMood('stern');
      setWrongLineIdx(lineIdx);
      schedule(() => setWrongLineIdx(null), 400);
    }
  };

  // ============================================================================
  // HANDLERS: B. SELASA — FLOWCHART (4 ROUNDS, 6 CARDS, SHUFFLES ON HIT)
  // ============================================================================
  const handleTapFlowCard = (step: FlowchartStep) => {
    if (outcome || allSolved || flowTransitioning) return;
    const currentRound = flowchartRounds[flowRoundIdx];
    const expected = currentRound.steps[flowFilled.length];
    if (!expected) return;

    if (step.id === expected.id) {
      soundFX.pop();
      const nextFilled = [...flowFilled, step];
      setFlowFilled(nextFilled);
      setBambangMood('happy');
      triggerFloating(`Langkah ${nextFilled.length} Tepat!`);

      if (nextFilled.length === 3) {
        soundFX.coin();
        if (flowRoundIdx + 1 < flowchartRounds.length) {
          setFlowTransitioning(true);
          const nextIdx = flowRoundIdx + 1;
          schedule(() => {
            setFlowRoundIdx(nextIdx);
            setFlowFilled([]);
            setFlowTray(
              shuffleArray([
                ...flowchartRounds[nextIdx].steps,
                ...flowchartRounds[nextIdx].distractors.slice(0, flowDistractorCount),
              ])
            );
            setFlowTransitioning(false);
            setBambangMood('teaching');
          }, 520);
        } else {
          setAllSolved(true);
        }
      } else {
        // Only reshuffle tray from Semester 2+ so Semester 1 beginners can read calmly
        if (semesterNum >= 2) {
          setFlowTray((prev) => shuffleArray(prev));
        }
        schedule(() => setBambangMood('teaching'), 400);
      }
    } else {
      soundFX.errorBuzz();
      triggerShake();
      triggerTimePenalty(debugWrongPenaltySec);
      setMistakes((m) => m + 1);
      setBambangMood('stern');
      setFlowWrongId(step.id);
      schedule(() => setFlowWrongId(null), 380);
    }
  };

  // ============================================================================
  // HANDLERS: C. RABU — KABEL JARINGAN 4×4 (3 ROUNDS + HAZARD PENALTY)
  // ============================================================================
  const handleRotateCableTile = (tileIdx: number) => {
    if (outcome || allSolved || cableTransitioning) return;

    if (cableGrid[tileIdx].type === 'hazard') {
      soundFX.errorBuzz();
      triggerShake();
      triggerTimePenalty(debugWrongPenaltySec);
      setMistakes((m) => m + 1);
      setBambangMood('stern');
      setCableHazardHitIdx(tileIdx);
      schedule(() => setCableHazardHitIdx(null), 420);
      return;
    }

    soundFX.tap();
    const nextGrid = cableGrid.map((tile, idx) =>
      idx === tileIdx ? { ...tile, rotation: (tile.rotation + 90) % 360 } : tile
    );
    setCableGrid(nextGrid);

    const check = evaluateCableGrid(nextGrid);
    if (check.connected) {
      soundFX.coin();
      setBambangMood('happy');
      triggerFloating('Jaringan Terhubung!');
      if (cableRoundIdx + 1 < cableRounds.length) {
        setCableTransitioning(true);
        const nextIdx = cableRoundIdx + 1;
        schedule(() => {
          setCableRoundIdx(nextIdx);
          setCableGrid(cableRounds[nextIdx].map((t) => ({ ...t })));
          setCableTransitioning(false);
          setBambangMood('teaching');
        }, 680);
      } else {
        setAllSolved(true);
      }
    }
  };

  // ============================================================================
  // HANDLERS: D. KAMIS — CATAT POIN KULIAH (3 ROUNDS, 3×3 BOARD)
  // ============================================================================
  const handleTapNoteCard = (card: NoteCardItem) => {
    if (outcome || allSolved || noteTransitioning) return;
    if (noteSelectedIds.includes(card.id)) return;

    if (card.correct) {
      soundFX.pop();
      const nextSelected = [...noteSelectedIds, card.id];
      setNoteSelectedIds(nextSelected);
      setBambangMood('happy');
      triggerFloating('+1 Poin Tepat!');

      if (nextSelected.length >= 3) {
        soundFX.coin();
        if (noteRoundIdx + 1 < noteRounds.length) {
          setNoteTransitioning(true);
          const nextIdx = noteRoundIdx + 1;
          schedule(() => {
            setNoteRoundIdx(nextIdx);
            setNoteSelectedIds([]);
            setNoteCards(shuffleArray([...noteRounds[nextIdx].cards]));
            setNoteTransitioning(false);
            setBambangMood('teaching');
          }, 560);
        } else {
          setAllSolved(true);
        }
      } else {
        // Keep board steady in Semester 1; re-shuffle on hit from Semester 2+
        if (semesterNum >= 2) {
          setNoteCards((prev) => shuffleArray(prev));
        }
        schedule(() => setBambangMood('teaching'), 380);
      }
    } else {
      soundFX.errorBuzz();
      triggerShake();
      triggerTimePenalty(debugWrongPenaltySec);
      setMistakes((m) => m + 1);
      setBambangMood('stern');
      setNoteWrongId(card.id);
      schedule(() => setNoteWrongId(null), 400);
    }
  };

  // ============================================================================
  // GRADE & IPK CALCULATION HELPER (Proportional Partial Credit + Graduated Win)
  // ============================================================================
  const getProgressRatio = (): number => {
    if (mode === 'debug') {
      const cur = debugRounds[debugRoundIdx];
      const partial = cur && cur.bugList.length > 0 ? fixedBugLines.length / cur.bugList.length : 0;
      return Math.min(1, (debugRoundIdx + partial) / Math.max(1, debugRounds.length));
    }
    if (mode === 'flowchart') {
      const cur = flowchartRounds[flowRoundIdx];
      const partial = cur && cur.steps.length > 0 ? flowFilled.length / cur.steps.length : 0;
      return Math.min(1, (flowRoundIdx + partial) / Math.max(1, flowchartRounds.length));
    }
    if (mode === 'cable') {
      return Math.min(1, cableRoundIdx / Math.max(1, cableRounds.length));
    }
    const cur = noteRounds[noteRoundIdx];
    const targetCount = cur ? cur.cards.filter((c) => c.correct).length : 3;
    const partial = targetCount > 0 ? noteSelectedIds.length / targetCount : 0;
    return Math.min(1, (noteRoundIdx + partial) / Math.max(1, noteRounds.length));
  };

  const computeResult = (kind: OutcomeKind) => {
    const isPerfect = kind === 'win' && mistakes === 0;
    const progressRatio = kind === 'win' ? 1 : getProgressRatio();
    const baseGrade =
      kind === 'win'
        ? mistakes === 0
          ? 4.0
          : mistakes === 1
            ? 3.7
            : mistakes === 2
              ? 3.4
              : mistakes === 3
                ? 3.15
                : 2.95
        : kind === 'skipped'
          ? 2.5
          : Number(Math.min(3.6, Math.max(1.8, 1.8 + progressRatio * 1.9)).toFixed(2));
    const finalGrade = Math.max(
      1.0,
      Math.min(4.0, Number((baseGrade + rendiBonus + dimasBonus - latePenalty).toFixed(2)))
    );
    const letterGrade: 'A' | 'B' | 'C' | 'D' =
      finalGrade >= 3.5 ? 'A' : finalGrade >= 2.75 ? 'B' : finalGrade >= 2.1 ? 'C' : 'D';
    const prevBaseIpk = prevGrades.length > 0 ? calculateIpk(prevGrades) : 0;
    const ipkAdjustment = prevGrades.length > 0 ? state.ipk - prevBaseIpk : 0;
    const nextGrades = [...prevGrades, finalGrade].slice(0, totalNeeded);
    const nextIpk = Number(
      Math.max(1.0, Math.min(4.0, calculateIpk(nextGrades) + ipkAdjustment)).toFixed(2)
    );
    const semStart = (acad.currentSemester - 1) * MEETINGS_PER_SEMESTER;
    const semChunk = nextGrades.slice(semStart, semStart + MEETINGS_PER_SEMESTER);
    const semIps = calculateIpk(semChunk);
    const isGraduatingNow = meetingNumber >= totalNeeded;
    const gradPred = isGraduatingNow ? getGraduationPredicate(nextIpk) : null;

    let reaction = '';
    if (kind === 'win' && isPerfect && lateMinutes === 0) {
      reaction = isUas
        ? `UAS Semester ${acad.currentSemester} tuntas sempurna dengan bobot 2×! IPK kamu melesat mantap!`
        : 'Luar biasa! Cepat, teliti, tepat waktu, dan tanpa kesalahan sedikit pun. Pertahankan sampai wisuda!';
    } else if (kind === 'win' && lateMinutes > 0) {
      reaction = `Materi ${acad.shortLabel} kamu kuasai dengan baik, sayang terpotong telat ${lateMinutes} menit. Besok tiba sebelum 08:15 ya!`;
    } else if (kind === 'win') {
      reaction = isUas
        ? `UAS Semester ${acad.currentSemester} selesai! Walau sempat ada koreksi kecil, kamu siap melangkah ke semester berikutnya.`
        : formatTextForMajor(
            'Bagus sekali! Walau sempat ada koreksi kecil, kamu tuntas menyelesaikan tantangan S1 TI hari ini.',
            state.majorId
          );
    } else if (kind === 'skipped') {
      reaction =
        'Baik, kehadiran standar hari ini sudah Bapak catat. Lain kali ikuti praktikumnya supaya IPK bisa makin tinggi ya.';
    } else if (progressRatio >= 0.5) {
      reaction = `Waktunya habis, tapi progresmu sudah ${Math.round(progressRatio * 100)}% jadi nilai praktikum tetap Bapak hargai proporsional!`;
    } else if (progressRatio > 0) {
      reaction = `Waktunya habis di progres ${Math.round(progressRatio * 100)}%. Lumayan sudah ada poin yang benar—terus latihan biar makin cepat!`;
    } else {
      reaction = formatTextForMajor(
        'Waktunya habis nih! Soal praktikum IT memang makin menantang, jangan menyerah di pertemuan berikutnya ya!',
        state.majorId
      );
    }

    return {
      isPerfect,
      baseGrade,
      letterGrade,
      finalGrade,
      nextIpk,
      semIps,
      gradPred,
      reaction,
    };
  };

  // ============================================================================
  // RESULT SCREEN
  // ============================================================================
  if (outcome !== null) {
    const res = computeResult(outcome);
    const badgeColor =
      res.letterGrade === 'A'
        ? 'bg-[#3D8B55] text-white'
        : res.letterGrade === 'B'
          ? 'bg-[#E58E26] text-white'
          : res.letterGrade === 'C'
            ? 'bg-[#8E6D55] text-white'
            : 'bg-[#C95C4B] text-white';

    return (
      <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#FBF4E7] text-[#4A2E1B] select-none">
        <div className="sak-mg-header flex items-center justify-between px-4 py-3 bg-[#4A2E1B] text-[#FFF7E8] border-b-2 border-[#351E10]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="sak-mg-header-icon w-8 h-8 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/45 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4 text-[#FFD07A]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm truncate">
                Hasil {acad.shortLabel}{isUas ? ' (UAS 2×)' : ''}
              </h2>
              <p className="text-[10px] text-[#EBD6BC] truncate">
                {majorDef.name} &middot; Semester {acad.currentSemester}/{TOTAL_SEMESTERS}
              </p>
            </div>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeColor}`}>
            Grade {res.letterGrade}
          </span>
        </div>

        <div className="sak-mg-result-split p-4 space-y-3 overflow-y-auto cozy-scroll">
          <div className="sak-mg-result-col space-y-2.5">
            <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4E6CE] border-2 border-[#4A2E1B]/20">
              <div className="sak-mg-avatar-wrap">
                <PakBambangPortrait
                  mood={res.finalGrade >= 3.0 ? 'happy' : res.finalGrade >= 2.5 ? 'teaching' : 'stern'}
                />
              </div>
              <div className="flex-1 min-w-0 bg-[#FFFDF8] border border-[#4A2E1B]/20 rounded-xl p-2">
                <p className="text-[10px] font-bold text-[#7A543E]">{majorDef.lecturerName} ({majorDef.lecturerRole})</p>
                <p className="text-[11.5px] text-[#4A2E1B] leading-snug mt-0.5">&ldquo;{res.reaction}&rdquo;</p>
              </div>
            </div>

            {isUas && !res.gradPred && (
              <div className="p-2 rounded-xl bg-gradient-to-r from-[#FFF4D2] to-[#FCE3A6] border-2 border-[#D9822B] text-center space-y-0.5">
                <p className="font-display font-bold text-xs text-[#4A2E1B]">
                  UAS Semester {acad.currentSemester} Tuntas! IPS: {res.semIps.toFixed(2)}
                </p>
                <p className="text-[10.5px] font-semibold text-[#6D3E16]">
                  {acad.currentSemester === 3
                    ? 'Resmi naik ke Semester 4 (Fase 2)! Admin Kantor, Magang & Kos Ci Popon terbuka!'
                    : `Lanjut ke Semester ${acad.currentSemester + 1} · Q1 di pertemuan berikutnya!`}
                </p>
              </div>
            )}

            {res.gradPred && (
              <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#FCE6B9] to-[#F7D38C] border-2 border-[#D9822B] text-center space-y-0.5">
                <div className="inline-flex items-center gap-1.5 font-display font-bold text-xs text-[#4A2E1B]">
                  <Award className="w-4 h-4 text-[#B85D19]" />
                  <span>
                    Wisuda {majorDef.shortLabel} (8 Semester) · {res.gradPred.title}!
                  </span>
                </div>
                <p className="text-[10.5px] font-semibold text-[#6D3E16]">
                  {res.gradPred.parentGiftMoney > 0
                    ? `Hadiah Orang Tua +Rp250.000 & Gaji Karier +${res.gradPred.salaryBonusPct}% (Gajian tiap Jumat)!`
                    : res.gradPred.salaryBonusPct > 0
                      ? `Gaji Karier otomatis naik +${res.gradPred.salaryBonusPct}% (Gajian tiap Jumat)!`
                      : `Selamat resmi menyandang gelar ${majorDef.degreeTitle}!`}
                </p>
              </div>
            )}

            <p className="text-center text-[10.5px] font-semibold text-[#7A543E]">
              Kelas selesai &middot; Waktu otomatis berlanjut ke pukul <strong>13:00</strong>
            </p>
          </div>

          <div className="sak-mg-result-col space-y-2.5">
            <div className="p-2.5 rounded-xl bg-[#FFFDF8] border-2 border-[#4A2E1B]/15 space-y-1 text-xs">
              <div className="flex items-center justify-between text-[#5C3D2B]">
                <span>
                  Nilai Mini-Game (
                  {outcome === 'skipped'
                    ? 'Hadir Standar'
                    : outcome === 'timeout'
                      ? 'Waktu Habis'
                      : res.isPerfect
                        ? 'Sempurna'
                        : 'Standar'}
                  )
                </span>
                <span className="font-bold tabular-nums">
                  {res.baseGrade.toFixed(2)} (Grade {res.letterGrade})
                </span>
              </div>

              {lateMinutes > 0 && (
                <div className="flex items-center justify-between text-[#C24535]">
                  <span>Penalti Telat ({lateMinutes} menit &gt; 08:15)</span>
                  <span className="font-bold tabular-nums">-{latePenalty.toFixed(2)}</span>
                </div>
              )}

              {rendiAkrab && (
                <div className="flex items-center justify-between text-[#3E7A50]">
                  <span>Bonus Akrab Rendi (Teman Sebangku)</span>
                  <span className="font-bold tabular-nums">+{rendiBonus.toFixed(2)}</span>
                </div>
              )}

              <div className="pt-1 border-t border-dashed border-[#4A2E1B]/20 flex items-center justify-between font-display font-bold text-sm text-[#4A2E1B]">
                <span className="flex items-center gap-1.5">
                  Nilai Akhir {isUas ? 'UAS' : 'Pertemuan'}
                  {isUas && (
                    <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[#FCE2DD] text-[#A83223] border border-[#D95C4C]/40">
                      Bobot 2×
                    </span>
                  )}
                </span>
                <span className="text-[#C96B36] tabular-nums">{res.finalGrade.toFixed(2)} / 4.00</span>
              </div>

              <div className="mt-1 p-1.5 rounded-lg bg-[#F7ECDA] flex items-center justify-between text-xs font-bold">
                <span className="text-[#6D4832]">Perubahan IPK Kumulatif</span>
                <span className="tabular-nums text-[#3D7A54]">
                  IPK: {prevIpk.toFixed(2)} &rarr; {res.nextIpk.toFixed(2)}
                </span>
              </div>

              {(res.isPerfect || bambangAkrab) && (
                <p className="text-[10.5px] font-semibold text-[#3E7A50] pt-0.5">
                  Bonus Mood: +{2 + (res.isPerfect ? 10 : 0) + (bambangAkrab ? 8 : 0)} Mood
                  {res.isPerfect ? ' (Sempurna +10)' : ''}
                  {bambangAkrab ? ' (Akrab Pak Bambang +8)' : ''}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onFinish({
                  grade: res.letterGrade,
                  scoreLabel: `Nilai ${res.finalGrade.toFixed(2)} (IPK ${res.nextIpk.toFixed(2)})`,
                  classBaseGrade: res.baseGrade,
                  classFinalGrade: res.finalGrade,
                  classLateMinutes: lateMinutes,
                  classLatePenalty: latePenalty,
                  classRendiBonus: rendiBonus,
                  classPerfectWin: res.isPerfect,
                  classSkipped: outcome === 'skipped',
                })
              }
              className="sak-mg-cta-btn w-full py-3 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#DF6E15] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-sm shadow-md border-2 border-[#4A2E1B] flex items-center justify-center gap-1.5 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              {res.gradPred ? 'Wisuda & Ambil Ijazah (13:00)' : 'Catat Nilai & Keluar Kelas (13:00)'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // ACTIVE MINI-GAME RENDER
  // ============================================================================
  const timePct = Math.max(0, Math.min(100, (timeLeft / totalTimer) * 100));
  const projectedGradeText =
    mistakes === 0
      ? 'Akurasi: 100% (Grade A / 4.00)'
      : mistakes === 1
        ? 'Kesalahan: 1x (Grade A / 3.70)'
        : mistakes === 2
          ? 'Kesalahan: 2x (Grade B / 3.40)'
          : `Kesalahan: ${mistakes}x (Grade B / ${mistakes === 3 ? '3.15' : '2.95'})`;

  const headerIcon =
    mode === 'debug' ? (
      <KuliahAssetIcon
        src="/assets/mini-game/kuliah/senin/kuliah_it_badge.png"
        alt="Kuliah IT"
        className="w-6 h-6 object-contain"
        fallback={<Bug className="w-4 h-4 text-[#FFD07A]" />}
      />
    ) : mode === 'flowchart' ? (
      <GitBranch className="w-4 h-4 text-[#FFD07A]" />
    ) : mode === 'cable' ? (
      <Network className="w-4 h-4 text-[#FFD07A]" />
    ) : (
      <BookOpen className="w-4 h-4 text-[#FFD07A]" />
    );

  const currentDebugRound = debugRounds[debugRoundIdx];

  const progressText =
    mode === 'debug'
      ? `File ${debugRoundIdx + 1}/${debugRounds.length} · ${isManajemen ? 'Kesalahan' : 'Bug'}: ${fixedBugLines.length}/${currentDebugRound.bugList.length}`
      : mode === 'flowchart'
        ? `Ronde ${flowRoundIdx + 1}/${flowchartRounds.length} · ${flowchartRounds[flowRoundIdx].title}`
        : mode === 'cable'
          ? `Labirin ${cableRoundIdx + 1}/${cableRounds.length} (4×4)`
          : `Ronde ${noteRoundIdx + 1}/${noteRounds.length} · Tercatat: ${noteSelectedIds.length}/3`;

  const speechHeadline =
    lateMinutes > 0 &&
    mistakes === 0 &&
    debugRoundIdx === 0 &&
    fixedBugLines.length === 0 &&
    flowRoundIdx === 0 &&
    flowFilled.length === 0 &&
    noteRoundIdx === 0 &&
    noteSelectedIds.length === 0 &&
    cableRoundIdx === 0
      ? `Wah telat ${lateMinutes} menit! Yuk cepat fokus!`
      : mode === 'notes'
        ? `${isUas ? 'UAS · ' : ''}Topik: ${noteRounds[noteRoundIdx].topicTitle}!`
        : isFinalUas
          ? 'UAS Akhir Semester 8! Tentukan Predikat Wisudamu!'
          : isUas
            ? `UAS Semester ${acad.currentSemester} (Bobot 2×)! Fokus Penuh!`
            : meta.promptHeadline;

  return (
    <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#FBF4E7] text-[#4A2E1B] select-none">
      {/* 1. HEADER */}
      <div
        className={`text-[#FFF7E8] border-b-2 shrink-0 ${
          isUas ? 'bg-[#5A241A] border-[#3B140D]' : 'bg-[#4A2E1B] border-[#351E10]'
        }`}
      >
        <div className="sak-mg-header flex items-center justify-between gap-1.5 px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="sak-mg-header-icon w-8 h-8 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/45 flex items-center justify-center shrink-0">
              {headerIcon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2 className="font-display font-bold text-[12.5px] sm:text-sm leading-tight truncate">
                  {isUas ? `UAS · ${meta.title.replace(/^Kuliah (IT|Manajemen): /, '')}` : meta.title}
                </h2>
                {isUas && (
                  <span className="px-1.5 py-0.5 rounded bg-[#F5A623] text-[#3B180B] text-[9px] font-extrabold shrink-0">
                    {isFinalUas ? 'UAS AKHIR' : '2× BOBOT'}
                  </span>
                )}
              </div>
              <p className="text-[10px] text-[#EBD6BC] leading-tight truncate">
                {acad.shortLabel} &middot; Lv.{semesterNum} &middot; {isReview ? 'Review' : meta.dayLabel} &middot; {meta.subject}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums shadow-sm transition-colors ${
                allSolved
                  ? 'bg-[#4E7A5B] text-white'
                  : penaltyFlash || timeLeft <= 7
                    ? 'bg-[#D95C4C] text-white animate-pulse'
                    : 'bg-[#F5A623] text-[#3B2110]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{timeLeft}d</span>
              {penaltyFlash && (
                <span className="text-[9.5px] font-extrabold text-[#FFE5E0]">
                  -{debugWrongPenaltySec}d
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-[#FFF7E8] transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
        <div className="h-1 w-full bg-black/30 overflow-hidden">
          <div
            className={`h-full transition-all duration-700 linear ${
              allSolved
                ? 'bg-[#69B578]'
                : timeLeft <= 7
                  ? 'bg-[#E55B4B]'
                  : timeLeft <= 13
                    ? 'bg-[#F5A623]'
                    : 'bg-[#69B578]'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      {/* Main body: vertical flex stack in portrait, 2-column grid (banner+footer left, stage right) in landscape */}
      <div className="sak-mg-kuliah-body flex-1 flex flex-col min-h-0 overflow-y-auto cozy-scroll">
        {/* 2. PANEL ATAS (KIRI ATAS SAAT LANDSCAPE): KELAS + PAK BAMBANG + BALON DIALOG */}
        <div className="sak-mg-kuliah-banner relative px-3 pt-2 pb-1.5 bg-gradient-to-b from-[#F5E6CD] via-[#EFE0C5] to-[#E6CFA9] border-b-2 border-[#B9824D]/45 overflow-hidden shrink-0">
          <svg
            viewBox="0 0 400 120"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
            preserveAspectRatio="none"
          >
            <rect x="8" y="10" width="165" height="72" rx="4" fill="#FFFDF8" stroke="#A6825B" strokeWidth="3" />
            <line x1="16" y1="82" x2="165" y2="82" stroke="#8C6239" strokeWidth="4" />
            <rect x="305" y="12" width="84" height="68" rx="3" fill="#FFF4C9" stroke="#9A6B41" strokeWidth="3" />
            <line x1="347" y1="12" x2="347" y2="80" stroke="#9A6B41" strokeWidth="2.5" />
            <line x1="305" y1="46" x2="389" y2="46" stroke="#9A6B41" strokeWidth="2.5" />
            <rect x="0" y="92" width="400" height="28" fill="#D5B285" opacity="0.5" />
          </svg>

          <div className="relative flex items-end gap-2">
            <div className="sak-mg-avatar-wrap">
              <PakBambangPortrait mood={bambangMood} />
            </div>

            <div className="sak-mg-order-bubble relative flex-1 min-w-0 mb-1 bg-[#FFFDF8] border-2 border-[#4A2E1B] rounded-2xl px-2.5 py-1.5 shadow-sm">
              <div
                className="absolute -left-[8px] bottom-4 w-3.5 h-3.5 bg-[#FFFDF8] border-l-2 border-b-2 border-[#4A2E1B] rotate-45"
                aria-hidden="true"
              />

              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-[#7A543E]">
                <span className="truncate flex items-center gap-1">
                  {majorDef.shortLabel} &middot; {acad.fullLabel}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isFirstClass && (
                    <span className="px-1.5 py-0.5 rounded bg-[#E6F4EA] border border-[#7AC190] text-[#2A6840] text-[9px] font-extrabold whitespace-nowrap">
                      Adaptasi Perdana +6d
                    </span>
                  )}
                  {bambangAkrab && (
                    <span className="text-[#3E7A50] whitespace-nowrap">+5d Perk</span>
                  )}
                </div>
              </div>

              <p className="font-display font-bold text-[12px] text-[#4A2E1B] leading-snug mt-0.5">
                {speechHeadline}
              </p>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold text-[#6D4832] tabular-nums">
                <span>{progressText}</span>
                <span aria-hidden="true">|</span>
                <span>IPK: {prevIpk.toFixed(2)}</span>
              </div>

              {lateMinutes > 0 && (
                <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FCE2DD] border border-[#D95C4C] text-[#A83223] text-[10px] font-bold tabular-nums">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>
                    Telat {lateMinutes} menit (-{latePenalty.toFixed(2)} nilai)
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. AREA MINI-GAME INTERAKTIF (KANAN PENUH SAAT LANDSCAPE) */}
        <div className={`sak-mg-kuliah-right relative flex-1 p-2.5 sm:p-3 bg-[#FBF4E7] ${shaking ? 'animate-barista-shake' : ''}`}>
          {floatingNotice && (
            <div
              key={floatingNotice.key}
              className="animate-barista-tip pointer-events-none absolute left-1/2 top-2 z-30 whitespace-nowrap px-3 py-1 rounded-full bg-gradient-to-r from-[#3D8B55] to-[#2E6E42] text-white font-display font-bold text-xs shadow-lg border-2 border-[#FFF8EC]"
            >
              &#9733; {floatingNotice.text}
            </div>
          )}

          {sparkleKey > 0 && (
            <div key={`ksp_${sparkleKey}`} className="pointer-events-none absolute inset-0 z-20">
              {[
                { left: '15%', top: '12%', size: 14, delay: '0ms' },
                { left: '82%', top: '14%', size: 16, delay: '45ms' },
                { left: '50%', top: '5%', size: 15, delay: '70ms' },
              ].map((s, idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 24 24"
                  style={{
                    left: s.left,
                    top: s.top,
                    width: s.size,
                    height: s.size,
                    animationDelay: s.delay,
                  }}
                  className="animate-barista-sparkle absolute"
                >
                  <path
                    d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"
                    fill="#FFD166"
                    stroke="#C96B36"
                    strokeWidth="1.4"
                  />
                </svg>
              ))}
            </div>
          )}

          {/* ---------- A. SENIN: CARI BUG (3 FILE, KODE BUG NYATA + RADAR SERANGGA) ---------- */}
          {mode === 'debug' && (
            <div className="space-y-1.5">
              <div className="rounded-2xl bg-[#3D2B22] p-2 border-2 border-[#4A2E1B] shadow-md">
                <div className="flex items-center justify-between px-2 pb-1 text-[10px] text-[#E6CFA9]">
                  <div className="flex items-center gap-1.5">
                    <KuliahAssetIcon
                      src="/assets/mini-game/kuliah/senin/magnifying_glass.png"
                      alt="Inspeksi kode"
                      className="w-4 h-4 object-contain shrink-0"
                      fallback={<Terminal className="w-3.5 h-3.5 text-[#F5A623]" />}
                    />
                    <span className="font-mono font-bold">{currentDebugRound.snippet.filename}</span>
                  </div>
                  <span className="text-[#F5C582] font-bold">
                    {allowBugRadar
                      ? `Cari typo/bug · Salah -${debugWrongPenaltySec}d`
                      : `Tanpa radar! Baca teliti · Salah -${debugWrongPenaltySec}d`}
                  </span>
                </div>

                <div className="sak-mg-debug-list rounded-xl bg-[#251D1A] border border-[#5A4236] p-2 space-y-1.5 flex flex-col">
                  {currentDebugRound.snippet.lines.map((lineDef, idx) => {
                    const hasBug = currentDebugRound.bugIndices.has(idx);
                    const isFixed = fixedBugLines.includes(idx);
                    const isWrong = wrongLineIdx === idx;
                    const isPeeking = hasBug && !isFixed && peekBugLine === idx;
                    const displayedCode = hasBug && !isFixed ? lineDef.buggy : lineDef.clean;
                    return (
                      <button
                        key={`${debugRoundIdx}_${idx}`}
                        type="button"
                        disabled={allSolved || isFixed || debugTransitioning}
                        onClick={() => handleTapDebugLine(idx)}
                        className={`sak-mg-debug-line w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                          isFixed
                            ? 'bg-[#214530] border-[#4E9A67] text-[#CFF5DC]'
                            : isWrong
                              ? 'bg-[#5B2520] border-[#E05A47] text-[#FFD8D2]'
                              : 'bg-[#2E2420] hover:bg-[#3A2D28] border-[#4A3830] text-[#EBD6BC]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 font-mono text-[11px] sm:text-xs">
                          <span className="w-4 text-right text-[#9A806A] shrink-0 tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="truncate">{displayedCode}</span>
                        </div>
                        <div className="shrink-0 flex items-center">
                          {isFixed ? (
                            <span className="w-6 h-6 rounded-full bg-[#3D8B55] text-white flex items-center justify-center shadow-xs overflow-hidden">
                              <KuliahAssetIcon
                                src="/assets/mini-game/kuliah/senin/bug_fixed.png"
                                alt="Bug diperbaiki"
                                className="w-5 h-5 object-contain"
                                fallback={<Check className="w-3.5 h-3.5 stroke-[3]" />}
                              />
                            </span>
                          ) : isPeeking ? (
                            <span className="w-6 h-6 rounded-full bg-[#D95C4C]/30 border border-[#E66A5A] text-[#FF7A68] flex items-center justify-center animate-bounce overflow-hidden">
                              <KuliahAssetIcon
                                src="/assets/mini-game/kuliah/senin/bug_red.png"
                                alt="Bug terdeteksi"
                                className="w-5 h-5 object-contain"
                                fallback={<Bug className="w-3.5 h-3.5" />}
                              />
                            </span>
                          ) : (
                            <span className="w-6 h-6" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="sak-mg-flow-pill mx-auto w-2/3 h-1.5 rounded-b-xl bg-[#6B5041] border-x border-b border-[#4A2E1B]" />
            </div>
          )}

          {/* ---------- B. SELASA: SUSUN FLOWCHART (4 RONDE, 6 KARTU + SHUFFLE + -2D) ---------- */}
          {mode === 'flowchart' && (
            <div className="space-y-1.5">
              <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#B98B5A] p-2 shadow-sm space-y-1">
                <p className="text-center text-[10px] font-bold text-[#6D4832]">
                  Pilih 3 langkah berurutan &amp; abaikan 3 kartu jebakan! (Salah -2d)
                </p>

                <div className="sak-mg-flow-chain flex flex-col items-center gap-0.5">
                  <div className="sak-mg-flow-pill px-3.5 py-0.5 rounded-lg bg-[#DDF0DF] border border-[#4E7A5B] text-[#2F5B3C] text-[10.5px] font-bold">
                    [ Mulai ]
                  </div>

                  {[0, 1, 2].map((slotIdx) => {
                    const filled = flowFilled[slotIdx];
                    const isActive = !allSolved && slotIdx === flowFilled.length;
                    return (
                      <div key={slotIdx} className="sak-mg-flow-slot-wrap w-full flex flex-col items-center">
                        <span className="sak-mg-flow-arrow text-[10px] leading-none text-[#8B5E34] font-bold">
                          &darr;
                        </span>
                        <div
                          className={`sak-mg-flow-slot relative w-full max-w-[290px] px-2.5 py-1 rounded-xl border-2 text-center text-[11px] font-bold transition-all ${
                            filled
                              ? 'bg-[#FBEAD2] border-[#D98B3A] text-[#4A2E1B]'
                              : isActive
                                ? 'bg-[#FFF7DC] border-dashed border-[#F5A623] text-[#8B5E1A] ring-2 ring-[#F5A623]/35'
                                : 'bg-[#F6EFE4] border-[#4A2E1B]/15 text-[#9B806B]'
                          }`}
                        >
                          {filled ? (
                            <span>
                              {slotIdx + 1}. {filled.label}
                            </span>
                          ) : isActive ? (
                            <span>{slotIdx + 1}. ? (Tap kartu)</span>
                          ) : (
                            <span>{slotIdx + 1}. Menunggu...</span>
                          )}
                          {filled && (
                            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#3D8B55] text-white flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <span className="sak-mg-flow-pill text-[10px] leading-none text-[#8B5E34] font-bold">&darr;</span>
                  <div className="sak-mg-flow-pill px-3.5 py-0.5 rounded-lg bg-[#DDF0DF] border border-[#4E7A5B] text-[#2F5B3C] text-[10.5px] font-bold">
                    [ Selesai ]
                  </div>
                </div>
              </div>

              {/* 3x2 Wooden Tray with 3 Steps + 3 Distractors (re-shuffles on every right pick!) */}
              <div className="sak-mg-tray-box p-2 rounded-2xl bg-gradient-to-b from-[#8A5A35] to-[#633C1F] border-2 border-[#4A2E1B] shadow-inner">
                <div className="sak-mg-tray-grid grid grid-cols-3 gap-1.5">
                  {flowTray.map((step) => {
                    const alreadyUsed = flowFilled.some((s) => s.id === step.id);
                    const isWrong = flowWrongId === step.id;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        disabled={alreadyUsed || allSolved || flowTransitioning}
                        onClick={() => handleTapFlowCard(step)}
                        className={`sak-mg-flow-card relative min-h-[60px] p-1.5 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 text-center transition-all active:scale-95 ${
                          alreadyUsed
                            ? 'bg-[#E5F2E7] border-[#4E7A5B]/50 opacity-45 cursor-not-allowed'
                            : isWrong
                              ? 'bg-[#FCE2DD] border-[#D95C4C]'
                              : 'bg-[#FFF9EE] hover:bg-[#FFF2D4] hover:border-[#F5A623] border-[#D9BC96] border-b-[3px] border-b-[#B98D5A] shadow-sm'
                        }`}
                      >
                        <FlowchartIcon icon={step.icon} />
                        <span className="text-[9.5px] font-bold text-[#4A2E1B] leading-tight">
                          {step.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ---------- C. RABU: SAMBUNG KABEL JARINGAN 4×4 (3 LABIRIN + KORSLET) ---------- */}
          {mode === 'cable' && (
            <div className="space-y-1.5">
              <p className="text-center text-[10px] font-bold text-[#6D4832]">
                Putar kabel 90&deg; dari Router &rarr; Laptop · Jangan tap kotak Korslet (-2d)!
              </p>

              <div className="flex items-stretch justify-center gap-1">
                <div className="flex flex-col justify-start pt-2 shrink-0 items-center w-10">
                  <div
                    className={`w-9 h-9 rounded-xl border-2 flex flex-col items-center justify-center shadow-sm ${
                      cableEval.poweredIndices.has(0)
                        ? 'bg-[#FFF3CC] border-[#F5A623] text-[#B86310]'
                        : 'bg-[#F5E8D2] border-[#6D4832] text-[#6D4832]'
                    }`}
                  >
                    <Wifi className="w-4 h-4" />
                  </div>
                  <span className="text-[7.5px] font-extrabold tracking-wide text-[#4A2E1B] mt-0.5">
                    ROUTER
                  </span>
                </div>

                {/* 4x4 Wooden Cable Board */}
                <div className="p-1.5 rounded-2xl bg-gradient-to-b from-[#9A683F] to-[#6E4424] border-2 border-[#4A2E1B] shadow-md">
                  <div className="sak-mg-cable-grid grid grid-cols-4 gap-1 w-[224px] sm:w-[244px]">
                    {cableGrid.map((tile, idx) => {
                      const isPowered = cableEval.poweredIndices.has(idx);
                      const isHazard = tile.type === 'hazard';
                      const isHit = cableHazardHitIdx === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={allSolved || cableTransitioning}
                          onClick={() => handleRotateCableTile(idx)}
                          className={`relative aspect-square rounded-lg border-2 p-0.5 transition-all active:scale-95 ${
                            isHazard
                              ? isHit
                                ? 'bg-[#F9B4AB] border-[#C24535] ring-2 ring-[#E05A47]'
                                : 'bg-[#F9E2DE] hover:bg-[#F5D2CC] border-[#C95C4B]/70'
                              : cableEval.connected && isPowered
                                ? 'bg-[#E4F7EA] border-[#39A96B] ring-2 ring-[#39A96B]/40 shadow-sm'
                                : isPowered
                                  ? 'bg-[#FFF5D6] border-[#F5A623] shadow-sm'
                                  : 'bg-[#F3E6D0] hover:bg-[#FAF0DF] border-[#7A543E]/40'
                          }`}
                          aria-label={isHazard ? 'Kabel korslet' : `Putar kabel kotak ${idx + 1}`}
                        >
                          <CableTileSvg
                            type={tile.type}
                            rotation={tile.rotation}
                            powered={isPowered}
                            connected={cableEval.connected && isPowered}
                          />
                          {!isHazard && (
                            <RotateCw className="pointer-events-none absolute bottom-0.5 right-0.5 w-2.5 h-2.5 text-[#6D4832]/55" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col justify-end pb-2 shrink-0 items-center w-10">
                  <div
                    className={`w-9 h-9 rounded-xl border-2 flex flex-col items-center justify-center shadow-sm transition-colors ${
                      cableEval.connected
                        ? 'bg-[#DDF5E5] border-[#39A96B] text-[#287D4B]'
                        : 'bg-[#EDE3D5] border-[#6D4832] text-[#6D4832]'
                    }`}
                  >
                    <Laptop className="w-4 h-4" />
                  </div>
                  <span className="text-[7.5px] font-extrabold tracking-wide text-[#4A2E1B] mt-0.5">
                    LAPTOP
                  </span>
                </div>
              </div>

              <div className="flex justify-center">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-0.5 rounded-lg border text-[10.5px] font-bold ${
                    cableEval.connected
                      ? 'bg-[#285A3B] border-[#63C789] text-[#E6FFF0]'
                      : 'bg-[#4A2E1B] border-[#8B6244] text-[#F5E4CA]'
                  }`}
                >
                  <span>
                    Lampu Indikator: {cableEval.connected ? 'Terhubung!' : 'Belum Tersambung'}
                  </span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      cableEval.connected ? 'bg-[#57E389]' : 'bg-[#F5A623]'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ---------- D. KAMIS: CATAT POIN KULIAH (3 RONDE, GRID 3×3 + SHUFFLE + -2D) ---------- */}
          {mode === 'notes' && (
            <div className="rounded-2xl bg-[#7A4C2A] p-2 border-2 border-[#4A2E1B] shadow-md">
              <div className="rounded-xl bg-[#274C37] border-2 border-[#1B3727] p-2 space-y-1.5">
                <div className="text-center">
                  <p className="font-display font-bold text-xs tracking-wide text-[#FFF7E8]">
                    {noteRounds[noteRoundIdx].boardHeader}
                  </p>
                  <p className="text-[9.5px] font-semibold text-[#D6EBDC]">
                    Tap 3 istilah khusus <strong>{noteRounds[noteRoundIdx].topicTitle}</strong> · Posisi acak tiap benar! (Salah -2d)
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {noteCards.map((card) => {
                    const isPicked = noteSelectedIds.includes(card.id);
                    const isWrong = noteWrongId === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isPicked || allSolved || noteTransitioning}
                        onClick={() => handleTapNoteCard(card)}
                        className={`sak-mg-note-card relative min-h-[58px] p-1 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 text-center transition-all active:scale-95 ${
                          isPicked
                            ? 'bg-[#DCF5E2] border-[#44A865] text-[#1D5430] ring-2 ring-[#69D88D]/40'
                            : isWrong
                              ? 'bg-[#FCE2DD] border-[#E05A47] text-[#9A2D20]'
                              : 'bg-[#FFF9EE] hover:bg-[#FFF2D4] hover:border-[#F5A623] border-[#D8BE9A] text-[#4A2E1B] shadow-sm'
                        }`}
                      >
                        {isPicked && (
                          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#3D8B55] text-white flex items-center justify-center shadow-xs">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                        <span className="text-base leading-none" aria-hidden="true">
                          {card.emoji}
                        </span>
                        <span className="text-[9.5px] font-bold leading-tight">
                          {card.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. FOOTER AKURASI + CTA + LEWATI CEPAT (KIRI BAWAH SAAT LANDSCAPE, BAWAH SAAT PORTRAIT) */}
        <div className="sak-mg-kuliah-footer shrink-0 px-3 pb-2.5 pt-2 bg-gradient-to-b from-[#C7915B] to-[#A66F3D] border-t-2 border-[#4A2E1B] space-y-1.5 flex flex-col">
          <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-bold text-[#FFF8EC]">
            <Star className="w-3.5 h-3.5 text-[#FFE082] fill-[#FFE082] shrink-0" />
            <span className="tabular-nums truncate">{projectedGradeText}</span>
            {rendiAkrab && (
              <span className="text-[#DCF5E2] text-[10px] shrink-0">(+0.25 Rendi)</span>
            )}
          </div>

          <button
            type="button"
            disabled={!allSolved}
            onClick={() => {
              soundFX.fanfare();
              setOutcome('win');
            }}
            className={`sak-mg-cta-btn relative w-full py-2.5 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-1.5 overflow-hidden border-2 transition-all active:scale-[0.98] ${
              allSolved
                ? 'bg-gradient-to-r from-[#F6A928] via-[#EE881E] to-[#DF6E15] border-[#4A2E1B] text-white shadow-lg shadow-[#4A2E1B]/25'
                : 'bg-[#E9DCC8]/80 border-[#4A2E1B]/25 text-[#7A5E49] cursor-not-allowed'
            }`}
          >
            {allSolved && (
              <span
                className="animate-barista-shimmer pointer-events-none absolute inset-y-0 w-1/3 bg-white/30 blur-[2px]"
                aria-hidden="true"
              />
            )}
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {allSolved
                ? isUas
                  ? `Selesaikan UAS Semester ${acad.currentSemester}!`
                  : meta.ctaLabel
                : `${isUas ? 'Kumpulkan UAS' : meta.ctaLabel} (Selesaikan)`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              setOutcome('skipped');
            }}
            className="sak-mg-skip-btn w-full py-1 text-[11px] font-semibold text-[#FFF4E2] hover:text-white flex items-center justify-center gap-1 transition-colors"
          >
            <FastForward className="w-3.5 h-3.5" />
            Lewati Cepat (Hadir Standar · 2.50)
          </button>
        </div>
      </div>
    </div>
  );
}
