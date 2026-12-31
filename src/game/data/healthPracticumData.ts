import type {
  HealthPracticumDifficulty,
  HealthPracticumGrade,
  HealthPracticumMode,
} from '../types';

/**
 * Curated fictional educational game scenarios for the 4 Ilmu Kesehatan Clinic Practicum mini-games.
 * NOTE: Strictly fictional simplified game simulation — not real medical advice.
 */

export function computePracticumGrade(score: number): HealthPracticumGrade {
  if (score >= 88) return 'A';
  if (score >= 72) return 'B';
  if (score >= 54) return 'C';
  return 'perlu_latihan';
}

export function getGradeLabel(grade: HealthPracticumGrade): string {
  switch (grade) {
    case 'A':
      return 'Grade A · Sangat Teliti!';
    case 'B':
      return 'Grade B · Baik & Sigap';
    case 'C':
      return 'Grade C · Cukup Baik';
    case 'perlu_latihan':
      return 'Perlu Latihan Lagi';
  }
}

export const PRACTICUM_ENERGY_COST: Record<HealthPracticumDifficulty, number> = {
  dasar: 6,
  menengah: 8,
  lanjut: 10,
};

export const KARIN_PRACTICUM_FEEDBACK: Record<
  HealthPracticumMode,
  Record<HealthPracticumGrade, string>
> = {
  osce: {
    A: 'Rapi dan tenang sekali! Urutan pemeriksaanmu sudah sesuai alur SOP klinik—pasien pasti merasa aman ditangani kamu.',
    B: 'Bagus! Alur pemeriksaanmu sudah runtut dan komunikatif. Tinggal sedikit lebih mantap lagi di ketelitian langkahnya ya.',
    C: 'Cukup baik untuk latihan hari ini. Ingat, kebersihan tangan dan urutan cek tanda vital selalu jadi fondasi sebelum edukasi.',
    perlu_latihan: 'Nggak apa-apa, OSCE memang butuh jam terbang! Tarik napas, pelajari ulang urutannya pelan-pelan lalu kita coba lagi ya.',
  },
  triase: {
    A: 'Insting triasemu tajam banget! Kamu sigap membedakan kasus gawat darurat dan ringan tanpa panik.',
    B: 'Kerja bagus di meja triase! Prioritas utamamu sudah tepat—sedikit latihan lagi pasti makin cepat membaca gejala.',
    C: 'Lumayan, beberapa kasus sudah pas prioritasnya. Coba perhatikan lagi tanda bahaya seperti sesak berat atau perdarahan.',
    perlu_latihan: 'Situasi IGD memang bikin deg-degan kalau baru mulai. Yuk ulangi di ritme yang nyaman sampai makin peka membaca kartu pasien!',
  },
  cpr: {
    A: 'Ritme kompresimu stabil banget di zona ideal! Konsistensi tempo seperti ini krusial dalam simulasi bantuan hidup dasar.',
    B: 'Mantap! Hampir semua ketukanmu masuk zona bagus. Jaga napas tetap tenang supaya temponya makin presisi ya.',
    C: 'Sudah mulai ketemu iramanya! Coba ikuti denyut hati dan bunyi ketukan pelan-pelan supaya tidak terlalu cepat atau lambat.',
    perlu_latihan: 'Tempo 100–120 BPM memang perlu dibiasakan dulu. Jangan menyerah—coba lagi dan rasakan ketukannya bareng-bareng!',
  },
  dosis: {
    A: 'Super teliti! Semua takaran obat dan gelas takarmu pas tanpa selisih—prinsip keselamatan pasien terjaga dengan baik.',
    B: 'Bagus dan cermat! Sebagian besar takaranmu sudah akurat. Cek ulang satuan ml dan tablet sebelum konfirmasi ya.',
    C: 'Cukup bagus, tapi di farmakologi ketelitian angka itu nomor satu. Perhatikan lagi perbandingan sediaan obat di label resep.',
    perlu_latihan: 'Hitung takaran memang gampang bikin terkecoh kalau terburu-buru. Santai saja, baca label resepnya dua kali lalu coba lagi ya!',
  },
};

/* ============================================================================
 * 1. OSCE — Urutan Pemeriksaan & Tindakan
 * ============================================================================ */

