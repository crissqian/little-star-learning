import { useState, useEffect } from 'react';
import { applyCustomBank, readCustomBank } from '@/lib/customBank';

/**
 * 题库地址，两个来源按顺序试：
 *   1) 同目录的 bank_g2.json —— 跟着代码一起发版，Git 里能看 diff、可回滚；
 *      之前存 Supabase Storage，但那个桶的 RLS 只给了读权限，改题要动服务端密钥，太脆。
 *   2) 老地址（Supabase Storage）—— 本地文件缺失时兜底，保证老版本不会白屏。
 */
const BANK_URLS = [
  './bank_g2.json',
  'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/content/bank_g2.webp',
];
const CACHE_KEY = 'xxs_bank_g2';

export interface BankChar { z: string; p: string; w: string; }
export interface BankConfuse { s: string; a: string; o: string[]; }
export interface BankDuoyin { z: string; r: [string, string][]; }
export interface BankLogic { q: string; o: string[]; a: string; why: string; }
export interface BankOrder { id: string; title: string; sentences: string[]; hint: string; why: string; }
export interface BankReadingQ { q: string; o: string[]; a: string; why: string; }
/**
 * 卡片互动（目前只用在「搭配」）：
 * 左边点一张、右边点一张，配成一条；配满 total 条就算通关。
 * noSame: 左右不能用同一张卡（数字卡拼两位数时用）；mustMatch: 只有左右同一张才配得成（配袜子用）；concat: 配好的组合显示成拼接（如 1+2 → 12）
 */
export interface BankPlay {
  prompt?: string;
  leftLabel?: string;
  rightLabel?: string;
  left: string[];
  right: string[];
  total?: number;
  noSame?: boolean;
  mustMatch?: boolean;
  concat?: boolean;
}
/** 读题闸门：先过这一关才给选项，防止靠排除法跳步 */
export interface BankGate { q: string; o: string[]; a: string; }
export interface BankReading { id: string; t: string; lv: string; text: string; qs: BankReadingQ[]; play?: BankPlay; gate?: BankGate; }
export interface BankBookQ { q: string; o: string[]; a: string; why: string; }
export interface BankBook { n: number; t: string; qs: BankBookQ[]; }
export interface BankWord { w: string; zh: string; e: string; }
export interface BankSentence { en: string; cn: string; }
export interface BankExtraReading { t: string; cat: string; text: string; qs: BankReadingQ[]; }
export interface BankWeeklyGroup { tag: string; a: { t: string; text: string; qs: BankReadingQ[] }[]; }
/** 数学应用题：text=情境，qs[0].q=问题，qs[0].o=选项（四个），a=正确选项，why=为什么这么想 */

export interface BankData {
  CHARS: BankChar[];
  CONFUSE: BankConfuse[];
  DUOYIN: BankDuoyin[];
  LOGIC: BankLogic[];
  ORDER?: BankOrder[];
  READING: BankReading[];
  BOOK: BankBook[];
  WORDS: BankWord[];
  SENTENCES: BankSentence[];
  ENCY?: BankExtraReading[];
  CLASSIC?: BankExtraReading[];
  WEEKLY?: BankWeeklyGroup[];
  MATH?: BankReading[];
  meta?: { grade?: string; version?: string; source?: string; [k: string]: unknown };
}

const BANK_META_KEY = 'xxs_bank_meta';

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

function cachedVersion(): string {
  try {
    const v = localStorage.getItem(BANK_META_KEY);
    if (v) return v;
    return readCache()?.meta?.version ?? '';
  } catch { return ''; }
}

function rememberVersion(version: string): void {
  try { localStorage.setItem(BANK_META_KEY, version); } catch { /* ignore */ }
}

/**
 * 只读地看一眼本机缓存，用于「先渲染再静默更新」：
 * 打开 App 立刻有题可做，后台再拉最新题库，发现版本变了才替换。
 */
export function peekBank(): BankData | null {
  const cached = readCache();
  return cached ? applyCustomBank(cached, readCustomBank()) : null;
}

async function fetchBank(): Promise<BankData> {
  let lastErr: unknown = null;
  for (const url of BANK_URLS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const resp = await fetch(url, { signal: controller.signal, cache: 'no-cache' }).finally(() => clearTimeout(timeout));
      if (!resp.ok) throw new Error(`题库加载失败（${resp.status}）`);
      const text = await resp.text();
      return JSON.parse(text) as BankData;
    } catch (e) {
      lastErr = e;
      clearTimeout(timeout);
    }
  }
  throw lastErr ?? new Error('题库加载失败');
}

let bankPromise: Promise<BankData> | null = null;

export function loadBank(): Promise<BankData> {
  if (bankPromise) return bankPromise;

  bankPromise = (async () => {
    const cached = readCache();
    try {
      const data = await fetchBank();
      const before = cachedVersion();
      const after = String(data.meta?.version ?? '');
      // payload 变了但 meta.version 没更新时，用内容长度兜底，避免孩子一直看旧题库
      if (after && before && after === before && cached) {
        const sameSize = JSON.stringify(cached).length === JSON.stringify(data).length;
        if (sameSize) return applyCustomBank(cached, readCustomBank());
      }
      writeCache(data);
      rememberVersion(after);
      return applyCustomBank(data, readCustomBank());
    } catch (err) {
      bankPromise = null;
      if (cached) return applyCustomBank(cached, readCustomBank());
      throw err;
    }
  })();

  return bankPromise;
}

/** 让下一次 loadBank() 重新走网络（题库版本检查 / 手动刷新用） */
export function invalidateBank(): void {
  bankPromise = null;
}

export function useBank(): { data: BankData | null; loading: boolean; error: string } {
  const [data, setData] = useState<BankData | null>(() => peekBank());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    loadBank()
      .then((d) => { if (mounted) { setData(d); setLoading(false); } })
      .catch((e) => {
        if (mounted) {
          setData((prev) => prev ?? peekBank());
          setError(e instanceof Error ? e.message : '题库加载失败');
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, []);

  return { data, loading, error };
}
