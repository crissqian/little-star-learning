import { useState } from 'react';
import type { AppState, RewardItem } from '@/types';
import { Card, Button } from '@/components/ui';
import { updateState } from '@/lib/syncEngine';
import { createDefaultRewards, genId } from '@/lib/defaultState';
import { getUiLang, rewardDisplayName, t } from '@/lib/i18n';
import { Gift, Pencil, Trash2, Plus, RotateCcw, Check, X } from 'lucide-react';

const REWARD_ICONS = ['🎁', '📖', '📺', '🌳', '🍦', '🧸', '🎡', '🎬', '🎨', '⚽', '🚲', '🍕', '🛍️', '🎮'];

interface ParentRewardEditorProps {
  state: AppState;
}

function parseCost(raw: string): number | null {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1 || n > 99999) return null;
  return n;
}

export function ParentRewardEditor({ state }: ParentRewardEditorProps) {
  const lang = getUiLang(state);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editIcon, setEditIcon] = useState('🎁');
  const [editName, setEditName] = useState('');
  const [editCost, setEditCost] = useState('');

  const [newIcon, setNewIcon] = useState('🎁');
  const [newName, setNewName] = useState('');
  const [newCost, setNewCost] = useState('100');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const flashNotice = (msg: string) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  };

  const startEdit = (item: RewardItem) => {
    setEditingId(item.id);
    setEditIcon(item.icon || '🎁');
    setEditName(item.name);
    setEditCost(String(item.cost));
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setError('');
  };

  const saveEdit = (id: string) => {
    const trimmed = editName.trim();
    const cost = parseCost(editCost);
    if (!trimmed) {
      setError(lang === 'en' ? 'Please enter a reward name.' : '请填写奖励名称');
      return;
    }
    if (cost === null) {
      setError(lang === 'en' ? 'Stars must be between 1 and 99,999.' : '所需星星请填写 1–99999 之间的整数');
      return;
    }
    updateState((s) => {
      const target = s.rewards.find((r) => r.id === id);
      if (!target) return;
      target.icon = editIcon;
      target.name = trimmed;
      target.cost = cost;
      s.rewardsCustomized = true;
    });
    setEditingId(null);
    flashNotice(t(lang, 'parent.rewardsSavedMsg'));
  };

  const deleteReward = (id: string) => {
    updateState((s) => {
      s.rewards = s.rewards.filter((r) => r.id !== id);
      s.rewardsCustomized = true;
    });
    if (editingId === id) setEditingId(null);
    flashNotice(t(lang, 'parent.rewardsSavedMsg'));
  };

  const addReward = () => {
    const trimmed = newName.trim();
    const cost = parseCost(newCost);
    if (!trimmed) {
      setError(lang === 'en' ? 'Please enter a reward name.' : '请填写奖励名称');
      return;
    }
    if (cost === null) {
      setError(lang === 'en' ? 'Stars must be between 1 and 99,999.' : '所需星星请填写 1–99999 之间的整数');
      return;
    }
    updateState((s) => {
      s.rewards.push({
        id: genId('custom_reward'),
        icon: newIcon,
        name: trimmed,
        cost,
        claimed: false,
      });
      s.rewardsCustomized = true;
    });
    setNewName('');
    setNewCost('100');
    flashNotice(t(lang, 'parent.rewardsSavedMsg'));
  };

  const resetDefaults = () => {
    updateState((s) => {
      s.rewards = createDefaultRewards();
      s.rewardsCustomized = false;
    });
    setEditingId(null);
    flashNotice(t(lang, 'parent.rewardsSavedMsg'));
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="font-bold text-gray-800 flex items-center gap-1.5">
          <Gift size={16} className="text-rose-500" />
          {t(lang, 'parent.rewardsTitle')}
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 px-2 py-1 rounded-lg border border-slate-200 hover:border-rose-200 transition-colors"
        >
          <RotateCcw size={12} />
          {t(lang, 'parent.rewardsResetBtn')}
        </button>
      </div>

      <div className="text-xs text-gray-500 leading-relaxed">
        {t(lang, 'parent.rewardsDesc')}
      </div>

      {state.rewards.length === 0 ? (
        <div className="text-xs text-gray-400 bg-gray-50 rounded-xl p-3 text-center">
          {t(lang, 'parent.rewardsEmpty')}
        </div>
      ) : (
        <div className="space-y-2">
          {state.rewards.map((item) => {
            const isEditing = editingId === item.id;
            if (isEditing) {
              return (
                <div key={item.id} className="rounded-xl border-2 border-rose-200 bg-rose-50/40 p-3 space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {REWARD_ICONS.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setEditIcon(ic)}
                        className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border transition-all ${
                          editIcon === ic ? 'bg-rose-100 border-rose-400 scale-105' : 'bg-white border-slate-200'
                        }`}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={32}
                      placeholder={t(lang, 'parent.rewardsNamePlaceholder')}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:border-rose-400 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      max={99999}
                      value={editCost}
                      onChange={(e) => setEditCost(e.target.value)}
                      placeholder={t(lang, 'parent.rewardsCostPlaceholder')}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="secondary" onClick={cancelEdit}>
                      <X size={13} className="inline mr-0.5" /> {t(lang, 'parent.cancel')}
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => saveEdit(item.id)}>
                      <Check size={13} className="inline mr-0.5" /> {t(lang, 'parent.save')}
                    </Button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2 border border-gray-100"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl shrink-0">{item.icon}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-gray-800 truncate">
                      {rewardDisplayName(lang, item)}
                    </div>
                    <div className="text-xs font-semibold text-amber-600">{item.cost} ⭐</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={t(lang, 'parent.rewardsEdit')}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReward(item.id)}
                    aria-label={t(lang, 'parent.rewardsDelete')}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 新增奖励 */}
      <div className="pt-2 border-t border-gray-100 space-y-2">
        <div className="text-xs font-bold text-gray-700">{t(lang, 'parent.rewardsAddTitle')}</div>
        <div className="flex flex-wrap gap-1.5">
          {REWARD_ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={() => setNewIcon(ic)}
              className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border transition-all ${
                newIcon === ic ? 'bg-rose-100 border-rose-400 scale-105' : 'bg-gray-50 border-slate-200'
              }`}
            >
              {ic}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={32}
            placeholder={t(lang, 'parent.rewardsNamePlaceholder')}
            className="flex-1 px-2.5 py-2 rounded-xl border border-gray-200 text-xs focus:border-rose-400 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            max={99999}
            value={newCost}
            onChange={(e) => setNewCost(e.target.value)}
            placeholder={t(lang, 'parent.rewardsCostPlaceholder')}
            className="w-24 px-2.5 py-2 rounded-xl border border-gray-200 text-xs focus:border-rose-400 focus:outline-none"
          />
        </div>
        <Button size="sm" variant="primary" className="w-full" onClick={addReward}>
          <Plus size={14} className="inline mr-1" />
          {t(lang, 'parent.rewardsAddBtn')}
        </Button>
      </div>

      {error && <div className="text-xs font-semibold text-rose-600 bg-rose-50 rounded-lg px-2.5 py-1.5">{error}</div>}
      {notice && <div className="text-xs font-semibold text-emerald-600 bg-emerald-50 rounded-lg px-2.5 py-1.5">{notice}</div>}
    </Card>
  );
}
