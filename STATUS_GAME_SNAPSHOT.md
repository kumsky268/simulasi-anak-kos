# STATUS_GAME_SNAPSHOT.md — Simulasi Anak Kos

> **Snapshot Kondisi Kode Aktual:** `2026-12-23`  
> Dokumen ini dihasilkan langsung dari pembacaan kode sumber aktual (`src/`, `public/`, `scripts/`, `package.json`, `capacitor.config.ts`) tanpa mengubah kode game.

---

## 1. Struktur Folder Lengkap Proyek
*(Mengecualikan `node_modules/`, `dist/`, `android/`, dan `.git/`)*

```text
simulasi-anak-kos-google/
├── .aistudio/                          # Riwayat artefak & log migrasi awal dari Google AI Studio (non-runtime)
├── .env.example                        # Contoh env (GEMINI_API_KEY, APP_URL — sisa template AI Studio, tidak dipakai runtime game)
├── .gitignore
├── bun.lock
├── capacitor.config.ts                 # Konfigurasi Capacitor Android (com.simulasianakkos.app)
├── DOKUMENTASI_GAME.md                 # Dokumen ringkasan versi lama (sebagian angka belum sinkron dengan kode terbaru)
├── index.html                          # Entry HTML portrait mobile-first + Google Fonts (Fredoka, Plus Jakarta Sans)
├── metadata.json                       # Metadata proyek ekspor AI Studio
├── package-lock.json
├── package.json
├── README.md
├── STATUS_GAME_SNAPSHOT.md             # (File ini) Snapshot status aktual kode proyek
├── tsconfig.json
├── vite.config.ts                      # Konfigurasi Vite + React + Tailwind CSS v4
│
├── public/
│   ├── assets/
│   │   ├── aistudio/                   # Walksheet legacy (Bu Retno, Rendi, Dinda, Player Cowok), prop/building PNG, & sisa gambar mentah
│   │   │   ├── arfi_8b4622b0.png
│   │   │   ├── bu_retno_3341d694.png
│   │   │   ├── dinda_a5cfe56f.png
│   │   │   ├── Gemini_Generated_Image_277225eaa9d76787_a52a8ee7.jpeg
│   │   │   ├── Gemini_Generated_Image_277225eaa9d76787__1__15990712.jpeg
│   │   │   ├── Gemini_Generated_Image_277225eaa9d76787__2__b987ae9d.jpeg
│   │   │   ├── Gemini_Generated_Image_6c4667ac0f13438e_6abcc798.jpeg
│   │   │   ├── image_170866f6.png
│   │   │   ├── image_23691000.png
│   │   │   ├── image_238239c9.png
│   │   │   ├── image_4085b1e4.png
│   │   │   ├── image_42b52caa.png
│   │   │   ├── image_43b44165.png
│   │   │   ├── image_52278335.png
│   │   │   ├── image_6a572f8a.png
│   │   │   ├── image_9401666c.png
│   │   │   ├── image_a7091204.png
│   │   │   ├── image_bbcee909.png
│   │   │   ├── image_d59a1fc2.png
│   │   │   ├── image_dab18a06.png
│   │   │   ├── kafe_22f4901e.png
│   │   │   ├── kampus_ab2e4c00.png
│   │   │   ├── klinik_24_jam_b8bbfda3.png
│   │   │   ├── kos_bu_retno_dc656cb2.png
│   │   │   ├── kos_mewah_bd7665ec.png
│   │   │   ├── masjid_jami_2d6ec07b.png
│   │   │   ├── player_cowok_413e8056.png
│   │   │   ├── player_cowok_walk_8357fcb0.png
│   │   │   ├── prop_lampu_e3e13b31.png
│   │   │   ├── prop_motor_0ecfdc42.png
│   │   │   ├── prop_pohon_d18979b0.png
│   │   │   ├── rendy_0e41419c.png
│   │   │   ├── taman_aa6b394e.png
│   │   │   ├── toko_serba_ada_f4b755bd.png
│   │   │   └── warteg_9fd88e42.png
│   │   ├── cg/                         # 10 ilustrasi Cutscene CG fullscreen portrait 9:16 (.webp)
│   │   │   ├── cg1a.webp
│   │   │   ├── cg1b.webp
│   │   │   ├── cg1c.webp
│   │   │   ├── cg2a.webp
│   │   │   ├── cg2b.webp
│   │   │   ├── cg2c.webp
│   │   │   ├── cg3.webp
│   │   │   ├── cg4a.webp
│   │   │   ├── cg4b.webp
│   │   │   └── cg5.webp
│   │   ├── characters/
│   │   │   ├── npcs/                   # 12 spritesheet jalan NPC 4x3 transparan
│   │   │   │   ├── arfi_walk.png
│   │   │   │   ├── bang_den_walk.png
│   │   │   │   ├── ci_popon_walk.png
│   │   │   │   ├── ferry_walk.png
│   │   │   │   ├── gustavo_walk.png
│   │   │   │   ├── jesslyn_walk.png
│   │   │   │   ├── kang_epat_walk.png
│   │   │   │   ├── kang_igap_walk.png
│   │   │   │   ├── lia_walk.png
│   │   │   │   ├── pak_bambang_walk.png
│   │   │   │   ├── pak_haji_dede_walk.png
│   │   │   │   └── pak_joko_walk.png
│   │   │   └── portraits/              # 45 portrait dialog NPC (15 NPC × 3 ekspresi: happy, neutral, tired)
│   │   │       ├── arfi_{happy,neutral,tired}.png
│   │   │       ├── bang_den_{happy,neutral,tired}.png
│   │   │       ├── bu_retno_{happy,neutral,tired}.png
│   │   │       ├── ci_popon_{happy,neutral,tired}.png
│   │   │       ├── dinda_{happy,neutral,tired}.png
│   │   │       ├── ferry_{happy,neutral,tired}.png
│   │   │       ├── gustavo_{happy,neutral,tired}.png
│   │   │       ├── jessyln_{happy,neutral,tired}.png
│   │   │       ├── kang_epat_{happy,neutral,tired}.png
│   │   │       ├── kang_igap_{happy,neutral,tired}.png
│   │   │       ├── lia_{happy,neutral,tired}.png
│   │   │       ├── pak_bambang_{happy,neutral,tired}.png
│   │   │       ├── pak_haji_dede_{happy,neutral,tired}.png
│   │   │       ├── pak_joko_{happy,neutral,tired}.png
│   │   │       └── rendi_{happy,neutral,tired}.png
│   │   ├── interiors/                  # Latar ruangan interior isometrik + prop sheet + overlay upgrade kasur/laptop
│   │   │   ├── kafe.jpg
│   │   │   ├── kafe_empty.jpg
│   │   │   ├── kampus.jpg
│   │   │   ├── kampus_empty.jpg
│   │   │   ├── kantor.jpg
│   │   │   ├── kos_tier1.jpg
│   │   │   ├── kos_tier2.jpg
│   │   │   ├── kos_tier3.jpg
│   │   │   ├── masjid.jpg
│   │   │   ├── props_kampus_kafe.jpg
│   │   │   ├── props_warteg_warkop.jpg
│   │   │   ├── upgrade_bed_lv2.jpg
│   │   │   ├── upgrade_bed_lv3.jpg
│   │   │   ├── upgrade_laptop_lv2.jpg
│   │   │   ├── upgrade_laptop_lv3.jpg
│   │   │   ├── warkop.jpg
│   │   │   ├── warkop_empty.jpg
│   │   │   ├── warteg.jpg
│   │   │   └── warteg_empty.jpg
│   │   ├── maps/                       # Latar 4 map outdoor isometrik (1000×1000) beserta revisi versi lama
│   │   │   ├── area_kafe.jpg
│   │   │   ├── area_kafe_v2.jpg
│   │   │   ├── area_kafe_v3.jpg
│   │   │   ├── area_kafe_v4.jpg
│   │   │   ├── area_kampus.jpg
│   │   │   ├── area_kampus_v2.jpg
│   │   │   ├── area_kantor.jpg
│   │   │   ├── gang_kos.jpg
│   │   │   ├── gang_kos_v2.jpg
│   │   │   └── gang_kos_v3.jpg
│   │   ├── mini-game/                  # Ilustrasi item mini-game Barista, Warkop, dan folder Kuliah
│   │   │   ├── barista/
│   │   │   │   ├── cokelat.png
│   │   │   │   ├── es_batu.png
│   │   │   │   ├── espresso.png
│   │   │   │   ├── gula_aren.png
│   │   │   │   ├── matcha.png
│   │   │   │   └── susu.png
│   │   │   ├── kuliah/senin/
│   │   │   │   ├── bug_fixed.png
│   │   │   │   ├── bug_red.png
│   │   │   │   ├── kuliah_it_badge.png
│   │   │   │   └── magnifying_glass.png
│   │   │   └── warkop/
│   │   │       ├── cabai_sawi.png
│   │   │       ├── es_teh_manis.png
│   │   │       ├── gorengan.png
│   │   │       ├── kopi_hitam.png
│   │   │       ├── masak_telur.png
│   │   │       └── rebus_mi.png
│   │   └── ui/
│   │       └── logo-sak.png            # Logo utama TitleScene
│   └── sprites/                        # 23 spritesheet 3-Layer Paper Doll Player (Base, Rambut/Hijab, Outfit)
│       ├── base_cewek.png
│       ├── base_cowok.png
│       ├── hair_bergelombang_hitam_tint.png
│       ├── hair_bob_cewek_tint.png
│       ├── hair_cepak_cowok_tint.png
│       ├── hair_kasual_acak_tint.png
│       ├── hair_kuncir_kuda_cewek_tint.png
│       ├── hair_panjang_gelombang_cewek_tint.png
│       ├── hair_twoblock_cowok_tint.png
│       ├── hijab_pashmina_cream.png
│       ├── hijab_pashmina_cream_tint.png
│       ├── outfit_cewek_hijab_cardigan_rok.png
│       ├── outfit_cewek_hijab_gamis_pink.png
│       ├── outfit_cewek_hijab_sweater_mustard.png
│       ├── outfit_cewek_hijab_tunik_sage.png
│       ├── outfit_cewek_kaos_peach_jeans.png
│       ├── outfit_cewek_kemeja_kuning_navy.png
│       ├── outfit_cewek_rajut_lavender_kulot.png
│       ├── outfit_cowok_flannel_merah.png
│       ├── outfit_cowok_hoodie_biru.png
│       ├── outfit_cowok_kaos_navy.png
│       ├── outfit_unisex_jaket_denim.png
│       └── outfit_varsity_olive.png
│
├── scripts/
│   └── optimize-android-assets.ps1     # Script optimasi ukuran gambar aset untuk mengecilkan APK Android
│
└── src/
    ├── App.tsx                         # Root aplikasi: HUD, Hybrid Clock, shortcut, jembatan Phaser, cutscene & modal
    ├── index.css                       # Tema Tailwind v4, font, animasi portrait, & scrollbar
    ├── main.tsx                        # React DOM entry point
    ├── assets/
    │   └── images/                     # 28 file JPG arsip generasi map/interior bertimestamp (tidak di-import kode)
    ├── components/
    │   ├── ActivityMiniGames.tsx       # Router mini-game kerja, belajar/nugas, & kuliah
    │   ├── BaristaMiniGame.tsx         # Mini-game Barista Part-Time (Kafe Kopi Senja)
    │   ├── CgCutsceneViewer.tsx        # Fullscreen 9:16 CG viewer + crossfade + fallback lineart panel
    │   ├── CharacterCreator.tsx        # Pembuatan karakter baru & Lemari Pakaian (Wardrobe)
    │   ├── ChibiPreviewCanvas.tsx      # Preview sprite NPC/karakter di Smartphone Wasap & Kontak
    │   ├── DailyChecklistWidget.tsx    # Widget 3 Agenda Harian di dock bawah HUD
    │   ├── FloatingJoystick.tsx        # Kontrol mode Joystick Mengambang (muncul di titik sentuh)
    │   ├── InteractionModals.tsx       # Modal toko, vendor makan, ojol, kantor, bank/ATM, fotokopi, klinik, & router dialog NPC
    │   ├── KosEventModal.tsx           # Modal pop-up 8 kejadian acak kehidupan kos
    │   ├── KuliahITMiniGame.tsx        # Paket 4 mini-game kuliah S1 TI (Senin–Kamis) + kalkulasi nilai
    │   ├── PhaserGameCanvas.tsx        # Pembungkus instance Phaser.Game & PhaserBridge
    │   ├── SmartphoneModal.tsx         # UI HP realistis (Wasap, Kontak, Profil/IPK/Karier/Sewa Kos, KosMart Online)
    │   ├── SpriteSheetPreview.tsx      # Preview jalan 4 arah Paper Doll di CharacterCreator
    │   ├── VirtualJoystick.tsx         # Komponen joystick statis lama (tidak di-import lagi)
    │   ├── VisualNovelDialogModal.tsx  # Modal dialog NPC gaya bottom-sheet visual novel 9:16 + typewriter + branching
    │   └── WarkopMiniGame.tsx          # Mini-game Jaga Warkop Shift Malam (Warkop Bang Den)
    ├── game/
    │   ├── types.ts                    # Definisi seluruh tipe TypeScript & interface GameState
    │   ├── art/
    │   │   ├── CharacterPainter.ts     # Generator tekstur fallback prosedural karakter chibi
    │   │   ├── CustomAssetLoader.ts    # Loader background map/interior, prop 2×2 slicer, & overlay upgrade kamar
    │   │   ├── PaperDollSprites.ts     # Sistem komposisi 3-Layer Paper Doll (Base + Outfit + Tinted Hair/Hijab, duduk & tidur)
    │   │   ├── WalksheetLoader.ts      # Loader spritesheet 4×3 NPC (native Phaser & auto-crop legacy AI Studio)
    │   │   └── WorldArtBaker.ts        # Baker tekstur furnitur & fallback map prosedural
    │   ├── audio/
    │   │   └── SoundFX.ts              # Web Audio API synthesizer (tap, step, coin, heart, chat, door, sleep, tokenBeep, dll.)
    │   ├── cutscene/
    │   │   └── CutsceneController.ts   # Helper global playCutscene(groupId, onComplete?)
    │   ├── data/
    │   │   ├── cg_cutscenes.json       # Manifest grup cutscene CG (cg1, cg2, cg3, cg4a, cg4b, cg4, cg5)
    │   │   ├── dialogues.json          # Naskah tutorial HP Ayah + node dialog perkenalan & bercabang 15 NPC
    │   │   ├── interiors.json          # Konfigurasi 13 lokasi (4 map outdoor + 9 interior), walkPolygons, blockedZones, portals, furnitur
    │   │   ├── kosEvents.ts            # Data 8 kejadian acak kos, 8 template quest hangout, & generator 3 agenda harian
    │   │   ├── npcs.json               # Konfigurasi 15 NPC, jadwal jam/lokasi, hadiah favorit, perk akrab, & dialog bebas
    │   │   └── progression.json        # Konfigurasi 3 fase hidup, 3 tier kos, upgrade kasur/laptop, 7 pekerjaan, & 25 item toko
    │   ├── phaser/
    │   │   ├── IsoWorldScene.ts        # Scene gameplay utama (Y-sorting, collision, patroli NPC, koreografi cerita, tidur/belajar)
    │   │   ├── LayeredCharacter.ts     # Container karakter Phaser (Paper Doll / Spritesheet NPC, animasi jalan, duduk, tidur, speech bubble)
    │   │   ├── PauseScene.ts           # Scene overlay Pause (Lanjutkan, Simpan Game, Ganti Mode Kontrol, Kembali ke Menu)
    │   │   └── TitleScene.ts           # Scene Menu Utama (Logo animasi tween, Lanjutkan, Mulai Baru + konfirmasi, Pengaturan)
    │   └── state/
    │       └── GameStore.ts            # Singleton state utama, Hybrid Clock, ekonomi, akademik 8 semester, karier Jumat, & aksi game
    └── utils/
        └── SaveManager.ts              # Wrapper localStorage untuk save/load GameState & preferensi kontrol
```

