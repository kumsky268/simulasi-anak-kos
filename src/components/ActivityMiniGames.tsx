import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  Coffee,
  FastForward,
  Laptop,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import {
  gameStore,
  getCurrentOfficeSession,
  getSeniCareerRank,
  type MiniGamePerformance,
} from '../game/state/GameStore';
import type { GameState, JobConfig } from '../game/types';
import {
  pickDailyVariant,
  pickWorkVariant,
  SENI_VARIANTS,
  TATA_BOGA_VARIANTS,
  type DifficultyTier,
} from '../game/data/majorMiniGameDifficulty';
import { getMajorDef } from '../game/data/majors';
import { BaristaMiniGame } from './BaristaMiniGame';
import { KafeKopiSenjaMiniGame } from './KafeKopiSenjaMiniGame';
import { KantinNawaMiniGame } from './KantinNawaMiniGame';
import { KuliahITMiniGame } from './KuliahITMiniGame';
import { MiniGameTutorialGate, type MiniGameTutorialId } from './MiniGameTutorialGate';
import {
  isOfficeBonusDesignEngine,
  resolveOfficeContentPack,
} from '../game/data/officeMiniGames';
import { OfficeMiniGames } from './OfficeMiniGames';
import { SeniMiniGame } from './SeniMiniGame';
import { TataBogaMiniGame } from './TataBogaMiniGame';
import { WarkopMiniGame } from './WarkopMiniGame';

export type MiniGameRequest =
  | { kind: 'class' }
  | { kind: 'remedial'; slotIndex: number }
  | { kind: 'study'; laptopName: string }
  | { kind: 'work'; job: JobConfig; venue?: 'kantin' | 'kafe' | 'remote' }
  | null;

interface Props {
  request: MiniGameRequest;
  state: GameState;
  onComplete: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}


interface DrinkOrder {
  name: string;
  customer: string;
  steps: string[];
}

const CAFE_ORDERS: DrinkOrder[] = [
  { name: 'Es Kopi Susu Aren', customer: 'Pelanggan Pagi', steps: ['Espresso', 'Susu', 'Gula Aren'] },
  { name: 'Es Americano', customer: 'Mahasiswa Skripsi', steps: ['Espresso', 'Air', 'Es Batu'] },
  { name: 'Matcha Latte Dingin', customer: 'Pengunjung Kafe', steps: ['Matcha', 'Susu', 'Es Batu'] },
  { name: 'Cokelat Susu Hangat', customer: 'Tamu Sore', steps: ['Cokelat', 'Susu', 'Air'] },
  { name: 'Es Matcha Aren', customer: 'Pekerja Remote', steps: ['Matcha', 'Gula Aren', 'Es Batu'] },
];

const CAFE_INGREDIENTS = ['Espresso', 'Susu', 'Gula Aren', 'Es Batu', 'Matcha', 'Cokelat', 'Air'];

const WARKOP_ORDERS: DrinkOrder[] = [
  { name: 'Indomie Telor Pedas', customer: 'Anak Kos Lapar', steps: ['Mi Instan', 'Telur', 'Sambal'] },
  { name: 'Es Teh Manis', customer: 'Abang Ojol', steps: ['Teh', 'Gula', 'Es Batu'] },
  { name: 'Roti Bakar Keju Cokelat', customer: 'Tamu Nongkrong', steps: ['Roti', 'Keju', 'Cokelat'] },
  { name: 'Kopi Hitam Gula', customer: 'Begadang Tugas', steps: ['Kopi', 'Gula', 'Air Panas'] },
  { name: 'Teh Tarik Panas', customer: 'Warga Gang', steps: ['Teh', 'Susu', 'Air Panas'] },
];

const WARKOP_INGREDIENTS = ['Mi Instan', 'Telur', 'Sambal', 'Teh', 'Kopi', 'Gula', 'Es Batu', 'Air Panas', 'Roti', 'Keju', 'Cokelat', 'Susu'];

interface ClientBrief {
  client: string;
  request: string;
  options: string[];
  answerIdx: number;
}

