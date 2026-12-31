import {
  getActiveClassroomConfig,
  getHealthPracticumModuleTitle,
  getScheduledHealthPracticumModule,
} from '../game/data/majors';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Backpack,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Compass,
  Lightbulb,
  Map as MapIcon,
  MessageCircle,
  Navigation,
  Smartphone,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type { GameState, KosTier, LocationId } from '../game/types';
import {
  CLASS_ON_TIME_MINUTES,
  formatRupiah,
  hasIncludedElectricity,
  LOCATIONS,
  PROGRESSION,
} from '../game/state/GameStore';
import { soundFX } from '../game/audio/SoundFX';

export type GuideQuickAction =
  | 'open_peta'
  | 'open_sanajek'
  | 'open_wasap'
  | 'open_dompet'
  | 'open_dompet_kuota'
  | 'open_kampus_ukt'
  | 'open_bag';

export interface SmartGuidance {
  urgency: 'urgent' | 'primary' | 'info' | 'chill';
  shortLabel: string;
  detailTitle: string;
  detailBody: string;
  targetLocation?: LocationId;
  quickAction?: GuideQuickAction;
  quickActionLabel?: string;
}

interface Props {
  state: GameState;
  phoneTutorialActive: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onQuickAction: (action: GuideQuickAction) => void;
}

const COLLAPSED_STORAGE_KEY = 'sak_guide_collapsed_v1';

function getActiveKosRoom(tier: KosTier): LocationId {
  if (tier === 2) return 'kos_tier2';
  if (tier === 3) return 'kos_tier3';
  return 'kos_tier1';
}

function getActiveKosCommon(tier: KosTier): LocationId {
  if (tier === 2) return 'kos_tier2_common';
  if (tier === 3) return 'kos_tier3_common';
  return 'kos_tier1_common';
}

function getKosCurfewHour(tier: KosTier): number | null {
  const cfg = PROGRESSION.kosTiers.find((k) => k.tier === tier);
  return cfg?.curfewHour ?? null;
}

function isInsideActiveKos(loc: LocationId, tier: KosTier): boolean {
  return loc === getActiveKosRoom(tier) || loc === getActiveKosCommon(tier);
}

/**
 * Navigation graph of Kota Nawasena so new players always get exact step-by-step walking directions
 * from wherever they currently stand to any destination.
 */
