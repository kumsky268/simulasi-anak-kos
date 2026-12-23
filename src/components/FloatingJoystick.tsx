import { useRef, useState } from 'react';
import type { JoystickVector } from '../game/phaser/IsoWorldScene';

interface Props {
  onMove: (vec: JoystickVector) => void;
  disabled?: boolean;
}

const MAX_RADIUS = 44;

/**
 * Full-viewport floating joystick overlay (sits at z-10 beneath HUD & bottom dock z-20).
 * Appears right at the finger touch point, drags smoothly, and disappears on release.
 */
export function FloatingJoystick({ onMove, disabled }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);

  const [visible, setVisible] = useState(false);
  const [origin, setOrigin] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const reset = () => {
    pointerIdRef.current = null;
    originRef.current = null;
    setVisible(false);
    setKnob({ x: 0, y: 0 });
    onMove({ x: 0, y: 0 });
  };

  const updateVector = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    const orig = originRef.current;
    if (!el || !orig) return;
    const rect = el.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const dx = px - orig.x;
    const dy = py - orig.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.5 ? Math.sin(angle) * clamped : 0;
    setKnob({ x: kx, y: ky });
    onMove({ x: kx / MAX_RADIUS, y: ky / MAX_RADIUS });
  };

  if (disabled) return null;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-10 touch-none select-none"
      onPointerDown={(e) => {
        if (pointerIdRef.current !== null) return;
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const ox = e.clientX - rect.left;
        const oy = e.clientY - rect.top;
        pointerIdRef.current = e.pointerId;
        originRef.current = { x: ox, y: oy };
        setOrigin({ x: ox, y: oy });
        setKnob({ x: 0, y: 0 });
        setVisible(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateVector(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        reset();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        reset();
      }}
      onLostPointerCapture={() => {
        if (pointerIdRef.current !== null) reset();
      }}
    >
      {visible && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[108px] h-[108px] rounded-full bg-[#3E2B20]/45 border-2 border-[#FFF5E2]/65 backdrop-blur-[2px] shadow-xl flex items-center justify-center"
          style={{ left: `${origin.x}px`, top: `${origin.y}px` }}
          aria-hidden="true"
        >
          <div
            className="w-11 h-11 rounded-full bg-[#FFF4DF]/90 border-2 border-[#7A543E]/80 shadow-md"
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
