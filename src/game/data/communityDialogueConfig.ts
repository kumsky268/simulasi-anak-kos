import type { Gender, LocationId, NpcExpression } from '../types';

export interface VendorDialogueSet {
  speakerName: string;
  greetings: Record<Gender, string[]>;
  afterBuy: Record<Gender, string[]>;
}

export type VendorDialogueKey =
  | 'kantin'
  | 'warteg'
  | 'warkop'
  | 'kafe'
  | 'warung_madura'
  | 'pasar_sayur'
  | 'pasar_ayam_ikan'
  | 'pasar_sembako'
  | 'pasar_nasgor'
  | 'pasar_loak'
  | 'pasar_baju'
  | 'pasar_perabot'
  | 'pasar_cupang';

function interpolateName(text: string, playerName?: string): string {
  const safeName = (playerName || 'Kamu').trim() || 'Kamu';
  return text.replace(/\{playerName\}|\[Nama\]/g, safeName);
}

function pickBySeed(list: string[], seed: number): string {
  if (!list.length) return '';
  return list[Math.abs(seed) % list.length];
}

/**
 * Konfigurasi sapaan & reaksi belanja berdasarkan gender MC ('cewek' | 'cowok')
 * untuk Batch C2 (Bu Kantin / Mbak Sri, Warteg Pak Joko, Warkop Bang Den,
 * Penjual Pasar Tradisional, & Warung Madura).
 */
