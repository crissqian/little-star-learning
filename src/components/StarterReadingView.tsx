import { useEffect, useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { STARTER_CHARS, type StarterChar } from '@/lib/starterChinese';
import { STARTER_STORIES, type StarterStory } from '@/lib/starterReading';
import { shuffleWithSeed, SESSION_SHUFFLE_SALT } from '@/lib/shuffle';
import { speakText, stopSpeaking } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { recordAnswer } from '@/lib/useAppState';
import { todayStr } from '@/lib/defaultState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import type { AppState } from '@/types';
import { BookText, Volume2, Eye, EyeOff, Check, X } from 'lucide-react';

export function StarterReadingView({ state }: { state: AppState }) {
  const [storyIdx, setStoryIdx] = useState(0);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [activeChar, setActiveChar] = useState<StarterChar | null>(null);
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const charMap = useMemo(() => {
    const map = new Map<string, StarterChar>();
    for (const c of STARTER_CHARS) map.set(c.z, c);
    return map;
  }, []);

  const story: StarterStory = STARTER_STORIES[storyIdx % STARTER_STORIES.length];
  const quizOptions = useMemo(
    () => shuffleWithSeed(story.quiz.options, `${SESSION_SHUFFLE_SALT}:sr:${story.id}`),
    [story.id, story.quiz.options],
  );
  const todayEarned = state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0;

  const switchStory = (nextIdx: number) => {
    stopSpeaking();
    setStoryIdx(nextIdx);
    setActiveChar(null);
    setActiveLineIdx(null);
    setPicked(null);
  };

  const readLine = (idx: number, zh: string) => {
    setActiveLineIdx(idx);
    void speakText(zh, { lang: 'zh', rate: 0.8 }).then(() => {
      setActiveLineIdx((cur) => (cur === idx ? null : cur));
    });
  };

  const readAll = () => {
    const full = story.lines.map((l) => l.zh).join(' ');
    setActiveLineIdx(-1);
    void speakText(full, { lang: 'zh', rate: 0.8 }).then(() => {
      setActiveLineIdx((cur) => (cur === -1 ? null : cur));
    });
  };

  const tapChar = (ch: string) => {
    const found = charMap.get(ch);
    if (!found) return;
    setActiveChar(found);
    void speakText(`${found.z}，${found.word}`, { lang: 'zh', rate: 0.82 });
  };

  const chooseOption = (optZh: string) => {
    if (picked !== null) return;
    setPicked(optZh);
    const ok = optZh === story.quiz.answerZh;
    if (ok) {
      playCorrectSound();
      recordAnswer(true, STAR_VALUE_MAIN, 'reading', { itemId: `sr:${story.id}` });
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'reading', { itemId: `sr:${story.id}` });
    }
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title="Starter Reading · 启蒙小故事"
        subtitle="Short stories built from your 60 Starter Characters · Tap any blue character to hear it!"
        theme="emerald"
        mood="happy"
        icon={<BookText size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · Today +{todayEarned}
          </div>
        }
      />

      {/* 6 篇匹配 6 个字表主题的小故事 */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STARTER_STORIES.map((s, idx) => {
          const active = idx === storyIdx;
          const done = Boolean(state.itemLog?.[`sr:${s.id}`]);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => switchStory(idx)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all ${
                active
                  ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
                  : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-emerald-300'
              }`}
            >
              {s.emoji} {s.titleZh} {done ? '✓' : ''}
            </button>
          );
        })}
      </div>

      {/* 故事主体 */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xl font-black text-slate-800">
              {story.emoji} {story.titleZh}
            </div>
            <div className="text-xs font-bold text-slate-500">{story.titleEn}</div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={readAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#58CC02] text-white text-xs font-extrabold border-b-2 border-[#46A302]"
            >
              <Volume2 size={14} className={activeLineIdx === -1 ? 'animate-pulse' : ''} />
              Read All · 全文读
            </button>
            <button
              type="button"
              onClick={() => setShowPinyin((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
            >
              {showPinyin ? <Eye size={13} /> : <EyeOff size={13} />} Pinyin
            </button>
            <button
              type="button"
              onClick={() => setShowEnglish((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
            >
              {showEnglish ? <Eye size={13} /> : <EyeOff size={13} />} EN
            </button>
          </div>
        </div>

        {/* 本篇重点复习的单字条 */}
        <div className="bg-sky-50/80 border border-sky-100 rounded-2xl px-3.5 py-2.5 space-y-1.5">
          <div className="text-[11px] font-extrabold text-sky-700">
            Practice characters in this story · 本篇巩固单字（点击可听读音）
          </div>
          <div className="flex flex-wrap gap-1.5">
            {story.focusChars.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => tapChar(ch)}
                className={`px-2 py-0.5 rounded-lg text-sm font-black transition-all ${
                  activeChar?.z === ch
                    ? 'bg-sky-500 text-white'
                    : 'bg-white text-sky-700 border border-sky-200 hover:bg-sky-100'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        {/* 点击汉字后的即时小字卡 */}
        {activeChar && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200 flex items-center justify-center text-3xl font-black text-slate-800">
                {activeChar.z}
              </div>
              <div>
                <div className="text-sm font-black text-slate-800">
                  {activeChar.p} · {activeChar.en} {activeChar.emoji}
                </div>
                <div className="text-xs font-bold text-amber-800">
                  {activeChar.word} ({activeChar.wordPinyin}) · {activeChar.wordEn}
                </div>
                <div className="text-[11px] text-amber-700/90 mt-0.5">💡 {activeChar.cue}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void speakText(`${activeChar.z}，${activeChar.word}`, { lang: 'zh', rate: 0.82 })}
              className="shrink-0 p-2 rounded-xl bg-amber-200/70 text-amber-900 hover:bg-amber-300/70"
              title="Listen"
            >
              <Volume2 size={16} />
            </button>
          </div>
        )}

        {/* 逐句点读区：每个属于 60 字表的汉字高亮可点 */}
        <div className="space-y-2.5">
          {story.lines.map((line, i) => (
            <div
              key={i}
              className={`rounded-2xl border-2 p-3.5 transition-all ${
                activeLineIdx === i
                  ? 'bg-emerald-50 border-emerald-400'
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="text-2xl font-black text-slate-800 leading-relaxed flex flex-wrap items-center">
                    {Array.from(line.zh).map((ch, ci) => {
                      const isStarter = charMap.has(ch);
                      if (isStarter) {
                        return (
                          <button
                            key={ci}
                            type="button"
                            onClick={() => tapChar(ch)}
                            className="mx-[1px] px-0.5 rounded-md text-sky-800 underline decoration-sky-300 decoration-2 underline-offset-4 hover:bg-sky-100"
                          >
                            {ch}
                          </button>
                        );
                      }
                      return <span key={ci}>{ch}</span>;
                    })}
                  </div>
                  {showPinyin && <div className="text-xs font-bold text-sky-600">{line.pinyin}</div>}
                  {showEnglish && <div className="text-xs font-semibold text-slate-500">{line.en}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => readLine(i, line.zh)}
                  className="shrink-0 p-2 rounded-xl bg-white border border-slate-200 text-emerald-600 hover:bg-emerald-50"
                  title="Listen to this sentence"
                >
                  <Volume2 size={16} className={activeLineIdx === i ? 'animate-pulse' : ''} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* 读后 1 道轻理解题 */}
        <div className="bg-emerald-50/70 border-2 border-emerald-200 rounded-2xl p-4 space-y-3">
          <div>
            <div className="text-xs font-extrabold text-emerald-700">Quick Check · 读完小问答</div>
            <div className="text-sm font-black text-slate-800 mt-0.5">{story.quiz.qEn}</div>
            <div className="text-xs font-bold text-slate-500">{story.quiz.qZh}</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {quizOptions.map((opt) => {
              const isCorrect = opt.zh === story.quiz.answerZh;
              const isPicked = picked === opt.zh;
              let cls = 'bg-white border-2 border-slate-200 hover:border-emerald-300 text-slate-800';
              if (picked !== null) {
                if (isCorrect) cls = 'bg-emerald-100 border-2 border-emerald-500 text-emerald-900';
                else if (isPicked) cls = 'bg-rose-50 border-2 border-rose-400 text-rose-700';
                else cls = 'bg-slate-50 border-2 border-slate-100 text-slate-400';
              }
              return (
                <button
                  key={opt.zh}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => chooseOption(opt.zh)}
                  className={`p-3 rounded-2xl text-center transition-all ${cls}`}
                >
                  <div className="text-base font-black flex items-center justify-center gap-1">
                    {picked !== null && isCorrect && <Check size={15} />}
                    {picked !== null && isPicked && !isCorrect && <X size={15} />}
                    <span>{opt.zh}</span>
                  </div>
                  <div className="text-[11px] font-bold opacity-80">{opt.pinyin}</div>
                  <div className="text-[11px] opacity-75">{opt.en}</div>
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="flex items-center justify-between pt-1">
              <div className="text-xs font-extrabold text-emerald-800">
                {picked === story.quiz.answerZh
                  ? `Great reading! +${STAR_VALUE_MAIN}⭐`
                  : `Answer: ${story.quiz.answerZh}`}
              </div>
              <Button
                size="sm"
                onClick={() => switchStory((storyIdx + 1) % STARTER_STORIES.length)}
              >
                Next Story →
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