---

## 2. Daftar Semua File Aset (`public/assets/`, `public/sprites/`, `src/assets/`)

Status penanda:
- **`[TERHUBUNG]`**: Aktif dimuat dan dipakai oleh scene/komponen saat runtime.
- **`[TERHUBUNG - STANDBY]`**: File nyata sudah ada & terdaftar di manifest/loader, tetapi menunggu pemicu cerita masa depan atau belum ditempatkan di map.
- **`[BELUM DIPAKAI / ARSIP]`**: Revisi lama, cadangan mentah AI Studio, atau aset mini-game yang belum direferensikan kode.

### A. UI & Cutscene CG (`public/assets/ui/`, `public/assets/cg/`)
| Path File | Fungsi | Status |
| :--- | :--- | :--- |
| `public/assets/ui/logo-sak.png` | Logo utama animasi pop-in & idle mengambang di `TitleScene` | `[TERHUBUNG]` |
| `public/assets/cg/cg1a.webp` | Frame 1 Intro (`cg1`): malam terakhir di rumah bersama keluarga | `[TERHUBUNG]` |
| `public/assets/cg/cg1b.webp` | Frame 2 Intro (`cg1`): perpisahan di stasiun kereta | `[TERHUBUNG]` |
| `public/assets/cg/cg1c.webp` | Frame 3 Intro (`cg1`): tiba di gerbang Nawasena University | `[TERHUBUNG]` |
| `public/assets/cg/cg2a.webp` | Frame 1 Duka Ayah (`cg2`): berlari mengejar kereta pulang | `[TERHUBUNG - STANDBY]` |
| `public/assets/cg/cg2b.webp` | Frame 2 Duka Ayah (`cg2`): Ayah dikafani di rumah | `[TERHUBUNG - STANDBY]` |
| `public/assets/cg/cg2c.webp` | Frame 3 Duka Ayah (`cg2`): bersimpuh di makam Ayah | `[TERHUBUNG - STANDBY]` |
| `public/assets/cg/cg3.webp` | Cutscene `cg3`: dilema finansial Ibu menjahit malam hari | `[TERHUBUNG - STANDBY]` |
| `public/assets/cg/cg4a.webp` | Cutscene `cg4a`: wisuda memakai toga di gerbang kampus | `[TERHUBUNG - STANDBY]` |
| `public/assets/cg/cg4b.webp` | Cutscene `cg4b`: lembur revisi di meja kos pukul 02:00 pagi | `[TERHUBUNG - STANDBY]` |
| `public/assets/cg/cg5.webp` | Cutscene `cg5`: krisis kesehatan Ibu di ruang rumah sakit | `[TERHUBUNG - STANDBY]` |

