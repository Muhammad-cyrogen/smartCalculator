import { evaluateExpression, type AngleMode } from './mathEngine';

export type Language = 'uz' | 'ru' | 'en';

export type VoiceCommand = 'clear' | 'backspace' | 'equals';

export interface NlpParseResult {
  type: 'expression' | 'command' | 'unknown';
  command?: VoiceCommand;
  expression?: string;
  result?: string;
  explanation?: string;
}

const NUMBER_WORDS: Record<string, number> = {
  // Uzbek
  nol: 0, bir: 1, ikki: 2, uch: 3, tort: 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, toqqiz: 9,
  on: 10, yigirma: 20, ottiz: 30, qirq: 40, ellik: 50, oltmish: 60, yetmish: 70, sakson: 80, toqson: 90,
  yuz: 100, ming: 1000, million: 1_000_000, mln: 1_000_000, milliard: 1_000_000_000, mlrd: 1_000_000_000,
  // Russian
  ноль: 0, один: 1, одна: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9,
  десять: 10, одиннадцать: 11, двенадцать: 12, тринадцать: 13, четырнадцать: 14, пятнадцать: 15,
  шестнадцать: 16, семнадцать: 17, восемнадцать: 18, девятнадцать: 19,
  двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90,
  сто: 100, двести: 200, триста: 300, четыреста: 400, пятьсот: 500, шестьсот: 600, семьсот: 700, восемьсот: 800, девятьсот: 900,
  тысяча: 1000, тысячи: 1000, тысяч: 1000, тыс: 1000, миллион: 1_000_000, миллиона: 1_000_000, миллионов: 1_000_000,
  миллиард: 1_000_000_000, миллиардов: 1_000_000_000,
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, thousand: 1000, k: 1000, billion: 1_000_000_000,
};

const SCALE_WORDS = new Set([
  'yuz', 'ming', 'million', 'mln', 'milliard', 'mlrd',
  'сто', 'тысяча', 'тысячи', 'тысяч', 'тыс', 'миллион', 'миллиона', 'миллионов', 'миллиард', 'миллиардов',
  'hundred', 'thousand', 'k', 'billion',
]);

