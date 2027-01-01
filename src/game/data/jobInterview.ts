import type {
  GameState,
  JobApplicationLocation,
  LocationId,
  MajorId,
  NpcExpression,
} from '../types';

export interface JobInterviewOption {
  label: string;
  /** 23.33 / 23.34 = tepat (maks 70 untuk 3 soal), 8 = kurang tepat, 0 = salah/blunder */
  score: number;
  tier: 'best' | 'mid' | 'blunder';
  reaction: string;
  expression: NpcExpression;
}

export interface JobInterviewQuestion {
  id: string;
  /** Opsional untuk kompatibilitas bank soal lama berbasis venue */
  venue?: JobApplicationLocation;
  topic: string;
  prompt: string;
  options: [JobInterviewOption, JobInterviewOption, JobInterviewOption];
}

export interface JobInterviewOpener {
  venueTitle: string;
  venueSubtitle: string;
  greetingLines: string[];
  expression: NpcExpression;
}

export interface JobListingConfig {
  /** ID unik lowongan di NawaJobs (contoh: 'boga_kantin_head_chef') */
  jobId: string;
  /** ID job pada PROGRESSION.jobs (contoh: 'boga_head_chef') */
  workJobId: string;
  /** Opsional: cabang/venue bila satu workJobId melayani >1 lokasi */
  venue?: JobApplicationLocation;
  title: string;
  workplaceName: string;
  subtitle: string;
  allowedMajors: MajorId[];
  /** ID NPC pewawancara di src/game/data/npcs.json */
  interviewerNpcId: string;
  scheduleLabel: string;
  gameplayHint: string;
  baseSalary: number;
  hasTip: boolean;
  locationId: LocationId;
  accentBg: string;
  cooldownDays: number;
  passThreshold: number;
  opener: JobInterviewOpener;
  phoneOpener?: JobInterviewOpener;
  questions: JobInterviewQuestion[];
}

export const DEFAULT_INTERVIEW_PASS_THRESHOLD = 72;
export const DEFAULT_INTERVIEW_COOLDOWN_DAYS = 2;

