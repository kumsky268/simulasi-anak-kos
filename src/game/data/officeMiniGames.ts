export type OfficeMiniGameEngineId =
  | 'triage'
  | 'kanban'
  | 'spot_error'
  | 'sequence'
  | 'boss_chat';

export type OfficeBonusDesignEngineId = 'komposisi_grid' | 'harmoni_warna';

export type OfficeSessionEngineId = OfficeMiniGameEngineId | OfficeBonusDesignEngineId;

export type OfficeContentPackId = 'it' | 'manajemen' | 'ilkom' | 'desain_grafis';

export const OFFICE_CONTENT_PACK_IDS: OfficeContentPackId[] = [
  'it',
  'manajemen',
  'ilkom',
  'desain_grafis',
];

export const OFFICE_CONTENT_PACK_META: Record<
  OfficeContentPackId,
  { id: OfficeContentPackId; label: string; shortLabel: string; emoji: string }
> = {
  it: { id: 'it', label: 'S1 Teknik Informatika', shortLabel: 'IT', emoji: '💻' },
  manajemen: { id: 'manajemen', label: 'S1 Manajemen', shortLabel: 'Manajemen', emoji: '📊' },
  ilkom: { id: 'ilkom', label: 'S1 Ilmu Komunikasi', shortLabel: 'Ilkom', emoji: '📣' },
  desain_grafis: {
    id: 'desain_grafis',
    label: 'Desainer Grafis',
    shortLabel: 'Desain Grafis',
    emoji: '🎨',
  },
};

export function resolveOfficeContentPack(majorId?: string | null): OfficeContentPackId {
  switch (majorId) {
    case 'it':
      return 'it';
    case 'manajemen':
      return 'manajemen';
    case 'komunikasi':
      return 'ilkom';
    case 'seni_desain':
      return 'desain_grafis';
    default:
      return 'manajemen';
  }
}

export function getOfficeRankScaling(level: number): {
  durationSeconds: number;
  targetItems: number;
} {
  if (level >= 3) return { durationSeconds: 40, targetItems: 7 };
  if (level === 2) return { durationSeconds: 45, targetItems: 6 };
  return { durationSeconds: 50, targetItems: 5 };
}

export const OFFICE_MINIGAME_ENGINES: OfficeMiniGameEngineId[] = [
  'triage',
  'kanban',
  'spot_error',
  'sequence',
  'boss_chat',
];

export const OFFICE_DESIGN_BONUS_ENGINES: OfficeBonusDesignEngineId[] = [
  'komposisi_grid',
  'harmoni_warna',
];

