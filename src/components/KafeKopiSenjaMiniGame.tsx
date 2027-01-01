import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  Clock,
  Flame,
  Trash2,
  X,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { formatRupiah, getBogaCareerRank, type MiniGamePerformance } from '../game/state/GameStore';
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
  img: string;
}

interface GarnishDef {
  id: GarnishId;
  label: string;
  shortLabel: string;
  emoji: string;
  color: string;
  bg: string;
  border: string;
}

interface CoffeeMixDef {
  id: CoffeeMixId;
  label: string;
  shortLabel: string;
  emoji: string;
  color: string;
  bg: string;
  border: string;
}

const KAFE_IMG = './assets/minigames/kafe';
const NPC_CUTOUT_IMG = './assets/minigames/kantin/npcs';

const FOOD_MAINS: FoodMainDef[] = [
  { id: 'croissant', label: 'Croissant', img: `${KAFE_IMG}/croissant.png` },
  { id: 'pancake', label: 'Pancake', img: `${KAFE_IMG}/pancake.png` },
  { id: 'pasta', label: 'Pasta', img: `${KAFE_IMG}/pasta.png` },
  { id: 'toast', label: 'Toast', img: `${KAFE_IMG}/toast.png` },
];

const GARNISHES: GarnishDef[] = [
  { id: 'maple', label: '+Maple', shortLabel: 'Maple', emoji: '🍯', color: '#7D3E0A', bg: '#FCE8CA', border: '#D9A76A' },
  { id: 'stroberi', label: '+Berry', shortLabel: 'Berry', emoji: '🍓', color: '#9E2138', bg: '#FCE1E7', border: '#D88AA0' },
  { id: 'krim_keju', label: '+Keju', shortLabel: 'Keju', emoji: '🧀', color: '#825B05', bg: '#FBF2C7', border: '#D9BD63' },
  { id: 'cokelat', label: '+Cokelat', shortLabel: 'Cokelat', emoji: '🍫', color: '#4E2A15', bg: '#EBDBD1', border: '#B28B72' },
];

const COFFEE_MIXES: CoffeeMixDef[] = [
  { id: 'es_batu', label: '+Es', shortLabel: 'Es', emoji: '🧊', color: '#1F558F', bg: '#DCEEFF', border: '#8ABCE6' },
  { id: 'susu', label: '+Susu', shortLabel: 'Susu', emoji: '🥛', color: '#5A4738', bg: '#F6F1EA', border: '#CFC1B1' },
  { id: 'gula_aren', label: '+Aren', shortLabel: 'Aren', emoji: '🍯', color: '#7A3B12', bg: '#F7E1CC', border: '#D4A173' },
  { id: 'matcha', label: '+Matcha', shortLabel: 'Matcha', emoji: '🍵', color: '#2F612F', bg: '#DFEFDC', border: '#8BB888' },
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
  { name: 'Toast Berry', main: 'toast', garnishes: ['stroberi'] },
  { name: 'Toast Krim Keju', main: 'toast', garnishes: ['krim_keju'] },
];

