import { create, all, type MathNode } from 'mathjs';

export type AngleMode = 'DEG' | 'RAD';

export type MathErrorCode =
  | 'DIVISION_BY_ZERO'
  | 'OVERFLOW'
  | 'DOMAIN_ERROR'
  | 'SYNTAX_ERROR';

export interface EvalResult {
  ok: boolean;
  value?: string;
  numericValue?: number;
  errorCode?: MathErrorCode;
}

const bigMath = create(all, {
  number: 'BigNumber',
  precision: 64,
});

const fastMath = create(all, {
  number: 'number',
});

const MAX_FACTORIAL = 170;

export function normalizeExpression(raw: string): string {
  let expr = raw
    .trim()
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*([0-9.]+)/g, 'sqrt($1)')
    .replace(/∛\s*\(/g, 'cbrt(')
    .replace(/∛\s*([0-9.]+)/g, 'cbrt($1)');

  // Handle patterns like "200 + 10%" or "200 - 15%"
  expr = expr.replace(
    /(\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)%/g,
    '($1 $2 ($1 * $3 / 100))'
  );

  // Handle remaining standalone percentages like "50%" -> "(50 / 100)"
  expr = expr.replace(/(\d+(?:\.\d+)?)%/g, '($1 / 100)');

  // Implicit multiplication: "2pi" -> "2*pi", "2(" -> "2*(", ")(" -> ")*(", ")2" -> ")*2"
  expr = expr
    .replace(/(\d)(pi|e\b|sin|cos|tan|asin|acos|atan|log|ln|sqrt|cbrt|abs)/gi, '$1*$2')
    .replace(/(\d)\(/g, '$1*(')
    .replace(/\)\(/g, ')*(')
    .replace(/\)(\d)/g, ')*$1');

  // Auto-close unbalanced opening parentheses (e.g. "sin(30" -> "sin(30)")
  const openCount = (expr.match(/\(/g) ?? []).length;
  const closeCount = (expr.match(/\)/g) ?? []).length;
  if (openCount > closeCount) {
    expr += ')'.repeat(openCount - closeCount);
  }

  return expr;
}

function hasUnsafeFactorial(expr: string): boolean {
  const matches = expr.matchAll(/(\d+(?:\.\d+)?)\s*!/g);
  for (const m of matches) {
    const n = Number(m[1]);
    if (n > MAX_FACTORIAL || !Number.isInteger(n) || n < 0) {
      return true;
    }
  }
  return false;
}

function buildScope(angleMode: AngleMode) {
  const piVal = bigMath.bignumber(bigMath.pi);
  const degToRad = (x: unknown) =>
    bigMath.divide(bigMath.multiply(bigMath.bignumber(x as number), piVal), bigMath.bignumber(180));
  const radToDeg = (x: unknown) =>
    bigMath.divide(bigMath.multiply(bigMath.bignumber(x as number), bigMath.bignumber(180)), piVal);

  const ln = (x: unknown) => {
    const num = Number(x);
    if (num <= 0) throw new Error('DOMAIN_ERROR');
    return bigMath.log(bigMath.bignumber(x as number));
  };

  const log = (x: unknown) => {
    const num = Number(x);
    if (num <= 0) throw new Error('DOMAIN_ERROR');
    return bigMath.log10(bigMath.bignumber(x as number));
  };

  const sqrt = (x: unknown) => {
    const num = Number(x);
    if (num < 0) throw new Error('DOMAIN_ERROR');
    return bigMath.sqrt(bigMath.bignumber(x as number));
  };

  if (angleMode === 'RAD') {
    return { ln, log, sqrt };
  }

  return {
    ln,
    log,
    sqrt,
    sin: (x: unknown) => bigMath.sin(degToRad(x) as Parameters<typeof bigMath.sin>[0]),
    cos: (x: unknown) => bigMath.cos(degToRad(x) as Parameters<typeof bigMath.cos>[0]),
    tan: (x: unknown) => {
      const deg = Number(x) % 180;
      if (Math.abs(Math.abs(deg) - 90) < 1e-12) {
        throw new Error('DOMAIN_ERROR');
      }
      return bigMath.tan(degToRad(x) as Parameters<typeof bigMath.tan>[0]);
    },
    asin: (x: unknown) => {
      const n = Number(x);
      if (n < -1 || n > 1) throw new Error('DOMAIN_ERROR');
      return radToDeg(bigMath.asin(bigMath.bignumber(x as number)));
    },
    acos: (x: unknown) => {
      const n = Number(x);
      if (n < -1 || n > 1) throw new Error('DOMAIN_ERROR');
      return radToDeg(bigMath.acos(bigMath.bignumber(x as number)));
    },
    atan: (x: unknown) => radToDeg(bigMath.atan(bigMath.bignumber(x as number))),
  };
}

