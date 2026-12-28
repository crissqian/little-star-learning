import type {
  BankChar,
  BankConfuse,
  BankData,
  BankLogic,
  BankReading,
  BankReadingQ,
  BankSentence,
  BankWord,
} from '@/lib/bank';

const CUSTOM_BANK_STORAGE_KEY = 'xxs_custom_bank_v1';

export type CustomBankMode = 'merge' | 'replace';

export interface CustomBankPayload {
  CHARS?: BankChar[];
  CONFUSE?: BankConfuse[];
  LOGIC?: BankLogic[];
  WORDS?: BankWord[];
  SENTENCES?: BankSentence[];
  READING?: BankReading[];
  MATH?: BankReading[];
}

export interface CustomBankPack {
  label: string;
  mode: CustomBankMode;
  updatedAt: string;
  data: CustomBankPayload;
}

export type ParseCustomBankResult =
  | { ok: true; payload: CustomBankPayload; counts: Record<keyof CustomBankPayload, number>; total: number }
  | { ok: false; error: string };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function nonEmptyStr(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s.length > 0 ? s : null;
}

function strArray(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const out: string[] = [];
  for (const item of v) {
    const s = nonEmptyStr(item);
    if (!s) return null;
    out.push(s);
  }
  return out.length >= 2 ? out : null;
}

function parseReadingQ(v: unknown): BankReadingQ | null {
  if (!isRecord(v)) return null;
  const q = nonEmptyStr(v.q);
  const o = strArray(v.o);
  const a = nonEmptyStr(v.a);
  const why = typeof v.why === 'string' ? v.why.trim() : '';
  if (!q || !o || !a || !o.includes(a)) return null;
  return { q, o, a, why: why || `正确答案是「${a}」` };
}

function parseReadingItem(v: unknown, idx: number, prefix: string): BankReading | null {
  if (!isRecord(v)) return null;
  const t = nonEmptyStr(v.t);
  const text = nonEmptyStr(v.text);
  const lv = nonEmptyStr(v.lv) ?? '自建';
  const id = nonEmptyStr(v.id) ?? `${prefix}_${idx + 1}`;
  if (!t || !text || !Array.isArray(v.qs) || v.qs.length === 0) return null;
  const qs: BankReadingQ[] = [];
  for (const rawQ of v.qs) {
    const parsed = parseReadingQ(rawQ);
    if (parsed) qs.push(parsed);
  }
  if (qs.length === 0) return null;
  return { id, t, lv, text, qs };
}

function stripCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export function parseCustomBankInput(rawText: string): ParseCustomBankResult {
  const cleaned = stripCodeFence(rawText);
  if (!cleaned) {
    return { ok: false, error: '请先粘贴 JSON 题库内容或选择 JSON 文件。' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return { ok: false, error: 'JSON 格式解析失败，请确认完整复制了大括号 { ... } 里的内容。' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: '题库根节点必须是 JSON 对象（以 { 开头，以 } 结尾）。' };
  }

  const root = isRecord(parsed.data) ? parsed.data : parsed;
  const payload: CustomBankPayload = {};

  if (Array.isArray(root.CHARS)) {
    const items: BankChar[] = [];
    for (const item of root.CHARS) {
      if (!isRecord(item)) continue;
      const z = nonEmptyStr(item.z);
      const p = nonEmptyStr(item.p);
      const w = nonEmptyStr(item.w);
      if (z && p && w) items.push({ z, p, w });
    }
    if (items.length > 0) payload.CHARS = items;
  }

  if (Array.isArray(root.CONFUSE)) {
    const items: BankConfuse[] = [];
    for (const item of root.CONFUSE) {
      if (!isRecord(item)) continue;
      const s = nonEmptyStr(item.s);
      const a = nonEmptyStr(item.a);
      const o = strArray(item.o);
      if (s && a && o && o.includes(a)) items.push({ s, a, o });
    }
    if (items.length > 0) payload.CONFUSE = items;
  }

  if (Array.isArray(root.LOGIC)) {
    const items: BankLogic[] = [];
    for (const item of root.LOGIC) {
      if (!isRecord(item)) continue;
      const q = nonEmptyStr(item.q);
      const o = strArray(item.o);
      const a = nonEmptyStr(item.a);
      const why = typeof item.why === 'string' ? item.why.trim() : '';
      if (q && o && a && o.includes(a)) {
        items.push({ q, o, a, why: why || `正确答案是「${a}」` });
      }
    }
    if (items.length > 0) payload.LOGIC = items;
  }

  if (Array.isArray(root.WORDS)) {
    const items: BankWord[] = [];
    for (const item of root.WORDS) {
      if (!isRecord(item)) continue;
      const w = nonEmptyStr(item.w);
      const zh = nonEmptyStr(item.zh);
      const e = nonEmptyStr(item.e) ?? w;
      if (w && zh && e) items.push({ w, zh, e });
    }
    if (items.length > 0) payload.WORDS = items;
  }

  if (Array.isArray(root.SENTENCES)) {
    const items: BankSentence[] = [];
    for (const item of root.SENTENCES) {
      if (!isRecord(item)) continue;
      const en = nonEmptyStr(item.en);
      const cn = nonEmptyStr(item.cn);
      if (en && cn) items.push({ en, cn });
    }
    if (items.length > 0) payload.SENTENCES = items;
  }

  if (Array.isArray(root.READING)) {
    const items: BankReading[] = [];
    root.READING.forEach((item, idx) => {
      const r = parseReadingItem(item, idx, 'custom_read');
      if (r) items.push(r);
    });
    if (items.length > 0) payload.READING = items;
  }

  if (Array.isArray(root.MATH)) {
    const items: BankReading[] = [];
    root.MATH.forEach((item, idx) => {
      const r = parseReadingItem(item, idx, 'custom_math');
      if (r) items.push(r);
    });
    if (items.length > 0) payload.MATH = items;
  }

  const counts: Record<keyof CustomBankPayload, number> = {
    CHARS: payload.CHARS?.length ?? 0,
    CONFUSE: payload.CONFUSE?.length ?? 0,
    LOGIC: payload.LOGIC?.length ?? 0,
    WORDS: payload.WORDS?.length ?? 0,
    SENTENCES: payload.SENTENCES?.length ?? 0,
    READING: payload.READING?.length ?? 0,
    MATH: payload.MATH?.length ?? 0,
  };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  if (total === 0) {
    return {
      ok: false,
      error: '未识别到有效题目。请确认包含 CHARS / CONFUSE / LOGIC / WORDS / SENTENCES / READING / MATH 至少一项，且答案在选项里。',
    };
  }

  return { ok: true, payload, counts, total };
}

export function readCustomBank(): CustomBankPack | null {
  try {
    const raw = localStorage.getItem(CUSTOM_BANK_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    const mode: CustomBankMode = parsed.mode === 'replace' ? 'replace' : 'merge';
    const label = nonEmptyStr(parsed.label) ?? '家长自建题库';
    const updatedAt = nonEmptyStr(parsed.updatedAt) ?? '';
    const check = parseCustomBankInput(JSON.stringify(parsed.data ?? {}));
    if (!check.ok) return null;
    return { label, mode, updatedAt, data: check.payload };
  } catch {
    return null;
  }
}

export function saveCustomBank(pack: CustomBankPack): void {
  localStorage.setItem(CUSTOM_BANK_STORAGE_KEY, JSON.stringify(pack));
}

export function clearCustomBank(): void {
  localStorage.removeItem(CUSTOM_BANK_STORAGE_KEY);
}

export function summarizeCustomBank(data: CustomBankPayload): { total: number; parts: string[] } {
  const map: Array<[keyof CustomBankPayload, string]> = [
    ['CHARS', '生字'],
    ['CONFUSE', '辨字'],
    ['LOGIC', '逻辑'],
    ['WORDS', '单词'],
    ['SENTENCES', '句型'],
    ['READING', '阅读'],
    ['MATH', '数学'],
  ];
  const parts: string[] = [];
  let total = 0;
  for (const [k, name] of map) {
    const len = data[k]?.length ?? 0;
    if (len > 0) {
      total += len;
      parts.push(`${name} ${len}`);
    }
  }
  return { total, parts };
}

export function applyCustomBank(base: BankData, custom: CustomBankPack | null): BankData {
  if (!custom) return base;
  const d = custom.data;
  const replace = custom.mode === 'replace';

  const pick = <T,>(customArr: T[] | undefined, baseArr: T[]): T[] => {
    if (!customArr || customArr.length === 0) return baseArr;
    return replace ? customArr : [...customArr, ...baseArr];
  };

  return {
    ...base,
    CHARS: pick(d.CHARS, base.CHARS),
    CONFUSE: pick(d.CONFUSE, base.CONFUSE),
    LOGIC: pick(d.LOGIC, base.LOGIC),
    WORDS: pick(d.WORDS, base.WORDS),
    SENTENCES: pick(d.SENTENCES, base.SENTENCES),
    READING: pick(d.READING, base.READING),
    MATH: pick(d.MATH, base.MATH ?? []),
    meta: {
      ...base.meta,
      customLabel: custom.label,
      customMode: custom.mode,
    },
  };
}

export function buildAiBankPrompt(gradeLabel: string): string {
  return [
    `请帮我为「${gradeLabel}」小学生出题（可结合我下面发的课本照片或错题），严格只输出一个合法的 JSON 代码块，不要加任何多余解释。`,
    '字段按需填写（不需要的科目可以省略，但每个选择题的答案 a 必须完整出现在选项数组 o 里）：',
    '```json',
    '{',
    '  "CHARS": [{ "z": "晨", "p": "chén", "w": "早晨" }],',
    '  "CONFUSE": [{ "s": "今天的天气真（  ）朗。", "a": "晴", "o": ["晴", "清", "请", "情"] }],',
    '  "LOGIC": [{ "q": "小明比小红高，小红比小刚高，谁最高？", "o": ["小明", "小红", "小刚"], "a": "小明", "why": "依次比较即可。" }],',
    '  "WORDS": [{ "w": "morning", "zh": "早晨", "e": "Good morning!" }],',
    '  "SENTENCES": [{ "en": "How are you today?", "cn": "你今天好吗？" }],',
    '  "READING": [{',
    '    "id": "r_custom_1",',
    '    "t": "短文标题",',
    '    "lv": "' + gradeLabel + '",',
    '    "text": "这里放适合孩子阅读的短文正文。",',
    '    "qs": [{ "q": "问题？", "o": ["选项A", "选项B", "选项C"], "a": "选项A", "why": "简要解析。" }]',
    '  }],',
    '  "MATH": [{',
    '    "id": "m_custom_1",',
    '    "t": "应用题标题",',
    '    "lv": "' + gradeLabel + '",',
    '    "text": "书架上有 24 本书，借走 9 本后又还回 5 本。",',
    '    "qs": [{ "q": "现在书架上有几本书？", "o": ["18本", "20本", "22本", "28本"], "a": "20本", "why": "24 - 9 + 5 = 20（本）。" }]',
    '  }]',
    '}',
    '```',
  ].join('\n');
}
