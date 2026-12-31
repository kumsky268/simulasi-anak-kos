import { calculateLateness, formatTextForMajor, getAcademicProgress } from '../state/GameStore';
import { getActiveClassroomConfig, getMajorDef } from './majors';
import type { CharacterAppearance, GameState } from '../types';
import { CAMPUS_INTERIOR_CONFIG, resolveCampusWorldPoint } from './campusInteriorConfig';

export interface CampusPopupContent {
  title: string;
  subtitle?: string;
  speaker?: string;
  npcId?: string;
  body: string;
  actionKind?: 'attend_class' | 'study_lab' | 'remote_work';
  actionLabel?: string;
}

const dimasAnchor = CAMPUS_INTERIOR_CONFIG.campus_lab.npcAnchorsRel.dimas;
const dimasWorld = resolveCampusWorldPoint(
  CAMPUS_INTERIOR_CONFIG.campus_lab,
  dimasAnchor.relX,
  dimasAnchor.relY
);

/**
 * Modular appearance definition for Mas Dimas in Lab Komputer
 * (kept outside npcs.json so we don't disturb the ongoing 15-NPC asset batch).
 * TODO: Pindahkan ke npcs.json + spritesheet resmi ketika batch aset NPC baru sudah masuk.
 */
export const DIMAS_LAB_NPC = {
  id: 'dimas',
  name: 'Mas Dimas',
  role: 'Asisten Lab Komputer • Nawasena University',
  x: dimasWorld.x,
  y: dimasWorld.y,
  dir: dimasAnchor.dir,
  appearance: {
    gender: 'cowok',
    skinTone: 'sawo_matang',
    hairStyle: 'berantakan',
    hairColor: '#2B211C',
    outfit: 'kemeja_kuliah',
    outfitColor: '#486882',
    pantsColor: '#30363F',
    accessory: 'glasses',
  } satisfies CharacterAppearance,
};

/**
 * Safe adapter to derive current academic year (1..7) without breaking existing GameState schema.
 */
export function getCampusAcademicYear(state: GameState): number {
  const acad = getAcademicProgress(state.classesAttended);
  const yearFromSemester = Math.floor((acad.currentSemester + 1) / 2);
  // TODO: Ganti langsung dengan field kalender tahun resmi (1..8) jika sistem 8 tahun / 112 hari sudah diaktifkan.
  const yearFromDays = Math.floor(Math.max(0, (state.totalDaysPlayed || 1) - 1) / 14) + 1;
  return Math.max(1, Math.min(7, Math.max(yearFromSemester, yearFromDays)));
}

/**
 * Safe adapter: apakah malam sebelumnya MC mengambil shift malam Kang Igap.
 * TODO: Hubungkan flag `storyFlags.kang_igap_night_shift_yesterday` saat mekanik shift malam Kang Igap dibuat.
 */
export function hasKangIgapNightShiftFlag(state: GameState): boolean {
  return Boolean(state.storyFlags?.kang_igap_night_shift_yesterday);
}

/**
 * Safe adapter: apakah MC sedang mengambil proyek bersama Arfi.
 * TODO: Hubungkan flag `storyFlags.arfi_project_active` jika ada proyek Arfi khusus Tahun 3.
 */
export function isArfiProjectActive(state: GameState): boolean {
  return Boolean(
    state.partnerArfiActive ||
      state.storyFlags?.arfi_project_active ||
      (state.workedJobIdsToday || []).includes('proyek_arfi')
  );
}

/**
 * Cek apakah MC berada dalam status peringatan akademik / perpanjangan studi (SP >= 1).
 */
export function isStudyExtensionActive(state: GameState): boolean {
  return Boolean(
    !state.graduated &&
      ((state.academicWarnings || 0) >= 1 ||
        state.storyFlags?.study_extension_active ||
        getCampusAcademicYear(state) >= 5)
  );
}

