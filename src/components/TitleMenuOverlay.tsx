import { useState } from 'react';
import {
  isTrakteerSupportVisible,
  LOCAL_SAVE_NOTE_TEXT,
  openTrakteerSupport,
} from '../config/support';
import { soundFX } from '../game/audio/SoundFX';
import {
  SaveManager,
  type ControlMode,
  type GraphicsQuality,
  type OrientationMode,
  type SaveSlotId,
} from '../utils/SaveManager';
import { SaveSlotsModal, type SaveSlotsMode } from './SaveSlotsModal';

interface TitleMenuOverlayProps {
  onContinue: () => void;
  onStartNew: () => void;
  onAudioToggle?: (muted: boolean) => void;
  onControlModeChange?: (mode: ControlMode) => void;
  onOpenCredits: () => void;
  onOpenDevCareerTester?: () => void;
}

export function TitleMenuOverlay({
  onContinue,
  onStartNew,
  onAudioToggle,
  onControlModeChange,
  onOpenCredits,
  onOpenDevCareerTester,
}: TitleMenuOverlayProps) {
  const [subModal, setSubModal] = useState<'none' | 'settings' | 'overwrite'>('none');
  const [slotsMode, setSlotsMode] = useState<SaveSlotsMode | null>(null);
  const [sfxMuted, setSfxMuted] = useState(() => soundFX.muted);
  const [bgmEnabled, setBgmEnabled] = useState(() => soundFX.isBgmEnabled());
  const [controlMode, setControlMode] = useState<ControlMode>(() =>
    SaveManager.getControlMode()
  );
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    SaveManager.getGraphicsQuality()
  );
  const [orientationMode, setOrientationMode] = useState<OrientationMode>(() =>
    SaveManager.getOrientationMode()
  );

  const hasSave = SaveManager.hasSave();
  const wasInterrupted = hasSave && SaveManager.wasInterruptedSession();
  const showTrakteer = isTrakteerSupportVisible();

  const stopProp = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      onPointerDown={stopProp}
      onClick={stopProp}
      className="sak-title-overlay absolute inset-0 z-30 flex flex-col justify-end pointer-events-none select-none px-6"
      style={{
        paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 14px)',
      }}
    >
      {/* Main Menu Block — leaves upper ~42% open for Phaser animated floating logo (or left half in landscape) */}
      <div className="sak-title-menu w-full max-w-[300px] mx-auto flex flex-col items-center pointer-events-auto mb-4 sm:mb-6">
        <p
          className="sak-title-tagline text-[13px] font-bold text-[#FFE7BD] tracking-wide text-center mb-4"
          style={{
            textShadow:
              '0 1px 3px rgba(34,18,10,0.95), 0 0 8px rgba(34,18,10,0.75)',
          }}
        >
          Hidup Mandiri di Kota Nawasena
        </p>

        {wasInterrupted && (
          <div className="w-full mb-2.5 px-3 py-2 rounded-2xl bg-[#1F442E]/95 border border-[#8CE0A7]/70 text-[#EAFCEF] text-center shadow-lg">
            <p className="text-[11px] font-bold leading-snug">
              Halaman sempat ter-reload — progres terakhirmu aman tersimpan!
            </p>
          </div>
        )}

        <div className="sak-title-btn-list w-full flex flex-col gap-3">
          {/* Lanjutkan */}
          <button
            type="button"
            disabled={!hasSave}
            onClick={() => {
              if (!hasSave) return;
              soundFX.tap();
              setSlotsMode('continue');
            }}
            className={`sak-title-btn w-full h-[50px] rounded-2xl font-display font-bold border-[3px] shadow-[0_4px_0_rgba(22,14,10,0.35)] transition-transform ${
              wasInterrupted ? 'text-[15.5px] ring-2 ring-[#A9E5BC]/75' : 'text-[18px]'
            } ${
              hasSave
                ? 'bg-[#3F7A53] hover:bg-[#366B48] active:scale-[0.97] border-[#2C563A] text-white cursor-pointer'
                : 'bg-[#5C534C]/80 border-[#3F3934]/75 text-[#B7ACA3] cursor-not-allowed'
            }`}
          >
            {wasInterrupted ? 'Lanjutkan Permainan Tersimpan' : 'Lanjutkan'}
          </button>

          {/* Mulai Baru */}
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              setSlotsMode('new');
            }}
            className="sak-title-btn w-full h-[50px] rounded-2xl font-display font-bold text-[18px] bg-[#C96A2B] hover:bg-[#B85E22] active:scale-[0.97] border-[3px] border-[#8F4616] text-white shadow-[0_4px_0_rgba(22,14,10,0.35)] transition-transform cursor-pointer"
          >
            Mulai Baru
          </button>

          {/* Pengaturan */}
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              setSfxMuted(soundFX.muted);
              setBgmEnabled(soundFX.isBgmEnabled());
              setControlMode(SaveManager.getControlMode());
              setGraphicsQuality(SaveManager.getGraphicsQuality());
              setSubModal('settings');
            }}
            className="sak-title-btn w-full h-[50px] rounded-2xl font-display font-bold text-[18px] bg-[#F6EAD5] hover:bg-[#EFE0C5] active:scale-[0.97] border-[3px] border-[#B99D79] text-[#4A2E1B] shadow-[0_4px_0_rgba(22,14,10,0.35)] transition-transform cursor-pointer"
          >
            Pengaturan
          </button>
        </div>

        {/* Secondary compact pill row: ☕ Dukung Dev (Web only) + Credits */}
        <div className="sak-title-pills w-full mt-3.5 flex items-center justify-center gap-2.5">
          {showTrakteer && (
            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                openTrakteerSupport();
              }}
              className="flex-1 h-[36px] px-3 rounded-full bg-[#FFF2DC]/95 hover:bg-[#FFE8C2] active:scale-95 border-2 border-[#C96A2B] text-[#7A3810] text-xs font-bold shadow-sm transition-transform cursor-pointer flex items-center justify-center gap-1"
            >
              <span>☕</span>
              <span>Dukung Dev</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onOpenCredits();
            }}
            className={`${
              showTrakteer ? 'flex-1' : 'w-[140px]'
            } h-[36px] px-3 rounded-full bg-[#F3E6D3]/95 hover:bg-[#EBD9BF] active:scale-95 border-2 border-[#B99D79] text-[#4A2E1B] text-xs font-bold shadow-sm transition-transform cursor-pointer`}
          >
            Credits
          </button>
        </div>

        {import.meta.env.DEV && onOpenDevCareerTester && (
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onOpenDevCareerTester();
            }}
            className="w-full h-[36px] rounded-xl bg-[#274159]/95 hover:bg-[#31506E] active:scale-[0.98] border-2 border-[#7EB2DD] text-[#FFF5E4] font-display font-bold text-xs shadow-md transition-transform cursor-pointer"
          >
            🚀 [DEV] Tester Langsung Kerja (Atur IPK)
          </button>
        )}
      </div>

      {/* Footer note */}
      <div className="sak-title-footer w-full max-w-[340px] mx-auto text-center space-y-1 pointer-events-none">
        <p
          className="text-[10.5px] leading-snug text-[#F2E2CC]/90"
          style={{ textShadow: '0 1px 2px rgba(20,12,8,0.9)' }}
        >
          {LOCAL_SAVE_NOTE_TEXT}
        </p>
        <p
          className="text-[10.5px] text-[#E7D5BC]/80 font-medium"
          style={{ textShadow: '0 1px 2px rgba(20,12,8,0.9)' }}
        >
          v1.0 • Web Early Access • Nawasena Games
        </p>
      </div>

      {/* Overwrite Save Confirm Modal */}
      {subModal === 'overwrite' && (
        <div
          onClick={() => setSubModal('none')}
          className="absolute inset-0 z-40 bg-[#0E0906]/65 backdrop-blur-[2px] flex items-center justify-center p-5 pointer-events-auto"
        >
          <div
            onClick={stopProp}
            className="w-full max-w-[326px] rounded-[22px] bg-[#FBF4E7] border-[3px] border-[#6D4832] p-5 shadow-2xl text-center"
          >
            <h2 className="font-display font-bold text-[21px] text-[#4A2E1B]">
              Mulai Game Baru?
            </h2>
            <p className="text-[13px] text-[#6D4832] leading-relaxed mt-2">
              Data simpanan lama akan tertimpa jika kamu memulai permainan baru.
            </p>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setSubModal('none');
                }}
                className="h-[44px] rounded-xl bg-[#EFE3D2] hover:bg-[#E4D3BC] active:scale-95 border-2 border-[#C4AE92] text-[#4A2E1B] font-display font-bold text-[15px] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setSubModal('none');
                  onStartNew();
                }}
                className="h-[44px] rounded-xl bg-[#C96A2B] hover:bg-[#B55C22] active:scale-95 border-2 border-[#8F4616] text-white font-display font-bold text-[15px] cursor-pointer"
              >
                Ya, Mulai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {subModal === 'settings' && (
        <div
          onClick={() => setSubModal('none')}
          className="absolute inset-0 z-40 bg-[#0E0906]/65 backdrop-blur-[2px] flex items-center justify-center p-5 pointer-events-auto"
        >
          <div
            onClick={stopProp}
            className="w-full max-w-[336px] rounded-[22px] bg-[#FBF4E7] border-[3px] border-[#6D4832] p-5 shadow-2xl"
          >
            <h2 className="font-display font-bold text-[21px] text-[#4A2E1B] text-center mb-4">
              Pengaturan
            </h2>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !sfxMuted;
                  soundFX.muted = nextMuted;
                  setSfxMuted(nextMuted);
                  onAudioToggle?.(nextMuted);
                  if (!nextMuted) soundFX.tap();
                }}
                className={`w-full h-[44px] rounded-xl font-display font-bold text-[15px] border-2 active:scale-[0.98] transition-transform cursor-pointer ${
                  sfxMuted
                    ? 'bg-[#D9CFC3] border-[#9B8F82] text-[#5D4F43]'
                    : 'bg-[#3F7A53] border-[#2C563A] text-white'
                }`}
              >
                Efek Suara (SFX): {sfxMuted ? 'OFF' : 'ON'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextBgm = !bgmEnabled;
                  setBgmEnabled(nextBgm);
                  soundFX.setBgmEnabled(nextBgm);
                  soundFX.tap();
                }}
                className={`w-full h-[44px] rounded-xl font-display font-bold text-[15px] border-2 active:scale-[0.98] transition-transform cursor-pointer ${
                  bgmEnabled
                    ? 'bg-[#3F7A53] border-[#2C563A] text-white'
                    : 'bg-[#D9CFC3] border-[#9B8F82] text-[#5D4F43]'
                }`}
              >
                Musik BGM: {bgmEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  const next: ControlMode = controlMode === 'tap' ? 'floating' : 'tap';
                  SaveManager.setControlMode(next);
                  setControlMode(next);
                  onControlModeChange?.(next);
                }}
                className="w-full h-[44px] rounded-xl font-display font-bold text-[15px] bg-[#365775] hover:bg-[#2E4B65] border-2 border-[#253E54] text-white active:scale-[0.98] transition-transform cursor-pointer"
              >
                {controlMode === 'tap'
                  ? 'Kontrol: Tap-to-Move'
                  : 'Kontrol: Joystick Mengambang'}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  const next: GraphicsQuality = graphicsQuality === 'normal' ? 'low' : 'normal';
                  SaveManager.setGraphicsQuality(next);
                  setGraphicsQuality(next);
                }}
                className={`w-full h-[44px] rounded-xl font-display font-bold text-[15px] border-2 active:scale-[0.98] transition-transform cursor-pointer ${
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
                }}
                className="w-full h-[44px] rounded-xl font-display font-bold text-[15px] bg-[#6D4832] hover:bg-[#5B3B28] border-2 border-[#4A2E1B] text-[#FFF7E8] active:scale-[0.98] transition-transform cursor-pointer"
              >
                {orientationMode === 'auto'
                  ? 'Layar: Otomatis (Portrait/Landscape)'
                  : orientationMode === 'portrait'
                    ? 'Layar: Kunci Portrait'
                    : 'Layar: Kunci Landscape'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setSubModal('none');
                  setSlotsMode('manage');
                }}
                className="w-full h-[44px] rounded-xl font-display font-bold text-[14.5px] bg-[#365775] hover:bg-[#2B4660] border-2 border-[#23394D] text-white active:scale-[0.98] transition-transform cursor-pointer"
              >
                ☁️ Akun, Slot Save &amp; Cloud
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFX.tap();
                setSubModal('none');
              }}
              className="w-full max-w-[210px] mx-auto mt-5 h-[42px] rounded-xl bg-[#C96A2B] hover:bg-[#B55C22] active:scale-95 border-2 border-[#8F4616] text-white font-display font-bold text-[15px] block cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <SaveSlotsModal
        open={slotsMode !== null}
        mode={slotsMode ?? 'continue'}
        onClose={() => setSlotsMode(null)}
        onLoadSlot={(slotId: SaveSlotId) => {
          SaveManager.setActiveSlotId(slotId);
          setSlotsMode(null);
          onContinue();
        }}
        onStartNewInSlot={(slotId: SaveSlotId) => {
          SaveManager.setActiveSlotId(slotId);
          setSlotsMode(null);
          onStartNew();
        }}
      />
    </div>
  );
}
