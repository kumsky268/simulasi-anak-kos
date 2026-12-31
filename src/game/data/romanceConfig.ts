import type { DialogueMood, Direction, Gender, LocationId } from '../types';

/**
 * ============================================================================
 * KONFIGURASI TERPUSAT: ROMANSA, NPC NEMBAK DULUAN, & PREFERENSI BAYAR KENCAN
 * ============================================================================
 * Edit nilai threshold, cooldown, dialog, atau efek stat langsung di file ini.
 */

/** Minimal affinity agar NPC cowok nembak duluan ke MC cewek (rentang 75–80). */
export const NPC_AUTO_CONFESS_AFFINITY = 78;

/** Cooldown (dalam hari in-game) jika MC cewek memilih "Dipikir-pikir Dulu". */
export const NPC_AUTO_CONFESS_COOLDOWN_DAYS = 3;

export type DatePayOption = 'mc_pays_all' | 'split_bill' | 'partner_pays_all';

export interface DateSpotTeleportConfig {
  locationId: LocationId;
  locationLabel: string;
  mcSpawn: { x: number; y: number; dir: Direction };
  partnerSpawn: { x: number; y: number; dir: Direction };
  transitionLabel: string;
  arrivalBubble: string;
}

/**
 * Koordinat spawn aman (walkable, bebas collider meja/tembok, tidak saling menumpuk)
 * untuk MC dan pasangan NPC saat sesi kencan berlangsung.
 */
export const DATE_SPOT_TELEPORT_CONFIG: Record<'kafe' | 'warkop' | 'taman', DateSpotTeleportConfig> = {
  kafe: {
    locationId: 'kafe',
    locationLabel: 'Kafe Kopi Senja',
    mcSpawn: { x: 322, y: 668, dir: 'down_right' },
    partnerSpawn: { x: 390, y: 668, dir: 'down_left' },
    transitionLabel: 'Menuju Kafe Kopi Senja',
    arrivalBubble: 'Aromanya enak banget!',
  },
  warkop: {
    locationId: 'warkop',
    locationLabel: 'Warkop Bang Den',
    mcSpawn: { x: 268, y: 526, dir: 'down_right' },
    partnerSpawn: { x: 338, y: 526, dir: 'down_left' },
    transitionLabel: 'Menuju Warkop Bang Den',
    arrivalBubble: 'Pesan mi dokdok yuk!',
  },
  taman: {
    locationId: 'area_kafe',
    locationLabel: 'Gazebo Taman',
    mcSpawn: { x: 678, y: 768, dir: 'down_right' },
    partnerSpawn: { x: 734, y: 796, dir: 'up_left' },
    transitionLabel: 'Menuju Gazebo Taman',
    arrivalBubble: 'Anginnya adem banget!',
  },
};

export interface DatePaymentReaction {
  affinityDelta: number;
  moodDelta: number;
  reactionMood: DialogueMood;
  getLine: (playerName: string, spotName: string) => string;
}

export interface NpcDatePaymentPreference {
  /** Gender NPC (sesuai npcs.json). */
  npcGender: Gender;
  /** Dialog singkat saat pacar cowok menawarkan diri bayar duluan (khusus MC cewek). */
  initiativeOfferLine?: (playerName: string, spotName: string) => string;
  /** Reaksi ketika MC ber-gender Cewek (`cewek`). */
  whenPlayerFemale?: Record<DatePayOption, DatePaymentReaction>;
  /** Reaksi ketika MC ber-gender Cowok (`cowok`). */
  whenPlayerMale?: Record<DatePayOption, DatePaymentReaction>;
  /** Reaksi khusus jika MC cowok terlalu sering meminta ditraktir (>= 2x). */
  frequentPartnerTreatOverride?: DatePaymentReaction;
}

export interface NpcAutoConfessScript {
  /** Ucapan NPC cowok saat menyatakan perasaan duluan ke MC cewek. */
  getConfessLine: (playerName: string) => string;
  /** Ucapan saat MC cewek memilih "Terima Langsung" (fallback jika node VN tidak ada). */
  getAcceptLine: (playerName: string) => string;
  /** Ucapan hangat & dewasa saat MC cewek memilih "Dipikir-pikir Dulu". */
  getThinkLaterLine: (playerName: string) => string;
}