const LOCATION_GRAPH: Record<LocationId, { to: LocationId; hint: string }[]> = {
  kos_tier1: [{ to: 'kos_tier1_common', hint: 'Keluar kamar ke Ruang Bersama Kos Bu Retno' }],
  kos_tier1_common: [
    { to: 'kos_tier1', hint: 'Masuk ke Kamar Kosmu' },
    { to: 'gang_kos', hint: 'Keluar pagar ke Gang Kosan' },
  ],
  kos_tier2: [{ to: 'kos_tier2_common', hint: 'Keluar kamar ke Lobi Kos Ci Popon' }],
  kos_tier2_common: [
    { to: 'kos_tier2', hint: 'Masuk ke Kamar Kos Ci Popon' },
    { to: 'area_kafe', hint: 'Keluar ke Area Kafe & Kuliner' },
  ],
  kos_tier3: [{ to: 'kos_tier3_common', hint: 'Keluar kamar ke Lobi The Cave' }],
  kos_tier3_common: [
    { to: 'kos_tier3', hint: 'Masuk ke Kamar The Cave' },
    { to: 'area_kantor', hint: 'Keluar ke Kawasan Kantor' },
  ],
  gang_kos: [
    { to: 'kos_tier1_common', hint: 'Masuk gerbang Kos Bu Retno' },
    { to: 'warteg', hint: 'Masuk Warteg Bu Sari (kiri gang)' },
    { to: 'warkop', hint: 'Masuk Warkop Bang Den' },
    { to: 'masjid', hint: 'Masuk Masjid Al-Ikhlas' },
    { to: 'area_kampus', hint: 'Ikuti jalan ↙ menuju Area Kampus' },
    { to: 'area_kafe', hint: 'Ikuti jalan ↘ menuju Area Kafe & Kuliner' },
  ],
  warteg: [{ to: 'gang_kos', hint: 'Keluar Warteg ke Gang Kosan' }],
  warkop: [{ to: 'gang_kos', hint: 'Keluar Warkop ke Gang Kosan' }],
  masjid: [{ to: 'gang_kos', hint: 'Keluar Masjid ke Gang Kosan' }],
  area_kampus: [
    { to: 'gang_kos', hint: 'Ikuti jalan ↗ menuju Gang Kosan' },
    { to: 'kampus', hint: 'Masuk Gedung Kampus Nawasena' },
    { to: 'campus_hallway', hint: 'Masuk Koridor Gedung Kampus' },
    { to: 'klinik', hint: 'Masuk Klinik 24 Jam (sebelah kampus)' },
    { to: 'area_pasar', hint: 'Ikuti jalan ke Area Pasar Nawasena' },
  ],
  kampus: [
    { to: 'area_kampus', hint: 'Keluar ke Halaman Area Kampus' },
    { to: 'campus_hallway', hint: 'Masuk ke Koridor Kampus' },
    { to: 'campus_classroom', hint: 'Masuk Ruang Kelas' },
  ],
  campus_hallway: [
    { to: 'area_kampus', hint: 'Keluar Gedung ke Area Kampus' },
    { to: 'campus_classroom', hint: 'Masuk pintu Ruang Kelas' },
    { to: 'campus_lab', hint: 'Masuk pintu Lab Komputer' },
    { to: 'campus_tata_boga', hint: 'Masuk pintu Lab Dapur Kampus' },
    { to: 'campus_seni', hint: 'Masuk pintu Studio Seni & Desain' },
  ],
  campus_classroom: [{ to: 'campus_hallway', hint: 'Keluar Ruang Kelas ke Koridor' }],
  campus_lab: [{ to: 'campus_hallway', hint: 'Keluar Lab ke Koridor' }],
  campus_tata_boga: [{ to: 'campus_hallway', hint: 'Keluar Lab Dapur ke Koridor' }],
  campus_seni: [{ to: 'campus_hallway', hint: 'Keluar Studio Seni & Desain ke Koridor' }],
  area_kafe: [
    { to: 'gang_kos', hint: 'Ikuti jalan ↖ menuju Gang Kosan' },
    { to: 'kafe', hint: 'Masuk Kafe Kopi Senja' },
    { to: 'kos_tier2_common', hint: 'Masuk Kos Ci Popon' },
    { to: 'area_kantor', hint: 'Ikuti jalan menuju Kawasan Kantor' },
    { to: 'area_pasar', hint: 'Ikuti jalan menuju Area Pasar Nawasena' },
  ],
  kafe: [{ to: 'area_kafe', hint: 'Keluar Kafe ke Area Kafe & Kuliner' }],
  area_kantor: [
    { to: 'area_kafe', hint: 'Ikuti jalan menuju Area Kafe & Kuliner' },
    { to: 'kantor', hint: 'Masuk Lobby Gedung Nawa Corp' },
    { to: 'kos_tier3_common', hint: 'Masuk The Cave Residence' },
  ],
  kantor: [
    { to: 'area_kantor', hint: 'Keluar Nawa Corp ke Kawasan Kantor' },
    { to: 'kantor_workspace', hint: 'Masuk pintu kiri ke Ruang Kerja Nawa Corp' },
    { to: 'kantor_boss', hint: 'Masuk pintu kanan ke Ruangan Bos Nawa Corp' },
  ],
  kantor_workspace: [{ to: 'kantor', hint: 'Keluar Ruang Kerja ke Lobby Nawa Corp' }],
  kantor_boss: [{ to: 'kantor', hint: 'Keluar Ruangan Bos ke Lobby Nawa Corp' }],
  klinik: [{ to: 'area_kampus', hint: 'Keluar Klinik ke Area Kampus' }],
  area_pasar: [
    { to: 'area_kampus', hint: 'Ikuti jalan menuju Area Kampus' },
    { to: 'area_kafe', hint: 'Ikuti jalan menuju Area Kafe & Kuliner' },
  ],
};

function getRouteSteps(from: LocationId, to: LocationId): string[] {
  if (from === to) {
    return [`Kamu sudah berada di ${LOCATIONS[to]?.name || 'lokasi tujuan'}.`];
  }
  const visited = new Set<LocationId>([from]);
  const queue: { loc: LocationId; path: string[] }[] = [{ loc: from, path: [] }];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const neighbors = LOCATION_GRAPH[current.loc] || [];
    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;
      const nextPath = [...current.path, edge.hint];
      if (edge.to === to) {
        return nextPath;
      }
      visited.add(edge.to);
      queue.push({ loc: edge.to, path: nextPath });
    }
  }
  return [`Buka Peta Kota atau pesan Sanajek untuk menuju ${LOCATIONS[to]?.name || to}.`];
}

function hasAnyFoodInBag(state: GameState): boolean {
  return Object.entries(state.inventory || {}).some(([id, qty]) => {
    if (qty <= 0) return false;
    return (
      id.includes('nasi') ||
      id.includes('mie') ||
      id.includes('roti') ||
      id.includes('kopi') ||
      id.includes('teh') ||
      id.includes('gorengan') ||
      id.includes('soto') ||
      id.includes('ayam') ||
      id.includes('snack') ||
      id.includes('air')
    );
  });
}

