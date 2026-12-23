import { useEffect, useRef, useState } from 'react';
import {
  drawPaperDollFrameToCanvas,
  getAppearanceSpriteUrls,
  getCachedSpriteImage,
  preloadAppearanceSprites,
} from '../game/art/PaperDollSprites';
import type { CardinalDir } from '../game/art/WalksheetLoader';
import type { CharacterAppearance } from '../game/types';

interface Props {
  appearance: CharacterAppearance;
  cardinalDir: CardinalDir;
  animateWalk: boolean;
  fps?: number;
  className?: string;
}

interface LoadedLayerSet {
  baseImg: HTMLImageElement;
  outfitImg: HTMLImageElement;
  hairImg: HTMLImageElement;
  hairColor: string;
}

/**
 * 3-Layer Modular Paper Doll Sprite Sheet Preview:
 * - Layer 1 (z=1): Base Body (4x3 transparent PNG)
 * - Layer 2 (z=2): Outfit (4x3 transparent PNG)
 * - Layer 3 (z=3): Grayscale Hair/Hijab (_tint.png) tinted via offscreen multiply + destination-in
 * All 3 layers share a single synchronized frameCol (0..3 at ~7 FPS) & cardinalDir,
 * with preloading so switching items never flickers.
 */
export function SpriteSheetPreview({
  appearance,
  cardinalDir,
  animateWalk,
  fps = 7,
  className = '',
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [col, setCol] = useState(0);
  const [loadedSprites, setLoadedSprites] = useState<LoadedLayerSet | null>(() => {
    const { baseUrl, outfitUrl, hairUrl, hairColor } = getAppearanceSpriteUrls(appearance);
    const baseImg = getCachedSpriteImage(baseUrl);
    const outfitImg = getCachedSpriteImage(outfitUrl);
    const hairImg = getCachedSpriteImage(hairUrl);
    if (baseImg && outfitImg && hairImg) {
      return { baseImg, outfitImg, hairImg, hairColor };
    }
    return null;
  });

  // Preload active 3 layers before swapping so the canvas never flickers
  useEffect(() => {
    let active = true;
    const { baseUrl, outfitUrl, hairUrl, hairColor } = getAppearanceSpriteUrls(appearance);
    const baseImg = getCachedSpriteImage(baseUrl);
    const outfitImg = getCachedSpriteImage(outfitUrl);
    const hairImg = getCachedSpriteImage(hairUrl);

    if (baseImg && outfitImg && hairImg) {
      setLoadedSprites({ baseImg, outfitImg, hairImg, hairColor });
      return;
    }

    preloadAppearanceSprites(appearance).then((res) => {
      if (active && res) {
        setLoadedSprites(res);
      }
    });

    return () => {
      active = false;
    };
  }, [appearance.gender, appearance.outfit, appearance.hairStyle, appearance.hairColor]);

  // Synchronized walk loop: 0 -> 1 -> 2 -> 3 at ~7 FPS when walking; locked to 0 when idle
  useEffect(() => {
    if (!animateWalk) {
      setCol(0);
      return;
    }

    const intervalMs = Math.max(80, Math.round(1000 / fps));
    const timer = window.setInterval(() => {
      setCol((prev) => (prev + 1) % 4);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [animateWalk, fps]);

  // Draw synchronized 3-layer frame onto crisp 2x HiDPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedSprites) return;
    const activeCol = animateWalk ? col : 0;
    drawPaperDollFrameToCanvas(canvas, loadedSprites, cardinalDir, activeCol, true);
  }, [loadedSprites, cardinalDir, col, animateWalk]);

  return (
    <div
      className={`relative flex items-end justify-center w-40 h-[172px] select-none ${className}`}
      aria-label="Preview karakter 3-layer paper doll"
    >
      <canvas
        ref={canvasRef}
        width={320}
        height={344}
        className="w-40 h-[172px] [image-rendering:auto]"
      />
    </div>
  );
}
