import type Phaser from 'phaser';
import type { CharacterAppearance, Gender, HairStyleId, OutfitId } from '../types';
import type { CardinalDir } from './WalksheetLoader';

export type PaperDollOutfitId =
  | 'flannel_merah'
  | 'kaos_navy'
  | 'hoodie_biru'
  | 'varsity_olive'
  | 'jaket_denim'
  | 'gamis_pink'
  | 'tunik_sage'
  | 'cardigan_rok'
  | 'sweater_mustard'
  | 'kaos_peach_jeans'
  | 'rajut_lavender_kulot'
  | 'kemeja_kuning_navy'
  | 'hoodie_biru_cargo'
  | 'kaos_garis_overall_denim'
  | 'vest_rajut_sage_chino'
  | 'blus_kuning_overall_denim'
  | 'hoodie_pink_jogger'
  | 'kardigan_kelinci_lilac'
  | 'kardigan_sage_rok_krem'
  | 'pinafore_beruang_coklat'
  | 'sailor_stroberi_pink';

export type PaperDollHairId =
  | 'kasual_acak'
  | 'cepak_rapi'
  | 'two_block'
  | 'bergelombang'
  | 'bob_pendek'
  | 'kuncir_kuda'
  | 'panjang_gelombang'
  | 'hijab_pashmina'
  | 'wolfcut'
  | 'belah_tengah'
  | 'cepol_dua'
  | 'kepang_samping'
  | 'kuncir_dua';

export type ItemGenderScope = 'cowok' | 'cewek' | 'unisex';

export interface PaperDollOutfitDef {
  id: PaperDollOutfitId;
  label: string;
  url: string;
  gender: ItemGenderScope;
  tag?: string;
  starter?: boolean;
  source?: 'starter' | 'pasar' | 'online';
  price?: number;
}

export interface PaperDollHairDef {
  id: PaperDollHairId;
  label: string;
  url: string;
  gender: ItemGenderScope;
  isHijab?: boolean;
}

export interface HairColorSwatch {
  hex: string;
  label: string;
}

export const PAPER_DOLL_COLS = 4;
export const PAPER_DOLL_ROWS = 3;
export const PAPER_DOLL_BAKED_ROWS = 5; // Rows 0..2 = walk/idle, Row 3 = sitting upper (12..14) + sleeping (15), Row 4 = sitting lower legs (16..18)
export const PAPER_DOLL_SIT_UPPER_RATIO = 0.74; // Upper body sitting slice (0% -> 74% overlaps leg top seamlessly)
export const PAPER_DOLL_SIT_LOWER_START_RATIO = 0.7; // Lower legs sitting slice (70% -> 100% shifted forward under desk)
export const PAPER_DOLL_SIT_VISIBLE_RATIO = PAPER_DOLL_SIT_UPPER_RATIO;
export const PAPER_DOLL_PHASER_FRAME_SIZE = 192;

export function getPaperDollTextureKeys(
  keyPrefix: string,
  appearance: CharacterAppearance
): { baseKey: string; outfitKey: string; hairKey: string } {
  const norm = normalizePlayerAppearance(appearance);
  const colorSlug = norm.hairColor.replace('#', '').toLowerCase();
  return {
    baseKey: `${keyPrefix}_pd_base_${norm.gender}`,
    outfitKey: `${keyPrefix}_pd_outfit_${norm.outfit}`,
    hairKey: `${keyPrefix}_pd_hair_${norm.hairStyle}_${colorSlug}`,
  };
}

export const PAPER_DOLL_BASE_SPRITES: Record<Gender, string> = {
  cowok: '/sprites/base_cowok.png',
  cewek: '/sprites/base_cewek.png',
};

