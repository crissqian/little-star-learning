import { useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import {
  ENGLISH_SPOT_FIX_ITEMS,
  shuffleSpotFixOptions,
  cleanSpotFixSentence,
} from '@/lib/englishSpotFix';
import { speakText } from '@/lib/speech';
import { recordAnswer } from '@/lib/useAppState';
import { masteryOf, pickByPriority } from '@/lib/itemMemory';
import { getState } from '@/lib/syncEngine';
import { STAR_VALUE_MAIN, STAR_VALUE_REVIEW } from '@/lib/economy';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { Volume2, Check, X, RotateCcw } from 'lucide-react';

const ROUND_SIZE = 8;

function renderHighlightedSentence(sentence: string) {
  const parts = sentence.split(/(\[[^\]]+\])/g);
  return parts.map((part, i) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      return (
        <span
          key={i}
          className="mx-0.5 px-2 py-0.5 rounded-lg bg-rose-100 text-rose-700 font-black underline decoration-wavy decoration-rose-400"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function SentenceFixTab({ onEarn }: { onEarn: (stars: number) => void }) {
  const [roundKey, setRoundKey] = useState(0);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [lastGot, setLastGot] = useState<number | null>(null);
  const [sessionRight, setSessionRight] = useState(0);
  const [finished, setFinished] = useState(false);
  const [speakErr, setSpeakErr] = useState('');

  const roundItems = useMemo(
    () =>
      pickByPriority(
        ENGLISH_SPOT_FIX_ITEMS,
        (item) => `enfix:${item.id}`,
        Math.min(ROUND_SIZE, ENGLISH_SPOT_FIX_ITEMS.length),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundKey],
  );

  const item = roundItems[idx];
  const options = useMemo(
    () => (item ? shuffleSpotFixOptions(item, `r${roundKey}:i${idx}`) : []),
    [item, roundKey, idx],
  );

  const listen = (rate = 0.82) => {
    if (!item) return;
    setSpeakErr('');
    void speakText(cleanSpotFixSentence(item), { lang: 'en', rate }).then((r) => {
      if (!r.ok) setSpeakErr(r.message ?? '朗读失败');
    });
  };

  if (finished || !item) {
    return (
      <Card className="p-8 text-center space-y-3">
        <MascotSVG
          mood={sessionRight >= Math.ceil(roundItems.length * 0.75) ? 'celebrate' : 'cheer'}
          size={104}
          className="animate-mascot-float mx-auto"
        />
        <div className="font-black text-xl text-slate-800">本轮句子纠错完成！</div>
        <div className="text-sm font-bold text-slate-500">
          答对 {sessionRight} / {roundItems.length} 题，错题星宝已经记住，过几天会带你复习
        </div>
        <Button
          className="mt-2"
          onClick={() => {
            setRoundKey((k) => k + 1);
            setIdx(0);
            setPicked(null);
            setLastGot(null);
            setSessionRight(0);
            setFinished(false);
            setSpeakErr('');
          }}
        >
          <RotateCcw size={16} className="mr-1" /> 再来一轮
        </Button>
      </Card>
    );
  }

  const itemId = `enfix:${item.id}`;
  const isMastered = masteryOf(getState(), itemId) === 'mastered';

  const choose = (opt: string) => {
    if (picked !== null) return;
    setPicked(opt);
    const ok = opt === item.a;
    if (ok) {
      playCorrectSound();
      setSessionRight((n) => n + 1);
    } else {
      playWrongSound();
      listen(0.75);
    }
    const got = recordAnswer(ok, isMastered ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN, 'english', {
      itemId,
    });
    setLastGot(got);
    if (got > 0) onEarn(got);
  };

  const next = () => {
    setSpeakErr('');
    if (idx + 1 < roundItems.length) {
      setIdx(idx + 1);
      setPicked(null);
      setLastGot(null);
    } else {
      setFinished(true);
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between text-xs font-bold text-slate-500">
        <span>
          第 {idx + 1} / {roundItems.length} 题 · 句子找错词
          {isMastered && <span className="ml-2 text-amber-600">复习 · 1⭐</span>}
        </span>
        <span className="text-emerald-600">本轮答对 {sessionRight} 题</span>
      </div>

      <div className="bg-[#FFF8EB] border-2 border-[#FFD07F] rounded-2xl p-4 space-y-2.5">
        <div className="text-xs font-extrabold text-[#B85D00]">
          句子里标红的单词拼错了，选出正确拼写：
        </div>
        <div className="text-lg font-extrabold text-slate-800 leading-relaxed">
          {renderHighlightedSentence(item.sentence)}
        </div>
        <div className="text-xs font-bold text-slate-500">{item.cn}</div>
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => listen(0.82)}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B85D00] bg-white border border-[#FFD07F] rounded-full px-3 py-1"
          >
            <Volume2 size={14} /> 听正确句子
          </button>
          <button
            type="button"
            onClick={() => listen(0.62)}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-full px-2.5 py-1"
          >
            🐢 慢速
          </button>
          {speakErr && <span className="text-[11px] font-bold text-rose-500">{speakErr}</span>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {options.map((opt) => {
          const isCorrect = opt === item.a;
          const isPicked = picked === opt;
          let cls = 'bg-white border-2 border-slate-200 hover:border-[#FF9600] text-slate-800';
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
              className={`py-3.5 px-4 rounded-2xl text-base font-extrabold transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] ${cls}`}
            >
              {picked !== null && isCorrect && <Check size={16} className="shrink-0" />}
              {picked !== null && isPicked && !isCorrect && <X size={16} className="shrink-0" />}
              <span>{opt}</span>
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div
          className={`rounded-2xl p-3.5 text-sm border-2 space-y-2 ${
            picked === item.a
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="font-black">
            {picked === item.a
              ? lastGot && lastGot > 0
                ? `🎉 找对啦！正确拼写是 ${item.a}（+${lastGot}⭐）`
                : `🎉 找对啦！正确拼写是 ${item.a}（今天英语星星已拿满）`
              : `没关系，正确拼写是「${item.a}」，星宝记住啦！`}
          </div>
          <div className="text-xs font-bold leading-relaxed">
            💡 {item.why}
          </div>
          <div className="text-xs text-slate-600 bg-white/80 rounded-xl px-3 py-1.5 font-bold">
            正确句子：{cleanSpotFixSentence(item)}
          </div>
          <Button className="w-full" onClick={next}>
            {idx + 1 < roundItems.length ? '下一题 →' : '完成本轮'}
          </Button>
        </div>
      )}
    </Card>
  );
}
