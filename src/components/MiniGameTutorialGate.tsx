import { useState, type ReactNode } from 'react';
import { HelpCircle, Play, Sparkles } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';

export type MiniGameTutorialId =
  | 'kuliah_it_debug'
  | 'kuliah_it_flowchart'
  | 'kuliah_it_cable'
  | 'kuliah_it_notes'
  | 'kuliah_mnj_debug'
  | 'kuliah_mnj_flowchart'
  | 'kuliah_mnj_cable'
  | 'kuliah_mnj_notes'
  | 'kuliah_kom_debug'
  | 'kuliah_kom_flowchart'
  | 'kuliah_kom_cable'
  | 'kuliah_kom_notes'
  | 'kuliah_kes_debug'
  | 'kuliah_kes_flowchart'
  | 'kuliah_kes_cable'
  | 'kuliah_kes_notes'
  | 'barista'
  | 'warkop'
  | 'ojol'
  | 'study'
  | 'project_work'
  | 'boga_kuliah'
  | 'boga_kerja'
  | 'seni_kuliah'
  | 'seni_kerja'
  | 'boga_kontrol_api'
  | 'boga_plating_resep'
  | 'boga_potong_bahan'
  | 'boga_racik_bumbu'
  | 'boga_kantin_nawa'
  | 'boga_kafe_senja'
  | 'seni_racik_pigmen'
  | 'seni_jiplak_sketsa'
  | 'seni_komposisi_grid'
  | 'seni_harmoni_warna'
  | 'office_triage'
  | 'office_kanban'
  | 'office_spot_error'
  | 'office_sequence'
  | 'office_boss_chat';

interface TutorialDef {
  badge: string;
  emoji: string;
  title: string;
  steps: string[];
  tip: string;
}