export const VENDOR_DIALOGUE_CONFIG: Record<VendorDialogueKey, VendorDialogueSet> = {
  kantin: {
    speakerName: 'Mbak Sri (Bu Kantin)',
    greetings: {
      cewek: [
        'Eh Mbak {playerName}, mau makan apa hari ini? Ini sayur lodehnya baru matang, segar.',
        'Mbak {playerName}, makan yang banyak ya, ngerantau jangan sampai telat makan.',
      ],
      cowok: [
        'Mas {playerName}! Lapar ya? Mau nasi porsi kuli kayak biasa?',
        'Wah, muka-muka habis begadang nugas nih Mas {playerName}. Makan yang kenyang biar nggak tumbang.',
      ],
    },
    afterBuy: {
      cewek: [
        'Ini ibu tambahin tempe gorengnya satu ya, biar semangat belajarnya.',
        'Pelan-pelan makannya ya Mbak {playerName}, kalau kurang kuah bilang Ibu aja.',
      ],
      cowok: [
        'Nih, sambalnya ibu banyakin biar melek!',
        'Sikat sampai habis Mas {playerName}, biar tenaga buat kuliah sama kerja balik lagi!',
      ],
    },
  },
  warteg: {
    speakerName: 'Pak Joko (Warteg)',
    greetings: {
      cewek: [
        'Eh Mbak {playerName}, mau makan apa hari ini? Sayur sama orek tempenya baru matang, masih segar.',
        'Mbak {playerName}, makan yang teratur ya—anak rantau jangan sampai telat makan.',
      ],
      cowok: [
        'Mas {playerName}! Lapar ya? Mau nasi porsi kuli kayak biasa?',
        'Wah, muka habis begadang nugas nih Mas {playerName}. Makan yang kenyang biar nggak tumbang!',
      ],
    },
    afterBuy: {
      cewek: [
        'Ini Bapak tambahin tempe gorengnya satu ya Mbak, biar makin semangat belajarnya.',
        'Dimakan selagi hangat ya Mbak {playerName}, jaga kesehatan selalu.',
      ],
      cowok: [
        'Nih, sambalnya Bapak banyakin biar langsung melek, Mas!',
        'Mantap Mas {playerName}! Kalau masih kurang nasi, bilang Bapak aja.',
      ],
    },
  },
  warkop: {
    speakerName: 'Bang Den (Warkop)',
    greetings: {
      cewek: [
        'Sore, Mbak {playerName}. Mau pesan es teh atau kopi susu buat nugas?',
        'Mbak {playerName}, mejanya yang di pojok adem tuh kalau mau nugas pakai laptop.',
      ],
      cowok: [
        'Oi Mas {playerName}! Ngopi dulu lah, jangan tegang amat mukanya.',
        'Bro {playerName}, biasa? Kopi hitam sama gorengan anget?',
      ],
    },
    afterBuy: {
      cewek: [
        'Ini pesanannya ya Mbak, kalau butuh colokan bilang aja.',
        'Silakan dinikmati Mbak {playerName}, kalau mau tambah es atau air hangat panggil Abang ya.',
      ],
      cowok: [
        'Nongkrong di sini santai aja, Bro, refreshing dikit dari tugas dosen.',
        'Sikat Bro {playerName}! Habis ini langsung encer lagi tuh otak buat nugas.',
      ],
    },
  },
  kafe: {
    speakerName: 'Barista Kopi Senja',
    greetings: {
      cewek: [
        'Selamat datang, Mbak {playerName}! Mau pesan matcha atau kopi susu hangat hari ini?',
        'Halo Mbak {playerName}, kursi dekat jendela lagi kosong kalau mau santai atau nugas.',
      ],
      cowok: [
        'Halo Mas {playerName}! Mau americano biar fokus atau kopi susu buat santai?',
        'Selamat datang, Mas {playerName}! Wi-Fi kencang, kopi baru digiling nih.',
      ],
    },
    afterBuy: {
      cewek: [
        'Pesanan siap, Mbak {playerName}! Semoga harimu menyenangkan.',
        'Silakan dinikmati Mbak {playerName}, kabari kalau butuh tisu atau colokan ya.',
      ],
      cowok: [
        'Pesanan siap, Mas {playerName}! Semangat garap tugas atau kerjaannya.',
        'Enjoy kopinya, Mas {playerName}! Kapan-kapan mampir lagi.',
      ],
    },
  },
  warung_madura: {
    speakerName: 'Penjaga Warung Madura',
    greetings: {
      cewek: [
        'Monggo Mbak {playerName}, cari kebutuhan kos, kuota, atau bahan masak? Komplit, buka 24 jam!',
        'Eh Mbak {playerName}, mau beli apa? Minyak, telur, sampai token listrik siap semua.',
      ],
      cowok: [
        'Siap Mas {playerName}, cari apa? Mie instan, kopi, kuota, sampai token listrik ready 24 jam!',
        'Mas {playerName}, mampir dulu Bos! Stok buat anak kos di sini paling lengkap.',
      ],
    },
    afterBuy: {
      cewek: [
        'Makasih ya Mbak {playerName}, hati-hati di jalan balik ke kosnya.',
        'Beres Mbak {playerName}! Kalau butuh mendadak malam-malam, warung sini selalu buka.',
      ],
      cowok: [
        'Siap, makasih Mas {playerName}! Stok aman buat begadang nugas nih.',
        'Beres Bos {playerName}! Kurang apa lagi langsung balik ke sini aja.',
      ],
    },
  },
  pasar_sayur: {
    speakerName: 'Bu Sari (Penjual Sayur)',
    greetings: {
      cewek: [
        'Belanja apa hari ini, Neng {playerName}? Sayurnya segar-segar baru datang nih.',
        'Ayo Mbak {playerName}, mampir dulu, telur sama bumbunya komplit, bisa kurang dikitlah.',
      ],
      cowok: [
        'Mau cari apa Mas {playerName}? Belanja buat anak kos? Ini sayur sama bumbunya praktis tinggal olah.',
        'Mas {playerName}, mampir dulu Bos! Cabe, bawang, sayur komplit harga bersahabat.',
      ],
    },
    afterBuy: {
      cewek: [
        'Buat masak di kos ya Neng? Ini ibu pilihkan yang bagus-bagus.',
        'Makasih ya Mbak {playerName}, sayurnya dicuci bersih dulu sebelum dimasak ya Neng!',
      ],
      cowok: [
        'Ambil sekalian aja Mas, pas buat stok seminggu di kos.',
        'Sip Mas {playerName}, harga anak kos pokoknya! Besok mampir lagi ya Bos.',
      ],
    },
  },
  pasar_ayam_ikan: {
    speakerName: 'Kang Asep (Los Ayam & Ikan)',
    greetings: {
      cewek: [
        'Ayo Mbak {playerName}, mampir dulu! Telur sama lauknya segar semua, bisa kurang dikitlah.',
        'Belanja apa hari ini, Neng {playerName}? Telur ayam baru turun dari peternak nih.',
      ],
      cowok: [
        'Mas {playerName}, mampir dulu Bos! Telur sama kornet praktis tinggal goreng buat anak kos.',
        'Mau cari lauk apa Mas {playerName}? Harga bersahabat, protein aman buat kuliah!',
      ],
    },
    afterBuy: {
      cewek: [
        'Buat masak di kos ya Neng? Ini Akang pilihkan yang paling segar.',
        'Hati-hati bawanya ya Mbak {playerName}, jangan sampai telurnya pecah di jalan.',
      ],
      cowok: [
        'Ambil sekalian aja Mas, pas buat stok seminggu di kos!',
        'Mantap Bos {playerName}! Lauk praktis, kenyang awet sampai sore.',
      ],
    },
  },
  pasar_sembako: {
    speakerName: 'Koh Hendro (Toko Sembako)',
    greetings: {
      cewek: [
        'Eh Mbak {playerName}, cari beras atau mie buat stok kos? Harga pas, kualitas terjamin.',
        'Ayo Neng {playerName}, mampir dulu! Sembako komplit, buat anak kos boleh kurang dikitlah.',
      ],
      cowok: [
        'Mas {playerName}, mampir dulu Bos! Beras, mie instan, bumbu komplit harga bersahabat.',
        'Mau stok buat tanggal tua Mas {playerName}? Mie sama beras tinggal pilih, praktis!',
      ],
    },
    afterBuy: {
      cewek: [
        'Ini Koh pilihkan kemasan yang paling rapi buat Mbak {playerName}.',
        'Makasih Neng {playerName}, simpan di tempat kering ya biar awet di kamar kos.',
      ],
      cowok: [
        'Ambil sekalian aja Mas, pas buat stok seminggu di kos.',
        'Mantap Mas {playerName}, hemat tapi perut tetap aman! Mampir lagi ya Bos.',
      ],
    },
  },
  pasar_nasgor: {
    speakerName: 'Mang Ujang (Nasgor Malam)',
    greetings: {
      cewek: [
        'Eh Neng {playerName}, cari makan malam? Nasi gorengnya baru naik wajan, wangi banget!',
        'Mbak {playerName}, mau pedas sedang atau nggak pedas? Biar Mang Ujang masakin spesial.',
      ],
      cowok: [
        'Mas {playerName}, mampir dulu Bos! Nasgor panas habis kuliah, mau pedas level berapa?',
        'Wah Bos {playerName} datang! Nasgor spesial telor pas banget nih buat ganjal malam.',
      ],
    },
    afterBuy: {
      cewek: [
        'Ini ya Neng {playerName}, hati-hati pulang malam ke kosnya!',
        'Beres Mbak {playerName}, kerupuknya Mang Ujang tambahin dikit biar makin nikmat.',
      ],
      cowok: [
        'Sikat selagi panas Mas {playerName}! Besok malam merapat lagi ya Bos.',
        'Mantap Bos {playerName}, porsi kenyang harga anak kos!',
      ],
    },
  },
  pasar_loak: {
    speakerName: 'Bang Tarjo (Lapak Loak)',
    greetings: {
      cewek: [
        'Ayo Mbak {playerName}, lihat-lihat dulu! Barang bekas berkualitas, buat kamar kos makin nyaman.',
        'Eh Neng {playerName}, cari kipas atau meja belajar? Masih mulus semua, harga mahasiswa!',
      ],
      cowok: [
        'Mas {playerName}, mampir dulu Bos! Barang vintage masih tokcer, harga bersahabat.',
        'Cari perlengkapan kos Mas {playerName}? Pilih aja, masih kokoh semua nih!',
      ],
    },
    afterBuy: {
      cewek: [
        'Sudah Bang Tarjo lap bersih ya Mbak {playerName}, tinggal pakai di kamar kos.',
        'Pilihan bagus Neng {playerName}! Awet banget ini dipakai sampai lulus.',
      ],
      cowok: [
        'Pilihan jitu Mas {playerName}! Barang lama tapi tenaga masih mantap, Bos.',
        'Beres Bos {playerName}, langsung rapiin di kamar kos ya!',
      ],
    },
  },
  pasar_baju: {
    speakerName: 'Teh Nining (Lapak Baju)',
    greetings: {
      cewek: [
        'Ayo Neng {playerName}, mampir dulu! Baju bahannya adem, warna cakep, bisa kurang dikitlah.',
        'Cari outfit baru buat kuliah, Mbak {playerName}? Coba lihat-lihat dulu, cocok banget!',
      ],
      cowok: [
        'Mas {playerName}, mampir dulu Bos! Kaos, kemeja, sampai jaket pas buat anak kos, harga bersahabat.',
        'Mau cari baju ganti Mas {playerName}? Bahan adem, praktis dipakai kuliah atau nongkrong.',
      ],
    },
    afterBuy: {
      cewek: [
        'Cocok banget sama Mbak {playerName}! Ini Teteh pilihkan jahitan yang paling rapi.',
        'Makasih ya Neng {playerName}, pasti makin keren dipakai ke kampus!',
      ],
      cowok: [
        'Pas banget modelnya buat Mas {playerName}! Ambil sekalian lain kali ya Bos.',
        'Mantap Mas {playerName}, makin rapi nih buat ngampus atau kerja!',
      ],
    },
  },
  pasar_perabot: {
    speakerName: 'Mas Bowo (Perabot & Tanaman)',
    greetings: {
      cewek: [
        'Halo Mbak {playerName}, cari tanaman hias atau karpet biar kamar kos makin adem?',
        'Ayo Neng {playerName}, mampir dulu! Kaktus sama buket bunganya cantik-cantik nih.',
      ],
      cowok: [
        'Mas {playerName}, mampir dulu Bos! Perabot kos sampai kado buat teman komplit semua.',
        'Cari dekor kamar biar nggak polos amat Mas {playerName}? Harga bersahabat nih!',
      ],
    },
    afterBuy: {
      cewek: [
        'Ini Mas Bowo pilihkan yang paling bagus buat Mbak {playerName}.',
        'Makasih Neng {playerName}, kamar kos pasti langsung kelihatan makin asri!',
      ],
      cowok: [
        'Sip Mas {playerName}! Kamar rapi, pikiran juga ikut tenang ya Bos.',
        'Beres Bos {playerName}, awet nih dipakai selama ngekos!',
      ],
    },
  },
  pasar_cupang: {
    speakerName: 'Mas Bowo (Lapak Cupang)',
    greetings: {
      cewek: [
        'Eh Mbak {playerName}, mau lihat cupang hias? Warnanya cantik, lucu buat teman di meja kos.',
        'Halo Neng {playerName}, pakan cupangnya juga ready kalau mau stok.',
      ],
      cowok: [
        'Mas {playerName}, mampir dulu Bos! Cupang halfmoon siripnya mekar keren banget nih.',
        'Cari teman santai di meja kos Mas {playerName}? Perawatannya gampang banget kok!',
      ],
    },
    afterBuy: {
      cewek: [
        'Ini Mas Bowo pilihkan yang paling sehat dan lincah buat Mbak {playerName}.',
        'Jangan lupa kasih makan rutin ya Neng {playerName}, biar warnanya makin cerah!',
      ],
      cowok: [
        'Ambil sekalian pakannya ya Mas, pas buat stok seminggu di kos!',
        'Mantap Bos {playerName}! Dijamin bikin meja kos makin hidup.',
      ],
    },
  },
};

