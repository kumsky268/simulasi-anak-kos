import { useEffect, useRef, useState } from 'react';
import { renderCharacterToCanvas } from '../game/art/CharacterPainter';
import {
  drawWalksheetFrameToCanvas,
  hasCustomWalksheet,
  loadProcessedWalksheet,
  type CardinalDir,
} from '../game/art/WalksheetLoader';
import type { CharacterAppearance, Direction } from '../game/types';
import { getEffectiveDpr } from '../utils/SaveManager';

interface Props {
  appearance?: CharacterAppearance | null;
  walksheetId?: string | null;
  fallbackInitials?: string;
  dir?: Direction;
  cardinalDir?: CardinalDir;
  frame?: number;
  animateWalk?: boolean;
  frameMs?: number;
  width?: number;
  height?: number;
  className?: string;
}

function mapIsoDirToCardinal(dir: Direction): CardinalDir {
  switch (dir) {
    case 'down_right':
      return 'down';
    case 'down_left':
      return 'left';
    case 'up_right':
      return 'right';
    case 'up_left':
      return 'up';
  }
}

export function ChibiPreviewCanvas({
  appearance,
  walksheetId = null,
  fallbackInitials,
  dir = 'down_right',
  cardinalDir,
  frame = 0,
  animateWalk = false,
  frameMs = 135,
  width = 140,
  height = 176,
  className = '',
}: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [wsReadyVersion, setWsReadyVersion] = useState(0);
  const [walkFrame, setWalkFrame] = useState(0);

  const useWalksheet = Boolean(walksheetId && hasCustomWalksheet(walksheetId));
  const resolvedCardinal = cardinalDir ?? mapIsoDirToCardinal(dir);

  useEffect(() => {
    if (!useWalksheet || !walksheetId) return;
    let active = true;
    loadProcessedWalksheet(walksheetId).then(() => {
      if (active) setWsReadyVersion((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, [useWalksheet, walksheetId]);

  useEffect(() => {
    if (!animateWalk) {
      setWalkFrame(0);
      return;
    }
    const timer = window.setInterval(() => {
      setWalkFrame((f) => (f + 1) % 4);
    }, frameMs);
    return () => window.clearInterval(timer);
  }, [animateWalk, frameMs]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const activeFrame = animateWalk ? walkFrame : frame;

    if (useWalksheet && walksheetId) {
      const drew = drawWalksheetFrameToCanvas(
        canvas,
        walksheetId,
        resolvedCardinal,
        activeFrame,
        width >= 100
      );
      if (drew) return;
    }

    const previewDir: Direction =
      resolvedCardinal === 'down'
        ? 'down_right'
        : resolvedCardinal === 'right'
          ? 'up_right'
          : resolvedCardinal === 'up'
            ? 'up_left'
            : 'down_left';

    if (!appearance) return;
    renderCharacterToCanvas(canvas, appearance, previewDir, activeFrame);
  }, [
    appearance,
    walksheetId,
    useWalksheet,
    wsReadyVersion,
    dir,
    resolvedCardinal,
    frame,
    walkFrame,
    animateWalk,
    width,
    height,
  ]);

  if (!appearance && !useWalksheet) {
    const label = (fallbackInitials || '?').slice(0, 2).toUpperCase();
    return (
      <div
        style={{ width: `${width}px`, height: `${height}px` }}
        className={`flex items-center justify-center rounded-full bg-[#EFE0C7] text-[#5D3F2E] font-display font-bold text-base select-none ${className}`}
        aria-label={`Avatar ${label}`}
      >
        {label}
      </div>
    );
  }

  const dpr = getEffectiveDpr();
  const canvasW = Math.max(1, Math.round(width * dpr));
  const canvasH = Math.max(1, Math.round(height * dpr));

  return (
    <canvas
      ref={ref}
      width={canvasW}
      height={canvasH}
      style={{ width: `${width}px`, height: `${height}px` }}
      className={className}
      aria-label="Preview karakter chibi"
    />
  );
}