/**
 * Dialog NPC cowok nembak duluan khusus untuk MC ber-gender Cewek.
 */
export const NPC_AUTO_CONFESS_SCRIPTS: Record<string, NpcAutoConfessScript> = {
  rendi: {
    getConfessLine: (p) =>
      `Eh ${p}, bentar deh... Aku udah nyimpen ini lumayan lama. Tiap hari ketemu kamu di kos sama kampus bikin hariku jauh lebih seru. Kamu mau nggak jadi pacarku?`,
    getAcceptLine: (p) =>
      `Serius nih, ${p}?! Wah, seneng banget aku! Mulai hari ini aku resmi jagain kamu di Nawasena ya!`,
    getThinkLaterLine: (p) =>
      `Haha santai aja kok, ${p}. Ambil waktu buat mikir dulu aja, nggak perlu buru-buru. Aku tetap di sini nungguin jawabanmu.`,
  },
  ferry: {
    getConfessLine: (p) =>
      `${p}, aku biasa jujur dan nggak suka muter-muter. Semenjak kenal kamu, kamu jadi alasan favoritku buat semangat tiap pagi. Maukah kamu pacaran sama aku?`,
    getAcceptLine: (p) =>
      `Yes! Makasih banyak, ${p}. Mulai sekarang kita lari bareng menghadapi hari-hari ke depan ya!`,
    getThinkLaterLine: (p) =>
      `Nggak masalah sama sekali, ${p}. Aku hargai banget kalau kamu mau pikirin pelan-pelan. Kabari aku kapan pun kamu siap ya.`,
  },
  gustavo: {
    getConfessLine: (p) =>
      `${p}, aku terbiasa menghitung banyak hal dalam bisnis, tapi soal perasaanku ke kamu aku nggak perlu ragu lagi. Aku pengin hubungan kita lebih dari sekadar teman. Mau jadi pasanganku?`,
    getAcceptLine: (p) =>
      `Keputusan terbaik yang pernah kudengar, ${p}. Mulai hari ini biar aku yang selalu ada di sisimu.`,
    getThinkLaterLine: (p) =>
      `Tentu, ${p}. Keputusan penting memang pantas dipikirkan matang-matang. Aku sabar menunggu waktu yang tepat untukmu.`,
  },
  arfi: {
    getConfessLine: (p) =>
      `...${p}, jujur aku bukan tipe yang gampang ngomong soal perasaan. Tapi selama ini cuma kamu yang bikin malam-malamku di Nawasena nggak terasa sepi. Mau jalan bareng aku... sebagai pacar?`,
    getAcceptLine: (p) =>
      `Syukurlah... Makasih udah percaya sama aku, ${p}. Aku bakal jaga kepercayaan itu baik-baik.`,
    getThinkLaterLine: (p) =>
      `Nggak apa-apa, ${p}. Aku ngerti kok. Pikirkan saja senyamannya kamu—sikapku ke kamu nggak akan berubah.`,
  },
  dimas: {
    getConfessLine: (p) =>
      `${p}, di luar urusan lab dan tugas, aku sadar tiap ngobrol sama kamu rasanya selalu tenang dan hangat. Kalau boleh jujur, aku suka sama kamu. Kamu mau jadi pacarku?`,
    getAcceptLine: (p) =>
      `Alhamdulillah... Makasih ya, ${p}. Rasanya lega banget akhirnya bisa jujur dan resmi bareng kamu.`,
    getThinkLaterLine: (p) =>
      `Santai aja, ${p}, aku nggak mau bikin kamu tertekan. Pikirkan pelan-pelan dulu ya, aku hargai ruangmu.`,
  },
};

export function getNpcAutoConfessScript(npcId: string): NpcAutoConfessScript {
  return (
    NPC_AUTO_CONFESS_SCRIPTS[npcId] || {
      getConfessLine: (p) =>
        `${p}, selama ini aku nyaman banget setiap kali bareng kamu. Kalau kamu punya perasaan yang sama, mau nggak kita resmi pacaran?`,
      getAcceptLine: (p) =>
        `Makasih banyak, ${p}! Aku senang banget mulai hari ini kita resmi berpacaran!`,
      getThinkLaterLine: (p) =>
        `Nggak apa-apa, ${p}. Ambil waktu buat berpikir dulu ya, aku hargai keputusanmu.`,
    }
  );
}

