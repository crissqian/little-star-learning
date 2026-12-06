/**
 * 英语键盘指法练习（打字）
 *
 * 目标不是「敲得快」，而是让孩子一开始就用对手指：
 *   - 左手放 A S D F，右手放 J K L
 *   - 每个键只用固定的一根手指，手不整只移动
 *   - 不看键盘（键盘图只是辅助，练到后面会把提示关掉）
 *
 * 六个关卡由易到难：先单只手的基准键，再双手，再上下两排，最后打真单词。
 * 每关 20 个字符，打完给准确率、速度、星星。
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Button } from '@/components/ui';
import type { BankWord } from '@/lib/bank';
import { recordAnswer } from '@/lib/useAppState';
import { Keyboard, Hand, RotateCcw, ChevronLeft, Star, Check, X } from 'lucide-react';

type FingerName =
  | '左手小指' | '左手无名指' | '左手中指' | '左手食指'
  | '右手食指' | '右手中指' | '右手无名指' | '右手小指'
  | '双手拇指';

const KEY_INFO: Record<string, { finger: FingerName; hand: 'left' | 'right' }> = {
  // 左手
  q: { finger: '左手小指', hand: 'left' },
  a: { finger: '左手小指', hand: 'left' },
  z: { finger: '左手小指', hand: 'left' },
  w: { finger: '左手无名指', hand: 'left' },
  s: { finger: '左手无名指', hand: 'left' },
  x: { finger: '左手无名指', hand: 'left' },
  e: { finger: '左手中指', hand: 'left' },
  d: { finger: '左手中指', hand: 'left' },
  c: { finger: '左手中指', hand: 'left' },
  r: { finger: '左手食指', hand: 'left' },
  f: { finger: '左手食指', hand: 'left' },
  v: { finger: '左手食指', hand: 'left' },
  t: { finger: '左手食指', hand: 'left' },
  g: { finger: '左手食指', hand: 'left' },
  b: { finger: '左手食指', hand: 'left' },
  // 右手
  y: { finger: '右手食指', hand: 'right' },
  h: { finger: '右手食指', hand: 'right' },
  n: { finger: '右手食指', hand: 'right' },
  u: { finger: '右手食指', hand: 'right' },
  j: { finger: '右手食指', hand: 'right' },
  m: { finger: '右手食指', hand: 'right' },
  i: { finger: '右手中指', hand: 'right' },
  k: { finger: '右手中指', hand: 'right' },
  o: { finger: '右手无名指', hand: 'right' },
  l: { finger: '右手无名指', hand: 'right' },
  p: { finger: '右手小指', hand: 'right' },
};

const SPACE_INFO = { finger: '双手拇指' as FingerName, hand: 'right' as const };

const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

interface Drill {
  id: string;
  index: string;
  name: string;
  desc: string;
  pool: string[];
  isWords?: boolean;
}

const DRILLS: Drill[] = [
  { id: 'home-l', index: '1', name: '左手基准键', desc: 'A S D F —— 左手四个手指就放这里，手腕不要抬', pool: ['a', 's', 'd', 'f'] },
  { id: 'home-r', index: '2', name: '右手基准键', desc: 'J K L —— 食指摸到 J 上面那条小凸起，就是回家的位置', pool: ['j', 'k', 'l'] },
  { id: 'home-all', index: '3', name: '双手基准键', desc: '两只手一起，眼睛看屏幕，不要看手', pool: ['a', 's', 'd', 'f', 'j', 'k', 'l'] },
  { id: 'upper', index: '4', name: '上排键', desc: '手指从基准键往上伸一格，伸完立刻回原位', pool: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'] },
  { id: 'lower', index: '5', name: '下排键', desc: '手指往下收一格，指尖不要压平', pool: ['z', 'x', 'c', 'v', 'b', 'n', 'm'] },
  { id: 'words', index: '6', name: '打真单词', desc: '用刚学会的指法打真正的英语单词，空格用大拇指', pool: [], isWords: true },
];

const SEQ_LEN = 20;
const STAR_ACCURACY = 0.85;

/** 生成一轮的目标字符序列 */
function buildSequence(drill: Drill, words: BankWord[]): string[] {
  if (drill.isWords) {
    const picks = words
      .filter((w) => /^[a-z]+$/.test(w.w) && w.w.length >= 2 && w.w.length <= 5)
      .slice(0, 5);
    const arr: string[] = [];
    picks.forEach((w, i) => {
      arr.push(...w.w.split(''));
      if (i < picks.length - 1) arr.push(' ');
    });
    return arr.length ? arr : ['c', 'a', 't'];
  }
  // 从字母池的随机位置起，按顺序绕圈，既有节奏又不会死记顺序
  const start = Math.floor(Math.random() * drill.pool.length);
  const rotated = [...drill.pool.slice(start), ...drill.pool.slice(0, start)];
  const out: string[] = [];
  while (out.length < SEQ_LEN) {
    for (const ch of rotated) {
      if (out.length >= SEQ_LEN) break;
      out.push(ch);
    }
  }
  return out;
}

