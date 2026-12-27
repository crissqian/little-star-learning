import { useState, useEffect } from 'react';
import type { BankReading } from '@/lib/bank';

const HISTORY_URL = './history_pilot.json';
const CACHE_KEY = 'xxs_history_pilot_v1';

let memoryCache: BankReading[] | null = null;
let inflight: Promise<BankReading[]> | null = null;

function readLocalCache(): BankReading[] {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BankReading[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryCache = parsed;
      return parsed;
    }
  } catch { /* ignore */ }
  return [];
}

function writeLocalCache(items: BankReading[]): void {
  memoryCache = items;
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
}

async function fetchHistoryPilot(): Promise<BankReading[]> {
  if (inflight) return inflight;
  inflight = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    try {
      const resp = await fetch(HISTORY_URL, { signal: controller.signal, cache: 'no-cache' });
      if (!resp.ok) throw new Error(`history load ${resp.status}`);
      const data = (await resp.json()) as BankReading[];
      if (Array.isArray(data) && data.length > 0) {
        writeLocalCache(data);
        return data;
      }
      return readLocalCache();
    } catch {
      return readLocalCache();
    } finally {
      clearTimeout(timer);
      inflight = null;
    }
  })();
  return inflight;
}

/**
 * 按需懒加载「中西历史 · 同一时空」试点静态分片 JSON。
 * 仅在 enabled=true（用户切到拓展阅读 Tab）时发起请求，不增加首屏体积和数据库压力。
 */
export function useHistoryPilot(enabled: boolean): BankReading[] {
  const [items, setItems] = useState<BankReading[]>(() => (enabled ? readLocalCache() : []));

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    const cached = readLocalCache();
    if (cached.length > 0) setItems(cached);
    fetchHistoryPilot().then((list) => {
      if (mounted && list.length > 0) setItems(list);
    });
    return () => { mounted = false; };
  }, [enabled]);

  return items;
}
