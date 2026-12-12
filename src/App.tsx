import { useState, useEffect } from 'react';
import { useAppState } from '@/lib/useAppState';
import { getStoredFamilyCode, setStoredFamilyCode, hasConflict, clearConflict, getInitError } from '@/lib/syncEngine';
import { isValidFamilyCode, normalizeFamilyCode, resolveFamilyCode } from '@/lib/supabaseClient';
import { HomePage } from '@/pages/HomePage';
import { LiteracyPage } from '@/pages/LiteracyPage';
import { ReadingPage } from '@/pages/ReadingPage';
import { EnglishPage } from '@/pages/EnglishPage';
import { ShopPage } from '@/pages/ShopPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { GardenPage } from '@/pages/GardenPage';
import { PetHospitalPage } from '@/pages/PetHospitalPage';
import { RewardsPage } from '@/pages/RewardsPage';
import { BankPage } from '@/pages/BankPage';
import { TalentPage } from '@/pages/TalentPage';
import { JournalPage } from '@/pages/JournalPage';
import { MathPage } from '@/pages/MathPage';
import { KhanPage } from '@/pages/KhanPage';
import { ParentPage } from '@/pages/ParentPage';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { Home, BookOpen, BookText, Languages, ShoppingBag, User, Flower2, PawPrint, Gift, PiggyBank, Radar, Calculator, GraduationCap, AlertCircle, X } from 'lucide-react';

type Page =
  | 'home' | 'literacy' | 'reading' | 'english' | 'math' | 'khan' | 'shop' | 'profile'
  | 'garden' | 'pethospital' | 'rewards' | 'bank' | 'talent' | 'journal'
  | 'parent';

const navItems: { id: Page; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'literacy', label: '识字', icon: BookOpen },
  { id: 'reading', label: '阅读', icon: BookText },
  { id: 'english', label: '英语', icon: Languages },
  { id: 'math', label: '数学', icon: Calculator },
  { id: 'khan', label: '可汗', icon: GraduationCap },
  { id: 'garden', label: '花园', icon: Flower2 },
  { id: 'pethospital', label: '宠物', icon: PawPrint },
  { id: 'shop', label: '商城', icon: ShoppingBag },
  { id: 'rewards', label: '奖励', icon: Gift },
  { id: 'bank', label: '金库', icon: PiggyBank },
  { id: 'talent', label: '天赋', icon: Radar },
  { id: 'journal', label: '周记', icon: BookText },
  { id: 'profile', label: '我的', icon: User },
];