const COFFEE_RECIPES: CoffeeRecipe[] = [
  { name: 'Iced Americano', mixes: ['es_batu'] },
  { name: 'Caffe Latte', mixes: ['susu'] },
  { name: 'Kopi Susu Aren', mixes: ['susu', 'gula_aren'] },
  { name: 'Es Kopi Aren', mixes: ['es_batu', 'gula_aren'] },
  { name: 'Matcha Latte', mixes: ['susu', 'matcha'] },
  { name: 'Iced Matcha', mixes: ['es_batu', 'matcha'] },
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

interface TrayPlateState {
  main: FoodMainId | null;
  garnishes: GarnishId[];
  quality: 'perfect' | 'near_burnt';
}

interface TrayCupState {
  hasEspresso: boolean;
  mixes: CoffeeMixId[];
}

interface OrderTicket {
  id: string;
  guest: GuestDef;
  food: FoodRecipe;
  coffee: CoffeeRecipe;
  patienceSec: number;
  maxPatienceSec: number;
}

type DragPayload =
  | { kind: 'plate'; label: string; img: string }
  | { kind: 'glass'; label: string; img: string }
  | { kind: 'raw_food'; id: FoodMainId; label: string; img: string }
  | { kind: 'cooked_food'; id: FoodMainId; label: string; img: string }
  | { kind: 'garnish'; id: GarnishId; label: string; emoji: string }
  | { kind: 'espresso'; label: string; img: string }
  | { kind: 'mix'; id: CoffeeMixId; label: string; emoji: string }
  | { kind: 'tray'; label: string; img: string };

interface ActiveDrag {
  payload: DragPayload;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
}

const TARGET_CUSTOMERS = 8;

function sameSet<T extends string>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x));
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
  const shiftDurationSec = isHeadChef ? 65 : 68;
  const maxActiveTickets = isHeadChef ? 3 : 2;

  const [phase, setPhase] = useState<'playing' | 'summary'>('playing');
  const [timeLeft, setTimeLeft] = useState(shiftDurationSec);
  const [tickets, setTickets] = useState<OrderTicket[]>([]);
  const [oven, setOven] = useState<OvenState>({ main: null, status: 'empty', progress: 0 });
  const [espresso, setEspresso] = useState<EspressoState>({ status: 'empty', progress: 0 });
  const [trayPlate, setTrayPlate] = useState<TrayPlateState | null>(null);
  const [trayCup, setTrayCup] = useState<TrayCupState | null>(null);

  const [servedCount, setServedCount] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [burntCount, setBurntCount] = useState(0);
  const [foodieCount, setFoodieCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [tipEarned, setTipEarned] = useState(0);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'bad' | 'info' } | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [hoverZone, setHoverZone] = useState<string | null>(null);

  const ticketSeqRef = useRef(1);
  const spawnAccumRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const foodieAffinitiesRef = useRef<Record<string, number>>({});
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);

  // Drop zone refs
  const customerZoneRef = useRef<HTMLDivElement | null>(null);
  const trayZoneRef = useRef<HTMLDivElement | null>(null);
  const ovenZoneRef = useRef<HTMLDivElement | null>(null);
  const trashZoneRef = useRef<HTMLButtonElement | null>(null);

  const showToast = useCallback((text: string, tone: 'ok' | 'bad' | 'info' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1550);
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
      const maxPatienceSec = isHeadChef ? (isFoodie ? 34 : 38) : 44;
      return {
        id: `kafe_${no}_${Date.now()}`,
        guest,
        food,
        coffee,
        patienceSec: maxPatienceSec,
        maxPatienceSec,
      };
    },
    [isHeadChef]
  );

  useEffect(() => {
    setTickets([createTicket(true), createTicket(false)]);
  }, [createTicket]);

  // Game loop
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
        const speed = isHeadChef ? 1.4 : 1.2;
        const nextProg = Math.min(100, prev.progress + speed);
        let status: OvenStatus = prev.status;
        if (nextProg >= 100) {
          status = 'burnt';
          setBurntCount((b) => b + 1);
          soundFX.playCookResult('burnt');
        } else if (nextProg >= 80) {
          status = 'overcook_warn';
        } else if (nextProg >= 45) {
          status = 'ready';
        } else {
          status = 'cooking';
        }
        return { ...prev, progress: nextProg, status };
      });

      setEspresso((prev) => {
        if (prev.status !== 'brewing') return prev;
        const nextProg = Math.min(100, prev.progress + 5.8);
        return nextProg >= 100
          ? { status: 'ready', progress: 100 }
          : { status: 'brewing', progress: nextProg };
      });

      setTickets((prev) => {
        let expired = 0;
        const updated = prev
          .map((t, idx) => (idx === 0 ? { ...t, patienceSec: t.patienceSec - dt } : t))
          .filter((t, idx) => {
            if (idx === 0 && t.patienceSec <= 0) {
              expired += 1;
              return false;
            }
            return true;
          });
        if (expired > 0) {
          setFailedCount((f) => f + expired);
          setStreak(0);
          showToast('Pelanggan kabur! Bon habis waktu.', 'bad');
        }
        return updated;
      });

      spawnAccumRef.current += dt;
      const spawnInterval = isHeadChef ? 6.0 : 7.5;
      if (spawnAccumRef.current >= spawnInterval) {
        spawnAccumRef.current = 0;
        setTickets((prev) => (prev.length < maxActiveTickets ? [...prev, createTicket()] : prev));
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [phase, isHeadChef, maxActiveTickets, createTicket, showToast]);

  const activeTicket = tickets[0] ?? null;

  const isPlateMatched = useMemo(() => {
    if (!activeTicket || !trayPlate?.main) return false;
    return (
      trayPlate.main === activeTicket.food.main &&
      sameSet(trayPlate.garnishes, activeTicket.food.garnishes)
    );
  }, [activeTicket, trayPlate]);

  const isCupMatched = useMemo(() => {
    if (!activeTicket || !trayCup?.hasEspresso) return false;
    return sameSet(trayCup.mixes, activeTicket.coffee.mixes);
  }, [activeTicket, trayCup]);

  const canServeNow = Boolean(activeTicket && trayPlate?.main && trayCup?.hasEspresso);

  // Core actions
  const placePlateOnTray = useCallback(() => {
    soundFX.tap();
    setTrayPlate((prev) => prev ?? { main: null, garnishes: [], quality: 'perfect' });
  }, []);

  const placeGlassOnTray = useCallback(() => {
    soundFX.tap();
    setTrayCup((prev) => prev ?? { hasEspresso: false, mixes: [] });
  }, []);

  const startBaking = useCallback(
    (mainId: FoodMainId) => {
      if (phase !== 'playing') return;
      if (oven.status === 'burnt') {
        soundFX.playCookResult('burnt');
        showToast('Oven gosong! Drag/tap Buang dulu.', 'bad');
        return;
      }
      if (oven.main) {
        showToast('Oven masih dipakai!', 'info');
        return;
      }
      soundFX.tap();
      setOven({ main: mainId, status: 'cooking', progress: 0 });
    },
    [phase, oven, showToast]
  );

  const collectOvenToTray = useCallback(() => {
    if (!oven.main) return;
    if (oven.status === 'burnt') {
      soundFX.tap();
      setOven({ main: null, status: 'empty', progress: 0 });
      showToast('Makanan gosong dibuang.', 'info');
      return;
    }
    if (oven.status === 'cooking') {
      showToast('Belum matang! Tunggu bar hijau.', 'info');
      return;
    }
    if (trayPlate?.main) {
      showToast('Piring sudah terisi makanan!', 'info');
      return;
    }
    soundFX.tap();
    const quality: 'perfect' | 'near_burnt' =
      oven.status === 'overcook_warn' ? 'near_burnt' : 'perfect';
    setTrayPlate((prev) => ({
      main: oven.main!,
      garnishes: prev?.garnishes ?? [],
      quality,
    }));
    setOven({ main: null, status: 'empty', progress: 0 });
  }, [oven, trayPlate, showToast]);

  const applyGarnish = useCallback(
    (gId: GarnishId) => {
      if (!trayPlate?.main) {
        showToast('Taruh makanan matang ke Piring dulu!', 'info');
        return;
      }
      soundFX.tap();
      setTrayPlate((prev) => {
        if (!prev || !prev.main) return prev;
        const has = prev.garnishes.includes(gId);
        return {
          ...prev,
          garnishes: has ? prev.garnishes.filter((x) => x !== gId) : [...prev.garnishes, gId],
        };
      });
    },
    [trayPlate, showToast]
  );

  const startOrCollectEspresso = useCallback(() => {
    if (phase !== 'playing') return;
    if (espresso.status === 'empty') {
      soundFX.tap();
      setEspresso({ status: 'brewing', progress: 0 });
      return;
    }
    if (espresso.status === 'ready') {
      if (trayCup?.hasEspresso) {
        showToast('Gelas di nampan sudah terisi kopi!', 'info');
        return;
      }
      soundFX.tap();
      setTrayCup((prev) => ({ hasEspresso: true, mixes: prev?.mixes ?? [] }));
      setEspresso({ status: 'empty', progress: 0 });
    }
  }, [phase, espresso, trayCup, showToast]);

  const applyMix = useCallback(
    (mixId: CoffeeMixId) => {
      if (!trayCup?.hasEspresso) {
        showToast('Seduh & tuang Espresso ke Gelas dulu!', 'info');
        return;
      }
      soundFX.tap();
      setTrayCup((prev) => {
        if (!prev || !prev.hasEspresso) return prev;
        const has = prev.mixes.includes(mixId);
        return {
          ...prev,
          mixes: has ? prev.mixes.filter((x) => x !== mixId) : [...prev.mixes, mixId],
        };
      });
    },
    [trayCup, showToast]
  );

  const handleTrash = useCallback(() => {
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
  }, [oven.status, trayPlate, trayCup, showToast]);

  const handleServe = useCallback(() => {
    if (!trayPlate?.main || !trayCup?.hasEspresso) {
      showToast('Lengkapi Piring + Kopi di Nampan dulu!', 'info');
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
      showToast('Pesanan salah! Cek bon lagi ya.', 'bad');
      return;
    }

    const servedTicket = tickets[matchIdx];
    const isPerfect = trayPlate.quality === 'perfect';
    const isFoodieHit = Boolean(servedTicket.guest.isFoodie && isPerfect);
    const baseTip = isHeadChef ? 14000 : 10000;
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

  // Unified Drag & Drop (Mouse + Touch Pointer Events)
  const hitTest = (x: number, y: number, el: HTMLElement | null): boolean => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12;
  };

  const detectZone = (x: number, y: number): string | null => {
    if (hitTest(x, y, trashZoneRef.current)) return 'trash';
    if (hitTest(x, y, customerZoneRef.current)) return 'customer';
    if (hitTest(x, y, trayZoneRef.current)) return 'tray';
    if (hitTest(x, y, ovenZoneRef.current)) return 'oven';
    return null;
  };

  const beginDrag = (e: React.PointerEvent, payload: DragPayload) => {
    if (phase !== 'playing') return;
    e.preventDefault();
    const drag: ActiveDrag = {
      payload,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
    dragRef.current = drag;
    setActiveDrag(drag);
    setHoverZone(detectZone(e.clientX, e.clientY));
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      const next: ActiveDrag = {
        ...cur,
        x: e.clientX,
        y: e.clientY,
        moved: cur.moved || dist > 10,
      };
      dragRef.current = next;
      setActiveDrag(next);
      setHoverZone(detectZone(e.clientX, e.clientY));
    };

    const onUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      dragRef.current = null;
      setActiveDrag(null);
      setHoverZone(null);

      const zone = detectZone(e.clientX, e.clientY);
      const p = cur.payload;

      if (!cur.moved) {
        if (p.kind === 'plate') placePlateOnTray();
        else if (p.kind === 'glass') placeGlassOnTray();
        else if (p.kind === 'raw_food') startBaking(p.id);
        else if (p.kind === 'cooked_food') collectOvenToTray();
        else if (p.kind === 'garnish') applyGarnish(p.id);
        else if (p.kind === 'espresso') startOrCollectEspresso();
        else if (p.kind === 'mix') applyMix(p.id);
        return;
      }

      if (zone === 'trash') {
        if (p.kind === 'cooked_food' || p.kind === 'tray') {
          handleTrash();
        }
        return;
      }
      if (p.kind === 'plate' && zone === 'tray') placePlateOnTray();
      else if (p.kind === 'glass' && zone === 'tray') placeGlassOnTray();
      else if (p.kind === 'raw_food' && (zone === 'oven' || zone === 'tray')) startBaking(p.id);
      else if (p.kind === 'cooked_food' && zone === 'tray') collectOvenToTray();
      else if (p.kind === 'garnish' && zone === 'tray') applyGarnish(p.id);
      else if (p.kind === 'espresso' && zone === 'tray') startOrCollectEspresso();
      else if (p.kind === 'mix' && zone === 'tray') applyMix(p.id);
      else if (p.kind === 'tray' && zone === 'customer') handleServe();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [
    phase,
    placePlateOnTray,
    placeGlassOnTray,
    startBaking,
    collectOvenToTray,
    applyGarnish,
    startOrCollectEspresso,
    applyMix,
    handleTrash,
    handleServe,
  ]);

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
    const basePay = isHeadChef
      ? getBogaCareerRank(state.bogaTotalShifts || 0).dailyBasePay
      : job.pay;
    const tegarBonus =
      (state.affinity?.tegar || 0) >= 70 && isHeadChef
        ? Math.round((basePay * 0.15) / 1000) * 1000
        : 0;
    const totalBonus = tipEarned + tegarBonus;
    return { rawScore, grade, basePay, tegarBonus, totalBonus };
  }, [
    servedCount,
    perfectCount,
    foodieCount,
    bestStreak,
    failedCount,
    burntCount,
    isHeadChef,
    job.pay,
    state.affinity,
    state.bogaTotalShifts,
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
            <div className="font-display font-bold text-base">{servedCount}</div>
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
            <span className="font-bold tabular-nums">{formatRupiah(summary.basePay)}</span>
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
            <span className="text-[#2F6842] tabular-nums">{formatRupiah(summary.basePay + summary.totalBonus)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F2E3CE] border border-[#6D4832]/15">
          <img
            src={`${NPC_CUTOUT_IMG}/tegar_${summary.grade === 'C' ? 'tired' : 'happy'}.png`}
            alt="Bang Tegar"
            className="w-11 h-11 object-contain shrink-0"
          />
          <p className="text-[11px] leading-snug text-[#4A2E1B]">
            <strong className="text-[#9A4B16]">Bang Tegar:</strong>{' '}
            {summary.grade === 'A'
              ? '“Gokil, tempo kafe sore rapi banget! Kopi pas, pastry cantik, tamu pada seneng.”'
              : summary.grade === 'B'
                ? '“Lumayan mantap buat shift sore! Tinggal rapihin drag & drop topping biar makin ngebut.”'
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
  const customerPct = Math.min(100, (servedCount / TARGET_CUSTOMERS) * 100);
  const espressoVisual =
    trayCup && trayCup.mixes.length > 0
      ? `${KAFE_IMG}/cup_iced.png`
      : `${KAFE_IMG}/cup_espresso.png`;
  const comboMult = Math.min(4, Math.max(1, streak + 1));

  return (
    <div
      ref={stageRef}
      className="sak-kafe-stage relative w-full h-full max-h-[100dvh] flex flex-col overflow-hidden text-[#3B2316]"
    >
      {/* NEW ILLUSTRATED CAFE BACKGROUND (`cafe_bg_pastry.jpg`) */}
      <img
        src={`${KAFE_IMG}/cafe_bg_pastry.jpg`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
      />

      {/* 1. COMPACT WOOD HEADER */}
      <div className="sak-kafe-header relative z-10 shrink-0 px-3 py-1.5 bg-gradient-to-b from-[#A97144] to-[#8C5932] border-b-2 border-[#5D391F] text-[#FFF9EE] flex items-center justify-between shadow-md">
        <div className="w-7 shrink-0" />
        <div className="text-center min-w-0 leading-tight sak-kafe-header-title">
          <h2 className="font-display font-extrabold text-sm sm:text-base tracking-wide drop-shadow-sm whitespace-nowrap">
            ☕ KAFE KOPI SENJA
          </h2>
          <p className="sak-kafe-header-sub text-[10px] font-semibold text-[#F6E2C5] whitespace-nowrap">
            Shift Sore: Pastry &amp; Line Cook
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Keluar"
          className="w-7 h-7 rounded-lg bg-[#FFF4E0] hover:bg-white text-[#5D391F] border border-[#5D391F]/50 flex items-center justify-center shadow-sm cursor-pointer shrink-0"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* 2. SUB-HUD (Pelanggan / Antrean · Timer · Combo) */}
      <div className="sak-kafe-subhud relative z-10 shrink-0 px-2 pt-1.5 pb-1 flex items-center justify-between gap-1.5">
        <div className="bg-[#FFF6E6]/95 border-[1.5px] border-[#8A5B36] rounded-xl px-2 py-1 shadow-sm min-w-[106px]">
          <div className="text-[9.5px] font-extrabold text-[#4A2E1B] leading-none tabular-nums whitespace-nowrap">
            Pelanggan: {servedCount} / {TARGET_CUSTOMERS}
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-[#DFCEB5] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#6E472B] transition-all duration-200"
              style={{ width: `${customerPct}%` }}
            />
          </div>
          <div className="mt-0.5 text-[9px] font-bold text-[#7A543E] leading-none whitespace-nowrap">
            Antrean: {Math.max(0, tickets.length - 1)}
          </div>
        </div>

        <div className="bg-[#FCECCF]/98 border-2 border-[#7A4B2A] rounded-xl px-3 py-1 shadow flex items-center gap-1 font-display font-extrabold text-sm sm:text-base text-[#4A2A16] tabular-nums whitespace-nowrap">
          <Clock className="w-4 h-4 text-[#7A4B2A]" />
          {Math.ceil(timeLeft)}s
        </div>

        <div className="bg-[#FFF6E6]/95 border-[1.5px] border-[#8A5B36] rounded-xl px-2 py-1 shadow-sm text-[10px] font-extrabold text-[#4A2E1B] tabular-nums whitespace-nowrap">
          Combo x{comboMult} · <span className="text-[#2F6842]">+{formatRupiah(tipEarned)}</span>
        </div>
      </div>

      {/* 3. FULL-WIDTH CUSTOMER COUNTER (TRANSPARENT CUTOUT + W-FIT ORDER BUBBLE) */}
      <div
        ref={customerZoneRef}
        className={`sak-kafe-counter-row relative z-10 shrink-0 mx-2 px-1 pt-0.5 flex items-end gap-2 min-h-[104px] sm:min-h-[116px] rounded-2xl transition-all ${
          hoverZone === 'customer' && activeDrag?.payload.kind === 'tray'
            ? 'ring-3 ring-[#2F6842] bg-[#E8F6EC]/45'
            : ''
        }`}
      >
        {activeTicket ? (
          <>
            {/* Left: Transparent NPC Cutout (NO white box, NO border, NO rounded frame, NO shadow) */}
            <div className="sak-kafe-npc-box relative shrink-0 w-[86px] sm:w-[100px] h-[102px] sm:h-[114px] flex items-end justify-center bg-transparent">
              <img
                src={`${NPC_CUTOUT_IMG}/${activeTicket.guest.id}_${activeGuestExpr}.png`}
                alt={activeTicket.guest.name}
                className="w-full h-full object-contain object-bottom bg-transparent pointer-events-none select-none"
              />
              {activeTicket.guest.isFoodie && (
                <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#C25E7C] text-white flex items-center justify-center shadow border border-white">
                  <Camera className="w-3 h-3" />
                </span>
              )}
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#4B2C1B]/92 text-[#FFF5E4] text-[9.5px] font-bold whitespace-nowrap shadow">
                {activeTicket.guest.name}
              </span>
            </div>

            {/* Right: Fit-content Order Speech Bubble (never full-width stretch, never clips text) */}
            <div className="sak-kafe-bubble w-fit min-w-[180px] max-w-[320px] mb-2 bg-[#FFFDF8]/96 border-2 border-[#7A4B2A] rounded-2xl rounded-bl-sm px-3 py-1.5 shadow-md">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold text-[#7A543E] leading-none">
                  Pesanan:
                </span>
                {activeTicket.guest.isFoodie && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FFE3EC] text-[#A22F52] text-[9px] font-extrabold whitespace-nowrap">
                    📸 Foodie 2× Tip
                  </span>
                )}
              </div>

              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                {activeFoodMain && (
                  <img
                    src={activeFoodMain.img}
                    alt={activeFoodMain.label}
                    className="w-5 h-5 object-contain shrink-0"
                  />
                )}
                <span className="text-[12px] font-extrabold text-[#3B2316] leading-tight whitespace-nowrap">
                  {activeFoodMain?.label}
                </span>
                {activeTicket.food.garnishes.map((gid) => {
                  const g = getGarnishDef(gid);
                  const done = Boolean(trayPlate?.garnishes.includes(gid));
                  return (
                    <span
                      key={gid}
                      className="px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold border whitespace-nowrap leading-none"
                      style={{
                        background: done ? '#2F6842' : g.bg,
                        color: done ? '#FFFFFF' : g.color,
                        borderColor: done ? '#2F6842' : g.border,
                      }}
                    >
                      {done ? '✓ ' : '+'}
                      {g.shortLabel}
                    </span>
                  );
                })}
              </div>

              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <img
                  src={`${KAFE_IMG}/cup_espresso.png`}
                  alt="Kopi"
                  className="w-4 h-4 object-contain shrink-0"
                />
                <span className="text-[11.5px] font-bold text-[#4A2E1B] leading-tight whitespace-nowrap">
                  {activeTicket.coffee.name}
                </span>
                <span className="text-[9.5px] font-bold text-[#7A543E] whitespace-nowrap">
                  (Espresso
                </span>
                {activeTicket.coffee.mixes.map((mid) => {
                  const m = getMixDef(mid);
                  const done = Boolean(trayCup?.hasEspresso && trayCup.mixes.includes(mid));
                  return (
                    <span
                      key={mid}
                      className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border whitespace-nowrap leading-none"
                      style={{
                        background: done ? '#2F6842' : m.bg,
                        color: done ? '#FFFFFF' : m.color,
                        borderColor: done ? '#2F6842' : m.border,
                      }}
                    >
                      {done ? '✓ ' : '+'}
                      {m.shortLabel}
                    </span>
                  );
                })}
                <span className="text-[9.5px] font-bold text-[#7A543E]">)</span>
              </div>

              {/* Patience progress bar */}
              <div className="mt-1.5 h-2 w-full rounded-full bg-[#E6D6BC] overflow-hidden">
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
          </>
        ) : (
          <div className="text-xs font-bold bg-[#FFFDF8]/92 px-3 py-1.5 rounded-xl mb-3">
            Menunggu pelanggan...
          </div>
        )}
      </div>

      {/* TOAST (centered float) */}
      {toast && (
        <div className="relative z-30 pointer-events-none flex justify-center -my-2">
          <div
            className={`px-3 py-0.5 rounded-full text-[10.5px] font-extrabold shadow-lg border whitespace-nowrap ${
              toast.tone === 'ok'
                ? 'bg-[#2F6842] text-white border-[#B9E8C6]'
                : toast.tone === 'bad'
                  ? 'bg-[#A63A2B] text-white border-[#FFC6BD]'
                  : 'bg-[#FFFDF8] text-[#4A2E1B] border-[#7A4B2A]/40'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* 4. LOWER WORKSPACE — 2 PROPORTIONAL COLUMNS */}
      <div className="sak-kafe-work relative z-10 flex-1 min-h-0 px-2 pb-1.5 pt-1 flex gap-2 overflow-hidden">
        {/* LEFT COLUMN: NAMPAN RAKIT + (PIRING | GELAS | SAJIKAN/BUANG) */}
        <div className="sak-kafe-col-left w-[52%] min-w-0 min-h-0 flex flex-col justify-between gap-2">
          {/* NAMPAN RAKIT */}
          <div
            ref={trayZoneRef}
            onPointerDown={(e) => {
              if (!canServeNow) return;
              beginDrag(e, {
                kind: 'tray',
                label: 'Sajikan Nampan',
                img: activeFoodMain?.img || `${KAFE_IMG}/croissant.png`,
              });
            }}
            className={`relative flex-1 min-h-0 rounded-2xl border-[2.5px] px-2 py-2 shadow-lg transition-all flex flex-col items-center justify-center touch-none ${
              hoverZone === 'tray' && activeDrag
                ? 'border-[#2F6842] bg-[#E8F6EC]/95 scale-[1.01]'
                : 'border-[#8C5B34] bg-[#DEB887]/90'
            } ${canServeNow ? 'cursor-grab active:cursor-grabbing' : ''}`}
            style={{
              boxShadow: 'inset 0 2px 6px rgba(93,53,27,0.28), 0 6px 14px rgba(40,20,8,0.22)',
            }}
          >
            <div className="w-full flex-1 min-h-0 grid grid-cols-2 gap-1.5">
              {/* Slot Piring */}
              <div
                className={`rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-1 transition-colors ${
                  isPlateMatched
                    ? 'border-[#2F6842] bg-[#E7F6EC]'
                    : trayPlate
                      ? 'border-[#A66A36] bg-[#FFF8EC]'
                      : 'border-[#8A613B]/65 bg-[#F4DFC0]/72'
                }`}
              >
                {trayPlate?.main ? (
                  <>
                    <img
                      src={getMainDef(trayPlate.main).img}
                      alt={trayPlate.main}
                      className="w-11 h-11 sm:w-12 sm:h-12 object-contain drop-shadow pointer-events-none"
                    />
                    <div className="flex flex-wrap justify-center gap-0.5 mt-0.5">
                      {trayPlate.garnishes.length === 0 ? (
                        <span className="text-[9px] font-bold text-[#7A543E] whitespace-nowrap">
                          +Topping
                        </span>
                      ) : (
                        trayPlate.garnishes.map((g) => (
                          <span
                            key={g}
                            className="px-1 rounded text-[8.5px] font-extrabold whitespace-nowrap"
                            style={{ background: getGarnishDef(g).bg, color: getGarnishDef(g).color }}
                          >
                            {getGarnishDef(g).shortLabel}
                          </span>
                        ))
                      )}
                    </div>
                  </>
                ) : trayPlate ? (
                  <span className="text-[9.5px] font-extrabold text-[#6D4832] text-center leading-tight">
                    🍽️ Piring Siap
                  </span>
                ) : (
                  <span className="text-[10px] font-extrabold text-[#7D5634] text-center">
                    Slot Piring
                  </span>
                )}
              </div>

              {/* Slot Gelas */}
              <div
                className={`rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-1 transition-colors ${
                  isCupMatched
                    ? 'border-[#2F6842] bg-[#E7F6EC]'
                    : trayCup
                      ? 'border-[#A66A36] bg-[#FFF8EC]'
                      : 'border-[#8A613B]/65 bg-[#F4DFC0]/72'
                }`}
              >
                {trayCup?.hasEspresso ? (
                  <>
                    <img
                      src={espressoVisual}
                      alt="Kopi"
                      className="w-11 h-11 sm:w-12 sm:h-12 object-contain drop-shadow pointer-events-none"
                    />
                    <div className="flex flex-wrap justify-center gap-0.5 mt-0.5">
                      {trayCup.mixes.length === 0 ? (
                        <span className="text-[9px] font-bold text-[#7A543E] whitespace-nowrap">
                          +Mix
                        </span>
                      ) : (
                        trayCup.mixes.map((m) => (
                          <span
                            key={m}
                            className="px-1 rounded text-[8.5px] font-extrabold whitespace-nowrap"
                            style={{ background: getMixDef(m).bg, color: getMixDef(m).color }}
                          >
                            {getMixDef(m).shortLabel}
                          </span>
                        ))
                      )}
                    </div>
                  </>
                ) : trayCup ? (
                  <span className="text-[9.5px] font-extrabold text-[#6D4832] text-center leading-tight">
                    🥛 Gelas Siap
                  </span>
                ) : (
                  <span className="text-[10px] font-extrabold text-[#7D5634] text-center">
                    Slot Gelas
                  </span>
                )}
              </div>
            </div>

            <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF7E8] border border-[#8A5B36]/60 text-[9px] font-extrabold tracking-wide text-[#5D391F] shadow-sm whitespace-nowrap">
              {canServeNow ? 'NAMPAN SIAP • KLIK SAJIKAN' : 'NAMPAN RAKIT'}
            </span>
          </div>

          {/* BOTTOM ROW: PIRING | GELAS | SAJIKAN/BUANG */}
          <div className="shrink-0 grid grid-cols-[1fr_1fr_1.15fr] gap-1.5 items-stretch">
            <button
              type="button"
              onClick={placePlateOnTray}
              className="rounded-xl bg-[#D9B689]/92 hover:bg-[#E4C498] active:scale-[0.97] border-2 border-[#7A4B2A] p-1 flex flex-col items-center justify-between shadow-sm cursor-pointer transition-transform"
            >
              <img
                src={`${KAFE_IMG}/stack_plates.png`}
                alt="Piring"
                className="w-10 h-10 sm:w-12 sm:h-12 object-contain pointer-events-none"
              />
              <span className="px-1.5 rounded bg-[#FFF7E8] text-[9px] font-extrabold text-[#5D391F] whitespace-nowrap">
                PIRING
              </span>
            </button>

            <button
              type="button"
              onClick={placeGlassOnTray}
              className="rounded-xl bg-[#D9B689]/92 hover:bg-[#E4C498] active:scale-[0.97] border-2 border-[#7A4B2A] p-1 flex flex-col items-center justify-between shadow-sm cursor-pointer transition-transform"
            >
              <img
                src={`${KAFE_IMG}/stack_glasses.png`}
                alt="Gelas"
                className="w-10 h-10 sm:w-12 sm:h-12 object-contain pointer-events-none"
              />
              <span className="px-1.5 rounded bg-[#FFF7E8] text-[9px] font-extrabold text-[#5D391F] whitespace-nowrap">
                GELAS
              </span>
            </button>

            <div className="flex flex-col gap-1 justify-between">
              <button
                type="button"
                onClick={handleServe}
                disabled={!canServeNow}
                className={`flex-1 rounded-xl font-display font-extrabold text-[11px] flex items-center justify-center gap-1 shadow-md border-b-[3px] transition-all cursor-pointer whitespace-nowrap px-1.5 ${
                  canServeNow
                    ? 'bg-[#5A9346] hover:bg-[#4E803C] border-[#38602B] text-white'
                    : 'bg-[#7A9A6B]/75 border-[#58724B] text-[#FFF8EC]/85 cursor-not-allowed'
                }`}
              >
                <Bell className="w-3.5 h-3.5 shrink-0" />
                SAJIKAN
              </button>
              <button
                ref={trashZoneRef}
                type="button"
                onClick={handleTrash}
                className={`flex-1 rounded-xl font-display font-extrabold text-[11px] flex items-center justify-center gap-1 shadow-md border-b-[3px] transition-all cursor-pointer whitespace-nowrap px-1.5 ${
                  hoverZone === 'trash'
                    ? 'bg-[#D64B3C] border-[#8E2B20] text-white scale-[1.03]'
                    : 'bg-[#C4493C] hover:bg-[#AE3F33] border-[#882D24] text-white'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                BUANG
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: OVEN & PASTRY + MESIN KOPI */}
        <div className="sak-kafe-col-right w-[48%] min-w-0 min-h-0 flex flex-col justify-between gap-2">
          {/* CARD 1: OVEN & PASTRY */}
          <div
            ref={ovenZoneRef}
            className="sak-kafe-card rounded-2xl bg-[#FFF6E7]/96 border-2 border-[#96653D] p-1.5 shadow-lg flex flex-col gap-1.5 transition-all"
          >
            <div className="flex items-center justify-between gap-1 px-0.5">
              <span className="text-[10.5px] font-extrabold tracking-wide text-[#5D391F] flex items-center gap-1 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5 text-[#C96B36] shrink-0" />
                OVEN &amp; PASTRY
              </span>
              {oven.main && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[8.5px] font-extrabold whitespace-nowrap ${
                    oven.status === 'burnt'
                      ? 'bg-[#C4493C] text-white'
                      : oven.status === 'ready' || oven.status === 'overcook_warn'
                        ? 'bg-[#2F6842] text-white animate-pulse'
                        : 'bg-[#EFE0C7] text-[#6D4832]'
                  }`}
                >
                  {oven.status === 'burnt'
                    ? 'Gosong!'
                    : oven.status === 'ready' || oven.status === 'overcook_warn'
                      ? 'Ambil!'
                      : `${Math.round(oven.progress)}%`}
                </span>
              )}
            </div>

            {oven.main ? (
              <button
                type="button"
                onClick={collectOvenToTray}
                className={`w-full text-left rounded-xl border-2 p-1.5 flex items-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform ${
                  oven.status === 'burnt'
                    ? 'bg-[#FDE4E1] border-[#C4493C]'
                    : oven.status === 'ready'
                      ? 'bg-[#E8F6EC] border-[#2F6842]'
                      : oven.status === 'overcook_warn'
                        ? 'bg-[#FFF0D6] border-[#D9822B]'
                        : 'bg-[#FFF9EE] border-[#C9A67E]'
                }`}
              >
                <img
                  src={getMainDef(oven.main).img}
                  alt={oven.main}
                  className="w-9 h-9 object-contain pointer-events-none shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-extrabold text-[#3B2316] leading-tight">
                    {oven.status === 'burnt'
                      ? 'Gosong! Klik Buang'
                      : oven.status === 'overcook_warn'
                        ? 'Hampir Gosong! Klik'
                        : oven.status === 'ready'
                          ? `${getMainDef(oven.main).label} Matang! Klik`
                          : getMainDef(oven.main).label}
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-[#E5D3B8] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{
                        width: `${oven.progress}%`,
                        background:
                          oven.status === 'burnt'
                            ? '#C4493C'
                            : oven.status === 'overcook_warn'
                              ? '#D9822B'
                              : oven.status === 'ready'
                                ? '#2F6842'
                                : '#C9822B',
                      }}
                    />
                  </div>
                </div>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-1">
                {FOOD_MAINS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => startBaking(m.id)}
                    className="rounded-lg bg-[#FDF8EF] hover:bg-[#F5E7CE] active:scale-[0.96] border border-[#C9A67E] py-1 px-1 flex items-center justify-center gap-1 shadow-2xs cursor-pointer whitespace-nowrap transition-transform"
                  >
                    <img src={m.img} alt={m.label} className="w-4 h-4 object-contain pointer-events-none shrink-0" />
                    <span className="text-[10px] font-extrabold text-[#4A2E1B] leading-none">
                      {m.label}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* 2x2 Topping pills */}
            <div className="grid grid-cols-2 gap-1">
              {GARNISHES.map((g) => {
                const active = Boolean(trayPlate?.garnishes.includes(g.id));
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => applyGarnish(g.id)}
                    className="rounded-lg py-1 px-1 text-[10px] font-extrabold border flex items-center justify-center gap-0.5 shadow-2xs cursor-pointer active:scale-[0.96] whitespace-nowrap transition-transform"
                    style={{
                      background: active ? '#2F6842' : g.bg,
                      color: active ? '#FFFFFF' : g.color,
                      borderColor: active ? '#2F6842' : g.border,
                    }}
                  >
                    <span className="pointer-events-none text-[10px]">{active ? '✓' : g.emoji}</span>
                    <span>{g.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CARD 2: MESIN KOPI */}
          <div className="sak-kafe-card rounded-2xl bg-[#FFF6E7]/96 border-2 border-[#96653D] p-1.5 shadow-lg flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-1 px-0.5">
              <span className="text-[10.5px] font-extrabold tracking-wide text-[#5D391F] whitespace-nowrap">
                ☕ MESIN KOPI
              </span>
              {espresso.status === 'ready' && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#2F6842] text-white text-[8.5px] font-extrabold animate-pulse whitespace-nowrap">
                  Ambil!
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={startOrCollectEspresso}
              disabled={espresso.status === 'brewing'}
              className={`w-full rounded-xl py-1.5 px-2 border-[1.5px] font-extrabold text-[10.5px] flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap active:scale-[0.98] ${
                espresso.status === 'ready'
                  ? 'bg-[#E7F6EC] border-[#2F6842] text-[#2F6842]'
                  : espresso.status === 'brewing'
                    ? 'bg-[#FBF0D9] border-[#C9822B] text-[#8A4B12] cursor-wait'
                    : 'bg-[#F5E7CE] hover:bg-[#EEDBBA] border-[#B98D61] text-[#4A2E1B]'
              }`}
            >
              <img
                src={`${KAFE_IMG}/cup_espresso.png`}
                alt=""
                className="w-4 h-4 object-contain pointer-events-none shrink-0"
              />
              {espresso.status === 'ready'
                ? 'Ambil Espresso!'
                : espresso.status === 'brewing'
                  ? `Menyeduh ${Math.round(espresso.progress)}%`
                  : 'Seduh Espresso'}
            </button>

            <div className="grid grid-cols-2 gap-1">
              {COFFEE_MIXES.map((m) => {
                const active = Boolean(trayCup?.mixes.includes(m.id));
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => applyMix(m.id)}
                    className="rounded-lg py-1 px-1 text-[10px] font-extrabold border flex items-center justify-center gap-0.5 shadow-2xs cursor-pointer active:scale-[0.96] whitespace-nowrap transition-transform"
                    style={{
                      background: active ? '#2F6842' : m.bg,
                      color: active ? '#FFFFFF' : m.color,
                      borderColor: active ? '#2F6842' : m.border,
                    }}
                  >
                    <span className="pointer-events-none text-[10px]">{active ? '✓' : m.emoji}</span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 5. SINGLE-LINE FOOTER */}
      <div className="sak-kafe-footer relative z-10 shrink-0 px-2 pb-1.5 flex justify-center">
        <div className="px-3 py-1 rounded-full bg-[#FFF7E8]/95 border border-[#8A5B36]/70 text-[10px] sm:text-[11px] font-extrabold text-[#5D391F] shadow-sm whitespace-nowrap">
          Panggang &amp; Seduh → Klik Topping/Mix → Klik SAJIKAN!
        </div>
      </div>

      {/* FLOATING DRAG GHOST */}
      {activeDrag && activeDrag.moved && (
        <div
          className="fixed z-[120] pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{ left: activeDrag.x, top: activeDrag.y }}
        >
          {'img' in activeDrag.payload ? (
            <div className="bg-[#FFFDF8]/95 border-2 border-[#7A4B2A] rounded-2xl p-1.5 shadow-2xl flex items-center gap-1">
              <img src={activeDrag.payload.img} alt="" className="w-10 h-10 object-contain" />
            </div>
          ) : (
            <div className="bg-[#FFFDF8]/95 border-2 border-[#7A4B2A] rounded-full px-2.5 py-1 shadow-2xl text-xs font-extrabold text-[#4A2E1B] whitespace-nowrap">
              {activeDrag.payload.emoji} {activeDrag.payload.label}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
