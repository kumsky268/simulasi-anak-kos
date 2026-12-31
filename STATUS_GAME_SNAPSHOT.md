# STATUS GAME SNAPSHOT — Simulasi Anak Kos

> **Diperbarui:** 30 Desember 2026  
> **Stack:** Vite 8 + React 19 + TypeScript + Phaser 4 + Tailwind v4 + Capacitor Android  
> **Deploy Web:** Vercel (`https://simulasi-anak-kos.vercel.app`) — Early Access responsive Portrait & Landscape  
> **Pembuat:** Nawasena Games — Arfi Mulya (`@arfimulya`)

Dokumen ini merangkum kondisi kode aktual agar AI (Gemini/dll.) atau kontributor bisa langsung menambah fitur, event, dialog, atau aset tanpa memindai seluruh repositori.

---

## 1. Struktur Folder Inti (`src/`)

```text
src/
├── App.tsx                           # Root shell, HUD, mount mini-game/modal, BGM sync, PassOutTransition, Dev helpers
├── main.tsx                          # Bootstrap + @vercel/analytics inject() (khusus PROD & non-native Capacitor)
├── index.css                         # 100dvh, safe-area HUD, keyframes animasi VN, sistem layout Landscape penuh (mini-game & modal 2 kolom)
├── config/support.ts                 # VITE_TRAKTEER_URL, IS_NATIVE_CAPACITOR, ENABLE_EXTERNAL_SUPPORT_LINK
├── data/credits.ts                   # CREDITS_INFO & daftar SUPPORTERS
├── utils/SaveManager.ts              # localStorage save/load + controlMode, graphicsQuality (DPR cap), orientationMode ('auto'|'portrait'|'landscape')
├── components/
│   ├── TitleMenuOverlay.tsx          # Menu Utama & Pengaturan (React HiDPI DOM)
│   ├── PauseMenuOverlay.tsx          # Menu Jeda (grid 2 kolom di landscape), Simpan, Kontrol, BGM, Grafis, Orientasi, Trakteer & Credits
│   ├── CharacterCreator.tsx          # Kustomisasi karakter + 6 jurusan dinamis dari `MAJOR_REGISTRY` (IT, Manajemen, Komunikasi, Tata Boga, Seni, Ilmu Kesehatan)
│   ├── PhaserGameCanvas.tsx          # Mount Phaser (TitleScene, IsoWorldScene, PauseScene) + sync ResizeObserver `setParentSize()`
│   ├── InteractionModals.tsx         # 14 modal interaksi (Vendor +Bungkus, Warung Madura, 8 Lapak Pasar, KM, Kulkas, Kompor, Ojol, Kerja, Bank & ATM Center, Klinik, Fotokopi, Meja Belajar) — adaptif 2 kolom landscape + toggle Cash / Scan QR / NawaPay
│   ├── HealthPracticumModal.tsx      # Panel Praktikum Kesehatan Klinik dr. Karin (4 modul OSCE/Triase/CPR/Dosis, tingkatan terkunci per semester, rekor terbaik, EXP Jurusan, cek energi)
│   ├── HealthPracticumRunnerModal.tsx # Runner terpadu 4 mini-game praktikum + layar hasil Grade/skor/hadiah & komentar dr. Karin (anti double-reward)
│   ├── HealthPracticumIcons.tsx      # 4 ilustrasi SVG 2.5D cozy kustom (Stetoskop/Tensi, Papan Triase/P3K, Hati EKG/CPR, Botol Sirup/Kapsul)
│   ├── health/                       # 4 mini-game Praktikum Kesehatan (OsceMiniGame, TriaseMiniGame, CprMiniGame, DosisMiniGame)
│   ├── VisualNovelDialogModal.tsx    # Dialog VN Juice Lapis 1 + tombol Praktikum Kesehatan dr. Karin + Konfesi, Picker Lokasi Kencan (Cash / NawaPay) & Putus
│   ├── SmartphoneModal.tsx           # Home App-Grid: Wasap, Sanajek, Kampus/UKT, Dompet (Dual-Wallet Cash/ATM, Tarik/Setor Tunai, Riwayat Mutasi 25x, Cicilan RS & Kasbon Klinik), Peta, Toko
│   ├── CityMinimapModal.tsx          # Peta Kota Nawasena + real-time denah lokal (split 2 kolom di landscape & tab HP)
│   ├── AnimalInteractionModal.tsx    # Modal interaksi 5 hewan (Oyen, Misty, Si Jago, Cupang, Lovebird)
│   ├── StorageBoxModal.tsx           # Kardus penyimpanan perabotan kos + reset tata letak default
│   ├── PasarKagetModal.tsx           # Event mingguan Minggu pagi (06:00–11:30)
│   ├── DevMapEditorBar.tsx           # Toolbar DEV-only atur posisi/collision bangunan Pasar Nawasena
│   ├── PassOutTransitionOverlay.tsx  # Transisi dramatis 3 fase pingsan (Klinik & Warkop Bang Den)
│   ├── MiniGameTutorialGate.tsx      # Gerbang tutorial awal tiap mini-game (compact di landscape)
│   ├── BaristaMiniGame.tsx           # Mini-game Barista Kafe Kopi Senja (anti-scroll landscape)
│   ├── WarkopMiniGame.tsx            # Mini-game Jaga Warkop Bang Den (anti-scroll landscape)
│   ├── CookingMiniGame.tsx           # Mini-game memasak di kompor kos (anti-scroll landscape)
│   ├── MosquitoMiniGame.tsx          # Mini-game tepuk nyamuk saat tidur (anti-scroll landscape)
│   ├── OjolMiniGame.tsx              # Mini-game narik Sanajek 3 jalur (anti-scroll landscape)
│   ├── JoggingMiniGame.tsx           # Mini-game jogging pagi bareng Ferry (anti-scroll landscape)
│   ├── SuitMiniGame.tsx              # Mini-game Adu Suit Jawa 3 ronde bareng NPC (anti-scroll landscape)
│   ├── KuliahITMiniGame.tsx          # Mini-game kuliah 4 hari IT & Manajemen (anti-scroll landscape)
│   ├── ActivityMiniGames.tsx         # Mini-game kerja/tugas mingguan (anti-scroll landscape)
│   ├── CgCutsceneViewer.tsx          # Cutscene 9:16 (cg1a–c, cg2a–c, cg3, cg4a, cg4b, cg5)
│   ├── KosEventModal.tsx             # Modal event pilihan (split landscape)
│   ├── DailyChecklistWidget.tsx      # Agenda harian (drawer 2 kolom di landscape)
│   ├── CreditsModal.tsx              # Modal Credits scrollable (split landscape)
│   └── FloatingJoystick.tsx          # Joystick mengambang (mobile)
└── game/
    ├── types.ts                      # GameState, LocationId, PlacedFurniture, ShopItem, RecipeConfig, DialogueNode, dll.
    ├── audio/SoundFX.ts              # BGM 4-mood (title/day/night/minigame + auto-duck + visibilitychange), voice blip, SFX semua mini-game & hujan
    ├── art/
    │   ├── CustomAssetLoader.ts      # Preload background, bangunan Pasar, furnitur modular Kos Tier 1–3, window layer
    │   ├── WalksheetLoader.ts        # Loader spritesheet 19 NPC + 6 NPC Pasar Nawasena (`pasar_*_walk.png`)
    │   └── PaperDollSprites.ts       # Sprite player 3-layer + `/sprites/outfit_*.png`
    ├── cutscene/CutsceneController.ts
    ├── phaser/
    │   ├── LayeredCharacter.ts       # Normalisasi tinggi (`TARGET_NPC_VISIBLE_H = 121` + `NPC_PROPORTION_ADJUST`), sleeping/sitting
    │   ├── TitleScene.ts             # Backdrop Gang Kos + logo animasi
    │   ├── PauseScene.ts             # Penahan status pause Phaser
    │   └── IsoWorldScene.ts          # Engine 2.5D: walkPolygons, iso diamond collision, occlusion fade, ambient bubbles,
    │                                 #   5 hewan fisik, Pasar crowd + jadwal jam ramai, tidur dinamis ikut kasur, Cupang ikut meja
    ├── systems/
    │   ├── HealthPracticumHook.ts    # Typed bridge `openHealthPracticum(mode, difficulty)` & hook karier Nakes mendatang (`getNakesCareerHookConfig`)
    │   ├── InteriorAtmosphere.ts     # Tint waktu/cuaca interior + hujan jendela
    │   ├── HygieneHelper.ts          # Loader hygieneDialogue.json (19 NPC lengkap)
    │   ├── LivingDialogueHelper.ts   # Lapis 2: contextual banter, micro-choice harian, ambient bubbles
    │   └── PlayerHygieneVisual.ts    # Pool puff bau & 2 lalat di atas pemain
    ├── state/GameStore.ts            # Pusat state, `STAT_BALANCE`, rollover 06:00/07:55/02:00, Klinik kasbon, Pasar, decor, save migration (`hasHealthPracticumBriefing`)
    └── data/
        ├── majors.ts                 # Single Source of Truth `MAJOR_REGISTRY` (6 jurusan: it, manajemen, komunikasi, tata_boga, seni_desain, kesehatan) + config praktikum & futureCareerHooks
        ├── kesehatanBank.ts          # Bank soal kelas teori Senin–Kamis jurusan Ilmu Kesehatan (Pak Bambang)
        ├── healthPracticumData.ts    # Skenario fiksi edukatif & konfigurasi 4 mini-game Praktikum Kesehatan (OSCE, Triase, CPR, Dosis) + komentar dr. Karin
        ├── academic_and_ending.json  # UKT, skripsi, SP/DO, Tugas Mingguan, Ending
        ├── campusInterior.ts / campusInteriorConfig.ts
        ├── cg_cutscenes.json / daily_goals.json / family_arc.json / kosEvents.ts
        ├── dialogues.json            # Node VN bercabang (`pak_bambang_health_monday_briefing`, `ojol_unlock_kang_epat_1`, `bang_den_passout_1`, `ferry_jogging_intro_1`, dll.)
        ├── livingDialogue.json       # Bank obrolan kontekstual (termasuk `major_kesehatan`), micro-choice, ambient bubble
        ├── hygieneDialogue.json      # Lengkap 19 NPC aktif (typo `kang_igap` & `tania` sudah diperbaiki)
        ├── interiors.json            # Map, walkPolygon(s), portals, defaultFurniture (termasuk `area_pasar`, `kos_tier2_common`, `kos_tier3_common`)
        ├── npcs.json                 # 19 NPC aktif (jadwal rework per hari: kampus Sen–Kam, spread Jum–Min)
        ├── progression.json          # Fase, Kos Tier 1–3, Upgrade Kasur/Laptop, Job, 6 `bahan_*`, 7 outfit
        └── recipes.json              # 6 resep masakan (terbuka dari ngobrol NPC tier Teman)
```