function normalizeUzbekApostrophes(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ʻ’'`ʼ]/g, '')
    .replace(/o‘|o'|oʻ|o’/g, 'o')
    .replace(/g‘|g'|gʻ|g’/g, 'g');
}

function stripUzbekCaseSuffix(word: string): string {
  // Only strip suffixes if base is a known number word
  const suffixes = ['ning', 'dan', 'ga', 'ni', 'da', 'lik', 'ta', 'inchi', 'nchi'];
  for (const s of suffixes) {
    if (word.endsWith(s) && word.length > s.length + 1) {
      const stem = word.slice(0, -s.length);
      if (stem in NUMBER_WORDS) {
        return stem;
      }
    }
  }
  return word;
}

export function replaceSpokenNumbers(input: string, lang: Language = 'uz'): string {
  // First convert shorthand like "5 mln", "200 mingdan", "2.5k"
  let text = input
    .replace(
      /(\d+(?:[.,]\d+)?)\s*(mlrd|milliard|миллиард[а-яё]*|billion)(ning|dan|ga|ni)?(?=$|[\s.,!?%])/gi,
      (_, n, _unit, suffix = '') => `${Number(n.replace(',', '.')) * 1_000_000_000}${suffix}`
    )
    .replace(
      /(\d+(?:[.,]\d+)?)\s*(mln|million|миллион[а-яё]*)(ning|dan|ga|ni)?(?=$|[\s.,!?%])/gi,
      (_, n, _unit, suffix = '') => `${Number(n.replace(',', '.')) * 1_000_000}${suffix}`
    )
    .replace(
      /(\d+(?:[.,]\d+)?)\s*(ming|тыс\.?|тысяч[а-яё]*|thousand|k)(ning|dan|ga|ni)?(?=$|[\s.,!?%])/gi,
      (_, n, _unit, suffix = '') => `${Number(n.replace(',', '.')) * 1_000}${suffix}`
    );

  // Now convert sequences of number words into digits
  const tokens = text.split(/\s+/);
  const output: string[] = [];
  let i = 0;

  while (i < tokens.length) {
    const rawTok = tokens[i];
    const cleanTok = stripUzbekCaseSuffix(rawTok.replace(/[?!.,;:]/g, ''));

    // Avoid converting English preposition "on" to Uzbek "o'n" (10)
    const isNumberWord =
      cleanTok in NUMBER_WORDS && !(cleanTok === 'on' && lang !== 'uz');

    if (isNumberWord) {
      let total = 0;
      let current = 0;
      let consumed = 0;

      while (i + consumed < tokens.length) {
        const wRaw = tokens[i + consumed].replace(/[?!.,;:]/g, '');
        const w = stripUzbekCaseSuffix(wRaw);
        if (!(w in NUMBER_WORDS) || (w === 'on' && lang !== 'uz')) break;

        const val = NUMBER_WORDS[w];
        if (val === 100) {
          current = (current === 0 ? 1 : current) * 100;
        } else if (val >= 1000) {
          total += (current === 0 ? 1 : current) * val;
          current = 0;
        } else {
          current += val;
        }
        consumed++;

        // If this word carried an Uzbek case suffix (e.g. "yuzning"), end the number here
        if (/(ning|dan|ga|ni)$/.test(wRaw)) {
          break;
        }
      }

      const finalNum = total + current;
      // Preserve trailing punctuation or Uzbek suffix hints if needed
      const lastRaw = tokens[i + consumed - 1];
      const suffixMatch = lastRaw.match(/(ning|dan|ga|ni)$/);
      output.push(suffixMatch ? `${finalNum}${suffixMatch[1]}` : String(finalNum));
      i += consumed;
    } else if (/^\d+(?:[.,]\d+)?(ning|dan|ga|ni)?$/.test(rawTok)) {
      output.push(rawTok);
      i++;
    } else {
      // Handle scale word right after a digit already in output
      if (SCALE_WORDS.has(cleanTok) && output.length > 0 && /^\d+(?:\.\d+)?$/.test(output[output.length - 1])) {
        const prev = Number(output.pop());
        output.push(String(prev * NUMBER_WORDS[cleanTok]));
      } else {
        output.push(rawTok);
      }
      i++;
    }
  }

  return output.join(' ');
}

export function parseNaturalLanguage(
  rawInput: string,
  lang: Language = 'uz',
  angleMode: AngleMode = 'DEG'
): NlpParseResult {
  const cleaned = normalizeUzbekApostrophes(rawInput.trim());
  if (!cleaned) return { type: 'unknown' };

  // 1. Voice commands
  if (/^(tozala|ochir hammasini|clear|reset|очисти|очистить|сброс)$/.test(cleaned)) {
    return { type: 'command', command: 'clear' };
  }
  if (/^(ochir|orqaga|backspace|delete|удали|удалить|назад)$/.test(cleaned)) {
    return { type: 'command', command: 'backspace' };
  }
  if (/^(teng|hisobla|equals|calculate|равно|посчитай)$/.test(cleaned)) {
    return { type: 'command', command: 'equals' };
  }

  // 2. Normalize spoken numbers
  const withNumbers = replaceSpokenNumbers(cleaned, lang)
    .replace(/,/g, '.')
    .replace(/(^|\s)(foizi|foizini|foizdan|foiz|процентов|процента|процент|percent)(?=$|[\s.,!?])/g, '$1%');

  // 3. Pattern: Discount / Subtract percentage
  // e.g. "200000 dan 15% chegirma", "200000dan 15% ayir", "15% discount on 200", "скидка 15% от 200"
  const discountUz = withNumbers.match(
    /(\d+(?:\.\d+)?)(?:(?:ning|dan)\s+|\s+(?:ning|dan)?\s*)(?:som\w*\s+)?(\d+(?:\.\d+)?)\s*%\s*(?:chegirma|skidka|ayir\w*)/
  );
  if (discountUz) {
    const base = discountUz[1];
    const pct = discountUz[2];
    const expr = `${base} - (${base} * ${pct} / 100)`;
    const ev = evaluateExpression(expr, angleMode);
    if (ev.ok && ev.value) {
      return {
        type: 'expression',
        expression: expr,
        result: ev.value,
        explanation:
          lang === 'uz'
            ? `${base} dan ${pct}% chegirma/ayirma = ${ev.value}`
            : lang === 'ru'
              ? `${base} минус ${pct}% = ${ev.value}`
              : `${base} minus ${pct}% discount = ${ev.value}`,
      };
    }
  }

  const discountEnRu = withNumbers.match(
    /(?:discount|скидка)\s*(\d+(?:\.\d+)?)\s*%\s*(?:on|from|of|от|на|с)?\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*%\s*(?:discount|off|скидка)\s*(?:on|from|of|от)?\s*(\d+(?:\.\d+)?)/
  );
  if (discountEnRu) {
    const pct = discountEnRu[1] ?? discountEnRu[3];
    const base = discountEnRu[2] ?? discountEnRu[4];
    const expr = `${base} - (${base} * ${pct} / 100)`;
    const ev = evaluateExpression(expr, angleMode);
    if (ev.ok && ev.value) {
      return {
        type: 'expression',
        expression: expr,
        result: ev.value,
        explanation: `${base} - ${pct}% = ${ev.value}`,
      };
    }
  }

  // 4. Pattern: Percentage of a number (tax, part)
  // Check "20% of 500" / "20% от 500" first
  const pctEnRu = withNumbers.match(
    /(\d+(?:\.\d+)?)\s*%\s*(?:of|от|from)\s+(\d+(?:\.\d+)?)/
  );
  if (pctEnRu) {
    const pct = pctEnRu[1];
    const base = pctEnRu[2];
    const expr = `${base} * ${pct} / 100`;
    const ev = evaluateExpression(expr, angleMode);
    if (ev.ok && ev.value) {
      return {
        type: 'expression',
        expression: expr,
        result: ev.value,
        explanation: `${pct}% × ${base} = ${ev.value}`,
      };
    }
  }

  // e.g. "5000000 ning 12% soligi qancha", "500ning 20%"
  const pctUz = withNumbers.match(
    /(\d+(?:\.\d+)?)(?:(?:ning|dan)\s+|\s+(?:ning|dan)\s+)(?:som\w*\s+)?(\d+(?:\.\d+)?)\s*%/
  );
  if (pctUz && !/[+\-*/^]/.test(withNumbers.replace(/%/g, ''))) {
    const base = pctUz[1];
    const pct = pctUz[2];
    const expr = `${base} * ${pct} / 100`;
    const ev = evaluateExpression(expr, angleMode);
    if (ev.ok && ev.value) {
      return {
        type: 'expression',
        expression: expr,
        result: ev.value,
        explanation:
          lang === 'uz'
            ? `${base} ning ${pct}% = ${ev.value}`
            : lang === 'ru'
              ? `${pct}% от ${base} = ${ev.value}`
              : `${pct}% of ${base} = ${ev.value}`,
      };
    }
  }

  // 5. Pattern: Square root
  // e.g. "144 ning ildizi", "square root of 144", "корень из 144"
  const sqrtMatch = withNumbers.match(
    /(?:square root of|root of|sqrt|корень из|квадратный корень из|ildiz osti|ildizi)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:ning)?\s*(?:kvadrat\s*)?ildiz\w*/
  );
  if (sqrtMatch) {
    const num = sqrtMatch[1] ?? sqrtMatch[2];
    const expr = `sqrt(${num})`;
    const ev = evaluateExpression(expr, angleMode);
    if (ev.ok && ev.value) {
      return {
        type: 'expression',
        expression: expr,
        result: ev.value,
        explanation: `√${num} = ${ev.value}`,
      };
    }
  }

  // 6. General spoken arithmetic translation (Unicode-safe boundaries for Cyrillic + Uzbek)
  const boundary = (pattern: string) =>
    new RegExp(`(^|\\s)(${pattern})(?=$|[\\s.,!?])`, 'g');

  let mathExpr = withNumbers
    .replace(boundary('qoshuv|qoshilgan|qosh|plus|add|плюс|прибавить'), '$1+')
    .replace(boundary('ayiruv|ayirilgan|ayir|minus|subtract|минус|отнять'), '$1-')
    .replace(boundary('kopaytiruv|kopaytirilgan|kopaytir|times|multiplied by|multiply|умножить на|умножить|на'), '$1*')
    .replace(boundary('boluv|bolingan|bol|divided by|divide by|divide|разделить на|поделить на|делить на'), '$1/')
    .replace(boundary('darajasi|daraja|to the power of|power of|power|в степени|степень'), '$1^')
    .replace(boundary('kvadrati|squared|в квадрате'), '$1^2')
    .replace(boundary('kubi|cubed|в кубе'), '$1^3')
    // Remove filler words & Uzbek/Russian suffixes attached to numbers
    .replace(/(\d+(?:\.\d+)?)(ning|dan|ga|ni)(?=$|[\s.,!?])/g, '$1')
    .replace(boundary('qancha|necha|boladi|teng|som|hisobla|what is|equals|calculate|сколько|будет|равно|посчитай'), '$1')
    .replace(/[?!]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Check if what remains is a valid math expression
  if (/^[0-9.+\-*/^()%a-z\s]+$/.test(mathExpr) && /\d/.test(mathExpr)) {
    const ev = evaluateExpression(mathExpr, angleMode);
    if (ev.ok && ev.value) {
      return {
        type: 'expression',
        expression: mathExpr,
        result: ev.value,
      };
    }
  }

  return { type: 'unknown' };
}