export const KANTIN_INTERVIEW_QUESTIONS: JobInterviewQuestion[] = [
  {
    id: 'kantin_q_rush_stock',
    venue: 'kantin',
    topic: 'Kontrol Volume & Lunch Rush',
    prompt:
      'Pukul 12:10 antrean pegawai Nawa Corp sudah 18 orang, padahal ayam goreng di etalase tinggal 3 porsi dan satu batch penggorengan butuh 6 menit. Apa keputusan terbaikmu?',
    options: [
      {
        label:
          'Langsung naikkan batch baru di kedua wajan sambil tetap melayani 3 porsi tersisa dan tawarkan opsi menu pendamping cepat (telur/tahu tempe) bagi antrean berikutnya.',
        score: 23.34,
        tier: 'best',
        reaction:
          'Tepat! Paralel produksi di dua wajan plus komunikasi opsi cepat jaga arus kasir tetap mengalir tanpa bikin tamu kecewa.',
        expression: 'happy',
      },
      {
        label:
          'Hentikan serving 5 menit agar seluruh kru bisa fokus menggoreng batch besar sekaligus, lalu buka antrean lagi saat etalase penuh.',
        score: 8,
        tier: 'mid',
        reaction:
          'Terdengar rapi di dapur, tapi jam istirahat pegawai cuma 45 menit—berhenti 5 menit bikin antrean bubar ke luar kantor.',
        expression: 'neutral',
      },
      {
        label:
          'Sajikan porsi lauk 25% lebih kecil sementara dan tambah porsi nasi supaya 3 porsi ayam cukup untuk 5 pegawai pertama sambil menunggu.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Kelihatannya hemat, tapi motong gramasi lauk sepihak di jam ramai langsung memicu komplain ke HR Nawa Corp!',
        expression: 'tired',
      },
    ],
  },
  {
    id: 'kantin_q_food_cost',
    venue: 'kantin',
    topic: 'Strategi Food Cost Kontrak Katering',
    prompt:
      'Harga cabai rawit dan minyak goreng naik 30% bulan ini, sementara harga paket makan siang Kantin Nawa Corp terkunci Rp20.000 oleh kontrak bulanan. Bagaimana kamu menjaga margin?',
    options: [
      {
        label:
          'Terapkan sendok takar gramasi ketat, gunakan minyak berfilter terjadwal, dan susun rotasi menu harian berbahan musiman agar food cost rata-rata mingguan tetap di bawah 35%.',
        score: 23.33,
        tier: 'best',
        reaction:
          'Nah, ini cara berpikir Head Chef katering! Main di rata-rata food cost mingguan, portion control, dan waste reduction tanpa nurunin kualitas.',
        expression: 'happy',
      },
      {
        label:
          'Kurangi jumlah lauk pilihan di etalase menjadi satu jenis saja setiap hari dan hapus sambal gratis menjadi add-on berbayar Rp3.000.',
        score: 8,
        tier: 'mid',
        reaction:
          'Marginnya memang cepat tertolong, tapi sambal itu nyawa kantin—bikin add-on mendadak rawan menurunkan volume penjualan harian.',
        expression: 'neutral',
      },
      {
        label:
          'Beli minyak curah non-standar dan stok cabai kualitas dua dari pasar sore supaya harga modal langsung turun drastis minggu ini.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Aduh, nurunin kualitas bahan pokok bikin rasa anjlok dan rawan isu higienitas—sekali pegawai sakit perut, kontrak katering langsung putus.',
        expression: 'tired',
      },
    ],
  },
  {
    id: 'kantin_q_prep_efficiency',
    venue: 'kantin',
    topic: 'Persiapan Pagi & Kualitas Etalase',
    prompt:
      'Untuk memenuhi target 100 porsi makan siang, staf dapur mengusulkan menggoreng seluruh 100 potong ayam sekaligus pukul 08:30 agar siang tinggal santai melayani. Pendapatmu?',
    options: [
      {
        label:
          'Lakukan pre-prep marinasi 100% pagi hari, tapi goreng bertahap (70% menjelang buka & 30% refill saat rush) agar tekstur tetap renyah dan minim sisa.',
        score: 23.33,
        tier: 'best',
        reaction:
          'Spot on! Batch cooking bertahap bikin ayam tetap kriuk pas jam 12 dan kalau hujan/kantor sepi, sisa bahan mentah masih aman masuk chiller.',
        expression: 'happy',
      },
      {
        label:
          'Setuju digoreng semua pukul 08:30, asalkan ditaruh di etalase pemanas suhu tinggi supaya tetap hangat sampai pukul 14:00.',
        score: 8,
        tier: 'mid',
        reaction:
          'Suhu pemanas memang bikin hangat, tapi ayam 4 jam di warmer jadi kering, keras, dan kalau siang sepi semuanya jadi food waste.',
        expression: 'neutral',
      },
      {
        label:
          'Jangan goreng apa pun sebelum pukul 12:00—masak fresh per pesanan saja agar seluruh pegawai mendapat ayam baru angkat dari wajan.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Untuk kafe fine dining oke, tapi di Kantin Nawa Corp masak per order bikin antrean 100 orang nggak akan kelar sampai jam 2 siang!',
        expression: 'tired',
      },
    ],
  },
  {
    id: 'kantin_q_fifo_waste',
    venue: 'kantin',
    topic: 'FIFO & Keamanan Pangan Katering',
    prompt:
      'Pukul 08:15 kamu menemukan 2 kg daging soto sisa persiapan kemarin masih dingin di chiller, tetapi aromanya sedikit berubah meski belum berlendir. Apa langkahmu?',
    options: [
      {
        label:
          'Tolak penggunaan batch tersebut, catat di waste log untuk evaluasi porsi order berikutnya, dan olah stok segar sesuai standar FIFO.',
        score: 23.33,
        tier: 'best',
        reaction:
          'Tegas dan profesional! Di katering kantor, satu kasus keracunan bisa menghancurkan bisnis dalam sehari. Waste log bikin kita belajar buat besok.',
        expression: 'happy',
      },
      {
        label:
          'Rebus ulang dengan rempah soto dan jahe lebih banyak selama 40 menit agar bakteri mati dan aromanya kembali segar.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Bahaya! Toksin bakteri tertentu nggak hilang walau direbus lama. Aroma berubah itu sinyal keras buat dibuang, bukan ditutup rempah.',
        expression: 'tired',
      },
      {
        label:
          'Sortir potongan yang masih segar untuk dijadikan menu karyawan dapur saja, sedangkan tamu kantin diberi daging baru.',
        score: 8,
        tier: 'mid',
        reaction:
          'Keselamatan tim dapur sama pentingnya dengan pelanggan—kalau tim ikut tumbang, siapa yang jaga operasional besok?',
        expression: 'neutral',
      },
    ],
  },
];

