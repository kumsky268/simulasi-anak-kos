# Dokumentasi Game — Simulasi Anak Kos

Dokumen ini merangkum seluruh fitur, arsitektur peta dunia, karakter, sistem progresi, serta daftar rencana pengembangan ke depan untuk **Simulasi Anak Kos**.

---

## 1. Ringkasan Proyek & Teknologi

- **Judul:** Simulasi Anak Kos
- **Genre:** 2.5D Isometric Cozy Indonesian Life Simulation
- **Tech Stack:** React + TypeScript + Phaser 3 + Tailwind CSS v4 + Vite
- **Penyimpanan:** Lokal (`localStorage`) — progres harian, uang, jadwal, dekorasi kamar, kedekatan NPC, dan riwayat chat tersimpan otomatis.
- **Gaya Visual:** Ilustrasi cozy bergaya *hand-drawn warm ink*, pencahayaan siang–sore–malam (*ambient tinting*), efek cuaca/partikel (hujan sore, debu sinar matahari, kunang-kunang), Y-sorting (`depth = y`), dan collision polygon + footprint furnitur/bangunan.
- **Kontrol & Aksesibilitas:** Keyboard (`WASD` / tombol panah) + Virtual Joystick (mobile/touch), tombol interaksi kontekstual otomatis, serta *tap-to-sit* langsung di kursi/bangku.

---

## 2. Peta Dunia & Koneksi Antar Area (13 Lokasi)

Dunia game terdiri dari **4 Area Outdoor** (`1000 × 1000 px`) yang saling terhubung melalui jalan bercabang **serta** terhubung lewat **Pangkalan Ojol (Fast Travel)** di setiap area, ditambah **9 Ruangan Interior** (`580 × 773 px`).

### Diagram Koneksi 4 Area Outdoor

```text
                       ┌───────────────────────────────┐
                       │    4. KAWASAN PERKANTORAN     │
                       │         (area_kantor)         │
                       │ • Gedung Kantor (Interior)    │
                       │ • Co-Working & Proyek Lepas   │
                       │ • Kantin Kantor               │
                       │ • Bank & ATM Center           │
                       │ • Pangkalan Ojol              │
                       └───────▲───────▲───────▲───────┘
                              /        │        \
                             /         │         \
                            ▼          ▼          ▼
┌────────────────────────────┐  ┌────────────────────────────┐  ┌────────────────────────────┐
│ 3. KAWASAN KAMPUS & MASJID │  │  1. GANG KOSAN BU RETNO    │  │  2. JALAN KAFE & TAMAN     │
│       (area_kampus)        │◄►│        (gang_kos)          │◄►│        (area_kafe)         │
│ • Kampus Univ. (Interior)  │  │ • Kos Bu Retno (Interior)  │  │ • Kafe Kopi Senja (Int.)   │
│ • Masjid Jami (Interior)   │  │ • Warteg Pak Joko (Int.)   │  │ • Kos Ci Popon (Interior)  │
│ • Klinik 24 Jam (Aksi)     │  │ • Warkop Bang Den (Int.)   │  │ • Kos Mewah / Apt (Int.)   │
│ • Pangkalan Ojol           │  │ • Toko Serba Ada (Aksi)    │  │ • Gazebo Taman (Aksi)      │
│                            │  │ • Pangkalan Ojol           │  │ • Pangkalan Ojol           │
└────────────────────────────┘  └────────────────────────────┘  └────────────────────────────┘
```

### A. Rincian 4 Area Outdoor

