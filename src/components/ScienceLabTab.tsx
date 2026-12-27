import { useState, useMemo } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { recordAnswer } from '@/lib/useAppState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import type { AppState } from '@/types';
import {
  Sun,
  Droplets,
  Magnet,
  Thermometer,
  Anchor,
  Lightbulb,
  RotateCcw,
  Check,
  Sparkles,
} from 'lucide-react';

export type ScienceLabId = 'shadow' | 'capillary' | 'magnet' | 'water' | 'buoyancy' | 'circuit';

export interface ScienceLabMeta {
  id: ScienceLabId;
  title: string;
  shortTitle: string;
  tag: string;
  quiz: {
    q: string;
    options: string[];
    answer: string;
    why: string;
  };
}

export const SCIENCE_LABS: ScienceLabMeta[] = [
  {
    id: 'shadow',
    title: '太阳与影子实验',
    shortTitle: '太阳与影子',
    tag: '光与影子',
    quiz: {
      q: '一天之中，什么时候大树的影子最短？',
      options: ['早上 8:00', '中午 12:30 左右', '傍晚 17:00'],
      answer: '中午 12:30 左右',
      why: '中午太阳升得最高，阳光几乎从头顶照下来，所以影子最短；早晚太阳低，影子会拉得很长。',
    },
  },
  {
    id: 'capillary',
    title: '会喝水的纸巾',
    shortTitle: '毛细现象',
    tag: '材料与水',
    quiz: {
      q: '为什么蓝水能沿着厨房纸巾「爬」进旁边的空杯子？',
      options: ['因为纸巾里有很多极细的小缝隙', '因为纸巾比塑料重', '因为空杯子有磁力'],
      answer: '因为纸巾里有很多极细的小缝隙',
      why: '纸巾和棉线里藏着无数极细的纤维小通道，像一根根微小吸管，把水吸了上去，这叫毛细现象。',
    },
  },
  {
    id: 'magnet',
    title: '磁铁探秘实验室',
    shortTitle: '磁铁探秘',
    tag: '磁力与磁极',
    quiz: {
      q: '把两块磁铁的 N 极和 N 极面对面靠近，会发生什么？',
      options: ['紧紧吸在一起', '互相推开（排斥）', '变成一块大磁铁'],
      answer: '互相推开（排斥）',
      why: '磁铁有个铁规律：同极相斥（N对N、S对S会推开），异极相吸（N对S会吸在一起）。',
    },
  },
  {
    id: 'water',
    title: '水的三态变身',
    shortTitle: '水的三态',
    tag: '温度与物态',
    quiz: {
      q: '把温度调到 100°C 以上时，杯子里的液态水会变成什么？',
      options: ['坚硬的冰块', '不断冒出的水蒸气', '不会有任何变化'],
      answer: '不断冒出的水蒸气',
      why: '0°C 以下水结成固态冰，0°C~100°C 是液态水，到了 100°C 水沸腾变成气态的水蒸气飘到空气里。',
    },
  },
  {
    id: 'buoyancy',
    title: '沉浮实验室',
    shortTitle: '沉浮实验',
    tag: '浮力与形状',
    quiz: {
      q: '同样一块橡皮泥，捏成实心球会沉底，怎样能让它浮在水面上？',
      options: ['捏成空心小船的样子', '用力把它按到水底', '把它切得更圆'],
      answer: '捏成空心小船的样子',
      why: '捏成空心小船后，能排开更多水，水托住它的浮力变大了——大铁船能浮在海上也是这个道理！',
    },
  },
  {
    id: 'circuit',
    title: '点亮小灯泡',
    shortTitle: '简单电路',
    tag: '导体与通路',
    quiz: {
      q: '下面哪种材料接进电路并合上开关，可以让小灯泡亮起来？',
      options: ['塑料绳', '橡皮擦', '铜丝'],
      answer: '铜丝',
      why: '铜丝、铁钉都是容易导电的「导体」，开关合上形成完整回路，电流跑过灯丝就会发光；塑料和橡皮是绝缘体。',
    },
  },
];

function isLabDone(state: AppState | undefined, id: ScienceLabId): boolean {
  const entry = state?.itemLog?.[`sci:${id}`];
  return Boolean(entry && entry.c > 0);
}

function labIcon(id: ScienceLabId) {
  switch (id) {
    case 'shadow': return <Sun size={14} />;
    case 'capillary': return <Droplets size={14} />;
    case 'magnet': return <Magnet size={14} />;
    case 'water': return <Thermometer size={14} />;
    case 'buoyancy': return <Anchor size={14} />;
    case 'circuit': return <Lightbulb size={14} />;
  }
}

