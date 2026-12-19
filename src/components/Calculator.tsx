import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Delete,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  FlaskConical,
  AlertCircle,
} from 'lucide-react';
import { evaluateExpression, type AngleMode } from '../core/mathEngine';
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
  toggleTts: () => void;
  hasVoiceForLang: boolean;
  speak: (text: string) => void;
}

interface CalculatorProps {
  expression: string;
  setExpression: (val: string) => void;
  lang: Language;
  t: Translations;
  voice: VoiceApi;
  onCalculated: (expr: string, result: string, mode: HistoryMode) => void;
}

export function Calculator({
  expression,
  setExpression,
  lang,
  t,
  voice,
  onCalculated,
}: CalculatorProps) {
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [showScientific, setShowScientific] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Live preview of current expression
  const livePreview = useMemo(() => {
    if (!expression.trim()) return null;
    const res = evaluateExpression(expression, angleMode);
    return res.ok && res.value !== expression.trim() ? res.value : null;
  }, [expression, angleMode]);

  const append = useCallback(
    (token: string) => {
      setErrorMsg(null);
      setExpression(expression + token);
    },
    [expression, setExpression]
  );

  const handleClear = useCallback(() => {
    setExpression('');
    setErrorMsg(null);
  }, [setExpression]);

  const handleBackspace = useCallback(() => {
    setErrorMsg(null);
    setExpression(expression.slice(0, -1));
  }, [expression, setExpression]);

  const handleEvaluate = useCallback(
    (sourceMode: HistoryMode = 'calc', customExpr?: string) => {
      const target = (customExpr ?? expression).trim();
      if (!target) return;
      const res = evaluateExpression(target, angleMode);
      if (res.ok && res.value !== undefined) {
        setErrorMsg(null);
        onCalculated(target, res.value, sourceMode);
        setExpression(res.value);
        if (voice.ttsEnabled) {
          voice.speak(`${t.voice.resultSpokenPrefix}: ${res.value}`);
        }
      } else if (res.errorCode) {
        setErrorMsg(t.errors[res.errorCode]);
      }
    },
    [expression, angleMode, onCalculated, setExpression, t, voice]
  );

  const handleApplyTranscript = useCallback(
    (text: string) => {
      const parsed = parseNaturalLanguage(text, lang, angleMode);
      if (parsed.type === 'command') {
        if (parsed.command === 'clear') handleClear();
        else if (parsed.command === 'backspace') handleBackspace();
        else if (parsed.command === 'equals') handleEvaluate('voice');
        voice.setTranscript('');
        return;
      }
      if (parsed.type === 'expression' && parsed.expression && parsed.result) {
        setErrorMsg(null);
        setExpression(parsed.result);
        onCalculated(parsed.expression, parsed.result, 'voice');
        if (voice.ttsEnabled) {
          voice.speak(`${t.voice.resultSpokenPrefix}: ${parsed.result}`);
        }
        voice.setTranscript('');
      } else {
        setErrorMsg(t.smart.couldNotParse);
      }
    },
    [lang, angleMode, handleClear, handleBackspace, handleEvaluate, onCalculated, setExpression, t, voice]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        if (voice.isListening) voice.stopListening();
        else voice.startListening();
        return;
      }

      if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate('calc');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (/^[0-9+\-*/().,%^]$/.test(e.key)) {
        e.preventDefault();
        const mapped =
          e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key === ',' ? '.' : e.key;
        append(mapped);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [append, handleBackspace, handleClear, handleEvaluate, voice]);

  const handleCopy = () => {
    if (!expression) return;
    navigator.clipboard?.writeText(expression);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const sciButtons: Array<{ label: string; insert: string }> = [
    { label: 'sin', insert: 'sin(' },
    { label: 'cos', insert: 'cos(' },
    { label: 'tan', insert: 'tan(' },
    { label: 'log', insert: 'log(' },
    { label: 'ln', insert: 'ln(' },
    { label: '√', insert: '√(' },
    { label: 'x²', insert: '^2' },
    { label: 'xʸ', insert: '^' },
    { label: 'π', insert: 'π' },
    { label: 'e', insert: 'e' },
    { label: '(', insert: '(' },
    { label: ')', insert: ')' },
    { label: 'n!', insert: '!' },
    { label: '1/x', insert: '1/(' },
    { label: '∛', insert: '∛(' },
  ];

  const mainButtons: Array<{
    label: string;
    action: () => void;
    variant?: 'num' | 'op' | 'action' | 'equals';
  }> = [
    { label: 'C', action: handleClear, variant: 'action' },
    { label: '⌫', action: handleBackspace, variant: 'action' },
    { label: '%', action: () => append('%'), variant: 'action' },
    { label: '÷', action: () => append('÷'), variant: 'op' },

    { label: '7', action: () => append('7'), variant: 'num' },
    { label: '8', action: () => append('8'), variant: 'num' },
    { label: '9', action: () => append('9'), variant: 'num' },
    { label: '×', action: () => append('×'), variant: 'op' },

    { label: '4', action: () => append('4'), variant: 'num' },
    { label: '5', action: () => append('5'), variant: 'num' },
    { label: '6', action: () => append('6'), variant: 'num' },
    { label: '−', action: () => append('−'), variant: 'op' },

    { label: '1', action: () => append('1'), variant: 'num' },
    { label: '2', action: () => append('2'), variant: 'num' },
    { label: '3', action: () => append('3'), variant: 'num' },
    { label: '+', action: () => append('+'), variant: 'op' },

    { label: '±', action: () => setExpression(expression.startsWith('-') ? expression.slice(1) : expression ? `-${expression}` : ''), variant: 'num' },
    { label: '0', action: () => append('0'), variant: 'num' },
    { label: '.', action: () => append('.'), variant: 'num' },
    { label: '=', action: () => handleEvaluate('calc'), variant: 'equals' },
  ];

  const btnStyle = (variant: 'num' | 'op' | 'action' | 'equals' = 'num') => {
    const base =
      'min-h-[52px] sm:min-h-[56px] rounded-xl font-semibold text-lg transition-all duration-150 active:scale-95 flex items-center justify-center select-none cursor-pointer';
    if (variant === 'equals') {
      return `${base} bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/25`;
    }
    if (variant === 'op') {
      return `${base} bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/70`;
    }
    if (variant === 'action') {
      return `${base} bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-slate-700`;
    }
    return `${base} bg-white dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700/60 hover:bg-slate-50 dark:hover:bg-slate-700/80 shadow-xs`;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-5 space-y-4">
      {/* Top toolbar inside calculator */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAngleMode((m) => (m === 'DEG' ? 'RAD' : 'DEG'))}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {angleMode}
          </button>
          <button
            onClick={() => setShowScientific((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              showScientific
                ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {t.calc.scientific}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* TTS Toggle */}
          <button
            onClick={voice.toggleTts}
            title={voice.ttsEnabled ? t.voice.ttsOn : t.voice.ttsOff}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              voice.ttsEnabled
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            {voice.ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Voice Mic Button */}
          <button
            onClick={() => (voice.isListening ? voice.stopListening() : voice.startListening())}
            title={t.calc.voiceHint}
            className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
              voice.isListening
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 dark:hover:text-indigo-300'
            }`}
          >
            {voice.isListening && (
              <span className="absolute inset-0 rounded-xl bg-rose-400 animate-voice-pulse pointer-events-none" />
            )}
            <span className="relative flex items-center gap-1.5">
              {voice.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span className="hidden sm:inline">
                {voice.isListening ? t.voice.listening : t.voice.start}
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* TTS / Voice Notices */}
      {voice.ttsEnabled && !voice.hasVoiceForLang && (
        <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{t.voice.noUzVoice}</span>
        </div>
      )}

      {/* Editable Voice Transcript Box */}
      {(voice.isListening || voice.transcript) && (
        <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/50 space-y-2">
          <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
            {voice.isListening ? t.voice.listening : t.voice.editTranscript}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (voice.transcript.trim()) handleApplyTranscript(voice.transcript);
            }}
          >
            <input
              type="text"
              value={voice.transcript}
              onChange={(e) => voice.setTranscript(e.target.value)}
              className="flex-1 px-3 py-1.5 text-sm rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
            >
              =
            </button>
          </form>
        </div>
      )}

      {/* Display */}
      <div className="relative rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 min-h-[116px] flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400 font-medium">{angleMode}</span>
          {expression && (
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-indigo-500 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.calc.copied : t.calc.copy}</span>
            </button>
          )}
        </div>

        <input
          type="text"
          value={expression}
          onChange={(e) => {
            setErrorMsg(null);
            setExpression(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleEvaluate('calc');
            }
          }}
          placeholder={t.calc.placeholder}
          aria-label="Calculator expression"
          className="w-full text-right bg-transparent text-2xl sm:text-3xl font-semibold font-mono-num text-slate-900 dark:text-white focus:outline-none placeholder:text-slate-300 dark:placeholder:text-slate-700"
        />

        <div className="min-h-[24px] text-right font-mono-num">
          {errorMsg ? (
            <span className="text-xs sm:text-sm text-rose-500 font-medium">{errorMsg}</span>
          ) : livePreview !== null ? (
            <span className="text-sm sm:text-base text-slate-400 dark:text-slate-500">
              = {livePreview}
            </span>
          ) : null}
        </div>
      </div>

      {/* Scientific keypad (collapsible for clean mobile UX) */}
      {showScientific && (
        <div className="grid grid-cols-5 gap-2">
          {sciButtons.map((btn) => (
            <button
              key={btn.label}
              onClick={() => append(btn.insert)}
              className="min-h-[42px] rounded-xl text-xs sm:text-sm font-medium font-mono-num bg-slate-100/90 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors active:scale-95 cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}

      {/* Main numeric keypad */}
      <div className="grid grid-cols-4 gap-2.5">
        {mainButtons.map((btn) => (
          <button
            key={btn.label}
            onClick={btn.action}
            className={btnStyle(btn.variant)}
          >
            {btn.label === '⌫' ? <Delete className="w-5 h-5" /> : btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