export function computeSmartGuidance(
  state: GameState,
  phoneTutorialActive: boolean
): SmartGuidance {
  const kosRoom = getActiveKosRoom(state.kosTier);
  const kosCommon = getActiveKosCommon(state.kosTier);
  const nowMins = state.hour * 60 + state.minute;

  // 1. Mandatory opening phone tutorial
  if (phoneTutorialActive) {
    return {
      urgency: 'urgent',
      shortLabel: 'Buka HP & baca pesan dari Ayah',
      detailTitle: 'Cek Pesan Masuk di HP',
      detailBody:
        'Ayah baru mengirim pesan penting di Wasap. Ketuk tombol HP di kiri bawah layar untuk membuka chat dan memulai hari pertamamu di Kota Nawasena.',
      quickAction: 'open_wasap',
      quickActionLabel: 'Buka Wasap Ayah',
    };
  }

  // 2. Critical survival emergencies (prevent unexpected fainting!)
  if (state.energy <= 20) {
    return {
      urgency: 'urgent',
      shortLabel: 'Energi kritis! Pulang tidur atau minum kopi',
      detailTitle: 'Energi Hampir Habis',
      detailBody:
        'Kalau Energi menyentuh 0, kamu bisa pingsan dan kena biaya Klinik 24 Jam! Segera pulang ke kasur kamar kos atau minum kopi dari Tas / Warkop.',
      targetLocation: kosRoom,
      quickAction: 'open_sanajek',
      quickActionLabel: 'Pulang Naik Sanajek',
    };
  }

  if (state.hunger <= 20) {
    const hasBagFood = hasAnyFoodInBag(state);
    return {
      urgency: 'urgent',
      shortLabel: hasBagFood
        ? 'Lapar banget! Buka Tas buat makan cepat'
        : 'Lapar banget! Segera makan di Warteg',
      detailTitle: 'Perut Sudah Keroncongan',
      detailBody: hasBagFood
        ? 'Kamu punya stok makanan/minuman di Tas! Buka Tas untuk langsung makan tanpa harus jalan jauh, atau mampir ke Warteg Bu Sari.'
        : 'Jangan sampai Lapar menyentuh 0. Mampir ke Warteg Bu Sari di Gang Kosan untuk makan hemat, atau masak di dapur kos.',
      targetLocation: hasBagFood ? undefined : 'warteg',
      quickAction: hasBagFood ? 'open_bag' : 'open_peta',
      quickActionLabel: hasBagFood ? 'Buka Tas Sekarang' : 'Lihat Peta Kota',
    };
  }

  if ((state.hygiene ?? 100) <= 20) {
    return {
      urgency: 'urgent',
      shortLabel: 'Badan lengket! Mandi dulu di kamar mandi kos',
      detailTitle: 'Saatnya Mandi Segar',
      detailBody:
        'Kebersihan rendah bikin Mood cepat turun dan orang sekitar kurang nyaman. Pulang ke kos dan gunakan Kamar Mandi di Ruang Bersama (atau di kamar untuk Kos Tier 2/3).',
      targetLocation: state.kosTier === 1 ? kosCommon : kosRoom,
      quickAction: 'open_sanajek',
      quickActionLabel: 'Pulang Naik Sanajek',
    };
  }

  // 3. Zero electricity in metered kos
  if (!hasIncludedElectricity(state.kosTier) && state.electricityToken === 0) {
    return {
      urgency: 'urgent',
      shortLabel: 'Token listrik habis! Isi ulang di Dompet HP',
      detailTitle: 'Listrik Kamar Padam',
      detailBody:
        'Meteran kamar kosmu mati karena token 0%. Kamu bisa langsung beli Token Listrik lewat HP → Dompet → Kuota & Token, atau beli lebih hemat di Warung Madura.',
      quickAction: 'open_dompet_kuota',
      quickActionLabel: 'Isi Token Listrik',
    };
  }

  // 4. Overdue rent or UKT billing
  if (state.rentOverdueDays > 0) {
    return {
      urgency: 'urgent',
      shortLabel: 'Sewa kos menunggak! Segera lunasi',
      detailTitle: 'Tagihan Sewa Kos Menunggak',
      detailBody:
        'Tagihan kos bulanan sudah lewat jatuh tempo. Cek saldo di Dompet atau temui ibu/bapak kos sebelum makin menumpuk.',
      targetLocation: 'gang_kos',
      quickAction: 'open_dompet',
      quickActionLabel: 'Cek Dompet',
    };
  }

  if ((state.uktDueAmount || 0) > 0) {
    return {
      urgency: 'urgent',
      shortLabel: `Tagihan UKT ${formatRupiah(state.uktDueAmount || 0)} jatuh tempo`,
      detailTitle: 'Bayar UKT Semester',
      detailBody:
        'Tagihan UKT semester sudah muncul di aplikasi Kampus. Lunasi lewat HP → Kampus → UKT supaya status kuliahmu tetap aman.',
      quickAction: 'open_kampus_ukt',
      quickActionLabel: 'Buka Kampus · UKT',
    };
  }

  // 5. Class starting / grace period window (Mon–Thu 07:20–08:15)
  const isClassDay = PROGRESSION.classDays.includes(state.dayOfWeek);
  const inClassWindow =
    !state.graduated &&
    !state.attendedClassToday &&
    isClassDay &&
    nowMins >= 7 * 60 + 20 &&
    nowMins <= CLASS_ON_TIME_MINUTES;

  const activeClass = getActiveClassroomConfig(state.majorId, state.dayOfWeek);
  const targetRoom: LocationId = activeClass.roomId;
  const roomLabel = activeClass.roomName;
  const actionHint = activeClass.actionHint;
  const todayClinicMode =
    targetRoom === 'klinik'
      ? getScheduledHealthPracticumModule(state.classesAttended || 0, state.dayOfWeek)
      : null;
  const todayClinicModuleName = todayClinicMode
    ? getHealthPracticumModuleTitle(todayClinicMode)
    : 'Praktikum Klinik';

  if (inClassWindow) {
    if (state.location === targetRoom) {
      return {
        urgency: 'primary',
        shortLabel:
          targetRoom === 'klinik'
            ? `Temui dr. Karin · Praktikum ${todayClinicModuleName}`
            : actionHint,
        detailTitle: `Sudah di ${roomLabel}!`,
        detailBody:
          targetRoom === 'klinik'
            ? `Temui dr. Karin atau ketuk Meja Klinik 24 Jam untuk memulai Kuliah Praktikum Wajib hari ini (${todayClinicModuleName}).`
            : `Dekati meja praktik atau dosen di ${roomLabel}, lalu tekan tombol aksi oranye di kanan bawah untuk mengikuti perkuliahan.`,
        targetLocation: targetRoom,
      };
    }
    const minsToStart = Math.max(0, 8 * 60 - nowMins);
    const minsToGrace = Math.max(0, CLASS_ON_TIME_MINUTES - nowMins);
    return {
      urgency: nowMins >= 8 * 60 ? 'urgent' : 'primary',
      shortLabel:
        nowMins < 8 * 60
          ? `${targetRoom === 'klinik' ? `Praktikum ${todayClinicModuleName}` : 'Kelas'} 08:00 (${minsToStart}m lagi) · Ke ${roomLabel}`
          : `${targetRoom === 'klinik' ? `Praktikum ${todayClinicModuleName}` : 'Kelas'} dimulai! Sisa toleransi ${minsToGrace}m (≤ 08:15)`,
      detailTitle:
        targetRoom === 'klinik'
          ? `Waktunya Praktikum: ${todayClinicModuleName}!`
          : 'Waktunya Masuk Kuliah!',
      detailBody:
        targetRoom === 'klinik'
          ? `Jadwal hari ini di Klinik 24 Jam (Area Kampus) adalah Praktikum ${todayClinicModuleName} bersama dr. Karin (07:00–12:59, tepat waktu ≤ 08:15).`
          : `Jadwal kuliah Senin–Kamis mulai jam 08:00 dengan toleransi keterlambatan sampai 08:15. Masuk ke Gedung Kampus → ${roomLabel}.`,
      targetLocation: targetRoom,
      quickAction: 'open_sanajek',
      quickActionLabel: targetRoom === 'klinik' ? 'Ke Area Kampus / Klinik' : 'Ke Kampus (Sanajek)',
    };
  }

  // 6. Active story objective (early onboarding & story chapters)
  if (state.activeObjective) {
    if (state.activeObjective === 'Ke Kos Bu Retno (belakang kampus)') {
      const shortLabel =
        state.location === 'area_kampus'
          ? 'Ke Kos Bu Retno (ikuti Gang Kosan ↗)'
          : state.location === 'gang_kos'
            ? 'Temui Bu Retno di depan Kos Bu Retno'
            : 'Tujuan: Ke Kos Bu Retno (belakang kampus)';
      return {
        urgency: 'primary',
        shortLabel,
        detailTitle: 'Menuju Kos Bu Retno',
        detailBody:
          'Ikuti jalan dari Area Kampus ke arah Gang Kosan (kanan atas), lalu temui Bu Retno di depan pagar kos untuk menerima kunci kamarmu.',
        targetLocation: 'gang_kos',
        quickAction: 'open_peta',
        quickActionLabel: 'Lihat Peta Kota',
      };
    }

    if (state.activeObjective === 'Keluar kosan dan berangkat kuliah ke Kampus') {
      const shortLabel =
        state.location === 'kos_tier1'
          ? 'Keluar kamar kosan (Pintu Keluar ↘)'
          : state.location === 'gang_kos'
            ? 'Ke Kampus (ikuti jalan Area Kampus ↙)'
            : state.location === 'area_kampus'
              ? `Masuk Gedung Kampus → ${roomLabel}`
              : state.location === targetRoom
                ? actionHint
                : `Berangkat kuliah ke ${roomLabel}`;
      return {
        urgency: 'primary',
        shortLabel,
        detailTitle: 'Hari Pertama Kuliah!',
        detailBody: `Keluar dari kamar kos menuju Gang Kosan, ikuti jalan ke Area Kampus, lalu masuk ke Gedung Kampus dan temukan ${roomLabel}.`,
        targetLocation: targetRoom,
        quickAction: 'open_peta',
        quickActionLabel: 'Lihat Peta Kota',
      };
    }

    if (state.activeObjective.includes('Klinik 24 Jam')) {
      const isClinicScheduleDay = state.dayOfWeek >= 2 && state.dayOfWeek <= 4;
      if (isClinicScheduleDay && !state.attendedClassToday && state.hour < 13) {
        const inClinic = state.location === 'klinik';
        return {
          urgency: 'primary',
          shortLabel: inClinic
            ? `Temui dr. Karin · Praktikum ${todayClinicModuleName}`
            : `Ke Klinik 24 Jam · Praktikum ${todayClinicModuleName}`,
          detailTitle: `Praktikum ${todayClinicModuleName} di Klinik 24 Jam`,
          detailBody: inClinic
            ? `Kamu sudah di Klinik 24 Jam! Dekati dr. Karin atau Meja Klinik untuk memulai sesi Praktikum Wajib hari ini (${todayClinicModuleName}).`
            : `Jadwal Selasa–Kamis adalah Praktikum Wajib di Klinik 24 Jam (Area Kampus, sebelah gedung kampus) bersama dr. Karin pukul 07:00–12:59.`,
          targetLocation: 'klinik',
          quickAction: inClinic ? undefined : 'open_sanajek',
          quickActionLabel: inClinic ? undefined : 'Ke Area Kampus / Klinik',
        };
      }
      // Legacy save guard: on Monday / outside scheduled Tue–Thu clinic hours, fall through to normal guidance.
    } else {
      return {
        urgency: 'primary',
        shortLabel: `Tujuan: ${state.activeObjective}`,
        detailTitle: 'Tujuan Aktif',
        detailBody: state.activeObjective,
        quickAction: 'open_peta',
        quickActionLabel: 'Lihat Peta Kota',
      };
    }
  }

  // 7. Classroom first-time nudge if already inside classroom
  if (
    !state.graduated &&
    state.location === targetRoom &&
    !state.attendedClassToday &&
    isClassDay
  ) {
    return {
      urgency: 'primary',
      shortLabel: actionHint,
      detailTitle: 'Ikuti Kelas Hari Ini',
      detailBody: `Dekati area praktik di ${roomLabel} dan ketuk tombol aksi untuk memulai sesi perkuliahan.`,
      targetLocation: targetRoom,
    };
  }

  // 8. Kos curfew reminder
  const curfewHour = getKosCurfewHour(state.kosTier);
  if (curfewHour !== null && state.hour >= curfewHour - 1 && !isInsideActiveKos(state.location, state.kosTier)) {
    return {
      urgency: 'urgent',
      shortLabel: `Jam malam ${curfewHour}:00! Segera pulang ke kos`,
      detailTitle: 'Mendekati Jam Malam Kos',
      detailBody: `Gerbang kosmu dikunci jam ${curfewHour}:00 malam. Segera pulang sebelum kemalaman dan mengantuk di jalan!`,
      targetLocation: kosRoom,
      quickAction: 'open_sanajek',
      quickActionLabel: 'Pulang Naik Sanajek',
    };
  }

  // 9. Smart routine guidance (keeps new players oriented even after Day 1!)
  if (!state.graduated && isClassDay && !state.attendedClassToday && state.hour < 8) {
    return {
      urgency: 'info',
      shortLabel:
        targetRoom === 'klinik'
          ? `Pagi ini Praktikum ${todayClinicModuleName} 08:00 · Siap-siap ke Klinik 24 Jam`
          : 'Pagi ini ada kuliah 08:00 · Siap-siap ke Kampus',
      detailTitle:
        targetRoom === 'klinik'
          ? `Jadwal Praktikum Pagi Ini (${todayClinicModuleName})`
          : 'Jadwal Kuliah Pagi Ini',
      detailBody:
        targetRoom === 'klinik'
          ? `Kamu bisa mandi, beresin kamar, atau sarapan dulu sebelum berangkat ke Klinik 24 Jam (Area Kampus) untuk praktikum bersama dr. Karin pukul 08:00.`
          : `Kamu bisa mandi, beresin kamar, atau sarapan dulu sebelum berangkat ke ${roomLabel} pukul 08:00.`,
      targetLocation: targetRoom,
      quickAction: 'open_peta',
      quickActionLabel: 'Buka Peta Kota',
    };
  }

  if (
    !state.graduated &&
    state.weeklyAssignmentTitle &&
    !state.weeklyAssignmentCompleted &&
    (state.weeklyAssignmentProgress || 0) < 100
  ) {
    return {
      urgency: 'info',
      shortLabel: `Tugas kuliah (${state.weeklyAssignmentProgress || 0}%) · Kerjakan di Meja Kos`,
      detailTitle: state.weeklyAssignmentTitle,
      detailBody:
        'Dekati Meja Belajar di kamar kos untuk mencicil tugas mingguan sebelum akhir pekan supaya IPK-mu tetap tinggi.',
      targetLocation: kosRoom,
      quickAction: 'open_peta',
      quickActionLabel: 'Buka Peta Kota',
    };
  }

  if (
    !state.graduated &&
    state.thesisStage &&
    state.thesisStage !== 'locked' &&
    state.thesisStage !== 'selesai'
  ) {
    return {
      urgency: 'info',
      shortLabel: `Progres Skripsi (${state.thesisProgress || 0}%) · Kerjakan di Meja / Kampus`,
      detailTitle: 'Garap Skripsi Semester Akhir',
      detailBody:
        'Lanjutkan penyusunan skripsi di Meja Belajar kamar kos atau bimbingan di Kampus supaya cepat siap sidang!',
      targetLocation: kosRoom,
    };
  }

  if (state.graduated && state.dayOfWeek <= 5 && !state.workedToday && state.hour < 18) {
    return {
      urgency: 'info',
      shortLabel: 'Hari kerja · Masuk shift di Nawa Corp',
      detailTitle: 'Waktunya Bekerja di Nawa Corp',
      detailBody:
        'Masuk Gedung Nawa Corp lalu ke Ruang Kerja untuk menuntaskan shift harianmu dan mengumpulkan gaji Jumat.',
      targetLocation: 'kantor_workspace',
      quickAction: 'open_sanajek',
      quickActionLabel: 'Ke Nawa Corp (Sanajek)',
    };
  }

  if (state.money < 65000 && !state.workedToday && state.hour >= 8 && state.hour < 20) {
    return {
      urgency: 'info',
      shortLabel: 'Saldo menipis · Kerja part-time di Warkop / Kafe',
      detailTitle: 'Cari Penghasilan Tambahan',
      detailBody:
        'Saldo dompetmu mulai tipis. Kamu bisa kerja paruh waktu di Warkop Bang Den, Kafe Kopi Senja, atau narik Sanajek lewat HP!',
      targetLocation: 'warkop',
      quickAction: 'open_sanajek',
      quickActionLabel: 'Buka Sanajek',
    };
  }

  if (state.hour >= 21) {
    return {
      urgency: 'chill',
      shortLabel: 'Malam makin larut · Istirahat di kasur kos',
      detailTitle: 'Waktunya Istirahat',
      detailBody:
        'Tidur cukup di kamar kos memulihkan Energi penuh untuk aktivitas besok pagi. Jangan begadang sampai pingsan!',
      targetLocation: kosRoom,
      quickAction: 'open_peta',
      quickActionLabel: 'Buka Peta Kota',
    };
  }

  return {
    urgency: 'chill',
    shortLabel: 'Jelajahi kota, ngobrol warga, atau cek Misi Harian',
    detailTitle: 'Waktu Luang di Kota Nawasena',
    detailBody:
      'Gunakan waktu bebas untuk bersosialisasi, membeli hadiah di toko-toko sekitar untuk menebak kesukaan warga, kerja part-time, atau upgrade kamarmu di KosMart.',
    quickAction: 'open_peta',
    quickActionLabel: 'Lihat Peta Kota',
  };
}

