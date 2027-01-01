export type OfficeMiniGameEngineId =
  | 'triage'
  | 'kanban'
  | 'spot_error'
  | 'sequence'
  | 'boss_chat';

export const OFFICE_MINIGAME_ENGINES: OfficeMiniGameEngineId[] = [
  'triage',
  'kanban',
  'spot_error',
  'sequence',
  'boss_chat',
];

export interface OfficeMiniGameMeta {
  id: OfficeMiniGameEngineId;
  label: string;
  shortTitle: string;
  emoji: string;
  tutorialId:
    | 'office_triage'
    | 'office_kanban'
    | 'office_spot_error'
    | 'office_sequence'
    | 'office_boss_chat';
  accentBg: string;
  durationSeconds: number;
  instruction: string;
}

export const OFFICE_MINIGAME_META: Record<OfficeMiniGameEngineId, OfficeMiniGameMeta> = {
  triage: {
    id: 'triage',
    label: 'Triage Kasus',
    shortTitle: 'Setujui / Tolak',
    emoji: '⚖️',
    tutorialId: 'office_triage',
    accentBg: 'bg-[#365775]',
    durationSeconds: 45,
    instruction: 'Baca kartu pengajuan lalu tekan Setujui atau Tolak dengan cepat & tepat.',
  },
  kanban: {
    id: 'kanban',
    label: 'Sortir Kanban',
    shortTitle: 'Kategori Tiket',
    emoji: '🗂️',
    tutorialId: 'office_kanban',
    accentBg: 'bg-[#4E7A5B]',
    durationSeconds: 45,
    instruction: 'Pindahkan tiap tiket tugas ke kolom kategori yang paling sesuai.',
  },
  spot_error: {
    id: 'spot_error',
    label: 'Cari Anomali',
    shortTitle: 'Deteksi Error',
    emoji: '🔍',
    tutorialId: 'office_spot_error',
    accentBg: 'bg-[#9A4B16]',
    durationSeconds: 45,
    instruction: 'Temukan dan ketuk 1 baris yang berisi typo, data janggal, atau kesalahan.',
  },
  sequence: {
    id: 'sequence',
    label: 'Urutan SOP',
    shortTitle: 'Susun Langkah',
    emoji: '🧩',
    tutorialId: 'office_sequence',
    accentBg: 'bg-[#5E548E]',
    durationSeconds: 45,
    instruction: 'Ketuk langkah kerja secara berurutan dari tahap pertama sampai terakhir.',
  },
  boss_chat: {
    id: 'boss_chat',
    label: 'Chat Atasan & Klien',
    shortTitle: 'Balas Cepat',
    emoji: '💬',
    tutorialId: 'office_boss_chat',
    accentBg: 'bg-[#2C6E7F]',
    durationSeconds: 45,
    instruction: 'Pilih 1 dari 3 balasan paling profesional sebelum waktu habis.',
  },
};

export interface TriageItem {
  id: string;
  sender: string;
  title: string;
  detail: string;
  shouldApprove: boolean;
  reason: string;
}

export interface KanbanItem {
  id: string;
  ticket: string;
  tag: string;
  columns: string[];
  correctColumn: string;
}

export interface SpotErrorItem {
  id: string;
  title: string;
  lines: string[];
  errorIndex: number;
  hint: string;
}

export interface SequenceItem {
  id: string;
  title: string;
  steps: string[];
}

export interface BossChatOption {
  label: string;
  score: number;
  reply: string;
}

export interface BossChatItem {
  id: string;
  senderName: string;
  senderRole: string;
  message: string;
  options: [BossChatOption, BossChatOption, BossChatOption];
}

