import type { DailyGoal, KosLifeEvent, LifePhase, MajorId } from '../types';
import dailyGoalsConfig from './daily_goals.json';
import { getMajorDef } from './majors';

export const KOS_LIFE_EVENTS: KosLifeEvent[] = [
  {
    id: 'mati_lampu',
    title: 'Mati Lampu Se-Gang!',
    tag: 'Kejadian Kosan',
    theme: 'power',
    description:
      'Lampu kamar tiba-tiba padam dan kipas angin langsung berhenti berputar! Grup Wasap kosan ramai tanya kapan listrik nyala lagi.',
    choices: [
      {
        label: 'Nyalakan lilin & ngobrol di teras bareng Rendi',
        sublabel: 'Gratis · Mood +14 · Energi -6 · Rendi +8',
        energyDelta: -6,
        moodDelta: 14,
        affinityDeltas: { rendi: 8 },
        outcomeText:
          'Malam mati lampu jadi seru! Kamu dan Rendi cerita horor kosan sambil menikmati angin malam sampai listrik menyala.',
        wasapFromNpcId: 'rendi',
        wasapText: 'Hahaha seru banget tadi ngobrol pas mati lampu! Untung gak lama nyala lagi ya.',
      },
      {
        label: 'Ngungsi & numpang colokan di Warkop Bang Den',
        sublabel: 'Rp15.000 · Mood +18 · Energi +6 · Bang Den +8',
        costMoney: 15000,
        energyDelta: 6,
        moodDelta: 18,
        affinityDeltas: { bang_den: 8 },
        outcomeText:
          'Genset Warkop Bang Den jadi penyelamat! Sambil minum kopi hangat, HP tetap penuh dan pikiran segar lagi.',
      },
      {
        label: 'Patungan token listrik darurat dengan Bu Retno',
        sublabel: 'Rp25.000 · Energi +10 · Mood +10 · Bu Retno +10',
        costMoney: 25000,
        energyDelta: 10,
        moodDelta: 10,
        affinityDeltas: { bu_retno: 10 },
        outcomeText:
          'Listrik kamar kembali nyala lebih cepat! Bu Retno sangat berterima kasih atas inisiatifmu.',
        wasapFromNpcId: 'bu_retno',
        wasapText: 'Makasih banyak ya Nak sudah bantu urus token listrik tadi. Anak kos teladan!',
      },
    ],
  },
  {
    id: 'tanggal_tua',
    title: 'Mode Hemat Tanggal Tua',
    tag: 'Ujian Dompet',
    theme: 'budget',
    preferLateWeekOrLowMoney: true,
    description:
      'Dompet mulai menipis menjelang tagihan sewa kos bulanan. Waktunya menentukan strategi bertahan hidup ala mahasiswa perantau!',
    choices: [
      {
        label: 'Masak stok mi instan & telur di dapur kos',
        sublabel: 'Gratis · Lapar +28 · Mood -4',
        hungerDelta: 28,
        moodDelta: -4,
        outcomeText:
          'Menu andalan tanggal tua memang tidak pernah salah. Perut kenyang dan tabungan aman terjaga!',
      },
      {
        label: 'Makan paket lauk hemat di Warteg Pak Joko',
        sublabel: 'Rp12.000 · Lapar +38 · Mood +10 · Pak Joko +6',
        costMoney: 12000,
        hungerDelta: 38,
        moodDelta: 10,
        affinityDeltas: { pak_joko: 6 },
        outcomeText:
          'Pak Joko menambahkan ekstra orek tempe dan kerupuk gratis! Hemat tapi tetap bergizi.',
      },
      {
        label: 'Jual rangkuman catatan kuliah ke adik tingkat',
        sublabel: '+Rp45.000 · Energi -10 · Mood +8',
        gainMoney: 45000,
        energyDelta: -10,
        moodDelta: 8,
        outcomeText:
          'Catatan rapi selama kuliah ternyata laku keras! Saldo langsung bertambah untuk napas sampai gajian.',
      },
    ],
  },
  {
    id: 'hujan_sore',
    title: 'Hujan Deras & Tukang Bakso Lewat',
    tag: 'Suasana Kos',
    theme: 'rain',
    description:
      'Hujan deras mengguyur genteng kosan sore ini. Hawa sejuk banget—tiba-tiba terdengar bunyi mangkok tukang bakso lewat depan gang!',
    choices: [
      {
        label: 'Beli semangkok bakso kuah hangat',
        sublabel: 'Rp18.000 · Lapar +32 · Mood +20',
        costMoney: 18000,
        hungerDelta: 32,
        moodDelta: 20,
        outcomeText:
          'Kuah hangat plus sambal pedas saat hujan deras rasanya surga dunia! Mood langsung melambung.',
      },
      {
        label: 'Patungan gorengan & teh hangat bareng Lia',
        sublabel: 'Rp10.000 · Lapar +20 · Mood +16 · Lia +10',
        costMoney: 10000,
        hungerDelta: 20,
        moodDelta: 16,
        affinityDeltas: { lia: 10 },
        outcomeText:
          'Kamu dan Lia menikmati gorengan hangat di teras sambil cerita soal rencana liburan akhir semester.',
        wasapFromNpcId: 'lia',
        wasapText: 'Enak banget gorengannya tadi pas hujan! Kapan-kapan ngopi bareng di kafe yuk.',
      },
      {
        label: 'Rebahan santai dengar suara rintik hujan',
        sublabel: 'Gratis · Energi +18 · Mood +14',
        energyDelta: 18,
        moodDelta: 14,
        outcomeText:
          'Suara hujan bikin tidur siang singkatmu terasa super nyenyak tanpa keluar biaya sepeser pun.',
      },
    ],
  },
  {
    id: 'kiriman_ortu',
    title: 'Paket Kardus dari Rumah!',
    tag: 'Kejutan Hangat',
    theme: 'package',
    description:
      'Kang Epat mengantar paket kardus besar bertuliskan alamat rumah! Di dalamnya ada rendang kering buatan Ibu, kerupuk, dan amplop kecil.',
    choices: [
      {
        label: 'Bagi sebagian rendang ke Bu Retno',
        sublabel: '+Rp65.000 · Lapar +22 · Mood +18 · Bu Retno +12',
        gainMoney: 65000,
        hungerDelta: 22,
        moodDelta: 18,
        affinityDeltas: { bu_retno: 12 },
        outcomeText:
          'Bu Retno senang banget dapat rendang rumahan! Kamu juga menemukan uang jajan tambahan di dalam amplop.',
        wasapFromNpcId: 'bu_retno',
        wasapText: 'Wah rendang kiriman Ibumu enak sekali Nak! Sampaikan salam hangat Ibu ya.',
      },
      {
        label: 'Makan bareng Rendi & Dinda di ruang bersama',
        sublabel: '+Rp45.000 · Lapar +34 · Mood +22 · Rendi +8 · Dinda +8',
        gainMoney: 45000,
        hungerDelta: 34,
        moodDelta: 22,
        affinityDeltas: { rendi: 8, dinda: 8 },
        outcomeText:
          'Suasana kos mendadak hangat kayak di rumah sendiri! Semua kekenyangan dan semangat lagi.',
      },
    ],
  },
  {
    id: 'patungan_galon',
    title: 'Air Galon Kosan Habis!',
    tag: 'Kehidupan Kos',
    theme: 'kos',
    description:
      'Dispenser dapur kos bunyi kosong melompong saat kamu mau isi botol minum. Penghuni kos lagi patungan untuk beli galon isi ulang.',
    choices: [
      {
        label: 'Ikut patungan & bantu angkat galon bareng Ferry',
        sublabel: 'Rp10.000 · Energi -6 · Mood +14 · Ferry +10 · Bu Retno +6',
        costMoney: 10000,
        energyDelta: -6,
        moodDelta: 14,
        affinityDeltas: { ferry: 10, bu_retno: 6 },
        outcomeText:
          'Sekalian olahraga lengan! Ferry memuji tenagamu dan dispenser kos kembali penuh air dingin.',
      },
      {
        label: 'Ikut patungan uang saja',
        sublabel: 'Rp15.000 · Mood +6 · Bu Retno +4',
        costMoney: 15000,
        moodDelta: 6,
        affinityDeltas: { bu_retno: 4 },
        outcomeText:
          'Beres tanpa ribet! Stok air minum aman untuk beberapa hari ke depan.',
      },
    ],
  },
  {
    id: 'bocor_genteng',
    title: 'Sudut Plafon Rembes Air',
    tag: 'Kejadian Kosan',
    theme: 'kos',
    description:
      'Tetesan air hujan mulai jatuh di sudut dekat jendela kamar! Untung cepat ketahuan sebelum membasahi meja belajarmu.',
    choices: [
      {
        label: 'Tadah pakai ember & lapor Bu Retno',
        sublabel: 'Gratis · Energi -8 · Mood +6 · Bu Retno +10',
        energyDelta: -8,
        moodDelta: 6,
        affinityDeltas: { bu_retno: 10 },
        outcomeText:
          'Bu Retno langsung memanggil tukang untuk menambal genteng besok pagi. Barang-barangmu aman!',
      },
      {
        label: 'Beli lakban anti-air & bereskan cepat',
        sublabel: '+Rp20.000 ganti ongkos · Energi -6 · Mood +14',
        gainMoney: 20000,
        energyDelta: -6,
        moodDelta: 14,
        affinityDeltas: { bu_retno: 6 },
        outcomeText:
          'Rembesan langsung berhenti! Bu Retno mengganti uang lakban plus memberi bonus terima kasih.',
      },
    ],
  },
  {
    id: 'promo_kafe_jessyln',
    title: 'Promo Kopi Beli 1 Gratis 1!',
    tag: 'Info Nongkrong',
    theme: 'social',
    description:
      'Jessyln mengirim kabar kalau Kafe Kopi Senja lagi mengadakan promo mahasiswa beli 1 gratis 1 untuk Es Kopi Susu Aren hari ini!',
    choices: [
      {
        label: 'Patungan kopi & ngobrol tren desain bareng Jessyln',
        sublabel: 'Rp14.000 · Energi +22 · Mood +20 · Jessyln +10',
        costMoney: 14000,
        energyDelta: 22,
        moodDelta: 20,
        affinityDeltas: { jessyln: 10 },
        outcomeText:
          'Kopi hemat plus dapat banyak inspirasi styling outfit dan dekorasi kamar dari Jessyln!',
        wasapFromNpcId: 'jessyln',
        wasapText: 'Seru banget ngopi bareng tadi! Kalau mau cari outfit baru, cek koleksi di Toko ya!',
      },
      {
        label: 'Tahan dulu, fokus jaga pengeluaran',
        sublabel: 'Gratis · Mood +4',
        moodDelta: 4,
        outcomeText:
          'Disiplin finansial anak kos! Kamu tetap tenang karena saldo aman.',
      },
    ],
  },
  {
    id: 'sharing_arfi',
    title: 'Ajakan Diskusi Freelance Arfi',
    tag: 'Peluang Karier',
    theme: 'social',
    description:
      'Arfi mampir sejenak di gang kos dan mengajakmu ikut ngobrol soal cara mencari proyek sampingan sambil kuliah.',
    choices: [
      {
        label: 'Ikut brainstorming & bantu review deck Arfi',
        sublabel: '+Rp35.000 tip · Energi -10 · Mood +16 · Arfi +10',
        gainMoney: 35000,
        energyDelta: -10,
        moodDelta: 16,
        affinityDeltas: { arfi: 10 },
        outcomeText:
          'Masukanmu bikin presentasi Arfi makin tajam! Ia memberi tip kecil sebagai ucapan terima kasih.',
        wasapFromNpcId: 'arfi',
        wasapText: 'Thanks banget masukannya tadi! Nanti kalau sudah lulus, kita wajib kolaborasi proyek bareng.',
      },
      {
        label: 'Pamit istirahat dulu hari ini',
        sublabel: 'Gratis · Energi +10 · Mood +4',
        energyDelta: 10,
        moodDelta: 4,
        outcomeText:
          'Arfi mengerti kamu butuh rehat. Kalian sepakat ketemu lagi di Kafe atau Warkop lain waktu.',
      },
    ],
  },
];

