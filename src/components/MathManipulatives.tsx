import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { RotateCcw, Plus, Minus, Scale, Clock, Grid } from 'lucide-react';

type ToolId = 'blocks' | 'scale' | 'clock';

/**
 * 可交互数字教具（Synthesis Tutor / DreamBox 风格）
 * 三个二年级最实用的实体化数学思维教具：
 *   1. 位值与十格积木（理解 0 占位、满十进一、两位数加减）
 *   2. 天平代换实验室（理解等量代换、平衡与守恒）
 *   3. 互动拨钟表（理解经过时间、半点与刻钟）
 */
export function MathManipulatives({ initialTool = 'blocks' }: { initialTool?: ToolId }) {
  const [tool, setTool] = useState<ToolId>(initialTool);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          onClick={() => setTool('blocks')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all ${
            tool === 'blocks'
              ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
              : 'bg-white text-slate-600 border-2 border-slate-200'
          }`}
        >
          <Grid size={14} /> 位值积木
        </button>
        <button
          onClick={() => setTool('scale')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all ${
            tool === 'scale'
              ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
              : 'bg-white text-slate-600 border-2 border-slate-200'
          }`}
        >
          <Scale size={14} /> 等量天平
        </button>
        <button
          onClick={() => setTool('clock')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all ${
            tool === 'clock'
              ? 'bg-[#FF9600] text-white border-b-4 border-[#D97E00]'
              : 'bg-white text-slate-600 border-2 border-slate-200'
          }`}
        >
          <Clock size={14} /> 拨钟表
        </button>
      </div>

      {tool === 'blocks' && <PlaceValueTool />}
      {tool === 'scale' && <BalanceScaleTool />}
      {tool === 'clock' && <ClockTool />}
    </div>
  );
}

/* -------------------- 1. 位值积木与满十进一 -------------------- */
function PlaceValueTool() {
  const [tens, setTens] = useState(3);
  const [ones, setOnes] = useState(0);

  const total = tens * 10 + ones;

  const addOne = () => {
    if (ones + 1 >= 10) {
      if (tens < 9) {
        setTens((t) => t + 1);
        setOnes(0);
      }
    } else {
      setOnes((o) => o + 1);
    }
  };

  const subOne = () => {
    if (ones > 0) {
      setOnes((o) => o - 1);
    } else if (tens > 0) {
      setTens((t) => t - 1);
      setOnes(9);
    }
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">十格积木 · 看懂「十位和个位」</div>
          <div className="text-xs text-slate-400">试着加到 10 个「一」，看它自动变成 1 根「十」！</div>
        </div>
        <button
          onClick={() => { setTens(3); setOnes(0); }}
          className="text-xs font-bold text-slate-400 hover:text-slate-600 inline-flex items-center gap-1"
        >
          <RotateCcw size={12} /> 重置
        </button>
      </div>

      {/* 大数字展示 */}
      <div className="flex items-center justify-center gap-4 bg-[#F0FAFF] border-2 border-[#9ADCFB] rounded-2xl py-3">
        <div className="text-center">
          <div className="text-3xl font-black text-[#118BC6]">{tens}</div>
          <div className="text-[11px] font-bold text-slate-500">十位（{tens}个十）</div>
        </div>
        <div className="text-2xl font-black text-slate-300">+</div>
        <div className="text-center">
          <div className="text-3xl font-black text-[#FF9600]">{ones}</div>
          <div className="text-[11px] font-bold text-slate-500">个位（{ones}个一）</div>
        </div>
        <div className="text-2xl font-black text-slate-300">=</div>
        <div className="text-center bg-white rounded-2xl px-4 py-1.5 border-2 border-[#84D8FF]">
          <div className="text-3xl font-black text-slate-800">{total}</div>
          <div className="text-[11px] font-bold text-[#3B8C00]">
            {ones === 0 && tens > 0 ? '0 占住个位！' : '总数'}
          </div>
        </div>
      </div>

      {/* 积木画布 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 min-h-[110px]">
          <div className="text-[11px] font-extrabold text-[#118BC6] mb-2">十位区（1根 = 10）</div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: tens }).map((_, i) => (
              <div key={i} className="w-3.5 h-16 rounded-md bg-[#1CB0F6] border border-[#118BC6] flex flex-col justify-between py-0.5">
                {Array.from({ length: 5 }).map((__, k) => (
                  <span key={k} className="w-full h-px bg-white/40" />
                ))}
              </div>
            ))}
            {tens === 0 && <span className="text-xs text-slate-300">空</span>}
          </div>
        </div>
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 min-h-[110px]">
          <div className="text-[11px] font-extrabold text-[#D97706] mb-2">个位区（1块 = 1）</div>
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: ones }).map((_, i) => (
              <div key={i} className="w-5 h-5 rounded-md bg-[#FFC800] border border-[#E5A400]" />
            ))}
            {ones === 0 && <span className="col-span-5 text-xs text-slate-400 font-bold">现在是 0（没有零散块）</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Button size="sm" variant="secondary" onClick={() => setTens((t) => Math.max(0, t - 1))}>
          <Minus size={14} className="mr-0.5" /> 10
        </Button>
        <Button size="sm" variant="primary" onClick={() => setTens((t) => Math.min(9, t + 1))}>
          <Plus size={14} className="mr-0.5" /> 10
        </Button>
        <Button size="sm" variant="secondary" onClick={subOne}>
          <Minus size={14} className="mr-0.5" /> 1
        </Button>
        <Button size="sm" variant="success" onClick={addOne}>
          <Plus size={14} className="mr-0.5" /> 1
        </Button>
      </div>
    </Card>
  );
}

/* -------------------- 2. 等量代换天平 -------------------- */
const FRUITS = [
  { id: 'apple', icon: '🍎', name: '苹果', weight: 6 },
  { id: 'orange', icon: '🍊', name: '橘子', weight: 3 },
  { id: 'strawberry', icon: '🍓', name: '草莓', weight: 1 },
] as const;

function BalanceScaleTool() {
  const [left, setLeft] = useState<string[]>(['apple']);
  const [right, setRight] = useState<string[]>(['orange', 'strawberry', 'strawberry']);

  const weightOf = (ids: string[]) =>
    ids.reduce((sum, id) => sum + (FRUITS.find((f) => f.id === id)?.weight ?? 0), 0);

  const lw = weightOf(left);
  const rw = weightOf(right);
  const diff = rw - lw;
  const angle = Math.max(-14, Math.min(14, diff * 2.2));
  const balanced = lw === rw && lw > 0;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">魔法天平 · 等量代换实验</div>
          <div className="text-xs text-slate-400">已知：1 🍎 = 2 🍊，1 🍊 = 3 🍓。试试把两边配平！</div>
        </div>
        <button
          onClick={() => { setLeft([]); setRight([]); }}
          className="text-xs font-bold text-slate-400 hover:text-slate-600 inline-flex items-center gap-1"
        >
          <RotateCcw size={12} /> 清空
        </button>
      </div>

      {/* SVG 互动天平 */}
      <div className="bg-[#F4FDE8] border-2 border-[#B6EC8B] rounded-2xl p-3">
        <svg viewBox="0 0 300 130" className="w-full h-32 select-none">
          {/* Base */}
          <polygon points="135,120 165,120 150,70" fill="#8B5CF6" />
          <rect x="115" y="118" width="70" height="8" rx="4" fill="#6D28D9" />
          {/* Tilting beam */}
          <g transform={`rotate(${angle} 150 70)`} className="transition-transform duration-300">
            <rect x="45" y="66" width="210" height="7" rx="3.5" fill="#F59E0B" />
            <circle cx="150" cy="70" r="7" fill="#D97706" />
            {/* Left pan */}
            <line x1="60" y1="72" x2="45" y2="98" stroke="#94A3B8" strokeWidth="2" />
            <line x1="60" y1="72" x2="75" y2="98" stroke="#94A3B8" strokeWidth="2" />
            <path d="M 32 98 Q 60 112 88 98 Z" fill="#1CB0F6" />
            {/* Right pan */}
            <line x1="240" y1="72" x2="225" y2="98" stroke="#94A3B8" strokeWidth="2" />
            <line x1="240" y1="72" x2="255" y2="98" stroke="#94A3B8" strokeWidth="2" />
            <path d="M 212 98 Q 240 112 268 98 Z" fill="#FF8FB1" />
          </g>
        </svg>
        <div className={`text-center text-xs font-black ${balanced ? 'text-[#3B8C00]' : 'text-slate-600'}`}>
          {balanced
            ? `🎉 两边完全平衡啦！（左 ${lw} 份 = 右 ${rw} 份）`
            : lw === 0 && rw === 0
              ? '点下面的按钮往左右托盘放水果吧'
              : lw > rw
                ? `左边更重一点（左 ${lw} > 右 ${rw}）`
                : `右边更重一点（左 ${lw} < 右 ${rw}）`}
        </div>
      </div>

      {/* 左右托盘操作 */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200 space-y-2">
          <div className="text-xs font-extrabold text-[#118BC6]">左盘（点击可拿走）</div>
          <div className="min-h-[34px] flex flex-wrap gap-1">
            {left.map((id, i) => (
              <button
                key={i}
                onClick={() => setLeft((arr) => arr.filter((_, idx) => idx !== i))}
                className="text-lg hover:scale-110 transition-transform"
              >
                {FRUITS.find((f) => f.id === id)?.icon}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            {FRUITS.map((f) => (
              <button
                key={f.id}
                onClick={() => left.length < 8 && setLeft((arr) => [...arr, f.id])}
                className="flex-1 py-1 rounded-xl bg-white border border-slate-200 text-xs font-bold hover:border-[#1CB0F6]"
              >
                +{f.icon}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200 space-y-2">
          <div className="text-xs font-extrabold text-[#DB2777]">右盘（点击可拿走）</div>
          <div className="min-h-[34px] flex flex-wrap gap-1">
            {right.map((id, i) => (
              <button
                key={i}
                onClick={() => setRight((arr) => arr.filter((_, idx) => idx !== i))}
                className="text-lg hover:scale-110 transition-transform"
              >
                {FRUITS.find((f) => f.id === id)?.icon}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            {FRUITS.map((f) => (
              <button
                key={f.id}
                onClick={() => right.length < 8 && setRight((arr) => [...arr, f.id])}
                className="flex-1 py-1 rounded-xl bg-white border border-slate-200 text-xs font-bold hover:border-[#FF8FB1]"
              >
                +{f.icon}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

/* -------------------- 3. 互动拨钟表 -------------------- */
function ClockTool() {
  const [totalMins, setTotalMins] = useState(8 * 60 + 20); // 8:20
  const [startMins, setStartMins] = useState(8 * 60 + 20);

  const normMins = ((totalMins % 720) + 720) % 720;
  const hour = Math.floor(normMins / 60) || 12;
  const minute = normMins % 60;

  const minAngle = minute * 6;
  const hourAngle = (normMins / 60) * 30;
  const diff = totalMins - startMins;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">互动小钟表 · 算清经过时间</div>
          <div className="text-xs text-slate-400">试试从 8:20 往后拨 40 分钟，看看分针怎么走到整点！</div>
        </div>
        <button
          onClick={() => { setStartMins(totalMins); }}
          className="text-xs font-extrabold text-[#118BC6] bg-[#DFF5FF] px-2.5 py-1 rounded-full"
        >
          设为起点
        </button>
      </div>

      <div className="flex items-center justify-around gap-3 bg-[#FFF8EB] border-2 border-[#FFD07F] rounded-2xl p-3">
        <svg viewBox="0 0 140 140" className="w-32 h-32 shrink-0 select-none">
          <circle cx="70" cy="70" r="62" fill="white" stroke="#FF9600" strokeWidth="4" />
          {Array.from({ length: 12 }).map((_, i) => {
            const num = i + 1;
            const ang = ((num * 30 - 90) * Math.PI) / 180;
            const x = 70 + 47 * Math.cos(ang);
            const y = 70 + 47 * Math.sin(ang);
            return (
              <text key={num} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="bold" fill="#475569">
                {num}
              </text>
            );
          })}
          {/* Hour hand */}
          <line
            x1="70"
            y1="70"
            x2={70 + 30 * Math.sin((hourAngle * Math.PI) / 180)}
            y2={70 - 30 * Math.cos((hourAngle * Math.PI) / 180)}
            stroke="#1E293B"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Minute hand */}
          <line
            x1="70"
            y1="70"
            x2={70 + 46 * Math.sin((minAngle * Math.PI) / 180)}
            y2={70 - 46 * Math.cos((minAngle * Math.PI) / 180)}
            stroke="#1CB0F6"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="70" cy="70" r="4" fill="#FF9600" />
        </svg>

        <div className="space-y-1.5 text-center">
          <div className="text-3xl font-black text-slate-800 tabular-nums">
            {hour}:{String(minute).padStart(2, '0')}
          </div>
          <div className="text-xs font-bold text-[#B85D00]">
            {hour} 时 {minute === 0 ? '整' : `${minute} 分`}
          </div>
          <div className="text-xs font-extrabold text-[#118BC6] bg-white rounded-xl px-2.5 py-1 border border-[#9ADCFB]">
            距起点：{diff >= 0 ? `+${diff}` : diff} 分钟
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Button size="sm" variant="secondary" onClick={() => setTotalMins((m) => m - 10)}>-10分</Button>
        <Button size="sm" variant="secondary" onClick={() => setTotalMins((m) => m - 5)}>-5分</Button>
        <Button size="sm" variant="primary" onClick={() => setTotalMins((m) => m + 5)}>+5分</Button>
        <Button size="sm" variant="success" onClick={() => setTotalMins((m) => m + 10)}>+10分</Button>
      </div>
    </Card>
  );
}