export const PAPER_DOLL_OUTFITS: PaperDollOutfitDef[] = [
  // === A. Baju Bawaan / Gratis di Awal (5 Outfit) ===
  {
    id: 'jaket_denim',
    label: 'Jaket Denim',
    url: '/sprites/outfit_unisex_jaket_denim.png',
    gender: 'unisex',
    tag: 'Unisex',
    starter: true,
    source: 'starter',
    price: 0,
  },
  {
    id: 'hoodie_biru',
    label: 'Hoodie Biru',
    url: '/sprites/outfit_cowok_hoodie_biru.png',
    gender: 'cowok',
    starter: true,
    source: 'starter',
    price: 0,
  },
  {
    id: 'kaos_navy',
    label: 'Kaus Navy',
    url: '/sprites/outfit_cowok_kaos_navy.png',
    gender: 'cowok',
    starter: true,
    source: 'starter',
    price: 0,
  },
  {
    id: 'cardigan_rok',
    label: 'Cardigan & Rok',
    url: '/sprites/outfit_cewek_hijab_cardigan_rok.png',
    gender: 'cewek',
    starter: true,
    source: 'starter',
    price: 0,
  },
  {
    id: 'kaos_peach_jeans',
    label: 'Kaus Peach & Jeans',
    url: '/sprites/outfit_cewek_kaos_peach_jeans.png',
    gender: 'cewek',
    starter: true,
    source: 'starter',
    price: 0,
  },

  // === B. Pasar — Penjual Baju & Daster Teh Nining (6 Outfit, 06:00–17:00) ===
  {
    id: 'tunik_sage',
    label: 'Tunik Sage Adem',
    url: '/sprites/outfit_cewek_hijab_tunik_sage.png',
    gender: 'cewek',
    starter: false,
    source: 'pasar',
    price: 115000,
  },
  {
    id: 'sweater_mustard',
    label: 'Sweater Mustard Hangat',
    url: '/sprites/outfit_cewek_hijab_sweater_mustard.png',
    gender: 'cewek',
    starter: false,
    source: 'pasar',
    price: 130000,
  },
  {
    id: 'flannel_merah',
    label: 'Flannel Merah Kasual',
    url: '/sprites/outfit_cowok_flannel_merah.png',
    gender: 'cowok',
    starter: false,
    source: 'pasar',
    price: 140000,
  },
  {
    id: 'kemeja_kuning_navy',
    label: 'Kemeja Kuning & Navy',
    url: '/sprites/outfit_cewek_kemeja_kuning_navy.png',
    gender: 'cewek',
    starter: false,
    source: 'pasar',
    price: 145000,
  },
  {
    id: 'rajut_lavender_kulot',
    label: 'Rajut Lavender & Kulot',
    url: '/sprites/outfit_cewek_rajut_lavender_kulot.png',
    gender: 'cewek',
    starter: false,
    source: 'pasar',
    price: 175000,
  },
  {
    id: 'gamis_pink',
    label: 'Gamis Dusty Pink',
    url: '/sprites/outfit_cewek_hijab_gamis_pink.png',
    gender: 'cewek',
    starter: false,
    source: 'pasar',
    price: 210000,
  },

  // === C. Toko Online di HP (10 Outfit, +Ongkir Rp12.000, tiba besok pagi) ===
  {
    id: 'varsity_olive',
    label: 'Jaket Varsity Olive',
    url: '/sprites/outfit_varsity_olive.png',
    gender: 'unisex',
    tag: 'Unisex',
    starter: false,
    source: 'online',
    price: 245000,
  },
  {
    id: 'hoodie_biru_cargo',
    label: 'Hoodie Street & Cargo',
    url: '/sprites/outfit_cowok_hoodie_biru_cargo.png',
    gender: 'cowok',
    starter: false,
    source: 'online',
    price: 260000,
  },
  {
    id: 'hoodie_pink_jogger',
    label: 'Cropped Hoodie Pink & Jogger',
    url: '/sprites/outfit_cewek_hoodie_pink_jogger.png',
    gender: 'cewek',
    starter: false,
    source: 'online',
    price: 265000,
  },
  {
    id: 'kaos_garis_overall_denim',
    label: 'Kaos Garis & Overall Denim',
    url: '/sprites/outfit_cowok_kaos_garis_overall_denim.png',
    gender: 'cowok',
    starter: false,
    source: 'online',
    price: 275000,
  },
  {
    id: 'blus_kuning_overall_denim',
    label: 'Blus Gingham & Overall Denim',
    url: '/sprites/outfit_cewek_blus_kuning_overall_denim.png',
    gender: 'cewek',
    starter: false,
    source: 'online',
    price: 285000,
  },
  {
    id: 'kardigan_sage_rok_krem',
    label: 'Kardigan Sage & Rok Lipit',
    url: '/sprites/outfit_cewek_kardigan_sage_rok_krem.png',
    gender: 'cewek',
    starter: false,
    source: 'online',
    price: 295000,
  },
  {
    id: 'vest_rajut_sage_chino',
    label: 'Vest Rajut Sage & Chino',
    url: '/sprites/outfit_cowok_vest_rajut_sage_chino.png',
    gender: 'cowok',
    starter: false,
    source: 'online',
    price: 310000,
  },
  {
    id: 'pinafore_beruang_coklat',
    label: 'Pinafore Beruang Coklat',
    url: '/sprites/outfit_cewek_pinafore_beruang_coklat.png',
    gender: 'cewek',
    starter: false,
    source: 'online',
    price: 360000,
  },
  {
    id: 'sailor_stroberi_pink',
    label: 'Sailor Stroberi Pink',
    url: '/sprites/outfit_cewek_sailor_stroberi_pink.png',
    gender: 'cewek',
    starter: false,
    source: 'online',
    price: 385000,
  },
  {
    id: 'kardigan_kelinci_lilac',
    label: 'Kardigan Kelinci Lilac',
    url: '/sprites/outfit_cewek_kardigan_kelinci_lilac.png',
    gender: 'cewek',
    starter: false,
    source: 'online',
    price: 410000,
  },
];