/**
 * 互动科学实验室（6 个小学低年级动手实验台）
 * 支持未完成置顶 / 已完成沉底去重排序、实验后小考验与星星奖励。
 */
export function ScienceLabTab({ state }: { state?: AppState }) {
  const orderedLabs = useMemo(() => {
    const todo = SCIENCE_LABS.filter((l) => !isLabDone(state, l.id));
    const done = SCIENCE_LABS.filter((l) => isLabDone(state, l.id));
    return [...todo, ...done];
  }, [state]);

  const [activeId, setActiveId] = useState<ScienceLabId>(() => orderedLabs[0]?.id ?? 'shadow');
  const activeLab = SCIENCE_LABS.find((l) => l.id === activeId) ?? SCIENCE_LABS[0];
  const doneCount = SCIENCE_LABS.filter((l) => isLabDone(state, l.id)).length;

  return (
    <div className="space-y-3">
      {/* 顶部进度与防重复实验切换栏 */}
      <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 px-1">
        <span>动手做实验 · 已探索 {doneCount}/{SCIENCE_LABS.length} 个</span>
        <span className="text-emerald-600">未探索排在前面</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {orderedLabs.map((lab) => {
          const selected = lab.id === activeId;
          const done = isLabDone(state, lab.id);
          return (
            <button
              key={lab.id}
              onClick={() => setActiveId(lab.id)}
              className={`flex items-center justify-between gap-1.5 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all text-left ${
                selected
                  ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
                  : done
                    ? 'bg-slate-50 text-slate-500 border-2 border-slate-200'
                    : 'bg-white text-slate-700 border-2 border-[#BAE6FD] hover:border-[#1CB0F6]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                {labIcon(lab.id)}
                <span className="truncate">{lab.shortTitle}</span>
              </span>
              {done && (
                <span
                  className={`shrink-0 inline-flex items-center justify-center w-4 h-4 rounded-full ${
                    selected ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-600'
                  }`}
                  title="已完成探索"
                >
                  <Check size={10} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeId === 'shadow' && <ShadowExperiment />}
      {activeId === 'capillary' && <CapillaryExperiment />}
      {activeId === 'magnet' && <MagnetExperiment />}
      {activeId === 'water' && <WaterStateExperiment />}
      {activeId === 'buoyancy' && <BuoyancyExperiment />}
      {activeId === 'circuit' && <CircuitExperiment />}

      <LabMiniQuiz key={activeLab.id} lab={activeLab} alreadyDone={isLabDone(state, activeLab.id)} />
    </div>
  );
}

/* -------------------- 统一实验小考验（打卡 + 星星奖励） -------------------- */
function LabMiniQuiz({ lab, alreadyDone }: { lab: ScienceLabMeta; alreadyDone: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [earnedStars, setEarnedStars] = useState<number | null>(null);
  const [wrongMsg, setWrongMsg] = useState(false);

  const isCorrect = picked === lab.quiz.answer;

  function handlePick(opt: string) {
    if (isCorrect) return;
    setPicked(opt);
    if (opt === lab.quiz.answer) {
      playCorrectSound();
      setWrongMsg(false);
      const stars = recordAnswer(true, STAR_VALUE_MAIN, 'reading', { itemId: `sci:${lab.id}` });
      setEarnedStars(stars);
    } else {
      playWrongSound();
      setWrongMsg(true);
      // 科学实验鼓励大胆猜想与再次观察，答错不倒扣星星
      recordAnswer(false, 0, 'reading', { itemId: `sci:${lab.id}`, noPenalty: true });
    }
  }

  return (
    <Card className="p-4 space-y-3 border-2 border-[#E2E8F0]">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0B6FA4]">
          <Sparkles size={14} /> 实验小考验 · 先动手观察再选答案
        </div>
        {alreadyDone && (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
            已探索过
          </span>
        )}
      </div>

      <div className="font-extrabold text-sm text-slate-800">{lab.quiz.q}</div>

      <div className="space-y-2">
        {lab.quiz.options.map((opt) => {
          const isThisCorrect = isCorrect && opt === lab.quiz.answer;
          const isThisWrong = !isCorrect && picked === opt;
          return (
            <button
              key={opt}
              onClick={() => handlePick(opt)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-extrabold border-2 transition-all ${
                isThisCorrect
                  ? 'bg-[#E9F9DB] border-[#58CC02] text-[#2F7A00]'
                  : isThisWrong
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#1CB0F6]'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {wrongMsg && !isCorrect && (
        <div className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
          差一点点！再回上面的实验台亲手试一试，观察现象后再选（不扣星星哦）。
        </div>
      )}

      {isCorrect && (
        <div className="text-xs font-bold text-[#2F7A00] bg-[#E9F9DB] border border-[#B6EC8B] rounded-xl p-3 space-y-1">
          <div className="font-extrabold">
            🎉 观察太仔细了！
            {earnedStars !== null && earnedStars > 0
              ? ` 本次获得 +${earnedStars} ⭐`
              : '（本次为复习或已达今日星星上限，不重复加星）'}
          </div>
          <div>{lab.quiz.why}</div>
        </div>
      )}
    </Card>
  );
}

/* -------------------- 实验 1：太阳高度与影子变化 -------------------- */
function ShadowExperiment() {
  const [hour, setHour] = useState(8);

  const norm = (hour - 12.5) / 4.5;
  const sunX = 160 + norm * 115;
  const sunY = 26 + norm * norm * 56;
  const shadowLen = Math.round(14 + Math.abs(norm) * 76);
  const shadowDir = norm <= 0 ? 1 : -1;
  const shadowX2 = 160 + shadowDir * shadowLen;

  const timeLabel = `${Math.floor(hour)}:${hour % 1 === 0 ? '00' : '30'}`;
  const conclusion =
    Math.abs(norm) < 0.2
      ? '中午太阳升得最高，影子缩成短短的一小团！'
      : norm < 0
        ? '早上太阳在东边，影子拉得长长的，指向西边。'
        : '傍晚太阳快落到西边，影子又变长啦，指向东边。';

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-2.5">
        <MascotSVG mood="cheer" size={48} />
        <div>
          <div className="font-extrabold text-slate-800 text-sm">拖动时间滑块，观察太阳和影子的秘密</div>
          <div className="text-xs text-slate-400">看看一天里影子什么时候最短、指向哪里？</div>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-[#FFD07F] bg-gradient-to-b from-[#DFF5FF] via-[#FFF9E6] to-[#E9F9DB] p-3">
        <svg viewBox="0 0 320 155" className="w-full h-40 select-none">
          <text x="20" y="18" fontSize="10" fontWeight="bold" fill="#64748B">东边</text>
          <text x="280" y="18" fontSize="10" fontWeight="bold" fill="#64748B">西边</text>
          <path d="M 45 85 Q 160 -15 275 85" fill="none" stroke="#FCD34D" strokeWidth="2" strokeDasharray="4 4" />
          <circle cx={sunX} cy={sunY} r="15" fill="#FFC800" stroke="#F59E0B" strokeWidth="2" />
          <line x1={sunX} y1={sunY + 18} x2="160" y2="112" stroke="#FDE047" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
          <rect x="0" y="128" width="320" height="27" fill="#BBF7D0" />
          <line x1="160" y1="130" x2={shadowX2} y2="130" stroke="#334155" strokeWidth="7" strokeLinecap="round" opacity="0.45" />
          <rect x="157" y="96" width="6" height="34" rx="2" fill="#92400E" />
          <circle cx="160" cy="86" r="16" fill="#22C55E" stroke="#16A34A" strokeWidth="2" />
        </svg>

        <div className="flex items-center justify-between text-xs font-extrabold text-[#B85D00] mt-1">
          <span>当前时间：{timeLabel}</span>
          <span>影子长度：{shadowLen} 厘米（模拟）</span>
        </div>
      </div>

      <div>
        <input
          type="range"
          min={8}
          max={17}
          step={0.5}
          value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
          className="w-full accent-[#FF9600]"
        />
        <div className="flex justify-between text-[11px] font-bold text-slate-400">
          <span>早上 8:00</span>
          <span>中午 12:30</span>
          <span>傍晚 17:00</span>
        </div>
      </div>

      <div className="bg-[#FFF8EB] border border-[#FFD07F] rounded-2xl p-3 text-xs font-bold text-[#9A5B00]">
        🔬 科学发现：{conclusion}
      </div>
    </Card>
  );
}

/* -------------------- 实验 2：毛细现象对照实验 -------------------- */
const CAPILLARY_MATERIALS = [
  { id: 'paper', name: '厨房纸巾', climbs: true, desc: '纸巾里有很多极细的小缝隙，像微小吸管！' },
  { id: 'cotton', name: '棉线绳', climbs: true, desc: '棉纤维中间也有细细的小通道，水能慢慢爬上去！' },
  { id: 'plastic', name: '光滑塑料条', climbs: false, desc: '塑料表面又密又光滑，没有吸水的小缝隙，水爬不动。' },
  { id: 'foil', name: '金属铝箔片', climbs: false, desc: '铝箔不透水也没有毛细孔，蓝水一滴也过不去。' },
] as const;

function CapillaryExperiment() {
  const [matId, setMatId] = useState<string>('paper');
  const [running, setRunning] = useState(false);

  const mat = CAPILLARY_MATERIALS.find((m) => m.id === matId) ?? CAPILLARY_MATERIALS[0];
  const transfer = running && mat.climbs;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">毛细现象对照实验 · 选材料放进杯子</div>
          <div className="text-xs text-slate-400">每次只换一种桥梁材料，猜猜水能不能爬进空杯子？</div>
        </div>
        <button
          onClick={() => setRunning(false)}
          className="text-xs font-bold text-slate-400 hover:text-slate-600 inline-flex items-center gap-1"
        >
          <RotateCcw size={12} /> 重置
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {CAPILLARY_MATERIALS.map((m) => (
          <button
            key={m.id}
            onClick={() => { setMatId(m.id); setRunning(false); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-all ${
              matId === m.id
                ? 'bg-[#DFF5FF] border-[#1CB0F6] text-[#0B6FA4]'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border-2 border-[#9ADCFB] bg-[#F0FAFF] p-3">
        <svg viewBox="0 0 300 130" className="w-full h-32 select-none">
          <rect x="45" y="45" width="56" height="70" rx="6" fill="white" stroke="#64748B" strokeWidth="2.5" />
          <rect
            x="48"
            y={transfer ? 75 : 58}
            width="50"
            height={transfer ? 37 : 54}
            rx="3"
            fill="#38BDF8"
            className="transition-all duration-700"
          />
          <text x="73" y="126" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#475569">蓝水杯</text>

          <rect x="199" y="45" width="56" height="70" rx="6" fill="white" stroke="#64748B" strokeWidth="2.5" />
          <rect
            x="202"
            y={transfer ? 90 : 112}
            width="50"
            height={transfer ? 22 : 0}
            rx="3"
            fill="#38BDF8"
            className="transition-all duration-700"
          />
          <text x="227" y="126" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#475569">空杯子</text>

          <path
            d="M 73 85 Q 150 5 227 85"
            fill="none"
            stroke={mat.climbs ? (transfer ? '#0284C7' : '#F1F5F9') : '#CBD5E1'}
            strokeWidth="12"
            strokeLinecap="round"
            className="transition-colors duration-700"
          />
          <path
            d="M 73 85 Q 150 5 227 85"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeDasharray={mat.climbs ? '2 2' : 'none'}
          />
        </svg>
      </div>

      <Button variant="primary" className="w-full" onClick={() => setRunning(true)}>
        {running ? '再观察一遍' : `把「${mat.name}」放进去开始实验`}
      </Button>

      {running && (
        <div className={`rounded-2xl p-3 text-xs font-bold border ${
          mat.climbs
            ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]'
            : 'bg-[#FFF5CC] border-[#FFE066] text-[#9A5B00]'
        }`}>
          {mat.climbs ? '💧 成功爬过去啦！' : '🛑 水没有爬过去：'}{mat.desc}
        </div>
      )}
    </Card>
  );
}

/* -------------------- 实验 3：磁铁探秘（吸物 + 同极相斥/异极相吸） -------------------- */
const MAGNET_ITEMS = [
  { id: 'clip', name: '铁回形针', sticks: true, color: '#64748B', desc: '回形针是铁做的，立刻「啪」地吸到磁铁上啦！' },
  { id: 'nail', name: '小铁钉', sticks: true, color: '#475569', desc: '铁钉含铁，磁铁隔着一点空气就能把它拉过来！' },
  { id: 'wood', name: '小木块', sticks: false, color: '#D97706', desc: '木头不是铁、镍、钴这类金属，磁铁对它没有吸引力。' },
  { id: 'copper', name: '黄铜钥匙', sticks: false, color: '#EAB308', desc: '纯铜钥匙不会被磁铁吸住！不是所有金属都怕磁铁哦。' },
  { id: 'can', name: '铝易拉罐片', sticks: false, color: '#94A3B8', desc: '铝片虽然也是金属，但磁铁吸不住它，留在原地一动不动。' },
] as const;

function MagnetExperiment() {
  const [mode, setMode] = useState<'items' | 'poles'>('items');
  const [itemId, setItemId] = useState<string>('clip');
  const [tested, setTested] = useState(false);
  const [rightPole, setRightPole] = useState<'S' | 'N'>('S');

  const item = MAGNET_ITEMS.find((i) => i.id === itemId) ?? MAGNET_ITEMS[0];
  const attracted = tested && item.sticks;
  const polesAttract = rightPole === 'S';

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">磁铁探秘 · 吸物测试 & 磁极对碰</div>
          <div className="text-xs text-slate-400">试试磁铁能吸住哪些物品，再翻转磁极看会发生什么！</div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => { setMode('items'); setTested(false); }}
          className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border-2 ${
            mode === 'items' ? 'bg-rose-50 border-rose-400 text-rose-700' : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          1. 吸什么物品？
        </button>
        <button
          onClick={() => setMode('poles')}
          className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border-2 ${
            mode === 'poles' ? 'bg-rose-50 border-rose-400 text-rose-700' : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          2. 磁极 N / S 对碰
        </button>
      </div>

      {mode === 'items' ? (
        <>
          <div className="flex flex-wrap gap-2">
            {MAGNET_ITEMS.map((m) => (
              <button
                key={m.id}
                onClick={() => { setItemId(m.id); setTested(false); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-all ${
                  itemId === m.id
                    ? 'bg-rose-50 border-rose-400 text-rose-700'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-3">
            <svg viewBox="0 0 320 110" className="w-full h-28 select-none">
              {/* Bar magnet */}
              <rect x="28" y="38" width="52" height="34" rx="4" fill="#EF4444" />
              <rect x="80" y="38" width="52" height="34" rx="4" fill="#3B82F6" />
              <text x="54" y="60" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white">N</text>
              <text x="106" y="60" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white">S</text>

              {/* Magnetic waves when attracted */}
              {attracted && (
                <path d="M 136 45 Q 144 55 136 65" fill="none" stroke="#F43F5E" strokeWidth="2.5" strokeDasharray="3 2" />
              )}

              {/* Target object */}
              <g className="transition-transform duration-500" style={{ transform: `translateX(${attracted ? -84 : 0}px)` }}>
                <rect x="225" y="42" width="58" height="26" rx="8" fill={item.color} />
                <text x="254" y="59" textAnchor="middle" fontSize="10" fontWeight="bold" fill="white">
                  {item.name}
                </text>
              </g>
            </svg>
          </div>

          <Button variant="primary" className="w-full" onClick={() => setTested(true)}>
            {tested ? '已靠近磁铁' : `把「${item.name}」靠近磁铁`}
          </Button>

          {tested && (
            <div className={`rounded-2xl p-3 text-xs font-bold border ${
              item.sticks
                ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]'
                : 'bg-[#FFF5CC] border-[#FFE066] text-[#9A5B00]'
            }`}>
              {item.sticks ? '🧲 吸住啦！' : '🤔 没吸住：'}{item.desc}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-3">
            <svg viewBox="0 0 320 115" className="w-full h-28 select-none">
              {/* Left magnet: S - N */}
              <g className="transition-transform duration-500" style={{ transform: `translateX(${polesAttract ? 18 : -10}px)` }}>
                <rect x="30" y="40" width="46" height="34" rx="4" fill="#3B82F6" />
                <rect x="76" y="40" width="46" height="34" rx="4" fill="#EF4444" />
                <text x="53" y="62" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white">S</text>
                <text x="99" y="62" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white">N</text>
              </g>

              {/* Center force label */}
              <text x="160" y="24" textAnchor="middle" fontSize="11" fontWeight="bold" fill={polesAttract ? '#16A34A' : '#E11D48'}>
                {polesAttract ? '→ 异极相吸 ←' : '← 同极相斥 →'}
              </text>

              {/* Right magnet */}
              <g className="transition-transform duration-500" style={{ transform: `translateX(${polesAttract ? -18 : 10}px)` }}>
                <rect x="198" y="40" width="46" height="34" rx="4" fill={rightPole === 'S' ? '#3B82F6' : '#EF4444'} />
                <rect x="244" y="40" width="46" height="34" rx="4" fill={rightPole === 'S' ? '#EF4444' : '#3B82F6'} />
                <text x="221" y="62" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white">{rightPole}</text>
                <text x="267" y="62" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white">{rightPole === 'S' ? 'N' : 'S'}</text>
              </g>
            </svg>
          </div>

          <Button
            variant="primary"
            className="w-full"
            onClick={() => setRightPole((p) => (p === 'S' ? 'N' : 'S'))}
          >
            翻转右边磁铁（当前面对面：N 对 {rightPole}）
          </Button>

          <div className="bg-[#FFF8EB] border border-[#FFD07F] rounded-2xl p-3 text-xs font-bold text-[#9A5B00]">
            🔬 科学发现：
            {polesAttract
              ? 'N 极面对 S 极，两块磁铁「啪」地紧紧吸到了一起（异极相吸）！'
              : 'N 极面对 N 极，就像有一股看不见的空气弹簧把它们互相推开（同极相斥）！'}
          </div>
        </>
      )}
    </Card>
  );
}

/* -------------------- 实验 4：水的三态变身 -------------------- */
function WaterStateExperiment() {
  const [temp, setTemp] = useState(25);

  const state = temp <= 0 ? 'ice' : temp >= 100 ? 'steam' : 'liquid';
  const stateLabel =
    state === 'ice'
      ? '固态 · 冰块（≤ 0°C）'
      : state === 'steam'
        ? '气态 · 沸腾水蒸气（≥ 100°C）'
        : '液态 · 流动的水（1°C ~ 99°C）';

  const desc =
    state === 'ice'
      ? '温度降到 0°C 或更低时，水分子排得整整齐齐，冻成硬邦邦的冰块啦！'
      : state === 'steam'
        ? '烧到 100°C 水就沸腾了！咕嘟咕嘟冒气泡，变成看不见的水蒸气飘到空中。'
        : '常温下水是会流动的液体，倒进什么形状的杯子就变成什么形状。';

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">水的三态变身 · 拖动温度滑块加热或制冷</div>
          <div className="text-xs text-slate-400">看看同一杯水在不同温度下怎么变身？</div>
        </div>
        <span className="text-sm font-black px-2.5 py-1 rounded-xl bg-sky-100 text-sky-700">{temp}°C</span>
      </div>

      <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-50 to-white p-3">
        <svg viewBox="0 0 300 140" className="w-full h-36 select-none">
          {/* Steam puffs */}
          {state === 'steam' && (
            <g opacity="0.85">
              <path d="M 125 46 Q 118 32 128 20" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
              <path d="M 150 42 Q 142 26 152 14" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
              <path d="M 175 46 Q 168 32 178 20" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}

          {/* Beaker */}
          <rect x="102" y="52" width="96" height="72" rx="8" fill="white" stroke="#475569" strokeWidth="3" />

          {/* Contents */}
          {state === 'ice' && (
            <g>
              <rect x="114" y="76" width="32" height="32" rx="6" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="2" />
              <rect x="150" y="84" width="34" height="32" rx="6" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2" />
              <rect x="128" y="60" width="28" height="24" rx="5" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="2" />
            </g>
          )}
          {state === 'liquid' && (
            <rect x="106" y="76" width="88" height="44" rx="4" fill="#38BDF8" />
          )}
          {state === 'steam' && (
            <g>
              <rect x="106" y="88" width="88" height="32" rx="4" fill="#0EA5E9" />
              <circle cx="130" cy="104" r="4" fill="white" opacity="0.8" />
              <circle cx="152" cy="96" r="5" fill="white" opacity="0.85" />
              <circle cx="170" cy="108" r="3.5" fill="white" opacity="0.8" />
              {/* Flame below */}
              <path d="M 140 136 Q 150 120 160 136 Z" fill="#F97316" />
            </g>
          )}

          {/* Thermometer on right */}
          <rect x="234" y="24" width="12" height="86" rx="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="2" />
          <circle cx="240" cy="114" r="10" fill={temp >= 100 ? '#EF4444' : temp <= 0 ? '#0EA5E9' : '#F59E0B'} />
          <rect
            x="237"
            y={Math.round(104 - ((temp + 10) / 120) * 76)}
            width="6"
            height={Math.round(((temp + 10) / 120) * 76 + 8)}
            rx="3"
            fill={temp >= 100 ? '#EF4444' : temp <= 0 ? '#0EA5E9' : '#F59E0B'}
          />
        </svg>

        <div className="text-center text-xs font-extrabold text-sky-700">{stateLabel}</div>
      </div>

      <div>
        <input
          type="range"
          min={-10}
          max={110}
          step={5}
          value={temp}
          onChange={(e) => setTemp(Number(e.target.value))}
          className="w-full accent-[#0EA5E9]"
        />
        <div className="flex justify-between text-[11px] font-bold text-slate-400">
          <span>-10°C 结冰</span>
          <span>0°C 冰点</span>
          <span>25°C 常温</span>
          <span>100°C 沸腾</span>
        </div>
      </div>

      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 text-xs font-bold text-sky-800">
        🔬 科学发现：{desc}
      </div>
    </Card>
  );
}

/* -------------------- 实验 5：沉浮实验室 -------------------- */
const BUOYANCY_ITEMS = [
  { id: 'stone', name: '小石子', floats: false, color: '#64748B', shape: 'circle', desc: '小石子又紧又重，排开的水太少，浮力托不住它，一下子沉到水底啦。' },
  { id: 'wood', name: '小木块', floats: true, color: '#D97706', shape: 'rect', desc: '木头内部有很多小气孔，比同体积的水轻，稳稳浮在水面上！' },
  { id: 'apple', name: '红苹果', floats: true, color: '#EF4444', shape: 'circle', desc: '惊喜吧！苹果果肉里藏着约四分之一的空气，所以能浮起来！' },
  { id: 'clay-ball', name: '实心橡皮泥球', floats: false, color: '#A855F7', shape: 'circle', desc: '实心橡皮泥球排开的水少，重量大于浮力，直接沉到水底。' },
  { id: 'clay-boat', name: '捏成小船的橡皮泥', floats: true, color: '#A855F7', shape: 'boat', desc: '还是同一块橡皮泥，捏成空心小船后排开更多水、浮力变大，竟然浮起来了！' },
] as const;

function BuoyancyExperiment() {
  const [itemId, setItemId] = useState<string>('clay-ball');
  const [dropped, setDropped] = useState(false);

  const item = BUOYANCY_ITEMS.find((i) => i.id === itemId) ?? BUOYANCY_ITEMS[0];
  const targetY = !dropped ? 18 : item.floats ? 56 : 104;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">沉浮实验室 · 选物体放进水缸</div>
          <div className="text-xs text-slate-400">重点对比「实心橡皮泥球」和「捏成小船的橡皮泥」哦！</div>
        </div>
        <button
          onClick={() => setDropped(false)}
          className="text-xs font-bold text-slate-400 hover:text-slate-600 inline-flex items-center gap-1"
        >
          <RotateCcw size={12} /> 捞出
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {BUOYANCY_ITEMS.map((m) => (
          <button
            key={m.id}
            onClick={() => { setItemId(m.id); setDropped(false); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-all ${
              itemId === m.id
                ? 'bg-violet-50 border-violet-400 text-violet-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border-2 border-cyan-200 bg-cyan-50/40 p-3">
        <svg viewBox="0 0 300 140" className="w-full h-36 select-none">
          {/* Tank */}
          <rect x="65" y="42" width="170" height="86" rx="8" fill="white" stroke="#475569" strokeWidth="3" />
          {/* Water */}
          <rect x="68" y="64" width="164" height="61" rx="4" fill="#38BDF8" opacity="0.55" />
          <line x1="68" y1="64" x2="232" y2="64" stroke="#0284C7" strokeWidth="2" />

          {/* Object */}
          <g className="transition-transform duration-700" style={{ transform: `translateY(${targetY}px)` }}>
            {item.shape === 'boat' ? (
              <path d="M 122 0 L 178 0 L 168 18 L 132 18 Z" fill={item.color} stroke="#6B21A8" strokeWidth="2" />
            ) : item.shape === 'rect' ? (
              <rect x="130" y="0" width="40" height="20" rx="4" fill={item.color} />
            ) : (
              <circle cx="150" cy="10" r="12" fill={item.color} />
            )}
          </g>
        </svg>
      </div>

      <Button variant="primary" className="w-full" onClick={() => setDropped(true)}>
        {dropped ? '已放入水缸' : `把「${item.name}」放进水里`}
      </Button>

      {dropped && (
        <div className={`rounded-2xl p-3 text-xs font-bold border ${
          item.floats
            ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]'
            : 'bg-[#FFF5CC] border-[#FFE066] text-[#9A5B00]'
        }`}>
          {item.floats ? '⛵ 浮起来啦！' : '⚓ 沉下去了：'}{item.desc}
        </div>
      )}
    </Card>
  );
}

/* -------------------- 实验 6：点亮小灯泡（简单电路） -------------------- */
const CIRCUIT_MATERIALS = [
  { id: 'copper', name: '铜丝', conducts: true, desc: '铜是超级优秀的导体，电线里大多用的就是铜丝，灯泡一下子亮啦！' },
  { id: 'iron', name: '铁钉', conducts: true, desc: '铁钉也能导电，电流顺着它跑过去，小灯泡亮起来了！' },
  { id: 'graphite', name: '铅笔芯（石墨）', conducts: true, desc: '没想到吧！铅笔芯里的石墨也能导电，所以灯泡微微亮起来啦！' },
  { id: 'plastic', name: '塑料绳', conducts: false, desc: '塑料是绝缘体，电流过不去，所以我们用塑料皮包住电线保护安全。' },
  { id: 'eraser', name: '橡皮擦', conducts: false, desc: '橡胶是绝缘体，拦住了电流，小灯泡不会亮。' },
] as const;

function CircuitExperiment() {
  const [matId, setMatId] = useState<string>('copper');
  const [switchClosed, setSwitchClosed] = useState(false);

  const mat = CIRCUIT_MATERIALS.find((m) => m.id === matId) ?? CIRCUIT_MATERIALS[0];
  const lit = switchClosed && mat.conducts;

  return (
    <Card className="p-4 space-y-3">
      <div>
        <div className="font-extrabold text-slate-800 text-sm">点亮小灯泡 · 选桥接材料 + 合上开关</div>
        <div className="text-xs text-slate-400">只有「开关合上」且「材料能导电」，小灯泡才会亮哦！</div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CIRCUIT_MATERIALS.map((m) => (
          <button
            key={m.id}
            onClick={() => setMatId(m.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-all ${
              matId === m.id
                ? 'bg-amber-50 border-amber-400 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border-2 border-amber-200 bg-slate-900 p-3">
        <svg viewBox="0 0 320 135" className="w-full h-36 select-none">
          {/* Wires */}
          <path
            d="M 65 95 L 65 35 L 135 35 M 185 35 L 255 35 L 255 95 L 200 95 M 120 95 L 65 95"
            fill="none"
            stroke={lit ? '#FACC15' : '#64748B'}
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Battery on left */}
          <rect x="48" y="54" width="34" height="24" rx="4" fill="#22C55E" />
          <text x="65" y="70" textAnchor="middle" fontSize="10" fontWeight="bold" fill="white">电池</text>

          {/* Bulb on top */}
          {lit && <circle cx="160" cy="35" r="26" fill="#FDE047" opacity="0.3" />}
          <circle cx="160" cy="35" r="16" fill={lit ? '#FEF08A' : '#334155'} stroke={lit ? '#FACC15' : '#94A3B8'} strokeWidth="2.5" />
          <text x="160" y="39" textAnchor="middle" fontSize="11" fontWeight="bold" fill={lit ? '#854D0E' : '#94A3B8'}>
            {lit ? '亮!' : '暗'}
          </text>

          {/* Test material slot on bottom */}
          <rect x="120" y="85" width="80" height="20" rx="6" fill={mat.conducts ? '#F59E0B' : '#94A3B8'} />
          <text x="160" y="99" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="white">
            {mat.name}
          </text>

          {/* Switch on right */}
          <circle cx="255" cy="56" r="4" fill="#E2E8F0" />
          <circle cx="255" cy="78" r="4" fill="#E2E8F0" />
          <line
            x1="255"
            y1="78"
            x2={switchClosed ? 255 : 272}
            y2={switchClosed ? 56 : 58}
            stroke={switchClosed ? '#FACC15' : '#F87171'}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text x="285" y="71" fontSize="9.5" fontWeight="bold" fill="#CBD5E1">
            {switchClosed ? '合上' : '断开'}
          </text>
        </svg>
      </div>

      <Button variant="primary" className="w-full" onClick={() => setSwitchClosed((s) => !s)}>
        {switchClosed ? '断开开关' : '合上开关，通电测试！'}
      </Button>

      <div className={`rounded-2xl p-3 text-xs font-bold border ${
        lit
          ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]'
          : 'bg-[#FFF5CC] border-[#FFE066] text-[#9A5B00]'
      }`}>
        {!switchClosed
          ? '🔌 开关现在是断开的，电路没有连成完整一圈，先点击「合上开关」试试看！'
          : lit
            ? `💡 亮起来啦！${mat.desc}`
            : `🛑 灯泡没亮：${mat.desc}`}
      </div>
    </Card>
  );
}
