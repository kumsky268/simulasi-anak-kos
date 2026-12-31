import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { MapSpritePlacement } from '../game/types';

type MapEditorMode = 'sprites' | 'walk' | 'blocked' | 'portals';

interface EditorPortalItem {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

interface EditorBlockedItem {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

interface EditorState {
  active: boolean;
  mode: MapEditorMode;
  locId: string;
  locName: string;
  hasLocalOverride: boolean;
  selected: MapSpritePlacement | null;
  allUids: string[];
  walkPolyCount: number;
  selectedPolyIdx: number;
  vertexCount: number;
  selectedVertexIdx: number;
  selectedVertex: { x: number; y: number } | null;
  blockedCount: number;
  selectedBlockedIdx: number;
  selectedBlocked: EditorBlockedItem | null;
  portals: EditorPortalItem[];
  selectedPortal: EditorPortalItem | null;
}

interface SakMapEditorApi {
  toggle: (on?: boolean) => void;
  setMode: (mode: MapEditorMode) => void;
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
    toggleIso?: boolean;
  }) => void;
  selectWalkPoly: (idx: number) => void;
  selectWalkVertex: (idx: number) => void;
  nudgeWalkVertex: (dx: number, dy: number) => void;
  addWalkVertex: () => void;
  deleteWalkVertex: () => void;
  addWalkPolygon: () => void;
  deleteWalkPolygon: () => void;
  selectBlocked: (idx: number) => void;
  nudgeBlocked: (patch: { dx?: number; dy?: number; drx?: number; dry?: number }) => void;
  addBlocked: () => void;
  deleteBlocked: () => void;
  selectPortal: (id: string) => void;
  nudgePortal: (patch: { dx?: number; dy?: number; dr?: number }) => void;
  resetLocation: () => void;
  copyJson: (scope?: 'all' | 'active') => string;
}

function getApi(): SakMapEditorApi | undefined {
  return (window as unknown as { sakMapEditor?: SakMapEditorApi }).sakMapEditor;
}

