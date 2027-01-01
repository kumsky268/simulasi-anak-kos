import type { GameState, Gender } from '../types';

export interface NpcStoryEventDef {
  npcId: string;
  flag: string;
  chapter: number;
  title: string;
  minAffinity: number;
  startNodeId: string;
  /** Opsional: batasi bab ini untuk gender MC tertentu (Romansa vs Persahabatan). */
  playerGender?: Gender;
  /** Optional extra gate (e.g., wait until recipe gift unlocked so events never collide) */
  extraCheck?: (state: GameState) => boolean;
}

/**
 * Registry Cerita Bertahap & Heart Events per NPC.
 * - Bu Retno (non-romance): 4 Bab bersama untuk semua gender MC.
 * - 10 Romanceable NPC: bercabang penuh menurut gender MC:
 *   - Lawan jenis: Jalur Romansa (3 Bab + Konfesi Unik)
 *   - Sesama jenis: Jalur Persahabatan / Bromance / Bestie (3 Bab)
 * Flag progres (`story_<npc>_<1..3>_done`) dipertahankan sama agar save lama 100% aman.
 */
export const NPC_STORY_EVENTS: NpcStoryEventDef[] = [
  // =========================================================================
  // BU RETNO — "Ibu Kos Kedua di Perantauan" (4 Bab, Bersama)
  // =========================================================================
  {
    npcId: 'bu_retno',
    flag: 'story_retno_1_done',
    chapter: 1,
    title: 'Aturan Jam Malam & Teh Hangat Teras',
    minAffinity: 15,
    startNodeId: 'retno_story_1_1',
  },
  {
    npcId: 'bu_retno',
    flag: 'story_retno_2_done',
    chapter: 2,
    title: 'Rantang Lauk & Kamar Mas Bagas',
    minAffinity: 35,
    startNodeId: 'retno_story_2_1',
    // Tunggu sampai hadiah resep Nasi Telor Ceplok (tier Teman 30) sudah diterima dulu
    extraCheck: (state) => Boolean(state.unlockedRecipes?.includes('nasi_telor_ceplok')),
  },
  {
    npcId: 'bu_retno',
    flag: 'story_retno_3_done',
    chapter: 3,
    title: 'Buku Kas Kos & Pipa Belakang',
    minAffinity: 52,
    startNodeId: 'retno_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_retno_2_done),
  },
  {
    npcId: 'bu_retno',
    flag: 'story_retno_4_done',
    chapter: 4,
    title: 'Keluarga Kedua di Nawasena',
    minAffinity: 70,
    startNodeId: 'retno_story_4_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_retno_3_done),
  },

  // =========================================================================
  // RENDI (Cowok) — Romansa (MC Cewek) & Bromance (MC Cowok)
  // =========================================================================
  {
    npcId: 'rendi',
    playerGender: 'cewek',
    flag: 'story_rendi_1_done',
    chapter: 1,
    title: 'Headphone, Es Kopi & Burnout Diam-diam',
    minAffinity: 15,
    startNodeId: 'rendi_story_1_1',
  },
  {
    npcId: 'rendi',
    playerGender: 'cewek',
    flag: 'story_rendi_2_done',
    chapter: 2,
    title: 'Catatan Rahasia & Janji Lulus Bareng',
    minAffinity: 35,
    startNodeId: 'rendi_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_rendi_1_done),
  },
  {
    npcId: 'rendi',
    playerGender: 'cewek',
    flag: 'story_rendi_3_done',
    chapter: 3,
    title: 'Di Balik Candaan Rendi',
    minAffinity: 70,
    startNodeId: 'rendi_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_rendi_2_done),
  },
  {
    npcId: 'rendi',
    playerGender: 'cowok',
    flag: 'story_rendi_1_done',
    chapter: 1,
    title: 'Mabar Tengah Malam & Solidaritas Kos',
    minAffinity: 15,
    startNodeId: 'rendi_friend_1_1',
  },
  {
    npcId: 'rendi',
    playerGender: 'cowok',
    flag: 'story_rendi_2_done',
    chapter: 2,
    title: 'Traktiran Tanggal Tua & Obrolan Warkop',
    minAffinity: 35,
    startNodeId: 'rendi_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_rendi_1_done),
  },
  {
    npcId: 'rendi',
    playerGender: 'cowok',
    flag: 'story_rendi_3_done',
    chapter: 3,
    title: 'Saudara Seperjuangan di Nawasena',
    minAffinity: 70,
    startNodeId: 'rendi_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_rendi_2_done),
  },

  // =========================================================================
  // LIA (Cewek) — Romansa (MC Cowok) & Bestie (MC Cewek)
  // =========================================================================
  {
    npcId: 'lia',
    playerGender: 'cowok',
    flag: 'story_lia_1_done',
    chapter: 1,
    title: 'Sepatu Gunung Berdebu & Cerita Puncak',
    minAffinity: 15,
    startNodeId: 'lia_story_1_1',
  },
  {
    npcId: 'lia',
    playerGender: 'cowok',
    flag: 'story_lia_2_done',
    chapter: 2,
    title: 'Foto Matahari Terbit & Rasa Takut Sepi',
    minAffinity: 35,
    startNodeId: 'lia_story_2_1',
    // Tunggu sampai hadiah resep Omelet Sayur (tier Teman 30) sudah diterima dulu
    extraCheck: (state) =>
      Boolean(state.storyFlags?.story_lia_1_done) &&
      Boolean(state.unlockedRecipes?.includes('omelet_sayur')),
  },
  {
    npcId: 'lia',
    playerGender: 'cowok',
    flag: 'story_lia_3_done',
    chapter: 3,
    title: 'Puncak yang Ingin Didaki Berdua',
    minAffinity: 70,
    startNodeId: 'lia_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_lia_2_done),
  },
  {
    npcId: 'lia',
    playerGender: 'cewek',
    flag: 'story_lia_1_done',
    chapter: 1,
    title: 'Obrolan Teras & Tips Anak Rantau',
    minAffinity: 15,
    startNodeId: 'lia_friend_1_1',
  },
  {
    npcId: 'lia',
    playerGender: 'cewek',
    flag: 'story_lia_2_done',
    chapter: 2,
    title: 'Album Petualangan & Saling Menguatkan',
    minAffinity: 35,
    startNodeId: 'lia_friend_2_1',
    extraCheck: (state) =>
      Boolean(state.storyFlags?.story_lia_1_done) &&
      Boolean(state.unlockedRecipes?.includes('omelet_sayur')),
  },
  {
    npcId: 'lia',
    playerGender: 'cewek',
    flag: 'story_lia_3_done',
    chapter: 3,
    title: 'Sahabat Satu Frekuensi',
    minAffinity: 70,
    startNodeId: 'lia_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_lia_2_done),
  },

  // =========================================================================
  // DINDA (Cewek) — Romansa (MC Cowok) & Bestie (MC Cewek)
  // =========================================================================
  {
    npcId: 'dinda',
    playerGender: 'cowok',
    flag: 'story_dinda_1_done',
    chapter: 1,
    title: 'Agenda Warna-warni & Es Matcha',
    minAffinity: 15,
    startNodeId: 'dinda_story_1_1',
  },
  {
    npcId: 'dinda',
    playerGender: 'cowok',
    flag: 'story_dinda_2_done',
    chapter: 2,
    title: 'Diskusi Sore & Catatan Rapi',
    minAffinity: 35,
    startNodeId: 'dinda_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dinda_1_done),
  },
  {
    npcId: 'dinda',
    playerGender: 'cowok',
    flag: 'story_dinda_3_done',
    chapter: 3,
    title: 'Jadwal yang Menyisakan Ruang Untukmu',
    minAffinity: 70,
    startNodeId: 'dinda_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dinda_2_done),
  },
  {
    npcId: 'dinda',
    playerGender: 'cewek',
    flag: 'story_dinda_1_done',
    chapter: 1,
    title: 'Catatan Rapi & Sesi Curhat Matcha',
    minAffinity: 15,
    startNodeId: 'dinda_friend_1_1',
  },
  {
    npcId: 'dinda',
    playerGender: 'cewek',
    flag: 'story_dinda_2_done',
    chapter: 2,
    title: 'Ritual Tenang di Tengah Tugas',
    minAffinity: 35,
    startNodeId: 'dinda_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dinda_1_done),
  },
  {
    npcId: 'dinda',
    playerGender: 'cewek',
    flag: 'story_dinda_3_done',
    chapter: 3,
    title: 'Teman Bertumbuh Paling Terpercaya',
    minAffinity: 70,
    startNodeId: 'dinda_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dinda_2_done),
  },

  // =========================================================================
  // FERRY (Cowok) — Romansa (MC Cewek) & Bromance (MC Cowok)
  // =========================================================================
  {
    npcId: 'ferry',
    playerGender: 'cewek',
    flag: 'story_ferry_1_done',
    chapter: 1,
    title: 'Ritme Lari & Awal Mula Disiplin',
    minAffinity: 15,
    startNodeId: 'ferry_story_1_1',
  },
  {
    npcId: 'ferry',
    playerGender: 'cewek',
    flag: 'story_ferry_2_done',
    chapter: 2,
    title: 'Botol Minum & Semangat Baru',
    minAffinity: 35,
    startNodeId: 'ferry_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_ferry_1_done),
  },
  {
    npcId: 'ferry',
    playerGender: 'cewek',
    flag: 'story_ferry_3_done',
    chapter: 3,
    title: 'Bukan Lagi Lomba Siapa Paling Cepat',
    minAffinity: 70,
    startNodeId: 'ferry_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_ferry_2_done),
  },
  {
    npcId: 'ferry',
    playerGender: 'cowok',
    flag: 'story_ferry_1_done',
    chapter: 1,
    title: 'Jogging Subuh & Tantangan Konsistensi',
    minAffinity: 15,
    startNodeId: 'ferry_friend_1_1',
  },
  {
    npcId: 'ferry',
    playerGender: 'cowok',
    flag: 'story_ferry_2_done',
    chapter: 2,
    title: 'Catatan Latihan & Mindset Tahan Banting',
    minAffinity: 35,
    startNodeId: 'ferry_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_ferry_1_done),
  },
  {
    npcId: 'ferry',
    playerGender: 'cowok',
    flag: 'story_ferry_3_done',
    chapter: 3,
    title: 'Partner Sparring Hidup Sehat',
    minAffinity: 70,
    startNodeId: 'ferry_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_ferry_2_done),
  },

  // =========================================================================
  // GUSTAVO (Cowok) — Romansa (MC Cewek) & Bromance (MC Cowok)
  // =========================================================================
  {
    npcId: 'gustavo',
    playerGender: 'cewek',
    flag: 'story_gustavo_1_done',
    chapter: 1,
    title: 'Kopi Hitam & Pelajaran Gagal Pertama',
    minAffinity: 15,
    startNodeId: 'gustavo_story_1_1',
  },
  {
    npcId: 'gustavo',
    playerGender: 'cewek',
    flag: 'story_gustavo_2_done',
    chapter: 2,
    title: 'Analisis Pasar & Traktiran Kafe',
    minAffinity: 35,
    startNodeId: 'gustavo_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_gustavo_1_done),
  },
  {
    npcId: 'gustavo',
    playerGender: 'cewek',
    flag: 'story_gustavo_3_done',
    chapter: 3,
    title: 'Investasi Terbaik di Nawasena',
    minAffinity: 70,
    startNodeId: 'gustavo_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_gustavo_2_done),
  },
  {
    npcId: 'gustavo',
    playerGender: 'cowok',
    flag: 'story_gustavo_1_done',
    chapter: 1,
    title: 'Kopi Hitam & Rugi Pertama',
    minAffinity: 15,
    startNodeId: 'gustavo_friend_1_1',
  },
  {
    npcId: 'gustavo',
    playerGender: 'cowok',
    flag: 'story_gustavo_2_done',
    chapter: 2,
    title: 'Obrolan Arus Kas & Peluang Usaha',
    minAffinity: 35,
    startNodeId: 'gustavo_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_gustavo_1_done),
  },
  {
    npcId: 'gustavo',
    playerGender: 'cowok',
    flag: 'story_gustavo_3_done',
    chapter: 3,
    title: 'Rekan Bisnis yang Saling Percaya',
    minAffinity: 70,
    startNodeId: 'gustavo_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_gustavo_2_done),
  },

  // =========================================================================
  // JESSYLN (Cewek) — Romansa (MC Cowok) & Bestie (MC Cewek)
  // =========================================================================
  {
    npcId: 'jessyln',
    playerGender: 'cowok',
    flag: 'story_jessyln_1_done',
    chapter: 1,
    title: 'Misty, Estetika & Standar Tinggi',
    minAffinity: 15,
    startNodeId: 'jessyln_story_1_1',
  },
  {
    npcId: 'jessyln',
    playerGender: 'cowok',
    flag: 'story_jessyln_2_done',
    chapter: 2,
    title: 'Inspirasi Gaya & Sore di Kafe',
    minAffinity: 35,
    startNodeId: 'jessyln_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_jessyln_1_done),
  },
  {
    npcId: 'jessyln',
    playerGender: 'cowok',
    flag: 'story_jessyln_3_done',
    chapter: 3,
    title: 'Di Balik Kesan Elegan',
    minAffinity: 70,
    startNodeId: 'jessyln_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_jessyln_2_done),
  },
  {
    npcId: 'jessyln',
    playerGender: 'cewek',
    flag: 'story_jessyln_1_done',
    chapter: 1,
    title: 'Misty, Sketsa & Selera Estetik',
    minAffinity: 15,
    startNodeId: 'jessyln_friend_1_1',
  },
  {
    npcId: 'jessyln',
    playerGender: 'cewek',
    flag: 'story_jessyln_2_done',
    chapter: 2,
    title: 'Tukar Inspirasi Outfit & Kopi Sore',
    minAffinity: 35,
    startNodeId: 'jessyln_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_jessyln_1_done),
  },
  {
    npcId: 'jessyln',
    playerGender: 'cewek',
    flag: 'story_jessyln_3_done',
    chapter: 3,
    title: 'Teman Kreatif Paling Asyik',
    minAffinity: 70,
    startNodeId: 'jessyln_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_jessyln_2_done),
  },

  // =========================================================================
  // ARFI (Cowok) — Romansa (MC Cewek) & Bromance (MC Cowok)
  // =========================================================================
  {
    npcId: 'arfi',
    playerGender: 'cewek',
    flag: 'story_arfi_1_done',
    chapter: 1,
    title: 'Siluet Tengah Malam & Kopi Tanpa Gula',
    minAffinity: 15,
    startNodeId: 'arfi_story_1_1',
  },
  {
    npcId: 'arfi',
    playerGender: 'cewek',
    flag: 'story_arfi_2_done',
    chapter: 2,
    title: 'Lembur Sunyi & Mentor Karier',
    minAffinity: 35,
    startNodeId: 'arfi_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_arfi_1_done),
  },
  {
    npcId: 'arfi',
    playerGender: 'cewek',
    flag: 'story_arfi_3_done',
    chapter: 3,
    title: 'Cahaya di Tengah Rutinitas Gelap',
    minAffinity: 70,
    startNodeId: 'arfi_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_arfi_2_done),
  },
  {
    npcId: 'arfi',
    playerGender: 'cowok',
    flag: 'story_arfi_1_done',
    chapter: 1,
    title: 'Kopi Pahit & Jam Lembur IT',
    minAffinity: 15,
    startNodeId: 'arfi_friend_1_1',
  },
  {
    npcId: 'arfi',
    playerGender: 'cowok',
    flag: 'story_arfi_2_done',
    chapter: 2,
    title: 'Bedah Kode & Saran Senior',
    minAffinity: 35,
    startNodeId: 'arfi_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_arfi_1_done),
  },
  {
    npcId: 'arfi',
    playerGender: 'cowok',
    flag: 'story_arfi_3_done',
    chapter: 3,
    title: 'Mentor & Rekan Andalan',
    minAffinity: 70,
    startNodeId: 'arfi_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_arfi_2_done),
  },

  // =========================================================================
  // DR. KARIN (Cewek) — Romansa (MC Cowok) & Bestie (MC Cewek)
  // =========================================================================
  {
    npcId: 'karin',
    playerGender: 'cowok',
    flag: 'story_karin_1_done',
    chapter: 1,
    title: 'Shift Malam Klinik & Alasan Jadi Dokter',
    minAffinity: 15,
    startNodeId: 'karin_story_1_1',
  },
  {
    npcId: 'karin',
    playerGender: 'cowok',
    flag: 'story_karin_2_done',
    chapter: 2,
    title: 'Termos Teh & Dokter yang Lupa Istirahat',
    minAffinity: 35,
    startNodeId: 'karin_story_2_1',
    // Tunggu sampai hadiah resep Sup Hangat Jahe (tier Teman 30) sudah diterima dulu
    extraCheck: (state) =>
      Boolean(state.storyFlags?.story_karin_1_done) &&
      Boolean(state.unlockedRecipes?.includes('sup_hangat_jahe')),
  },
  {
    npcId: 'karin',
    playerGender: 'cowok',
    flag: 'story_karin_3_done',
    chapter: 3,
    title: 'Resep yang Tak Ada di Buku Medis',
    minAffinity: 70,
    startNodeId: 'karin_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_karin_2_done),
  },
  {
    npcId: 'karin',
    playerGender: 'cewek',
    flag: 'story_karin_1_done',
    chapter: 1,
    title: 'Cerita Jaga Malam & Teh Jahe',
    minAffinity: 15,
    startNodeId: 'karin_friend_1_1',
  },
  {
    npcId: 'karin',
    playerGender: 'cewek',
    flag: 'story_karin_2_done',
    chapter: 2,
    title: 'Jeda Sebentar di Antara Pasien',
    minAffinity: 35,
    startNodeId: 'karin_friend_2_1',
    extraCheck: (state) =>
      Boolean(state.storyFlags?.story_karin_1_done) &&
      Boolean(state.unlockedRecipes?.includes('sup_hangat_jahe')),
  },
  {
    npcId: 'karin',
    playerGender: 'cewek',
    flag: 'story_karin_3_done',
    chapter: 3,
    title: 'Saling Jaga Kesehatan di Perantauan',
    minAffinity: 70,
    startNodeId: 'karin_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_karin_2_done),
  },

  // =========================================================================
  // MAS DIMAS (Cowok) — Romansa (MC Cewek) & Bromance (MC Cowok)
  // =========================================================================
  {
    npcId: 'dimas',
    playerGender: 'cewek',
    flag: 'story_dimas_1_done',
    chapter: 1,
    title: 'Bug Tengah Malam & Kopi Hitam Lab',
    minAffinity: 15,
    startNodeId: 'dimas_story_1_1',
  },
  {
    npcId: 'dimas',
    playerGender: 'cewek',
    flag: 'story_dimas_2_done',
    chapter: 2,
    title: 'Jajan Sore & Obrolan di Luar Lab',
    minAffinity: 35,
    startNodeId: 'dimas_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dimas_1_done),
  },
  {
    npcId: 'dimas',
    playerGender: 'cewek',
    flag: 'story_dimas_3_done',
    chapter: 3,
    title: 'Lebih dari Sekadar Mentor',
    minAffinity: 70,
    startNodeId: 'dimas_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dimas_2_done),
  },
  {
    npcId: 'dimas',
    playerGender: 'cowok',
    flag: 'story_dimas_1_done',
    chapter: 1,
    title: 'Oprek Lab & Kopi Sachet Panas',
    minAffinity: 15,
    startNodeId: 'dimas_friend_1_1',
  },
  {
    npcId: 'dimas',
    playerGender: 'cowok',
    flag: 'story_dimas_2_done',
    chapter: 2,
    title: 'Nongkrong Warkop di Luar Jam Kuliah',
    minAffinity: 35,
    startNodeId: 'dimas_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dimas_1_done),
  },
  {
    npcId: 'dimas',
    playerGender: 'cowok',
    flag: 'story_dimas_3_done',
    chapter: 3,
    title: 'Kakak Tingkat & Partner Diskusi',
    minAffinity: 70,
    startNodeId: 'dimas_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dimas_2_done),
  },

  // =========================================================================
  // TANIA (Cewek) — Romansa (MC Cowok) & Bestie (MC Cewek)
  // =========================================================================
  {
    npcId: 'tania',
    playerGender: 'cowok',
    flag: 'story_tania_1_done',
    chapter: 1,
    title: 'Es Kopi Susu & Tekanan Deadline Kantor',
    minAffinity: 15,
    startNodeId: 'tania_story_1_1',
  },
  {
    npcId: 'tania',
    playerGender: 'cowok',
    flag: 'story_tania_2_done',
    chapter: 2,
    title: 'Croissant Terbaik & Mimpi Besar',
    minAffinity: 35,
    startNodeId: 'tania_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_tania_1_done),
  },
  {
    npcId: 'tania',
    playerGender: 'cowok',
    flag: 'story_tania_3_done',
    chapter: 3,
    title: 'Teman Pulang Kerja Favorit',
    minAffinity: 70,
    startNodeId: 'tania_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_tania_2_done),
  },
  {
    npcId: 'tania',
    playerGender: 'cewek',
    flag: 'story_tania_1_done',
    chapter: 1,
    title: 'Geng Kopi Susu Jam Istirahat',
    minAffinity: 15,
    startNodeId: 'tania_friend_1_1',
  },
  {
    npcId: 'tania',
    playerGender: 'cewek',
    flag: 'story_tania_2_done',
    chapter: 2,
    title: 'Berbagi Mimpi & Rekomendasi Kafe',
    minAffinity: 35,
    startNodeId: 'tania_friend_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_tania_1_done),
  },
  {
    npcId: 'tania',
    playerGender: 'cewek',
    flag: 'story_tania_3_done',
    chapter: 3,
    title: 'Partner Andalan di Nawa Corp',
    minAffinity: 70,
    startNodeId: 'tania_friend_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_tania_2_done),
  },
];

