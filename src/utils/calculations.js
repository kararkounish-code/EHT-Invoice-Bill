const ONES = [
  '',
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

const TENS = [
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

function twoDigitsToWords(num) {
  if (num < 20) return ONES[num];
  const ten = Math.floor(num / 10);
  const one = num % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(num) {
  const hundred = Math.floor(num / 100);
  const rem = num % 100;
  const parts = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

function integerToIndianWords(n) {
  if (n === 0) return 'zero';
  const parts = [];

  const crores = Math.floor(n / 10000000);
  n %= 10000000;
  const lakhs = Math.floor(n / 100000);
  n %= 100000;
  const thousands = Math.floor(n / 1000);
  n %= 1000;

  if (crores > 0) parts.push(`${integerToIndianWords(crores)} crore`);
  if (lakhs > 0) parts.push(`${twoDigitsToWords(lakhs)} lakh`);
  if (thousands > 0) parts.push(`${twoDigitsToWords(thousands)} thousand`);
  if (n > 0) parts.push(threeDigitsToWords(n));

  return parts.join(' ').trim();
}

/**
 * Converts a numeric rupee value to Indian English words matching:
 * e.g. 25512 -> "Twenty five thousand five hundred twelve only."
 */
export function numberToIndianWords(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 'Zero only.';

  const rounded = Math.round(num * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  let phrase = integerToIndianWords(rupees);
  if (paise > 0) {
    phrase += ` and ${twoDigitsToWords(paise)} paise`;
  }
  const capitalized = phrase.charAt(0).toUpperCase() + phrase.slice(1);
  return `${capitalized} only.`;
}

export function round2(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '0.00';
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatPlain2(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '0.00';
  return num.toFixed(2);
}

export function hasNumericValue(val) {
  return val !== '' && val !== null && val !== undefined && Number.isFinite(Number(val));
}

export function hasRowAmount(item) {
  if (!item) return false;
  if (item.manualAmount) {
    return hasNumericValue(item.amount);
  }
  return hasNumericValue(item.qtyKgs) && hasNumericValue(item.ratePerKg);
}

/**
 * Computes all invoice totals from raw invoice state while respecting any manual overrides.
 */
export function computeInvoiceTotals(invoice) {
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const hasCalculated =
    items.some((item) => hasRowAmount(item)) ||
    Boolean(invoice.manualTotalOverride) ||
    Boolean(invoice.manualRoundOffOverride);

  const taxableValue = round2(
    items.reduce((sum, item) => {
      if (!hasRowAmount(item)) return sum;
      const amount = item.manualAmount
        ? Number(item.amount) || 0
        : round2((Number(item.qtyKgs) || 0) * (Number(item.ratePerKg) || 0));
      return sum + amount;
    }, 0)
  );

  const cgstRate = Number(invoice.cgstRate) || 0;
  const sgstRate = Number(invoice.sgstRate) || 0;
  const igstRate = Number(invoice.igstRate) || 0;

  const cgstAmount = round2((taxableValue * cgstRate) / 100);
  const sgstAmount = round2((taxableValue * sgstRate) / 100);
  const igstAmount = round2((taxableValue * igstRate) / 100);

  const subTotal = round2(taxableValue + cgstAmount + sgstAmount + igstAmount);

  let totalValue;
  let roundOff;

  if (invoice.manualTotalOverride) {
    totalValue = round2(Number(invoice.manualTotalValue) || 0);
    roundOff = round2(totalValue - subTotal);
  } else if (invoice.manualRoundOffOverride) {
    roundOff = round2(Number(invoice.manualRoundOff) || 0);
    totalValue = round2(subTotal + roundOff);
  } else {
    // Always round UP to next greater whole integer using Math.ceil()
    totalValue = Math.ceil(subTotal - 1e-9);
    roundOff = round2(totalValue - subTotal);
  }

  const amountInWords = numberToIndianWords(totalValue);

  return {
    hasCalculated,
    taxableValue,
    cgstAmount,
    sgstAmount,
    igstAmount,
    subTotal,
    roundOff,
    totalValue,
    amountInWords,
  };
}

export function getTodayDDMMYYYY() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}