export const PAPER_DOLL_HAIRS: PaperDollHairDef[] = [
  // Cowok & Unisex
  {
    id: 'kasual_acak',
    label: 'Kasual Acak',
    url: '/sprites/hair_kasual_acak_tint.png',
    gender: 'cowok',
  },
  {
    id: 'cepak_rapi',
    label: 'Cepak Rapi',
    url: '/sprites/hair_cepak_cowok_tint.png',
    gender: 'cowok',
  },
  {
    id: 'two_block',
    label: 'Two Block',
    url: '/sprites/hair_twoblock_cowok_tint.png',
    gender: 'cowok',
  },
  {
    id: 'wolfcut',
    label: 'Wolfcut',
    url: '/sprites/hair_wolfcut_cowok_tint.png',
    gender: 'cowok',
  },
  {
    id: 'belah_tengah',
    label: 'Belah Tengah',
    url: '/sprites/hair_belah_tengah_cowok_tint.png',
    gender: 'cowok',
  },
  {
    id: 'bergelombang',
    label: 'Bergelombang',
    url: '/sprites/hair_bergelombang_hitam_tint.png',
    gender: 'unisex',
  },
  // Cewek
  {
    id: 'bob_pendek',
    label: 'Bob Pendek',
    url: '/sprites/hair_bob_cewek_tint.png',
    gender: 'cewek',
  },
  {
    id: 'kuncir_kuda',
    label: 'Kuncir Kuda',
    url: '/sprites/hair_kuncir_kuda_cewek_tint.png',
    gender: 'cewek',
  },
  {
    id: 'kuncir_dua',
    label: 'Kuncir Dua',
    url: '/sprites/hair_kuncir_dua_cewek_tint.png',
    gender: 'cewek',
  },
  {
    id: 'cepol_dua',
    label: 'Cepol Dua',
    url: '/sprites/hair_cepol_dua_cewek_tint.png',
    gender: 'cewek',
  },
  {
    id: 'kepang_samping',
    label: 'Kepang Samping',
    url: '/sprites/hair_kepang_samping_cewek_tint.png',
    gender: 'cewek',
  },
  {
    id: 'panjang_gelombang',
    label: 'Panjang Gelombang',
    url: '/sprites/hair_panjang_gelombang_cewek_tint.png',
    gender: 'cewek',
  },
  {
    id: 'hijab_pashmina',
    label: 'Hijab Pashmina',
    url: '/sprites/hijab_pashmina_cream_tint.png',
    gender: 'cewek',
    isHijab: true,
  },
];

export const PAPER_DOLL_HAIR_COLORS: HairColorSwatch[] = [
  { hex: '#2B2625', label: 'Hitam' },
  { hex: '#5A3E2B', label: 'Cokelat Tua' },
  { hex: '#8D5B3C', label: 'Cokelat Muda' },
  { hex: '#D8B168', label: 'Pirang' },
  { hex: '#7A2E3A', label: 'Merah Maroon' },
  { hex: '#8E949E', label: 'Abu-abu' },
  { hex: '#2C3E5B', label: 'Navy' },
  { hex: '#EEDCC6', label: 'Cream Pastel' },
  { hex: '#D8A3A8', label: 'Dusty Pink' },
  { hex: '#9EB39C', label: 'Sage' },
];

export const ALL_PAPER_DOLL_OUTFIT_IDS: PaperDollOutfitId[] = PAPER_DOLL_OUTFITS.map((o) => o.id);
export const STARTER_PAPER_DOLL_OUTFIT_IDS: PaperDollOutfitId[] = PAPER_DOLL_OUTFITS.filter(
  (o) => o.starter
).map((o) => o.id);

const OUTFIT_BY_ID = new Map<string, PaperDollOutfitDef>(
  PAPER_DOLL_OUTFITS.map((item) => [item.id, item])
);
const HAIR_BY_ID = new Map<string, PaperDollHairDef>(
  PAPER_DOLL_HAIRS.map((item) => [item.id, item])
);

const LEGACY_OUTFIT_MAP: Record<string, PaperDollOutfitId> = {
  kaos_santai: 'kaos_navy',
  jaket_terbuka: 'hoodie_biru',
  hoodie: 'hoodie_biru',
  sweater_pastel: 'sweater_mustard',
  cardigan_blus: 'cardigan_rok',
  kemeja_kuliah: 'kemeja_kuning_navy',
  jaket_outdoor: 'varsity_olive',
  smart_polo: 'flannel_merah',
  blazer_modis: 'jaket_denim',
  sporty_lari: 'kaos_navy',
};

const LEGACY_HAIR_MAP: Record<string, PaperDollHairId> = {
  cepak: 'cepak_rapi',
  berantakan: 'kasual_acak',
  gondrong: 'bergelombang',
  bob: 'bob_pendek',
  panjang: 'panjang_gelombang',
  ponytail: 'kuncir_kuda',
  hijab: 'hijab_pashmina',
};

