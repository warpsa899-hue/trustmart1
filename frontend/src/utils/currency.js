// Currency utility functions and constants - South African Rand only
export const CURRENCIES = {
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
};

export const DEFAULT_CURRENCY = 'ZAR';

// Since we only use ZAR, no exchange rates needed
export const formatCurrency = (amount) => {
  if (typeof amount !== 'number' || isNaN(amount)) return 'R0.00';
  
  // Format number with South African locale
  const formattedAmount = new Intl.NumberFormat('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  
  return `R${formattedAmount}`;
};

// Simplified since we only use one currency
export const getCurrencySymbol = () => {
  return 'R';
};

// Helper function to parse currency input
export const parseCurrency = (currencyString) => {
  if (typeof currencyString === 'number') return currencyString;
  if (typeof currencyString === 'string') {
    // Remove currency symbol and parse
    const cleaned = currencyString.replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};