/**
 * Cek apakah MC sudah menyentuh status Drop Out (SP >= 3 atau droppedOut).
 */
export function isDoSem14Triggered(state: GameState): boolean {
  return Boolean(
    !state.graduated &&
      (state.droppedOut ||
        (state.academicWarnings || 0) >= 3 ||
        state.storyFlags?.trigger_do_sem14)
  );
}

export function getHallwayMadingContent(state: GameState): CampusPopupContent {
  const year = getCampusAcademicYear(state);
  if (year <= 1) {
    return {
      title: 'Mading & Spanduk Lorong',
      subtitle: `Tahun ${year} • Nawasena University`,
      body: formatTextForMajor(
        '[SPANDUK] Selamat Datang Mahasiswa Baru! Teknik Informatika — Angkatan Pejuang Kode.',
        state.majorId
      ),
    };
  }
  if (year <= 4) {
    return {
      title: 'Mading & Spanduk Lorong',
      subtitle: `Tahun ${year} • Nawasena University`,
      body: '[MADING] Batas Pembayaran UKT & Jadwal Pendaftaran Sidang. Keterlambatan dikenakan sanksi administrasi.',
    };
  }
  return {
    title: 'Mading & Spanduk Lorong',
    subtitle: `Tahun ${year} • Nawasena University`,
    body: '[POSTER KUSAM] Pengingat Akademik: Masa studi maksimal program Sarjana adalah 14 Semester.',
  };
}

export function getHallwayFotokopiContent(state: GameState): CampusPopupContent {
  const year = getCampusAcademicYear(state);
  return {
    title: 'Pojok Fotokopi Lorong',
    subtitle: `Meja Print Kampus • Tahun ${year}`,
    body:
      year <= 3
        ? '"Print laporan lagi, Dek? Makalahnya rapi nih, tinggal jilid mika."'
        : '"Revisi Bab 4 lagi ya… Warna merah stabilonya udah mulai akrab sama saya ini."',
  };
}

export function getClassroomBlackboardContent(state: GameState): CampusPopupContent {
  const year = getCampusAcademicYear(state);
  const topics = getMajorDef(state.majorId).classroomTopicsByYear;
  const topic = topics[Math.max(0, Math.min(topics.length - 1, year - 1))];
  const activeClass = getActiveClassroomConfig(state.majorId, state.dayOfWeek);

  if (activeClass.roomId !== 'campus_classroom') {
    const isClinicPracticum = activeClass.roomId === 'klinik';
    return {
      title: 'Ruang Kelas Teori',
      subtitle: isClinicPracticum
        ? 'Jadwal Hari Ini: Praktikum Klinik 24 Jam'
        : `Kelas Aktif Kamu: ${activeClass.roomName}`,
      body: isClinicPracticum
        ? `Hari ini (Selasa–Kamis) jadwal kuliah wajib ${state.major} adalah Praktikum di Klinik 24 Jam bersama dr. Karin (pukul 07:00–12:59).\n\nKeluar ke Area Kampus lalu masuk ke Klinik 24 Jam di sebelah gedung kampus ya!`
        : `Untuk jurusan ${state.major}, kelas dan praktik harian berlangsung di ${activeClass.roomName} bersama ${activeClass.lecturerName}.\n\nKeluar ke Lorong Kelas lalu masuk ke pintu ${activeClass.roomName} ya!`,
    };
  }

  const canStartClass = !state.graduated && !state.attendedClassToday;
  return {
    title: 'Papan Tulis Ruang Teori',
    subtitle: `Materi Tahun ${year} • ${state.major}`,
    body: `Topik hari ini di papan tulis:\n\n"${topic}"${
      canStartClass
        ? '\n\nSiap mengikuti kelas? Ketuk tombol di bawah untuk langsung memulai sesi kuliah!'
        : ''
    }`,
    ...(canStartClass
      ? { actionKind: 'attend_class' as const, actionLabel: 'Mulai Kuliah Sekarang' }
      : {}),
  };
}

