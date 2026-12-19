import { useState } from 'react';
import {
  Calculator as CalcIcon,
  Sparkles,
  ArrowLeftRight,
  LineChart,
  Moon,
  Sun,
  History,
} from 'lucide-react';
import { TRANSLATIONS } from './i18n/translations';
import type { Language } from './core/nlpParser';
import { useTheme } from './hooks/useTheme';
import { useHistory } from './hooks/useHistory';
import { useVoice } from './hooks/useVoice';
import { Calculator } from './components/Calculator';
import { SmartSolver } from './components/SmartSolver';
import { Converter } from './components/Converter';
import { GraphPlotter } from './components/GraphPlotter';
import { HistoryPanel } from './components/HistoryPanel';

type ActiveTab = 'calculator' | 'smart' | 'converter' | 'graph';

const LANG_STORAGE_KEY = 'smart_calc_lang';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const history = useHistory();

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as Language | null;
    return saved === 'uz' || saved === 'ru' || saved === 'en' ? saved : 'uz';
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('calculator');
  const [expression, setExpression] = useState('');
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const voice = useVoice(lang);
  const t = TRANSLATIONS[lang];

  const handleLangChange = (next: Language) => {
    setLang(next);
    localStorage.setItem(LANG_STORAGE_KEY, next);
  };

  const navTabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'calculator', label: t.tabs.calculator, icon: <CalcIcon className="w-4 h-4" /> },
    { id: 'smart', label: t.tabs.smart, icon: <Sparkles className="w-4 h-4" /> },
    { id: 'converter', label: t.tabs.converter, icon: <ArrowLeftRight className="w-4 h-4" /> },
    { id: 'graph', label: t.tabs.graph, icon: <LineChart className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/80 dark:bg-slate-950/80 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/30">
              <CalcIcon className="w-5 h-5" />
            </div>
            <span className="font-bold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white">
              {t.appName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Language selector */}
            <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              {(['uz', 'ru', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  onClick={() => handleLangChange(code)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase transition-colors cursor-pointer ${
                    lang === code
                      ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Mobile History Button */}
            <button
              onClick={() => setMobileHistoryOpen(true)}
              className="lg:hidden relative p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              aria-label={t.history.title}
            >
              <History className="w-4 h-4" />
              {history.items.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {Math.min(history.items.length, 99)}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 sm:py-6">
        {/* Mode Navigation Tabs */}
        <nav className="grid grid-cols-4 sm:inline-flex gap-1.5 p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 mb-5">
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-medium transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
          <div>
            {activeTab === 'calculator' && (
              <Calculator
                expression={expression}
                setExpression={setExpression}
                lang={lang}
                t={t}
                voice={voice}
                onCalculated={history.addItem}
              />
            )}
            {activeTab === 'smart' && (
              <SmartSolver
                lang={lang}
                t={t}
                voice={voice}
                onCalculated={history.addItem}
                onSendToCalc={(res) => {
                  setExpression(res);
                  setActiveTab('calculator');
                }}
              />
            )}
            {activeTab === 'converter' && <Converter lang={lang} t={t} />}
            {activeTab === 'graph' && <GraphPlotter t={t} theme={theme} />}
          </div>

          {/* Desktop History Sidebar */}
          <aside className="hidden lg:block h-[580px] sticky top-24">
            <HistoryPanel
              items={history.items}
              t={t}
              onSelect={(_expr, result) => {
                setExpression(result);
                setActiveTab('calculator');
              }}
              onRemove={history.removeItem}
              onClearAll={history.clearAll}
            />
          </aside>
        </div>
      </main>

      {/* Mobile History Drawer */}
      {mobileHistoryOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-sm h-full p-3">
            <HistoryPanel
              items={history.items}
              t={t}
              onSelect={(_expr, result) => {
                setExpression(result);
                setActiveTab('calculator');
              }}
              onRemove={history.removeItem}
              onClearAll={history.clearAll}
              onCloseMobile={() => setMobileHistoryOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
