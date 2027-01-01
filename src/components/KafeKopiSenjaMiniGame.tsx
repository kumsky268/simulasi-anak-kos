import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  ChefHat,
  Clock,
  Coffee,
  Flame,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { formatRupiah, type MiniGamePerformance } from '../game/state/GameStore';
import type { GameState, JobConfig } from '../game/types';

export interface KafeKopiSenjaMiniGameProps {
  state: GameState;
  job: JobConfig;
  mode: 'head_chef' | 'line_cook';
  onFinish: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}

type FoodMainId = 'croissant' | 'pancake' | 'pasta' | 'toast';
type GarnishId = 'maple' | 'stroberi' | 'krim_keju' | 'cokelat';
type CoffeeMixId = 'es_batu' | 'susu' | 'gula_aren' | 'matcha';

interface FoodMainDef {
  id: FoodMainId;
  label: string;
  shortLabel: string;
  img: string;
  accent: string;
}

interface GarnishDef {
  id: GarnishId;
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
}

interface CoffeeMixDef {
  id: CoffeeMixId;
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
}

const KAFE_IMG = './assets/minigames/kafe';
const NPC_IMG = './assets/characters/portraits';

const FOOD_MAINS: FoodMainDef[] = [
  { id: 'croissant', label: 'Croissant', shortLabel: 'Croissant', img: `${KAFE_IMG}/croissant.png`, accent: '#D98A36' },
  { id: 'pancake', label: 'Pancake', shortLabel: 'Pancake', img: `${KAFE_IMG}/pancake.png`, accent: '#E0A14A' },
  { id: 'pasta', label: 'Pasta', shortLabel: 'Pasta', img: `${KAFE_IMG}/pasta.png`, accent: '#D99E26' },
  { id: 'toast', label: 'Toast', shortLabel: 'Toast', img: `${KAFE_IMG}/toast.png`, accent: '#C98A4B' },
];

const GARNISHES: GarnishDef[] = [
  { id: 'maple', label: 'Sirup Maple', shortLabel: 'Maple', color: '#8A3F06', bg: '#FDE6C4' },
  { id: 'stroberi', label: 'Stroberi', shortLabel: 'Berry', color: '#A81F2F', bg: '#FFDDE2' },
  { id: 'krim_keju', label: 'Krim Keju', shortLabel: 'Keju', color: '#8E6200', bg: '#FFF4C4' },
  { id: 'cokelat', label: 'Cokelat', shortLabel: 'Cokelat', color: '#4A2511', bg: '#EEDAD0' },
];

const COFFEE_MIXES: CoffeeMixDef[] = [
  { id: 'es_batu', label: 'Es Batu', shortLabel: 'Es', color: '#1E5A99', bg: '#DCEEFF' },
  { id: 'susu', label: 'Susu Segar', shortLabel: 'Susu', color: '#5D4838', bg: '#F5EFE7' },
  { id: 'gula_aren', label: 'Gula Aren', shortLabel: 'Aren', color: '#7A3810', bg: '#F7DFCC' },
  { id: 'matcha', label: 'Matcha', shortLabel: 'Matcha', color: '#2F6430', bg: '#DFF0DC' },
];

interface FoodRecipe {
  name: string;
  main: FoodMainId;
  garnishes: GarnishId[];
}

interface CoffeeRecipe {
  name: string;
  mixes: CoffeeMixId[];
}

const FOOD_RECIPES: FoodRecipe[] = [
  { name: 'Pancake Maple Berry', main: 'pancake', garnishes: ['maple', 'stroberi'] },
  { name: 'Pancake Cokelat', main: 'pancake', garnishes: ['cokelat'] },
  { name: 'Croissant Cokelat', main: 'croissant', garnishes: ['cokelat'] },
  { name: 'Croissant Berry', main: 'croissant', garnishes: ['stroberi'] },
  { name: 'Pasta Krim Keju', main: 'pasta', garnishes: ['krim_keju'] },
  { name: 'Toast Maple', main: 'toast', garnishes: ['maple'] },
  { name: 'Toast Krim Keju', main: 'toast', garnishes: ['krim_keju'] },
  { name: 'Toast Berry Cokelat', main: 'toast', garnishes: ['stroberi', 'cokelat'] },
];

const COFFEE_RECIPES: CoffeeRecipe[] = [
  { name: 'Iced Americano', mixes: ['es_batu'] },
  { name: 'Caffe Latte', mixes: ['susu'] },
  { name: 'Kopi Susu Aren', mixes: ['susu', 'gula_aren'] },
  { name: 'Es Kopi Aren', mixes: ['es_batu', 'gula_aren'] },
  { name: 'Matcha Latte', mixes: ['susu', 'matcha'] },
  { name: 'Iced Matcha Coffee', mixes: ['es_batu', 'matcha'] },
];

interface GuestDef {
  id: string;
  name: string;
  isFoodie?: boolean;
  foodieNpcId?: 'lia' | 'dinda' | 'jessyln';
}

const FOODIE_GUESTS: GuestDef[] = [
  { id: 'lia', name: 'Lia', isFoodie: true, foodieNpcId: 'lia' },
  { id: 'dinda', name: 'Dinda', isFoodie: true, foodieNpcId: 'dinda' },
  { id: 'jessyln', name: 'Jesslyn', isFoodie: true, foodieNpcId: 'jessyln' },
];

