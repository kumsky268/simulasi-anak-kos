import { useEffect, useState } from 'react';
import { Copy, SlidersHorizontal, X } from 'lucide-react';
import type { MapSpritePlacement } from '../game/types';

interface EditorState {
  active: boolean;
  selected: MapSpritePlacement | null;
  allUids: string[];
  locId: string;
}

interface SakMapEditorApi {
  toggle: (on?: boolean) => void;
  select: (uid: string) => void;
  nudge: (patch: {
    dx?: number;
    dy?: number;
    dWidth?: number;
    dDepth?: number;
    dColW?: number;
    dColH?: number;
    dOffX?: number;
    dOffY?: number;
    toggleCollision?: boolean;
  }) => void;
  copyJson: () => string;
}

function getApi(): SakMapEditorApi | undefined {
  return (window as unknown as { sakMapEditor?: SakMapEditorApi }).sakMapEditor;
}

export function DevMapEditorBar({ visible }: { visible: boolean }) {
  const [state, setState] = useState<EditorState>({
    active: false,
    selected: null,
    allUids: [],
    locId: '',
  });

  useEffect(() => {
    const onState = (e: Event) => {
      const detail = (e as CustomEvent<EditorState>).detail;
      if (detail) setState(detail);
    };
    window.addEventListener('sak-map-editor-state', onState);
    return () => window.removeEventListener('sak-map-editor-state', onState);
  }, []);

  if (!import.meta.env.DEV || !visible) return null;

  if (!state.active) {
    return (
      <button
        type="button"
        onClick={() => getApi()?.toggle(true)}
        className="pointer-events-auto absolute top-[146px] right-3 z-[60] px-2.5 py-1.5 rounded-xl bg-[#4A3123]/95 border border-[#F8D38C]/80 text-[#FFF8EC] text-[10px] font-extrabold flex items-center gap-1 shadow-lg active:scale-95"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-[#F8D38C]" />
        <span>Atur Map</span>
      </button>
    );
  }

  const sel = state.selected;
  const api = getApi();

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="pointer-events-auto absolute top-[142px] left-2 right-2 z-[60] rounded-2xl bg-[#2C1E16]/95 border-2 border-[#F8D38C]/75 text-[#FFF8EC] p-2.5 shadow-2xl space-y-1.5 text-[10px]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="font-extrabold text-[#F8D38C] truncate">
          {sel
            ? `${sel.uid} · x:${sel.x} y:${sel.y} w:${sel.displayWidth} d:${sel.depthOffset || 0}`
            : 'Tap & geser bangunan di map'}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => api?.copyJson()}
            className="px-2 py-1 rounded-lg bg-[#4E9A57] text-white font-extrabold flex items-center gap-1 active:scale-95"
          >
            <Copy className="w-3 h-3" />
            <span>Copy JSON</span>
          </button>
          <button
            type="button"
            onClick={() => api?.toggle(false)}
            className="p-1 rounded-lg bg-white/15 active:scale-95"
            aria-label="Tutup Editor Map"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {sel && (
        <>
          <div className="flex flex-wrap items-center gap-1">
            {state.allUids.map((uid) => (
              <button
                key={uid}
                type="button"
                onClick={() => api?.select(uid)}
                className={`px-1.5 py-0.5 rounded font-bold text-[9px] ${
                  uid === sel.uid
                    ? 'bg-[#FACC15] text-[#2C1E16]'
                    : 'bg-white/12 text-[#E5D3BC]'
                }`}
              >
                {uid.replace(/^pb_/, '')}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button onClick={() => api?.nudge({ dx: -8 })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
              ←
            </button>
            <button onClick={() => api?.nudge({ dx: 8 })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
              →
            </button>
            <button onClick={() => api?.nudge({ dy: -8 })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
              ↑
            </button>
            <button onClick={() => api?.nudge({ dy: 8 })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
              ↓
            </button>
            <button onClick={() => api?.nudge({ dWidth: -10 })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
              Size-
            </button>
            <button onClick={() => api?.nudge({ dWidth: 10 })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
              Size+
            </button>
            <button onClick={() => api?.nudge({ dDepth: -10 })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
              D-
            </button>
            <button onClick={() => api?.nudge({ dDepth: 10 })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
              D+
            </button>
            <button
              onClick={() => api?.nudge({ toggleCollision: true })}
              className={`px-2 py-1 rounded font-bold ${
                sel.footprint ? 'bg-[#EF4444]/80 text-white' : 'bg-white/15 text-[#CBD5E1]'
              }`}
            >
              Col: {sel.footprint ? 'ON' : 'OFF'}
            </button>
          </div>

          {sel.footprint && (
            <div className="flex flex-wrap items-center gap-1">
              <button onClick={() => api?.nudge({ dColW: -10 })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                W-
              </button>
              <button onClick={() => api?.nudge({ dColW: 10 })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                W+
              </button>
              <button onClick={() => api?.nudge({ dColH: -10 })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                H-
              </button>
              <button onClick={() => api?.nudge({ dColH: 10 })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                H+
              </button>
              <button onClick={() => api?.nudge({ dOffY: -8 })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                Col↑
              </button>
              <button onClick={() => api?.nudge({ dOffY: 8 })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                Col↓
              </button>
              <button onClick={() => api?.nudge({ dOffX: -8 })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                Col←
              </button>
              <button onClick={() => api?.nudge({ dOffX: 8 })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                Col→
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
