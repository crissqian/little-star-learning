import type { AppState, Pet, GardenPlot, RewardItem } from '@/types';

let petIdCounter = 0;
export function genPetId(): string {
  petIdCounter += 1;
  return `pet_${Date.now()}_${petIdCounter}`;
}

export function genId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createDefaultPets(): Pet[] {
  return [
    {
      id: genPetId(),
      name: '团团',
      breed: 'ragdoll',
      hunger: 30,
      thirst: 30,
      health: 90,
      happiness: 80,
      cleanliness: 85,
      isSick: false,
      accessories: { hat: null, clothes: null, item: null },
    },
    {
      id: genPetId(),
      name: '蓝蓝',
      breed: 'british',
      hunger: 35,
      thirst: 25,
      health: 88,
      happiness: 75,
      cleanliness: 80,
      isSick: false,
      accessories: { hat: null, clothes: null, item: null },
    },
  ];
}

function createDefaultGarden(): { plots: GardenPlot[] } {
  return {
    plots: Array.from({ length: 6 }, () => ({
      seedId: null,
      plantedAt: null,
    })),
  };
}

function createDefaultRewards(): RewardItem[] {
  return [
    { id: 'r1', name: '看动画片30分钟', cost: 20, icon: '📺', claimed: false },
    { id: 'r2', name: '去公园玩', cost: 30, icon: '🌳', claimed: false },
    { id: 'r3', name: '选一个小玩具', cost: 50, icon: '🧸', claimed: false },
    { id: 'r4', name: '吃一次冰激凌', cost: 15, icon: '🍦', claimed: false },
    { id: 'r5', name: '去游乐场', cost: 100, icon: '🎡', claimed: false },
    { id: 'r6', name: '睡前多讲一个故事', cost: 10, icon: '📖', claimed: false },
  ];
}

export function createDefaultState(familyCode: string): AppState {
  return {
    familyCode,
    childName: '小朋友',
    avatar: '🌟',
    stars: 50,
    pets: createDefaultPets(),
    bank: {
      checking: 0,
      fixed: 0,
      fixedInterestRate: 0.05,
    },
    talent: {
      language: 0,
      math: 0,
      english: 0,
      memory: 0,
      logic: 0,
      creativity: 0,
      music: 0,
      sports: 0,
    },
    talentAssessmentDone: false,
    journals: [],
    rewards: createDefaultRewards(),
    garden: createDefaultGarden(),
    inventory: [],
    answerRecords: [],
    voiceNotes: [],
    parentReview: {},
    stickers: [],
    lastBackupDate: '',
    lastVetCheckDate: '',
    createdAt: new Date().toISOString(),
    rev: 0,
  };
}

export function todayStr(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function weekLabel(d = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(d);
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const date = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)));
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const year = date.getUTCFullYear();
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Weekday = jan4.getUTCDay() || 7;
  const firstMonday = new Date(jan4);
  firstMonday.setUTCDate(jan4.getUTCDate() - jan4Weekday + 1);
  const week = Math.floor((date.getTime() - firstMonday.getTime()) / 604800000) + 1;
  return `${year}-W${String(week).padStart(2, '0')}`;
}