const REGULAR_GUESTS: GuestDef[] = [
  { id: 'rendi', name: 'Rendi' },
  { id: 'karin', name: 'Karin' },
  { id: 'dimas', name: 'Dimas' },
  { id: 'tegar', name: 'Bang Tegar' },
];

type OvenStatus = 'empty' | 'cooking' | 'ready' | 'overcook_warn' | 'burnt';
type EspressoStatus = 'empty' | 'brewing' | 'ready';

interface OvenState {
  main: FoodMainId | null;
  status: OvenStatus;
  progress: number;
}

interface EspressoState {
  status: EspressoStatus;
  progress: number;
}

interface PlateState {
  main: FoodMainId;
  garnishes: GarnishId[];
  quality: 'perfect' | 'near_burnt';
}

interface CupState {
  hasEspresso: boolean;
  mixes: CoffeeMixId[];
}

interface OrderTicket {
  id: string;
  ticketNo: number;
  guest: GuestDef;
  food: FoodRecipe;
  coffee: CoffeeRecipe;
  patienceSec: number;
  maxPatienceSec: number;
}

function sameSet<T extends string>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((item) => s.has(item));
}

function getMainDef(id: FoodMainId): FoodMainDef {
  return FOOD_MAINS.find((m) => m.id === id) || FOOD_MAINS[0];
}

function getGarnishDef(id: GarnishId): GarnishDef {
  return GARNISHES.find((g) => g.id === id) || GARNISHES[0];
}

function getMixDef(id: CoffeeMixId): CoffeeMixDef {
  return COFFEE_MIXES.find((m) => m.id === id) || COFFEE_MIXES[0];
}

