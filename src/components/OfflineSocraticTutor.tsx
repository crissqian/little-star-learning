import { useState } from 'react';
import { MascotSVG } from '@/components/MascotSVG';
import { speakText } from '@/lib/speech';
import { Volume2, Sparkles, ChevronRight, RotateCcw } from 'lucide-react';

interface OfflineSocraticTutorProps {
  /** 学科或题型标签，例如 "两步应用" / "逆向" / "逻辑" / "阅读" */
  category?: string;
  /** 题干文本 */
  questionText: string;
  /** 具体提问 */
  askText: string;
  /** 标准解析 why */
  why?: string;
  /** 孩子是否已经作答 */
  answered: boolean;
  /** 孩子是否答对（仅 answered=true 时有意义） */
  isCorrect?: boolean;
  /** 孩子选的选项（用于针对性纠错） */
  pickedOption?: string | null;
  /** 如果有数字教具可以引导打开 */
  onOpenLab?: () => void;
}

interface SocraticStep {
  title: string;
  prompt: string;
  choices?: string[];
  feedback?: string;
}

function buildSteps(category: string, questionText: string, askText: string, why: string, pickedOption?: string | null): SocraticStep[] {
  const cat = category || '';
  const hasNumbers = /\d+/.test(questionText);

  if (cat.includes('两步')) {
    return [
      {
        title: '第 1 步 · 找一找藏起来的中间量',
        prompt: '这道题不能一步直接算完哦！先看看题目里哪两个数字是一组，能先算出一个「中间结果」？',
        choices: ['我找到能先算的那一步了', '再提示我一下'],
        feedback: '太棒了！两步应用题就像搭积木，先算出第一块，再拿它去算第二步。',
      },
      {
        title: '第 2 步 · 决定加、减还是乘',
        prompt: pickedOption
          ? `你刚刚选了「${pickedOption}」。想一想：第二步是把东西合起来（加/乘），还是拿走一部分（减）？`
          : '算出中间结果后，再读一遍最后的问题：它是问「一共」还是「还剩 / 差多少」？',
        choices: ['我想清楚运算符号了', '用数字教具摆一摆'],
        feedback: '方向非常对！用算出来的数字再检查一遍单位，就不容易出错啦。',
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '把第一步的结果带进第二步，最后回题目读一遍检验是否合理！',
      },
    ];
  }

  if (cat.includes('逆向')) {
    return [
      {
        title: '第 1 步 · 先画个关系小天平',
        prompt: '逆向题最容易把「多」和「少」看反！想一想：题目里到底是谁多、谁少？还是在找被拿走的那一部分？',
        choices: ['我分清谁多谁少了', '还是有点绕'],
        feedback: '记住口诀：求大的数用加法，求小的数用减法；别只看到“多”字就按加号哦！',
      },
      {
        title: '第 2 步 · 倒回去想一想',
        prompt: pickedOption
          ? `如果答案是「${pickedOption}」，把它代回题目里读一遍，前后能对得上吗？`
          : '试试把算出的数放回题目里，顺着检查一遍，看看结果合不合理！',
        choices: ['我代回去检查过了'],
        feedback: '逆向题用「代入检验法」几乎百发百中！',
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '分清谁大谁小再列式，算完代回原题检验一遍！',
      },
    ];
  }

  if (cat.includes('时间') || cat.includes('长度')) {
    return [
      {
        title: '第 1 步 · 先看单位一不一样',
        prompt: '做时间和长度题，先当小侦探检查单位：有没有「米和厘米」混在一起，或者「小时和分钟」要进位？',
        choices: ['单位我看清楚了', '需要注意 1米=100厘米 / 1时=60分'],
        feedback: '抓到重点了！先把单位统一，或者在钟表上拨一拨，马上就清楚。',
      },
      {
        title: '第 2 步 · 在脑海里画一条时间/长度线',
        prompt: '从起点开始，一段一段往后数（或者用大段减去剪掉的小段），不要漏掉中间的休息或重复段哦。',
        choices: ['我理顺顺序了'],
        feedback: '画线段和拨表针是最不容易出错的好办法！',
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '统一单位后按顺序加减，就一定能算对！',
      },
    ];
  }

  if (cat.includes('逻辑') || cat.includes('推理')) {
    return [
      {
        title: '第 1 步 · 找一条最确定的线索',
        prompt: `先读「${questionText.slice(0, 26)}${questionText.length > 26 ? '…' : ''}」。题目里哪句话是已经百分百确定的？先把它圈出来！`,
        choices: ['我找到最确定的线索了'],
        feedback: '破案就从最确定的那条线索开始，先把不可能的选项划掉！',
      },
      {
        title: '第 2 步 · 试试假设法',
        prompt: pickedOption
          ? `如果我们先假设「${pickedOption}」是对的，它会不会和题目里的其他条件打架？`
          : '把选项一个一个放进去试一试，看看哪个不会和题目条件矛盾。',
        choices: ['试完我发现矛盾/不矛盾了'],
        feedback: '会用假设和排除法，你已经像小小侦探一样思考啦！',
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '抓住确定条件，一步步排除矛盾选项，就能推出唯一真相。',
      },
    ];
  }

  return [
    {
      title: '第 1 步 · 读懂题目在问什么',
      prompt: `先看最后的问题：「${askText}」。${hasNumbers ? '题目里的数字哪些有用、哪些可能是干扰信息？' : '先从原文/题干里找出对应的关键词！'}`,
      choices: ['我圈出关键词了'],
      feedback: '读清问题再回头找条件，准确率会立刻提高很多！',
    },
    {
      title: '第 2 步 · 自己讲一遍思路',
      prompt: pickedOption
        ? `你选了「${pickedOption}」，试着用自己的话讲讲：为什么选它？有没有更稳妥的理由？`
        : '试着像小老师一样，用「因为……所以……」把你的想法讲出来！',
      choices: ['我讲了一遍，有思路了'],
      feedback: '能把思路讲出来，说明你真的想明白了！',
    },
    {
      title: '第 3 步 · 星宝思路小结',
      prompt: why || '读清题意、找准关键信息、再做验证，稳稳拿下这一题！',
    },
  ];
}