/**
 * Registry node Visual Novel Konfesi (Ajak Pacaran) unik per romanceable NPC.
 */
export const NPC_CONFESSION_NODE_IDS: Record<string, string> = {
  rendi: 'rendi_confess_1',
  lia: 'lia_confess_1',
  dinda: 'dinda_confess_1',
  ferry: 'ferry_confess_1',
  gustavo: 'gustavo_confess_1',
  jessyln: 'jessyln_confess_1',
  arfi: 'arfi_confess_1',
  karin: 'karin_confess_1',
  dimas: 'dimas_confess_1',
  tania: 'tania_confess_1',
};

export function getNpcConfessionNodeId(npcId: string): string | null {
  return NPC_CONFESSION_NODE_IDS[npcId] || null;
}

export function getEventsForNpc(npcId: string, playerGender?: Gender): NpcStoryEventDef[] {
  return NPC_STORY_EVENTS.filter(
    (e) =>
      e.npcId === npcId &&
      (!e.playerGender || !playerGender || e.playerGender === playerGender)
  );
}

export interface NpcStorySceneRule {
  locations: string[];
  hours: [number, number];
}

/**
 * Lokasi & jam alami agar NPC bisa nyamperin pemain saat Bab baru terbuka keesokan harinya.
 */
export const NPC_STORY_SCENE_RULES: Record<string, NpcStorySceneRule> = {
  bu_retno: { locations: ['gang_kos'], hours: [6, 20] },
  rendi: { locations: ['gang_kos', 'warkop', 'kantor_workspace', 'area_kantor'], hours: [7, 22] },
  lia: { locations: ['gang_kos', 'kafe', 'area_kafe', 'area_kantor'], hours: [7, 21] },
  dinda: { locations: ['kafe', 'area_kafe', 'kampus', 'area_kantor'], hours: [9, 20] },
  ferry: { locations: ['gang_kos', 'area_kafe', 'warteg'], hours: [6, 20] },
  gustavo: { locations: ['kafe', 'area_kantor', 'kos_tier3_common'], hours: [9, 21] },
  jessyln: { locations: ['kafe', 'area_kafe'], hours: [10, 21] },
  arfi: { locations: ['kantor_workspace', 'warkop', 'kafe'], hours: [13, 23] },
  karin: { locations: ['klinik'], hours: [8, 22] },
  dimas: { locations: ['campus_lab', 'warkop', 'kafe'], hours: [9, 22] },
  tania: { locations: ['kantor_workspace', 'kafe', 'area_kafe'], hours: [9, 20] },
};

