import { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { isTrakteerSupportVisible, openTrakteerSupport } from '../config/support';
import { soundFX } from '../game/audio/SoundFX';
import { formatRupiah, gameStore } from '../game/state/GameStore';
import { CloudSaveService, useCloudAuth } from '../services/cloudSave';
import {
  SAVE_SLOT_IDS,
  SaveManager,
  type SaveSlotId,
  type SaveSlotMeta,
} from '../utils/SaveManager';

export type SaveSlotsMode = 'continue' | 'new' | 'manage';

interface SaveSlotsModalProps {
  open: boolean;
  mode: SaveSlotsMode;
  onClose: () => void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onStartNewInSlot: (slotId: SaveSlotId) => void;
  onStatusMessage?: (msg: string) => void;
}

function formatDateShort(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function SaveSlotsModal({
  open,
  mode,
  onClose,
  onLoadSlot,
  onStartNewInSlot,
  onStatusMessage,
}: SaveSlotsModalProps) {
  const cloud = useCloudAuth();
  const [localMetas, setLocalMetas] = useState<Record<SaveSlotId, SaveSlotMeta | null>>(() =>
    SaveManager.getAllSlotMetas()
  );
  const [busySlot, setBusySlot] = useState<SaveSlotId | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SaveSlotId | null>(null);
  const [confirmOverwriteSlot, setConfirmOverwriteSlot] = useState<SaveSlotId | null>(null);
  const [conflict, setConflict] = useState<{
    slotId: SaveSlotId;
    localMeta: SaveSlotMeta;
    cloudMeta: SaveSlotMeta;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importTargetSlotRef = useRef<SaveSlotId>(1);

  const showTrakteer = isTrakteerSupportVisible();

  const refreshLocal = () => {
    setLocalMetas(SaveManager.getAllSlotMetas());
  };

  useEffect(() => {
    if (!open) {
      setConfirmDeleteSlot(null);
      setConfirmOverwriteSlot(null);
      setConflict(null);
      setFeedback(null);
      return;
    }
    refreshLocal();
  }, [open]);

  if (!open) return null;

  const stopProp = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const notify = (ok: boolean, text: string) => {
    setFeedback({ ok, text });
    onStatusMessage?.(text);
  };

  const isSlotUnlocked = (slotId: SaveSlotId) => slotId === 1 || cloud.isSupporter;

  const handleUpload = async (slotId: SaveSlotId) => {
    const localState = SaveManager.loadSlot(slotId);
    if (!localState) {
      notify(false, `Slot ${slotId} kosong, belum ada save lokal untuk diunggah.`);
      return;
    }
    setBusySlot(slotId);
    const res = await CloudSaveService.uploadSlot(slotId, localState);
    setBusySlot(null);
    if (res.ok) {
      soundFX.coin();
      notify(true, `Slot ${slotId} berhasil disimpan ke Cloud!`);
      refreshLocal();
    } else {
      notify(false, res.error || 'Gagal mengunggah ke Cloud.');
    }
  };

  const handleDownload = async (slotId: SaveSlotId) => {
    setBusySlot(slotId);
    const res = await CloudSaveService.downloadSlot(slotId);
    setBusySlot(null);
    if (!res.ok || !res.state) {
      notify(false, res.error || 'Gagal menarik save dari Cloud.');
      return;
    }
    const ok = gameStore.applyExternalState(res.state, slotId);
    if (ok) {
      soundFX.coin();
      refreshLocal();
      notify(true, `Save Cloud Slot ${slotId} berhasil dimuat!`);
      onLoadSlot(slotId);
    } else {
      notify(false, 'Data save Cloud tidak dapat dimuat.');
    }
  };

  const handleSelectSlotForContinue = (slotId: SaveSlotId) => {
    if (!isSlotUnlocked(slotId)) return;
    const localMeta = localMetas[slotId];
    const cloudMeta = cloud.isSupporter ? cloud.cloudMetas[slotId] : null;

    if (cloud.isSupporter && cloudMeta && localMeta && CloudSaveService.hasConflict(localMeta, cloudMeta)) {
      setConflict({ slotId, localMeta, cloudMeta });
      return;
    }
    if (!localMeta && cloud.isSupporter && cloudMeta) {
      void handleDownload(slotId);
      return;
    }
    if (!localMeta) return;
    soundFX.tap();
    onLoadSlot(slotId);
  };

  const handleSelectSlotForNew = (slotId: SaveSlotId) => {
    if (!isSlotUnlocked(slotId)) return;
    if (localMetas[slotId] || (cloud.isSupporter && cloud.cloudMetas[slotId])) {
      setConfirmOverwriteSlot(slotId);
      return;
    }
    soundFX.tap();
    onStartNewInSlot(slotId);
  };

  const handleExportJson = (slotId: SaveSlotId) => {
    const ok = SaveManager.downloadSaveJson(slotId);
    if (ok) {
      soundFX.coin();
      notify(true, `Cadangan Slot ${slotId} berhasil disimpan ke HP.`);
    } else {
      notify(false, `Slot ${slotId} kosong atau browser memblokir unduhan.`);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = SaveManager.parseImportedSaveJson(text);
      if (!parsed.ok || !parsed.state) {
        notify(false, parsed.error || 'File backup tidak valid.');
        return;
      }
      const targetSlot = importTargetSlotRef.current;
      const ok = gameStore.applyExternalState(parsed.state, targetSlot);
      if (ok) {
        soundFX.coin();
        refreshLocal();
        notify(true, `Backup berhasil diimpor ke Slot ${targetSlot}!`);
      } else {
        notify(false, 'Struktur data save tidak cocok.');
      }
    } catch {
      notify(false, 'Gagal membaca file backup.');
    }
  };

  const title =
    mode === 'new'
      ? 'Pilih Slot Permainan Baru'
      : mode === 'continue'
        ? 'Pilih Slot Lanjutkan'
        : 'Akun, Slot Save & Cloud';

  return (
    <div
      onPointerDown={stopProp}
      onClick={onClose}
      className="absolute inset-0 z-50 bg-[#0E0906]/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 pointer-events-auto select-none"
    >
      <div
        onClick={stopProp}
        className="w-full max-w-[420px] max-h-[90dvh] flex flex-col rounded-[24px] bg-[#FBF4E7] border-[3px] border-[#6D4832] shadow-2xl overflow-hidden text-[#4A2E1B]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#6D4832] text-[#FFF7E8] shrink-0">
          <h2 className="font-display font-bold text-base sm:text-lg leading-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto cozy-scroll flex-1">
          {feedback && (
            <div
              className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                feedback.ok
                  ? 'bg-[#E6F5EC] border-[#4E7A5B]/50 text-[#255235]'
                  : 'bg-[#FCE8E2] border-[#D66B4F]/60 text-[#8F311B]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Account & Cloud Status Card */}
          <div className="p-3 rounded-2xl bg-[#F3E6D1] border border-[#6D4832]/25 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#6D4832] flex items-center gap-1">
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Akun &amp; Cloud Save</span>
                </p>
                <p className="text-xs font-extrabold truncate mt-0.5">
                  {!cloud.configured
                    ? 'Mode Guest (Cloud belum dikonfigurasi)'
                    : cloud.user
                      ? cloud.email || 'Akun Google'
                      : 'Mode Guest (Belum login Google)'}
                </p>
              </div>
              {cloud.user && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                    cloud.isSupporter
                      ? 'bg-[#3F7A53] text-white'
                      : 'bg-[#D9C7B0] text-[#5C412C]'
                  }`}
                >
                  {cloud.isSupporter ? 'Supporter Aktif' : 'Gratis'}
                </span>
              )}
            </div>

            {cloud.configured && (
              <div className="flex flex-wrap gap-1.5">
                {!cloud.user ? (
                  <button
                    type="button"
                    onClick={async () => {
                      soundFX.tap();
                      const res = await CloudSaveService.signInWithGoogle();
                      if (!res.ok) notify(false, res.error || 'Gagal login Google.');
                    }}
                    className="flex-1 min-w-[140px] h-[34px] px-3 rounded-xl bg-[#365775] hover:bg-[#2B4660] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Masuk dengan Google
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={cloud.checkingSupporter}
                      onClick={async () => {
                        soundFX.tap();
                        const ok = await CloudSaveService.refreshSupporterAndSaves();
                        notify(
                          ok,
                          ok
                            ? 'Status Supporter aktif! Slot 2–3 & Cloud Save terbuka.'
                            : 'Belum terdaftar sebagai Supporter (>= Rp5.000).'
                        );
                      }}
                      className="flex-1 h-[32px] px-2.5 rounded-lg bg-[#EFE0C7] hover:bg-[#E4D1B1] border border-[#6D4832]/30 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${cloud.checkingSupporter ? 'animate-spin' : ''}`}
                      />
                      Cek Ulang Status
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        soundFX.tap();
                        await CloudSaveService.signOut();
                        notify(true, 'Berhasil keluar dari akun Google.');
                      }}
                      className="h-[32px] px-2.5 rounded-lg bg-[#E9DAC6] hover:bg-[#DFCCB3] border border-[#6D4832]/30 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                      Keluar
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Free JSON Backup Import/Export note */}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          {/* 3 Save Slots */}
          <div className="space-y-2.5">
            {SAVE_SLOT_IDS.map((slotId) => {
              const unlocked = isSlotUnlocked(slotId);
              const localMeta = localMetas[slotId];
              const cloudMeta = cloud.isSupporter ? cloud.cloudMetas[slotId] : null;
              const isBusy = busySlot === slotId;
              const isActiveSlot = SaveManager.getActiveSlotId() === slotId;

              if (!unlocked) {
                return (
                  <div
                    key={slotId}
                    className="px-3 py-2.5 rounded-2xl bg-[#EAE0D2] border-2 border-dashed border-[#A8927B] flex items-center justify-between gap-2"
                  >
                    <span className="font-display font-bold text-sm flex items-center gap-1.5 text-[#5D4837]">
                      <Lock className="w-3.5 h-3.5 text-[#B5652E]" />
                      Slot {slotId}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#C96A2B]/15 text-[#9B4C19] text-[10px] font-extrabold">
                      Terkunci · Supporter
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={slotId}
                  className={`p-3 rounded-2xl border-2 space-y-2 ${
                    isActiveSlot
                      ? 'bg-[#FFF8EC] border-[#3F7A53]'
                      : 'bg-[#FFFDF8] border-[#6D4832]/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm flex items-center gap-1.5">
                      Slot {slotId}
                      {slotId === 1 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#E6F5EC] text-[#2E5D3C] text-[9.5px] font-extrabold">
                          Gratis
                        </span>
                      )}
                      {isActiveSlot && (
                        <span className="px-1.5 py-0.5 rounded bg-[#3F7A53] text-white text-[9.5px] font-extrabold">
                          Aktif
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] font-semibold text-[#7A5942]">
                      {localMeta ? `Lokal: ${formatDateShort(localMeta.updatedAt)}` : 'Lokal Kosong'}
                    </span>
                  </div>

                  {localMeta ? (
                    <div className="text-[11px] text-[#5C3D2B] space-y-0.5">
                      <p className="font-bold text-[#3E2414]">
                        {localMeta.playerName} &middot; {localMeta.major}
                      </p>
                      <p className="tabular-nums">
                        Smt {localMeta.semester} ({localMeta.qLabel}) &middot; Hari {localMeta.day}{' '}
                        &middot; {formatRupiah(localMeta.money)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11px] italic text-[#8D7661]">Belum ada data simpanan lokal.</p>
                  )}

                  {cloudMeta && (
                    <p className="text-[10px] font-semibold text-[#365775] flex items-center gap-1">
                      <Cloud className="w-3 h-3" />
                      Cloud: Hari {cloudMeta.day} · {formatRupiah(cloudMeta.money)} (
                      {formatDateShort(cloudMeta.updatedAt)})
                    </p>
                  )}

                  {/* Primary Action Row */}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {mode === 'continue' && (
                      <button
                        type="button"
                        disabled={(!localMeta && !cloudMeta) || isBusy}
                        onClick={() => handleSelectSlotForContinue(slotId)}
                        className={`flex-1 h-[34px] rounded-xl text-xs font-bold cursor-pointer ${
                          localMeta || cloudMeta
                            ? 'bg-[#3F7A53] hover:bg-[#346645] text-white'
                            : 'bg-[#D6C7B5] text-[#7D6C5A] cursor-not-allowed'
                        }`}
                      >
                        Muat Slot {slotId}
                      </button>
                    )}

                    {mode === 'new' && (
                      <button
                        type="button"
                        onClick={() => handleSelectSlotForNew(slotId)}
                        className="flex-1 h-[34px] rounded-xl bg-[#C96A2B] hover:bg-[#B45C22] text-white text-xs font-bold cursor-pointer"
                      >
                        {localMeta ? `Timpa & Mulai di Slot ${slotId}` : `Mulai Baru di Slot ${slotId}`}
                      </button>
                    )}

                    {mode === 'manage' && (
                      <>
                        {localMeta && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFX.tap();
                              onLoadSlot(slotId);
                            }}
                            className="flex-1 h-[32px] rounded-lg bg-[#3F7A53] hover:bg-[#346645] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Muat Slot
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleExportJson(slotId)}
                          disabled={!localMeta}
                          className="h-[32px] px-2 rounded-lg bg-[#EFE0C7] hover:bg-[#E4D1B1] disabled:opacity-40 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                          title="Simpan Cadangan ke HP"
                        >
                          <Download className="w-3 h-3 shrink-0" />
                          <span>Simpan Cadangan ke HP</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            importTargetSlotRef.current = slotId;
                            fileInputRef.current?.click();
                          }}
                          className="h-[32px] px-2 rounded-lg bg-[#EFE0C7] hover:bg-[#E4D1B1] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                          title="Muat Cadangan"
                        >
                          <Upload className="w-3 h-3 shrink-0" />
                          <span>Muat Cadangan</span>
                        </button>
                        {localMeta && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlot(slotId)}
                            className="h-[32px] px-2 rounded-lg bg-[#FCE8E2] hover:bg-[#F7D3C9] text-[#9A3820] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            title="Hapus Slot"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {/* Cloud Upload / Download buttons for Supporters */}
                  {cloud.isSupporter && mode !== 'new' && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#6D4832]/15">
                      <button
                        type="button"
                        disabled={!localMeta || isBusy}
                        onClick={() => handleUpload(slotId)}
                        className="h-[30px] rounded-lg bg-[#365775] hover:bg-[#2B4660] disabled:opacity-40 text-white text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CloudUpload className="w-3 h-3" />
                        Simpan ke Cloud
                      </button>
                      <button
                        type="button"
                        disabled={!cloudMeta || isBusy}
                        onClick={() => handleDownload(slotId)}
                        className="h-[30px] rounded-lg bg-[#4E7A5B] hover:bg-[#3F654B] disabled:opacity-40 text-white text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CloudDownload className="w-3 h-3" />
                        Tarik dari Cloud
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {!cloud.isSupporter && (
              <div className="p-3 rounded-2xl bg-[#FFF4E2] border-2 border-[#DCA76F] space-y-2">
                <p className="text-[11px] leading-relaxed text-[#5C3A22]">
                  Slot 1 gratis + <strong>simpan cadangan file di HP</strong> sudah aman untuk semua.
                  Buka <strong>Slot 2–3</strong> &amp; <strong>Cloud Save Google</strong> dengan
                  traktir kopi minimal <strong>Rp5.000 sekali bayar</strong> di Trakteer (jangan
                  lupa tulis <strong>email Google yang dipakai login</strong> di pesan dukungan ya!).
                </p>
                {showTrakteer && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap();
                      openTrakteerSupport();
                    }}
                    className="w-full h-[36px] rounded-xl bg-[#C96A2B] hover:bg-[#B45C22] active:scale-[0.98] text-white text-xs font-display font-bold shadow-xs cursor-pointer"
                  >
                    ☕ Dukung di Trakteer
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      {confirmDeleteSlot !== null && (
        <div
          onClick={stopProp}
          className="absolute inset-0 z-60 bg-[#0E0906]/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[310px] rounded-2xl bg-[#FBF4E7] border-2 border-[#6D4832] p-4 space-y-3 text-center shadow-2xl">
            <h3 className="font-display font-bold text-base">
              Hapus Slot {confirmDeleteSlot}?
            </h3>
            <p className="text-xs text-[#6D4832]">
              Data simpanan lokal di Slot {confirmDeleteSlot} akan dihapus permanen.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteSlot(null)}
                className="h-[38px] rounded-xl bg-[#EFE0C7] font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const sId = confirmDeleteSlot;
                  setConfirmDeleteSlot(null);
                  SaveManager.deleteSlot(sId);
                  if (cloud.isSupporter) {
                    await CloudSaveService.deleteCloudSlot(sId);
                  }
                  refreshLocal();
                  notify(true, `Slot ${sId} berhasil dihapus.`);
                }}
                className="h-[38px] rounded-xl bg-[#B84A39] text-white font-bold text-xs cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overwrite Confirmation */}
      {confirmOverwriteSlot !== null && (
        <div
          onClick={stopProp}
          className="absolute inset-0 z-60 bg-[#0E0906]/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[310px] rounded-2xl bg-[#FBF4E7] border-2 border-[#6D4832] p-4 space-y-3 text-center shadow-2xl">
            <h3 className="font-display font-bold text-base">
              Timpa Slot {confirmOverwriteSlot}?
            </h3>
            <p className="text-xs text-[#6D4832]">
              Permainan baru akan menimpa data lama di Slot {confirmOverwriteSlot}. Disarankan
              simpan cadangan file di HP dulu jika masih diperlukan.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmOverwriteSlot(null)}
                className="h-[38px] rounded-xl bg-[#EFE0C7] font-bold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const sId = confirmOverwriteSlot;
                  setConfirmOverwriteSlot(null);
                  onStartNewInSlot(sId);
                }}
                className="h-[38px] rounded-xl bg-[#C96A2B] text-white font-bold text-xs cursor-pointer"
              >
                Ya, Timpa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conflict Resolution Modal */}
      {conflict && (
        <div
          onClick={stopProp}
          className="absolute inset-0 z-60 bg-[#0E0906]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[340px] rounded-2xl bg-[#FBF4E7] border-2 border-[#6D4832] p-4 space-y-3 shadow-2xl">
            <h3 className="font-display font-bold text-base text-center">
              Konflik Save Slot {conflict.slotId}
            </h3>
            <p className="text-[11px] text-center text-[#6D4832]">
              Save di perangkat ini dan di Cloud memiliki waktu simpan berbeda. Pilih data yang
              ingin dipakai:
            </p>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#FFF8EC] border border-[#6D4832]/30">
                <p className="font-bold text-[#4A2E1B]">📱 Save Perangkat Ini</p>
                <p className="text-[11px] tabular-nums">
                  {conflict.localMeta.major} · Hari {conflict.localMeta.day} ·{' '}
                  {formatRupiah(conflict.localMeta.money)}
                </p>
                <p className="text-[10px] text-[#7A5942]">
                  {formatDateShort(conflict.localMeta.updatedAt)}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#EEF3F7] border border-[#365775]/40">
                <p className="font-bold text-[#274159]">☁️ Save Cloud</p>
                <p className="text-[11px] tabular-nums">
                  {conflict.cloudMeta.major} · Hari {conflict.cloudMeta.day} ·{' '}
                  {formatRupiah(conflict.cloudMeta.money)}
                </p>
                <p className="text-[10px] text-[#4C6A85]">
                  {formatDateShort(conflict.cloudMeta.updatedAt)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const sId = conflict.slotId;
                  setConflict(null);
                  onLoadSlot(sId);
                }}
                className="h-[40px] px-2 rounded-xl bg-[#6D4832] hover:bg-[#5B3B28] text-white font-bold text-[11px] cursor-pointer"
              >
                Pakai Save Perangkat Ini
              </button>
              <button
                type="button"
                onClick={() => {
                  const sId = conflict.slotId;
                  setConflict(null);
                  void handleDownload(sId);
                }}
                className="h-[40px] px-2 rounded-xl bg-[#365775] hover:bg-[#2B4660] text-white font-bold text-[11px] cursor-pointer"
              >
                Pakai Save Cloud
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