---

## 2. Ringkasan Fitur & Status Terkini

| Fitur | Status | Catatan Penting |
|---|---|---|
| **Web Early Access (Vercel) & APK** | `[JALAN]` | `base: './'`, `100dvh`, `safe-area`, iOS AudioContext unlock. APK debug sebelumnya di `android/app/build/outputs/apk/debug/app-debug.apk` (perubahan terbaru belum di-push/rebuild APK). |
| **BGM 4-Mood & Dialog Juice (Lapis 1 & 2)** | `[JALAN]` | Mood `title` (84 BPM), `day` (92), `night` (74), `minigame` (112) + auto-ducking + `visibilitychange`. Voice blip per karakter, jeda tanda baca, animasi portrait, `**bold**`, micro-choice & ambient map bubbles. |
| **Rebalance `hygiene` & `mood` (`STAT_BALANCE`)** | `[JALAN]` | Konstanta terpusat di `GameStore.ts`. Mandi 1×/hari realistis; 19 NPC punya reaksi hygiene lengkap. |
| **Jadwal Tidur & Batas Begadang 02:00** | `[JALAN]` | Normal (`<23:00`) → bangun `06:00`; begadang (`23:00–01:59`) → kesiangan `07:55`; melek `>=02:00` → transisi 3 fase ke **Warkop Bang Den `09:00`** (`bang_den_passout_1`). |
| **Pingsan Kelelahan (`energy <= 0`) → Klinik** | `[JALAN]` | Transisi 3 fase ke Klinik 24 Jam (dr. Karin). Tarif `Rp100.000` dengan diskon afinitas (gratis jika pacar). Kekurangan jadi **Kasbon Klinik (`clinicDebtRemaining`)**, bisa dicicil/lunas via HP → Dompet. |
| **Modular Kos Tier 1, 2, 3 + Dekorasi** | `[JALAN]` | Background kosong, furnitur bisa digeser/flip/simpan ke **Kardus Penyimpanan** (`StorageBoxModal.tsx`), isometric grid snap, reset layout. **Tidur dinamis mengikuti posisi & `flipX` kasur.** **Ruang Tamu Kos Tier 2** & **Lobby Kos Tier 3 (Lift)**. |
| **5 Hewan Fisik Beranimasi** | `[JALAN]` | `oyen` (Gang Kos / Ruang Bersama saat hujan), `misty` (ikut Jessyln), `jago` (Gang Kos siang), `lovebird` (teras Warteg Pak Joko), `cupang` (**otomatis mengikuti meja belajar yang digeser**). |
| **Mini-Games (14 jenis + Tutorial Gate)** | `[JALAN]` | **Barista**, **Warkop**, **Cooking**, **Mosquito**, **Ojol/Narik Sanajek** (terbungkus `MiniGameTutorialGate` standar), **Jogging Bareng Ferry**, **Adu Suit Jawa**, **Kuliah IT/Manajemen**, **Kerja/Tugas Mingguan**, plus **4 Praktikum Kesehatan Klinik dr. Karin** (**OSCE**, **Triase IGD**, **Ritme CPR**, **Cek Dosis**) dengan 3 tingkat kesulitan (`dasar`/`menengah`/`lanjut`). Jam Sibuk Barista & Warkop tersinkron ke `STAT_BALANCE.rushMiniGame` (`45d`, acak tiap klik tetap aktif, anti-misclick lock `250ms`, penalti salah Barista `-1d`). |
| **Fix Canvas Resize Landscape / Preview** | `[JALAN]` | `PhaserGameCanvas.tsx` memakai `game.scale.setParentSize(nextW, nextH)` + `ResizeObserver` + `orientationchange` agar peta tidak lagi terpotong setengah layar saat preview desktop/iframe atau rotasi Portrait ↔ Landscape. |
| **Sistem UI Landscape Penuh (Mini-Game & Semua Modal)** | `[JALAN]` | Berlaku otomatis di HP landscape (`@media (orientation: landscape) and (max-height: 540px)`) maupun mode kunci landscape (`.sak-game-shell[data-orientation-mode="landscape"]`). Semua modal (`InteractionModals`, `PasarKaget`, `KosEvent`, `Animal`, `StorageBox`, `PauseMenu`, `CityMinimap`, `Credits`, `DailyChecklist`, `Smartphone`, Control Picker, Drop Out SP 3/3, Ending 8 Tahun) melebar ke layout 2 kolom/split dengan header & footer ringkas. |
| **Peta Kota Interaktif (`CityMinimapModal`)** | `[JALAN]` | Denah lokal real-time (polling posisi pemain + pin portal/bangunan) + jaringan 5 distrik Kota Nawasena + direktori landmark; tampil di modal peta & tab Peta HP. |
| **Pasar Nawasena (`area_pasar`)** | `[JALAN]` | Base map kosong `area_pasar_base.jpg` + 8 bangunan terpisah (`pasar_bldg_*`), diamond collision, occlusion fade (`0.46`). `area_kantor` sementara **khusus lewat Pangkalan Ojol** (`Rp8.000`, +15 mnt). |
| **Penjual & Pengunjung Pasar PNG** | `[JALAN]` | 6 spritesheet 4×3 transparan baru di `public/assets/characters/npcs/` (`pasar_bu_sari`, `pasar_kang_asep`, `pasar_koh_hendro`, `pasar_mang_ujang`, `pasar_ibu_belanja`, `pasar_bapak_santai`). Tinggi disamakan via `NPC_PROPORTION_ADJUST`. Pengunjung diacak & diatur jam ramai (malam sisa Mang Ujang Nasgor + 2 pembeli). |
| **Barang Pasar Terpakai + Thumbnail PNG** | `[JALAN]` | Semua item Pasar punya `<img>` PNG (`public/assets/items/food/`, `public/assets/items/pasar/`, `cupang_portrait.png`). Bahan masak → tas/kulkas; `pakan_cupang` → bonus `+8 Mood` saat beri makan cupang; Loak/Perabot → langsung terpasang di Kamar Kos (`kos1_bookshelf` lampu hangat, `kos1_fan`, `kos1_desk`, `kos1_rug`, `kos1_plant`). **Lapak Teh Nining** hanya menjual outfit yang belum dimiliki dengan preview **crop langsung dari spritesheet `/sprites/outfit_*.png`**. |
| **Heart Events & Konfesi Unik (11 NPC)** | `[JALAN]` | `NpcStorySystem.ts` + `dialogues.json` (`255` node): **Bu Retno** (4 Bab + Momen Tanggal Tua + perk Sarapan Minggu) & **semua 10 romanceable NPC** (`rendi`, `lia`, `dinda`, `ferry`, `gustavo`, `jessyln`, `arfi`, `karin`, `dimas`, `tania`) masing-masing 3 Bab Heart Event + adegan Konfesi unik. Badge `📖 Bab X/Y` & tombol emas `✨ Cerita Bab X` di modal VN. |
| **Misteri Arfi Malam Hari** | `[JALAN]` | Sebelum pertama kali kenalan (`!metNpcs.includes('arfi')`), Arfi hanya muncul di malam hari (`19:00–01:59`). |
| **Migrasi Spritesheet Rendi, Dinda & Karin** | `[JALAN]` | `rendi_walk.png` (`512×384`, `128×128`), `dinda_walk.png` & `karin_walk.png` (`2304×1728`, `576×576`) di `public/assets/characters/npcs/`. |
| **Toko → Warung Madura** | `[JALAN]` | Nama & visual bangunan sudah diganti menjadi Warung Madura (khusus tunai `Cash`, termasuk beli kuota/token tunai). |
| **Pasar Kaget Minggu Pagi** | `[JALAN]` | Buka setiap Minggu `06:00–11:30`, khusus `Cash`, jual paket bahan, parfum, kipas mini, kado, bubur, cupang & treat kucing. |
| **ATM Center Kampus (`area_kampus_v5.jpg`)** | `[JALAN]` | Kanvas `area_kampus` diperluas menjadi `1333×1000` dengan bangunan ATM Center terintegrasi di sisi kiri jalan menuju gerbang kampus (`portal_atm_kampus` di `288, 558`) tanpa memblokir akses Masjid Jami; seluruh titik spawn keluar kampus & Ojol sudah tersinkron. |
| **Dual-Wallet `Cash` & `ATM` + `Scan QR / NawaPay`** | `[JALAN]` | Saldo dipisah menjadi `cash` (tunai) & `bankBalance` (ATM/rekening), `money` tetap tersinkron (`cash + bankBalance`) dengan migrasi aman save lama (maks. Rp150.000 ke `cash`). Aturan bayar: Pasar, Pasar Kaget, Warung Madura, Warkop, Warteg, Fotokopi & Ojol/Sanajek (`Cash`); Kiriman keluarga, UKT, Sewa Kos, KosMart, Kuota/Token via HP (`ATM`); Kafe, Kantin, Klinik & Kencan (`Cash` atau `Scan QR / NawaPay`). Gaji Warkop/Warteg masuk `Cash`, sedangkan Sanajek, Kafe & kerja kantor/magang masuk `ATM`. Dilengkapi aksi **Tarik/Setor Tunai** (preset 50rb–500rb & manual), **Riwayat Mutasi** (maks. 25 transaksi terakhir), serta chip `Cash \| ATM` di HUD atas. |
| **Sistem Pacaran & Kencan** | `[JALAN]` | 10 NPC `romanceable` (`rendi`, `lia`, `dinda`, `ferry`, `gustavo`, `jessyln`, `arfi`, `karin`, `dimas`, `tania`), syarat konfesi Afinitas `>= 80` (maks 1 pasangan), 3 lokasi kencan (`Kafe Kopi Senja`, `Warkop Bang Den`, `Gazebo Taman`, 1×/hari, bayar `Cash` atau `Scan QR / NawaPay`), chat perhatian tiap 2 hari pacaran, perk khusus (dr. Karin gratis Klinik), & opsi putus. |