export const KAFE_INTERVIEW_QUESTIONS: JobInterviewQuestion[] = [
  {
    id: 'kafe_q_complaint_sauce',
    venue: 'kafe',
    topic: 'Penanganan Komplain & Konsistensi Rasa',
    prompt:
      'Seorang tamu foodie yang sedang memotret menu mengeluh Pasta Krim Keju terasa terlalu asin dibanding kunjungannya minggu lalu. Meja lain juga sedang ramai. Langkah pertamamu?',
    options: [
      {
        label:
          'Minta maaf tanpa defensif, langsung buatkan porsi pengganti yang dicicipi dulu sebelum keluar, lalu audit takaran garam/kaldu shift hari itu bersama tim.',
        score: 23.34,
        tier: 'best',
        reaction:
          'Berani tanggung jawab dan langsung tutup akar masalahnya! Tamu kafe paling menghargai service recovery yang cepat dan tulus.',
        expression: 'happy',
      },
      {
        label:
          'Tawarkan segelas air mineral gratis dan diskon 20% di struk agar dapur tidak terganggu membuat ulang di tengah jam ramai.',
        score: 8,
        tier: 'mid',
        reaction:
          'Diskon memang membantu meredam emosi, tapi tamu tetap pulang dengan pengalaman rasa yang gagal dan foto review kurang enak.',
        expression: 'neutral',
      },
      {
        label:
          'Jelaskan dengan sopan bahwa minggu ini kafe memakai keju parmesan impor yang memang karakternya lebih gurih-asin.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Meski sopan, jawaban itu terdengar membela diri. Kalau bahan baku berubah lebih asin, justru resep garamnya yang harus disesuaikan!',
        expression: 'tired',
      },
    ],
  },
  {
    id: 'kafe_q_plating_rush',
    venue: 'kafe',
    topic: 'Plating & Sinkronisasi Makanan–Kopi',
    prompt:
      'Saat golden hour, 3 bon masuk bersamaan. Pancake milik Meja 2 sudah matang cantik, tapi Iced Matcha pasangannya masih butuh 20 detik lagi diracik. Apa keputusanmu?',
    options: [
      {
        label:
          'Tahan plating sirup maple 15 detik hingga minuman hampir siap, lalu drizzle sirup tepat sebelum lonceng pass agar pancake tetap hangat & tidak lembek saat disajikan bareng.',
        score: 23.33,
        tier: 'best',
        reaction:
          'Detail banget! Banyak chef lupa sirup yang dituang terlalu cepat bikin pancake bantet. Timing 15 detik itu yang bikin kualitas Kafe Kopi Senja beda.',
        expression: 'happy',
      },
      {
        label:
          'Langsung tuang semua sirup & stroberi sekarang lalu kirim piring ke Meja 2 duluan tanpa menunggu kopinya agar bon terlihat cepat.',
        score: 8,
        tier: 'mid',
        reaction:
          'Cepat sih, tapi untuk konsep a la carte kafe—apalagi tamu yang suka foto bareng kopi—penyajian terpisah bikin pengalaman meja kurang utuh.',
        expression: 'neutral',
      },
      {
        label:
          'Masukkan kembali pancake yang sudah matang ke oven panas selama 30 detik sambil menunggu kopi selesai supaya tetap ngebul.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Waduh, masuk oven ulang 30 detik bikin pinggiran pancake kering dan overcook! Lebih baik atur waktu tuang garnishnya.',
        expression: 'tired',
      },
    ],
  },
  {
    id: 'kafe_q_pairing_standard',
    venue: 'kafe',
    topic: 'Standar Dapur & Pairing Menu Kafe',
    prompt:
      'Stok stroberi segar untuk garnish Croissant Berry mendadak menipis tinggal 2 porsi di tengah shift sore, sementara masih ada 3 jam operasional. Apa strategimu?',
    options: [
      {
        label:
          'Update papan ketersediaan (86 alert) ke kasir untuk sisa 2 porsi, lalu rekomendasikan Croissant Cokelat atau Toast Maple sebagai alternatif pairing kopi yang sama kuat.',
        score: 23.33,
        tier: 'best',
        reaction:
          'Keren! Komunikasi "86" ke front-of-house plus rekomendasi pengganti jaga standar kualitas tetap konsisten tanpa PHP-in tamu.',
        expression: 'happy',
      },
      {
        label:
          'Iris stroberi menjadi potongan super tipis agar 2 porsi bisa direnggangkan untuk 6 pesanan sampai kafe tutup.',
        score: 8,
        tier: 'mid',
        reaction:
          'Memang kelihatan solutif, tapi plating jadi kelihatan pelit banget—padahal visual itu nilai jual utama Kafe Kopi Senja.',
        expression: 'neutral',
      },
      {
        label:
          'Tetap terima pesanan Croissant Berry lalu ganti diam-diam topping stroberi dengan sirup maple saat disajikan agar tamu tidak kecewa ditolak.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Jangan pernah ganti bahan tanpa izin tamu! Selain soal rasa, bagaimana kalau tamu punya alergi atau ekspektasi tertentu?',
        expression: 'tired',
      },
    ],
  },
  {
    id: 'kafe_q_burnt_croissant',
    venue: 'kafe',
    topic: 'Quality Control & Standar Visual',
    prompt:
      'Satu croissant yang baru keluar dari oven bagian atasnya agak gosong gelap karena timer terlewat 8 detik, padahal tamu VIP sedang menunggu. Apa tindakanmu?',
    options: [
      {
        label:
          'Buang croissant gosong, panggang ulang yang baru sambil minta tim menginformasikan estimasi 1 menit tambahan dengan ramah ke tamu.',
        score: 23.33,
        tier: 'best',
        reaction:
          'Standar Pastry & Line Cook sejati! Tamu jauh lebih rela nunggu 1 menit buat pastry sempurna daripada dapat croissant pahit.',
        expression: 'happy',
      },
      {
        label:
          'Siram saus cokelat kental menutupi seluruh bagian atas yang gelap agar warna gosong tidak terlihat di foto.',
        score: 0,
        tier: 'blunder',
        reaction:
          'Warna mungkin ketutup cokelat, tapi pas digigit aroma hangus sama pahitnya langsung bikin reputasi kafe rusak.',
        expression: 'tired',
      },
      {
        label:
          'Kikis tipis bagian kulit atas yang gelap dengan pisau roti lalu taburi gula halus tebal sebelum disajikan.',
        score: 8,
        tier: 'mid',
        reaction:
          'Tekstur flaky croissant langsung rusak kalau dikikis, dan aroma gosongnya masih nempel. Mending panggang ulang sebentar.',
        expression: 'neutral',
      },
    ],
  },
];

