import { useState } from 'react';
import type { AppState } from '@/types';
import { Card, StarBadge, ProgressBar, StatusTag, getPetStatusTags } from '@/components/ui';
import { PetSVG, getMoodLabel } from '@/components/PetSVG';
import { todayStr } from '@/lib/defaultState';
import { getCloudStatus, updateState } from '@/lib/syncEngine';
import { buildTodayGrid, dayNumber, SUBJECT_LABEL, SUBJECT_PAGE, type GridSubject } from '@/lib/threeGrid';
import { Home, BookOpen, Languages, ShoppingBag, Flower2, PawPrint, Gift, PiggyBank, Radar, BookText, Check } from 'lucide-react';

interface HomePageProps {
  state: AppState;
  navigate: (page: string) => void;
}

export function HomePage({ state, navigate }: HomePageProps) {
  const [selectedPet, setSelectedPet] = useState(0);
  const [freeOpen, setFreeOpen] = useState(false);
  const pet = state.pets[selectedPet];
  const cloud = getCloudStatus();
  const bankTotal = (state.bank.checking || 0) + (state.bank.fixed || 0);
  const grandTotal = state.stars + bankTotal;
  const today = todayStr();
  const grid = buildTodayGrid(state, today);

  const chooseFree = (s: GridSubject) => {
    updateState((draft) => {
      draft.todayGrid = { date: today, free: s };
    });
    setFreeOpen(false);
    navigate(SUBJECT_PAGE[s]);
  };

  const quickActions = [
    { icon: BookOpen, label: '识字', page: 'literacy', color: 'bg-sky-100 text-sky-600' },
    { icon: BookText, label: '阅读', page: 'reading', color: 'bg-emerald-100 text-emerald-600' },
    { icon: Languages, label: '英语', page: 'english', color: 'bg-orange-100 text-orange-600' },
    { icon: Flower2, label: '花园', page: 'garden', color: 'bg-green-100 text-green-600' },
    { icon: PawPrint, label: '宠物', page: 'pethospital', color: 'bg-pink-100 text-pink-600' },
    { icon: Gift, label: '奖励', page: 'rewards', color: 'bg-rose-100 text-rose-600' },
    { icon: PiggyBank, label: '小金库', page: 'bank', color: 'bg-amber-100 text-amber-600' },
    { icon: Radar, label: '天赋', page: 'talent', color: 'bg-violet-100 text-violet-600' },
    { icon: BookText, label: '周记', page: 'journal', color: 'bg-teal-100 text-teal-600' },
  ];

  return (
    <div className="space-y-4">
      {/* Top bar: stars + child name */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{state.avatar}</span>
          <div>
            <div className="font-bold text-gray-800">{state.childName}</div>
            <div className="text-xs text-gray-400">家庭码: {state.familyCode}</div>
            {!cloud.ok && (
              <div className="text-[11px] text-amber-600 mt-0.5">云端未同步 · 数据只存本机</div>
            )}
          </div>
        </div>
        <div className="text-right">
          <StarBadge amount={grandTotal} size="lg" />
          <div className="text-[11px] text-gray-400 mt-1">
            手头 {state.stars} · 银行 {bankTotal}
          </div>
        </div>
      </div>

      {/* 今天的三格：强项打头（决定她今天来不来），弱项写清理由，自由格留出口 */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="font-bold text-gray-800">今天的三格</span>
          <span className="text-xs text-gray-400">第 {dayNumber(state, today)} 天</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {/* ① 强项格 */}
          <button
            onClick={() => navigate(SUBJECT_PAGE[grid.strong.subject])}
            className={`rounded-2xl px-2 py-3 text-center transition-all ${
              grid.strong.finished ? 'bg-gray-50 text-gray-400' : 'bg-[#FF8FB1] text-white shadow-sm'
            }`}
          >
            <div className="text-sm font-bold truncate">
              {grid.strong.finished && <Check size={13} className="inline mr-0.5" />}
              {SUBJECT_LABEL[grid.strong.subject]}
            </div>
            <div className="text-[11px] mt-1 opacity-90">
              {grid.strong.finished ? '完成' : `${grid.strong.count} 题`}
            </div>
            <div className="text-[11px] opacity-75">
              {grid.strong.finished
                ? `做了 ${grid.strong.done} 题`
                : `还差 ${Math.max(1, grid.strong.count - grid.strong.done)} 题`}
            </div>
          </button>

          {/* ② 弱项格 */}
          <button
            onClick={() => navigate(SUBJECT_PAGE[grid.weak.subject])}
            className={`rounded-2xl px-2 py-3 text-center border transition-all ${
              grid.weak.finished
                ? 'bg-gray-50 border-gray-200 text-gray-400'
                : 'bg-white border-amber-300 text-amber-700'
            }`}
          >
            <div className="text-sm font-bold truncate">
              {grid.weak.finished && <Check size={13} className="inline mr-0.5" />}
              {SUBJECT_LABEL[grid.weak.subject]}
            </div>
            <div className="text-[11px] mt-1">
              {grid.weak.finished ? '完成' : `${grid.weak.count} 题`}
            </div>
            <div className="text-[11px] opacity-75">
              {grid.weak.finished
                ? `做了 ${grid.weak.done} 题`
                : grid.weak.accPct !== null
                  ? grid.weak.reason === 'low-acc'
                    ? `上次 ${grid.weak.accPct}%`
                    : `巩固 ${grid.weak.accPct}%`
                  : '先复习一遍'}
            </div>
          </button>

          {/* ③ 自由格 */}
          <button
            onClick={() => {
              if (grid.freeChosen) navigate(SUBJECT_PAGE[grid.freeChosen]);
              else setFreeOpen((v) => !v);
            }}
            className={`rounded-2xl px-2 py-3 text-center border transition-all ${
              grid.free?.finished
                ? 'bg-gray-50 border-gray-200 text-gray-400'
                : grid.freeChosen
                  ? 'bg-white border-sky-300 text-sky-600'
                  : 'bg-white border-gray-200 text-gray-600'
            }`}
          >
            <div className="text-sm font-bold truncate">
              {grid.free?.finished && <Check size={13} className="inline mr-0.5" />}
              {grid.freeChosen ? SUBJECT_LABEL[grid.freeChosen] : '你挑'}
            </div>
            <div className="text-[11px] mt-1">
              {grid.free?.finished
                ? '完成'
                : grid.free
                  ? `${grid.free.count} 题`
                  : `${grid.freeCandidates.length} 选 1`}
            </div>
            <div className="text-[11px] opacity-75">
              {grid.free?.finished ? `做了 ${grid.free.done} 题` : grid.freeChosen ? '点进去' : '自己决定'}
            </div>
          </button>
        </div>

        {/* 自由格：点一下弹出候选，孩子自己选 */}
        {freeOpen && !grid.freeChosen && (
          <div className="flex gap-2 mt-3">
            {grid.freeCandidates.map((s) => (
              <button
                key={s}
                onClick={() => chooseFree(s)}
                className="flex-1 py-2 rounded-xl bg-sky-50 text-sky-600 text-sm font-medium border border-sky-200"
              >
                做 {SUBJECT_LABEL[s]}
              </button>
            ))}
          </div>
        )}

        {grid.allDone && (
          <div className="mt-3 text-center text-sm font-medium text-emerald-600">
            今天通关了 🎉
          </div>
        )}
      </Card>

      {/* Pet display */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-b from-sky-50 to-white p-4">
          <div className="flex items-center justify-center mb-2">
            <PetSVG pet={pet} size={200} />
          </div>
          <div className="text-center">
            <div className="font-bold text-lg text-gray-800">{pet.name}</div>
            <div className="text-xs text-gray-400 mb-1">
              {pet.breed === 'ragdoll' ? '布偶猫' : '英国短毛蓝猫'}
            </div>
            <div className="text-xs text-gray-500 mb-2">{getMoodLabel(pet)}</div>
            <div className="flex justify-center gap-1 flex-wrap">
              {getPetStatusTags(pet).map((tag, i) => (
                <StatusTag key={i} status={tag.status} text={tag.text} />
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <ProgressBar value={100 - pet.hunger} label="饱足" color="yellow" />
          <ProgressBar value={100 - pet.thirst} label="水分" color="sky" />
          <ProgressBar value={pet.health} label="健康" color="green" />
          <ProgressBar value={pet.happiness} label="快乐" color="yellow" />
        </div>
        {/* Pet selector */}
        {state.pets.length > 1 && (
          <div className="flex justify-center gap-2 pb-4">
            {state.pets.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setSelectedPet(i)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${selectedPet === i ? 'bg-sky-500 text-white' : 'bg-gray-100 text-gray-500'}`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Quick actions grid */}
      <div className="grid grid-cols-3 gap-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Card key={action.page} onClick={() => navigate(action.page)} className="p-3 flex flex-col items-center gap-2">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${action.color}`}>
                <Icon size={24} />
              </div>
              <span className="text-sm font-medium text-gray-700">{action.label}</span>
            </Card>
          );
        })}
        <Card onClick={() => navigate('shop')} className="p-3 flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-indigo-100 text-indigo-600">
            <ShoppingBag size={24} />
          </div>
          <span className="text-sm font-medium text-gray-700">商城</span>
        </Card>
      </div>

      {/* Today's stats */}
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Home size={18} className="text-sky-500" />
          <span className="font-bold text-gray-800">今日学习</span>
        </div>
        {(() => {
          const today = todayStr();
          const rec = state.answerRecords.find((r) => r.date === today);
          if (!rec) return <div className="text-sm text-gray-400">今天还没有答题哦，加油！</div>;
          return (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-emerald-50 rounded-xl py-2">
                <div className="text-lg font-bold text-emerald-600">{rec.correct}</div>
                <div className="text-xs text-gray-500">答对</div>
              </div>
              <div className="bg-rose-50 rounded-xl py-2">
                <div className="text-lg font-bold text-rose-600">{rec.wrong}</div>
                <div className="text-xs text-gray-500">答错</div>
              </div>
              <div className="bg-amber-50 rounded-xl py-2">
                <div className="text-lg font-bold text-amber-600">+{rec.starsEarned}</div>
                <div className="text-xs text-gray-500">得星</div>
              </div>
              <div className="bg-gray-50 rounded-xl py-2">
                <div className="text-lg font-bold text-gray-600">-{rec.starsLost}</div>
                <div className="text-xs text-gray-500">扣星</div>
              </div>
            </div>
          );
        })()}
      </Card>
    </div>
  );
}