export function getKosEventById(id: string | null): KosLifeEvent | undefined {
  if (!id) return undefined;
  return KOS_LIFE_EVENTS.find((e) => e.id === id);
}

export function pickKosEventForDay(
  dayOfWeek: number,
  money: number,
  seenIds: string[]
): KosLifeEvent {
  const unseen = KOS_LIFE_EVENTS.filter((e) => !seenIds.includes(e.id));
  const pool = unseen.length > 0 ? unseen : KOS_LIFE_EVENTS;

  // Strongly favor Tanggal Tua on days 5-7 or when money < Rp260.000 if unseen
  if ((dayOfWeek >= 5 || money < 260000) && pool.some((e) => e.id === 'tanggal_tua')) {
    return pool.find((e) => e.id === 'tanggal_tua')!;
  }
  // Favor Mati Lampu early so players experience the signature kos vibe cleanly
  if (seenIds.length === 0 && pool.some((e) => e.id === 'mati_lampu')) {
    return pool.find((e) => e.id === 'mati_lampu')!;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

export interface HangoutQuestTemplate {
  npcId: string;
  title: string;
  hint: string;
  hangoutLine: string;
  rewardMoney: number;
  rewardMood: number;
  rewardAffinity: number;
}

export const NPC_HANGOUT_QUESTS: HangoutQuestTemplate[] = [
  {
    npcId: 'rendi',
    title: 'Hangout bareng Rendi',
    hint: 'Gang Kos pagi · Kampus siang · Warkop sore',
    hangoutLine:
      'Kalian nongkrong santai sambil tukar cerita tugas kuliah dan gosip gang kos. Rendi mentraktir es teh manis!',
    rewardMoney: 25000,
    rewardMood: 12,
    rewardAffinity: 8,
  },
  {
    npcId: 'bu_retno',
    title: 'Bantu & sapa Bu Retno',
    hint: 'Depan Kos Bu Retno (06:00–21:00)',
    hangoutLine:
      'Kamu menemani Bu Retno mengecek kebersihan teras kos sambil ngobrol hangat. Bu Retno memberi camilan buatan rumah!',
    rewardMoney: 30000,
    rewardMood: 10,
    rewardAffinity: 8,
  },
  {
    npcId: 'dinda',
    title: 'Diskusi santai bareng Dinda',
    hint: 'Kampus 08:00–14:00 · Kafe 15:00–20:00',
    hangoutLine:
      'Kamu dan Dinda bertukar catatan kuliah serta rekomendasi buku. Obrolannya bikin pikiran makin jernih!',
    rewardMoney: 25000,
    rewardMood: 12,
    rewardAffinity: 8,
  },
  {
    npcId: 'lia',
    title: 'Ngobrol seru bareng Lia',
    hint: 'Gang Kos pagi · Kafe siang · Taman malam',
    hangoutLine:
      'Lia menunjukkan foto-foto pendakian terakhirnya sambil tertawa lepas. Energi positifnya langsung menular!',
    rewardMoney: 25000,
    rewardMood: 14,
    rewardAffinity: 8,
  },
  {
    npcId: 'bang_den',
    title: 'Nongkrong di Warkop Bang Den',
    hint: 'Gang Kos 09:00–13:00 · Warkop 14:00–23:00',
    hangoutLine:
      'Bang Den berbagi resep kopi tubruk andalannya sambil menyetel musik akustik santai. Serasa rumah kedua!',
    rewardMoney: 25000,
    rewardMood: 12,
    rewardAffinity: 8,
  },
  {
    npcId: 'jessyln',
    title: 'Ngopi & bahas outfit bareng Jessyln',
    hint: 'Kafe Kopi Senja (10:00–21:00)',
    hangoutLine:
      'Jessyln memberi tips mix-and-match gaya kasual kampus dan dekorasi kamar estetik. Seru banget!',
    rewardMoney: 30000,
    rewardMood: 14,
    rewardAffinity: 8,
  },
  {
    npcId: 'ferry',
    title: 'Ngobrol sehat bareng Ferry',
    hint: 'Taman pagi · Warteg siang · Gang sore',
    hangoutLine:
      'Ferry mengajarkan peregangan cepat buat anak kos yang sering duduk lama di depan laptop. Badan langsung segar!',
    rewardMoney: 25000,
    rewardMood: 12,
    rewardAffinity: 8,
  },
  {
    npcId: 'arfi',
    title: 'Tukar pikiran karier bareng Arfi',
    hint: 'Kampus 18:00–21:00 · Warkop malam · Kafe akhir pekan',
    hangoutLine:
      'Arfi menceritakan pengalamannya membagi waktu antara kuliah dan kerja proyek. Motivasimu langsung naik!',
    rewardMoney: 35000,
    rewardMood: 12,
    rewardAffinity: 8,
  },
];

export function getHangoutTemplate(npcId: string): HangoutQuestTemplate | undefined {
  return NPC_HANGOUT_QUESTS.find((q) => q.npcId === npcId);
}

export function generateDailyGoals(
  totalDaysPlayed: number,
  dayOfWeek: number,
  graduated: boolean,
  phase: LifePhase,
  majorId?: MajorId
): DailyGoal[] {
  const isClassDay = !graduated && dayOfWeek >= 1 && dayOfWeek <= 4;
  const seed = Math.max(0, totalDaysPlayed - 1);
  const shortMajor = getMajorDef(majorId).shortLabel;

  // Goal 1: Core daily progression goal
  const rewards = dailyGoalsConfig.rewards;
  const isPhase3Weekday = graduated && dayOfWeek >= 1 && dayOfWeek <= 5;
  const goal1: DailyGoal = isClassDay
    ? {
        id: `d${totalDaysPlayed}_class`,
        kind: 'attend_class',
        title: `Ikut 1 sesi Kelas ${shortMajor}`,
        hint: 'Kampus 08:00–13:00 (Tiba ≤08:15 bebas penalti!)',
        rewardMoney: rewards.classGoalMoney,
        rewardMood: 8,
        completed: false,
        claimed: false,
      }
    : isPhase3Weekday
      ? {
          id: `d${totalDaysPlayed}_work`,
          kind: 'work',
          title:
            dayOfWeek === 5
              ? 'Masuk kerja & terima Gajian Jumat!'
              : 'Masuk 1 shift kerja penuh waktu',
          hint:
            dayOfWeek === 5
              ? 'Kantor / Co-Working / Workstation · Slip gaji cair hari ini!'
              : 'Kantor / Co-Working / Workstation (Gajian tiap Jumat)',
          rewardMoney: rewards.workGoalMoney,
          rewardMood: 8,
          completed: false,
          claimed: false,
        }
      : {
          id: `d${totalDaysPlayed}_work`,
          kind: 'work',
          title: phase >= 3 ? 'Kerjakan proyek akhir pekan / freelance' : 'Ambil 1 shift kerja part-time',
          hint:
            phase >= 3
              ? 'Proyek Arfi/Gustavo atau shift Kafe/Warkop'
              : 'Kafe Kopi Senja atau Warkop Bang Den',
          rewardMoney: rewards.workGoalMoney,
          rewardMood: 8,
          completed: false,
          claimed: false,
        };

  // Goal 2: Rotating NPC Hangout Quest
  const hangout = NPC_HANGOUT_QUESTS[seed % NPC_HANGOUT_QUESTS.length];
  const goal2: DailyGoal = {
    id: `d${totalDaysPlayed}_hangout_${hangout.npcId}`,
    kind: 'hangout_npc',
    title: hangout.title,
    hint: hangout.hint,
    targetNpcId: hangout.npcId,
    rewardMoney: rewards.hangoutGoalMoney,
    rewardMood: hangout.rewardMood,
    rewardAffinity: hangout.rewardAffinity,
    completed: false,
    claimed: false,
  };

  // Goal 3: Cozy Kos Life / Self-Care Goal (rotates across study, eat, relax/pray, gift)
  const selfCareVariants: Omit<DailyGoal, 'id' | 'completed' | 'claimed'>[] = [
    {
      kind: 'study',
      title: 'Kerjakan tugas di meja belajar',
      hint: 'Interaksi meja laptop di kamar kos',
      rewardMoney: rewards.selfCareGoalMoney,
      rewardMood: 6,
    },
    {
      kind: 'eat_meal',
      title: 'Isi tenaga di Warteg / Warkop / Kafe',
      hint: 'Pesan makanan atau minuman hangat',
      rewardMoney: rewards.selfCareGoalMoney,
      rewardMood: 8,
    },
    {
      kind: 'relax_or_pray',
      title: 'Tenangkan pikiran di Masjid atau Taman',
      hint: 'Kunjungi Masjid Jami atau Gazebo Taman',
      rewardMoney: rewards.selfCareGoalMoney,
      rewardMood: 10,
    },
    {
      kind: 'give_gift',
      title: 'Beri 1 hadiah ke teman kos / kampus',
      hint: 'Beli hadiah di Toko lalu berikan ke NPC',
      rewardMoney: rewards.hangoutGoalMoney,
      rewardMood: 10,
    },
  ];
  const pickedSelfCare = selfCareVariants[seed % selfCareVariants.length];
  const goal3: DailyGoal = {
    id: `d${totalDaysPlayed}_life_${pickedSelfCare.kind}`,
    ...pickedSelfCare,
    completed: false,
    claimed: false,
  };

  return [goal1, goal2, goal3];
}