export function getVendorGreeting(
  key: VendorDialogueKey,
  gender: Gender,
  playerName: string,
  seed: number
): { speaker: string; text: string } {
  const cfg = VENDOR_DIALOGUE_CONFIG[key];
  const raw = pickBySeed(cfg.greetings[gender], seed);
  return {
    speaker: cfg.speakerName,
    text: interpolateName(raw, playerName),
  };
}

export function getVendorAfterBuyLine(
  key: VendorDialogueKey,
  gender: Gender,
  playerName: string,
  seed: number
): { speaker: string; text: string } {
  const cfg = VENDOR_DIALOGUE_CONFIG[key];
  const raw = pickBySeed(cfg.afterBuy[gender], seed);
  return {
    speaker: cfg.speakerName,
    text: interpolateName(raw, playerName),
  };
}

/**
 * Sapaan awal (greeting) khas gender saat membuka dialog VN dengan NPC warga & lingkungan Batch C2.
 * Mengembalikan null untuk NPC lain agar tetap menggunakan perilaku existing.
 */
export function getCommunityNpcGreeting(params: {
  npcId: string;
  gender: Gender;
  playerName: string;
  hour: number;
  daySeed: number;
  location: LocationId;
}): { text: string; mood: NpcExpression } | null {
  const { npcId, gender, playerName, hour, daySeed } = params;
  const isMorning = hour >= 5 && hour < 11;
  const isAfternoon = hour >= 15 && hour < 19;

  if (npcId === 'pak_joko') {
    const pool =
      gender === 'cewek'
        ? [
            'Eh Mbak {playerName}, mau makan apa hari ini? Ini sayur lodeh sama orek tempenya baru matang, segar.',
            'Mbak {playerName}, makan yang banyak ya—anak rantau jangan sampai telat makan.',
          ]
        : [
            'Mas {playerName}! Lapar ya? Mau nasi porsi kuli kayak biasa?',
            'Wah, muka-muka habis begadang nugas nih Mas {playerName}. Makan yang kenyang biar nggak tumbang!',
          ];
    return {
      text: interpolateName(pickBySeed(pool, daySeed + hour), playerName),
      mood: 'happy',
    };
  }

  if (npcId === 'pak_haji_dede') {
    const timeGreet = isMorning ? 'Pagi' : isAfternoon ? 'Sore' : 'Siang';
    const pool =
      gender === 'cewek'
        ? [
            `${timeGreet}, Mbak {playerName}. Kosnya Bu Retno aman-aman saja kan?`,
            'Mbak {playerName}, kalau ada kendala di lingkungan kos, jangan ragu sampaikan ke Ibu RT atau ke Bapak ya.',
          ]
        : [
            `${timeGreet}, Mas {playerName}. Gimana kosnya? Betah tinggal di sini?`,
            'Mas {playerName}, nanti kalau ada waktu luang hari Minggu, ikut sapa warga ya.',
          ];
    return {
      text: interpolateName(pickBySeed(pool, daySeed + hour), playerName),
      mood: 'happy',
    };
  }

  if (npcId === 'bang_den') {
    const timeGreet = isMorning ? 'Pagi' : isAfternoon ? 'Sore' : 'Malam';
    const pool =
      gender === 'cewek'
        ? [
            `${timeGreet}, Mbak {playerName}. Mau pesan es teh atau kopi susu buat nugas?`,
            'Mbak {playerName}, mejanya yang di pojok adem tuh kalau mau nugas pakai laptop.',
          ]
        : [
            'Oi Mas {playerName}! Ngopi dulu lah, jangan tegang amat mukanya.',
            'Bro {playerName}, biasa? Kopi hitam sama gorengan anget?',
          ];
    return {
      text: interpolateName(pickBySeed(pool, daySeed + hour), playerName),
      mood: 'happy',
    };
  }

  return null;
}