// Seed content pools for Stage A (3 items per engine; Stage B will expand per major)
export const SEED_TRIAGE_ITEMS: TriageItem[] = [
  {
    id: 'triage_1',
    sender: 'Divisi Pengadaan',
    title: 'Reimburse Kertas A4 (Rp120.000)',
    detail: 'Nota lengkap bertanda tangan & cap toko, sesuai pagu bulanan kantor.',
    shouldApprove: true,
    reason: 'Bukti sah dan masih di bawah anggaran bulanan.',
  },
  {
    id: 'triage_2',
    sender: 'Akun Eksternal',
    title: 'Akses Admin Database Produksi',
    detail: 'Permintaan tanpa tiket persetujuan manajer & memakai email pribadi.',
    shouldApprove: false,
    reason: 'Risiko keamanan tinggi: tidak ada otorisasi resmi.',
  },
  {
    id: 'triage_3',
    sender: 'Tim Desain',
    title: 'Cetak Mockup Brosur 5 Lembar',
    detail: 'Keperluan review klien pukul 14:00, biaya Rp45.000 dari kas tim.',
    shouldApprove: true,
    reason: 'Nominal kecil, urgensi jelas, dan untuk kebutuhan klien.',
  },
  {
    id: 'triage_4',
    sender: 'Vendor Baru',
    title: 'Transfer DP 100% Tanpa Kontrak',
    detail: 'Meminta pembayaran penuh hari ini tanpa PO maupun dokumen perjanjian.',
    shouldApprove: false,
    reason: 'Melanggar SOP keuangan — wajib kontrak/PO sebelum DP.',
  },
  {
    id: 'triage_5',
    sender: 'HRD Internal',
    title: 'Booking Ruang Rapat Lt. 2 (10:00)',
    detail: 'Slot kosong di kalender kantor untuk sesi onboarding karyawan baru.',
    shouldApprove: true,
    reason: 'Jadwal tidak bentrok dan kebutuhan resmi internal.',
  },
];

export const SEED_KANBAN_ITEMS: KanbanItem[] = [
  {
    id: 'kanban_1',
    ticket: 'Perbaiki tombol login error 500 di halaman utama',
    tag: 'Urgent',
    columns: ['Bug / IT', 'Desain', 'Keuangan', 'HRD'],
    correctColumn: 'Bug / IT',
  },
  {
    id: 'kanban_2',
    ticket: 'Siapkan invoice termin 2 untuk PT Nusantara',
    tag: 'Jatuh Tempo',
    columns: ['Bug / IT', 'Desain', 'Keuangan', 'HRD'],
    correctColumn: 'Keuangan',
  },
  {
    id: 'kanban_3',
    ticket: 'Revisi palet warna banner kampanye Instagram',
    tag: 'Brand',
    columns: ['Bug / IT', 'Desain', 'Keuangan', 'HRD'],
    correctColumn: 'Desain',
  },
  {
    id: 'kanban_4',
    ticket: 'Jadwalkan wawancara kandidat magang gelombang 2',
    tag: 'Rekrutmen',
    columns: ['Bug / IT', 'Desain', 'Keuangan', 'HRD'],
    correctColumn: 'HRD',
  },
  {
    id: 'kanban_5',
    ticket: 'Export ulang aset logo SVG transparan untuk percetakan',
    tag: 'Produksi',
    columns: ['Bug / IT', 'Desain', 'Keuangan', 'HRD'],
    correctColumn: 'Desain',
  },
];

export const SEED_SPOT_ERROR_ITEMS: SpotErrorItem[] = [
  {
    id: 'spot_1',
    title: 'Ringkasan Anggaran Proyek Q2',
    lines: [
      'Sewa Booth Pameran: Rp2.000.000',
      'Cetak Materi Brosur: Rp500.000',
      'Konsumsi Kru 2 Hari: Rp750.000',
      'Total Anggaran: Rp4.250.000',
    ],
    errorIndex: 3,
    hint: '2jt + 500rb + 750rb = Rp3.250.000, bukan Rp4.250.000.',
  },
  {
    id: 'spot_2',
    title: 'Draf Email Undangan Klien',
    lines: [
      'Yth. Bapak/Ibu Tim PT Sejahtera,',
      'Kami mengundang Anda hadir rapat pada Senin, 10:00 WIB.',
      'Lokasi: Ruang Meeting Lt. 2 Gedung Nawa Corp.',
      'Terima kasih atas perhatiannya, Salam hanggat.',
    ],
    errorIndex: 3,
    hint: 'Typo pada kata "hanggat" (seharusnya "hangat").',
  },
  {
    id: 'spot_3',
    title: 'Checklist Rilis File Desain',
    lines: [
      'Format cetak: PDF CMYK 300 dpi',
      'Margin aman (bleed): 3 mm',
      'Ukuran teks catatan kaki: 2 pt abu muda',
      'Nama file: Poster_Promo_Final_v2.pdf',
    ],
    errorIndex: 2,
    hint: 'Teks 2 pt tidak terbaca saat dicetak!',
  },
];