---

## 3. Aset Karakter (`public/assets/characters/npcs/`)

- **NPC Utama (18 terdaftar di `NPC_SPRITESHEET_DEFS`):** `arfi`, `bang_den`, `ferry`, `gustavo`, `jessyln` (`jesslyn_walk.png`), `kang_epat`, `lia`, `pak_bambang`, `pak_haji_dede`, `pak_joko`, `ci_popon` (`256×256`/frame), `kang_igap` (`256×256`/frame), `karin`, `dimas`, `hendra`, `tania`, **`rendi`** (`128×128`/frame), **`dinda`** (`576×576`/frame).
- **NPC Pasar Nawasena (6 baru, `512×384` / `128×128`):** `pasar_bu_sari_walk.png`, `pasar_kang_asep_walk.png`, `pasar_koh_hendro_walk.png`, `pasar_mang_ujang_walk.png`, `pasar_ibu_belanja_walk.png`, `pasar_bapak_santai_walk.png`.
- **Legacy (`public/assets/aistudio/`):** `bu_retno_3341d694.png` (masih dipakai), `player_cowok_413e8056.png` (preview), `rendy_0e41419c.png` & `dinda_a5cfe56f.png` (sudah tidak direferensikan di kode).

---

## 4. Field State Penting Baru (`src/game/types.ts`)

