import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type { GameState } from '../game/types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  buildSaveSlotMeta,
  SAVE_SCHEMA_VERSION,
  type SaveSlotId,
  type SaveSlotMeta,
} from '../utils/SaveManager';

export interface CloudSaveRow {
  slot_id: SaveSlotId;
  schema_version: number;
  player_name: string;
  major: string;
  semester: number;
  q_label: string;
  day: number;
  money: number;
  save_data: GameState;
  updated_at: string;
}

export interface CloudAuthSnapshot {
  configured: boolean;
  loading: boolean;
  user: User | null;
  email: string | null;
  isSupporter: boolean;
  totalAmount: number;
  checkingSupporter: boolean;
  cloudMetas: Record<SaveSlotId, SaveSlotMeta | null>;
  lastError: string | null;
}

const initialSnapshot: CloudAuthSnapshot = {
  configured: isSupabaseConfigured,
  loading: isSupabaseConfigured,
  user: null,
  email: null,
  isSupporter: false,
  totalAmount: 0,
  checkingSupporter: false,
  cloudMetas: { 1: null, 2: null, 3: null },
  lastError: null,
};

let snapshot: CloudAuthSnapshot = { ...initialSnapshot };
const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  listeners.forEach((fn) => fn());
}

function updateSnapshot(patch: Partial<CloudAuthSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  emit();
}