export function getLabWhiteboardContent(state?: GameState): CampusPopupContent {
  return {
    title: 'Whiteboard Lab Komputer',
    subtitle: 'Catatan Instruktur Lab',
    body: formatTextForMajor(
      '"Kalau kodenya error, istirahat dulu. Kalau hidupnya yang error… kopi di pojok masih panas."',
      state?.majorId
    ),
  };
}

/**
 * Trigger overlay untuk pintu tertutup "R. DOSEN / BIMBINGAN" di ujung atas Lorong Kelas
 * (tanpa scene interior baru — langsung membuka dialog/event kontekstual Pak Bambang).
 */
export function getDosenDoorContent(state: GameState): CampusPopupContent {
  const acad = getAcademicProgress(state.classesAttended);
  const year = getCampusAcademicYear(state);

  if (isDoSem14Triggered(state)) {
    return {
      title: 'R. Dosen / Bimbingan',
      subtitle: `Evaluasi Drop Out (SP ${state.academicWarnings || 3}/3)`,
      speaker: 'Pak Bambang',
      npcId: 'pak_bambang',
      body:
        state.academicWarningReason ||
        'Surat Peringatan akademikmu sudah mencapai batas maksimal (SP 3). Fakultas harus memproses evaluasi status studimu sekarang.',
    };
  }

  if (state.graduated) {
    return {
      title: 'R. Dosen / Bimbingan',
      subtitle: formatTextForMajor(`Alumni S1 TI · IPK ${state.ipk.toFixed(2)}`, state.majorId),
      speaker: 'Pak Bambang',
      npcId: 'pak_bambang',
      body: `Selamat datang kembali, ${state.playerName}! Saya bangga melihat alumni kita tetap disiplin di dunia kerja. Kalau butuh surat rekomendasi atau diskusi karier, pintu ruangan saya selalu terbuka.`,
    };
  }

  if ((state.academicWarnings || 0) >= 1) {
    return {
      title: 'R. Dosen / Bimbingan',
      subtitle: `Peringatan Akademik SP ${state.academicWarnings}/3 · IPK ${state.ipk.toFixed(2)}`,
      speaker: 'Pak Bambang',
      npcId: 'pak_bambang',
      body: `Perhatian, ${state.playerName}: saat ini kamu berstatus SP ${state.academicWarnings}/3${state.academicWarningReason ? ` (${state.academicWarningReason})` : ''}. Jaga IPK minimal 2,25 dan lunasi UKT untuk menurunkan SP-mu di evaluasi semester berikutnya!`,
    };
  }

  if (state.thesisStage && state.thesisStage !== 'locked' && state.thesisStage !== 'selesai') {
    return {
      title: 'R. Dosen / Bimbingan',
      subtitle: `Skripsi (${state.thesisStage.toUpperCase()}) · Progres ${state.thesisProgress || 0}%`,
      speaker: 'Pak Bambang',
      npcId: 'pak_bambang',
      body: `Progres skripsimu sudah ${state.thesisProgress || 0}% (tahap ${state.thesisStage}). Kamu bisa melakukan Bimbingan Skripsi langsung saat berbicara denganku atau Mas Dimas, serta mencicil revisi di Laptop/Lab Komputer.`,
    };
  }

  if (year >= 4 || acad.currentSemester >= 7) {
    return {
      title: 'R. Dosen / Bimbingan',
      subtitle: `Persiapan Sidang & Tugas Akhir · ${acad.fullLabel}`,
      speaker: 'Pak Bambang',
      npcId: 'pak_bambang',
      body: `Progresmu saat ini ${state.classesAttended}/${state.classesNeededToGraduate} pertemuan (IPK ${state.ipk.toFixed(2)}). Fokus tuntaskan revisi dan UAS akhir Semester 8 supaya jadwal sidangmu aman tepat waktu.`,
    };
  }

  return {
    title: 'R. Dosen / Bimbingan',
    subtitle: `Cek Status Akademik · ${acad.fullLabel}`,
    speaker: 'Pak Bambang',
    npcId: 'pak_bambang',
    body: `Pintu ruang dosen terbuka sedikit. "Oh, ${state.playerName}. Presensimu tercatat ${state.classesAttended}/${state.classesNeededToGraduate} pertemuan dengan IPK sementara ${state.ipk.toFixed(2)}. Tetap jaga kehadiran Senin–Kamis sebelum 08:15 ya."`,
  };
}