Semua backward-compatible (fallback aman di `GameStore.loadFromStorage()`):
- `hygiene`, `fridgeInventory`, `unlockedRecipes`, `storedFurniture`, `roomFanOn`, `roomLampOn`, `plantWateredDay`
- `clinicDebtRemaining` (kasbon Klinik), `hospitalDebtRemaining` (cicilan RS Ibu)
- `ojolTripsToday`, `hasWorkedOnce`, `totalPartTimeShifts`, `totalOjolTrips` (permanen + backfill idempotent untuk Checklist Awal 6/6)
- `vitaminsBoughtToday`, `vitaminsUsedToday` (batas beli & minum Vitamin Klinik `2/hari` di `STAT_BALANCE.klinikVitamin`, masuk Tas `vitamin_klinik`)
- `joggedToday`, `joggingUnlocked`, `joggingPlaysCount`, `tidiedRoomToday`, `perfumeActiveToday`, `hasMiniFan`, `suitPlayedToday`, `studyHangoutToday`, `pasarKagetBoughtIds`
- `catBond`, `catFedToday`, `mistyBond`, `mistyInteractedToday`, `jagoInteractedToday`, `hasCupang`, `cupangFedToday`, `lovebirdInteractedToday`, `catTreatCount`
- `hasHealthPracticumBriefing`, `healthPracticumRuns`, `healthPracticumBest`, `healthPracticumExp`, `healthPracticumTotalDone` (progres & rekor 4 modul Praktikum Kesehatan Klinik dr. Karin, aman untuk save lama)
- `cash`, `bankBalance`, `walletHistory` (maks. 25 mutasi terakhir dengan label `Cash`/`ATM`, arah `in`/`out`, nominal, keterangan & timestamp; migrasi otomatis save lama)