export function isOfficeBonusDesignEngine(
  id?: string | null
): id is OfficeBonusDesignEngineId {
  return id === 'komposisi_grid' || id === 'harmoni_warna';
}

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
    durationSeconds: 50,
    instruction: 'Baca kartu pengajuan lalu tekan Setujui atau Tolak dengan cepat & tepat.',
  },
  kanban: {
    id: 'kanban',
    label: 'Sortir Kanban',
    shortTitle: 'Kategori Tiket',
    emoji: '🗂️',
    tutorialId: 'office_kanban',
    accentBg: 'bg-[#4E7A5B]',
    durationSeconds: 50,
    instruction: 'Pindahkan tiap tiket tugas ke kolom kategori yang paling sesuai.',
  },
  spot_error: {
    id: 'spot_error',
    label: 'Cari Anomali',
    shortTitle: 'Deteksi Error',
    emoji: '🔍',
    tutorialId: 'office_spot_error',
    accentBg: 'bg-[#9A4B16]',
    durationSeconds: 50,
    instruction: 'Temukan dan ketuk 1 baris yang berisi typo, data janggal, atau kesalahan.',
  },
  sequence: {
    id: 'sequence',
    label: 'Urutan SOP',
    shortTitle: 'Susun Langkah',
    emoji: '🧩',
    tutorialId: 'office_sequence',
    accentBg: 'bg-[#5E548E]',
    durationSeconds: 50,
    instruction: 'Ketuk langkah kerja secara berurutan dari tahap pertama sampai terakhir.',
  },
  boss_chat: {
    id: 'boss_chat',
    label: 'Chat Atasan & Klien',
    shortTitle: 'Balas Cepat',
    emoji: '💬',
    tutorialId: 'office_boss_chat',
    accentBg: 'bg-[#2C6E7F]',
    durationSeconds: 50,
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

export interface OfficeContentBank {
  triage: TriageItem[];
  kanban: KanbanItem[];
  spot_error: SpotErrorItem[];
  sequence: SequenceItem[];
  boss_chat: BossChatItem[];
}

const IT_COLS = ['Bug', 'Feature', 'Server'];
const MANAJEMEN_COLS = ['Finance', 'HR', 'Operasional'];
const ILKOM_COLS = ['Feed/Copy', 'Reels/Video', 'Press Release'];
const DESAIN_COLS = ['Sosmed', 'Cetak', 'Brand Asset'];

export const OFFICE_CONTENT_BANKS: Record<OfficeContentPackId, OfficeContentBank> = {
  // =========================================================================
  // S1 TEKNIK INFORMATIKA / IT
  // =========================================================================
  it: {
    triage: [
      {
        id: 'it_t1',
        sender: 'Tim Backend',
        title: 'PR Fix Login Lolos Unit Test',
        detail: 'Semua 48 tes otomatis hijau dan sudah direview 2 rekan senior.',
        shouldApprove: true,
        reason: 'Sudah lolos tes dan review resmi.',
      },
      {
        id: 'it_t2',
        sender: 'hrd-nawa@gmail-fake.com',
        title: 'Minta Password Akun Kantor',
        detail: 'Email mengatasnamakan HRD meminta password VPN untuk verifikasi.',
        shouldApprove: false,
        reason: 'Phishing jelas! Jangan pernah bagikan password.',
      },
      {
        id: 'it_t3',
        sender: 'Dev Junior',
        title: 'Hotfix DB Jumat Sore Tanpa Backup',
        detail: 'Mau langsung jalankan query DELETE di database produksi tanpa staging.',
        shouldApprove: false,
        reason: 'Berisiko tinggi tanpa backup dan staging.',
      },
      {
        id: 'it_t4',
        sender: 'Tim QA',
        title: 'Rilis Minor Patch CSS Mobile',
        detail: 'Perbaikan tombol checkout terpotong, sudah lolos uji Android & iOS.',
        shouldApprove: true,
        reason: 'Dampak aman dan sudah teruji di staging.',
      },
      {
        id: 'it_t5',
        sender: 'Akun Eksternal',
        title: 'Buka Port 22 SSH ke Publik',
        detail: 'Minta akses SSH terbuka untuk semua IP agar gampang remote dari kafe.',
        shouldApprove: false,
        reason: 'Celah keamanan besar; wajib lewat VPN.',
      },
      {
        id: 'it_t6',
        sender: 'Tim Security',
        title: 'Aktifkan 2FA untuk Repo Utama',
        detail: 'Seluruh kontributor wajib pakai autentikator demi keamanan kode.',
        shouldApprove: true,
        reason: 'Praktik standar untuk melindungi repositori.',
      },
      {
        id: 'it_t7',
        sender: 'Tim Mobile',
        title: 'Push API Key ke Repo Publik',
        detail: 'Menaruh secret key payment gateway langsung di kode frontend.',
        shouldApprove: false,
        reason: 'Secret wajib disimpan di environment server.',
      },
      {
        id: 'it_t8',
        sender: 'SysAdmin',
        title: 'Backup Database Harian 02:00',
        detail: 'Jadwal otomatis saat trafik terendah dengan retensi 30 hari.',
        shouldApprove: true,
        reason: 'Prosedur pemulihan bencana yang tepat.',
      },
      {
        id: 'it_t9',
        sender: 'Tim Frontend',
        title: 'Tambah Dependency Tak Dikenal',
        detail: 'Package npm baru tanpa dokumentasi, 3 unduhan, dan minta script postinstall.',
        shouldApprove: false,
        reason: 'Rrawan supply-chain malware.',
      },
    ],
    kanban: [
      { id: 'it_k1', ticket: 'Tombol bayar error 500 saat checkout', tag: 'Urgent', columns: IT_COLS, correctColumn: 'Bug' },
      { id: 'it_k2', ticket: 'Tambah mode gelap (dark mode) di profil', tag: 'UI/UX', columns: IT_COLS, correctColumn: 'Feature' },
      { id: 'it_k3', ticket: 'CPU server produksi tembus 99%', tag: 'Alert', columns: IT_COLS, correctColumn: 'Server' },
      { id: 'it_k4', ticket: 'Teks total belanja tidak terhitung saat diskon', tag: 'Checkout', columns: IT_COLS, correctColumn: 'Bug' },
      { id: 'it_k5', ticket: 'Tambahkan login pakai akun Google', tag: 'Roadmap', columns: IT_COLS, correctColumn: 'Feature' },
      { id: 'it_k6', ticket: 'Sertifikat SSL domain akan habis 2 hari lagi', tag: 'Infra', columns: IT_COLS, correctColumn: 'Server' },
      { id: 'it_k7', ticket: 'Aplikasi force close saat buka halaman riwayat', tag: 'Crash', columns: IT_COLS, correctColumn: 'Bug' },
      { id: 'it_k8', ticket: 'Buat fitur ekspor laporan transaksi ke Excel', tag: 'Request', columns: IT_COLS, correctColumn: 'Feature' },
      { id: 'it_k9', ticket: 'Disk log di VM staging sudah penuh 98%', tag: 'Ops', columns: IT_COLS, correctColumn: 'Server' },
    ],
    spot_error: [
      {
        id: 'it_s1',
        title: 'Fungsi Hitung Diskon',
        lines: [
          'const harga = 50000;',
          'const total == harga - 5000;',
          'console.log(total);',
          'return total;',
        ],
        errorIndex: 1,
        hint: 'Pakai "=" untuk assignment, bukan "==".',
      },
      {
        id: 'it_s2',
        title: 'Query Ambil User Aktif',
        lines: [
          'SELECT id, nama',
          'FORM users',
          'WHERE status = "aktif"',
          'LIMIT 20;',
        ],
        errorIndex: 1,
        hint: 'Typo "FORM" seharusnya "FROM".',
      },
      {
        id: 'it_s3',
        title: 'Konfigurasi Port API',
        lines: [
          '{ "host": "localhost",',
          '  "port": 999999,',
          '  "env": "staging",',
          '  "ssl": true }',
        ],
        errorIndex: 1,
        hint: 'Port TCP maksimal 65535.',
      },
      {
        id: 'it_s4',
        title: 'Validasi Login Sederhana',
        lines: [
          'if (!email) return error("Kosong");',
          'if (password.length < 8) return false;',
          'const ok = compareHash(input, stored);',
          'if (ok) return reject("Gagal");',
        ],
        errorIndex: 3,
        hint: 'Jika password cocok (ok), seharusnya izinkan masuk.',
      },
      {
        id: 'it_s5',
        title: 'File .env Server',
        lines: [
          'APP_NAME=NawaApp',
          'APP_ENV=production',
          'DEBUG_MODE=true',
          'PORT=8080',
        ],
        errorIndex: 2,
        hint: 'Di produksi, DEBUG_MODE wajib false.',
      },
      {
        id: 'it_s6',
        title: 'Potongan JSON Response',
        lines: [
          '{ "status": "ok",',
          '  "code": 200,',
          '  "data": [1, 2, 3,],',
          '  "message": "berhasil" }',
        ],
        errorIndex: 2,
        hint: 'Trailing comma di array tidak valid di JSON.',
      },
    ],
    sequence: [
      {
        id: 'it_q1',
        title: 'Alur Git & Deploy Fitur',
        steps: [
          'Pull branch main terbaru',
          'Coding & jalankan unit test',
          'Buat Pull Request & review',
          'Merge & deploy ke server',
        ],
      },
      {
        id: 'it_q2',
        title: 'Tangani Insiden Server Down',
        steps: [
          'Cek alert & log error utama',
          'Isolasi layanan yang bermasalah',
          'Rollback ke rilis stabil',
          'Tulis post-mortem insiden',
        ],
      },
      {
        id: 'it_q3',
        title: 'Perbaiki Bug Kritis Klien',
        steps: [
          'Reproduksi bug di lokal',
          'Temukan akar masalah kode',
          'Tulis patch & tes regresi',
          'Rilis hotfix ke produksi',
        ],
      },
      {
        id: 'it_q4',
        title: 'Migrasi Database Aman',
        steps: [
          'Backup penuh database lama',
          'Uji skrip migrasi di staging',
          'Jalankan migrasi di produksi',
          'Verifikasi integritas data',
        ],
      },
      {
        id: 'it_q5',
        title: 'Onboarding Developer Baru',
        steps: [
          'Berikan akses repo & VPN',
          'Jalankan proyek di lokal',
          'Ambil tiket bug ringan pertama',
          'Review PR bersama mentor',
        ],
      },
      {
        id: 'it_q6',
        title: 'Optimasi API yang Lambat',
        steps: [
          'Ukur latency tiap endpoint',
          'Cek query lambat di database',
          'Tambah index atau caching',
          'Bandingkan hasil benchmark',
        ],
      },
    ],
    boss_chat: [
      {
        id: 'it_c1',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Server web down pas jam makan siang! Klien mulai nanya di grup.',
        options: [
          {
            label: 'Sudah terdeteksi Pak, saya rollback ke rilis stabil dulu — update lagi 10 menit.',
            score: 100,
            reply: 'Sigap! Kabari segera begitu kembali normal.',
          },
          {
            label: 'Coba refresh aja Pak, mungkin sinyal di sana lagi jelek.',
            score: 15,
            reply: 'Ini dari semua pengguna, bukan sinyal saya.',
          },
          {
            label: 'Tunggu ya Pak, saya makan siang dulu sebentar.',
            score: 10,
            reply: 'Ini darurat produksi, jangan ditinggal dulu.',
          },
        ],
      },
      {
        id: 'it_c2',
        senderName: 'Klien · PT Maju',
        senderRole: 'Product Owner',
        message: 'H-1 rilis, bisa tambah fitur chatbot AI biar makin keren nggak?',
        options: [
          {
            label: 'Kita amankan rilis besok dulu, lalu fitur AI masuk sprint fase 2 ya.',
            score: 100,
            reply: 'Masuk akal. Mari jadwalkan diskusi fase 2.',
          },
          {
            label: 'Bisa banget, langsung saya kerjakan malam ini tanpa tes.',
            score: 30,
            reply: 'Waduh, saya takut malah merusak fitur utama.',
          },
          {
            label: 'Nggak bisa, ribet banget mintanya.',
            score: 20,
            reply: 'Tolong jelaskan pertimbangan teknisnya secara profesional.',
          },
        ],
      },
      {
        id: 'it_c3',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'User bilang lupa password dan email reset nggak masuk. Gimana nih?',
        options: [
          {
            label: 'Saya cek log SMTP & folder spam dulu, sementara saya kirim panduan reset aman.',
            score: 100,
            reply: 'Bagus, rapi dan tetap aman.',
          },
          {
            label: 'Suruh dia bikin akun baru pakai email lain aja.',
            score: 25,
            reply: 'Riwayat datanya bakal hilang dong.',
          },
          {
            label: 'Password-nya saya kirim manual lewat chat WA ya Pak.',
            score: 5,
            reply: 'Jangan! Itu melanggar keamanan data.',
          },
        ],
      },
      {
        id: 'it_c4',
        senderName: 'Tim QA',
        senderRole: 'Lead Tester',
        message: 'Ditemukan bug tombol bayar kepencet dua kali jadi double charge!',
        options: [
          {
            label: 'Urgent! Saya pasang disable tombol & validasi idempotency sekarang.',
            score: 100,
            reply: 'Sip, ini prioritas paling tinggi.',
          },
          {
            label: 'Tulis di backlog aja, bulan depan kita lihat.',
            score: 15,
            reply: 'Bug pembayaran nggak boleh ditunda.',
          },
          {
            label: 'Salah user-nya sih terlalu semangat klik.',
            score: 10,
            reply: 'Sistem kita yang wajib mencegah transaksi ganda.',
          },
        ],
      },
      {
        id: 'it_c5',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Bisa kirim estimasi waktu buat fitur ekspor laporan PDF?',
        options: [
          {
            label: 'Sekitar 2 hari kerja termasuk testing format & review, siap Senin sore.',
            score: 100,
            reply: 'Jelas dan realistis. Terima kasih!',
          },
          {
            label: 'Antara 1 jam sampai 2 minggu Pak, lihat nanti.',
            score: 30,
            reply: 'Terlalu lebar, klien butuh tanggal pasti.',
          },
          {
            label: 'Saya nggak tahu, tanya tim sebelah aja.',
            score: 15,
            reply: 'Kamu yang pegang fiturnya, bantu cek dulu ya.',
          },
        ],
      },
      {
        id: 'it_c6',
        senderName: 'Klien · KosKita',
        senderRole: 'Founder',
        message: 'Halaman daftar kamar terasa berat dibuka di HP kentang nih.',
        options: [
          {
            label: 'Saya kompres gambar ke WebP & tambah lazy-load agar jauh lebih ringan.',
            score: 100,
            reply: 'Solutif! Nanti kita tes bareng di HP.',
          },
          {
            label: 'Sarankan user-nya upgrade HP baru aja.',
            score: 10,
            reply: 'Mayoritas pelanggan kami pakai HP standar.',
          },
          {
            label: 'Di laptop saya lancar kok, aman harusnya.',
            score: 25,
            reply: 'Kita perlu optimasi di kondisi perangkat user.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // S1 MANAJEMEN
  // =========================================================================
  manajemen: {
    triage: [
      {
        id: 'mn_t1',
        sender: 'Tim Sales',
        title: 'Reimburse Transportasi Klien',
        detail: 'Struk tol & ojol asli lengkap, sesuai pagu kunjungan Rp120.000.',
        shouldApprove: true,
        reason: 'Bukti sah dan sesuai anggaran.',
      },
      {
        id: 'mn_t2',
        sender: 'Divisi Umum',
        title: 'Beli Konsol Game Pakai Dana ATK',
        detail: 'Diajukan sebagai hiburan ruang istirahat lewat pos alat tulis kantor.',
        shouldApprove: false,
        reason: 'Salah pos anggaran & tidak mendesak.',
      },
      {
        id: 'mn_t3',
        sender: 'Finance',
        title: 'Tutup Invoice Klien PT Sinar',
        detail: 'Bukti transfer masuk cocok dengan nominal PO dan sudah terverifikasi bank.',
        shouldApprove: true,
        reason: 'Pembayaran cocok dan sah.',
      },
      {
        id: 'mn_t4',
        sender: 'Vendor Baru',
        title: 'Transfer DP 100% Tanpa Kontrak',
        detail: 'Meminta bayar penuh hari ini tanpa PO maupun tanda tangan SPK.',
        shouldApprove: false,
        reason: 'Wajib ada kontrak/PO sebelum DP.',
      },
      {
        id: 'mn_t5',
        sender: 'Tim Operasional',
        title: 'Servis AC Ruang Meeting',
        detail: 'Biaya Rp350.000 dari vendor langganan, garansi 30 hari terlampir.',
        shouldApprove: true,
        reason: 'Pemeliharaan rutin dengan harga wajar.',
      },
      {
        id: 'mn_t6',
        sender: 'Karyawan',
        title: 'Klaim Makan Siang Tanpa Struk',
        detail: 'Nominal Rp450.000 tanpa nota fisik maupun bukti transaksi digital.',
        shouldApprove: false,
        reason: 'Reimburse wajib disertai bukti transaksi.',
      },
      {
        id: 'mn_t7',
        sender: 'HRD',
        title: 'Budget Pelatihan Excel Tim',
        detail: 'Workshop 2 jam untuk 10 staf, sudah disetujui manajer divisi.',
        shouldApprove: true,
        reason: 'Investasi skill & sudah disetujui.',
      },
      {
        id: 'mn_t8',
        sender: 'Procurement',
        title: 'Beli Laptop Tanpa Banding Harga',
        detail: 'Hanya 1 penawaran vendor dan harganya 30% di atas harga pasar.',
        shouldApprove: false,
        reason: 'Wajib bandingkan minimal 3 penawaran.',
      },
      {
        id: 'mn_t9',
        sender: 'Gudang',
        title: 'Restock Kertas & Tinta Printer',
        detail: 'Stok tersisa 2 rim, penawaran sesuai kontrak harga tahunan.',
        shouldApprove: true,
        reason: 'Kebutuhan operasional rutin yang valid.',
      },
    ],
    kanban: [
      { id: 'mn_k1', ticket: 'Rekap slip gaji & potongan PPh 21 bulan ini', tag: 'Payroll', columns: MANAJEMEN_COLS, correctColumn: 'Finance' },
      { id: 'mn_k2', ticket: 'Setujui pengajuan cuti tahunan 3 staf', tag: 'Cuti', columns: MANAJEMEN_COLS, correctColumn: 'HR' },
      { id: 'mn_k3', ticket: 'Cek tagihan listrik & jadwal pengiriman stok', tag: 'Vendor', columns: MANAJEMEN_COLS, correctColumn: 'Operasional' },
      { id: 'mn_k4', ticket: 'Cocokkan mutasi bank dengan buku kas kecil', tag: 'Audit', columns: MANAJEMEN_COLS, correctColumn: 'Finance' },
      { id: 'mn_k5', ticket: 'Jadwalkan wawancara kandidat admin baru', tag: 'Rekrut', columns: MANAJEMEN_COLS, correctColumn: 'HR' },
      { id: 'mn_k6', ticket: 'Atur jadwal kurir untuk kirim paket klien', tag: 'Logistik', columns: MANAJEMEN_COLS, correctColumn: 'Operasional' },
      { id: 'mn_k7', ticket: 'Buat faktur pajak & kirim invoice termin 2', tag: 'Tagihan', columns: MANAJEMEN_COLS, correctColumn: 'Finance' },
      { id: 'mn_k8', ticket: 'Siapkan sesi onboarding & kartu akses pegawai', tag: 'Staff', columns: MANAJEMEN_COLS, correctColumn: 'HR' },
      { id: 'mn_k9', ticket: 'Inspeksi stok barang rusak di gudang utama', tag: 'Stok', columns: MANAJEMEN_COLS, correctColumn: 'Operasional' },
    ],
    spot_error: [
      {
        id: 'mn_s1',
        title: 'Invoice Pembelian ATK',
        lines: [
          'Kertas A4: 3 x Rp50.000 = Rp180.000',
          'Pulpen Gel: 2 x Rp25.000 = Rp50.000',
          'Map Folder: 4 x Rp10.000 = Rp40.000',
          'Jatuh tempo: 14 hari kerja',
        ],
        errorIndex: 0,
        hint: '3 x Rp50.000 = Rp150.000, bukan Rp180.000.',
      },
      {
        id: 'mn_s2',
        title: 'Jadwal Pembayaran Vendor',
        lines: [
          'Tanggal PO: 10 Mei 2027',
          'Tanggal Barang Masuk: 12 Mei 2027',
          'Tanggal Jatuh Tempo: 5 Mei 2027',
          'Metode: Transfer Bank Resmi',
        ],
        errorIndex: 2,
        hint: 'Jatuh tempo tidak boleh lebih dulu dari tanggal PO.',
      },
      {
        id: 'mn_s3',
        title: 'Ringkasan Anggaran Event',
        lines: [
          'Sewa Booth: Rp2.000.000',
          'Cetak Brosur: Rp500.000',
          'Konsumsi Kru: Rp750.000',
          'Total: Rp4.250.000',
        ],
        errorIndex: 3,
        hint: 'Total sebenarnya Rp3.250.000.',
      },
      {
        id: 'mn_s4',
        title: 'Laporan Laba Rugi Singkat',
        lines: [
          'Pendapatan Kotor: Rp10.000.000',
          'Biaya Operasional: Rp6.500.000',
          'Laba Bersih: Rp4.500.000',
          'Status: Perlu Review Manajer',
        ],
        errorIndex: 2,
        hint: '10jt - 6.5jt = Rp3.500.000.',
      },
      {
        id: 'mn_s5',
        title: 'Catatan Stok Gudang',
        lines: [
          'Stok Awal: 120 unit',
          'Barang Masuk: +30 unit',
          'Barang Keluar: -50 unit',
          'Stok Akhir: 110 unit',
        ],
        errorIndex: 3,
        hint: '120 + 30 - 50 = 100 unit.',
      },
      {
        id: 'mn_s6',
        title: 'Rekap Diskon Klien',
        lines: [
          'Harga Paket: Rp1.000.000',
          'Diskon Member: 10%',
          'Potongan: Rp100.000',
          'Yang Dibayar: Rp1.100.000',
        ],
        errorIndex: 3,
        hint: 'Diskon mengurangi harga, jadi Rp900.000.',
      },
    ],
    sequence: [
      {
        id: 'mn_q1',
        title: 'Alur Proyek & Event Kantor',
        steps: [
          'Riset kebutuhan & susun budget',
          'Minta persetujuan Pak Hendra',
          'Eksekusi bersama tim & vendor',
          'Evaluasi hasil & KPI proyek',
        ],
      },
      {
        id: 'mn_q2',
        title: 'Alur Pengadaan Vendor Resmi',
        steps: [
          'Identifikasi barang yang dibutuhkan',
          'Bandingkan 3 penawaran harga',
          'Terbitkan PO & kontrak resmi',
          'Cek barang & proses bayar',
        ],
      },
      {
        id: 'mn_q3',
        title: 'Alur Reimburse Karyawan',
        steps: [
          'Kumpulkan nota & isi formulir',
          'Verifikasi kesesuaian anggaran',
          'Tanda tangan persetujuan atasan',
          'Pencairan dana oleh Finance',
        ],
      },
      {
        id: 'mn_q4',
        title: 'Alur Rapat Evaluasi Bulanan',
        steps: [
          'Tarik data capaian KPI',
          'Bahas kendala tiap divisi',
          'Tentukan rencana aksi & PIC',
          'Kirim notulen ke seluruh tim',
        ],
      },
      {
        id: 'mn_q5',
        title: 'Alur Rekrutmen Staf Baru',
        steps: [
          'Tentukan kebutuhan posisi',
          'Seleksi CV & tes dasar',
          'Wawancara user & HRD',
          'Kirim surat penawaran kerja',
        ],
      },
      {
        id: 'mn_q6',
        title: 'Alur Penagihan Klien',
        steps: [
          'Kirim berita acara serah terima',
          'Terbitkan invoice resmi',
          'Follow-up sebelum jatuh tempo',
          'Catat pelunasan di pembukuan',
        ],
      },
    ],
    boss_chat: [
      {
        id: 'mn_c1',
        senderName: 'Vendor · Percetakan',
        senderRole: 'Supplier',
        message: 'Maaf Pak, harga kertas naik mendadak 20% untuk order besok.',
        options: [
          {
            label: 'Mari kita cek kontrak harga awal; jika perlu, kami bandingkan opsi alternatif dulu.',
            score: 100,
            reply: 'Baik, saya kirim rincian biaya terbaru agar bisa dibahas.',
          },
          {
            label: 'Ya sudah bayar aja berapapun harganya.',
            score: 20,
            reply: 'Oke, invoice naik langsung kami kirim ya.',
          },
          {
            label: 'Batalin aja semua, cari yang lain sekarang!',
            score: 30,
            reply: 'Hati-hati, jadwal cetak besok bisa ikut molor.',
          },
        ],
      },
      {
        id: 'mn_c2',
        senderName: 'Klien · PT Sejahtera',
        senderRole: 'Finance Lead',
        message: 'Pembayaran invoice termin 1 kemungkinan telat 10 hari kerja.',
        options: [
          {
            label: 'Baik, mohon konfirmasi tanggal pasti lewat email agar cashflow kami tetap terpantau.',
            score: 100,
            reply: 'Terima kasih pengertiannya, email konfirmasi segera kami kirim.',
          },
          {
            label: 'Nggak masalah, kapan aja boleh dibayar.',
            score: 35,
            reply: 'Hati-hati, arus kas kantor bisa terganggu.',
          },
          {
            label: 'Kami langsung hentikan semua layanan detik ini!',
            score: 15,
            reply: 'Wah, hubungan klien jangka panjang bisa rusak.',
          },
        ],
      },
      {
        id: 'mn_c3',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Ada selisih kecil di tabel biaya tim. Sudah ketemu sumbernya?',
        options: [
          {
            label: 'Sudah Pak, ada duplikasi 1 baris transaksi. File revisi sudah saya rapikan.',
            score: 100,
            reply: 'Bagus, teliti sekali. Terima kasih!',
          },
          {
            label: 'Kayaknya salah tim sebelah deh Pak.',
            score: 20,
            reply: 'Kita fokus cari data akurat dan solusinya dulu.',
          },
          {
            label: 'Belum sempat buka file-nya Pak.',
            score: 40,
            reply: 'Segera cek ya, rapat mulai jam 11.',
          },
        ],
      },
      {
        id: 'mn_c4',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Rapat evaluasi kuartal dimajukan jam 10:30. Slide KPI aman?',
        options: [
          {
            label: 'Aman Pak, ringkasan 5 slide inti sudah siap & saya kirim 10 menit sebelum mulai.',
            score: 100,
            reply: 'Mantap! Cepat dan terstruktur.',
          },
          {
            label: 'Aduh, nanti saya bikin dadakan sambil presentasi.',
            score: 20,
            reply: 'Jangan sampai datanya nggak akurat ya.',
          },
          {
            label: 'Bisa diundur minggu depan aja nggak Pak?',
            score: 30,
            reply: 'Jadwal direksi sudah terkunci hari ini.',
          },
        ],
      },
      {
        id: 'mn_c5',
        senderName: 'Staf Operasional',
        senderRole: 'Rekan Tim',
        message: 'Stok kemasan promo tipis banget, bisa pesan ekstra tanpa PO?',
        options: [
          {
            label: 'Kita terbitkan PO cepat hari ini agar tetap sesuai SOP dan stok aman.',
            score: 100,
            reply: 'Siap, saya kirimkan jumlah kebutuhannya sekarang.',
          },
          {
            label: 'Pesan aja dulu, administrasinya belakangan kalau ingat.',
            score: 15,
            reply: 'Audit keuangan bakal kesulitan melacaknya.',
          },
          {
            label: 'Biarin habis aja, nanti kita libur promo.',
            score: 20,
            reply: 'Sayang banget kalau target penjualan meleset.',
          },
        ],
      },
      {
        id: 'mn_c6',
        senderName: 'HRD Internal',
        senderRole: 'People Ops',
        message: 'Dua staf dari timmu sama-sama minta cuti di tanggal puncak promo.',
        options: [
          {
            label: 'Saya atur giliran dengan backup plan agar operasional tetap jalan & staf tetap kebagian.',
            score: 100,
            reply: 'Adil dan sangat membantu operasional.',
          },
          {
            label: 'Izinkan dua-duanya aja, nanti kita pusing belakangan.',
            score: 25,
            reply: 'Beban kerja tim lain bakal melonjak.',
          },
          {
            label: 'Tolak dua-duanya tanpa diskusi.',
            score: 30,
            reply: 'Moral tim bisa turun tanpa kompromi yang jelas.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // S1 ILMU KOMUNIKASI / ILKOM
  // =========================================================================
  ilkom: {
    triage: [
      {
        id: 'ik_t1',
        sender: 'Tim PR',
        title: 'Siaran Pers Resmi Terverifikasi',
        detail: 'Semua kutipan disetujui direksi dan fakta acara sudah dicek ulang.',
        shouldApprove: true,
        reason: 'Akurat, resmi, dan siap dikirim ke media.',
      },
      {
        id: 'ik_t2',
        sender: 'Admin Sosmed',
        title: 'Caption Promo Typo Nama Brand',
        detail: 'Tertulis "Nawa Crp" pada judul utama poster kampanye klien.',
        shouldApprove: false,
        reason: 'Typo nama brand bisa merusak kredibilitas.',
      },
      {
        id: 'ik_t3',
        sender: 'Kontributor',
        title: 'Repost Rumor Tanpa Sumber',
        detail: 'Mengajak akun resmi ikut menyebarkan gosip viral yang belum jelas.',
        shouldApprove: false,
        reason: 'Wajib cek fakta sebelum dipublikasikan.',
      },
      {
        id: 'ik_t4',
        sender: 'Tim Konten',
        title: 'Script Reels Edukasi 45 Detik',
        detail: 'Hook jelas, sesuai tone merek, dan memakai musik bebas hak cipta.',
        shouldApprove: true,
        reason: 'Aman hak cipta dan sesuai strategi.',
      },
      {
        id: 'ik_t5',
        sender: 'Partner Event',
        title: 'Unggah Foto Anak Tanpa Izin',
        detail: 'Menampilkan wajah peserta di bawah umur tanpa persetujuan orang tua.',
        shouldApprove: false,
        reason: 'Melanggar etika privasi dan persetujuan.',
      },
      {
        id: 'ik_t6',
        sender: 'Tim Copy',
        title: 'Balasan Sopan ke Komentar Kritik',
        detail: 'Mengakui kendala dengan empati dan mengarahkan ke DM untuk solusi.',
        shouldApprove: true,
        reason: 'Nada profesional dan menenangkan publik.',
      },
      {
        id: 'ik_t7',
        sender: 'Freelancer',
        title: 'Poster Sindir Kompetitor Langsung',
        detail: 'Menyebut merek pesaing dengan ejekan di akun resmi perusahaan.',
        shouldApprove: false,
        reason: 'Berisiko hukum dan merusak citra merek.',
      },
      {
        id: 'ik_t8',
        sender: 'Tim Media',
        title: 'Media Kit & Foto Resolusi Tinggi',
        detail: 'Sudah berisi profil singkat, kontak PR, dan logo resmi terbaru.',
        shouldApprove: true,
        reason: 'Lengkap dan memudahkan kerja wartawan.',
      },
      {
        id: 'ik_t9',
        sender: 'Admin Komunitas',
        title: 'Umumkan Promo Palsu Biar Ramai',
        detail: 'Ingin menulis "Gratis 100%" padahal sebenarnya cuma diskon 10%.',
        shouldApprove: false,
        reason: 'Clickbait menyesatkan memicu krisis PR.',
      },
    ],
    kanban: [
      { id: 'ik_k1', ticket: 'Tulis caption peluncuran produk di Instagram', tag: 'Copy', columns: ILKOM_COLS, correctColumn: 'Feed/Copy' },
      { id: 'ik_k2', ticket: 'Edit video unboxing vertikal 30 detik', tag: 'Video', columns: ILKOM_COLS, correctColumn: 'Reels/Video' },
      { id: 'ik_k3', ticket: 'Susun rilis resmi kerja sama Nawa Corp ke media', tag: 'PR', columns: ILKOM_COLS, correctColumn: 'Press Release' },
      { id: 'ik_k4', ticket: 'Buat utas edukasi 5 slide untuk LinkedIn', tag: 'Artikel', columns: ILKOM_COLS, correctColumn: 'Feed/Copy' },
      { id: 'ik_k5', ticket: 'Siapkan storyboard konten behind-the-scenes TikTok', tag: 'Syuting', columns: ILKOM_COLS, correctColumn: 'Reels/Video' },
      { id: 'ik_k6', ticket: 'Kirim undangan liputan & fakta singkat ke jurnalis', tag: 'Media', columns: ILKOM_COLS, correctColumn: 'Press Release' },
      { id: 'ik_k7', ticket: 'Rapikan copywriting banner promo akhir bulan', tag: 'Headline', columns: ILKOM_COLS, correctColumn: 'Feed/Copy' },
      { id: 'ik_k8', ticket: 'Tambah subtitle & transisi cepat pada vlog acara', tag: 'Reels', columns: ILKOM_COLS, correctColumn: 'Reels/Video' },
      { id: 'ik_k9', ticket: 'Buat pernyataan klarifikasi resmi terkait layanan', tag: 'Krisis', columns: ILKOM_COLS, correctColumn: 'Press Release' },
    ],
    spot_error: [
      {
        id: 'ik_s1',
        title: 'Draf Undangan Media',
        lines: [
          'Yth. Rekan Jurnalis,',
          'Acara digelar pada Senin, 32 Februari 2027.',
          'Lokasi: Auditorium Nawa Corp Lt. 2.',
          'Konfirmasi kehadiran via email PR resmi.',
        ],
        errorIndex: 1,
        hint: 'Tanggal "32 Februari" tidak ada di kalender.',
      },
      {
        id: 'ik_s2',
        title: 'Draf Balasan Komentar Netizen',
        lines: [
          'Halo Kak, terima kasih masukannya.',
          'Mohon maaf atas ketidaknyamanannya.',
          'Makanya baca syaratnya dulu sebelum protes!',
          'Silakan DM kami agar tim bisa bantu segera.',
        ],
        errorIndex: 2,
        hint: 'Nada menyalahkan pelanggan memperburuk citra PR.',
      },
      {
        id: 'ik_s3',
        title: 'Caption Peluncuran Produk',
        lines: [
          'Akhirnya hadir untuk kamu!',
          'Nikmati diskon spesial pembukaan 20%.',
          'Klik tautan resmi di bio kami.',
          'Jangan lewatkan, Salam hanggat dari tim!',
        ],
        errorIndex: 3,
        hint: 'Typo "hanggat" seharusnya "hangat".',
      },
      {
        id: 'ik_s4',
        title: 'Checklist Siaran Pers',
        lines: [
          'Judul ringkas & informatif',
          'Cantumkan nama & kontak narahubung',
          'Sertakan gosip yang belum dikonfirmasi',
          'Lampirkan fakta & tanggal acara akurat',
        ],
        errorIndex: 2,
        hint: 'Siaran pers wajib berbasis fakta terverifikasi.',
      },
      {
        id: 'ik_s5',
        title: 'Brief Konten Reels',
        lines: [
          'Durasi target: 30–45 detik',
          'Rasio video: 9:16 vertikal',
          'Hook pembuka di 3 detik pertama',
          'Audio: ambil lagu berhak cipta tanpa izin',
        ],
        errorIndex: 3,
        hint: 'Gunakan musik bebas royalti / berlisensi.',
      },
      {
        id: 'ik_s6',
        title: 'Email Pitching ke Jurnalis',
        lines: [
          'Subjek jelas berisi topik berita',
          'Paragraf pembuka pakai unsur 5W+1H',
          'Panjang email 12 halaman tanpa ringkasan',
          'Tutup dengan ucapan terima kasih sopan',
        ],
        errorIndex: 2,
        hint: 'Pitching media harus ringkas & langsung ke inti.',
      },
    ],
    sequence: [
      {
        id: 'ik_q1',
        title: 'Alur Penanganan Krisis PR',
        steps: [
          'Cek fakta & kumpulkan bukti',
          'Susun pernyataan resmi tim',
          'Rilis klarifikasi ke publik/media',
          'Pantau sentimen & komentar',
        ],
      },
      {
        id: 'ik_q2',
        title: 'Alur Kampanye Sosmed Baru',
        steps: [
          'Riset audiens & pesan utama',
          'Susun kalender & naskah konten',
          'Produksi visual & jadwal tayang',
          'Ukur reach & engagement',
        ],
      },
      {
        id: 'ik_q3',
        title: 'Alur Rilis Berita ke Media',
        steps: [
          'Tulis draf 5W+1H & kutipan',
          'Validasi fakta ke direksi',
          'Kirim ke daftar jurnalis relevan',
          'Rekap kliping & tautan terbit',
        ],
      },
      {
        id: 'ik_q4',
        title: 'Alur Produksi Reels Cepat',
        steps: [
          'Buat hook & skrip singkat',
          'Rekam footage sesuai shot list',
          'Edit ritme, musik & subtitle',
          'Review akhir lalu publikasikan',
        ],
      },
      {
        id: 'ik_q5',
        title: 'Alur Kolaborasi Influencer',
        steps: [
          'Pilih kreator sesuai audiens',
          'Kirim brief & kesepakatan jadwal',
          'Review draf konten sebelum tayang',
          'Evaluasi performa & klik promo',
        ],
      },
      {
        id: 'ik_q6',
        title: 'Alur Menjawab Komplain Viral',
        steps: [
          'Tahan reaksi emosional sesaat',
          'Koordinasi fakta dengan tim terkait',
          'Tulis balasan empati & solutif',
          'Tindak lanjuti sampai tuntas',
        ],
      },
    ],
    boss_chat: [
      {
        id: 'ik_c1',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Ada komentar komplain mulai viral di IG kita. Gimana respon pertamanya?',
        options: [
          {
            label: 'Saya balas sopan dengan empati, minta detail via DM, dan langsung koordinasi fakta ke tim.',
            score: 100,
            reply: 'Tepat! Jaga nada tetap tenang dan solutif.',
          },
          {
            label: 'Hapus aja komentarnya biar kelihatan bersih.',
            score: 15,
            reply: 'Justru bisa bikin netizen makin curiga dan marah.',
          },
          {
            label: 'Debat balik di komentar sampai dia diam.',
            score: 5,
            reply: 'Jangan pernah berdebat dengan publik pakai akun resmi.',
          },
        ],
      },
      {
        id: 'ik_c2',
        senderName: 'Jurnalis · Portal Berita',
        senderRole: 'Wartawan',
        message: 'Bisa minta konfirmasi cepat terkait rumor penutupan cabang minggu depan?',
        options: [
          {
            label: 'Terima kasih konfirmasinya. Kami cek data resmi dulu & kirim pernyataan tertulis dalam 1 jam.',
            score: 100,
            reply: 'Baik, kami tunggu rilis resminya.',
          },
          {
            label: 'Iya kayaknya mau tutup sih, tapi jangan bilang saya ya.',
            score: 5,
            reply: 'Wah, itu berbahaya dan tidak terverifikasi.',
          },
          {
            label: 'No comment terus tutup telepon.',
            score: 30,
            reply: 'Terlalu defensif dan memicu spekulasi.',
          },
        ],
      },
      {
        id: 'ik_c3',
        senderName: 'Klien · Brand Kopi',
        senderRole: 'Marketing Lead',
        message: 'Kami nggak ada budget iklan, tapi wajib viral besok pagi ya!',
        options: [
          {
            label: 'Kami fokus optimasi hook organik & storytelling kuat, lalu pantau metrik bertahap.',
            score: 100,
            reply: 'Oke, ekspektasinya jadi lebih realistis.',
          },
          {
            label: 'Bikin sensasi palsu aja biar langsung rame!',
            score: 15,
            reply: 'Risiko boikot dan krisis merek terlalu besar.',
          },
          {
            label: 'Ya sudah pasrah aja, posting apa adanya.',
            score: 35,
            reply: 'Kita tetap perlu strategi kreatif walau hemat budget.',
          },
        ],
      },
      {
        id: 'ik_c4',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Caption promo yang baru tayang ternyata salah tulis tanggal akhir diskon.',
        options: [
          {
            label: 'Saya langsung koreksi caption sekarang dan pasang komentar sematan yang jelas.',
            score: 100,
            reply: 'Cepat dan transparan. Bagus!',
          },
          {
            label: 'Biarkan aja, paling nggak ada yang baca.',
            score: 15,
            reply: 'Pelanggan bisa merasa tertipu saat checkout.',
          },
          {
            label: 'Tunggu sampai ada yang protes dulu baru diubah.',
            score: 35,
            reply: 'Lebih baik perbaiki sebelum jadi masalah.',
          },
        ],
      },
      {
        id: 'ik_c5',
        senderName: 'Tim Acara',
        senderRole: 'Event Lead',
        message: 'Narasumber utama batal hadir 2 jam sebelum talkshow live.',
        options: [
          {
            label: 'Siapkan narasumber cadangan & perbarui pengumuman secara sopan ke audiens.',
            score: 100,
            reply: 'Rapi! Kepercayaan audiens tetap terjaga.',
          },
          {
            label: 'Jangan kasih tahu penonton, mulai aja kosong.',
            score: 15,
            reply: 'Penonton pasti kecewa dan bingung.',
          },
          {
            label: 'Salahkan narasumbernya di poster pengumuman.',
            score: 20,
            reply: 'Tidak profesional dan memperkeruh hubungan.',
          },
        ],
      },
      {
        id: 'ik_c6',
        senderName: 'Klien · Fashion Lokal',
        senderRole: 'Owner',
        message: 'Menurutmu bahasa promosi kita terlalu kaku nggak buat Gen Z?',
        options: [
          {
            label: 'Iya, kita bisa buat lebih akrab & ringkas tanpa menghilangkan karakter mereknya.',
            score: 100,
            reply: 'Setuju! Coba siapkan 2 alternatif tone ya.',
          },
          {
            label: 'Pakai bahasa gaul semua biar mirip anak tongkrongan.',
            score: 40,
            reply: 'Hati-hati jangan sampai terkesan dipaksakan.',
          },
          {
            label: 'Bagus kok, bahasa resmi dari tahun 2000 memang paling aman.',
            score: 30,
            reply: 'Kurang relevan dengan audiens target.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // S1 SENI RUPA — DESAINER GRAFIS NAWA CORP
  // =========================================================================
  desain_grafis: {
    triage: [
      {
        id: 'dg_t1',
        sender: 'Tim Cetak',
        title: 'File Brosur CMYK 300 dpi + Bleed',
        detail: 'Ukuran A5 pas, font sudah di-outline, dan bleed 3 mm lengkap.',
        shouldApprove: true,
        reason: 'Sudah memenuhi standar siap cetak.',
      },
      {
        id: 'dg_t2',
        sender: 'Vendor Baliho',
        title: 'Spanduk 3×1m Masih RGB 72 dpi',
        detail: 'Menggunakan screenshot web beresolusi rendah untuk cetak luar ruang.',
        shouldApprove: false,
        reason: 'Akan pecah dan warnanya berubah saat dicetak.',
      },
      {
        id: 'dg_t3',
        sender: 'Desainer Magang',
        title: 'Logo Klien Ketarik Gepeng',
        detail: 'Proporsi rasio logo diubah agar muat di kotak banner sempit.',
        shouldApprove: false,
        reason: 'Melanggar brand guideline — rasio logo wajib terkunci.',
      },
      {
        id: 'dg_t4',
        sender: 'Tim Sosmed',
        title: 'Carousel IG 1080×1350 Kontras Jelas',
        detail: 'Teks mudah dibaca di layar HP dan warna sesuai palet resmi.',
        shouldApprove: true,
        reason: 'Rasio ideal dan keterbacaan sangat baik.',
      },
      {
        id: 'dg_t5',
        sender: 'Marketing',
        title: 'Pakai Foto Watermark Shutterstock',
        detail: 'Ingin langsung unggah banner dengan tulisan watermark tipis di tengah.',
        shouldApprove: false,
        reason: 'Melanggar lisensi dan terlihat tidak profesional.',
      },
      {
        id: 'dg_t6',
        sender: 'Brand Team',
        title: 'Export Paket Logo SVG & PNG',
        detail: 'Menyertakan versi transparan, monokrom, dan panduan jarak aman.',
        shouldApprove: true,
        reason: 'Lengkap dan fleksibel untuk berbagai media.',
      },
      {
        id: 'dg_t7',
        sender: 'Divisi Event',
        title: 'Teks Kuning Muda di Latar Putih',
        detail: 'Judul promo hampir tak terlihat karena kontras warna terlalu rendah.',
        shouldApprove: false,
        reason: 'Gagal standar kontras dan keterbacaan.',
      },
      {
        id: 'dg_t8',
        sender: 'Tim Produk',
        title: 'Mockup Kemasan dengan Margin Aman',
        detail: 'Informasi penting berada jauh dari garis potong & lipatan dus.',
        shouldApprove: true,
        reason: 'Aman dari risiko terpotong di mesin cetak.',
      },
      {
        id: 'dg_t9',
        sender: 'Freelancer',
        title: 'Campur 6 Font Berbeda di 1 Poster',
        detail: 'Memakai 6 jenis huruf dekoratif sehingga hierarki visual kacau.',
        shouldApprove: false,
        reason: 'Maksimal 2–3 font agar tetap rapi & fokus.',
      },
    ],
    kanban: [
      { id: 'dg_k1', ticket: 'Desain Story Promo diskon rasio 9:16', tag: 'Instagram', columns: DESAIN_COLS, correctColumn: 'Sosmed' },
      { id: 'dg_k2', ticket: 'Siapkan file spanduk pameran 3×1m CMYK', tag: 'Print', columns: DESAIN_COLS, correctColumn: 'Cetak' },
      { id: 'dg_k3', ticket: 'Rapikan master vector logo SVG & monokrom', tag: 'Identity', columns: DESAIN_COLS, correctColumn: 'Brand Asset' },
      { id: 'dg_k4', ticket: 'Buat 5 slide carousel tips untuk LinkedIn', tag: 'Konten', columns: DESAIN_COLS, correctColumn: 'Sosmed' },
      { id: 'dg_k5', ticket: 'Layout brosur lipat tiga siap masuk percetakan', tag: 'Bleed 3mm', columns: DESAIN_COLS, correctColumn: 'Cetak' },
      { id: 'dg_k6', ticket: 'Susun panduan palet warna & tipografi resmi', tag: 'Guideline', columns: DESAIN_COLS, correctColumn: 'Brand Asset' },
      { id: 'dg_k7', ticket: 'Thumbnail video YouTube resolusi 1280×720', tag: 'Digital', columns: DESAIN_COLS, correctColumn: 'Sosmed' },
      { id: 'dg_k8', ticket: 'Desain kartu nama tim dengan garis potong', tag: 'Stationery', columns: DESAIN_COLS, correctColumn: 'Cetak' },
      { id: 'dg_k9', ticket: 'Buat set ikon kustom yang seragam untuk merek', tag: 'Vector', columns: DESAIN_COLS, correctColumn: 'Brand Asset' },
    ],
    spot_error: [
      {
        id: 'dg_s1',
        title: 'Checklist Rilis File Cetak',
        lines: [
          'Mode warna: CMYK',
          'Resolusi: 300 dpi',
          'Margin bleed: 3 mm',
          'Ukuran teks catatan kaki: 2 pt abu muda',
        ],
        errorIndex: 3,
        hint: 'Teks 2 pt tidak terbaca saat dicetak.',
      },
      {
        id: 'dg_s2',
        title: 'Spesifikasi Banner Digital',
        lines: [
          'Rasio Story: 9:16 vertikal',
          'Mode warna: RGB untuk layar',
          'Resolusi: 1080 × 1920 px',
          'Teks utama mepet 2 px dari tepi atas',
        ],
        errorIndex: 3,
        hint: 'Teks akan tertutup UI profil saat tayang.',
      },
      {
        id: 'dg_s3',
        title: 'Panduan Pemakaian Logo',
        lines: [
          'Jaga jarak aman di sekitar logo',
          'Gunakan versi putih pada latar gelap',
          'Tarik lebar logo 200% agar muat header',
          'Simpan master dalam format vektor',
        ],
        errorIndex: 2,
        hint: 'Logo tidak boleh didistorsi / ketarik.',
      },
      {
        id: 'dg_s4',
        title: 'Paket File Handoff Klien',
        lines: [
          'Logo_Utama_Color.svg',
          'Logo_Utama_Transparan.png',
          'FINAL_BANGET_REVISI_99_FIX.psd',
          'Brand_Guideline_v1.pdf',
        ],
        errorIndex: 2,
        hint: 'Penamaan file profesional harus rapi & jelas.',
      },
      {
        id: 'dg_s5',
        title: 'Aturan Tipografi Poster',
        lines: [
          'Judul paling besar sebagai fokus utama',
          'Padukan maksimal 2 keluarga font',
          'Beri spasi antarbaris yang lega',
          'Tulis seluruh paragraf dengan huruf kapital',
        ],
        errorIndex: 3,
        hint: 'All-caps pada paragraf panjang melelahkan mata.',
      },
      {
        id: 'dg_s6',
        title: 'Siapkan Kartu Nama',
        lines: [
          'Ukuran standar: 9 × 5.5 cm',
          'Mode warna: CMYK 300 dpi',
          'Nomor telepon: 0812-XXX-XXXX (placeholder)',
          'Semua font sudah di-convert ke outline',
        ],
        errorIndex: 2,
        hint: 'Teks placeholder lupa diganti data asli.',
      },
    ],
    sequence: [
      {
        id: 'dg_q1',
        title: 'Alur Desain Poster Kampanye',
        steps: [
          'Pahami brief & target audiens',
          'Susun sketsa & hierarki layout',
          'Cek kontras, typo & margin',
          'Minta ACC lalu ekspor file final',
        ],
      },
      {
        id: 'dg_q2',
        title: 'Alur Persiapan File Cetak',
        steps: [
          'Ubah mode warna ke CMYK',
          'Pastikan gambar 300 dpi',
          'Outline font & tambah bleed 3mm',
          'Ekspor PDF siap cetak',
        ],
      },
      {
        id: 'dg_q3',
        title: 'Alur Tangani Revisi Desain',
        steps: [
          'Rangkum seluruh poin revisi klien',
          'Konfirmasi estimasi waktu selesai',
          'Kerjakan perubahan di file terpisah',
          'Kirim preview untuk persetujuan',
        ],
      },
      {
        id: 'dg_q4',
        title: 'Alur Membuat Identitas Merek',
        steps: [
          'Riset kompetitor & karakter merek',
          'Buat moodboard & sketsa logo',
          'Digitalisasi vektor & uji warna',
          'Susun dokumen brand guideline',
        ],
      },
      {
        id: 'dg_q5',
        title: 'Alur Produksi Konten Carousel',
        steps: [
          'Pecah pesan ke 5–7 slide ringkas',
          'Rancang grid & gaya visual seragam',
          'Masukkan visual & cek keterbacaan',
          'Ekspor PNG sesuai urutan slide',
        ],
      },
      {
        id: 'dg_q6',
        title: 'Alur Serah Terima Aset Klien',
        steps: [
          'Rapikan nama folder & layer',
          'Siapkan format vektor & raster',
          'Uji buka semua file ekspor',
          'Kirim tautan unduh & catatan pakai',
        ],
      },
    ],
    boss_chat: [
      {
        id: 'dg_c1',
        senderName: 'Klien · PT Karya',
        senderRole: 'Brand Manager',
        message: 'Bisa nggak logonya dibikin lebih gede lagi dan sedikit dipepetin ke pinggir?',
        options: [
          {
            label: 'Kita jaga jarak aman logo agar tetap terbaca elegan; saya buat 2 opsi ukuran proporsional.',
            score: 100,
            reply: 'Oke, menarik juga. Kirimkan 2 opsinya ya!',
          },
          {
            label: 'Siap, saya gedein sampai memenuhi separuh poster!',
            score: 25,
            reply: 'Waduh, nanti informasi promonya ketutupan.',
          },
          {
            label: 'Selera Bapak/Ibu kurang estetik deh.',
            score: 5,
            reply: 'Tolong sampaikan saran visual dengan sopan.',
          },
        ],
      },
      {
        id: 'dg_c2',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Warna biru di slide 3 kelihatan agak gelap di layar HP saya.',
        options: [
          {
            label: 'Terima kasih infonya Pak! Saya naikkan kecerahan satu tingkat & kirim ulang 15 menit lagi.',
            score: 100,
            reply: 'Sip, responsif sekali. Terima kasih!',
          },
          {
            label: 'Coba naikkan brightness HP Bapak dulu aja.',
            score: 15,
            reply: 'Kami butuh desain tetap jelas di layar normal.',
          },
          {
            label: 'Oke saya catat buat revisi bulan depan.',
            score: 40,
            reply: 'Slide ini mau dipakai presentasi siang ini.',
          },
        ],
      },
      {
        id: 'dg_c3',
        senderName: 'Tim Cetak',
        senderRole: 'Operator Print',
        message: 'Mas/Mbak, file banner-nya masih pakai font eksternal jadi berubah saat kami buka.',
        options: [
          {
            label: 'Maaf ya, saya langsung convert semua font ke outline & kirim PDF baru sekarang.',
            score: 100,
            reply: 'Mantap, langsung aman masuk antrean cetak!',
          },
          {
            label: 'Cetak aja pakai font apa adanya yang ada di sana.',
            score: 15,
            reply: 'Layout-nya bakal berantakan dan teks geser.',
          },
          {
            label: 'Harusnya komputer percetakan dong yang install semua font.',
            score: 20,
            reply: 'Standarnya desainer wajib outline teks.',
          },
        ],
      },
      {
        id: 'dg_c4',
        senderName: 'Pak Hendra',
        senderRole: 'Manajer Nawa Corp',
        message: 'Klien minta konsep poster yang "minimalis tapi ramai & heboh".',
        options: [
          {
            label: 'Saya siapkan moodboard bersih dengan 1 aksen warna berani agar fokus tetap kuat.',
            score: 100,
            reply: 'Ide bagus, jadi lebih mudah disepakati klien.',
          },
          {
            label: 'Saya tempel semua elemen promo dan stiker biar ramai maksimal.',
            score: 20,
            reply: 'Nanti desainnya kelihatan sesak dan membingungkan.',
          },
          {
            label: 'Nggak masuk akal brief-nya, saya skip aja.',
            score: 15,
            reply: 'Tugas kita menerjemahkan brief klien jadi solusi visual.',
          },
        ],
      },
      {
        id: 'dg_c5',
        senderName: 'Tim Sosmed',
        senderRole: 'Content Lead',
        message: 'Bisa kirim versi ukuran Instagram Story dari poster feed tadi sebelum jam 16:00?',
        options: [
          {
            label: 'Bisa! Layout grid-nya saya sesuaikan ke 9:16 agar teks tetap rapi dan siap jam 15:30.',
            score: 100,
            reply: 'Terima kasih, tepat waktu buat jadwal posting!',
          },
          {
            label: 'Tinggal crop aja dari tengah kan beres.',
            score: 25,
            reply: 'Nanti teks kanan kirinya bakal kepotong.',
          },
          {
            label: 'Besok aja ya, hari ini capek banget.',
            score: 30,
            reply: 'Promo-nya mulai tayang sore ini nih.',
          },
        ],
      },
      {
        id: 'dg_c6',
        senderName: 'Klien · Kafe Lokal',
        senderRole: 'Founder',
        message: 'Boleh kirim file mentah + semua font berbayar yang dipakai ke saya?',
        options: [
          {
            label: 'File kerja & panduan bisa dikirim sesuai kontrak; untuk font berbayar, saya sertakan tautan lisensinya.',
            score: 100,
            reply: 'Jelas dan rapi. Terima kasih informasinya!',
          },
          {
            label: 'Ini saya zip semua font berbayarnya dan kirim gratis.',
            score: 20,
            reply: 'Itu berisiko melanggar lisensi pembuat font.',
          },
          {
            label: 'Nggak boleh pokoknya, rahasia perusahaan.',
            score: 35,
            reply: 'Jelaskan baik-baik sesuai kesepakatan kontrak ya.',
          },
        ],
      },
    ],
  },
};

// Backward-compatible aliases (defaults to Manajemen bank)
export const SEED_TRIAGE_ITEMS: TriageItem[] = OFFICE_CONTENT_BANKS.manajemen.triage;
export const SEED_KANBAN_ITEMS: KanbanItem[] = OFFICE_CONTENT_BANKS.manajemen.kanban;
export const SEED_SPOT_ERROR_ITEMS: SpotErrorItem[] = OFFICE_CONTENT_BANKS.manajemen.spot_error;
export const SEED_SEQUENCE_ITEMS: SequenceItem[] = OFFICE_CONTENT_BANKS.manajemen.sequence;
export const SEED_BOSS_CHAT_ITEMS: BossChatItem[] = OFFICE_CONTENT_BANKS.manajemen.boss_chat;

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

export function pickOfficeSessionEngineFromPool(
  seed: number,
  excludeEngine?: string | null,
  includeDesignBonus = false
): OfficeSessionEngineId {
  const basePool: OfficeSessionEngineId[] = includeDesignBonus
    ? [...OFFICE_MINIGAME_ENGINES, ...OFFICE_DESIGN_BONUS_ENGINES]
    : [...OFFICE_MINIGAME_ENGINES];
  const pool = excludeEngine
    ? basePool.filter((e) => e !== excludeEngine)
    : basePool;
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
