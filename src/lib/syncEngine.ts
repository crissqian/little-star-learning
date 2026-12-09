import { supabase } from '@/lib/supabaseClient';
import type { AppState } from '@/types';
import { createDefaultState, migrateRewardCatalog, migrateAppState } from '@/lib/defaultState';

const LOCAL_KEY = 'star_island_state';
const CODE_KEY = 'star_island_family_code';
const SYNC_DEBOUNCE_MS = 2000;

type ConflictHandler = () => void;

let currentState: AppState | null = null;
let currentRev = 0;
let currentDevice = '';
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let listeners: Array<(s: AppState) => void> = [];
let isSyncing = false;
let conflictHandler: ConflictHandler | null = null;
let conflictBanner = false;
let initError = '';

// 云端连通状态：早期版本同步失败是静默的，界面上完全看不出来，
// 结果孩子攒的星星只在本地存了一周。这里显式记录，首页给出提示。
let cloudOk = true;
let cloudError = '';

export function getCloudStatus(): { ok: boolean; error: string } {
  return { ok: cloudOk, error: cloudError };
}

// ---- Device ID ----

function getDeviceId(): string {
  let id = localStorage.getItem('star_island_device');
  if (!id) {
    id = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('star_island_device', id);
  }
  return id;
}

// ---- Local cache ----

function loadLocalCache(): AppState | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    // 旧缓存就地升级：奖励价目表对齐 + 补齐新字段（都只动结构，不动余额）
    const catalogChanged = migrateRewardCatalog(parsed);
    const shapeChanged = migrateAppState(parsed);
    if (catalogChanged || shapeChanged) {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveLocalCache(state: AppState) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
}

/** 只读地看一眼本机缓存，用于「先渲染再同步」的秒开路径 */
export function peekLocalCache(): AppState | null {
  const cached = loadLocalCache();
  if (cached) currentDevice = currentDevice || getDeviceId();
  return cached;
}

// ---- Family code ----

export function getStoredFamilyCode(): string {
  return localStorage.getItem(CODE_KEY) || '';
}

export function setStoredFamilyCode(code: string) {
  localStorage.setItem(CODE_KEY, code);
}

// ---- Listeners ----

