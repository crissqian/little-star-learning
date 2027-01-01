/* ==========================================================================
 * 星星经济模型（唯一权威来源）
 *
 * 家长定的口径（2026-12-09 重算，不要随意改）：
 *   一周总收入硬顶 620 星，实际目标 ≈ 500 星/周
 *     ├─ 学习 420 星 —— 必须真的做题，有日/科/周三道闸，不能刷
 *     ├─ 副业 100 星 —— 周记 + 花园 + 存款利息（投资，种菜种花种果树）
 *     └─ 家长 100 星 —— 家长奖励、任务、活动（表扬、家务、节日）
 *   一周消耗目标 230–290 星 —— 必须花掉：喂猫、喂水、洗澡、看病、买粮、买衣服
 *
 * 为什么学习单价从 1 星改成 2 星：
 *   每日三格现在给 22 道题（强项 10 + 弱项 6 + 自由 6），一周 7 天都要做。
 *   按 1 星/题 = 22 星/天 = 154 星/周，怎么坚持都够不到 420。
 *   2 星/题 = 44 星/天，44 × 7 = 308 → 现在离 420 还有余量，
 *   多做的题（可汗页、口算、复习轮）也能真的换到星，不再被日额 45 卡住。
 *   「每天做满三格」= 308 星，仍低于周额 420，说明想做就能多做，
 *   但周额一到就收口，不会无限通胀。
 *
 * 三层防刷（同一套只在一处实现，避免规则互相打架）：
 *   1) 分科日额：四科各 40 —— 单科刷不动
 *   2) 递减：当天某科第 13 题起单价 1 星，第 27 题起 0 星
 *      —— 反反复复做简单题，做到第 27 题就没有钱了
 *   3) 口算热身单独计价：1 星/题，每天只有前 8 题给星
 *      —— 纯机械的算术最难防，干脆限量
 *
 * 2026-12-12 家长调整：日额 45→70、分科 24→40、周额 300→420、
 *   总收入 500→620、宠物开销整体上调约 50%（详见文末宠物段）。
 *
 * 注意：这些上限管的是「本周还能赚多少」，不是「账户里能存多少」。
 *   账户余额没有上限，赚到的星星可以一直攒着。
 * ========================================================================== */

/** 每周学习星星上限（识字/阅读/英语/数学合计） */
export const WEEKLY_LEARNING_STAR_CAP = 420;

/** 每日学习星星上限（60 × 7 = 420，保证一周 7 天每天都能拿满不撞周顶） */
export const DAILY_LEARNING_STAR_CAP = 60;

/** 主科目每答对一题给多少星（识字/阅读/英语/数学应用题、数感、搭配） */
export const STAR_VALUE_MAIN = 2;

/** 口算热身每答对一题给多少星（单价更低，因为纯机械） */
export const STAR_VALUE_QUICK = 1;
/**
 * 复习价：已经掌握的题再做时只给 1 星。
 * 复习的价值是「不忘」，不是「挣钱」——不然她会一直刷熟题。
 */
export const STAR_VALUE_REVIEW = 1;

/** 口算热身每天前几题给星（第 6 题起仍可练，但不给星） */
export const QUICK_DAILY_PAID = 8;

/** 当天某科答对第几题起，单价降到 1 星（0 基：第 13 题是 index 12） */
export const DIMINISH_AFTER = 12;

/** 当天某科答对第几题起，不再给星（0 基：第 27 题是 index 26） */
export const STOP_AFTER = 26;

/** 各学科每日上限（20⭐/科，每天至少覆盖 3 科才能拿满 60⭐ 日额） */
export const DAILY_SUBJECT_STAR_CAPS = {
  chinese: 20,
  reading: 20,
  english: 20,
  math: 20,
} as const;

/** 各学科每周上限（120⭐/科，3 科封顶 360⭐，必须覆盖全部 4 科才能拿满 420⭐ 周额） */
export const WEEKLY_SUBJECT_STAR_CAP = 120;

