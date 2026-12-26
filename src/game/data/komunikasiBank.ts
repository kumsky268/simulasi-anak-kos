/**
 * Modular question & puzzle bank for S1 Ilmu Komunikasi & Media (majorId: 'komunikasi').
 * Tiered by semester difficulty (1 = Sem 1-2, 2 = Sem 3-5, 3 = Sem 6-8) for smooth onboarding.
 */

export interface KomunikasiDebugSnippet {
  filename: string;
  difficulty: 1 | 2 | 3;
  lines: Array<{ clean: string; buggy: string }>;
}

export interface KomunikasiFlowchartRound {
  title: string;
  difficulty: 1 | 2 | 3;
  steps: [
    { id: string; label: string; icon: 'key' | 'shield' | 'layout' | 'flame' | 'bowl' | 'check' | 'wifi' | 'book' },
    { id: string; label: string; icon: 'key' | 'shield' | 'layout' | 'flame' | 'bowl' | 'check' | 'wifi' | 'book' },
    { id: string; label: string; icon: 'key' | 'shield' | 'layout' | 'flame' | 'bowl' | 'check' | 'wifi' | 'book' },
  ];
  distractors: [
    { id: string; label: string; icon: 'key' | 'shield' | 'layout' | 'flame' | 'bowl' | 'check' | 'wifi' | 'book'; distractor: true },
    { id: string; label: string; icon: 'key' | 'shield' | 'layout' | 'flame' | 'bowl' | 'check' | 'wifi' | 'book'; distractor: true },
    { id: string; label: string; icon: 'key' | 'shield' | 'layout' | 'flame' | 'bowl' | 'check' | 'wifi' | 'book'; distractor: true },
  ];
}

export interface KomunikasiNoteTopic {
  topicTitle: string;
  boardHeader: string;
  difficulty: 1 | 2 | 3;
  cards: Array<{ id: string; label: string; correct: boolean; emoji: string }>;
}

export const KOMUNIKASI_MODE_META = {
  debug: {
    title: 'Komunikasi: Sunting Naskah & Pers',
    dayLabel: 'Senin',
    subject: 'Editorial · 3 Naskah',
    baseTimer: 38,
    ctaLabel: 'Selesai Sunting!',
    promptHeadline: 'Temukan Typo & Fakta Janggal di Naskah Media!',
  },
  flowchart: {
    title: 'Komunikasi: Alur Produksi Konten',
    dayLabel: 'Selasa',
    subject: 'Produksi Media · 3 Ronde',
    baseTimer: 40,
    ctaLabel: 'Selesai Susun!',
    promptHeadline: 'Susun Alur Produksi & Hindari Kesalahan PR!',
  },
  cable: {
    title: 'Komunikasi: Jalur Siaran Studio',
    dayLabel: 'Rabu',
    subject: 'Broadcasting · 2 Jalur Studio',
    baseTimer: 46,
    ctaLabel: 'Selesai Siaran!',
    promptHeadline: 'Hubungkan Sinyal Studio ke Pemancar Siaran!',
  },
  notes: {
    title: 'Komunikasi: Rangkum Brief Media',
    dayLabel: 'Kamis',
    subject: 'Rangkuman PR · 3 Topik',
    baseTimer: 36,
    ctaLabel: 'Selesai Rangkum!',
    promptHeadline: 'Pilih 3 Poin Brief Komunikasi yang Tepat!',
  },
} as const;