---

## 5. Changelog Terbaru

### Sesi 30 Desember 2026

1. **Bangunan ATM Center Kawasan Kampus & Perluasan Kanvas (`area_kampus_v5.jpg`, `interiors.json`, `campusInteriorConfig.ts`, `InteractionModals.tsx`, `IsoWorldScene.ts`, `App.tsx`)**
   - Memperluas peta `area_kampus` menjadi `1333×1000` dengan bangunan **ATM Center** terintegrasi di sisi barat jalan kampus (tetap menyisakan akses jalan lega menuju Masjid Jami).
   - Menyesuaikan seluruh koordinat spawn & jalur jalan masuk/keluar `area_kampus` (`exit_campus_hallway` → `697, 408`, Ojol `dest_kampus` → `551, 882`, `campus_curfew_exit` → `689, 398`, `buddy_enter_campus` → `661, 322`) agar pemain tidak pernah spawn di luar jalan/di atas pohon.
2. **Pemisahan Dual-Wallet `Cash` & `ATM` + `Scan QR / NawaPay` (`types.ts`, `GameStore.ts`, `SmartphoneModal.tsx`, `InteractionModals.tsx`, `VisualNovelDialogModal.tsx`, `PasarKagetModal.tsx`, `App.tsx`)**
   - Memisahkan saldo menjadi `cash` (tunai) dan `bankBalance` (rekening ATM) dengan menjaga `money = cash + bankBalance` agar 100% kompatibel dengan save lama & cloud save (migrasi otomatis save lama: maks Rp150.000 ke `cash`, sisanya ke `bankBalance`).
   - Menerapkan aturan metode bayar `paymentMethod: 'cash' | 'bank' | 'both'` tanpa merek QRIS (memakai label netral **Scan QR / NawaPay** + ikon QR generik):
     - **Khusus Tunai (`cash`):** Pasar Tradisional, Pasar Kaget, Warung Madura (termasuk kuota/token tunai), Warkop, Warteg, Ruko Fotokopi, Pangkalan Ojol/Sanajek, jajan/treat kucing. Pesan jelas + panduan Tarik Tunai (dan opsi isi kuota/token lewat HP bila saldo ATM cukup) saat tunai kurang.
     - **Khusus Digital (`bank`):** Kiriman keluarga, UKT/remedial, sewa & upgrade kos, KosMart online, upgrade kasur/laptop/tas, serta pembelian Kuota Internet & Token Listrik lewat HP/M-Banking.
     - **Pilihan Keduanya (`both`):** Kafe Kopi Senja, Kantin Kantor, Klinik 24 Jam, dan Lokasi Kencan (pemain bisa memilih **Cash** atau **Scan QR / NawaPay**).
   - Menambahkan **Tarik Tunai / Setor Tunai** (preset `50rb`, `100rb`, `250rb`, `500rb`, dan input manual) di menu HP `Dompet • Keuangan` serta modal `Bank & ATM Center`.
   - Menambahkan **Riwayat Mutasi** (maks. 25 transaksi terakhir) dengan filter `Semua / Cash / ATM`, badge sumber dompet, serta warna masuk (`+` sage green) dan keluar (`-` terracotta).
   - Menambahkan chip saldo ringkas `Cash | ATM` yang bisa diketuk di HUD atas untuk langsung membuka `Dompet • Keuangan`.