export function ObjectiveGuideBar({
  state,
  phoneTutorialActive,
  open,
  onOpenChange,
  onQuickAction,
}: Props) {
  const [activeTab, setActiveTab] = useState<'tujuan' | 'tips'>('tujuan');
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const guidance = useMemo(
    () => computeSmartGuidance(state, phoneTutorialActive),
    [state, phoneTutorialActive]
  );

  const routeSteps = useMemo(() => {
    if (!guidance.targetLocation) return [];
    return getRouteSteps(state.location, guidance.targetLocation);
  }, [state.location, guidance.targetLocation]);

  // Beginner onboarding checklist tracked automatically from real GameState
  const starterSteps = useMemo(() => {
    const hasDiscoveredGift = Object.values(state.discoveredFavoriteGifts || {}).some(
      (arr) => arr.length > 0
    );
    const hasWorkedOnce =
      Boolean(state.hasWorkedOnce) ||
      (state.totalPartTimeShifts || 0) > 0 ||
      (state.totalOjolTrips || 0) > 0 ||
      Boolean(state.currentJobId) ||
      state.workedToday ||
      state.careerTotalShifts > 0 ||
      (state.ojolTripsToday || 0) > 0 ||
      (state.workedJobIdsToday || []).length > 0 ||
      state.dailyGoals.some((g) => g.kind === 'work' && g.completed);

    return [
      {
        id: 'phone',
        label: 'Baca pesan Ayah di HP (Wasap)',
        done: Boolean(state.hasCompletedPhoneTutorial),
      },
      {
        id: 'kos',
        label: 'Kenalan dengan Bu Retno & masuk kamar kos',
        done: state.metNpcs.includes('bu_retno'),
      },
      {
        id: 'class',
        label: 'Ikuti kelas kuliah pertamamu di Kampus',
        done: state.classesAttended >= 1 || state.graduated,
      },
      {
        id: 'social',
        label: 'Berkenalan dengan minimal 3 warga Nawasena',
        done: state.metNpcs.length >= 3,
      },
      {
        id: 'work',
        label: 'Coba kerja part-time atau narik Sanajek',
        done: hasWorkedOnce,
      },
      {
        id: 'gift',
        label: 'Temukan 1 hadiah favorit warga (muncul di Kontak)',
        done: hasDiscoveredGift,
      },
    ];
  }, [state]);

  const starterDoneCount = starterSteps.filter((s) => s.done).length;
  const allStarterDone = starterDoneCount === starterSteps.length;

  const toggleCollapsed = () => {
    soundFX.tap();
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const pillToneClasses =
    guidance.urgency === 'urgent'
      ? 'bg-[#A63424]/92 border-[#FFB8AA]/80 text-[#FFF7F5]'
      : guidance.urgency === 'primary'
        ? 'bg-[#2C5B46]/92 border-[#9DE6BC]/75 text-[#EEFFF5]'
        : guidance.urgency === 'info'
          ? 'bg-[#463022]/88 border-[#F0C882]/65 text-[#FFF5E2]'
          : 'bg-[#3D2A1E]/82 border-[#C9A77F]/50 text-[#F6E6CF]';

  const modalPortal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Panduan dan Arah Tujuan"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) {
                soundFX.tap();
                onOpenChange(false);
              }
            }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-[#1A120E]/65 backdrop-blur-[2px]"
          >
            <div className="w-full max-w-md max-h-[82dvh] flex flex-col overflow-hidden rounded-2xl bg-[#FBF4E7] border-2 border-[#6D4832] shadow-2xl text-[#4A3123]">
              {/* Header */}
              <div className="px-3.5 py-2.5 bg-[#5D3D2A] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Compass className="w-4 h-4 text-[#F8D38C] shrink-0" />
                  <span className="font-display font-bold text-sm truncate">
                    Panduan &amp; Arah Tujuan
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    onOpenChange(false);
                  }}
                  aria-label="Tutup Panduan"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-[#FFF8EC] text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <span>Tutup</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Segmented Tabs */}
              <div className="px-3 pt-2.5 pb-2 bg-[#F3E6D1] border-b border-[#4A3123]/12 flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setActiveTab('tujuan');
                  }}
                  className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                    activeTab === 'tujuan'
                      ? 'bg-[#5D3D2A] text-[#FFF8EC] shadow-sm'
                      : 'bg-[#FFFDF8] text-[#6B4A35] border border-[#4A3123]/12 hover:bg-[#FAF0DF]'
                  }`}
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Tujuan &amp; Rute
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    setActiveTab('tips');
                  }}
                  className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                    activeTab === 'tips'
                      ? 'bg-[#5D3D2A] text-[#FFF8EC] shadow-sm'
                      : 'bg-[#FFFDF8] text-[#6B4A35] border border-[#4A3123]/12 hover:bg-[#FAF0DF]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Tips Anak Kos
                </button>
              </div>

              {/* Scrollable Content (strict 1-column mobile-friendly flow) */}
              <div className="flex-1 overflow-y-auto cozy-scroll p-3.5 space-y-3">
                {activeTab === 'tujuan' ? (
                  <>
                    {/* Current Priority Goal Card */}
                    <div
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        guidance.urgency === 'urgent'
                          ? 'bg-[#FFF1EE] border-[#D96B58]'
                          : guidance.urgency === 'primary'
                            ? 'bg-[#EEF8F1] border-[#4E7A5B]/55'
                            : 'bg-[#FFFDF8] border-[#6D4832]/25'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            guidance.urgency === 'urgent'
                              ? 'bg-[#C94B38] text-white'
                              : guidance.urgency === 'primary'
                                ? 'bg-[#3F7A53] text-white'
                                : 'bg-[#6D4832] text-[#FCE277]'
                          }`}
                        >
                          {guidance.urgency === 'urgent' ? (
                            <AlertTriangle className="w-4.5 h-4.5" />
                          ) : (
                            <Compass className="w-4.5 h-4.5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#8C5D3F]">
                            Langkah Disarankan Sekarang
                          </p>
                          <h3 className="font-display font-bold text-sm text-[#3E2414] leading-snug mt-0.5">
                            {guidance.detailTitle}
                          </h3>
                          <p className="text-xs text-[#6B4A35] leading-relaxed mt-1">
                            {guidance.detailBody}
                          </p>
                        </div>
                      </div>

                      {/* Turn-by-turn route from player's current location */}
                      {routeSteps.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-white/75 border border-[#4A3123]/12 space-y-1.5">
                          <p className="text-[10.5px] font-extrabold text-[#5D3D2A] flex items-center gap-1.5">
                            <Navigation className="w-3.5 h-3.5 text-[#C96A2B]" />
                            Rute dari {LOCATIONS[state.location]?.name || 'lokasimu'}:
                          </p>
                          <ol className="space-y-1">
                            {routeSteps.map((step, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2 text-xs text-[#4A3123] leading-snug"
                              >
                                <span className="w-4 h-4 rounded-full bg-[#EFE0C7] text-[#6D4832] text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {/* 1-Tap Quick Action Buttons */}
                      <div className="flex flex-wrap gap-2 pt-0.5">
                        {guidance.quickAction && guidance.quickActionLabel && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              onOpenChange(false);
                              onQuickAction(guidance.quickAction!);
                            }}
                            className="flex-1 min-w-[140px] min-h-[44px] px-3.5 py-2 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] active:scale-[0.98] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all"
                          >
                            {guidance.quickAction === 'open_bag' ? (
                              <Backpack className="w-4 h-4 shrink-0" />
                            ) : guidance.quickAction === 'open_wasap' ? (
                              <MessageCircle className="w-4 h-4 shrink-0" />
                            ) : guidance.quickAction === 'open_dompet' ||
                              guidance.quickAction === 'open_dompet_kuota' ? (
                              <Wallet className="w-4 h-4 shrink-0" />
                            ) : guidance.quickAction === 'open_peta' ? (
                              <MapIcon className="w-4 h-4 shrink-0" />
                            ) : (
                              <Smartphone className="w-4 h-4 shrink-0" />
                            )}
                            <span>{guidance.quickActionLabel}</span>
                          </button>
                        )}
                        {guidance.quickAction !== 'open_peta' && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              onOpenChange(false);
                              onQuickAction('open_peta');
                            }}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EFE0C7] hover:bg-[#E5D1B0] active:scale-[0.98] text-[#4A3123] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all"
                          >
                            <MapIcon className="w-4 h-4 shrink-0 text-[#8A5636]" />
                            <span>Peta Kota</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Beginner Onboarding Checklist */}
                    <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#4A3123]/12 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-[#C96B36] shrink-0" />
                          <h4 className="font-display font-bold text-xs text-[#3E2414]">
                            Checklist Awal Anak Kos
                          </h4>
                        </div>
                        <span className="text-[11px] font-extrabold text-[#5D3D2A] tabular-nums">
                          {starterDoneCount}/{starterSteps.length}
                        </span>
                      </div>

                      {/* Slim progress bar */}
                      <div className="h-1.5 w-full rounded-full bg-[#EADBC3] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#4E7A5B] transition-all duration-300"
                          style={{
                            width: `${Math.round((starterDoneCount / starterSteps.length) * 100)}%`,
                          }}
                        />
                      </div>

                      {allStarterDone ? (
                        <p className="text-xs text-[#3D6E4C] font-semibold leading-relaxed">
                          Mantap! Semua langkah dasar anak kos sudah beres. Sekarang bebas kejar IPK, upgrade kamar kos, atau cari hadiah kesukaan warga!
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {starterSteps.map((step) => (
                            <li
                              key={step.id}
                              className={`flex items-start gap-2 text-xs leading-snug ${
                                step.done ? 'text-[#6A8470] line-through' : 'text-[#4A3123] font-medium'
                              }`}
                            >
                              {step.done ? (
                                <CheckCircle2 className="w-4 h-4 text-[#4E7A5B] shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-4 h-4 text-[#B99672] shrink-0 mt-0.5" />
                              )}
                              <span>{step.label}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <TipCard
                      icon={<Clock className="w-4 h-4 text-[#C96A2B]" />}
                      title="Jadwal Kuliah & Jam Malam"
                      body="Kuliah berjalan Senin–Kamis jam 08:00 (toleransi telat sampai 08:15). Kos Bu Retno punya jam malam 22:00 — upgrade ke Kos Ci Popon atau The Cave untuk jam pulang lebih bebas."
                    />
                    <TipCard
                      icon={<Lightbulb className="w-4 h-4 text-[#C98A2B]" />}
                      title="Belanja Hadiah & Rahasia Kontak"
                      body="Hadiah dijual di toko fisik sekitar kota: Warkop Bang Den, Warung Madura, Kafe Kopi Senja, Ruko Fotokopi, dan Pasar Nawasena. Kesukaan warga disembunyikan sebagai ??? di Wasap → Kontak dan terbuka begitu kamu memberikannya!"
                    />
                    <TipCard
                      icon={<Backpack className="w-4 h-4 text-[#4E7A5B]" />}
                      title="Kelola Tas, Kulkas & KosMart"
                      body="Makanan dan hadiah masuk ke Tas (tekan tombol Tas di bawah). Simpan makanan berlebih di Kulkas Kos, dan upgrade kapasitas Tas atau beli Outfit & Furnitur lewat aplikasi KosMart di HP."
                    />
                    <TipCard
                      icon={<Wallet className="w-4 h-4 text-[#3D6E8C]" />}
                      title="Hemat Kuota, Token & Energi"
                      body="Manfaatkan WiFi gratis di Kafe atau Kos Tier 2+. Pantau ikon Kuota & Token di pojok kanan atas HUD — ketuk langsung untuk isi ulang cepat lewat Dompet HP."
                    />
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {modalPortal}
      <div className="sak-hud-guide-row flex items-center gap-1 px-0.5">
        {collapsed ? (
          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onOpenChange(true);
              }}
              aria-label="Buka Panduan Tujuan"
              className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-xl border text-[10.5px] font-extrabold shadow-sm active:scale-95 transition-all ${pillToneClasses} ${
                guidance.urgency === 'urgent' ? 'animate-pulse' : ''
              }`}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Panduan</span>
              {guidance.urgency === 'urgent' && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFE29A]" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Tampilkan bar panduan"
              aria-label="Tampilkan bar panduan"
              className="w-8 h-8 rounded-xl bg-[#3D2A1E]/75 hover:bg-[#3D2A1E]/95 border border-[#C9A77F]/40 text-[#EED9BD] flex items-center justify-center shrink-0 active:scale-95 transition-all"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-center gap-1 max-w-full min-w-0">
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onOpenChange(true);
              }}
              aria-label={`Panduan tujuan: ${guidance.shortLabel}`}
              className={`group flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-xl border text-[10.5px] font-bold shadow-sm active:scale-[0.99] transition-all max-w-[calc(100vw-68px)] sm:max-w-[350px] min-w-0 ${pillToneClasses}`}
            >
              {guidance.urgency === 'urgent' ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#FFE29A]" />
              ) : (
                <Compass className="w-3.5 h-3.5 shrink-0 text-[#F8D38C]" />
              )}
              <span className="truncate">{guidance.shortLabel}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              title="Sembunyikan bar panduan"
              aria-label="Sembunyikan bar panduan"
              className="w-8 h-8 rounded-xl bg-[#3D2A1E]/75 hover:bg-[#3D2A1E]/95 border border-[#C9A77F]/40 text-[#EED9BD] flex items-center justify-center shrink-0 active:scale-95 transition-all"
            >
              <ChevronDown className="w-3.5 h-3.5 rotate-180" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function TipCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/12 flex items-start gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-[#F5E8D3] flex items-center justify-center shrink-0 mt-0.5">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="font-display font-bold text-xs text-[#3E2414]">{title}</h4>
        <p className="text-[11.5px] text-[#6B4A35] leading-relaxed mt-0.5">{body}</p>
      </div>
    </div>
  );
}
