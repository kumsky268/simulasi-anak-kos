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
  UtensilsCrossed,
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
  accent: string;
}

interface GarnishDef {
  id: GarnishId;
  label: string;
  shortLabel: string;
  color: string;
}

interface CoffeeMixDef {
  id: CoffeeMixId;
  label: string;
  shortLabel: string;
  color: string;
}

const FOOD_MAINS: FoodMainDef[] = [
  { id: 'croissant', label: 'Croissant', shortLabel: 'Croissant', accent: '#D98A36' },
  { id: 'pancake', label: 'Pancake', shortLabel: 'Pancake', accent: '#E0A14A' },
  { id: 'pasta', label: 'Pasta', shortLabel: 'Pasta', accent: '#E5B856' },
  { id: 'toast', label: 'Toast', shortLabel: 'Toast', accent: '#C98A4B' },
];

const GARNISHES: GarnishDef[] = [
  { id: 'maple', label: 'Sirup Maple', shortLabel: 'Maple', color: '#B45309' },
  { id: 'stroberi', label: 'Stroberi', shortLabel: 'Stroberi', color: '#D93848' },
  { id: 'krim_keju', label: 'Krim Keju', shortLabel: 'Krim Keju', color: '#EAB308' },
  { id: 'cokelat', label: 'Cokelat', shortLabel: 'Cokelat', color: '#5C3317' },
];

const COFFEE_MIXES: CoffeeMixDef[] = [
  { id: 'es_batu', label: 'Es Batu', shortLabel: 'Es Batu', color: '#60A5FA' },
  { id: 'susu', label: 'Susu Segar', shortLabel: 'Susu', color: '#D6C7B2' },
  { id: 'gula_aren', label: 'Gula Aren', shortLabel: 'Gula Aren', color: '#9A4E1C' },
  { id: 'matcha', label: 'Matcha', shortLabel: 'Matcha', color: '#4D8B4C' },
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

interface FoodieGuestDef {
  npcId: 'lia' | 'dinda' | 'jessyln';
  name: string;
  tint: string;
}

const FOODIE_GUESTS: FoodieGuestDef[] = [
  { npcId: 'lia', name: 'Lia', tint: '#D47B5B' },
  { npcId: 'dinda', name: 'Dinda', tint: '#7B68A6' },
  { npcId: 'jessyln', name: 'Jesslyn', tint: '#C25E7C' },
];

const REGULAR_TABLES = [
  'Meja 1',
  'Meja 2',
  'Meja 3',
  'Meja 4',
  'Meja 5',
  'Teras A',
  'Teras B',
  'Pojok Jendela',
];

type OvenStatus = 'empty' | 'cooking' | 'ready' | 'overcook_warn' | 'burnt';

interface OvenState {
  main: FoodMainId | null;
  status: OvenStatus;
  progress: number; // 0..100
}

type EspressoStatus = 'empty' | 'brewing' | 'ready';

interface EspressoState {
  status: EspressoStatus;
  progress: number; // 0..100
  mixes: CoffeeMixId[];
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
  label: string;
  isFoodie: boolean;
  foodieNpcId?: 'lia' | 'dinda' | 'jessyln';
  foodieTint?: string;
  food: FoodRecipe;
  coffee: CoffeeRecipe;
  patience: number; // 0..100
  maxPatienceSec: number;
}

type DragPayload =
  | { kind: 'raw_food'; main: FoodMainId; label: string }
  | { kind: 'oven_food'; main: FoodMainId; status: OvenStatus; label: string }
  | { kind: 'garnish'; garnish: GarnishId; label: string }
  | { kind: 'empty_cup'; label: string }
  | { kind: 'espresso_cup'; mixes: CoffeeMixId[]; label: string }
  | { kind: 'coffee_mix'; mix: CoffeeMixId; label: string }
  | { kind: 'tray_plate'; plate: PlateState; label: string }
  | { kind: 'tray_cup'; cup: CupState; label: string }
  | { kind: 'tray_all'; label: string };

interface ActiveDrag {
  payload: DragPayload;
  pointerId: number;
  x: number;
  y: number;
  hoverZone: string | null;
}

type GamePhase = 'playing' | 'summary';

function playCafeBellDing() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      soundFX.coin();
      return;
    }
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [1568, 3136]; // crisp brass service bell harmonic
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(i === 0 ? 0.14 : 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (i === 0 ? 0.65 : 0.35));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
    });
    window.setTimeout(() => {
      void ctx.close();
    }, 800);
  } catch {
    soundFX.coin();
  }
}

function playCameraShutterClick() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
    window.setTimeout(() => {
      void ctx.close();
    }, 150);
  } catch {
    // ignore audio errors
  }
}

function sameSet<T extends string>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((x) => setA.has(x));
}

function getMainLabel(id: FoodMainId): string {
  return FOOD_MAINS.find((m) => m.id === id)?.shortLabel ?? id;
}

function getGarnishDef(id: GarnishId): GarnishDef {
  return GARNISHES.find((g) => g.id === id) ?? GARNISHES[0];
}

function getMixDef(id: CoffeeMixId): CoffeeMixDef {
  return COFFEE_MIXES.find((m) => m.id === id) ?? COFFEE_MIXES[0];
}

/* ========================= COZY INLINE SVG ARTWORK ========================= */

function FoodMainSvg({
  main,
  state = 'cooked',
  className = 'w-9 h-9',
}: {
  main: FoodMainId;
  state?: 'raw' | 'cooked' | 'burnt';
  className?: string;
}) {
  const isRaw = state === 'raw';
  const isBurnt = state === 'burnt';

  if (main === 'croissant') {
    const fill = isBurnt ? '#2D2421' : isRaw ? '#F4DEB3' : '#D98634';
    const stroke = isBurnt ? '#140F0D' : '#6A3A15';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M12 42 C10 26 22 16 32 16 C42 16 54 26 52 42 C46 46 41 40 32 40 C23 40 18 46 12 42 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M22 20 C24 27 24 34 21 41" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M42 20 C40 27 40 34 43 41" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M32 16 L32 39" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
        {!isRaw && !isBurnt && (
          <path d="M26 23 Q32 20 38 23" fill="none" stroke="#FDE6B6" strokeWidth="2.2" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  if (main === 'pancake') {
    const topFill = isBurnt ? '#2E2522' : isRaw ? '#F7E7C4' : '#E39B43';
    const sideFill = isBurnt ? '#1E1816' : isRaw ? '#E8D2A4' : '#C67B2B';
    const stroke = isBurnt ? '#140F0D' : '#683A18';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="44" rx="21" ry="8" fill={sideFill} stroke={stroke} strokeWidth="2.6" />
        <ellipse cx="32" cy="36" rx="21" ry="8" fill={topFill} stroke={stroke} strokeWidth="2.6" />
        <ellipse cx="32" cy="28" rx="19" ry="7.5" fill={topFill} stroke={stroke} strokeWidth="2.6" />
        {!isRaw && !isBurnt && (
          <rect x="27" y="22" width="10" height="6" rx="2" fill="#FDE047" stroke="#9A6B16" strokeWidth="1.6" />
        )}
      </svg>
    );
  }

  if (main === 'pasta') {
    const noodle = isBurnt ? '#322926' : isRaw ? '#F6E5A8' : '#EAB349';
    const stroke = isBurnt ? '#140F0D' : '#7C4B16';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="40" rx="22" ry="11" fill="#FBF4E7" stroke="#6D4832" strokeWidth="2.4" />
        <path
          d="M16 39 C18 26 28 24 32 25 C39 24 47 28 48 39 C40 44 24 44 16 39 Z"
          fill={noodle}
          stroke={stroke}
          strokeWidth="2.4"
        />
        <path d="M20 35 Q32 29 44 35" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <path d="M22 39 Q32 34 42 39" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        {!isRaw && !isBurnt && <circle cx="32" cy="28" r="2.6" fill="#4D8B4C" />}
      </svg>
    );
  }

  // toast
  const crust = isBurnt ? '#1D1715' : '#8C5324';
  const crumb = isBurnt ? '#342A26' : isRaw ? '#F9EFD8' : '#E2A656';
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M15 26 C14 17 22 14 32 14 C42 14 50 17 49 26 L47 48 C47 50 45 52 43 52 L21 52 C19 52 17 50 17 48 Z"
        fill={crust}
        stroke="#4A2A15"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M19 27 C19 21 24 19 32 19 C40 19 45 21 45 27 L43.5 47 L20.5 47 Z"
        fill={crumb}
      />
      {!isRaw && !isBurnt && (
        <path d="M24 28 L40 42 M24 38 L36 28" stroke="#A15C24" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      )}
    </svg>
  );
}