export const KOMUNIKASI_DEBUG_SNIPPETS: KomunikasiDebugSnippet[] = [
  {
    filename: 'berita_kampus.txt',
    difficulty: 1,
    lines: [
      { clean: 'Judul: Festival Musik Kampus', buggy: 'Judl: Festifal Muzik Kampuz' },
      { clean: 'Lokasi: Aula Nawasena', buggy: 'Lokasi: Planet Mars' },
      { clean: 'Tanggal: Sabtu, 19:00 WIB', buggy: 'Tanggal: Sabtu, 99:00 WIB' },
      { clean: 'Tiket: Gratis untuk Mahasiswa', buggy: 'Tiket: Rp999.000.000' },
      { clean: 'Narasumber: Ketua BEM', buggy: 'Narazumber: Kucing Oyen' },
      { clean: 'Reporter: Divisi Pers', buggy: 'Reproter: Divizi Perz' },
    ],
  },
  {
    filename: 'caption_ig_kafe.txt',
    difficulty: 1,
    lines: [
      { clean: 'Tema: Promo Kopi Pagi', buggy: 'Tmea: Pr0mo Kopi Pagii' },
      { clean: 'Jam Promo: 07:00 - 10:00', buggy: 'Jam Promo: 25:00 - 30:00' },
      { clean: 'Call to Action: Yuk Mampir!', buggy: 'Call to Action: Jangan Beli!' },
      { clean: 'Hashtag: #KopiSenjaKampus', buggy: 'Hashtag: #Error404NotFound' },
      { clean: 'Format: Reels 30 Detik', buggy: 'Format: Reels 300 Jam' },
      { clean: 'Admin: Tim Sosial Media', buggy: 'Admn: Tim Zozial Medya' },
    ],
  },
  {
    filename: 'siaran_pers_pr.txt',
    difficulty: 2,
    lines: [
      { clean: 'Rilis: Peluncuran Beasiswa', buggy: 'Riliz: Peluncuran Beazizwa' },
      { clean: 'Kuota: 50 Mahasiswa Aktif', buggy: 'Kuota: -50 Mahasiswa Aktif' },
      { clean: 'Kontak Pers: humas@kampus.id', buggy: 'Kontak Pers: tidak_ada_email' },
      { clean: 'Batas Daftar: 30 Bulan Ini', buggy: 'Batas Daftar: 99 Februari' },
      { clean: 'Status: Siap Terbit Resmi', buggy: 'Statuz: Jangan Diterbitkan' },
      { clean: 'Disetujui: Kepala Humas', buggy: 'Disetjui: Kepala Humaz' },
    ],
  },
  {
    filename: 'naskah_podcast.txt',
    difficulty: 3,
    lines: [
      { clean: 'Episode 12: Hidup Anak Kos', buggy: 'Epizode 12: Hidup Anak Koz' },
      { clean: 'Durasi: 25 Menit Santai', buggy: 'Durasi: 0.02 Detik Santai' },
      { clean: 'Bintang Tamu: Alumni Kreatif', buggy: 'Bintang Tamu: Mic Rusak' },
      { clean: 'Segmen 1: Tips Bagi Waktu', buggy: 'Zegmen 1: Tips Telat Kelas' },
      { clean: 'Audio: Stereo 48kHz Jernih', buggy: 'Audio: Bisu Tanpa Suara' },
      { clean: 'Penutup: Terima Kasih!', buggy: 'Penutp: Terma Kazih!' },
    ],
  },
];

export const KOMUNIKASI_FLOWCHART_POOL: KomunikasiFlowchartRound[] = [
  {
    title: 'Alur: Buat Konten Reels Kampus',
    difficulty: 1,
    steps: [
      { id: 'k_ide', label: 'Tentukan Ide & Skrip Singkat', icon: 'book' },
      { id: 'k_rekam', label: 'Rekam & Edit Video', icon: 'layout' },
      { id: 'k_upload', label: 'Unggah & Cek Komentar', icon: 'check' },
    ],
    distractors: [
      { id: 'kd_hapus', label: 'Hapus Video Sebelum Upload', icon: 'flame', distractor: true },
      { id: 'kd_blur', label: 'Matikan Kamera Saat Rekam', icon: 'key', distractor: true },
      { id: 'kd_tidur', label: 'Lupa Kasih Caption', icon: 'bowl', distractor: true },
    ],
  },
  {
    title: 'Alur: Liputan Berita Kampus',
    difficulty: 1,
    steps: [
      { id: 'k_wwc', label: 'Wawancara Narasumber', icon: 'wifi' },
      { id: 'k_tulis', label: 'Tulis Berita 5W+1H', icon: 'book' },
      { id: 'k_terbit', label: 'Sunting & Terbitkan', icon: 'check' },
    ],
    distractors: [
      { id: 'kd_hoax', label: 'Sebar Rumor Tanpa Cek', icon: 'flame', distractor: true },
      { id: 'kd_skip', label: 'Salah Tulis Nama Sumber', icon: 'key', distractor: true },
      { id: 'kd_makan', label: 'Makan Siang Dulu 3 Jam', icon: 'bowl', distractor: true },
    ],
  },
  {
    title: 'Alur: Siaran Podcast Studio',
    difficulty: 2,
    steps: [
      { id: 'k_brief', label: 'Briefing Tamu & Cek Mic', icon: 'shield' },
      { id: 'k_live', label: 'Rekam Obrolan Studio', icon: 'wifi' },
      { id: 'k_mix', label: 'Mixing Audio & Rilis', icon: 'check' },
    ],
    distractors: [
      { id: 'kd_mute', label: 'Biarkan Mic di-Mute', icon: 'flame', distractor: true },
      { id: 'kd_cabut', label: 'Cabut Kabel Listrik Studio', icon: 'key', distractor: true },
      { id: 'kd_noise', label: 'Rekam di Pinggir Jalan', icon: 'bowl', distractor: true },
    ],
  },
  {
    title: 'Alur: Tangani Krisis PR',
    difficulty: 3,
    steps: [
      { id: 'k_verif', label: 'Verifikasi Fakta Internal', icon: 'shield' },
      { id: 'k_klarif', label: 'Rilis Pernyataan Resmi', icon: 'book' },
      { id: 'k_pantau', label: 'Pantau Sentimen Publik', icon: 'check' },
    ],
    distractors: [
      { id: 'kd_debat', label: 'Debat Emosi di Komentar', icon: 'flame', distractor: true },
      { id: 'kd_diam', label: 'Hapus Akun Resmi', icon: 'key', distractor: true },
      { id: 'kd_salah', label: 'Salahkan Netizen', icon: 'bowl', distractor: true },
    ],
  },
];