/**
 * Registry data-driven lowongan NawaJobs.
 * Jurusan lain (IT/Manajemen/Ilkom/Seni Rupa/Kesehatan) tinggal ditambahkan di sini pada Tahap 2.
 */
export const JOB_LISTINGS: JobListingConfig[] = [
  {
    jobId: 'boga_kantin_head_chef',
    workJobId: 'boga_head_chef',
    venue: 'kantin',
    title: 'Head Chef',
    workplaceName: 'Kantin Nawa Corp',
    subtitle: 'Katering & Lunch Rush Pegawai · Usaha Sampingan Bang Tegar',
    allowedMajors: ['tata_boga'],
    interviewerNpcId: 'tegar',
    scheduleLabel: 'Senin–Jumat · 08:00–14:00 (2 Fase: Persiapan + Lunch Rush)',
    gameplayHint:
      'Menu rotasi harian (Ayam Geprek, Soto Betawi, Teriyaki, Rendang, Ayam Bakar Madu) · Drag-and-drop',
    baseSalary: 180000,
    hasTip: true,
    locationId: 'area_kantor',
    accentBg: 'bg-[#C96B36]',
    cooldownDays: DEFAULT_INTERVIEW_COOLDOWN_DAYS,
    passThreshold: DEFAULT_INTERVIEW_PASS_THRESHOLD,
    opener: {
      venueTitle: 'Kantin Nawa Corp',
      venueSubtitle: 'Interview Head Chef · Usaha Katering & Lunch Rush',
      greetingLines: [
        'Halo! Makasih udah kirim CV lewat NawaJobs dan datang tepat waktu ke Kantin Nawa Corp.',
        'Biar satu visi dari awal ya: usaha utama gue memang Kafe Kopi Senja, tapi Kantin Nawa Corp ini usaha tambahan sekaligus lini katering harian gue buat ratusan anak kantor.',
        'Di sini tantangannya bukan cuma enak, tapi volume porsi ratusan pax, disiplin food cost, dan kontrol ritme lunch rush jam 12 siang. Gue kasih 3 studi kasus nyata—semua pilihannya kelihatan masuk akal, jadi pikirin matang-matang ya!',
      ],
      expression: 'happy',
    },
    phoneOpener: {
      venueTitle: 'Interview NawaJobs · Bang Tegar',
      venueSubtitle: 'Seleksi Head Chef · Kantin Nawa Corp',
      greetingLines: [
        'Halo! Ini Bang Tegar. CV lo dari NawaJobs udah gue baca lengkap termasuk riwayat shift sama IPK-nya.',
        'Gue lagi cari Head Chef yang nggak cuma jago masak, tapi juga tajam ambil keputusan pas dapur lagi panas. Gue nilai 70% dari jawaban interview ini dan 30% dari akumulasi IPK lo.',
        'Kita mulai 3 studi kasusnya sekarang ya—hati-hati, semua opsi terdengar masuk akal!',
      ],
      expression: 'neutral',
    },
    questions: KANTIN_INTERVIEW_QUESTIONS,
  },
  {
    jobId: 'boga_kafe_pastry_cook',
    workJobId: 'boga_head_chef',
    venue: 'kafe',
    title: 'Pastry & Line Cook',
    workplaceName: 'Kafe Kopi Senja',
    subtitle: 'A La Carte, Plating & Pairing Kopi · Flagship Bang Tegar',
    allowedMajors: ['tata_boga'],
    interviewerNpcId: 'tegar',
    scheduleLabel: 'Setiap Hari · 12:00–20:00 (Golden Hour)',
    gameplayHint: 'Oven & Pastry + Mesin Kopi (Klik Cepat, wajib interview)',
    baseSalary: 180000,
    hasTip: true,
    locationId: 'kafe',
    accentBg: 'bg-[#6F4429]',
    cooldownDays: DEFAULT_INTERVIEW_COOLDOWN_DAYS,
    passThreshold: DEFAULT_INTERVIEW_PASS_THRESHOLD,
    opener: {
      venueTitle: 'Kafe Kopi Senja',
      venueSubtitle: 'Interview Pastry & Line Cook · Standar Rasa, Plating & Layanan Kafe',
      greetingLines: [
        'Duduk santai dulu, kopi aman kan? Makasih udah lamar lewat NawaJobs dan datang ke Kafe Kopi Senja.',
        'Di kafe ini, tamu bayar bukan cuma buat kenyang—mereka datang buat standar rasa yang konsisten, plating yang fotogenik, pairing kopi yang pas, dan cara kita handle komplain dengan berkelas.',
        'Gue punya 3 skenario dapur kafe yang agak menjebak. Gue juga bakal gabungin nilai interview lo (70%) sama rekam akademik IPK lo (30%). Siap?',
      ],
      expression: 'happy',
    },
    phoneOpener: {
      venueTitle: 'Interview NawaJobs · Bang Tegar',
      venueSubtitle: 'Seleksi Pastry & Line Cook · Kafe Kopi Senja',
      greetingLines: [
        'Halo! Ini Bang Tegar. CV lo dari NawaJobs udah gue baca lengkap termasuk riwayat shift sama IPK-nya.',
        'Gue lagi cari Pastry & Line Cook yang teliti soal rasa, timing kopi, dan pelayanan tamu. Gue nilai 70% dari jawaban interview ini dan 30% dari akumulasi IPK lo.',
        'Kita mulai 3 studi kasusnya sekarang ya—hati-hati, semua opsi terdengar masuk akal!',
      ],
      expression: 'neutral',
    },
    questions: KAFE_INTERVIEW_QUESTIONS,
  },
];