/**
 * Dialog kontekstual telat (> 08:15) bersama Pak Bambang di Ruang Kelas Teori.
 */
export function getPakBambangLateGreeting(state: GameState): string | null {
  if (state.graduated || state.classesAttended === 0 || state.hour < 8 || state.hour >= 13) return null;
  if (state.dayOfWeek < 1 || state.dayOfWeek > 4) return null;
  if (state.location !== 'campus_classroom' && state.location !== 'kampus') return null;
  if (getActiveClassroomConfig(state.majorId, state.dayOfWeek).lecturerNpcId !== 'pak_bambang') return null;
  const { lateMinutes } = calculateLateness(state.hour, state.minute);
  if (lateMinutes <= 0) return null;

  const year = getCampusAcademicYear(state);
  if (year >= 2 && year <= 4 && hasKangIgapNightShiftFlag(state)) {
    return `Terlambat ${lateMinutes} menit tetap saya catat di presensi, ${state.playerName}. Saya tahu semalam kamu ikut jaga shift malam bersama Kang Igap—selesai kelas nanti jangan lupa sarapan dulu di warteg biar tidak tumbang.`;
  }

  if (year <= 1) {
    return `Anda terlambat ${lateMinutes} menit! Di kelas saya, disiplin waktu itu nomor satu. Biasakan sudah duduk rapi sebelum pukul 08:15.`;
  }

  return `Wah, sudah lewat 08:15 (${lateMinutes} menit telat). Nilai pertemuan hari ini kena penalti keterlambatan—lain kali atur waktumu lebih rapi ya.`;
}

/**
 * Dialog & interaksi Mas Dimas / PC Lab di Lab Komputer.
 */
export function getDimasLabContent(state: GameState): CampusPopupContent {
  const year = getCampusAcademicYear(state);
  const arfiActive = isArfiProjectActive(state);
  const extensionActive = isStudyExtensionActive(state);

  if (year >= 5 && year <= 6 && extensionActive) {
    return {
      title: 'Mas Dimas • Lab Komputer',
      subtitle: formatTextForMajor('Asisten Lab & Pendamping Repo', state.majorId),
      speaker: 'Mas Dimas',
      body: formatTextForMajor(
        '"Eh, masih di fase Perpanjangan ya? Santai, jangan panik sendirian. Sini kita cek repo tugas akhirmu bareng di PC lab sebelum mepet batas Semester 14!"',
        state.majorId
      ),
      actionKind: 'study_lab',
      actionLabel: formatTextForMajor('Kerjakan Praktikum / Cek Repo (2 Jam)', state.majorId),
    };
  }

  if (year === 3 && arfiActive) {
    return {
      title: 'Mas Dimas • Lab Komputer',
      subtitle: 'Asisten Lab Komputer',
      speaker: 'Mas Dimas',
      body:
        '"Lagi garap proyek bareng Arfi ya? Keren sih invoice jalan terus, tapi jangan sampai nilai praktikum sama IPK keteteran. Atur ritme biar nilai dan dompet sama-sama aman!"',
      actionKind: 'study_lab',
      actionLabel: 'Latihan Praktikum di PC Lab (2 Jam)',
    };
  }

  return {
    title: 'Mas Dimas • Lab Komputer',
    subtitle: 'Asisten Lab Komputer',
    speaker: 'Mas Dimas',
    body: formatTextForMajor(
      '"Halo! Komputer lab lagi kosong nih kalau mau dipakai latihan coding, nugas, atau nyicil proyek magang. Kopi di termos pojok juga masih hangat kalau mulai ngantuk!"',
      state.majorId
    ),
    actionKind: 'study_lab',
    actionLabel: 'Praktikum / Nugas di PC Lab (2 Jam)',
  };
}