/**
 * 离线版「苏格拉底讲题员 · 星宝」
 * 过渡版不调用外部 LLM API，而是根据题目分类与作答状态，
 * 提供 3 步阶梯式启发追问 + 语音朗读，先不剧透答案，引导孩子自己想明白。
 */
export function OfflineSocraticTutor({
  category = '',
  questionText,
  askText,
  why = '',
  answered,
  isCorrect,
  pickedOption,
  onOpenLab,
}: OfflineSocraticTutorProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [stepReply, setStepReply] = useState<string | null>(null);

  const steps = buildSteps(category, questionText, askText, why, pickedOption);
  // 未作答时，第 3 步不剧透完整 why，只给前两步启发；已作答后可完整看第 3 步
  const maxStep = answered ? steps.length - 1 : Math.max(0, steps.length - 2);
  const current = steps[Math.min(step, maxStep)];

  const speakCurrent = (text: string) => {
    void speakText(text, { lang: 'zh', rate: 0.9 });
  };

  if (!answered && !open) {
    return (
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => { setOpen(true); setStep(0); setStepReply(null); }}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-2xl bg-[#FFF5CC] text-[#9A5B00] border-2 border-[#FFE066] border-b-4 border-b-[#E5A400] active:translate-y-[1px] transition-all"
        >
          <Sparkles size={14} /> 卡住了？问问星宝（不直接给答案）
        </button>
        {onOpenLab && (
          <button
            onClick={onOpenLab}
            className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-2 rounded-2xl bg-[#DFF5FF] text-[#0B6FA4] border-2 border-[#9ADCFB] hover:bg-[#CDEEFF] transition-all"
          >
            🧮 打开数字教具
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`rounded-3xl border-2 p-4 space-y-3 ${
      answered
        ? isCorrect
          ? 'bg-[#E9F9DB]/80 border-[#B6EC8B]'
          : 'bg-[#FFF5CC]/80 border-[#FFE066]'
        : 'bg-[#F0FAFF] border-[#9ADCFB]'
    }`}>
      <div className="flex items-start gap-3">
        <MascotSVG
          mood={answered ? (isCorrect ? 'celebrate' : 'think') : 'cheer'}
          size={58}
          className="shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-700">
              {answered
                ? isCorrect
                  ? '星宝点评：思路超赞！'
                  : '星宝苏格拉底小课堂'
                : '星宝启发引导（不剧透）'}
            </span>
            <button
              onClick={() => speakCurrent(answered && step === maxStep && why ? why : current.prompt)}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-white/90 text-[#0B6FA4] border border-[#9ADCFB]"
            >
              <Volume2 size={12} /> 听星宝讲
            </button>
          </div>

          <div className="text-xs font-extrabold text-[#118BC6] mt-1">{current.title}</div>
          <div className="text-sm font-medium text-slate-700 leading-relaxed mt-1">
            {current.prompt}
          </div>
        </div>
      </div>

      {/* 互动选择按钮（阶梯推进） */}
      {current.choices && !stepReply && (
        <div className="flex flex-wrap gap-2">
          {current.choices.map((c) => (
            <button
              key={c}
              onClick={() => {
                if (c.includes('教具') && onOpenLab) {
                  onOpenLab();
                }
                setStepReply(current.feedback || '很好，我们继续下一步！');
              }}
              className="text-xs font-extrabold px-3 py-2 rounded-xl bg-white border-2 border-slate-200 hover:border-[#1CB0F6] text-slate-700 transition-all"
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {stepReply && (
        <div className="text-xs font-bold text-[#3B8C00] bg-white/90 rounded-2xl px-3 py-2 border border-[#B6EC8B]">
          🌟 {stepReply}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          {steps.slice(0, maxStep + 1).map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-5 bg-[#1CB0F6]' : i < step ? 'w-2 bg-[#58CC02]' : 'w-2 bg-slate-200'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          {!answered && (
            <button
              onClick={() => setOpen(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-600"
            >
              收起
            </button>
          )}
          {step < maxStep ? (
            <button
              onClick={() => { setStep((s) => s + 1); setStepReply(null); }}
              className="inline-flex items-center gap-0.5 text-xs font-extrabold px-3 py-1.5 rounded-xl bg-[#1CB0F6] text-white border-b-2 border-[#118BC6]"
            >
              下一步 <ChevronRight size={14} />
            </button>
          ) : step > 0 ? (
            <button
              onClick={() => { setStep(0); setStepReply(null); }}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500"
            >
              <RotateCcw size={12} /> 重听一遍
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