export function getJobListingById(jobId?: string | null): JobListingConfig | undefined {
  if (!jobId) return undefined;
  return JOB_LISTINGS.find((l) => l.jobId === jobId);
}

export function getJobListingForVenue(
  venue?: JobApplicationLocation | null
): JobListingConfig | undefined {
  if (!venue) return undefined;
  return JOB_LISTINGS.find((l) => l.venue === venue);
}

export function getJobListingsForMajor(majorId?: MajorId | null): JobListingConfig[] {
  const safeMajor: MajorId = majorId || 'it';
  return JOB_LISTINGS.filter((l) => l.allowedMajors.includes(safeMajor));
}

export function computeInterviewIpkScore(state: GameState): number {
  const ipk = Math.max(0, Math.min(4.0, state.ipk || 0));
  return Number(Math.min(30, (ipk / 4.0) * 30).toFixed(1));
}

/**
 * Rumus Kelulusan Interview NawaJobs:
 * - Jawaban Interview: maks 70 poin (3 soal × ~23.33)
 * - Kontribusi IPK: maks 30 poin -> Math.min(30, (ipk / 4.0) * 30)
 * - Bonus kedekatan NPC pewawancara (opsional, default 0)
 */
export function computeInterviewTotalScore(
  rawInterviewPoints: number,
  ipkScore: number,
  passThreshold: number = DEFAULT_INTERVIEW_PASS_THRESHOLD,
  affinityBonus: number = 0
): {
  interviewScore: number;
  ipkScore: number;
  affinityBonus: number;
  totalScore: number;
  passed: boolean;
} {
  const interviewScore = Number(Math.min(70, Math.max(0, rawInterviewPoints)).toFixed(1));
  const clampedIpk = Number(Math.min(30, Math.max(0, ipkScore)).toFixed(1));
  const bonus = Number(Math.max(0, affinityBonus).toFixed(1));
  const totalScore = Number(Math.min(100, interviewScore + clampedIpk + bonus).toFixed(1));
  return {
    interviewScore,
    ipkScore: clampedIpk,
    affinityBonus: bonus,
    totalScore,
    passed: totalScore >= passThreshold,
  };
}

export function pickJobInterviewQuestions(
  jobId: string,
  seed: number
): JobInterviewQuestion[] {
  const listing = getJobListingById(jobId);
  const sourcePool = listing
    ? [...listing.questions]
    : [...KANTIN_INTERVIEW_QUESTIONS.slice(0, 2), ...KAFE_INTERVIEW_QUESTIONS.slice(0, 2)];

  let s = Math.abs(Math.floor(seed)) || 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s;
  };

  for (let i = sourcePool.length - 1; i > 0; i--) {
    const j = nextRand() % (i + 1);
    const tmp = sourcePool[i];
    sourcePool[i] = sourcePool[j];
    sourcePool[j] = tmp;
  }

  return sourcePool.slice(0, 3).map((q) => {
    const opts = [...q.options] as [
      JobInterviewOption,
      JobInterviewOption,
      JobInterviewOption,
    ];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = nextRand() % (i + 1);
      const tmp = opts[i];
      opts[i] = opts[j];
      opts[j] = tmp;
    }
    return { ...q, options: opts };
  });
}
