import { useState } from 'react';
import { BookOpen, Volume2, Check, X, Sparkles } from 'lucide-react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { speakText } from '@/lib/speech';
import { recordAnswer } from '@/lib/useAppState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import type { PhonicsStage } from '@/lib/phonics';

/**
 * 每阶一篇的可解码小故事：
 * 读一段 20–40 词的连贯文本，再用 2–3 道理解题确认「读懂了」。
 * 故事题只考理解，不考拼写；答对同样走英语每日星星额度。
 */
export function PhonicsStoryCard({
  stage,
  onEarn,
}: {
  stage: PhonicsStage;
  onEarn: (stars: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [showZh, setShowZh] = useState(false);
  const [picked, setPicked] = useState<Record<number, string>>({});

  const story = stage.story;
  if (!story) return null;

  const answeredCount = Object.keys(picked).length;
  const wordCount = story.text.split(/\s+/).filter(Boolean).length;

  const pick = (qi: number, opt: string) => {
    if (picked[qi]) return;
    const q = story.questions[qi];
    const ok = opt === q.answer;
    setPicked((prev) => ({ ...prev, [qi]: opt }));
    if (ok) {
      playCorrectSound();
      const got = recordAnswer(true, STAR_VALUE_MAIN, 'english', { itemId: `ph:story:${stage.id}:${qi}` });
      if (got > 0) onEarn(got);
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'english', { itemId: `ph:story:${stage.id}:${qi}` });
    }
  };

  if (!open) {
    return (
      <Card className="p-4 border-[#BFE8FF] bg-gradient-to-br from-[#F2FBFF] via-white to-white space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 w-9 h-9 rounded-2xl bg-[#1CB0F6] text-white flex items-center justify-center">
              <BookOpen size={17} />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-black text-[#0B6FA4] truncate">
                本阶小故事 · {story.title}
              </div>
              <div className="text-[11px] font-bold text-slate-500 truncate">
                {story.titleZh} · 约 {wordCount} 词 · {story.questions.length} 道理解题
              </div>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            去读 →
          </Button>
        </div>
        <div className="text-[11px] font-bold text-slate-400">
          把这一阶学的音拼起来，能连成一段话读下来，才算真的会用。
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-3 border-[#BFE8FF]">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-black text-[#0B6FA4] truncate">{story.title}</div>
          <div className="text-[11px] font-bold text-slate-500">{story.titleZh}</div>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="shrink-0 text-[11px] font-extrabold text-slate-400"
        >
          收起
        </button>
      </div>

      <div className="rounded-2xl bg-[#F7FCFF] border border-[#BFE8FF] p-3 space-y-2">
        <div className="text-[15px] font-extrabold text-slate-800 leading-relaxed">{story.text}</div>
        {showZh && <div className="text-xs font-bold text-slate-500 leading-relaxed">{story.zh}</div>}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => speakText(story.text, { lang: 'en', rate: 0.82 })}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0B6FA4] bg-white border border-[#9ADCFB] rounded-full px-3 py-1"
          >
            <Volume2 size={14} /> 听整篇
          </button>
          <button
            onClick={() => setShowZh((v) => !v)}
            className="text-xs font-extrabold text-slate-500 bg-white border border-slate-200 rounded-full px-3 py-1"
          >
            {showZh ? '收起中文' : '看中文'}
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {story.questions.map((q, qi) => {
          const chosen = picked[qi];
          return (
            <div key={q.q} className="space-y-1.5">
              <div className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                <Sparkles size={12} className="text-[#FF9600]" /> {q.q}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {q.options.map((opt) => {
                  const isRight = opt === q.answer;
                  const isChosen = chosen === opt;
                  let cls = 'bg-white border-slate-200 border-b-slate-300 text-slate-800';
                  if (chosen) {
                    if (isRight) cls = 'bg-[#E9F9DB] border-[#58CC02] border-b-[#46A302] text-[#317800]';
                    else if (isChosen) cls = 'bg-[#FFE5E5] border-[#FF4B4B] border-b-[#D63636] text-[#B91C1C]';
                    else cls = 'bg-slate-50 border-slate-200 border-b-slate-200 text-slate-400';
                  }
                  return (
                    <button
                      key={opt}
                      onClick={() => pick(qi, opt)}
                      disabled={Boolean(chosen)}
                      className={`text-left px-3 py-2 rounded-xl border-2 border-b-4 text-sm font-bold transition-all active:translate-y-[1px] ${cls}`}
                    >
                      {opt}
                      {chosen && isRight && <Check size={14} className="inline ml-1.5" />}
                      {chosen && isChosen && !isRight && <X size={14} className="inline ml-1.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {answeredCount === story.questions.length && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-3 flex items-center gap-2">
          <MascotSVG mood="celebrate" size={40} />
          <div className="text-xs font-bold text-emerald-900">
            读完《{story.title}》啦！读不懂的句子可以点「听整篇」再听一遍，跟着声音找找是哪个词没拼出来。
          </div>
        </div>
      )}

      <div className="text-[11px] font-bold text-slate-400">
        已答 {answeredCount} / {story.questions.length} 题 · 答对计入英语星星
      </div>
    </Card>
  );
}
