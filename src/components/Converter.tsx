import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, RefreshCw, Landmark, Ruler } from 'lucide-react';
import {
  UNIT_CATEGORIES,
  convertUnit,
  formatConvertedValue,
  type UnitCategory,
} from '../core/unitConverter';
import type { Language } from '../core/nlpParser';
import type { Translations } from '../i18n/translations';

interface ConverterProps {
  lang: Language;
  t: Translations;
}

interface RatesResponse {
  base: 'UZS';
  rates: Record<string, number>;
  updatedAt: string;
  source: 'cbu' | 'fallback';
}

const RATES_STORAGE_KEY = 'smart_calc_cbu_rates_v2';

const DEFAULT_RATES: RatesResponse = {
  base: 'UZS',
  rates: {
    UZS: 1,
    USD: 12950,
    EUR: 14100,
    RUB: 142,
    GBP: 16500,
    KZT: 25.5,
    TRY: 365,
    CNY: 1790,
  },
  updatedAt: new Date().toISOString().slice(0, 10),
  source: 'fallback',
};

const CURRENCY_LABELS: Record<string, string> = {
  UZS: "UZS — O‘zbek so‘mi",
  USD: 'USD — US Dollar',
  EUR: 'EUR — Euro',
  RUB: 'RUB — Russian Ruble',
  GBP: 'GBP — British Pound',
  KZT: 'KZT — Kazakhstani Tenge',
  TRY: 'TRY — Turkish Lira',
  CNY: 'CNY — Chinese Yuan',
};

const CATEGORIES: UnitCategory[] = [
  'length',
  'weight',
  'temperature',
  'area',
  'volume',
  'speed',
  'time',
  'data',
];

export function Converter({ lang, t }: ConverterProps) {
  const [subTab, setSubTab] = useState<'units' | 'currency'>('units');

  // Unit state
  const [category, setCategory] = useState<UnitCategory>('length');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('m');
  const [unitInput, setUnitInput] = useState('1');

  // Currency state
  const [fromCurr, setFromCurr] = useState('USD');
  const [toCurr, setToCurr] = useState('UZS');
  const [currInput, setCurrInput] = useState('100');
  const [loadingRates, setLoadingRates] = useState(false);
  const [ratesData, setRatesData] = useState<RatesResponse>(() => {
    try {
      const saved = localStorage.getItem(RATES_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as RatesResponse;
    } catch {
      // ignore
    }
    return DEFAULT_RATES;
  });

  const fetchRates = useCallback(async (signal?: AbortSignal) => {
    setLoadingRates(true);
    try {
      const resp = await fetch('/api/rates', { signal });
      if (!resp.ok) throw new Error('HTTP error');
      const data = (await resp.json()) as RatesResponse;
      if (data.rates) {
        setRatesData(data);
        localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(data));
      }
    } catch {
      // Keep cached or fallback rates (or ignore abort)
    } finally {
      if (!signal?.aborted) {
        setLoadingRates(false);
      }
    }
  }, []);

  useEffect(() => {
    if (subTab !== 'currency') return;
    const controller = new AbortController();
    fetchRates(controller.signal);
    return () => controller.abort();
  }, [subTab, fetchRates]);

  const handleCategoryChange = (cat: UnitCategory) => {
    setCategory(cat);
    const units = UNIT_CATEGORIES[cat];
    setFromUnit(units[0].id);
    setToUnit(units[Math.min(1, units.length - 1)].id);
  };

  const unitResult = useMemo(() => {
    const val = Number(unitInput.replace(',', '.'));
    if (!unitInput.trim() || Number.isNaN(val)) return '—';
    const converted = convertUnit(val, category, fromUnit, toUnit);
    return formatConvertedValue(converted);
  }, [unitInput, category, fromUnit, toUnit]);

  const currResult = useMemo(() => {
    const val = Number(currInput.replace(',', '.'));
    if (!currInput.trim() || Number.isNaN(val)) return '—';
    const fromRate = ratesData.rates[fromCurr] ?? 1;
    const toRate = ratesData.rates[toCurr] ?? 1;
    const inUzs = val * fromRate;
    const finalVal = inUzs / toRate;
    return finalVal.toLocaleString(undefined, {
      maximumFractionDigits: toCurr === 'UZS' ? 2 : 4,
    });
  }, [currInput, fromCurr, toCurr, ratesData]);

  const unitsList = UNIT_CATEGORIES[category];
  const currencyCodes = Object.keys(CURRENCY_LABELS);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-6 space-y-5">
      {/* Mode switcher */}
      <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
        <button
          onClick={() => setSubTab('units')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
            subTab === 'units'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Ruler className="w-4 h-4" />
          {t.converter.units}
        </button>
        <button
          onClick={() => setSubTab('currency')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
            subTab === 'currency'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Landmark className="w-4 h-4" />
          {t.converter.currency}
        </button>
      </div>

      {subTab === 'units' ? (
        <div className="space-y-4">
          {/* Category pills */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {t.converter.categories[cat]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-500">{t.converter.from}</label>
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                {unitsList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.labels[lang]} ({u.symbol})
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="decimal"
                value={unitInput}
                onChange={(e) => setUnitInput(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-lg font-mono-num font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <button
              onClick={() => {
                setFromUnit(toUnit);
                setToUnit(fromUnit);
              }}
              title={t.converter.swap}
              className="mx-auto p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-5 h-5" />
            </button>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-500">{t.converter.to}</label>
              <select
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                {unitsList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.labels[lang]} ({u.symbol})
                  </option>
                ))}
              </select>
              <div className="w-full px-3.5 py-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 text-lg font-mono-num font-bold text-indigo-700 dark:text-indigo-300 truncate">
                {unitResult}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium ${
                ratesData.source === 'cbu'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              {ratesData.source === 'cbu' ? t.converter.cbuOfficial : t.converter.offlineCache} (
              {ratesData.updatedAt})
            </span>

            <button
              onClick={() => fetchRates()}
              disabled={loadingRates}
              className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRates ? 'animate-spin' : ''}`} />
              {t.converter.refresh}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-500">{t.converter.from}</label>
              <select
                value={fromCurr}
                onChange={(e) => setFromCurr(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                {currencyCodes.map((c) => (
                  <option key={c} value={c}>
                    {CURRENCY_LABELS[c]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="decimal"
                value={currInput}
                onChange={(e) => setCurrInput(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-lg font-mono-num font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <button
              onClick={() => {
                setFromCurr(toCurr);
                setToCurr(fromCurr);
              }}
              title={t.converter.swap}
              className="mx-auto p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-5 h-5" />
            </button>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-500">{t.converter.to}</label>
              <select
                value={toCurr}
                onChange={(e) => setToCurr(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                {currencyCodes.map((c) => (
                  <option key={c} value={c}>
                    {CURRENCY_LABELS[c]}
                  </option>
                ))}
              </select>
              <div className="w-full px-3.5 py-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 text-lg font-mono-num font-bold text-indigo-700 dark:text-indigo-300 truncate">
                {currResult} {toCurr}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
