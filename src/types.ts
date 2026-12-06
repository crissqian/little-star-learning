export type PetBreed = 'ragdoll' | 'british';

export type PetMood = 'happy' | 'normal' | 'sad' | 'sick' | 'hungry' | 'thirsty';

export interface Pet {
  id: string;
  name: string;
  breed: PetBreed;
  hunger: number;       // 0-100, 100 = starving
  thirst: number;       // 0-100, 100 = very thirsty
  health: number;       // 0-100, 100 = perfect
  happiness: number;    // 0-100, 100 = very happy
  cleanliness: number;  // 0-100
  isSick: boolean;
  sicknessReason?: string;
  lastVetVisit?: string;
  lastCheckup?: string;
  accessories: {
    hat?: string | null;
    clothes?: string | null;
    item?: string | null;
  };
}

export interface BankAccount {
  checking: number;     // 活期
  fixed: number;        // 定期
  fixedDepositDate?: string;
  fixedInterestRate: number;
  /** 上次结息日期（YYYY-MM-DD），每满 30 天结一次 5% */
  lastInterestDate?: string;
}

export interface TalentScore {
  language: number;
  math: number;
  english: number;
  memory: number;
  logic: number;
  creativity: number;
  music: number;
  sports: number;
}

export interface JournalEntry {
  id: string;
  weekLabel: string;      // e.g. "2026-W48"
  date: string;
  text: string;
  mood: string;
  hasVoice: boolean;
}

export interface RewardItem {
  id: string;
  name: string;
  cost: number;
  icon: string;
  claimed: boolean;
  claimedDate?: string;
}

export interface WeeklyRewardClaim {
  week: string;
  rewardId: string;
  claimedAt: string;
}

/** 兑换流水：余额够就能兑，不再限制每周次数，所以用流水代替「本周已兑换」标记 */
export interface RedeemRecord {
  id: string;
  rewardId: string;
  name: string;
  cost: number;
  at: string;
}

export interface GardenPlot {
  seedId: string | null;
  plantedAt: number | null;
}

export interface AnswerRecord {
  date: string;
  correct: number;
  wrong: number;
  starsEarned: number;
  starsLost: number;
  learningStarsEarned?: number;
  starsBySubject?: Partial<Record<'chinese' | 'reading' | 'english' | 'math', number>>;
}

export interface ShopItemDef {
  id: string;
  name: string;
  type: 'food' | 'drink' | 'medicine' | 'checkup' | 'toy' | 'accessory';
  cost: number;
  icon: string;
  description: string;
  effect?: Partial<Pick<Pet, 'hunger' | 'thirst' | 'health' | 'happiness' | 'cleanliness'>>;
  accessorySlot?: 'hat' | 'clothes' | 'item';
}

export interface InventoryItem {
  itemId: string;
  quantity: number;
}

export interface VoiceNote {
  id: string;
  word: string;
  createdAt: string;
  durationMs: number;
  mime: string;
  dataUrl: string;
}

export interface AppState {
  familyCode: string;
  childName: string;
  avatar: string;
  stars: number;
  pets: Pet[];
  bank: BankAccount;
  talent: TalentScore;
  talentAssessmentDone: boolean;
  journals: JournalEntry[];
  rewards: RewardItem[];
  weeklyRewardClaim?: WeeklyRewardClaim;
  /** 最近的兑换记录，最新的在最前面 */
  redeemHistory?: RedeemRecord[];
  garden: { plots: GardenPlot[] };
  inventory: InventoryItem[];
  answerRecords: AnswerRecord[];
  voiceNotes: VoiceNote[];
  parentReview: Record<string, 'good' | 'needs_work'>;
  stickers: string[];
  lastBackupDate: string;
  lastVetCheckDate: string;
  /** 宠物状态上次按天结算的日期（YYYY-MM-DD），用于补算漏掉的日子 */
  lastPetTick?: string;
  createdAt: string;
  rev: number;
}
