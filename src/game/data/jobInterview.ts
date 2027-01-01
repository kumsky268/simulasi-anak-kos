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
  /** Active work days (1=Senin .. 7=Minggu) */
  workDays: number[];
  /** Shift start hour label for first-day reminder (contoh: '08:00') */
  startHourLabel: string;
  /** Short readable workplace label (contoh: 'Kantor Nawa Corp') */
  workplaceLabel: string;
  /** Optional custom template: supports {role}, {workplace}, {startHour}, {schedule} */
  firstDayMessageTemplate?: string;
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
    workDays: [1, 2, 3, 4, 5],
    startHourLabel: '08:00',
    workplaceLabel: 'Kantin Nawa Corp',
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
    workDays: [1, 2, 3, 4, 5, 6, 7],
    startHourLabel: '12:00',
    workplaceLabel: 'Kafe Kopi Senja',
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
  {
    jobId: 'seni_desainer_grafis',
    workJobId: 'seni_desainer_grafis',
    venue: 'kantor',
    title: 'Desainer Grafis',
    workplaceName: 'Nawa Corp',
    subtitle: 'Kampanye Brand, Layout & Identitas Visual · Tim Pak Hendra',
    allowedMajors: ['seni_desain'],
    interviewerNpcId: 'hendra',
    scheduleLabel: 'Senin–Jumat · 08:00–17:00 (Pagi 08–12 · Istirahat 12–13 · Siang 13–17)',
    workDays: [1, 2, 3, 4, 5],
    startHourLabel: '08:00',
    workplaceLabel: 'Kantor Nawa Corp',
    gameplayHint: '2 Sesi Acak/Hari dari 5 Engine Kantor (Triage, Kanban, Anomali, SOP, Chat)',
    baseSalary: 180000,
    hasTip: true,
    locationId: 'kantor_workspace',
    accentBg: 'bg-[#365775]',
    cooldownDays: DEFAULT_INTERVIEW_COOLDOWN_DAYS,
    passThreshold: DEFAULT_INTERVIEW_PASS_THRESHOLD,
    opener: {
      venueTitle: 'Nawa Corp · Divisi Kreatif',
      venueSubtitle: 'Interview Desainer Grafis · Bersama Pak Hendra',
      greetingLines: [
        'Silakan duduk. Saya sudah meninjau CV kamu dari NawaJobs beserta rekam akademik IPK-nya.',
        'Di Nawa Corp, desainer bukan sekadar membuat visual yang bagus—tetapi menjaga konsistensi brand guideline, disiplin deadline, dan tetap tenang saat revisi klien datang mendadak.',
        'Saya siapkan 3 studi kasus kerja nyata. Penilaian saya 70% dari kualitas jawabanmu dan 30% dari IPK kelulusan. Siap?',
      ],
      expression: 'neutral',
    },
    phoneOpener: {
      venueTitle: 'Interview NawaJobs · Pak Hendra',
      venueSubtitle: 'Seleksi Desainer Grafis · Nawa Corp',
      greetingLines: [
        'Halo, ini Pak Hendra dari Nawa Corp. CV kamu lewat NawaJobs sudah saya terima.',
        'Mari kita uji cara berpikirmu lewat 3 studi kasus seputar brand guideline, revisi mendadak, dan manajemen deadline. Bobot: 70% interview + 30% IPK.',
      ],
      expression: 'neutral',
    },
    questions: [
      {
        id: 'seni_dg_q_revisi_mendadak',
        topic: 'Revisi Klien Mendadak',
        prompt:
          'Dua jam sebelum materi kampanye Nawa Corp dicetak, klien meminta perubahan headline, tambahan badge promo besar, dan geser foto produk ke kiri. Apa langkah terbaikmu?',
        options: [
          {
            label:
              'Evaluasi dampak perubahan terhadap grid & keterbacaan, kirim 1 alternatif tata letak rapi yang tetap mematuhi brand guideline lengkap dengan konfirmasi tertulis estimasi cetak.',
            score: 23.34,
            tier: 'best',
            reaction:
              'Tepat! Respons cepat namun tetap terukur dan menjaga standar brand—klien merasa didengar tanpa mengorbankan kualitas cetak.',
            expression: 'happy',
          },
          {
            label:
              'Langsung masukkan semua permintaan persis seperti pesan klien tanpa menyesuaikan ukuran font atau ruang kosong supaya cepat selesai sebelum jam cetak.',
            score: 8,
            tier: 'mid',
            reaction:
              'Memang cepat, tapi materi yang penuh sesak merusak reputasi desain Nawa Corp dan sering memicu komplain susulan dari klien sendiri.',
            expression: 'neutral',
          },
          {
            label:
              'Tolak revisi secara tegas karena waktu sudah di bawah dua jam dan kirim file lama ke percetakan.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Menolak sepihak tanpa memberi opsi jalan tengah bisa memutus kerja sama klien besar. Komunikasi solutif itu wajib di agensi.',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'seni_dg_q_brand_guideline',
        topic: 'Konsistensi Brand Guideline',
        prompt:
          'Tim marketing meminta poster produk baru memakai warna neon pink mencolok yang tidak ada di brand guideline Nawa Corp agar "lebih viral di media sosial". Bagaimana sikapmu?',
        options: [
          {
            label:
              'Tawarkan solusi turunan warna aksen yang lebih dinamis namun tetap satu keluarga dengan palet resmi brand, lalu tunjukkan perbandingan mockup di feed.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Bagus sekali. Kamu bisa menjembatani energi kampanye tanpa mematahkan identitas visual jangka panjang perusahaan.',
            expression: 'happy',
          },
          {
            label:
              'Gunakan neon pink sepenuhnya untuk poster itu saja asalkan logo Nawa Corp di pojok bawah tetap memakai warna asli.',
            score: 8,
            tier: 'mid',
            reaction:
              'Identitas brand bukan cuma soal logo. Jika setiap divisi melanggar palet utama, audiens sulit mengenali materi kita.',
            expression: 'neutral',
          },
          {
            label:
              'Kirimkan PDF brand guideline tanpa diskusi lebih lanjut dan minta tim marketing mengulang brief dari nol.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Terlalu kaku. Di dunia kerja, desainer perlu berkolaborasi menjelaskan alasannya dengan visual, bukan melempar dokumen mentah.',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'seni_dg_q_deadline',
        topic: 'Manajemen Deadline & Prioritas',
        prompt:
          'Pada hari Kamis kamu memegang 3 proyek sekaligus: pitch deck direksi (besok pagi), banner event bulanan (Senin), dan template slide internal (minggu depan). Bagaimana mengatur ritmenya?',
        options: [
          {
            label:
              'Kunci prioritas pitch deck direksi terlebih dahulu dengan milestone review sore ini, laporkan jadwal penyelesaian banner dan template secara transparan kepada manajer.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Disiplin dan rapi! Manajemen prioritas serta transparansi progres adalah kualitas utama yang saya cari untuk tim kreatif Nawa Corp.',
            expression: 'happy',
          },
          {
            label:
              'Kerjakan ketiga desain secara paralel bergantian setiap satu jam supaya semua klien melihat adanya progres hari ini.',
            score: 8,
            tier: 'mid',
            reaction:
              'Context switching berlebihan sering menurunkan fokus visual dan bikin pitch deck besok pagi jadi terburu-buru.',
            expression: 'neutral',
          },
          {
            label:
              'Selesaikan template slide internal dulu karena paling mudah dan cepat, baru kerjakan pitch deck direksi saat malam.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Itu menunda risiko besar. Jika pitch deck bermasalah tengah malam, tidak ada waktu lagi untuk revisi atau persetujuan!',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'seni_dg_q_hierarchy',
        topic: 'Hirarki Tipografi & Keterbacaan',
        prompt:
          'Saat membuat poster promo untuk layar HP dan billboard kantor, teks informasi tanggal & lokasi tampak tenggelam dibanding ilustrasi latar. Solusi paling tepat?',
        options: [
          {
            label:
              'Rapikan hirarki ukuran teks, tambahkan kontras latar/overlay halus di area teks, dan uji keterbacaan di jarak jauh maupun ukuran thumbnail HP.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Tajam dan praktis. Desain yang baik wajib komunikatif di berbagai ukuran layar, bukan hanya cantik saat di-zoom di monitor.',
            expression: 'happy',
          },
          {
            label:
              'Perbesar seluruh teks di poster termasuk catatan kaki agar semuanya sama-sama mencolok.',
            score: 8,
            tier: 'mid',
            reaction:
              'Kalau semua elemen berteriak paling keras, justru tidak ada titik fokus yang terbaca pertama kali.',
            expression: 'neutral',
          },
          {
            label:
              'Biarkan saja karena yang terpenting estetika ilustrasinya kuat; detail tanggal bisa dibaca dari caption postingan.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Untuk komunikasi bisnis, kehilangan informasi kunci di poster membuat biaya kampanye terbuang percuma.',
            expression: 'tired',
          },
        ],
      },
    ],
  },
  {
    jobId: 'seni_ilustrator_stylist',
    workJobId: 'seni_ilustrator_stylist',
    venue: 'kafe',
    title: 'Ilustrator & Visual Stylist',
    workplaceName: 'Kafe Kopi Senja (Kolaborasi Jessyln)',
    subtitle: 'Editorial Outfit, Moodboard & Palet Warna · Bersama Jessyln',
    allowedMajors: ['seni_desain'],
    interviewerNpcId: 'jessyln',
    scheduleLabel: 'Setiap Hari · 11:00–19:00',
    workDays: [1, 2, 3, 4, 5, 6, 7],
    startHourLabel: '11:00',
    workplaceLabel: 'Kafe Kopi Senja',
    gameplayHint: 'Rotasi Komisi Visual: Lab Racik Pigmen & Jiplak Sketsa (Tier 3–4)',
    baseSalary: 180000,
    hasTip: true,
    locationId: 'kafe',
    accentBg: 'bg-[#9E5A63]',
    cooldownDays: DEFAULT_INTERVIEW_COOLDOWN_DAYS,
    passThreshold: DEFAULT_INTERVIEW_PASS_THRESHOLD,
    opener: {
      venueTitle: 'Kafe Kopi Senja · Studio Jessyln',
      venueSubtitle: 'Interview Ilustrator & Visual Stylist · Kolaborasi Kreatif',
      greetingLines: [
        'Hai! Akhirnya ketemu juga ya. Aku udah lihat lamaranmu di NawaJobs—vibe portofoliomu menarik banget!',
        'Untuk kolaborasi editorial dan lookbook outfit bareng aku, yang paling penting itu kepekaan palet warna, kemampuan menerjemahkan brief abstrak, dan gaya ilustrasi yang punya karakter.',
        'Aku kasih 3 studi kasus santai tapi krusial ya. Nilai akhirnya 70% dari jawabanmu + 30% IPK kelulusan. Ready?',
      ],
      expression: 'happy',
    },
    phoneOpener: {
      venueTitle: 'Interview NawaJobs · Jessyln',
      venueSubtitle: 'Seleksi Ilustrator & Visual Stylist · Kafe Kopi Senja',
      greetingLines: [
        'Hai! Ini Jessyln. Makasih udah kirim CV lewat NawaJobs buat kolaborasi ilustrasi & visual styling.',
        'Yuk ngobrol sebentar lewat 3 studi kasus seputar warna, brief klien, dan gaya editorial. Bobot penilaian 70% interview + 30% IPK ya!',
      ],
      expression: 'happy',
    },
    questions: [
      {
        id: 'seni_il_q_palette',
        topic: 'Pemilihan Palet Warna Editorial',
        prompt:
          'Untuk koleksi outfit "Senja di Kota Tua" berbahan linen krem dan cokelat kopi, warna aksen apa yang paling menghidupkan ilustrasi editorial tanpa merusak kesan hangat dan classy?',
        options: [
          {
            label:
              'Padukan krem dan cokelat hangat dengan sentuhan aksen terracotta lembut atau sage muted agar harmoni analog tetap elegan dan fokus outfit menonjol.',
            score: 23.34,
            tier: 'best',
            reaction:
              'Omg, yes!! Sage muted atau terracotta lembut bikin tone linen kelihatan super mahal dan fotogenik. Insting warnamu cakep banget!',
            expression: 'happy',
          },
          {
            label:
              'Gunakan kombinasi lima warna primer terang sekaligus di latar agar ilustrasi tampak meriah dan ramai.',
            score: 8,
            tier: 'mid',
            reaction:
              'Lucu sih buat tema playful, tapi untuk "Senja di Kota Tua" warna terlalu ramai malah mengalahkan detail tekstur kain.',
            expression: 'neutral',
          },
          {
            label:
              'Warnai seluruh latar dan outfit dengan satu tone hitam pekat agar terlihat misterius.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Aduh, detail siluet linen dan mood hangat senjanya langsung hilang semua kalau tenggelam di hitam pekat!',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'seni_il_q_brief_abstrak',
        topic: 'Penerjemahan Brief Abstrak',
        prompt:
          'Seorang klien hanya menulis brief: "Aku mau ilustrasi yang terasa cozy, nggak norak, tapi tetap mahal kayak majalah sore." Apa langkah pertamamu sebelum menggambar final?',
        options: [
          {
            label:
              'Susun 2 arah moodboard cepat (palet warna, tekstur kuas, referensi siluet) lalu minta klien mengunci 1 arah sebelum masuk tahap sketsa dan pewarnaan.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Smart banget! Moodboard itu penyelamat buat brief abstrak—bikin selera klien dan ilustrator ketemu di halaman yang sama sejak awal.',
            expression: 'happy',
          },
          {
            label:
              'Langsung selesaikan ilustrasi penuh sesuai seleramu sendiri agar klien terkejut melihat hasil akhirnya.',
            score: 8,
            tier: 'mid',
            reaction:
              'Berisiko tinggi revisi total kalau definisi "cozy tapi mahal" versi klien ternyata beda jauh dari bayangan kita.',
            expression: 'neutral',
          },
          {
            label:
              'Tunda pekerjaan sampai klien mengirimkan gambar contoh yang bisa ditiru persis satu per satu.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Klien datang ke stylist justru untuk dibantu menerjemahkan rasa jadi visual orisinal, bukan menyuruh kita menjiplak karya orang.',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'seni_il_q_gaya_koleksi',
        topic: 'Konsistensi Gaya Koleksi Outfit',
        prompt:
          'Satu mini-lookbook terdiri dari 4 look berbeda (kasual, kampus, kafe sore, dan semi-formal). Bagaimana menjaga keempat ilustrasi terlihat seperti satu seri koleksi utuh?',
        options: [
          {
            label:
              'Kunci ketebalan garis (line weight), tekstur brush, arah pencahayaan, dan rasio warna dasar yang sama sambil membedakan siluet serta aksen tiap look.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Spot on! Konsistensi line weight dan pencahayaan itu kunci lookbook yang rapi—keempat outfit tetap unik tapi kerasa satu dunia visual.',
            expression: 'happy',
          },
          {
            label:
              'Ganti gaya gambar drastis di tiap halaman (anime, realis, karikatur, lalu vektor datar) supaya pembaca tidak bosan.',
            score: 8,
            tier: 'mid',
            reaction:
              'Eksperimental sih, tapi untuk brand outfit justru bikin pembaca bingung ini koleksi satu label atau gabungan ilustrator acak.',
            expression: 'neutral',
          },
          {
            label:
              'Gambar pose dan ekspresi yang sama persis lalu hanya ubah warna baju dengan filter otomatis.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Sayang banget! Karakter tiap outfit jadi datar dan pembaca tidak merasakan perbedaan mood dari keempat look.',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'seni_il_q_revisi_editorial',
        topic: 'Koreksi Warna & Tekstur',
        prompt:
          'Saat preview di layar HP, warna peach pastel pada gaun terlihat terlalu pucat dan menyatu dengan background krem. Apa penyesuaian paling halus yang kamu lakukan?',
        options: [
          {
            label:
              'Gelapkan sedikit value bayangan dan tambahkan kontras tipis di tepi kain serta shadow lantai agar gaun terpisah lembut dari latar.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Detail mata stylist sejati! Main di value dan bayangan tipis bikin warna pastel tetap dreamy tapi nggak tenggelam di layar HP.',
            expression: 'happy',
          },
          {
            label:
              'Naikkan saturasi seluruh kanvas ke maksimum agar warna gaun dan latar sama-sama menyala.',
            score: 8,
            tier: 'mid',
            reaction:
              'Hati-hati, menaikkan saturasi global malah bikin karakter pastelnya berubah jadi terlalu mencolok dan tajam di mata.',
            expression: 'neutral',
          },
          {
            label:
              'Tebalkan outline hitam pekat di seluruh tepi ilustrasi agar pakaian langsung terlihat terpisah.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Outline hitam tebal bakal langsung mematahkan vibe editorial lembut yang kita bangun untuk koleksi pastel.',
            expression: 'tired',
          },
        ],
      },
    ],
  },
  {
    jobId: 'kantor_junior_specialist',
    workJobId: 'karir_profesional',
    venue: 'kantor',
    title: 'Junior Specialist',
    workplaceName: 'Nawa Corp',
    subtitle: 'Operasional, Analisis & Kolaborasi Tim · Jalur Karier Lv.1–Lv.4',
    allowedMajors: ['it', 'manajemen', 'komunikasi', 'kesehatan'],
    interviewerNpcId: 'hendra',
    scheduleLabel: 'Senin–Jumat · 08:00–17:00 (Pagi 08–12 · Istirahat 12–13 · Siang 13–17)',
    workDays: [1, 2, 3, 4, 5],
    startHourLabel: '08:00',
    workplaceLabel: 'Kantor Nawa Corp',
    gameplayHint: '2 Sesi Acak/Hari dari 5 Engine Kantor · Tangga promosi Lv.1–Lv.4 (Rp180rb → Rp420rb/hari)',
    baseSalary: 180000,
    hasTip: true,
    locationId: 'kantor_workspace',
    accentBg: 'bg-[#4A5D6E]',
    cooldownDays: DEFAULT_INTERVIEW_COOLDOWN_DAYS,
    passThreshold: DEFAULT_INTERVIEW_PASS_THRESHOLD,
    opener: {
      venueTitle: 'Nawa Corp · Kantor Pusat',
      venueSubtitle: 'Interview Junior Specialist · Bersama Pak Hendra',
      greetingLines: [
        'Silakan duduk. Saya sudah mempelajari CV kamu dari NawaJobs serta pencapaian IPK selama kuliah.',
        'Sebagai Junior Specialist di Nawa Corp, kamu akan langsung bekerja lintas tim dengan ritme Senin–Jumat 08:00–17:00. Kami menilai disiplin waktu, komunikasi klien, dan ketenangan saat memecahkan masalah.',
        'Saya siapkan 3 studi kasus kantor nyata. Bobot penilaian: 70% jawaban interview dan 30% IPK kelulusan. Siap?',
      ],
      expression: 'neutral',
    },
    phoneOpener: {
      venueTitle: 'Interview NawaJobs · Pak Hendra',
      venueSubtitle: 'Seleksi Junior Specialist · Nawa Corp',
      greetingLines: [
        'Halo, ini Pak Hendra dari Nawa Corp. CV kamu lewat NawaJobs sudah saya terima.',
        'Kita mulai 3 studi kasus seputar prioritas deadline, komunikasi tim/klien, dan problem solving ya. Bobot: 70% interview + 30% IPK.',
      ],
      expression: 'neutral',
    },
    questions: [
      {
        id: 'kantor_q_deadline_conflict',
        topic: 'Prioritas Deadline & Eskalasi',
        prompt:
          'Pukul 14:00 dua manajer berbeda meminta laporan mendadak yang sama-sama diklaim "harus selesai hari ini pukul 17:00", padahal masing-masing butuh 2,5 jam. Apa langkahmu?',
        options: [
          {
            label:
              'Konfirmasi dampak bisnis dan batas waktu sebenarnya ke kedua pihak bersama atasan langsung, kunci urutan prioritas secara tertulis, lalu berikan estimasi realistis untuk tugas kedua.',
            score: 23.34,
            tier: 'best',
            reaction:
              'Dewasa dan transparan! Di Nawa Corp, eskalasi prioritas yang jujur jauh lebih dihargai daripada janji manis yang berujung gagal deadline.',
            expression: 'happy',
          },
          {
            label:
              'Kerjakan keduanya setengah jadi agar masing-masing manajer menerima draf pukul 17:00 meski data belum terverifikasi.',
            score: 8,
            tier: 'mid',
            reaction:
              'Mengirim data belum terverifikasi justru berisiko membuat rapat pimpinan salah ambil keputusan. Lebih baik kunci satu selesai rapi dan satu lagi dijadwalkan jelas.',
            expression: 'neutral',
          },
          {
            label:
              'Diam saja dan kerjakan permintaan dari manajer yang paling senior tanpa memberi tahu manajer satunya.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Menghilang tanpa kabar bikin tim lain terjebak menunggu pukul 5 sore. Komunikasi proaktif adalah syarat dasar kerja profesional.',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'kantor_q_client_comm',
        topic: 'Komunikasi & Ekspektasi Klien',
        prompt:
          'Kamu menemukan celah teknis/administrasi yang membuat jadwal peluncuran klien berpotensi mundur 1 hari. Bagaimana kamu menyampaikannya?',
        options: [
          {
            label:
              'Sampaikan segera dengan fakta singkat, akar penyebab, dampak, serta 2 opsi solusi (jadwal revisi realistis atau peluncuran bertahap) agar klien bisa memilih dengan tenang.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Tepat sekali! Klien paling menghargai keterbukaan yang disertai opsi solusi—bukan kejutan buruk di detik terakhir.',
            expression: 'happy',
          },
          {
            label:
              'Tunda pemberitahuan hingga keesokan pagi sambil berharap tim bisa menyelesaikannya lewat lembur diam-diam.',
            score: 8,
            tier: 'mid',
            reaction:
              'Berharap keajaiban lembur itu taruhan besar. Kalau tetap meleset pagi harinya, kepercayaan klien langsung turun drastis.',
            expression: 'neutral',
          },
          {
            label:
              'Kirim email panjang yang menyalahkan bagian lain di internal perusahaan supaya posisi kamu terlihat aman.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Di mata klien, kita adalah satu Nawa Corp. Saling menyalahkan di depan klien merusak kredibilitas seluruh perusahaan.',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'kantor_q_teamwork_feedback',
        topic: 'Kerja Tim & Penerimaan Kritik',
        prompt:
          'Saat presentasi mingguan, rekan tim mengkritik hasil analisis kamu karena dianggap terlalu rumit bagi divisi non-teknis. Bagaimana reaksimu?',
        options: [
          {
            label:
              'Catat masukannya tanpa defensif, tanyakan bagian mana yang paling membingungkan, lalu sederhanakan ringkasan eksekutifnya agar mudah dipakai semua divisi.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Sikap kolaboratif yang sangat baik! Hasil kerja terbaik adalah yang bisa dipahami dan dieksekusi oleh seluruh tim.',
            expression: 'happy',
          },
          {
            label:
              'Pertahankan slide apa adanya tetapi tambahkan satu paragraf penjelasan di bagian catatan kaki.',
            score: 8,
            tier: 'mid',
            reaction:
              'Sedikit membantu, tapi audiens sibuk biasanya tidak membaca catatan kaki. Struktur pesannya sendiri yang perlu disederhanakan.',
            expression: 'neutral',
          },
          {
            label:
              'Balas dengan menjelaskan bahwa metode rumit itu sudah standar industri dan menyarankan rekan tersebut belajar lebih dalam.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Bersikap merendahkan rekan kerja langsung mematikan atmosfer diskusi sehat di kantor.',
            expression: 'tired',
          },
        ],
      },
      {
        id: 'kantor_q_problem_solving',
        topic: 'Problem Solving di Bawah Tekanan',
        prompt:
          'Data bulanan untuk rapat direksi pukul 10:00 tiba-tiba menunjukkan selisih 18% dibanding laporan minggu lalu. Apa tindakan pertamamu pada pukul 08:30?',
        options: [
          {
            label:
              'Lakukan pengecekan cepat pada filter periode, duplikasi entri, dan sumber data mentah; jika memang valid, siapkan catatan penyebab sementara sebelum rapat dimulai.',
            score: 23.33,
            tier: 'best',
            reaction:
              'Tajam dan sistematis! Verifikasi akar masalah dulu sebelum panik atau mengambil kesimpulan buru-buru.',
            expression: 'happy',
          },
          {
            label:
              'Ubah angka sementara agar selisihnya terlihat wajar lalu koreksi diam-diam setelah rapat direksi selesai.',
            score: 0,
            tier: 'blunder',
            reaction:
              'Manipulasi data laporan adalah pelanggaran berat! Sekali ketahuan, kepercayaan manajemen tidak bisa dipulihkan.',
            expression: 'tired',
          },
          {
            label:
              'Langsung batalkan jadwal rapat direksi lewat grup chat tanpa mengecek apakah masalahnya hanya salah rumus spreadsheet.',
            score: 8,
            tier: 'mid',
            reaction:
              'Terlalu reaktif. Biasakan audit singkat 15 menit pada sumber data sebelum mengusulkan penundaan rapat penting.',
            expression: 'neutral',
          },
        ],
      },
    ],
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
