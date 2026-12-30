import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export const formatCurrency = (amount, symbol = 'Q') => {
  if (amount === undefined || amount === null || isNaN(amount)) return `${symbol} 0.00`;
  return `${symbol} ${Number(amount).toFixed(2)}`;
};

export const formatDate = (dateStr, formatPattern = 'dd/MM/yyyy') => {
  if (!dateStr) return 'N/A';
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    return format(date, formatPattern);
  } catch (error) {
    console.error('Error formatting date', error);
    return dateStr;
  }
};

export const formatDateFriendly = (dateStr) => {
  if (!dateStr) return 'N/A';
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr.split(' ')[0]) : new Date(dateStr);
    return format(date, "d 'de' MMMM, yyyy", { locale: es });
  } catch {
    return dateStr;
  }
};