export function getNextDayUnlockDayMap(
  currentMap: Record<string, number> | undefined,
  npcId: string,
  prevScore: number,
  nextScore: number,
  currentDay: number,
  playerGender?: Gender
): Record<string, number> | null {
  if (nextScore <= prevScore) return null;
  const events = getEventsForNpc(npcId, playerGender);
  let nextMap: Record<string, number> | null = null;
  for (const ev of events) {
    if (prevScore < ev.minAffinity && nextScore >= ev.minAffinity) {
      if (!nextMap) nextMap = { ...(currentMap || {}) };
      if (nextMap[ev.flag] === undefined) {
        nextMap[ev.flag] = currentDay + 1;
      }
    }
  }
  return nextMap;
}

/**
 * Mengembalikan chapter cerita berikutnya yang sudah memenuhi syarat afinitas
 * namun belum pernah diputar oleh pemain (sesuai gender MC & gerbang hari esok).
 */
export function pickPendingNpcStoryEvent(
  npcId: string,
  state: GameState
): NpcStoryEventDef | null {
  const events = getEventsForNpc(npcId, state.appearance?.gender);
  if (events.length === 0) return null;

  const score = state.affinity[npcId] || 0;
  const flags = state.storyFlags || {};
  const curDay = state.totalDaysPlayed || 1;
  const readyMap = state.npcStoryReadyAfterDay || {};

  for (const ev of events) {
    if (flags[ev.flag]) continue;
    if (score < ev.minAffinity) return null; // Harus berurutan per bab
    const readyAfterDay = readyMap[ev.flag];
    if (typeof readyAfterDay === 'number' && curDay < readyAfterDay) return null;
    if (ev.extraCheck && !ev.extraCheck(state)) return null;
    return ev;
  }
  return null;
}

