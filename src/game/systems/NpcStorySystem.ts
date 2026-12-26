import type { GameState } from '../types';

export interface NpcStoryEventDef {
  npcId: string;
  flag: string;
  chapter: number;
  title: string;
  minAffinity: number;
  startNodeId: string;
  /** Optional extra gate (e.g., wait until recipe gift unlocked so events never collide) */
  extraCheck?: (state: GameState) => boolean;
}

/**
 * Registry Cerita Bertahap & Heart Events per NPC.
 * Dimulai dari Bu Retno (4 Bab mendalam), dan siap diperluas satu per satu untuk 10 Romanceable NPC.
 */
export const NPC_STORY_EVENTS: NpcStoryEventDef[] = [
  // =========================================================================
  // BU RETNO — "Ibu Kos Kedua di Perantauan" (4 Bab)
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
  // RENDI — "Teman Seperjuangan Kos Bu Retno" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'rendi',
    flag: 'story_rendi_1_done',
    chapter: 1,
    title: 'Headphone, Es Kopi & Burnout Diam-diam',
    minAffinity: 15,
    startNodeId: 'rendi_story_1_1',
  },
  {
    npcId: 'rendi',
    flag: 'story_rendi_2_done',
    chapter: 2,
    title: 'Catatan Rahasia & Janji Lulus Bareng',
    minAffinity: 35,
    startNodeId: 'rendi_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_rendi_1_done),
  },
  {
    npcId: 'rendi',
    flag: 'story_rendi_3_done',
    chapter: 3,
    title: 'Di Balik Candaan Rendi',
    minAffinity: 70,
    startNodeId: 'rendi_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_rendi_2_done),
  },

  // =========================================================================
  // LIA — "Anak Outdoor & Penjaga Semangat Kos" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'lia',
    flag: 'story_lia_1_done',
    chapter: 1,
    title: 'Sepatu Gunung Berdebu & Cerita Puncak',
    minAffinity: 15,
    startNodeId: 'lia_story_1_1',
  },
  {
    npcId: 'lia',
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
    flag: 'story_lia_3_done',
    chapter: 3,
    title: 'Puncak yang Ingin Didaki Berdua',
    minAffinity: 70,
    startNodeId: 'lia_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_lia_2_done),
  },

  // =========================================================================
  // DINDA — "Mahasiswi Terorganisir & Teman Diskusi" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'dinda',
    flag: 'story_dinda_1_done',
    chapter: 1,
    title: 'Agenda Warna-warni & Es Matcha',
    minAffinity: 15,
    startNodeId: 'dinda_story_1_1',
  },
  {
    npcId: 'dinda',
    flag: 'story_dinda_2_done',
    chapter: 2,
    title: 'Diskusi Sore & Catatan Rapi',
    minAffinity: 35,
    startNodeId: 'dinda_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dinda_1_done),
  },
  {
    npcId: 'dinda',
    flag: 'story_dinda_3_done',
    chapter: 3,
    title: 'Jadwal yang Menyisakan Ruang Untukmu',
    minAffinity: 70,
    startNodeId: 'dinda_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dinda_2_done),
  },

  // =========================================================================
  // FERRY — "Pelari Pagi Disiplin" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'ferry',
    flag: 'story_ferry_1_done',
    chapter: 1,
    title: 'Ritme Lari & Awal Mula Disiplin',
    minAffinity: 15,
    startNodeId: 'ferry_story_1_1',
  },
  {
    npcId: 'ferry',
    flag: 'story_ferry_2_done',
    chapter: 2,
    title: 'Botol Minum & Semangat Baru',
    minAffinity: 35,
    startNodeId: 'ferry_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_ferry_1_done),
  },
  {
    npcId: 'ferry',
    flag: 'story_ferry_3_done',
    chapter: 3,
    title: 'Bukan Lagi Lomba Siapa Paling Cepat',
    minAffinity: 70,
    startNodeId: 'ferry_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_ferry_2_done),
  },

  // =========================================================================
  // GUSTAVO — "Visioner Investasi & Bisnis" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'gustavo',
    flag: 'story_gustavo_1_done',
    chapter: 1,
    title: 'Kopi Hitam & Pelajaran Gagal Pertama',
    minAffinity: 15,
    startNodeId: 'gustavo_story_1_1',
  },
  {
    npcId: 'gustavo',
    flag: 'story_gustavo_2_done',
    chapter: 2,
    title: 'Analisis Pasar & Traktiran Kafe',
    minAffinity: 35,
    startNodeId: 'gustavo_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_gustavo_1_done),
  },
  {
    npcId: 'gustavo',
    flag: 'story_gustavo_3_done',
    chapter: 3,
    title: 'Investasi Terbaik di Nawasena',
    minAffinity: 70,
    startNodeId: 'gustavo_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_gustavo_2_done),
  },

  // =========================================================================
  // JESSYLN — "Sosok Modis & Pemilik Misty" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'jessyln',
    flag: 'story_jessyln_1_done',
    chapter: 1,
    title: 'Misty, Estetika & Standar Tinggi',
    minAffinity: 15,
    startNodeId: 'jessyln_story_1_1',
  },
  {
    npcId: 'jessyln',
    flag: 'story_jessyln_2_done',
    chapter: 2,
    title: 'Inspirasi Gaya & Sore di Kafe',
    minAffinity: 35,
    startNodeId: 'jessyln_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_jessyln_1_done),
  },
  {
    npcId: 'jessyln',
    flag: 'story_jessyln_3_done',
    chapter: 3,
    title: 'Di Balik Kesan Elegan',
    minAffinity: 70,
    startNodeId: 'jessyln_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_jessyln_2_done),
  },

  // =========================================================================
  // ARFI — "Senior IT Misterius Malam Hari" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'arfi',
    flag: 'story_arfi_1_done',
    chapter: 1,
    title: 'Siluet Tengah Malam & Kopi Tanpa Gula',
    minAffinity: 15,
    startNodeId: 'arfi_story_1_1',
  },
  {
    npcId: 'arfi',
    flag: 'story_arfi_2_done',
    chapter: 2,
    title: 'Lembur Sunyi & Mentor Karier',
    minAffinity: 35,
    startNodeId: 'arfi_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_arfi_1_done),
  },
  {
    npcId: 'arfi',
    flag: 'story_arfi_3_done',
    chapter: 3,
    title: 'Cahaya di Tengah Rutinitas Gelap',
    minAffinity: 70,
    startNodeId: 'arfi_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_arfi_2_done),
  },

  // =========================================================================
  // DR. KARIN — "Dokter Muda Klinik 24 Jam" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'karin',
    flag: 'story_karin_1_done',
    chapter: 1,
    title: 'Shift Malam Klinik & Alasan Jadi Dokter',
    minAffinity: 15,
    startNodeId: 'karin_story_1_1',
  },
  {
    npcId: 'karin',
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
    flag: 'story_karin_3_done',
    chapter: 3,
    title: 'Resep yang Tak Ada di Buku Medis',
    minAffinity: 70,
    startNodeId: 'karin_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_karin_2_done),
  },

  // =========================================================================
  // MAS DIMAS — "Dosen Praktikum IT & Pecinta Kopi Lab" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'dimas',
    flag: 'story_dimas_1_done',
    chapter: 1,
    title: 'Bug Tengah Malam & Kopi Hitam Lab',
    minAffinity: 15,
    startNodeId: 'dimas_story_1_1',
  },
  {
    npcId: 'dimas',
    flag: 'story_dimas_2_done',
    chapter: 2,
    title: 'Jajan Sore & Obrolan di Luar Lab',
    minAffinity: 35,
    startNodeId: 'dimas_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dimas_1_done),
  },
  {
    npcId: 'dimas',
    flag: 'story_dimas_3_done',
    chapter: 3,
    title: 'Lebih dari Sekadar Mentor',
    minAffinity: 70,
    startNodeId: 'dimas_story_3_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_dimas_2_done),
  },

  // =========================================================================
  // TANIA — "Rekan Kerja Ceria Nusantara Digital" (3 Bab + Konfesi Unik)
  // =========================================================================
  {
    npcId: 'tania',
    flag: 'story_tania_1_done',
    chapter: 1,
    title: 'Es Kopi Susu & Tekanan Deadline Kantor',
    minAffinity: 15,
    startNodeId: 'tania_story_1_1',
  },
  {
    npcId: 'tania',
    flag: 'story_tania_2_done',
    chapter: 2,
    title: 'Croissant Terbaik & Mimpi Besar',
    minAffinity: 35,
    startNodeId: 'tania_story_2_1',
    extraCheck: (state) => Boolean(state.storyFlags?.story_tania_1_done),
  },
  {
    npcId: 'tania',
    flag: 'story_tania_3_done',
    chapter: 3,
    title: 'Teman Pulang Kerja Favorit',
    minAffinity: 70,
    startNodeId: 'tania_story_3_1',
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

export function getEventsForNpc(npcId: string): NpcStoryEventDef[] {
  return NPC_STORY_EVENTS.filter((e) => e.npcId === npcId);
}

/**
 * Mengembalikan chapter cerita berikutnya yang sudah memenuhi syarat afinitas
 * namun belum pernah diputar oleh pemain.
 */
export function pickPendingNpcStoryEvent(
  npcId: string,
  state: GameState
): NpcStoryEventDef | null {
  const events = getEventsForNpc(npcId);
  if (events.length === 0) return null;

  const score = state.affinity[npcId] || 0;
  const flags = state.storyFlags || {};

  for (const ev of events) {
    if (flags[ev.flag]) continue;
    if (score < ev.minAffinity) return null; // Harus berurutan per bab
    if (ev.extraCheck && !ev.extraCheck(state)) return null;
    return ev;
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
  const events = getEventsForNpc(npcId);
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
