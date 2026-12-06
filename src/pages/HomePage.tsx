import { useState } from 'react';
import type { AppState } from '@/types';
import { Card, StarBadge, ProgressBar, StatusTag, getPetStatusTags } from '@/components/ui';
import { PetSVG, getMoodLabel } from '@/components/PetSVG';
import { todayStr } from '@/lib/defaultState';
import { getCloudStatus } from '@/lib/syncEngine';
import { Home, BookOpen, Languages, ShoppingBag, Flower2, PawPrint, Gift, PiggyBank, Radar, BookText } from 'lucide-react';

interface HomePageProps {
  state: AppState;
  navigate: (page: string) => void;
}

export function HomePage({ state, navigate }: HomePageProps) {
  const [selectedPet, setSelectedPet] = useState(0);
  const pet = state.pets[selectedPet];
  const cloud = getCloudStatus();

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
        <StarBadge amount={state.stars} size="lg" />
      </div>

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
