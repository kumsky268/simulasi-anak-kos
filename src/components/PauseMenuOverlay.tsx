import { useEffect, useState } from 'react';
import {
  isTrakteerSupportVisible,
  LOCAL_SAVE_NOTE_TEXT,
  openTrakteerSupport,
  SUPPORT_PITCH_TEXT,
} from '../config/support';
import { soundFX } from '../game/audio/SoundFX';
import { gameStore } from '../game/state/GameStore';
import {
  SaveManager,
  type ControlMode,
  type GraphicsQuality,
  type OrientationMode,
  type SaveSlotId,
} from '../utils/SaveManager';
import { SaveSlotsModal } from './SaveSlotsModal';

interface PauseMenuOverlayProps {
  open: boolean;
  onResume: () => void;
  onReturnToTitle: () => void;
  onOpenCredits: () => void;
  onControlModeChange?: (mode: ControlMode) => void;
  onOpenDevCareerTester?: () => void;
}

export function PauseMenuOverlay({
  open,
  onResume,
  onReturnToTitle,
  onOpenCredits,
  onControlModeChange,
  onOpenDevCareerTester,
}: PauseMenuOverlayProps) {
  const [controlMode, setControlMode] = useState<ControlMode>(() =>
    SaveManager.getControlMode()
  );
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    SaveManager.getGraphicsQuality()
  );
  const [orientationMode, setOrientationMode] = useState<OrientationMode>(() =>
    SaveManager.getOrientationMode()
  );
  const [bgmEnabled, setBgmEnabled] = useState(() => soundFX.isBgmEnabled());
  const [toast, setToast] = useState<string | null>(null);
  const [slotsOpen, setSlotsOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setToast(null);
      return;
    }
    setControlMode(SaveManager.getControlMode());
    setGraphicsQuality(SaveManager.getGraphicsQuality());
    setOrientationMode(SaveManager.getOrientationMode());
    setBgmEnabled(soundFX.isBgmEnabled());
  }, [open]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1600);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!open) return null;

  const showTrakteer = isTrakteerSupportVisible();
  const stopProp = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      onPointerDown={stopProp}
      onClick={stopProp}
      className="sak-modal-backdrop absolute inset-0 z-35 bg-[#160F0B]/70 backdrop-blur-[2px] flex items-center justify-center p-4 select-none"
    >
      <div className="sak-pause-card w-full max-w-[336px] max-h-[90dvh] overflow-y-auto cozy-scroll rounded-[24px] bg-[#FBF4E7] border-[3px] border-[#6D4832] p-5 shadow-2xl">
        <div className="sak-pause-header text-center mb-4">
          <h2 className="font-display font-bold text-[22px] text-[#4A2E1B] leading-tight">
            Jeda Permainan
          </h2>
          <p className="text-[11.5px] font-bold text-[#8C6242] mt-0.5">
            Simulasi Anak Kos
          </p>
        </div>

        <div className="sak-pause-grid flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onResume();
            }}
            className="sak-pause-btn w-full h-[44px] rounded-xl bg-[#3F7A53] hover:bg-[#356947] active:scale-[0.98] border-2 border-[#2C563A] text-white font-display font-bold text-[15.5px] transition-transform cursor-pointer"
          >
            Lanjutkan
          </button>

          <button
            type="button"
            onClick={() => {
              const ok = SaveManager.saveGame(gameStore.state);
              soundFX.coin();
              setToast(ok ? 'Game berhasil disimpan!' : 'Gagal menyimpan game.');
            }}
            className="sak-pause-btn w-full h-[44px] rounded-xl bg-[#C96A2B] hover:bg-[#B55C22] active:scale-[0.98] border-2 border-[#8F4616] text-white font-display font-bold text-[15.5px] transition-transform cursor-pointer"
          >
            Simpan Game
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              setSlotsOpen(true);
            }}
            className="sak-pause-btn w-full h-[44px] rounded-xl bg-[#365775] hover:bg-[#2B4660] active:scale-[0.98] border-2 border-[#23394D] text-white font-display font-bold text-[14.5px] transition-transform cursor-pointer"
          >
            ☁️ Slot Save &amp; Cloud
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              const next: ControlMode = controlMode === 'tap' ? 'floating' : 'tap';
              SaveManager.setControlMode(next);
              setControlMode(next);
              onControlModeChange?.(next);
              setToast(
                next === 'tap'
                  ? 'Mode Tap-to-Move aktif!'
                  : 'Mode Joystick Mengambang aktif!'
              );
            }}
            className="sak-pause-btn w-full h-[44px] rounded-xl bg-[#365775] hover:bg-[#2E4B65] active:scale-[0.98] border-2 border-[#253E54] text-white font-display font-bold text-[15px] transition-transform cursor-pointer"
          >
            {controlMode === 'tap'
              ? 'Kontrol: Tap-to-Move'
              : 'Kontrol: Joystick Mengambang'}
          </button>

          <button
            type="button"
            onClick={() => {
              const nextBgm = !bgmEnabled;
              soundFX.setBgmEnabled(nextBgm);
              setBgmEnabled(nextBgm);
              soundFX.tap();
              setToast(nextBgm ? 'Musik BGM dinyalakan!' : 'Musik BGM dimatikan.');
            }}
            className={`sak-pause-btn w-full h-[44px] rounded-xl active:scale-[0.98] border-2 text-white font-display font-bold text-[15px] transition-transform cursor-pointer ${
              bgmEnabled
                ? 'bg-[#4E7A5B] hover:bg-[#41684C] border-[#355840]'
                : 'bg-[#A39382] hover:bg-[#918272] border-[#7A6B5C]'
            }`}
          >
            Musik BGM: {bgmEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              const next: GraphicsQuality = graphicsQuality === 'normal' ? 'low' : 'normal';
              SaveManager.setGraphicsQuality(next);
              setGraphicsQuality(next);
              setToast(
                next === 'low'
                  ? 'Grafis Ringan (Low) aktif — hemat baterai & RAM!'
                  : 'Grafis Normal aktif!'
              );
            }}
            className={`sak-pause-btn w-full h-[44px] rounded-xl active:scale-[0.98] border-2 font-display font-bold text-[15px] transition-transform cursor-pointer ${
              graphicsQuality === 'low'
                ? 'bg-[#7A543E] hover:bg-[#694633] border-[#523424] text-[#FFF5E4]'
                : 'bg-[#4E7A5B] hover:bg-[#41684C] border-[#355840] text-white'
            }`}
          >
            {graphicsQuality === 'low'
              ? 'Grafis: Ringan (Low)'
              : 'Grafis: Normal'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              const order: OrientationMode[] = ['auto', 'portrait', 'landscape'];
              const next = order[(order.indexOf(orientationMode) + 1) % order.length];
              SaveManager.setOrientationMode(next);
              setOrientationMode(next);
              setToast(
                next === 'auto'
                  ? 'Orientasi layar: Otomatis (Portrait & Landscape)'
                  : next === 'portrait'
                    ? 'Orientasi layar: Kunci Portrait'
                    : 'Orientasi layar: Mode Landscape aktif!'
              );
            }}
            className="sak-pause-btn w-full h-[44px] rounded-xl bg-[#6D4832] hover:bg-[#5B3B28] active:scale-[0.98] border-2 border-[#4A2E1B] text-[#FFF7E8] font-display font-bold text-[15px] transition-transform cursor-pointer"
          >
            {orientationMode === 'auto'
              ? 'Layar: Otomatis (Auto)'
              : orientationMode === 'portrait'
                ? 'Layar: Kunci Portrait'
                : 'Layar: Mode Landscape'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onReturnToTitle();
            }}
            className="sak-pause-btn sak-pause-btn-wide w-full h-[44px] rounded-xl bg-[#EFE3D2] hover:bg-[#E4D3BC] active:scale-[0.98] border-2 border-[#BFA689] text-[#4A2E1B] font-display font-bold text-[15.5px] transition-transform cursor-pointer"
          >
            Kembali ke Menu
          </button>

          {import.meta.env.DEV && onOpenDevCareerTester && (
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onOpenDevCareerTester();
              }}
              className="sak-pause-btn sak-pause-btn-wide w-full h-[42px] rounded-xl bg-[#274159] hover:bg-[#31506E] active:scale-[0.98] border-2 border-[#7EB2DD] text-[#FFF5E4] font-display font-bold text-[13.5px] transition-transform cursor-pointer"
            >
              🚀 [DEV] Tester Langsung Kerja (Atur IPK)
            </button>
          )}
        </div>

        <div className={showTrakteer ? 'sak-pause-bottom' : ''}>
          {/* Kartu Dukungan Trakteer (Web only) */}
          {showTrakteer && (
            <div className="mt-3.5 rounded-2xl bg-[#FFF4E2] border-2 border-[#DCA76F] p-3 text-center space-y-2">
              <p className="text-[11px] leading-relaxed text-[#5C3A22]">
                {SUPPORT_PITCH_TEXT}
              </p>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  openTrakteerSupport();
                }}
                className="w-full h-[36px] rounded-xl bg-[#C96A2B] hover:bg-[#B55C22] active:scale-[0.98] border-2 border-[#8F4616] text-white font-display font-bold text-[13.5px] transition-transform cursor-pointer"
              >
                ☕ Dukung di Trakteer
              </button>
            </div>
          )}

          <div className="mt-3.5 text-center space-y-1.5">
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                onOpenCredits();
              }}
              className="text-xs font-bold text-[#8E4E24] hover:underline cursor-pointer"
            >
              Credits &amp; Special Thanks
            </button>
            <p className="text-[10px] leading-snug text-[#7A5942]">
              {LOCAL_SAVE_NOTE_TEXT}
            </p>
          </div>
        </div>
      </div>

      {/* Crisp Toast Notification */}
      {toast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#2E6E48] border-2 border-[#B7E3C3] text-white font-display font-bold text-sm shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}

      <SaveSlotsModal
        open={slotsOpen}
        mode="manage"
        onClose={() => setSlotsOpen(false)}
        onLoadSlot={(slotId: SaveSlotId) => {
          setSlotsOpen(false);
          if (gameStore.loadSlot(slotId)) {
            setToast(`Slot ${slotId} dimuat!`);
            onResume();
          }
        }}
        onStartNewInSlot={(slotId: SaveSlotId) => {
          SaveManager.setActiveSlotId(slotId);
          setSlotsOpen(false);
          onReturnToTitle();
        }}
        onStatusMessage={(msg) => setToast(msg)}
      />
    </div>
  );
}