export interface OsceStepOption {
  id: string;
  label: string;
  shortHint: string;
  icon: 'greet' | 'wash' | 'vital' | 'listen' | 'educate' | 'record' | 'wrong';
  distractor?: boolean;
}

export interface OsceScenario {
  id: string;
  patientName: string;
  complaint: string;
  vitalNote: string;
  stepsByDifficulty: {
    dasar: { steps: OsceStepOption[]; distractors: OsceStepOption[]; timeSec: number };
    menengah: { steps: OsceStepOption[]; distractors: OsceStepOption[]; timeSec: number };
    lanjut: { steps: OsceStepOption[]; distractors: OsceStepOption[]; timeSec: number };
  };
}

export const OSCE_SCENARIOS: OsceScenario[] = [
  {
    id: 'osce_demam',
    patientName: 'Kak Bima (Anak Kos · 21 th)',
    complaint: 'Mengeluh badan meriang, lemas, dan demam sejak semalam habis kehujanan.',
    vitalNote: 'Fokus: Cek suhu & edukasi istirahat/cairan',
    stepsByDifficulty: {
      dasar: {
        timeSec: 60,
        steps: [
          { id: 's1', label: 'Sapa & Minta Izin Periksa', shortHint: 'Perkenalkan diri dengan ramah', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan & Ukur Suhu Tubuh', shortHint: 'Kebersihan + termometer', icon: 'vital' },
          { id: 's3', label: 'Beri Edukasi Istirahat & Minum Air', shortHint: 'Penjelasan jelas ke pasien', icon: 'educate' },
        ],
        distractors: [],
      },
      menengah: {
        timeSec: 52,
        steps: [
          { id: 's1', label: 'Sapa & Identifikasi Pasien', shortHint: 'Pastikan nama & keluhan', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan 6 Langkah', shortHint: 'Sebelum menyentuh pasien', icon: 'wash' },
          { id: 's3', label: 'Ukur Suhu & Denyut Nadi', shortHint: 'Cek tanda vital dasar', icon: 'vital' },
          { id: 's4', label: 'Edukasi Kompres Hangat & Cairan', shortHint: 'Sampaikan anjuran aman', icon: 'educate' },
        ],
        distractors: [
          { id: 'd1', label: 'Tebak Suhu Tanpa Termometer', shortHint: 'Tidak sesuai SOP', icon: 'wrong', distractor: true },
        ],
      },
      lanjut: {
        timeSec: 46,
        steps: [
          { id: 's1', label: 'Sapa & Konfirmasi Identitas', shortHint: 'Komunikasi terapeutik awal', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan & Siapkan Alat', shortHint: 'Sterilkan termometer & manset', icon: 'wash' },
          { id: 's3', label: 'Ukur Suhu, Nadi & Tensi', shortHint: 'Lengkapi tanda vital utama', icon: 'vital' },
          { id: 's4', label: 'Catat Hasil di Rekam Medis', shortHint: 'Dokumentasi akurat', icon: 'record' },
          { id: 's5', label: 'Edukasi Istirahat & Tanda Bahaya', shortHint: 'Anjurkan kontrol bila memburuk', icon: 'educate' },
        ],
        distractors: [
          { id: 'd1', label: 'Langsung Beri Obat Tanpa Cek Alergi', shortHint: 'Berisiko bagi pasien', icon: 'wrong', distractor: true },
          { id: 'd2', label: 'Abaikan Keluhan & Suruh Pulang', shortHint: 'Melanggar etika layanan', icon: 'wrong', distractor: true },
        ],
      },
    },
  },
  {
    id: 'osce_pusing',
    patientName: 'Mbak Sari (Mahasiswi · 20 th)',
    complaint: 'Merasa pusing berkunang-kunang setelah begadang nugas dan telat sarapan.',
    vitalNote: 'Fokus: Pemeriksaan tensimeter & stetoskop',
    stepsByDifficulty: {
      dasar: {
        timeSec: 60,
        steps: [
          { id: 's1', label: 'Sapa & Persilakan Duduk Rileks', shortHint: 'Tenangkan posisi pasien', icon: 'greet' },
          { id: 's2', label: 'Pasang Manset & Ukur Tensi', shortHint: 'Gunakan tensimeter & stetoskop', icon: 'listen' },
          { id: 's3', label: 'Jelaskan Hasil & Saran Pola Makan', shortHint: 'Edukasi istirahat teratur', icon: 'educate' },
        ],
        distractors: [],
      },
      menengah: {
        timeSec: 52,
        steps: [
          { id: 's1', label: 'Sapa & Jelaskan Prosedur Tensi', shortHint: 'Minta persetujuan pasien', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan & Posisikan Lengan', shortHint: 'Lengan sejajar jantung', icon: 'wash' },
          { id: 's3', label: 'Auskultasi Stetoskop & Baca Tensi', shortHint: 'Catat sistolik & diastolik', icon: 'listen' },
          { id: 's4', label: 'Edukasi Makan Teratur & Tidur Cukup', shortHint: 'Rangkum hasil dengan empati', icon: 'educate' },
        ],
        distractors: [
          { id: 'd1', label: 'Pasang Manset di Atas Jaket Tebal', shortHint: 'Hasil tensi tidak akurat', icon: 'wrong', distractor: true },
        ],
      },
      lanjut: {
        timeSec: 46,
        steps: [
          { id: 's1', label: 'Sapa, Validasi Keluhan & Izin', shortHint: 'Tanyakan riwayat pusing', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan & Siapkan Tensimeter', shortHint: 'Pastikan lengan rileks', icon: 'wash' },
          { id: 's3', label: 'Ukur Tekanan Darah & Nadi', shortHint: 'Gunakan manset & stetoskop', icon: 'listen' },
          { id: 's4', label: 'Dokumentasikan Angka Tanda Vital', shortHint: 'Catat rapi di lembar klinis', icon: 'record' },
          { id: 's5', label: 'Edukasi Hidrasi, Makan & Istirahat', shortHint: 'Tutup sesi dengan ramah', icon: 'educate' },
        ],
        distractors: [
          { id: 'd1', label: 'Ukur Tensi Sambil Pasien Berdiri Lari', shortHint: 'Posisi tidak tepat', icon: 'wrong', distractor: true },
          { id: 'd2', label: 'Simpan Hasil Tanpa Memberi Tahu', shortHint: 'Kurang komunikatif', icon: 'wrong', distractor: true },
        ],
      },
    },
  },
  {
    id: 'osce_perut',
    patientName: 'Mas Yoga (Mahasiswa · 22 th)',
    complaint: 'Nyeri ulu hati ringan dan kembung karena sering makan pedas terlambat.',
    vitalNote: 'Fokus: Anamnesis singkat & auskultasi ringan',
    stepsByDifficulty: {
      dasar: {
        timeSec: 60,
        steps: [
          { id: 's1', label: 'Sapa & Tanyakan Lokasi Nyeri', shortHint: 'Dengarkan keluhan pasien', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan & Cek Stetoskop', shortHint: 'Pemeriksaan fisik lembut', icon: 'listen' },
          { id: 's3', label: 'Edukasi Jadwal Makan & Kurangi Pedas', shortHint: 'Anjuran gaya hidup sehat', icon: 'educate' },
        ],
        distractors: [],
      },
      menengah: {
        timeSec: 52,
        steps: [
          { id: 's1', label: 'Sapa & Gali Pola Makan Pasien', shortHint: 'Tanyakan jam makan terakhir', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan & Hangatkan Stetoskop', shortHint: 'Nyaman untuk pasien', icon: 'wash' },
          { id: 's3', label: 'Periksa Tanda Vital & Bunyi Perut', shortHint: 'Auskultasi lembut', icon: 'listen' },
          { id: 's4', label: 'Edukasi Makan Teratur & Kontrol', shortHint: 'Bila nyeri menetap segera cek', icon: 'educate' },
        ],
        distractors: [
          { id: 'd1', label: 'Tekan Perut Keras Tanpa Permisi', shortHint: 'Menyakiti & tidak sopan', icon: 'wrong', distractor: true },
        ],
      },
      lanjut: {
        timeSec: 46,
        steps: [
          { id: 's1', label: 'Sapa & Kaji Skala Nyeri Pasien', shortHint: 'Komunikasi empatik', icon: 'greet' },
          { id: 's2', label: 'Cuci Tangan & Minta Izin Periksa', shortHint: 'Jaga privasi & kenyamanan', icon: 'wash' },
          { id: 's3', label: 'Cek Tanda Vital & Auskultasi Perut', shortHint: 'Stetoskop sebelum palpasi', icon: 'listen' },
          { id: 's4', label: 'Catat Temuan di Lembar Observasi', shortHint: 'Lengkapi rekam medis', icon: 'record' },
          { id: 's5', label: 'Edukasi Pola Makan & Tanda Waspada', shortHint: 'Panduan pencegahan kambuh', icon: 'educate' },
        ],
        distractors: [
          { id: 'd1', label: 'Anjurkan Minum Kopi Pekat Perut Kosong', shortHint: 'Memperberat keluhan lambung', icon: 'wrong', distractor: true },
          { id: 'd2', label: 'Lewati Cuci Tangan Biar Cepat', shortHint: 'Melanggar pencegahan infeksi', icon: 'wrong', distractor: true },
        ],
      },
    },
  },
];

/* ============================================================================
 * 2. TRIASE IGD — Pemilahan Prioritas Pasien
 * ============================================================================ */

export type TriasePriority = 'merah' | 'kuning' | 'hijau' | 'abu';

export interface TriaseCase {
  id: string;
  patientTag: string;
  symptom: string;
  vitalBadge: string;
  priority: TriasePriority;
  reason: string;
}

export const TRIASE_PRIORITY_META: Record<
  TriasePriority,
  {
    label: string;
    shortDesc: string;
    bg: string;
    activeBg: string;
    border: string;
    text: string;
    dot: string;
  }
> = {
  merah: {
    label: 'Merah',
    shortDesc: 'Gawat Darurat · Segera',
    bg: 'bg-[#F8E4E1]',
    activeBg: 'bg-[#C85346]',
    border: 'border-[#B8473B]',
    text: 'text-[#6A2019]',
    dot: '#C85346',
  },
  kuning: {
    label: 'Kuning',
    shortDesc: 'Urgent · Tunggu Sebentar',
    bg: 'bg-[#FBF1DA]',
    activeBg: 'bg-[#D69632]',
    border: 'border-[#BA7F22]',
    text: 'text-[#63400B]',
    dot: '#D69632',
  },
  hijau: {
    label: 'Hijau',
    shortDesc: 'Ringan · Rawat Jalan',
    bg: 'bg-[#E7F3EC]',
    activeBg: 'bg-[#46866A]',
    border: 'border-[#387058]',
    text: 'text-[#1D4836]',
    dot: '#46866A',
  },
  abu: {
    label: 'Abu-abu',
    shortDesc: 'Tindak Lanjut · Observasi',
    bg: 'bg-[#ECEAE7]',
    activeBg: 'bg-[#6B6661]',
    border: 'border-[#57524D]',
    text: 'text-[#3B3734]',
    dot: '#6B6661',
  },
};

export const TRIASE_CASES: TriaseCase[] = [
  // Merah (Gawat Darurat)
  {
    id: 'tr_m1',
    patientTag: 'Pasien #A1 · Mahasiswa',
    symptom: 'Sesak napas berat, bibir tampak pucat kebiruan, sulit berbicara satu kalimat.',
    vitalBadge: 'SpO2 rendah · Napas sangat cepat',
    priority: 'merah',
    reason: 'Gangguan jalan napas/pernapasan berat memerlukan penanganan segera (Merah).',
  },
  {
    id: 'tr_m2',
    patientTag: 'Pasien #A2 · Pengendara',
    symptom: 'Luka robek dalam dengan perdarahan aktif tidak berhenti & kesadaran menurun.',
    vitalBadge: 'Nadi lemah cepat · Nyaris pingsan',
    priority: 'merah',
    reason: 'Perdarahan aktif + penurunan kesadaran masuk prioritas Gawat Darurat (Merah).',
  },
  {
    id: 'tr_m3',
    patientTag: 'Pasien #A3 · Pekerja',
    symptom: 'Nyeri dada hebat menjalar ke lengan kiri disertai keringat dingin mendadak.',
    vitalBadge: 'Tensi tidak stabil · Nyeri hebat',
    priority: 'merah',
    reason: 'Dugaan kegawatan jantung akut harus langsung ditangani (Merah).',
  },
  {
    id: 'tr_m4',
    patientTag: 'Pasien #A4 · Anak Kos',
    symptom: 'Reaksi alergi berat, wajah membengkak cepat dan tenggorokan terasa menyempit.',
    vitalBadge: 'Napas mengi · Risiko syok',
    priority: 'merah',
    reason: 'Reaksi anafilaksis mengancam jalan napas sehingga prioritas Merah.',
  },
  // Kuning (Urgent)
  {
    id: 'tr_k1',
    patientTag: 'Pasien #B1 · Atlet Kampus',
    symptom: 'Pergelangan kaki bengkak hebat & diduga patah tulang tertutup, pasien masih sadar penuh.',
    vitalBadge: 'Sadar penuh · Nyeri sedang-berat',
    priority: 'kuning',
    reason: 'Cedera tulang tertutup dengan kondisi sadar stabil masuk prioritas Kuning.',
  },
  {
    id: 'tr_k2',
    patientTag: 'Pasien #B2 · Mahasiswi',
    symptom: 'Demam tinggi 39.2 °C disertai muntah berulang sejak pagi, masih merespons baik.',
    vitalBadge: 'Suhu 39.2 °C · Risiko dehidrasi',
    priority: 'kuning',
    reason: 'Demam tinggi + muntah berulang butuh penanganan segera namun stabil sementara (Kuning).',
  },
  {
    id: 'tr_k3',
    patientTag: 'Pasien #B3 · Warga Sekitar',
    symptom: 'Luka sayat sedang di lengan, perdarahan sudah melambat dengan balut tekan, perlu jahit.',
    vitalBadge: 'Tensi stabil · Sadar penuh',
    priority: 'kuning',
    reason: 'Perdarahan terkendali namun perlu tindakan medis segera (Kuning).',
  },
  {
    id: 'tr_k4',
    patientTag: 'Pasien #B4 · Anak Kos',
    symptom: 'Nyeri perut kanan bawah makin terasa sejak 4 jam lalu, masih bisa duduk & bicara.',
    vitalBadge: 'Suhu 37.9 °C · Nadi stabil',
    priority: 'kuning',
    reason: 'Perlu evaluasi dokter dalam waktu dekat, stabil sementara (Kuning).',
  },
  // Hijau (Ringan)
  {
    id: 'tr_h1',
    patientTag: 'Pasien #C1 · Mahasiswa',
    symptom: 'Batuk pilek ringan 2 hari, tidak sesak, nafsu makan masih baik.',
    vitalBadge: 'Suhu 36.9 °C · Stabil',
    priority: 'hijau',
    reason: 'Keluhan flu ringan stabil dapat dilayani di jalur rawat jalan (Hijau).',
  },
  {
    id: 'tr_h2',
    patientTag: 'Pasien #C2 · Pesepeda',
    symptom: 'Luka lecet dangkal di lutut setelah terpeleset ringan, tidak ada perdarahan aktif.',
    vitalBadge: 'Sadar penuh · Jalan normal',
    priority: 'hijau',
    reason: 'Luka lecet ringan cukup dibersihkan & dibalut pada jalur Hijau.',
  },
  {
    id: 'tr_h3',
    patientTag: 'Pasien #C3 · Mahasiswi',
    symptom: 'Mata pegal & sedikit pusing ringan karena terlalu lama menatap layar laptop.',
    vitalBadge: 'Tensi 118/78 · Stabil',
    priority: 'hijau',
    reason: 'Keluhan ringan non-darurat masuk kategori Hijau.',
  },
  {
    id: 'tr_h4',
    patientTag: 'Pasien #C4 · Anak Kos',
    symptom: 'Jari tergores kertas & ingin minta plester steril serta cek vitamin rutin.',
    vitalBadge: 'Tanda vital normal',
    priority: 'hijau',
    reason: 'Cedera sangat ringan dan stabil masuk prioritas Hijau.',
  },
  // Abu-abu (Tindak Lanjut / Observasi Khusus)
  {
    id: 'tr_g1',
    patientTag: 'Pasien #D1 · Kontrol Rujukan',
    symptom: 'Membawa surat rujukan administrasi & hasil lab lama untuk penjadwalan observasi khusus.',
    vitalBadge: 'Kondisi tenang · Tindak lanjut',
    priority: 'abu',
    reason: 'Kasus kontrol administratif / tindak lanjut terpisah diarahkan ke jalur Abu-abu.',
  },
  {
    id: 'tr_g2',
    patientTag: 'Pasien #D2 · Observasi Pasca-Tindakan',
    symptom: 'Pasien sudah selesai tindakan utama dan butuh pemantauan tenang di ruang observasi lanjutan.',
    vitalBadge: 'Sudah tertangani · Observasi',
    priority: 'abu',
    reason: 'Tahap pemantauan lanjutan non-akut ditempatkan di kategori Abu-abu.',
  },
  {
    id: 'tr_g3',
    patientTag: 'Pasien #D3 · Konsultasi Paliatif/Khusus',
    symptom: 'Keluarga datang meminta pendampingan rencana perawatan lanjutan jangka panjang di rumah.',
    vitalBadge: 'Rencana lanjutan · Non-IGD akut',
    priority: 'abu',
    reason: 'Kebutuhan pendampingan tindak lanjut khusus masuk kategori Abu-abu.',
  },
];

export const TRIASE_DIFFICULTY_CONFIG: Record<
  HealthPracticumDifficulty,
  { count: number; secPerPatient: number; includeAbu: boolean }
> = {
  dasar: { count: 5, secPerPatient: 14, includeAbu: false },
  menengah: { count: 7, secPerPatient: 11, includeAbu: true },
  lanjut: { count: 10, secPerPatient: 8.5, includeAbu: true },
};

/* ============================================================================
 * 3. CPR — Ritme Kompresi Dada (100–120 BPM)
 * ============================================================================ */

export interface CprDifficultyConfig {
  bpm: number;
  targetBeats: number;
  perfectWindowMs: number;
  goodWindowMs: number;
}

export const CPR_DIFFICULTY_CONFIG: Record<HealthPracticumDifficulty, CprDifficultyConfig> = {
  dasar: { bpm: 104, targetBeats: 12, perfectWindowMs: 125, goodWindowMs: 225 },
  menengah: { bpm: 110, targetBeats: 18, perfectWindowMs: 92, goodWindowMs: 175 },
  lanjut: { bpm: 116, targetBeats: 24, perfectWindowMs: 68, goodWindowMs: 135 },
};

/* ============================================================================
 * 4. DOSIS — Hitung & Takar Obat Simulasi (Angka Fiksi Edukatif)
 * ============================================================================ */

export interface DosisQuestion {
  id: string;
  difficulty: HealthPracticumDifficulty;
  kind: 'syrup' | 'tablet';
  patientLabel: string;
  prescriptionTitle: string;
  instruction: string;
  stockNote: string;
  unit: 'ml' | 'tablet';
  min: number;
  max: number;
  step: number;
  answer: number;
  explanation: string;
}

export const DOSIS_QUESTIONS: DosisQuestion[] = [
  // DASAR (3+ integer questions)
  {
    id: 'dos_d1',
    difficulty: 'dasar',
    kind: 'syrup',
    patientLabel: 'Simulasi Resep #1 · Sirup Vitamin',
    prescriptionTitle: 'Kebutuhan: 10 ml sirup (2 sendok takar @ 5 ml)',
    instruction: 'Tuang sirup ke gelas takar tepat di angka 10 ml.',
    stockNote: '1 sendok takar = 5 ml · butuh 2 sendok',
    unit: 'ml',
    min: 0,
    max: 20,
    step: 5,
    answer: 10,
    explanation: '2 × 5 ml = 10 ml tepat di garis takar.',
  },
  {
    id: 'dos_d2',
    difficulty: 'dasar',
    kind: 'tablet',
    patientLabel: 'Simulasi Resep #2 · Tablet Pereda Demam',
    prescriptionTitle: 'Kebutuhan: 500 mg · Sediaan: 250 mg/tablet',
    instruction: 'Pilih jumlah tablet yang tepat untuk dosis 500 mg.',
    stockNote: 'Sediaan blister: 250 mg per tablet',
    unit: 'tablet',
    min: 0,
    max: 4,
    step: 1,
    answer: 2,
    explanation: '500 mg ÷ 250 mg = 2 tablet.',
  },
  {
    id: 'dos_d3',
    difficulty: 'dasar',
    kind: 'syrup',
    patientLabel: 'Simulasi Resep #3 · Sirup Batuk Fiksi',
    prescriptionTitle: 'Kebutuhan: 15 ml sirup sekali minum',
    instruction: 'Atur cairan pada gelas takar hingga tepat 15 ml.',
    stockNote: 'Skala gelas takar per 5 ml',
    unit: 'ml',
    min: 0,
    max: 20,
    step: 5,
    answer: 15,
    explanation: 'Takaran tepat sesuai resep adalah 15 ml.',
  },
  {
    id: 'dos_d4',
    difficulty: 'dasar',
    kind: 'tablet',
    patientLabel: 'Simulasi Resep #4 · Kapsul Suplemen',
    prescriptionTitle: 'Kebutuhan: 300 mg · Sediaan: 100 mg/kapsul',
    instruction: 'Siapkan jumlah kapsul yang sesuai resep simulasi.',
    stockNote: '1 kapsul berisi 100 mg',
    unit: 'tablet',
    min: 0,
    max: 5,
    step: 1,
    answer: 3,
    explanation: '300 mg ÷ 100 mg = 3 kapsul.',
  },

  // MENENGAH (ml finer steps & half-tablet)
  {
    id: 'dos_m1',
    difficulty: 'menengah',
    kind: 'tablet',
    patientLabel: 'Simulasi Resep #M1 · Tablet Dosis Ringan',
    prescriptionTitle: 'Kebutuhan: 250 mg · Sediaan: 500 mg/tablet',
    instruction: 'Gunakan takaran setengah tablet jika diperlukan.',
    stockNote: 'Sediaan: 500 mg per 1 tablet (bisa dibagi 0.5)',
    unit: 'tablet',
    min: 0,
    max: 3,
    step: 0.5,
    answer: 0.5,
    explanation: '250 mg ÷ 500 mg = 0.5 (setengah) tablet.',
  },
  {
    id: 'dos_m2',
    difficulty: 'menengah',
    kind: 'syrup',
    patientLabel: 'Simulasi Resep #M2 · Sirup Anak Fiksi',
    prescriptionTitle: 'Kebutuhan: 150 mg · Sediaan: 100 mg per 5 ml',
    instruction: 'Hitung lalu atur gelas takar ke volume ml yang pas.',
    stockNote: 'Setiap 2.5 ml = 50 mg · 5 ml = 100 mg',
    unit: 'ml',
    min: 0,
    max: 20,
    step: 2.5,
    answer: 7.5,
    explanation: '(150 ÷ 100) × 5 ml = 7.5 ml.',
  },
  {
    id: 'dos_m3',
    difficulty: 'menengah',
    kind: 'tablet',
    patientLabel: 'Simulasi Resep #M3 · Tablet Elektrolit',
    prescriptionTitle: 'Kebutuhan: 750 mg · Sediaan: 500 mg/tablet',
    instruction: 'Pilih jumlah tablet (boleh pecahan 0.5 tablet).',
    stockNote: '1 tablet = 500 mg · 0.5 tablet = 250 mg',
    unit: 'tablet',
    min: 0,
    max: 3,
    step: 0.5,
    answer: 1.5,
    explanation: '750 mg ÷ 500 mg = 1.5 tablet.',
  },
  {
    id: 'dos_m4',
    difficulty: 'menengah',
    kind: 'syrup',
    patientLabel: 'Simulasi Resep #M4 · Larutan Oralit Fiksi',
    prescriptionTitle: 'Kebutuhan: 250 mg · Sediaan: 100 mg per 5 ml',
    instruction: 'Atur level cairan gelas takar dengan presisi.',
    stockNote: '5 ml = 100 mg · kelipatan 2.5 ml',
    unit: 'ml',
    min: 0,
    max: 20,
    step: 2.5,
    answer: 12.5,
    explanation: '(250 ÷ 100) × 5 ml = 12.5 ml.',
  },
  {
    id: 'dos_m5',
    difficulty: 'menengah',
    kind: 'tablet',
    patientLabel: 'Simulasi Resep #M5 · Tablet Vitamin B',
    prescriptionTitle: 'Kebutuhan: 1000 mg · Sediaan: 400 mg/tablet',
    instruction: 'Siapkan jumlah tablet yang tepat (langkah 0.5).',
    stockNote: '1 tablet = 400 mg · 0.5 tablet = 200 mg',
    unit: 'tablet',
    min: 0,
    max: 4,
    step: 0.5,
    answer: 2.5,
    explanation: '1000 mg ÷ 400 mg = 2.5 tablet.',
  },

  // LANJUT (fast 5 questions with mixed ml & half tablets)
  {
    id: 'dos_l1',
    difficulty: 'lanjut',
    kind: 'syrup',
    patientLabel: 'Simulasi Cepat #L1 · Sirup Klinik',
    prescriptionTitle: 'Kebutuhan: 360 mg · Sediaan: 120 mg per 5 ml',
    instruction: 'Tentukan ml tepat sebelum waktu habis!',
    stockNote: '120 mg tiap 5 ml',
    unit: 'ml',
    min: 0,
    max: 20,
    step: 2.5,
    answer: 15,
    explanation: '(360 ÷ 120) × 5 ml = 15 ml.',
  },
  {
    id: 'dos_l2',
    difficulty: 'lanjut',
    kind: 'tablet',
    patientLabel: 'Simulasi Cepat #L2 · Dosis Berat Badan',
    prescriptionTitle: 'Kebutuhan: 10 mg/kg (Pasien 50 kg) · Sediaan: 200 mg/tab',
    instruction: 'Hitung total mg dulu, lalu pilih jumlah tablet!',
    stockNote: 'Total = 10 × 50 = 500 mg · 1 tab = 200 mg',
    unit: 'tablet',
    min: 0,
    max: 4,
    step: 0.5,
    answer: 2.5,
    explanation: '500 mg ÷ 200 mg = 2.5 tablet.',
  },
  {
    id: 'dos_l3',
    difficulty: 'lanjut',
    kind: 'syrup',
    patientLabel: 'Simulasi Cepat #L3 · Suspensi Oral Fiksi',
    prescriptionTitle: 'Kebutuhan: 300 mg · Sediaan: 200 mg per 5 ml',
    instruction: 'Atur gelas takar dengan cepat & akurat.',
    stockNote: '200 mg = 5 ml · 100 mg = 2.5 ml',
    unit: 'ml',
    min: 0,
    max: 20,
    step: 2.5,
    answer: 7.5,
    explanation: '(300 ÷ 200) × 5 ml = 7.5 ml.',
  },
  {
    id: 'dos_l4',
    difficulty: 'lanjut',
    kind: 'tablet',
    patientLabel: 'Simulasi Cepat #L4 · Tablet Bagi Dosis',
    prescriptionTitle: 'Kebutuhan: 450 mg · Sediaan: 300 mg/tablet',
    instruction: 'Pilih jumlah tablet sesuai resep simulasi.',
    stockNote: '1 tablet = 300 mg · 0.5 tablet = 150 mg',
    unit: 'tablet',
    min: 0,
    max: 4,
    step: 0.5,
    answer: 1.5,
    explanation: '450 mg ÷ 300 mg = 1.5 tablet.',
  },
  {
    id: 'dos_l5',
    difficulty: 'lanjut',
    kind: 'syrup',
    patientLabel: 'Simulasi Cepat #L5 · Sirup Pereda Flu',
    prescriptionTitle: 'Kebutuhan: 250 mg · Sediaan: 125 mg per 5 ml',
    instruction: 'Tuang sirup tepat sesuai hitungan dosis.',
    stockNote: '125 mg = 5 ml',
    unit: 'ml',
    min: 0,
    max: 20,
    step: 2.5,
    answer: 10,
    explanation: '(250 ÷ 125) × 5 ml = 10 ml.',
  },
];

export const DOSIS_DIFFICULTY_CONFIG: Record<
  HealthPracticumDifficulty,
  { count: number; totalTimeSec: number }
> = {
  dasar: { count: 3, totalTimeSec: 75 },
  menengah: { count: 4, totalTimeSec: 70 },
  lanjut: { count: 5, totalTimeSec: 60 },
};