export const SEED_SEQUENCE_ITEMS: SequenceItem[] = [
  {
    id: 'seq_1',
    title: 'Alur Menangani Revisi Klien',
    steps: [
      'Baca & rangkum poin revisi',
      'Konfirmasi estimasi waktu',
      'Kerjakan perubahan sesuai brief',
      'Kirim hasil final untuk disetujui',
    ],
  },
  {
    id: 'seq_2',
    title: 'Alur Rapat Mingguan Nawa Corp',
    steps: [
      'Siapkan agenda & data laporan',
      'Presentasikan progres tim',
      'Catat keputusan & PIC tugas',
      'Bagikan notulen ke grup kerja',
    ],
  },
  {
    id: 'seq_3',
    title: 'Alur Publikasi Poster Kampanye',
    steps: [
      'Susun sketsa & tata letak',
      'Periksa typo & kontras warna',
      'Minta persetujuan Pak Hendra',
      'Jadwalkan unggah ke kanal resmi',
    ],
  },
];

export const SEED_BOSS_CHAT_ITEMS: BossChatItem[] = [
  {
    id: 'chat_1',
    senderName: 'Pak Hendra',
    senderRole: 'Manajer Nawa Corp',
    message: 'Draf laporan mingguan bisa siap jam 11? Klien majukan jadwal review nih.',
    options: [
      {
        label: 'Siap Pak, data inti sudah lengkap — saya kirim versi ringkas pukul 10:45.',
        score: 100,
        reply: 'Mantap! Cepat dan jelas. Kirim ke email kantor ya.',
      },
      {
        label: 'Nanti saya usahakan dulu Pak, semoga keburu.',
        score: 50,
        reply: 'Oke, tapi lain kali beri estimasi jam yang pasti ya.',
      },
      {
        label: 'Wah mendadak banget Pak, harusnya besok aja.',
        score: 10,
        reply: 'Kurang solutif. Kita tetap perlu beri update ke klien hari ini.',
      },
    ],
  },
  {
    id: 'chat_2',
    senderName: 'Klien · PT Karya',
    senderRole: 'Brand Manager',
    message: 'Halo, warna biru di slide 3 kelihatan agak terlalu gelap di layar HP saya.',
    options: [
      {
        label: 'Terima kasih infonya! Saya naikkan kecerahan satu tingkat & kirim ulang 15 menit lagi.',
        score: 100,
        reply: 'Sip, responsnya cepat sekali. Terima kasih!',
      },
      {
        label: 'Coba naikkan brightness HP Bapak/Ibu dulu ya.',
        score: 15,
        reply: 'Hmm, kami butuh tampilan tetap jelas di kecerahan normal.',
      },
      {
        label: 'Oke saya catat dulu untuk revisi minggu depan.',
        score: 55,
        reply: 'Kalau bisa dipercepat hari ini lebih baik ya.',
      },
    ],
  },
  {
    id: 'chat_3',
    senderName: 'Pak Hendra',
    senderRole: 'Manajer Nawa Corp',
    message: 'Tadi ada selisih kecil di tabel biaya tim. Kamu sudah cek sumber datanya?',
    options: [
      {
        label: 'Sudah Pak, ada duplikasi 1 baris transaksi. File revisi sudah saya rapikan.',
        score: 100,
        reply: 'Bagus, teliti sekali. Terima kasih sudah langsung dibereskan.',
      },
      {
        label: 'Sepertinya salah input dari tim lain, bukan dari saya Pak.',
        score: 20,
        reply: 'Kita fokus cari akar masalah dan solusinya dulu ya.',
      },
      {
        label: 'Belum sempat cek Pak, sebentar lagi saya buka.',
        score: 50,
        reply: 'Segera ya, kita butuh angka final sebelum jam istirahat.',
      },
    ],
  },
];

export function pickOfficeMiniGameEngine(
  seed: number,
  excludeEngine?: OfficeMiniGameEngineId | string | null
): OfficeMiniGameEngineId {
  const pool = excludeEngine
    ? OFFICE_MINIGAME_ENGINES.filter((e) => e !== excludeEngine)
    : [...OFFICE_MINIGAME_ENGINES];
  const idx = Math.abs(Math.floor(seed)) % pool.length;
  return pool[idx];
}

export function pickOfficeMiniGamePair(
  seed: number
): [OfficeMiniGameEngineId, OfficeMiniGameEngineId] {
  const morning = pickOfficeMiniGameEngine(seed);
  const afternoon = pickOfficeMiniGameEngine(seed * 7 + 3, morning);
  return [morning, afternoon];
}
