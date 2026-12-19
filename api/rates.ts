interface CbuItem {
  Ccy: string;
  Rate: string;
  Date: string;
}

const TARGET_CURRENCIES = ['USD', 'EUR', 'RUB', 'GBP', 'KZT', 'TRY', 'CNY'] as const;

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

export default async function handler(
  _req: unknown,
  res: {
    setHeader: (k: string, v: string) => void;
    status: (code: number) => { json: (data: unknown) => void };
  }
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const resp = await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) throw new Error(`CBU HTTP ${resp.status}`);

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

    for (const code of TARGET_CURRENCIES) {
      if (!rates[code]) rates[code] = FALLBACK_RATES[code];
    }

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    res.status(200).json({
      base: 'UZS',
      rates,
      updatedAt,
      source: 'cbu',
    });
  } catch {
    res.status(200).json({
      base: 'UZS',
      rates: { ...FALLBACK_RATES },
      updatedAt: new Date().toISOString().slice(0, 10),
      source: 'fallback',
    });
  } finally {
    clearTimeout(timeout);
  }
}
