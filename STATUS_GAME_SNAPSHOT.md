# STATUS GAME SNAPSHOT — Simulasi Anak Kos

> **Diperbarui:** 24 Desember 2026  
> **Stack:** Vite 8 + React 19 + TypeScript + Phaser 3/4 + Tailwind v4 + Capacitor Android  
> **Deploy Web:** Vercel (`https://simulasi-anak-kos.vercel.app`) — Early Access mobile-first 9:16 portrait  
> **Pembuat:** Nawasena Games — Arfi Mulya (`@arfimulya`)

Dokumen ini merangkum kondisi kode aktual saat ini agar AI / kontributor lain bisa langsung menambahkan event, dialog, atau fitur baru tanpa perlu memindai ulang seluruh repositori.

---

## 1. Struktur Folder Inti (`src/`)

```text
src/
├── App.tsx                         # Root shell, HUD atas/bawah, overlay modal, shower transition, dev helpers
├── main.tsx                        # Bootstrap + @vercel/analytics inject() (khusus PROD & non-native Capacitor)
├── index.css                       # 100dvh mobile fix, safe-area HUD, touch-action
├── config/
│   └── support.ts                  # VITE_TRAKTEER_URL, IS_NATIVE_CAPACITOR, ENABLE_EXTERNAL_SUPPORT_LINK
├── data/
│   └── credits.ts                  # CREDITS_INFO & array SUPPORTERS (non-paywall)
├── utils/
│   └── SaveManager.ts              # localStorage save/load + controlMode ('tap' | 'floating')
├── components/
│   ├── TitleMenuOverlay.tsx        # Menu Utama, Pengaturan & Konfirmasi Mulai Baru (React HiDPI DOM)
│   ├── PauseMenuOverlay.tsx        # Menu Jeda, Simpan Game, Kontrol, BGM, kartu Trakteer & Credits
│   ├── CreditsModal.tsx            # Modal Credits / Special Thanks scrollable
│   ├── CharacterCreator.tsx        # Kustomisasi karakter + pilihan jurusan (IT / Manajemen); gender dikunci di Lemari
│   ├── PhaserGameCanvas.tsx        # Mount Phaser (TitleScene, IsoWorldScene, PauseScene)
│   ├── InteractionModals.tsx       # Vendor (Warteg/Warkop/Kafe/Kantin + Bungkus), Toko (Kuota/Bahan/Hadiah/Outfit),
│   │                               #   Kamar Mandi Kos, Kulkas Bersama, Kompor Kos (Memasak), Kerja, ATM, Meja Belajar, Klinik, Fotokopi
│   ├── VisualNovelDialogModal.tsx  # Dialog VN bercabang, portrait 3 ekspresi, pilihan, typewriter, intro kenalan
│   ├── SmartphoneModal.tsx         # Wasap (termasuk kontak non-map Ayah & Ibu), Toko online, Profil/Akademik/UKT/Cicilan RS
│   ├── KosEventModal.tsx           # Modal pilihan event (siap pakai ulang untuk event terencana)
│   ├── KuliahITMiniGame.tsx        # Mini-game kuliah 4 hari (S1 IT & re-skin S1 Manajemen)
│   ├── ActivityMiniGames.tsx       # Mini-game kerja/tugas mingguan
│   ├── CgCutsceneViewer.tsx        # Cutscene 9:16 (cg1a–c, cg2a–c, cg3, cg4a, cg4b, cg5)
│   ├── DailyChecklistWidget.tsx    # Agenda harian
│   └── FloatingJoystick.tsx        # Kontrol joystick mengambang (mobile)
└── game/
    ├── types.ts                    # Semua tipe: GameState, LocationId, ShopItem, RecipeConfig, DialogueNode, dll.
    ├── audio/
    │   └── SoundFX.ts              # SFX prosedural, BGM lofi Web Audio, ambience hujan, playShowerWater(), iOS unlock
    ├── art/
    │   ├── CustomAssetLoader.ts    # Preload background interior, outdoor map, window layers & upgrade kamar
    │   ├── WalksheetLoader.ts      # Loader spritesheet 19 NPC
    │   └── PaperDollSprites.ts     # Sprite player 3-layer
    ├── cutscene/
    │   └── CutsceneController.ts   # playCutscene(groupId, onComplete?)
    ├── phaser/
    │   ├── TitleScene.ts           # Backdrop Gang Kos + logo mengambang animasi (UI tombol di React DOM)
    │   ├── PauseScene.ts           # Penahan status pause Phaser (UI tombol di React DOM)
    │   └── IsoWorldScene.ts        # Engine world 2.5D, walkPolygon, blockedZones, portal, NPC patroli & scripted walk,
    │                               #   hygiene puff/lalat, bubble reaksi NPC, penanda KM, hujan & genangan
    ├── systems/
    │   ├── InteriorAtmosphere.ts   # Tint waktu/cuaca interior + window rain ringan
    │   ├── HygieneHelper.ts        # Loader hygieneDialogue.json + normalisasi ID NPC
    │   └── PlayerHygieneVisual.ts  # Pool puff bau & 2 lalat pixel di atas pemain
    ├── state/
    │   └── GameStore.ts            # Pusat state, jam real-time, ekonomi, akademik, family arc, hygiene, kulkas & masak
    └── data/
        ├── academic_and_ending.json # Config UKT, skripsi, SP/DO, Tugas Mingguan, Ending 8 Tahun, rebalance afinitas
        ├── campusInterior.ts        # Konten popup papan tulis, mading, fotokopi, pintu dosen
        ├── campusInteriorConfig.ts  # Dimensi diorama & relX/relY 3 ruang kampus
        ├── cg_cutscenes.json        # Manifest cg1–cg5
        ├── daily_goals.json         # Agenda harian
        ├── dialogues.json           # Node Visual Novel bercabang + introNodeId + phoneTutorial
        ├── family_arc.json          # Threshold & pesan Wasap arc cg2, cg3, cg5
        ├── hygieneDialogue.json     # Bubble & sindiran bau/apek per NPC + teks Kamar Mandi
        ├── interiors.json           # Map, walkPolygon, blockedZones, portals, defaultFurniture
        ├── kosEvents.ts             # Data event kos (saat ini auto-popup acak dimatikan)
        ├── npcs.json                # 19 NPC aktif (jadwal, hadiah, romanceable, dialog gender/tier)
        ├── progression.json         # Fase, Kos Tier 1–3, Upgrade Kasur/Laptop, Job, ShopItem (termasuk 6 bahan masak)
        └── recipes.json             # 6 resep masakan yang dibuka dari ngobrol NPC
```

