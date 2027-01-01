import { useState } from 'react';
import { Volume2, ChevronLeft, Check, X, RotateCcw, Sparkles, Layers } from 'lucide-react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { speakText } from '@/lib/speech';
import { recordAnswer, slotStarStatus } from '@/lib/useAppState';
import { getState } from '@/lib/syncEngine';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import { playCorrectSound, playWrongSound, playCelebrateSound } from '@/lib/soundFx';
import { SIGHT_WORDS, SIGHT_QUIZ_META, buildSightRound, type SightQuestion } from '@/lib/phonics';

const KIND_ACCENT: Record<SightQuestion['kind'], string> = {
  listen: 'bg-[#FFF1D6] text-[#B85D00]',
  meaning: 'bg-[#E9F9DB] text-[#3B8C00]',
  cloze: 'bg-[#DFF5FF] text-[#0B6FA4]',
};

/**
 * 高频词（Sight Words）：the / said / was 这类不能靠拼读规则解码的词，
 * 只能整体认读。独立一条线，不进拼读闯关，避免孩子以为它们也能「拼」出来。
 */
export function SightWordsView({ onEarn }: { onEarn: (stars: number) => void }) {
  const [quiz, setQuiz] = useState<SightQuestion[] | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; got: number } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [earnedStars, setEarnedStars] = useState(0);
  const [done, setDone] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  const [salt] = useState(() => Math.random().toString(36).slice(2, 8));

  const speak = (text: string, rate = 0.76) => speakText(text, { lang: 'en', rate });

  const knownCount = SIGHT_WORDS.filter((w) => (getState()?.itemLog?.[`sw:${w.w}`]?.c ?? 0) > 0).length;
  const slot = slotStarStatus(getState(), 'english').find((s) => s.key === 'phonics');

  const start = () => {
    const nextKey = roundKey + 1;
    setRoundKey(nextKey);
    const qs = buildSightRound(`sight:${salt}:r${nextKey}`, 6);
    setQuiz(qs);
    setQIdx(0);
    setPicked(null);
    setResult(null);
    setCorrectCount(0);
    setEarnedStars(0);
    setDone(false);
    if (qs[0]?.kind === 'listen') speak(qs[0].word.w);
  };

  const judge = (opt: string) => {
    const q = quiz?.[qIdx];
    if (!q || result) return;
    const ok = opt === q.answer;
    let got = 0;
    if (ok) {
      playCorrectSound();
      setCorrectCount((c) => c + 1);
      got = recordAnswer(true, STAR_VALUE_MAIN, 'english', { itemId: `sw:${q.word.w}` });
      if (got > 0) {
        setEarnedStars((n) => n + got);
        onEarn(got);
      }
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'english', { itemId: `sw:${q.word.w}` });
    }
    setPicked(opt);
    setResult({ ok, got });
  };

  const next = () => {
    if (!quiz) return;
    if (qIdx + 1 >= quiz.length) {
      playCelebrateSound();
      setDone(true);
      return;
    }
    const ni = qIdx + 1;
    setQIdx(ni);
    setPicked(null);
    setResult(null);
    const nq = quiz[ni];
    if (nq.kind === 'listen') speak(nq.word.w);
  };

  /* ---------- 闯关 ---------- */
  if (quiz) {
    if (done) {
      return (
        <Card className="p-6 text-center space-y-3">
          <MascotSVG mood={correctCount >= quiz.length * 0.75 ? 'celebrate' : 'cheer'} size={96} className="mx-auto animate-mascot-float" />
          <div className="text-xl font-black text-slate-800">高频词闯关完成！</div>
          <div className="text-sm font-bold text-slate-500">
            答对 {correctCount} / {quiz.length} 题{earnedStars > 0 ? ` · +${earnedStars}⭐` : ''}
          </div>
          <div className="text-xs font-bold text-slate-400">
            这些词不用拼，见多几次就认识了
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="flex-1" onClick={start}>
              <RotateCcw size={15} className="mr-1.5" /> 换一批题
            </Button>
            <Button
              variant="success"
              className="flex-1"
              onClick={() => {
                setQuiz(null);
                setDone(false);
              }}
            >
              返回词表
            </Button>
          </div>
        </Card>
      );
    }

    const q = quiz[qIdx];
    const meta = SIGHT_QUIZ_META[q.kind];
    const optionClass = (opt: string) => {
      if (!result) {
        return 'bg-white border-slate-200 border-b-4 border-b-slate-300 text-slate-800 hover:border-[#1CB0F6]';
      }
      if (opt === q.answer) return 'bg-[#E9F9DB] border-[#58CC02] border-b-4 border-b-[#46A302] text-[#317800]';
      if (opt === picked) return 'bg-[#FFE5E5] border-[#FF4B4B] border-b-4 border-b-[#D63636] text-[#B91C1C]';
      return 'bg-slate-50 border-slate-200 border-b-4 border-b-slate-200 text-slate-400';
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setQuiz(null);
              setDone(false);
            }}
            className="text-[#0B6FA4] font-extrabold text-sm flex items-center gap-1"
          >
            <ChevronLeft size={16} /> 退出闯关
          </button>
          <span className="text-xs font-extrabold text-slate-400">
            第 {qIdx + 1} / {quiz.length} 题 · 答对 {correctCount}
          </span>
        </div>

        <div className="flex gap-1.5">
          {quiz.map((_, i) => (
            <div
              key={i}
              className={`h-2 flex-1 rounded-full ${
                i < qIdx ? 'bg-[#1CB0F6]' : i === qIdx ? 'bg-[#FF9600]' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-black px-3 py-1 rounded-full ${KIND_ACCENT[q.kind]}`}>
              {meta.label}
            </span>
            <span className="text-xs font-bold text-slate-400">高频词</span>
          </div>

          <div className="text-center space-y-2">
            {q.kind === 'meaning' && (
              <div className="text-4xl font-black text-slate-800 tracking-wide">{q.word.w}</div>
            )}

            {q.kind === 'listen' && (
              <button
                onClick={() => speak(q.word.w, 0.72)}
                className="w-20 h-20 rounded-full bg-[#1CB0F6] border-b-4 border-[#118BC6] text-white inline-flex items-center justify-center shadow-md active:translate-y-[2px]"
              >
                <Volume2 size={34} />
              </button>
            )}

            {q.kind === 'cloze' && q.sentence && (
              <div className="bg-[#F2FBFF] border-2 border-[#9ADCFB] rounded-2xl p-4 space-y-1.5">
                <div className="text-lg font-extrabold text-slate-800 leading-relaxed">
                  {q.sentence.before}
                  <span
                    className={`inline-block min-w-[68px] mx-1 px-2 border-b-4 align-bottom text-center ${
                      result
                        ? result.ok
                          ? 'border-[#58CC02] text-[#317800]'
                          : 'border-[#FF4B4B] text-[#B91C1C]'
                        : 'border-[#1CB0F6] text-[#0B6FA4]'
                    }`}
                  >
                    {result ? (q.fill ?? q.answer) : '　'}
                  </span>
                  {q.sentence.after}
                </div>
                <div className="text-xs font-bold text-slate-500">{q.sentence.zh}</div>
              </div>
            )}

            <div className="text-xs font-bold text-slate-500">{q.prompt}</div>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {q.options.map((opt) => (
              <button
                key={opt}
                onClick={() => judge(opt)}
                disabled={Boolean(result)}
                className={`p-3.5 rounded-2xl border-2 font-black text-lg transition-all active:translate-y-[1px] ${optionClass(opt)}`}
              >
                {opt}
                {result && opt === q.answer && <Check size={16} className="inline ml-1.5" />}
                {result && opt === picked && opt !== q.answer && <X size={16} className="inline ml-1.5" />}
              </button>
            ))}
          </div>

          {result && (
            <div
              className={`rounded-2xl p-3.5 border-2 space-y-2 ${
                result.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="font-black text-sm">
                {result.ok
                  ? result.got > 0
                    ? `🎉 答对啦！+${result.got}⭐`
                    : '🎉 答对啦！今天这一格的星星已经拿满，继续练也能记住'
                  : `没关系，正确答案是「${q.answer}」`}
              </div>
              <div className="text-xs font-bold leading-relaxed">💡 {q.explain}</div>
              <Button variant="success" className="w-full" onClick={next}>
                {qIdx + 1 < quiz.length ? '下一题 →' : '看本轮结果'}
              </Button>
            </div>
          )}
        </Card>
      </div>
    );
  }

  /* ---------- 词表 ---------- */
  return (
    <div className="space-y-3">
      <Card className="p-4 bg-gradient-to-br from-[#F2FBFF] via-white to-[#E8F7FF] border-[#9ADCFB] space-y-3">
        <div className="flex items-center gap-3">
          <MascotSVG mood="cheer" size={52} className="shrink-0" />
          <div className="min-w-0">
            <div className="text-base font-black text-[#0B6FA4]">高频词 · 整体认读</div>
            <div className="text-xs font-bold text-slate-600 mt-1">
              the / said / was 这类词拼不出来，只能看一眼就认出来。今天还能拿{' '}
              {slot?.remaining ?? 0} 颗星
            </div>
          </div>
        </div>
        <div className="text-xs font-bold text-slate-500">
          已认 {knownCount} / {SIGHT_WORDS.length} 个
        </div>
        <Button variant="primary" size="lg" className="w-full" onClick={start}>
          <Sparkles size={18} className="mr-1.5" /> 开始高频词闯关（6 题 · +⭐）
        </Button>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        {SIGHT_WORDS.map((w) => {
          const known = (getState()?.itemLog?.[`sw:${w.w}`]?.c ?? 0) > 0;
          return (
            <button
              key={w.w}
              onClick={() => speak(w.w, 0.72)}
              className={`text-left p-3 rounded-2xl border-2 border-b-4 transition-all active:translate-y-[1px] ${
                known
                  ? 'bg-[#F0FAFF] border-[#9ADCFB] border-b-[#7CCBF0]'
                  : 'bg-white border-slate-200 border-b-slate-300 hover:border-[#1CB0F6]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-lg font-black text-slate-800">{w.w}</span>
                <Volume2 size={14} className="text-[#1CB0F6] shrink-0" />
              </div>
              <div className="text-[11px] font-bold text-slate-500 truncate">{w.zh}</div>
            </button>
          );
        })}
      </div>

      <div className="text-center text-[11px] font-bold text-slate-400 flex items-center justify-center gap-1.5">
        <Layers size={12} /> 高频词不进拼读闯关：它们不符合拼读规律，硬拼会拼错
      </div>
    </div>
  );
}
