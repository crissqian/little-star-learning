import { useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { useAuBank, type AuNumeracyItem } from '@/lib/auBank';
import { recordAnswer } from '@/lib/useAppState';
import { speakText } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { todayStr } from '@/lib/defaultState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import type { AppState } from '@/types';
import { Calculator, Volume2, Check, X, ShieldCheck } from 'lucide-react';

type Tab = 'naplan' | 'quick';
type TopicFilter = 'All' | AuNumeracyItem['topic'];

interface QuickQ {
  prompt: string;
  answer: number;
  unit?: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function genQuickAuMaths(): QuickQ {
  const mode = randInt(0, 3);
  if (mode === 0) {
    const a = randInt(12, 85);
    const b = randInt(5, 45);
    return { prompt: `${a} + ${b} = ?`, answer: a + b };
  }
  if (mode === 1) {
    const a = randInt(30, 120);
    const b = randInt(7, a - 5);
    return { prompt: `${a} − ${b} = ?`, answer: a - b };
  }
  if (mode === 2) {
    const a = randInt(2, 10);
    const b = randInt(2, 10);
    return { prompt: `${a} × ${b} = ?`, answer: a * b };
  }
  const coins = randInt(2, 9);
  const val = [10, 20, 50][randInt(0, 2)];
  return {
    prompt: `${coins} coins of ${val} cents = ? cents`,
    answer: coins * val,
    unit: 'cents',
  };
}

export function AuNumeracyPage({ state }: { state: AppState }) {
  const { data, loading, error } = useAuBank();
  const [tab, setTab] = useState<Tab>('naplan');

  if (loading) {
    return <div className="py-20 text-center text-sm font-bold text-slate-400">Loading Year 3 Numeracy…</div>;
  }
  if (error || !data) {
    return <div className="py-20 text-center text-sm font-bold text-rose-500">{error || 'Failed to load bank'}</div>;
  }

  const todayEarned = state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0;

  return (
    <div className="space-y-4">
      <PageBanner
        title="Numeracy"
        subtitle="Year 3 NAPLAN · Number · Money ($AUD) · Measurement · Chance & Data"
        theme="violet"
        mood="think"
        icon={<Calculator size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · Today +{todayEarned}
          </div>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTab('naplan')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'naplan'
              ? 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-violet-300'
          }`}
        >
          NAPLAN Practice ({data.numeracy.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('quick')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'quick'
              ? 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-violet-300'
          }`}
        >
          Quick Mental Maths
        </button>
      </div>

      {tab === 'naplan' ? (
        <NaplanNumeracyRunner items={data.numeracy} state={state} />
      ) : (
        <QuickMathsRunner />
      )}
    </div>
  );
}

function NaplanNumeracyRunner({ items, state }: { items: AuNumeracyItem[]; state: AppState }) {
  const [topic, setTopic] = useState<TopicFilter>('All');
  const [idx, setIdx] = useState(0);
  const [gatePassed, setGatePassed] = useState(false);
  const [gateWrong, setGateWrong] = useState('');
  const [picked, setPicked] = useState<string | null>(null);

  const topics: TopicFilter[] = [
    'All',
    'Number & Place Value',
    'Money ($ & cents)',
    'Measurement & Space',
    'Chance & Data',
    'Problem Solving',
  ];

  const pool = useMemo(() => {
    const filtered = topic === 'All' ? items : items.filter((i) => i.topic === topic);
    const log = state.itemLog ?? {};
    return [...filtered].sort((a, b) => (log[a.id]?.c ?? 0) - (log[b.id]?.c ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, topic]);

  const item = pool[idx % pool.length];
  if (!item) return null;

  const changeTopic = (nextTopic: TopicFilter) => {
    setTopic(nextTopic);
    setIdx(0);
    setGatePassed(false);
    setGateWrong('');
    setPicked(null);
  };

  const tryGate = (opt: string) => {
    if (opt === item.gate.a) {
      playCorrectSound();
      setGatePassed(true);
      setGateWrong('');
    } else {
      playWrongSound();
      setGateWrong('Not quite — re-read the clues in the problem and try again!');
    }
  };

  const chooseAnswer = (opt: string) => {
    if (picked !== null) return;
    setPicked(opt);
    const ok = opt === item.a;
    if (ok) {
      playCorrectSound();
      recordAnswer(true, STAR_VALUE_MAIN, 'math', { itemId: item.id });
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'math', { itemId: item.id });
    }
  };

  const next = () => {
    setGatePassed(false);
    setGateWrong('');
    setPicked(null);
    setIdx((i) => (i + 1) % pool.length);
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {topics.map((tp) => (
          <button
            key={tp}
            type="button"
            onClick={() => changeTopic(tp)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap border-2 transition-all ${
              topic === tp
                ? 'bg-violet-50 border-violet-400 text-violet-800'
                : 'bg-white border-slate-200 text-slate-500 hover:border-violet-200'
            }`}
          >
            {tp}
          </button>
        ))}
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
            {item.topic}
          </span>
          <span>
            Question {(idx % pool.length) + 1} / {pool.length}
          </span>
        </div>

        <div className="bg-violet-50/70 border-2 border-violet-100 rounded-2xl p-4 space-y-2">
          <div className="text-xs font-black text-violet-700">{item.title}</div>
          <div className="text-base font-extrabold text-slate-800 whitespace-pre-line leading-relaxed">
            {item.text}
          </div>
          <button
            type="button"
            onClick={() => speakText(item.text, { lang: 'en' })}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 hover:text-violet-800"
          >
            <Volume2 size={14} /> Read question aloud
          </button>
        </div>

        {/* Reading-first comprehension gate */}
        {!gatePassed ? (
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-800">
              <ShieldCheck size={15} /> Step 1 · Check your plan before solving
            </div>
            <div className="text-sm font-extrabold text-slate-800">{item.gate.q}</div>
            <div className="space-y-2">
              {item.gate.o.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => tryGate(opt)}
                  className="w-full text-left py-2.5 px-3.5 rounded-xl bg-white border-2 border-amber-200 hover:border-amber-400 text-sm font-bold text-slate-800 transition-all"
                >
                  {opt}
                </button>
              ))}
            </div>
            {gateWrong && <div className="text-xs font-bold text-rose-600">{gateWrong}</div>}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold text-emerald-700">
              ✓ Plan locked in! Now pick the final answer:
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {item.o.map((opt) => {
                const isCorrect = opt === item.a;
                const isPicked = picked === opt;
                let cls = 'bg-white border-2 border-slate-200 hover:border-violet-300 text-slate-800';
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
                    onClick={() => chooseAnswer(opt)}
                    className={`py-3 px-3.5 rounded-2xl text-sm font-extrabold transition-all flex items-center justify-center gap-1.5 text-center ${cls}`}
                  >
                    {picked !== null && isCorrect && <Check size={15} className="shrink-0" />}
                    {picked !== null && isPicked && !isCorrect && <X size={15} className="shrink-0" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {picked !== null && (
          <div className={`rounded-2xl p-3.5 text-sm ${picked === item.a ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
            <div className="font-extrabold mb-1">
              {picked === item.a ? 'Spot on!' : `Correct answer: ${item.a}`}
            </div>
            <div className="text-xs leading-relaxed opacity-90">{item.why}</div>
            <div className="mt-3">
              <Button onClick={next} size="sm">Next Problem →</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function QuickMathsRunner() {
  const [q, setQ] = useState<QuickQ>(() => genQuickAuMaths());
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [streak, setStreak] = useState(0);

  const submit = () => {
    const num = Number(input.trim());
    if (!input.trim() || Number.isNaN(num)) return;
    if (num === q.answer) {
      playCorrectSound();
      setFeedback('right');
      setStreak((s) => s + 1);
      recordAnswer(true, 1, 'math', { quick: true });
    } else {
      playWrongSound();
      setFeedback('wrong');
      setStreak(0);
      recordAnswer(false, 0, 'math', { quick: true, noPenalty: true });
    }
  };

  const next = () => {
    setQ(genQuickAuMaths());
    setInput('');
    setFeedback('idle');
  };

  return (
    <Card className="p-6 space-y-4 text-center">
      <div className="flex items-center justify-between text-xs font-bold text-slate-500">
        <span>Mental Maths Warm-up</span>
        <span className="text-violet-600">Streak: {streak}</span>
      </div>

      <div className="text-2xl font-black text-slate-800 py-4 bg-violet-50 rounded-2xl border-2 border-violet-100">
        {q.prompt}
      </div>

      <div className="flex items-center justify-center gap-2 max-w-xs mx-auto">
        <input
          type="number"
          inputMode="numeric"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (feedback === 'idle') submit();
              else next();
            }
          }}
          placeholder="Answer"
          className="w-32 text-center text-xl font-black py-2.5 px-3 rounded-2xl border-2 border-slate-200 focus:border-violet-400 focus:outline-none"
        />
        {q.unit && <span className="text-sm font-bold text-slate-500">{q.unit}</span>}
      </div>

      {feedback === 'idle' ? (
        <Button onClick={submit} size="sm">Check Answer</Button>
      ) : (
        <div className="space-y-2">
          <div className={`text-sm font-extrabold ${feedback === 'right' ? 'text-emerald-600' : 'text-rose-600'}`}>
            {feedback === 'right' ? 'Nice work! 🎉' : `Good try! The answer is ${q.answer}${q.unit ? ` ${q.unit}` : ''}.`}
          </div>
          <Button onClick={next} size="sm">Next →</Button>
        </div>
      )}
    </Card>
  );
}