const REMOTE_BRIEFS: ClientBrief[] = [
  {
    client: 'UMKM Kopi Lokal',
    request: 'Promo weekend kurang menarik di Instagram & katalog harga belum rapi untuk mobile.',
    options: [
      'Desain Feed IG & Katalog Visual',
      'Migrasi Server Database SQL',
      'Optimasi Query Index Backend',
    ],
    answerIdx: 0,
  },
  {
    client: 'Startup Edukasi',
    request: 'Banyak user batal bayar di halaman checkout mobile karena tombol pembayaran membingungkan.',
    options: [
      'Redesign Alur UI/UX Checkout',
      'Setup Firewall & Enkripsi SSH',
      'Buat Laporan Pajak Triwulan',
    ],
    answerIdx: 0,
  },
  {
    client: 'Kafe Kopi Senja',
    request: 'Pemilik ingin pantau margin harian & menu terlaris agar pembelian stok biji kopi efisien.',
    options: [
      'Dashboard Penjualan & HPP',
      'Desain Stiker Cup & Banner',
      'Konfigurasi Router Wi-Fi Tamu',
    ],
    answerIdx: 0,
  },
  {
    client: 'Brand Fashion Kampus',
    request: 'Halaman rilis jaket varsity sering lemot dibuka di HP saat trafik promo naik drastis.',
    options: [
      'Optimasi Landing Page Mobile',
      'Susun SOP Shift Kasir Toko',
      'Buat Slide Presentasi Investor',
    ],
    answerIdx: 0,
  },
  {
    client: 'Partner Bisnis Gustavo',
    request: 'Butuh ringkasan proyeksi kas & model bisnis dalam 8 slide tajam untuk rapat investor.',
    options: [
      'Pitch Deck & Proyeksi Kas',
      'Debugging CSS Animasi Navbar',
      'Riset Keyword SEO Blog Artikel',
    ],
    answerIdx: 0,
  },
  {
    client: 'Aplikasi Kosan Pintar',
    request: 'Password akun penyewa masih tersimpan polos di database dan rawan bocor.',
    options: [
      'Implementasi Hash & Otentikasi 2FA',
      'Ganti Palet Warna Landing Page',
      'Tambah Filter Pencarian Harga',
    ],
    answerIdx: 0,
  },
  {
    client: 'Toko Buku Digital',
    request: 'Pencarian judul buku memakan waktu 6 detik setiap kali katalog di atas 100 ribu baris.',
    options: [
      'Indexing & Optimasi Query DB',
      'Buat Konten Reels Testimoni',
      'Redesign Ikon Keranjang Belanja',
    ],
    answerIdx: 0,
  },
];

