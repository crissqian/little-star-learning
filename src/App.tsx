import { useState, useEffect } from 'react';
import { useAppState } from '@/lib/useAppState';
import { getStoredFamilyCode, setStoredFamilyCode, hasConflict, clearConflict, getInitError } from '@/lib/syncEngine';
import { isValidFamilyCode } from '@/lib/supabaseClient';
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
import { ParentPage } from '@/pages/ParentPage';
import { Card, Button } from '@/components/ui';
import { Home, BookOpen, BookText, Languages, ShoppingBag, User, Flower2, PawPrint, Gift, PiggyBank, Radar, Calculator, AlertCircle, X, Loader2 } from 'lucide-react';

type Page =
  | 'home' | 'literacy' | 'reading' | 'english' | 'math' | 'shop' | 'profile'
  | 'garden' | 'pethospital' | 'rewards' | 'bank' | 'talent' | 'journal'
  | 'parent';

const navItems: { id: Page; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'literacy', label: '识字', icon: BookOpen },
  { id: 'reading', label: '阅读', icon: BookText },
  { id: 'english', label: '英语', icon: Languages },
  { id: 'math', label: '数学', icon: Calculator },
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
    const upper = codeInput.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!isValidFamilyCode(upper)) {
      setCodeError('家庭码必须是 8 位大写字母或数字');
      return;
    }
    setCodeError('');
    setStoredFamilyCode(upper);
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
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white flex items-center justify-center">
        <div className="text-center">
          {err ? (
            <>
              <div className="text-5xl mb-3">⚠️</div>
              <div className="text-gray-600 font-medium mb-2">加载出错</div>
              <div className="text-sm text-rose-500 bg-rose-50 rounded-lg px-4 py-2 max-w-xs">{err}</div>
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
              <Loader2 className="text-sky-400 animate-spin mx-auto mb-3" size={48} />
              <div className="text-gray-400">小星星学习岛加载中...</div>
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
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-sky-50">
      {/* Conflict banner */}
      {conflictVisible && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-amber-700">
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
        <div className="hidden lg:block lg:w-64 lg:min-h-screen lg:bg-white lg:border-r lg:border-gray-100 lg:p-4 lg:sticky lg:top-0">
          <div className="flex items-center gap-2 mb-6 px-2">
            <span className="text-2xl">⭐</span>
            <span className="font-bold text-gray-800">小星星学习岛</span>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    page === item.id
                      ? 'bg-sky-500 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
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
        <div className="flex-1 lg:p-6 pb-20 lg:pb-6">
          <div className="max-w-2xl mx-auto p-4 lg:p-0 space-y-4">
            {renderPage()}
          </div>
        </div>
      </div>

      {/* Bottom nav (mobile) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-40">
        <div className="grid grid-cols-6 gap-0.5 px-1 py-1 max-w-2xl mx-auto">
          {navItems.slice(0, 6).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg transition-colors ${
                  page === item.id ? 'text-sky-500' : 'text-gray-400'
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-medium">{item.label}</span>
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
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg transition-colors ${
                  page === item.id ? 'text-sky-500' : 'text-gray-400'
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-medium">{item.label}</span>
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
    <div className="min-h-screen bg-gradient-to-b from-sky-100 via-sky-50 to-white flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-8">
        <div className="text-center mb-6">
          <div className="text-6xl mb-3">⭐</div>
          <h1 className="text-2xl font-bold text-gray-800">小星星学习岛</h1>
          <p className="text-sm text-gray-400 mt-2">请输入 8 位家庭码开始</p>
        </div>
        <div className="flex justify-center gap-1.5 mb-4">
          {Array.from({ length: 8 }, (_, i) => (
            <input
              key={i}
              type="text"
              maxLength={1}
              value={value[i] || ''}
              onChange={(e) => {
                const ch = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                const newVal = value.split('');
                newVal[i] = ch;
                onChange(newVal.join('').slice(0, 8));
                if (ch && i < 7) {
                  const next = e.target.nextElementSibling as HTMLInputElement;
                  next?.focus();
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !value[i] && i > 0) {
                  const prev = e.currentTarget.previousElementSibling as HTMLInputElement;
                  prev?.focus();
                }
                if (e.key === 'Enter') {
                  onSubmit();
                }
              }}
              className="w-9 h-12 text-center text-xl font-bold rounded-lg border-2 border-gray-200 focus:border-sky-400 focus:outline-none uppercase"
            />
          ))}
        </div>
        {error && (
          <div className="text-center text-sm text-rose-600 bg-rose-50 rounded-lg p-2 mb-4">{error}</div>
        )}
        <Button
          className="w-full"
          size="lg"
          disabled={value.length !== 8}
          onClick={onSubmit}
        >
          进入
        </Button>
        <p className="text-xs text-gray-400 text-center mt-4">
          输入新的家庭码可创建新家庭，相同的家庭码可在不同设备间同步
        </p>
        <p className="text-xs text-gray-300 text-center mt-1">
          示例：ABCD2345
        </p>
        <p className="text-xs text-gray-400 text-center mt-2">
          第一次使用：自己起一个 8 位字母+数字的家庭码，就能创建新家庭。
        </p>
      </Card>
    </div>
  );
}
