import React, { createContext, useContext } from 'react';
import { DEFAULT_CURRENCY, CURRENCIES } from '../utils/currency';

const CurrencyContext = createContext();

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};

export const CurrencyProvider = ({ children }) => {
  // Always use ZAR - no need for state or localStorage
  const value = {
    currentCurrency: DEFAULT_CURRENCY,
    currencies: CURRENCIES,
    // For backward compatibility, but does nothing since we only support ZAR
    changeCurrency: () => {},
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
};