3. **Penyesuaian Dompet Upah Kerja (`GameStore.ts`)**
   - Kerja part-time di **Warkop** (`asisten_warkop`) dan **Warteg** (`boga_prep_cook`) kini dibayarkan langsung ke uang tunai (**Cash**).
   - Penghasilan **Narik Sanajek**, **Kafe** (`barista_parttime`, dll.), kerja kantor, magang, dan proyek/freelance masuk ke saldo **ATM**.

### Sesi 29 Desember 2026

1. **Fix Checklist Awal Anak Kos Mentok di 5/6 + Backfill Save Lama (`GameStore.ts`, `ObjectiveGuideBar.tsx`, `types.ts`)**
   - Menambahkan pelacakan permanen `hasWorkedOnce`, `totalPartTimeShifts`, dan `totalOjolTrips` yang ditandai di seluruh jalur kerja valid (`performJob` part-time/karier, `completeOjolShift`, dan `studyAtDesk` proyek magang) agar item #5 tidak lagi ter-reset saat pergantian hari.
   - Menambahkan backfill idempotent saat `loadFromStorage()` yang membaca riwayat `currentJobId`, `careerTotalShifts`, `workedToday`, `workedJobIdsToday`, `ojolTripsToday`, `partnerArfiActive`, `partnerGustavoActive`, serta `dailyGoals` work selesai agar save lama yang mentok di 5/6 otomatis beres.
2. **Balancing Jam Sibuk Barista & Warkop (`GameStore.ts`, `BaristaMiniGame.tsx`, `WarkopMiniGame.tsx`, `MiniGameTutorialGate.tsx`)**
   - Memusatkan konfigurasi ke `STAT_BALANCE.rushMiniGame` dengan tetap mempertahankan pengacakan posisi bahan setiap klik mulai pesanan #2.
   - Durasi shift diperpanjang `35d → 45d` (+28,6%), penalti salah Barista diringankan `-2d → -1d` (Warkop tetap `0d`), serta anti-misclick input lock `250ms` tepat setelah nampan diacak (`90ms` jeda tuang + `250ms` lock). Ambang Grade A (6–8) & S (9+) serta batas ekonomi tip tetap terjaga.
3. **Wayfinding Organik Narik Sanajek & `MiniGameTutorialGate` Standar (`livingDialogue.json`, `LivingDialogueHelper.ts`, `InteractionModals.tsx`, `SmartphoneModal.tsx`, `MiniGameTutorialGate.tsx`, `OjolMiniGame.tsx`, `App.tsx`, `index.css`)**
   - Menambahkan gumaman santai saat membuka Pangkalan Ojol / tab HP Sanajek sebelum unlock, serta rumor dialog kontekstual `ojolRumor` (hanya aktif saat `!storyFlags.ojol_unlocked`) pada NPC awal sekitar kos/kampus (`bang_den`, `kang_igap`, `bu_retno`, `rendi`) sesuai jadwal asli Kang Epat (`06:00–23:00` di `gang_kos`).
   - Membungkus `OjolMiniGame` dengan komponen `MiniGameTutorialGate` standar (`tutorialId="ojol"`) dengan tata letak portrait & landscape rapi + posisi tombol `Tips` di header agar tidak menghalangi kontrol `KIRI / KANAN`.
4. **Vitamin Klinik Masuk ke Tas / Inventori (`progression.json`, `GameStore.ts`, `InteractionModals.tsx`, `BackpackModal.tsx`, `ItemThumb.tsx`)**
   - Menambahkan item `vitamin_klinik` (`Paket Vitamin & Elektrolit`, `Energi +45`, `Mood +14`) dengan batas beli & minum `2×/hari` (`STAT_BALANCE.klinikVitamin`).
   - Pembelian vitamin di Klinik 24 Jam kini mengecek batas harian & kapasitas Tas sebelum memotong uang, menumpuk di `inventory` konsisten dengan sistem Tas, tidak langsung diminum, dan dapat diminum kapan saja dari `BackpackModal` (`Minum`) dengan ikon SVG khusus.
