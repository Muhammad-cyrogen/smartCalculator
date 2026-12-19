export type UnitCategory =
  | 'length'
  | 'weight'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'time'
  | 'data';

export interface UnitDef {
  id: string;
  symbol: string;
  labels: { uz: string; ru: string; en: string };
  toBase?: number; // Multiply by this to convert to category base unit
}

export const UNIT_CATEGORIES: Record<UnitCategory, UnitDef[]> = {
  length: [
    { id: 'mm', symbol: 'mm', labels: { uz: 'Millimetr', ru: 'Миллиметр', en: 'Millimeter' }, toBase: 0.001 },
    { id: 'cm', symbol: 'cm', labels: { uz: 'Santimetr', ru: 'Сантиметр', en: 'Centimeter' }, toBase: 0.01 },
    { id: 'm', symbol: 'm', labels: { uz: 'Metr', ru: 'Метр', en: 'Meter' }, toBase: 1 },
    { id: 'km', symbol: 'km', labels: { uz: 'Kilometr', ru: 'Километр', en: 'Kilometer' }, toBase: 1000 },
    { id: 'inch', symbol: 'in', labels: { uz: 'Dyuym', ru: 'Дюйм', en: 'Inch' }, toBase: 0.0254 },
    { id: 'ft', symbol: 'ft', labels: { uz: 'Fut', ru: 'Фут', en: 'Foot' }, toBase: 0.3048 },
    { id: 'mile', symbol: 'mi', labels: { uz: 'Mil', ru: 'Миля', en: 'Mile' }, toBase: 1609.344 },
  ],
  weight: [
    { id: 'mg', symbol: 'mg', labels: { uz: 'Milligramm', ru: 'Миллиграмм', en: 'Milligram' }, toBase: 0.000001 },
    { id: 'g', symbol: 'g', labels: { uz: 'Gramm', ru: 'Грамм', en: 'Gram' }, toBase: 0.001 },
    { id: 'kg', symbol: 'kg', labels: { uz: 'Kilogramm', ru: 'Килограмм', en: 'Kilogram' }, toBase: 1 },
    { id: 't', symbol: 't', labels: { uz: 'Tonna', ru: 'Тонна', en: 'Metric Ton' }, toBase: 1000 },
    { id: 'oz', symbol: 'oz', labels: { uz: 'Untsiya', ru: 'Унция', en: 'Ounce' }, toBase: 0.028349523125 },
    { id: 'lb', symbol: 'lb', labels: { uz: 'Funt', ru: 'Фунт', en: 'Pound' }, toBase: 0.45359237 },
  ],
  temperature: [
    { id: 'C', symbol: '°C', labels: { uz: 'Selsiy', ru: 'Цельсий', en: 'Celsius' } },
    { id: 'F', symbol: '°F', labels: { uz: 'Farengeyt', ru: 'Фаренгейт', en: 'Fahrenheit' } },
    { id: 'K', symbol: 'K', labels: { uz: 'Kelvin', ru: 'Кельвин', en: 'Kelvin' } },
  ],
  area: [
    { id: 'm2', symbol: 'm²', labels: { uz: 'Kvadrat metr', ru: 'Кв. метр', en: 'Square Meter' }, toBase: 1 },
    { id: 'sotix', symbol: 'sotix', labels: { uz: 'Sotix (ar)', ru: 'Сотка (ар)', en: 'Are (Sotix)' }, toBase: 100 },
    { id: 'ha', symbol: 'ga', labels: { uz: 'Gektar', ru: 'Гектар', en: 'Hectare' }, toBase: 10000 },
    { id: 'km2', symbol: 'km²', labels: { uz: 'Kvadrat kilometr', ru: 'Кв. километр', en: 'Square Kilometer' }, toBase: 1_000_000 },
    { id: 'ft2', symbol: 'ft²', labels: { uz: 'Kvadrat fut', ru: 'Кв. фут', en: 'Square Foot' }, toBase: 0.09290304 },
  ],
  volume: [
    { id: 'ml', symbol: 'ml', labels: { uz: 'Millilitr', ru: 'Миллилитр', en: 'Milliliter' }, toBase: 0.001 },
    { id: 'l', symbol: 'l', labels: { uz: 'Litr', ru: 'Литр', en: 'Liter' }, toBase: 1 },
    { id: 'm3', symbol: 'm³', labels: { uz: 'Kub metr', ru: 'Куб. метр', en: 'Cubic Meter' }, toBase: 1000 },
    { id: 'gal', symbol: 'gal', labels: { uz: 'Gallon (US)', ru: 'Галлон (US)', en: 'Gallon (US)' }, toBase: 3.785411784 },
  ],
  speed: [
    { id: 'ms', symbol: 'm/s', labels: { uz: 'Metr/soniya', ru: 'Метр/сек', en: 'Meter/sec' }, toBase: 1 },
    { id: 'kmh', symbol: 'km/h', labels: { uz: 'Kilometr/soat', ru: 'Км/час', en: 'Km/hour' }, toBase: 1 / 3.6 },
    { id: 'mph', symbol: 'mph', labels: { uz: 'Mil/soat', ru: 'Миля/час', en: 'Miles/hour' }, toBase: 0.44704 },
  ],
  time: [
    { id: 's', symbol: 's', labels: { uz: 'Soniya', ru: 'Секунда', en: 'Second' }, toBase: 1 },
    { id: 'min', symbol: 'min', labels: { uz: 'Daqiqa', ru: 'Минута', en: 'Minute' }, toBase: 60 },
    { id: 'h', symbol: 'soat', labels: { uz: 'Soat', ru: 'Час', en: 'Hour' }, toBase: 3600 },
    { id: 'day', symbol: 'kun', labels: { uz: 'Kun', ru: 'День', en: 'Day' }, toBase: 86400 },
    { id: 'week', symbol: 'hafta', labels: { uz: 'Hafta', ru: 'Неделя', en: 'Week' }, toBase: 604800 },
  ],
  data: [
    { id: 'B', symbol: 'B', labels: { uz: 'Bayt', ru: 'Байт', en: 'Byte' }, toBase: 1 },
    { id: 'KB', symbol: 'KB', labels: { uz: 'Kilobayt', ru: 'Килобайт', en: 'Kilobyte' }, toBase: 1024 },
    { id: 'MB', symbol: 'MB', labels: { uz: 'Megabayt', ru: 'Мегабайт', en: 'Megabyte' }, toBase: 1024 ** 2 },
    { id: 'GB', symbol: 'GB', labels: { uz: 'Gigabayt', ru: 'Гигабайт', en: 'Gigabyte' }, toBase: 1024 ** 3 },
    { id: 'TB', symbol: 'TB', labels: { uz: 'Terabayt', ru: 'Терабайт', en: 'Terabyte' }, toBase: 1024 ** 4 },
  ],
};

