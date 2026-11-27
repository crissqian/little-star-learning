const BASE = 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/seeds';

export interface Seed {
  id: string;
  name: string;
  cost: number;
  reward: number;
  growMin: number;
  img: string;
}

export const SEEDS: Seed[] = [
  { id: 'sunflower', name: '向日葵', cost: 3, reward: 8, growMin: 60, img: `${BASE}/sunflower.webp` },
  { id: 'carrot', name: '胡萝卜', cost: 3, reward: 7, growMin: 30, img: `${BASE}/carrot.webp` },
  { id: 'strawberry', name: '草莓', cost: 4, reward: 10, growMin: 120, img: `${BASE}/strawberry.webp` },
  { id: 'tulip', name: '郁金香', cost: 4, reward: 9, growMin: 60, img: `${BASE}/tulip.webp` },
  { id: 'tomato', name: '番茄', cost: 5, reward: 12, growMin: 120, img: `${BASE}/tomato.webp` },
  { id: 'corn', name: '玉米', cost: 5, reward: 13, growMin: 180, img: `${BASE}/corn.webp` },
  { id: 'blueberry', name: '蓝莓', cost: 5, reward: 11, growMin: 120, img: `${BASE}/blueberry.webp` },
  { id: 'pumpkin', name: '南瓜', cost: 6, reward: 16, growMin: 240, img: `${BASE}/pumpkin.webp` },
];

export function getSeedById(id: string): Seed | undefined {
  return SEEDS.find((s) => s.id === id);
}
