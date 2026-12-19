import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '64kb' }));

interface CbuItem {
  Ccy: string;
  Rate: string;
  Date: string;
}

interface RatesPayload {
  base: 'UZS';
  rates: Record<string, number>;
  updatedAt: string;
  source: 'cbu' | 'fallback';
}

const TARGET_CURRENCIES = ['USD', 'EUR', 'RUB', 'GBP', 'KZT', 'TRY', 'CNY'] as const;

// Realistic fallback rates (1 unit -> UZS) used only when CBU API is unreachable
const FALLBACK_RATES: Record<string, number> = {
  UZS: 1,
  USD: 12950,
  EUR: 14100,
  RUB: 142,
  GBP: 16500,
  KZT: 25.5,
  TRY: 365,
  CNY: 1790,
};

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
let cachedRates: { data: RatesPayload; fetchedAt: number } | null = null;

async function fetchCbuRates(): Promise<RatesPayload> {
  const now = Date.now();
  if (cachedRates && now - cachedRates.fetchedAt < CACHE_TTL_MS) {
    return cachedRates.data;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const resp = await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      throw new Error(`CBU HTTP ${resp.status}`);
    }

    const items = (await resp.json()) as CbuItem[];
    const rates: Record<string, number> = { UZS: 1 };
    let updatedAt = new Date().toISOString().slice(0, 10);

    for (const item of items) {
      if ((TARGET_CURRENCIES as readonly string[]).includes(item.Ccy)) {
        const parsed = Number(item.Rate);
        if (Number.isFinite(parsed) && parsed > 0) {
          rates[item.Ccy] = parsed;
          if (item.Date) updatedAt = item.Date;
        }
      }
    }

    // Fill any missing currency with fallback
    for (const code of TARGET_CURRENCIES) {
      if (!rates[code]) rates[code] = FALLBACK_RATES[code];
    }

    const payload: RatesPayload = {
      base: 'UZS',
      rates,
      updatedAt,
      source: 'cbu',
    };
    cachedRates = { data: payload, fetchedAt: now };
    return payload;
  } catch {
    if (cachedRates) {
      return cachedRates.data;
    }
    return {
      base: 'UZS',
      rates: { ...FALLBACK_RATES },
      updatedAt: new Date().toISOString().slice(0, 10),
      source: 'fallback',
    };
  } finally {
    clearTimeout(timeout);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/rates', async (_req, res) => {
  const data = await fetchCbuRates();
  res.json(data);
});

interface SolveBody {
  query?: string;
  lang?: 'uz' | 'ru' | 'en';
}

interface AiSolveResponse {
  expression: string;
  result: string;
  steps: string[];
}

function buildSystemPrompt(lang: 'uz' | 'ru' | 'en'): string {
  const langName =
    lang === 'uz' ? 'Uzbek (Latin)' : lang === 'ru' ? 'Russian' : 'English';
  return [
    'You are a precise math solver for a Smart Calculator app.',
    `Respond ONLY with valid JSON matching: {"expression": string, "result": string, "steps": string[]}.`,
    `Write the "steps" array clearly in ${langName} (2-4 short steps).`,
    'Ensure "result" is the exact final numeric answer formatted cleanly.',
  ].join(' ');
}

function extractJson(text: string): AiSolveResponse | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as Partial<AiSolveResponse>;
    if (typeof parsed.result === 'string' || typeof parsed.result === 'number') {
      return {
        expression: String(parsed.expression ?? ''),
        result: String(parsed.result),
        steps: Array.isArray(parsed.steps) ? parsed.steps.map(String) : [],
      };
    }
  } catch {
    return null;
  }
  return null;
}

app.post('/api/solve', async (req, res) => {
  const { query = '', lang = 'uz' } = (req.body ?? {}) as SolveBody;
  const trimmed = query.trim();
  if (!trimmed) {
    res.status(400).json({ ok: false, reason: 'EMPTY_QUERY' });
    return;
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    res.json({
      ok: false,
      fallbackRequired: true,
      reason: 'AI_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const systemPrompt = buildSystemPrompt(lang);
    let rawText = '';

    if (geminiKey) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { role: 'user', parts: [{ text: `${systemPrompt}\n\nProblem: ${trimmed}` }] },
          ],
          generationConfig: { temperature: 0.1 },
        }),
      });
      if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    } else if (openaiKey) {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.1,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: trimmed },
          ],
        }),
      });
      if (!resp.ok) throw new Error(`OpenAI HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = json.choices?.[0]?.message?.content ?? '';
    }

    const parsed = extractJson(rawText);
    if (!parsed) {
      res.json({ ok: false, fallbackRequired: true, reason: 'PARSE_FAILED' });
      return;
    }

    res.json({ ok: true, ...parsed });
  } catch {
    res.json({ ok: false, fallbackRequired: true, reason: 'AI_REQUEST_FAILED' });
  }
});

app.listen(PORT, () => {
  console.log(`Smart Calculator API running on http://localhost:${PORT}`);
});