5. **Dialog NPC Sadar Lokasi / Location-Aware (`types.ts`, `GameStore.ts`, `VisualNovelDialogModal.tsx`, `campusInterior.ts`, `npcs.json`, `dialogues.json`, `livingDialogue.json`)**
   - Menambahkan dukungan `introPrimaryLocations`, `introNodeByLocation`, dan `offLocationIntroNodeId` pada `NpcConfig` serta helper `resolveNpcIntroNodeId()` agar perkenalan pertama (`KENALAN BARU`) tetap memakai dialog asli di lokasi utama dan beralih ke versi natural di luar lokasi (seperti Warteg/Warkop/Kafe/Masjid) sambil menjaga seluruh side-effect (`revealName`, `markNpcMet`, pilihan & afinitas) tetap identik.
   - Menambahkan filter opsional `locations` / `excludeLocations` pada `NpcDialogueEntry` beserta `filterDialoguesForLocation()` untuk sapaan pembuka (`greeting`, termasuk `night`/`pacaran` serta sapaan terlambat Pak Bambang khusus Senin–Kamis di area kampus & prodi yang diampu) dan dialog `Ngobrol` reguler pada 10 NPC berpindah lokasi (`pak_bambang`, `dimas`, `hendra`, `tania`, `bang_den`, `arfi`, `lia`, `dinda`, `rendi`, `ci_popon`) dengan fallback netral.
6. **Fix Mini-Game Jogging Bareng Ferry — Sinkronisasi Garis FINISH & Return Location (`JoggingMiniGame.tsx`, `App.tsx`, `GameStore.ts`, `IsoWorldScene.ts`, `PhaserGameCanvas.tsx`)**
   - Menyatukan penentuan hasil sprint (`win` / `lose` / `tie`) sebagai single source of truth; bonus minim kesandung Fase 1 diberikan sebagai head-start di awal Fase 2 alih-alih menimpa hasil kalah sprint. Kedua sprite maju proporsional terhadap bar sprint menuju garis `FINISH` (`65%`), dan pada layar hasil pemenang otomatis melintasi garis `FINISH` (`81%`) sementara yang kalah tertahan jelas di belakang (`44%`), lengkap dengan label kepala (`👑 KAMU` / `FERRY`) dan dukungan posisi seri foto finish.
   - Mengunci `isWorldInputLocked`, shortcut keyboard global (`Space`/`E`), dan tombol aksi HUD saat `joggingOpen` (serta mini-game penuh lain) agar tombol `Space`/tap tidak lagi bocor memicu portal `"Masuk Kos"` di balik layar; menyimpan snapshot lokasi & posisi pemain (`joggingReturnRef`) sebelum masuk jogging dan memulihkannya saat keluar dengan guard idempoten di `completeJogging()` serta sinkronisasi posisi & keberadaan Ferry via `syncAfterJogging()`.

7. **Sistem Percakapan NPC Data-Driven, Anti-Ulang Persisten, Sadar Gender MC & Interaktif (`types.ts`, `npcConversations.json`, `NpcConversationSystem.ts`, `GameStore.ts`, `VisualNovelDialogModal.tsx`)**
   - Memisahkan bank percakapan (`src/game/data/npcConversations.json`) dan mesin seleksi (`src/game/systems/NpcConversationSystem.ts`) dari `GameStore.ts` dengan backward-compatibility penuh terhadap seluruh dialog lama `npcs.json` (default `audience: 'any'`, `type: 'chat'`).
   - Mendukung `id`, `audience` (`same_gender` / `opposite_gender` / `any`, otomatis membandingkan gender MC vs NPC dengan fallback aman ke `'any'` jika gender kosong), `type` (`chat` / `question` / `debate`), `locations`/`excludeLocations`, `minAffinity`, `lines` (maks ~180 karakter/gelembung), dan `choices` (3 opsi balasan MC dengan reaksi balik NPC + efek ringan afinitas/mood/energi via `applyConversationChoiceOutcome()`).
   - Menambahkan `seenDialogueIds` (`Record<string, string[]>`) di `GameState` + migrasi aman untuk save lama: memprioritaskan entri eligible yang belum terlihat dan hanya mereset antrean eligible setelah semua habis.
   - Pilot, Batch A & Batch B konten percakapan (`npcConversations.json`, masing-masing 10 entri, total 90 entri baru untuk 9 NPC): **Gustavo**, **Lia**, **Rendi** (`rendi`), **Dinda** (`dinda`), **dr. Karin** (`karin`), **Jessyln** (`jessyln`), **Arfi** (`arfi`), **Mas Dimas** (`dimas`), dan **Tania** (`tania`, diperbarui sebagai rekan karier seumuran yang perfeksionis & ambisius) — mencakup chat `same_gender`, `opposite_gender`, chat sadar lokasi, 2 `question`, dan 2 `debate` (masing-masing 3 opsi balasan anti-overflow) tanpa mengubah layout landscape 2 kolom `VisualNovelDialogModal`.

