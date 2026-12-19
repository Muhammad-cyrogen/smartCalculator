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
    'Respond ONLY with valid JSON matching: {"expression": string, "result": string, "steps": string[]}.',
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

export default async function handler(
  req: { method?: string; body?: SolveBody },
  res: { status: (code: number) => { json: (data: unknown) => void } }
) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const { query = '', lang = 'uz' } = req.body ?? {};
  const trimmed = query.trim();
  if (!trimmed) {
    res.status(400).json({ ok: false, reason: 'EMPTY_QUERY' });
    return;
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    res.status(200).json({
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
      res.status(200).json({ ok: false, fallbackRequired: true, reason: 'PARSE_FAILED' });
      return;
    }

    res.status(200).json({ ok: true, ...parsed });
  } catch {
    res.status(200).json({ ok: false, fallbackRequired: true, reason: 'AI_REQUEST_FAILED' });
  }
}
