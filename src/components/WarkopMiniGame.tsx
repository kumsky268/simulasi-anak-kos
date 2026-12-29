import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Coffee,
  FastForward,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import { STAT_BALANCE, type MiniGamePerformance } from '../game/state/GameStore';
import type { JobConfig } from '../game/types';

export type WarkopIngredientId =
  | 'Rebus Mi'
  | 'Masak Telur'
  | 'Kopi Hitam'
  | 'Cabai & Sawi'
  | 'Es Teh Manis'
  | 'Gorengan';

interface WarkopIngredientMeta {
  id: WarkopIngredientId;
  label: string;
  image: string;
  isHot: boolean;
}

const WARKOP_INGREDIENTS: WarkopIngredientMeta[] = [
  {
    id: 'Rebus Mi',
    label: 'Rebus Mi',
    image: '/assets/mini-game/warkop/rebus_mi.png',
    isHot: true,
  },
  {
    id: 'Masak Telur',
    label: 'Masak Telur',
    image: '/assets/mini-game/warkop/masak_telur.png',
    isHot: true,
  },
  {
    id: 'Kopi Hitam',
    label: 'Kopi Hitam',
    image: '/assets/mini-game/warkop/kopi_hitam.png',
    isHot: true,
  },
  {
    id: 'Cabai & Sawi',
    label: 'Cabai & Sawi',
    image: '/assets/mini-game/warkop/cabai_sawi.png',
    isHot: true,
  },
  {
    id: 'Es Teh Manis',
    label: 'Es Teh Manis',
    image: '/assets/mini-game/warkop/es_teh_manis.png',
    isHot: false,
  },
  {
    id: 'Gorengan',
    label: 'Gorengan',
    image: '/assets/mini-game/warkop/gorengan.png',
    isHot: true,
  },
];

const INGREDIENT_MAP: Record<WarkopIngredientId, WarkopIngredientMeta> = WARKOP_INGREDIENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<WarkopIngredientId, WarkopIngredientMeta>
);

type WarkopPatronType = 'ojol' | 'anak_kos' | 'pekerja_malam';
type PatronMood = 'waiting' | 'happy' | 'confused';

interface WarkopOrder {
  name: string;
  customerLabel: string;
  archetype: WarkopPatronType;
  steps: [WarkopIngredientId, WarkopIngredientId, WarkopIngredientId];
}

const WARKOP_RECIPES: WarkopOrder[] = [
  {
    name: 'Indomie Rebus + Telur + Kopi Hitam',
    customerLabel: 'Pengemudi Ojol',
    archetype: 'ojol',
    steps: ['Rebus Mi', 'Masak Telur', 'Kopi Hitam'],
  },
  {
    name: 'Mi Dokdok Pedas + Es Teh Manis',
    customerLabel: 'Anak Kos',
    archetype: 'anak_kos',
    steps: ['Rebus Mi', 'Cabai & Sawi', 'Es Teh Manis'],
  },
  {
    name: 'Paket Begadang Kopi + Gorengan',
    customerLabel: 'Pekerja Malam',
    archetype: 'pekerja_malam',
    steps: ['Kopi Hitam', 'Gorengan', 'Masak Telur'],
  },
  {
    name: 'Indomie Telur + Cabai Sawi',
    customerLabel: 'Anak Kos',
    archetype: 'anak_kos',
    steps: ['Rebus Mi', 'Masak Telur', 'Cabai & Sawi'],
  },
  {
    name: 'Nongkrong Santai Es Teh + Gorengan',
    customerLabel: 'Pengemudi Ojol',
    archetype: 'ojol',
    steps: ['Es Teh Manis', 'Gorengan', 'Kopi Hitam'],
  },
  {
    name: 'Mi Hangat + Gorengan + Kopi',
    customerLabel: 'Pekerja Malam',
    archetype: 'pekerja_malam',
    steps: ['Rebus Mi', 'Gorengan', 'Kopi Hitam'],
  },
  {
    name: 'Telur Pedas + Es Teh Manis',
    customerLabel: 'Anak Kos',
    archetype: 'anak_kos',
    steps: ['Masak Telur', 'Cabai & Sawi', 'Es Teh Manis'],
  },
  {
    name: 'Gorengan Pedas + Kopi Hitam',
    customerLabel: 'Pengemudi Ojol',
    archetype: 'ojol',
    steps: ['Gorengan', 'Cabai & Sawi', 'Kopi Hitam'],
  },
  {
    name: 'Mi Spesial + Telur + Es Teh',
    customerLabel: 'Anak Kos',
    archetype: 'anak_kos',
    steps: ['Rebus Mi', 'Masak Telur', 'Es Teh Manis'],
  },
  {
    name: 'Paket Lembur Kopi + Telur + Gorengan',
    customerLabel: 'Pekerja Malam',
    archetype: 'pekerja_malam',
    steps: ['Kopi Hitam', 'Masak Telur', 'Gorengan'],
  },
];

