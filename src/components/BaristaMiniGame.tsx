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

export type BaristaIngredientId =
  | 'Espresso'
  | 'Matcha'
  | 'Cokelat'
  | 'Gula Aren'
  | 'Susu'
  | 'Es Batu';

interface IngredientMeta {
  id: BaristaIngredientId;
  label: string;
  image: string;
  pourColor: string;
  liquidTop: string;
  liquidBottom: string;
  foamColor?: string;
}

const BARISTA_INGREDIENTS: IngredientMeta[] = [
  {
    id: 'Espresso',
    label: 'Espresso',
    image: '/assets/mini-game/barista/espresso.png',
    pourColor: '#4A2411',
    liquidTop: '#633319',
    liquidBottom: '#35180A',
    foamColor: '#C98A4A',
  },
  {
    id: 'Matcha',
    label: 'Matcha',
    image: '/assets/mini-game/barista/matcha.png',
    pourColor: '#76A654',
    liquidTop: '#9EC673',
    liquidBottom: '#618F42',
    foamColor: '#C9E1A3',
  },
  {
    id: 'Cokelat',
    label: 'Cokelat',
    image: '/assets/mini-game/barista/cokelat.png',
    pourColor: '#5B2E18',
    liquidTop: '#7B4024',
    liquidBottom: '#431F10',
    foamColor: '#985A3A',
  },
  {
    id: 'Gula Aren',
    label: 'Gula Aren',
    image: '/assets/mini-game/barista/gula_aren.png',
    pourColor: '#B85F19',
    liquidTop: '#DF8B2B',
    liquidBottom: '#8A3E0F',
    foamColor: '#F3B45A',
  },
  {
    id: 'Susu',
    label: 'Susu',
    image: '/assets/mini-game/barista/susu.png',
    pourColor: '#FBF5E8',
    liquidTop: '#FFFDF8',
    liquidBottom: '#EFE1C8',
    foamColor: '#FFFFFF',
  },
  {
    id: 'Es Batu',
    label: 'Es Batu',
    image: '/assets/mini-game/barista/es_batu.png',
    pourColor: '#DDF4FF',
    liquidTop: '#E8F7FF',
    liquidBottom: '#B8E3FA',
  },
];

const INGREDIENT_MAP: Record<BaristaIngredientId, IngredientMeta> = BARISTA_INGREDIENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BaristaIngredientId, IngredientMeta>
);

type CustomerArchetype = 'remote' | 'mahasiswa' | 'kantoran';
type CustomerMood = 'waiting' | 'happy' | 'confused';

interface BaristaOrder {
  name: string;
  customerLabel: string;
  archetype: CustomerArchetype;
  steps: [BaristaIngredientId, BaristaIngredientId, BaristaIngredientId];
}

const BARISTA_RECIPES: BaristaOrder[] = [
  {
    name: 'Es Matcha Aren',
    customerLabel: 'Pekerja Remote',
    archetype: 'remote',
    steps: ['Gula Aren', 'Matcha', 'Es Batu'],
  },
  {
    name: 'Es Kopi Susu Aren',
    customerLabel: 'Kakak Kantoran',
    archetype: 'kantoran',
    steps: ['Gula Aren', 'Susu', 'Espresso'],
  },
  {
    name: 'Matcha Latte Dingin',
    customerLabel: 'Mahasiswa',
    archetype: 'mahasiswa',
    steps: ['Matcha', 'Susu', 'Es Batu'],
  },
  {
    name: 'Es Cokelat Susu',
    customerLabel: 'Mahasiswa',
    archetype: 'mahasiswa',
    steps: ['Cokelat', 'Susu', 'Es Batu'],
  },
  {
    name: 'Mocha Latte',
    customerLabel: 'Kakak Kantoran',
    archetype: 'kantoran',
    steps: ['Cokelat', 'Espresso', 'Susu'],
  },
  {
    name: 'Es Kopi Cokelat',
    customerLabel: 'Pekerja Remote',
    archetype: 'remote',
    steps: ['Espresso', 'Cokelat', 'Es Batu'],
  },
  {
    name: 'Dirty Matcha Latte',
    customerLabel: 'Pekerja Remote',
    archetype: 'remote',
    steps: ['Matcha', 'Susu', 'Espresso'],
  },
  {
    name: 'Es Latte Klasik',
    customerLabel: 'Kakak Kantoran',
    archetype: 'kantoran',
    steps: ['Espresso', 'Susu', 'Es Batu'],
  },
  {
    name: 'Es Cokelat Aren',
    customerLabel: 'Mahasiswa',
    archetype: 'mahasiswa',
    steps: ['Gula Aren', 'Cokelat', 'Es Batu'],
  },
  {
    name: 'Es Mocha Dingin',
    customerLabel: 'Pekerja Remote',
    archetype: 'remote',
    steps: ['Espresso', 'Cokelat', 'Susu'],
  },
];