export function resolvePaperDollOutfitId(outfitId: OutfitId | string, gender: Gender): PaperDollOutfitId {
  if (OUTFIT_BY_ID.has(outfitId)) return outfitId as PaperDollOutfitId;
  const mapped = LEGACY_OUTFIT_MAP[outfitId];
  if (mapped && OUTFIT_BY_ID.has(mapped)) return mapped;
  return gender === 'cewek' ? 'cardigan_rok' : 'hoodie_biru';
}

export function resolvePaperDollHairId(hairId: HairStyleId | string, gender: Gender): PaperDollHairId {
  if (HAIR_BY_ID.has(hairId)) return hairId as PaperDollHairId;
  const mapped = LEGACY_HAIR_MAP[hairId];
  if (mapped && HAIR_BY_ID.has(mapped)) return mapped;
  return gender === 'cewek' ? 'bob_pendek' : 'kasual_acak';
}

export function getPaperDollOutfitDef(outfitId: OutfitId | string, gender: Gender): PaperDollOutfitDef {
  const resolved = resolvePaperDollOutfitId(outfitId, gender);
  return OUTFIT_BY_ID.get(resolved) || PAPER_DOLL_OUTFITS[2];
}

export function getPaperDollHairDef(hairId: HairStyleId | string, gender: Gender): PaperDollHairDef {
  const resolved = resolvePaperDollHairId(hairId, gender);
  return HAIR_BY_ID.get(resolved) || PAPER_DOLL_HAIRS[0];
}

export function getOutfitsForGender(gender: Gender): PaperDollOutfitDef[] {
  return PAPER_DOLL_OUTFITS.filter((item) => item.gender === gender || item.gender === 'unisex');
}

export function getHairsForGender(gender: Gender): PaperDollHairDef[] {
  return PAPER_DOLL_HAIRS.filter((item) => item.gender === gender || item.gender === 'unisex');
}

export function normalizePlayerAppearance(appearance: CharacterAppearance): CharacterAppearance {
  const gender: Gender = appearance.gender === 'cewek' ? 'cewek' : 'cowok';
  const hairStyle = resolvePaperDollHairId(appearance.hairStyle, gender);
  const outfit = resolvePaperDollOutfitId(appearance.outfit, gender);
  const validColor = PAPER_DOLL_HAIR_COLORS.some(
    (c) => c.hex.toLowerCase() === (appearance.hairColor || '').toLowerCase()
  );
  const hairColor = validColor
    ? appearance.hairColor
    : hairStyle === 'hijab_pashmina'
      ? '#EEDCC6'
      : '#5A3E2B';

  return {
    ...appearance,
    gender,
    hairStyle,
    hairColor,
    outfit,
    useCustomSprite: false,
  };
}

export function getAppearanceSpriteUrls(appearance: CharacterAppearance): {
  baseUrl: string;
  outfitUrl: string;
  hairUrl: string;
  hairColor: string;
} {
  const norm = normalizePlayerAppearance(appearance);
  return {
    baseUrl: PAPER_DOLL_BASE_SPRITES[norm.gender],
    outfitUrl: getPaperDollOutfitDef(norm.outfit, norm.gender).url,
    hairUrl: getPaperDollHairDef(norm.hairStyle, norm.gender).url,
    hairColor: norm.hairColor,
  };
}

// ============================================================================
// IMAGE PRELOADING & CACHE (Zero-flicker sprite swapping)
// ============================================================================
const imageCache = new Map<string, HTMLImageElement>();
const inflightImages = new Map<string, Promise<HTMLImageElement | null>>();

export function getCachedSpriteImage(url: string): HTMLImageElement | null {
  const img = imageCache.get(url);
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

export function loadSpriteImage(url: string): Promise<HTMLImageElement | null> {
  const cached = getCachedSpriteImage(url);
  if (cached) return Promise.resolve(cached);

  let inflight = inflightImages.get(url);
  if (!inflight) {
    inflight = new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCache.set(url, img);
        inflightImages.delete(url);
        resolve(img);
      };
      img.onerror = (err) => {
        console.warn(`Gagal memuat sprite paper-doll: ${url}`, err);
        inflightImages.delete(url);
        resolve(null);
      };
      img.src = url;
    });
    inflightImages.set(url, inflight);
  }
  return inflight;
}

export async function preloadAppearanceSprites(appearance: CharacterAppearance): Promise<{
  baseImg: HTMLImageElement;
  outfitImg: HTMLImageElement;
  hairImg: HTMLImageElement;
  hairColor: string;
} | null> {
  const { baseUrl, outfitUrl, hairUrl, hairColor } = getAppearanceSpriteUrls(appearance);
  const [baseImg, outfitImg, hairImg] = await Promise.all([
    loadSpriteImage(baseUrl),
    loadSpriteImage(outfitUrl),
    loadSpriteImage(hairUrl),
  ]);
  if (!baseImg || !outfitImg || !hairImg) return null;
  return { baseImg, outfitImg, hairImg, hairColor };
}

