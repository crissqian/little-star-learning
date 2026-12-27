import { useState } from 'react';
import type { AppState, ShopItemDef } from '@/types';
import { Card, Button, StarBadge, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { shopItems } from '@/lib/content';
import { updateState } from '@/lib/syncEngine';
import { chargeStars } from '@/lib/spend';
import { STICKER_PACKS } from '@/lib/stickers';
import { SHOP_ICONS } from '@/lib/shopIcons';
import { ShoppingBag, Check } from 'lucide-react';
import { getUiLang, t, shopItemName, shopItemDesc, stickerPackName, stickerPackSubtitle } from '@/lib/i18n';

/** 商品效果标签：饥饿 / 口渴 / 健康 / 心情 / 清洁 */
function effectTags(lang: ReturnType<typeof getUiLang>, effect?: ShopItemDef['effect']): string[] {
  if (!effect) return [];
  const tags: string[] = [];
  const push = (labelKey: Parameters<typeof t>[1], value: number) => {
    tags.push(`${t(lang, labelKey)} ${value > 0 ? '+' : ''}${value}`);
  };
  if (effect.hunger) push('shop.eff.hunger', effect.hunger);
  if (effect.thirst) push('shop.eff.thirst', effect.thirst);
  if (effect.health) push('shop.eff.health', effect.health);
  if (effect.happiness) push('shop.eff.happy', effect.happiness);
  if (effect.cleanliness) push('shop.eff.clean', effect.cleanliness);
  return tags;
}

interface ShopPageProps {
  state: AppState;
}

export function ShopPage({ state }: ShopPageProps) {
  const lang = getUiLang(state);
  const [filter, setFilter] = useState<string>('all');
  const [selected, setSelected] = useState<ShopItemDef | null>(null);
  const [bought, setBought] = useState(false);
  const [stickerMsg, setStickerMsg] = useState('');

  const categories = [
    { id: 'all', label: t(lang, 'shop.catAll') },
    { id: 'food', label: t(lang, 'shop.catFood') },
    { id: 'drink', label: t(lang, 'shop.catDrink') },
    { id: 'medicine', label: t(lang, 'shop.catMedicine') },
    { id: 'checkup', label: t(lang, 'shop.catCheckup') },
    { id: 'toy', label: t(lang, 'shop.catToy') },
    { id: 'accessory', label: t(lang, 'shop.catAccessory') },
  ];

  const filtered = filter === 'all' ? shopItems : shopItems.filter((i) => i.type === filter);

  const handleBuy = (item: ShopItemDef) => {
    setSelected(item);
    setBought(false);
  };

  const confirmBuy = () => {
    if (!selected) return;
    if (state.stars < selected.cost) return;
    updateState((s) => {
      if (!chargeStars(s, selected.cost)) return;
      const existing = s.inventory.find((i) => i.itemId === selected.id);
      if (existing) existing.quantity += 1;
      else s.inventory.push({ itemId: selected.id, quantity: 1 });
    });
    setBought(true);
  };

  const handleBuyStickerPack = (packId: string, price: number) => {
    if (state.stickers.includes(packId)) return;
    if (state.stars < price) {
      setStickerMsg(t(lang, 'shop.stickerNoStars'));
      setTimeout(() => setStickerMsg(''), 2000);
      return;
    }
    updateState((s) => {
      if (!chargeStars(s, price)) return;
      if (!s.stickers.includes(packId)) s.stickers.push(packId);
    });
    setStickerMsg(t(lang, 'shop.stickerOk'));
    setTimeout(() => setStickerMsg(''), 2000);
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title={t(lang, 'shop.title')}
        subtitle={t(lang, 'shop.subtitle')}
        theme="indigo"
        mood="cheer"
        icon={<ShoppingBag size={15} />}
        right={<StarBadge amount={state.stars} size="lg" />}
      />

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilter(c.id)}
            className={`px-3.5 py-1.5 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
              filter === c.id
                ? 'bg-[#6366F1] text-white border-b-4 border-[#4338CA]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#A5B4FC]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Items grid */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map((item) => {
          const inInv = state.inventory.find((i) => i.itemId === item.id);
          const canAfford = state.stars >= item.cost;
          return (
            <Card key={item.id} className="p-3">
              <div className="text-center">
                <div className="flex items-center justify-center h-16 mb-2">
                  <img
                    src={SHOP_ICONS[item.id]}
                    alt={shopItemName(lang, item)}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="w-16 h-16 object-contain"
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      img.style.display = 'none';
                      const span = document.createElement('span');
                      span.className = 'text-4xl';
                      span.textContent = item.icon;
                      img.parentElement?.appendChild(span);
                    }}
                  />
                </div>
                <div className="font-bold text-sm text-gray-800">{shopItemName(lang, item)}</div>
                <div className="text-xs text-gray-400 mt-1">{shopItemDesc(lang, item)}</div>
                {effectTags(lang, item.effect).length > 0 && (
                  <div className="mt-1.5 flex flex-wrap justify-center gap-1">
                    {effectTags(lang, item.effect).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-2 flex items-center justify-center gap-1">
                  <StarBadge amount={item.cost} size="sm" />
                  {inInv && <span className="text-xs text-gray-400">x{inInv.quantity}</span>}
                </div>
                <Button
                  size="sm"
                  variant={canAfford ? 'primary' : 'secondary'}
                  disabled={!canAfford}
                  className="w-full mt-2"
                  onClick={() => handleBuy(item)}
                >
                  {canAfford ? t(lang, 'shop.buy') : t(lang, 'shop.notEnough')}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Sticker packs section */}
      <div className="pt-2">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🎨</span>
          <h3 className="font-bold text-gray-800">{t(lang, 'shop.stickerPacks')}</h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {STICKER_PACKS.map((pack) => {
            const owned = state.stickers.includes(pack.id);
            const canAfford = state.stars >= pack.price;
            const coverUrl = pack.stickers.find((s) => s.mood === 'happy')?.url;
            return (
              <Card key={pack.id} className="p-3">
                <div className="text-center">
                  <div className="w-full aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-pink-50 to-amber-50 mb-2 flex items-center justify-center">
                    <img
                      src={coverUrl}
                      alt={stickerPackName(lang, pack)}
                      loading="lazy"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="font-bold text-sm text-gray-800">{stickerPackName(lang, pack)}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{stickerPackSubtitle(lang, pack)}</div>
                  <div className="mt-2 flex items-center justify-center gap-1">
                    <StarBadge amount={pack.price} size="sm" />
                  </div>
                  {owned ? (
                    <div className="w-full mt-2 py-2 rounded-xl bg-emerald-50 text-emerald-600 text-sm font-medium flex items-center justify-center gap-1">
                      <Check size={14} /> {t(lang, 'shop.owned')}
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant={canAfford ? 'primary' : 'secondary'}
                      disabled={!canAfford}
                      className="w-full mt-2"
                      onClick={() => handleBuyStickerPack(pack.id, pack.price)}
                    >
                      {canAfford ? t(lang, 'shop.unlock') : t(lang, 'shop.notEnough')}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
        {stickerMsg && (
          <div className="mt-2 text-center text-sm text-emerald-600 bg-emerald-50 rounded-lg p-2">{stickerMsg}</div>
        )}
      </div>

      {/* Buy confirmation modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={t(lang, 'shop.confirmBuy')}>
        {selected && !bought && (
          <div className="text-center">
            <div className="flex items-center justify-center h-20 mb-3">
              <img
                src={SHOP_ICONS[selected.id]}
                alt={shopItemName(lang, selected)}
                width={64}
                height={64}
                loading="lazy"
                className="w-16 h-16 object-contain"
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = 'none';
                  const span = document.createElement('span');
                  span.className = 'text-5xl';
                  span.textContent = selected.icon;
                  img.parentElement?.appendChild(span);
                }}
              />
            </div>
            <div className="font-bold text-lg text-gray-800">{shopItemName(lang, selected)}</div>
            <div className="text-sm text-gray-400 mt-1">{shopItemDesc(lang, selected)}</div>
            <div className="mt-3 mb-4">
              <StarBadge amount={selected.cost} size="lg" />
            </div>
            <Button
              variant={state.stars >= selected.cost ? 'primary' : 'secondary'}
              disabled={state.stars < selected.cost}
              className="w-full"
              onClick={confirmBuy}
            >
              {t(lang, 'shop.confirmBuyBtn', { s: state.stars >= selected.cost ? t(lang, 'shop.enough') : t(lang, 'shop.notEnough') })}
            </Button>
          </div>
        )}
        {selected && bought && (
          <div className="text-center">
            <div className="text-5xl mb-3">🎉</div>
            <div className="font-bold text-lg text-gray-800">{t(lang, 'shop.bought')}</div>
            <div className="text-sm text-gray-400 mt-1">{t(lang, 'shop.inBag')}</div>
            <Button className="w-full mt-4" onClick={() => setSelected(null)}>
              <Check size={16} className="mr-1" /> {t(lang, 'shop.ok')}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
