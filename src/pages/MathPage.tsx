import { useState } from 'react';
import { Card, Button, StarBadge } from '@/components/ui';
import { recordAnswer } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { Calculator, RotateCcw, Delete } from 'lucide-react';

type Level = 'addsub' | 'mul' | 'mixed' | 'challenge';

const LEVELS: { id: Level; label: string; desc: string }[] = [
  { id: 'addsub', label: '加减', desc: '100以内加减法' },
  { id: 'mul', label: '乘法', desc: '表内乘法' },
  { id: 'mixed', label: '混合', desc: '加减乘法混合' },
  { id: 'challenge', label: '挑战', desc: '两步运算+求未知数' },
];

interface MathQ { text: string; answer: number; }

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function genAddSub(): MathQ {
  if (Math.random() < 0.5) {
    const a = randInt(1, 98);
    const b = randInt(1, 100 - a);
    return { text: `${a} + ${b} = ?`, answer: a + b };
  }
  const a = randInt(2, 100);
  const b = randInt(1, a);
  return { text: `${a} − ${b} = ?`, answer: a - b };
}

function genMul(): MathQ {
  const a = randInt(1, 9);
  const b = randInt(1, 9);
  return { text: `${a} × ${b} = ?`, answer: a * b };
}

function genMixed(): MathQ {
  const r = Math.random();
  if (r < 0.5) return genAddSub();
  return genMul();
}

function genChallenge(): MathQ {
  const t = randInt(0, 2);
  if (t === 0) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const c = randInt(1, 20);
    return { text: `${a} × ${b} + ${c} = ?`, answer: a * b + c };
  }
  if (t === 1) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const c = randInt(1, Math.min(a * b - 1, 20));
    return { text: `${a} × ${b} − ${c} = ?`, answer: a * b - c };
  }
  if (Math.random() < 0.5) {
    const b = randInt(5, 50);
    const c = randInt(b + 1, b + 50);
    return { text: `? + ${b} = ${c}`, answer: c - b };
  }
  const b = randInt(2, 9);
  const c = randInt(2, 9);
  return { text: `? × ${b} = ${b * c}`, answer: c };
}

function genQuestion(level: Level): MathQ {
  switch (level) {
    case 'addsub': return genAddSub();
    case 'mul': return genMul();
    case 'mixed': return genMixed();
    case 'challenge': return genChallenge();
  }
}

const CN_NUMS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

function numToCN(n: number): string {
  if (n === 10) return '一十';
  if (n < 10) return CN_NUMS[n];
  if (n < 20) return '十' + (n % 10 > 0 ? CN_NUMS[n % 10] : '');
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return CN_NUMS[tens] + '十' + (ones > 0 ? CN_NUMS[ones] : '');
}

function kouJiu(a: number, b: number): string {
  const p = a * b;
  const aCN = CN_NUMS[a];
  const bCN = CN_NUMS[b];
  if (p < 10) return `${aCN}${bCN}得${CN_NUMS[p]}`;
  return `${aCN}${bCN}${numToCN(p)}`;
}

