import { useState, useEffect, useMemo } from 'react';
import { shuffleWithSeed, SESSION_SHUFFLE_SALT } from './shuffle';

export interface AuSpellingItem {
  id: string;
  sentence: string;
  wrong: string;
  a: string;
  o: string[];
  why: string;
}

export interface AuGrammarItem {
  id: string;
  q: string;
  o: string[];
  a: string;
  why: string;
}

export interface AuReadingQ {
  q: string;
  o: string[];
  a: string;
  why: string;
}

export interface AuReadingPassage {
  id: string;
  genre: 'Narrative' | 'Information Text' | 'Persuasive Letter' | 'Recount';
  title: string;
  text: string;
  qs: AuReadingQ[];
}

export interface AuNumeracyGate {
  q: string;
  o: string[];
  a: string;
}

export interface AuNumeracyItem {
  id: string;
  topic:
    | 'Number & Place Value'
    | 'Money ($ & cents)'
    | 'Measurement & Space'
    | 'Chance & Data'
    | 'Problem Solving';
  title: string;
  text: string;
  gate: AuNumeracyGate;
  o: string[];
  a: string;
  why: string;
}

export interface AuWritingPrompt {
  id: string;
  type: 'Narrative' | 'Persuasive';
  title: string;
  prompt: string;
  thinkAbout: string[];
  rememberTo: string[];
  starters: string[];
  modelEssay: {
    title: string;
    paragraphs: string[];
    highlights: string[];
  };
}

export interface AuBankData {
  meta: {
    curriculum: string;
    version: string;
    locale: string;
    note?: string;
  };
  spelling: AuSpellingItem[];
  grammar: AuGrammarItem[];
  reading: AuReadingPassage[];
  numeracy: AuNumeracyItem[];
  writing: AuWritingPrompt[];
}

const AU_BANK_URL = './bank_au_y3.json';
const AU_CACHE_KEY = 'xxs_bank_au_y3';

function isValidAuBank(raw: unknown): raw is AuBankData {
  if (!raw || typeof raw !== 'object') return false;
  const d = raw as Record<string, unknown>;
  return (
    Array.isArray(d.spelling) &&
    Array.isArray(d.grammar) &&
    Array.isArray(d.reading) &&
    Array.isArray(d.numeracy) &&
    Array.isArray(d.writing)
  );
}

function readAuCache(): AuBankData | null {
  try {
    const raw = localStorage.getItem(AU_CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidAuBank(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeAuCache(data: AuBankData): void {
  try {
    localStorage.setItem(AU_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

let auBankPromise: Promise<AuBankData> | null = null;

export function loadAuBank(): Promise<AuBankData> {
  if (auBankPromise) return auBankPromise;
  auBankPromise = (async () => {
    const cached = readAuCache();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const resp = await fetch(AU_BANK_URL, {
        signal: controller.signal,
        cache: 'no-cache',
      }).finally(() => clearTimeout(timeout));
      if (!resp.ok) throw new Error(`Failed to load Year 3 bank (${resp.status})`);
      const parsed: unknown = await resp.json();
      if (!isValidAuBank(parsed)) throw new Error('Invalid Year 3 bank format');
      writeAuCache(parsed);
      return parsed;
    } catch (err) {
      auBankPromise = null;
      if (cached) return cached;
      throw err;
    }
  })();
  return auBankPromise;
}

export function shuffleAuBankOptions(
  bank: AuBankData,
  salt = SESSION_SHUFFLE_SALT,
): AuBankData {
  return {
    ...bank,
    spelling: bank.spelling.map((item) => ({
      ...item,
      o: shuffleWithSeed(item.o, `${salt}:sp:${item.id}`),
    })),
    grammar: bank.grammar.map((item) => ({
      ...item,
      o: shuffleWithSeed(item.o, `${salt}:gr:${item.id}`),
    })),
    reading: bank.reading.map((passage) => ({
      ...passage,
      qs: passage.qs.map((q, qi) => ({
        ...q,
        o: shuffleWithSeed(q.o, `${salt}:rd:${passage.id}:${qi}`),
      })),
    })),
    numeracy: bank.numeracy.map((item) => ({
      ...item,
      gate: {
        ...item.gate,
        o: shuffleWithSeed(item.gate.o, `${salt}:nu-gate:${item.id}`),
      },
      o: shuffleWithSeed(item.o, `${salt}:nu:${item.id}`),
    })),
  };
}

export function useAuBank(): { data: AuBankData | null; loading: boolean; error: string } {
  const [data, setData] = useState<AuBankData | null>(() => readAuCache());
  const [loading, setLoading] = useState(!readAuCache());
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    loadAuBank()
      .then((d) => {
        if (mounted) {
          setData(d);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (mounted) {
          setError(e instanceof Error ? e.message : 'Failed to load Year 3 bank');
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const shuffled = useMemo(() => (data ? shuffleAuBankOptions(data) : null), [data]);

  return { data: shuffled, loading, error };
}
