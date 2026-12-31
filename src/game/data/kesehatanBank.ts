/**
 * Modular theory class question & puzzle bank for S1 Ilmu Kesehatan & Keperawatan (majorId: 'kesehatan').
 * Used during Mon–Thu theory sessions with Pak Bambang in Ruang Kelas Teori before Clinic practicums.
 * Tiered by semester difficulty (1 = Sem 1-2, 2 = Sem 3-5, 3 = Sem 6-8).
 */

export interface KesehatanDebugSnippet {
  filename: string;
  difficulty: 1 | 2 | 3;
  lines: Array<{ clean: string; buggy: string }>;
}

export interface KesehatanFlowchartRound {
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

export interface KesehatanNoteTopic {
  topicTitle: string;
  boardHeader: string;
  difficulty: 1 | 2 | 3;
  cards: Array<{ id: string; label: string; correct: boolean; emoji: string }>;
}

export const KESEHATAN_MODE_META = {
  debug: {
    title: 'Kesehatan: Cek Rekam Medis & SOP',
    dayLabel: 'Senin',
    subject: 'Teori Klinis · 3 Catatan',
    baseTimer: 38,
    ctaLabel: 'Selesai Cek!',
    promptHeadline: 'Temukan Data Janggal di Catatan Klinis!',
  },
  flowchart: {
    title: 'Kesehatan: Alur Asuhan Keperawatan',
    dayLabel: 'Selasa',
    subject: 'Prosedur Medis · 3 Ronde',
    baseTimer: 40,
    ctaLabel: 'Selesai Susun!',
    promptHeadline: 'Susun Urutan Tindakan & Hindari Risiko!',
  },
  cable: {
    title: 'Kesehatan: Jalur Oksigen & Steril',
    dayLabel: 'Rabu',
    subject: 'Logistik Klinis · 2 Jalur',
    baseTimer: 46,
    ctaLabel: 'Selesai Sambung!',
    promptHeadline: 'Hubungkan Jalur Steril ke Ruang Tindakan!',
  },
  notes: {
    title: 'Kesehatan: Ringkasan Anatomi & Obat',
    dayLabel: 'Kamis',
    subject: 'Teori Nakes · 3 Topik',
    baseTimer: 36,
    ctaLabel: 'Selesai Catat!',
    promptHeadline: 'Pilih 3 Poin Medis yang Tepat & Aman!',
  },
} as const;

export const KESEHATAN_DEBUG_SNIPPETS: KesehatanDebugSnippet[] = [
  {
    filename: 'catatan_tanda_vital.txt',
    difficulty: 1,
    lines: [
      { clean: 'Pasien: Mahasiswa Kos (20 th)', buggy: 'Pasien: Kucing Oyen (200 th)' },
      { clean: 'Suhu Tubuh: 36.7 °C (Normal)', buggy: 'Suhu Tubuh: 98.5 °C (Normal)' },
      { clean: 'Tekanan Darah: 118/76 mmHg', buggy: 'Tekanan Darah: 990/10 mmHg' },
      { clean: 'Denyut Nadi: 78 kali/menit', buggy: 'Denyut Nadi: 5 kali/menit' },
      { clean: 'Status: Sadar & Kooperatif', buggy: 'Statuz: Tidur Tanpa Dicek' },
      { clean: 'Anjuran: Istirahat & Minum Air', buggy: 'Anjuran: Begadang 3 Hari' },
    ],
  },
  {
    filename: 'sop_cuci_tangan_who.txt',
    difficulty: 1,
    lines: [
      { clean: 'Langkah 1: Basahi Tangan Bersih', buggy: 'Langkah 1: Lap Pakai Kain Kotor' },
      { clean: 'Durasi Sabun: 40–60 Detik', buggy: 'Durasi Sabun: 0.2 Detik Saja' },
      { clean: 'Area: Telapak, Punggung & Sela', buggy: 'Area: Ujung Kuku Kiri Saja' },
      { clean: 'Bilas: Air Mengalir Bersih', buggy: 'Bilas: Air Bekas Pel Lantai' },
      { clean: 'Keringkan: Tisu Sekali Pakai', buggy: 'Keringkan: Langsung Pegang Luka' },
      { clean: 'Tujuan: Cegah Infeksi Silang', buggy: 'Tujuan: Tambah Kuman Klinik' },
    ],
  },
  {
    filename: 'lembar_resep_dasar.txt',
    difficulty: 2,
    lines: [
      { clean: 'Obat: Parasetamol 500 mg', buggy: 'Obat: Parasetamol 50.000 mg' },
      { clean: 'Aturan: 3× Sehari Setelah Makan', buggy: 'Aturan: 20× Sekali Telan' },
      { clean: 'Riwayat Alergi: Tidak Ada', buggy: 'Riwayat Alergi: Tidak Ditanya' },
      { clean: 'Verifikasi: Cek Nama & Dosis', buggy: 'Verifikasi: Tebak Saja Dosisnya' },
      { clean: 'Penyimpanan: Sejuk & Kering', buggy: 'Penyimpanan: Di Atas Kompor' },
      { clean: 'Paraf: Pemeriksaan Apoteker', buggy: 'Paraf: Tanpa Tanda Tangan' },
    ],
  },
  {
    filename: 'form_triase_igd.txt',
    difficulty: 3,
    lines: [
      { clean: 'Prioritas Merah: Gawat Darurat', buggy: 'Prioritas Merah: Antre Terakhir' },
      { clean: 'Prioritas Kuning: Mendesak', buggy: 'Prioritas Kuning: Suruh Pulang' },
      { clean: 'Prioritas Hijau: Cedera Ringan', buggy: 'Prioritas Hijau: Langsung ICU' },
      { clean: 'Cek Jalan Napas: Airway Clear', buggy: 'Cek Jalan Napas: Dilewati' },
      { clean: 'Saturasi O2: 98% (Stabil)', buggy: 'Saturasi O2: 180% (Stabil)' },
      { clean: 'Serah Terima: Dokter Jaga IGD', buggy: 'Serah Terima: Tanpa Laporan' },
    ],
  },
];

export const KESEHATAN_FLOWCHART_POOL: KesehatanFlowchartRound[] = [
  {
    title: 'Alur: Pemeriksaan Tanda Vital Dasar',
    difficulty: 1,
    steps: [
      { id: 'h_cuci', label: 'Cuci Tangan & Sapa Pasien', icon: 'shield' },
      { id: 'h_ukur', label: 'Ukur Suhu, Nadi & Tensi', icon: 'layout' },
      { id: 'h_catat', label: 'Catat Hasil di Rekam Medis', icon: 'check' },
    ],
    distractors: [
      { id: 'hd_skip', label: 'Tebak Tensi Tanpa Manset', icon: 'flame', distractor: true },
      { id: 'hd_lupa', label: 'Langsung Tinggalkan Ruang', icon: 'bowl', distractor: true },
      { id: 'hd_hp', label: 'Main HP Saat Ukur Nadi', icon: 'wifi', distractor: true },
    ],
  },
  {
    title: 'Alur: Penanganan Luka Lecet Ringan',
    difficulty: 1,
    steps: [
      { id: 'h_sarung', label: 'Pakai Sarung Tangan Steril', icon: 'shield' },
      { id: 'h_bilas', label: 'Bersihkan Luka dengan NaCl', icon: 'layout' },
      { id: 'h_balut', label: 'Tutup Kasa Steril & Edukasi', icon: 'check' },
    ],
    distractors: [
      { id: 'hd_tiup', label: 'Tiup Luka Biar Cepat Kering', icon: 'flame', distractor: true },
      { id: 'hd_kotor', label: 'Tempel Kain Bekas Tanpa Cuci', icon: 'bowl', distractor: true },
      { id: 'hd_diam', label: 'Biarkan Terbuka Kena Debu', icon: 'book', distractor: true },
    ],
  },
  {
    title: 'Alur: Prinsip 6 Benar Pemberian Obat',
    difficulty: 2,
    steps: [
      { id: 'h_ident', label: 'Cocokkan Identitas & Alergi', icon: 'key' },
      { id: 'h_dosis', label: 'Cek Nama, Dosis & Waktu Obat', icon: 'book' },
      { id: 'h_beri', label: 'Berikan & Dokumentasikan', icon: 'check' },
    ],
    distractors: [
      { id: 'hd_ganda', label: 'Gandakan Dosis Biar Cepat', icon: 'flame', distractor: true },
      { id: 'hd_tukar', label: 'Tukar Obat Tanpa Resep', icon: 'bowl', distractor: true },
      { id: 'hd_label', label: 'Abaikan Label Kedaluwarsa', icon: 'wifi', distractor: true },
    ],
  },
  {
    title: 'Alur: Respon Awal Henti Jantung (BLS)',
    difficulty: 3,
    steps: [
      { id: 'h_aman', label: 'Pastikan Lokasi Aman & Cek Respon', icon: 'shield' },
      { id: 'h_panggil', label: 'Panggil Bantuan Darurat / IGD', icon: 'wifi' },
      { id: 'h_cpr', label: 'Mulai Kompresi Dada 100–120/mnt', icon: 'check' },
    ],
    distractors: [
      { id: 'hd_tunggu', label: 'Tunggu 15 Menit Tanpa Aksi', icon: 'flame', distractor: true },
      { id: 'hd_minum', label: 'Paksa Minum Air Saat Pingsan', icon: 'bowl', distractor: true },
      { id: 'hd_foto', label: 'Rekam Video Dulu Sebelum Tolong', icon: 'layout', distractor: true },
    ],
  },
];

export const KESEHATAN_NOTES_TOPICS: KesehatanNoteTopic[] = [
  {
    topicTitle: 'Anatomi & Tanda Vital Normal',
    boardHeader: 'Catat 3 parameter klinis yang benar:',
    difficulty: 1,
    cards: [
      { id: 'kn1', label: 'Suhu normal ~36.5–37.5 °C', correct: true, emoji: '🌡️' },
      { id: 'kn2', label: 'Nadi dewasa 60–100 bpm', correct: true, emoji: '💓' },
      { id: 'kn3', label: 'Tensi ideal ~120/80 mmHg', correct: true, emoji: '🩺' },
      { id: 'kn4', label: 'Suhu 45 °C dianggap sejuk', correct: false, emoji: '🔥' },
      { id: 'kn5', label: 'Tensi diukur di ujung sepatu', correct: false, emoji: '👟' },
      { id: 'kn6', label: 'Nadi dihitung saat tidur saja', correct: false, emoji: '💤' },
    ],
  },
  {
    topicTitle: 'Etika & Komunikasi Terapeutik',
    boardHeader: 'Pilih 3 sikap perawat yang tepat:',
    difficulty: 2,
    cards: [
      { id: 'kn7', label: 'Dengarkan keluhan dengan empati', correct: true, emoji: '🤝' },
      { id: 'kn8', label: 'Jaga privasi rekam medis pasien', correct: true, emoji: '🔒' },
      { id: 'kn9', label: 'Jelaskan tindakan dengan jelas', correct: true, emoji: '📋' },
      { id: 'kn10', label: 'Ceritakan data pasien di medsos', correct: false, emoji: '📱' },
      { id: 'kn11', label: 'Marahi pasien saat bertanya', correct: false, emoji: '💢' },
      { id: 'kn12', label: 'Abaikan keluhan nyeri pasien', correct: false, emoji: '🙈' },
    ],
  },
  {
    topicTitle: 'Keselamatan Pasien & Farmakologi',
    boardHeader: 'Ambil 3 kaidah keselamatan klinis:',
    difficulty: 3,
    cards: [
      { id: 'kn13', label: 'Cek tanggal kedaluwarsa obat', correct: true, emoji: '💊' },
      { id: 'kn14', label: 'Hitung dosis sesuai berat badan', correct: true, emoji: '⚖️' },
      { id: 'kn15', label: 'Tanyakan riwayat alergi obat', correct: true, emoji: '🩺' },
      { id: 'kn16', label: 'Campur semua sirup jadi satu', correct: false, emoji: '🧪' },
      { id: 'kn17', label: 'Buang jarum sembarangan', correct: false, emoji: '⚠️' },
      { id: 'kn18', label: 'Berikan antibiotik tanpa indikasi', correct: false, emoji: '🚫' },
    ],
  },
];
