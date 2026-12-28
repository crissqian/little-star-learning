import { useState, useRef } from 'react';
import type { AppState } from '@/types';
import { Card, Button } from '@/components/ui';
import { invalidateBank } from '@/lib/bank';
import {
  buildAiBankPrompt,
  clearCustomBank,
  parseCustomBankInput,
  readCustomBank,
  saveCustomBank,
  summarizeCustomBank,
  type CustomBankMode,
  type CustomBankPack,
} from '@/lib/customBank';
import { getUiLang, t } from '@/lib/i18n';
import { BookOpen, Copy, Check, Upload, Download, Trash2, Sparkles } from 'lucide-react';

const GRADE_OPTIONS = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'] as const;

interface ParentCustomBankProps {
  state: AppState;
}

export function ParentCustomBank({ state }: ParentCustomBankProps) {
  const lang = getUiLang(state);
  const [activePack, setActivePack] = useState<CustomBankPack | null>(() => readCustomBank());
  const [grade, setGrade] = useState<string>('三年级');
  const [mode, setMode] = useState<CustomBankMode>(activePack?.mode ?? 'merge');
  const [rawJson, setRawJson] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopyPrompt = () => {
    void navigator.clipboard?.writeText(buildAiBankPrompt(grade));
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleImport = () => {
    setError('');
    setSuccess('');
    const result = parseCustomBankInput(rawJson);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const pack: CustomBankPack = {
      label: `${grade}自建题库`,
      mode,
      updatedAt: new Date().toISOString().slice(0, 10),
      data: result.payload,
    };
    saveCustomBank(pack);
    invalidateBank();
    setActivePack(pack);
    setRawJson('');
    const summary = summarizeCustomBank(pack.data);
    setSuccess(`导入成功！共 ${summary.total} 题（${summary.parts.join(' / ')}），已立即生效。`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawJson(reader.result);
        setError('');
        setSuccess('');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleExport = () => {
    if (!activePack) return;
    const blob = new Blob([JSON.stringify(activePack.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `littlestar-custom-bank-${activePack.updatedAt || 'export'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    clearCustomBank();
    invalidateBank();
    setActivePack(null);
    setError('');
    setSuccess('已清除自建题库，恢复默认二年级题库。');
  };

  const activeSummary = activePack ? summarizeCustomBank(activePack.data) : null;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="font-bold text-gray-800 flex items-center gap-1.5">
          <BookOpen size={16} className="text-indigo-500" />
          {t(lang, 'parent.bankTitle')}
        </div>
        {activePack && (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {t(lang, 'parent.bankActiveBadge')}
          </span>
        )}
      </div>

      <div className="text-xs text-gray-500 leading-relaxed">
        {t(lang, 'parent.bankDesc')}
      </div>

      {activePack && activeSummary && (
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs font-bold text-emerald-800">
              {activePack.label} · 共 {activeSummary.total} 题
            </div>
            <span className="text-[11px] text-emerald-700">
              {activePack.mode === 'replace' ? '覆盖模式' : '追加置顶模式'} · {activePack.updatedAt}
            </span>
          </div>
          <div className="text-xs text-emerald-700">{activeSummary.parts.join(' · ')}</div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={handleExport}>
              <Download size={13} className="inline mr-1" />
              {t(lang, 'parent.bankExportBtn')}
            </Button>
            <Button size="sm" variant="danger" onClick={handleClear}>
              <Trash2 size={13} className="inline mr-1" />
              {t(lang, 'parent.bankClearBtn')}
            </Button>
          </div>
        </div>
      )}

      {/* 第 1 步：选年级 + 复制豆包/AI 出题指令 */}
      <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3 space-y-2">
        <div className="text-xs font-bold text-indigo-800 flex items-center gap-1">
          <Sparkles size={13} />
          第 1 步：选孩子年级，复制指令发给豆包 / Kimi（可附课本或错题照）
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GRADE_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                grade === g
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
        <Button size="sm" variant="secondary" onClick={handleCopyPrompt} className="w-full">
          {copiedPrompt ? <Check size={14} className="inline mr-1 text-emerald-600" /> : <Copy size={14} className="inline mr-1" />}
          {copiedPrompt ? t(lang, 'parent.bankCopiedPrompt') : `${t(lang, 'parent.bankCopyPrompt')}（${grade}）`}
        </Button>
      </div>

      {/* 第 2 步：粘贴 JSON 或上传文件 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold text-gray-700">第 2 步：粘贴 AI 生成的 JSON 或上传文件</span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <Upload size={13} />
            {t(lang, 'parent.bankUploadBtn')}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json,text/plain"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <textarea
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
          rows={4}
          placeholder='粘贴 JSON 内容（可直接连同 ```json 代码块一起粘贴）...'
          className="w-full p-2.5 rounded-xl border border-gray-200 text-xs font-mono focus:border-indigo-400 focus:outline-none"
        />

        <div className="flex gap-2">
          {(['merge', 'replace'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold border transition-colors ${
                mode === m
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
              }`}
            >
              {m === 'merge' ? t(lang, 'parent.bankModeMerge') : t(lang, 'parent.bankModeReplace')}
            </button>
          ))}
        </div>

        <Button size="sm" variant="primary" className="w-full" onClick={handleImport}>
          {t(lang, 'parent.bankImportBtn')}
        </Button>
      </div>

      {error && <div className="text-xs font-semibold text-rose-600 bg-rose-50 rounded-lg px-2.5 py-1.5">{error}</div>}
      {success && <div className="text-xs font-semibold text-emerald-600 bg-emerald-50 rounded-lg px-2.5 py-1.5">{success}</div>}
    </Card>
  );
}