| ID Map | Nama Area | Bangunan Masuk (Interior) | Spot Interaksi Langsung | Akses Jalan Langsung |
| :--- | :--- | :--- | :--- | :--- |
| `gang_kos` | **Gang Kosan Bu Retno** | Kos Bu Retno (`kos_tier1`), Warteg Pak Joko (`warteg`), Warkop Bang Den (`warkop`) | Toko Serba Ada, Pangkalan Ojol | Barat → `area_kampus`, Timur → `area_kafe`, Cabang Timur-Utara → `area_kantor` |
| `area_kafe` | **Jalan Kafe & Taman** | Kafe Kopi Senja (`kafe`), Kos Ci Popon (`kos_tier2`), Kos Mewah (`kos_tier3`) | Gazebo Taman, Pangkalan Ojol | Barat → `gang_kos`, Timur → `area_kantor` |
| `area_kampus` | **Kawasan Kampus & Masjid** | Kampus Universitas (`kampus`), Masjid Jami (`masjid`) | Klinik 24 Jam, Pangkalan Ojol | Timur → `gang_kos`, Barat/Utara → `area_kantor` |
| `area_kantor` | **Kawasan Perkantoran** | Kantor Nusantara Digital (`kantor`) | Co-Working & Proyek Lepas, Kantin Kantor, Bank & ATM Center, Pangkalan Ojol | Barat → `gang_kos`, Timur → `area_kafe`, Tenggara → `area_kampus` |

### B. Rincian 9 Ruangan Interior

| ID Interior | Nama Ruangan | Akses Dari | Editable / Dekor? | Aktivitas & Interaksi Utama |
| :--- | :--- | :--- | :---: | :--- |
| `kos_tier1` | **Kamar Kos Bu Retno** | `gang_kos` | Ya | Tidur, Ganti Outfit, Belajar/Nugas, Duduk, Mode Dekor, Upgrade Kasur & Laptop |
| `kos_tier2` | **Kamar Kos Ci Popon (Menengah)** | `area_kafe` | Ya | Tidur Nyenyak, Ganti Outfit, Belajar/Magang, Duduk, Mode Dekor |
| `kos_tier3` | **Studio Apartemen (Mewah)** | `area_kafe` | Ya | Tidur Mewah, Ganti Outfit, Kerja Remote/Bisnis, Kursi Kerja & Sofa, Mode Dekor |
| `warteg` | **Warteg Pak Joko** | `gang_kos` | Tidak | Pesan makan hemat anak kos, duduk di bangku warteg |
| `warkop` | **Warkop Bang Den** | `gang_kos` | Tidak | Pesan kopi/mi instan, kerja shift malam, nongkrong di bangku |
| `kafe` | **Kafe Kopi Senja** | `area_kafe` | Tidak | Pesan kopi, kerja Barista Part-Time, proyek Arfi/Gustavo, duduk santai |
| `kampus` | **Kampus Universitas** | `area_kampus` | Tidak | Ikut kuliah reguler, urus akademik, duduk di kursi kelas |
| `masjid` | **Masjid Al-Ikhlas** | `area_kampus` | Tidak | Ibadah & menenangkan hati (pemulihan Mood) |
| `kantor` | **Kantor Nusantara Digital** | `area_kantor` | Tidak | Kerja kantor / admin / proyek karier, kopi pantry gratis, meja kerja & ruang meeting |

---

## 3. Karakter Utama & 13 NPC

### A. Karakter Utama (Player)
- Menggunakan sistem **3-Layer Paper Doll** (*Base Body → Outfit → Rambut/Hijab berwarna dinamis*).
- Mendukung kustomisasi penuh saat awal game maupun kapan saja lewat lemari kos.
- Animasi lengkap: jalan 4 arah (7 FPS), pose duduk 2-lapis (*split & shift* kaki terpisah di bawah meja + sandaran kursi berlapis), tidur miring di kasur, dan mengetik/belajar di meja.

### B. Daftar 13 NPC, Jadwal Lokasi, Perk & Status Aset