export function formatBigResult(val: unknown): { formatted: string; numeric: number } | null {
  const num = Number(val);
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return null;
  }

  if (Math.abs(num) < 1e-14) {
    return { formatted: '0', numeric: 0 };
  }

  const abs = Math.abs(num);
  if (abs >= 1e12 || abs < 1e-6) {
    const formatted = bigMath.format(val as number, {
      notation: 'exponential',
      precision: 10,
    });
    return { formatted: formatted.replace(/\.?0+e/, 'e'), numeric: num };
  }

  const formatted = bigMath.format(val as number, {
    notation: 'fixed',
    precision: 12,
  });

  // Clean trailing zeros after decimal point
  const cleaned = formatted.includes('.')
    ? formatted.replace(/\.?0+$/, '')
    : formatted;

  return { formatted: cleaned === '-0' ? '0' : cleaned, numeric: num };
}

export function evaluateExpression(
  rawExpr: string,
  angleMode: AngleMode = 'DEG'
): EvalResult {
  const trimmed = rawExpr.trim();
  if (!trimmed) {
    return { ok: false, errorCode: 'SYNTAX_ERROR' };
  }

  const expr = normalizeExpression(trimmed);

  if (hasUnsafeFactorial(expr)) {
    return { ok: false, errorCode: 'OVERFLOW' };
  }

  try {
    const scope = buildScope(angleMode);
    const result = bigMath.evaluate(expr, scope);

    if (result && typeof result === 'object' && 'im' in result) {
      return { ok: false, errorCode: 'DOMAIN_ERROR' };
    }

    const num = Number(result);
    if (Number.isNaN(num)) {
      return { ok: false, errorCode: 'DOMAIN_ERROR' };
    }
    if (!Number.isFinite(num)) {
      return {
        ok: false,
        errorCode: expr.includes('/') ? 'DIVISION_BY_ZERO' : 'OVERFLOW',
      };
    }

    const formatted = formatBigResult(result);
    if (!formatted) {
      return { ok: false, errorCode: 'OVERFLOW' };
    }

    return {
      ok: true,
      value: formatted.formatted,
      numericValue: formatted.numeric,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('DOMAIN_ERROR')) {
      return { ok: false, errorCode: 'DOMAIN_ERROR' };
    }
    if (msg.includes('Infinity') || msg.includes('overflow')) {
      return { ok: false, errorCode: 'OVERFLOW' };
    }
    return { ok: false, errorCode: 'SYNTAX_ERROR' };
  }
}

export interface CompiledGraphFn {
  evaluate: (x: number) => number | null;
}

export function compileGraphExpression(rawExpr: string): CompiledGraphFn | null {
  const cleaned = normalizeExpression(
    rawExpr.replace(/^\s*y\s*=\s*/i, '').replace(/^\s*f\s*\(\s*x\s*\)\s*=\s*/i, '')
  );
  if (!cleaned) return null;

  try {
    const node: MathNode = fastMath.parse(cleaned);
    const compiled = node.compile();
    const ln = (v: number) => (v > 0 ? Math.log(v) : NaN);
    const log = (v: number) => (v > 0 ? Math.log10(v) : NaN);

    return {
      evaluate: (x: number) => {
        try {
          const val = compiled.evaluate({ x, ln, log });
          if (typeof val !== 'number' || !Number.isFinite(val) || Number.isNaN(val)) {
            return null;
          }
          return val;
        } catch {
          return null;
        }
      },
    };
  } catch {
    return null;
  }
}