/** 每周「副业」星星上限：周记 + 花园 + 利息 合计 */
export const WEEKLY_SIDE_STAR_CAP = 100;

/** 每周「家长」星星上限：家长奖励、任务、活动 */
export const WEEKLY_PARENT_STAR_CAP = 100;

/**
 * 每周「想一想」星星上限（2026-12-13 家长新增）：
 * 每周只放 2 道没有标准答案的开放题，一道 12 星，家长打「想得妙」再 +3。
 * 这 24 星不进学习 420 池、也不进副业 100 池 —— 它是独立第四池，
 * 目的就是让「想」成为单价最高的商品，而不是和别人抢额度。
 */
export const WEEKLY_THINKING_STAR_CAP = 24;

/** 一道「想一想」给出想法即得的星（不要求答对，只要求真的说了自己的想法） */
export const THINKING_STAR_REWARD = 12;

/** 家长在家长中心打「想得妙」的追加奖励 */
export const THINKING_PARENT_BONUS = 3;

/** 一周最多放几道「想一想」（稀缺才有价格） */
export const THINKING_PER_WEEK = 2;

/** 一周最多能拿几次「想得妙」追加 */
export const WEEKLY_THINKING_BONUS_CAP = THINKING_PARENT_BONUS * THINKING_PER_WEEK;

/** 「每日猜想」单次奖励（开放式，不要求答对，只要求真的说了想法）
 *  2026-12-13 调整：原来每周只发 2 次、每次 10⭐，孩子一周只碰两天；
 *  家长要求「每天做了都有」，于是把单价压低、次数放开到每天 1 次。 */
export const CONJECTURE_STAR_REWARD = 3;

/** 一周最多领几次猜想星星：每天 1 次（7 天） */
export const CONJECTURE_PER_WEEK = 7;

/** 猜想独立小池：3 × 7 */
export const WEEKLY_CONJECTURE_STAR_CAP = CONJECTURE_STAR_REWARD * CONJECTURE_PER_WEEK;

/**
 * 一周总收入硬顶（四个池加起来的天花板，任何来源都不得突破）
 * 620 → 644：加上「想一想」24 星（12 × 2 + 家长追加 6）。
 * 644 → 665：加上「每日猜想」21 星（3 × 7，每天 1 道、每天都有）。
 */
export const WEEKLY_TOTAL_STAR_CAP = 665;

/* ==========================================================================
 * 防套利参数（2026-12-13 家长要求）
 *
 * 现象：同一道题她做过了，重做一遍速度很快、几乎没有思考，却能再领一次星。
 * 于是「快速重刷熟题」成了收益率最高的策略，猜答案只是它的副产品。
 * 处理：同一道题当天第二次答对只给 1 星（半价），第三次起 0 星。
 * ========================================================================== */

/** 同一道题当天第二次答对给几星（半价） */
export const REPEAT_SAME_DAY_STAR = 1;

/**
 * 读题闸门「点得太快」的门槛（秒）。
 * 应用题逐句点完如果不到 3 秒，本题不计星 —— 不是扣星，只是不给。
 */
export const FAST_READ_SECONDS = 3;

/** 副业渠道（用于明细展示） */
export type SideIncomeSource = 'journal' | 'garden' | 'interest' | 'parent';

/**
 * 单次周记**最高**奖励（2026-12-13 改）。
 *
 * 原来只要写完就给 5 星，等于「完成即满分」——写得潦草和写得漂亮一个价。
 * 现在按语文评级发 1–5 星（见 journalStarsForScore），家长可在家长中心改成 1–5。
 */
export const JOURNAL_STAR_MAX = 5;
/** 兼容旧引用：周记封顶 5 星 */
export const JOURNAL_STAR_REWARD = JOURNAL_STAR_MAX;
/** 周记至少要写这么多字才算完成（去掉空格后的字符数） */
export const JOURNAL_MIN_CHARS = 30;

