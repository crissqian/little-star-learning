import { useState, useEffect } from 'react';

const BANK_URL = 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/content/bank_g2.webp';
const CACHE_KEY = 'xxs_bank_g2';

export interface BankChar { z: string; p: string; w: string; }
export interface BankConfuse { s: string; a: string; o: string[]; }
export interface BankDuoyin { z: string; r: [string, string][]; }
export interface BankLogic { q: string; o: string[]; a: string; why: string; }
export interface BankReadingQ { q: string; o: string[]; a: string; why: string; }
export interface BankReading { id: string; t: string; lv: string; text: string; qs: BankReadingQ[]; }
export interface BankBookQ { q: string; o: string[]; a: string; why: string; }
export interface BankBook { n: number; t: string; qs: BankBookQ[]; }
export interface BankWord { w: string; zh: string; e: string; }
export interface BankSentence { en: string; cn: string; }
export interface BankExtraReading { t: string; cat: string; text: string; qs: BankReadingQ[]; }
export interface BankWeeklyGroup { tag: string; a: { t: string; text: string; qs: BankReadingQ[] }[]; }

export interface BankData {
  CHARS: BankChar[];
  CONFUSE: BankConfuse[];
  DUOYIN: BankDuoyin[];
  LOGIC: BankLogic[];
  READING: BankReading[];
  BOOK: BankBook[];
  WORDS: BankWord[];
  SENTENCES: BankSentence[];
  ENCY?: BankExtraReading[];
  CLASSIC?: BankExtraReading[];
  WEEKLY?: BankWeeklyGroup[];
}

function readCache(): BankData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as BankData;
    if (data.CHARS && data.CONFUSE && data.DUOYIN && data.LOGIC && data.READING && data.BOOK && data.WORDS && data.SENTENCES) {
      return data;
    }
  } catch { /* ignore */ }
  return null;
}

function writeCache(data: BankData): void {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
}

async function fetchBank(): Promise<BankData> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  const resp = await fetch(BANK_URL, { signal: controller.signal, cache: 'no-cache' }).finally(() => clearTimeout(timeout));
  if (!resp.ok) throw new Error(`题库加载失败（${resp.status}）`);
  const text = await resp.text();
  return JSON.parse(text) as BankData;
}

let bankPromise: Promise<BankData> | null = null;

export function loadBank(): Promise<BankData> {
  if (bankPromise) return bankPromise;

  bankPromise = (async () => {
    const cached = readCache();
    try {
      const data = await fetchBank();
      writeCache(data);
      return data;
    } catch (err) {
      bankPromise = null;
      if (cached) return cached;
      throw err;
    }
  })();

  return bankPromise;
}

export function useBank(): { data: BankData | null; loading: boolean; error: string } {
  const [data, setData] = useState<BankData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    loadBank()
      .then((d) => { if (mounted) { setData(d); setLoading(false); } })
      .catch((e) => { if (mounted) { setError(e instanceof Error ? e.message : '题库加载失败'); setLoading(false); } });
    return () => { mounted = false; };
  }, []);

  return { data, loading, error };
}
