import { useState } from 'react';
import { Clock, Copy, Check, Search, Trash2, X, Mic, Sparkles, Calculator } from 'lucide-react';
import type { HistoryItem } from '../hooks/useHistory';
import type { Translations } from '../i18n/translations';

interface HistoryPanelProps {
  items: HistoryItem[];
  t: Translations;
  onSelect: (expression: string, result: string) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onCloseMobile?: () => void;
}

export function HistoryPanel({
  items,
  t,
  onSelect,
  onRemove,
  onClearAll,
  onCloseMobile,
}: HistoryPanelProps) {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = items.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.expression.toLowerCase().includes(q) ||
      item.result.toLowerCase().includes(q)
    );
  });

  const handleCopy = (id: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const getModeIcon = (mode: HistoryItem['mode']) => {
    if (mode === 'voice') return <Mic className="w-3 h-3 text-rose-500" />;
    if (mode === 'ai') return <Sparkles className="w-3 h-3 text-indigo-500" />;
    return <Calculator className="w-3 h-3 text-slate-400" />;
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200/70 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-500" />
          <h2 className="font-semibold text-sm text-slate-800 dark:text-slate-100">
            {t.history.title}
          </h2>
          {items.length > 0 && (
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              {items.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {items.length > 0 && (
            <button
              onClick={onClearAll}
              title={t.history.clearAll}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div className="px-3 pt-3 pb-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.history.search}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        {filtered.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 text-xs px-4">
            <Clock className="w-7 h-7 mb-2 opacity-40" />
            <p>{t.history.empty}</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="group p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 border border-transparent hover:border-indigo-200/70 dark:hover:border-indigo-800/50 transition-all cursor-pointer"
              onClick={() => {
                onSelect(item.expression, item.result);
                onCloseMobile?.();
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  {getModeIcon(item.mode)}
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopy(item.id, item.result);
                    }}
                    className="p-1 rounded-md hover:bg-white dark:hover:bg-slate-700 text-slate-500"
                    title={t.calc.copy}
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(item.id);
                    }}
                    className="p-1 rounded-md hover:bg-white dark:hover:bg-slate-700 text-slate-400 hover:text-rose-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono-num">
                {item.expression}
              </div>
              <div className="text-base font-semibold text-slate-900 dark:text-white font-mono-num mt-0.5 truncate">
                = {item.result}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