export const KOMUNIKASI_NOTES_TOPICS: KomunikasiNoteTopic[] = [
  {
    topicTitle: 'Dasar Jurnalistik Kampus',
    boardHeader: 'BRIEF MEDIA: JURNALISTIK',
    difficulty: 1,
    cards: [
      { id: 'kj_5w', label: 'Unsur 5W + 1H', correct: true, emoji: '📰' },
      { id: 'kj_fakta', label: 'Verifikasi Fakta', correct: true, emoji: '✅' },
      { id: 'kj_nara', label: 'Kutipan Narasumber', correct: true, emoji: '🎙️' },
      { id: 'kj_d1', label: 'Mie Instan Kuah', correct: false, emoji: '🍜' },
      { id: 'kj_d2', label: 'Sandal Tertukar', correct: false, emoji: '🩴' },
      { id: 'kj_d3', label: 'Tidur Siang', correct: false, emoji: '😴' },
      { id: 'kj_d4', label: 'Cuci Baju Besok', correct: false, emoji: '🧺' },
      { id: 'kj_d5', label: 'Token Listrik Bunyi', correct: false, emoji: '⚡' },
      { id: 'kj_d6', label: 'Gorengan Dingin', correct: false, emoji: '🥟' },
    ],
  },
  {
    topicTitle: 'Strategi Media Sosial',
    boardHeader: 'BRIEF MEDIA: SOSIAL MEDIA',
    difficulty: 1,
    cards: [
      { id: 'ks_hook', label: 'Hook 3 Detik Awal', correct: true, emoji: '🎬' },
      { id: 'ks_cta', label: 'Call to Action', correct: true, emoji: '📣' },
      { id: 'ks_cal', label: 'Kalender Konten', correct: true, emoji: '📅' },
      { id: 'ks_d1', label: 'Lupa Cas HP', correct: false, emoji: '🔋' },
      { id: 'ks_d2', label: 'Antre Warteg', correct: false, emoji: '🍛' },
      { id: 'ks_d3', label: 'Kipas Angin Rusak', correct: false, emoji: '🌀' },
      { id: 'ks_d4', label: 'Hujan Deras Sore', correct: false, emoji: '🌧️' },
      { id: 'ks_d5', label: 'Kunci Motor Hilang', correct: false, emoji: '🛵' },
      { id: 'ks_d6', label: 'Telat Bangun', correct: false, emoji: '⏰' },
    ],
  },
  {
    topicTitle: 'Public Relations & Citra',
    boardHeader: 'BRIEF MEDIA: PUBLIC RELATIONS',
    difficulty: 2,
    cards: [
      { id: 'kp_press', label: 'Press Release', correct: true, emoji: '📄' },
      { id: 'kp_citra', label: 'Reputasi Brand', correct: true, emoji: '🌟' },
      { id: 'kp_media', label: 'Relasi Jurnalis', correct: true, emoji: '🤝' },
      { id: 'kp_d1', label: 'Kabel LAN Putus', correct: false, emoji: '🔌' },
      { id: 'kp_d2', label: 'Nunggak Kos', correct: false, emoji: '💸' },
      { id: 'kp_d3', label: 'Mabar Malam', correct: false, emoji: '🎮' },
      { id: 'kp_d4', label: 'Beli Kasur Baru', correct: false, emoji: '🛏️' },
      { id: 'kp_d5', label: 'Es Teh Tumpah', correct: false, emoji: '🧋' },
      { id: 'kp_d6', label: 'WiFi Kos Lemot', correct: false, emoji: '📡' },
    ],
  },
  {
    topicTitle: 'Riset Audiens & Media',
    boardHeader: 'BRIEF MEDIA: RISET AUDIENS',
    difficulty: 3,
    cards: [
      { id: 'kr_seg', label: 'Segmentasi Audiens', correct: true, emoji: '🎯' },
      { id: 'kr_sent', label: 'Analisis Sentimen', correct: true, emoji: '📊' },
      { id: 'kr_reach', label: 'Jangkauan & Reach', correct: true, emoji: '📡' },
      { id: 'kr_d1', label: 'Nonton Drakor', correct: false, emoji: '📺' },
      { id: 'kr_d2', label: 'Jemuran Kehujanan', correct: false, emoji: '👕' },
      { id: 'kr_d3', label: 'Kopi Sachet', correct: false, emoji: '☕' },
      { id: 'kr_d4', label: 'Salah Kirim Chat', correct: false, emoji: '📱' },
      { id: 'kr_d5', label: 'Kasur Busa Tipis', correct: false, emoji: '🛋️' },
      { id: 'kr_d6', label: 'Promo Ojol', correct: false, emoji: '🏍️' },
    ],
  },
];