interface Props {
  words: BankWord[];
  onEarn: (stars: number) => void;
}

type Phase = 'pick' | 'typing' | 'result';

export function TypingTab({ words, onEarn }: Props) {
  const [phase, setPhase] = useState<Phase>('pick');
  const [drill, setDrill] = useState<Drill>(DRILLS[0]);
  const [target, setTarget] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [rightKey, setRightKey] = useState<string | null>(null);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [starsEarned, setStarsEarned] = useState(0);
  const startedRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const begin = useCallback((d: Drill) => {
    const seq = buildSequence(d, words);
    setDrill(d);
    setTarget(seq);
    setIdx(0);
    setCorrect(0);
    setWrong(0);
    setWrongKey(null);
    setRightKey(null);
    setStarsEarned(0);
    setStartedAt(null);
    setElapsed(0);
    startedRef.current = null;
    finishedRef.current = false;
    setPhase('typing');
  }, [words]);

  /** 一次击键 */
  const press = useCallback((raw: string) => {
    if (phase !== 'typing') return;
    if (finishedRef.current) return;
    const ch = raw.toLowerCase();
    if (ch !== ' ' && !/^[a-z]$/.test(ch)) return;

    if (startedRef.current === null) {
      startedRef.current = Date.now();
      setStartedAt(startedRef.current);
    }

    const expect = target[idx];
    if (!expect) return;

    if (ch === expect) {
      setCorrect((c) => c + 1);
      setRightKey(ch);
      window.setTimeout(() => setRightKey((k) => (k === ch ? null : k)), 220);
      const next = idx + 1;
      setIdx(next);
      if (next >= target.length) {
        finishedRef.current = true;
        const ms = Date.now() - (startedRef.current ?? Date.now());
        setElapsed(ms);
        const acc = (correct + 1) / (correct + 1 + wrong);
        if (acc >= STAR_ACCURACY) {
          const got = recordAnswer(true, 1, 'english');
          if (got > 0) {
            setStarsEarned(got);
            onEarn(got);
          }
        }
        window.setTimeout(() => setPhase('result'), 300);
      }
    } else {
      setWrong((w) => w + 1);
      setWrongKey(ch);
      window.setTimeout(() => setWrongKey((k) => (k === ch ? null : k)), 400);
    }
  }, [phase, idx, target, correct, wrong, onEarn]);

  /** 物理键盘监听 */
  useEffect(() => {
    if (phase !== 'typing') return;
    const handler = (e: KeyboardEvent) => {
      // 中文输入法组词中不处理
      if (e.isComposing || e.keyCode === 229) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') {
        e.preventDefault();
        press(' ');
        return;
      }
      if (!/^[a-zA-Z]$/.test(e.key)) return;
      e.preventDefault();
      press(e.key);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [phase, press]);

  /** 计时器 */
  useEffect(() => {
    if (phase !== 'typing' || startedAt === null) return;
    const t = window.setInterval(() => setElapsed(Date.now() - startedAt), 200);
    return () => window.clearInterval(t);
  }, [phase, startedAt]);

  /* ---------------- 选关页 ---------------- */
  if (phase === 'pick') {
    return (
      <div className="space-y-3">
        <Card className="p-4 bg-sky-50 border-sky-200">
          <div className="flex items-center gap-2 text-sky-800 font-semibold text-sm">
            <Hand size={18} /> 打字前先记住：手是有「家」的
          </div>
          <div className="mt-2 text-xs text-sky-700 leading-relaxed">
            左手四个手指放在 <b>A S D F</b>，右手放在 <b>J K L</b>。每个键只交给固定的一根手指，
            手指伸出去按完立刻回到原位。眼睛看屏幕，<b>不要看键盘</b>。
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-sky-700">
            <div>左手：小指 QAZ｜无名 WSX｜中指 EDC｜食指 RFVTGB</div>
            <div>右手：食指 YUHNJM｜中指 IK｜无名 OL｜小指 P</div>
          </div>
        </Card>

        <div className="text-sm text-gray-500">从第 1 关开始，一关一关来：</div>

        <div className="space-y-2">
          {DRILLS.map((d) => (
            <button
              key={d.id}
              onClick={() => begin(d)}
              className="w-full text-left p-4 rounded-xl border-2 border-gray-100 bg-white hover:border-sky-200 hover:bg-sky-50 transition-all active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <span className="shrink-0 w-8 h-8 rounded-full bg-sky-100 text-sky-700 text-sm font-bold flex items-center justify-center">
                  {d.index}
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-gray-800 text-sm">{d.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{d.desc}</div>
                </div>
                <ChevronLeft size={18} className="ml-auto shrink-0 text-gray-300 rotate-180" />
              </div>
            </button>
          ))}
        </div>

        <div className="text-[11px] text-gray-400 leading-relaxed">
          每关打完 20 个字符，准确率到 {Math.round(STAR_ACCURACY * 100)}% 得 1 颗星（每天英语最多 20 颗）。
          用电脑键盘或平板接蓝牙键盘练才有意义；平板上直接点屏幕也能玩，但练不到手指。
        </div>
      </div>
    );
  }

  /* ---------------- 结算页 ---------------- */
  if (phase === 'result') {
    const total = correct + wrong;
    const acc = total ? Math.round((correct / total) * 100) : 0;
    const seconds = Math.max(1, Math.round(elapsed / 1000));
    const cpm = Math.round((target.length / seconds) * 60);
    return (
      <div className="space-y-3">
        <Card className="p-6 text-center">
          <div className="text-4xl mb-2">{acc >= 95 ? '🏆' : acc >= STAR_ACCURACY * 100 ? '🎉' : '💪'}</div>
          <div className="text-lg font-bold text-gray-800">打完啦</div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-xl font-bold text-emerald-600">{acc}%</div>
              <div className="text-[11px] text-gray-400">准确率</div>
            </div>
            <div>
              <div className="text-xl font-bold text-sky-600">{seconds}s</div>
              <div className="text-[11px] text-gray-400">用时</div>
            </div>
            <div>
              <div className="text-xl font-bold text-violet-600">{cpm}</div>
              <div className="text-[11px] text-gray-400">字符/分钟</div>
            </div>
          </div>
          <div className="mt-3 text-xs text-gray-500">打对 {correct} 个，按错 {wrong} 次</div>
          <div className="mt-2 inline-flex items-center gap-1 text-amber-600 font-bold">
            <Star size={18} className="fill-amber-400 text-amber-400" /> 本轮获得 {starsEarned} 颗星
          </div>
          {starsEarned === 0 && (
            <div className="mt-2 text-xs text-gray-400">
              准确率要到 {Math.round(STAR_ACCURACY * 100)}% 才有星，慢一点、打准一点再来一次
            </div>
          )}
        </Card>

        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => begin(drill)}>再打一轮</Button>
          <Button variant="secondary" className="flex-1" onClick={() => setPhase('pick')}>换关卡</Button>
        </div>
      </div>
    );
  }

  /* ---------------- 练习页 ---------------- */
  const current = target[idx];
  const info = current === ' ' ? SPACE_INFO : current ? KEY_INFO[current] : null;
  const lines: string[][] = [];
  for (let i = 0; i < target.length; i += 10) lines.push(target.slice(i, i + 10));
  const curLine = Math.floor(idx / 10);
  const activeKey = current === ' ' ? null : current;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button onClick={() => setPhase('pick')} className="text-sky-600 font-medium text-sm">← 换关卡</button>
        <span className="text-sm text-gray-400">{drill.name}　{idx} / {target.length}</span>
      </div>

      {/* 手指提示 */}
      <Card className="p-4 text-center">
        <div className="text-xs text-gray-400">现在该用</div>
        <div className={`text-base font-bold ${info?.hand === 'left' ? 'text-sky-600' : 'text-rose-500'}`}>
          {info ? info.finger : '—'}
        </div>
        <div className="mt-1 text-4xl font-black tracking-widest text-gray-800">
          {current === ' ' ? '␣' : (current ?? '').toUpperCase()}
        </div>
        {current === ' ' && <div className="text-xs text-gray-400 mt-1">空格：大拇指轻轻按一下</div>}
                   
      </Card>

      {/* 目标串 */}
      <Card className="p-4">
        {lines.map((line, li) => (
          <div key={li} className={`flex justify-center gap-1.5 py-1 ${li === curLine ? 'opacity-100' : 'opacity-40'}`}>
            {line.map((ch, ci) => {
              const gi = li * 10 + ci;
              const done = gi < idx;
              const isCur = gi === idx;
              return (
                <span
                  key={`${li}-${ci}`}
                  className={`w-6 h-8 flex items-center justify-center rounded-md text-base font-bold uppercase ${
                    ch === ' ' ? 'w-8 bg-gray-50 text-gray-300' : ''
                  } ${done ? 'bg-emerald-50 text-emerald-600' : isCur ? 'bg-orange-400 text-white' : 'bg-gray-50 text-gray-400'}`}
                >
                  {ch === ' ' ? '␣' : ch}
                </span>
              );
            })}
          </div>
        ))}
      </Card>

      {/* 键盘图 */}
      {showKeyboard && (
        <Card className="p-3">
          <div className="space-y-1.5">
            {ROWS.map((row, ri) => (
              <div key={ri} className="flex justify-center gap-1" style={{ paddingLeft: ri === 1 ? 12 : ri === 2 ? 24 : 0 }}>
                {row.map((k) => {
                  const kinfo = KEY_INFO[k];
                  const isTarget = activeKey === k;
                  const isRight = rightKey === k;
                  const isWrong = wrongKey === k;
                  return (
                    <button
                      key={k}
                      onClick={() => press(k)}
                      className={`w-7 h-8 rounded-md text-[11px] font-bold uppercase border transition-all ${
                        isTarget
                          ? 'ring-2 ring-orange-400 bg-orange-100 text-orange-700 scale-105'
                          : isRight
                            ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                            : isWrong
                              ? 'bg-rose-100 border-rose-300 text-rose-700'
                              : kinfo?.hand === 'left'
                                ? 'bg-sky-50 border-sky-100 text-sky-600'
                                : 'bg-rose-50 border-rose-100 text-rose-600'
                      }`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
            ))}
            {/* 空格 */}
            <div className="flex justify-center">
              <button
                onClick={() => press(' ')}
                className={`w-40 h-8 rounded-md border text-[11px] font-bold ${
                  current === ' ' ? 'ring-2 ring-orange-400 bg-orange-100 text-orange-700' : wrongKey === ' ' ? 'bg-rose-100 border-rose-300 text-rose-700' : 'bg-gray-50 border-gray-200 text-gray-400'
                }`}
              >
                SPACE
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[11px] text-gray-400">蓝 = 左手　粉 = 右手</span>
            <button onClick={() => setShowKeyboard(false)} className="text-[11px] text-sky-600 font-medium">
              我会了，关掉键盘图 →
            </button>
          </div>
        </Card>
      )}

      {!showKeyboard && (
        <button onClick={() => setShowKeyboard(true)} className="w-full text-[11px] text-gray-400 py-1">
          显示键盘图
        </button>
      )}

      {/* 实时反馈 */}
      <div className="flex items-center justify-between px-2 text-sm">
        <span className="text-emerald-600 font-medium flex items-center gap-1"><Check size={14} />{correct}</span>
        <span className="text-gray-400 text-xs">{Math.round(elapsed / 1000)}s</span>
        <span className="text-rose-500 font-medium flex items-center gap-1"><X size={14} />{wrong}</span>
      </div>

      <div className="flex items-center justify-center gap-1 text-[11px] text-gray-400">
        <Keyboard size={13} /> 用实体键盘直接按；平板也可以点上面的键盘图
      </div>
    </div>
  );
}