### B. Karakter NPC & Portrait (`public/assets/characters/`)
| Path File | Fungsi | Status |
| :--- | :--- | :--- |
| `public/assets/characters/npcs/arfi_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Arfi | `[TERHUBUNG]` |
| `public/assets/characters/npcs/bang_den_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Bang Den | `[TERHUBUNG]` |
| `public/assets/characters/npcs/ci_popon_walk.png` | Spritesheet jalan 4×3 (256×256) NPC Ci Popon | `[TERHUBUNG]` |
| `public/assets/characters/npcs/ferry_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Ferry | `[TERHUBUNG]` |
| `public/assets/characters/npcs/gustavo_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Gustavo | `[TERHUBUNG]` |
| `public/assets/characters/npcs/jesslyn_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Jessyln (`id: jessyln`) | `[TERHUBUNG]` |
| `public/assets/characters/npcs/kang_epat_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Kang Epat | `[TERHUBUNG]` |
| `public/assets/characters/npcs/kang_igap_walk.png` | Spritesheet jalan 4×3 (256×256) NPC Kang Igap | `[TERHUBUNG]` |
| `public/assets/characters/npcs/lia_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Lia | `[TERHUBUNG]` |
| `public/assets/characters/npcs/pak_bambang_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Pak Bambang | `[TERHUBUNG]` |
| `public/assets/characters/npcs/pak_haji_dede_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Pak Haji Dede | `[TERHUBUNG]` |
| `public/assets/characters/npcs/pak_joko_walk.png` | Spritesheet jalan 4×3 (128×128) NPC Pak Joko | `[TERHUBUNG]` |
| `public/assets/characters/portraits/{15_npc}_{happy,neutral,tired}.png` *(45 file)* | Portrait 3 ekspresi dinamis untuk seluruh 15 NPC (`arfi`, `bang_den`, `bu_retno`, `ci_popon`, `dinda`, `ferry`, `gustavo`, `jessyln`, `kang_epat`, `kang_igap`, `lia`, `pak_bambang`, `pak_haji_dede`, `pak_joko`, `rendi`) di `VisualNovelDialogModal` | `[TERHUBUNG]` |

### C. Spritesheet Paper Doll Pemain (`public/sprites/`)
| Path File | Fungsi | Status |
| :--- | :--- | :--- |
| `public/sprites/base_cowok.png`, `base_cewek.png` | Base tubuh 4×3 karakter utama Cowok & Cewek | `[TERHUBUNG]` |
| `public/sprites/hair_kasual_acak_tint.png`, `hair_cepak_cowok_tint.png`, `hair_twoblock_cowok_tint.png`, `hair_bergelombang_hitam_tint.png`, `hair_bob_cewek_tint.png`, `hair_kuncir_kuda_cewek_tint.png`, `hair_panjang_gelombang_cewek_tint.png`, `hijab_pashmina_cream_tint.png` *(8 file)* | Layer rambut & hijab *grayscale-tintable* (mendukung 8 warna dinamis) | `[TERHUBUNG]` |
| `public/sprites/hijab_pashmina_cream.png` | Versi non-tint lama hijab pashmina (digantikan `*_tint.png`) | `[BELUM DIPAKAI / ARSIP]` |
| `public/sprites/outfit_cowok_hoodie_biru.png`, `outfit_cowok_kaos_navy.png`, `outfit_cowok_flannel_merah.png`, `outfit_unisex_jaket_denim.png`, `outfit_varsity_olive.png`, `outfit_cewek_hijab_cardigan_rok.png`, `outfit_cewek_kaos_peach_jeans.png`, `outfit_cewek_hijab_tunik_sage.png`, `outfit_cewek_hijab_sweater_mustard.png`, `outfit_cewek_kemeja_kuning_navy.png`, `outfit_cewek_rajut_lavender_kulot.png`, `outfit_cewek_hijab_gamis_pink.png` *(12 file)* | 12 layer pakaian (5 starter gratis + 7 outfit toko) | `[TERHUBUNG]` |

### D. Peta Outdoor & Interior (`public/assets/maps/`, `public/assets/interiors/`)
| Path File | Fungsi | Status |
| :--- | :--- | :--- |
| `public/assets/maps/gang_kos_v3.jpg` | Background map `gang_kos` & latar `TitleScene` | `[TERHUBUNG]` |
| `public/assets/maps/area_kafe_v4.jpg` | Background map `area_kafe` (bertuliskan "Cave" untuk Kos Tier 3) | `[TERHUBUNG]` |
| `public/assets/maps/area_kampus_v2.jpg` | Background map `area_kampus` (bertuliskan "Nawasena University") | `[TERHUBUNG]` |
| `public/assets/maps/area_kantor.jpg` | Background map `area_kantor` (termasuk Ruko Fotokopi) | `[TERHUBUNG]` |
| `public/assets/maps/gang_kos.jpg`, `gang_kos_v2.jpg`, `area_kafe.jpg`, `area_kafe_v2.jpg`, `area_kafe_v3.jpg`, `area_kampus.jpg` *(6 file)* | Iterasi gambar map versi sebelumnya | `[BELUM DIPAKAI / ARSIP]` |
| `public/assets/interiors/kos_tier1.jpg`, `kos_tier2.jpg`, `kos_tier3.jpg` | Background interior Kamar Kos Bu Retno, Kos Ci Popon, dan Cave | `[TERHUBUNG]` |
| `public/assets/interiors/warteg_empty.jpg`, `warkop_empty.jpg`, `kafe_empty.jpg`, `kampus_empty.jpg`, `masjid.jpg`, `kantor.jpg` *(6 file)* | Background interior 6 bangunan publik (furnitur di-render terpisah agar Y-sorting akurat) | `[TERHUBUNG]` |
| `public/assets/interiors/props_kampus_kafe.jpg`, `props_warteg_warkop.jpg` | Sprite sheet 2×2 meja/kursi/bangku interior yang dipotong otomatis oleh `CustomAssetLoader` | `[TERHUBUNG]` |
| `public/assets/interiors/upgrade_bed_lv2.jpg`, `upgrade_bed_lv3.jpg`, `upgrade_laptop_lv2.jpg`, `upgrade_laptop_lv3.jpg` *(4 file)* | Visual overlay di dalam kamar kos + thumbnail toko HP saat upgrade kasur/laptop | `[TERHUBUNG]` |
| `public/assets/interiors/kafe.jpg`, `kampus.jpg`, `warkop.jpg`, `warteg.jpg` *(4 file)* | Versi interior lama sebelum furnitur dipisah (`*_empty.jpg`) | `[BELUM DIPAKAI / ARSIP]` |

### E. Mini-Game, Legacy AI Studio, & Arsip (`public/assets/mini-game/`, `public/assets/aistudio/`, `src/assets/images/`)
| Path File | Fungsi | Status |
| :--- | :--- | :--- |
| `public/assets/mini-game/barista/{cokelat,es_batu,espresso,gula_aren,matcha,susu}.png` *(6 file)* | Ikon bahan racikan kopi di `BaristaMiniGame.tsx` | `[TERHUBUNG]` |
| `public/assets/mini-game/warkop/{cabai_sawi,es_teh_manis,gorengan,kopi_hitam,masak_telur,rebus_mi}.png` *(6 file)* | Ikon bahan masakan/minuman di `WarkopMiniGame.tsx` | `[TERHUBUNG]` |
| `public/assets/mini-game/kuliah/senin/{bug_fixed,bug_red,kuliah_it_badge,magnifying_glass}.png` *(4 file)* | Ilustrasi PNG mini-game kuliah Senin (`KuliahITMiniGame.tsx` saat ini memakai ikon SVG `lucide-react`) | `[BELUM DIPAKAI / ARSIP]` |
| `public/assets/aistudio/bu_retno_3341d694.png`, `rendy_0e41419c.png`, `dinda_a5cfe56f.png` *(3 file)* | Walksheet 4×3 aktif untuk NPC Bu Retno, Rendi, dan Dinda (`WalksheetLoader.ts`) | `[TERHUBUNG]` |
| `public/assets/aistudio/player_cowok_413e8056.png` | Terdaftar di `CUSTOM_WALKSHEETS.player_cowok` (fallback opsional bila `useCustomSprite: true`, default aktif memakai Paper Doll) | `[TERHUBUNG - STANDBY]` |
| `public/assets/aistudio/{kos_bu_retno_dc656cb2,kos_mewah_bd7665ec,warteg_9fd88e42,kafe_22f4901e,kampus_ab2e4c00,masjid_jami_2d6ec07b,toko_serba_ada_f4b755bd,klinik_24_jam_b8bbfda3,taman_aa6b394e,prop_pohon_d18979b0,prop_lampu_e3e13b31,prop_motor_0ecfdc42}.png` *(12 file)* | Dimuat ke Phaser TextureManager oleh `MAP_ASSET_DEFS`, namun array `customSprites` pada ke-4 map outdoor di `interiors.json` saat ini kosong (`[]`) karena bangunan sudah terlukis di background map | `[TERHUBUNG - STANDBY]` |
| `public/assets/aistudio/arfi_8b4622b0.png`, `player_cowok_walk_8357fcb0.png`, `Gemini_Generated_Image_*.jpeg` *(4 file)*, `image_*.png` *(13 file)* | Aset mentah eksport awal AI Studio (tidak direferensikan kode) | `[BELUM DIPAKAI / ARSIP]` |
| `src/assets/images/*.jpg` *(28 file)* | Salinan sumber generasi map/interior bertimestamp di dalam `src/` (tidak di-import komponen mana pun) | `[BELUM DIPAKAI / ARSIP]` |

---

## 3. Ringkasan `package.json` & Konfigurasi Capacitor

### A. Informasi Paket & Scripts (`package.json`)
- **Nama / Tipe:** `"react-example"`, `"version": "0.0.0"`, `"type": "module"`, `"private": true`
- **NPM Scripts:**
  - `npm run dev` → `vite --port=3000 --host=0.0.0.0`
  - `npm run build` → `vite build`
  - `npm run preview` → `vite preview`
  - `npm run clean` → `rm -rf dist server.js`
  - `npm run lint` → `tsc --noEmit`

### B. Library & Versi Terpasang
- **Runtime Dependencies:**
  - `react` (`^19.0.1`) & `react-dom` (`^19.0.1`)
  - `phaser` (`^4.3.0` di `package.json` — API Phaser 3.x/4.x Scene, Tweens, Scale, WebGL/Canvas)
  - `vite` (`^8.3.0`) & `@vitejs/plugin-react` (`^6.1.1`)
  - `@tailwindcss/vite` (`^4.3.3`)
  - `lucide-react` (`^0.546.0`)
  - `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` (`^9.2.0`)
  - *Sisa template awal AI Studio (tidak dipakai di client game):* `@google/genai` (`^2.4.0`), `express` (`^4.21.2`), `dotenv` (`^17.2.3`)
- **DevDependencies:**
  - `typescript` (`^7.0.2`), `tailwindcss` (`^4.3.3`), `autoprefixer` (`^10.4.21`), `esbuild` (`^0.25.0`), `tsx` (`^4.21.0`), `@types/react` (`^19.3.0`), `@types/react-dom` (`^19.3.0`), `@types/node` (`^22.14.0`), `@types/express` (`^4.17.21`)

### C. Konfigurasi Capacitor (`capacitor.config.ts` & Android Native)
- **`appId`:** `com.simulasianakkos.app`
- **`appName`:** `Simulasi Anak Kos`
- **`webDir`:** `dist`
- **`android`:** `backgroundColor: '#231914'`, `allowMixedContent: true`
- **`server`:** `androidScheme: 'https'`
- **Integrasi Native Tambahan (`MainActivity.java`):** `OnBackPressedCallback` meneruskan tombol *Back* fisik Android ke event browser `window.dispatchEvent(new CustomEvent('sak-android-back'))` sehingga aman dari penutupan paksa saat cutscene/tutorial wajib.

---

## 4. Struktur `GameState` dan `SaveManager` Saat Ini

### A. `SaveManager` (`src/utils/SaveManager.ts` & Audio Keys)
Berbasis `window.localStorage` dengan *try-catch* aman untuk Web & Capacitor WebView:
1. **`simulasi_anak_kos_save_v1`** (`SAVE_STORAGE_KEY`): Menyimpan JSON penuh objek `GameState`.
   - `SaveManager.saveGame(data: GameState): boolean`
   - `SaveManager.loadGame(): GameState | null` (dimigrasi otomatis oleh `GameStore.loadFromStorage()`)
   - `SaveManager.hasSave(): boolean` (mengecek `Boolean(parsed && parsed.started)`)
   - `SaveManager.clearSave(): boolean`
2. **`sak_settings`** (`SETTINGS_STORAGE_KEY`): Menyimpan `{ controlMode: 'tap' | 'floating' }` (default `'tap'`), dilengkapi `getControlMode()`, `setControlMode()`, dan `subscribeControlMode()` untuk ganti kontrol *real-time* tanpa reload.
3. **`sak_bgm_enabled`** (dikelola di `TitleScene.ts`): Menyimpan `'1'` atau `'0'` untuk toggle BGM di menu Pengaturan.

### B. Seluruh Field & Flag `GameState` (`src/game/types.ts` + `GameStore.ts`)
| Kategori | Key / Field | Tipe & Default Awal (`createInitialGameState`) | Keterangan & Flag Aktif |
| :--- | :--- | :--- | :--- |
| **Narasi & Tutorial** | `started` | `boolean` (`false`) | Bernilai `true` setelah mulai game baru / lanjutkan save |
| | `hasSeenIntro` | `boolean` (`false`) | `true` setelah cutscene pembuka `cg1` selesai |
| | `hasCompletedPhoneTutorial` | `boolean` (`false`) | `true` setelah pemain membuka HP & membaca pesan Ayah |
| | `metNpcs` | `string[]` (`[]`) | Daftar `npcId` yang sudah berkenalan (menentukan daftar Kontak HP & skip intro) |
| | `storyFlags` | `Record<string, boolean>` (`{}`) | Flag cerita aktif: `met_bu_retno_polite`, `reached_kos_bu_retno`, `intro_retno_done`, `intro_room_briefing_done`, `intro_buddy_campus_done`, `seen_cg3_reflection` |
| | `activeObjective` | `string \| null` (`null`) | Teks chip `Tujuan:` pada Strip 4 HUD atas |
| **Identitas Pemain** | `playerName` | `string` (`'Budi'` / `'Raka'` / `'Nadia'`) | Nama kustom pemain |
| | `appearance` | `CharacterAppearance` | `{ gender, skinTone, hairStyle, hairColor, outfit, outfitColor, pantsColor, accessory, useCustomSprite }` |
| **Waktu & Siklus** | `month` | `number` (`1`) | Siklus **7 hari = 1 bulan** (`month` naik tiap lewat hari ke-7 / Minggu) |
| | `dayOfWeek` | `number` (`1`) | `1` (Senin) s/d `7` (Minggu) |
| | `hour`, `minute` | `number` (`07`, `00`) | Jam Hybrid Clock (`+1` menit tiap `750ms` dunia nyata = `45 detik` per jam game) |
| | `totalDaysPlayed` | `number` (`1`) | Total akumulasi hari yang telah dijalani |
| **Stat & Utilitas** | `money` | `number` (`400000`) | Saldo awal **Rp400.000** |
| | `energy`, `hunger`, `mood` | `number` (`92`, `85`, `84`) | Rentang `0..100` |
| | `internetQuota` | `number` (`80`) | Kuota internet HP/laptop (`0..100%`) |
| | `electricityToken` | `number` (`80`) | Token listrik kamar kos (`0..100%`, `100%` permanen di `kos_tier3`) |
| **Hunian & Fase** | `phase` | `1 \| 2 \| 3` (`1`) | Fase 1 (Smt 1–3), Fase 2 (Smt 4–8), Fase 3 (Lulus/Karier) |
| | `kosTier` | `1 \| 2 \| 3` (`1`) | `1`: Kos Bu Retno, `2`: Kos Ci Popon, `3`: Cave |
| | `location` | `LocationId` (`'area_kampus'`) | Spawn awal New Game di `area_kampus` (`{ x: 356, y: 368 }`) |
| | `rentOverdueDays` | `number` (`0`) | Jumlah siklus menunggak sewa kos |
| **Akademik (S1 TI)** | `major` | `string` (`'S1 Teknik Informatika (IT)'`) | Nama program studi |
| | `classesAttended` | `number` (`0`) | Jumlah pertemuan kuliah selesai (`0..64`) |
| | `classesNeededToGraduate` | `number` (`64`) | `8 Semester × 8 Pertemuan (Q1–Q8, Q8 = UAS bobot 2×)` |
| | `grades` | `number[]` (`[]`) | Riwayat nilai tiap pertemuan (`1.00` – `4.00`) |
| | `ipk` | `number` (`0`) | IPK tertimbang (`0.00` – `4.00`) |
| | `graduationTitle` | `string` (`''`) | `'Cumlaude'`, `'Sangat Memuaskan'`, `'Memuaskan'`, atau `'Cukup'` |
| | `graduated` | `boolean` (`false`) | `true` saat menyelesaikan pertemuan ke-64 |
| **Karier Fase 3** | `careerLevel` | `number` (`1`) | Level jabatan `1..4` (Junior → Mid → Senior Tech Lead → Co-Founder) |
| | `careerYear`, `careerQuarter` | `number` (`1`, `1`) | Kalender karier pasca-lulus (naik tiap 2× gajian Jumat) |
| | `careerTotalShifts`, `careerKpiAvg` | `number` (`0`, `0`) | Total hari kerja kantor & rata-rata skor KPI (`0..100`) |
| | `weeklyWorkDays` | `number` (`0`) | Hari kerja pada minggu berjalan (`0..5`) |
| | `weeklyPendingSalary` | `number` (`0`) | Akumulasi gaji mingguan yang cair setiap hari Jumat |
| | `weeklyKpiScores` | `number[]` (`[]`) | Daftar KPI minggu berjalan |
| | `fridayPaidWeekKey` | `string` (`''`) | Penanda pencairan slip gaji Jumat (`m{month}`) |
| | `careerPaydaysCount` | `number` (`0`) | Total frekuensi gajian Jumat yang sudah diterima |
| | `currentJobId` | `string \| null` (`null`) | ID pekerjaan terakhir |
| | `partnerArfiActive`, `partnerGustavoActive` | `boolean` (`false`, `false`) | Status aktif kolaborasi proyek Arfi & kemitraan dividen Gustavo |
| **Cooldown Harian** | `attendedClassToday` | `boolean` (`false`) | Maksimal 1 sesi kuliah per hari (Senin–Kamis) |
| | `workedToday`, `workedJobIdsToday` | `boolean`, `string[]` | Maksimal 1 shift per tempat kerja per hari (bisa multi-tempat) |
| | `prayedToday` | `boolean` (`false`) | Status ibadah harian di Masjid |
| | `talkedToday`, `giftedToday` | `Record<string, boolean>` | Cooldown bonus sapa pertama & batas 1 hadiah/NPC/hari |
| | `affinityGainsToday` | `Record<string, number>` (`{}`) | Penghitung penambahan afinitas per NPC per hari (**maks. 2×/hari**) |
| **Agenda & Event** | `dailyGoals` | `DailyGoal[]` (3 item) | 3 misi harian (kuliah/kerja + hangout NPC + self-care) |
| | `dailyAllClaimedBonus` | `boolean` (`false`) | Flag bonus ekstra jika ke-3 agenda diklaim |
| | `pendingKosEventId` | `string \| null` (`null`) | ID event kos acak yang menunggu keputusan pemain |
| | `activeKosEventBadge` | `{ id, title, summary } \| null` | Ringkasan event hari ini |
| | `kosEventTriggeredToday`, `seenKosEventIds` | `boolean`, `string[]` | Mencegah duplikasi event di hari yang sama / sebelum semua 8 event muncul |
| **Sosial, Kamar, HP** | `affinity` | `Record<string, number>` | Skor relasi 15 NPC (`0..100`, **semua mulai dari `0`**) |
| | `inventory` | `Record<string, number>` (`{}`) | Jumlah item hadiah di tas |
| | `ownedOutfits` | `OutfitId[]` (5 starter) | Daftar outfit yang sudah terbuka |
| | `ownedFurnitureTypes` | `string[]` (`[]`) | Daftar tipe furnitur dekorasi yang sudah dibeli |
| | `bedLevel`, `laptopLevel` | `1 \| 2 \| 3` (`1`, `1`) | Level upgrade kasur & laptop |
| | `roomFurniture` | `Record<'kos_tier1'\|'kos_tier2'\|'kos_tier3', PlacedFurniture[]>` | Tata letak hotspot & furnitur dekorasi tiap kamar kos |
| | `messages` | `WasapMessage[]` | Inbox Wasap (awal permainan hanya berisi 1 pesan `ayah`) |

---

## 5. Ringkasan Angka Ekonomi yang Aktif di Kode

- **Modal Awal Permainan:** `Rp400.000`
- **Siklus Tagihan & Kiriman Keluarga (1 Siklus "Bulan" = 7 Hari, jatuh tiap akhir Minggu):**
  - **Kiriman Orang Tua:** `+Rp220.000` setiap ganti siklus bulan, **hanya aktif selama Fase 1** (Semester 1–3, belum lulus). Otomatis berhenti saat masuk Fase 2 (Semester 4+).
  - **Biaya UKT Semester:** **`Rp0` (Belum ada sistem pemotongan UKT di kode saat ini).**
  - **Hadiah Wisuda Orang Tua (saat lulus 64 pertemuan):** `+Rp250.000` khusus jika IPK `>= 3.50` (*Cumlaude*).
- **Biaya Sewa & Pindah Kos (ditagih otomatis tiap 7 hari):**
  - **Tier 1 — Kos Bu Retno:** Pindah `Gratis`, Sewa `Rp350.000`/siklus (diskon `-15%` menjadi **`Rp297.500`** jika afinitas Bu Retno `>= 70`), Jam malam `22:00`.
  - **Tier 2 — Kos Ci Popon:** Biaya pindah `Rp450.000`, Sewa `Rp650.000`/siklus (ikut terdiskon `-15%` jika akrab Bu Retno di logika saat ini), Jam malam `23:00`, **WiFi Gratis**.
  - **Tier 3 — Cave:** Biaya pindah `Rp950.000` (syarat Fase 3 / Lulus), Sewa `Rp1.150.000`/siklus, Bebas jam malam 24 jam, **WiFi Gratis + Listrik Included (100%)**.
  - **Tunggakan Sewa (Grace Period, Tanpa Game Over):** Jika saldo kurang saat tagihan Minggu malam, uang tidak dipotong, `rentOverdueDays + 1`, dan terkena penalti **`Mood -12`** + pesan peringatan Bu Retno.
- **Utilitas Berkala (Kuota Internet & Token Listrik):**
  - Konsumsi harian saat ganti hari: Kuota `-15%/hari` (Kos Tier 1) atau `-5%/hari` (Kos Tier 2+); Token Listrik `-12%/hari` (Laptop Lv.1), `-15%/hari` (Laptop Lv.2), `-20%/hari` (Laptop Lv.3), `0%` di Cave.
  - Konsumsi aktivitas tanpa WiFi gratis: Nugas/Magang di meja `-10%` kuota; Belanja online di HP `-5%` kuota.
  - Harga isi ulang di Toko Serba Ada *(beli via HP dikenai **biaya admin `+Rp2.000`**)*:
    - Paket Data Hemat (`+40%`): `Rp20.000` (`Rp22.000` via HP)
    - Paket Data Bulanan (`+100%`): `Rp45.000` (`Rp47.000` via HP)
    - Token Listrik 20k (`+45%`): `Rp20.000` (`Rp22.000` via HP)
    - Token Listrik 50k (`+100%`): `Rp45.000` (`Rp47.000` via HP)
- **Makanan, Minuman, Transportasi, & Layanan:**
  - **Warteg Pak Joko** *(diskon `-25%` jika akrab Pak Joko `>= 70`)*: Nasi Orek Tempe + Telur `Rp15.000` (`+42 Lapar`), Nasi Ayam Serundeng `Rp24.000` (`+68 Lapar`).
  - **Warkop Bang Den** *(diskon `-25%` jika akrab Bang Den `>= 70`)*: Kopi Hitam Tubruk `Rp8.000` (`+28 Energi`), Mi Dokdok Telur `Rp16.000` (`+46 Lapar`).
  - **Kafe Kopi Senja:** Es Kopi Susu Gula Aren `Rp26.000` (`+34 Energi, +24 Mood`), Paket Croissant & Latte `Rp45.000` (`+52 Lapar, +35 Mood`).
  - **Kantin Kantor:** Es Kopi Karyawan `Rp18.000`, Nasi Box Ayam Bakar `Rp22.000`.
  - **Ojol Kang Epat (Fast Travel):** `Rp10.000` sekali jalan (diskon `-50%` menjadi **`Rp5.000`** jika akrab Kang Epat `>= 70`).
  - **Klinik 24 Jam:** Paket Vitamin `Rp25.000` (`+45 Energi`), Checkup & Infus `Rp55.000` (`Energi 100, +30 Mood`).
  - **Ruko Fotokopi:** Fotokopi Diktat `Rp8.000`, Print Tugas `Rp12.000`, Cetak CV `Rp18.000`.
- **Upgrade Kamar, Hadiah, Outfit, & Dekorasi:**
  - **Kasur:** Lv.2 Dipan Kayu `Rp220.000`, Lv.3 Springbed `Rp480.000`.
  - **Laptop:** Lv.2 Ultrabook `Rp320.000` (`+Rp35.000` bonus nugas), Lv.3 Setup Pro `Rp680.000` (`+Rp85.000` bonus nugas).
  - **9 Item Hadiah NPC:** `Rp15.000` (Gorengan) s/d `Rp65.000` (Buku Strategi Bisnis).
  - **7 Outfit Toko** *(diskon `-20%` jika akrab Jessyln `>= 70`)*: `Rp95.000` s/d `Rp185.000`.
  - **5 Furnitur Dekorasi** *(diskon `-20%` jika akrab Jessyln `>= 70`)*: `Rp85.000` (Monstera) s/d `Rp390.000` (PC Workstation).
- **Penghasilan Kerja, Freelance, Karier, & Agenda:**
  - **Part-Time Fase 1:** Jaga Warkop `Rp40.000` (3 jam, tip mini-game s/d `+25%`), Barista Kafe `Rp45.000` (3 jam, mini-game resep + tip).
  - **Magang & Freelance Meja Belajar (Fase 2+):** Admin Kantor `Rp70.000` (3 jam), Proyek Magang Digital `Rp110.000` (3 jam), Nugas/Magang Meja Kos `Rp140.000/hari` + bonus Laptop (`Rp0`/`Rp35k`/`Rp85k`) + bonus Grade mini-game (`+Rp35k` Grade A, `+Rp15k` Grade B).
  - **Karier Penuh Waktu (Fase 3, Senin–Jumat 08:00–17:00, Cair Tiap Jumat):**
    - Gaji pokok harian per jabatan: Lv.1 Junior Specialist `Rp180.000/hari` → Lv.2 Mid-Level `Rp240.000/hari` (syarat 6 shift, KPI ≥75) → Lv.3 Senior Tech Lead `Rp320.000/hari` (14 shift, KPI ≥80) → Lv.4 Co-Founder `Rp420.000/hari` (24 shift, KPI ≥85).
    - Bonus predikat IPK permanen ke gaji pokok: *Cumlaude* `+20%`, *Sangat Memuaskan* `+10%`.
    - Bonus KPI harian: Grade A `+25%`, Grade B `+10%`.
  - **Bisnis & Pasif (Fase 3 + Afinitas ≥70):** Proyek Sampingan Arfi `+Rp320.000`/sesi (3 jam); Kemitraan Bisnis Gustavo `+Rp400.000`/sesi (3 jam) + **Dividen Pasif `+Rp320.000` tiap ganti bulan (7 hari)**.
  - **3 Agenda Harian:** `Rp20.000–Rp35.000` per misi + bonus sapu bersih 3 agenda **`+Rp40.000`**.
- **Krisis & Denda:**
  - **Denda Telat Kuliah (>08:05):** Pemotongan nilai pertemuan `-0.01` per menit terlambat (maksimal `-1.50` poin nilai).
  - **Denda Telat Ngantor (>08:05, Fase 3):** Pemotongan gaji pokok hari tersebut sebesar **`1%` s/d maksimal `60%`** (minimal potong `Rp2.000`).
  - **Event Acak Kos (`kosEvents.ts`):** Pilihan opsi berkisar antara pengeluaran `Rp10.000–Rp25.000` (patungan token/galon/bakso/kopi) atau pemasukan kecil `+Rp20.000–Rp65.000` (kiriman paket kardus ortu, jual catatan, tip Arfi). *Krisis besar biaya RS Ibu / duka Ayah belum terimplementasi di ekonomi.*

---

## 6. Daftar Scene Phaser, Sistem Utama, & Status Fitur

### A. Daftar Scene Phaser 3 (`PhaserGameCanvas.tsx`)
1. **`TitleScene`** (`src/game/phaser/TitleScene.ts`) — **`[JALAN]`**: Menu utama portrait dengan background snapshot `gang_kos_v3.jpg`, animasi logo `logo-sak.png` (`Back.easeOut` + floating `Sine.easeInOut`), tombol *Lanjutkan*, *Mulai Baru* (dengan modal konfirmasi timpa save), dan *Pengaturan* (SFX, BGM flag, Mode Kontrol).
2. **`IsoWorldScene`** (`src/game/phaser/IsoWorldScene.ts`) — **`[JALAN]`**: Scene gameplay utama yang memuat 4 map outdoor & 9 interior, Y-sorting (`depth = y`), collision polygon +椭圆 `blockedZones` + footprint furnitur, patroli 15 NPC, koreografi cerita pembuka, pencahayaan siang/sore/malam + mati lampu, partikel cuaca, mode dekorasi *drag-and-drop*, serta animasi duduk, tidur, dan belajar.
3. **`PauseScene`** (`src/game/phaser/PauseScene.ts`) — **`[JALAN]`**: Scene overlay semi-transparan di atas `IsoWorldScene` (Lanjutkan, Simpan Game + toast, Toggle Mode Kontrol langsung, Kembali ke Menu).

### B. Status Sistem Utama Game
| Sistem Utama | Status | Rincian Kondisi Kode Aktual |
| :--- | :---: | :--- |
| **Waktu & Siklus (Hybrid Clock)** | **`[JALAN]`** | `+1` menit tiap `750ms` (otomatis pause di menu/dialog/cutscene/tutorial), tombol `+1j`, tidur lewat `23:00` bangun kesiangan `07:55`, begadang melewati `24:00` otomatis dipindah ke kos dan bangun `09:00`. Siklus saat ini **7 hari = 1 bulan** tanpa batas akhir tahun. |
| **NPC & Relasi (15 NPC)** | **`[JALAN]`** | 15 NPC aktif berjadwal harian, patroli halus + menghadap pemain, afinitas `0..100` (mulai `0`), batas naik afinitas maks. `2×/hari/NPC`, sistem `metNpcs` (perkenalan wajib di pertemuan pertama), hadiah favorit, & perk *Akrab* (`>= 70`). |
| **Modal Dialog Visual Novel** | **`[JALAN]`** | `VisualNovelDialogModal.tsx` gaya bottom-sheet 9:16, safe-area inset, portrait 3 ekspresi (`happy`, `neutral`, `tired`) + fallback otomatis, tanpa portrait tetap untuk MC/narator, efek ketikan (`48 cps`), pilihan bercabang (`choices`), kondisi/efek stat, & pemicu cutscene/koreografi. |
| **HP, Wasap, Kontak, & Utilitas** | **`[JALAN]`** | Frame HP realistis (`SmartphoneModal.tsx`), tutorial pembuka pesan Ayah, kontak hanya muncul setelah berkenalan (`metNpcs`), kunci akses Wasap/KosMart saat kuota `0%` tanpa WiFi, menu darurat isi Kuota & Token Listrik, profil akademik/karier, & sewa pindah kos. |
| **Kerja, Magang, & Karier Jumat** | **`[JALAN]`** | Mini-game interaktif khusus untuk **Barista**, **Warkop**, dan mini-game fokus untuk kerja kantor/magang/nugas; jenjang karier 4 level pasca-lulus (Senin–Jumat `08:00–17:00`, slip gaji cair tiap Jumat) + bisnis Arfi & Gustavo. |
| **Kuliah IT, IPK, Skripsi, & DO** | **`[SEBAGIAN]`** | Kuliah S1 TI 8 Semester × 8 Pertemuan (`64` sesi, Q8 = UAS bobot 2×) dengan 4 mini-game berbeda (Senin Debug, Selasa Flowchart, Rabu Kabel 4×4, Kamis Catat Poin) + kalkulasi IPS/IPK & wisuda **sudah jalan penuh**. Namun **sistem Skripsi terpisah (revisi bab/sidang) dan mekanik Drop Out (DO)** belum ada. |
| **Cutscene CG Overlay (`cg1`–`cg5`)** | **`[SEBAGIAN]`** | Komponen `CgCutsceneViewer.tsx` + 10 file `.webp` + `playCutscene()` **sudah jalan penuh**, tetapi baru **`cg1`** yang terpasang otomatis di alur gameplay utama (`cg2`–`cg5` belum punya event pemicu otomatis). |
| **Kontrol & Pengaturan** | **`[JALAN]`** | Dua mode kontrol layar sentuh (*Tap-to-Move* dengan ripple & auto-approach objek/NPC, serta *Floating Joystick*), keyboard `WASD`/Arrow + `E`/`Space`/`H`/`P`/`Esc`, tombol Back Android aman. *(Catatan: toggle BGM di TitleScene menyimpan preferensi ke localStorage tetapi belum ada file musik BGM yang diputar).* |
| **Sistem Pacaran / Romance** | **`[BELUM]`** | Saat ini relasi seluruh NPC berhenti di 3 level platonis/sosial (`Kenalan` 0–29, `Teman` 30–69, `Akrab` 70–100). Belum ada state `girlfriend`/`partner`, konfesi, kencan romantis, atau penguncian 1 pacar tetap. |

---

## 7. Daftar Trigger Story CG (`cg1a`–`cg5`) & Dialog Terpasang vs Belum

### A. Status Trigger Cutscene CG
| Grup / Frame CG | File Aset | Tone & Fade | Status Trigger di Gameplay Aktual |
| :--- | :--- | :--- | :--- |
| **`cg1`** (`cg1a`, `cg1b`, `cg1c`) | `assets/cg/cg1a..c.webp` | `warm` (`450ms`) | **`[TERPASANG OTOMATIS]`** — Diputar di `App.tsx` tepat setelah klik *"Mulai Hari Pertama di Kos"* pada New Game, lalu menyimpan `hasSeenIntro = true`. |
| **`cg2`** (`cg2a`, `cg2b`, `cg2c`) | `assets/cg/cg2a..c.webp` | `somber` (`950ms`) | **`[BELUM TERPASANG DI CERITA]`** — Aset & manifest siap; saat ini hanya bisa dipanggil manual via `playCutscene('cg2')`, tombol Dev Sidebar, atau `Alt+2`. |
| **`cg3`** (`cg3`) | `assets/cg/cg3.webp` | `somber` (`900ms`) | **`[HANYA NODE DEBUG]`** — Terhubung pada node contoh `debug_cg3_story` (`window.sakDebug.playDialogCg3()` / `Alt+3`), belum punya pemicu hari/semester otomatis. |
| **`cg4a`** (`cg4a`) | `assets/cg/cg4a.webp` | `warm` (`450ms`) | **`[BELUM TERPASANG DI WISUDA]`** — Logika kelulusan di `GameStore.attendClass()` (pertemuan ke-64) saat ini hanya mengirim toast & pesan Wasap, **belum memanggil `playCutscene('cg4a')`**. |
| **`cg4b`** (`cg4b`) | `assets/cg/cg4b.webp` | `quiet` (`650ms`) | **`[BELUM TERPASANG DI CERITA]`** — Aset & manifest siap (`Alt+5`), belum terhubung ke event lembur/skripsi pukul 02:00. |
| **`cg4`** (`cg4a` + `cg4b`) | `assets/cg/cg4a..b.webp` | `warm` (`550ms`) | **`[GRUP GABUNGAN PREVIEW]`** — Tersedia di `cg_cutscenes.json` untuk preview berurutan via `playCutscene('cg4')`. |
| **`cg5`** (`cg5`) | `assets/cg/cg5.webp` | `somber` (`950ms`) | **`[BELUM TERPASANG DI CERITA]`** — Aset & manifest siap (`Alt+6`), belum ada event krisis kesehatan Ibu / tagihan RS. |

### B. Status Dialog Terstruktur (`src/game/data/dialogues.json`)
- **Sudah Terpasang & Aktif:**
  1. **Tutorial Pembuka HP (`phoneTutorial`):** Pesan masuk Ayah + balasan cepat + follow-up Ayah pasca `cg1c` di depan Nawasena University.
  2. **Sekuens Koreografi Hari 1:**
     - `bu_retno_opening_wait` → `bu_retno_opening_2` (2 pilihan) → `bu_retno_opening_warm` / `bu_retno_opening_rules` → mengantar masuk ke `kos_tier1`.
     - `bu_retno_room_intro` → `bu_retno_room_remind_class` → briefing kamar & pengingat kuliah Senin jam 08:00.
     - `rendi_kos_exit_intro` (MC Cowok) / `lia_kos_exit_intro` (MC Cewek) + pilihan → mengantar jalan bareng ke gerbang kampus → `rendi_campus_arrived` / `lia_campus_arrived`.
  3. **Dialog Perkenalan Pertama (`introNodeId`) untuk Seluruh 15 NPC:** `bu_retno_intro`, `rendi_intro`, `lia_intro`, `arfi_intro`, `dinda_intro`, `ferry_intro`, `gustavo_intro`, `jessyln_intro`, `pak_joko_intro`, `pak_bambang_intro`, `pak_haji_dede_intro`, `bang_den_intro`, `kang_epat_intro`, `ci_popon_intro`, `kang_igap_intro`.
  4. **Dialog Bebas Harian (`npcs.json`):** Baris dialog per tier afinitas (`kenalan`, `teman`, `akrab`, serta `night` untuk sebagian NPC) + 8 kejadian kos (`kosEvents.ts`).
- **Belum Ada Naskah / Node Cerita:**
  - Arc cerita utama lintas tahun/semester (kabar duka Ayah `cg2`, krisis kiriman uang & mesin jahit Ibu `cg3`, bimbingan/sidang skripsi `cg4b`, wisuda `cg4a`, krisis rumah sakit Ibu `cg5`).
  - Event dialog kenaikan tingkat hubungan khusus per karakter (event cerita *Teman* → *Akrab* → *Konfesi/Pacaran*) serta thread chat keluarga berkelanjutan bersama Ibu.

---

## 8. Bug Diketahui, TODO di Kode, & Perbandingan Rencana Desain vs Kode Aktual

### A. Bug Kecil / Catatan Teknis yang Diketahui Saat Ini
1. **Toggle BGM Belum Memutar Musik (`TitleScene.ts`):** Tombol *"Musik Latar (BGM): ON/OFF"* di Pengaturan sudah menyimpan flag `sak_bgm_enabled` ke `localStorage`, tetapi belum ada audio track BGM maupun synthesizer BGM di `SoundFX.ts` yang membacanya.
2. **Diskon Ibu Kos Terbawa ke Tier 2 & 3 (`GameStore.ts` baris 1742 & 2646):** Fungsi `processMonthlyCycle` dan `getEstimatedMonthlyRent` mengecek `(affinity.bu_retno >= 70 ? 0.85 : 1)` untuk semua `kosTier`, sehingga diskon 15% Bu Retno ikut memotong harga sewa saat pemain sudah pindah ke Kos Ci Popon (`kos_tier2`) maupun Cave (`kos_tier3`).
3. **Batas Harian Afinitas `2×/hari` pada Aktivitas Sampingan:** Pembatasan `MAX_AFFINITY_GAINS_PER_DAY = 2` sudah diterapkan pada `talkToNpc`, `giveGiftToNpc`, `hangoutWithNpc`, dan `applyDialogueEffect`. Namun bonus afinitas tidak langsung dari `attendClass` (`pak_bambang`, `rendi`), `prayAtMasjid` (`pak_haji_dede`), `useFotokopiService`, `claimDailyGoal`, dan `resolveKosEvent` masih menambah afinitas langsung di luar kuota `2×/hari`.
4. **Ukuran Bundle & Aset Mentah Belum Dibersihkan:** Build JS tunggal saat ini ~`2,36 MB` (terutama Phaser) dan folder `public/assets/aistudio/`, `public/assets/maps/`, `public/assets/interiors/`, `public/assets/mini-game/kuliah/senin/`, serta `src/assets/images/` masih menyimpan puluhan file gambar arsip/tidak terpakai yang memperbesar ukuran repo/APK bila tidak difilter saat packaging.
5. **Komponen Yatim (`src/components/VirtualJoystick.tsx`):** Masih ada di folder `src/components/`, tetapi sudah tidak di-import sejak digantikan oleh `FloatingJoystick.tsx` dan *Tap-to-Move*.

### B. Daftar `TODO` / `FIXME` di Kode
- Hasil pemindaian penuh di seluruh `src/` dan `scripts/` menemukan **0 komentar `TODO`, `FIXME`, atau `HACK`**.
- Kata `placeholder` hanya muncul pada atribut HTML `<input placeholder="Masukkan namamu...">` (`CharacterCreator.tsx:289`) dan field kompatibilitas fallback `placeholderTitle?` / `placeholderDesc?` di `types.ts:416-417` & `CgCutsceneViewer.tsx:21-22`.

### C. Perbedaan Desain Rencana vs Kondisi Kode Aktual
| Aspek Desain | Rencana Desain Target | Kondisi Kode Aktual Saat Ini |
| :--- | :--- | :--- |
| **Kalender & Durasi Total** | **8 Tahun / 112 Hari** terstruktur (mis. 14 hari per tahun, memiliki garis akhir cerita/ending). | Siklus terbuka **7 Hari = 1 "Bulan"** (`month` bertambah tanpa batas akhir hari/tahun). Akademik dihitung dari **64 pertemuan kuliah** (minimal 16 minggu / 112 hari jika hadir 4× seminggu tanpa bolos), lalu lanjut Fase 3 (`careerYear` & `careerQuarter` tiap 2 Jumat) tanpa batas tamat. |
| **Jumlah & Daftar NPC** | **19 NPC** (termasuk keluarga/karakter kampus/karier/romance tambahan). | **15 NPC** di `npcs.json` (`rendi`, `lia`, `dinda`, `ferry`, `gustavo`, `jessyln`, `arfi`, `bu_retno`, `pak_joko`, `pak_bambang`, `pak_haji_dede`, `bang_den`, `kang_epat`, `ci_popon`, `kang_igap`) + **1 kontak non-map (`ayah`)** di Wasap (**kurang 4 NPC**; karakter **Ibu** belum ada di daftar kontak/NPC). |
| **Sistem Romance / Pacaran** | **1 Pacar Tetap** (cabang romansa eksklusif, konfesi, status berpacaran, dampak ke cerita/ending). | **Belum ada (`[BELUM]`)**. Semua NPC memakai skala afinitas umum `0–100` (`Kenalan` → `Teman` → `Akrab`) untuk membuka diskon toko atau kolaborasi bisnis. |
| **Kuliah, UKT, Skripsi, & DO** | Pembayaran UKT berkala, fase penyusunan/revisi Skripsi (`cg4b`), ancaman Drop Out (DO) jika IPK/kehadiran/UKT gagal, & seremoni Wisuda (`cg4a`). | Kuliah 8 Semester (`Q1–Q8`, UAS di `Q8`) + IPK tertimbang **sudah aktif**, tetapi **tidak ada tagihan UKT**, **tidak ada mekanik Skripsi khusus**, **tidak ada kondisi gagal/DO**, dan kelulusan belum memutar `cg4a`. |
| **Arc Krisis Keluarga (Story CG)** | Trigger terjadwal untuk wafatnya Ayah (`cg2`), perjuangan mesin jahit Ibu (`cg3`), dan krisis biaya RS Ibu (`cg5`) yang mengubah arus ekonomi kiriman/pengeluaran pemain. | Gambar `cg2`–`cg5` sudah siap di `public/assets/cg/` & `cg_cutscenes.json`, tetapi **belum terhubung ke kalender hari/tahun maupun sistem ekonomi krisis keluarga** (kiriman ortu berhenti murni karena naik ke Fase 2 di pertemuan kuliah ke-24, bukan karena event cerita `cg2`/`cg3`). |