/**
 * 周记评级 → 实发星星（1–5）。
 *
 * 口径（2026-12-13 家长定）：写得最差只能拿 1 星，写得最好 5 星，
 * 不是「完成就给 5 星」。分档按 lib/journalGrading 的百分制分数切：
 *   ≥90 分 → 5 星（S 级）
 *   80–89  → 4 星（A 级上沿）
 *   70–79  → 3 星（A/B 之间）
 *   60–69  → 2 星（B 级）
 *   <60    → 1 星（C 级）
 */
export function journalStarsForScore(score: number): number {
  if (score >= 90) return 5;
  if (score >= 80) return 4;
  if (score >= 70) return 3;
  if (score >= 60) return 2;
  return 1;
}
/**
 * 周记每天只能提交一次（防止「保存—删除—再保存」循环刷星）。
 * 实现不用计数器，而是记 journalSubmittedDate + 副业流水，见 lib/sideIncome.ts。
 */

/** 家长点赞一次口语录音的奖励（走家长池，家长也会被上限约束） */
export const PARENT_PRAISE_STAR_REWARD = 2;

/** 种子的「周收益率」上限：收益 / 成本 不得超过这个倍数 */
export const MAX_SEED_ROI_PER_WEEK = 6;

/* ==========================================================================
 * 宠物开销（必须真的扣星，否则星星没有出口）
 *
 * 两只猫的日常：饥饿每天 +18、口渴每天 +15。
 * 喂一次 −10，所以每只猫每天要喂 2 次、喂水 2 次才压得住。
 *   每只猫每天 = 喂 2 次 × 3 星 + 水 2 次 × 3 星 = 12 星
 *   两只猫 = 24 星/天 ≈ 168 星/周
 * 加上洗澡（每只猫两天一次，4 星）约 28 星/周 → 固定开销 ≈ 196 星/周。
 * 看病 25 星一次；不治病会掉健康，逼着孩子留钱。
 * 买猫粮（5 星 −30）比按按钮（2 星 −10）划算 —— 会算账的孩子会囤粮。
 * ========================================================================== */

/** 快捷喂食一次的星数 */
export const FEED_STAR_COST = 3;
/** 快捷喂水一次的星数 */
export const WATER_STAR_COST = 3;
/** 洗澡一次的星数 */
export const BATH_STAR_COST = 4;
/** 带宠物看病一次的星数 */
export const VET_STAR_COST = 25;

/** 每天每只猫的建议开销（星），用于预算提示 */
export const PET_DAILY_COST_PER_PET =
  FEED_STAR_COST * 2 + WATER_STAR_COST * 2;
/** 一周的宠物固定开销（两只猫，含洗澡分摊） */
export const WEEKLY_PET_COST = Math.round((PET_DAILY_COST_PER_PET * 2 + 2) * 7);

/* ==========================================================================
 * 花园参数
 *
 * 花园是「副业」里最容易失控的地方，所以按周额度反推：
 *   假设孩子每天看两次（早晚各一次），一周约 14 次收获机会；
 *   6 块地全满、且每块地一茬的利润控制在 6 星左右，
 *   一周理论产出 14 × 6 ≈ 84 星；
 *   加上周记 5 星、利息若干，正好卡在 100 以内。
 *
 * 生长周期最短 20 小时：早上种下、当天绝对收不了，必须隔天。
 * 20 小时而不是 12 小时，是因为 12 小时的种子一周能收 14 茬，
 * 一天半就把 100 星的副业额度吃完，剩下五天花园变成摆设；
 * 20 小时一周只有 8 茬，能均匀铺满七天，每天都有盼头。
 * ========================================================================== */

/** 花园最少多少小时成熟（硬下限，任何种子不得低于这个值） */
export const SEED_MIN_GROW_HOURS = 20;

/* ==========================================================================
 * 银行存款
 * ========================================================================== */

/** 定期存款结息周期（天） */
export const INTEREST_PERIOD_DAYS = 30;
/** 定期存款周期利率 */
export const INTEREST_RATE_PER_PERIOD = 0.05;
/** 一周能分到的利息份额上限（防止大额定期一周吃满副业额度） */
export const MAX_WEEKLY_INTEREST_SHARE = 60;

