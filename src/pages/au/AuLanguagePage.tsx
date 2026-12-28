import { useEffect, useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { useAuBank, type AuSpellingItem, type AuGrammarItem } from '@/lib/auBank';
import { recordAnswer } from '@/lib/useAppState';
import { primeVoices, speakText, stopSpeaking } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { todayStr } from '@/lib/defaultState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import type { AppState } from '@/types';
import { BookOpen, Volume2, Check, X, RotateCcw } from 'lucide-react';

type Tab = 'spelling' | 'grammar';

function renderSentenceWithHighlight(sentence: string) {
  const parts = sentence.split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      return (
        <span
          key={idx}
          className="mx-0.5 px-2 py-0.5 rounded-lg bg-rose-100 text-rose-700 font-black underline decoration-wavy decoration-rose-400"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function cleanSentenceForSpeech(sentence: string, answer: string): string {
  return sentence.replace(/\[[^\]]+\]/g, answer);
}

export function AuLanguagePage({ state }: { state: AppState }) {
  const { data, loading, error } = useAuBank();
  const [tab, setTab] = useState<Tab>('spelling');

  useEffect(() => {
    void primeVoices(3000);
    return () => stopSpeaking();
  }, []);

  if (loading) {
    return <div className="py-20 text-center text-sm font-bold text-slate-400">Loading Year 3 Language Conventions…</div>;
  }
  if (error || !data) {
    return <div className="py-20 text-center text-sm font-bold text-rose-500">{error || 'Failed to load bank'}</div>;
  }

  const todayEarned = state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0;

  return (
    <div className="space-y-4">
      <PageBanner
        title="Language Conventions"
        subtitle="Year 3 NAPLAN · Spelling · Grammar & Punctuation"
        theme="sky"
        mood="happy"
        icon={<BookOpen size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · Today +{todayEarned}
          </div>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTab('spelling')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'spelling'
              ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#84D8FF]'
          }`}
        >
          Spelling ({data.spelling.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('grammar')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'grammar'
              ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#84D8FF]'
          }`}
        >
          Grammar &amp; Punctuation ({data.grammar.length})
        </button>
      </div>

      {tab === 'spelling' ? (
        <SpellingQuiz items={data.spelling} state={state} />
      ) : (
        <GrammarQuiz items={data.grammar} state={state} />
      )}
    </div>
  );
}

function SpellingQuiz({ items, state }: { items: AuSpellingItem[]; state: AppState }) {
  const ordered = useMemo(() => {
    const log = state.itemLog ?? {};
    return [...items].sort((a, b) => (log[a.id]?.c ?? 0) - (log[b.id]?.c ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [sessionRight, setSessionRight] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [speakErr, setSpeakErr] = useState('');

  const item = ordered[idx % ordered.length];
  if (!item) return null;

  const handleListen = () => {
    setSpeakErr('');
    setSpeaking(true);
    void speakText(cleanSentenceForSpeech(item.sentence, item.a), { lang: 'en', accent: 'en-AU' }).then((res) => {
      setSpeaking(false);
      if (!res.ok) setSpeakErr(res.message ?? 'Audio unavailable on this device');
    });
  };

  const choose = (opt: string) => {
    if (picked !== null) return;
    setPicked(opt);
    const ok = opt === item.a;
    if (ok) {
      playCorrectSound();
      setSessionRight((n) => n + 1);
      recordAnswer(true, STAR_VALUE_MAIN, 'chinese', { itemId: item.id });
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'chinese', { itemId: item.id });
    }
  };

  const next = () => {
    stopSpeaking();
    setSpeaking(false);
    setSpeakErr('');
    setPicked(null);
    setIdx((i) => (i + 1) % ordered.length);
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between text-xs font-bold text-slate-500">
        <span>Question {(idx % ordered.length) + 1} / {ordered.length} · Spelling Fix</span>
        <span className="text-emerald-600">Session correct: {sessionRight}</span>
      </div>

      <div className="bg-sky-50/80 border-2 border-sky-100 rounded-2xl p-4 space-y-2">
        <div className="text-xs font-extrabold text-sky-700">
          Choose the correct Australian spelling for the highlighted word:
        </div>
        <div className="text-lg font-extrabold text-slate-800 leading-relaxed">
          {renderSentenceWithHighlight(item.sentence)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleListen}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-800"
          >
            <Volume2 size={14} className={speaking ? 'animate-pulse' : ''} />
            {speaking ? 'Speaking…' : 'Listen to sentence'}
          </button>
          {speakErr && <span className="text-[11px] font-bold text-amber-600">{speakErr}</span>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {item.o.map((opt) => {
          const isCorrect = opt === item.a;
          const isPicked = picked === opt;
          let cls = 'bg-white border-2 border-slate-200 hover:border-sky-300 text-slate-800';
          if (picked !== null) {
            if (isCorrect) cls = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-800';
            else if (isPicked) cls = 'bg-rose-50 border-2 border-rose-400 text-rose-700';
            else cls = 'bg-slate-50 border-2 border-slate-100 text-slate-400';
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={picked !== null}
              onClick={() => choose(opt)}
              className={`py-3 px-4 rounded-2xl text-base font-extrabold transition-all flex items-center justify-center gap-2 ${cls}`}
            >
              {picked !== null && isCorrect && <Check size={16} />}
              {picked !== null && isPicked && !isCorrect && <X size={16} />}
              {opt}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className={`rounded-2xl p-3.5 text-sm ${picked === item.a ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
          <div className="font-extrabold mb-1">
            {picked === item.a ? `Spot on! Correct spelling: ${item.a}` : `Not quite — the correct spelling is "${item.a}".`}
          </div>
          <div className="text-xs leading-relaxed opacity-90">{item.why}</div>
          <div className="mt-3">
            <Button onClick={next} size="sm">Next Question →</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function GrammarQuiz({ items, state }: { items: AuGrammarItem[]; state: AppState }) {
  const ordered = useMemo(() => {
    const log = state.itemLog ?? {};
    return [...items].sort((a, b) => (log[a.id]?.c ?? 0) - (log[b.id]?.c ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [sessionRight, setSessionRight] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [speakErr, setSpeakErr] = useState('');

  const item = ordered[idx % ordered.length];
  if (!item) return null;

  const handleListen = () => {
    setSpeakErr('');
    setSpeaking(true);
    void speakText(item.q.replace(/___/g, 'blank'), { lang: 'en', accent: 'en-AU' }).then((res) => {
      setSpeaking(false);
      if (!res.ok) setSpeakErr(res.message ?? 'Audio unavailable on this device');
    });
  };

  const choose = (opt: string) => {
    if (picked !== null) return;
    setPicked(opt);
    const ok = opt === item.a;
    if (ok) {
      playCorrectSound();
      setSessionRight((n) => n + 1);
      recordAnswer(true, STAR_VALUE_MAIN, 'chinese', { itemId: item.id });
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'chinese', { itemId: item.id });
    }
  };

  const next = () => {
    stopSpeaking();
    setSpeaking(false);
    setSpeakErr('');
    setPicked(null);
    setIdx((i) => (i + 1) % ordered.length);
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between text-xs font-bold text-slate-500">
        <span>Question {(idx % ordered.length) + 1} / {ordered.length} · Grammar &amp; Punctuation</span>
        <div className="flex items-center gap-2">
          <span className="text-emerald-600">Correct: {sessionRight}</span>
          <button
            type="button"
            onClick={() => { setPicked(null); setIdx(0); }}
            className="text-slate-400 hover:text-slate-600"
            title="Restart"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className="bg-sky-50/80 border-2 border-sky-100 rounded-2xl p-4 space-y-2">
        <div className="text-base font-extrabold text-slate-800 whitespace-pre-line leading-relaxed">
          {item.q}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleListen}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-800"
          >
            <Volume2 size={14} className={speaking ? 'animate-pulse' : ''} />
            {speaking ? 'Speaking…' : 'Read aloud'}
          </button>
          {speakErr && <span className="text-[11px] font-bold text-amber-600">{speakErr}</span>}
        </div>
      </div>

      <div className="space-y-2">
        {item.o.map((opt) => {
          const isCorrect = opt === item.a;
          const isPicked = picked === opt;
          let cls = 'bg-white border-2 border-slate-200 hover:border-sky-300 text-slate-800';
          if (picked !== null) {
            if (isCorrect) cls = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-800';
            else if (isPicked) cls = 'bg-rose-50 border-2 border-rose-400 text-rose-700';
            else cls = 'bg-slate-50 border-2 border-slate-100 text-slate-400';
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={picked !== null}
              onClick={() => choose(opt)}
              className={`w-full text-left py-3 px-4 rounded-2xl text-sm font-extrabold transition-all flex items-center gap-2 ${cls}`}
            >
              {picked !== null && isCorrect && <Check size={16} className="shrink-0" />}
              {picked !== null && isPicked && !isCorrect && <X size={16} className="shrink-0" />}
              <span>{opt}</span>
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className={`rounded-2xl p-3.5 text-sm ${picked === item.a ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
          <div className="font-extrabold mb-1">
            {picked === item.a ? 'Awesome work!' : 'Good try — check the rule below:'}
          </div>
          <div className="text-xs leading-relaxed opacity-90">{item.why}</div>
          <div className="mt-3">
            <Button onClick={next} size="sm">Next Question →</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
