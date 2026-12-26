import { useEffect, useRef, useState } from 'react';
import { soundFX } from '../game/audio/SoundFX';

export type PassOutMode = 'clinic' | 'warkop';

interface PassOutTransitionOverlayProps {
  mode: PassOutMode;
  onExecuteTeleport: () => void;
  onComplete: () => void;
}

const NARRATION_COPY: Record<PassOutMode, { line1: string; line2: string; icon: string }> = {
  clinic: {
    icon: '🏥',
    line1: 'Pandanganmu gelap seketika... Kamu ambruk karena kelelahan.',
    line2: 'Beruntung warga sekitar segera membantumu dan membawamu ke Klinik 24 Jam Nawasena...',
  },
  warkop: {
    icon: '☕',
    line1: 'Waktu sudah lewat jam 2 pagi... Kamu ketiduran di pinggir jalan karena terlalu ngantuk.',
    line2: 'Untung Bang Den melihatmu dan mengangkutmu ke Warkop Bang Den biar aman sampai pagi...',
  },
};

export function PassOutTransitionOverlay({
  mode,
  onExecuteTeleport,
  onComplete,
}: PassOutTransitionOverlayProps) {
  const [phase, setPhase] = useState<'collapse' | 'narration' | 'fade_in'>('collapse');
  const [blackOpacity, setBlackOpacity] = useState(0);
  const [textVisible, setTextVisible] = useState(false);

  const teleportRef = useRef(onExecuteTeleport);
  const completeRef = useRef(onComplete);
  teleportRef.current = onExecuteTeleport;
  completeRef.current = onComplete;

  useEffect(() => {
    soundFX.setBgmDuck('silent');
    // Trigger Phaser bubble & camera shake/wobble effect
    window.dispatchEvent(new CustomEvent('sak-passout-fx', { detail: { mode } }));

    // Phase 1: Fade to black smoothly (~1.1s) after brief dizziness
    const raf = window.requestAnimationFrame(() => {
      setBlackOpacity(1);
    });

    // Phase 2: Screen is fully black -> teleport silently & show narration (2.5s)
    const tNarration = window.setTimeout(() => {
      teleportRef.current();
      setPhase('narration');
      setTextVisible(true);
    }, 1250);

    // Phase 3: Hide narration, fade back in revealing Clinic / Warkop (~0.95s)
    const tFadeIn = window.setTimeout(() => {
      setTextVisible(false);
      setPhase('fade_in');
      setBlackOpacity(0);
      soundFX.setBgmDuck('normal');
    }, 3750);

    // Complete & hand off cleanly to VN dialog (no soft-lock!)
    const tDone = window.setTimeout(() => {
      completeRef.current();
    }, 4650);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(tNarration);
      window.clearTimeout(tFadeIn);
      window.clearTimeout(tDone);
      soundFX.setBgmDuck('normal');
    };
  }, [mode]);

  const copy = NARRATION_COPY[mode];

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{
        opacity: blackOpacity,
        transition:
          phase === 'collapse'
            ? 'opacity 1050ms ease-in'
            : phase === 'fade_in'
              ? 'opacity 850ms ease-out'
              : 'opacity 150ms linear',
      }}
      className="absolute inset-0 z-[95] bg-[#0B0806] flex flex-col items-center justify-center px-6 text-center select-none"
    >
      <div
        className={`max-w-[330px] space-y-3 transition-opacity duration-500 ${
          textVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="text-3xl mb-1">{copy.icon}</div>
        <p className="font-display font-bold text-base leading-relaxed text-[#FFF8EC]">
          {copy.line1}
        </p>
        <p className="text-xs leading-relaxed text-[#E5D3BC]/90">
          {copy.line2}
        </p>
      </div>
    </div>
  );
}
