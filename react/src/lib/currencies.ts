export interface Currency {
  code: string;
  name: string;
  flag: string;
}

/** Todas têm par com o real na AwesomeAPI (ex.: USD-BRL), então qualquer conversão passa pelo BRL. */
export const CURRENCIES: Currency[] = [
  { code: 'BRL', name: 'Real brasileiro', flag: '🇧🇷' },
  { code: 'USD', name: 'Dólar americano', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺' },
  { code: 'GBP', name: 'Libra esterlina', flag: '🇬🇧' },
  { code: 'ARS', name: 'Peso argentino', flag: '🇦🇷' },
  { code: 'JPY', name: 'Iene japonês', flag: '🇯🇵' },
  { code: 'CAD', name: 'Dólar canadense', flag: '🇨🇦' },
  { code: 'AUD', name: 'Dólar australiano', flag: '🇦🇺' },
  { code: 'CHF', name: 'Franco suíço', flag: '🇨🇭' },
  { code: 'CNY', name: 'Yuan chinês', flag: '🇨🇳' },
];

export function findCurrency(code: string): Currency {
  return CURRENCIES.find((c) => c.code === code) ?? { code, name: code, flag: '🏳️' };
}