/**
 * Mengembalikan event cerita NPC yang siap memicu scene "nyamperin" otomatis
 * di lokasi & jam saat ini untuk salah satu NPC yang sedang hadir di ruangan.
 */
export function getPendingStorySceneForLocation(
  state: GameState,
  npcIdsPresent: string[]
): NpcStoryEventDef | null {
  if (!npcIdsPresent || npcIdsPresent.length === 0) return null;
  const { location, hour } = state;
  for (const npcId of npcIdsPresent) {
    const rule = NPC_STORY_SCENE_RULES[npcId];
    if (!rule) continue;
    if (!rule.locations.includes(location)) continue;
    if (hour < rule.hours[0] || hour > rule.hours[1]) continue;
    const ev = pickPendingNpcStoryEvent(npcId, state);
    if (ev) return ev;
  }
  return null;
}

export function getNpcStoryProgress(
  npcId: string,
  state: GameState
): {
  total: number;
  completed: number;
  readyEvent: NpcStoryEventDef | null;
  nextThreshold: number | null;
} {
  const events = getEventsForNpc(npcId, state.appearance?.gender);
  if (events.length === 0) {
    return { total: 0, completed: 0, readyEvent: null, nextThreshold: null };
  }
  const flags = state.storyFlags || {};
  const completed = events.filter((e) => Boolean(flags[e.flag])).length;
  const readyEvent = pickPendingNpcStoryEvent(npcId, state);
  const firstUnfinished = events.find((e) => !flags[e.flag]) || null;

  return {
    total: events.length,
    completed,
    readyEvent,
    nextThreshold: firstUnfinished ? firstUnfinished.minAffinity : null,
  };
}

/**
 * Momen Perhatian Khas Bu Retno:
 * Saat pemain tanggal tua (uang <= Rp15.000) atau kelaparan (hunger <= 28),
 * minimal sudah tier Teman (>= 30), dan tidak dalam cooldown 5 hari,
 * Bu Retno peka dan menyelipkan bungkusan Nasi Orek hangat gratis.
 */
export function canTriggerRetnoCareMoment(state: GameState): boolean {
  const score = state.affinity.bu_retno || 0;
  if (score < 30) return false;
  const curHygiene = typeof state.hygiene === 'number' ? state.hygiene : 100;
  if (curHygiene < 15) return false;
  const isStruggling = state.money <= 15000 || state.hunger <= 28;
  if (!isStruggling) return false;
  const lastDay = typeof state.retnoLastCareDay === 'number' ? state.retnoLastCareDay : -99;
  const curDay = state.totalDaysPlayed || 1;
  return curDay - lastDay >= 5;
}