function rowToMeta(row: Partial<CloudSaveRow>): SaveSlotMeta | null {
  const slot = row.slot_id;
  if (slot !== 1 && slot !== 2 && slot !== 3) return null;
  return {
    slotId: slot,
    schemaVersion: Number(row.schema_version) || SAVE_SCHEMA_VERSION,
    playerName: row.player_name || 'Mahasiswa',
    major: row.major || 'S1 Teknik Informatika (IT)',
    semester: Number(row.semester) || 1,
    qLabel: row.q_label || 'Q1',
    day: Number(row.day) || 1,
    money: Number(row.money) || 0,
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export const CloudSaveService = {
  getSnapshot(): CloudAuthSnapshot {
    return snapshot;
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    this.init();
    return () => {
      listeners.delete(listener);
    };
  },

  init(): void {
    if (initialized) return;
    initialized = true;
    if (!supabase) {
      updateSnapshot({ configured: false, loading: false });
      return;
    }
    supabase.auth
      .getSession()
      .then(({ data }) => {
        const user = data.session?.user ?? null;
        updateSnapshot({
          user,
          email: user?.email?.trim().toLowerCase() ?? null,
          loading: false,
        });
        if (user?.email) {
          void this.refreshSupporterAndSaves(user);
        }
      })
      .catch(() => {
        updateSnapshot({ loading: false });
      });

    supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      if (!user) {
        updateSnapshot({
          user: null,
          email: null,
          isSupporter: false,
          totalAmount: 0,
          cloudMetas: { 1: null, 2: null, 3: null },
          loading: false,
        });
        return;
      }
      updateSnapshot({
        user,
        email: user.email?.trim().toLowerCase() ?? null,
        loading: false,
      });
      void this.refreshSupporterAndSaves(user);
    });
  },

  async signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
    if (!supabase) {
      return { ok: false, error: 'Cloud save belum dikonfigurasi di environment ini.' };
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          // Always redirect to origin root so Vite relative ./assets/ paths never break
          redirectTo: window.location.origin,
        },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal membuka login Google.' };
    }
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore signOut errors
    }
    updateSnapshot({
      user: null,
      email: null,
      isSupporter: false,
      totalAmount: 0,
      cloudMetas: { 1: null, 2: null, 3: null },
      lastError: null,
    });
  },

  async refreshSupporterAndSaves(userOverride?: User): Promise<boolean> {
    if (!supabase) return false;
    const user = userOverride ?? snapshot.user;
    const email = user?.email?.trim().toLowerCase();
    if (!user || !email) return false;

    updateSnapshot({ checkingSupporter: true, lastError: null });
    try {
      const { data: sup, error: supErr } = await supabase
        .from('supporters')
        .select('is_supporter, total_amount')
        .eq('email', email)
        .maybeSingle();

      if (supErr) {
        updateSnapshot({ checkingSupporter: false, lastError: supErr.message });
        return false;
      }

      const isSupporter = Boolean(sup?.is_supporter);
      const totalAmount = Number(sup?.total_amount) || 0;

      const metas: Record<SaveSlotId, SaveSlotMeta | null> = { 1: null, 2: null, 3: null };
      if (isSupporter) {
        const { data: rows } = await supabase
          .from('game_saves')
          .select('slot_id, schema_version, player_name, major, semester, q_label, day, money, updated_at')
          .eq('user_id', user.id);
        if (Array.isArray(rows)) {
          for (const row of rows) {
            const m = rowToMeta(row as Partial<CloudSaveRow>);
            if (m) metas[m.slotId] = m;
          }
        }
      }

      updateSnapshot({
        isSupporter,
        totalAmount,
        cloudMetas: metas,
        checkingSupporter: false,
      });
      return isSupporter;
    } catch (err) {
      updateSnapshot({
        checkingSupporter: false,
        lastError: err instanceof Error ? err.message : 'Gagal memeriksa status supporter.',
      });
      return false;
    }
  },

  async uploadSlot(
    slotId: SaveSlotId,
    state: GameState
  ): Promise<{ ok: boolean; error?: string; meta?: SaveSlotMeta }> {
    if (!supabase || !snapshot.user) {
      return { ok: false, error: 'Silakan masuk dengan Google terlebih dahulu.' };
    }
    if (!snapshot.isSupporter) {
      return { ok: false, error: 'Cloud Save khusus Supporter Trakteer (>= Rp5.000).' };
    }
    try {
      const nowIso = new Date().toISOString();
      const meta = buildSaveSlotMeta(slotId, state, nowIso);
      const { error } = await supabase.from('game_saves').upsert(
        {
          user_id: snapshot.user.id,
          slot_id: slotId,
          schema_version: SAVE_SCHEMA_VERSION,
          player_name: meta.playerName,
          major: meta.major,
          semester: meta.semester,
          q_label: meta.qLabel,
          day: meta.day,
          money: meta.money,
          save_data: state,
          updated_at: nowIso,
        },
        { onConflict: 'user_id,slot_id' }
      );
      if (error) return { ok: false, error: error.message };
      updateSnapshot({
        cloudMetas: { ...snapshot.cloudMetas, [slotId]: meta },
      });
      return { ok: true, meta };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal menyimpan ke cloud.' };
    }
  },

  async downloadSlot(
    slotId: SaveSlotId
  ): Promise<{ ok: boolean; state?: GameState; meta?: SaveSlotMeta; error?: string }> {
    if (!supabase || !snapshot.user) {
      return { ok: false, error: 'Silakan masuk dengan Google terlebih dahulu.' };
    }
    if (!snapshot.isSupporter) {
      return { ok: false, error: 'Cloud Save khusus Supporter Trakteer (>= Rp5.000).' };
    }
    try {
      const { data, error } = await supabase
        .from('game_saves')
        .select('slot_id, schema_version, player_name, major, semester, q_label, day, money, save_data, updated_at')
        .eq('user_id', snapshot.user.id)
        .eq('slot_id', slotId)
        .maybeSingle();

      if (error) return { ok: false, error: error.message };
      if (!data || !data.save_data) {
        return { ok: false, error: `Belum ada save cloud di Slot ${slotId}.` };
      }
      const meta = rowToMeta(data as Partial<CloudSaveRow>) ?? undefined;
      if (meta) {
        updateSnapshot({
          cloudMetas: { ...snapshot.cloudMetas, [slotId]: meta },
        });
      }
      return { ok: true, state: data.save_data as GameState, meta };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal menarik save dari cloud.' };
    }
  },

  async deleteCloudSlot(slotId: SaveSlotId): Promise<{ ok: boolean; error?: string }> {
    if (!supabase || !snapshot.user || !snapshot.isSupporter) return { ok: true };
    try {
      const { error } = await supabase
        .from('game_saves')
        .delete()
        .eq('user_id', snapshot.user.id)
        .eq('slot_id', slotId);
      if (error) return { ok: false, error: error.message };
      updateSnapshot({
        cloudMetas: { ...snapshot.cloudMetas, [slotId]: null },
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal menghapus save cloud.' };
    }
  },

  /**
   * Returns true if both local and cloud saves exist and their timestamps
   * differ by more than 5 seconds (worth asking the user which save to keep).
   */
  hasConflict(localMeta: SaveSlotMeta | null, cloudMeta: SaveSlotMeta | null): boolean {
    if (!localMeta || !cloudMeta) return false;
    const tLocal = Date.parse(localMeta.updatedAt);
    const tCloud = Date.parse(cloudMeta.updatedAt);
    if (!Number.isFinite(tLocal) || !Number.isFinite(tCloud)) return true;
    return Math.abs(tLocal - tCloud) > 5000;
  },
};

export function useCloudAuth(): CloudAuthSnapshot {
  const [snap, setSnap] = useState<CloudAuthSnapshot>(() => CloudSaveService.getSnapshot());
  useEffect(() => {
    return CloudSaveService.subscribe(() => {
      setSnap(CloudSaveService.getSnapshot());
    });
  }, []);
  return snap;
}