function pickNextWarkopOrder(prevName?: string): WarkopOrder {
  const pool = prevName
    ? WARKOP_RECIPES.filter((r) => r.name !== prevName)
    : WARKOP_RECIPES;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Shuffles the 6 tray tiles and guarantees positions actually shift
 * so the player must scan icons rather than memorize fixed slots.
 */
function shuffleTrayItems(current: WarkopIngredientMeta[]): WarkopIngredientMeta[] {
  const copy = [...current];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Guarantee at least half the tiles moved position
  const sameCount = copy.filter((item, idx) => item.id === current[idx]?.id).length;
  if (sameCount > 2) {
    // Rotate clockwise by 2 positions for a crisp scrambled shift
    return [...copy.slice(2), ...copy.slice(0, 2)];
  }
  return copy;
}

interface WarkopShiftEvaluation {
  rank: 'S' | 'A' | 'B' | 'C';
  storeGrade: 'A' | 'B' | 'C';
  title: string;
  basePay: number;
  tipPerOrder: number;
  bonusPay: number;
  totalPay: number;
  moodBonus: number;
}

function evaluateWarkopShift(served: number, baseJobPay: number): WarkopShiftEvaluation {
  if (served === 0) {
    const reducedPay = Math.round((baseJobPay * 0.5) / 1000) * 1000;
    return {
      rank: 'C',
      storeGrade: 'C',
      title: 'Warkop Sepi',
      basePay: reducedPay,
      tipPerOrder: 0,
      bonusPay: 0,
      totalPay: reducedPay,
      moodBonus: 0,
    };
  }
  if (served <= 2) {
    const tipPerOrder = 5000;
    const bonusPay = served * tipPerOrder;
    return {
      rank: 'C',
      storeGrade: 'C',
      title: 'Penjaga Baru',
      basePay: baseJobPay,
      tipPerOrder,
      bonusPay,
      totalPay: baseJobPay + bonusPay,
      moodBonus: 2,
    };
  }
  if (served <= 5) {
    const tipPerOrder = 7000;
    const bonusPay = served * tipPerOrder;
    return {
      rank: 'B',
      storeGrade: 'B',
      title: 'Cekatan Malam',
      basePay: baseJobPay,
      tipPerOrder,
      bonusPay,
      totalPay: baseJobPay + bonusPay,
      moodBonus: 5,
    };
  }
  if (served <= 8) {
    const tipPerOrder = 9000;
    const bonusPay = served * tipPerOrder;
    return {
      rank: 'A',
      storeGrade: 'A',
      title: 'Jagoan Warkop!',
      basePay: baseJobPay,
      tipPerOrder,
      bonusPay,
      totalPay: baseJobPay + bonusPay,
      moodBonus: 9,
    };
  }
  const tipPerOrder = 11000;
  const bonusPay = Math.min(130000, served * tipPerOrder);
  return {
    rank: 'S',
    storeGrade: 'A',
    title: 'Legenda Warkop!',
    basePay: baseJobPay,
    tipPerOrder,
    bonusPay,
    totalPay: baseJobPay + bonusPay,
    moodBonus: 12,
  };
}

function formatRp(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

/**
 * Cozy hand-drawn chibi Warkop patron avatar:
 * - Pengemudi Ojol (iconic green jacket & collar stripe)
 * - Anak Kos (warm casual hoodie / t-shirt)
 * - Pekerja Malam (navy dark jacket + cozy tired-friendly glasses)
 */
function WarkopPatronAvatar({
  archetype,
  mood,
}: {
  archetype: WarkopPatronType;
  mood: PatronMood;
}) {
  const style =
    archetype === 'ojol'
      ? {
          hair: '#241B17',
          shirt: '#2E8B57',
          accent: '#1E2A24',
          collar: '#E8F5EC',
          skin: '#D99E73',
          hasCap: true,
          glasses: false,
        }
      : archetype === 'pekerja_malam'
        ? {
            hair: '#2B2320',
            shirt: '#3C4F65',
            accent: '#283647',
            collar: '#E8EEF5',
            skin: '#E4B58F',
            hasCap: false,
            glasses: true,
          }
        : {
            hair: '#3A271D',
            shirt: '#C96B36',
            accent: '#A14E22',
            collar: '#FFF4E2',
            skin: '#E8B992',
            hasCap: false,
            glasses: false,
          };

  return (
    <div
      className={`relative w-[82px] h-[92px] shrink-0 select-none transition-transform duration-300 ${
        mood === 'happy'
          ? 'animate-barista-hop'
          : mood === 'confused'
            ? 'animate-barista-shake'
            : ''
      }`}
    >
      <svg viewBox="0 0 110 120" className="w-full h-full drop-shadow-sm overflow-visible">
        {/* Shoulders / Jacket */}
        <path
          d="M20 118 C20 94, 34 85, 55 85 C76 85, 90 94, 90 118 Z"
          fill={style.shirt}
          stroke="#4A2E1B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Ojol jacket shoulder stripes */}
        {archetype === 'ojol' && (
          <>
            <path d="M25 102 L38 90" stroke="#1E2A24" strokeWidth="5" strokeLinecap="round" />
            <path d="M85 102 L72 90" stroke="#1E2A24" strokeWidth="5" strokeLinecap="round" />
            <line x1="55" y1="92" x2="55" y2="117" stroke="#1E2A24" strokeWidth="2.4" />
          </>
        )}
        {/* Collar / inner shirt */}
        <path
          d="M44 85 L55 98 L66 85 Z"
          fill={style.collar}
          stroke="#4A2E1B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Pekerja Malam lanyard */}
        {archetype === 'pekerja_malam' && (
          <path
            d="M46 88 L55 108 L64 88"
            fill="none"
            stroke="#F5A623"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* Neck */}
        <rect
          x="48"
          y="77"
          width="14"
          height="11"
          rx="5"
          fill={style.skin}
          stroke="#4A2E1B"
          strokeWidth="2.6"
        />

        {/* Ears */}
        <circle cx="24" cy="56" r="6.5" fill={style.skin} stroke="#4A2E1B" strokeWidth="2.6" />
        <circle cx="86" cy="56" r="6.5" fill={style.skin} stroke="#4A2E1B" strokeWidth="2.6" />

        {/* Chibi Head */}
        <ellipse
          cx="55"
          cy="52"
          rx="31"
          ry="29"
          fill={style.skin}
          stroke="#4A2E1B"
          strokeWidth="3"
        />

        {/* Hair */}
        <path
          d="M23 50 C22 27, 36 16, 55 16 C74 16, 88 27, 87 50 C81 40, 74 35, 67 37 C62 31, 54 32, 48 37 C43 32, 34 35, 29 42 C26 45, 24 48, 23 50 Z"
          fill={style.hair}
          stroke="#4A2E1B"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Ojol Cap / Helmet visor */}
        {style.hasCap && (
          <g>
            <path
              d="M22 38 C24 17, 39 10, 55 10 C71 10, 86 17, 88 38 Z"
              fill="#2E8B57"
              stroke="#4A2E1B"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M19 38 Q55 31 91 38 Q55 42 19 38 Z"
              fill="#1F663E"
              stroke="#4A2E1B"
              strokeWidth="2.4"
            />
            <circle cx="55" cy="24" r="5" fill="#F5A623" stroke="#4A2E1B" strokeWidth="1.6" />
          </g>
        )}

        {/* Rosy cheeks */}
        <ellipse
          cx="35"
          cy="61"
          rx="5.5"
          ry="3.2"
          fill={mood === 'happy' ? '#F28478' : '#E89584'}
          opacity={mood === 'happy' ? 0.75 : 0.4}
        />
        <ellipse
          cx="75"
          cy="61"
          rx="5.5"
          ry="3.2"
          fill={mood === 'happy' ? '#F28478' : '#E89584'}
          opacity={mood === 'happy' ? 0.75 : 0.4}
        />

        {/* Facial Expression */}
        {mood === 'waiting' && (
          <>
            <circle cx="42" cy="54" r="4.1" fill="#3A2215" />
            <circle cx="43.4" cy="52.4" r="1.4" fill="#FFFFFF" />
            <circle cx="68" cy="54" r="4.1" fill="#3A2215" />
            <circle cx="69.4" cy="52.4" r="1.4" fill="#FFFFFF" />
            <path
              d="M49 65 Q55 70 61 65"
              fill="none"
              stroke="#4A2E1B"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </>
        )}

        {mood === 'happy' && (
          <>
            <path
              d="M37 54 Q42 48 47 54"
              fill="none"
              stroke="#3A2215"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M63 54 Q68 48 73 54"
              fill="none"
              stroke="#3A2215"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M46 63 Q55 73 64 63 Z"
              fill="#D9665B"
              stroke="#4A2E1B"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M12 25 L14.5 19 L17 25 L23 27.5 L17 30 L14.5 36 L12 30 L6 27.5 Z"
              fill="#F5A623"
              stroke="#4A2E1B"
              strokeWidth="1.2"
            />
            <path
              d="M92 17 L94 12 L96 17 L101 19 L96 21 L94 26 L92 21 L87 19 Z"
              fill="#FFD166"
              stroke="#4A2E1B"
              strokeWidth="1.2"
            />
          </>
        )}

        {mood === 'confused' && (
          <>
            <line x1="36" y1="45" x2="47" y2="48" stroke="#4A2E1B" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="74" y1="45" x2="63" y2="48" stroke="#4A2E1B" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="42" cy="55" r="3.6" fill="#3A2215" />
            <circle cx="68" cy="55" r="3.6" fill="#3A2215" />
            <path
              d="M47 67 Q51 64 55 67 Q59 70 63 67"
              fill="none"
              stroke="#4A2E1B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M84 35 C84 35, 89 41, 89 44 C89 47, 86.5 49, 84 49 C81.5 49, 79 47, 79 44 C79 41, 84 35, 84 35 Z"
              fill="#8FD3F4"
              stroke="#4A2E1B"
              strokeWidth="1.8"
            />
            <g transform="translate(8, 12)">
              <circle cx="11" cy="11" r="11" fill="#FFF7E8" stroke="#D95C4C" strokeWidth="2.2" />
              <text
                x="11"
                y="16"
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                fill="#D95C4C"
              >
                ?
              </text>
            </g>
          </>
        )}

        {/* Glasses for Pekerja Malam */}
        {style.glasses && (
          <g stroke="#4A2E1B" strokeWidth="2.2" fill="rgba(255,255,255,0.16)">
            <rect x="33.5" y="47.5" width="16.5" height="12.5" rx="4" />
            <rect x="60" y="47.5" width="16.5" height="12.5" rx="4" />
            <line x1="50" y1="53.5" x2="60" y2="53.5" />
          </g>
        )}
      </svg>
    </div>
  );
}

interface PlatedItem {
  uid: number;
  id: WarkopIngredientId;
}

/**
 * Interactive Warkop Wooden Serving Counter with mini gas stove (left)
 * and warm wooden serving board (center-right) where up to 3 chosen dishes pop in
 * with rising warm steam wisps and golden sparkles!
 */
function InteractiveWarkopCounter({
  items,
  matchedPrefixCount,
  shaking,
  sparkleKey,
  floatingTipText,
}: {
  items: PlatedItem[];
  matchedPrefixCount: number;
  shaking: boolean;
  sparkleKey: number;
  floatingTipText: string | null;
}) {
  const hasHotItem = items.some((it) => INGREDIENT_MAP[it.id].isHot);

  return (
    <div
      className={`sak-mg-counter-stage relative flex items-end justify-center gap-2.5 py-1.5 select-none ${
        shaking ? 'animate-barista-shake' : ''
      }`}
    >
      {/* Floating "+Rp Tip!" text on successful serve */}
      {floatingTipText && (
        <div
          key={`wtip_${sparkleKey}`}
          className="animate-barista-tip pointer-events-none absolute left-1/2 -top-2 z-30 whitespace-nowrap px-3 py-1 rounded-full bg-gradient-to-r from-[#F6A928] to-[#E67E22] text-white font-display font-bold text-xs shadow-lg border-2 border-[#FFF8EC]"
        >
          ★ {floatingTipText}
        </div>
      )}

      {/* Sparkle Burst Particles */}
      {sparkleKey > 0 && (
        <div key={`wsp_${sparkleKey}`} className="pointer-events-none absolute inset-0 z-20">
          {[
            { left: '22%', top: '8%', size: 15, delay: '0ms' },
            { left: '54%', top: '2%', size: 17, delay: '50ms' },
            { left: '78%', top: '14%', size: 14, delay: '90ms' },
            { left: '36%', top: '58%', size: 13, delay: '35ms' },
          ].map((s, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                animationDelay: s.delay,
              }}
              className="animate-barista-sparkle absolute"
            >
              <path
                d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"
                fill="#FFD166"
                stroke="#C96B36"
                strokeWidth="1.4"
              />
            </svg>
          ))}
        </div>
      )}

      {/* Mini Warkop Stove + Saucepan (Left Decor & Active Cooking Indicator) */}
      <div className="relative w-[68px] h-[86px] shrink-0 flex flex-col items-center justify-end">
        <svg viewBox="0 0 88 100" className="w-full h-full overflow-visible drop-shadow-xs">
          {/* Warm rising steam above pot when cooking hot food */}
          {hasHotItem && (
            <g className="animate-warkop-steam">
              <path
                d="M32 30 Q28 20 34 12"
                fill="none"
                stroke="rgba(255,250,240,0.85)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M46 28 Q51 18 45 9"
                fill="none"
                stroke="rgba(255,250,240,0.8)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M58 31 Q55 22 60 15"
                fill="none"
                stroke="rgba(255,250,240,0.75)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Small boiling pot / panci warkop */}
          <path
            d="M18 44 L70 44 L66 64 C65 68, 56 70, 44 70 C32 70, 23 68, 22 64 Z"
            fill="#C7C2BA"
            stroke="#4A2E1B"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <ellipse cx="44" cy="44" rx="26" ry="6" fill="#E3DDD4" stroke="#4A2E1B" strokeWidth="2.4" />
          <ellipse cx="44" cy="44.5" rx="21" ry="4" fill={hasHotItem ? '#E5A345' : '#8D7C6B'} />
          {/* Pot handle */}
          <path
            d="M69 48 L84 44"
            stroke="#4A2E1B"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Cozy glowing gas flame */}
          <g className={hasHotItem ? 'animate-warkop-flame' : 'opacity-65'}>
            <path
              d="M32 76 Q36 65 40 76 Q44 63 48 76 Q52 65 56 76 Z"
              fill={hasHotItem ? '#FF9F2E' : '#58B4E8'}
            />
            <path
              d="M36 76 Q40 69 44 76 Q48 69 52 76 Z"
              fill="#FFF2A8"
            />
          </g>

          {/* Compact portable gas stove body */}
          <rect
            x="10"
            y="74"
            width="68"
            height="20"
            rx="5"
            fill="#5C4A3F"
            stroke="#3B2110"
            strokeWidth="2.5"
          />
          <rect x="16" y="79" width="38" height="9" rx="2" fill="#3E2E25" />
          {/* Orange knob */}
          <circle cx="65" cy="84" r="4.5" fill="#F5A623" stroke="#3B2110" strokeWidth="1.6" />
          <line x1="65" y1="81" x2="65" y2="84" stroke="#3B2110" strokeWidth="1.4" />
        </svg>
      </div>

      {/* Wooden Serving Board (Talenan / Nampan Saji) with 3 Dish Slots */}
      <div className="relative flex-1 max-w-[238px] rounded-2xl bg-gradient-to-b from-[#E7BC89] via-[#D6A168] to-[#BF844B] border-2 border-[#4A2E1B] px-2 pt-2 pb-2 shadow-md">
        {/* Cutting board handle hole accent */}
        <div className="pointer-events-none absolute top-1.5 right-2 w-4 h-1.5 rounded-full bg-[#6B3E1C]/50" />

        <div className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((slotIdx) => {
            const plated = items[slotIdx];
            const isSlotWrong = plated && slotIdx >= matchedPrefixCount;
            const isSlotRight = plated && slotIdx < matchedPrefixCount;
            const meta = plated ? INGREDIENT_MAP[plated.id] : null;

            return (
              <div
                key={slotIdx}
                className={`relative h-[68px] rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                  isSlotWrong
                    ? 'bg-[#FCE4E1]/95 border-[#D95C4C]'
                    : isSlotRight
                      ? 'bg-[#FFF9EE]/95 border-[#4E7A5B] shadow-xs'
                      : 'bg-[#C48B54]/45 border-dashed border-[#4A2E1B]/30'
                }`}
              >
                {plated && meta ? (
                  <div key={plated.uid} className="animate-warkop-pop relative flex flex-col items-center">
                    {/* Subtle rising warm steam above hot plated items */}
                    {meta.isHot && (
                      <svg
                        viewBox="0 0 36 16"
                        className="animate-warkop-steam pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 w-8 h-4"
                      >
                        <path
                          d="M11 14 Q9 8 12 2"
                          fill="none"
                          stroke="rgba(255,250,240,0.9)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M22 14 Q25 8 21 2"
                          fill="none"
                          stroke="rgba(255,250,240,0.85)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    <img
                      src={meta.image}
                      alt={meta.label}
                      className="w-11 h-11 object-contain drop-shadow-xs"
                      draggable={false}
                    />
                    <span className="text-[8.5px] font-bold text-[#4A2E1B] leading-none mt-0.5 whitespace-nowrap">
                      {meta.label}
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] font-bold text-[#6B3E1C]/55">#{slotIdx + 1}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface WarkopMiniGameProps {
  job: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onSkip: () => void;
  onCancel: () => void;
}

export function WarkopMiniGame({ job, onFinish, onSkip, onCancel }: WarkopMiniGameProps) {
  const {
    shiftSeconds: SHIFT_SECONDS,
    shuffleDelayMs: SHUFFLE_DELAY_MS,
    shuffleInputLockMs: SHUFFLE_LOCK_MS,
  } = STAT_BALANCE.rushMiniGame;

  const [currentOrder, setCurrentOrder] = useState<WarkopOrder>(() => pickNextWarkopOrder());
  const [orderNumber, setOrderNumber] = useState(1);
  const [trayItems, setTrayItems] = useState<WarkopIngredientMeta[]>(() =>
    shuffleTrayItems(WARKOP_INGREDIENTS)
  );
  const [traySpinPulse, setTraySpinPulse] = useState(false);
  const [trayLocked, setTrayLocked] = useState(false);

  const [platedItems, setPlatedItems] = useState<PlatedItem[]>([]);
  const [served, setServed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(SHIFT_SECONDS);
  const [done, setDone] = useState(false);

  const [patronMood, setPatronMood] = useState<PatronMood>('waiting');
  const [shaking, setShaking] = useState(false);
  const [sparkleKey, setSparkleKey] = useState(0);
  const [activeTileId, setActiveTileId] = useState<WarkopIngredientId | null>(null);
  const [servingAnim, setServingAnim] = useState(false);
  const [floatingTipText, setFloatingTipText] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const uidRef = useRef(1);
  const trayLockedRef = useRef(false);
  const unlockTimerRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
      }
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const liveEval = useMemo(
    () => evaluateWarkopShift(served, job.pay),
    [served, job.pay]
  );

  const matchedPrefixCount = useMemo(() => {
    let matched = 0;
    for (let i = 0; i < platedItems.length; i++) {
      if (platedItems[i].id === currentOrder.steps[i]) {
        matched += 1;
      } else {
        break;
      }
    }
    return matched;
  }, [platedItems, currentOrder]);

  const hasMistake = platedItems.length > matchedPrefixCount;
  const isOrderComplete = platedItems.length === currentOrder.steps.length;
  const isExactRecipe = isOrderComplete && !hasMistake;
  const shuffleOnEveryTap = orderNumber >= 2;

  useEffect(() => {
    if (done) return;
    if (timeLeft <= 0) {
      soundFX.fanfare();
      setDone(true);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [timeLeft, done]);

  const triggerShake = () => {
    setShaking(false);
    window.requestAnimationFrame(() => setShaking(true));
    schedule(() => setShaking(false), 380);
  };

  const engageTrayLock = (durationMs: number) => {
    trayLockedRef.current = true;
    setTrayLocked(true);
    if (unlockTimerRef.current !== null) {
      window.clearTimeout(unlockTimerRef.current);
    }
    unlockTimerRef.current = window.setTimeout(() => {
      trayLockedRef.current = false;
      setTrayLocked(false);
      unlockTimerRef.current = null;
    }, durationMs);
  };

  const rotateTray = () => {
    setTrayItems((prev) => shuffleTrayItems(prev));
    setTraySpinPulse(true);
    engageTrayLock(SHUFFLE_LOCK_MS);
    schedule(() => setTraySpinPulse(false), SHUFFLE_LOCK_MS);
  };

  const handleTapIngredient = (ingId: WarkopIngredientId) => {
    if (done || servingAnim || trayLockedRef.current) return;
    if (platedItems.length >= 3) {
      soundFX.errorBuzz();
      triggerShake();
      setStatusNote(
        isExactRecipe
          ? 'Nampan sudah siap — tekan Sajikan Pesanan!'
          : 'Nampan penuh & urutan salah. Tekan Ulangi!'
      );
      return;
    }

    const nextStepIdx = platedItems.length;
    const expectedStep = currentOrder.steps[nextStepIdx];
    const isStepCorrect = !hasMistake && ingId === expectedStep;

    setActiveTileId(ingId);
    schedule(() => setActiveTileId((prev) => (prev === ingId ? null : prev)), 180);

    const nextUid = uidRef.current++;
    setPlatedItems((prev) => [...prev, { uid: nextUid, id: ingId }]);

    if (isStepCorrect) {
      soundFX.pop();
      setSparkleKey((k) => k + 1);
      setPatronMood('waiting');
      if (nextStepIdx === 2) {
        setStatusNote('Siap saji! Tekan Sajikan Pesanan!');
      } else {
        setStatusNote(null);
        // From Order #2 onward, scramble tray positions after every correct step for extra challenge!
        if (shuffleOnEveryTap) {
          engageTrayLock(SHUFFLE_DELAY_MS + SHUFFLE_LOCK_MS);
          schedule(() => rotateTray(), SHUFFLE_DELAY_MS);
        }
      }
    } else {
      soundFX.errorBuzz();
      triggerShake();
      setStreak(0);
      setPatronMood('confused');
      setStatusNote(`Oops! Harusnya ${expectedStep}. Tekan Ulangi!`);
    }
  };

  const handleResetTray = () => {
    if (done || servingAnim || platedItems.length === 0) return;
    soundFX.tap();
    setPlatedItems([]);
    setPatronMood('waiting');
    setStatusNote(null);
  };

  const handleServe = () => {
    if (done || servingAnim || platedItems.length < 3) return;

    if (!isExactRecipe) {
      soundFX.errorBuzz();
      triggerShake();
      setPatronMood('confused');
      setStatusNote('Urutan belum cocok! Tekan Ulangi dulu.');
      return;
    }

    const nextServed = served + 1;
    const nextStreak = streak + 1;
    const nextEval = evaluateWarkopShift(nextServed, job.pay);

    setServingAnim(true);
    setPatronMood('happy');
    setStatusNote(null);
    setSparkleKey((k) => k + 1);
    setServed(nextServed);
    setStreak(nextStreak);
    setFloatingTipText(
      nextStreak >= 3
        ? `+${formatRp(nextEval.tipPerOrder)} · Kombo x${nextStreak}!`
        : `+${formatRp(nextEval.tipPerOrder)} Tip!`
    );
    soundFX.coin();

    schedule(() => {
      setFloatingTipText(null);
      setServingAnim(false);
      setOrderNumber((n) => n + 1);
      setCurrentOrder((prev) => pickNextWarkopOrder(prev.name));
      setPlatedItems([]);
      setPatronMood('waiting');
      // Always rotate/shuffle tray positions for the next incoming customer!
      rotateTray();
    }, 580);
  };

  if (done) {
    const result = liveEval;
    const badgeStyle =
      result.rank === 'S'
        ? 'bg-gradient-to-r from-[#F5A623] to-[#DF6E15] text-white'
        : result.rank === 'A'
          ? 'bg-[#4E7A5B] text-white'
          : result.rank === 'B'
            ? 'bg-[#E58E26] text-white'
            : 'bg-[#8E6D55] text-white';

    return (
      <div className="sak-mg-root flex flex-col">
        <div className="sak-mg-header flex items-center justify-between px-4 py-3 bg-[#4A2E1B] text-[#FFF7E8]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="sak-mg-header-icon w-8 h-8 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/40 flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4 text-[#FFD07A]" />
            </div>
            <h2 className="font-display font-bold text-sm truncate">Shift: Jaga Warkop</h2>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#4E7A5B] text-white text-[11px] font-bold">
            Waktu Habis
          </span>
        </div>

        <div className="sak-mg-result-split p-4 sm:p-5 text-center space-y-3.5 bg-[#FBF4E7]">
          <div className="sak-mg-result-col space-y-3 items-center">
            <div className="sak-mg-result-icon inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#FCE7C2] border-2 border-[#E58E26] shadow-sm">
              <Award className="w-7 h-7 text-[#C96B36]" />
            </div>

            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold shadow-xs ${badgeStyle}`}>
                Nilai {result.rank} · {result.title}
              </span>
              <h3 className="font-display font-bold text-lg text-[#4A2E1B] mt-1.5">
                {served} Pesanan Tersaji!
              </h3>
              <p className="text-[11px] font-semibold text-[#7A543E]">
                Shift ramai {SHIFT_SECONDS} detik · Nampan Acak
              </p>
            </div>

            {/* Performance Tier Guide */}
            <div className="w-full grid grid-cols-4 gap-1 text-[9.5px] font-bold">
              {[
                { r: 'C', range: '1–2', active: result.rank === 'C' },
                { r: 'B', range: '3–5', active: result.rank === 'B' },
                { r: 'A', range: '6–8', active: result.rank === 'A' },
                { r: 'S', range: '9+', active: result.rank === 'S' },
              ].map((t) => (
                <div
                  key={t.r}
                  className={`py-1 px-1 rounded-lg border text-center ${
                    t.active
                      ? 'bg-[#FCE3B4] border-[#E58E26] text-[#4A2E1B]'
                      : 'bg-[#F3E8D5] border-[#4A2E1B]/10 text-[#8B654E]'
                  }`}
                >
                  <div>Nilai {t.r}</div>
                  <div className="text-[9px] opacity-85">{t.range} porsi</div>
                </div>
              ))}
            </div>
          </div>

          <div className="sak-mg-result-col space-y-3">
            {/* Itemized Salary Evaluation Receipt */}
            <div className="p-3 rounded-xl bg-[#FFFDF8] border-2 border-[#4A2E1B]/15 text-left space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#6D4832]">
                <span>{served === 0 ? 'Gaji Shift Sepi (50%)' : 'Gaji Pokok Shift'}</span>
                <span className="font-bold tabular-nums">{formatRp(result.basePay)}</span>
              </div>
              <div className="flex items-center justify-between text-[#3E7A50]">
                <span>
                  Bonus Tip ({served} × {formatRp(result.tipPerOrder)})
                </span>
                <span className="font-bold tabular-nums">+{formatRp(result.bonusPay)}</span>
              </div>
              <div className="pt-1.5 border-t border-dashed border-[#4A2E1B]/20 flex items-center justify-between text-[#4A2E1B] font-display font-bold text-sm">
                <span>Total Gaji Diterima</span>
                <span className="text-[#C96B36] tabular-nums">{formatRp(result.totalPay)}</span>
              </div>
              {result.moodBonus > 0 && (
                <p className="text-[11px] font-semibold text-[#4E7A5B] pt-0.5">
                  Bonus Mood Pelanggan Kenyang: +{result.moodBonus} Mood
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onFinish({
                  grade: result.storeGrade,
                  scoreLabel: `${served} pesanan (Nilai ${result.rank})`,
                  customTotalPay: result.totalPay,
                  customBonusPay: result.bonusPay,
                  customMoodBonus: result.moodBonus,
                })
              }
              className="sak-mg-cta-btn w-full py-3 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#DF7618] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-sm shadow-md flex items-center justify-center gap-1.5 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              Ambil {formatRp(result.totalPay)} & Lanjutkan
            </button>
          </div>
        </div>
      </div>
    );
  }

  const timePct = Math.max(0, Math.min(100, (timeLeft / SHIFT_SECONDS) * 100));

  return (
    <div className="sak-mg-root flex flex-col max-h-[94dvh] bg-[#FBF4E7] text-[#4A2E1B] select-none">
      {/* ====================================================================
          1. HEADER COKELAT TUA: IKON KOPI, JUDUL, TIMER PILL ORANYE, BATAL
         ==================================================================== */}
      <div className="bg-[#4A2E1B] text-[#FFF7E8] border-b-2 border-[#351E10] shrink-0">
        <div className="sak-mg-header flex items-center justify-between gap-1.5 px-3 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="sak-mg-header-icon w-8 h-8 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/45 flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4 text-[#FFD07A]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-[12.5px] sm:text-sm leading-tight truncate">
                Shift: Jaga Warkop
              </h2>
              <p className="text-[10px] text-[#EBD6BC] leading-tight truncate tabular-nums">
                {served} porsi · Estimasi {formatRp(liveEval.totalPay)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums shadow-sm transition-colors ${
                timeLeft <= 10
                  ? 'bg-[#D95C4C] text-white animate-pulse'
                  : 'bg-[#F5A623] text-[#3B2110]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{timeLeft}d</span>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-[#FFF7E8] transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
        {/* Live urgency timer bar */}
        <div className="h-1 w-full bg-black/30 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 linear ${
              timeLeft <= 10 ? 'bg-[#E55B4B]' : timeLeft <= 18 ? 'bg-[#F5A623]' : 'bg-[#69B578]'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      <div className="sak-mg-split-body flex-1 overflow-y-auto cozy-scroll">
        <div className="sak-mg-split-left">
          {/* ====================================================================
              ADEGAN MEJA WARKOP: PELANGGAN CHIBI + BALON PESANAN 3 LANGKAH
             ==================================================================== */}
          <div className="sak-mg-scene-top relative px-3 pt-2.5 pb-1.5 bg-gradient-to-b from-[#F8EAD5] via-[#F2DEC0] to-[#E9CEAA] border-b-2 border-[#B9824D]/45 overflow-hidden">
            <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 w-32 h-24 rounded-full bg-[#FFD27D]/30 blur-xl" />
            <div className="pointer-events-none absolute top-0 inset-x-0 h-1.5 bg-[#4A2E1B]/8" />

            <div className="relative flex items-end gap-2">
              {/* Chibi Warkop Customer */}
              <div className="sak-mg-avatar-wrap flex flex-col items-center shrink-0">
                <WarkopPatronAvatar
                  archetype={currentOrder.archetype}
                  mood={patronMood}
                />
                <span className="-mt-1 px-2 py-0.5 rounded-full bg-[#4A2E1B] text-[#FFF7E8] text-[9.5px] font-bold tracking-wide shadow-sm whitespace-nowrap">
                  {currentOrder.customerLabel}
                </span>
              </div>

              {/* Order Speech Bubble */}
              <div className="sak-mg-order-bubble relative flex-1 min-w-0 mb-1.5 bg-[#FFFDF8] border-2 border-[#4A2E1B] rounded-2xl p-2.5 shadow-sm">
                <div
                  className="absolute -left-[8px] bottom-5 w-3.5 h-3.5 bg-[#FFFDF8] border-l-2 border-b-2 border-[#4A2E1B] rotate-45"
                  aria-hidden="true"
                />

                {/* Menu name + endless order badge (#1, #2...) + combo streak */}
                <div className="flex items-start justify-between gap-1.5 mb-2">
                  <p className="font-display font-bold text-[12px] sm:text-[13px] text-[#4A2E1B] leading-snug">
                    {currentOrder.name}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    {streak >= 2 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#4E7A5B] text-white text-[9.5px] font-extrabold tabular-nums">
                        x{streak}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-[#FCE3B4] border border-[#E58E26]/60 text-[10px] font-extrabold text-[#7D4310] tabular-nums">
                      #{orderNumber}
                    </span>
                  </div>
                </div>

                {/* 3 Recipe Steps with PNG Icons + Green Checkmark */}
                <div className="grid grid-cols-3 gap-1.5">
                  {currentOrder.steps.map((stepIng, i) => {
                    const meta = INGREDIENT_MAP[stepIng];
                    const isDoneStep = i < matchedPrefixCount;
                    const isActiveStep = !hasMistake && i === matchedPrefixCount;
                    const isWrongAtStep = hasMistake && i === matchedPrefixCount;

                    return (
                      <div
                        key={`${stepIng}_${i}`}
                        className={`relative flex flex-col items-center justify-center rounded-xl py-1 px-1 border transition-all ${
                          isDoneStep
                            ? 'bg-[#E5F4E8] border-[#4E7A5B] shadow-xs'
                            : isWrongAtStep
                              ? 'bg-[#FCE4E1] border-[#D95C4C]'
                              : isActiveStep
                                ? 'bg-[#FFF3D1] border-[#F5A623] ring-2 ring-[#F5A623]/35'
                                : 'bg-[#F8EFE0] border-[#4A2E1B]/15 opacity-75'
                        }`}
                      >
                        {isDoneStep ? (
                          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#3D8B55] text-white flex items-center justify-center shadow-xs">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        ) : (
                          <span
                            className={`absolute -top-1.5 -left-1 w-4 h-4 rounded-full text-[9px] font-extrabold flex items-center justify-center ${
                              isActiveStep
                                ? 'bg-[#F5A623] text-[#3B2110]'
                                : 'bg-[#DFCCB3] text-[#6D4832]'
                            }`}
                          >
                            {i + 1}
                          </span>
                        )}

                        <img
                          src={meta.image}
                          alt={meta.label}
                          className="sak-mg-step-img w-7 h-7 object-contain drop-shadow-xs"
                          draggable={false}
                        />
                        <span className="text-[9px] font-bold text-[#4A2E1B] leading-tight text-center mt-0.5 whitespace-nowrap">
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* ====================================================================
              2. AREA TENGAH: KOMPOR KECIL + TALENAN / MEJA SAJI KAYU + ULANGI
             ==================================================================== */}
          <div className="sak-mg-scene-counter relative px-3 pt-2 pb-2.5 bg-gradient-to-b from-[#C78F59] via-[#B47944] to-[#965E2E] border-b-[3px] border-[#4A2E1B]">
            <div className="pointer-events-none absolute inset-x-0 top-3 h-[1px] bg-[#6E401C]/20" />
            <div className="pointer-events-none absolute inset-x-0 bottom-3 h-[1px] bg-[#5E3517]/25" />

            {/* Top row: Status hint + compact "Ulangi" button */}
            <div className="flex items-center justify-between gap-2 mb-1.5 min-h-[24px]">
              <div className="min-w-0">
                {statusNote ? (
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shadow-xs ${
                      hasMistake
                        ? 'bg-[#FCE4E1] text-[#B3392B] border border-[#D95C4C]'
                        : 'bg-[#E5F4E8] text-[#2F6A42] border border-[#4E7A5B]'
                    }`}
                  >
                    {statusNote}
                  </span>
                ) : (
                  <span className="text-[10.5px] font-semibold text-[#FFF7E8]/95 drop-shadow-xs">
                    {shuffleOnEveryTap
                      ? 'Mode Ramai: posisi bahan berputar tiap klik!'
                      : platedItems.length === 0
                        ? 'Tap bahan sesuai urutan resep!'
                        : `Siap di talenan: ${platedItems.length}/3`}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleResetTray}
                disabled={platedItems.length === 0 || servingAnim}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-bold transition-all active:scale-95 ${
                  platedItems.length === 0 || servingAnim
                    ? 'bg-[#7A4B28]/45 border-[#4A2E1B]/30 text-[#F5E2C4]/50 cursor-not-allowed'
                    : hasMistake
                      ? 'bg-[#D95C4C] hover:bg-[#C44B3B] border-[#FFF7E8] text-white shadow-sm animate-pulse'
                      : 'bg-[#FFF7E8] hover:bg-[#FCE8C8] border-[#4A2E1B] text-[#4A2E1B] shadow-xs'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Ulangi</span>
              </button>
            </div>

            <InteractiveWarkopCounter
              items={platedItems}
              matchedPrefixCount={matchedPrefixCount}
              shaking={shaking}
              sparkleKey={sparkleKey}
              floatingTipText={floatingTipText}
            />
          </div>
        </div>

        {/* ====================================================================
            3. AREA BAWAH (KANAN SAAT LANDSCAPE): NAMPAN KAYU 3x2 + SAJIKAN + LEWATI
           ==================================================================== */}
        <div className="sak-mg-split-right p-3 space-y-2.5 bg-[#FBF4E7]">
          {/* Wooden Ingredient Tray (Grid 3x2 with dynamic shuffling positions!) */}
          <div
            className={`sak-mg-tray-box p-2 rounded-2xl bg-gradient-to-b from-[#7B4C2A] to-[#583319] border-2 shadow-inner transition-all duration-200 ${
              traySpinPulse
                ? 'border-[#F5A623] ring-2 ring-[#F5A623]/35'
                : 'border-[#3E2210]'
            }`}
          >
            <div className="sak-mg-tray-grid grid grid-cols-3 gap-2">
              {trayItems.map((ing) => {
                const isTapped = activeTileId === ing.id;
                const isPlateDisabled = platedItems.length >= 3 || servingAnim;
                const isDisabled = isPlateDisabled || trayLocked;
                return (
                  <button
                    key={ing.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleTapIngredient(ing.id)}
                    className={`sak-mg-tray-btn group relative flex flex-col items-center justify-center rounded-xl py-2 px-1 border-2 transition-all duration-150 ${
                      isTapped
                        ? 'scale-105 bg-[#FFF4D6] border-[#F5A623] ring-2 ring-[#F5A623]/60 shadow-md'
                        : isPlateDisabled
                          ? 'bg-[#EFE4D2]/80 border-[#4A2E1B]/25 opacity-60 cursor-not-allowed'
                          : trayLocked
                            ? 'bg-[#FFF7E6] border-[#E0B87D] opacity-85 cursor-default'
                            : 'bg-[#FFF9EE] hover:bg-[#FFF3D8] hover:scale-105 active:scale-105 hover:border-[#F5A623] active:border-[#F5A623] border-[#D9BC96] border-b-[3px] border-b-[#B98D5A] shadow-sm'
                    }`}
                  >
                    <img
                      src={ing.image}
                      alt={ing.label}
                      className="sak-mg-tray-img w-11 h-11 sm:w-12 sm:h-12 object-contain drop-shadow-xs transition-transform duration-150 group-hover:-translate-y-0.5"
                      draggable={false}
                    />
                    <span className="mt-1 text-[10px] font-bold text-[#4A2E1B] leading-tight whitespace-nowrap">
                      {ing.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Glowing Golden-Orange "Sajikan Pesanan!" CTA */}
          <button
            type="button"
            disabled={!isOrderComplete || servingAnim}
            onClick={handleServe}
            className={`sak-mg-cta-btn relative w-full py-2.5 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-1.5 overflow-hidden border-2 transition-all active:scale-[0.98] ${
              isExactRecipe && !servingAnim
                ? 'bg-gradient-to-r from-[#F6A928] via-[#EE881E] to-[#DF6E15] border-[#4A2E1B] text-white shadow-lg shadow-[#E58E26]/35'
                : isOrderComplete && hasMistake
                  ? 'bg-[#EED7C4] border-[#C97668] text-[#9A3A2E]'
                  : 'bg-[#E9DCC8] border-[#4A2E1B]/15 text-[#9B806B] cursor-not-allowed'
            }`}
          >
            {isExactRecipe && !servingAnim && (
              <span
                className="animate-barista-shimmer pointer-events-none absolute inset-y-0 w-1/3 bg-white/30 blur-[2px]"
                aria-hidden="true"
              />
            )}
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {servingAnim
                ? 'Menyajikan Pesanan...'
                : isExactRecipe
                  ? 'Sajikan Pesanan!'
                  : isOrderComplete && hasMistake
                    ? 'Resep Kurang Pas — Tekan Ulangi'
                    : `Sajikan Pesanan! (${platedItems.length}/3)`}
            </span>
          </button>

          {/* Skip Button at Bottom */}
          <button
            type="button"
            onClick={onSkip}
            className="sak-mg-skip-btn w-full py-1 text-[11px] font-semibold text-[#8B654E] hover:text-[#4A2E1B] flex items-center justify-center gap-1 transition-colors"
          >
            <FastForward className="w-3.5 h-3.5" />
            Lewati Cepat (Gaji Pokok {formatRp(job.pay)})
          </button>
        </div>
      </div>
    </div>
  );
}
