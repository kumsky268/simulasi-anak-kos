import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Crown, Flame, Sparkles, Star, Timer, X } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { formatRupiah, type MiniGamePerformance } from '../game/state/GameStore';
import type { GameState, JobConfig } from '../game/types';

interface Props {
  state: GameState;
  job: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onCancel: () => void;
}

type DayKey = 1 | 2 | 3 | 4 | 5;
type ComponentKind = 'rice' | 'main' | 'sambal' | 'drink';

const IMG_BASE = './assets/minigames/kantin';
const NPC_IMG_BASE = `${IMG_BASE}/npcs`;

interface DailyMenuConfig {
  dayKey: DayKey;
  dayName: string;
  menuTitle: string;
  shortBoardName: string;
  priceLabel: string;
  riceLabel: string;
  mainLabel: string;
  rawLabel: string;
  cookedLabel: string;
  sambalLabel: string;
  drinkLabel: string;
  prepStationTitle: string;
  prepVerb: string;
  rawImg: string;
  bumbuImg: string;
  mainImg: string;
  etalaseMainImg: string;
  sambalImg: string;
  etalaseSambalImg: string;
  drinkImg: string;
}

const DAILY_MENUS: Record<DayKey, DailyMenuConfig> = {
  1: {
    dayKey: 1,
    dayName: 'SENIN',
    menuTitle: 'Paket Ayam Geprek',
    shortBoardName: 'AYAM GEPREK',
    priceLabel: 'Rp20.000',
    riceLabel: 'Nasi Hangat',
    mainLabel: 'Ayam Geprek',
    rawLabel: 'Ayam Tepung',
    cookedLabel: 'Ayam Goreng',
    sambalLabel: 'Sambal Bawang',
    drinkLabel: 'Es Teh Manis',
    prepStationTitle: 'COBEK SAMBAL BAWANG',
    prepVerb: 'ULEK!',
    rawImg: `${IMG_BASE}/raw_chicken.png`,
    bumbuImg: `${IMG_BASE}/bumbu_basket.png`,
    mainImg: `${IMG_BASE}/ayam_geprek.png`,
    etalaseMainImg: `${IMG_BASE}/etalase_main_1.png`,
    sambalImg: `${IMG_BASE}/sambal_red.png`,
    etalaseSambalImg: `${IMG_BASE}/etalase_sambal_red.png`,
    drinkImg: `${IMG_BASE}/es_teh.png`,
  },
  2: {
    dayKey: 2,
    dayName: 'SELASA',
    menuTitle: 'Soto Betawi',
    shortBoardName: 'SOTO BETAWI',
    priceLabel: 'Rp22.000',
    riceLabel: 'Nasi Hangat',
    mainLabel: 'Soto Betawi',
    rawLabel: 'Daging & Santan',
    cookedLabel: 'Kuah Soto',
    sambalLabel: 'Bumbu & Sambal',
    drinkLabel: 'Es Jeruk Segar',
    prepStationTitle: 'COBEK BUMBU SOTO',
    prepVerb: 'ULEK!',
    rawImg: `${IMG_BASE}/raw_soto.png`,
    bumbuImg: `${IMG_BASE}/bumbu_basket.png`,
    mainImg: `${IMG_BASE}/soto_betawi.png`,
    etalaseMainImg: `${IMG_BASE}/etalase_main_2.png`,
    sambalImg: `${IMG_BASE}/sambal_salad.png`,
    etalaseSambalImg: `${IMG_BASE}/etalase_sambal_salad.png`,
    drinkImg: `${IMG_BASE}/es_jeruk.png`,
  },
  3: {
    dayKey: 3,
    dayName: 'RABU',
    menuTitle: 'Rice Bowl Teriyaki',
    shortBoardName: 'TERIYAKI BOWL',
    priceLabel: 'Rp24.000',
    riceLabel: 'Nasi Hangat',
    mainLabel: 'Beef Teriyaki',
    rawLabel: 'Irisan Sapi',
    cookedLabel: 'Sapi Tumis',
    sambalLabel: 'Saus & Wijen',
    drinkLabel: 'Ocha Dingin',
    prepStationTitle: 'COBEK SAUS TERIYAKI',
    prepVerb: 'ULEK!',
    rawImg: `${IMG_BASE}/raw_teriyaki.png`,
    bumbuImg: `${IMG_BASE}/sambal_salad.png`,
    mainImg: `${IMG_BASE}/teriyaki_plated.png`,
    etalaseMainImg: `${IMG_BASE}/etalase_main_3.png`,
    sambalImg: `${IMG_BASE}/sambal_salad.png`,
    etalaseSambalImg: `${IMG_BASE}/etalase_sambal_salad.png`,
    drinkImg: `${IMG_BASE}/ocha.png`,
  },
  4: {
    dayKey: 4,
    dayName: 'KAMIS',
    menuTitle: 'Nasi Padang Mini',
    shortBoardName: 'NASI PADANG',
    priceLabel: 'Rp23.000',
    riceLabel: 'Nasi Hangat',
    mainLabel: 'Rendang Sapi',
    rawLabel: 'Daging Bumbu',
    cookedLabel: 'Rendang Empuk',
    sambalLabel: 'Sambal Ijo',
    drinkLabel: 'Es Teh Manis',
    prepStationTitle: 'COBEK SAMBAL IJO',
    prepVerb: 'ULEK!',
    rawImg: `${IMG_BASE}/raw_rendang.png`,
    bumbuImg: `${IMG_BASE}/bumbu_green.png`,
    mainImg: `${IMG_BASE}/rendang_plated.png`,
    etalaseMainImg: `${IMG_BASE}/etalase_main_4.png`,
    sambalImg: `${IMG_BASE}/sambal_green.png`,
    etalaseSambalImg: `${IMG_BASE}/etalase_sambal_green.png`,
    drinkImg: `${IMG_BASE}/es_teh.png`,
  },
  5: {
    dayKey: 5,
    dayName: 'JUMAT',
    menuTitle: 'Nasi Goreng Spesial',
    shortBoardName: 'NASGOR SPESIAL',
    priceLabel: 'Rp21.000',
    riceLabel: 'Nasi Hangat',
    mainLabel: 'Nasgor & Telur',
    rawLabel: 'Bahan Nasgor',
    cookedLabel: 'Nasgor Panas',
    sambalLabel: 'Bumbu & Acar',
    drinkLabel: 'Es Teh Manis',
    prepStationTitle: 'COBEK BUMBU NASGOR',
    prepVerb: 'ULEK!',
    rawImg: `${IMG_BASE}/raw_nasgor.png`,
    bumbuImg: `${IMG_BASE}/bumbu_basket.png`,
    mainImg: `${IMG_BASE}/nasgor_plated.png`,
    etalaseMainImg: `${IMG_BASE}/etalase_main_5.png`,
    sambalImg: `${IMG_BASE}/sambal_salad.png`,
    etalaseSambalImg: `${IMG_BASE}/etalase_sambal_salad.png`,
    drinkImg: `${IMG_BASE}/es_teh.png`,
  },
};

type WokStatus = 'empty' | 'cooking' | 'ready' | 'burnt';
interface WokState {
  status: WokStatus;
  progress: number;
}

interface PrepSlotState {
  active: boolean;
  taps: number;
  ready: boolean;
}

type CustomerId =
  | 'tania'
  | 'hendra'
  | 'arfi'
  | 'dimas'
  | 'karin'
  | 'lia'
  | 'dinda'
  | 'jessyln'
  | 'rendi'
  | 'ferry'
  | 'gunawan'
  | 'gustavo';

interface CustomerTemplate {
  npcId: CustomerId;
  affinityId: string;
  name: string;
  role: string;
  isVip: boolean;
  patienceSec: number;
}

interface CustomerSlot extends CustomerTemplate {
  uid: number;
  order: ComponentKind[];
  patience: number;
  maxPatience: number;
  celebrating?: boolean;
  celebrateLeft?: number;
}

type CounterSlot =
  | { kind: 'empty'; respawnIn: number }
  | ({ kind: 'customer' } & CustomerSlot);

interface StageLayout {
  stageW: number;
  stageH: number;
  showSidePanel: boolean;
  sideW: number;
  availW: number;
  availH: number;
}

interface TrayState {
  rice: boolean;
  main: boolean;
  sambal: boolean;
  drink: boolean;
}

type DragItemType =
  | 'raw_main'
  | 'wok_0_food'
  | 'wok_1_food'
  | 'prep_finished'
  | 'rice_pot'
  | 'sambal_refill'
  | 'drink_dispenser'
  | 'bain_rice'
  | 'bain_main'
  | 'bain_sambal'
  | 'bain_drink'
  | 'refill_wok_food'
  | 'assembled_tray';

interface ActiveDrag {
  type: DragItemType;
  label: string;
  x: number;
  y: number;
  originX: number;
  originY: number;
  isBurnt?: boolean;
}

interface ReboundGhost {
  id: number;
  type: DragItemType;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  moving: boolean;
  isBurnt?: boolean;
}

interface SparkleBurst {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'gold' | 'green' | 'red';
}

const PHASE1_SECONDS = 45;
const PHASE2_SECONDS = 60;
const TARGET_PORTIONS = 10;

// Full rotating cast using our existing game NPC portraits (converted to transparent PNGs)
const CUSTOMER_POOL: CustomerTemplate[] = [
  { npcId: 'tania', affinityId: 'tania', name: 'Mbak Tania', role: 'VIP • Tip 2x', isVip: true, patienceSec: 38 },
  { npcId: 'hendra', affinityId: 'hendra', name: 'Pak Hendra', role: 'VIP • Tip 2x', isVip: true, patienceSec: 37 },
  { npcId: 'arfi', affinityId: 'arfi', name: 'Bang Arfi', role: 'VIP • Tip 2x', isVip: true, patienceSec: 38 },
  { npcId: 'dimas', affinityId: 'dimas', name: 'Mas Dimas', role: 'Staf Lab', isVip: false, patienceSec: 44 },
  { npcId: 'karin', affinityId: 'karin', name: 'Karin', role: 'Pegawai', isVip: false, patienceSec: 44 },
  { npcId: 'lia', affinityId: 'lia', name: 'Lia', role: 'Pegawai', isVip: false, patienceSec: 43 },
  { npcId: 'dinda', affinityId: 'dinda', name: 'Dinda', role: 'Pegawai', isVip: false, patienceSec: 44 },
  { npcId: 'jessyln', affinityId: 'jessyln', name: 'Jesslyn', role: 'Pegawai', isVip: false, patienceSec: 42 },
  { npcId: 'rendi', affinityId: 'rendi', name: 'Rendi', role: 'Tamu Kantin', isVip: false, patienceSec: 45 },
  { npcId: 'ferry', affinityId: 'ferry', name: 'Mas Ferry', role: 'Pegawai', isVip: false, patienceSec: 43 },
  { npcId: 'gunawan', affinityId: 'gunawan', name: 'Pak Gunawan', role: 'Staf Senior', isVip: false, patienceSec: 42 },
  { npcId: 'gustavo', affinityId: 'gustavo', name: 'Gustavo', role: 'Pegawai', isVip: false, patienceSec: 43 },
];

function getDailyMenu(dayOfWeek: number): DailyMenuConfig {
  const idx = (dayOfWeek >= 1 && dayOfWeek <= 5 ? dayOfWeek : 1) as DayKey;
  return DAILY_MENUS[idx];
}

function createOrder(isVip: boolean): ComponentKind[] {
  const items: ComponentKind[] = ['rice', 'main'];
  if (isVip) {
    items.push('sambal', 'drink');
    return items;
  }
  const r = Math.random();
  if (r < 0.42) items.push('sambal', 'drink');
  else if (r < 0.74) items.push('drink');
  else items.push('sambal');
  return items;
}

function isTrayMatchingOrder(tray: TrayState, order: ComponentKind[]): boolean {
  return (
    tray.rice === order.includes('rice') &&
    tray.main === order.includes('main') &&
    tray.sambal === order.includes('sambal') &&
    tray.drink === order.includes('drink')
  );
}

function getComponentImg(kind: ComponentKind, menu: DailyMenuConfig): string {
  switch (kind) {
    case 'rice':
      return `${IMG_BASE}/rice_scoop.png`;
    case 'main':
      return menu.mainImg;
    case 'sambal':
      return menu.sambalImg;
    case 'drink':
      return menu.drinkImg;
  }
}

function computeStageLayout(containerW: number, containerH: number): StageLayout {
  const availW = Math.max(250, Math.floor(containerW - 16));
  const availH = Math.max(290, Math.floor(containerH - 16));
  const isWideLandscape = availW >= availH * 1.16 && availW >= 490;

  if (isWideLandscape) {
    const stageH = availH;
    const stageW = Math.floor(stageH * 0.75);
    const remainingW = availW - stageW;
    const showSidePanel = remainingW >= 180;
    const sideW = showSidePanel ? Math.min(256, Math.floor(remainingW)) : 0;
    return { stageW, stageH, showSidePanel, sideW, availW, availH };
  }

  const stageW = Math.floor(Math.min(availW, availH * 0.75));
  const stageH = Math.floor((stageW * 4) / 3);
  return { stageW, stageH, showSidePanel: false, sideW: 0, availW, availH };
}

