import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fscnzyihywubexjydxpz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZzY256eWloeXd1YmV4anlkeHB6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2NTkyMTksImV4cCI6MjExMTIzNTIxOX0.BYC-aAgb2IrSuoIde0QMNETp78CdF0wjc_yAkSjY0CQ';

// 断网时 supabase-js 的请求可能挂起很久（无浏览器级 fetch 超时），
// 会让 initState 一直 await 下去、界面卡在「加载中」。
// 这里给所有云端请求加 6 秒硬超时，超时当普通错误走本地缓存分支。
const NETWORK_TIMEOUT_MS = 6000;

const fetchWithTimeout: typeof fetch = (input, init) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NETWORK_TIMEOUT_MS);
  const outer = init?.signal;
  if (outer) {
    if (outer.aborted) ctrl.abort();
    else outer.addEventListener('abort', () => ctrl.abort(), { once: true });
  }
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: { fetch: fetchWithTimeout },
});

/** 6 秒内连不上云端就当离线——用于决定要不要等云同步 */
export const CLOUD_TIMEOUT_MS = NETWORK_TIMEOUT_MS;

export const SUPABASE_CONFIG = {
  url: SUPABASE_URL,
  anonKey: SUPABASE_ANON_KEY,
};

/**
 * 家庭码就是访问凭证，长度太短容易被猜。
 * 允许 6–32 位小写字母或数字（输入时统一转小写，避免大小写混用造成两个家庭）。
 */
export function isValidFamilyCode(code: string): boolean {
  return /^[a-z0-9]{6,32}$/.test(code);
}

/** 把用户输入规范成合法家庭码：转小写、去掉非法字符 */
export function normalizeFamilyCode(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32);
}