/**
 * Konfigurasi terpusat `datePaymentPreference` per NPC.
 * Mencakup seluruh 10 NPC romanceable (5 cowok + 5 cewek).
 */
export const datePaymentPreference: Record<string, NpcDatePaymentPreference> = {
  // =========================================================================
  // NPC COWOK (Inisiatif bayar duluan saat berkencan dengan MC Cewek)
  // =========================================================================
  gustavo: {
    npcGender: 'cowok',
    initiativeOfferLine: (p, spot) =>
      `Biar aku aja yang selesaikan tagihan di ${spot} ya, ${p}. Kamu cukup nikmati waktunya bareng aku.`,
    whenPlayerFemale: {
      partner_pays_all: {
        affinityDelta: 3,
        moodDelta: 5,
        reactionMood: 'happy',
        getLine: (p) =>
          `Senang rasanya kamu mau kutraktir tanpa sungkan, ${p}. Melihat kamu nyaman begini bikin aku merasa dihargai banget.`,
      },
      split_bill: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'normal',
        getLine: (p) =>
          `Oke, kita split bill ya, ${p}. Aku salut sama sikapmu yang mandiri dan adil—nggak masalah sama sekali.`,
      },
      mc_pays_all: {
        affinityDelta: -3,
        moodDelta: 0,
        reactionMood: 'sad',
        getLine: (p) =>
          `Eh... kamu beneran bayarin semuanya, ${p}? Aku tahu niatmu baik, tapi jujur aku agak sungkan dan sedikit kecewa... rasanya peranku sebagai cowok buat jaga dan traktir kamu malah keambil alih.`,
      },
    },
  },

  arfi: {
    npcGender: 'cowok',
    initiativeOfferLine: (p) =>
      `Udah, biar aku yang bayar semuanya, ${p}. Simpan aja dompetmu, hari ini bagianku.`,
    whenPlayerFemale: {
      partner_pays_all: {
        affinityDelta: 3,
        moodDelta: 5,
        reactionMood: 'happy',
        getLine: (p) =>
          `Makasih udah biarin aku traktir kamu, ${p}. Sederhana sih, tapi bisa ngurus hal kecil kayak gini buat kamu bikin hatiku tenang.`,
      },
      split_bill: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'normal',
        getLine: (p) =>
          `Baiklah, bagi dua ya, ${p}. Kamu selalu tahu cara bikin obrolan dan urusan kayak gini terasa dewasa dan nyaman.`,
      },
      mc_pays_all: {
        affinityDelta: -2,
        moodDelta: 0,
        reactionMood: 'sad',
        getLine: (p) =>
          `...Kamu yang bayar penuh, ${p}? Makasih, tapi jujur aku jadi nggak enak hati dan sedikit kecil hati. Sebagai cowok, rasanya kurang pas kalau aku cuma diam dibayarin semua.`,
      },
    },
  },

  rendi: {
    npcGender: 'cowok',
    initiativeOfferLine: (p, spot) =>
      `Tenang ${p}, tagihan di ${spot} hari ini biar aku yang beresin ya!`,
    whenPlayerFemale: {
      partner_pays_all: {
        affinityDelta: 2,
        moodDelta: 4,
        reactionMood: 'happy',
        getLine: (p) =>
          `Nah gitu dong, sekali-kali manja terima traktiranku, ${p}! Seneng banget liat kamu lahap dan happy.`,
      },
      split_bill: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'normal',
        getLine: (p) =>
          `Siap, split bill ala anak kos profesional! Asyik banget punya pacar yang pengertian kayak kamu, ${p}.`,
      },
      mc_pays_all: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'happy',
        getLine: (p) =>
          `Wih, serius aku ditraktir penuh nih, ${p}? Makasih banyak ya! Lain kali gantian aku yang traktir double deh!`,
      },
    },
  },

  ferry: {
    npcGender: 'cowok',
    initiativeOfferLine: (p) =>
      `Biar aku yang bayar ya, ${p}. Hari ini aku yang ngajak, jadi tanggung jawabku.`,
    whenPlayerFemale: {
      partner_pays_all: {
        affinityDelta: 2,
        moodDelta: 4,
        reactionMood: 'happy',
        getLine: (p) =>
          `Sip, beres! Senang banget bisa traktir kamu hari ini, ${p}. Semoga harimu makin berenergi!`,
      },
      split_bill: {
        affinityDelta: 2,
        moodDelta: 3,
        reactionMood: 'normal',
        getLine: (p) =>
          `Adil dan seimbang, aku suka gaya kamu yang sportif begitu, ${p}. Split bill beres!`,
      },
      mc_pays_all: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'happy',
        getLine: (p) =>
          `Wah, makasih banyak traktirannya, ${p}! Aku jadi semangat—besok giliranku yang traktir kamu ya.`,
      },
    },
  },

  dimas: {
    npcGender: 'cowok',
    initiativeOfferLine: (p, spot) =>
      `Udah ${p}, biar aku aja yang bayar bill di ${spot}. Kamu santai aja di sini.`,
    whenPlayerFemale: {
      partner_pays_all: {
        affinityDelta: 2,
        moodDelta: 4,
        reactionMood: 'happy',
        getLine: (p) =>
          `Senang banget bisa nraktir kamu dengan tenang kayak gini, ${p}. Rasanya penat ngurus lab langsung hilang.`,
      },
      split_bill: {
        affinityDelta: 2,
        moodDelta: 3,
        reactionMood: 'normal',
        getLine: (p) =>
          `Oke, kita patungan separuh-separuh ya, ${p}. Aku selalu menghargai cara berpikirmu yang dewasa.`,
      },
      mc_pays_all: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'happy',
        getLine: (p) =>
          `Eh, makasih banyak lho udah traktir aku, ${p}. Beneran perhatian banget, nanti gantian aku yang traktir ya!`,
      },
    },
  },

  // =========================================================================
  // NPC CEWEK (Penilaian & reaksi unik saat berkencan dengan MC Cowok)
  // =========================================================================
  lia: {
    npcGender: 'cewek',
    whenPlayerMale: {
      mc_pays_all: {
        affinityDelta: 3,
        moodDelta: 4,
        reactionMood: 'happy',
        getLine: (p) =>
          `Yeay, makasih udah traktir aku, ${p}! Rasanya diperhatiin banget—jadi makin semangat kencan lagi bareng kamu!`,
      },
      split_bill: {
        affinityDelta: 1,
        moodDelta: 1,
        reactionMood: 'normal',
        getLine: (p) =>
          `Oke, kita split bill ya, ${p}. Santai kok, sama-sama anak kos jadi wajar banget bagi dua.`,
      },
      partner_pays_all: {
        affinityDelta: -1,
        moodDelta: -1,
        reactionMood: 'sad',
        getLine: (p) =>
          `Oh... aku yang bayarin semuanya ya, ${p}? Nggak apa-apa sih, cuma agak sungkan aja... lain kali gantian ya.`,
      },
    },
  },

  dinda: {
    npcGender: 'cewek',
    whenPlayerMale: {
      mc_pays_all: {
        affinityDelta: 2,
        moodDelta: 3,
        reactionMood: 'happy',
        getLine: (p) =>
          `Makasih banyak ya, ${p}! Kamu manis banget udah mau bayarin kencan kita hari ini.`,
      },
      split_bill: {
        affinityDelta: 2,
        moodDelta: 3,
        reactionMood: 'happy',
        getLine: (p) =>
          `Split bill pas banget, ${p}! Rapi, adil, dan nggak bikin salah satu dari kita keberatan.`,
      },
      partner_pays_all: {
        affinityDelta: -1,
        moodDelta: -1,
        reactionMood: 'sad',
        getLine: (p) =>
          `Hmm, oke kali ini aku yang bayar ya, ${p}. Nggak masalah sih kalau sekali-sekali, cuma agak kaget aja.`,
      },
    },
    frequentPartnerTreatOverride: {
      affinityDelta: -2,
      moodDelta: -2,
      reactionMood: 'sad',
      getLine: (p) =>
        `Ehm, ${p}... aku nggak pelit kok, tapi kalau keseringan diminta bayarin terus, jujur aku jadi agak risih juga. Besok kita split bill aja ya.`,
    },
  },

  jessyln: {
    npcGender: 'cewek',
    whenPlayerMale: {
      split_bill: {
        affinityDelta: 3,
        moodDelta: 4,
        reactionMood: 'happy',
        getLine: (p) =>
          `Love this! Split bill itu paling elegan dan setara, ${p}. Aku suka banget kita saling menghargai kemandirian masing-masing!`,
      },
      mc_pays_all: {
        affinityDelta: 2,
        moodDelta: 3,
        reactionMood: 'happy',
        getLine: (p) =>
          `Aww, sweet banget sih ${p} mau traktir aku! Makasih ya, next time gantian aku yang traktir kamu!`,
      },
      partner_pays_all: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'happy',
        getLine: (p) =>
          `Santai aja, ${p}! Sekali-kali gantian aku yang traktir kamu itu seru kok—aku senang bisa manjain pacarku juga.`,
      },
    },
  },

  karin: {
    npcGender: 'cewek',
    whenPlayerMale: {
      split_bill: {
        affinityDelta: 3,
        moodDelta: 4,
        reactionMood: 'happy',
        getLine: (p) =>
          `Split bill pilihan yang paling nyaman buatku, ${p}. Rasanya sehat dan seimbang banget—makasih ya udah ngerti!`,
      },
      mc_pays_all: {
        affinityDelta: 2,
        moodDelta: 3,
        reactionMood: 'happy',
        getLine: (p) =>
          `Makasih banyak udah traktir aku, ${p}. Aku hargai banget perhatianmu hari ini, bikin capek jaga klinik langsung reda.`,
      },
      partner_pays_all: {
        affinityDelta: 1,
        moodDelta: 2,
        reactionMood: 'happy',
        getLine: (p) =>
          `Nggak apa-apa banget, ${p}! Sesekali aku yang traktir kamu malah bikin aku senang kok, santai aja ya.`,
      },
    },
  },

  tania: {
    npcGender: 'cewek',
    whenPlayerMale: {
      mc_pays_all: {
        affinityDelta: 3,
        moodDelta: 4,
        reactionMood: 'happy',
        getLine: (p) =>
          `Wah, makasih banyak traktirannya, ${p}! Jujur aku seneng banget tiap kamu perhatian sekecil ini!`,
      },
      split_bill: {
        affinityDelta: 2,
        moodDelta: 2,
        reactionMood: 'normal',
        getLine: (p) =>
          `Split bill? Santai aja, ${p}! Simpel, profesional, dan tetap seru buat quality time bareng kamu.`,
      },
      partner_pays_all: {
        affinityDelta: -1,
        moodDelta: -1,
        reactionMood: 'sad',
        getLine: (p) =>
          `Eh... oke deh, aku yang bayarin ya, ${p}. Agak canggung sedikit sih, tapi ya udah nggak apa-apa buat hari ini.`,
      },
    },
  },
};