export function KantinNawaMiniGame({ state, job, onFinish, onCancel }: Props) {
  const menu = useMemo(() => getDailyMenu(state.dayOfWeek), [state.dayOfWeek]);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [layout, setLayout] = useState<StageLayout>(() =>
    computeStageLayout(
      typeof window !== 'undefined' ? window.innerWidth : 420,
      typeof window !== 'undefined' ? window.innerHeight : 720
    )
  );

  // Measure the enclosing overlay so the 3:4 illustrated stage ALWAYS fits 100% with ZERO scroll
  // in both Portrait (mobile/frame) and Landscape (mobile/desktop).
  useEffect(() => {
    const measure = () => {
      const overlay = rootRef.current?.closest('.sak-kantin-overlay') as HTMLElement | null;
      const w = overlay?.clientWidth || window.innerWidth;
      const h = overlay?.clientHeight || window.innerHeight;
      setLayout((prev) => {
        const next = computeStageLayout(w, h);
        if (
          prev.stageW === next.stageW &&
          prev.stageH === next.stageH &&
          prev.showSidePanel === next.showSidePanel &&
          prev.sideW === next.sideW
        ) {
          return prev;
        }
        return next;
      });
    };

    measure();
    const overlay = rootRef.current?.closest('.sak-kantin-overlay') as HTMLElement | null;
    let ro: ResizeObserver | null = null;
    if (overlay && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(overlay);
    }
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);

  const [phase, setPhase] = useState<'prep' | 'transition' | 'rush' | 'recap'>('prep');
  const [timeLeft, setTimeLeft] = useState<number>(PHASE1_SECONDS);

  // Phase 1 State — ALL etalase stock starts strictly from 0!
  const [etalase, setEtalase] = useState({ rice: 0, main: 0, sambal: 0, drink: 0 });
  const [woks, setWoks] = useState<[WokState, WokState]>([
    { status: 'empty', progress: 0 },
    { status: 'empty', progress: 0 },
  ]);
  const [prepSlot, setPrepSlot] = useState<PrepSlotState>({ active: false, taps: 0, ready: false });
  const rubTrackerRef = useRef<{ active: boolean; lastX: number; lastY: number; acc: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
    acc: 0,
  });
  const [riceBrewPct, setRiceBrewPct] = useState<number>(100);
  const [drinkBrewPct, setDrinkBrewPct] = useState<number>(100);
  const [burntCount, setBurntCount] = useState<number>(0);
  const [tegarSpeech, setTegarSpeech] = useState<string>(
    'Masukin 2 lauk ke wajan, sambil nunggu langsung ulek sambal di cobek!'
  );

  // Phase 2 State
  const [bain, setBain] = useState({ rice: 10, main: 10, sambal: 10, drink: 10 });
  const [refillWok, setRefillWok] = useState<WokState>({ status: 'empty', progress: 0 });
  const [tray, setTray] = useState<TrayState>({
    rice: false,
    main: false,
    sambal: false,
    drink: false,
  });
  const [slots, setSlots] = useState<CounterSlot[]>([
    { kind: 'empty', respawnIn: 0.4 },
    { kind: 'empty', respawnIn: 0.4 },
    { kind: 'empty', respawnIn: 0.4 },
  ]);
  const slotsRef = useRef<CounterSlot[]>(slots);
  const updateSlots = useCallback((next: CounterSlot[]) => {
    slotsRef.current = next;
    setSlots(next);
  }, []);

  const nextCustUidRef = useRef(1);
  const recentNpcIdsRef = useRef<CustomerId[]>([]);
  const [soldCount, setSoldCount] = useState<number>(0);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [missedCount, setMissedCount] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [tipsEarned, setTipsEarned] = useState<number>(0);
  const [vipServed, setVipServed] = useState<Record<string, number>>({});

  // True 0-Offset Portal Drag & Drop State
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const activeDragRef = useRef<ActiveDrag | null>(null);
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const [rebounds, setRebounds] = useState<ReboundGhost[]>([]);
  const [sparkles, setSparkles] = useState<SparkleBurst[]>([]);
  const fxIdRef = useRef(1);

  const phase1Stars = useMemo(() => {
    const base = 5 - Math.min(3, burntCount);
    return Math.max(2, Math.min(5, base));
  }, [burntCount]);

  const phase1TipBonusPct = useMemo(() => {
    return phase1Stars === 5 ? 30 : phase1Stars === 4 ? 15 : phase1Stars === 3 ? 5 : 0;
  }, [phase1Stars]);

  const spawnSparkle = useCallback(
    (x: number, y: number, text: string, tone: 'gold' | 'green' | 'red' = 'gold') => {
      const id = fxIdRef.current++;
      setSparkles((prev) => [...prev, { id, x, y, text, tone }]);
      window.setTimeout(() => {
        setSparkles((prev) => prev.filter((s) => s.id !== id));
      }, 850);
    },
    []
  );

  const spawnRebound = useCallback((drag: ActiveDrag) => {
    const id = fxIdRef.current++;
    setRebounds((prev) => [
      ...prev,
      {
        id,
        type: drag.type,
        fromX: drag.x,
        fromY: drag.y,
        toX: drag.originX,
        toY: drag.originY,
        moving: false,
        isBurnt: drag.isBurnt,
      },
    ]);
    window.requestAnimationFrame(() => {
      setRebounds((prev) => prev.map((r) => (r.id === id ? { ...r, moving: true } : r)));
    });
    window.setTimeout(() => {
      setRebounds((prev) => prev.filter((r) => r.id !== id));
    }, 260);
  }, []);

  const pickNextCustomer = useCallback((currentSlots: CounterSlot[]): CustomerTemplate => {
    const activeIds = new Set(
      currentSlots
        .filter((s): s is { kind: 'customer' } & CustomerSlot => s.kind === 'customer')
        .map((c) => c.npcId)
    );
    const recentIds = new Set(recentNpcIdsRef.current.slice(-5));
    let candidates = CUSTOMER_POOL.filter((c) => !activeIds.has(c.npcId) && !recentIds.has(c.npcId));
    if (candidates.length === 0) {
      candidates = CUSTOMER_POOL.filter((c) => !activeIds.has(c.npcId));
    }
    const picked = candidates[Math.floor(Math.random() * candidates.length)] || CUSTOMER_POOL[0];
    recentNpcIdsRef.current = [...recentNpcIdsRef.current.slice(-6), picked.npcId];
    return picked;
  }, []);

  const enterPhase2 = useCallback(() => {
    soundFX.playCookResult('perfect');
    setActiveDrag(null);
    activeDragRef.current = null;
    setPhase('transition');
    setBain({
      rice: Math.max(3, etalase.rice),
      main: Math.max(2, etalase.main),
      sambal: Math.max(2, etalase.sambal),
      drink: Math.max(3, etalase.drink),
    });
    setTray({ rice: false, main: false, sambal: false, drink: false });
    setRefillWok({ status: 'empty', progress: 0 });
    window.setTimeout(() => {
      setPhase('rush');
      setTimeLeft(PHASE2_SECONDS);
      // Seed first customer at the left serving window (1-by-1 queue rotating all 12 real NPCs)
      const firstCust = CUSTOMER_POOL[0]; // Mbak Tania (VIP)
      recentNpcIdsRef.current = [firstCust.npcId];
      updateSlots([
        {
          kind: 'customer',
          ...firstCust,
          uid: nextCustUidRef.current++,
          order: ['rice', 'main', 'sambal', 'drink'],
          patience: firstCust.patienceSec,
          maxPatience: firstCust.patienceSec,
        },
      ]);
    }, 1100);
  }, [etalase, updateSlots]);

  // Countdown Timer
  useEffect(() => {
    if (phase !== 'prep' && phase !== 'rush') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (phase === 'prep') enterPhase2();
          else {
            soundFX.playCookResult('perfect');
            setPhase('recap');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, enterPhase2]);

  // Phase 1 Loop (tuned for snappy 45s prep with parallel 2-wok cooking)
  useEffect(() => {
    if (phase !== 'prep') return;
    const id = window.setInterval(() => {
      setWoks((prev) => {
        const next: [WokState, WokState] = [{ ...prev[0] }, { ...prev[1] }];
        for (let i = 0; i < 2; i++) {
          const w = next[i];
          if (w.status === 'cooking' || w.status === 'ready') {
            const nextProg = w.progress + 3.0;
            if (nextProg >= 118) {
              w.status = 'burnt';
              w.progress = 118;
              setBurntCount((c) => c + 1);
              setTegarSpeech('Waduh gosong! Cepet buang ke Tempat Sampah ya!');
              soundFX.playCookResult('burnt');
            } else if (nextProg >= 68) {
              w.status = 'ready';
              w.progress = nextProg;
            } else {
              w.progress = nextProg;
            }
          }
        }
        return next;
      });
      setRiceBrewPct((p) => (p < 100 ? Math.min(100, p + 12) : 100));
      setDrinkBrewPct((p) => (p < 100 ? Math.min(100, p + 12) : 100));
    }, 120);
    return () => window.clearInterval(id);
  }, [phase]);

  const canOpenEarly =
    etalase.main >= 6 && etalase.rice >= 5 && etalase.sambal >= 4 && etalase.drink >= 5;

  // Auto-advance Phase 1 once full 10/10 main stock + all sides are stocked
  useEffect(() => {
    if (phase !== 'prep') return;
    if (
      etalase.main >= TARGET_PORTIONS &&
      etalase.rice >= 5 &&
      etalase.sambal >= 4 &&
      etalase.drink >= 5
    ) {
      const t = window.setTimeout(() => enterPhase2(), 650);
      return () => window.clearTimeout(t);
    }
  }, [phase, etalase, enterPhase2]);

  // Phase 2 Single-Loop Engine: refill wok + customer patience + celebration exit + guaranteed NPC respawn
  useEffect(() => {
    if (phase !== 'rush') return;
    const id = window.setInterval(() => {
      setRefillWok((prev) => {
        if (prev.status === 'cooking' || prev.status === 'ready') {
          const nextProg = prev.progress + 3.6;
          if (nextProg >= 118) {
            soundFX.playCookResult('burnt');
            return { status: 'burnt', progress: 118 };
          }
          return { status: nextProg >= 68 ? 'ready' : 'cooking', progress: nextProg };
        }
        return prev;
      });

      const current = slotsRef.current;
      const next: CounterSlot[] = current.map((s) => ({ ...s }));
      let missedThisTick = 0;

      for (let i = 0; i < next.length; i++) {
        const slot = next[i];
        if (slot.kind === 'empty') {
          const rem = slot.respawnIn - 0.15;
          if (rem <= 0) {
            const picked = pickNextCustomer(next);
            next[i] = {
              kind: 'customer',
              ...picked,
              uid: nextCustUidRef.current++,
              order: createOrder(picked.isVip),
              patience: picked.patienceSec,
              maxPatience: picked.patienceSec,
            };
          } else {
            next[i] = { kind: 'empty', respawnIn: rem };
          }
        } else if (slot.celebrating) {
          const rem = (slot.celebrateLeft ?? 0.4) - 0.15;
          if (rem <= 0) {
            next[i] = { kind: 'empty', respawnIn: 0.35 };
          } else {
            next[i] = { ...slot, celebrateLeft: rem };
          }
        } else {
          const np = slot.patience - 0.15;
          if (np <= 0) {
            missedThisTick += 1;
            next[i] = { kind: 'empty', respawnIn: 0.45 };
          } else {
            next[i] = { ...slot, patience: np };
          }
        }
      }

      updateSlots(next);

      if (missedThisTick > 0) {
        setMissedCount((m) => m + missedThisTick);
        setCombo(0);
        soundFX.playCookResult('burnt');
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [phase, pickNextCustomer, updateSlots]);

  /* ============================================================================
   * VALID DROP TARGETS & HIT TESTING
   * ============================================================================ */

  const getValidTargets = useCallback(
    (drag: ActiveDrag | null): string[] => {
      if (!drag) return [];
      if (phase === 'prep') {
        switch (drag.type) {
          case 'raw_main':
            return [
              ...(woks[0].status === 'empty' ? ['wok_0'] : []),
              ...(woks[1].status === 'empty' ? ['wok_1'] : []),
            ];
          case 'wok_0_food':
          case 'wok_1_food':
            if (drag.isBurnt) return ['trash'];
            return ['etalase_main', 'etalase', 'trash'];
          case 'sambal_refill':
            return !prepSlot.active ? ['prep_station'] : [];
          case 'prep_finished':
            return ['etalase_sambal', 'etalase', 'trash'];
          case 'rice_pot':
            return ['etalase_rice', 'etalase'];
          case 'drink_dispenser':
            return ['etalase_drink', 'etalase'];
          default:
            return [];
        }
      }
      if (phase === 'rush') {
        switch (drag.type) {
          case 'bain_rice':
          case 'bain_main':
          case 'bain_sambal':
          case 'bain_drink':
            return ['tray'];
          case 'raw_main':
            return refillWok.status === 'empty' ? ['refill_wok'] : [];
          case 'refill_wok_food':
            return drag.isBurnt ? ['trash'] : ['bain_main', 'tray', 'trash'];
          case 'assembled_tray': {
            const custZones: string[] = [];
            slotsRef.current.forEach((s, i) => {
              if (s.kind === 'customer' && !s.celebrating) custZones.push(`customer_${i}`);
            });
            return [...custZones, 'trash'];
          }
          default:
            return [];
        }
      }
      return [];
    },
    [phase, woks, prepSlot.active, refillWok.status]
  );

  const findDropZoneAt = useCallback(
    (clientX: number, clientY: number, validTargets: string[]): string | null => {
      if (validTargets.length === 0) return null;
      const els = document.elementsFromPoint(clientX, clientY);
      for (const el of els) {
        const zone = (el as HTMLElement).closest?.('[data-drop-zone]')?.getAttribute('data-drop-zone');
        if (zone && validTargets.includes(zone)) return zone;
      }
      const nodes = document.querySelectorAll<HTMLElement>('[data-drop-zone]');
      for (const node of nodes) {
        const zone = node.getAttribute('data-drop-zone');
        if (!zone || !validTargets.includes(zone)) continue;
        const rect = node.getBoundingClientRect();
        if (
          clientX >= rect.left - 14 &&
          clientX <= rect.right + 14 &&
          clientY >= rect.top - 14 &&
          clientY <= rect.bottom + 14
        ) {
          return zone;
        }
      }
      return null;
    },
    []
  );

  const handleDropAction = useCallback(
    (drag: ActiveDrag, targetZone: string) => {
      const { x, y } = drag;
      if (phase === 'prep') {
        if (drag.type === 'raw_main' && (targetZone === 'wok_0' || targetZone === 'wok_1')) {
          const idx = targetZone === 'wok_0' ? 0 : 1;
          setWoks((prev) => {
            if (prev[idx].status !== 'empty') return prev;
            const copy: [WokState, WokState] = [{ ...prev[0] }, { ...prev[1] }];
            copy[idx] = { status: 'cooking', progress: 0 };
            return copy;
          });
          soundFX.playCookSizzle();
          spawnSparkle(x, y, 'Masak...', 'gold');
          setTegarSpeech('Sambil nunggu matang, ulek sambal di cobek atau isi nasi & minum!');
          return;
        }

        if (drag.type === 'wok_0_food' || drag.type === 'wok_1_food') {
          const idx = drag.type === 'wok_0_food' ? 0 : 1;
          const clearWok = () =>
            setWoks((prev) => {
              const copy: [WokState, WokState] = [{ ...prev[0] }, { ...prev[1] }];
              copy[idx] = { status: 'empty', progress: 0 };
              return copy;
            });

          if (targetZone === 'trash') {
            clearWok();
            soundFX.tap();
            spawnSparkle(x, y, 'Dibuang!', 'red');
            setTegarSpeech('Bagus, jangan sajikan yang gosong. Lanjut batch baru!');
            return;
          }
          if ((targetZone === 'etalase_main' || targetZone === 'etalase') && !drag.isBurnt) {
            clearWok();
            setEtalase((e) => ({ ...e, main: Math.min(TARGET_PORTIONS, e.main + 2) }));
            soundFX.playCookResult('perfect');
            spawnSparkle(x, y, '+2 Porsi!', 'green');
            setTegarSpeech('Mantap +2 porsi masuk etalase! Lanjut isi wajan atau sambal ya!');
            return;
          }
        }

        if (drag.type === 'sambal_refill' && targetZone === 'prep_station' && !prepSlot.active) {
          setPrepSlot({ active: true, taps: 0, ready: false });
          soundFX.tap();
          spawnSparkle(x, y, 'ULEK! 0/3', 'gold');
          setTegarSpeech(`Tap atau gesek cobek 3x sampai ${menu.sambalLabel} halus!`);
          return;
        }

        if (drag.type === 'prep_finished') {
          if (targetZone === 'etalase_sambal' || targetZone === 'etalase') {
            setPrepSlot({ active: false, taps: 0, ready: false });
            setEtalase((e) => ({ ...e, sambal: Math.min(12, e.sambal + 4) }));
            soundFX.playCookResult('perfect');
            spawnSparkle(x, y, '+4 Sambal!', 'green');
            setTegarSpeech(`Juara! +4 stok ${menu.sambalLabel} masuk etalase!`);
            return;
          }
          if (targetZone === 'trash') {
            setPrepSlot({ active: false, taps: 0, ready: false });
            soundFX.tap();
            spawnSparkle(x, y, 'Dibuang', 'red');
            return;
          }
        }

        if (drag.type === 'rice_pot' && (targetZone === 'etalase_rice' || targetZone === 'etalase')) {
          setRiceBrewPct(0);
          setEtalase((e) => ({ ...e, rice: Math.min(15, e.rice + 5) }));
          soundFX.playCookResult('perfect');
          spawnSparkle(x, y, '+5 Nasi!', 'green');
          return;
        }
        if (
          drag.type === 'drink_dispenser' &&
          (targetZone === 'etalase_drink' || targetZone === 'etalase')
        ) {
          setDrinkBrewPct(0);
          setEtalase((e) => ({ ...e, drink: Math.min(15, e.drink + 5) }));
          soundFX.playCookResult('perfect');
          spawnSparkle(x, y, '+5 Minuman!', 'green');
          return;
        }
      }

      if (phase === 'rush') {
        if (drag.type === 'bain_rice' && targetZone === 'tray') {
          if (bain.rice <= 0) return;
          setBain((b) => ({ ...b, rice: b.rice - 1 }));
          setTray((t) => ({ ...t, rice: true }));
          soundFX.tap();
          spawnSparkle(x, y, '+Nasi', 'gold');
          return;
        }
        if (drag.type === 'bain_main' && targetZone === 'tray') {
          if (bain.main <= 0) return;
          setBain((b) => ({ ...b, main: b.main - 1 }));
          setTray((t) => ({ ...t, main: true }));
          soundFX.tap();
          spawnSparkle(x, y, `+${menu.mainLabel.split(' ')[0]}`, 'gold');
          return;
        }
        if (drag.type === 'bain_sambal' && targetZone === 'tray') {
          if (bain.sambal <= 0) return;
          setBain((b) => ({ ...b, sambal: b.sambal - 1 }));
          setTray((t) => ({ ...t, sambal: true }));
          soundFX.tap();
          spawnSparkle(x, y, '+Sambal', 'gold');
          return;
        }
        if (drag.type === 'bain_drink' && targetZone === 'tray') {
          if (bain.drink <= 0) return;
          setBain((b) => ({ ...b, drink: b.drink - 1 }));
          setTray((t) => ({ ...t, drink: true }));
          soundFX.tap();
          spawnSparkle(x, y, '+Minum', 'gold');
          return;
        }
        if (drag.type === 'raw_main' && targetZone === 'refill_wok') {
          if (refillWok.status !== 'empty') return;
          setRefillWok({ status: 'cooking', progress: 0 });
          soundFX.playCookSizzle();
          spawnSparkle(x, y, 'Refill Masak!', 'gold');
          return;
        }
        if (drag.type === 'refill_wok_food') {
          if (targetZone === 'trash') {
            setRefillWok({ status: 'empty', progress: 0 });
            soundFX.tap();
            spawnSparkle(x, y, 'Dibuang', 'red');
            return;
          }
          if (targetZone === 'bain_main' && !drag.isBurnt) {
            setRefillWok({ status: 'empty', progress: 0 });
            setBain((b) => ({
              ...b,
              main: Math.min(12, b.main + 4),
              rice: Math.min(12, b.rice + 2),
              sambal: Math.min(12, b.sambal + 2),
              drink: Math.min(12, b.drink + 2),
            }));
            soundFX.playCookResult('perfect');
            spawnSparkle(x, y, '+4 Stok Lauk!', 'green');
            return;
          }
          if (targetZone === 'tray' && !drag.isBurnt) {
            setRefillWok({ status: 'empty', progress: 0 });
            setTray((t) => ({ ...t, main: true }));
            setBain((b) => ({ ...b, main: Math.min(12, b.main + 3) }));
            soundFX.playCookResult('perfect');
            spawnSparkle(x, y, '+Nampan & +3 Stok!', 'green');
            return;
          }
        }
        if (drag.type === 'assembled_tray') {
          if (targetZone === 'trash') {
            setTray({ rice: false, main: false, sambal: false, drink: false });
            soundFX.tap();
            spawnSparkle(x, y, 'Nampan Dikosongkan', 'red');
            return;
          }
          if (targetZone.startsWith('customer_')) {
            const cIdx = Number(targetZone.replace('customer_', ''));
            const slot = slotsRef.current[cIdx];
            if (!slot || slot.kind !== 'customer' || slot.celebrating) return;
            const cust = slot;
            if (isTrayMatchingOrder(tray, cust.order)) {
              const nextCombo = combo + 1;
              const speedMult = cust.patience / cust.maxPatience >= 0.55 ? 1.25 : 1;
              const vipMult = cust.isVip ? 2 : 1;
              const prepMult = 1 + phase1TipBonusPct / 100;
              const baseTip = 5000 + Math.min(nextCombo, 6) * 1500;
              const tipGain = Math.round((baseTip * vipMult * speedMult * prepMult) / 500) * 500;

              setCombo(nextCombo);
              setMaxCombo((m) => Math.max(m, nextCombo));
              setTipsEarned((t) => t + tipGain);
              setSoldCount((s) => s + 1);
              if (cust.isVip) {
                setVipServed((v) => ({
                  ...v,
                  [cust.affinityId]: (v[cust.affinityId] || 0) + 1,
                }));
              }
              setTray({ rice: false, main: false, sambal: false, drink: false });

              // Happy flash handled inside the deterministic 150ms loop -> transitions to empty -> guaranteed respawn
              const nextSlots = slotsRef.current.map((s, i) =>
                i === cIdx && s.kind === 'customer'
                  ? { ...s, celebrating: true, celebrateLeft: 0.45 }
                  : s
              );
              updateSlots(nextSlots);

              soundFX.coin();
              spawnSparkle(
                x,
                y,
                cust.isVip ? `👑 VIP +${formatRupiah(tipGain)}` : `✨ +${formatRupiah(tipGain)}`,
                'green'
              );
            } else {
              setWrongCount((w) => w + 1);
              setCombo(0);
              setTray({ rice: false, main: false, sambal: false, drink: false });
              soundFX.playCookResult('burnt');
              spawnSparkle(x, y, 'Pesanan Salah!', 'red');
            }
          }
        }
      }
    },
    [
      phase,
      prepSlot.active,
      menu,
      bain,
      refillWok.status,
      tray,
      combo,
      phase1TipBonusPct,
      spawnSparkle,
      updateSlots,
    ]
  );

  // Global pointer tracking for 0-offset portal ghost
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const current = activeDragRef.current;
      if (!current) return;
      const updated = { ...current, x: e.clientX, y: e.clientY };
      activeDragRef.current = updated;
      setActiveDrag(updated);
      const valid = getValidTargets(updated);
      setHoveredZone(findDropZoneAt(e.clientX, e.clientY, valid));
    };

    const onUp = (e: PointerEvent) => {
      const current = activeDragRef.current;
      if (!current) return;
      const finalDrag = { ...current, x: e.clientX, y: e.clientY };
      const valid = getValidTargets(finalDrag);
      const target = findDropZoneAt(e.clientX, e.clientY, valid);

      activeDragRef.current = null;
      setActiveDrag(null);
      setHoveredZone(null);

      if (target) handleDropAction(finalDrag, target);
      else spawnRebound(finalDrag);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [getValidTargets, findDropZoneAt, handleDropAction, spawnRebound]);

  const startDrag = useCallback(
    (e: React.PointerEvent, type: DragItemType, label: string, isBurnt = false) => {
      e.preventDefault();
      e.stopPropagation();
      const drag: ActiveDrag = {
        type,
        label,
        x: e.clientX,
        y: e.clientY,
        originX: e.clientX,
        originY: e.clientY,
        isBurnt,
      };
      activeDragRef.current = drag;
      setActiveDrag(drag);
      soundFX.tap();
    },
    []
  );

  const handlePrepTap = useCallback(() => {
    setPrepSlot((prev) => {
      if (!prev.active || prev.ready) return prev;
      soundFX.tap();
      const nextTaps = prev.taps + 1;
      if (nextTaps >= 3) {
        soundFX.coin();
        setTegarSpeech(`Halus & wangi! Drag ${menu.sambalLabel} dari cobek ke Etalase (+4 stok)!`);
        return { active: true, taps: 3, ready: true };
      }
      return { ...prev, taps: nextTaps };
    });
  }, [menu.sambalLabel]);

  const quickRefillSides = useCallback(() => {
    soundFX.tap();
    setBain((b) => ({
      ...b,
      rice: Math.max(b.rice, 8),
      sambal: Math.max(b.sambal, 8),
      drink: Math.max(b.drink, 8),
    }));
  }, []);

  const recapData = useMemo(() => {
    const totalAttempts = Math.max(1, soldCount + wrongCount + missedCount);
    const accuracy = Math.round((soldCount / totalAttempts) * 100);
    const grade: 'A' | 'B' | 'C' | 'D' =
      soldCount >= 9 && accuracy >= 80
        ? 'A'
        : soldCount >= 6 && accuracy >= 65
          ? 'B'
          : soldCount >= 3
            ? 'C'
            : 'D';
    const bonusAffinities: Record<string, number> = { tegar: grade === 'A' ? 5 : 3 };
    Object.entries(vipServed).forEach(([npcId, count]) => {
      if (count > 0) bonusAffinities[npcId] = Math.min(6, count * 2);
    });
    const moodBonus = grade === 'A' ? 8 : grade === 'B' ? 4 : 0;

    return {
      grade,
      accuracy,
      bonusAffinities,
      basePay: job.pay,
      totalEarned: job.pay + tipsEarned,
      perf: {
        grade,
        scoreLabel: `${soldCount} porsi (${menu.menuTitle}) · Akurasi ${accuracy}% · Tip +${formatRupiah(tipsEarned)}`,
        customBonusPay: tipsEarned,
        customMoodBonus: moodBonus,
        bonusAffinities,
      } satisfies MiniGamePerformance,
    };
  }, [soldCount, wrongCount, missedCount, tipsEarned, vipServed, job.pay, menu.menuTitle]);

  const validTargets = useMemo(() => getValidTargets(activeDrag), [activeDrag, getValidTargets]);
  const zoneGlow = (id: string) => {
    if (hoveredZone === id) {
      return 'ring-3 ring-[#F59E0B] bg-[#FEF3C7]/40 shadow-[0_0_20px_rgba(245,158,11,0.85)]';
    }
    if (validTargets.includes(id)) {
      return 'ring-2 ring-[#FBBF24]/90 bg-[#FEF3C7]/20 shadow-[0_0_12px_rgba(251,191,36,0.6)]';
    }
    return '';
  };

  const renderGhostSprite = (type: DragItemType, isBurnt?: boolean) => {
    if (isBurnt) {
      return (
        <img
          src={`${IMG_BASE}/burnt.png`}
          alt="Gosong"
          className="w-16 h-16 object-contain drop-shadow-md"
          draggable={false}
        />
      );
    }
    if (type === 'assembled_tray') {
      return (
        <div className="px-3 py-1.5 rounded-2xl bg-[#B87D4B]/95 border-2 border-[#5D351B] shadow-xl flex items-center gap-1.5">
          {tray.rice && (
            <img src={`${IMG_BASE}/rice_scoop.png`} alt="" className="w-9 h-9 object-contain" />
          )}
          {tray.main && (
            <img src={menu.mainImg} alt="" className="w-10 h-10 object-contain" />
          )}
          {tray.sambal && (
            <img src={menu.sambalImg} alt="" className="w-8 h-8 object-contain" />
          )}
          {tray.drink && (
            <img src={menu.drinkImg} alt="" className="w-8 h-10 object-contain" />
          )}
        </div>
      );
    }
    let src = menu.mainImg;
    if (type === 'raw_main') src = menu.rawImg;
    else if (type === 'rice_pot' || type === 'bain_rice') src = `${IMG_BASE}/rice_scoop.png`;
    else if (type === 'sambal_refill') src = menu.bumbuImg;
    else if (type === 'prep_finished' || type === 'bain_sambal') src = menu.sambalImg;
    else if (type === 'drink_dispenser' || type === 'bain_drink') src = menu.drinkImg;

    return (
      <img
        src={src}
        alt=""
        className="w-16 h-16 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
        draggable={false}
      />
    );
  };

  const trayHasAny = tray.rice || tray.main || tray.sambal || tray.drink;
  const isSotoDay = menu.dayKey === 2;

  const renderLandscapeSidePanel = (mode: 'prep' | 'rush') => {
    if (!layout.showSidePanel) return null;
    const compact = layout.stageH < 460;
    return (
      <aside
        style={{ width: layout.sideW, height: layout.stageH }}
        className="shrink-0 bg-gradient-to-b from-[#FAF0DE] to-[#EED9B7] border-l-2 border-[#6B3F22] text-[#3E2414] flex flex-col justify-between p-2.5 overflow-hidden"
      >
        <div className="space-y-2 min-h-0">
          {/* Top Daily Header */}
          <div className="flex items-start justify-between gap-1.5 pb-1.5 border-b border-[#8B5A34]/25">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A5523]">
                {menu.dayName} • {mode === 'prep' ? 'Fase 1: Prep' : 'Fase 2: Rush'}
              </p>
              <h3 className="font-display font-extrabold text-[13px] leading-tight text-[#3E2414] truncate">
                {menu.menuTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onCancel();
              }}
              className="w-7 h-7 rounded-lg bg-[#FFF6E5] hover:bg-white border-2 border-[#6B3F22] text-[#5D351B] flex items-center justify-center shadow-xs shrink-0"
              aria-label="Keluar minigame"
            >
              <X className="w-4 h-4 stroke-[2.8]" />
            </button>
          </div>

          {/* Big Readable Timer & Primary Stat */}
          <div className="grid grid-cols-2 gap-1.5">
            <div
              className={`rounded-xl border-2 px-2 py-1.5 text-center shadow-2xs ${
                timeLeft <= 20
                  ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B] animate-pulse'
                  : 'bg-[#FFFDF8] border-[#8B5A34]/70 text-[#4E2B14]'
              }`}
            >
              <p className="text-[9px] font-bold uppercase opacity-75">Sisa Waktu</p>
              <p className="text-base font-extrabold tabular-nums flex items-center justify-center gap-1 leading-tight">
                <Timer className="w-3.5 h-3.5" />
                <span>{timeLeft}s</span>
              </p>
            </div>

            {mode === 'prep' ? (
              <div className="rounded-xl border-2 border-[#8B5A34]/70 bg-[#FFFDF8] px-2 py-1.5 text-center shadow-2xs">
                <p className="text-[9px] font-bold uppercase text-[#7A543E]">Target Lauk</p>
                <p className="text-base font-extrabold text-[#236B3F] tabular-nums leading-tight">
                  {etalase.main}/{TARGET_PORTIONS}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border-2 border-[#8B5A34]/70 bg-[#FFFDF8] px-2 py-1.5 text-center shadow-2xs">
                <p className="text-[9px] font-bold uppercase text-[#7A543E]">Terjual</p>
                <p className="text-base font-extrabold text-[#236B3F] tabular-nums leading-tight">
                  {soldCount}/{TARGET_PORTIONS}
                </p>
              </div>
            )}
          </div>

          {/* Secondary Metric Card */}
          {mode === 'prep' ? (
            <div className="rounded-xl bg-[#FFFDF8] border border-[#B5895A] px-2.5 py-1.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-[#5D351B]">Kualitas Rasa</span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3 h-3 ${
                        i < phase1Stars ? 'fill-[#F59E0B] text-[#B45309]' : 'text-[#D6C4A8]'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px] font-bold text-[#5D351B] pt-0.5">
                <span className="px-1.5 py-0.5 rounded bg-[#F5E6CC]">Nasi: {etalase.rice}</span>
                <span className="px-1.5 py-0.5 rounded bg-[#F5E6CC]">Sambal: {etalase.sambal}</span>
                <span className="px-1.5 py-0.5 rounded bg-[#F5E6CC]">Minum: {etalase.drink}</span>
                <span className="px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">
                  Tip +{phase1TipBonusPct}%
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#FFFDF8] border border-[#B5895A] px-2.5 py-1.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[#C94B1E] flex items-center gap-1">
                  Combo x{combo}
                  {combo >= 2 && <Flame className="w-3.5 h-3.5 fill-[#F59E0B] text-[#DC2626]" />}
                </span>
                <span className="text-[11px] font-extrabold text-[#236B3F] tabular-nums">
                  +{formatRupiah(tipsEarned)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px] font-bold text-[#5D351B] pt-0.5">
                <span className={`px-1.5 py-0.5 rounded ${bain.rice <= 1 ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-[#F5E6CC]'}`}>
                  Nasi: {bain.rice}
                </span>
                <span className={`px-1.5 py-0.5 rounded ${bain.main <= 1 ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-[#F5E6CC]'}`}>
                  Lauk: {bain.main}
                </span>
                <span className={`px-1.5 py-0.5 rounded ${bain.sambal <= 1 ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-[#F5E6CC]'}`}>
                  Sambal: {bain.sambal}
                </span>
                <span className={`px-1.5 py-0.5 rounded ${bain.drink <= 1 ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-[#F5E6CC]'}`}>
                  Minum: {bain.drink}
                </span>
              </div>
            </div>
          )}

          {/* Concise Guide (hidden only on ultra-short screens to prevent overflow) */}
          {!compact && (
            <div className="rounded-xl bg-[#FFF7E8]/90 border border-[#C9A276]/60 px-2.5 py-2 text-[10.5px] leading-snug text-[#5D351B] space-y-1">
              <p className="font-extrabold text-[#8B4513] uppercase text-[9.5px] tracking-wide">
                Panduan Cepat
              </p>
              {mode === 'prep' ? (
                <ul className="space-y-0.5 list-disc pl-3.5 font-medium">
                  <li>Masak 2 lauk paralel di Wajan → langsung ke Etalase (+2 porsi).</li>
                  <li>Drag bumbu ke Cobek, tap/gesek 3x → Etalase (+4 sambal).</li>
                  <li>Drag Rice Cooker (+5 nasi) &amp; Dispenser (+5 minum) ke Etalase.</li>
                </ul>
              ) : (
                <ul className="space-y-0.5 list-disc pl-3.5 font-medium">
                  <li>Drag Nasi, Lauk, Sambal &amp; Minum dari Etalase ke Nampan.</li>
                  <li>Drag Nampan ke pelanggan di jendela loket kiri.</li>
                  <li>Salah rakit? Buang Nampan ke Sampah kanan bawah.</li>
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Bottom Contextual Actions */}
        <div className="space-y-1.5 pt-1.5 shrink-0">
          {mode === 'prep' && canOpenEarly && (
            <button
              type="button"
              onClick={enterPhase2}
              className="w-full py-2 px-2.5 rounded-xl bg-[#236B3F] hover:bg-[#1B5431] active:scale-[0.98] text-white text-xs font-extrabold shadow-sm border border-white/30 transition-transform animate-pulse"
            >
              Buka Kantin Sekarang! →
            </button>
          )}
          {mode === 'rush' && (bain.rice <= 1 || bain.sambal <= 1 || bain.drink <= 1) && (
            <button
              type="button"
              onClick={quickRefillSides}
              className="w-full py-1.5 px-2.5 rounded-xl bg-[#2E6E54] hover:bg-[#235641] active:scale-[0.98] text-white text-[11px] font-extrabold shadow-sm"
            >
              +Isi Pelengkap (Nasi/Sambal/Minum)
            </button>
          )}
          {mode === 'rush' && soldCount >= TARGET_PORTIONS && (
            <button
              type="button"
              onClick={() => {
                soundFX.coin();
                setPhase('recap');
              }}
              className="w-full py-2 px-2.5 rounded-xl bg-[#1E6B50] hover:bg-[#16533D] active:scale-[0.98] text-white text-xs font-extrabold shadow-sm flex items-center justify-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Tutup Shift ({soldCount} Porsi)</span>
            </button>
          )}
          {mode === 'prep' && !canOpenEarly && (
            <p className="text-[10px] font-bold text-center text-[#7A543E] bg-[#F5E6CC]/70 rounded-lg py-1 px-2">
              Min. buka: Lauk 6 · Nasi 5 · Sambal 4 · Minum 5
            </p>
          )}
        </div>
      </aside>
    );
  };

  return (
    <div
      ref={rootRef}
      className="relative select-none bg-[#5D351B] text-[#3E2414] overflow-hidden"
    >
      {/* ====================================================================
       * PHASE 1: FULL ILLUSTRATED PNG KITCHEN PREP SCENE (ZERO-SCROLL FIT)
       * ==================================================================== */}
      {phase === 'prep' && (
        <div className="flex items-stretch overflow-hidden">
          <div
            style={{ width: layout.stageW, height: layout.stageH }}
            className="sak-kantin-stage relative shrink-0 overflow-hidden"
          >
            <img
              src={`${IMG_BASE}/bg_phase1.png`}
              alt="Kantin Nawa Corp Fase 1"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              draggable={false}
            />

            {/* TOP WOOD HEADER (padded clear of left Tips pill & right X button) */}
            <div className="absolute inset-x-0 top-0 h-[8.4%] pl-[16cqw] pr-[11cqw] flex items-center justify-center">
              <div className="text-center leading-tight drop-shadow-[0_1.5px_2px_rgba(45,20,8,0.85)] min-w-0">
                <h2 className="font-display font-extrabold text-[clamp(9.5px,3cqw,15.5px)] tracking-wide text-[#FFF8EC] truncate">
                  🍳 KANTIN NAWA CORP • {menu.dayName}
                </h2>
                <p className="text-[clamp(7px,2cqw,10.5px)] font-bold text-[#FDE6B8] truncate">
                  Fase 1: Persiapan &amp; Masak Pagi (45 Detik)
                </p>
              </div>
              {!layout.showSidePanel && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    onCancel();
                  }}
                  className="absolute right-[2cqw] top-1/2 -translate-y-1/2 w-[clamp(22px,6.2cqw,30px)] h-[clamp(22px,6.2cqw,30px)] rounded-lg bg-[#FFF6E5] hover:bg-white border-2 border-[#6B3F22] text-[#5D351B] flex items-center justify-center shadow-sm"
                  aria-label="Keluar minigame"
                >
                  <X className="w-[62%] h-[62%] stroke-[2.8]" />
                </button>
              )}
            </div>

            {/* HUD STRIP */}
            <div className="absolute inset-x-[2cqw] top-[8.9%] flex items-start justify-between gap-[1.5cqw] z-10 pointer-events-none">
              <div className="w-[37%] bg-[#FFF9EE]/95 border border-[#B5895A] rounded-[2.4cqw] px-[2cqw] py-[0.9cqw] shadow-sm">
                <p className="text-[clamp(7px,2.1cqw,10.5px)] font-extrabold text-[#4E2B14] truncate">
                  {menu.menuTitle}
                </p>
                <div className="h-[clamp(4px,1.2cqw,7px)] rounded-full bg-[#E5D3B3] overflow-hidden my-[0.5cqw] border border-[#C6A278]/50">
                  <div
                    className="h-full bg-gradient-to-r from-[#D97724] to-[#F5B041] transition-all duration-300"
                    style={{ width: `${Math.min(100, (etalase.main / TARGET_PORTIONS) * 100)}%` }}
                  />
                </div>
                <p className="text-[clamp(6.8px,1.95cqw,10px)] font-bold text-[#6E4528] tabular-nums truncate">
                  Etalase: {etalase.main}/{TARGET_PORTIONS} Porsi
                </p>
              </div>

              <div
                className={`px-[2.4cqw] py-[0.9cqw] rounded-[2.4cqw] border-2 flex items-center gap-[1cqw] shadow-md font-extrabold tabular-nums text-[clamp(10px,3.3cqw,16px)] ${
                  timeLeft <= 20
                    ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B] animate-pulse'
                    : 'bg-[#FFFDF6] border-[#8B5A34] text-[#4E2B14]'
                }`}
              >
                <Timer className="w-[clamp(10px,3.2cqw,16px)] h-[clamp(10px,3.2cqw,16px)] shrink-0" />
                <span>{timeLeft}s</span>
              </div>

              <div className="w-[34%] bg-[#FFF9EE]/95 border border-[#B5895A] rounded-[2.4cqw] px-[2cqw] py-[0.9cqw] shadow-sm text-right">
                <div className="flex items-center justify-end gap-[0.4cqw]">
                  <span className="text-[clamp(6.5px,1.85cqw,9.5px)] font-extrabold text-[#5D351B] mr-0.5">
                    Rasa:
                  </span>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-[clamp(7px,2.2cqw,11px)] h-[clamp(7px,2.2cqw,11px)] ${
                        i < phase1Stars ? 'fill-[#F59E0B] text-[#B45309]' : 'text-[#D6C4A8]'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[clamp(7px,2.05cqw,10.5px)] font-extrabold text-[#236B3F] mt-[0.4cqw] truncate">
                  Tip: +{phase1TipBonusPct}%
                </p>
              </div>
            </div>

            {/* BANG TEGAR REAL TRANSPARENT PORTRAIT INSIDE SERVING WINDOW */}
            <div className="absolute left-[2.5%] top-[19.8%] w-[24.5%] h-[20.5%] pointer-events-none flex items-end justify-center overflow-hidden">
              <img
                src={`${NPC_IMG_BASE}/${burntCount >= 2 ? 'tegar_tired' : 'tegar_happy'}.png`}
                alt="Bang Tegar"
                className="w-[96%] h-[96%] object-contain object-bottom drop-shadow-sm"
                draggable={false}
              />
            </div>

            {/* BANG TEGAR SPEECH BUBBLE */}
            <div className="absolute left-[20.5%] top-[16.8%] max-w-[30%] bg-[#FFFDF8]/96 border-2 border-[#7A5133] rounded-2xl rounded-bl-sm px-[1.6cqw] py-[0.75cqw] shadow-sm z-20 pointer-events-none">
              <p className="text-[clamp(6.2px,1.85cqw,9.5px)] leading-tight font-bold text-[#3E2414]">
                {tegarSpeech}
              </p>
            </div>

            {/* ETALASE MAKAN SIANG (all 4 slots start at 0 & highlight individually on drag) */}
            <div
              data-drop-zone="etalase"
              className="absolute left-[29.5%] top-[23%] w-[69%] h-[20.5%] rounded-2xl transition-all z-10"
            >
              <div className="absolute -top-[2.4cqw] right-[1.2cqw] left-[28%] flex items-center justify-end gap-1">
                <span className="px-[1.6cqw] py-[0.35cqw] rounded-lg bg-[#FFFDF8]/95 border border-[#8B5A34] text-[clamp(6.2px,1.75cqw,9px)] font-extrabold text-[#4E2B14] shadow-2xs truncate">
                  ETALASE MAKAN SIANG
                </span>
                {canOpenEarly && !layout.showSidePanel && (
                  <button
                    type="button"
                    onClick={enterPhase2}
                    className="px-[1.8cqw] py-[0.45cqw] rounded-lg bg-[#236B3F] hover:bg-[#1B5431] text-white text-[clamp(6.5px,1.85cqw,9.5px)] font-extrabold shadow-sm border border-white/40 pointer-events-auto whitespace-nowrap animate-pulse"
                  >
                    Buka Kantin! →
                  </button>
                )}
              </div>

              {/* 1. Nasi Hangat pixel-locked strictly inside drawn Stainless Hotel Pan */}
              <div
                data-drop-zone="etalase_rice"
                className={`absolute left-[1.5%] top-[20%] w-[26.5%] h-[68%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all ${zoneGlow(
                  'etalase_rice'
                )}`}
              >
                {etalase.rice > 0 && (
                  <img
                    src={`${IMG_BASE}/rice_tray_fill.png`}
                    alt="Nasi Hangat"
                    className="absolute left-[12.4%] top-[22.1%] w-[85.5%] h-[43.4%] object-fill pointer-events-none"
                    draggable={false}
                  />
                )}
                <span
                  className={`relative z-10 px-[1.2cqw] py-[0.25cqw] rounded-md border text-[clamp(6.4px,1.75cqw,9px)] font-extrabold whitespace-nowrap tabular-nums ${
                    etalase.rice > 0
                      ? 'bg-[#FFFDF8]/95 border-[#8B5A34]/70 text-[#236B3F]'
                      : 'bg-[#FFF8EC]/90 border-[#B5895A]/70 text-[#8A5A34]'
                  }`}
                >
                  Nasi: {etalase.rice}
                </span>
              </div>

              {/* 2. Daily Main Dish Tray (pixel-locked strictly inside Pan 2 across all 5 days) */}
              <div
                data-drop-zone="etalase_main"
                className={`absolute left-[28%] top-[20%] w-[28%] h-[68%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all ${zoneGlow(
                  'etalase_main'
                )}`}
              >
                {etalase.main > 0 && (
                  <img
                    src={menu.etalaseMainImg}
                    alt={menu.mainLabel}
                    className="absolute left-[-0.6%] top-[24.9%] w-[91.7%] h-[44.8%] object-fill pointer-events-none"
                    draggable={false}
                  />
                )}
                <span
                  className={`relative z-10 -translate-x-[5%] px-[1.2cqw] py-[0.25cqw] rounded-md border text-[clamp(6.4px,1.75cqw,9px)] font-extrabold whitespace-nowrap tabular-nums ${
                    etalase.main > 0
                      ? 'bg-[#FFFDF8]/95 border-[#8B5A34]/70 text-[#236B3F]'
                      : 'bg-[#FFF8EC]/90 border-[#B5895A]/70 text-[#8A5A34]'
                  }`}
                >
                  {etalase.main}/{TARGET_PORTIONS} Porsi
                </span>
              </div>

              {/* 3. Sambal / Bumbu Recessed Stainless Pan (pixel-locked strictly inside Pan 3) */}
              <div
                data-drop-zone="etalase_sambal"
                className={`absolute left-[56.5%] top-[22%] w-[20%] h-[66%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all ${zoneGlow(
                  'etalase_sambal'
                )}`}
              >
                {etalase.sambal > 0 && (
                  <img
                    src={menu.etalaseSambalImg}
                    alt={menu.sambalLabel}
                    className="absolute left-[0%] top-[51.5%] w-[73.6%] h-[33.2%] object-fill pointer-events-none"
                    draggable={false}
                  />
                )}
                <span
                  className={`relative z-10 -translate-x-[18%] px-[1.1cqw] py-[0.25cqw] rounded-md border text-[clamp(6.2px,1.7cqw,9px)] font-extrabold whitespace-nowrap tabular-nums ${
                    etalase.sambal > 0
                      ? 'bg-[#FFFDF8]/95 border-[#8B5A34]/70 text-[#236B3F]'
                      : 'bg-[#FFF8EC]/90 border-[#B5895A]/70 text-[#8A5A34]'
                  }`}
                >
                  Sbl: {etalase.sambal}
                </span>
              </div>

              {/* 4. Drink Chiller (clean empty mini-fridge at 0, glasses neatly on shelves when > 0) */}
              <div
                data-drop-zone="etalase_drink"
                className={`absolute left-[77%] top-[16%] w-[21.5%] h-[72%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all ${zoneGlow(
                  'etalase_drink'
                )}`}
              >
                <div className="w-full h-[70%] flex items-center justify-center pt-[8%]">
                  {etalase.drink > 0 && (
                    <div className="w-[66%] h-[82%] grid grid-cols-2 grid-rows-2 gap-x-0.5 gap-y-[6%] items-center justify-items-center pointer-events-none">
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                    </div>
                  )}
                </div>
                <span
                  className={`px-[1.1cqw] py-[0.25cqw] rounded-md border text-[clamp(6.2px,1.7cqw,9px)] font-extrabold whitespace-nowrap -mt-0.5 tabular-nums ${
                    etalase.drink > 0
                      ? 'bg-[#FFFDF8]/95 border-[#8B5A34]/70 text-[#236B3F]'
                      : 'bg-[#FFF8EC]/90 border-[#B5895A]/70 text-[#8A5A34]'
                  }`}
                >
                  Mnm: {etalase.drink}
                </span>
              </div>
            </div>

            {/* LEFT COUNTER: COBEK BATU (100% KHUSUS ULEK SAMBAL / BUMBU HARIAN — TAP OR RUB 3X) */}
            <div
              data-drop-zone="prep_station"
              onPointerDown={(e) => {
                if (prepSlot.ready) {
                  startDrag(e, 'prep_finished', menu.sambalLabel);
                  return;
                }
                if (prepSlot.active && !prepSlot.ready) {
                  e.preventDefault();
                  handlePrepTap();
                  rubTrackerRef.current = {
                    active: true,
                    lastX: e.clientX,
                    lastY: e.clientY,
                    acc: 0,
                  };
                }
              }}
              onPointerMove={(e) => {
                if (!rubTrackerRef.current.active || !prepSlot.active || prepSlot.ready) return;
                const dx = e.clientX - rubTrackerRef.current.lastX;
                const dy = e.clientY - rubTrackerRef.current.lastY;
                rubTrackerRef.current.lastX = e.clientX;
                rubTrackerRef.current.lastY = e.clientY;
                rubTrackerRef.current.acc += Math.hypot(dx, dy);
                if (rubTrackerRef.current.acc >= 34) {
                  rubTrackerRef.current.acc = 0;
                  handlePrepTap();
                }
              }}
              onPointerUp={() => {
                rubTrackerRef.current.active = false;
              }}
              onPointerLeave={() => {
                rubTrackerRef.current.active = false;
              }}
              onPointerCancel={() => {
                rubTrackerRef.current.active = false;
              }}
              className={`absolute left-[2%] top-[48%] w-[43%] h-[25.5%] rounded-2xl flex flex-col items-center justify-center transition-all touch-none ${
                prepSlot.ready
                  ? 'cursor-grab active:cursor-grabbing'
                  : prepSlot.active
                    ? 'cursor-pointer active:scale-[0.97]'
                    : ''
              } ${zoneGlow('prep_station')}`}
            >
              <div className="relative w-full h-[84%] flex items-center justify-center">
                <img
                  src={`${IMG_BASE}/cobek.png`}
                  alt="Cobek"
                  className="w-[94%] h-[94%] object-contain drop-shadow-[0_6px_8px_rgba(62,36,20,0.3)]"
                  draggable={false}
                />
                {prepSlot.active && (
                  <img
                    src={prepSlot.ready ? menu.sambalImg : menu.bumbuImg}
                    alt={menu.sambalLabel}
                    className={`absolute left-[43%] top-[53%] -translate-x-1/2 -translate-y-1/2 w-[48%] h-[46%] object-contain drop-shadow-md transition-transform ${
                      prepSlot.ready ? 'scale-110' : 'animate-pulse'
                    }`}
                    draggable={false}
                  />
                )}
                {prepSlot.active && !prepSlot.ready && (
                  <div className="absolute top-0 px-[2.2cqw] py-[0.5cqw] rounded-full bg-[#D97724] text-white text-[clamp(7px,2.1cqw,10.5px)] font-extrabold shadow-md border border-white/60 animate-bounce whitespace-nowrap">
                    {menu.prepVerb} ({prepSlot.taps}/3)
                  </div>
                )}
                {prepSlot.ready && (
                  <div className="absolute top-0 px-[2.2cqw] py-[0.5cqw] rounded-full bg-[#15803D] text-white text-[clamp(7px,2.1cqw,10.5px)] font-extrabold shadow-md border border-white/60 whitespace-nowrap">
                    HALUS! Drag ↑ (+4)
                  </div>
                )}
              </div>
              <div className="px-[1.8cqw] py-[0.4cqw] rounded-lg bg-[#FFFDF8]/95 border border-[#8B5A34] text-[clamp(6.5px,1.85cqw,9.5px)] font-extrabold text-[#4E2B14] shadow-xs text-center leading-tight -mt-1 max-w-full truncate">
                {menu.prepStationTitle}
              </div>
            </div>

            {/* CENTER STOVE BURNERS: 2 DEEP FRYING WOKS */}
            {woks.map((wok, idx) => {
              const zoneId = `wok_${idx}`;
              const canDragOut = wok.status === 'ready' || wok.status === 'burnt';
              const posCls =
                idx === 0
                  ? 'left-[48.5%] top-[45.5%] w-[27.5%] h-[13%]'
                  : 'left-[47%] top-[57%] w-[30.5%] h-[15.5%]';
              return (
                <div
                  key={zoneId}
                  data-drop-zone={zoneId}
                  onPointerDown={(e) => {
                    if (!canDragOut) return;
                    startDrag(
                      e,
                      idx === 0 ? 'wok_0_food' : 'wok_1_food',
                      wok.status === 'burnt' ? 'Gosong' : menu.cookedLabel,
                      wok.status === 'burnt'
                    );
                  }}
                  className={`absolute ${posCls} rounded-2xl flex flex-col items-center justify-center transition-all touch-none ${
                    canDragOut ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${zoneGlow(zoneId)}`}
                >
                  {wok.status !== 'empty' && (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <img
                        src={`${IMG_BASE}/wok.png`}
                        alt="Wajan"
                        className="w-[96%] h-[96%] object-contain drop-shadow-md"
                        draggable={false}
                      />
                      <img
                        src={wok.status === 'burnt' ? `${IMG_BASE}/burnt.png` : menu.mainImg}
                        alt=""
                        className={`absolute left-[49%] top-[55%] -translate-x-1/2 -translate-y-1/2 w-[50%] h-[48%] object-contain drop-shadow-sm transition-all ${
                          wok.status === 'cooking' ? 'brightness-90 saturate-75 scale-95' : 'scale-105'
                        }`}
                        draggable={false}
                      />
                      <div className="absolute bottom-0.5 w-[72%] h-[clamp(5px,1.5cqw,8px)] rounded-full bg-[#3E2414]/90 p-[1.5px] shadow-xs">
                        <div
                          className={`h-full rounded-full transition-all duration-100 ${
                            wok.status === 'burnt'
                              ? 'bg-[#EF4444]'
                              : wok.status === 'ready'
                                ? 'bg-[#22C55E]'
                                : 'bg-[#F59E0B]'
                          }`}
                          style={{ width: `${Math.min(100, wok.progress)}%` }}
                        />
                      </div>
                      {wok.status === 'ready' && (
                        <span className="absolute -top-[1.8cqw] px-[1.8cqw] py-[0.3cqw] rounded-full bg-[#15803D] text-white text-[clamp(6.5px,1.85cqw,9.5px)] font-extrabold shadow-md border border-white/60 whitespace-nowrap">
                          MATANG! Drag
                        </span>
                      )}
                      {wok.status === 'burnt' && (
                        <span className="absolute -top-[1.8cqw] px-[1.8cqw] py-[0.3cqw] rounded-full bg-[#DC2626] text-white text-[clamp(6.5px,1.85cqw,9.5px)] font-extrabold shadow-md border border-white/60 whitespace-nowrap">
                          GOSONG! Buang
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Stove Label Plaque */}
            <div className="absolute left-[49.5%] top-[73.4%] px-[1.6cqw] py-[0.35cqw] rounded-lg bg-[#FFFDF8]/95 border border-[#8B5A34] text-[clamp(6px,1.75cqw,9px)] font-extrabold text-[#4E2B14] shadow-xs pointer-events-none whitespace-nowrap">
              WAJAN PENGGORENGAN
            </div>

            {/* RIGHT STAINLESS COUNTER: LARGE PROPORTIONAL RICE COOKER & ICED DRINK DISPENSER (GROUNDED ON COUNTER) */}
            <div
              onPointerDown={(e) => {
                if (riceBrewPct >= 100) startDrag(e, 'rice_pot', menu.riceLabel);
              }}
              className={`absolute left-[75%] top-[46.2%] w-[24%] h-[17.5%] flex flex-col items-center justify-center touch-none z-10 ${
                riceBrewPct >= 100
                  ? 'cursor-grab active:cursor-grabbing hover:scale-105 transition-transform'
                  : 'opacity-75'
              }`}
            >
              <img
                src={`${IMG_BASE}/rice_cooker.png`}
                alt="Penanak Nasi"
                className="w-[94%] h-[84%] object-contain drop-shadow-[0_6px_8px_rgba(40,24,14,0.35)]"
                draggable={false}
              />
              <span className="px-[1.4cqw] py-[0.25cqw] rounded-md bg-[#FFFDF8]/95 border border-[#8B5A34] text-[clamp(6.4px,1.8cqw,9.2px)] font-extrabold text-[#4E2B14] whitespace-nowrap -mt-1 shadow-xs">
                {riceBrewPct >= 100 ? 'Drag Nasi' : `Nasi ${riceBrewPct}%`}
              </span>
            </div>

            <div
              onPointerDown={(e) => {
                if (drinkBrewPct >= 100) startDrag(e, 'drink_dispenser', menu.drinkLabel);
              }}
              className={`absolute left-[76.5%] top-[63.2%] w-[22.5%] h-[18%] flex flex-col items-center justify-center touch-none z-10 ${
                drinkBrewPct >= 100
                  ? 'cursor-grab active:cursor-grabbing hover:scale-105 transition-transform'
                  : 'opacity-75'
              }`}
            >
              <img
                src={`${IMG_BASE}/dispenser.png`}
                alt="Dispenser Minuman"
                className="w-[90%] h-[84%] object-contain drop-shadow-[0_6px_8px_rgba(40,24,14,0.35)]"
                draggable={false}
              />
              <span className="px-[1.4cqw] py-[0.25cqw] rounded-md bg-[#FFFDF8]/95 border border-[#8B5A34] text-[clamp(6.4px,1.8cqw,9.2px)] font-extrabold text-[#4E2B14] whitespace-nowrap -mt-1 shadow-xs">
                {drinkBrewPct >= 100 ? 'Drag Minum' : `Isi ${drinkBrewPct}%`}
              </span>
            </div>

            {/* BOTTOM TABLE: RAW DAILY INGREDIENT + BUMBU BASKET + TRASH */}
            <div
              onPointerDown={(e) => startDrag(e, 'raw_main', menu.rawLabel)}
              className="absolute left-[2.5%] top-[77.5%] w-[35%] h-[18.5%] flex flex-col items-center justify-center cursor-grab active:cursor-grabbing hover:scale-[1.03] transition-transform touch-none"
            >
              <img
                src={menu.rawImg}
                alt={menu.rawLabel}
                className="w-[92%] h-[74%] object-contain drop-shadow-[0_5px_6px_rgba(62,36,20,0.3)]"
                draggable={false}
              />
              <div className="px-[1.8cqw] py-[0.35cqw] rounded-lg bg-[#FFFDF8]/96 border border-[#8B5A34] text-center shadow-xs -mt-1 max-w-full">
                <p className="text-[clamp(6.5px,1.9cqw,9.5px)] font-extrabold text-[#4E2B14] leading-tight truncate">
                  {menu.rawLabel}
                </p>
                <p className="text-[clamp(5.8px,1.6cqw,8.5px)] font-bold text-[#8A5A34] leading-none">
                  Drag ke Wajan
                </p>
              </div>
            </div>

            <div
              onPointerDown={(e) => startDrag(e, 'sambal_refill', menu.sambalLabel)}
              className="absolute left-[40%] top-[77.8%] w-[32%] h-[18%] flex flex-col items-center justify-center cursor-grab active:cursor-grabbing hover:scale-[1.03] transition-transform touch-none"
            >
              <img
                src={menu.bumbuImg}
                alt={menu.sambalLabel}
                className="w-[84%] h-[74%] object-contain drop-shadow-[0_5px_6px_rgba(62,36,20,0.3)]"
                draggable={false}
              />
              <div className="px-[1.8cqw] py-[0.35cqw] rounded-lg bg-[#FFFDF8]/96 border border-[#8B5A34] text-center shadow-xs -mt-1 max-w-full">
                <p className="text-[clamp(6.5px,1.9cqw,9.5px)] font-extrabold text-[#4E2B14] leading-tight truncate">
                  {menu.sambalLabel}
                </p>
                <p className="text-[clamp(5.8px,1.6cqw,8.5px)] font-bold text-[#8A5A34] leading-none">
                  Drag ke Cobek
                </p>
              </div>
            </div>

            <div
              data-drop-zone="trash"
              className={`absolute right-[0.5%] bottom-[0.5%] w-[18.5%] h-[20%] rounded-2xl flex items-end justify-center pb-[1.5cqw] transition-all ${zoneGlow(
                'trash'
              )}`}
            >
              <span className="px-[1.2cqw] py-[0.35cqw] rounded-md bg-[#FFFDF8]/95 border border-[#B91C1C] text-[clamp(6px,1.75cqw,9px)] font-extrabold text-[#991B1B] shadow-xs text-center leading-tight">
                Sampah
              </span>
            </div>
          </div>

          {renderLandscapeSidePanel('prep')}
        </div>
      )}

      {/* TRANSITION BANNER */}
      {phase === 'transition' && (
        <div
          style={{
            width: Math.min(440, layout.availW),
            maxHeight: layout.availH,
          }}
          className="p-6 text-center bg-gradient-to-b from-[#FAF0DE] to-[#EED5B0] space-y-2.5 overflow-hidden"
        >
          <img
            src={`${NPC_IMG_BASE}/tegar_happy.png`}
            alt="Bang Tegar"
            className="w-20 h-20 mx-auto object-contain drop-shadow-md"
          />
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#9A5523]">
            Pukul 12:00 WIB • Kantin Dibuka!
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#3E2414]">
            Fase 2: Lunch Rush Dimulai! 🔥
          </h3>
          <p className="text-xs text-[#6D4832]">
            Stok siap (Kualitas {phase1Stars}★ · Bonus Tip +{phase1TipBonusPct}%). Pegawai &amp; tamu Nawa Corp mulai antre!
          </p>
        </div>
      )}

      {/* ====================================================================
       * PHASE 2: FULL ILLUSTRATED PNG LUNCH RUSH SCENE (ZERO-SCROLL FIT)
       * ==================================================================== */}
      {phase === 'rush' && (
        <div className="flex items-stretch overflow-hidden">
          <div
            style={{ width: layout.stageW, height: layout.stageH }}
            className="sak-kantin-stage relative shrink-0 overflow-hidden"
          >
            <img
              src={`${IMG_BASE}/bg_phase2.png`}
              alt="Kantin Nawa Corp Fase 2"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              draggable={false}
            />

            {/* TOP WOOD HEADER (padded clear of left Tips pill & right X button) */}
            <div className="absolute inset-x-0 top-0 h-[8.4%] pl-[16cqw] pr-[11cqw] flex items-center justify-center">
              <div className="text-center leading-tight drop-shadow-[0_1.5px_2px_rgba(45,20,8,0.85)] min-w-0">
                <h2 className="font-display font-extrabold text-[clamp(9.5px,3cqw,15.5px)] tracking-wide text-[#FFF8EC] truncate">
                  🍳 KANTIN NAWA CORP • {menu.dayName}
                </h2>
                <p className="text-[clamp(7px,2cqw,10.5px)] font-bold text-[#FDE6B8] truncate">
                  Menu Utama: {menu.menuTitle} (60 Detik)
                </p>
              </div>
              {!layout.showSidePanel && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    onCancel();
                  }}
                  className="absolute right-[2cqw] top-1/2 -translate-y-1/2 w-[clamp(22px,6.2cqw,30px)] h-[clamp(22px,6.2cqw,30px)] rounded-lg bg-[#FFF6E5] hover:bg-white border-2 border-[#6B3F22] text-[#5D351B] flex items-center justify-center shadow-sm"
                  aria-label="Keluar minigame"
                >
                  <X className="w-[62%] h-[62%] stroke-[2.8]" />
                </button>
              )}
            </div>

            {/* HUD STRIP */}
            <div className="absolute inset-x-[2cqw] top-[8.9%] flex items-start justify-between gap-[1.5cqw] z-10 pointer-events-none">
              <div className="w-[34%] bg-[#FFF9EE]/95 border border-[#B5895A] rounded-[2.4cqw] px-[2cqw] py-[0.9cqw] shadow-sm">
                <p className="text-[clamp(7px,2.1cqw,10.5px)] font-extrabold text-[#4E2B14] leading-tight truncate">
                  Fase 2: Lunch Rush
                </p>
                <div className="h-[clamp(4px,1.2cqw,7px)] rounded-full bg-[#E5D3B3] overflow-hidden my-[0.5cqw] border border-[#C6A278]/50">
                  <div
                    className="h-full bg-gradient-to-r from-[#D97724] to-[#F5B041] transition-all duration-300"
                    style={{ width: `${Math.min(100, (soldCount / TARGET_PORTIONS) * 100)}%` }}
                  />
                </div>
                <p className="text-[clamp(6.8px,1.95cqw,10px)] font-bold text-[#6E4528] tabular-nums truncate">
                  Terjual: {soldCount}/{TARGET_PORTIONS}
                </p>
              </div>

              <div
                className={`px-[2.4cqw] py-[0.9cqw] rounded-[2.4cqw] border-2 flex items-center gap-[1cqw] shadow-md font-extrabold tabular-nums text-[clamp(10px,3.3cqw,16px)] ${
                  timeLeft <= 20
                    ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B] animate-pulse'
                    : 'bg-[#FFFDF6] border-[#8B5A34] text-[#4E2B14]'
                }`}
              >
                <Timer className="w-[clamp(10px,3.2cqw,16px)] h-[clamp(10px,3.2cqw,16px)] shrink-0" />
                <span>{timeLeft}s</span>
              </div>

              <div className="w-[34%] bg-[#FFF9EE]/95 border border-[#B5895A] rounded-[2.4cqw] px-[2cqw] py-[0.9cqw] shadow-sm text-right">
                <p className="text-[clamp(7.2px,2.25cqw,11px)] font-extrabold text-[#C94B1E] flex items-center justify-end gap-0.5 leading-tight">
                  <span>Combo x{combo}</span>
                  {combo >= 2 && (
                    <Flame className="w-[clamp(8px,2.5cqw,13px)] h-[clamp(8px,2.5cqw,13px)] fill-[#F59E0B] text-[#DC2626]" />
                  )}
                </p>
                <p className="text-[clamp(6.8px,2.05cqw,10.5px)] font-extrabold text-[#236B3F] tabular-nums mt-[0.3cqw] truncate">
                  Tip: +{formatRupiah(tipsEarned)}
                </p>
              </div>
            </div>

            {/* LEFT SERVING WINDOW: 1-BY-1 CUSTOMER SERVICE (SAME LOKET AS BANG TEGAR IN PHASE 1) */}
            {(() => {
              const slot = slots[0];
              const zoneId = 'customer_0';
              if (!slot || slot.kind === 'empty') {
                return (
                  <div className="absolute left-[2.5%] top-[19.8%] w-[24.5%] h-[20.5%] flex items-center justify-center pointer-events-none">
                    <span className="px-[2cqw] py-[0.5cqw] rounded-full bg-[#FFF8EC]/90 border border-[#8B5A34]/60 text-[clamp(6.5px,1.95cqw,10px)] font-extrabold text-[#7A5133] shadow-xs">
                      Pelanggan berikutnya...
                    </span>
                  </div>
                );
              }
              const cust = slot;
              const patPct = Math.max(0, Math.min(100, (cust.patience / cust.maxPatience) * 100));
              const moodSuffix = cust.celebrating
                ? 'happy'
                : patPct < 35
                  ? 'tired'
                  : 'neutral';
              const portraitUrl = `${NPC_IMG_BASE}/${cust.npcId}_${moodSuffix}.png`;

              return (
                <>
                  {/* Generous drop-zone around the serving window */}
                  <div
                    data-drop-zone={zoneId}
                    className={`absolute left-[1.5%] top-[17.5%] w-[27%] h-[26.5%] rounded-2xl transition-all z-10 ${zoneGlow(
                      zoneId
                    )}`}
                  >
                    {/* Transparent NPC Portrait inside serving window */}
                    <div className="absolute left-[3.5%] top-[8.5%] w-[91%] h-[78%] pointer-events-none flex items-end justify-center overflow-hidden">
                      <img
                        src={portraitUrl}
                        alt={cust.name}
                        className={`w-[96%] h-[96%] object-contain object-bottom drop-shadow-sm transition-transform ${
                          cust.celebrating ? 'scale-105' : ''
                        }`}
                        draggable={false}
                      />
                      {cust.isVip && (
                        <span className="absolute top-[1cqw] right-[1cqw] w-[clamp(16px,4.8cqw,24px)] h-[clamp(16px,4.8cqw,24px)] rounded-full bg-[#F5C542] border-2 border-[#9A5B06] text-[#5C3104] flex items-center justify-center shadow-sm">
                          <Crown className="w-[64%] h-[64%] fill-[#FFF3C4]" />
                        </span>
                      )}
                    </div>

                    {/* Nameplate resting cleanly on wooden windowsill */}
                    <div
                      className={`absolute inset-x-[4%] bottom-[2%] rounded-[1.8cqw] px-[1.2cqw] py-[0.35cqw] text-center border-2 leading-tight shadow-sm pointer-events-none ${
                        cust.isVip
                          ? 'bg-gradient-to-b from-[#FFE699] to-[#F5C542] border-[#B67A12] text-[#4E2A06]'
                          : 'bg-[#FFF8EC]/96 border-[#8B5A34] text-[#4E2B14]'
                      }`}
                    >
                      <p className="text-[clamp(7px,2.1cqw,10.5px)] font-extrabold truncate">
                        {cust.name}
                      </p>
                      <p className="text-[clamp(5.8px,1.6cqw,8.5px)] font-bold opacity-85 truncate">
                        {cust.role}
                      </p>
                    </div>
                  </div>

                  {/* Order Speech Bubble + Patience Bar beside the window (same spot as Bang Tegar's bubble) */}
                  <div
                    className={`absolute left-[22.5%] top-[15.2%] rounded-2xl rounded-bl-sm px-[2cqw] py-[1cqw] border-2 shadow-md z-20 pointer-events-none min-w-[34%] max-w-[44%] ${
                      cust.isVip
                        ? 'bg-[#FFFDF2] border-[#E5AE3C] ring-2 ring-[#FDE68A]/70'
                        : 'bg-[#FFFDF8] border-[#7A5133]'
                    }`}
                  >
                    <p className="text-[clamp(6px,1.75cqw,8.8px)] font-extrabold text-[#7A5133] leading-none mb-[0.7cqw] flex items-center justify-between gap-1">
                      <span>{cust.celebrating ? 'Makasih Chef! ✨' : 'Pesanan:'}</span>
                      {cust.isVip && (
                        <span className="text-[#B45309] font-extrabold">VIP Tip 2x</span>
                      )}
                    </p>
                    <div className="flex items-center justify-center gap-[0.6cqw]">
                      {cust.order.map((item, k) => (
                        <React.Fragment key={item}>
                          {k > 0 && (
                            <span className="text-[clamp(6.8px,2cqw,10px)] font-extrabold text-[#9A7452]">
                              +
                            </span>
                          )}
                          <img
                            src={getComponentImg(item, menu)}
                            alt={item}
                            className="w-[clamp(16px,5.2cqw,28px)] h-[clamp(16px,5.2cqw,28px)] object-contain drop-shadow-2xs"
                            draggable={false}
                          />
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="mt-[0.8cqw] h-[clamp(5px,1.4cqw,8px)] w-full rounded-full bg-[#E5D5BE] overflow-hidden border border-[#C6A278]/50">
                      <div
                        className={`h-full transition-all duration-150 ${
                          patPct > 55
                            ? 'bg-[#3FA15B]'
                            : patPct > 30
                              ? 'bg-[#E59E22]'
                              : 'bg-[#DC2626]'
                        }`}
                        style={{ width: `${patPct}%` }}
                      />
                    </div>
                  </div>
                </>
              );
            })()}

            {/* TOP-RIGHT GLASS ETALASE (EXACT SAME POSITION AS PHASE 1 — NOW DRAGGABLE TO NAMPAN!) */}
            <div className="absolute left-[29.5%] top-[23%] w-[69%] h-[20.5%] rounded-2xl transition-all z-10">
              <div className="absolute -top-[2.4cqw] right-[1.2cqw] left-[40%] flex items-center justify-end gap-1">
                {!layout.showSidePanel && (bain.rice <= 1 || bain.sambal <= 1 || bain.drink <= 1) && (
                  <button
                    type="button"
                    onClick={quickRefillSides}
                    className="px-[1.6cqw] py-[0.35cqw] rounded-lg bg-[#2E6E54] hover:bg-[#235641] text-white text-[clamp(6px,1.7cqw,8.8px)] font-extrabold shadow-sm border border-white/40 whitespace-nowrap"
                  >
                    +Isi Pelengkap
                  </button>
                )}
                {!layout.showSidePanel && soldCount >= TARGET_PORTIONS ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.coin();
                      setPhase('recap');
                    }}
                    className="px-[1.8cqw] py-[0.4cqw] rounded-lg bg-[#1E6B50] hover:bg-[#16533D] text-white text-[clamp(6.2px,1.75cqw,9px)] font-extrabold shadow-sm border border-white/40 flex items-center gap-0.5 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-[clamp(8px,2.4cqw,12px)] h-[clamp(8px,2.4cqw,12px)]" />
                    <span>Tutup Shift</span>
                  </button>
                ) : (
                  <span className="px-[1.6cqw] py-[0.35cqw] rounded-lg bg-[#FFFDF8]/95 border border-[#8B5A34] text-[clamp(6.2px,1.75cqw,9px)] font-extrabold text-[#4E2B14] shadow-2xs truncate">
                    ETALASE MAKAN SIANG
                  </span>
                )}
              </div>

              {/* 1. Nasi Hangat pixel-locked strictly inside drawn Stainless Hotel Pan */}
              <div
                data-drop-zone="bain_rice"
                onPointerDown={(e) => {
                  if (bain.rice <= 0) return;
                  startDrag(e, 'bain_rice', menu.riceLabel);
                }}
                className={`absolute left-[1.5%] top-[20%] w-[26.5%] h-[68%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all touch-none ${
                  bain.rice <= 0
                    ? 'opacity-70'
                    : 'cursor-grab active:cursor-grabbing hover:scale-[1.03]'
                } ${zoneGlow('bain_rice')}`}
              >
                {bain.rice > 0 && (
                  <img
                    src={`${IMG_BASE}/rice_tray_fill.png`}
                    alt={menu.riceLabel}
                    className="absolute left-[12.4%] top-[22.1%] w-[85.5%] h-[43.4%] object-fill pointer-events-none"
                    draggable={false}
                  />
                )}
                <span
                  className={`relative z-10 px-[1.2cqw] py-[0.25cqw] rounded-md border text-[clamp(6.4px,1.75cqw,9px)] font-extrabold whitespace-nowrap tabular-nums ${
                    bain.rice <= 0
                      ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
                      : 'bg-[#FFFDF8]/96 border-[#8B5A34]/75 text-[#236B3F]'
                  }`}
                >
                  Nasi: {bain.rice}
                </span>
              </div>

              {/* 2. Daily Main Dish Tray (pixel-locked strictly inside Pan 2 across all 5 days) */}
              <div
                data-drop-zone="bain_main"
                onPointerDown={(e) => {
                  if (bain.main <= 0) return;
                  startDrag(e, 'bain_main', menu.mainLabel);
                }}
                className={`absolute left-[28%] top-[20%] w-[28%] h-[68%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all touch-none ${
                  bain.main <= 0
                    ? 'opacity-70'
                    : 'cursor-grab active:cursor-grabbing hover:scale-[1.03]'
                } ${zoneGlow('bain_main')}`}
              >
                {bain.main > 0 && (
                  <img
                    src={menu.etalaseMainImg}
                    alt={menu.mainLabel}
                    className="absolute left-[-0.6%] top-[24.9%] w-[91.7%] h-[44.8%] object-fill pointer-events-none"
                    draggable={false}
                  />
                )}
                <span
                  className={`relative z-10 -translate-x-[5%] px-[1.2cqw] py-[0.25cqw] rounded-md border text-[clamp(6.4px,1.75cqw,9px)] font-extrabold whitespace-nowrap tabular-nums ${
                    bain.main <= 0
                      ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
                      : 'bg-[#FFFDF8]/96 border-[#8B5A34]/75 text-[#236B3F]'
                  }`}
                >
                  Lauk: {bain.main}
                </span>
              </div>

              {/* 3. Sambal / Bumbu Recessed Stainless Pan (pixel-locked strictly inside Pan 3) */}
              <div
                data-drop-zone="bain_sambal"
                onPointerDown={(e) => {
                  if (bain.sambal <= 0) return;
                  startDrag(e, 'bain_sambal', menu.sambalLabel);
                }}
                className={`absolute left-[56.5%] top-[22%] w-[20%] h-[66%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all touch-none ${
                  bain.sambal <= 0
                    ? 'opacity-70'
                    : 'cursor-grab active:cursor-grabbing hover:scale-[1.03]'
                } ${zoneGlow('bain_sambal')}`}
              >
                {bain.sambal > 0 && (
                  <img
                    src={menu.etalaseSambalImg}
                    alt={menu.sambalLabel}
                    className="absolute left-[0%] top-[51.5%] w-[73.6%] h-[33.2%] object-fill pointer-events-none"
                    draggable={false}
                  />
                )}
                <span
                  className={`relative z-10 -translate-x-[18%] px-[1.1cqw] py-[0.25cqw] rounded-md border text-[clamp(6.2px,1.7cqw,9px)] font-extrabold whitespace-nowrap tabular-nums ${
                    bain.sambal <= 0
                      ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
                      : 'bg-[#FFFDF8]/96 border-[#8B5A34]/75 text-[#236B3F]'
                  }`}
                >
                  Sbl: {bain.sambal}
                </span>
              </div>

              {/* 4. Drink Chiller */}
              <div
                data-drop-zone="bain_drink"
                onPointerDown={(e) => {
                  if (bain.drink <= 0) return;
                  startDrag(e, 'bain_drink', menu.drinkLabel);
                }}
                className={`absolute left-[77%] top-[16%] w-[21.5%] h-[72%] rounded-xl flex flex-col items-center justify-end pb-[0.4cqw] transition-all touch-none ${
                  bain.drink <= 0
                    ? 'opacity-70'
                    : 'cursor-grab active:cursor-grabbing hover:scale-[1.03]'
                } ${zoneGlow('bain_drink')}`}
              >
                <div className="w-full h-[70%] flex items-center justify-center pt-[8%]">
                  {bain.drink > 0 && (
                    <div className="w-[66%] h-[82%] grid grid-cols-2 grid-rows-2 gap-x-0.5 gap-y-[6%] items-center justify-items-center pointer-events-none">
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                      <img src={menu.drinkImg} alt="" className="w-full h-full object-contain" draggable={false} />
                    </div>
                  )}
                </div>
                <span
                  className={`px-[1.1cqw] py-[0.25cqw] rounded-md border text-[clamp(6.2px,1.7cqw,9px)] font-extrabold whitespace-nowrap -mt-0.5 tabular-nums ${
                    bain.drink <= 0
                      ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
                      : 'bg-[#FFFDF8]/96 border-[#8B5A34]/75 text-[#236B3F]'
                  }`}
                >
                  Mnm: {bain.drink}
                </span>
              </div>
            </div>

            {/* LOWER-LEFT WOODEN TABLE: SPACIOUS NAMPAN RAKIT ON BAMBOO MAT */}
            <div
              data-drop-zone="tray"
              onPointerDown={(e) => {
                if (!trayHasAny) return;
                startDrag(e, 'assembled_tray', 'Nampan Pesanan');
              }}
              className={`absolute left-[6.5%] top-[57.5%] w-[56%] h-[18.5%] rounded-2xl flex items-center justify-center transition-all touch-none z-10 ${
                trayHasAny ? 'cursor-grab active:cursor-grabbing' : ''
              } ${zoneGlow('tray')}`}
            >
              {!trayHasAny ? (
                <span className="px-[2.4cqw] py-[0.6cqw] rounded-full bg-[#4E2B14]/70 text-[#FFF8EC] text-[clamp(7px,2.1cqw,10.5px)] font-bold backdrop-blur-[1px]">
                  Drag item dari Etalase ke sini
                </span>
              ) : (
                <div className="relative w-full h-full">
                  {(tray.rice || tray.main) && (
                    <img
                      src={`${IMG_BASE}/plate.png`}
                      alt="Piring"
                      className="absolute left-[22%] top-[16%] w-[54%] h-[72%] object-contain drop-shadow-sm"
                      draggable={false}
                    />
                  )}
                  {tray.rice && (
                    <img
                      src={`${IMG_BASE}/rice_scoop.png`}
                      alt="Nasi"
                      className="absolute left-[28%] top-[32%] w-[21%] h-[40%] object-contain drop-shadow-xs z-10"
                      draggable={false}
                    />
                  )}
                  {tray.main && (
                    <img
                      src={menu.mainImg}
                      alt={menu.mainLabel}
                      className={
                        isSotoDay
                          ? 'absolute left-[47%] top-[24%] w-[24%] h-[50%] object-contain drop-shadow-sm z-20'
                          : 'absolute left-[46%] top-[29%] w-[24%] h-[46%] object-contain drop-shadow-sm z-20'
                      }
                      draggable={false}
                    />
                  )}
                  {tray.sambal && (
                    <img
                      src={menu.sambalImg}
                      alt={menu.sambalLabel}
                      className="absolute left-[7%] top-[11%] w-[16%] h-[36%] object-contain drop-shadow-sm z-20"
                      draggable={false}
                    />
                  )}
                  {tray.drink && (
                    <img
                      src={menu.drinkImg}
                      alt={menu.drinkLabel}
                      className="absolute right-[4%] top-[8%] w-[18%] h-[78%] object-contain drop-shadow-md z-30"
                      draggable={false}
                    />
                  )}
                </div>
              )}

              <div className="absolute -bottom-[3.8cqw] px-[2.2cqw] py-[0.45cqw] rounded-lg bg-[#FFFDF8]/96 border border-[#8B5A34] text-[clamp(6.8px,2cqw,10px)] font-extrabold text-[#4E2B14] shadow-xs whitespace-nowrap">
                {trayHasAny ? 'NAMPAN SIAP • Drag ke Pelanggan ↑' : 'NAMPAN RAKIT'}
              </div>
            </div>

            {/* RIGHT STAINLESS COUNTER: COMPACT REFILL STOVE (WHEN MAIN STOCK RUNS OUT) */}
            <div
              data-drop-zone="refill_wok"
              onPointerDown={(e) => {
                if (refillWok.status === 'ready' || refillWok.status === 'burnt') {
                  startDrag(
                    e,
                    'refill_wok_food',
                    refillWok.status === 'burnt' ? 'Gosong' : menu.mainLabel,
                    refillWok.status === 'burnt'
                  );
                }
              }}
              className={`absolute left-[72.5%] top-[49%] w-[26.5%] h-[16%] rounded-2xl flex items-center justify-center transition-all touch-none z-10 ${
                refillWok.status === 'ready' || refillWok.status === 'burnt'
                  ? 'cursor-grab active:cursor-grabbing'
                  : ''
              } ${zoneGlow('refill_wok')}`}
            >
              {refillWok.status !== 'empty' && (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img
                    src={`${IMG_BASE}/wok.png`}
                    alt="Wajan Refill"
                    className="w-[96%] h-[96%] object-contain drop-shadow-md"
                    draggable={false}
                  />
                  <img
                    src={refillWok.status === 'burnt' ? `${IMG_BASE}/burnt.png` : menu.mainImg}
                    alt=""
                    className={`absolute left-[49%] top-[55%] -translate-x-1/2 -translate-y-1/2 w-[50%] h-[46%] object-contain drop-shadow-sm ${
                      refillWok.status === 'cooking' ? 'brightness-90 saturate-75 scale-95' : 'scale-105'
                    }`}
                    draggable={false}
                  />
                  <div className="absolute bottom-0.5 w-[76%] h-[clamp(5px,1.5cqw,8px)] rounded-full bg-[#3E2414]/90 p-[1.5px]">
                    <div
                      className={`h-full rounded-full ${
                        refillWok.status === 'burnt'
                          ? 'bg-[#EF4444]'
                          : refillWok.status === 'ready'
                            ? 'bg-[#22C55E]'
                            : 'bg-[#F59E0B]'
                      }`}
                      style={{ width: `${Math.min(100, refillWok.progress)}%` }}
                    />
                  </div>
                  {refillWok.status === 'ready' && (
                    <span className="absolute -top-[1.5cqw] px-[1.6cqw] py-[0.3cqw] rounded-full bg-[#15803D] text-white text-[clamp(6.5px,1.85cqw,9.5px)] font-extrabold shadow-md border border-white/60 whitespace-nowrap">
                      SIAP! Drag
                    </span>
                  )}
                </div>
              )}
              <div className="absolute -bottom-[2cqw] px-[1.4cqw] py-[0.3cqw] rounded-lg bg-[#FFFDF8]/96 border border-[#8B5A34] text-[clamp(5.8px,1.65cqw,8.5px)] font-extrabold text-[#4E2B14] shadow-xs whitespace-nowrap">
                WAJAN REFILL
              </div>
            </div>

            {/* RIGHT STAINLESS COUNTER BELOW STOVE: NATURAL RAW INGREDIENT REFILL TRAY */}
            <div
              onPointerDown={(e) => startDrag(e, 'raw_main', menu.rawLabel)}
              className="absolute left-[78%] top-[66.5%] w-[20.5%] h-[13.2%] flex flex-col items-center justify-center cursor-grab active:cursor-grabbing hover:scale-[1.05] transition-transform touch-none z-10"
              title={`Drag ${menu.rawLabel} ke Wajan Refill`}
            >
              <img
                src={menu.rawImg}
                alt={menu.rawLabel}
                className="w-[92%] h-[74%] object-contain drop-shadow-[0_4px_5px_rgba(62,36,20,0.35)]"
                draggable={false}
              />
              <span className="px-[1.2cqw] py-[0.2cqw] rounded-md bg-[#FFFDF8]/96 border border-[#8B5A34] text-[clamp(5.6px,1.6cqw,8.4px)] font-extrabold text-[#4E2B14] leading-tight shadow-xs whitespace-nowrap -mt-0.5">
                Refill ↑
              </span>
            </div>

            {/* FAR BOTTOM-RIGHT FLOOR: TEMPAT SAMPAH (EXACT SAME SPOT AS PHASE 1 — DRAG WRONG TRAY HERE!) */}
            <div
              data-drop-zone="trash"
              className={`absolute right-[0.5%] bottom-[1%] w-[16%] h-[19.5%] rounded-2xl flex items-end justify-center pb-[1.8cqw] transition-all z-10 ${zoneGlow(
                'trash'
              )}`}
            >
              <span className="px-[1.2cqw] py-[0.3cqw] rounded-md bg-[#FFFDF8]/95 border border-[#B91C1C] text-[clamp(6px,1.7cqw,8.8px)] font-extrabold text-[#991B1B] shadow-xs text-center leading-tight">
                Sampah
              </span>
            </div>
          </div>

          {renderLandscapeSidePanel('rush')}
        </div>
      )}

      {/* ====================================================================
       * SHIFT RECAP MODAL (PORTRAIT & LANDSCAPE ZERO-SCROLL FIT)
       * ==================================================================== */}
      {phase === 'recap' && (
        <div
          style={{
            width: Math.min(layout.showSidePanel ? 620 : 420, layout.availW),
            maxHeight: layout.availH,
          }}
          className="p-3.5 sm:p-4 bg-gradient-to-b from-[#FAF0DE] to-[#EFE0C4] overflow-y-auto cozy-scroll"
        >
          <div
            className={
              layout.showSidePanel
                ? 'grid grid-cols-2 gap-3 items-center'
                : 'space-y-3'
            }
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#8B5A34]/50 shadow-xs">
                <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#8B5A34] bg-[#EFE0C7] shrink-0">
                  <img
                    src={
                      recapData.grade === 'A' || recapData.grade === 'B'
                        ? './assets/characters/portraits/tegar_happy.png'
                        : './assets/characters/portraits/tegar_tired.png'
                    }
                    alt="Bang Tegar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A5523]">
                      Evaluasi Bang Tegar
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#C96B36] text-white text-[10px] font-extrabold">
                      Nilai {recapData.grade}
                    </span>
                  </div>
                  <p className="text-[11.5px] font-bold text-[#3E2414] mt-1 leading-snug">
                    {recapData.grade === 'A'
                      ? `"Luar biasa! ${menu.menuTitle} hari ini ludes rapi, pegawai Nawa Corp puas banget!"`
                      : recapData.grade === 'B'
                        ? `"Solid banget kerjaanmu hari ini! Lunch rush terkendali dan rasa tetap terjaga."`
                        : `"Lumayan kewalahan ya tadi pas jam makan siang? Besok kita atur ritme prep lebih cepat lagi!"`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-xl bg-[#FFFDF8] border border-[#C9A67B]/50">
                  <p className="text-[9.5px] font-bold text-[#7A543E]">Terjual</p>
                  <p className="text-sm font-extrabold text-[#3E2414] tabular-nums">
                    {soldCount} Porsi
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#FFFDF8] border border-[#C9A67B]/50">
                  <p className="text-[9.5px] font-bold text-[#7A543E]">Akurasi</p>
                  <p className="text-sm font-extrabold text-[#2F6842] tabular-nums">
                    {recapData.accuracy}%
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#FFFDF8] border border-[#C9A67B]/50">
                  <p className="text-[9.5px] font-bold text-[#7A543E]">Max Combo</p>
                  <p className="text-sm font-extrabold text-[#C96B36] tabular-nums">
                    x{maxCombo}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#4E7A5B]/35 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#5C3D2B]">
                  <span>Gaji Pokok Head Chef</span>
                  <span className="font-bold tabular-nums">{formatRupiah(recapData.basePay)}</span>
                </div>
                <div className="flex justify-between text-[#2F6842]">
                  <span>Bonus Tip ({phase1Stars}★)</span>
                  <span className="font-extrabold tabular-nums">+{formatRupiah(tipsEarned)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm text-[#3E2414] border-t border-[#4A3123]/15 pt-1.5">
                  <span>Total Penghasilan</span>
                  <span className="text-[#2F6842] tabular-nums">
                    {formatRupiah(recapData.totalEarned)}
                  </span>
                </div>
                {Object.keys(recapData.bonusAffinities).length > 0 && (
                  <p className="text-[10px] font-bold text-[#9A5523] pt-0.5 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Afinitas:{' '}
                      {Object.entries(recapData.bonusAffinities)
                        .map(([id, pts]) => `${id.charAt(0).toUpperCase() + id.slice(1)} +${pts}`)
                        .join(' · ')}
                    </span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFX.coin();
                  onFinish(recapData.perf);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] active:scale-[0.98] text-white font-extrabold text-sm shadow-md transition-transform"
              >
                Klaim Gaji &amp; Selesaikan Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
       * TRUE 0-OFFSET PORTAL LAYER (document.body + translate3d)
       * ==================================================================== */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            {activeDrag && (
              <div
                style={{
                  position: 'fixed',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${activeDrag.x}px, ${activeDrag.y}px, 0) translate(-50%, -50%) scale(1.15)`,
                  pointerEvents: 'none',
                  zIndex: 9999,
                  willChange: 'transform',
                }}
                className="flex flex-col items-center"
              >
                {renderGhostSprite(activeDrag.type, activeDrag.isBurnt)}
                <span className="mt-0.5 px-2 py-0.5 rounded-full bg-[#3E2414]/92 text-[#FFF8EC] text-[9.5px] font-extrabold whitespace-nowrap shadow-sm">
                  {activeDrag.label}
                </span>
              </div>
            )}

            {rebounds.map((r) => (
              <div
                key={r.id}
                style={{
                  position: 'fixed',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${r.moving ? r.toX : r.fromX}px, ${
                    r.moving ? r.toY : r.fromY
                  }px, 0) translate(-50%, -50%) scale(${r.moving ? 0.72 : 1.08})`,
                  opacity: r.moving ? 0.15 : 0.92,
                  transition:
                    'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out',
                  pointerEvents: 'none',
                  zIndex: 9998,
                }}
              >
                {renderGhostSprite(r.type, r.isBurnt)}
              </div>
            ))}

            {sparkles.map((s) => (
              <div
                key={s.id}
                style={{
                  position: 'fixed',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${s.x}px, ${s.y - 24}px, 0) translate(-50%, -50%)`,
                  pointerEvents: 'none',
                  zIndex: 9999,
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shadow-md animate-bounce whitespace-nowrap ${
                  s.tone === 'green'
                    ? 'bg-[#2F6842] text-white'
                    : s.tone === 'red'
                      ? 'bg-[#C83724] text-white'
                      : 'bg-[#F59E0B] text-[#3E2414]'
                }`}
              >
                {s.text}
              </div>
            ))}
          </>,
          document.body
        )}
    </div>
  );
}