export function MathPage({ state }: { state: AppState }) {
  const [tab, setTab] = useState<'quiz' | 'table'>('quiz');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calculator className="text-blue-500" size={24} />
          <h2 className="text-xl font-bold text-gray-800">数学</h2>
        </div>
        <div className="text-xs font-bold text-amber-700 bg-amber-50 rounded-full px-3 py-1">累计 ⭐ {state.stars} · 今天 +{state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0}</div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('quiz')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${tab === 'quiz' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500'}`}
        >口算闯关</button>
        <button
          onClick={() => setTab('table')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${tab === 'table' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500'}`}
        >乘法口诀表</button>
      </div>

      {tab === 'quiz' ? <QuizTab /> : <TableTab />}
    </div>
  );
}

function QuizTab() {
  const [level, setLevel] = useState<Level | null>(null);
  const [questions, setQuestions] = useState<MathQ[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [input, setInput] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [earned, setEarned] = useState(0);

  const startRound = (lv: Level) => {
    const qs = Array.from({ length: 10 }, () => genQuestion(lv));
    setQuestions(qs);
    setLevel(lv);
    setQIdx(0);
    setInput('');
    setShowResult(false);
    setCorrectCount(0);
    setFinished(false);
    setEarned(0);
  };

  if (!level || finished) {
    if (finished) {
      const accuracy = Math.round((correctCount / 10) * 100);
      return (
        <Card className="p-8 text-center space-y-3">
          <div className="text-5xl">{accuracy >= 80 ? '🎉' : accuracy >= 60 ? '👍' : '💪'}</div>
          <div className="font-bold text-lg text-gray-800">闯关完成！</div>
          <div className="text-gray-500">答对 {correctCount} / 10 题，正确率 {accuracy}%</div>
          <StarBadge amount={earned} size="lg" />
          <div className="flex gap-2 justify-center pt-2">
            <Button variant="secondary" onClick={() => setLevel(null)}>选其他关卡</Button>
            <Button onClick={() => level && startRound(level)}><RotateCcw size={16} className="mr-1" />再来一轮</Button>
          </div>
        </Card>
      );
    }
    return (
      <div className="space-y-3">
        {LEVELS.map((lv) => (
          <Card key={lv.id} onClick={() => startRound(lv.id)} className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-2xl font-bold text-blue-600">
                {lv.label[0]}
              </div>
              <div>
                <div className="font-bold text-gray-800">{lv.label}</div>
                <div className="text-sm text-gray-400">{lv.desc}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  const q = questions[qIdx];
  const isCorrect = parseInt(input, 10) === q.answer;

  const handleSubmit = () => {
    if (showResult || input === '') return;
    setShowResult(true);
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      setEarned((e) => e + 1);
      recordAnswer(true, 1, 'math');
    } else {
      recordAnswer(false, 0, 'math');
    }
  };

  const handleNext = () => {
    if (qIdx + 1 < 10) {
      setQIdx(qIdx + 1);
      setInput('');
      setShowResult(false);
    } else {
      setFinished(true);
    }
  };

  const pressKey = (k: string) => {
    if (showResult) return;
    if (k === 'back') {
      setInput((s) => s.slice(0, -1));
    } else if (k === 'ok') {
      handleSubmit();
    } else {
      setInput((s) => (s.length < 4 ? s + k : s));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setLevel(null)} className="text-blue-500 font-medium text-sm">← 选关卡</button>
        <span className="text-sm text-gray-400">第 {qIdx + 1} / 10 题</span>
      </div>

      <Card className="p-8 text-center">
        <div className="text-3xl font-bold text-gray-800 mb-6">{q.text}</div>
        <div className={`text-5xl font-bold mb-4 min-h-[3rem] flex items-center justify-center ${showResult ? (isCorrect ? 'text-emerald-500' : 'text-rose-500') : 'text-gray-800'}`}>
          {input || '?'}
        </div>
        {showResult && (
          <div className={`text-sm font-medium ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
            {isCorrect ? '答对了！+1⭐' : `答案是 ${q.answer}`}
          </div>
        )}
      </Card>

      {!showResult && (
        <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button key={n} onClick={() => pressKey(n)} className="py-4 rounded-xl bg-gray-50 hover:bg-blue-50 text-2xl font-bold text-gray-700 border border-gray-100 active:scale-95 transition-all">{n}</button>
          ))}
          <button onClick={() => pressKey('back')} className="py-4 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-100 active:scale-95 transition-all flex items-center justify-center"><Delete size={22} className="text-gray-500" /></button>
          <button onClick={() => pressKey('0')} className="py-4 rounded-xl bg-gray-50 hover:bg-blue-50 text-2xl font-bold text-gray-700 border border-gray-100 active:scale-95 transition-all">0</button>
          <button onClick={() => pressKey('ok')} className="py-4 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-lg font-bold border border-blue-500 active:scale-95 transition-all">确认</button>
        </div>
      )}

      {showResult && (
        <Button className="w-full" onClick={handleNext}>
          {qIdx + 1 < 10 ? '下一题' : '查看结果'}
        </Button>
      )}
    </div>
  );
}

function TableTab() {
  const [selected, setSelected] = useState<{ a: number; b: number; text: string } | null>(null);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="w-10 h-10 text-xs text-gray-400 border border-gray-100"></th>
                {Array.from({ length: 9 }, (_, i) => (
                  <th key={i} className="w-10 h-10 text-sm font-bold text-blue-600 border border-gray-100 bg-blue-50">{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 9 }, (_, i) => (
                <tr key={i}>
                  <td className="w-10 h-10 text-sm font-bold text-blue-600 border border-gray-100 bg-blue-50 text-center">{i + 1}</td>
                  {Array.from({ length: 9 }, (_, j) => {
                    const a = i + 1;
                    const b = j + 1;
                    return (
                      <td key={j} className="border border-gray-100 p-0">
                        <button
                          onClick={() => setSelected({ a, b, text: kouJiu(a, b) })}
                          className="w-10 h-10 flex items-center justify-center text-sm font-medium text-gray-700 hover:bg-blue-50 active:bg-blue-100 rounded-none transition-colors"
                        >
                          {a * b}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 text-sm text-gray-400 text-center">点击任意格子查看口诀</div>
      </Card>

      {selected && (
        <Card className="p-6 text-center">
          <div className="text-3xl font-bold text-blue-600 mb-2">{selected.text}</div>
          <div className="text-lg text-gray-500">{selected.a} × {selected.b} = {selected.a * selected.b}</div>
          <Button className="mt-4" variant="secondary" onClick={() => setSelected(null)}>关闭</Button>
        </Card>
      )}
    </div>
  );
}