---

## 2. Daftar Fitur Terbaru & Status

| Fitur | Status | Catatan Penting |
|---|---|---|
| **Web Early Access (Vercel)** | `[JALAN]` | `vercel.json`, `base: './'`, `.npmrc` (`legacy-peer-deps=true`), `100dvh`, `safe-area`, `iOS AudioContext resume`, `@vercel/analytics` aktif hanya di PROD web. |
| **Trakteer & Credits** | `[JALAN]` | `VITE_TRAKTEER_URL` tampil hanya di web (`ENABLE_EXTERNAL_SUPPORT_LINK = !IS_NATIVE_CAPACITOR`). Daftar pendukung di `src/data/credits.ts`. |
| **Title / Settings / Pause Menu** | `[JALAN]` | Dirender di React DOM (`TitleMenuOverlay.tsx`, `PauseMenuOverlay.tsx`) agar teks tajam HiDPI di HP. |
| **2 Jurusan Kuliah** | `[JALAN]` | `it` (S1 Teknik Informatika) & `manajemen` (S1 Manajemen & Bisnis Digital). Fix target bug Senin Manajemen (`2/2`) & notifikasi `"+1 Laporan Beres!"`. |
| **19 NPC Aktif + Romance** | `[JALAN]` | Sistem `metNpcs`, afinitas maks 2×/hari dengan diminishing return, variasi dialog `cowok`/`cewek`, 10 NPC `romanceable`, 1 pacar tetap. |
| **Family Arc (CG2, CG3, CG5)** | `[JALAN]` | Kontak non-map `ayah` & `ibu` di Wasap, antrean event, dampak kiriman & cicilan RS Ibu. |
| **Akademik, UKT, Skripsi, DO, Ending** | `[JALAN]` | Start `laptopLevel: 0`, Lab tutup `22:00` dijaga `kang_igap`, UKT per semester, `cg4b` skripsi, `cg4a` wisuda, SP/DO, Ending 112 hari + Endless Mode. |
| **Atmosfer Waktu & Hujan** | `[JALAN]` | Tint pagi/siang/sore/malam/dini hari, window layer terpisah di interior, genangan & SFX hujan Web Audio. |
| **Sistem Hygiene + Kamar Mandi** | `[JALAN]` | `hygiene` (0–100, default save lama `100`). Turun pasif `-2.5/jam`, lebih cepat saat hujan di luar (`+2/jam`), begadang (`+1.5/jam`), & shift Warkop (`-14`). Puff bau (`15–39`), puff + 2 lalat (`<15`), bubble & NPC menjauh. Kamar Mandi (`action: "bathroom"`) ada di `kos_tier1`, `kos_tier1_common`, `kos_tier2`, `kos_tier3`. |
| **Ruang Bersama Kos Bu Retno** | `[JALAN]` | Lokasi baru `kos_tier1_common` (`public/assets/interiors/kos_tier1_common.jpg`, `576×1024`). Portal `gang_kos` → `kos_tier1_common` → `kos_tier1`. Collision (`walkPolygon` & 7 `blockedZones`) sudah terverifikasi pixel-akurat. Jam malam `22:00` berlaku di gerbang depan. |
| **Kulkas Bersama** | `[JALAN]` | `fridgeInventory` (default `{}`). Aksi `fridge` di Ruang Bersama: **Masukin** dari tas, **Ambil** ke tas, atau **Makan** langsung. Tombol **Bungkus** baru di Warteg/Warkop/Kafe/Kantin agar makanan masuk tas. |
| **Kompor (Memasak) + Resep NPC** | `[JALAN]` | Dipisah dari kulkas (`action: "stove"`). 6 resep di `recipes.json` terbuka otomatis saat klik **Ngobrol** dengan NPC: **Rendi** (Mie Instan), **Bu Retno** (Nasi Telor Ceplok), **Bang Den** (Indomie Telur Kornet), **Pak Joko** (Nasi Goreng Spesial), **Lia** (Omelet Sayur), **dr. Karin** (Sup Hangat Jahe). 6 bahan masak di `Toko Serba Ada → tab Bahan`. |
| **12 Ikon Makanan/Bahan PNG** | `[JALAN]` | `public/assets/items/food/*.png` (`192×192` transparan): 6 bahan + 6 masakan jadi, tampil di Toko Bahan, Kulkas, dan Kompor. |