export function subscribeState(fn: (s: AppState) => void): () => void {
  listeners.push(fn);
  if (currentState) fn(currentState);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

function notifyListeners() {
  if (!currentState) return;
  listeners.forEach((fn) => fn(currentState!));
}

export function getState(): AppState {
  return currentState!;
}

export function hasConflict(): boolean {
  return conflictBanner;
}

export function clearConflict() {
  conflictBanner = false;
}

export function setConflictHandler(handler: ConflictHandler) {
  conflictHandler = handler;
}

export function getInitError(): string {
  return initError;
}

// ---- Merge payload into AppState ----

function mergePayload(familyCode: string, payload: Record<string, unknown> | null | undefined): AppState {
  if (!payload || Object.keys(payload).length === 0) {
    return createDefaultState(familyCode);
  }
  const def = createDefaultState(familyCode);
  const merged = { ...def, ...payload, familyCode } as AppState;
  // Normalize garden: old shape was array, new shape is { plots: GardenPlot[] }
  const rawGarden = (payload as Record<string, unknown>).garden;
  if (!rawGarden || typeof rawGarden !== 'object' || !Array.isArray((rawGarden as { plots?: unknown }).plots)) {
    merged.garden = def.garden;
  }
  // 云端旧数据里的奖励价目表同样升级到当前版本（只动价格/名称，余额与记录保留）
  migrateRewardCatalog(merged);
  migrateAppState(merged);
  return merged;
}

// ---- Normalize RPC result: user RPCs may return { ok, err, ... } ----

interface RpcResult {
  ok?: boolean;
  err?: string;
  rev?: number;
  payload?: Record<string, unknown> | null;
}

function extractRpc(data: unknown): RpcResult {
  if (data === null || data === undefined) return { ok: false, err: 'empty' };
  if (typeof data === 'boolean') return { ok: data };
  if (typeof data === 'object') return data as RpcResult;
  return { ok: false, err: 'unknown format' };
}

// ---- 回到前台时补拉云端 ----
//
// 为什么需要：页面长时间开着不动时，云端被别的设备改了，本机完全感知不到，
// 会一直显示旧的数字（孩子会以为星星丢了）。这里在重新获得焦点时拉一次，
// 只有云端 rev 更大才覆盖本地，避免把刚改还没推上去的内容冲掉。

export async function pullFromCloud(): Promise<boolean> {
  const code = getStoredFamilyCode();
  if (!code || !currentState) return false;
  // 有本地改动还在等推送（2 秒防抖）时不要拉，否则会覆盖掉刚做的操作
  if (isSyncing || debounceTimer) return false;
  isSyncing = true;
  try {
    const { data, error } = await supabase.rpc('load_state', { p_code: code });
    if (error) {
      cloudOk = false;
      cloudError = error.message || '云端未连接';
      return false;
    }
    cloudOk = true;
    cloudError = '';
    const lr = extractRpc(data);
    const hasPayload = !!lr.payload && Object.keys(lr.payload).length > 0;
    const remoteRev = lr.rev || 0;
    if (hasPayload && remoteRev > currentRev) {
      const remote = mergePayload(code, lr.payload);
      remote.rev = remoteRev;
      currentState = remote;
      currentRev = remoteRev;
      saveLocalCache(remote);
      notifyListeners();
      return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    isSyncing = false;
  }
}

// ---- Init: load_state, create_family if empty ----

export async function initState(familyCode: string): Promise<AppState> {
  setStoredFamilyCode(familyCode);
  currentDevice = getDeviceId();
  isSyncing = true;
  initError = '';

  try {
    // 1) Try load_state
    const { data: loadData, error: loadError } = await supabase.rpc('load_state', {
      p_code: familyCode,
    });

    if (loadError) {
      // Network or RPC error — fall back to local cache
      cloudOk = false;
      cloudError = loadError.message || '云端未连接';
      const cached = loadLocalCache();
      if (cached) {
        currentState = cached;
        currentRev = cached.rev || 0;
      } else {
        currentState = createDefaultState(familyCode);
        currentRev = 0;
        saveLocalCache(currentState);
      }
      return currentState;
    }

    const lr = extractRpc(loadData);
    cloudOk = true;
    cloudError = '';
    const hasPayload = lr.payload && Object.keys(lr.payload).length > 0;

    // 2) If empty / no row → create_family
    if (!hasPayload) {
      const def = createDefaultState(familyCode);

      // 关键：云端还没有这个家庭时，优先把「本机已有数据」推上去。
      // 早期版本这里直接用 def（默认 50 星），云端一接通就会把孩子攒的星星冲掉。
      const cached = loadLocalCache();
      const initial = cached ?? def;

      // Try create_family
      const { data: createData, error: createError } = await supabase.rpc('create_family', {
        p_code: familyCode,
        p_child: initial.childName,
      });

      let familyExists = false;

      if (createError) {
        // Network error — fall back to local state
        cloudOk = false;
        cloudError = createError.message || '云端未连接';
        currentState = initial;
        currentRev = initial.rev || 0;
        saveLocalCache(initial);
        return currentState;
      }

      const cr = extractRpc(createData);

      if (cr.ok === false) {
        if (cr.err === 'code_taken' || cr.err === 'exists') {
          // Family already exists — load its state
          familyExists = true;
        } else {
          initError = cr.err || '创建家庭失败';
          currentState = initial;
          currentRev = initial.rev || 0;
          saveLocalCache(initial);
          return currentState;
        }
      }

      if (familyExists) {
        // Reload state for existing family
        const { data: reloadData, error: reloadError } = await supabase.rpc('load_state', {
          p_code: familyCode,
        });

        if (!reloadError && reloadData) {
          const rr = extractRpc(reloadData);
          if (rr.payload && Object.keys(rr.payload).length > 0) {
            currentState = mergePayload(familyCode, rr.payload);
            currentRev = rr.rev || 0;
            currentState.rev = currentRev;
            saveLocalCache(currentState);
            return currentState;
          }
        }
        // Fallback: 云端仍为空，退回本机数据
        currentState = initial;
        currentRev = initial.rev || 0;
        saveLocalCache(initial);
        return currentState;
      }

      // New family created — save initial state（把本机数据推上云）
      const payload = JSON.parse(JSON.stringify(initial)) as Record<string, unknown>;
      const { data: saveData, error: saveError } = await supabase.rpc('save_state', {
        p_code: familyCode,
        p_payload: payload,
        p_rev: 0,
        p_device: currentDevice,
      });

      if (!saveError && saveData) {
        const sr = extractRpc(saveData);
        if (sr.rev && sr.rev > 0 && !sr.payload) {
          currentRev = sr.rev;
          initial.rev = sr.rev;
        }
      }
      currentState = initial;
      saveLocalCache(initial);
      return currentState;
    }

    // 3) Existing state — merge
    currentState = mergePayload(familyCode, lr.payload);
    currentRev = lr.rev || 0;
    currentState.rev = currentRev;
    saveLocalCache(currentState);
    return currentState;

  } catch (err) {
    initError = err instanceof Error ? err.message : '初始化失败';
    // Last resort: local cache or default
    const cached = loadLocalCache();
    if (cached) {
      currentState = cached;
      currentRev = cached.rev || 0;
    } else {
      currentState = createDefaultState(familyCode);
      currentRev = 0;
      saveLocalCache(currentState);
    }
    return currentState;

  } finally {
    isSyncing = false;
    notifyListeners();
  }
}

// ---- Update state (called by UI) ----

export function updateState(updater: (s: AppState) => void): void {
  if (!currentState) return;
  const draft: AppState = JSON.parse(JSON.stringify(currentState));
  updater(draft);
  currentState = draft;
  saveLocalCache(draft);
  notifyListeners();
  scheduleCloudSync();
}

// ---- Debounced cloud sync ----

function scheduleCloudSync() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    void pushToCloud();
  }, SYNC_DEBOUNCE_MS);
}

