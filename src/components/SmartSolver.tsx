import { useEffect, useState } from 'react';
import {
  Sparkles,
  Mic,
  MicOff,
  Send,
  ArrowRight,
  Cpu,
  Cloud,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { parseNaturalLanguage, type Language } from '../core/nlpParser';
import type { Translations } from '../i18n/translations';
import type { HistoryMode } from '../hooks/useHistory';

interface VoiceApi {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  setTranscript: (v: string) => void;
  startListening: () => void;
  stopListening: () => void;
  ttsEnabled: boolean;
  speak: (text: string) => void;
}

interface SmartSolverProps {
  lang: Language;
  t: Translations;
  voice: VoiceApi;
  onCalculated: (expr: string, result: string, mode: HistoryMode) => void;
  onSendToCalc: (result: string) => void;
}

interface SolveOutput {
  expression: string;
  result: string;
  steps: string[];
  source: 'local' | 'ai';
  notice?: string;
}

export function SmartSolver({
  lang,
  t,
  voice,
  onCalculated,
  onSendToCalc,
}: SmartSolverProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<SolveOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sync live voice transcript into input
  useEffect(() => {
    if (voice.transcript) {
      setQuery(voice.transcript);
    }
  }, [voice.transcript]);

  const handleSolve = async (customQuery?: string) => {
    const q = (customQuery ?? query).trim();
    if (!q) return;
    setError(null);
    setOutput(null);

    // 1. Try instant offline local NLP first
    const local = parseNaturalLanguage(q, lang);
    if (local.type === 'expression' && local.expression && local.result) {
      const steps = local.explanation ? [local.explanation] : [`${local.expression} = ${local.result}`];
      setOutput({
        expression: local.expression,
        result: local.result,
        steps,
        source: 'local',
      });
      onCalculated(q, local.result, 'ai');
      if (voice.ttsEnabled) {
        voice.speak(`${t.voice.resultSpokenPrefix}: ${local.result}`);
      }
      return;
    }

    // 2. Fallback to secure backend AI proxy (/api/solve) for complex word problems
    setLoading(true);
    try {
      const resp = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, lang }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        expression?: string;
        result?: string;
        steps?: string[];
        reason?: string;
      };

      if (data.ok && data.result) {
        setOutput({
          expression: data.expression || q,
          result: data.result,
          steps: data.steps ?? [],
          source: 'ai',
        });
        onCalculated(q, data.result, 'ai');
        if (voice.ttsEnabled) {
          voice.speak(`${t.voice.resultSpokenPrefix}: ${data.result}`);
        }
      } else if (data.reason === 'AI_NOT_CONFIGURED') {
        setError(`${t.smart.couldNotParse} (${t.smart.aiNotConfigured})`);
      } else {
        setError(t.smart.couldNotParse);
      }
    } catch {
      setError(t.smart.couldNotParse);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-6 space-y-5">
      <div>
        <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-base">
          <Sparkles className="w-5 h-5" />
          <h2>{t.smart.title}</h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t.smart.subtitle}
        </p>
      </div>

      {!voice.isSupported && (
        <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{t.voice.notSupported}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSolve();
        }}
        className="space-y-3"
      >
        <div className="relative">
          <textarea
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSolve();
              }
            }}
            placeholder={t.smart.placeholder}
            className="w-full p-3.5 pr-12 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none"
          />
          {voice.isSupported && (
            <button
              type="button"
              onClick={() => (voice.isListening ? voice.stopListening() : voice.startListening())}
              title={voice.isListening ? t.voice.stop : t.voice.start}
              className={`absolute right-3 top-3 p-2.5 rounded-xl transition-all cursor-pointer ${
                voice.isListening
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                  : 'bg-white dark:bg-slate-800 text-slate-500 hover:text-indigo-600 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {voice.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">{t.smart.examplesLabel}</span>
            {t.smart.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setQuery(ex);
                  handleSolve(ex);
                }}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
              >
                {ex}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white shadow-sm transition-all cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{loading ? t.smart.solving : t.smart.solve}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs sm:text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {output && (
        <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
              {output.source === 'local' ? <Cpu className="w-3.5 h-3.5" /> : <Cloud className="w-3.5 h-3.5" />}
              {output.source === 'local' ? t.smart.localMode : t.smart.aiMode}
            </span>

            <button
              onClick={() => onSendToCalc(output.result)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <span>{t.smart.useInCalc}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
            {output.expression}
          </div>
          <div className="font-mono-num text-3xl font-bold text-slate-900 dark:text-white">
            = {output.result}
          </div>

          {output.steps.length > 0 && (
            <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-800/40 space-y-1">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.smart.stepsTitle}
              </div>
              <ol className="list-decimal list-inside text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-1">
                {output.steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