export function convertUnit(
  value: number,
  category: UnitCategory,
  fromId: string,
  toId: string
): number {
  if (!Number.isFinite(value)) return NaN;
  if (fromId === toId) return value;

  if (category === 'temperature') {
    let celsius: number;
    if (fromId === 'C') celsius = value;
    else if (fromId === 'F') celsius = ((value - 32) * 5) / 9;
    else if (fromId === 'K') celsius = value - 273.15;
    else return NaN;

    if (toId === 'C') return celsius;
    if (toId === 'F') return (celsius * 9) / 5 + 32;
    if (toId === 'K') return celsius + 273.15;
    return NaN;
  }

  const list = UNIT_CATEGORIES[category];
  const fromUnit = list.find((u) => u.id === fromId);
  const toUnit = list.find((u) => u.id === toId);
  if (!fromUnit?.toBase || !toUnit?.toBase) return NaN;

  const inBase = value * fromUnit.toBase;
  return inBase / toUnit.toBase;
}

export function formatConvertedValue(num: number): string {
  if (!Number.isFinite(num)) return '—';
  if (Math.abs(num) < 1e-12) return '0';
  if (Math.abs(num) >= 1e12 || Math.abs(num) < 1e-6) {
    return num.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return Number(num.toPrecision(10)).toString();
}
