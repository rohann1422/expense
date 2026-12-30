import { useSelector } from 'react-redux';
import { formatMoney, formatCompactMoney, getCurrencySymbol } from '../utils/format.js';

export function useCurrency() {
  const userCurrency = useSelector((s) => s.auth.user?.preferredCurrency);
  const settingsCurrency = useSelector((s) => s.auth.settings?.currency);
  const currency = settingsCurrency || userCurrency || 'INR';

  return {
    currency,
    symbol: getCurrencySymbol(currency),
    format: (amount) => formatMoney(amount, currency),
    formatCompact: (amount) => formatCompactMoney(amount, currency),
  };
}
