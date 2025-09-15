// Currency utility functions and constants
export const CURRENCIES = {
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro' },
};

export const DEFAULT_CURRENCY = 'ZAR';

// Exchange rates (in a real app, these would come from an API)
export const EXCHANGE_RATES = {
  ZAR: { USD: 0.054, EUR: 0.051, ZAR: 1 },
  USD: { ZAR: 18.5, EUR: 0.94, USD: 1 },
  EUR: { ZAR: 19.6, USD: 1.06, EUR: 1 },
};

export const formatCurrency = (amount, currencyCode = DEFAULT_CURRENCY) => {
  const currency = CURRENCIES[currencyCode];
  if (!currency) return `${amount}`;
  
  // Format number with appropriate decimal places
  const formattedAmount = new Intl.NumberFormat('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  
  return `${currency.symbol}${formattedAmount}`;
};

export const convertCurrency = (amount, fromCurrency, toCurrency) => {
  if (fromCurrency === toCurrency) return amount;
  
  const rate = EXCHANGE_RATES[fromCurrency]?.[toCurrency];
  if (!rate) return amount;
  
  return amount * rate;
};

export const getCurrencySymbol = (currencyCode) => {
  return CURRENCIES[currencyCode]?.symbol || currencyCode;
};
