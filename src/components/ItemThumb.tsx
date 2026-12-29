import React, { useState } from 'react';
import { Gift, Package, UtensilsCrossed } from 'lucide-react';
import { PROGRESSION } from '../game/state/GameStore';

const SPECIAL_ITEM_IMAGES: Record<string, string> = {
  pakan_cupang: '/assets/items/pasar/pakan_cupang.png',
  sabun_ember: '/assets/items/pasar/sabun_ember.png',
  karpet_tenun: '/assets/items/pasar/karpet_tenun.png',
  tanaman_monstera: '/assets/items/pasar/tanaman_monstera.png',
};

const GIFT_IDS = new Set([
  'cemilan_gorengan',
  'kopi_hitam_botol',
  'teh_tarik_botol',
  'kopi_sachet',
  'snack_sehat',
  'cokelat_klasik',
  'matcha_latte_botol',
  'kue_artisan',
  'kopi_arabika',
  'tumbler_outdoor',
  'pulpen_sticky',
  'buku_catatan',
  'buku_bisnis',
  'tanaman_hias',
  'buket_bunga_kering',
]);

export function resolveItemImageUrl(itemId: string, explicitUrl?: string): string | null {
  if (explicitUrl) return explicitUrl;
  const shopItem = PROGRESSION.shopItems.find((i) => i.id === itemId);
  if (shopItem?.imageUrl) return shopItem.imageUrl;
  if (SPECIAL_ITEM_IMAGES[itemId]) return SPECIAL_ITEM_IMAGES[itemId];
  if (GIFT_IDS.has(itemId) || shopItem?.category === 'hadiah') {
    return `/assets/items/gifts/${itemId}.png`;
  }
  if (
    itemId.startsWith('bahan_') ||
    shopItem?.category === 'makanan' ||
    shopItem?.category === 'minuman'
  ) {
    return `/assets/items/food/${itemId}.png`;
  }
  return null;
}

interface ItemThumbProps {
  itemId: string;
  name?: string;
  imageUrl?: string;
  category?: string;
  sizeClass?: string;
  className?: string;
}

export const ItemThumb: React.FC<ItemThumbProps> = ({
  itemId,
  name,
  imageUrl,
  category,
  sizeClass = 'h-11 w-11',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (itemId === 'vitamin_klinik') {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl border border-[#9AD2BE] bg-[#E8F6F1] p-1.5 shadow-[0_1px_2px_rgba(37,99,85,0.12)] ${sizeClass} ${className}`}
        aria-label={name || 'Paket Vitamin & Elektrolit'}
      >
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          {/* Bottle cap */}
          <rect x="13" y="4" width="14" height="5" rx="2" fill="#2E7D6B" stroke="#1C4F43" strokeWidth="1.5" />
          {/* Bottle body */}
          <rect x="10" y="9" width="20" height="26" rx="5" fill="#FFFDF8" stroke="#1C4F43" strokeWidth="1.7" />
          {/* Electrolyte label band */}
          <rect x="11.5" y="15" width="17" height="13" rx="2" fill="#3E8E7E" />
          {/* Clinic cross */}
          <rect x="18.3" y="17.5" width="3.4" height="8" rx="0.8" fill="#FFFDF8" />
          <rect x="16" y="19.8" width="8" height="3.4" rx="0.8" fill="#FFFDF8" />
          {/* Accent vitamin capsule */}
          <rect
            x="24"
            y="25"
            width="10"
            height="5.5"
            rx="2.75"
            transform="rotate(-28 29 27.75)"
            fill="#F59E0B"
            stroke="#78350F"
            strokeWidth="1.2"
          />
        </svg>
      </div>
    );
  }

  const src = resolveItemImageUrl(itemId, imageUrl);

  if (src && !failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl border border-[#DFCBB3] bg-[#FFF8EC] p-1 shadow-[0_1px_2px_rgba(92,68,48,0.08)] ${sizeClass} ${className}`}
      >
        <img
          src={src}
          alt={name || itemId}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain drop-shadow-[0_1px_1px_rgba(61,44,30,0.16)]"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl border border-[#DFCBB3] bg-[#FFF4E0] text-[#9A5B2F] ${sizeClass} ${className}`}
    >
      {category === 'hadiah' ? (
        <Gift className="h-5 w-5" />
      ) : category === 'makanan' || category === 'minuman' ? (
        <UtensilsCrossed className="h-5 w-5" />
      ) : (
        <Package className="h-5 w-5" />
      )}
    </div>
  );
};