/**
 * Mengambil reaksi kencan untuk pasangan apa pun (mendukung fallback aman untuk kombinasi gender apa pun).
 */
export function resolveDatePaymentReaction(
  npcId: string,
  playerGender: Gender,
  payOption: DatePayOption,
  partnerTreatedCountBefore: number
): DatePaymentReaction {
  const pref = datePaymentPreference[npcId];
  if (playerGender === 'cewek' && pref?.whenPlayerFemale?.[payOption]) {
    return pref.whenPlayerFemale[payOption];
  }
  if (playerGender === 'cowok' && pref?.whenPlayerMale?.[payOption]) {
    if (
      payOption === 'partner_pays_all' &&
      partnerTreatedCountBefore >= 1 &&
      pref.frequentPartnerTreatOverride
    ) {
      return pref.frequentPartnerTreatOverride;
    }
    return pref.whenPlayerMale[payOption];
  }

  // Fallback dewasa & aman (mis. untuk pasangan sesama gender atau NPC baru)
  if (payOption === 'split_bill') {
    return {
      affinityDelta: 2,
      moodDelta: 2,
      reactionMood: 'normal',
      getLine: (p) => `Split bill beres! Nyaman banget kencan santai bareng kamu, ${p}.`,
    };
  }
  if (payOption === 'mc_pays_all') {
    return {
      affinityDelta: 2,
      moodDelta: 3,
      reactionMood: 'happy',
      getLine: (p) => `Makasih banyak udah traktir hari ini, ${p}! Aku senang banget.`,
    };
  }
  return {
    affinityDelta: 1,
    moodDelta: 2,
    reactionMood: 'happy',
    getLine: (p) => `Santai aja ${p}, kali ini biar aku yang bayarin kencan kita ya.`,
  };
}