| ID NPC | Nama | Peran / Grup | Lokasi Aktif (Jadwal) | Perk Akrab | Status Spritesheet |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `arfi` | **Arfi** | Kelas Karyawan • Partner Karier | `kantor`, `kampus`, `warkop`, `kafe` | Buka Kolaborasi Proyek Sampingan (Fase 3) | **Baru (128×128)** |
| `bang_den` | **Bang Den** | Penjaga Warkop | `gang_kos`, `warkop` | Diskon 25% di Warkop + info peluang | **Baru (128×128)** |
| `ferry` | **Ferry** | Pelari Pagi • Kos Ci Popon | `area_kafe`, `warteg`, `gang_kos` | Sapa pagi pulihkan +12 Energi gratis | **Baru (128×128)** |
| `gustavo` | **Gustavo** | Ahli Investasi • Kos Mewah | `area_kantor`, `kafe` | Buka Kemitraan Bisnis & Investasi (Fase 3) | **Baru (128×128)** |
| `jessyln` | **Jessyln** | Sosok Modis • Kos Mewah | `kafe` | Diskon 20% outfit & furnitur di Toko HP | **Baru (128×128)** |
| `kang_epat` | **Kang Epat** | Pengemudi Ojol | `gang_kos` | Diskon 50% ongkos Ojol (Rp5.000) | **Baru (128×128)** |
| `lia` | **Lia** | Anak Outdoor • Kos Bu Retno | `gang_kos`, `kafe`, `area_kafe` | Ngobrol pulihkan Mood jauh lebih besar | **Baru (128×128)** |
| `pak_bambang` | **Pak Bambang** | Dosen Wali • Kampus | `kampus` | Bonus +8 Mood & percepatan kelulusan tiap kuliah | **Baru (128×128)** |
| `pak_haji_dede` | **Pak Haji Dede** | Tokoh Lingkungan • Masjid | `area_kampus`, `masjid` | Ibadah & bincang pulihkan Mood maksimal | **Baru (128×128)** |
| `pak_joko` | **Pak Joko** | Pemilik Warteg | `warteg` | Diskon 25% semua menu Warteg | **Baru (128×128)** |
| `bu_retno` | **Bu Retno** | Ibu Kos | `gang_kos` | Potongan 15% sewa kos bulanan | *Aset Lama* |
| `dinda` | **Dinda** | Teman Sekampus • Kos Ci Popon | `kampus`, `kafe` | Bonus Mood & inspirasi di Kampus/Kafe | *Aset Lama* |
| `rendi` | **Rendi** | Teman Satu Jurusan • Kos Bu Retno | `gang_kos`, `kampus`, `warkop` | Belajar/kuliah +20% progres tugas | *Aset Lama* |

---

## 4. Sistem Progresi, Ekonomi & Aktivitas

### A. 3 Fase Kehidupan Anak Kos
1. **Fase 1 — Survival Mahasiswa** (*Semester Awal • Kos Bu Retno*)
   - Kiriman orang tua Rp250.000/siklus, kelas reguler Senin–Kamis (08:00–15:00), target hadir 4 kelas reguler & menabung.
2. **Fase 2 — Berkembang & Transisi** (*Semester Lanjut • Kos Ci Popon & Magang*)
   - Fokus menyelesaikan total **8 kelas reguler** bersama Pak Bambang untuk lulus kuliah & wisuda, sambil mengambil proyek magang.
3. **Fase 3 — Lulus, Karier & Bisnis** (*Pasca-Lulus • Studio Apartemen & Kemitraan*)
   - Buka kerja penuh waktu, pindah ke Studio Apartemen, serta kemitraan bisnis bernilai tinggi bersama Arfi & Gustavo.

### B. 3 Tingkatan Hunian (Kos)

| Tier | Nama Kos | Lokasi | Sewa / Bulan | Biaya Pindah | Jam Malam | Efek Tidur |
| :---: | :--- | :--- | ---: | ---: | :---: | :--- |
| 1 | **Kos Bu Retno (Murah)** | `gang_kos` | Rp350.000 | Gratis | 22:00 | +78 Energi, +8 Mood |
| 2 | **Kos Ci Popon (Menengah)** | `area_kafe` | Rp650.000 | Rp450.000 | 23:00 | +92 Energi, +18 Mood |
| 3 | **Studio Apartemen (Mewah)** | `area_kafe` | Rp1.150.000 | Rp950.000 | Bebas (24 Jam) | +100 Energi, +30 Mood |

### C. Upgrade Kamar (Visual Kamar Ikut Berubah)
- **Kasur (3 Level):** Kasur Busa Lantai (Gratis) → Kasur Dipan Kayu (Rp220.000) → Kasur Springbed Premium (Rp480.000).
- **Laptop (3 Level):** Laptop Bekas Kuliah (Gratis) → Ultrabook Mahasiswa (Rp320.000, +Rp35rb bonus tugas) → Setup Pro + Monitor (Rp680.000, +Rp85rb bonus tugas).