/* ==========================================================================
 * 小工具
 * ========================================================================== */

/** 一周剩余可赚的学习星星 */
export function learningStarsLeft(weekEarned: number): number {
  return Math.max(0, WEEKLY_LEARNING_STAR_CAP - weekEarned);
}

/** 一周剩余可赚的副业星星 */
export function sideStarsLeft(weekEarned: number): number {
  return Math.max(0, WEEKLY_SIDE_STAR_CAP - weekEarned);
}

/** 把「还剩多少额度」变成孩子看得懂的一句话 */
export function quotaHint(left: number): string {
  if (left <= 0) return '本周已经赚满啦，下周再来';
  return `还能赚 ${left} 颗`;
}

export type LearningSubjectKey = 'chinese' | 'reading' | 'english' | 'math';

/* ==========================================================================
 * 子项目日额（2027-01-01 家长定）
 *
 * 每个学科板块今天最多 20⭐，板块里的每个子项目（Tab）再各分一份固定额度，
 * 加起来**正好等于**板块日额 —— 每格拿满 = 板块拿满，孩子一眼就知道
 * 「哪一格还能拿星」，顺便防止只在一个小格里刷。
 *
 * 归属按 itemId 前缀判断（recordAnswer 内自动识别），页面不用改闸门代码。
 * 识别不到的题（澳洲版、零基础启蒙等）不走子项目额度，只受板块日额约束。
 * ========================================================================== */

export interface StarSlotDef {
  /** 子项目 key（同时也是页面上对应 Tab 的 id） */
  key: string;
  label: string;
  /** 今天最多能拿几颗 */
  cap: number;
  /** 属于这一格的 itemId 前缀 */
  prefixes: string[];
  /** 口算热身这类没有 itemId、靠 quick 标记识别的格子 */
  quick?: boolean;
}

/** 拓展阅读的文章 id 前缀（和「短文」共用 r: 前缀，需要再细分） */
const EXTRA_READING_IDS = ['his-', 'ency-', 'classic-', 'weekly-'];

export const DAILY_SLOT_STAR_CAPS: Record<LearningSubjectKey, StarSlotDef[]> = {
  chinese: [
    { key: 'chars', label: '生字', cap: 6, prefixes: ['ch:'] },
    { key: 'confuse', label: '辨字', cap: 4, prefixes: ['cf:'] },
    { key: 'logic', label: '逻辑', cap: 4, prefixes: ['lg:'] },
    { key: 'order', label: '排句子', cap: 6, prefixes: ['ord:'] },
  ],
  reading: [
    { key: 'reading', label: '短文', cap: 6, prefixes: ['r:', 'read:r:'] },
    { key: 'book', label: '课文', cap: 6, prefixes: ['bk:'] },
    {
      key: 'extra',
      label: '拓展阅读',
      cap: 4,
      prefixes: EXTRA_READING_IDS.flatMap((id) => [`r:${id}`, `read:r:${id}`]),
    },
    { key: 'science', label: '科学实验', cap: 4, prefixes: ['sci:'] },
  ],
  english: [
    { key: 'words', label: '单词', cap: 4, prefixes: ['en:'] },
    // 高频词（sw:）与故事题（ph:story:）都归在自然拼读这一格，共用每天 4 颗的上限
    { key: 'phonics', label: '自然拼读', cap: 4, prefixes: ['ph:', 'sw:'] },
    { key: 'sentences', label: '句型跟读', cap: 4, prefixes: ['sent:', 'en_open:'] },
    { key: 'spotfix', label: '句子纠错', cap: 4, prefixes: ['enfix:'] },
    { key: 'spelling', label: '拼写默写', cap: 2, prefixes: ['sp:'] },
    { key: 'typing', label: '打字指法', cap: 2, prefixes: ['ty:'] },
  ],
  math: [
    { key: 'word', label: '应用题', cap: 12, prefixes: ['m:', 'read:m:'] },
    { key: 'quiz', label: '口算热身', cap: QUICK_DAILY_PAID * STAR_VALUE_QUICK, prefixes: [], quick: true },
  ],
};