8. **4 Mini-Game Praktikum Kesehatan Klinik dr. Karin & Jadwal Terjadwal Berbasis Semester (`majors.ts`, `healthPracticumData.ts`, `OsceMiniGame.tsx`, `TriaseMiniGame.tsx`, `CprMiniGame.tsx`, `DosisMiniGame.tsx`, `HealthPracticumRunnerModal.tsx`, `HealthPracticumModal.tsx`, `InteractionModals.tsx`, `VisualNovelDialogModal.tsx`, `SmartphoneModal.tsx`, `ObjectiveGuideBar.tsx`, `GameStore.ts`, `SoundFX.ts`, `App.tsx`)**
   - Mengimplementasikan 4 mode praktikum yang tersambung langsung ke `openHealthPracticum(mode, difficulty)`: **OSCE**, **Triase IGD**, **Ritme CPR**, dan **Cek Dosis** dengan layar hasil terpadu, komentar dr. Karin, rekor terbaik (`healthPracticumBest`), `healthPracticumExp`, dan guard anti double-reward.
   - Menerapkan jadwal kuliah Opsi A untuk Ilmu Kesehatan: **Senin (`07:00–12:59`)** Teori di Ruang Kelas (Pak Bambang), **Selasa–Kamis (`07:00–12:59`)** Praktikum Wajib di Klinik 24 Jam (dr. Karin, tercatat resmi ke absensi, nilai pertemuan & IPK), serta latihan bebas di luar jam wajib; tingkatan praktikum dikontrol semester (**Dasar** Smt 1–2, **Menengah** Smt 3–5, **Lanjut** Smt 6–8).

### Sesi Sebelumnya (27 Desember 2026)

1. **Fix Canvas Terpotong Setengah di Preview & Rotasi Landscape (`PhaserGameCanvas.tsx`)**
   - Mengganti `game.scale.resize()` menjadi `game.scale.setParentSize(nextW, nextH)` + `ResizeObserver` + reset inline `canvas.style.width/height` agar canvas Phaser selalu sinkron penuh dengan container saat masuk preview desktop/iframe atau berpindah orientasi Portrait ↔ Landscape.
2. **Adaptasi Anti-Scroll Landscape untuk Seluruh 10 Mini-Game + Tutorial Gate**
   - `WarkopMiniGame`, `BaristaMiniGame`, `CookingMiniGame`, `MosquitoMiniGame`, `OjolMiniGame`, `JoggingMiniGame`, `SuitMiniGame`, `KuliahITMiniGame`, `ActivityMiniGames`, dan `MiniGameTutorialGate` dirapikan menjadi layout horizontal ringkas yang muat 1 layar penuh di HP landscape maupun mode kunci landscape tanpa scroll.
3. **Perombakan Landscape 2 Kolom untuk Seluruh Modal, Menu & Overlay (`src/index.css` + 11 komponen)**
   - Menambahkan sistem kelas CSS terpadu (`.sak-modal-backdrop`, `.sak-modal-card`, `.sak-modal-card-md`, `.sak-modal-header`, `.sak-modal-subheader`, `.sak-modal-body`, `.sak-modal-footer`, `.sak-modal-grid-2`, `.sak-modal-split*`, `.sak-pause-*`, `.sak-minimap-*`, `.sak-checklist-*`, `.sak-phone-*`) pada `@media (orientation: landscape) and (max-height: 540px)` dan `.sak-game-shell[data-orientation-mode="landscape"]`.
   - Diterapkan ke `InteractionModals` (14 tipe modal), `PasarKagetModal`, `KosEventModal`, `AnimalInteractionModal`, `StorageBoxModal`, `PauseMenuOverlay`, `CityMinimapModal`, `CreditsModal`, `DailyChecklistWidget`, `SmartphoneModal`, serta 3 modal inline di `App.tsx` (Pilih Kontrol, Evaluasi Drop Out SP 3/3, Ending 8 Tahun).
4. **Verifikasi Build & TypeScript**
   - `npm run build` (`compile_applet`) dan `tsc --noEmit` (`lint_applet`) lolos bersih tanpa error.

---

## 6. Catatan / Backlog Kecil

- **5 PNG unik Pasar belum dibuat** karena kuota AI gambar sempat habis (`HTTP 429`): `Bang Tarjo`, `Teh Nining`, `Mas Bowo`, `Mahasiswi`, dan `Pemuda Kos` (sementara memakai pool spritesheet Pasar yang sudah ada).
- **GitHub & APK:** perubahan terbaru (Pasar Nawasena, spritesheet baru, fix canvas resize, seluruh layout landscape mini-game & modal) siap di-push ke repo GitHub & di-rebuild untuk APK Android.

---

## 7. Helper Debug (`import.meta.env.DEV`)

- `window.__setHygiene(0..100)`
- `window.playCutscene('cg1' | 'cg2' | 'cg3' | 'cg4a' | 'cg4b' | 'cg5')`
- `window.sakDebug`: `triggerMosquitoGame(n)`, `triggerSuitGame(npcId)`, `openPasarKaget()`, `setCatBond(n)`, `triggerLateNightPassOut()`, `setBgmMood(mood)`, `setBgmDuck(mode)`, `testMicroChoice(npcId)`, `testContextualBanter(npcId)`, `triggerAmbientBubble()`, `setTime(h, m)`, `billNextUkt()`, `setAcademicWarnings(n)`, `triggerThesisCg4b()`, `triggerEndingPreview()`.