export default function App() {
  const [state, , loading, reinit] = useAppState();
  const [page, setPage] = useState<Page>('home');
  const [parentMode, setParentMode] = useState(false);
  const [needFamilyCode, setNeedFamilyCode] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [conflictVisible, setConflictVisible] = useState(false);

  useEffect(() => {
    const code = getStoredFamilyCode();
    if (!code || !isValidFamilyCode(code)) {
      setNeedFamilyCode(true);
      setCodeInput(code || '');
    }
  }, []);

  // Conflict banner
  useEffect(() => {
    if (hasConflict()) {
      setConflictVisible(true);
    }
  }, [state]);

  const handleEnterCode = () => {
    const code = resolveFamilyCode(codeInput);
    if (!isValidFamilyCode(code)) {
      setCodeError('家庭码需 8 位字母或数字');
      return;
    }
    setCodeError('');
    setStoredFamilyCode(code);
    setNeedFamilyCode(false);
    // reinit sets loading=true internally, then re-runs the effect
    reinit();
  };

  const storedCode = getStoredFamilyCode();
  const hasValidStoredCode = isValidFamilyCode(storedCode);

  if (needFamilyCode || (!hasValidStoredCode && !loading)) {
    return (
      <FamilyCodeEntry
        value={codeInput}
        onChange={setCodeInput}
        onSubmit={handleEnterCode}
        error={codeError}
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
              <div className="text-slate-700 font-extrabold mb-2">加载出错</div>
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
                重新输入家庭码
              </Button>
            </>
          ) : (
            <>
              <MascotSVG mood="think" size={124} className="animate-mascot-float mx-auto mb-2" />
              <div className="text-slate-600 font-extrabold text-base">星宝正在准备今天的题目...</div>
              <div className="text-xs text-slate-400 mt-1">小星星学习岛加载中</div>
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
          <ParentPage state={state} onExit={() => { setParentMode(false); setPage('home'); }} />
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (page) {
      case 'home': return <HomePage state={state} navigate={(p) => setPage(p as Page)} />;
      case 'literacy': return <LiteracyPage state={state} />;
      case 'reading': return <ReadingPage state={state} />;
      case 'english': return <EnglishPage state={state} familyCode={getStoredFamilyCode()} />;
      case 'math': return <MathPage state={state} />;
      case 'khan': return <KhanPage state={state} />;
      case 'shop': return <ShopPage state={state} />;
      case 'garden': return <GardenPage state={state} />;
      case 'pethospital': return <PetHospitalPage state={state} />;
      case 'rewards': return <RewardsPage state={state} />;
      case 'bank': return <BankPage state={state} />;
      case 'talent': return <TalentPage state={state} />;
      case 'journal': return <JournalPage state={state} />;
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
      default: return <HomePage state={state} navigate={(p) => setPage(p as Page)} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EFF9FF] via-[#FAFDFF] to-[#F4FCEC]">
      {/* Conflict banner */}
      {conflictVisible && (
        <div className="bg-amber-50 border-b-2 border-amber-200 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-700">
            <AlertCircle size={16} />
            云端有更新的数据，已自动同步为最新版本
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
              <div className="font-extrabold text-slate-800 leading-tight">小星星学习岛</div>
              <div className="text-[11px] font-bold text-[#58CC02]">二年级探险营</div>
            </div>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                    active
                      ? 'bg-[#DDF4FF] text-[#118BC6] border-2 border-[#84D8FF]'
                      : 'text-slate-600 border-2 border-transparent hover:bg-slate-100'
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main content */}
        <div className="flex-1 lg:p-6 pb-24 lg:pb-6">
          <div className="max-w-2xl mx-auto p-4 lg:p-0 space-y-4">
            {renderPage()}
          </div>
        </div>
      </div>

      {/* Bottom nav (mobile) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t-2 border-slate-100 z-40">
        <div className="grid grid-cols-6 gap-0.5 px-1 py-1 max-w-2xl mx-auto">
          {navItems.slice(0, 6).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                  page === item.id ? 'text-[#1CB0F6] bg-[#EFF9FF]' : 'text-slate-400'
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-6 gap-0.5 px-1 pb-1 max-w-2xl mx-auto">
          {navItems.slice(6).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                  page === item.id ? 'text-[#1CB0F6] bg-[#EFF9FF]' : 'text-slate-400'
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FamilyCodeEntry({
  value,
  onChange,
  onSubmit,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  error: string;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#DFF5FF] via-[#F7FCFF] to-[#EEFCE2] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative cartoon clouds & bubbles */}
      <div className="pointer-events-none absolute -top-12 -left-12 w-48 h-48 rounded-full bg-[#FFC800]/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-12 w-56 h-56 rounded-full bg-[#58CC02]/15 blur-2xl" />

      <div className="max-w-md w-full space-y-4 relative z-10">
        {/* Duolingo-style mascot hero with speech bubble */}
        <div className="flex flex-col items-center text-center">
          <div className="relative bg-white border-2 border-slate-200 rounded-2xl px-4 py-2.5 shadow-[0_3px_0_0_rgba(226,232,240,0.95)] mb-2">
            <span className="text-sm font-extrabold text-slate-700">
              嗨！我是星宝，准备好今天的星星探险了吗？
            </span>
            <span className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-slate-200 rotate-45" />
          </div>

          <MascotSVG mood="welcome" size={156} className="animate-mascot-float my-1" />

          <h1 className="text-3xl font-black text-slate-800 tracking-tight">小星星学习岛</h1>
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#E9F9DB] text-[#3B8C00] border border-[#B6EC8B]">
              🧠 逻辑思维
            </span>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#E1F5FE] text-[#0277BD] border border-[#90DAF8]">
              📖 语文阅读
            </span>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#FFF3D6] text-[#B87300] border border-[#FFD97D]">
              🔤 趣味英语
            </span>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#F3E8FF] text-[#7E22CE] border border-[#D8B4FE]">
              🔬 数学科学
            </span>
          </div>
        </div>

        {/* Chunky Duolingo-style entry card */}
        <Card className="p-6">
          <p className="text-sm font-bold text-slate-600 text-center mb-3">输入家庭码，立刻进入学习岛</p>
          <input
            type="text"
            value={value}
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            placeholder="例如 LITTLEB1"
            onChange={(e) => onChange(normalizeFamilyCode(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSubmit();
            }}
            className="w-full text-center text-xl font-extrabold tracking-widest rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1CB0F6] focus:outline-none px-4 py-3.5 mb-3 transition-colors"
          />
          {error && (
            <div className="text-center text-sm font-bold text-rose-600 bg-rose-50 border-2 border-rose-200 rounded-xl p-2 mb-3">{error}</div>
          )}
          <Button
            className="w-full"
            variant="success"
            size="lg"
            disabled={!isValidFamilyCode(resolveFamilyCode(value))}
            onClick={onSubmit}
          >
            出发去闯关 →
          </Button>
          <p className="text-xs text-slate-400 text-center mt-4 leading-relaxed">
            输入新的家庭码可创建新家庭，相同的家庭码可在不同设备间同步
          </p>
          <p className="text-xs text-slate-400/80 text-center mt-1">
            8 位大写字母或数字，例如 LITTLEB1
          </p>
          <p className="text-xs text-slate-400 text-center mt-1.5">
            第一次使用：自己起一个 6–32 位字母+数字的家庭码，就能创建新家庭。
          </p>
        </Card>
      </div>
    </div>
  );
}