/** 板块里「只练习、不给星」或「另算星星」的格子，只用于界面说明 */
export const SLOT_NOTES: Record<LearningSubjectKey, { key: string; label: string; note: string }[]> = {
  chinese: [{ key: 'duoyin', label: '多音字', note: '只练习' }],
  reading: [],
  english: [],
  math: [
    { key: 'conjecture', label: '每日猜想', note: `另送 ${CONJECTURE_STAR_REWARD}⭐` },
    { key: 'lab', label: '教具', note: '只练习' },
    { key: 'table', label: '口诀表', note: '只练习' },
  ],
};

/**
 * 一道题属于哪个子项目。最长前缀优先（拓展阅读 r:his- 要赢过短文 r:）。
 * 返回 null = 不受子项目额度约束。
 */
export function slotOf(
  subject: LearningSubjectKey,
  itemId?: string,
  quick?: boolean,
): StarSlotDef | null {
  const slots = DAILY_SLOT_STAR_CAPS[subject];
  if (quick) return slots.find((s) => s.quick) ?? null;
  if (!itemId) return null;
  let best: StarSlotDef | null = null;
  let bestLen = 0;
  for (const s of slots) {
    for (const p of s.prefixes) {
      if (itemId.startsWith(p) && p.length > bestLen) {
        best = s;
        bestLen = p.length;
      }
    }
  }
  return best;
}

/** 子项目流水的存储 key（跨学科唯一） */
export function slotStoreKey(subject: LearningSubjectKey, slotKey: string): string {
  return `${subject}.${slotKey}`;
}

/**
 * 当天某科已经答对 n 题时，这一题的实际单价。
 * n 是「不含本次」的已答对题数（0 基）。
 */
export function unitPriceFor(correctBefore: number): number {
  if (correctBefore >= STOP_AFTER) return 0;
  if (correctBefore >= DIMINISH_AFTER) return 1;
  return STAR_VALUE_MAIN;
}

/**
 * 一道题答对后**实际到账**多少星。
 *
 * 纯函数，所有闸门都集中在这里，方便单测：
 *   1) 单价：主科目递减，口算限量
 *   2) 分科日额：单科不超 20（每天至少覆盖 3 科）
 *   3) 分科周额：单科不超 120（每周必须覆盖 4 科）
 *   4) 日额：全部学习不超 60（7 天不断粮）
 *   5) 周额：一周不超 420
 */
export function planAnswer(p: {
  subject: LearningSubjectKey;
  quick?: boolean;
  /** 今天该科已答对的「非口算」题数（不含本次） */
  slowCorrectBefore: number;
  /** 今天口算已经给过星的题数 */
  quickPaidToday: number;
  /** 今天该科已拿到的星 */
  subjectStarsToday: number;
  /** 本周该科已拿到的星 */
  subjectStarsWeek?: number;
  /** 今天全部学习已拿到的星 */
  dayStarsToday: number;
  /** 本周学习已拿到的星 */
  weekStars: number;
  /** 这道题所属子项目的日额（不传 = 不受子项目约束） */
  slotCap?: number;
  /** 今天这个子项目已拿到的星 */
  slotStarsToday?: number;
}): number {
  let unit: number;
  if (p.quick) {
    unit = p.quickPaidToday < QUICK_DAILY_PAID ? STAR_VALUE_QUICK : 0;
  } else {
    unit = unitPriceFor(p.slowCorrectBefore);
  }
  const capBySubject = DAILY_SUBJECT_STAR_CAPS[p.subject];
  return Math.max(0, Math.min(
    unit,
    capBySubject - p.subjectStarsToday,
    p.slotCap === undefined ? Infinity : p.slotCap - (p.slotStarsToday ?? 0),
    WEEKLY_SUBJECT_STAR_CAP - (p.subjectStarsWeek ?? 0),
    DAILY_LEARNING_STAR_CAP - p.dayStarsToday,
    WEEKLY_LEARNING_STAR_CAP - p.weekStars,
  ));
}
