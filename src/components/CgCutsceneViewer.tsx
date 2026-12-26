import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, FastForward, ImageOff } from 'lucide-react';
import { soundFX } from '../game/audio/SoundFX';
import type { CgCutsceneGroup, CgFrameConfig } from '../game/types';

interface Props {
  group: CgCutsceneGroup;
  onComplete: () => void;
}

type FrameLoadStatus = 'loading' | 'ready' | 'error';

function FallbackIllustration({
  frame,
  tone,
}: {
  frame: CgFrameConfig;
  tone: CgCutsceneGroup['tone'];
}) {
  const code = frame.id.toUpperCase();
  const title = frame.title || frame.placeholderTitle || `Ilustrasi ${code}`;
  const desc = frame.description || frame.placeholderDesc;
  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-6 select-none ${
        tone === 'somber'
          ? 'bg-gradient-to-b from-[#EDE4D8] via-[#E1D4C3] to-[#C8B8A4]'
          : tone === 'quiet'
            ? 'bg-gradient-to-b from-[#ECE6DC] via-[#DFD7CB] to-[#C9C1B6]'
            : 'bg-gradient-to-b from-[#FBF3E4] via-[#F2E3CA] to-[#DFC8A6]'
      }`}
    >
      {/* Hand-drawn warm brown lineart frame */}
      <div className="w-full max-w-[300px] rounded-3xl border-[2.5px] border-[#4A2E1B]/80 bg-[#FFF9EE]/85 shadow-[0_12px_32px_rgba(74,46,27,0.18)] p-5 text-center space-y-3 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-2 rounded-2xl border border-dashed border-[#6D4832]/35"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-16 h-16 rounded-2xl bg-[#F3E5CE] border-2 border-[#4A2E1B]/75 flex items-center justify-center shadow-inner">
          <ImageOff className="w-7 h-7 text-[#6D4832]" />
        </div>

        <div className="relative space-y-1">
          <span className="inline-block px-3 py-0.5 rounded-full bg-[#4A2E1B] text-[#FFF7E8] font-display font-bold text-xs tracking-wider">
            {code}
          </span>
          <h3 className="font-display font-bold text-base text-[#3E2414] leading-snug pt-0.5">
            {title}
          </h3>
          {desc && (
            <p className="text-xs text-[#6D4832] leading-relaxed px-1">{desc}</p>
          )}
        </div>

        <div className="relative pt-2 border-t border-[#4A2E1B]/15">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C6242]">
            Aset Gagal Dimuat
          </p>
          <p className="mt-0.5 font-mono text-[10.5px] font-semibold text-[#4A2E1B] bg-[#EFE0C7]/80 px-2.5 py-1 rounded-lg inline-block break-all">
            public/{frame.imagePath}
          </p>
        </div>
      </div>
    </div>
  );
}

export function CgCutsceneViewer({ group, onComplete }: Props) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [loadStatus, setLoadStatus] = useState<Record<string, FrameLoadStatus>>({});

  const isSomber = group.tone === 'somber';
  const isQuiet = group.tone === 'quiet';
  const defaultMs = isSomber ? 900 : isQuiet ? 650 : 450;
  const transitionMs = Math.max(250, group.transitionMs || defaultMs);
  const frames = group.frames;
  const activeFrame = frames[frameIndex] || frames[0];
  const lines = activeFrame?.lines?.length ? activeFrame.lines : ['...'];
  const activeLine = lines[lineIndex] ?? lines[0];

  // Reset indices whenever cutscene group changes
  useEffect(() => {
    setFrameIndex(0);
    setLineIndex(0);
    setExiting(false);
  }, [group.id]);

  // Reset load status map whenever cutscene group changes
  useEffect(() => {
    const initial: Record<string, FrameLoadStatus> = {};
    frames.forEach((f) => {
      initial[f.id] = 'loading';
    });
    setLoadStatus(initial);
  }, [group.id, frames]);

  // Progressive lazy-load: only decode activeFrame and the immediate next frame into RAM
  useEffect(() => {
    let cancelled = false;
    const toLoad = [frames[frameIndex], frames[frameIndex + 1]].filter(
      (f): f is CgFrameConfig => Boolean(f)
    );

    toLoad.forEach((f) => {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        setLoadStatus((prev) => (prev[f.id] === 'ready' ? prev : { ...prev, [f.id]: 'ready' }));
      };
      img.onerror = () => {
        if (cancelled) return;
        setLoadStatus((prev) => (prev[f.id] === 'error' ? prev : { ...prev, [f.id]: 'error' }));
      };
      img.src = f.imagePath;
    });

    return () => {
      cancelled = true;
    };
  }, [group.id, frames, frameIndex]);

  const finishCutscene = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, Math.min(420, Math.round(transitionMs * 0.6)));
  }, [exiting, onComplete, transitionMs]);

  const handleAdvance = useCallback(() => {
    if (exiting) return;
    soundFX.tap();
    if (lineIndex + 1 < lines.length) {
      setLineIndex((i) => i + 1);
      return;
    }
    if (frameIndex + 1 < frames.length) {
      setFrameIndex((f) => f + 1);
      setLineIndex(0);
      return;
    }
    finishCutscene();
  }, [exiting, lineIndex, lines.length, frameIndex, frames.length, finishCutscene]);

  const handleSkip = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (exiting) return;
      soundFX.tap();
      finishCutscene();
    },
    [exiting, finishCutscene]
  );

  // Optional per-frame autoAdvanceMs support
  useEffect(() => {
    const ms = activeFrame?.autoAdvanceMs;
    if (!ms || ms <= 0 || exiting) return;
    const timer = window.setTimeout(() => {
      handleAdvance();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [activeFrame?.autoAdvanceMs, frameIndex, lineIndex, exiting, handleAdvance]);

  // Keyboard support for desktop testing (Space/Enter = advance, Escape = skip)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvance, handleSkip]);

  if (!activeFrame) return null;

  const isLastStep = frameIndex === frames.length - 1 && lineIndex === lines.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={group.title}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        handleAdvance();
      }}
      style={{
        transitionDuration: `${Math.min(450, Math.round(transitionMs * 0.65))}ms`,
      }}
      className={`absolute inset-0 z-[60] flex items-center justify-center overflow-hidden select-none cursor-pointer transition-opacity ${
        isSomber ? 'bg-[#0A0B0F]' : isQuiet ? 'bg-[#0E1118]' : 'bg-[#130D0A]'
      } ${exiting ? 'opacity-0' : 'opacity-100'}`}
    >
      {/* Safe 9:16 Portrait Framing Container (letterboxed cleanly on non-9:16 aspect ratios) */}
      <div className="relative w-full h-full max-w-full max-h-full aspect-[9/16] overflow-hidden bg-[#16110E] shadow-2xl">
        {/* Stacked preloaded frames for seamless crossfade without white flicker */}
        {frames.map((frame, idx) => {
          const isCurrent = idx === frameIndex;
          const status = loadStatus[frame.id] || 'loading';
          return (
            <div
              key={frame.id}
              style={{ transitionDuration: `${transitionMs}ms` }}
              className={`absolute inset-0 transition-opacity ease-in-out ${
                isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {status === 'error' ? (
                <FallbackIllustration frame={frame} tone={group.tone} />
              ) : (
                <img
                  src={frame.imagePath}
                  alt={frame.title || frame.placeholderTitle || frame.id}
                  draggable={false}
                  onError={() =>
                    setLoadStatus((prev) => ({ ...prev, [frame.id]: 'error' }))
                  }
                  onLoad={() =>
                    setLoadStatus((prev) => ({ ...prev, [frame.id]: 'ready' }))
                  }
                  className="w-full h-full object-contain bg-[#120D0B] select-none"
                />
              )}
            </div>
          );
        })}

        {/* Subtle atmosphere vignette for somber / quiet tones */}
        {(isSomber || isQuiet) && (
          <div
            className={`pointer-events-none absolute inset-0 z-20 ${
              isSomber
                ? 'bg-[radial-gradient(circle_at_center,transparent_45%,rgba(5,7,14,0.48)_100%)]'
                : 'bg-[radial-gradient(circle_at_center,transparent_52%,rgba(10,14,26,0.32)_100%)]'
            }`}
            aria-hidden="true"
          />
        )}

        {/* Top Safe-Area Bar: Frame Progress + Skip Button */}
        <div
          style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)' }}
          className="absolute top-0 left-0 right-0 z-30 px-3.5 pb-2 flex items-center justify-between gap-2 bg-gradient-to-b from-black/60 via-black/25 to-transparent"
        >
          {/* Frame progress bars */}
          <div className="flex items-center gap-1.5 flex-1 max-w-[160px]">
            {frames.map((f, idx) => (
              <div
                key={f.id}
                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                  idx < frameIndex
                    ? 'bg-[#FFE2A8]'
                    : idx === frameIndex
                      ? 'bg-white'
                      : 'bg-white/30'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="px-3 py-1.5 rounded-full bg-black/55 hover:bg-black/75 active:scale-95 border border-white/25 text-[#FFF8EC] text-[11px] font-bold flex items-center gap-1 backdrop-blur-xs transition-all"
            aria-label="Lewati cutscene"
          >
            <span>Lewati</span>
            <FastForward className="w-3 h-3" />
          </button>
        </div>

        {/* Bottom Narration Box with Thin Dark Readability Gradient so 9:16 CG stays dominant */}
        <div
          style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 18px)' }}
          className="absolute inset-x-0 bottom-0 z-30 pt-14 px-3.5 bg-gradient-to-t from-black/82 via-black/48 to-transparent"
        >
          <div
            className={`rounded-2xl px-3.5 py-3 border backdrop-blur-xs shadow-xl space-y-1.5 ${
              isSomber
                ? 'bg-[#10131C]/78 border-[#94A3B8]/25 text-[#F1F5F9]'
                : isQuiet
                  ? 'bg-[#141824]/78 border-[#CBD5E1]/25 text-[#F1F5F9]'
                  : 'bg-[#261912]/78 border-[#E6C79C]/30 text-[#FFF8EC]'
            }`}
          >
            <p
              key={`${activeFrame.id}_${lineIndex}`}
              className="text-[13px] sm:text-sm leading-relaxed font-medium animate-portrait-pop"
            >
              {activeLine}
            </p>

            <div className="flex items-center justify-between pt-0.5 text-[10.5px] font-bold opacity-80">
              <span className="truncate text-[#E5CFAF]">
                {group.title} &middot; {frameIndex + 1}/{frames.length}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[#FCE277] animate-pulse shrink-0">
                <span>{isLastStep ? 'Ketuk untuk mulai' : 'Ketuk lanjut'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