---

## 3. Field State Baru di `GameState` (`src/game/types.ts`)

Semua bersifat **backward compatible** (save lama dimigrasi aman di `GameStore.loadFromStorage()`):
- `hygiene: number` (default `100`, rentang `0–100`)
- `fridgeInventory?: Record<string, number>` (default `{}`)
- `unlockedRecipes?: string[]` (default `[]`)
- `majorId?: 'it' | 'manajemen'` (default `'it'`)
- `laptopLevel: 0 | 1 | 2 | 3` (new game start `0`)
- `partnerNpcId?: string | null`, `datingDays?: number`, `lastDateDay?: number`
- `pendingStoryEventId?: 'cg2' | 'cg3' | 'cg5' | null`, `hospitalDebtRemaining?: number`, `familyAllowanceOverrideCycles?: number`, `familySupportActive?: boolean`
- `weeklyAssignmentTitle`, `weeklyAssignmentProgress`, `uktDueAmount`, `thesisStage`, `thesisProgress`, `academicWarnings`, `droppedOut`, `endlessMode`

---

## 4. Daftar 19 NPC Aktif (`src/game/data/npcs.json`)

`rendi`, `lia`, `dinda`, `ferry`, `gustavo`, `jessyln`, `arfi`, `bu_retno`, `pak_joko`, `pak_bambang`, `pak_haji_dede`, `bang_den`, `kang_epat`, `ci_popon`, `kang_igap`, `karin`, `dimas`, `hendra`, `tania`.

> **Catatan kecil (`hygieneDialogue.json`):** Key `"kang_igab"` dan `"talia"` masih typo — ID asli di `npcs.json` adalah `"kang_igap"` dan `"tania"` sehingga keduanya sementara jatuh ke reaksi `default`. Selain itu `dinda`, `ferry`, `arfi`, `pak_bambang`, `pak_haji_dede`, `ci_popon`, dan `hendra` belum punya key khusus di `hygieneDialogue.json`.

---

## 5. Panduan Cepat Menambah Event & Dialog Baru

1. **Dialog Visual Novel bercabang / intro / event cerita:** edit [dialogues.json](src/game/data/dialogues.json).
2. **Obrolan santai harian / jadwal / gender variant:** edit [npcs.json](src/game/data/npcs.json).
3. **Sindiran bau/apek & teks Kamar Mandi:** edit [hygieneDialogue.json](src/game/data/hygieneDialogue.json).
4. **Animasi NPC menghampiri pemain ("disamperin karakter lain"):** edit [IsoWorldScene.ts](src/game/phaser/IsoWorldScene.ts) di area `handleStoryAction`, `scriptedWalkingChars`, dan event `sak-story-action` (contoh Bu Retno menjemput & Rendi/Lia menemani sudah ada di sana).
5. **Pemicu otomatis (jam/hari/lokasi/flag), Wasap, atau efek stat:** edit [GameStore.ts](src/game/state/GameStore.ts) (`tickRealTime`, `applyDayRollover`, `talkToNpc`, `storyFlags`).
6. **Resep masak baru:** tambah entry di [recipes.json](src/game/data/recipes.json) + bahan di `progression.json` + ikon di `public/assets/items/food/`.
7. **Portal / hotspot / collision map:** edit [interiors.json](src/game/data/interiors.json).

---

## 6. Helper Debug (Khusus `import.meta.env.DEV`, hilang di build produksi)

- `window.__setHygiene(0..100)` — tes cepat bau (`10`) & apek (`30`).
- `window.playCutscene('cg1' | 'cg2' | 'cg3' | 'cg4a' | 'cg4b' | 'cg5')` — tes CG.
- `window.sakDebug` — `resetPhoneTutorial()`, `resetMetNpcs()`, `triggerFamilyArc(...)`, `forceMonthlyCycle()`, `setLaptopLevel(n)`, `setTime(h, m)`, `billNextUkt()`, `setAcademicWarnings(n)`, `triggerThesisCg4b()`, `triggerEndingPreview()`.