export const MINIGAME_TUTORIALS: Record<MiniGameTutorialId, TutorialDef> = {
  kuliah_it_debug: {
    badge: 'Kuliah IT · Senin',
    emoji: '🐞',
    title: 'Cara Main: Cari Bug Kode',
    steps: [
      'Baca tiap baris kode di layar dengan cepat.',
      'Ketuk baris yang tampak salah ketik / bug hingga berubah hijau.',
      'Selesaikan semua bug di 3 file sebelum waktu habis!',
    ],
    tip: 'Salah ketuk hanya memotong -1 detik (Semester 1–6). Ikuti kilatan radar untuk petunjuk!',
  },
  kuliah_it_flowchart: {
    badge: 'Kuliah IT · Selasa',
    emoji: '🔀',
    title: 'Cara Main: Susun Flowchart',
    steps: [
      'Lihat judul algoritma yang diminta di atas.',
      'Ketuk kartu langkah secara berurutan dari Awal → Akhir.',
      'Hindari kartu pengecoh yang tidak berhubungan!',
    ],
    tip: 'Urutan tepat tanpa salah menaikkan peluang dapat Grade A (IPK 4.00).',
  },
  kuliah_it_cable: {
    badge: 'Kuliah IT · Rabu',
    emoji: '🔌',
    title: 'Cara Main: Sambung Kabel 4×4',
    steps: [
      'Ketuk petak kabel untuk memutarnya 90°.',
      'Hubungkan jalur dari Router sampai ke Laptop.',
      'Hati-hati jangan sampai mengarah ke petak korslet!',
    ],
    tip: 'Ikuti cahaya biru di dalam kabel untuk melihat arah arus yang sudah tersambung.',
  },
  kuliah_it_notes: {
    badge: 'Kuliah IT · Kamis',
    emoji: '📝',
    title: 'Cara Main: Catat Poin Kuliah',
    steps: [
      'Perhatikan topik materi di atas papan.',
      'Ketuk 3 kartu poin yang benar-benar sesuai topik.',
      'Setiap kali benar, posisi kartu akan diacak ulang!',
    ],
    tip: 'Fokus pada kata kunci teknis, abaikan kartu distraksi kehidupan kos.',
  },
  kuliah_mnj_debug: {
    badge: 'Kuliah Manajemen · Senin',
    emoji: '📋',
    title: 'Cara Main: Cek Laporan & Proposal',
    steps: [
      'Periksa tiap baris dokumen proposal / laporan kas.',
      'Ketuk baris yang berisi typo atau angka janggal (mis. diskon 999%).',
      'Selesaikan semua kesalahan di 3 dokumen sebelum waktu habis!',
    ],
    tip: 'Salah ketuk hanya mengurangi waktu -1 detik. Santai tapi teliti ya!',
  },
  kuliah_mnj_flowchart: {
    badge: 'Kuliah Manajemen · Selasa',
    emoji: '📈',
    title: 'Cara Main: Alur Kampanye Marketing',
    steps: [
      'Lihat judul strategi bisnis yang diminta.',
      'Ketuk kartu langkah secara berurutan dari Riset → Eksekusi → Evaluasi.',
      'Hindari kartu langkah keliru yang merugikan usaha!',
    ],
    tip: 'Makin sedikit salah pilih, makin tinggi nilai IPS & IPK semester.',
  },
  kuliah_mnj_cable: {
    badge: 'Kuliah Manajemen · Rabu',
    emoji: '🚚',
    title: 'Cara Main: Saluran Distribusi Tim',
    steps: [
      'Ketuk petak jalur untuk memutar arah distribusi 90°.',
      'Sambungkan alur dari sumber sampai ke tujuan akhir.',
      'Hindari simpul yang menghambat / korslet!',
    ],
    tip: 'Ikuti jalur yang menyala agar lebih cepat menemukan sambungan.',
  },
  kuliah_mnj_notes: {
    badge: 'Kuliah Manajemen · Kamis',
    emoji: '💡',
    title: 'Cara Main: Rangkum Rapat Bisnis',
    steps: [
      'Perhatikan topik rapat bisnis di papan atas.',
      'Ketuk 3 kartu poin bisnis yang relevan.',
      'Setelah tiap pilihan benar, posisi kartu diacak ulang!',
    ],
    tip: 'Abaikan kartu aktivitas santai di luar topik rapat.',
  },
  kuliah_kom_debug: {
    badge: 'Kuliah Komunikasi · Senin',
    emoji: '📰',
    title: 'Cara Main: Sunting Naskah & Pers',
    steps: [
      'Periksa tiap baris naskah berita, caption, atau siaran pers.',
      'Ketuk baris yang berisi typo atau fakta janggal (mis. lokasi Planet Mars).',
      'Selesaikan semua koreksi naskah sebelum waktu habis!',
    ],
    tip: 'Salah ketuk hanya mengurangi waktu -1 detik. Santai tapi teliti ya!',
  },
  kuliah_kom_flowchart: {
    badge: 'Kuliah Komunikasi · Selasa',
    emoji: '🎬',
    title: 'Cara Main: Alur Produksi Konten',
    steps: [
      'Lihat judul proyek konten / PR yang diminta di atas.',
      'Ketuk kartu langkah secara berurutan dari Ide/Riset → Produksi → Rilis.',
      'Hindari kartu kesalahan PR yang merugikan!',
    ],
    tip: 'Urutan tepat tanpa salah menaikkan nilai IPS & IPK semester.',
  },
  kuliah_kom_cable: {
    badge: 'Kuliah Komunikasi · Rabu',
    emoji: '📡',
    title: 'Cara Main: Jalur Siaran Studio',
    steps: [
      'Ketuk petak jalur kabel untuk memutarnya 90°.',
      'Hubungkan sinyal dari Studio sampai ke Pemancar Siaran.',
      'Hindari petak korslet agar siaran lancar!',
    ],
    tip: 'Ikuti cahaya yang menyala agar cepat menemukan sambungan.',
  },
  kuliah_kom_notes: {
    badge: 'Kuliah Komunikasi · Kamis',
    emoji: '🎙️',
    title: 'Cara Main: Rangkum Brief Media',
    steps: [
      'Perhatikan topik brief komunikasi di papan atas.',
      'Ketuk 3 kartu poin media & PR yang relevan.',
      'Abaikan kartu distraksi kehidupan kos!',
    ],
    tip: 'Fokus pada istilah jurnalistik, konten, dan relasi publik.',
  },
  kuliah_kes_debug: {
    badge: 'Kuliah Kesehatan · Senin',
    emoji: '🩺',
    title: 'Cara Main: Cek Rekam Medis & SOP',
    steps: [
      'Periksa tiap baris catatan tanda vital, SOP cuci tangan, atau resep.',
      'Ketuk baris yang berisi data janggal atau melanggar keselamatan pasien.',
      'Selesaikan seluruh pemeriksaan sebelum waktu kelas habis!',
    ],
    tip: 'Teliti membaca angka suhu, tensi, dan dosis—salah ketuk hanya mengurangi -1 detik.',
  },
  kuliah_kes_flowchart: {
    badge: 'Kuliah Kesehatan · Selasa',
    emoji: '🏥',
    title: 'Cara Main: Alur Asuhan Keperawatan',
    steps: [
      'Baca judul prosedur klinis yang diminta di atas.',
      'Ketuk kartu tindakan secara berurutan dari Awal → Tindakan → Dokumentasi.',
      'Hindari kartu langkah berisiko yang membahayakan pasien!',
    ],
    tip: 'Urutan prosedur yang tepat menaikkan nilai IPS & IPK semester.',
  },
  kuliah_kes_cable: {
    badge: 'Kuliah Kesehatan · Rabu',
    emoji: '🫁',
    title: 'Cara Main: Jalur Oksigen & Steril',
    steps: [
      'Ketuk petak pipa/jalur untuk memutarnya 90°.',
      'Hubungkan suplai steril dari sumber sampai ke ruang tindakan.',
      'Hindari petak rusak agar pasokan tetap aman!',
    ],
    tip: 'Ikuti cahaya jalur yang tersambung untuk mempercepat koneksi.',
  },
  kuliah_kes_notes: {
    badge: 'Kuliah Kesehatan · Kamis',
    emoji: '💊',
    title: 'Cara Main: Ringkasan Anatomi & Obat',
    steps: [
      'Perhatikan topik teori kesehatan di papan atas.',
      'Ketuk 3 kartu poin medis yang benar dan aman.',
      'Abaikan kartu kebiasaan keliru atau mitos yang menyesatkan!',
    ],
    tip: 'Ingat parameter tanda vital normal & prinsip 6 Benar keselamatan obat.',
  },
  barista: {
    badge: 'Part-Time Kafe',
    emoji: '☕',
    title: 'Cara Main: Shift Barista',
    steps: [
      'Lihat kartu pesanan pelanggan di atas (urutan bahan dari kiri ke kanan).',
      'Ketuk 3 tombol bahan sesuai urutan lalu tekan Sajikan sebelum 45 detik habis.',
      'Mulai pesanan #2 (Jam Sibuk), posisi bahan diacak tiap klik—salah bahan memotong -1 detik.',
    ],
    tip: 'Layani minimal 6 gelas untuk Grade A! Setelah tombol diacak ada jeda singkat anti salah pencet.',
  },
  warkop: {
    badge: 'Part-Time Warkop',
    emoji: '🍜',
    title: 'Cara Main: Asisten Warkop',
    steps: [
      'Perhatikan kartu pesanan pelanggan Bang Den yang muncul di atas.',
      'Pilih 3 bahan sesuai urutan lalu tekan Sajikan Pesanan dalam waktu 45 detik.',
      'Mulai pesanan #2 (Mode Ramai), posisi bahan diacak tiap klik dengan jeda singkat anti misclick.',
    ],
    tip: 'Layani minimal 6 pesanan untuk Grade A. Shift Warkop menurunkan Hygiene lebih cepat.',
  },
  ojol: {
    badge: 'Sampingan · Narik Sanajek',
    emoji: '🛵',
    title: 'Cara Main: Narik Sanajek',
    steps: [
      'Pindah di antara 3 jalur aspal dengan tombol KIRI / KANAN, ketuk sisi jalan, atau tombol panah / A–D.',
      'Hindari lubang jalan, angkot, dan motor lawan arah sambil ambil koin Tip Rp hingga tujuan tercapai.',
      'Tiap tabrakan mengurangi bintang rating (★). Rating 4–5★, koin tip & cuaca hujan (+30%) menambah penghasilan!',
    ],
    tip: 'Tiap order butuh 15 Energi, memakan 45 menit, dan kuota maksimal 3 order per hari (06:00–22:00).',
  },
  study: {
    badge: 'Tugas & Skripsi',
    emoji: '💻',
    title: 'Cara Main: Sprint Ketik Tugas',
    steps: [
      'Ketuk tombol / target modul yang diminta secara berurutan.',
      'Selesaikan progres tugas sebelum waktu habis.',
      'Makin akurat & cepat, makin besar progres tugas dan bonus!',
    ],
    tip: 'Gunakan Lab Komputer kampus (tutup 22:00) jika belum punya laptop di kos.',
  },
  project_work: {
    badge: 'Kantor & Freelance',
    emoji: '💼',
    title: 'Cara Main: Sprint Proyek & Kerja',
    steps: [
      'Baca brief / masalah klien yang tampil di atas.',
      'Pilih kartu solusi yang paling tepat untuk menyelesaikannya.',
      'Tuntaskan semua brief untuk KPI tinggi & bonus gaji!',
    ],
    tip: 'Di Fase 3, nilai KPI tinggi mempercepat kenaikan jabatan & gaji Jumat.',
  },
  boga_kuliah: {
    badge: 'Lab Dapur · S1 Tata Boga',
    emoji: '🍳',
    title: 'Cara Main: Kontrol Api & Plating',
    steps: [
      'Tahap A: Tahan tombol "Panaskan" agar jarum suhu bertahan di zona hijau sampai penuh.',
      'Tahap B: Ketuk 4 elemen hidangan (Karbo, Protein, Saus, Garnish) sesuai urutan kartu pesanan.',
      'Selesaikan 3 hidangan untuk dinilai Bu Endang!',
    ],
    tip: 'Hindari zona merah (gosong) atau terlalu dingin. Akrab dengan Bu Endang memberi waktu plating ekstra.',
  },
  boga_kerja: {
    badge: 'Shift Dapur · Karier Tata Boga',
    emoji: '👨‍🍳',
    title: 'Cara Main: Shift Dapur & Katering',
    steps: [
      'Jaga api di zona hijau lebih presisi untuk hidangan pesanan pelanggan.',
      'Susun 4 elemen plating tepat urutan sebelum waktu habis.',
      'Skor tinggi di 3 pesanan memberi bonus tip besar!',
    ],
    tip: 'Rekomendasi Bu Endang (Akrab) menambah bonus bayaran setiap shift dapur.',
  },
  seni_kuliah: {
    badge: 'Studio Seni · S1 Seni & Desain',
    emoji: '🎨',
    title: 'Cara Main: Lab Racik Pigmen',
    steps: [
      'Bandingkan swatch "Warna Target" dan "Kanvas Campuran".',
      'Geser 4 slider (Merah, Kuning, Biru, Putih) sampai akurasi setinggi mungkin.',
      'Tekan "Pulaskan" untuk mengunci skor di 3 palet warna!',
    ],
    tip: 'Merah+Kuning = oranye, Kuning+Biru = hijau, Merah+Biru = ungu, Putih mencerahkan.',
  },
  seni_kerja: {
    badge: 'Komisi Desain · Karier Seni',
    emoji: '🖌️',
    title: 'Cara Main: Komisi Warna Klien',
    steps: [
      'Toleransi warna klien lebih ketat dibanding tugas kampus.',
      'Atur campuran pigmen dengan tenang hingga mendekati target.',
      'Akurasi rata-rata tinggi memberi bonus klien!',
    ],
    tip: 'Upgrade Laptop & Setup di kamar kos menambah bonus bayaran komisi remote.',
  },
  boga_kontrol_api: {
    badge: 'Lab Dapur · Kontrol Api',
    emoji: '🔥',
    title: 'Cara Main: Kontrol Api Kompor',
    steps: [
      'Tahan tombol "Panaskan" agar jarum suhu tetap di zona hijau.',
      'Lepas sebentar jika suhu mendekati zona merah (gosong).',
      'Selesaikan 3 hidangan sebelum nilai terpotong!',
    ],
    tip: 'Makin tinggi semester/jabatan, zona hijau makin sempit & api lebih cepat naik.',
  },
  boga_plating_resep: {
    badge: 'Lab Dapur · Plating Resep',
    emoji: '🍽️',
    title: 'Cara Main: Plating & Resep Juri',
    steps: [
      'Perhatikan urutan bahan pada kartu pesanan di atas.',
      'Ketuk bahan tepat sesuai urutan agar masuk ke piring SVG.',
      'Hindari bahan pengecoh dan selesaikan sebelum timer habis!',
    ],
    tip: 'Semester lanjut menambah jumlah bahan & 1–2 pengecoh.',
  },
  boga_potong_bahan: {
    badge: 'Lab Dapur · Potong Bahan',
    emoji: '🔪',
    title: 'Cara Main: Prep & Potong Bahan',
    steps: [
      'Amati garis pisau yang bergerak bolak-balik di atas talenan.',
      'Tap tombol "POTONG SEKARANG!" tepat saat berada di zona hijau.',
      'Selesaikan semua potongan di 3 bahan masakan!',
    ],
    tip: 'Tidak perlu drag — cukup tap ritme agar nyaman di layar sentuh.',
  },
  boga_racik_bumbu: {
    badge: 'Lab Dapur · Racik Bumbu',
    emoji: '🥣',
    title: 'Cara Main: Racik Bumbu & Rasa',
    steps: [
      'Baca brief rasa hidangan (Gurih Pedas, Asam Segar, Manis Legit).',
      'Geser slider bumbu mendekati keseimbangan target rasa.',
      'Tekan "Cicipi & Kunci" untuk menyimpan skor tiap ronde!',
    ],
    tip: 'Tier 2+ mengaktifkan 4 bumbu sekaligus dengan toleransi lebih ketat.',
  },
  boga_kantin_nawa: {
    badge: 'Head Chef · Kantin Nawa Corp',
    emoji: '🍳',
    title: 'Cara Main: Kantin Nawa Corp (2 Fase • Menu Harian)',
    steps: [
      'Fase 1 Persiapan (45d • Stok mulai dari 0): Isi 2 Wajan secara paralel dengan lauk mentah → begitu MATANG, drag langsung ke Etalase (+2 porsi). Sambil menunggu matang, drag bumbu dari keranjang ke Cobek, lalu tap/gesek 3x untuk mengulek sambal → drag ke Etalase (+4 stok).',
      'Refill cepat Nasi (+5) dari Rice Cooker & Minuman (+5) dari Dispenser ke Etalase. Setelah target minimal terpenuhi, klik "Buka Kantin Sekarang!" tanpa perlu menunggu timer habis.',
      'Fase 2 Lunch Rush (60d): Pelanggan datang satu per satu di jendela loket kiri. Drag Nasi, Lauk, Sambal & Minuman dari Etalase ke Nampan Rakit, lalu drag Nampan ke pelanggannya (atau ke Sampah jika salah).',
    ],
    tip: 'Menu berubah otomatis Senin–Jumat! Layani Tania & Pak Hendra (VIP) untuk Tip 2x + Afinitas, dan jaga Combo tetap menyala!',
  },
  boga_kafe_senja: {
    badge: 'Pastry & Line Cook · Kafe Kopi Senja',
    emoji: '🥐',
    title: 'Cara Main: Kafe Kopi Senja',
    steps: [
      'Klik PIRING & GELAS di bawah kiri untuk menyiapkan Nampan Rakit.',
      'Oven & Pastry: Klik menu (Croissant/Pancake/Pasta/Toast), tunggu matang di bar hijau lalu klik Ambil! dan klik topping sesuai pesanan.',
      'Mesin Kopi: Klik Seduh Espresso, lalu klik Ambil Espresso! dan klik racikan (+Es/+Susu/+Aren/+Matcha) sesuai petunjuk di bawah nama kopi.',
      'Klik SAJIKAN saat pesanan cocok (atau klik BUANG jika gosong/salah).',
    ],
    tip: 'Bon bertanda Kamera (Lia, Dinda, Jesslyn) memberi Foto Foodie: sajikan sempurna tanpa hampir gosong untuk Tip 2× + Afinitas!',
  },
  seni_racik_pigmen: {
    badge: 'Studio Seni · Racik Pigmen',
    emoji: '🎨',
    title: 'Cara Main: Lab Racik Pigmen',
    steps: [
      'Bandingkan swatch "Warna Target" dan "Kanvas Campuran".',
      'Geser 4 slider cat (Merah, Kuning, Biru, Putih) sampai mendekati target.',
      'Tekan "Pulaskan" untuk mengunci skor 3 palet warna!',
    ],
    tip: 'Semester lanjut memakai warna tersier/muted dengan akurasi lebih ketat.',
  },
  seni_jiplak_sketsa: {
    badge: 'Studio Seni · Jiplak Sketsa',
    emoji: '✏️',
    title: 'Cara Main: Jiplak Sketsa Kanvas',
    steps: [
      'Sentuh dan tarik jari/mouse di atas kanvas.',
      'Lewati titik bernomor 1 sampai akhir secara berurutan.',
      'Selesaikan semua sketsa untuk dinilai Pak Gunawan!',
    ],
    tip: 'Kanvas sudah aman dari scroll otomatis di layar sentuh iOS/Android.',
  },
  seni_komposisi_grid: {
    badge: 'Studio Seni · Komposisi Grid',
    emoji: '📐',
    title: 'Cara Main: Komposisi & Grid 3×3',
    steps: [
      'Baca brief tata letak (Subjek Utama, Judul, Cahaya, Aksen).',
      'Pilih elemen lalu ketuk slot grid 3×3 paling sesuai.',
      'Kunci komposisi sebelum waktu habis!',
    ],
    tip: 'Makin tinggi tier, makin banyak elemen & aturan komposisi.',
  },
  seni_harmoni_warna: {
    badge: 'Studio Seni · Harmoni Warna',
    emoji: '👁️',
    title: 'Cara Main: Uji Harmoni & Kontras',
    steps: [
      'Amati seluruh petak warna pada grid.',
      'Temukan 1 petak yang sedikit lebih terang dari lainnya.',
      'Selesaikan 4 ronde cepat untuk menguji kepekaan mata!',
    ],
    tip: 'Tier tinggi memperbesar grid (hingga 4×4) dengan beda nada makin halus.',
  },
  office_triage: {
    badge: 'Nawa Corp · Stempel Berkas',
    emoji: '📑',
    title: 'Cara Main: Stempel Berkas',
    steps: [
      'Periksa pengirim, isi pengajuan, dan tanda tangan pada kertas dokumen di meja.',
      'Hentakkan stempel hijau ACC jika sah & sesuai SOP, atau stempel merah TOLAK jika mencurigakan.',
    ],
    tip: 'Jawab beruntun benar untuk membangun combo & skor KPI lebih tinggi!',
  },
  office_kanban: {
    badge: 'Nawa Corp · Ban Berjalan Tiket',
    emoji: '⚙️',
    title: 'Cara Main: Ban Berjalan Tiket',
    steps: [
      'Tiket tugas akan meluncur turun di ban berjalan menuju garis merah.',
      'Ketuk 1 dari 3 keranjang kategori yang sesuai (sesuai jurusanmu) sebelum tiket jatuh!',
    ],
    tip: 'Semakin tinggi combo, kecepatan ban berjalan ikut naik — tetap fokus!',
  },
  office_spot_error: {
    badge: 'Nawa Corp · Inspeksi Glitch',
    emoji: '🖥️',
    title: 'Cara Main: Inspeksi Glitch',
    steps: [
      'Perhatikan layar monitor QC 3×3 dan scan bar waktu di atasnya.',
      'Ketuk langsung blok yang bermasalah (error/typo/anomali) sebelum scan bar habis!',
    ],
    tip: 'Cek ikon & teks di setiap baris — selalu ada tepat 1 baris atau blok yang janggal.',
  },
  office_sequence: {
    badge: 'Nawa Corp · Sambung Node Alur',
    emoji: '🔌',
    title: 'Cara Main: Sambung Node Alur',
    steps: [
      'Ada 4 node langkah kerja yang tersebar di papan sirkuit.',
      'Ketuk node secara berurutan dari langkah 1 hingga 4 agar kabel hijau menyala penuh!',
    ],
    tip: 'Urutan yang benar akan langsung tersambung kabel hijau bercahaya.',
  },
  office_boss_chat: {
    badge: 'Nawa Corp · Wasap Sprint',
    emoji: '📱',
    title: 'Cara Main: Wasap Sprint',
    steps: [
      'Pesan mendadak dari Pak Hendra atau klien masuk ke layar HP mini.',
      'Pilih 1 dari 3 balasan paling profesional sebelum bar kesabaran di atas habis!',
    ],
    tip: 'Jangan sampai keburu Read Doang — jawab cepat, tenang, dan solutif.',
  },
};