export function getTataBogaPopupContent(
  kind: 'board' | 'pantry' | 'cook',
  state?: GameState
): CampusPopupContent {
  const canAttend =
    Boolean(state) &&
    state?.majorId === 'tata_boga' &&
    !state.graduated &&
    !state.attendedClassToday;
  if (kind === 'board') {
    return {
      title: 'Papan Resep Tata Boga',
      subtitle: 'Lab Dapur Kampus • Nawasena University',
      body:
        'Catatan praktik minggu ini: Kontrol api kompor, plating resep juri, potong bahan, dan racik bumbu Nusantara.' +
        (canAttend ? '\n\nSiap mulai kelas praktik hari ini bersama Bu Endang?' : ''),
      ...(canAttend
        ? { actionKind: 'attend_class' as const, actionLabel: 'Mulai Praktik Tata Boga' }
        : {}),
    };
  }
  if (kind === 'pantry') {
    return {
      title: 'Wastafel & Kulkas Bahan',
      subtitle: 'Lab Dapur Kampus • Nawasena University',
      body: 'Semua peralatan cuci bersih dan bahan praktik kulkas tertata rapi sesuai standar kebersihan dapur.',
    };
  }
  return {
    title: 'Meja Kompor & Pastry Tata Boga',
    subtitle: 'Praktik Kuliner Kampus • Bu Endang',
    body:
      'Kompor induksi, wajan, dan mixer siap dipakai untuk kelas praktik kuliner mahasiswa.' +
      (canAttend ? '\n\nKetuk tombol di bawah untuk langsung memulai praktik harian!' : ''),
    ...(canAttend
      ? { actionKind: 'attend_class' as const, actionLabel: 'Mulai Praktik Tata Boga' }
      : {}),
  };
}

export function getSeniStudioPopupContent(
  kind: 'gallery' | 'sink' | 'paint',
  state?: GameState
): CampusPopupContent {
  const canAttend =
    Boolean(state) &&
    state?.majorId === 'seni_desain' &&
    !state.graduated &&
    !state.attendedClassToday;
  if (kind === 'gallery') {
    return {
      title: 'Galeri Karya & Patung',
      subtitle: 'Studio Seni & Desain • Nawasena University',
      body:
        'Deretan lukisan pemandangan, sketsa arang, dan keramik tanah liat karya mahasiswa dipajang rapi di sudut studio.' +
        (canAttend ? '\n\nSiap mulai kelas studio hari ini bersama Pak Gunawan?' : ''),
      ...(canAttend
        ? { actionKind: 'attend_class' as const, actionLabel: 'Mulai Studio Seni & Desain' }
        : {}),
    };
  }
  if (kind === 'sink') {
    return {
      title: 'Wastafel Cuci Kuas',
      subtitle: 'Studio Seni & Desain • Nawasena University',
      body: 'Kuas cat air dan palet warna dibersihkan di sini setelah sesi melukis selesai.',
    };
  }
  return {
    title: 'Kanvas & Meja Lukis Studio',
    subtitle: 'Praktik Seni Rupa • Pak Gunawan',
    body:
      'Easel kayu, cat akrilik, dan buku sketsa tersedia untuk sesi praktik menggambar dan melukis.' +
      (canAttend ? '\n\nKetuk tombol di bawah untuk langsung memulai praktik studio!' : ''),
    ...(canAttend
      ? { actionKind: 'attend_class' as const, actionLabel: 'Mulai Studio Seni & Desain' }
      : {}),
  };
}