let allPreloadStarted = false;
export function preloadAllPaperDollSprites(): void {
  if (allPreloadStarted) return;
  allPreloadStarted = true;
  const urls = new Set<string>([
    PAPER_DOLL_BASE_SPRITES.cowok,
    PAPER_DOLL_BASE_SPRITES.cewek,
    ...PAPER_DOLL_OUTFITS.map((o) => o.url),
    ...PAPER_DOLL_HAIRS.map((h) => h.url),
  ]);
  urls.forEach((url) => {
    void loadSpriteImage(url);
  });
}

// ============================================================================
// OFFSCREEN HAIR/HIJAB TINTING (multiply + destination-in)
// ============================================================================
let sharedTintCanvas: HTMLCanvasElement | null = null;

function getSharedTintCanvas(w: number, h: number): HTMLCanvasElement {
  if (!sharedTintCanvas) {
    sharedTintCanvas = document.createElement('canvas');
  }
  if (sharedTintCanvas.width !== w || sharedTintCanvas.height !== h) {
    sharedTintCanvas.width = w;
    sharedTintCanvas.height = h;
  }
  return sharedTintCanvas;
}

/**
 * Renders a single sliced frame of a grayscale `_tint.png` sheet onto an offscreen canvas,
 * tints it cleanly with `multiply`, and re-masks alpha via `destination-in` so the
 * background remains 100% transparent and shading/lineart stay crisp.
 */
function renderTintedHairFrameOffscreen(
  hairImg: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  destW: number,
  destH: number,
  hexColor: string
): HTMLCanvasElement {
  const cw = Math.max(1, Math.round(destW));
  const ch = Math.max(1, Math.round(destH));
  const off = getSharedTintCanvas(cw, ch);
  const octx = off.getContext('2d')!;

  octx.clearRect(0, 0, cw, ch);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';

  // 1. Draw active grayscale hair/hijab slice
  octx.globalCompositeOperation = 'source-over';
  octx.drawImage(hairImg, sx, sy, sw, sh, 0, 0, cw, ch);

  // 2. Multiply chosen tint color onto grayscale shading
  octx.globalCompositeOperation = 'multiply';
  octx.fillStyle = hexColor;
  octx.fillRect(0, 0, cw, ch);

  // 3. Re-mask with original sprite alpha so background stays transparent & edges stay sharp
  octx.globalCompositeOperation = 'destination-in';
  octx.drawImage(hairImg, sx, sy, sw, sh, 0, 0, cw, ch);

  octx.globalCompositeOperation = 'source-over';
  return off;
}

/**
 * Draws peaceful closed sleeping eyes directly onto Layer 1 (Base Body, Row 0 Col 0)
 * AFTER drawing Base and BEFORE Layer 3 (Hair/Hijab) overlays on top:
 * - Covers both open eyeballs with soft skin-toned ellipses (#F6C8A8 blended into face tone)
 * - Strokes two gentle downward-curving dark-brown (#4A2E20) sleeping eyelid arcs.
 */
