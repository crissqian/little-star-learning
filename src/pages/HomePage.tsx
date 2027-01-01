import { useState, useEffect } from 'react';
import type { AppState } from '@/types';
import { Card, StarBadge, ProgressBar, StatusTag, getPetStatusTags } from '@/components/ui';
import { PetSVG, getMoodLabel } from '@/components/PetSVG';
import { MascotSVG } from '@/components/MascotSVG';
import { todayStr } from '@/lib/defaultState';
import { getCloudStatus, updateState, isGuestMode } from '@/lib/syncEngine';
import { buildTodayGrid, dayNumber, SUBJECT_PAGE, type GridSubject } from '@/lib/threeGrid';
import { computeWeeklyRhythm, WEEKLY_ACTIVE_GOAL } from '@/lib/rhythmShield';
import { computeBadges } from '@/lib/badges';
import { buildDailyAgentPlan } from '@/lib/learningAgent';
import { speakText } from '@/lib/speech';
import { weeklyThinkingQuestions, thinkingSubmitted, weekThinkingStars } from '@/lib/thinking';
import { THINKING_STAR_REWARD, WEEKLY_THINKING_STAR_CAP, JOURNAL_STAR_MAX } from '@/lib/economy';
import { subjectStarStatus } from '@/lib/useAppState';
import { hasSubmittedJournalToday } from '@/lib/sideIncome';
import { OnboardingTour } from '@/components/OnboardingTour';
import { CelebrationOverlay } from '@/components/CelebrationOverlay';
import { getUiLang, t, isPilotTrack, TRACK_META, trackSubjectLabel, weekdayLabel } from '@/lib/i18n';
import { BookOpen, Languages, ShoppingBag, Flower2, PawPrint, Gift, PiggyBank, Radar, BookText, Calculator, Check, Sparkles, Flame, Award, Lightbulb, Volume2, Eye, HelpCircle, ShieldCheck, BarChart3, Monitor, Play, ChevronDown, ChevronUp } from 'lucide-react';

interface HomePageProps {
  state: AppState;
  navigate: (page: string) => void;
  onOpenParent?: () => void;
}