function GarnishSvg({ garnish, className = 'w-6 h-6' }: { garnish: GarnishId; className?: string }) {
  if (garnish === 'maple') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M20 6 C25 14 30 20 30 26 A10 10 0 0 1 10 26 C10 20 15 14 20 6 Z" fill="#C96A1B" stroke="#6E340A" strokeWidth="2.2" />
        <path d="M16 25 A4 4 0 0 1 20 21" fill="none" stroke="#FDE6B6" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (garnish === 'stroberi') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M11 16 C11 11 29 11 29 16 C29 25 23 34 20 34 C17 34 11 25 11 16 Z" fill="#DF394B" stroke="#7A1824" strokeWidth="2.2" />
        <path d="M14 12 L20 15 L26 12 L23 9 L20 11 L17 9 Z" fill="#4E8C4A" stroke="#2D592B" strokeWidth="1.4" />
        <circle cx="17" cy="21" r="1.1" fill="#FDE6B6" />
        <circle cx="23" cy="20" r="1.1" fill="#FDE6B6" />
        <circle cx="20" cy="26" r="1.1" fill="#FDE6B6" />
      </svg>
    );
  }
  if (garnish === 'krim_keju') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M8 29 L14 13 L32 19 L30 30 Z" fill="#F6C945" stroke="#8C6214" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="18" cy="22" r="2.2" fill="#D99B1E" />
        <circle cx="25" cy="24" r="1.8" fill="#D99B1E" />
      </svg>
    );
  }
  // cokelat
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="9" y="10" width="22" height="22" rx="4" fill="#5D341E" stroke="#361B0D" strokeWidth="2.2" />
      <path d="M9 21 H31 M20 10 V32" stroke="#361B0D" strokeWidth="1.8" />
      <path d="M13 14 H17" stroke="#A16B4A" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CoffeeMixSvg({ mix, className = 'w-6 h-6' }: { mix: CoffeeMixId; className?: string }) {
  if (mix === 'es_batu') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="8" y="12" width="14" height="14" rx="3" fill="#BAE6FD" stroke="#2563EB" strokeWidth="2" />
        <rect x="18" y="16" width="14" height="14" rx="3" fill="#E0F2FE" stroke="#2563EB" strokeWidth="2" />
        <path d="M21 20 L25 20" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (mix === 'susu') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M14 9 H26 L28 16 V32 H12 V16 Z" fill="#FFFDF8" stroke="#6D5843" strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="13" y="19" width="14" height="8" fill="#93C5FD" opacity="0.55" />
        <path d="M14 14 H26" stroke="#6D5843" strokeWidth="1.8" />
      </svg>
    );
  }
  if (mix === 'gula_aren') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <ellipse cx="20" cy="27" rx="11" ry="6" fill="#9A4E1C" stroke="#57290C" strokeWidth="2.2" />
        <path d="M9 27 V18 A11 6 0 0 1 31 18 V27" fill="#B86228" stroke="#57290C" strokeWidth="2.2" />
        <ellipse cx="20" cy="18" rx="11" ry="5" fill="#CF783B" stroke="#57290C" strokeWidth="2" />
      </svg>
    );
  }
  // matcha
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M10 28 C10 17 20 10 31 11 C31 22 24 31 12 31 Z" fill="#5D9C59" stroke="#2D572B" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M11 29 C17 23 22 18 28 13" fill="none" stroke="#D9F99D" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function PlatedDishSvg({ plate, className = 'w-14 h-14' }: { plate: PlateState; className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 72 72" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <ellipse cx="36" cy="40" rx="31" ry="22" fill="#FFFDF8" stroke="#6D4832" strokeWidth="2.8" />
        <ellipse cx="36" cy="40" rx="23" ry="15" fill="#FAF2E4" stroke="#D6C2A8" strokeWidth="1.4" />
      </svg>
      <div className="relative z-10 -mt-1">
        <FoodMainSvg main={plate.main} state="cooked" className="w-10 h-10" />
      </div>
      {plate.garnishes.length > 0 && (
        <div className="absolute -top-0.5 -right-0.5 z-20 flex -space-x-1">
          {plate.garnishes.map((g) => (
            <div
              key={g}
              className="w-5 h-5 rounded-full bg-[#FFFDF8] border border-[#6D4832]/40 flex items-center justify-center shadow-xs"
            >
              <GarnishSvg garnish={g} className="w-3.5 h-3.5" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CoffeeCupSvg({
  hasEspresso,
  mixes,
  className = 'w-12 h-12',
}: {
  hasEspresso: boolean;
  mixes: CoffeeMixId[];
  className?: string;
}) {
  const hasIce = mixes.includes('es_batu');
  const hasMilk = mixes.includes('susu');
  const hasAren = mixes.includes('gula_aren');
  const hasMatcha = mixes.includes('matcha');

  const topLiquid = !hasEspresso
    ? 'transparent'
    : hasMatcha
      ? '#629E56'
      : hasMilk
        ? '#C89E72'
        : '#4A2817';
  const bottomLiquid = !hasEspresso
    ? 'transparent'
    : hasAren
      ? '#7C3510'
      : hasMilk
        ? '#8B5A34'
        : '#361B0E';

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Cup body */}
      <path
        d="M16 18 H48 L43 52 C42.5 54 41 55 39 55 H25 C23 55 21.5 54 21 52 Z"
        fill="#FFFDF8"
        stroke="#5A3A24"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {hasEspresso && (
        <>
          <path d="M18.5 24 H45.5 L42 52 H22 Z" fill={topLiquid} />
          <path d="M20.5 39 H43.5 L42 52 H22 Z" fill={bottomLiquid} opacity="0.88" />
          {/* Foam / crema */}
          <ellipse cx="32" cy="24" rx="13.5" ry="3.2" fill={hasMatcha ? '#A3D396' : '#E7C49C'} />
        </>
      )}
      {hasIce && (
        <>
          <rect x="22" y="25" width="7" height="7" rx="1.6" fill="#E0F2FE" stroke="#3B82F6" strokeWidth="1.2" opacity="0.9" />
          <rect x="33" y="26" width="7" height="7" rx="1.6" fill="#BAE6FD" stroke="#3B82F6" strokeWidth="1.2" opacity="0.9" />
        </>
      )}
      {/* Sleeve / rim */}
      <ellipse cx="32" cy="18" rx="16" ry="3.5" fill="none" stroke="#5A3A24" strokeWidth="2.4" />
      <path d="M47 25 C53 25 54 35 46 37" fill="none" stroke="#5A3A24" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function ServiceBellSvg({ ringing, className = 'w-10 h-10' }: { ringing: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} ${ringing ? 'scale-110' : ''} transition-transform`} aria-hidden="true">
      {ringing && (
        <>
          <path d="M10 22 Q14 14 20 14" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <path d="M54 22 Q50 14 44 14" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      <rect x="27" y="13" width="10" height="5" rx="2.5" fill="#B45309" stroke="#5C2D0A" strokeWidth="2" />
      <path
        d="M14 44 C14 27 22 19 32 19 C42 19 50 27 50 44 Z"
        fill="#F4C152"
        stroke="#6B4210"
        strokeWidth="2.8"
      />
      <path d="M22 30 Q26 24 32 24" fill="none" stroke="#FFF4CE" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="10" y="44" width="44" height="7" rx="3.5" fill="#7A4922" stroke="#4A2A12" strokeWidth="2.4" />
    </svg>
  );
}

function EspressoMachineSvg({ brewing, ready }: { brewing: boolean; ready: boolean }) {
  return (
    <svg viewBox="0 0 110 72" className="w-full h-14 max-w-[116px]" aria-hidden="true">
      {/* Body */}
      <rect x="12" y="8" width="86" height="56" rx="10" fill="#4B3022" stroke="#2C1910" strokeWidth="2.6" />
      <rect x="20" y="14" width="70" height="14" rx="4" fill="#C9A27A" stroke="#2C1910" strokeWidth="1.8" />
      {/* Pressure dial & status */}
      <circle cx="34" cy="21" r="4.5" fill="#FFFDF8" stroke="#3B2316" strokeWidth="1.5" />
      <path d="M34 21 L36.5 18.5" stroke="#B91C1C" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="76" cy="21" r="3" fill={brewing ? '#F59E0B' : ready ? '#22C55E' : '#94A3B8'} />
      {/* Group head */}
      <rect x="44" y="28" width="22" height="9" rx="2.5" fill="#94A3B8" stroke="#2C1910" strokeWidth="1.8" />
      <path d="M66 32 L82 32" stroke="#1E130D" strokeWidth="3.5" strokeLinecap="round" />
      {/* Pouring stream */}
      {brewing && (
        <path
          d="M52 37 V56 M58 37 V56"
          stroke="#5C2D14"
          strokeWidth="2.5"
          strokeDasharray="4 3"
          className="animate-pulse"
        />
      )}
      {/* Drip grate */}
      <rect x="22" y="55" width="66" height="6" rx="2" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />
    </svg>
  );
}

/* ========================= MAIN COMPONENT ========================= */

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

  const [phase, setPhase] = useState<GamePhase>('playing');
  const [timeLeft, setTimeLeft] = useState<number>(shiftDurationSec);

  const [tickets, setTickets] = useState<OrderTicket[]>([]);
  const [oven, setOven] = useState<OvenState>({ main: null, status: 'empty', progress: 0 });
  const [espresso, setEspresso] = useState<EspressoState>({
    status: 'empty',
    progress: 0,
    mixes: [],
  });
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
  const [bonusAffinities, setBonusAffinities] = useState<Record<string, number>>({});

  const [bellRinging, setBellRinging] = useState(false);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'good' | 'warn' | 'bad' } | null>(null);
  const [drag, setDrag] = useState<ActiveDrag | null>(null);

  const nextTicketNoRef = useRef(1);
  const spawnAccumRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const dropZoneRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const showToast = useCallback((text: string, tone: 'good' | 'warn' | 'bad' = 'good') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1550);
  }, []);

  const setDropRef = useCallback(
    (id: string) => (el: HTMLDivElement | null) => {
      dropZoneRefs.current[id] = el;
    },
    []
  );

  const createTicket = useCallback(
    (forceRegular = false): OrderTicket => {
      const ticketNo = nextTicketNoRef.current++;
      const isFoodie = !forceRegular && Math.random() < (isHeadChef ? 0.34 : 0.28);
      const food = FOOD_RECIPES[Math.floor(Math.random() * FOOD_RECIPES.length)];
      const coffee = COFFEE_RECIPES[Math.floor(Math.random() * COFFEE_RECIPES.length)];
      const maxPatienceSec = isHeadChef ? (isFoodie ? 30 : 34) : 40;

      if (isFoodie) {
        const guest = FOODIE_GUESTS[Math.floor(Math.random() * FOODIE_GUESTS.length)];
        return {
          id: `t_${ticketNo}_${Date.now()}`,
          ticketNo,
          label: guest.name,
          isFoodie: true,
          foodieNpcId: guest.npcId,
          foodieTint: guest.tint,
          food,
          coffee,
          patience: 100,
          maxPatienceSec,
        };
      }
      const table = REGULAR_TABLES[Math.floor(Math.random() * REGULAR_TABLES.length)];
      return {
        id: `t_${ticketNo}_${Date.now()}`,
        ticketNo,
        label: table,
        isFoodie: false,
        food,
        coffee,
        patience: 100,
        maxPatienceSec,
      };
    },
    [isHeadChef]
  );

  // Initial 2 tickets immediately when shift begins
  useEffect(() => {
    setTickets([createTicket(true), createTicket(false)]);
  }, [createTicket]);

  // Main 100ms game tick loop
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      // Shift timer
      setTimeLeft((prev) => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(1)));
        if (next <= 0) {
          setPhase('summary');
        }
        return next;
      });

      // Oven cooking progression (Golden zone: 58..86, warn: 86..100, burnt: >=100)
      setOven((prev) => {
        if (!prev.main || prev.status === 'empty' || prev.status === 'burnt') return prev;
        const speed = isHeadChef ? 1.55 : 1.25; // ~3.7s to golden, ~6.4s to burnt
        const nextProg = Math.min(100, prev.progress + speed);
        let nextStatus: OvenStatus = 'cooking';
        if (nextProg >= 100) nextStatus = 'burnt';
        else if (nextProg >= 86) nextStatus = 'overcook_warn';
        else if (nextProg >= 58) nextStatus = 'ready';

        if (prev.status !== 'ready' && nextStatus === 'ready') {
          soundFX.tap();
        }
        if (nextStatus === 'burnt') {
          soundFX.errorBuzz();
          setBurntCount((c) => c + 1);
        }
        return { ...prev, progress: nextProg, status: nextStatus };
      });

      // Espresso fast brew (~2.0s)
      setEspresso((prev) => {
        if (prev.status !== 'brewing') return prev;
        const nextProg = Math.min(100, prev.progress + 5.0);
        if (nextProg >= 100) {
          soundFX.tap();
          return { ...prev, progress: 100, status: 'ready' };
        }
        return { ...prev, progress: nextProg };
      });

      // Ticket patience decay & auto-spawn
      spawnAccumRef.current += 0.1;
      setTickets((prev) => {
        let expired = 0;
        const updated = prev
          .map((t) => {
            const drain = (100 / t.maxPatienceSec) * 0.1;
            return { ...t, patience: t.patience - drain };
          })
          .filter((t) => {
            if (t.patience <= 0) {
              expired += 1;
              return false;
            }
            return true;
          });

        if (expired > 0) {
          setFailedCount((f) => f + expired);
          setStreak(0);
          soundFX.errorBuzz();
        }

        const spawnInterval = isHeadChef ? 5.5 : 7.0;
        if (
          updated.length === 0 ||
          (updated.length < maxActiveTickets && spawnAccumRef.current >= spawnInterval)
        ) {
          spawnAccumRef.current = 0;
          return [...updated, createTicket(false)];
        }
        return updated;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [phase, isHeadChef, maxActiveTickets, createTicket]);

  // Helper: check if a drop zone is valid for the currently dragged payload
  const canDropOn = useCallback(
    (payload: DragPayload, zoneId: string): boolean => {
      switch (payload.kind) {
        case 'raw_food':
          return zoneId === 'oven' && oven.status === 'empty';
        case 'oven_food':
          if (zoneId === 'trash') return true;
          if (zoneId === 'tray_plate' || zoneId === 'tray') {
            return (
              !trayPlate &&
              (payload.status === 'ready' || payload.status === 'overcook_warn')
            );
          }
          return false;
        case 'garnish':
          return (
            (zoneId === 'tray_plate' || zoneId === 'tray') &&
            Boolean(trayPlate) &&
            !trayPlate!.garnishes.includes(payload.garnish) &&
            trayPlate!.garnishes.length < 3
          );
        case 'empty_cup':
          return zoneId === 'espresso' && espresso.status === 'empty';
        case 'espresso_cup':
          if (zoneId === 'trash') return true;
          if (zoneId === 'tray_cup' || zoneId === 'tray') {
            return !trayCup;
          }
          return false;
        case 'coffee_mix':
          if (zoneId === 'espresso' && espresso.status === 'ready') {
            return !espresso.mixes.includes(payload.mix) && espresso.mixes.length < 3;
          }
          if ((zoneId === 'tray_cup' || zoneId === 'tray') && trayCup) {
            return !trayCup.mixes.includes(payload.mix) && trayCup.mixes.length < 3;
          }
          return false;
        case 'tray_plate':
          return zoneId === 'trash';
        case 'tray_cup':
          return zoneId === 'trash';
        case 'tray_all':
          return zoneId === 'pass' || zoneId === 'trash';
        default:
          return false;
      }
    },
    [oven.status, trayPlate, espresso.status, espresso.mixes, trayCup]
  );

  // Serve tray to Pass (Meja Pass / Lonceng Dapur)
  const handleServeToPass = useCallback(() => {
    if (!trayPlate && !trayCup) {
      showToast('Nampan masih kosong! Susun makanan & kopi dulu.', 'warn');
      soundFX.errorBuzz();
      return;
    }
    if (!trayPlate || !trayCup) {
      showToast('Lengkapi 1 Makanan & 1 Kopi di nampan sebelum bunyikan lonceng!', 'warn');
      soundFX.errorBuzz();
      return;
    }

    // Find best matching ticket (prioritize lowest patience matching ticket)
    const matchingTickets = tickets
      .filter(
        (t) =>
          t.food.main === trayPlate.main &&
          sameSet(t.food.garnishes, trayPlate.garnishes) &&
          sameSet(t.coffee.mixes, trayCup.mixes)
      )
      .sort((a, b) => a.patience - b.patience);

    if (matchingTickets.length === 0) {
      // Wrong assembly!
      setFailedCount((f) => f + 1);
      setStreak(0);
      soundFX.errorBuzz();
      showToast('Pesanan tidak cocok bon mana pun! Cek saus/kopi atau buang ke sampah.', 'bad');
      return;
    }

    const matched = matchingTickets[0];
    const nextStreak = streak + 1;
    const streakMult = Math.min(2.2, 1 + (nextStreak - 1) * 0.15);
    const isPerfectCook = trayPlate.quality === 'perfect';
    const baseTip = isHeadChef ? 14000 : 9000;
    const speedBonus = matched.patience >= 55 ? 3000 : 0;
    const foodieTriggered = matched.isFoodie && isPerfectCook;
    const tipGain = Math.round(
      ((baseTip + speedBonus) * streakMult * (foodieTriggered ? 2 : 1)) / 500
    ) * 500;

    setBellRinging(true);
    window.setTimeout(() => setBellRinging(false), 450);
    playCafeBellDing();

    if (foodieTriggered && matched.foodieNpcId) {
      setFoodieCount((c) => c + 1);
      setCameraFlash(true);
      playCameraShutterClick();
      window.setTimeout(() => setCameraFlash(false), 320);
      const npcId = matched.foodieNpcId;
      setBonusAffinities((prev) => ({
        ...prev,
        [npcId]: (prev[npcId] || 0) + 2,
      }));
      showToast(
        `📸 Cekrek! ${matched.label} suka plating-mu · Tip 2x (+${formatRupiah(tipGain)})!`,
        'good'
      );
    } else {
      showToast(
        `🔔 Ding! Bon #${matched.ticketNo} beres · +${formatRupiah(tipGain)}${
          nextStreak >= 2 ? ` (Combo x${nextStreak})` : ''
        }`,
        'good'
      );
    }

    setServedCount((c) => c + 1);
    if (isPerfectCook) setPerfectCount((c) => c + 1);
    setStreak(nextStreak);
    setBestStreak((b) => Math.max(b, nextStreak));
    setTipEarned((t) => t + tipGain);

    // Clear tray & remove ticket
    setTrayPlate(null);
    setTrayCup(null);
    setTickets((prev) => {
      const remaining = prev.filter((t) => t.id !== matched.id);
      if (remaining.length === 0) {
        spawnAccumRef.current = 0;
        return [createTicket(false)];
      }
      return remaining;
    });
  }, [trayPlate, trayCup, tickets, streak, isHeadChef, showToast, createTicket]);

  const executeDrop = useCallback(
    (payload: DragPayload, zoneId: string | null) => {
      if (!zoneId) return;

      if (payload.kind === 'raw_food') {
        if (zoneId === 'oven') {
          if (oven.status !== 'empty') {
            showToast('Oven/Pan masih terisi! Angkat dulu masakannya.', 'warn');
            soundFX.errorBuzz();
            return;
          }
          setOven({ main: payload.main, status: 'cooking', progress: 0 });
          soundFX.tap();
          showToast(`Memanggang ${payload.label}... tunggu zona emas!`, 'good');
        }
        return;
      }

      if (payload.kind === 'oven_food') {
        if (zoneId === 'trash') {
          setOven({ main: null, status: 'empty', progress: 0 });
          soundFX.tap();
          showToast(
            payload.status === 'burnt' ? 'Makanan gosong dibuang.' : 'Oven dikosongkan.',
            'warn'
          );
          return;
        }
        if (zoneId === 'tray_plate' || zoneId === 'tray') {
          if (payload.status === 'cooking') {
            showToast('Belum matang! Tunggu masuk zona emas dulu.', 'warn');
            soundFX.errorBuzz();
            return;
          }
          if (payload.status === 'burnt') {
            showToast('Sudah gosong! Drag ke Tempat Sampah.', 'bad');
            soundFX.errorBuzz();
            return;
          }
          if (trayPlate) {
            showToast('Piring di nampan sudah ada makanan! Sajikan atau buang dulu.', 'warn');
            soundFX.errorBuzz();
            return;
          }
          setTrayPlate({
            main: payload.main,
            garnishes: [],
            quality: payload.status === 'ready' ? 'perfect' : 'near_burnt',
          });
          setOven({ main: null, status: 'empty', progress: 0 });
          soundFX.tap();
          showToast(`${payload.label} di piring! Tambahkan saus/garnish sesuai bon.`, 'good');
        }
        return;
      }

      if (payload.kind === 'garnish') {
        if (zoneId === 'tray_plate' || zoneId === 'tray') {
          if (!trayPlate) {
            showToast('Taruh makanan matang di piring dulu sebelum saus!', 'warn');
            soundFX.errorBuzz();
            return;
          }
          if (trayPlate.garnishes.includes(payload.garnish)) {
            showToast(`${payload.label} sudah ada di piring.`, 'warn');
            return;
          }
          if (trayPlate.garnishes.length >= 3) {
            showToast('Piring sudah penuh topping! Buang ke sampah jika salah.', 'warn');
            return;
          }
          setTrayPlate({
            ...trayPlate,
            garnishes: [...trayPlate.garnishes, payload.garnish],
          });
          soundFX.tap();
        }
        return;
      }

      if (payload.kind === 'empty_cup') {
        if (zoneId === 'espresso') {
          if (espresso.status !== 'empty') {
            showToast('Mesin Espresso sedang terisi gelas!', 'warn');
            soundFX.errorBuzz();
            return;
          }
          setEspresso({ status: 'brewing', progress: 0, mixes: [] });
          soundFX.tap();
          showToast('Menyeduh shot Espresso (~2 detik)...', 'good');
        }
        return;
      }

      if (payload.kind === 'espresso_cup') {
        if (zoneId === 'trash') {
          setEspresso({ status: 'empty', progress: 0, mixes: [] });
          soundFX.tap();
          showToast('Gelas kopi dibuang.', 'warn');
          return;
        }
        if (zoneId === 'tray_cup' || zoneId === 'tray') {
          if (trayCup) {
            showToast('Slot gelas di nampan sudah terisi!', 'warn');
            soundFX.errorBuzz();
            return;
          }
          setTrayCup({ hasEspresso: true, mixes: [...payload.mixes] });
          setEspresso({ status: 'empty', progress: 0, mixes: [] });
          soundFX.tap();
          showToast('Espresso di nampan! Tambahkan campuran kopi atau sajikan.', 'good');
        }
        return;
      }

      if (payload.kind === 'coffee_mix') {
        if (zoneId === 'espresso' && espresso.status === 'ready') {
          if (espresso.mixes.includes(payload.mix)) {
            showToast(`${payload.label} sudah dituang.`, 'warn');
            return;
          }
          if (espresso.mixes.length >= 3) {
            showToast('Campuran gelas sudah penuh!', 'warn');
            return;
          }
          setEspresso({ ...espresso, mixes: [...espresso.mixes, payload.mix] });
          soundFX.tap();
          return;
        }
        if ((zoneId === 'tray_cup' || zoneId === 'tray') && trayCup) {
          if (trayCup.mixes.includes(payload.mix)) {
            showToast(`${payload.label} sudah ada di gelas.`, 'warn');
            return;
          }
          if (trayCup.mixes.length >= 3) {
            showToast('Gelas sudah penuh campuran!', 'warn');
            return;
          }
          setTrayCup({ ...trayCup, mixes: [...trayCup.mixes, payload.mix] });
          soundFX.tap();
          return;
        }
        showToast('Seduh Espresso dulu lalu drag campuran ke gelasnya!', 'warn');
        soundFX.errorBuzz();
        return;
      }

      if (payload.kind === 'tray_plate' && zoneId === 'trash') {
        setTrayPlate(null);
        soundFX.tap();
        showToast('Piring dibuang ke tempat sampah.', 'warn');
        return;
      }

      if (payload.kind === 'tray_cup' && zoneId === 'trash') {
        setTrayCup(null);
        soundFX.tap();
        showToast('Gelas kopi dibuang ke tempat sampah.', 'warn');
        return;
      }

      if (payload.kind === 'tray_all') {
        if (zoneId === 'trash') {
          setTrayPlate(null);
          setTrayCup(null);
          soundFX.tap();
          showToast('Isi nampan dikosongkan.', 'warn');
          return;
        }
        if (zoneId === 'pass') {
          handleServeToPass();
        }
      }
    },
    [oven.status, trayPlate, espresso, trayCup, showToast, handleServeToPass]
  );

  // Global pointer tracking for smooth touch & mouse drag-and-drop
  const detectDropZone = useCallback((clientX: number, clientY: number): string | null => {
    // Check more specific sub-zones first (tray_plate, tray_cup) before outer tray
    const priorityOrder = ['oven', 'espresso', 'pass', 'trash', 'tray_plate', 'tray_cup', 'tray'];
    for (const key of priorityOrder) {
      const el = dropZoneRefs.current[key];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - 8 &&
        clientX <= rect.right + 8 &&
        clientY >= rect.top - 8 &&
        clientY <= rect.bottom + 8
      ) {
        return key;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      e.preventDefault();
      const hoverZone = detectDropZone(e.clientX, e.clientY);
      setDrag((prev) =>
        prev ? { ...prev, x: e.clientX, y: e.clientY, hoverZone } : null
      );
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      const finalZone = detectDropZone(e.clientX, e.clientY);
      const payload = drag.payload;
      setDrag(null);
      executeDrop(payload, finalZone);
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag, detectDropZone, executeDrop]);

  const startDrag = useCallback(
    (payload: DragPayload) => (e: React.PointerEvent) => {
      if (phase !== 'playing') return;
      e.preventDefault();
      e.stopPropagation();
      const hoverZone = detectDropZone(e.clientX, e.clientY);
      setDrag({
        payload,
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        hoverZone,
      });
    },
    [phase, detectDropZone]
  );

  // Check if current tray already matches any active ticket (subtle helpful visual cue)
  const trayMatchesAnyTicket = useMemo(() => {
    if (!trayPlate || !trayCup) return false;
    return tickets.some(
      (t) =>
        t.food.main === trayPlate.main &&
        sameSet(t.food.garnishes, trayPlate.garnishes) &&
        sameSet(t.coffee.mixes, trayCup.mixes)
    );
  }, [trayPlate, trayCup, tickets]);

  // Summary calculation
  const summaryStats = useMemo(() => {
    const totalAttempts = servedCount + failedCount;
    const accuracy =
      totalAttempts > 0 ? Math.round((servedCount / totalAttempts) * 100) : 0;
    const rawScore = Math.min(
      100,
      Math.max(
        0,
        servedCount * (isHeadChef ? 17 : 20) +
          perfectCount * 4 +
          foodieCount * 8 +
          Math.min(12, bestStreak * 3) -
          failedCount * 7 -
          burntCount * 6
      )
    );
    const grade: 'A' | 'B' | 'C' | 'D' =
      rawScore >= 82 && servedCount >= (isHeadChef ? 4 : 3)
        ? 'A'
        : rawScore >= 64 && servedCount >= 3
          ? 'B'
          : rawScore >= 44 && servedCount >= 2
            ? 'C'
            : 'D';
    const payMultiplier =
      grade === 'A' ? 1.15 : grade === 'B' ? 1.05 : grade === 'C' ? 1.0 : 0.85;
    const tegarHappy = grade === 'A' || grade === 'B' || (grade === 'C' && burntCount <= 1);
    const tegarQuote =
      grade === 'A'
        ? '“Gokil parah! Golden hour Kafe Kopi Senja hari ini mulus banget, plating-nya rapi dan kopinya konsisten. Tamu foodie aja sampai muji!”'
        : grade === 'B'
          ? '“Mantap banget tempo dapur lo sore ini! Bon keluar cepat, aroma espresso sama pastry-nya pas. Kafe jadi makin hidup!”'
          : grade === 'C'
            ? '“Lumayan oke buat jam ramai sore ini. Tinggal jaga timer oven biar nggak sempat overcook saat bon dobel masuk ya.”'
            : '“Wah, sore ini agak keteteran ya? Beberapa bon lewat sama ada yang gosong. Tarik napas dulu, besok kita atur ritme oven & mesin kopinya bareng lagi.”';

    return {
      accuracy,
      score: rawScore,
      grade,
      payMultiplier,
      tegarHappy,
      tegarQuote,
      estimatedTotal: Math.round((job.pay * payMultiplier) / 1000) * 1000 + tipEarned,
    };
  }, [servedCount, perfectCount, failedCount, burntCount, foodieCount, bestStreak, tipEarned, job.pay, isHeadChef]);

  const handleFinishClaim = () => {
    soundFX.fanfare();
    const perf: MiniGamePerformance = {
      grade: summaryStats.grade,
      scoreLabel: `Kafe Kopi Senja: ${servedCount} bon (${summaryStats.accuracy}% akurasi${
        foodieCount > 0 ? `, ${foodieCount} Foto Foodie` : ''
      }) · Tip +${formatRupiah(tipEarned)}`,
      customBonusPay: tipEarned,
      customMoodBonus: summaryStats.grade === 'A' ? 6 : summaryStats.grade === 'B' ? 3 : 0,
      bonusAffinities: Object.keys(bonusAffinities).length > 0 ? bonusAffinities : undefined,
    };
    onFinish(perf);
  };

  /* ========================= SUMMARY SCREEN ========================= */
  if (phase === 'summary') {
    const tegarImg = summaryStats.tegarHappy
      ? '/assets/characters/portraits/tegar_happy.png'
      : '/assets/characters/portraits/tegar_tired.png';
    return (
      <div className="p-4 space-y-3.5 text-[#3B2316] bg-[#FBF4E7]">
        <div className="flex items-center justify-between border-b border-[#4A2E1B]/12 pb-2.5">
          <div>
            <p className="text-[10.5px] font-bold text-[#9A4E1C]">
              Rekap Shift · Kafe Kopi Senja (Golden Hour)
            </p>
            <h3 className="font-display font-bold text-base text-[#3B2316]">
              {isHeadChef ? 'Head Chef A La Carte' : 'Pastry & Line Cook'}
            </h3>
          </div>
          <span
            className={`w-10 h-10 rounded-xl font-display font-extrabold text-lg flex items-center justify-center border-2 ${
              summaryStats.grade === 'A'
                ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                : summaryStats.grade === 'B'
                  ? 'bg-[#DCFCE7] border-[#16A34A] text-[#166534]'
                  : summaryStats.grade === 'C'
                    ? 'bg-[#E0F2FE] border-[#0284C7] text-[#075985]'
                    : 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
            }`}
          >
            {summaryStats.grade}
          </span>
        </div>

        {/* Bang Tegar commentary */}
        <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#FFFDF8] border border-[#6D4832]/20">
          <img
            src={tegarImg}
            alt="Bang Tegar"
            className="w-16 h-16 rounded-xl object-cover object-top border-2 border-[#5D3D2A] bg-[#F3E4CC] shrink-0"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-extrabold text-[#5D3D2A]">Bang Tegar · Pemilik Kafe</p>
            <p className="text-[11.5px] leading-relaxed text-[#4A2E1B]">{summaryStats.tegarQuote}</p>
          </div>
        </div>

        {/* Performance metrics */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#F4E7D1] border border-[#6D4832]/15">
            <p className="text-[10px] font-bold text-[#7A543E]">Bon Selesai</p>
            <p className="font-display font-extrabold text-base tabular-nums text-[#3B2316]">
              {servedCount}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F4E7D1] border border-[#6D4832]/15">
            <p className="text-[10px] font-bold text-[#7A543E]">Akurasi</p>
            <p className="font-display font-extrabold text-base tabular-nums text-[#2F6842]">
              {summaryStats.accuracy}%
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F4E7D1] border border-[#6D4832]/15">
            <p className="text-[10px] font-bold text-[#7A543E]">Combo Max</p>
            <p className="font-display font-extrabold text-base tabular-nums text-[#B45309]">
              x{bestStreak}
            </p>
          </div>
        </div>

        {/* Payout breakdown */}
        <div className="p-3 rounded-xl bg-[#FFFDF8] border border-[#6D4832]/18 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#6D4832]">
              Gaji Dasar ({isHeadChef ? 'Head Chef' : 'Line Cook'})
            </span>
            <span className="font-bold tabular-nums">{formatRupiah(job.pay)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#6D4832]">
              Tip Pelanggan {foodieCount > 0 ? `(termasuk ${foodieCount} Foto Foodie 2x)` : ''}
            </span>
            <span className="font-bold text-[#2F6842] tabular-nums">
              +{formatRupiah(tipEarned)}
            </span>
          </div>
          {Object.keys(bonusAffinities).length > 0 && (
            <div className="flex items-center justify-between text-[11px] text-[#9A4E1C] font-semibold">
              <span>Bonus Afinitas Tamu Foodie</span>
              <span>
                {Object.entries(bonusAffinities)
                  .map(([id, val]) => `${id === 'jessyln' ? 'Jesslyn' : id === 'lia' ? 'Lia' : 'Dinda'} +${val}`)
                  .join(' · ')}
              </span>
            </div>
          )}
          {(state.affinity?.tegar || 0) >= 70 && isHeadChef && (
            <div className="flex items-center justify-between text-[11px] text-[#2F6842] font-semibold">
              <span>Perk Akrab Bang Tegar</span>
              <span>+15% Bonus Tip Aktif</span>
            </div>
          )}
          {burntCount > 0 && (
            <div className="flex items-center justify-between text-[11px] text-[#B91C1C]">
              <span>Makanan Gosong</span>
              <span className="font-bold tabular-nums">{burntCount}x</span>
            </div>
          )}
          <div className="pt-1.5 border-t border-[#6D4832]/15 flex items-center justify-between text-sm font-extrabold text-[#2F6842]">
            <span>Estimasi Pendapatan</span>
            <span className="tabular-nums">{formatRupiah(summaryStats.estimatedTotal)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFinishClaim}
          className="w-full py-3 rounded-xl bg-[#4E7A5B] hover:bg-[#3F654B] active:scale-[0.98] text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 shadow-md transition-transform cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Selesai Shift &amp; Ambil Gaji</span>
        </button>
      </div>
    );
  }

  /* ========================= ACTIVE PLAY VIEW ========================= */
  const ovenDropHighlight = drag ? canDropOn(drag.payload, 'oven') : false;
  const espressoDropHighlight = drag ? canDropOn(drag.payload, 'espresso') : false;
  const plateDropHighlight = drag ? canDropOn(drag.payload, 'tray_plate') : false;
  const cupDropHighlight = drag ? canDropOn(drag.payload, 'tray_cup') : false;
  const passDropHighlight = drag ? canDropOn(drag.payload, 'pass') : false;
  const trashDropHighlight = drag ? canDropOn(drag.payload, 'trash') : false;

  return (
    <div
      className="relative flex flex-col select-none touch-none bg-[#FBF4E7] text-[#3B2316] overflow-hidden"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Foodie Camera Flash Overlay */}
      {cameraFlash && (
        <div className="pointer-events-none absolute inset-0 z-50 bg-white/85 flex items-center justify-center transition-opacity duration-300">
          <div className="px-4 py-2 rounded-2xl bg-[#3B2316]/90 text-[#FEF3C7] font-display font-bold text-sm flex items-center gap-2 shadow-xl">
            <Camera className="w-5 h-5 text-[#FBBF24]" />
            <span>CEKREK! Tip Foodie 2x!</span>
          </div>
        </div>
      )}

      {/* Top Golden Hour Header */}
      <div className="px-3 py-2 bg-gradient-to-r from-[#3B2316] via-[#593420] to-[#7A4322] text-[#FFF8EC] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <ChefHat className="w-4 h-4 text-[#FBBF24] shrink-0" />
            <h3 className="font-display font-bold text-xs sm:text-sm truncate">
              Dapur &amp; Kopi Senja
            </h3>
          </div>
          <p className="text-[10px] text-[#F5D7B0] tabular-nums">
            Bon {servedCount} · Tip +{formatRupiah(tipEarned)}
            {streak >= 2 ? ` · Combo x${streak}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`px-2 py-1 rounded-lg font-mono font-extrabold text-xs tabular-nums flex items-center gap-1 ${
              timeLeft <= 10
                ? 'bg-[#DC2626] text-white animate-pulse'
                : 'bg-black/30 text-[#FEF3C7]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{Math.ceil(timeLeft)}d</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 rounded-full bg-black/25 hover:bg-black/40 flex items-center justify-center"
            aria-label="Batalkan shift"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Hanging Order Tickets Rail */}
      <div className="px-2.5 pt-2 pb-1.5 bg-[#EADAC3] border-b border-[#6D4832]/20">
        <div className="h-1.5 rounded-full bg-gradient-to-b from-[#9E7B56] to-[#6D4832] mb-1.5 shadow-inner" />
        <div className={`grid ${maxActiveTickets === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5`}>
          {tickets.map((ticket) => {
            const lowPatience = ticket.patience < 32;
            const medPatience = ticket.patience < 60 && !lowPatience;
            return (
              <div
                key={ticket.id}
                className={`relative rounded-b-xl rounded-t-sm px-2 py-1.5 border shadow-xs flex flex-col justify-between gap-1 ${
                  ticket.isFoodie
                    ? 'bg-[#FFFBEF] border-[#D97706]'
                    : 'bg-[#FFFDF8] border-[#6D4832]/25'
                }`}
              >
                {/* Brass clip */}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-5 h-2 rounded-t-sm bg-[#B45309] border border-[#6E340A]" />

                {/* Ticket header */}
                <div className="flex items-center justify-between gap-1 mt-0.5">
                  <div className="flex items-center gap-1 min-w-0">
                    {ticket.isFoodie && ticket.foodieNpcId && (
                      <img
                        src={`/assets/characters/portraits/${ticket.foodieNpcId}_happy.png`}
                        alt={ticket.label}
                        className="w-4 h-4 rounded-full object-cover object-top border border-[#D97706] shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    <span className="text-[10px] font-extrabold text-[#3B2316] truncate">
                      {ticket.label}
                    </span>
                  </div>
                  {ticket.isFoodie ? (
                    <span
                      className="text-[9px] font-extrabold text-[#B45309] flex items-center gap-0.5 shrink-0"
                      title="Tamu Foodie: Tip 2x jika akurat & tidak gosong"
                    >
                      <Camera className="w-3 h-3" />
                      2x
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold text-[#8A674C] tabular-nums shrink-0">
                      #{ticket.ticketNo}
                    </span>
                  )}
                </div>

                {/* Food requirement */}
                <div className="rounded-md bg-[#FAF2E4] px-1.5 py-1 space-y-0.5">
                  <div className="flex items-center gap-1">
                    <FoodMainSvg main={ticket.food.main} className="w-4 h-4 shrink-0" />
                    <span className="text-[9.5px] font-extrabold text-[#3B2316] truncate">
                      {getMainLabel(ticket.food.main)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {ticket.food.garnishes.map((g) => (
                      <span
                        key={g}
                        className="inline-flex items-center gap-0.5 text-[8.5px] font-bold text-[#6D4832]"
                      >
                        <GarnishSvg garnish={g} className="w-3 h-3 shrink-0" />
                        <span>{getGarnishDef(g).shortLabel}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Coffee requirement */}
                <div className="rounded-md bg-[#F3ECE4] px-1.5 py-1 space-y-0.5">
                  <div className="flex items-center gap-1">
                    <Coffee className="w-3 h-3 text-[#6E3B1E] shrink-0" />
                    <span className="text-[9px] font-extrabold text-[#3B2316] truncate">
                      {ticket.coffee.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {ticket.coffee.mixes.map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-0.5 text-[8.5px] font-bold text-[#5A4030]"
                      >
                        <CoffeeMixSvg mix={m} className="w-3 h-3 shrink-0" />
                        <span>{getMixDef(m).shortLabel}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Patience bar */}
                <div className="h-1.5 w-full rounded-full bg-[#E5D5BE] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      lowPatience
                        ? 'bg-[#DC2626]'
                        : medPatience
                          ? 'bg-[#E59B2C]'
                          : 'bg-[#4E7A5B]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, ticket.patience))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transient Feedback Line */}
      <div className="px-3 pt-1.5 min-h-[26px] flex items-center justify-center">
        {toast ? (
          <p
            className={`text-[10.5px] font-extrabold text-center truncate ${
              toast.tone === 'bad'
                ? 'text-[#B91C1C]'
                : toast.tone === 'warn'
                  ? 'text-[#B45309]'
                  : 'text-[#2F6842]'
            }`}
          >
            {toast.text}
          </p>
        ) : (
          <p className="text-[10px] font-semibold text-[#7A543E] text-center truncate">
            Drag bahan ke Oven &amp; gelas ke Mesin Kopi, rakit di Nampan, lalu drag ke Lonceng!
          </p>
        )}
      </div>

      {/* 2 STATIONS SIDE-BY-SIDE */}
      <div className="px-2.5 py-1.5 grid grid-cols-2 gap-2">
        {/* STATION KIRI: DAPUR MAKANAN */}
        <div className="rounded-2xl bg-[#F4E7D1] border border-[#6D4832]/20 p-2 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold text-[#5D3D2A] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#C95A2B]" />
              Dapur Makanan
            </span>
          </div>

          {/* Oven / Pan Drop Zone */}
          <div
            ref={setDropRef('oven')}
            onPointerDown={
              oven.main && oven.status !== 'empty'
                ? startDrag({
                    kind: 'oven_food',
                    main: oven.main,
                    status: oven.status,
                    label:
                      oven.status === 'burnt'
                        ? `${getMainLabel(oven.main)} Gosong`
                        : getMainLabel(oven.main),
                  })
                : undefined
            }
            className={`relative rounded-xl p-2 border-2 flex flex-col items-center justify-center min-h-[82px] transition-colors ${
              drag?.hoverZone === 'oven' && ovenDropHighlight
                ? 'bg-[#FEF3C7] border-[#D97706] ring-2 ring-[#F59E0B]/50'
                : ovenDropHighlight
                  ? 'bg-[#FFFBEF] border-dashed border-[#D97706]'
                  : oven.status === 'ready'
                    ? 'bg-[#E7F6EC] border-[#2E7D4A] cursor-grab active:cursor-grabbing'
                    : oven.status === 'overcook_warn'
                      ? 'bg-[#FFF1E0] border-[#EA580C] cursor-grab active:cursor-grabbing animate-pulse'
                      : oven.status === 'burnt'
                        ? 'bg-[#3A2E2B] border-[#991B1B] text-white cursor-grab active:cursor-grabbing'
                        : 'bg-[#FFFDF8] border-[#6D4832]/20'
            }`}
          >
            {oven.main ? (
              <>
                <FoodMainSvg
                  main={oven.main}
                  state={
                    oven.status === 'cooking'
                      ? 'raw'
                      : oven.status === 'burnt'
                        ? 'burnt'
                        : 'cooked'
                  }
                  className="w-10 h-10"
                />
                <span
                  className={`text-[9.5px] font-extrabold mt-0.5 ${
                    oven.status === 'burnt'
                      ? 'text-[#FCA5A5]'
                      : oven.status === 'ready'
                        ? 'text-[#166534]'
                        : oven.status === 'overcook_warn'
                          ? 'text-[#C2410C]'
                          : 'text-[#6D4832]'
                  }`}
                >
                  {oven.status === 'cooking'
                    ? 'Memanggang...'
                    : oven.status === 'ready'
                      ? 'MATANG! Drag → Nampan'
                      : oven.status === 'overcook_warn'
                        ? 'Angkat Cepat!'
                        : 'GOSONG! Drag → Sampah'}
                </span>
                {/* Golden zone heat gauge */}
                <div className="relative w-full h-2 mt-1 rounded-full bg-[#E5D5BE] overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 bg-[#86EFAC]/85"
                    style={{ left: '58%', width: '28%' }}
                  />
                  <div
                    className="absolute top-0 bottom-0 bg-[#FCA5A5]/80"
                    style={{ left: '86%', width: '14%' }}
                  />
                  <div
                    className={`relative h-full transition-all duration-100 ${
                      oven.status === 'burnt'
                        ? 'bg-[#7F1D1D]'
                        : oven.status === 'ready'
                          ? 'bg-[#15803D]'
                          : oven.status === 'overcook_warn'
                            ? 'bg-[#EA580C]'
                            : 'bg-[#D97706]'
                    }`}
                    style={{ width: `${oven.progress}%` }}
                  />
                </div>
              </>
            ) : (
              <div className="text-center space-y-0.5">
                <UtensilsCrossed className="w-5 h-5 mx-auto text-[#9A7456]" />
                <p className="text-[10px] font-bold text-[#7A543E]">Oven / Pan</p>
                <p className="text-[9px] text-[#9A7456]">Drop bahan mentah</p>
              </div>
            )}
          </div>

          {/* Bahan Utama (2x2 draggable) */}
          <div className="space-y-1">
            <p className="text-[9.5px] font-bold text-[#7A543E]">Bahan Utama (Drag)</p>
            <div className="grid grid-cols-2 gap-1">
              {FOOD_MAINS.map((m) => (
                <div
                  key={m.id}
                  onPointerDown={startDrag({ kind: 'raw_food', main: m.id, label: m.shortLabel })}
                  className="min-h-[40px] px-1.5 py-1 rounded-lg bg-[#FFFDF8] hover:bg-[#FFF6E5] border border-[#6D4832]/20 flex items-center gap-1 cursor-grab active:cursor-grabbing shadow-2xs"
                >
                  <FoodMainSvg main={m.id} state="raw" className="w-6 h-6 shrink-0" />
                  <span className="text-[9.5px] font-extrabold text-[#3B2316] truncate">
                    {m.shortLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Saus & Garnish (2x2 draggable) */}
          <div className="space-y-1">
            <p className="text-[9.5px] font-bold text-[#7A543E]">Saus / Garnish → Piring</p>
            <div className="grid grid-cols-2 gap-1">
              {GARNISHES.map((g) => (
                <div
                  key={g.id}
                  onPointerDown={startDrag({
                    kind: 'garnish',
                    garnish: g.id,
                    label: g.shortLabel,
                  })}
                  className="min-h-[38px] px-1.5 py-1 rounded-lg bg-[#FFFDF8] hover:bg-[#FFF6E5] border border-[#6D4832]/20 flex items-center gap-1 cursor-grab active:cursor-grabbing shadow-2xs"
                >
                  <GarnishSvg garnish={g.id} className="w-5 h-5 shrink-0" />
                  <span className="text-[9px] font-extrabold text-[#3B2316] truncate">
                    {g.shortLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* STATION KANAN: MESIN KOPI */}
        <div className="rounded-2xl bg-[#EFE5D8] border border-[#6D4832]/20 p-2 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold text-[#5D3D2A] flex items-center gap-1">
              <Coffee className="w-3.5 h-3.5 text-[#6E3B1E]" />
              Mesin Kopi
            </span>
          </div>

          {/* Espresso Machine Drop Zone */}
          <div
            ref={setDropRef('espresso')}
            onPointerDown={
              espresso.status === 'ready'
                ? startDrag({
                    kind: 'espresso_cup',
                    mixes: espresso.mixes,
                    label:
                      espresso.mixes.length > 0
                        ? `Kopi (${espresso.mixes.map((m) => getMixDef(m).shortLabel).join('+')})`
                        : 'Espresso',
                  })
                : undefined
            }
            className={`relative rounded-xl p-2 border-2 flex flex-col items-center justify-center min-h-[82px] transition-colors ${
              drag?.hoverZone === 'espresso' && espressoDropHighlight
                ? 'bg-[#FEF3C7] border-[#D97706] ring-2 ring-[#F59E0B]/50'
                : espressoDropHighlight
                  ? 'bg-[#FFFBEF] border-dashed border-[#D97706]'
                  : espresso.status === 'ready'
                    ? 'bg-[#E7F6EC] border-[#2E7D4A] cursor-grab active:cursor-grabbing'
                    : 'bg-[#FFFDF8] border-[#6D4832]/20'
            }`}
          >
            {espresso.status === 'empty' ? (
              <div className="flex flex-col items-center">
                <EspressoMachineSvg brewing={false} ready={false} />
                <span className="text-[9px] font-bold text-[#7A543E]">Drop Gelas Kosong</span>
              </div>
            ) : espresso.status === 'brewing' ? (
              <div className="w-full flex flex-col items-center gap-1">
                <EspressoMachineSvg brewing={true} ready={false} />
                <span className="text-[9.5px] font-extrabold text-[#9A4E1C]">Menyeduh...</span>
                <div className="w-full h-1.5 rounded-full bg-[#E5D5BE] overflow-hidden">
                  <div
                    className="h-full bg-[#9A4E1C] transition-all duration-100"
                    style={{ width: `${espresso.progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <CoffeeCupSvg hasEspresso={true} mixes={espresso.mixes} className="w-11 h-11" />
                <span className="text-[9.5px] font-extrabold text-[#166534]">
                  Siap! Drag → Nampan
                </span>
                {espresso.mixes.length > 0 && (
                  <span className="text-[8.5px] font-bold text-[#6D4832] truncate max-w-full">
                    +{espresso.mixes.map((m) => getMixDef(m).shortLabel).join(', ')}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Gelas Kosong Source */}
          <div className="space-y-1">
            <p className="text-[9.5px] font-bold text-[#7A543E]">Gelas (Drag → Mesin)</p>
            <div
              onPointerDown={startDrag({ kind: 'empty_cup', label: 'Gelas Kosong' })}
              className="min-h-[40px] px-2 py-1 rounded-lg bg-[#FFFDF8] hover:bg-[#FFF6E5] border border-[#6D4832]/20 flex items-center justify-center gap-1.5 cursor-grab active:cursor-grabbing shadow-2xs"
            >
              <CoffeeCupSvg hasEspresso={false} mixes={[]} className="w-6 h-6 shrink-0" />
              <span className="text-[10px] font-extrabold text-[#3B2316]">Gelas Kosong</span>
            </div>
          </div>

          {/* Campuran Kopi (2x2 draggable) */}
          <div className="space-y-1">
            <p className="text-[9.5px] font-bold text-[#7A543E]">Campuran → Gelas</p>
            <div className="grid grid-cols-2 gap-1">
              {COFFEE_MIXES.map((m) => (
                <div
                  key={m.id}
                  onPointerDown={startDrag({
                    kind: 'coffee_mix',
                    mix: m.id,
                    label: m.shortLabel,
                  })}
                  className="min-h-[38px] px-1.5 py-1 rounded-lg bg-[#FFFDF8] hover:bg-[#FFF6E5] border border-[#6D4832]/20 flex items-center gap-1 cursor-grab active:cursor-grabbing shadow-2xs"
                >
                  <CoffeeMixSvg mix={m.id} className="w-5 h-5 shrink-0" />
                  <span className="text-[9px] font-extrabold text-[#3B2316] truncate">
                    {m.shortLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR: NAMPAN SAJI + MEJA PASS (LONCENG) + TEMPAT SAMPAH */}
      <div className="px-2.5 pb-2.5 pt-1 grid grid-cols-[1fr_92px_58px] gap-1.5 items-stretch">
        {/* Nampan Saji (Holds Plate + Cup; draggable as whole tray to Meja Pass) */}
        <div
          ref={setDropRef('tray')}
          onPointerDown={
            trayPlate || trayCup
              ? startDrag({ kind: 'tray_all', label: 'Nampan Pesanan' })
              : undefined
          }
          className={`rounded-2xl p-2 border-2 flex flex-col justify-between transition-colors ${
            trayMatchesAnyTicket
              ? 'bg-[#E7F6EC] border-[#2E7D4A] ring-2 ring-[#4ADE80]/45 cursor-grab active:cursor-grabbing'
              : trayPlate || trayCup
                ? 'bg-[#E9D5B9] border-[#8C5B32] cursor-grab active:cursor-grabbing'
                : 'bg-[#EDE0CC] border-[#6D4832]/25'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[9.5px] font-extrabold text-[#4A2E1B] truncate">
              {trayMatchesAnyTicket
                ? '✨ Cocok Bon! Drag → Lonceng'
                : 'Nampan Saji (Drag → Lonceng)'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 flex-1">
            {/* Plate Slot on Tray */}
            <div
              ref={setDropRef('tray_plate')}
              onPointerDown={
                trayPlate
                  ? (e) => {
                      // If both plate and cup exist, dragging starts whole tray to Pass;
                      // if only plate exists (e.g. wanting to trash or serve), allow tray_all OR trash
                      if (trayCup) {
                        startDrag({ kind: 'tray_all', label: 'Nampan Pesanan' })(e);
                      } else {
                        startDrag({
                          kind: 'tray_plate',
                          plate: trayPlate,
                          label: `Piring ${getMainLabel(trayPlate.main)}`,
                        })(e);
                      }
                    }
                  : undefined
              }
              className={`rounded-xl px-1 py-1 border flex flex-col items-center justify-center min-h-[58px] transition-colors ${
                drag?.hoverZone === 'tray_plate' && plateDropHighlight
                  ? 'bg-[#FEF3C7] border-[#D97706] ring-2 ring-[#F59E0B]/50'
                  : plateDropHighlight
                    ? 'bg-[#FFFBEF] border-dashed border-[#D97706]'
                    : 'bg-[#FFFDF8]/85 border-[#6D4832]/20'
              }`}
            >
              {trayPlate ? (
                <>
                  <PlatedDishSvg plate={trayPlate} className="w-11 h-11" />
                  <span className="text-[8.5px] font-bold text-[#4A2E1B] truncate max-w-full">
                    {trayPlate.garnishes.length > 0
                      ? trayPlate.garnishes.map((g) => getGarnishDef(g).shortLabel).join('+')
                      : getMainLabel(trayPlate.main)}
                  </span>
                </>
              ) : (
                <span className="text-[9px] font-bold text-[#9A7456] text-center leading-tight">
                  Piring
                  <br />
                  Makanan
                </span>
              )}
            </div>

            {/* Cup Slot on Tray */}
            <div
              ref={setDropRef('tray_cup')}
              onPointerDown={
                trayCup
                  ? (e) => {
                      if (trayPlate) {
                        startDrag({ kind: 'tray_all', label: 'Nampan Pesanan' })(e);
                      } else {
                        startDrag({
                          kind: 'tray_cup',
                          cup: trayCup,
                          label: 'Gelas Kopi',
                        })(e);
                      }
                    }
                  : undefined
              }
              className={`rounded-xl px-1 py-1 border flex flex-col items-center justify-center min-h-[58px] transition-colors ${
                drag?.hoverZone === 'tray_cup' && cupDropHighlight
                  ? 'bg-[#FEF3C7] border-[#D97706] ring-2 ring-[#F59E0B]/50'
                  : cupDropHighlight
                    ? 'bg-[#FFFBEF] border-dashed border-[#D97706]'
                    : 'bg-[#FFFDF8]/85 border-[#6D4832]/20'
              }`}
            >
              {trayCup ? (
                <>
                  <CoffeeCupSvg hasEspresso={true} mixes={trayCup.mixes} className="w-10 h-10" />
                  <span className="text-[8.5px] font-bold text-[#4A2E1B] truncate max-w-full">
                    {trayCup.mixes.length > 0
                      ? trayCup.mixes.map((m) => getMixDef(m).shortLabel).join('+')
                      : 'Espresso'}
                  </span>
                </>
              ) : (
                <span className="text-[9px] font-bold text-[#9A7456] text-center leading-tight">
                  Gelas
                  <br />
                  Kopi
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Meja Pass / Lonceng Dapur Drop Zone */}
        <div
          ref={setDropRef('pass')}
          className={`rounded-2xl p-1.5 border-2 flex flex-col items-center justify-center text-center transition-colors ${
            drag?.hoverZone === 'pass' && passDropHighlight
              ? 'bg-[#DCFCE7] border-[#16A34A] ring-2 ring-[#22C55E]/50 scale-[1.02]'
              : passDropHighlight || trayMatchesAnyTicket
                ? 'bg-[#FEF9C3] border-dashed border-[#CA8A04]'
                : 'bg-[#F5E6CE] border-[#8C5B32]/40'
          }`}
        >
          <ServiceBellSvg ringing={bellRinging} className="w-9 h-9" />
          <span className="text-[9.5px] font-extrabold text-[#4A2E1B] leading-tight mt-0.5 flex items-center gap-0.5">
            <Bell className="w-2.5 h-2.5 text-[#B45309]" />
            Meja Pass
          </span>
          <span className="text-[8px] font-semibold text-[#7A543E]">Drop Nampan</span>
        </div>

        {/* Tempat Sampah Drop Zone */}
        <div
          ref={setDropRef('trash')}
          className={`rounded-2xl p-1.5 border-2 flex flex-col items-center justify-center text-center transition-colors ${
            drag?.hoverZone === 'trash' && trashDropHighlight
              ? 'bg-[#FEE2E2] border-[#DC2626] ring-2 ring-[#EF4444]/50 scale-[1.03]'
              : trashDropHighlight
                ? 'bg-[#FFF1F2] border-dashed border-[#DC2626]'
                : 'bg-[#EFE6DB] border-[#6D4832]/25'
          }`}
        >
          <Trash2
            className={`w-6 h-6 ${
              trashDropHighlight ? 'text-[#DC2626]' : 'text-[#7A543E]'
            }`}
          />
          <span className="text-[8.5px] font-extrabold text-[#6D4832] mt-1">Sampah</span>
        </div>
      </div>

      {/* Floating Ghost Item Following Finger / Mouse */}
      {drag && (
        <div
          className="pointer-events-none fixed z-[90] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          style={{ left: drag.x, top: drag.y }}
        >
          <div className="px-2.5 py-1.5 rounded-2xl bg-[#FFFDF8]/95 border-2 border-[#C96B36] shadow-xl flex items-center gap-1.5 scale-105">
            {drag.payload.kind === 'raw_food' && (
              <FoodMainSvg main={drag.payload.main} state="raw" className="w-7 h-7" />
            )}
            {drag.payload.kind === 'oven_food' && (
              <FoodMainSvg
                main={drag.payload.main}
                state={
                  drag.payload.status === 'burnt'
                    ? 'burnt'
                    : drag.payload.status === 'cooking'
                      ? 'raw'
                      : 'cooked'
                }
                className="w-7 h-7"
              />
            )}
            {drag.payload.kind === 'garnish' && (
              <GarnishSvg garnish={drag.payload.garnish} className="w-6 h-6" />
            )}
            {drag.payload.kind === 'empty_cup' && (
              <CoffeeCupSvg hasEspresso={false} mixes={[]} className="w-7 h-7" />
            )}
            {drag.payload.kind === 'espresso_cup' && (
              <CoffeeCupSvg hasEspresso={true} mixes={drag.payload.mixes} className="w-7 h-7" />
            )}
            {drag.payload.kind === 'coffee_mix' && (
              <CoffeeMixSvg mix={drag.payload.mix} className="w-6 h-6" />
            )}
            {drag.payload.kind === 'tray_plate' && (
              <PlatedDishSvg plate={drag.payload.plate} className="w-8 h-8" />
            )}
            {drag.payload.kind === 'tray_cup' && (
              <CoffeeCupSvg hasEspresso={true} mixes={drag.payload.cup.mixes} className="w-7 h-7" />
            )}
            {drag.payload.kind === 'tray_all' && (
              <div className="flex items-center gap-1">
                {trayPlate && <PlatedDishSvg plate={trayPlate} className="w-8 h-8" />}
                {trayCup && <CoffeeCupSvg hasEspresso={true} mixes={trayCup.mixes} className="w-7 h-7" />}
                {!trayPlate && !trayCup && <Sparkles className="w-5 h-5 text-[#C96B36]" />}
              </div>
            )}
            <span className="text-[11px] font-extrabold text-[#3B2316] whitespace-nowrap">
              {drag.payload.label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