export function DevMapEditorBar({ visible }: { visible: boolean }) {
  const [collapsed, setCollapsed] = useState(false);
  const [fineStep, setFineStep] = useState(false);
  const [state, setState] = useState<EditorState>({
    active: false,
    mode: 'walk',
    locId: '',
    locName: '',
    hasLocalOverride: false,
    selected: null,
    allUids: [],
    walkPolyCount: 0,
    selectedPolyIdx: 0,
    vertexCount: 0,
    selectedVertexIdx: 0,
    selectedVertex: null,
    blockedCount: 0,
    selectedBlockedIdx: 0,
    selectedBlocked: null,
    portals: [],
    selectedPortal: null,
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

  const api = getApi();
  const step = fineStep ? 3 : 10;
  const sel = state.selected;
  const hasSprites = state.allUids.length > 0;

  const tabs: Array<{ id: MapEditorMode; label: string; dot: string; disabled?: boolean }> = [
    { id: 'walk', label: 'Jalan', dot: 'bg-[#22C55E]' },
    { id: 'blocked', label: `Blokir (${state.blockedCount})`, dot: 'bg-[#F97316]' },
    { id: 'portals', label: `Portal (${state.portals.length})`, dot: 'bg-[#38BDF8]' },
    { id: 'sprites', label: `Objek (${state.allUids.length})`, dot: 'bg-[#EF4444]', disabled: !hasSprites },
  ];

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="pointer-events-auto absolute top-[138px] left-2 right-2 max-w-[540px] mx-auto z-[60] rounded-2xl bg-[#241710]/95 border-2 border-[#F8D38C]/75 text-[#FFF8EC] p-2 shadow-2xl space-y-1.5 text-[10px]"
    >
      {/* Header Row: Map Name + Mode Actions */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-extrabold text-[#F8D38C] truncate">
            {state.locName || state.locId}
          </span>
          {state.hasLocalOverride && (
            <span className="px-1.5 py-0.5 rounded bg-[#22C55E]/25 text-[#86EFAC] text-[9px] font-bold shrink-0">
              Tersimpan
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setFineStep((v) => !v)}
            className={`px-1.5 py-1 rounded-lg font-extrabold active:scale-95 ${
              fineStep ? 'bg-[#FACC15] text-[#241710]' : 'bg-white/12 text-[#E5D3BC]'
            }`}
            title="Ubah jarak geser tombol panah"
          >
            ±{step}
          </button>
          <button
            type="button"
            onClick={() => api?.copyJson('all')}
            className="px-2 py-1 rounded-lg bg-[#4E9A57] text-white font-extrabold flex items-center gap-1 active:scale-95"
            title="Salin JSON collision, portal & objek map ini"
          >
            <Copy className="w-3 h-3" />
            <span>JSON</span>
          </button>
          {state.hasLocalOverride && (
            <button
              type="button"
              onClick={() => api?.resetLocation()}
              className="p-1 rounded-lg bg-[#EF4444]/35 text-[#FCA5A5] active:scale-95"
              title="Reset edit lokal map ini ke bawaan"
              aria-label="Reset edit lokal"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1 rounded-lg bg-white/12 active:scale-95"
            aria-label={collapsed ? 'Perluas panel' : 'Kecilkan panel'}
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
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

      {/* Mode Tabs */}
      <div className="grid grid-cols-4 gap-1">
        {tabs.map((tab) => {
          const isActive = state.mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={tab.disabled}
              onClick={() => api?.setMode(tab.id)}
              className={`px-1.5 py-1 rounded-lg font-extrabold flex items-center justify-center gap-1 transition active:scale-95 ${
                isActive
                  ? 'bg-[#F8D38C] text-[#241710]'
                  : tab.disabled
                    ? 'bg-white/5 text-white/30 cursor-not-allowed'
                    : 'bg-white/10 text-[#E5D3BC]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${tab.dot}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Collapsible Mode Controls */}
      {!collapsed && (
        <div className="space-y-1.5 pt-0.5 border-t border-white/10">
          {/* 1. WALK POLYGONS MODE */}
          {state.mode === 'walk' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      api?.selectWalkPoly(
                        (state.selectedPolyIdx - 1 + Math.max(1, state.walkPolyCount)) %
                          Math.max(1, state.walkPolyCount)
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-white/12 font-bold"
                  >
                    ◀
                  </button>
                  <span className="font-bold text-[#86EFAC]">
                    Area {state.selectedPolyIdx + 1}/{Math.max(1, state.walkPolyCount)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      api?.selectWalkPoly((state.selectedPolyIdx + 1) % Math.max(1, state.walkPolyCount))
                    }
                    className="px-1.5 py-0.5 rounded bg-white/12 font-bold"
                  >
                    ▶
                  </button>
                  <button
                    type="button"
                    onClick={() => api?.addWalkPolygon()}
                    className="px-1.5 py-0.5 rounded bg-[#22C55E]/30 text-[#BBF7D0] font-bold flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" /> Area
                  </button>
                  {state.walkPolyCount > 1 && (
                    <button
                      type="button"
                      onClick={() => api?.deleteWalkPolygon()}
                      className="px-1.5 py-0.5 rounded bg-[#EF4444]/35 text-[#FECACA] font-bold"
                      title="Hapus area jalan ini"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-[9px] text-[#E5D3BC]">
                  {state.selectedVertex
                    ? `Titik #${state.selectedVertexIdx + 1} (${state.selectedVertex.x}, ${state.selectedVertex.y})`
                    : 'Pilih titik hijau'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    api?.selectWalkVertex(
                      (state.selectedVertexIdx - 1 + Math.max(1, state.vertexCount)) %
                        Math.max(1, state.vertexCount)
                    )
                  }
                  className="px-1.5 py-1 rounded bg-white/12 font-bold"
                >
                  Titik ◀
                </button>
                <button
                  type="button"
                  onClick={() =>
                    api?.selectWalkVertex((state.selectedVertexIdx + 1) % Math.max(1, state.vertexCount))
                  }
                  className="px-1.5 py-1 rounded bg-white/12 font-bold"
                >
                  ▶
                </button>
                <button onClick={() => api?.nudgeWalkVertex(-step, 0)} className="px-1.5 py-1 rounded bg-[#22C55E]/35 font-bold">
                  ←
                </button>
                <button onClick={() => api?.nudgeWalkVertex(step, 0)} className="px-1.5 py-1 rounded bg-[#22C55E]/35 font-bold">
                  →
                </button>
                <button onClick={() => api?.nudgeWalkVertex(0, -step)} className="px-1.5 py-1 rounded bg-[#22C55E]/35 font-bold">
                  ↑
                </button>
                <button onClick={() => api?.nudgeWalkVertex(0, step)} className="px-1.5 py-1 rounded bg-[#22C55E]/35 font-bold">
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => api?.addWalkVertex()}
                  className="px-2 py-1 rounded bg-[#22C55E]/40 text-[#DCFCE7] font-bold flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> Titik
                </button>
                <button
                  type="button"
                  onClick={() => api?.deleteWalkVertex()}
                  className="px-2 py-1 rounded bg-[#EF4444]/40 text-[#FEE2E2] font-bold flex items-center gap-0.5"
                >
                  <Trash2 className="w-3 h-3" /> Titik
                </button>
              </div>
              <div className="text-[9px] text-[#D4C3AE]">
                Seret titik hijau/kuning langsung di map untuk ubah batas area yang bisa diinjak.
              </div>
            </>
          )}

          {/* 2. BLOCKED ZONES MODE */}
          {state.mode === 'blocked' && (
            <>
              <div className="flex items-center gap-1.5">
                <select
                  value={state.blockedCount > 0 ? state.selectedBlockedIdx : ''}
                  onChange={(e) => api?.selectBlocked(Number(e.target.value))}
                  disabled={state.blockedCount === 0}
                  className="flex-1 min-w-0 rounded-lg bg-[#3A271D] border border-white/20 px-2 py-1 text-[10px] font-bold text-[#FFF8EC]"
                >
                  {state.blockedCount === 0 ? (
                    <option value="">Belum ada zona blokir</option>
                  ) : (
                    Array.from({ length: state.blockedCount }).map((_, idx) => (
                      <option key={idx} value={idx}>
                        Blokir #{idx + 1}
                        {idx === state.selectedBlockedIdx && state.selectedBlocked
                          ? ` · x:${state.selectedBlocked.x} y:${state.selectedBlocked.y} (${state.selectedBlocked.rx}×${state.selectedBlocked.ry})`
                          : ''}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={() => api?.addBlocked()}
                  className="px-2 py-1 rounded-lg bg-[#F97316]/80 text-white font-extrabold flex items-center gap-0.5 shrink-0 active:scale-95"
                >
                  <Plus className="w-3 h-3" /> Blokir
                </button>
                {state.blockedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => api?.deleteBlocked()}
                    className="px-2 py-1 rounded-lg bg-[#EF4444]/60 text-white font-extrabold shrink-0 active:scale-95"
                    aria-label="Hapus zona blokir"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              {state.selectedBlocked && (
                <div className="flex flex-wrap items-center gap-1">
                  <button onClick={() => api?.nudgeBlocked({ dx: -step })} className="px-1.5 py-1 rounded bg-[#F97316]/40 font-bold">
                    ←
                  </button>
                  <button onClick={() => api?.nudgeBlocked({ dx: step })} className="px-1.5 py-1 rounded bg-[#F97316]/40 font-bold">
                    →
                  </button>
                  <button onClick={() => api?.nudgeBlocked({ dy: -step })} className="px-1.5 py-1 rounded bg-[#F97316]/40 font-bold">
                    ↑
                  </button>
                  <button onClick={() => api?.nudgeBlocked({ dy: step })} className="px-1.5 py-1 rounded bg-[#F97316]/40 font-bold">
                    ↓
                  </button>
                  <button onClick={() => api?.nudgeBlocked({ drx: -step })} className="px-1.5 py-1 rounded bg-white/15 font-bold">
                    RX-
                  </button>
                  <button onClick={() => api?.nudgeBlocked({ drx: step })} className="px-1.5 py-1 rounded bg-white/15 font-bold">
                    RX+
                  </button>
                  <button onClick={() => api?.nudgeBlocked({ dry: -step })} className="px-1.5 py-1 rounded bg-white/15 font-bold">
                    RY-
                  </button>
                  <button onClick={() => api?.nudgeBlocked({ dry: step })} className="px-1.5 py-1 rounded bg-white/15 font-bold">
                    RY+
                  </button>
                </div>
              )}
              <div className="text-[9px] text-[#D4C3AE]">
                Seret titik oranye di map untuk pindah, atau seret titik RX/RY untuk ubah ukuran blokir.
              </div>
            </>
          )}

          {/* 3. PORTALS / BUILDING ENTRY POINTS MODE */}
          {state.mode === 'portals' && (
            <>
              <div className="flex items-center gap-1.5">
                <select
                  value={state.selectedPortal?.id || ''}
                  onChange={(e) => api?.selectPortal(e.target.value)}
                  disabled={state.portals.length === 0}
                  className="flex-1 min-w-0 rounded-lg bg-[#3A271D] border border-white/20 px-2 py-1 text-[10px] font-bold text-[#FFF8EC]"
                >
                  {state.portals.length === 0 ? (
                    <option value="">Tidak ada titik interaksi</option>
                  ) : (
                    state.portals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} ({p.id}) · x:{p.x} y:{p.y} r:{p.radius}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {state.selectedPortal && (
                <div className="flex flex-wrap items-center gap-1">
                  <button onClick={() => api?.nudgePortal({ dx: -step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/40 font-bold">
                    ←
                  </button>
                  <button onClick={() => api?.nudgePortal({ dx: step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/40 font-bold">
                    →
                  </button>
                  <button onClick={() => api?.nudgePortal({ dy: -step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/40 font-bold">
                    ↑
                  </button>
                  <button onClick={() => api?.nudgePortal({ dy: step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/40 font-bold">
                    ↓
                  </button>
                  <button onClick={() => api?.nudgePortal({ dr: -step })} className="px-2 py-1 rounded bg-white/15 font-bold">
                    Radius-
                  </button>
                  <button onClick={() => api?.nudgePortal({ dr: step })} className="px-2 py-1 rounded bg-white/15 font-bold">
                    Radius+
                  </button>
                  <span className="ml-auto text-[9px] text-[#7DD3FC] font-bold">
                    x:{state.selectedPortal.x} y:{state.selectedPortal.y} r:{state.selectedPortal.radius}
                  </span>
                </div>
              )}
              <div className="text-[9px] text-[#D4C3AE]">
                Seret pin biru/kuning di map untuk geser titik masuk bangunan, seret titik R untuk radius interaksi.
              </div>
            </>
          )}

          {/* 4. CUSTOM SPRITES (BUILDINGS / PROPS) MODE */}
          {state.mode === 'sprites' && sel && (
            <>
              <div className="flex items-center gap-1.5">
                <select
                  value={sel.uid}
                  onChange={(e) => api?.select(e.target.value)}
                  className="flex-1 min-w-0 rounded-lg bg-[#3A271D] border border-white/20 px-2 py-1 text-[10px] font-bold text-[#FFF8EC]"
                >
                  {state.allUids.map((uid) => (
                    <option key={uid} value={uid}>
                      {uid}
                    </option>
                  ))}
                </select>
                <span className="text-[9px] text-[#F8D38C] font-bold shrink-0">
                  x:{sel.x} y:{sel.y} w:{sel.displayHeight || sel.displayWidth} d:{sel.depthOffset || 0}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button onClick={() => api?.nudge({ dx: -step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
                  ←
                </button>
                <button onClick={() => api?.nudge({ dx: step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
                  →
                </button>
                <button onClick={() => api?.nudge({ dy: -step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
                  ↑
                </button>
                <button onClick={() => api?.nudge({ dy: step })} className="px-1.5 py-1 rounded bg-[#38BDF8]/35 font-bold">
                  ↓
                </button>
                <button onClick={() => api?.nudge({ dWidth: -step })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
                  Size-
                </button>
                <button onClick={() => api?.nudge({ dWidth: step })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
                  Size+
                </button>
                <button onClick={() => api?.nudge({ dDepth: -step })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
                  D-
                </button>
                <button onClick={() => api?.nudge({ dDepth: step })} className="px-1.5 py-1 rounded bg-white/12 font-bold">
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
                  <button onClick={() => api?.nudge({ dColW: -step })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                    W-
                  </button>
                  <button onClick={() => api?.nudge({ dColW: step })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                    W+
                  </button>
                  <button onClick={() => api?.nudge({ dColH: -step })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                    H-
                  </button>
                  <button onClick={() => api?.nudge({ dColH: step })} className="px-1.5 py-1 rounded bg-[#EF4444]/35 font-bold">
                    H+
                  </button>
                  <button onClick={() => api?.nudge({ dOffY: -step })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                    Col↑
                  </button>
                  <button onClick={() => api?.nudge({ dOffY: step })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                    Col↓
                  </button>
                  <button onClick={() => api?.nudge({ dOffX: -step })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                    Col←
                  </button>
                  <button onClick={() => api?.nudge({ dOffX: step })} className="px-1.5 py-1 rounded bg-[#F59E0B]/40 font-bold">
                    Col→
                  </button>
                  <button
                    onClick={() => api?.nudge({ toggleIso: true })}
                    className={`px-1.5 py-1 rounded font-bold ${
                      sel.footprint.iso ? 'bg-[#A855F7]/70 text-white' : 'bg-white/15 text-[#E5D3BC]'
                    }`}
                  >
                    {sel.footprint.iso ? 'Iso ◇' : 'Kotak □'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