function pickNextOrder(prevName?: string): BaristaOrder {
  const pool = prevName
    ? BARISTA_RECIPES.filter((r) => r.name !== prevName)
    : BARISTA_RECIPES;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Shuffles the 6 barista tray tiles and guarantees positions noticeably move
 * so the player must stay sharp under rush-hour pressure.
 */
function shuffleBaristaTray(current: IngredientMeta[]): IngredientMeta[] {
  const copy = [...current];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const sameCount = copy.filter((item, idx) => item.id === current[idx]?.id).length;
  if (sameCount > 2) {
    return [...copy.slice(2), ...copy.slice(0, 2)];
  }
  return copy;
}

interface BaristaShiftEvaluation {
  rank: 'S' | 'A' | 'B' | 'C';
  storeGrade: 'A' | 'B' | 'C';
  title: string;
  basePay: number;
  tipPerCup: number;
  bonusPay: number;
  totalPay: number;
  moodBonus: number;
}

function evaluateBaristaShift(served: number, baseJobPay: number): BaristaShiftEvaluation {
  if (served === 0) {
    const reducedPay = Math.round((baseJobPay * 0.5) / 1000) * 1000;
    return {
      rank: 'C',
      storeGrade: 'C',
      title: 'Shift Sepi',
      basePay: reducedPay,
      tipPerCup: 0,
      bonusPay: 0,
      totalPay: reducedPay,
      moodBonus: 0,
    };
  }
  if (served <= 2) {
    const tipPerCup = 5000;
    const bonusPay = served * tipPerCup;
    return {
      rank: 'C',
      storeGrade: 'C',
      title: 'Barista Pemula',
      basePay: baseJobPay,
      tipPerCup,
      bonusPay,
      totalPay: baseJobPay + bonusPay,
      moodBonus: 2,
    };
  }
  if (served <= 5) {
    const tipPerCup = 7000;
    const bonusPay = served * tipPerCup;
    return {
      rank: 'B',
      storeGrade: 'B',
      title: 'Barista Cekatan',
      basePay: baseJobPay,
      tipPerCup,
      bonusPay,
      totalPay: baseJobPay + bonusPay,
      moodBonus: 5,
    };
  }
  if (served <= 8) {
    const tipPerCup = 9000;
    const bonusPay = served * tipPerCup;
    return {
      rank: 'A',
      storeGrade: 'A',
      title: 'Barista Andal!',
      basePay: baseJobPay,
      tipPerCup,
      bonusPay,
      totalPay: baseJobPay + bonusPay,
      moodBonus: 9,
    };
  }
  const tipPerCup = 11000;
  const bonusPay = Math.min(135000, served * tipPerCup);
  return {
    rank: 'S',
    storeGrade: 'A',
    title: 'Master Barista!',
    basePay: baseJobPay,
    tipPerCup,
    bonusPay,
    totalPay: baseJobPay + bonusPay,
    moodBonus: 12,
  };
}

function formatRpShort(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

/**
 * Cozy hand-drawn chibi customer avatar with reactive expressions:
 * waiting (attentive warm smile) -> happy (sparkling ^ ^ eyes + blush + bounce) -> confused (? + sweat drop)
 */
function ChibiCustomerAvatar({
  archetype,
  mood,
}: {
  archetype: CustomerArchetype;
  mood: CustomerMood;
}) {
  const palette =
    archetype === 'remote'
      ? {
          hair: '#3A261B',
          shirt: '#54735B',
          collar: '#DCE7D8',
          skin: '#E8B892',
          glasses: true,
          longHair: false,
        }
      : archetype === 'kantoran'
        ? {
            hair: '#4A2B20',
            shirt: '#9D535B',
            collar: '#FFF6E8',
            skin: '#F2C9A5',
            glasses: false,
            longHair: true,
          }
        : {
            hair: '#2E221D',
            shirt: '#D68443',
            collar: '#FFF5E1',
            skin: '#DDA87E',
            glasses: false,
            longHair: false,
          };

  return (
    <div
      className={`relative w-[84px] h-[94px] shrink-0 select-none transition-transform duration-300 ${
        mood === 'happy'
          ? 'animate-barista-hop'
          : mood === 'confused'
            ? 'animate-barista-shake'
            : ''
      }`}
    >
      <svg viewBox="0 0 110 120" className="w-full h-full drop-shadow-sm overflow-visible">
        {/* Back long hair for Kakak Kantoran */}
        {palette.longHair && (
          <path
            d="M22 50 C18 76, 20 96, 30 105 L80 105 C90 96, 92 76, 88 50 Z"
            fill={palette.hair}
            stroke="#4A2E1B"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* Shoulders / Cozy outfit */}
        <path
          d="M22 118 C22 95, 34 86, 55 86 C76 86, 88 95, 88 118 Z"
          fill={palette.shirt}
          stroke="#4A2E1B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Collar / Shirt inner accent */}
        <path
          d="M44 86 L55 99 L66 86 Z"
          fill={palette.collar}
          stroke="#4A2E1B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Subtle blazer lapels or hoodie drawstrings */}
        {archetype === 'remote' && (
          <>
            <line x1="48" y1="95" x2="48" y2="108" stroke="#FFF6E8" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="62" y1="95" x2="62" y2="108" stroke="#FFF6E8" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {archetype === 'kantoran' && (
          <circle cx="55" cy="105" r="2.2" fill="#F5A623" stroke="#4A2E1B" strokeWidth="1.2" />
        )}

        {/* Neck */}
        <rect
          x="48"
          y="78"
          width="14"
          height="11"
          rx="5"
          fill={palette.skin}
          stroke="#4A2E1B"
          strokeWidth="2.6"
        />

        {/* Ears */}
        <circle cx="24" cy="56" r="6.5" fill={palette.skin} stroke="#4A2E1B" strokeWidth="2.6" />
        <circle cx="86" cy="56" r="6.5" fill={palette.skin} stroke="#4A2E1B" strokeWidth="2.6" />

        {/* Chibi Head */}
        <ellipse
          cx="55"
          cy="52"
          rx="31"
          ry="29"
          fill={palette.skin}
          stroke="#4A2E1B"
          strokeWidth="3"
        />

        {/* Hair crown & cozy bangs */}
        {palette.longHair ? (
          <path
            d="M23 50 C23 26, 39 18, 55 18 C71 18, 87 26, 87 50 C81 40, 72 34, 61 36 C55 29, 43 32, 34 40 C29 43, 26 47, 23 50 Z"
            fill={palette.hair}
            stroke="#4A2E1B"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M23 51 C21 27, 36 16, 55 16 C75 16, 89 27, 87 51 C82 40, 74 35, 67 37 C64 31, 56 32, 50 37 C46 31, 36 33, 31 41 C28 45, 25 48, 23 51 Z"
            fill={palette.hair}
            stroke="#4A2E1B"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {/* Hair highlight */}
        <path
          d="M38 26 Q53 21 68 26"
          fill="none"
          stroke="rgba(255,244,225,0.28)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Rosy cheeks */}
        <ellipse
          cx="35"
          cy="61"
          rx="5.5"
          ry="3.2"
          fill={mood === 'happy' ? '#F28478' : '#E89584'}
          opacity={mood === 'happy' ? 0.75 : 0.45}
        />
        <ellipse
          cx="75"
          cy="61"
          rx="5.5"
          ry="3.2"
          fill={mood === 'happy' ? '#F28478' : '#E89584'}
          opacity={mood === 'happy' ? 0.75 : 0.45}
        />

        {/* Facial Expression */}
        {mood === 'waiting' && (
          <>
            <circle cx="42" cy="54" r="4.2" fill="#3A2215" />
            <circle cx="43.5" cy="52.4" r="1.4" fill="#FFFFFF" />
            <circle cx="68" cy="54" r="4.2" fill="#3A2215" />
            <circle cx="69.5" cy="52.4" r="1.4" fill="#FFFFFF" />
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
            {/* Happy floating golden sparkles */}
            <path
              d="M14 26 L16.5 20 L19 26 L25 28.5 L19 31 L16.5 37 L14 31 L8 28.5 Z"
              fill="#F5A623"
              stroke="#4A2E1B"
              strokeWidth="1.2"
            />
            <path
              d="M92 18 L94 13 L96 18 L101 20 L96 22 L94 27 L92 22 L87 20 Z"
              fill="#FFD166"
              stroke="#4A2E1B"
              strokeWidth="1.2"
            />
          </>
        )}

        {mood === 'confused' && (
          <>
            {/* Tilted worried brows */}
            <line x1="36" y1="45" x2="47" y2="48" stroke="#4A2E1B" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="74" y1="45" x2="63" y2="48" stroke="#4A2E1B" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="42" cy="55" r="3.6" fill="#3A2215" />
            <circle cx="68" cy="55" r="3.6" fill="#3A2215" />
            {/* Wavy uncertain mouth */}
            <path
              d="M47 67 Q51 64 55 67 Q59 70 63 67"
              fill="none"
              stroke="#4A2E1B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Sweat drop */}
            <path
              d="M84 35 C84 35, 89 41, 89 44 C89 47, 86.5 49, 84 49 C81.5 49, 79 47, 79 44 C79 41, 84 35, 84 35 Z"
              fill="#8FD3F4"
              stroke="#4A2E1B"
              strokeWidth="1.8"
            />
            {/* Question badge */}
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

        {/* Round cozy glasses for Pekerja Remote */}
        {palette.glasses && (
          <g stroke="#4A2E1B" strokeWidth="2.2" fill="rgba(255,255,255,0.18)">
            <circle cx="42" cy="54" r="8.2" />
            <circle cx="68" cy="54" r="8.2" />
            <line x1="50.2" y1="54" x2="59.8" y2="54" />
          </g>
        )}
      </svg>
    </div>
  );
}

interface AddedCupLayer {
  uid: number;
  id: BaristaIngredientId;
}

/**
 * Interactive Transparent Plastic Cafe Cup with animated pouring stream,
 * spring-bounce liquid stacking, caramel palm-sugar drips, floating glistening ice cubes,
 * served lid + straw, and golden sparkle bursts.
 */
function InteractiveBaristaCup({
  layers,
  pouringId,
  pourKey,
  shaking,
  servedCelebrate,
  sparkleBurstKey,
  floatingTipText,
}: {
  layers: AddedCupLayer[];
  pouringId: BaristaIngredientId | null;
  pourKey: number;
  shaking: boolean;
  servedCelebrate: boolean;
  sparkleBurstKey: number;
  floatingTipText: string | null;
}) {
  const liquidLayers = layers.filter((l) => l.id !== 'Es Batu');
  const iceLayers = layers.filter((l) => l.id === 'Es Batu');

  // Cup interior spans y=46 (top rim) down to y=156 (bottom) -> 110px usable height
  const cupBottomY = 156;
  const layerHeight = 31; // up to 3 liquid layers = 93px (y=63..156)
  const topLiquidY = cupBottomY - liquidLayers.length * layerHeight;
  const iceBaseY =
    liquidLayers.length > 0 ? Math.max(52, topLiquidY - 6) : cupBottomY - 30;

  return (
    <div
      className={`sak-mg-cup-box relative w-[156px] h-[156px] sm:w-[168px] sm:h-[168px] flex items-center justify-center select-none ${
        shaking ? 'animate-barista-shake' : ''
      }`}
    >
      {/* Floating "+Rp Tip!" text on successful serve */}
      {floatingTipText && (
        <div
          key={`tip_${sparkleBurstKey}`}
          className="animate-barista-tip pointer-events-none absolute left-1/2 top-2 z-30 whitespace-nowrap px-3 py-1 rounded-full bg-gradient-to-r from-[#F6A928] to-[#E67E22] text-white font-display font-bold text-xs shadow-lg border-2 border-[#FFF8EC]"
        >
          ★ {floatingTipText}
        </div>
      )}

      {/* Golden Sparkle Burst particles */}
      {sparkleBurstKey > 0 && (
        <div key={`sp_${sparkleBurstKey}`} className="pointer-events-none absolute inset-0 z-20">
          {[
            { left: '12%', top: '24%', size: 16, delay: '0ms' },
            { left: '80%', top: '20%', size: 18, delay: '60ms' },
            { left: '18%', top: '62%', size: 13, delay: '90ms' },
            { left: '84%', top: '58%', size: 14, delay: '30ms' },
            { left: '50%', top: '8%', size: 15, delay: '45ms' },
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

      <svg viewBox="0 0 200 190" className="w-full h-full overflow-visible">
        <defs>
          {/* Tapered iced-coffee plastic cup interior clip */}
          <clipPath id="baristaCupClip">
            <path d="M51 48 L149 48 L136 154 C135 160, 120 163, 100 163 C80 163, 65 160, 64 154 Z" />
          </clipPath>

          {BARISTA_INGREDIENTS.map((ing) => (
            <linearGradient
              key={ing.id}
              id={`grad_${ing.id.replace(/\s+/g, '_')}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={ing.liquidTop} />
              <stop offset="100%" stopColor={ing.liquidBottom} />
            </linearGradient>
          ))}

          <linearGradient id="cupGlassSheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.32" />
          </linearGradient>
        </defs>

        {/* Warm cork coaster & grounded shadow on wooden counter */}
        <ellipse cx="100" cy="166" rx="54" ry="12" fill="rgba(59, 35, 20, 0.28)" />
        <ellipse
          cx="100"
          cy="163"
          rx="49"
          ry="10"
          fill="#D4A36A"
          stroke="#5E381E"
          strokeWidth="2.2"
        />

        {/* Back plastic cup wall & rear rim */}
        <ellipse
          cx="100"
          cy="48"
          rx="51"
          ry="10"
          fill="rgba(255, 252, 245, 0.45)"
          stroke="#6A4933"
          strokeWidth="2.4"
        />
        <path
          d="M49 48 L151 48 L137 155 C136 162, 120 165, 100 165 C80 165, 64 162, 63 155 Z"
          fill="rgba(255, 252, 246, 0.34)"
        />

        {/* Pouring liquid stream animation when an ingredient is tapped */}
        {pouringId && pouringId !== 'Es Batu' && (
          <g key={`pour_${pourKey}`} className="animate-barista-pour">
            <rect
              x="94"
              y="-4"
              width="12"
              height={Math.max(46, topLiquidY + 12)}
              rx="6"
              fill={INGREDIENT_MAP[pouringId].pourColor}
              opacity="0.9"
            />
            <rect
              x="97"
              y="-2"
              width="3.2"
              height={Math.max(40, topLiquidY + 6)}
              rx="2"
              fill="rgba(255,255,255,0.4)"
            />
          </g>
        )}

        {/* Clipped interior liquids & ice cubes */}
        <g clipPath="url(#baristaCupClip)">
          {liquidLayers.map((layer, idx) => {
            const meta = INGREDIENT_MAP[layer.id];
            const yBottom = cupBottomY - idx * layerHeight;
            const yTop = yBottom - layerHeight - 4;
            const gradId = `grad_${layer.id.replace(/\s+/g, '_')}`;
            const isGulaAren = layer.id === 'Gula Aren';
            const isCokelat = layer.id === 'Cokelat';

            return (
              <g key={layer.uid} className="animate-barista-liquid">
                {/* Main liquid band */}
                <rect
                  x="44"
                  y={yTop}
                  width="112"
                  height={layerHeight + 12}
                  fill={`url(#${gradId})`}
                />
                {/* Caramel / chocolate cozy wavy swirl drips along cup glass */}
                {(isGulaAren || isCokelat) && (
                  <path
                    d={`M48 ${yTop + 4} Q64 ${yTop - 7} 78 ${yTop + 5} Q96 ${yTop + 14} 112 ${yTop + 2} Q130 ${yTop - 8} 152 ${yTop + 4} L152 ${yTop + 16} L48 ${yTop + 16} Z`}
                    fill={meta.liquidBottom}
                    opacity="0.72"
                  />
                )}
                {/* Meniscus / crema / frothy top surface */}
                <ellipse
                  cx="100"
                  cy={yTop + 2}
                  rx="49"
                  ry="6.5"
                  fill={meta.foamColor || meta.liquidTop}
                  opacity={layer.id === 'Espresso' ? 0.92 : 0.72}
                />
                {/* Subtle glossy liquid highlight */}
                <path
                  d={`M59 ${yTop + 6} L62 ${yBottom - 2}`}
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Floating Glistening Ice Cubes (3-4 cubes per Es Batu tap) */}
          {iceLayers.map((iceLayer, groupIdx) => {
            const yOffset = Math.max(48, iceBaseY - groupIdx * 10);
            const cubes = [
              { x: 64, y: yOffset + 2, r: -10, delay: '0ms' },
              { x: 92, y: yOffset - 3, r: 8, delay: '55ms' },
              { x: 117, y: yOffset + 4, r: -6, delay: '105ms' },
              { x: 79, y: yOffset + 12, r: 14, delay: '140ms' },
            ];
            return (
              <g key={iceLayer.uid}>
                {cubes.map((c, ci) => (
                  <g
                    key={ci}
                    style={{ animationDelay: c.delay }}
                    className="animate-barista-ice"
                  >
                    <g transform={`translate(${c.x}, ${c.y}) rotate(${c.r})`}>
                      <rect
                        x="0"
                        y="0"
                        width="21"
                        height="20"
                        rx="5"
                        fill="rgba(232, 248, 255, 0.76)"
                        stroke="rgba(255, 255, 255, 0.95)"
                        strokeWidth="1.8"
                      />
                      <rect
                        x="3"
                        y="3"
                        width="7"
                        height="5"
                        rx="2"
                        fill="rgba(255, 255, 255, 0.85)"
                      />
                      <path
                        d="M5 15 L15 15"
                        stroke="rgba(164, 219, 245, 0.75)"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </g>
                  </g>
                ))}
              </g>
            );
          })}
        </g>

        {/* Glass sheen overlay & cup outline */}
        <path
          d="M49 48 L151 48 L137 155 C136 162, 120 165, 100 165 C80 165, 64 162, 63 155 Z"
          fill="url(#cupGlassSheen)"
          stroke="#4A2E1B"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Crisp glass highlight streaks */}
        <path
          d="M59 60 L69 148"
          stroke="rgba(255, 255, 255, 0.72)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M141 62 L134 114"
          stroke="rgba(255, 255, 255, 0.42)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Cozy café logo stamp on center of cup */}
        <g opacity={liquidLayers.length > 0 ? 0.55 : 0.35}>
          <circle cx="100" cy="112" r="14" fill="rgba(255,248,236,0.52)" stroke="#4A2E1B" strokeWidth="1.5" />
          <ellipse cx="100" cy="112" rx="6.5" ry="4.5" transform="rotate(-25 100 112)" fill="#4A2E1B" />
          <path d="M96 109 Q100 112 104 115" stroke="#FFF7E8" strokeWidth="1.2" fill="none" />
        </g>

        {/* Front cup rim lip */}
        <path
          d="M47 48 C47 54, 71 58, 100 58 C129 58, 153 54, 153 48"
          fill="none"
          stroke="#4A2E1B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <ellipse
          cx="100"
          cy="48"
          rx="52"
          ry="9.5"
          fill="none"
          stroke="#4A2E1B"
          strokeWidth="2.8"
        />

        {/* Dome lid & green eco-straw snap on when served! */}
        {servedCelebrate && (
          <g className="animate-barista-ice">
            <path
              d="M52 46 C52 20, 74 10, 100 10 C126 10, 148 20, 148 46 Z"
              fill="rgba(255, 253, 248, 0.42)"
              stroke="#4A2E1B"
              strokeWidth="2.6"
            />
            <path
              d="M66 36 C70 24, 82 18, 92 17"
              fill="none"
              stroke="rgba(255,255,255,0.8)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Straw */}
            <path
              d="M104 42 L114 -8 L124 -6 L114 42 Z"
              fill="#4E7A5B"
              stroke="#4A2E1B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

interface BaristaMiniGameProps {
  job: JobConfig;
  onFinish: (perf: MiniGamePerformance) => void;
  onSkip: () => void;
  onCancel: () => void;
}

export function BaristaMiniGame({ job, onFinish, onSkip, onCancel }: BaristaMiniGameProps) {
  const {
    shiftSeconds: SHIFT_SECONDS,
    baristaMistakePenaltySec: MISTAKE_PENALTY_SEC,
    shuffleDelayMs: SHUFFLE_DELAY_MS,
    shuffleInputLockMs: SHUFFLE_LOCK_MS,
  } = STAT_BALANCE.rushMiniGame;

  const [currentOrder, setCurrentOrder] = useState<BaristaOrder>(() => pickNextOrder());
  const [orderNumber, setOrderNumber] = useState(1);
  const [trayItems, setTrayItems] = useState<IngredientMeta[]>(() =>
    shuffleBaristaTray(BARISTA_INGREDIENTS)
  );
  const [traySpinPulse, setTraySpinPulse] = useState(false);
  const [trayLocked, setTrayLocked] = useState(false);
  const [penaltyFlash, setPenaltyFlash] = useState(false);

  const [cupLayers, setCupLayers] = useState<AddedCupLayer[]>([]);
  const [served, setServed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(SHIFT_SECONDS);
  const [done, setDone] = useState(false);

  const [customerMood, setCustomerMood] = useState<CustomerMood>('waiting');
  const [shaking, setShaking] = useState(false);
  const [pouringId, setPouringId] = useState<BaristaIngredientId | null>(null);
  const [pourKey, setPourKey] = useState(0);
  const [sparkleKey, setSparkleKey] = useState(0);
  const [activeTileId, setActiveTileId] = useState<BaristaIngredientId | null>(null);
  const [servingAnim, setServingAnim] = useState(false);
  const [floatingTipText, setFloatingTipText] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const layerUidRef = useRef(1);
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

  // Live evaluation preview based on how many cups have been served so far
  const liveEval = useMemo(
    () => evaluateBaristaShift(served, job.pay),
    [served, job.pay]
  );

  // Determine how many prefix steps match accurately so checkmarks & mistakes stay crystal clear
  const matchedPrefixCount = useMemo(() => {
    let matched = 0;
    for (let i = 0; i < cupLayers.length; i++) {
      if (cupLayers[i].id === currentOrder.steps[i]) {
        matched += 1;
      } else {
        break;
      }
    }
    return matched;
  }, [cupLayers, currentOrder]);

  const hasMistake = cupLayers.length > matchedPrefixCount;
  const isOrderComplete = cupLayers.length === currentOrder.steps.length;
  const isExactRecipe = isOrderComplete && !hasMistake;
  const shuffleOnEveryTap = orderNumber >= 2;

  // Countdown timer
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
    setTrayItems((prev) => shuffleBaristaTray(prev));
    setTraySpinPulse(true);
    engageTrayLock(SHUFFLE_LOCK_MS);
    schedule(() => setTraySpinPulse(false), SHUFFLE_LOCK_MS);
  };

  const handleTapIngredient = (ingId: BaristaIngredientId) => {
    if (done || servingAnim || trayLockedRef.current) return;
    if (cupLayers.length >= 3) {
      soundFX.errorBuzz();
      triggerShake();
      setStatusNote(
        isExactRecipe
          ? 'Gelas sudah penuh — tekan Sajikan!'
          : 'Gelas penuh & urutan kurang pas. Tekan Ulangi!'
      );
      return;
    }

    const nextStepIdx = cupLayers.length;
    const expectedStep = currentOrder.steps[nextStepIdx];
    const isStepCorrect = !hasMistake && ingId === expectedStep;

    // Tactile highlight on tapped ingredient card
    setActiveTileId(ingId);
    schedule(() => setActiveTileId((prev) => (prev === ingId ? null : prev)), 180);

    // Pour / drop visual into the mixing cup
    const nextUid = layerUidRef.current++;
    setCupLayers((prev) => [...prev, { uid: nextUid, id: ingId }]);
    setPouringId(ingId);
    setPourKey((k) => k + 1);
    schedule(() => setPouringId((prev) => (prev === ingId ? null : prev)), 300);

    if (isStepCorrect) {
      soundFX.pop();
      setSparkleKey((k) => k + 1);
      setCustomerMood('waiting');
      if (nextStepIdx === 2) {
        setStatusNote('Pas banget! Tekan Sajikan!');
      } else {
        setStatusNote(null);
        // Starting Order #2, scramble tray after every correct tap for Rush Hour challenge!
        if (shuffleOnEveryTap) {
          // Guard the brief pre-shuffle window too, then lock for SHUFFLE_LOCK_MS right after scramble
          engageTrayLock(SHUFFLE_DELAY_MS + SHUFFLE_LOCK_MS);
          schedule(() => rotateTray(), SHUFFLE_DELAY_MS);
        }
      }
    } else {
      soundFX.errorBuzz();
      triggerShake();
      setStreak(0);
      setCustomerMood('confused');
      // Mistake penalty synced to STAT_BALANCE (-1s in rush mode)
      if (MISTAKE_PENALTY_SEC > 0) {
        setTimeLeft((s) => Math.max(0, s - MISTAKE_PENALTY_SEC));
        setPenaltyFlash(true);
        schedule(() => setPenaltyFlash(false), 450);
      }
      setStatusNote(
        `Salah bahan (-${MISTAKE_PENALTY_SEC}d)! Harusnya ${expectedStep}. Tekan Ulangi!`
      );
    }
  };

  const handleResetCup = () => {
    if (done || servingAnim || cupLayers.length === 0) return;
    soundFX.tap();
    setCupLayers([]);
    setPouringId(null);
    setCustomerMood('waiting');
    setStatusNote(null);
  };

  const handleServe = () => {
    if (done || servingAnim || cupLayers.length < 3) return;

    if (!isExactRecipe) {
      soundFX.errorBuzz();
      triggerShake();
      setCustomerMood('confused');
      setStatusNote('Urutan bahan belum cocok! Tekan Buang / Ulangi.');
      return;
    }

    const nextServed = served + 1;
    const nextStreak = streak + 1;
    const nextEval = evaluateBaristaShift(nextServed, job.pay);

    setServingAnim(true);
    setCustomerMood('happy');
    setStatusNote(null);
    setSparkleKey((k) => k + 1);
    setServed(nextServed);
    setStreak(nextStreak);
    setFloatingTipText(
      nextStreak >= 3
        ? `+${formatRpShort(nextEval.tipPerCup)} · Kombo x${nextStreak}!`
        : `+${formatRpShort(nextEval.tipPerCup)} Tip!`
    );
    soundFX.coin();

    schedule(() => {
      setFloatingTipText(null);
      setServingAnim(false);
      setOrderNumber((n) => n + 1);
      setCurrentOrder((prev) => pickNextOrder(prev.name));
      setCupLayers([]);
      setCustomerMood('waiting');
      // Always rotate/shuffle ingredient positions for the next order
      rotateTray();
    }, 560);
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
        {/* Header */}
        <div className="sak-mg-header flex items-center justify-between px-4 py-3 bg-[#4A2E1B] text-[#FFF7E8]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="sak-mg-header-icon w-8 h-8 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/40 flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4 text-[#FFD07A]" />
            </div>
            <h2 className="font-display font-bold text-sm truncate">Shift: {job.name}</h2>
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
                {served} Gelas Tersaji!
              </h3>
              <p className="text-[11px] font-semibold text-[#7A543E]">
                Jam sibuk {SHIFT_SECONDS} detik · Baki Acak & Penalti -2d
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
                  <div className="text-[9px] opacity-85">{t.range} gelas</div>
                </div>
              ))}
            </div>
          </div>

          <div className="sak-mg-result-col space-y-3">
            {/* Itemized Salary Evaluation Receipt */}
            <div className="p-3 rounded-xl bg-[#FFFDF8] border-2 border-[#4A2E1B]/15 text-left space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#6D4832]">
                <span>{served === 0 ? 'Gaji Shift Sepi (50%)' : 'Gaji Pokok Shift'}</span>
                <span className="font-bold tabular-nums">{formatRpShort(result.basePay)}</span>
              </div>
              <div className="flex items-center justify-between text-[#3E7A50]">
                <span>
                  Bonus Tip ({served} × {formatRpShort(result.tipPerCup)})
                </span>
                <span className="font-bold tabular-nums">+{formatRpShort(result.bonusPay)}</span>
              </div>
              <div className="pt-1.5 border-t border-dashed border-[#4A2E1B]/20 flex items-center justify-between text-[#4A2E1B] font-display font-bold text-sm">
                <span>Total Gaji Diterima</span>
                <span className="text-[#C96B36] tabular-nums">{formatRpShort(result.totalPay)}</span>
              </div>
              {result.moodBonus > 0 && (
                <p className="text-[11px] font-semibold text-[#4E7A5B] pt-0.5">
                  Bonus Mood Pelanggan Puas: +{result.moodBonus} Mood
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onFinish({
                  grade: result.storeGrade,
                  scoreLabel: `${served} gelas (Nilai ${result.rank})`,
                  customTotalPay: result.totalPay,
                  customBonusPay: result.bonusPay,
                  customMoodBonus: result.moodBonus,
                })
              }
              className="sak-mg-cta-btn w-full py-3 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#DF7618] hover:brightness-105 active:scale-[0.98] text-white font-display font-bold text-sm shadow-md flex items-center justify-center gap-1.5 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              Ambil {formatRpShort(result.totalPay)} & Lanjutkan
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
          1. AREA ATAS: HEADER COKELAT TUA + COUNTER GELAS + TIMER PILL ORANYE + BATAL
         ==================================================================== */}
      <div className="bg-[#4A2E1B] text-[#FFF7E8] border-b-2 border-[#351E10] shrink-0">
        <div className="sak-mg-header flex items-center justify-between gap-1.5 px-3 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="sak-mg-header-icon w-8 h-8 rounded-xl bg-[#F5A623]/20 border border-[#F5A623]/45 flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4 text-[#FFD07A]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-[12.5px] sm:text-sm leading-tight truncate">
                Shift: {job.name}
              </h2>
              <p className="text-[10px] text-[#EBD6BC] leading-tight truncate tabular-nums">
                {served} gelas · Estimasi {formatRpShort(liveEval.totalPay)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`relative flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums shadow-sm transition-colors ${
                penaltyFlash || timeLeft <= 10
                  ? 'bg-[#D95C4C] text-white animate-pulse'
                  : 'bg-[#F5A623] text-[#3B2110]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{timeLeft}d</span>
              {penaltyFlash && (
                <span className="ml-0.5 text-[10px] font-extrabold text-[#FFE5E0]">
                  -{MISTAKE_PENALTY_SEC}d
                </span>
              )}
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
            className={`h-full transition-all duration-700 linear ${
              timeLeft <= 10 ? 'bg-[#E55B4B]' : timeLeft <= 18 ? 'bg-[#F5A623]' : 'bg-[#69B578]'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      {/* Scrollable interior only if screen is extraordinarily short, normally fits 100% */}
      <div className="sak-mg-split-body flex-1 overflow-y-auto cozy-scroll">
        <div className="sak-mg-split-left">
          {/* ====================================================================
              ADEGAN MEJA KAFE: PELANGGAN CHIBI + BALON PESANAN 3 LANGKAH
             ==================================================================== */}
          <div className="sak-mg-scene-top relative px-3 pt-2.5 pb-1.5 bg-gradient-to-b from-[#F9ECDA] via-[#F5E2C4] to-[#EED4AC] border-b-2 border-[#B9824D]/40 overflow-hidden">
            {/* Subtle cozy café wall decor: warm hanging lamp glow + shelf strip */}
            <div className="pointer-events-none absolute -top-6 right-8 w-28 h-28 rounded-full bg-[#FFD27D]/25 blur-xl" />
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-2 bg-[#4A2E1B]/5" />

            <div className="relative flex items-end gap-2">
              {/* Chibi Customer */}
              <div className="sak-mg-avatar-wrap flex flex-col items-center shrink-0">
                <ChibiCustomerAvatar
                  archetype={currentOrder.archetype}
                  mood={customerMood}
                />
                <span className="-mt-1 px-2 py-0.5 rounded-full bg-[#4A2E1B] text-[#FFF7E8] text-[9.5px] font-bold tracking-wide shadow-sm">
                  {currentOrder.customerLabel}
                </span>
              </div>

              {/* Order Speech Bubble */}
              <div className="sak-mg-order-bubble relative flex-1 min-w-0 mb-1.5 bg-[#FFFDF8] border-2 border-[#4A2E1B] rounded-2xl p-2.5 shadow-sm">
                {/* Speech bubble tail pointing left to customer */}
                <div
                  className="absolute -left-[8px] bottom-5 w-3.5 h-3.5 bg-[#FFFDF8] border-l-2 border-b-2 border-[#4A2E1B] rotate-45"
                  aria-hidden="true"
                />

                {/* Order title + endless order badge (#1, #2...) + combo streak */}
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <p className="font-display font-bold text-[13px] sm:text-sm text-[#4A2E1B] leading-tight truncate">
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

                {/* 3 Recipe Steps with Ingredient PNG thumbnails + Green Checkmark */}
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
                        {/* Step number / green checkmark badge */}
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
                        <span className="text-[9.5px] font-bold text-[#4A2E1B] leading-tight text-center mt-0.5 whitespace-nowrap">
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
              2. AREA TENGAH: MEJA KAYU & GELAS MERACIK INTERAKTIF + BUANG/ULANGI
             ==================================================================== */}
          <div className="sak-mg-scene-counter relative px-3.5 pt-2 pb-2.5 bg-gradient-to-b from-[#C78F59] via-[#B47944] to-[#965E2E] border-b-[3px] border-[#4A2E1B]">
            {/* Subtle wood-grain horizontal lines */}
            <div className="pointer-events-none absolute inset-x-0 top-3 h-[1px] bg-[#6E401C]/20" />
            <div className="pointer-events-none absolute inset-x-0 bottom-4 h-[1px] bg-[#5E3517]/25" />

            {/* Status feedback pill floating softly above counter */}
            <div className="h-5 flex items-center justify-center mb-0.5">
              {statusNote ? (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shadow-xs ${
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
                    ? `Jam Sibuk: posisi bahan berputar tiap klik · salah -${MISTAKE_PENALTY_SEC}d!`
                    : cupLayers.length === 0
                      ? `Tap bahan sesuai urutan resep (salah -${MISTAKE_PENALTY_SEC}d)!`
                      : `Bahan di gelas: ${cupLayers.length}/3`}
                </span>
              )}
            </div>

            <div className="relative flex items-center justify-center">
              {/* Center Mixing Cup */}
              <InteractiveBaristaCup
                layers={cupLayers}
                pouringId={pouringId}
                pourKey={pourKey}
                shaking={shaking}
                servedCelebrate={servingAnim}
                sparkleBurstKey={sparkleKey}
                floatingTipText={floatingTipText}
              />

              {/* Compact "Buang / Ulangi" button positioned cleanly to the right of the cup */}
              <button
                type="button"
                onClick={handleResetCup}
                disabled={cupLayers.length === 0 || servingAnim}
                className={`absolute right-0 bottom-2 flex flex-col items-center justify-center gap-0.5 px-2.5 py-2 rounded-xl border-2 text-[10px] font-bold transition-all active:scale-95 ${
                  cupLayers.length === 0 || servingAnim
                    ? 'bg-[#7A4B28]/45 border-[#4A2E1B]/30 text-[#F5E2C4]/50 cursor-not-allowed'
                    : hasMistake
                      ? 'bg-[#D95C4C] hover:bg-[#C44B3B] border-[#FFF7E8] text-white shadow-md animate-pulse'
                      : 'bg-[#FFF7E8] hover:bg-[#FCE8C8] border-[#4A2E1B] text-[#4A2E1B] shadow-sm'
                }`}
                title="Buang racikan & ulangi dari awal"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="leading-none">Buang /</span>
                <span className="leading-none">Ulangi</span>
              </button>
            </div>
          </div>
        </div>

        {/* ====================================================================
            3. AREA BAWAH (KANAN SAAT LANDSCAPE): NAMPAN KAYU 3x2 + TOMBOL SAJIKAN + LEWATI CEPAT
           ==================================================================== */}
        <div className="sak-mg-split-right p-3 space-y-2.5 bg-[#FBF4E7]">
          {/* Wooden Ingredient Tray (Grid 3x2 with rotating/shuffling positions!) */}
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
                const isCupDisabled = cupLayers.length >= 3 || servingAnim;
                const isDisabled = isCupDisabled || trayLocked;
                return (
                  <button
                    key={ing.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleTapIngredient(ing.id)}
                    className={`sak-mg-tray-btn group relative flex flex-col items-center justify-center rounded-xl py-2 px-1.5 border-2 transition-all duration-150 ${
                      isTapped
                        ? 'scale-105 bg-[#FFF4D6] border-[#F5A623] ring-2 ring-[#F5A623]/60 shadow-md'
                        : isCupDisabled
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
                    <span className="mt-1 text-[10.5px] font-bold text-[#4A2E1B] leading-tight whitespace-nowrap">
                      {ing.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Glowing Golden-Orange "Sajikan!" CTA Button */}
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
                ? 'Menyajikan...'
                : isExactRecipe
                  ? 'Sajikan!'
                  : isOrderComplete && hasMistake
                    ? 'Resep Kurang Pas — Tekan Ulangi'
                    : `Sajikan! (${cupLayers.length}/3 bahan)`}
            </span>
          </button>

          {/* Skip Button at Bottom */}
          <button
            type="button"
            onClick={onSkip}
            className="sak-mg-skip-btn w-full py-1 text-[11px] font-semibold text-[#8B654E] hover:text-[#4A2E1B] flex items-center justify-center gap-1 transition-colors"
          >
            <FastForward className="w-3.5 h-3.5" />
            Lewati Cepat (Gaji Pokok {formatRpShort(job.pay)})
          </button>
        </div>
      </div>
    </div>
  );
}