export function KafeKopiSenjaMiniGame({
  state,
  job,
  mode,
  onFinish,
  onCancel,
}: KafeKopiSenjaMiniGameProps) {
  const isHeadChef = mode === 'head_chef';
  const shiftDurationSec = isHeadChef ? 55 : 58;
  const maxActiveTickets = isHeadChef ? 3 : 2;

  const [phase, setPhase] = useState<'playing' | 'summary'>('playing');
  const [timeLeft, setTimeLeft] = useState(shiftDurationSec);
  const [tickets, setTickets] = useState<OrderTicket[]>([]);
  const [oven, setOven] = useState<OvenState>({ main: null, status: 'empty', progress: 0 });
  const [espresso, setEspresso] = useState<EspressoState>({ status: 'empty', progress: 0 });
  const [trayPlate, setTrayPlate] = useState<PlateState | null>(null);
  const [trayCup, setTrayCup] = useState<CupState | null>(null);

  const [servedCount, setServedCount] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [burntCount, setBurntCount] = useState(0);
  const [foodieCount, setFoodieCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [tipEarned, setTipEarned] = useState(0);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'bad' | 'info' } | null>(null);

  const ticketSeqRef = useRef(1);
  const spawnAccumRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const foodieAffinitiesRef = useRef<Record<string, number>>({});
  const dragStartYRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'ok' | 'bad' | 'info' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1650);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const createTicket = useCallback(
    (forceRegular = false): OrderTicket => {
      const no = ticketSeqRef.current++;
      const isFoodie = !forceRegular && Math.random() < (isHeadChef ? 0.34 : 0.28);
      const guest = isFoodie
        ? FOODIE_GUESTS[Math.floor(Math.random() * FOODIE_GUESTS.length)]
        : REGULAR_GUESTS[Math.floor(Math.random() * REGULAR_GUESTS.length)];
      const food = FOOD_RECIPES[Math.floor(Math.random() * FOOD_RECIPES.length)];
      const coffee = COFFEE_RECIPES[Math.floor(Math.random() * COFFEE_RECIPES.length)];
      const maxPatienceSec = isHeadChef ? (isFoodie ? 30 : 34) : 40;
      return {
        id: `kafe_${no}_${Date.now()}`,
        ticketNo: no,
        guest,
        food,
        coffee,
        patienceSec: maxPatienceSec,
        maxPatienceSec,
      };
    },
    [isHeadChef]
  );

  // Initial tickets
  useEffect(() => {
    setTickets([createTicket(true), createTicket(false)]);
  }, [createTicket]);

  // Main game loop (timer, oven, espresso, patience)
  useEffect(() => {
    if (phase !== 'playing') return;
    const dt = 0.1;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= dt) {
          setPhase('summary');
          return 0;
        }
        return Math.max(0, prev - dt);
      });

      setOven((prev) => {
        if (!prev.main || prev.status === 'empty' || prev.status === 'burnt') return prev;
        const speed = isHeadChef ? 1.55 : 1.25;
        const nextProg = Math.min(100, prev.progress + speed);
        let status: OvenStatus = prev.status;
        if (nextProg >= 100) {
          status = 'burnt';
          setBurntCount((b) => b + 1);
          soundFX.playCookResult('burnt');
        } else if (nextProg >= 78) {
          status = 'overcook_warn';
        } else if (nextProg >= 48) {
          status = 'ready';
        } else {
          status = 'cooking';
        }
        return { ...prev, progress: nextProg, status };
      });

      setEspresso((prev) => {
        if (prev.status !== 'brewing') return prev;
        const nextProg = Math.min(100, prev.progress + 5.2);
        return nextProg >= 100
          ? { status: 'ready', progress: 100 }
          : { status: 'brewing', progress: nextProg };
      });

      setTickets((prev) => {
        let expired = 0;
        const updated = prev
          .map((t) => ({ ...t, patienceSec: t.patienceSec - dt }))
          .filter((t) => {
            if (t.patienceSec <= 0) {
              expired += 1;
              return false;
            }
            return true;
          });
        if (expired > 0) {
          setFailedCount((f) => f + expired);
          setStreak(0);
          showToast('Pelanggan kabur! Bon kedaluwarsa.', 'bad');
        }
        return updated;
      });

      spawnAccumRef.current += dt;
      const spawnInterval = isHeadChef ? 5.5 : 7.0;
      if (spawnAccumRef.current >= spawnInterval) {
        spawnAccumRef.current = 0;
        setTickets((prev) => (prev.length < maxActiveTickets ? [...prev, createTicket()] : prev));
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [phase, isHeadChef, maxActiveTickets, createTicket, showToast]);

  const activeTicket = tickets[0] ?? null;

  const isPlateMatched = useMemo(() => {
    if (!activeTicket || !trayPlate) return false;
    return (
      trayPlate.main === activeTicket.food.main &&
      sameSet(trayPlate.garnishes, activeTicket.food.garnishes)
    );
  }, [activeTicket, trayPlate]);

  const isCupMatched = useMemo(() => {
    if (!activeTicket || !trayCup) return false;
    return trayCup.hasEspresso && sameSet(trayCup.mixes, activeTicket.coffee.mixes);
  }, [activeTicket, trayCup]);

  const canServeNow = Boolean(activeTicket && trayPlate && trayCup);

  // Actions
  const handleStartOven = (mainId: FoodMainId) => {
    if (phase !== 'playing') return;
    if (oven.status === 'burnt') {
      soundFX.playCookResult('burnt');
      showToast('Oven gosong! Buang ke Sampah dulu.', 'bad');
      return;
    }
    if (oven.main) {
      showToast('Oven masih dipakai!', 'info');
      return;
    }
    soundFX.tap();
    setOven({ main: mainId, status: 'cooking', progress: 0 });
  };

  const handleCollectOven = () => {
    if (!oven.main) return;
    if (oven.status === 'burnt') {
      soundFX.tap();
      setOven({ main: null, status: 'empty', progress: 0 });
      showToast('Gosong dibuang ke sampah.', 'info');
      return;
    }
    if (oven.status === 'cooking') {
      showToast('Belum matang! Tunggu zona emas.', 'info');
      return;
    }
    if (trayPlate) {
      showToast('Piring di nampan masih terisi!', 'info');
      return;
    }
    soundFX.tap();
    setTrayPlate({
      main: oven.main,
      garnishes: [],
      quality: oven.status === 'overcook_warn' ? 'near_burnt' : 'perfect',
    });
    setOven({ main: null, status: 'empty', progress: 0 });
  };

  const handleToggleGarnish = (gId: GarnishId) => {
    if (!trayPlate) {
      showToast('Taruh makanan matang ke nampan dulu!', 'info');
      return;
    }
    soundFX.tap();
    setTrayPlate((prev) => {
      if (!prev) return prev;
      const has = prev.garnishes.includes(gId);
      const next = has ? prev.garnishes.filter((x) => x !== gId) : [...prev.garnishes, gId];
      return { ...prev, garnishes: next };
    });
  };

  const handleEspressoAction = () => {
    if (phase !== 'playing') return;
    if (espresso.status === 'empty') {
      soundFX.tap();
      setEspresso({ status: 'brewing', progress: 0 });
      return;
    }
    if (espresso.status === 'ready') {
      if (trayCup) {
        showToast('Gelas di nampan masih terisi!', 'info');
        return;
      }
      soundFX.tap();
      setTrayCup({ hasEspresso: true, mixes: [] });
      setEspresso({ status: 'empty', progress: 0 });
    }
  };

  const handleToggleMix = (mixId: CoffeeMixId) => {
    if (!trayCup) {
      showToast('Seduh & taruh kopi ke nampan dulu!', 'info');
      return;
    }
    soundFX.tap();
    setTrayCup((prev) => {
      if (!prev) return prev;
      const has = prev.mixes.includes(mixId);
      const next = has ? prev.mixes.filter((x) => x !== mixId) : [...prev.mixes, mixId];
      return { ...prev, mixes: next };
    });
  };

  const handleTrash = () => {
    soundFX.tap();
    if (oven.status === 'burnt') {
      setOven({ main: null, status: 'empty', progress: 0 });
      showToast('Makanan gosong dibuang.', 'info');
      return;
    }
    if (trayPlate || trayCup) {
      setTrayPlate(null);
      setTrayCup(null);
      showToast('Nampan dikosongkan.', 'info');
      return;
    }
    showToast('Tidak ada yang perlu dibuang.', 'info');
  };

  const handleServe = useCallback(() => {
    if (!trayPlate || !trayCup) {
      showToast('Lengkapi Piring & Kopi di nampan dulu!', 'info');
      return;
    }
    const matchIdx = tickets.findIndex(
      (t) =>
        trayPlate.main === t.food.main &&
        sameSet(trayPlate.garnishes, t.food.garnishes) &&
        sameSet(trayCup.mixes, t.coffee.mixes)
    );
    if (matchIdx === -1) {
      soundFX.playCookResult('burnt');
      setFailedCount((f) => f + 1);
      setStreak(0);
      setTrayPlate(null);
      setTrayCup(null);
      showToast('Pesanan salah! Coba cek bon lagi.', 'bad');
      return;
    }

    const servedTicket = tickets[matchIdx];
    const isPerfect = trayPlate.quality === 'perfect';
    const isFoodieHit = servedTicket.guest.isFoodie && isPerfect;
    const baseTip = isHeadChef ? 14000 : 9000;
    const streakBonus = Math.min(streak, 4) * 2000;
    const earned = (baseTip + streakBonus) * (isFoodieHit ? 2 : 1);

    soundFX.coin?.();
    setServedCount((c) => c + 1);
    if (isPerfect) setPerfectCount((p) => p + 1);
    if (isFoodieHit && servedTicket.guest.foodieNpcId) {
      setFoodieCount((fc) => fc + 1);
      const id = servedTicket.guest.foodieNpcId;
      foodieAffinitiesRef.current[id] = (foodieAffinitiesRef.current[id] || 0) + 2;
    }
    setStreak((s) => {
      const next = s + 1;
      setBestStreak((b) => Math.max(b, next));
      return next;
    });
    setTipEarned((t) => t + earned);
    setTrayPlate(null);
    setTrayCup(null);
    setTickets((prev) => {
      const next = prev.filter((_, idx) => idx !== matchIdx);
      return next.length === 0 ? [createTicket()] : next;
    });

    showToast(
      isFoodieHit
        ? `📸 Foto Foodie! +${formatRupiah(earned)} (2× Tip)`
        : `🔔 Ding! +${formatRupiah(earned)}`,
      'ok'
    );
  }, [trayPlate, trayCup, tickets, streak, isHeadChef, showToast, createTicket]);

  const summary = useMemo(() => {
    const rawScore = Math.max(
      0,
      Math.min(
        100,
        servedCount * (isHeadChef ? 17 : 20) +
          perfectCount * 6 +
          foodieCount * 8 +
          bestStreak * 4 -
          failedCount * 10 -
          burntCount * 8
      )
    );
    const grade: 'A' | 'B' | 'C' =
      rawScore >= 82 && servedCount >= (isHeadChef ? 4 : 3)
        ? 'A'
        : rawScore >= 52
          ? 'B'
          : 'C';
    const tegarBonus =
      (state.affinity?.tegar || 0) >= 70 && isHeadChef
        ? Math.round((tipEarned * 0.15) / 1000) * 1000
        : 0;
    const totalBonus = tipEarned + tegarBonus;
    return { rawScore, grade, tegarBonus, totalBonus };
  }, [
    servedCount,
    perfectCount,
    foodieCount,
    bestStreak,
    failedCount,
    burntCount,
    isHeadChef,
    state.affinity,
    tipEarned,
  ]);

  const handleComplete = () => {
    soundFX.tap();
    onFinish({
      grade: summary.grade,
      scoreLabel: `${servedCount} pesanan tersaji · ${foodieCount} Foto Foodie · Streak ${bestStreak}×`,
      customTotalPay: job.pay + summary.totalBonus,
      customBonusPay: summary.totalBonus,
      customMoodBonus: summary.grade === 'A' ? 8 : summary.grade === 'B' ? 5 : 2,
      bonusAffinities: {
        tegar: summary.grade === 'A' ? 5 : 3,
        ...foodieAffinitiesRef.current,
      },
    });
  };

  // SUMMARY SCREEN
  if (phase === 'summary') {
    const gradeCls =
      summary.grade === 'A'
        ? 'bg-[#3C7A52] text-white'
        : summary.grade === 'B'
          ? 'bg-[#C9822B] text-white'
          : 'bg-[#A64839] text-white';
    return (
      <div className="sak-kafe-summary w-full h-full max-w-[440px] max-h-full bg-[#FBF4E7] flex flex-col justify-between p-4 gap-3 text-[#3B2316]">
        <div className="flex items-center justify-between border-b border-[#6D4832]/20 pb-2.5">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
              Rekap Shift · Kafe Kopi Senja
            </p>
            <h3 className="font-display font-bold text-base">Pastry &amp; Line Cook</h3>
          </div>
          <span className={`px-3 py-1 rounded-xl font-display font-bold text-lg ${gradeCls}`}>
            {summary.grade}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#6D4832]/15">
            <div className="font-display font-bold text-base text-[#3B2316]">{servedCount}</div>
            <div className="text-[10px] text-[#7A543E]">Tersaji</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#6D4832]/15">
            <div className="font-display font-bold text-base text-[#C25E7C]">{foodieCount}</div>
            <div className="text-[10px] text-[#7A543E]">Foto Foodie</div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#6D4832]/15">
            <div className="font-display font-bold text-base text-[#2F6842]">{bestStreak}×</div>
            <div className="text-[10px] text-[#7A543E]">Best Streak</div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#6D4832]/18 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#6D4832]">Gaji Dasar (Pastry &amp; Line Cook)</span>
            <span className="font-bold tabular-nums">{formatRupiah(job.pay)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#6D4832]">Tip Pelanggan &amp; Foodie</span>
            <span className="font-bold text-[#2F6842] tabular-nums">+{formatRupiah(tipEarned)}</span>
          </div>
          {summary.tegarBonus > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-[#9A4B16]">Bonus Akrab Bang Tegar (+15%)</span>
              <span className="font-bold text-[#9A4B16] tabular-nums">+{formatRupiah(summary.tegarBonus)}</span>
            </div>
          )}
          <div className="pt-1.5 border-t border-[#6D4832]/15 flex items-center justify-between font-bold text-sm">
            <span>Total Diterima</span>
            <span className="text-[#2F6842] tabular-nums">{formatRupiah(job.pay + summary.totalBonus)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F2E3CE] border border-[#6D4832]/15">
          <img
            src={`${NPC_IMG}/tegar_${summary.grade === 'C' ? 'tired' : 'happy'}.png`}
            alt="Bang Tegar"
            className="w-11 h-11 rounded-xl object-cover border border-[#6D4832]/30 shrink-0"
          />
          <p className="text-[11px] leading-snug text-[#4A2E1B]">
            <strong className="text-[#9A4B16]">Bang Tegar:</strong>{' '}
            {summary.grade === 'A'
              ? '“Gokil, tempo kafe sore rapi banget! Kopi pas, pastry cantik, tamu pada seneng.”'
              : summary.grade === 'B'
                ? '“Lumayan mantap buat shift sore! Tinggal rapihin urutan topping biar makin ngebut.”'
                : '“Santai, nanti latihan lagi jaga oven biar nggak gosong ya. Tetap semangat!”'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleComplete}
          className="w-full py-2.5 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] active:scale-[0.99] text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          Ambil Gaji &amp; Selesai
        </button>
      </div>
    );
  }

  const activeFoodMain = activeTicket ? getMainDef(activeTicket.food.main) : null;
  const activeGuestExpr = activeTicket
    ? activeTicket.patienceSec / activeTicket.maxPatienceSec < 0.35
      ? 'tired'
      : activeTicket.guest.isFoodie
        ? 'happy'
        : 'neutral'
    : 'neutral';
  const patiencePct = activeTicket
    ? Math.max(0, Math.min(100, (activeTicket.patienceSec / activeTicket.maxPatienceSec) * 100))
    : 0;
  const espressoVisual =
    trayCup && trayCup.mixes.some((m) => m === 'es_batu' || m === 'susu' || m === 'gula_aren' || m === 'matcha')
      ? `${KAFE_IMG}/cup_iced.png`
      : `${KAFE_IMG}/cup_espresso.png`;

  const handleTrayPointerDown = (e: React.PointerEvent) => {
    dragStartYRef.current = e.clientY;
  };
  const handleTrayPointerUp = (e: React.PointerEvent) => {
    if (dragStartYRef.current !== null && dragStartYRef.current - e.clientY > 28 && canServeNow) {
      handleServe();
    }
    dragStartYRef.current = null;
  };

  return (
    <div className="sak-kafe-stage relative w-full h-full flex flex-col overflow-hidden text-[#3B2316]">
      {/* TOP HUD */}
      <div className="shrink-0 flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-[#4B2C1B] text-[#FFF5E4] border-b border-[#2C180E]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-2 py-0.5 rounded-lg bg-[#D9822B] text-white font-display font-bold text-[11px] flex items-center gap-1 tabular-nums">
            <Clock className="w-3 h-3" />
            {Math.ceil(timeLeft)}s
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-black/25 text-[11px] font-bold tabular-nums">
            🍽️ {servedCount}
          </span>
          {streak >= 2 && (
            <span className="px-1.5 py-0.5 rounded-lg bg-[#F59E0B] text-[#3B2316] text-[10px] font-extrabold">
              🔥{streak}×
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2 py-0.5 rounded-lg bg-[#2F6842] text-white text-[10.5px] font-bold tabular-nums">
            +{formatRupiah(tipEarned)}
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Keluar"
            className="w-7 h-7 rounded-lg bg-black/25 hover:bg-black/40 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* MAIN RESPONSIVE BODY: stack vertically in portrait, split 2-column in landscape */}
      <div className="sak-kafe-body flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* COUNTER SCENE (Illustrated bg_kafe.jpg) */}
        <div
          className="sak-kafe-counter relative flex-1 min-h-0 overflow-hidden bg-cover bg-center flex flex-col justify-between p-2"
          style={{ backgroundImage: `url(${KAFE_IMG}/bg_kafe.jpg)` }}
        >
          {/* Soft warm vignette for legibility */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2A160B]/20 via-transparent to-[#2A160B]/35" />

          {/* TOP: Customer Window + Order Bubble */}
          <div className="relative z-10 flex items-start justify-between gap-2">
            {activeTicket ? (
              <div className="flex items-start gap-2 min-w-0 max-w-full">
                {/* Real NPC Portrait */}
                <div className="relative shrink-0">
                  <img
                    src={`${NPC_IMG}/${activeTicket.guest.id}_${activeGuestExpr}.png`}
                    alt={activeTicket.guest.name}
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover bg-[#FBF4E7] border-2 border-[#6D4832] shadow-md"
                  />
                  {activeTicket.guest.isFoodie && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#C25E7C] text-white flex items-center justify-center shadow border border-white">
                      <Camera className="w-3 h-3" />
                    </span>
                  )}
                  <span className="block -mt-1.5 mx-auto w-fit px-1.5 py-0.2 rounded bg-[#4B2C1B] text-[#FFF5E4] text-[9px] font-bold shadow truncate max-w-[60px]">
                    {activeTicket.guest.name}
                  </span>
                </div>

                {/* Order Speech Bubble */}
                <div className="min-w-0 bg-[#FFFDF8]/96 border-2 border-[#6D4832] rounded-2xl rounded-tl-sm px-2.5 py-1.5 shadow-lg">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1">
                      {activeFoodMain && (
                        <img src={activeFoodMain.img} alt={activeFoodMain.label} className="w-6 h-6 object-contain" />
                      )}
                      <span className="text-[10.5px] font-extrabold text-[#3B2316] leading-tight">
                        {activeFoodMain?.shortLabel}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[#9A4B16]">+</span>
                    <div className="flex items-center gap-1">
                      <img src={`${KAFE_IMG}/cup_iced.png`} alt="Kopi" className="w-5 h-5 object-contain" />
                      <span className="text-[10px] font-bold text-[#4A2E1B] leading-tight">Kopi</span>
                    </div>
                    {activeTicket.guest.isFoodie && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#FFE3EC] text-[#A22F52] text-[8.5px] font-extrabold">
                        2× Tip
                      </span>
                    )}
                  </div>

                  {/* Required garnish & mix chips */}
                  <div className="mt-1 flex items-center gap-1 flex-wrap">
                    {activeTicket.food.garnishes.map((gid) => {
                      const g = getGarnishDef(gid);
                      const done = trayPlate?.garnishes.includes(gid);
                      return (
                        <span
                          key={gid}
                          className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border transition-opacity"
                          style={{
                            background: g.bg,
                            color: g.color,
                            borderColor: done ? '#2F6842' : `${g.color}55`,
                            opacity: done ? 1 : 0.92,
                          }}
                        >
                          {done ? '✓ ' : ''}{g.shortLabel}
                        </span>
                      );
                    })}
                    {activeTicket.coffee.mixes.map((mid) => {
                      const m = getMixDef(mid);
                      const done = trayCup?.mixes.includes(mid);
                      return (
                        <span
                          key={mid}
                          className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border transition-opacity"
                          style={{
                            background: m.bg,
                            color: m.color,
                            borderColor: done ? '#2F6842' : `${m.color}55`,
                            opacity: done ? 1 : 0.92,
                          }}
                        >
                          {done ? '✓ ' : ''}{m.shortLabel}
                        </span>
                      );
                    })}
                  </div>

                  {/* Patience bar */}
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8DAC5] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{
                        width: `${patiencePct}%`,
                        background:
                          patiencePct > 50 ? '#3E8A57' : patiencePct > 25 ? '#D9822B' : '#C84332',
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-3 py-1.5 rounded-xl bg-[#FFFDF8]/90 text-xs font-bold">
                Menunggu pelanggan...
              </div>
            )}

            {/* Next tickets queue pill */}
            {tickets.length > 1 && (
              <div className="shrink-0 px-2 py-1 rounded-xl bg-[#4B2C1B]/85 text-[#FFF5E4] text-[9.5px] font-bold shadow">
                Antrean: {tickets.length - 1}
              </div>
            )}
          </div>

          {/* TOAST */}
          {toast && (
            <div className="relative z-20 flex justify-center pointer-events-none">
              <div
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold shadow-lg border ${
                  toast.tone === 'ok'
                    ? 'bg-[#2F6842] text-white border-[#B9E8C6]'
                    : toast.tone === 'bad'
                      ? 'bg-[#A63A2B] text-white border-[#FFC6BD]'
                      : 'bg-[#FFFDF8] text-[#4A2E1B] border-[#6D4832]/40'
                }`}
              >
                {toast.text}
              </div>
            </div>
          )}

          {/* CENTER/BOTTOM: Wooden Serving Tray + Serve/Trash buttons */}
          <div className="relative z-10 flex items-end justify-between gap-2">
            <div
              onPointerDown={handleTrayPointerDown}
              onPointerUp={handleTrayPointerUp}
              className="flex-1 min-w-0 rounded-2xl bg-[#FBF1DF]/92 border-2 border-[#7A4B2A] shadow-lg px-2.5 py-2 flex items-center justify-around gap-2"
            >
              {/* Plate Slot */}
              <div
                className={`flex flex-col items-center justify-center rounded-xl px-2 py-1 min-w-[78px] border-2 border-dashed transition-colors ${
                  isPlateMatched
                    ? 'border-[#2F6842] bg-[#E8F6EC]'
                    : trayPlate
                      ? 'border-[#C9822B] bg-[#FFF8EB]'
                      : 'border-[#A8825E]/60 bg-white/50'
                }`}
              >
                {trayPlate ? (
                  <>
                    <img
                      src={getMainDef(trayPlate.main).img}
                      alt={trayPlate.main}
                      className="w-10 h-10 object-contain drop-shadow"
                    />
                    <div className="flex items-center gap-0.5 flex-wrap justify-center mt-0.5">
                      {trayPlate.garnishes.length === 0 ? (
                        <span className="text-[8.5px] font-bold text-[#7A543E]">+ Topping</span>
                      ) : (
                        trayPlate.garnishes.map((g) => (
                          <span
                            key={g}
                            className="px-1 rounded text-[8px] font-extrabold"
                            style={{ background: getGarnishDef(g).bg, color: getGarnishDef(g).color }}
                          >
                            {getGarnishDef(g).shortLabel}
                          </span>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <div className="h-12 flex flex-col items-center justify-center text-[#8C6A4A]">
                    <span className="text-base leading-none">🍽️</span>
                    <span className="text-[8.5px] font-bold mt-0.5">Piring Kosong</span>
                  </div>
                )}
              </div>

              {/* Cup Slot */}
              <div
                className={`flex flex-col items-center justify-center rounded-xl px-2 py-1 min-w-[70px] border-2 border-dashed transition-colors ${
                  isCupMatched
                    ? 'border-[#2F6842] bg-[#E8F6EC]'
                    : trayCup
                      ? 'border-[#C9822B] bg-[#FFF8EB]'
                      : 'border-[#A8825E]/60 bg-white/50'
                }`}
              >
                {trayCup ? (
                  <>
                    <img
                      src={espressoVisual}
                      alt="Kopi"
                      className="w-10 h-10 object-contain drop-shadow"
                    />
                    <div className="flex items-center gap-0.5 flex-wrap justify-center mt-0.5">
                      {trayCup.mixes.length === 0 ? (
                        <span className="text-[8.5px] font-bold text-[#7A543E]">+ Racik</span>
                      ) : (
                        trayCup.mixes.map((m) => (
                          <span
                            key={m}
                            className="px-1 rounded text-[8px] font-extrabold"
                            style={{ background: getMixDef(m).bg, color: getMixDef(m).color }}
                          >
                            {getMixDef(m).shortLabel}
                          </span>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <div className="h-12 flex flex-col items-center justify-center text-[#8C6A4A]">
                    <Coffee className="w-4 h-4 opacity-70" />
                    <span className="text-[8.5px] font-bold mt-0.5">Gelas Kosong</span>
                  </div>
                )}
              </div>
            </div>

            {/* Serve + Trash column */}
            <div className="flex flex-col gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleServe}
                disabled={!canServeNow}
                className={`px-3 py-2 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1 shadow-md transition-all cursor-pointer ${
                  canServeNow
                    ? isPlateMatched && isCupMatched
                      ? 'bg-[#2F6842] hover:bg-[#255435] text-white scale-[1.03]'
                      : 'bg-[#D9822B] hover:bg-[#BE6F20] text-white'
                    : 'bg-[#9E8872]/80 text-[#FBF4E7]/80 cursor-not-allowed'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                Sajikan
              </button>
              <button
                type="button"
                onClick={handleTrash}
                aria-label="Buang ke sampah"
                className="px-3 py-1.5 rounded-xl bg-[#A63A2B] hover:bg-[#8E2F22] text-white text-[10px] font-bold flex items-center justify-center gap-1 shadow cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Buang
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM / RIGHT: Work Stations (Oven/Pastry + Espresso/Mix) — compact, zero scroll */}
        <div className="sak-kafe-stations shrink-0 bg-[#EFE0C7] border-t-2 border-[#6D4832] p-2 grid grid-cols-2 gap-2">
          {/* LEFT STATION: OVEN & TOPPING */}
          <div className="rounded-xl bg-[#FFFDF8] border border-[#6D4832]/25 p-1.5 flex flex-col gap-1.5 justify-between">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#9A4B16] flex items-center gap-1">
                <Flame className="w-3 h-3" />
                Oven &amp; Pastry
              </span>
              {oven.main && (
                <button
                  type="button"
                  onClick={handleCollectOven}
                  className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold cursor-pointer ${
                    oven.status === 'burnt'
                      ? 'bg-[#A63A2B] text-white'
                      : oven.status === 'ready' || oven.status === 'overcook_warn'
                        ? 'bg-[#2F6842] text-white animate-pulse'
                        : 'bg-[#E8DAC5] text-[#6D4832]'
                  }`}
                >
                  {oven.status === 'burnt'
                    ? 'Buang!'
                    : oven.status === 'ready' || oven.status === 'overcook_warn'
                      ? 'Ambil!'
                      : `${Math.round(oven.progress)}%`}
                </button>
              )}
            </div>

            {oven.main ? (
              <button
                type="button"
                onClick={handleCollectOven}
                className="w-full rounded-lg border-2 p-1 flex flex-col items-center gap-1 cursor-pointer"
                style={{
                  borderColor:
                    oven.status === 'burnt'
                      ? '#A63A2B'
                      : oven.status === 'ready'
                        ? '#2F6842'
                        : oven.status === 'overcook_warn'
                          ? '#D9822B'
                          : '#C9B39B',
                  background: oven.status === 'burnt' ? '#FDE4E1' : '#FFF7E8',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <img src={getMainDef(oven.main).img} alt={oven.main} className="w-8 h-8 object-contain" />
                  <span className="text-[10px] font-extrabold leading-tight">
                    {oven.status === 'burnt'
                      ? 'Gosong!'
                      : oven.status === 'overcook_warn'
                        ? 'Hampir Gosong!'
                        : oven.status === 'ready'
                          ? 'Matang! Tap'
                          : 'Memanggang...'}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#E8DAC5] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-100"
                    style={{
                      width: `${oven.progress}%`,
                      background:
                        oven.status === 'burnt'
                          ? '#A63A2B'
                          : oven.status === 'overcook_warn'
                            ? '#D9822B'
                            : oven.status === 'ready'
                              ? '#2F6842'
                              : '#C9822B',
                    }}
                  />
                </div>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-1">
                {FOOD_MAINS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleStartOven(m.id)}
                    className="rounded-lg bg-[#F8EFE0] hover:bg-[#F2E2C9] active:scale-[0.97] border border-[#6D4832]/20 py-1 px-1 flex items-center gap-1 cursor-pointer"
                  >
                    <img src={m.img} alt={m.label} className="w-5 h-5 object-contain shrink-0" />
                    <span className="text-[9.5px] font-bold truncate">{m.shortLabel}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Garnish Pills */}
            <div className="grid grid-cols-2 gap-1">
              {GARNISHES.map((g) => {
                const active = Boolean(trayPlate?.garnishes.includes(g.id));
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleToggleGarnish(g.id)}
                    className="rounded-md py-1 px-1 text-[9.5px] font-extrabold border transition-transform active:scale-[0.96] cursor-pointer truncate"
                    style={{
                      background: active ? '#2F6842' : g.bg,
                      color: active ? '#FFFFFF' : g.color,
                      borderColor: active ? '#2F6842' : `${g.color}40`,
                    }}
                  >
                    {active ? '✓ ' : '+ '}{g.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT STATION: ESPRESSO & MIX */}
          <div className="rounded-xl bg-[#FFFDF8] border border-[#6D4832]/25 p-1.5 flex flex-col gap-1.5 justify-between">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#5C3A21] flex items-center gap-1">
                <Coffee className="w-3 h-3" />
                Mesin Kopi
              </span>
              {espresso.status === 'ready' && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#2F6842] text-white text-[9px] font-extrabold animate-pulse">
                  Siap!
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleEspressoAction}
              disabled={espresso.status === 'brewing'}
              className={`w-full rounded-lg border-2 p-1.5 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                espresso.status === 'ready'
                  ? 'border-[#2F6842] bg-[#E8F6EC]'
                  : espresso.status === 'brewing'
                    ? 'border-[#C9822B] bg-[#FFF7E8] cursor-wait'
                    : 'border-[#6D4832]/25 bg-[#F8EFE0] hover:bg-[#F1E2C8]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <img
                  src={`${KAFE_IMG}/cup_espresso.png`}
                  alt="Espresso"
                  className="w-8 h-8 object-contain"
                />
                <span className="text-[10px] font-extrabold leading-tight text-left">
                  {espresso.status === 'ready'
                    ? 'Ambil Kopi'
                    : espresso.status === 'brewing'
                      ? `Seduh ${Math.round(espresso.progress)}%`
                      : 'Seduh Espresso'}
                </span>
              </div>
              {espresso.status === 'brewing' && (
                <div className="w-full h-1.5 rounded-full bg-[#E8DAC5] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6D4832] transition-all duration-100"
                    style={{ width: `${espresso.progress}%` }}
                  />
                </div>
              )}
            </button>

            {/* Coffee Mix Pills */}
            <div className="grid grid-cols-2 gap-1">
              {COFFEE_MIXES.map((m) => {
                const active = Boolean(trayCup?.mixes.includes(m.id));
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleToggleMix(m.id)}
                    className="rounded-md py-1 px-1 text-[9.5px] font-extrabold border transition-transform active:scale-[0.96] cursor-pointer truncate"
                    style={{
                      background: active ? '#2F6842' : m.bg,
                      color: active ? '#FFFFFF' : m.color,
                      borderColor: active ? '#2F6842' : `${m.color}40`,
                    }}
                  >
                    {active ? '✓ ' : '+ '}{m.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Tiny helper hint strip at the very bottom (only when no active toast) */}
      <div className="shrink-0 px-2.5 py-1 bg-[#4B2C1B] text-[#EAD8C0] text-[9.5px] flex items-center justify-between">
        <span className="flex items-center gap-1 truncate">
          <ChefHat className="w-3 h-3 text-[#F9D276] shrink-0" />
          Panggang &amp; seduh → tambah topping/mix → Sajikan
        </span>
        <span className="flex items-center gap-0.5 text-[#F9D276] font-bold shrink-0 ml-1">
          <Sparkles className="w-3 h-3" />
          Pastry &amp; Line Cook
        </span>
      </div>
    </div>
  );
}
