import type { StarterTopicId } from './starterChinese';

export interface StarterStoryLine {
  zh: string;
  pinyin: string;
  en: string;
}

export interface StarterStoryQuiz {
  qEn: string;
  qZh: string;
  options: { zh: string; pinyin: string; en: string }[];
  answerZh: string;
}

export interface StarterStory {
  id: string;
  topic: StarterTopicId;
  emoji: string;
  titleZh: string;
  titleEn: string;
  focusChars: string[];
  lines: StarterStoryLine[];
  quiz: StarterStoryQuiz;
}

export const STARTER_STORIES: StarterStory[] = [
  {
    id: 'sr-numbers',
    topic: 'numbers',
    emoji: '🔢',
    titleZh: '一二三，看天！',
    titleEn: 'One, Two, Three, Look Up!',
    focusChars: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '看', '天', '日', '月'],
    lines: [
      { zh: '一，二，三，看天！', pinyin: 'Yī, èr, sān, kàn tiān!', en: 'One, two, three, look at the sky!' },
      { zh: '天上有日，也有月。', pinyin: 'Tiān shàng yǒu rì, yě yǒu yuè.', en: 'In the sky there is the sun, and the moon too.' },
      { zh: '四，五，六，看白云。', pinyin: 'Sì, wǔ, liù, kàn bái yún.', en: 'Four, five, six, look at the white clouds.' },
      { zh: '七，八，九，十，小花好大！', pinyin: 'Qī, bā, jiǔ, shí, xiǎo huā hǎo dà!', en: 'Seven, eight, nine, ten — the little flower is so big!' },
    ],
    quiz: {
      qEn: 'What can we see in the sky in this story?',
      qZh: '故事里，天上有什么？',
      options: [
        { zh: '日和月', pinyin: 'rì hé yuè', en: 'Sun & Moon' },
        { zh: '小猫和小狗', pinyin: 'xiǎo māo hé xiǎo gǒu', en: 'Kitten & Puppy' },
        { zh: '米饭', pinyin: 'mǐ fàn', en: 'Rice' },
      ],
      answerZh: '日和月',
    },
  },
  {
    id: 'sr-family',
    topic: 'family',
    emoji: '👨‍👩‍👧',
    titleZh: '我爱我家',
    titleEn: 'I Love My Family',
    focusChars: ['我', '爱', '爸', '妈', '家', '爷', '奶', '哥', '姐', '来', '好', '心'],
    lines: [
      { zh: '我爱爸爸，我爱妈妈。', pinyin: 'Wǒ ài bà ba, wǒ ài mā ma.', en: 'I love Dad, I love Mum.' },
      { zh: '爸爸好，妈妈好。', pinyin: 'Bà ba hǎo, mā ma hǎo.', en: 'Dad is great, Mum is great.' },
      { zh: '爷爷来，奶奶来。', pinyin: 'Yé ye lái, nǎi nai lái.', en: 'Grandpa comes, Grandma comes.' },
      { zh: '哥哥和姐姐在我家。', pinyin: 'Gē ge hé jiě jie zài wǒ jiā.', en: 'Big brother and big sister are at my home.' },
      { zh: '我们一家好开心！', pinyin: 'Wǒ men yī jiā hǎo kāi xīn!', en: 'Our whole family is so happy!' },
    ],
    quiz: {
      qEn: 'Who comes to visit in this story?',
      qZh: '故事里谁来我家了？',
      options: [
        { zh: '爷爷和奶奶', pinyin: 'yé ye hé nǎi nai', en: 'Grandpa & Grandma' },
        { zh: '小牛和小羊', pinyin: 'xiǎo niú hé xiǎo yáng', en: 'Cow & Sheep' },
        { zh: '小鱼', pinyin: 'xiǎo yú', en: 'Little fish' },
      ],
      answerZh: '爷爷和奶奶',
    },
  },
  {
    id: 'sr-nature',
    topic: 'nature',
    emoji: '⛰️',
    titleZh: '大山和小花',
    titleEn: 'Big Mountain & Little Flower',
    focusChars: ['天', '云', '雨', '水', '山', '木', '花', '日', '月', '火'],
    lines: [
      { zh: '天上有白云。', pinyin: 'Tiān shàng yǒu bái yún.', en: 'There are white clouds in the sky.' },
      { zh: '下雨了，水来了！', pinyin: 'Xià yǔ le, shuǐ lái le!', en: 'It is raining — water is here!' },
      { zh: '大山上有木，也有小花。', pinyin: 'Dà shān shàng yǒu mù, yě yǒu xiǎo huā.', en: 'On the big mountain there are trees and little flowers.' },
      { zh: '我看日，我看月。', pinyin: 'Wǒ kàn rì, wǒ kàn yuè.', en: 'I look at the sun, I look at the moon.' },
      { zh: '大火好热，水好凉。', pinyin: 'Dà huǒ hǎo rè, shuǐ hǎo liáng.', en: 'A big fire is hot, and water is cool.' },
    ],
    quiz: {
      qEn: 'What grows on the big mountain (大山)?',
      qZh: '大山上有什么？',
      options: [
        { zh: '木和小花', pinyin: 'mù hé xiǎo huā', en: 'Trees & little flowers' },
        { zh: '鸡蛋', pinyin: 'jī dàn', en: 'Eggs' },
        { zh: '小狗', pinyin: 'xiǎo gǒu', en: 'Puppy' },
      ],
      answerZh: '木和小花',
    },
  },
  {
    id: 'sr-body',
    topic: 'body',
    emoji: '🖐️',
    titleZh: '我的小手',
    titleEn: 'My Little Hands',
    focusChars: ['我', '手', '足', '大', '小', '目', '耳', '口', '心', '看', '听'],
    lines: [
      { zh: '我有小手，我有小足。', pinyin: 'Wǒ yǒu xiǎo shǒu, wǒ yǒu xiǎo zú.', en: 'I have little hands and little feet.' },
      { zh: '大手拉小手。', pinyin: 'Dà shǒu lā xiǎo shǒu.', en: 'Big hand holds little hand.' },
      { zh: '我有目，看大木。', pinyin: 'Wǒ yǒu mù, kàn dà mù.', en: 'I have eyes to look at the big tree.' },
      { zh: '我有耳，听小鸟。', pinyin: 'Wǒ yǒu ěr, tīng xiǎo niǎo.', en: 'I have ears to listen to the little bird.' },
      { zh: '张开口，好开心！', pinyin: 'Zhāng kāi kǒu, hǎo kāi xīn!', en: 'Open your mouth — so happy!' },
    ],
    quiz: {
      qEn: 'What do we use our ears (耳) to listen to?',
      qZh: '故事里，我们用耳朵听什么？',
      options: [
        { zh: '小鸟', pinyin: 'xiǎo niǎo', en: 'Little bird' },
        { zh: '大山', pinyin: 'dà shān', en: 'Big mountain' },
        { zh: '水果', pinyin: 'shuǐ guǒ', en: 'Fruit' },
      ],
      answerZh: '小鸟',
    },
  },
  {
    id: 'sr-animals',
    topic: 'animals',
    emoji: '🐱',
    titleZh: '小猫和小狗',
    titleEn: 'Kitten & Puppy',
    focusChars: ['猫', '狗', '鱼', '米', '牛', '羊', '马', '鸟', '果', '蛋', '吃', '喝'],
    lines: [
      { zh: '小猫爱吃鱼。', pinyin: 'Xiǎo māo ài chī yú.', en: 'The kitten loves eating fish.' },
      { zh: '小狗爱吃米饭。', pinyin: 'Xiǎo gǒu ài chī mǐ fàn.', en: 'The puppy loves eating rice.' },
      { zh: '小牛、小羊和小马来了。', pinyin: 'Xiǎo niú, xiǎo yáng hé xiǎo mǎ lái le.', en: 'The little cow, sheep and pony came over.' },
      { zh: '小鸟爱吃水果。', pinyin: 'Xiǎo niǎo ài chī shuǐ guǒ.', en: 'The little bird loves eating fruit.' },
      { zh: '我吃鸡蛋，我喝牛奶！', pinyin: 'Wǒ chī jī dàn, wǒ hē niú nǎi!', en: 'I eat an egg and drink milk!' },
    ],
    quiz: {
      qEn: 'What does the kitten (小猫) love to eat?',
      qZh: '小猫爱吃什么？',
      options: [
        { zh: '鱼', pinyin: 'yú', en: 'Fish' },
        { zh: '水果', pinyin: 'shuǐ guǒ', en: 'Fruit' },
        { zh: '鸡蛋', pinyin: 'jī dàn', en: 'Egg' },
      ],
      answerZh: '鱼',
    },
  },
  {
    id: 'sr-daily',
    topic: 'daily',
    emoji: '💬',
    titleZh: '今天好开心',
    titleEn: 'A Happy Day',
    focusChars: ['你', '好', '天', '我', '妈', '去', '看', '听', '说', '吃', '喝', '不', '爱', '家'],
    lines: [
      { zh: '你好！今天天气好。', pinyin: 'Nǐ hǎo! Jīn tiān tiān qì hǎo.', en: 'Hello! Today’s weather is nice.' },
      { zh: '我和妈妈去玩。', pinyin: 'Wǒ hé mā ma qù wán.', en: 'Mum and I go out to play.' },
      { zh: '我看小花，我听小鸟说话。', pinyin: 'Wǒ kàn xiǎo huā, wǒ tīng xiǎo niǎo shuō huà.', en: 'I look at little flowers and hear little birds talk.' },
      { zh: '我吃水果，我喝水，不挑食。', pinyin: 'Wǒ chī shuǐ guǒ, wǒ hē shuǐ, bù tiāo shí.', en: 'I eat fruit and drink water — not picky!' },
      { zh: '回家了，我爱妈妈！', pinyin: 'Huí jiā le, wǒ ài mā ma!', en: 'Time to go home — I love Mum!' },
    ],
    quiz: {
      qEn: 'Who did the child go out to play with?',
      qZh: '故事里，“我”和谁一起去玩？',
      options: [
        { zh: '妈妈', pinyin: 'mā ma', en: 'Mum' },
        { zh: '小马', pinyin: 'xiǎo mǎ', en: 'Pony' },
        { zh: '爷爷', pinyin: 'yé ye', en: 'Grandpa' },
      ],
      answerZh: '妈妈',
    },
  },
];