### D. 7 Jalur Pekerjaan & Bisnis

| Pekerjaan | Tipe | Lokasi | Fase Min. | Bayaran | Durasi | Syarat Khusus |
| :--- | :--- | :--- | :---: | ---: | :---: | :--- |
| Barista Part-Time | Part-Time | `kafe` | 1 | Rp95.000 | 3 jam | — |
| Jaga Warkop Shift Malam | Part-Time | `warkop` | 1 | Rp80.000 | 3 jam | — |
| Asisten Admin & Entry Data | Part-Time | `kantor` | 1 | Rp115.000 | 3 jam | — |
| Proyek Magang Digital | Part-Time | `kos_tier2` | 2 | Rp165.000 | 3 jam | — |
| Kerja Penuh Waktu (Junior Specialist) | Full-Time | `kos_tier3` | 3 | Rp340.000 | 4 jam | — |
| Kolaborasi Proyek Sampingan (Arfi) | Bisnis | `kafe` | 3 | Rp460.000 | 3 jam | Akrab Arfi ≥ 70 |
| Kemitraan Bisnis & Investasi (Gustavo) | Bisnis | `kafe` | 3 | Rp580.000 | 3 jam | Akrab Gustavo ≥ 70 |

### E. Event Kehidupan Anak Kos & Fitur Pendukung
- **8 Event Dinamis Kosan:** Mati Lampu Se-Gang, Mode Hemat Tanggal Tua, Hujan Deras & Tukang Bakso Lewat, Paket Kardus dari Rumah, Air Galon Kosan Habis, Sudut Plafon Rembes Air, Promo Kopi Beli 1 Gratis 1, dan Ajakan Diskusi Freelance Arfi.
- **29 Item Toko** lintas 5 kategori (*Makanan, Minuman, Hadiah, Outfit, Furnitur*).
- **Smartphone Anak Kos:** Tab Profil & Statistik, Kontak & Kedekatan NPC, Chat Wasap, Toko Online, Pindah Kos, dan Bantuan.
- **HUD Minimalis:** 2-strip ringkas di atas + dock utilitas di bawah-tengah + Checklist Target Harian.

---

## 5. Rencana & Ide Pengembangan ke Depan

Berikut beberapa opsi roadmap yang dapat dipilih untuk iterasi selanjutnya:

### Prioritas 1 — Konsistensi Visual & Karakter
- [ ] Ganti 3 NPC tersisa (**Bu Retno, Dinda, Rendi**) ke spritesheet 128×128 agar 100% NPC seragam.
- [ ] Tambah NPC baru untuk meramaikan **Kawasan Perkantoran** & **Kos Ci Popon** (misalnya **Ci Popon** sebagai ibu kos menengah, atau rekan kantor/HRD).

### Prioritas 2 — Ekspansi Lokasi & Interior
- [ ] Buat ruangan interior khusus untuk lokasi yang saat ini masih berupa menu cepat: **Toko Serba Ada**, **Klinik 24 Jam**, **Co-Working Space**, atau **Bank & ATM Center**.
- [ ] Tambahkan **Peta Kota Interaktif (World Map / Minimap)** di HP yang menampilkan semua 4 distrik beserta posisi NPC secara real-time sesuai jam.

### Prioritas 3 — Kedalaman Gameplay & Cerita
- [ ] **Sistem Finansial Bank & Investasi:** Tabungan berbunga, deposito mingguan, atau portofolio investasi bersama Gustavo di Bank & ATM Center.
- [ ] **Alur Cerita / Quest NPC & Ending:** Misi berantai per NPC, momen **Wisuda**, hingga beberapa jenis *ending* karier/bisnis.
- [ ] **Suasana Kota Lebih Hidup:** Motor ojol / kendaraan lewat di jalan, NPC bisa duduk di bangku warkop/kafe/kelas, serta cuaca dinamis lebih variatif.