export function drawSleepingClosedEyesOverlay(
  ctx: CanvasRenderingContext2D,
  frameX: number,
  frameY: number,
  frameSize: number,
  gender: Gender
): void {
  const isGirl = gender === 'cewek';
  const leftCx = frameX + frameSize * (isGirl ? 0.4305 : 0.434);
  const rightCx = frameX + frameSize * (isGirl ? 0.5694 : 0.5642);
  const eyeCy = frameY + frameSize * (isGirl ? 0.289 : 0.2865);
  const coverRx = frameSize * (isGirl ? 0.05 : 0.042);
  const coverRy = frameSize * (isGirl ? 0.0405 : 0.036);
  const rimSkin = isGirl ? '#FDDEC2' : '#FCD0AD';

  ctx.save();

  // 1. Soft skin-colored ellipses (#F6C8A8 core feathered smoothly into base face tone)
  [leftCx, rightCx].forEach((ecx) => {
    const grad = ctx.createRadialGradient(ecx, eyeCy, coverRx * 0.18, ecx, eyeCy, coverRx);
    grad.addColorStop(0, '#F6C8A8');
    grad.addColorStop(0.62, isGirl ? '#FAD3B5' : '#F8CBA9');
    grad.addColorStop(1, rimSkin);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(ecx, eyeCy, coverRx, coverRy, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 2. Gentle downward-curving peaceful closed-eye strokes (#4A2E20 matching sprite outline)
  ctx.strokeStyle = '#4A2E20';
  ctx.lineWidth = Math.max(1.6, frameSize * 0.0135);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const arcHalfW = frameSize * (isGirl ? 0.033 : 0.029);
  const arcBaseY = eyeCy + frameSize * 0.004;
  const arcDipY = eyeCy + frameSize * (isGirl ? 0.02 : 0.018);

  [leftCx, rightCx].forEach((ecx, idx) => {
    ctx.beginPath();
    ctx.moveTo(ecx - arcHalfW, arcBaseY);
    ctx.quadraticCurveTo(ecx, arcDipY, ecx + arcHalfW, arcBaseY);
    ctx.stroke();

    // Subtle delicate outer lash hint for female base
    if (isGirl) {
      const side = idx === 0 ? -1 : 1;
      ctx.lineWidth = Math.max(1.2, frameSize * 0.0095);
      ctx.beginPath();
      ctx.moveTo(ecx + side * (arcHalfW * 0.85), arcBaseY + frameSize * 0.002);
      ctx.lineTo(ecx + side * (arcHalfW * 1.18), arcBaseY + frameSize * 0.006);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.6, frameSize * 0.0135);
    }
  });

  ctx.restore();
}

export interface PaperDollDrawOptions {
  isSitting?: boolean;
  isSleeping?: boolean;
  gender?: Gender;
}

/**
 * Draws the synchronized 3-layer Paper Doll frame (Base -> Outfit -> Tinted Hair/Hijab)
 * onto an HTMLCanvasElement (used in the Lemari Pakaian / CharacterCreator modal).
 * Supports bottom-28% canvas clipping for `isSitting` and closed-eyes overlay for `isSleeping`.
 */
export function drawPaperDollFrameToCanvas(
  canvas: HTMLCanvasElement,
  sprites: {
    baseImg: HTMLImageElement;
    outfitImg: HTMLImageElement;
    hairImg: HTMLImageElement;
    hairColor: string;
  },
  cardinalDir: CardinalDir,
  frameCol: number,
  showShadow = true,
  options?: PaperDollDrawOptions
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const isSitting = Boolean(options?.isSitting);
  const isSleeping = Boolean(options?.isSleeping);
  const gender: Gender = options?.gender || 'cowok';

  const row = isSleeping ? 0 : cardinalDir === 'down' ? 0 : cardinalDir === 'up' ? 2 : 1;
  const col = isSleeping || isSitting ? 0 : ((frameCol % PAPER_DOLL_COLS) + PAPER_DOLL_COLS) % PAPER_DOLL_COLS;
  const isMirrored = !isSleeping && cardinalDir === 'left';

  // Compute crisp 1:1 square destination fit inside the canvas
  const spriteSize = Math.min(w, h - Math.round(h * 0.04));
  const dx = Math.round((w - spriteSize) / 2);
  const sitOffsetPx = isSitting ? Math.round(spriteSize * 0.05) : 0;
  const dy = Math.round(h - spriteSize - h * 0.025) + sitOffsetPx;

  // Soft warm oval ground shadow directly beneath the sneakers (hidden when seated/sleeping)
  if (showShadow && !isSitting && !isSleeping) {
    const footY = dy + spriteSize * (276 / 288);
    ctx.save();
    ctx.fillStyle = 'rgba(74, 49, 35, 0.16)';
    ctx.beginPath();
    ctx.ellipse(w / 2, footY + spriteSize * 0.008, spriteSize * 0.23, spriteSize * 0.052, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(74, 49, 35, 0.14)';
    ctx.beginPath();
    ctx.ellipse(w / 2, footY + spriteSize * 0.004, spriteSize * 0.15, spriteSize * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const drawLayer = (
    targetCtx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    destX: number,
    destY: number,
    canvasW: number,
    tintHex?: string,
    afterBaseDraw?: (targetX: number) => void
  ) => {
    const frameW = img.naturalWidth / PAPER_DOLL_COLS;
    const frameH = img.naturalHeight / PAPER_DOLL_ROWS;
    const sx = col * frameW;
    const sy = row * frameH;

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = 'high';
    if (isMirrored) {
      targetCtx.translate(canvasW, 0);
      targetCtx.scale(-1, 1);
    }

    const targetX = isMirrored ? canvasW - destX - spriteSize : destX;
    if (tintHex) {
      const tinted = renderTintedHairFrameOffscreen(
        img,
        sx,
        sy,
        frameW,
        frameH,
        spriteSize,
        spriteSize,
        tintHex
      );
      targetCtx.drawImage(tinted, targetX, destY, spriteSize, spriteSize);
    } else {
      targetCtx.drawImage(img, sx, sy, frameW, frameH, targetX, destY, spriteSize, spriteSize);
      if (afterBaseDraw) {
        afterBaseDraw(targetX);
      }
    }
    targetCtx.restore();
  };

  if (isSitting) {
    // 2-Stage Split & Shift Sitting Pose:
    // Stage 1 — Lower Legs (70% -> 100%, Base -> Outfit only), shifted forward & lifted -5px
    // with soft dark seat/thigh shadow on top edge so legs bend naturally under the desk.
    const legShiftX =
      cardinalDir === 'right'
        ? Math.round(spriteSize * (9 / 112))
        : cardinalDir === 'left'
          ? -Math.round(spriteSize * (9 / 112))
          : 0;
    const legShiftY = -Math.round(spriteSize * (5 / 112));
    const lowerStartY = Math.round(spriteSize * PAPER_DOLL_SIT_LOWER_START_RATIO);

    const legOff = document.createElement('canvas');
    legOff.width = spriteSize;
    legOff.height = spriteSize;
    const lctx = legOff.getContext('2d')!;
    lctx.save();
    lctx.beginPath();
    lctx.rect(0, lowerStartY, spriteSize, spriteSize - lowerStartY);
    lctx.clip();
    drawLayer(lctx, sprites.baseImg, 0, 0, spriteSize);
    drawLayer(lctx, sprites.outfitImg, 0, 0, spriteSize);
    lctx.restore();

    // Subtle dark shadow across top edge of the lower legs (masked to opaque leg pixels via source-atop)
    lctx.save();
    lctx.globalCompositeOperation = 'source-atop';
    const shadowGrad = lctx.createLinearGradient(0, lowerStartY, 0, lowerStartY + spriteSize * 0.16);
    shadowGrad.addColorStop(0, 'rgba(36, 20, 11, 0.38)');
    shadowGrad.addColorStop(0.5, 'rgba(36, 20, 11, 0.14)');
    shadowGrad.addColorStop(1, 'rgba(36, 20, 11, 0)');
    lctx.fillStyle = shadowGrad;
    lctx.fillRect(0, lowerStartY, spriteSize, spriteSize - lowerStartY);
    lctx.restore();

    ctx.drawImage(legOff, dx + legShiftX, dy + legShiftY);

    // Stage 2 — Upper Body (0% -> 74%, Base -> Outfit -> Hair), drawn over leg tops with zero seam gap
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, dy + Math.round(spriteSize * PAPER_DOLL_SIT_UPPER_RATIO));
    ctx.clip();
    drawLayer(ctx, sprites.baseImg, dx, dy, w);
    drawLayer(ctx, sprites.outfitImg, dx, dy, w);
    drawLayer(ctx, sprites.hairImg, dx, dy, w, sprites.hairColor);
    ctx.restore();
    return;
  }

  ctx.save();
  // Layer 1: Base Body (+ closed eyes overlay when sleeping, strictly before Layer 3 hair/hijab)
  drawLayer(
    ctx,
    sprites.baseImg,
    dx,
    dy,
    w,
    undefined,
    isSleeping ? (tx) => drawSleepingClosedEyesOverlay(ctx, tx, dy, spriteSize, gender) : undefined
  );
  // Layer 2: Outfit
  drawLayer(ctx, sprites.outfitImg, dx, dy, w);
  // Layer 3: Tinted Hair / Hijab
  drawLayer(ctx, sprites.hairImg, dx, dy, w, sprites.hairColor);

  ctx.restore();
}

// ============================================================================
// PHASER 3-LAYER PAPER DOLL TEXTURE BAKER
// 4x5 grid (20 frames per layer):
//   Row 0 (0..3)   = Front walk/idle (Depan)
//   Row 1 (4..7)   = Side walk/idle (Samping Kanan; flipX for Kiri)
//   Row 2 (8..11)  = Back walk/idle (Belakang)
//   Row 3 (12..14) = Seated UPPER body (0% -> 74% height, Front/Side/Back)
//   Row 3 (15)     = Sleeping frame (Front idle + closed-eyes overlay on Layer 1 base)
//   Row 4 (16..18) = Seated LOWER legs (70% -> 100% height, Front/Side/Back, Base & Outfit only)
//                    with subtle top shadow for 2-stage Split & Shift sitting!
// ============================================================================
function buildScaledSheetCanvas(
  img: HTMLImageElement,
  options?: { tintHex?: string; sleepBaseGender?: Gender; skipLowerLegs?: boolean }
): HTMLCanvasElement {
  const fs = PAPER_DOLL_PHASER_FRAME_SIZE;
  const sheetW = fs * PAPER_DOLL_COLS;
  const sheetH = fs * PAPER_DOLL_BAKED_ROWS;
  const srcFrameW = img.naturalWidth / PAPER_DOLL_COLS;
  const srcFrameH = img.naturalHeight / PAPER_DOLL_ROWS;

  // Build source composite (full 4x3 sheet, offscreen-tinted if hair/hijab)
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = fs * PAPER_DOLL_COLS;
  srcCanvas.height = fs * PAPER_DOLL_ROWS;
  const sctx = srcCanvas.getContext('2d')!;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';

  sctx.globalCompositeOperation = 'source-over';
  sctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, srcCanvas.width, srcCanvas.height);

  if (options?.tintHex) {
    sctx.globalCompositeOperation = 'multiply';
    sctx.fillStyle = options.tintHex;
    sctx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);

    sctx.globalCompositeOperation = 'destination-in';
    sctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, srcCanvas.width, srcCanvas.height);
    sctx.globalCompositeOperation = 'source-over';
  }

  // Assemble final 4x5 Phaser sheet
  const canvas = document.createElement('canvas');
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Rows 0..2: Full standing/walking frames (0..11)
  ctx.drawImage(srcCanvas, 0, 0);

  // Row 3 cols 0..2 (frames 12, 13, 14): Seated UPPER body (0% -> 74%)
  // Overlaps shifted lower legs cleanly without any gap!
  const row3Y = fs * 3;
  const sitUpperH = Math.round(fs * PAPER_DOLL_SIT_UPPER_RATIO);
  for (let dirRow = 0; dirRow < 3; dirRow++) {
    const destX = dirRow * fs;
    ctx.save();
    ctx.beginPath();
    ctx.rect(destX, row3Y, fs, sitUpperH);
    ctx.clip();
    ctx.drawImage(srcCanvas, 0, dirRow * fs, fs, fs, destX, row3Y, fs, fs);
    ctx.restore();
  }

  // Row 3 col 3 (frame 15): Sleeping front idle (Row 0 Col 0)
  // On Layer 1 (base), draw peaceful closed-eyes overlay directly onto the base canvas
  // so Layer 3 (hair/hijab) naturally renders on top of it!
  const sleepX = 3 * fs;
  ctx.drawImage(srcCanvas, 0, 0, fs, fs, sleepX, row3Y, fs, fs);
  if (options?.sleepBaseGender && srcFrameW > 0 && srcFrameH > 0) {
    drawSleepingClosedEyesOverlay(ctx, sleepX, row3Y, fs, options.sleepBaseGender);
  }

  // Row 4 cols 0..2 (frames 16, 17, 18): Seated LOWER legs (70% -> 100%)
  // Baked for Base & Outfit layers with a soft dark shadow along the upper edge (source-atop)
  // so legs look naturally tucked beneath hips & chair cushion when shifted forward!
  if (!options?.skipLowerLegs) {
    const row4Y = fs * 4;
    const lowerStartY = Math.round(fs * PAPER_DOLL_SIT_LOWER_START_RATIO);
    const lowerH = fs - lowerStartY;
    const legCell = document.createElement('canvas');
    legCell.width = fs;
    legCell.height = fs;
    const lctx = legCell.getContext('2d')!;
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = 'high';

    for (let dirRow = 0; dirRow < 3; dirRow++) {
      lctx.clearRect(0, 0, fs, fs);
      lctx.save();
      lctx.beginPath();
      lctx.rect(0, lowerStartY, fs, lowerH);
      lctx.clip();
      lctx.drawImage(srcCanvas, 0, dirRow * fs, fs, fs, 0, 0, fs, fs);
      lctx.restore();

      // Subtle dark shadow on top edge of lower leg slice (only affects opaque leg pixels)
      lctx.save();
      lctx.globalCompositeOperation = 'source-atop';
      const shadowGrad = lctx.createLinearGradient(0, lowerStartY, 0, lowerStartY + fs * 0.16);
      shadowGrad.addColorStop(0, 'rgba(36, 20, 11, 0.38)');
      shadowGrad.addColorStop(0.5, 'rgba(36, 20, 11, 0.14)');
      shadowGrad.addColorStop(1, 'rgba(36, 20, 11, 0)');
      lctx.fillStyle = shadowGrad;
      lctx.fillRect(0, lowerStartY, fs, lowerH);
      lctx.restore();

      ctx.drawImage(legCell, dirRow * fs, row4Y);
    }
  }

  return canvas;
}

function registerSheetTexture(
  scene: Phaser.Scene,
  key: string,
  canvas: HTMLCanvasElement
): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const tex = scene.textures.addCanvas(key, canvas);
  if (!tex) return;
  for (let r = 0; r < PAPER_DOLL_BAKED_ROWS; r++) {
    for (let c = 0; c < PAPER_DOLL_COLS; c++) {
      tex.add(
        r * PAPER_DOLL_COLS + c,
        0,
        c * PAPER_DOLL_PHASER_FRAME_SIZE,
        r * PAPER_DOLL_PHASER_FRAME_SIZE,
        PAPER_DOLL_PHASER_FRAME_SIZE,
        PAPER_DOLL_PHASER_FRAME_SIZE
      );
    }
  }
}

export async function bakePaperDollPhaserTextures(
  scene: Phaser.Scene,
  keyPrefix: string,
  appearance: CharacterAppearance
): Promise<{ baseKey: string; outfitKey: string; hairKey: string } | null> {
  const loaded = await preloadAppearanceSprites(appearance);
  if (!loaded || !scene.sys || !scene.textures) return null;

  const norm = normalizePlayerAppearance(appearance);
  const { baseKey, outfitKey, hairKey } = getPaperDollTextureKeys(keyPrefix, norm);

  if (!scene.textures.exists(baseKey)) {
    registerSheetTexture(
      scene,
      baseKey,
      buildScaledSheetCanvas(loaded.baseImg, { sleepBaseGender: norm.gender })
    );
  }
  if (!scene.textures.exists(outfitKey)) {
    registerSheetTexture(scene, outfitKey, buildScaledSheetCanvas(loaded.outfitImg));
  }
  if (!scene.textures.exists(hairKey)) {
    registerSheetTexture(
      scene,
      hairKey,
      buildScaledSheetCanvas(loaded.hairImg, { tintHex: norm.hairColor, skipLowerLegs: true })
    );
  }

  return { baseKey, outfitKey, hairKey };
}