const STORAGE_PREFIX = 'sak_mg_tut_v1_';

function hasSeenTutorial(id: MiniGameTutorialId): boolean {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + id) === '1';
  } catch {
    return false;
  }
}

function markTutorialSeen(id: MiniGameTutorialId) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + id, '1');
  } catch {
    // ignore storage quota errors
  }
}

interface GateProps {
  tutorialId: MiniGameTutorialId;
  onCancel?: () => void;
  tipsClassName?: string;
  children: ReactNode;
}

/**
 * Displays a concise "Cara Main" card on the first open of any mini-game
 * (before the mini-game mounts so the timer never drains while reading),
 * plus a subtle "?" button to reopen the guide anytime.
 */
export function MiniGameTutorialGate({
  tutorialId,
  onCancel,
  tipsClassName = 'bottom-2 left-2',
  children,
}: GateProps) {
  const [showGuide, setShowGuide] = useState<boolean>(() => !hasSeenTutorial(tutorialId));
  const [startedOnce, setStartedOnce] = useState<boolean>(() => hasSeenTutorial(tutorialId));

  const def = MINIGAME_TUTORIALS[tutorialId];

  const handleDismiss = () => {
    soundFX.tap();
    markTutorialSeen(tutorialId);
    setStartedOnce(true);
    setShowGuide(false);
  };

  if (showGuide && !startedOnce) {
    return (
      <div className="sak-mg-tut flex-1 min-h-0 p-4 sm:p-5 bg-[#FBF4E7] text-[#4A2E1B] flex flex-col gap-3 max-h-[92dvh] overflow-hidden">
        <div className="sak-mg-tut-header flex items-start justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="sak-mg-tut-emoji w-11 h-11 rounded-2xl bg-[#F4E2C4] border-2 border-[#C9A276] flex items-center justify-center text-2xl shrink-0">
              {def.emoji}
            </div>
            <div className="min-w-0">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EFE0C7] text-[#7A543E]">
                {def.badge}
              </span>
              <h2 className="font-display font-bold text-base leading-tight mt-0.5">
                {def.title}
              </h2>
            </div>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onCancel();
              }}
              className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#EFE3D2] hover:bg-[#E2D1BA] text-[#6D4832] shrink-0"
            >
              Batal
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto cozy-scroll space-y-2.5 pr-0.5">
          <ol className="sak-mg-tut-steps space-y-2">
            {def.steps.map((step, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12 text-xs leading-snug"
              >
                <span className="w-5 h-5 rounded-full bg-[#C96A2B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="text-[#4A2E1B] font-medium">{step}</span>
              </li>
            ))}
          </ol>

          <div className="sak-mg-tut-tip px-3 py-2 rounded-xl bg-[#FFF4E2] border border-[#E5B87B] text-[11px] text-[#7A4416] flex items-start gap-1.5 leading-snug">
            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C96A2B]" />
            <span>{def.tip}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="sak-mg-tut-cta shrink-0 w-full h-[46px] rounded-xl bg-[#C96A2B] hover:bg-[#B45C2B] active:scale-[0.98] text-white font-display font-bold text-base shadow-md flex items-center justify-center gap-2 transition-transform"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Mulai Main!</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex flex-col min-h-0">
      {children}

      {/* Reopen guide anytime via tiny unobtrusive "?" pill */}
      <button
        type="button"
        onClick={() => {
          soundFX.tap();
          setShowGuide(true);
        }}
        title="Cara Main"
        aria-label="Buka panduan cara main"
        className={`sak-mg-tips-btn absolute z-20 px-2 py-1 rounded-full bg-[#4A2E1B]/80 hover:bg-[#4A2E1B] text-[#FFF7E8] text-[10px] font-bold flex items-center gap-1 shadow-md border border-[#F5E1C0]/40 active:scale-95 transition-transform ${tipsClassName}`}
      >
        <HelpCircle className="w-3 h-3" />
        <span>Tips</span>
      </button>

      {showGuide && (
        <div
          onClick={() => setShowGuide(false)}
          className="absolute inset-0 z-30 bg-[#1B120C]/75 backdrop-blur-[2px] flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="sak-mg-tut-modal w-full max-w-[330px] max-h-[88dvh] overflow-y-auto cozy-scroll rounded-2xl bg-[#FBF4E7] border-2 border-[#6D4832] p-4 shadow-2xl flex flex-col gap-3 text-[#4A2E1B]"
          >
            <div className="flex items-center gap-2">
              <span className="text-xl">{def.emoji}</span>
              <div>
                <p className="text-[10px] font-extrabold uppercase text-[#8C6242]">{def.badge}</p>
                <h3 className="font-display font-bold text-sm leading-tight">{def.title}</h3>
              </div>
            </div>
            <ol className="sak-mg-tut-steps space-y-1.5 text-xs">
              {def.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 leading-snug">
                  <span className="w-4 h-4 rounded-full bg-[#C96A2B] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <p className="sak-mg-tut-tip text-[11px] bg-[#FFF4E2] border border-[#E5B87B] text-[#7A4416] rounded-lg px-2.5 py-1.5 leading-snug">
              💡 {def.tip}
            </p>
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                setShowGuide(false);
              }}
              className="sak-mg-tut-cta w-full h-[38px] rounded-xl bg-[#C96A2B] hover:bg-[#B45C2B] text-white font-display font-bold text-sm"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
