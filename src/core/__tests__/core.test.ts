import { describe, it, expect } from 'vitest';
import { evaluateExpression, compileGraphExpression } from '../mathEngine';
import { parseNaturalLanguage } from '../nlpParser';
import { convertUnit } from '../unitConverter';

describe('mathEngine', () => {
  it('eliminates floating point drift for 0.1 + 0.2', () => {
    const res = evaluateExpression('0.1 + 0.2');
    expect(res.ok).toBe(true);
    expect(res.value).toBe('0.3');
  });

  it('normalizes commas and unicode operators', () => {
    const res = evaluateExpression('12,5 × 4 − 10 ÷ 2');
    expect(res.ok).toBe(true);
    expect(res.value).toBe('45');
  });

  it('evaluates trigonometry in DEG and RAD modes', () => {
    expect(evaluateExpression('sin(30)', 'DEG').value).toBe('0.5');
    expect(evaluateExpression('sin(30', 'DEG').value).toBe('0.5');
    expect(evaluateExpression('cos(60)', 'DEG').value).toBe('0.5');
    expect(evaluateExpression('sin(pi / 2)', 'RAD').value).toBe('1');
  });

  it('handles percentage addition/subtraction cleanly', () => {
    expect(evaluateExpression('200 + 10%').value).toBe('220');
    expect(evaluateExpression('200 - 15%').value).toBe('170');
  });

  it('handles edge cases safely without crashing', () => {
    expect(evaluateExpression('1 / 0')).toEqual({ ok: false, errorCode: 'DIVISION_BY_ZERO' });
    expect(evaluateExpression('0 / 0')).toEqual({ ok: false, errorCode: 'DOMAIN_ERROR' });
    expect(evaluateExpression('171!')).toEqual({ ok: false, errorCode: 'OVERFLOW' });
    expect(evaluateExpression('sqrt(-9)')).toEqual({ ok: false, errorCode: 'DOMAIN_ERROR' });
    expect(evaluateExpression('tan(90)', 'DEG')).toEqual({ ok: false, errorCode: 'DOMAIN_ERROR' });
  });

  it('compiles graph expressions and safely returns null outside domain', () => {
    const fn = compileGraphExpression('y = sqrt(x)');
    expect(fn).not.toBeNull();
    expect(fn!.evaluate(9)).toBe(3);
    expect(fn!.evaluate(-4)).toBeNull();
  });
});

describe('nlpParser (UZ / RU / EN)', () => {
  it('parses Uzbek spoken arithmetic and percentages', () => {
    expect(parseNaturalLanguage("yigirma besh qo'shuv o'n besh", 'uz').result).toBe('40');
    expect(parseNaturalLanguage('5 mln ning 12% soligi qancha?', 'uz').result).toBe('600000');
    expect(parseNaturalLanguage('200 mingdan 15% chegirma', 'uz').result).toBe('170000');
    expect(parseNaturalLanguage('144 ning ildizi', 'uz').result).toBe('12');
    expect(parseNaturalLanguage('besh yuzning yigirma foizi', 'uz').result).toBe('100');
  });

  it('parses Russian spoken arithmetic and percentages', () => {
    expect(parseNaturalLanguage('двадцать пять плюс пятнадцать', 'ru').result).toBe('40');
    expect(parseNaturalLanguage('корень из 144', 'ru').result).toBe('12');
    expect(parseNaturalLanguage('скидка 15% от 200', 'ru').result).toBe('170');
    expect(parseNaturalLanguage('20% от 500', 'ru').result).toBe('100');
  });

  it('parses English spoken arithmetic and percentages', () => {
    expect(parseNaturalLanguage('twenty five plus fifteen', 'en').result).toBe('40');
    expect(parseNaturalLanguage('square root of 144', 'en').result).toBe('12');
    expect(parseNaturalLanguage('20% of 500', 'en').result).toBe('100');
    expect(parseNaturalLanguage('15% discount on 200', 'en').result).toBe('170');
  });

  it('recognizes voice commands in 3 languages', () => {
    expect(parseNaturalLanguage('tozala', 'uz')).toEqual({ type: 'command', command: 'clear' });
    expect(parseNaturalLanguage('очистить', 'ru')).toEqual({ type: 'command', command: 'clear' });
    expect(parseNaturalLanguage('clear', 'en')).toEqual({ type: 'command', command: 'clear' });
  });
});

describe('unitConverter', () => {
  it('converts temperature accurately', () => {
    expect(convertUnit(0, 'temperature', 'C', 'F')).toBe(32);
    expect(convertUnit(100, 'temperature', 'C', 'K')).toBeCloseTo(373.15, 5);
    expect(convertUnit(32, 'temperature', 'F', 'C')).toBe(0);
  });

  it('converts area including sotix and hectare', () => {
    expect(convertUnit(6, 'area', 'sotix', 'm2')).toBe(600);
    expect(convertUnit(1, 'area', 'ha', 'sotix')).toBe(100);
  });

  it('converts length and data', () => {
    expect(convertUnit(5, 'length', 'km', 'm')).toBe(5000);
    expect(convertUnit(1, 'data', 'GB', 'MB')).toBe(1024);
  });
});
