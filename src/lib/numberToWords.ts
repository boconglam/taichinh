import type { CurrencyCode, LanguageCode } from '../types/finance';

const VI_DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const VI_GROUPS = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

function readViThreeDigits(num: number, isFirstGroup: boolean): string {
  const hundreds = Math.floor(num / 100);
  const tens = Math.floor((num % 100) / 10);
  const ones = num % 10;

  if (hundreds === 0 && tens === 0 && ones === 0) return '';

  const parts: string[] = [];

  if (hundreds > 0 || !isFirstGroup) {
    parts.push(`${VI_DIGITS[hundreds]} trăm`);
  }

  if (tens === 0) {
    if (ones > 0 && (hundreds > 0 || !isFirstGroup)) {
      parts.push('lẻ');
    }
  } else if (tens === 1) {
    parts.push('mười');
  } else {
    parts.push(`${VI_DIGITS[tens]} mươi`);
  }

  if (ones > 0) {
    if (ones === 1 && tens >= 2) {
      parts.push('mốt');
    } else if (ones === 5 && tens >= 1) {
      parts.push('lăm');
    } else {
      parts.push(VI_DIGITS[ones]);
    }
  }

  return parts.join(' ');
}

function integerToViWords(absInt: number): string {
  if (absInt === 0) return 'không';

  const groups: number[] = [];
  let remaining = absInt;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const val = groups[i];
    if (val === 0) continue;
    const isFirstGroup = parts.length === 0;
    const text = readViThreeDigits(val, isFirstGroup);
    if (text) {
      const unit = VI_GROUPS[i] || '';
      parts.push(unit ? `${text} ${unit}` : text);
    }
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

const EN_ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const EN_TENS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
];
const EN_GROUPS = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion'];

function readEnThreeDigits(num: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(num / 100);
  const rem = num % 100;

  if (hundreds > 0) {
    parts.push(`${EN_ONES[hundreds]} hundred`);
  }
  if (rem > 0) {
    if (rem < 20) {
      parts.push(EN_ONES[rem]);
    } else {
      const tens = Math.floor(rem / 10);
      const ones = rem % 10;
      parts.push(ones > 0 ? `${EN_TENS[tens]}-${EN_ONES[ones]}` : EN_TENS[tens]);
    }
  }
  return parts.join(' ');
}

function integerToEnWords(absInt: number): string {
  if (absInt === 0) return 'zero';

  const groups: number[] = [];
  let remaining = absInt;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const val = groups[i];
    if (val === 0) continue;
    const text = readEnThreeDigits(val);
    const unit = EN_GROUPS[i] || '';
    parts.push(unit ? `${text} ${unit}` : text);
  }

  return parts.join(' ').trim();
}

function capitalizeFirst(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const VI_CURRENCY_UNIT: Record<CurrencyCode, string> = {
  VND: 'đồng',
  USD: 'đô la Mỹ',
  JPY: 'yên Nhật',
  KRW: 'won Hàn Quốc',
};

const EN_CURRENCY_UNIT: Record<CurrencyCode, { singular: string; plural: string }> = {
  VND: { singular: 'dong', plural: 'dong' },
  USD: { singular: 'dollar', plural: 'dollars' },
  JPY: { singular: 'yen', plural: 'yen' },
  KRW: { singular: 'won', plural: 'won' },
};

export function parseAmountInput(
  value: string | number | null | undefined,
  currency: CurrencyCode = 'VND'
): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (!value) return 0;

  const trimmed = String(value).trim();
  if (!trimmed) return 0;

  const isNegative = trimmed.startsWith('-');
  const unsigned = trimmed.replace(/[^0-9.,]/g, '');
  if (!unsigned) return 0;

  let parsed = 0;
  if (currency === 'USD') {
    const lastDot = unsigned.lastIndexOf('.');
    const lastComma = unsigned.lastIndexOf(',');
    const sepIdx = Math.max(lastDot, lastComma);
    const afterSep = sepIdx >= 0 ? unsigned.slice(sepIdx + 1) : '';
    const sepCount = (unsigned.match(/[.,]/g) || []).length;

    // Treat single separator followed by 1-2 digits as decimal point
    if (sepIdx >= 0 && afterSep.length > 0 && afterSep.length <= 2 && sepCount === 1) {
      const normalized = `${unsigned.slice(0, sepIdx).replace(/[.,]/g, '')}.${afterSep}`;
      parsed = Number(normalized);
    } else if (lastDot > lastComma && afterSep.length > 0 && afterSep.length <= 2) {
      const normalized = `${unsigned.slice(0, lastDot).replace(/[.,]/g, '')}.${afterSep}`;
      parsed = Number(normalized);
    } else {
      parsed = Number(unsigned.replace(/[.,]/g, ''));
    }
  } else {
    // VND, JPY, KRW are integer currencies; dots/commas on mobile keypads are thousand separators
    parsed = Number(unsigned.replace(/[.,]/g, ''));
  }

  if (!Number.isFinite(parsed)) return 0;
  return isNegative ? -parsed : parsed;
}

export function formatCurrencyInWords(
  amount: number | string,
  currency: CurrencyCode = 'VND',
  language: LanguageCode = 'vi',
  hideAmounts = false
): string {
  if (hideAmounts) return '••••••••';

  const numericAmount =
    typeof amount === 'string' ? parseAmountInput(amount, currency) : amount;
  if (!Number.isFinite(numericAmount)) return '';

  const isNegative = numericAmount < 0;
  const absVal = Math.abs(numericAmount);
  const whole = Math.floor(currency === 'USD' ? absVal : Math.round(absVal));
  const cents = currency === 'USD' ? Math.round((absVal - whole) * 100) : 0;

  if (language === 'vi') {
    const wholeWords = integerToViWords(whole);
    const prefix = isNegative && (whole > 0 || cents > 0) ? 'âm ' : '';
    const unit = VI_CURRENCY_UNIT[currency];
    if (currency === 'USD' && cents > 0) {
      const centWords = integerToViWords(cents);
      return capitalizeFirst(`${prefix}${wholeWords} ${unit} ${centWords} xu`);
    }
    return capitalizeFirst(`${prefix}${wholeWords} ${unit}`);
  }

  const wholeWords = integerToEnWords(whole);
  const prefix = isNegative && (whole > 0 || cents > 0) ? 'minus ' : '';
  const unitObj = EN_CURRENCY_UNIT[currency];
  const unit = whole === 1 ? unitObj.singular : unitObj.plural;
  if (currency === 'USD' && cents > 0) {
    const centWords = integerToEnWords(cents);
    const centUnit = cents === 1 ? 'cent' : 'cents';
    return capitalizeFirst(`${prefix}${wholeWords} ${unit} and ${centWords} ${centUnit}`);
  }
  return capitalizeFirst(`${prefix}${wholeWords} ${unit}`);
}