async function pushToCloud(): Promise<void> {
  if (!currentState || isSyncing) return;
  isSyncing = true;

  try {
    const payload = JSON.parse(JSON.stringify(currentState)) as Record<string, unknown>;
    const { data, error } = await supabase.rpc('save_state', {
      p_code: currentState.familyCode,
      p_payload: payload,
      p_rev: currentRev,
      p_device: currentDevice,
    });

    if (error) {
      cloudOk = false;
      cloudError = error.message || '云端写入失败';
      return;
    }

    cloudOk = true;
    cloudError = '';

    const result = extractRpc(data);

    // Success: new rev, no payload returned
    if (result.rev && result.rev > currentRev && !result.payload) {
      currentRev = result.rev;
      currentState.rev = currentRev;
      saveLocalCache(currentState);
      return;
    }

    // Conflict: server returned its rev and payload
    if (result.payload) {
      const remoteState = mergePayload(currentState.familyCode, result.payload);
      remoteState.rev = result.rev || currentRev;
      currentState = remoteState;
      currentRev = result.rev || currentRev;
      saveLocalCache(remoteState);
      conflictBanner = true;
      notifyListeners();
      if (conflictHandler) conflictHandler();
    }
  } catch {
    // Silent — will retry on next change
  } finally {
    isSyncing = false;
  }
}

// ---- Backups (parent page) ----

export interface BackupInfo {
  id: string;
  created_at: string;
  rev: number;
}

export async function listBackups(familyCode: string): Promise<BackupInfo[]> {
  try {
    const { data, error } = await supabase.rpc('list_backups', {
      p_code: familyCode,
    });

    if (error || !data) return [];
    const rows = data as Array<{ id: string; created_at: string; rev: number }>;
    if (!Array.isArray(rows)) return [];
    return rows;
  } catch {
    return [];
  }
}

export async function restoreBackup(familyCode: string, backupId: string): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('restore_backup', {
      p_code: familyCode,
      p_backup_id: backupId,
    });

    if (error) return false;

    // Reload state from cloud via load_state
    const { data: loadData } = await supabase.rpc('load_state', {
      p_code: familyCode,
    });

    if (loadData) {
      const lr = extractRpc(loadData);
      if (lr.payload) {
        currentState = mergePayload(familyCode, lr.payload);
        currentRev = lr.rev || 0;
        currentState.rev = currentRev;
        saveLocalCache(currentState);
        notifyListeners();
      }
    }

    return true;
  } catch {
    return false;
  }
}

// ---- Snapshot (daily backup) ----

export async function snapshot(): Promise<void> {
  if (!currentState) return;
  try {
    const { error } = await supabase.rpc('snapshot', {
      p_code: currentState.familyCode,
    });
    if (!error) {
      currentState.lastBackupDate = new Date().toISOString().slice(0, 10);
      saveLocalCache(currentState);
    }
  } catch {
    // Silent
  }
}

// ---- Parent verification ----

export async function checkParent(familyCode: string, pin: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('check_parent', {
      p_code: familyCode,
      p_pin: pin,
    });

    if (error) return false;

    // check_parent may return boolean or { ok: boolean }
    if (typeof data === 'boolean') return data;
    const r = extractRpc(data);
    return r.ok === true;
  } catch {
    return false;
  }
}

// ---- Import old archive ----

export async function importOldArchive(
  familyCode: string,
  oldData: Record<string, unknown>,
): Promise<boolean> {
  try {
    // Snapshot before import
    await supabase.rpc('snapshot', { p_code: familyCode });

    const def = createDefaultState(familyCode);
    const merged = { ...def, ...oldData, familyCode } as AppState;
    migrateRewardCatalog(merged);
  migrateAppState(merged);

    // Fix pets: ensure breed + id
    if (Array.isArray(merged.pets)) {
      const breeds: Array<'ragdoll' | 'british'> = ['ragdoll', 'british'];
      merged.pets = merged.pets.map((pet, i) => ({
        ...pet,
        id: pet.id || `pet_imported_${i}`,
        breed: breeds[i] || 'ragdoll',
        accessories: pet.accessories || { hat: null, clothes: null, item: null },
      }));
    } else {
      merged.pets = def.pets;
    }

    // Push to cloud
    const payload = JSON.parse(JSON.stringify(merged)) as Record<string, unknown>;
    const { data, error } = await supabase.rpc('save_state', {
      p_code: familyCode,
      p_payload: payload,
      p_rev: currentRev,
      p_device: currentDevice,
    });

    if (error) {
      // 云端不可用（接口未建 / 断网）：至少把数据落到本机，别让导入白做。
      // 首页的「云端未同步」提示会告诉用户这份数据还没上云。
      cloudOk = false;
      cloudError = error.message || '云端未连接';
      merged.rev = currentRev;
      currentState = merged;
      saveLocalCache(merged);
      notifyListeners();
      return true;
    }

    const result = extractRpc(data);
    if (result.payload) {
      // Conflict — cloud won
      return false;
    }

    if (result.rev) {
      currentRev = result.rev;
      merged.rev = result.rev;
    }
    currentState = merged;
    saveLocalCache(merged);
    notifyListeners();
    return true;
  } catch {
    return false;
  }
}
