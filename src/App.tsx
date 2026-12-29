import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useAppState } from '@/lib/useAppState';
import { getStoredFamilyCode, setStoredFamilyCode, hasConflict, clearConflict, getInitError } from '@/lib/syncEngine';
import { captureRefParam } from '@/lib/analytics';
import { primeVoices } from '@/lib/speech';
import { isValidFamilyCode } from '@/lib/supabaseClient';
import { AuthEntry } from '@/components/AuthEntry';
import { HomePage } from '@/pages/HomePage';
import { getUiLang, t, trackSubtitle, trackNavLabel, type I18nKey } from '@/lib/i18n';
import type { UiLang } from '@/types';

const LiteracyPage = lazy(() => import('@/pages/LiteracyPage').then((m) => ({ default: m.LiteracyPage })));
const ReadingPage = lazy(() => import('@/pages/ReadingPage').then((m) => ({ default: m.ReadingPage })));
const EnglishPage = lazy(() => import('@/pages/EnglishPage').then((m) => ({ default: m.EnglishPage })));
const ShopPage = lazy(() => import('@/pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const GardenPage = lazy(() => import('@/pages/GardenPage').then((m) => ({ default: m.GardenPage })));
const PetHospitalPage = lazy(() => import('@/pages/PetHospitalPage').then((m) => ({ default: m.PetHospitalPage })));
const RewardsPage = lazy(() => import('@/pages/RewardsPage').then((m) => ({ default: m.RewardsPage })));
const BankPage = lazy(() => import('@/pages/BankPage').then((m) => ({ default: m.BankPage })));
const TalentPage = lazy(() => import('@/pages/TalentPage').then((m) => ({ default: m.TalentPage })));
const JournalPage = lazy(() => import('@/pages/JournalPage').then((m) => ({ default: m.JournalPage })));
const MathPage = lazy(() => import('@/pages/MathPage').then((m) => ({ default: m.MathPage })));
const AuLanguagePage = lazy(() => import('@/pages/au/AuLanguagePage').then((m) => ({ default: m.AuLanguagePage })));
const AuReadingPage = lazy(() => import('@/pages/au/AuReadingPage').then((m) => ({ default: m.AuReadingPage })));
const AuWritingPage = lazy(() => import('@/pages/au/AuWritingPage').then((m) => ({ default: m.AuWritingPage })));
const AuNumeracyPage = lazy(() => import('@/pages/au/AuNumeracyPage').then((m) => ({ default: m.AuNumeracyPage })));
const AuMockTestPage = lazy(() => import('@/pages/au/AuMockTestPage').then((m) => ({ default: m.AuMockTestPage })));
const StarterReadingView = lazy(() => import('@/components/StarterReadingView').then((m) => ({ default: m.StarterReadingView })));
const ParentPage = lazy(() => import('@/pages/ParentPage').then((m) => ({ default: m.ParentPage })));
const ThinkingPage = lazy(() => import('@/pages/ThinkingPage').then((m) => ({ default: m.ThinkingPage })));

const PageFallback = ({ lang }: { lang: UiLang }) => (
  <div className="py-16 text-center text-sm font-bold text-slate-400">{t(lang, 'fallback.loading')}</div>
);
import { Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { Home, BookOpen, BookText, Languages, ShoppingBag, User, Flower2, PawPrint, Gift, PiggyBank, Radar, Calculator, AlertCircle, X, Eye, Monitor, ChevronDown, ChevronUp } from 'lucide-react';

type Page =
  | 'home' | 'literacy' | 'reading' | 'english' | 'math' | 'au_mock' | 'shop' | 'profile'
  | 'garden' | 'pethospital' | 'rewards' | 'bank' | 'talent' | 'journal'
  | 'parent' | 'think';

const learnNavItems: { id: Page; labelKey: I18nKey; icon: typeof Home }[] = [
  { id: 'home', labelKey: 'nav.home', icon: Home },
  { id: 'literacy', labelKey: 'nav.literacy', icon: BookOpen },
  { id: 'reading', labelKey: 'nav.reading', icon: BookText },
  { id: 'english', labelKey: 'nav.english', icon: Languages },
  { id: 'math', labelKey: 'nav.math', icon: Calculator },
  { id: 'journal', labelKey: 'nav.journal', icon: BookText },
];

const islandNavItems: { id: Page; labelKey: I18nKey; icon: typeof Home }[] = [
  { id: 'pethospital', labelKey: 'nav.pethospital', icon: PawPrint },
  { id: 'garden', labelKey: 'nav.garden', icon: Flower2 },
  { id: 'shop', labelKey: 'nav.shop', icon: ShoppingBag },
  { id: 'rewards', labelKey: 'nav.rewards', icon: Gift },
  { id: 'bank', labelKey: 'nav.bank', icon: PiggyBank },
  { id: 'talent', labelKey: 'nav.talent', icon: Radar },
];

const mobileNavItems: { id: Page; labelKey: I18nKey; icon: typeof Home; match: Page[] }[] = [
  { id: 'home', labelKey: 'mnav.home', icon: Home, match: ['home'] },
  { id: 'literacy', labelKey: 'mnav.literacy', icon: BookOpen, match: ['literacy', 'reading', 'english', 'math', 'think'] },
  { id: 'pethospital', labelKey: 'mnav.island', icon: PawPrint, match: ['garden', 'pethospital', 'shop', 'rewards', 'bank', 'talent'] },
  { id: 'journal', labelKey: 'mnav.journal', icon: BookText, match: ['journal'] },
  { id: 'profile', labelKey: 'mnav.profile', icon: User, match: ['profile'] },
];

export default function App() {
  const [state, , loading, reinit] = useAppState();
  const [page, setPage] = useState<Page>('home');
  const [parentMode, setParentMode] = useState(false);
  const [needFamilyCode, setNeedFamilyCode] = useState(false);
  const [authDefaultMode, setAuthDefaultMode] = useState<'login' | 'signup'>('login');
  const [codeInput, setCodeInput] = useState('');
  const [, setCodeError] = useState('');
  const [conflictVisible, setConflictVisible] = useState(false);
  const [eyeCareModal, setEyeCareModal] = useState(false);
  const [learnNavOpen, setLearnNavOpen] = useState(true);
  const [islandNavOpen, setIslandNavOpen] = useState(false);
  const activeSecondsRef = useRef(0);

  const navigateTo = (next: Page) => {
    setPage(next);
    if (learnNavItems.some((i) => i.id === next)) setLearnNavOpen(true);
    if (islandNavItems.some((i) => i.id === next)) setIslandNavOpen(true);
  };

  // 20 分钟连续活跃护眼提醒（20-20-20 护眼门槛，仅在孩子端页面可见时计时）
  useEffect(() => {
    if (loading || !state || needFamilyCode || parentMode || eyeCareModal) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        activeSecondsRef.current += 1;
        if (activeSecondsRef.current >= 20 * 60) {
          setEyeCareModal(true);
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading, state, needFamilyCode, parentMode, eyeCareModal]);

  useEffect(() => {
    captureRefParam();
    void primeVoices(800);
    const code = getStoredFamilyCode();
    if (!code || !isValidFamilyCode(code)) {
      setNeedFamilyCode(true);
      setCodeInput(code || '');
    }
    const onOpenAuth = () => {
      setAuthDefaultMode('signup');
      setNeedFamilyCode(true);
    };
    window.addEventListener('lsl:open-auth', onOpenAuth);
    return () => window.removeEventListener('lsl:open-auth', onOpenAuth);
  }, []);

  // Conflict banner
  useEffect(() => {
    if (hasConflict()) {
      setConflictVisible(true);
    }
  }, [state]);

  const handleEnterCode = (code: string) => {
    setCodeError('');
    setStoredFamilyCode(code);
    setNeedFamilyCode(false);
    reinit();
  };

  const storedCode = getStoredFamilyCode();
  const hasValidStoredCode = isValidFamilyCode(storedCode);
  const lang = getUiLang(state);

  if (needFamilyCode || (!hasValidStoredCode && !loading)) {
    return (
      <AuthEntry
        initialCode={codeInput}
        defaultMode={authDefaultMode}
        onEnterFamilyCode={handleEnterCode}
      />
    );
  }

  if (loading || !state) {
    const err = getInitError();
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#E8F8FF] via-white to-[#F3FCE8] flex items-center justify-center p-4">
        <div className="text-center">
          {err ? (
            <>
              <div className="text-5xl mb-3">⚠️</div>
              <div className="text-slate-700 font-extrabold mb-2">{t(lang, 'loading.error')}</div>
              <div className="text-sm text-rose-500 bg-rose-50 border-2 border-rose-200 rounded-2xl px-4 py-2 max-w-xs">{err}</div>
              <Button
                className="mt-4"
                variant="secondary"
                onClick={() => {
                  localStorage.removeItem('star_island_family_code');
                  localStorage.removeItem('star_island_state');
                  window.location.reload();
                }}
              >
                {t(lang, 'loading.retry')}
              </Button>
            </>
          ) : (
            <>
              <MascotSVG mood="think" size={124} className="animate-mascot-float mx-auto mb-2" />
              <div className="text-slate-600 font-extrabold text-base">{t(lang, 'loading.title')}</div>
              <div className="text-xs text-slate-400 mt-1">{t(lang, 'loading.sub')}</div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Parent mode
  if (parentMode) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto p-4 pb-8">
          <Suspense fallback={<PageFallback lang={lang} />}>
            <ParentPage state={state} onExit={() => { setParentMode(false); setPage('home'); }} />
          </Suspense>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (page) {
      case 'home': return <HomePage state={state} navigate={(p) => navigateTo(p as Page)} onOpenParent={() => setParentMode(true)} />;
      case 'literacy': return state.learningTrack === 'au_naplan_y3' ? <AuLanguagePage state={state} /> : <LiteracyPage state={state} />;
      case 'reading':
        if (state.learningTrack === 'au_naplan_y3') return <AuReadingPage state={state} />;
        if (state.learningTrack === 'overseas_zh0') return <StarterReadingView state={state} />;
        return <ReadingPage state={state} />;
      case 'english':
        if (state.learningTrack === 'overseas_zh0') {
          return <HomePage state={state} navigate={(p) => navigateTo(p as Page)} onOpenParent={() => setParentMode(true)} />;
        }
        return state.learningTrack === 'au_naplan_y3' ? <AuWritingPage state={state} /> : <EnglishPage state={state} familyCode={getStoredFamilyCode()} />;
      case 'math':
        if (state.learningTrack === 'overseas_zh0') {
          return <HomePage state={state} navigate={(p) => navigateTo(p as Page)} onOpenParent={() => setParentMode(true)} />;
        }
        return state.learningTrack === 'au_naplan_y3' ? <AuNumeracyPage state={state} /> : <MathPage state={state} />;
      case 'au_mock': return <AuMockTestPage state={state} />;
      case 'shop': return <ShopPage state={state} />;
      case 'garden': return <GardenPage state={state} />;
      case 'pethospital': return <PetHospitalPage state={state} />;
      case 'rewards': return <RewardsPage state={state} />;
      case 'bank': return <BankPage state={state} />;
      case 'talent': return <TalentPage state={state} />;
      case 'journal': return <JournalPage state={state} />;
      case 'think': return <ThinkingPage state={state} />;
      case 'profile':
        return (
          <ProfilePage
            state={state}
            onParentMode={() => setParentMode(true)}
            onSwitchFamily={() => {
              localStorage.removeItem('star_island_family_code');
              localStorage.removeItem('star_island_state');
              window.location.reload();
            }}
          />
        );
      default: return <HomePage state={state} navigate={(p) => navigateTo(p as Page)} onOpenParent={() => setParentMode(true)} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EFF9FF] via-[#FAFDFF] to-[#F4FCEC]">
      {/* Conflict banner */}
      {conflictVisible && (
        <div className="bg-amber-50 border-b-2 border-amber-200 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-700">
            <AlertCircle size={16} />
            {t(lang, 'conflict.banner')}
          </div>
          <button
            onClick={() => { clearConflict(); setConflictVisible(false); }}
            className="text-amber-400 hover:text-amber-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Pad layout: dual column on >= 820px */}
      <div className="lg:flex lg:max-w-6xl lg:mx-auto lg:gap-0">
        {/* Left column (nav) on pad */}
        <div className="hidden lg:block lg:w-64 lg:min-h-screen lg:bg-white lg:border-r-2 lg:border-slate-100 lg:p-4 lg:sticky lg:top-0">
          <div className="flex items-center gap-2.5 mb-5 px-2 py-1">
            <MascotSVG mood="happy" size={40} />
            <div>
              <div className="font-extrabold text-slate-800 leading-tight">{t(lang, 'brand.name')}</div>
              <div className="text-[11px] font-bold text-[#58CC02]">{trackSubtitle(lang, state.learningTrack)}</div>
            </div>
          </div>
          <nav className="space-y-1.5">
            {state.learningTrack === 'au_naplan_y3' && (
              <button
                onClick={() => navigateTo('au_mock')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-black transition-all ${
                  page === 'au_mock'
                    ? 'bg-slate-900 text-white border-2 border-slate-900'
                    : 'bg-sky-50 text-sky-800 border-2 border-sky-200 hover:bg-sky-100'
                }`}
              >
                <Monitor size={18} />
                {lang === 'en' ? 'Online Mock Test' : 'iPad 机考模拟'}
              </button>
            )}

            {/* 一级菜单 1：每天学 */}
            <div>
              <button
                type="button"
                onClick={() => setLearnNavOpen((v) => !v)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-extrabold transition-all ${
                  learnNavItems.some((i) => i.id === page)
                    ? 'bg-slate-100 text-slate-900 border-2 border-slate-200/80'
                    : 'text-slate-700 border-2 border-transparent hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <BookOpen size={18} />
                  {lang === 'en' ? 'Daily Learning' : '每天学'}
                </span>
                {learnNavOpen ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
              </button>
              {learnNavOpen && (
                <div className="mt-1 ml-3 pl-2.5 border-l-2 border-slate-100 space-y-0.5">
                  {learnNavItems
                    .filter((item) =>
                      state.learningTrack === 'overseas_zh0'
                        ? item.id !== 'english' && item.id !== 'math'
                        : true,
                    )
                    .map((item) => {
                      const Icon = item.icon;
                      const active = page === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => navigateTo(item.id)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-bold transition-all ${
                            active
                              ? 'bg-[#DDF4FF] text-[#118BC6] border-2 border-[#84D8FF]'
                              : 'text-slate-600 border-2 border-transparent hover:bg-slate-100'
                          }`}
                        >
                          <Icon size={16} />
                          {trackNavLabel(lang, state.learningTrack, item.id, item.labelKey)}
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            {/* 一级菜单 2：小岛乐园 */}
            <div>
              <button
                type="button"
                onClick={() => setIslandNavOpen((v) => !v)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-extrabold transition-all ${
                  islandNavItems.some((i) => i.id === page)
                    ? 'bg-slate-100 text-slate-900 border-2 border-slate-200/80'
                    : 'text-slate-700 border-2 border-transparent hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <PawPrint size={18} />
                  {lang === 'en' ? 'Island & Rewards' : '小岛乐园'}
                </span>
                {islandNavOpen ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
              </button>
              {islandNavOpen && (
                <div className="mt-1 ml-3 pl-2.5 border-l-2 border-slate-100 space-y-0.5">
                  {islandNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = page === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigateTo(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-bold transition-all ${
                          active
                            ? 'bg-[#DDF4FF] text-[#118BC6] border-2 border-[#84D8FF]'
                            : 'text-slate-600 border-2 border-transparent hover:bg-slate-100'
                        }`}
                      >
                        <Icon size={16} />
                        {trackNavLabel(lang, state.learningTrack, item.id, item.labelKey)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 一级菜单 3：我的 */}
            <div>
              <button
                onClick={() => navigateTo('profile')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-extrabold transition-all ${
                  page === 'profile'
                    ? 'bg-[#DDF4FF] text-[#118BC6] border-2 border-[#84D8FF]'
                    : 'text-slate-700 border-2 border-transparent hover:bg-slate-100'
                }`}
              >
                <User size={18} />
                {t(lang, 'nav.profile')}
              </button>
            </div>
          </nav>
        </div>

        {/* Main content */}
        <div className="flex-1 lg:p-6 pb-24 lg:pb-6">
          <div className="max-w-2xl mx-auto p-4 lg:p-0 space-y-4">
            <Suspense fallback={<PageFallback lang={lang} />}>
              {renderPage()}
            </Suspense>
          </div>
        </div>
      </div>

      {/* 20 分钟护眼提醒全局弹窗 */}
      {eyeCareModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop pb-safe">
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-emerald-200 shadow-2xl p-6 text-center space-y-4 animate-modal-spring">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Eye size={28} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-800">{t(lang, 'eye.title')}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {t(lang, 'eye.desc')}
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  activeSecondsRef.current = 15 * 60;
                  setEyeCareModal(false);
                }}
              >
                {t(lang, 'eye.more')}
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  activeSecondsRef.current = 0;
                  setEyeCareModal(false);
                  setPage('home');
                }}
              >
                {t(lang, 'eye.rest')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom nav (mobile): 5-tab single row */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t-2 border-slate-100 z-40 pb-safe">
        <div className="grid grid-cols-5 gap-1 px-2 py-1.5 max-w-2xl mx-auto">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = item.match.includes(page);
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl tactile-press ${
                  active ? 'text-[#1CB0F6] bg-[#EFF9FF]' : 'text-slate-400'
                }`}
              >
                <Icon size={20} />
                <span className="text-[11px] font-bold">{t(lang, item.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