const STUDY_GOOD_TOKENS = ['Riset', 'Slide', 'Coding', 'Outline', 'Referensi', 'Grafik', 'Revisi', 'Debug'];
const STUDY_BAD_TOKENS = ['Scroll HP', 'Mabar', 'Ngantuk', 'Rebahan', 'Nonton'];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function ResultCard({
  title,
  grade,
  scoreLabel,
  bonusHint,
  onClaim,
}: {
  title: string;
  grade: 'A' | 'B' | 'C';
  scoreLabel: string;
  bonusHint: string;
  onClaim: () => void;
}) {
  const badgeStyle =
    grade === 'A'
      ? 'bg-[#4E7A5B] text-white'
      : grade === 'B'
        ? 'bg-[#C96B36] text-white'
        : 'bg-[#8E6D55] text-white';
  const gradeName =
    grade === 'A' ? 'Sempurna!' : grade === 'B' ? 'Mantap!' : 'Selesai Standar';

  return (
    <div className="sak-mg-result-split p-5 text-center space-y-4">
      <div className="sak-mg-result-col space-y-3 items-center">
        <div className="sak-mg-result-icon inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#F8E2C2] border-2 border-[#C96B36] shadow-sm">
          <Award className="w-8 h-8 text-[#C96B36]" />
        </div>
        <div>
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${badgeStyle}`}>
            Nilai {grade} · {gradeName}
          </span>
          <h3 className="font-display font-bold text-lg text-[#4A3123] mt-2">{title}</h3>
          <p className="text-xs font-semibold text-[#7A543E] mt-0.5">{scoreLabel}</p>
        </div>
      </div>
      <div className="sak-mg-result-col space-y-3">
        <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 text-xs font-semibold text-[#4E7A5B]">
          {bonusHint}
        </div>
        <button
          type="button"
          onClick={onClaim}
          className="sak-mg-cta-btn w-full py-3 rounded-xl bg-[#C96B36] hover:bg-[#B45C2B] active:scale-[0.98] text-white font-display font-bold text-sm shadow-md flex items-center justify-center gap-1.5 transition-all"
        >
          <Sparkles className="w-4 h-4" />
          Ambil Hasil & Lanjutkan
        </button>
      </div>
    </div>
  );
}


// ============================================================================
// 2. MINI-GAME BELAJAR / NUGAS: SPRINT KETIK TUGAS (Grid 3x3, Mode Cepat)
// ============================================================================
function StudyMiniGame({
  laptopName,
  onFinish,
  onSkip,
}: {
  laptopName: string;
  onFinish: (perf: MiniGamePerformance) => void;
  onSkip: () => void;
}) {
  const TARGET_GOAL = 12;
  const [timeLeft, setTimeLeft] = useState(24);
  const [hits, setHits] = useState(0);
  const [combo, setCombo] = useState(0);
  const [penaltyFlash, setPenaltyFlash] = useState(false);

  const buildBoard = () => {
    const picks = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const goodIdx = picks[0];
    const badIndices = [picks[1], picks[2]];
    const badLabels = shuffleArray(STUDY_BAD_TOKENS).slice(0, 2);
    return {
      goodIdx,
      goodLabel: STUDY_GOOD_TOKENS[Math.floor(Math.random() * STUDY_GOOD_TOKENS.length)],
      badIndices,
      badLabels,
    };
  };

  const [board, setBoard] = useState(buildBoard);
  const [done, setDone] = useState(false);

  const rerollBoard = () => setBoard(buildBoard());

  useEffect(() => {
    if (done) return;
    if (timeLeft <= 0 || hits >= TARGET_GOAL) {
      setDone(true);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [timeLeft, hits, done]);

  // Gently shifting tiles that accelerate slightly as progress climbs
  useEffect(() => {
    if (done) return;
    const shiftMs = Math.max(960, 1520 - hits * 35);
    const timer = window.setInterval(rerollBoard, shiftMs);
    return () => window.clearInterval(timer);
  }, [done, hits]);

  const tapCell = (cellIdx: number) => {
    if (done) return;
    if (cellIdx === board.goodIdx) {
      soundFX.typeKey();
      const nextHits = hits + 1;
      setHits(nextHits);
      setCombo((c) => c + 1);
      if (nextHits >= TARGET_GOAL) {
        soundFX.coin();
        setDone(true);
      } else {
        rerollBoard();
      }
    } else if (board.badIndices.includes(cellIdx)) {
      soundFX.errorBuzz();
      setCombo(0);
      setHits((h) => Math.max(0, h - 1));
      setTimeLeft((s) => Math.max(0, s - 1));
      setPenaltyFlash(true);
      window.setTimeout(() => setPenaltyFlash(false), 360);
      rerollBoard();
    }
  };

  if (done) {
    const grade: 'A' | 'B' | 'C' = hits >= 11 ? 'A' : hits >= 7 ? 'B' : 'C';
    const bonusHint =
      grade === 'A'
        ? 'Super Produktif! Bonus Freelance +Rp35.000 · Mood +8'
        : grade === 'B'
          ? 'Tepat Waktu! Bonus Freelance +Rp15.000 · Mood +3'
          : 'Tugas selesai dengan hasil standar.';
    return (
      <ResultCard
        title={`Nugas di ${laptopName}`}
        grade={grade}
        scoreLabel={`Terselesaikan ${hits}/${TARGET_GOAL} modul tugas`}
        bonusHint={bonusHint}
        onClaim={() => onFinish({ grade, scoreLabel: `${hits}/${TARGET_GOAL} modul` })}
      />
    );
  }

  return (
    <div className={`sak-mg-activity-split p-4 space-y-3 ${penaltyFlash ? 'animate-barista-shake' : ''}`}>
      <div className="sak-mg-result-col space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#6D4832]">
          <span>
            Target: {hits}/{TARGET_GOAL} {combo >= 3 ? `· Kombo x${combo}` : ''}
          </span>
          <span
            className={`flex items-center gap-1 tabular-nums ${
              penaltyFlash || timeLeft <= 5 ? 'text-[#D95C4C]' : 'text-[#C96B36]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {timeLeft}d {penaltyFlash ? '(-2d)' : ''}
          </span>
        </div>

        <p className="text-[11px] text-[#7A543E]">
          Tap kartu <strong className="text-[#3E7A50]">tugas hijau</strong> cepat! Hindari 2 gangguan{' '}
          <strong className="text-[#C44D3E]">merah</strong> (-2d &amp; -1 modul).
        </p>

        <button
          type="button"
          onClick={onSkip}
          className="sak-mg-skip-btn w-full py-1.5 text-[11px] font-semibold text-[#8B654E] hover:text-[#4A3123] flex items-center justify-center gap-1"
        >
          <FastForward className="w-3.5 h-3.5" />
          Lewati Cepat (Hasil Standar)
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }).map((_, i) => {
          const isGood = i === board.goodIdx;
          const badPos = board.badIndices.indexOf(i);
          const isBad = badPos !== -1;
          return (
            <button
              key={i}
              type="button"
              onClick={() => tapCell(i)}
              className={`sak-mg-study-tile h-16 rounded-xl border-2 font-bold text-xs flex flex-col items-center justify-center transition-all active:scale-95 ${
                isGood
                  ? 'bg-[#4E7A5B] border-[#355A40] text-white shadow-md'
                  : isBad
                    ? 'bg-[#D95C4C] border-[#A73E31] text-white'
                    : 'bg-[#F4E7D1] border-[#4A3123]/12 text-[#A78F7B]'
              }`}
            >
              {isGood ? (
                <>
                  <CheckCircle2 className="w-4 h-4 mb-0.5" />
                  <span>{board.goodLabel}</span>
                </>
              ) : isBad ? (
                <>
                  <XCircle className="w-4 h-4 mb-0.5" />
                  <span>{board.badLabels[badPos]}</span>
                </>
              ) : (
                <span>···</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 3A. MINI-GAME KERJA KAFE/WARKOP: RACIK PESANAN PELANGGAN (3 Order)
// ============================================================================
function ServingWorkMiniGame({
  job,
  onFinish,
  onSkip,
}: {
  job: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onSkip: () => void;
}) {
  const isWarkop = job.location === 'warkop';
  const orders = useMemo(
    () => shuffleArray(isWarkop ? WARKOP_ORDERS : CAFE_ORDERS).slice(0, 3),
    [isWarkop]
  );
  const allIngredients = isWarkop ? WARKOP_INGREDIENTS : CAFE_INGREDIENTS;

  const [orderIdx, setOrderIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [served, setServed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(24);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [done, setDone] = useState(false);

  const currentOrder = orders[orderIdx];
  const visibleButtons = useMemo(() => {
    if (!currentOrder) return [];
    const needed = new Set(currentOrder.steps);
    const distractors = shuffleArray(allIngredients.filter((x) => !needed.has(x))).slice(0, 3);
    return shuffleArray([...currentOrder.steps, ...distractors]);
  }, [currentOrder, allIngredients]);

  useEffect(() => {
    if (done) return;
    if (timeLeft <= 0) {
      setDone(true);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [timeLeft, done]);

  const handleIngredient = (ing: string) => {
    if (done || !currentOrder) return;
    const expected = currentOrder.steps[stepIdx];
    if (ing === expected) {
      soundFX.tap();
      if (stepIdx + 1 >= currentOrder.steps.length) {
        soundFX.coin();
        const nextServed = served + 1;
        setServed(nextServed);
        if (orderIdx + 1 >= orders.length) {
          setDone(true);
        } else {
          setOrderIdx((o) => o + 1);
          setStepIdx(0);
        }
      } else {
        setStepIdx((s) => s + 1);
      }
    } else {
      setWrongFlash(true);
      window.setTimeout(() => setWrongFlash(false), 260);
    }
  };

  if (done) {
    const grade: 'A' | 'B' | 'C' = served === 3 ? 'A' : served === 2 ? 'B' : 'C';
    const bonusHint =
      grade === 'A'
        ? 'Pelanggan Puas! Bonus Tip +35% Gaji · Mood +8'
        : grade === 'B'
          ? 'Shift Lancar! Bonus Tip +15% Gaji · Mood +3'
          : 'Shift selesai dengan gaji pokok.';
    return (
      <ResultCard
        title={job.name}
        grade={grade}
        scoreLabel={`Tersaji ${served} dari ${orders.length} pesanan`}
        bonusHint={bonusHint}
        onClaim={() => onFinish({ grade, scoreLabel: `${served}/${orders.length} pesanan` })}
      />
    );
  }

  return (
    <div className="sak-mg-activity-split p-4 space-y-3">
      <div className="sak-mg-result-col space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#6D4832]">
          <span>
            Pesanan {orderIdx + 1}/{orders.length} · {currentOrder.customer}
          </span>
          <span className="flex items-center gap-1 tabular-nums text-[#C96B36]">
            <Clock className="w-3.5 h-3.5" />
            {timeLeft}d
          </span>
        </div>

        {/* Order ticket */}
        <div
          className={`p-3 rounded-xl border-2 transition-colors ${
            wrongFlash
              ? 'bg-[#FCE4E1] border-[#D95C4C]'
              : 'bg-[#FFFDF8] border-[#C96B36]/45'
          }`}
        >
          <p className="font-display font-bold text-base text-[#4A3123]">{currentOrder.name}</p>
          <p className="text-[11px] text-[#7A543E] mt-0.5 mb-2">
            Tap bahan sesuai urutan resep:
          </p>
          <div className="flex items-center gap-1.5">
            {currentOrder.steps.map((step, i) => {
              const completed = i < stepIdx;
              const active = i === stepIdx;
              return (
                <div
                  key={`${step}_${i}`}
                  className={`flex-1 py-1.5 px-1.5 rounded-lg text-[10.5px] font-bold text-center border ${
                    completed
                      ? 'bg-[#4E7A5B] border-[#4E7A5B] text-white'
                      : active
                        ? 'bg-[#FCE277] border-[#C96B36] text-[#4A3123]'
                        : 'bg-[#F4E7D1] border-[#4A3123]/15 text-[#8B654E]'
                  }`}
                >
                  {i + 1}. {step}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="sak-mg-skip-btn w-full py-1.5 text-[11px] font-semibold text-[#8B654E] hover:text-[#4A3123] flex items-center justify-center gap-1"
        >
          <FastForward className="w-3.5 h-3.5" />
          Lewati Cepat (Gaji Pokok)
        </button>
      </div>

      {/* Ingredient tray */}
      <div className="grid grid-cols-3 gap-2">
        {visibleButtons.map((ing) => (
          <button
            key={ing}
            type="button"
            onClick={() => handleIngredient(ing)}
            className="py-3 px-2 rounded-xl bg-[#EFE0C7] hover:bg-[#F8E2C2] active:scale-95 border-2 border-[#4A3123]/20 text-xs font-bold text-[#4A3123] transition-transform"
          >
            {ing}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 3B. MINI-GAME KERJA PROYEK/REMOTE: SPRINT BRIEF KLIEN (5 Ronde Cepat)
// ============================================================================
function ProjectWorkMiniGame({
  job,
  onFinish,
  onSkip,
}: {
  job: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onSkip: () => void;
}) {
  const briefs = useMemo(
    () =>
      shuffleArray(REMOTE_BRIEFS)
        .slice(0, 5)
        .map((b) => {
          const correctText = b.options[b.answerIdx];
          const shuffled = shuffleArray(b.options);
          return {
            ...b,
            options: shuffled,
            answerIdx: shuffled.indexOf(correctText),
          };
        }),
    []
  );
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [timeLeft, setTimeLeft] = useState(28);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [done, setDone] = useState(false);

  const current = briefs[idx];

  useEffect(() => {
    if (done) return;
    if (timeLeft <= 0) {
      setDone(true);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [timeLeft, done]);

  const pickOption = (optIdx: number) => {
    if (done) return;
    if (optIdx === current.answerIdx) {
      soundFX.coin();
      setCorrect((c) => c + 1);
    } else {
      soundFX.errorBuzz();
      setTimeLeft((s) => Math.max(0, s - 1));
      setWrongFlash(true);
      window.setTimeout(() => setWrongFlash(false), 320);
    }
    if (idx + 1 >= briefs.length) {
      setDone(true);
    } else {
      setIdx((i) => i + 1);
    }
  };

  if (done) {
    const grade: 'A' | 'B' | 'C' = correct === briefs.length ? 'A' : correct >= 3 ? 'B' : 'C';
    const bonusHint =
      grade === 'A'
        ? 'Klien Terkesan! Bonus Proyek +35% · Mood +8'
        : grade === 'B'
          ? 'Eksekusi Rapi! Bonus Proyek +15% · Mood +3'
          : 'Proyek selesai dengan bayaran standar.';
    return (
      <ResultCard
        title={job.name}
        grade={grade}
        scoreLabel={`Tepat ${correct} dari ${briefs.length} brief klien`}
        bonusHint={bonusHint}
        onClaim={() => onFinish({ grade, scoreLabel: `${correct}/${briefs.length} brief` })}
      />
    );
  }

  return (
    <div className={`sak-mg-activity-split p-4 space-y-3 ${wrongFlash ? 'animate-barista-shake' : ''}`}>
      <div className="sak-mg-result-col space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#6D4832]">
          <span>
            Brief {idx + 1}/{briefs.length} · {current.client}
          </span>
          <span
            className={`flex items-center gap-1 tabular-nums ${
              wrongFlash || timeLeft <= 6 ? 'text-[#D95C4C]' : 'text-[#C96B36]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {timeLeft}d {wrongFlash ? '(-2d)' : ''}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#4A3123]/15 text-xs sm:text-sm font-semibold text-[#4A3123] leading-relaxed">
          &ldquo;{current.request}&rdquo;
        </div>

        <p className="text-[10.5px] font-semibold text-[#8B654E]">
          Salah pilih solusi akan mengurangi waktu -2 detik!
        </p>

        <button
          type="button"
          onClick={onSkip}
          className="sak-mg-skip-btn w-full py-1.5 text-[11px] font-semibold text-[#8B654E] hover:text-[#4A3123] flex items-center justify-center gap-1"
        >
          <FastForward className="w-3.5 h-3.5" />
          Lewati Cepat (Bayaran Standar)
        </button>
      </div>

      <div className="space-y-2">
        {current.options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            onClick={() => pickOption(i)}
            className="w-full p-2.5 sm:p-3 rounded-xl bg-[#EFE0C7] hover:bg-[#F8E2C2] active:scale-[0.98] border-2 border-[#4A3123]/20 text-left text-xs font-bold text-[#4A3123] transition-all"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ActivityMiniGames({ request, state, onComplete, onCancel }: Props) {
  if (!request) return null;

  if (request.kind === 'class' || request.kind === 'remedial') {
    const majorDef = getMajorDef(state.majorId);
    const slotSeed = request.kind === 'remedial' ? request.slotIndex : state.classesAttended;
    if (majorDef.classMiniGameKind === 'tata_boga') {
      const variant = pickDailyVariant(TATA_BOGA_VARIANTS, slotSeed);
      return (
        <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-3">
          <div className="sak-minigame-card w-full max-w-[460px] max-h-[95%] bg-[#FBEFE2] border-2 border-[#5A2A1B] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#5A2A1B] flex flex-col">
            <MiniGameTutorialGate
              tutorialId={`boga_${variant}` as MiniGameTutorialId}
              onCancel={onCancel}
            >
              <TataBogaMiniGame
                mode="kuliah"
                variant={variant}
                state={state}
                onFinish={onComplete}
                onCancel={onCancel}
              />
            </MiniGameTutorialGate>
          </div>
        </div>
      );
    }
    if (majorDef.classMiniGameKind === 'seni_desain') {
      const variant = pickDailyVariant(SENI_VARIANTS, slotSeed);
      return (
        <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-3">
          <div className="sak-minigame-card w-full max-w-[460px] max-h-[95%] bg-[#EEF1E4] border-2 border-[#3E3426] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#3E3426] flex flex-col">
            <MiniGameTutorialGate
              tutorialId={`seni_${variant}` as MiniGameTutorialId}
              onCancel={onCancel}
            >
              <SeniMiniGame
                mode="kuliah"
                variant={variant}
                state={state}
                onFinish={onComplete}
                onCancel={onCancel}
              />
            </MiniGameTutorialGate>
          </div>
        </div>
      );
    }
    const prefix = majorDef.quizTutorialPrefix ?? 'kuliah_it';
    const day = state.dayOfWeek;
    const modeSuffix =
      day === 1 ? 'debug' : day === 2 ? 'flowchart' : day === 3 ? 'cable' : 'notes';
    const tutId = `${prefix}_${modeSuffix}` as MiniGameTutorialId;
    return (
      <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-3">
        <div className="sak-minigame-card w-full max-w-[420px] max-h-[95%] bg-[#FBF4E7] border-2 border-[#4A2E1B] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#4A2E1B] flex flex-col">
          <MiniGameTutorialGate tutorialId={tutId} onCancel={onCancel}>
            <KuliahITMiniGame state={state} onFinish={onComplete} onCancel={onCancel} />
          </MiniGameTutorialGate>
        </div>
      </div>
    );
  }

  if (
    request.kind === 'work' &&
    request.job.id === 'boga_head_chef' &&
    request.venue === 'kantin'
  ) {
    return (
      <div className="sak-mg-overlay sak-kantin-overlay absolute inset-0 z-50 bg-[#231914]/80 backdrop-blur-[2px] flex items-center justify-center overflow-hidden">
        <div className="sak-kantin-shell text-[#3E2618]">
          <MiniGameTutorialGate
            tutorialId="boga_kantin_nawa"
            onCancel={onCancel}
            tipsClassName="sak-kantin-tips-btn"
          >
            <KantinNawaMiniGame
              state={state}
              job={request.job}
              onFinish={onComplete}
              onCancel={onCancel}
            />
          </MiniGameTutorialGate>
        </div>
      </div>
    );
  }

  if (
    request.kind === 'work' &&
    request.job.id === 'boga_head_chef' &&
    request.venue === 'kafe'
  ) {
    return (
      <div className="sak-mg-overlay sak-kafe-overlay absolute inset-0 z-50 bg-[#231914]/80 backdrop-blur-[2px] flex items-center justify-center overflow-hidden">
        <div className="sak-kafe-shell text-[#3B2316]">
          <MiniGameTutorialGate
            tutorialId="boga_kafe_senja"
            onCancel={onCancel}
            tipsClassName="sak-kantin-tips-btn"
          >
            <KafeKopiSenjaMiniGame
              state={state}
              job={request.job}
              mode="head_chef"
              onFinish={onComplete}
              onCancel={onCancel}
            />
          </MiniGameTutorialGate>
        </div>
      </div>
    );
  }

  if (request.kind === 'work' && request.job.id === 'boga_head_chef') {
    const jobSeed = state.totalDaysPlayed + 2;
    const variant = pickWorkVariant(
      TATA_BOGA_VARIANTS,
      state.lastWorkVariantByMajor?.tata_boga,
      jobSeed
    );
    return (
      <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-3">
        <div className="sak-minigame-card w-full max-w-[460px] max-h-[95%] bg-[#FBEFE2] border-2 border-[#5A2A1B] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#5A2A1B] flex flex-col">
          <MiniGameTutorialGate
            tutorialId={`boga_${variant}` as MiniGameTutorialId}
            onCancel={onCancel}
          >
            <TataBogaMiniGame
              mode="kerja"
              variant={variant}
              state={state}
              job={request.job}
              onFinish={(perf) => {
                state.lastWorkVariantByMajor = {
                  ...(state.lastWorkVariantByMajor || {}),
                  tata_boga: variant,
                };
                onComplete(perf);
              }}
              onCancel={onCancel}
            />
          </MiniGameTutorialGate>
        </div>
      </div>
    );
  }

  if (
    request.kind === 'work' &&
    (request.job.id === 'karir_profesional' || request.job.id === 'seni_desainer_grafis')
  ) {
    const isSeniOffice = request.job.id === 'seni_desainer_grafis';
    const seniRank = getSeniCareerRank(state.seniTotalShifts || 0);
    const contentPack = isSeniOffice
      ? 'desain_grafis'
      : resolveOfficeContentPack(state.majorId);
    const careerLevel = isSeniOffice ? seniRank.level : Math.max(1, state.careerLevel || 1);
    const rawSession = getCurrentOfficeSession(state.hour);
    const activeSession: 'morning' | 'afternoon' =
      rawSession === 'afternoon' ? 'afternoon' : 'morning';
    const sessionEngine = gameStore.pickOfficeSessionEngine(activeSession, request.job.id);
    const sessionLabel =
      activeSession === 'morning' ? 'Sesi Pagi (08–12)' : 'Sesi Siang (13–17)';
    const seed =
      (state.totalDaysPlayed || 1) * 31 + (activeSession === 'afternoon' ? 17 : 5);

    if (isSeniOffice && isOfficeBonusDesignEngine(sessionEngine)) {
      const forcedTier: DifficultyTier = seniRank.level >= 3 ? 4 : 3;
      return (
        <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-3">
          <div className="sak-minigame-card w-full max-w-[460px] max-h-[95%] bg-[#EEF1E4] border-2 border-[#3E3426] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#3E3426] flex flex-col">
            <MiniGameTutorialGate
              tutorialId={`seni_${sessionEngine}` as MiniGameTutorialId}
              onCancel={onCancel}
            >
              <SeniMiniGame
                mode="kerja"
                variant={sessionEngine}
                state={state}
                job={request.job}
                forcedTier={forcedTier}
                customTitle={`${sessionLabel} · Brief Desain Klien`}
                customSubtitle={`Desainer Grafis Nawa Corp · Lv.${seniRank.level}`}
                customBasePay={seniRank.dailyBasePay}
                onFinish={(perf) => {
                  const mappedScore =
                    perf.grade === 'A' ? 92 : perf.grade === 'B' ? 74 : 52;
                  onComplete({
                    ...perf,
                    officeEngine: sessionEngine,
                    rawScore: mappedScore,
                  });
                }}
                onCancel={onCancel}
              />
            </MiniGameTutorialGate>
          </div>
        </div>
      );
    }

    return (
      <OfficeMiniGames
        engineId={sessionEngine as Exclude<typeof sessionEngine, 'komposisi_grid' | 'harmoni_warna'>}
        contentPack={contentPack}
        careerLevel={careerLevel}
        sessionLabel={sessionLabel}
        jobTitle={isSeniOffice ? 'Desainer Grafis — Nawa Corp' : 'Nawa Corp'}
        seed={seed}
        onFinish={onComplete}
        onCancel={onCancel}
      />
    );
  }

  if (
    request.kind === 'work' &&
    (request.job.id === 'seni_ilustrator' ||
      request.job.id === 'seni_ilustrator_stylist')
  ) {
    const isIlustratorStylist = request.job.id === 'seni_ilustrator_stylist';
    const isNawaJobsRole = isIlustratorStylist;
    const seniRank = getSeniCareerRank(state.seniTotalShifts || 0);
    const forcedTier: DifficultyTier | undefined = isNawaJobsRole
      ? seniRank.level >= 3
        ? 4
        : 3
      : undefined;
    const variantPool = isIlustratorStylist
      ? (['racik_pigmen', 'jiplak_sketsa'] as const)
      : SENI_VARIANTS;
    const jobSeed = state.totalDaysPlayed + (isIlustratorStylist ? 2 : 0);
    const variant = pickWorkVariant(
      variantPool,
      state.lastWorkVariantByMajor?.seni_desain,
      jobSeed
    );
    const customTitle = isIlustratorStylist
      ? 'Pesanan Ilustrasi & Visual Styling'
      : undefined;
    const customSubtitle = isNawaJobsRole
      ? `${seniRank.title} · Tier ${forcedTier === 4 ? 'Ahli' : 'Lanjut'}`
      : undefined;
    return (
      <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-3">
        <div className="sak-minigame-card w-full max-w-[460px] max-h-[95%] bg-[#EEF1E4] border-2 border-[#3E3426] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#3E3426] flex flex-col">
          <MiniGameTutorialGate
            tutorialId={`seni_${variant}` as MiniGameTutorialId}
            onCancel={onCancel}
          >
            <SeniMiniGame
              mode="kerja"
              variant={variant}
              state={state}
              job={request.job}
              forcedTier={forcedTier}
              customTitle={customTitle}
              customSubtitle={customSubtitle}
              customBasePay={isNawaJobsRole ? seniRank.dailyBasePay : undefined}
              onFinish={(perf) => {
                state.lastWorkVariantByMajor = {
                  ...(state.lastWorkVariantByMajor || {}),
                  seni_desain: variant,
                };
                onComplete(perf);
              }}
              onCancel={onCancel}
            />
          </MiniGameTutorialGate>
        </div>
      </div>
    );
  }

  if (request.kind === 'work' && request.job.id === 'barista_parttime') {
    return (
      <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-3">
        <div className="sak-minigame-card w-full max-w-[420px] max-h-[95%] bg-[#FBF4E7] border-2 border-[#4A2E1B] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#4A2E1B] flex flex-col">
          <MiniGameTutorialGate tutorialId="barista" onCancel={onCancel}>
            <BaristaMiniGame
              job={request.job}
              onFinish={onComplete}
              onSkip={() => onComplete({ grade: 'C', scoreLabel: 'Dilewati' })}
              onCancel={onCancel}
            />
          </MiniGameTutorialGate>
        </div>
      </div>
    );
  }

  if (request.kind === 'work' && request.job.id === 'asisten_warkop') {
    return (
      <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-3">
        <div className="sak-minigame-card w-full max-w-[420px] max-h-[95%] bg-[#FBF4E7] border-2 border-[#4A2E1B] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#4A2E1B] flex flex-col">
          <MiniGameTutorialGate tutorialId="warkop" onCancel={onCancel}>
            <WarkopMiniGame
              job={request.job}
              onFinish={onComplete}
              onSkip={() => onComplete({ grade: 'C', scoreLabel: 'Dilewati' })}
              onCancel={onCancel}
            />
          </MiniGameTutorialGate>
        </div>
      </div>
    );
  }

  const isServingJob =
    request.kind === 'work' &&
    (request.job.id === 'barista_parttime' || request.job.id === 'asisten_warkop');

  const header =
    request.kind === 'study'
      ? {
          icon: Laptop,
          bg: 'bg-[#3D6582]',
          title: 'Sprint Ketik Tugas',
          sub: `Kejar target modul di ${request.laptopName} buat bonus freelance`,
        }
      : isServingJob
        ? {
            icon: Coffee,
            bg: 'bg-[#6D4832]',
            title: `Shift: ${request.job.name}`,
            sub: 'Racik pesanan pelanggan tepat urutan untuk bonus tip +35%',
          }
        : {
            icon: Briefcase,
            bg: 'bg-[#4A5D6E]',
            title: `Sprint: ${request.job.name}`,
            sub: 'Cocokkan solusi terbaik dengan brief klien',
          };

  const Icon = header.icon;

  const genericTutorialId: MiniGameTutorialId =
    request.kind === 'study'
      ? 'study'
      : isServingJob
        ? 'barista'
        : 'project_work';

  return (
    <div className="sak-mg-overlay absolute inset-0 z-50 bg-[#231914]/75 backdrop-blur-[2px] flex items-center justify-center p-3">
      <div className="sak-minigame-card w-full max-w-[400px] max-h-[95%] bg-[#FBF4E7] border-2 border-[#6D4832] rounded-2xl shadow-2xl overflow-y-auto cozy-scroll text-[#4A3123] flex flex-col">
        <MiniGameTutorialGate tutorialId={genericTutorialId} onCancel={onCancel}>
          <div className={`sak-mg-header flex items-center justify-between px-4 py-3 text-[#FFF8EC] ${header.bg}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="sak-mg-header-icon w-9 h-9 rounded-xl bg-black/20 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm truncate">{header.title}</h2>
                <p className="text-[11px] text-white/85 truncate">{header.sub}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-black/20 hover:bg-black/30 shrink-0"
            >
              Batal
            </button>
          </div>

          {request.kind === 'study' && (
            <StudyMiniGame
              laptopName={request.laptopName}
              onFinish={onComplete}
              onSkip={() => onComplete({ grade: 'C', scoreLabel: 'Dilewati' })}
            />
          )}
          {request.kind === 'work' && isServingJob && (
            <ServingWorkMiniGame
              job={request.job}
              onFinish={onComplete}
              onSkip={() => onComplete({ grade: 'C', scoreLabel: 'Dilewati' })}
            />
          )}
          {request.kind === 'work' && !isServingJob && (
            <ProjectWorkMiniGame
              job={request.job}
              onFinish={onComplete}
              onSkip={() => onComplete({ grade: 'C', scoreLabel: 'Dilewati' })}
            />
          )}
        </MiniGameTutorialGate>
      </div>
    </div>
  );
}