export function HomePage({ state, navigate, onOpenParent }: HomePageProps) {
  const lang = getUiLang(state);
  const track = state.learningTrack ?? 'cn_g2';
  const pilotTrack = isPilotTrack(track);
  const [selectedPet, setSelectedPet] = useState(0);
  const [freeOpen, setFreeOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showTour, setShowTour] = useState(() => {
    try {
      const done = localStorage.getItem(`lsl_onboarding_done_${state.familyCode}`) === '1';
      return !done && state.answerRecords.length === 0 && !state.todayGrid?.free;
    } catch {
      return false;
    }
  });
  const pet = state.pets[selectedPet];
  const cloud = getCloudStatus();
  const bankTotal = (state.bank.checking || 0) + (state.bank.fixed || 0);
  const grandTotal = state.stars + bankTotal;
  const today = todayStr();
  const grid = buildTodayGrid(state, today);
  const rhythm = computeWeeklyRhythm(state, today);
  const agentPlan = buildDailyAgentPlan(state, today);
  const guestMode = isGuestMode(state.familyCode);

  // 今日三格首次全通关：0 延迟本地触发庆祝礼花与音效（每天仅自动弹一次）
  useEffect(() => {
    if (!grid.allDone) return;
    const key = `lsl_celebrated_${state.familyCode}_${today}`;
    try {
      if (localStorage.getItem(key) !== '1') {
        localStorage.setItem(key, '1');
        setShowCelebration(true);
      }
    } catch {
      setShowCelebration(true);
    }
  }, [grid.allDone, state.familyCode, today]);

  const doneGridCount =
    (grid.strong.finished ? 1 : 0) +
    (grid.weak.finished ? 1 : 0) +
    (grid.free?.finished ? 1 : 0);
  // 想一想：每周两道，单价最高的一小块
  const thinkQuestions = weeklyThinkingQuestions();
  const thinkDone = thinkQuestions.filter((q) => thinkingSubmitted(state, q.id)).length;
  const thinkLeft = thinkQuestions.length - thinkDone;
  const thinkStars = weekThinkingStars(state);
  const badges = computeBadges(state);
  const unlockedBadges = badges.filter((b) => b.current >= b.target).length;

  const chooseFree = (s: GridSubject) => {
    updateState((draft) => {
      draft.todayGrid = { date: today, free: s };
    });
    setFreeOpen(false);
    navigate(SUBJECT_PAGE[s]);
  };

  const mascotTip = grid.allDone
    ? lang === 'en'
      ? 'Great job! All three missions are done — go take care of your cats or visit the shop for rewards!'
      : '太棒啦！今天的三格任务全通关，去照顾猫咪或逛商城领奖励吧！'
    : !grid.strong.finished
      ? lang === 'en'
        ? `Start with your strongest subject「${trackSubjectLabel(lang, track, grid.strong.subject)}」for an easy warm-up and stars!`
        : `先从最拿手的「${trackSubjectLabel(lang, track, grid.strong.subject)}」开局，轻松热身拿星星！`
      : !grid.weak.finished
        ? lang === 'en'
          ? `Warm-up done! Now take on「${trackSubjectLabel(lang, track, grid.weak.subject)}」and patch that gap!`
          : `热身成功！再来挑战「${trackSubjectLabel(lang, track, grid.weak.subject)}」，把小漏洞补牢！`
        : grid.freeChosen
          ? lang === 'en'
            ? `Last one:「${trackSubjectLabel(lang, track, grid.freeChosen)}」— finish today's missions!`
            : `最后一格「${trackSubjectLabel(lang, track, grid.freeChosen)}」，冲刺今天通关！`
          : lang === 'en'
            ? 'Two done! For the last one, pick whichever subject you feel like!'
            : '前两格都完成啦！最后一格由你自己挑想玩的科目！';

  const chosenFreeSubject = grid.freeChosen;
  const nextStepCta = grid.allDone
    ? {
        label: lang === 'en' ? 'All done! Visit your cats' : '今日全通关！去照顾猫咪',
        onClick: () => navigate('pethospital'),
      }
    : !grid.strong.finished
      ? {
          label: lang === 'en'
            ? `Start Step 1: ${trackSubjectLabel(lang, track, grid.strong.subject)}`
            : `开始第 1 步：${trackSubjectLabel(lang, track, grid.strong.subject)}`,
          onClick: () => navigate(SUBJECT_PAGE[grid.strong.subject]),
        }
      : !grid.weak.finished
        ? {
            label: lang === 'en'
              ? `Continue Step 2: ${trackSubjectLabel(lang, track, grid.weak.subject)}`
              : `继续第 2 步：${trackSubjectLabel(lang, track, grid.weak.subject)}`,
            onClick: () => navigate(SUBJECT_PAGE[grid.weak.subject]),
          }
        : chosenFreeSubject
          ? {
              label: lang === 'en'
                ? `Finish Step 3: ${trackSubjectLabel(lang, track, chosenFreeSubject)}`
                : `冲刺第 3 步：${trackSubjectLabel(lang, track, chosenFreeSubject)}`,
              onClick: () => navigate(SUBJECT_PAGE[chosenFreeSubject]),
            }
          : {
              label: lang === 'en' ? 'Pick Step 3 subject' : '自选第 3 步科目',
              onClick: () => setFreeOpen(true),
            };

  const coreSubjects = [
    { icon: BookOpen, label: track === 'au_naplan_y3' ? trackSubjectLabel(lang, track, 'chinese') : t(lang, 'subj.literacy'), page: 'literacy', bg: 'bg-[#1CB0F6]', border: 'border-[#118BC6]' },
    { icon: BookText, label: track === 'au_naplan_y3' ? trackSubjectLabel(lang, track, 'reading') : t(lang, 'subj.reading'), page: 'reading', bg: 'bg-[#58CC02]', border: 'border-[#46A302]' },
    ...(track === 'overseas_zh0'
      ? []
      : [
          { icon: Languages, label: track === 'au_naplan_y3' ? trackSubjectLabel(lang, track, 'english') : t(lang, 'subj.english'), page: 'english', bg: 'bg-[#FF9600]', border: 'border-[#D97E00]' },
          { icon: Calculator, label: track === 'au_naplan_y3' ? trackSubjectLabel(lang, track, 'math') : t(lang, 'subj.math'), page: 'math', bg: 'bg-[#CE82FF]', border: 'border-[#A855F7]' },
        ]),
    { icon: BookText, label: t(lang, 'nav.journal'), page: 'journal', bg: 'bg-[#0D9488]', border: 'border-[#0F766E]' },
  ];

  const islandActions = [
    { icon: Flower2, label: t(lang, 'quick.garden'), page: 'garden', color: 'bg-[#E9F9DB] text-[#3B8C00]' },
    { icon: PawPrint, label: t(lang, 'quick.pet'), page: 'pethospital', color: 'bg-[#FFE4EE] text-[#DB2777]' },
    { icon: ShoppingBag, label: t(lang, 'quick.shop'), page: 'shop', color: 'bg-[#E0E7FF] text-[#4338CA]' },
    { icon: Gift, label: t(lang, 'quick.rewards'), page: 'rewards', color: 'bg-[#FFE5E5] text-[#DC2626]' },
    { icon: PiggyBank, label: t(lang, 'quick.bank'), page: 'bank', color: 'bg-[#FFF5CC] text-[#B87300]' },
    { icon: Radar, label: t(lang, 'quick.talent'), page: 'talent', color: 'bg-[#F3E8FF] text-[#7E22CE]' },
  ];

  return (
    <div className="space-y-4">
      {/* 试点轨道占位横幅：不编造假题库，只说明现状并给出切换入口 */}
      {pilotTrack && (
        <Card className="p-4 bg-gradient-to-r from-[#FFF8E6] to-[#F3FCE8] border-2 border-[#FFD98A] space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFC800]/25 text-[#9A5B00] border border-[#FFD98A]">
              <Sparkles size={11} /> {t(lang, 'home.trialBadge')}
            </span>
            <span className="text-xs font-extrabold text-slate-600">
              {lang === 'en' ? TRACK_META[track].labelEn : TRACK_META[track].labelZh}
            </span>
          </div>
          <div className="font-black text-slate-800 text-sm">{t(lang, 'home.trialTitle')}</div>
          <div className="text-xs font-medium text-slate-600 leading-relaxed">{t(lang, 'home.trialDesc')}</div>
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="w-full py-2 rounded-2xl bg-white border-2 border-[#FFD98A] text-[#9A5B00] text-xs font-extrabold active:translate-y-[1px]"
          >
            {t(lang, 'home.trialBtn')}
          </button>
        </Card>
      )}
      {/* Top bar: child info + grandTotal (手头 + 银行) */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-2xl bg-white border-2 border-slate-200 shadow-[0_2px_0_0_rgba(226,232,240,0.95)] flex items-center justify-center text-2xl">
            {state.avatar}
          </div>
          <div>
            <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
              <span>{state.childName}</span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFF3D6] text-[#D97706] border border-[#FDE68A]">
                <Flame size={12} className="fill-[#FF9600] text-[#FF9600]" />
                {t(lang, 'home.day', { n: dayNumber(state, today) })}
              </span>
              <button
                onClick={() => navigate('profile')}
                className="inline-flex items-center gap-0.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB]"
              >
                <Award size={11} /> {unlockedBadges}/{badges.length}
              </button>
              {onOpenParent && (
                <button
                  onClick={onOpenParent}
                  className="inline-flex items-center gap-0.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 active:scale-95 transition-transform"
                  title={t(lang, 'home.parentReportTip')}
                >
                  <BarChart3 size={11} /> {t(lang, 'home.parentReport')}
                </button>
              )}
            </div>
            <div className="text-xs text-slate-400">
              {guestMode ? t(lang, 'home.guestMode') : t(lang, 'home.familyCode', { code: state.familyCode })}
            </div>
            {!cloud.ok && !guestMode && (
              <div className="text-[11px] text-amber-600 mt-0.5 font-medium">{t(lang, 'home.cloudOff')}</div>
            )}
          </div>
        </div>
        <div className="text-right">
          <StarBadge amount={grandTotal} size="lg" />
          <div className="text-[11px] font-bold text-slate-400 mt-1">
            {t(lang, 'home.walletBank', { a: state.stars, b: bankTotal })}
          </div>
        </div>
      </div>

      {guestMode && (
        <Card className="p-3 bg-gradient-to-r from-[#FFF8DB] to-[#FFFDF5] border-[#FDE68A] flex items-center justify-between gap-3">
          <div className="text-xs font-bold text-amber-900 leading-snug">
            {agentPlan.memory.todayTotal >= 3
              ? t(lang, 'home.guestTip1', { n: state.stars })
              : t(lang, 'home.guestTip2')}
          </div>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('lsl:open-auth'))}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-[#58CC02] border-b-2 border-[#46A302] text-white text-xs font-extrabold active:translate-y-[1px]"
          >
            {t(lang, 'home.bindEmail')}
          </button>
        </Card>
      )}

      {/* Duolingo-style mascot greeting banner -> 个人学习 Agent 核心面板 */}
      <Card className="p-3.5 bg-gradient-to-r from-[#E9F9DB] via-white to-[#E5F7FF] border-[#C5EFA0]">
        <div className="flex items-center gap-3">
          <MascotSVG
            mood={grid.allDone ? 'celebrate' : 'cheer'}
            size={78}
            className="animate-mascot-float shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
              <span className="text-xs font-extrabold text-[#3B8C00] inline-flex items-center gap-1">
                <Sparkles size={13} /> {t(lang, 'home.agentName')}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowTour(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200 active:scale-95 transition-transform"
                  title={t(lang, 'home.tourTip')}
                >
                  <HelpCircle size={12} /> {t(lang, 'home.tour')}
                </button>
                <button
                  onClick={() => void speakText(agentPlan.voiceBriefing, { lang: 'zh' })}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-[#118BC6] border border-[#9ADCFB] active:scale-95 transition-transform"
                  title={t(lang, 'home.listenTip')}
                >
                  <Volume2 size={12} /> {t(lang, 'home.listen')}
                </button>
                <span className="text-[11px] font-extrabold text-[#118BC6] bg-[#DDF4FF] px-2 py-0.5 rounded-full">
                  {t(lang, 'home.todayDone', { n: doneGridCount })}
                </span>
              </div>
            </div>
            <div className="text-sm font-bold text-slate-700 leading-snug">{mascotTip}</div>
            {agentPlan.memory.eyeCareAlert && (
              <div className="mt-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                  <Eye size={11} /> {t(lang, 'home.eyeAlert')}
                </span>
              </div>
            )}
            <div className="mt-2">
              <ProgressBar value={doneGridCount} max={3} color="green" />
            </div>
          </div>
        </div>

        {/* 首页唯一主行动按钮：新家长和孩子打开只需点这里 */}
        <button
          type="button"
          onClick={nextStepCta.onClick}
          className="mt-3 w-full py-3 px-4 rounded-2xl bg-[#58CC02] hover:bg-[#4EB802] border-b-4 border-[#46A302] active:border-b-2 active:translate-y-[1px] text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
        >
          <Play size={16} className="fill-white" />
          {nextStepCta.label}
        </button>

        {/* 本周温和学习节奏 & 休息护盾（每周目标 ≥3 天，自动允许 2 天休息不断档） */}
        <div className="mt-3 pt-2.5 border-t border-emerald-200/70 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            {rhythm.days.map((d) => {
              const cls =
                d.status === 'active'
                  ? 'bg-[#58CC02] text-white border-[#46A302]'
                  : d.status === 'shield'
                    ? 'bg-[#E5F7FF] text-[#0E74A6] border-[#9ADCFB]'
                    : d.status === 'today'
                      ? 'bg-white text-slate-700 border-[#1CB0F6] ring-2 ring-[#DDF4FF]'
                      : 'bg-white/70 text-slate-400 border-slate-200';
              const wd = weekdayLabel(lang, d.label);
              return (
                <span
                  key={d.date}
                  title={
                    d.status === 'active'
                      ? t(lang, 'home.dayTipActive', { l: wd })
                      : d.status === 'shield'
                        ? t(lang, 'home.dayTipShield', { l: wd })
                        : d.status === 'today'
                          ? t(lang, 'home.dayTipToday', { l: wd })
                          : t(lang, 'home.dayTip', { l: wd })
                  }
                  className={`w-6 h-6 rounded-full border text-[11px] font-extrabold inline-flex items-center justify-center ${cls}`}
                >
                  {d.status === 'shield' ? '🛡' : wd}
                </span>
              );
            })}
          </div>
          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600">
            <ShieldCheck size={13} className="text-[#1CB0F6] shrink-0" />
            <span>
              {t(lang, 'home.weekDays', {
                a: rhythm.activeDaysThisWeek,
                b: WEEKLY_ACTIVE_GOAL,
                done: rhythm.weeklyGoalReached ? t(lang, 'home.weekGoalMet') : '',
                r: rhythm.shieldsRemaining,
              })}
            </span>
          </div>
        </div>
      </Card>

      {/* 今天的三格：强项打头（决定她今天来不来），弱项写清理由，自由格留出口 */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="font-extrabold text-slate-800">{t(lang, 'home.threeTitle')}</span>
          <span className="text-xs font-bold text-slate-400">{t(lang, 'home.threeSub')}</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {/* ① 强项格 */}
          <button
            onClick={() => navigate(SUBJECT_PAGE[grid.strong.subject])}
            className={`rounded-2xl px-2 py-3 text-center transition-all active:translate-y-[2px] ${
              grid.strong.finished
                ? 'bg-slate-100 border-2 border-slate-200 text-slate-400'
                : 'bg-[#FF8FB1] text-white border-2 border-[#F06C95] border-b-4 border-b-[#DB527D] active:border-b-2'
            }`}
          >
            <div className="text-[10px] font-extrabold opacity-90 mb-0.5">{t(lang, 'home.slot1')}</div>
            <div className="text-sm font-black truncate">
              {grid.strong.finished && <Check size={13} className="inline mr-0.5" />}
              {trackSubjectLabel(lang, track, grid.strong.subject)}
            </div>
            <div className="text-[11px] font-bold mt-1 opacity-95">
              {grid.strong.finished ? t(lang, 'home.done') : t(lang, 'home.qCount', { n: grid.strong.count })}
            </div>
            <div className="text-[11px] opacity-85">
              {grid.strong.finished
                ? t(lang, 'home.didCount', { n: grid.strong.done })
                : t(lang, 'home.leftCount', { n: Math.max(1, grid.strong.count - grid.strong.done) })}
            </div>
          </button>

          {/* ② 弱项格 */}
          <button
            onClick={() => navigate(SUBJECT_PAGE[grid.weak.subject])}
            className={`rounded-2xl px-2 py-3 text-center transition-all active:translate-y-[2px] ${
              grid.weak.finished
                ? 'bg-slate-100 border-2 border-slate-200 text-slate-400'
                : 'bg-[#FFF8DB] border-2 border-[#FFD43B] border-b-4 border-b-[#F0B400] text-[#9A5B00] active:border-b-2'
            }`}
          >
            <div className="text-[10px] font-extrabold opacity-80 mb-0.5">{t(lang, 'home.slot2')}</div>
            <div className="text-sm font-black truncate">
              {grid.weak.finished && <Check size={13} className="inline mr-0.5" />}
              {trackSubjectLabel(lang, track, grid.weak.subject)}
            </div>
            <div className="text-[11px] font-bold mt-1">
              {grid.weak.finished ? t(lang, 'home.done') : t(lang, 'home.qCount', { n: grid.weak.count })}
            </div>
            <div className="text-[11px] opacity-80">
              {grid.weak.finished
                ? t(lang, 'home.didCount', { n: grid.weak.done })
                : grid.weak.accPct !== null
                  ? grid.weak.reason === 'low-acc'
                    ? lang === 'en' ? `Last ${grid.weak.accPct}%` : `上次 ${grid.weak.accPct}%`
                    : lang === 'en' ? `Review ${grid.weak.accPct}%` : `巩固 ${grid.weak.accPct}%`
                  : lang === 'en' ? 'Review once first' : '先复习一遍'}
            </div>
          </button>

          {/* ③ 自由格 */}
          <button
            onClick={() => {
              if (grid.freeChosen) navigate(SUBJECT_PAGE[grid.freeChosen]);
              else setFreeOpen((v) => !v);
            }}
            className={`rounded-2xl px-2 py-3 text-center transition-all active:translate-y-[2px] ${
              grid.free?.finished
                ? 'bg-slate-100 border-2 border-slate-200 text-slate-400'
                : grid.freeChosen
                  ? 'bg-[#E5F7FF] border-2 border-[#64CCF9] border-b-4 border-b-[#1CB0F6] text-[#0E74A6] active:border-b-2'
                  : 'bg-white border-2 border-slate-200 border-b-4 border-b-slate-300 text-slate-700 active:border-b-2'
            }`}
          >
            <div className="text-[10px] font-extrabold opacity-75 mb-0.5">{t(lang, 'home.slot3')}</div>
            <div className="text-sm font-black truncate">
              {grid.free?.finished && <Check size={13} className="inline mr-0.5" />}
              {grid.freeChosen ? trackSubjectLabel(lang, track, grid.freeChosen) : t(lang, 'home.pick')}
            </div>
            <div className="text-[11px] font-bold mt-1">
              {grid.free?.finished
                ? t(lang, 'home.done')
                : grid.free
                  ? t(lang, 'home.qCount', { n: grid.free.count })
                  : t(lang, 'home.pickOne', { n: grid.freeCandidates.length })}
            </div>
            <div className="text-[11px] opacity-80">
              {grid.free?.finished
                ? t(lang, 'home.didCount', { n: grid.free.done })
                : grid.freeChosen
                  ? t(lang, 'home.tapIn')
                  : t(lang, 'home.selfDecide')}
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
                className="flex-1 py-2.5 rounded-2xl bg-[#E5F7FF] text-[#118BC6] text-sm font-extrabold border-2 border-[#84D8FF] border-b-4 border-b-[#1CB0F6] active:translate-y-[1px]"
              >
                {t(lang, 'home.doSubject', { s: trackSubjectLabel(lang, track, s) })}
              </button>
            ))}
          </div>
        )}

        {grid.allDone && (
          <button
            onClick={() => setShowCelebration(true)}
            className="mt-3 w-full text-center text-sm font-extrabold text-[#3B8C00] bg-[#E9F9DB] hover:bg-[#DCF5C6] border border-[#B6EC8B] rounded-2xl py-2 tactile-press"
          >
            {t(lang, 'home.allDoneBtn')}
          </button>
        )}
      </Card>

      {/* 想一想：每周还有未做题时才在首页露出，减少视觉干扰 */}
      {thinkLeft > 0 && (
        <Card
          onClick={() => navigate('think')}
          className="p-3.5 bg-gradient-to-r from-[#FFF8E6] to-[#FFF1D6] border-2 border-[#FFD98A] border-b-4 border-b-[#FFC800] active:border-b-2 active:translate-y-[2px]"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFC800] text-[#7A4400] flex items-center justify-center shrink-0">
              <Lightbulb size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-black text-slate-800 text-sm">{t(lang, 'home.thinkTitle')}</div>
              <div className="text-[11px] font-bold text-[#B87300]">
                {t(lang, 'home.thinkLeft', { n: thinkLeft, s: THINKING_STAR_REWARD })}
              </div>
            </div>
            <div className="text-xs font-extrabold text-[#B87300] shrink-0">
              {t(lang, 'home.goThink')}
            </div>
          </div>
        </Card>
      )}

      {/* Australia NAPLAN Online iPad Mock Test Entry */}
      {track === 'au_naplan_y3' && (
        <button
          type="button"
          onClick={() => navigate('au_mock')}
          className="w-full text-left rounded-2xl p-4 bg-gradient-to-r from-slate-900 via-sky-900 to-indigo-900 text-white border-b-4 border-slate-950 active:translate-y-[1px] transition-all shadow-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/25 border border-sky-300/40 flex items-center justify-center shrink-0">
              <Monitor size={22} className="text-sky-200" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-black">
                  {lang === 'en' ? 'NAPLAN Online Mock Test' : 'NAPLAN iPad 机考模拟'}
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-900">
                  {lang === 'en' ? 'iPad Exam Mode' : '机考实战'}
                </span>
              </div>
              <div className="text-xs text-sky-100/90 mt-0.5">
                {lang === 'en'
                  ? 'Split-screen Reading · Typing Spelling · Flag & Timer · 15-min Mini Mock'
                  : '左右分屏阅读 · 键盘拼写 · 标旗跳题与倒计时 · 15 分钟轻模考'}
              </div>
            </div>
          </div>
          <span className="shrink-0 text-xs font-black bg-white/15 px-3 py-1.5 rounded-xl">
            {lang === 'en' ? 'Start →' : '进入 →'}
          </span>
        </button>
      )}

      {/* Pet display */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-b from-[#E8F8FF] via-[#F7FCFF] to-white p-4">
          <div className="flex items-center justify-center mb-2">
            <PetSVG pet={pet} size={172} />
          </div>
          <div className="text-center">
            <div className="font-extrabold text-lg text-slate-800">{pet.name}</div>
            <div className="text-xs font-bold text-slate-500 mb-2">{getMoodLabel(pet, lang)}</div>
            <div className="flex justify-center gap-1.5 flex-wrap">
              {getPetStatusTags(pet, lang).map((tag, i) => (
                <StatusTag key={i} status={tag.status} text={tag.text} />
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <ProgressBar value={100 - pet.hunger} label={t(lang, 'pet.barFull')} color="yellow" />
          <ProgressBar value={100 - pet.thirst} label={t(lang, 'pet.barWater')} color="sky" />
          <ProgressBar value={pet.health} label={t(lang, 'pet.barHealth')} color="green" />
          <ProgressBar value={pet.happiness} label={t(lang, 'pet.barHappy')} color="yellow" />
        </div>
        {/* Pet selector */}
        {state.pets.length > 1 && (
          <div className="flex justify-center gap-2 pb-4">
            {state.pets.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setSelectedPet(i)}
                className={`px-4 py-1.5 rounded-full text-sm font-extrabold transition-all ${
                  selectedPet === i
                    ? 'bg-[#1CB0F6] text-white border-b-2 border-[#118BC6]'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* 折叠抽屉：自由选科、小岛生活与今日明细（默认收起，避免首页入口重复） */}
      <Card className="p-3.5">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div>
            <div className="font-extrabold text-sm text-slate-700">
              {lang === 'en' ? 'More subjects & island life' : '更多科目与小岛玩法'}
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              {lang === 'en'
                ? 'Subjects & Studio · Garden · Shop · Bank · Stats'
                : '自由选科（含演播厅）· 花园 · 商城 · 小金库 · 奖励 · 今日明细'}
            </div>
          </div>
          <span className="p-1.5 rounded-xl bg-slate-100 text-slate-500 shrink-0">
            {moreOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </span>
        </button>

        {moreOpen && (
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-4">
            {/* 自由选科 */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-500">
                {lang === 'en' ? 'Subjects' : '自由选科'}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {coreSubjects.map((sub) => {
                  const Icon = sub.icon;
                  const starLeft = starsLeftForPage(state, sub.page);
                  return (
                    <button
                      key={sub.page}
                      onClick={() => navigate(sub.page)}
                      className={`${sub.bg} ${sub.border} text-white rounded-2xl p-2.5 border-b-4 active:border-b-2 active:translate-y-[2px] flex flex-col items-center gap-1 transition-all shadow-sm`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                        <Icon size={20} />
                      </div>
                      <span className="text-xs font-extrabold whitespace-nowrap">{sub.label}</span>
                      {starLeft && (
                        <span className="text-[10px] font-extrabold bg-white/25 rounded-full px-1.5 py-0.5 whitespace-nowrap">
                          {starLeft.left > 0
                            ? (lang === 'en' ? `${starLeft.left}/${starLeft.cap}⭐ left` : `还有 ${starLeft.left}/${starLeft.cap}⭐`)
                            : (lang === 'en' ? 'Full ✓' : '今天拿满 ✓')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 小岛生活 */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-500">
                {lang === 'en' ? 'Island Life' : '小岛乐园'}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {islandActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.page}
                      type="button"
                      onClick={() => navigate(action.page)}
                      className="p-2 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white flex flex-col items-center gap-1 transition-colors"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${action.color}`}>
                        <Icon size={18} />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">{action.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 想一想（若本周已完成，放这里查看） */}
            {thinkLeft === 0 && (
              <button
                type="button"
                onClick={() => navigate('think')}
                className="w-full p-3 rounded-2xl bg-[#FFF8E6] border border-[#FFD98A] flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <Lightbulb size={18} className="text-[#B87300]" />
                  <div>
                    <div className="text-xs font-black text-slate-800">{t(lang, 'home.thinkTitle')}</div>
                    <div className="text-[11px] font-bold text-[#B87300]">
                      {t(lang, 'home.thinkDone', { a: thinkStars, b: WEEKLY_THINKING_STAR_CAP })}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#B87300]">{t(lang, 'home.lookThink')}</span>
              </button>
            )}

            {/* 今日明细 + 记忆统计 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-500">
                <span>{t(lang, 'home.todayStats')}</span>
                <span className="text-emerald-700">
                  {t(lang, 'home.mastered', { n: agentPlan.memory.masteredCount })} · {t(lang, 'home.toReview', { n: agentPlan.memory.wrongCount })}
                </span>
              </div>
              {(() => {
                const rec = state.answerRecords.find((r) => r.date === today);
                if (!rec) return <div className="text-xs font-medium text-slate-400">{t(lang, 'home.noStats')}</div>;
                return (
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-[#E9F9DB] border border-[#B6EC8B] rounded-2xl py-2">
                      <div className="text-base font-black text-[#3B8C00]">{rec.correct}</div>
                      <div className="text-[11px] font-bold text-slate-500">{t(lang, 'home.statRight')}</div>
                    </div>
                    <div className="bg-[#FFE5E5] border border-[#FFB3B3] rounded-2xl py-2">
                      <div className="text-base font-black text-[#D63636]">{rec.wrong}</div>
                      <div className="text-[11px] font-bold text-slate-500">{t(lang, 'home.statWrong')}</div>
                    </div>
                    <div className="bg-[#FFF5CC] border border-[#FFE066] rounded-2xl py-2">
                      <div className="text-base font-black text-[#B87300]">+{rec.starsEarned}</div>
                      <div className="text-[11px] font-bold text-slate-500">{t(lang, 'home.statEarn')}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl py-2">
                      <div className="text-base font-black text-slate-600">-{rec.starsLost}</div>
                      <div className="text-[11px] font-bold text-slate-500">{t(lang, 'home.statLose')}</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </Card>

      <CelebrationOverlay
        open={showCelebration}
        childName={state.childName}
        activeDaysThisWeek={rhythm.activeDaysThisWeek}
        onClose={() => setShowCelebration(false)}
        onGoPet={() => {
          setShowCelebration(false);
          navigate('pethospital');
        }}
      />

      {showTour && (
        <OnboardingTour
          childName={state.childName}
          onFinish={(startFirst) => {
            try {
              localStorage.setItem(`lsl_onboarding_done_${state.familyCode}`, '1');
            } catch {
              // ignore storage error
            }
            setShowTour(false);
            if (startFirst && agentPlan.missions[0]) {
              navigate(agentPlan.missions[0].targetPage);
            }
          }}
        />
      )}
    </div>
  );
}

/** 首页选科按钮上的「今天这个板块还剩几颗星」（周记只看今天交没交） */
function starsLeftForPage(state: AppState, page: string): { left: number; cap: number } | null {
  const subjectByPage: Record<string, 'chinese' | 'reading' | 'english' | 'math'> = {
    literacy: 'chinese',
    reading: 'reading',
    english: 'english',
    math: 'math',
  };
  const subject = subjectByPage[page];
  if (subject) {
    const s = subjectStarStatus(state, subject);
    return { left: s.remaining, cap: s.cap };
  }
  if (page === 'journal') {
    return { left: hasSubmittedJournalToday(state) ? 0 : JOURNAL_STAR_MAX, cap: JOURNAL_STAR_MAX };
  }
  return null;
}
