/** Respostas reais da AwesomeAPI (resumidas) usadas nos testes. */
export const LAST_USD_EUR = {
  USDBRL: {
    code: 'USD',
    codein: 'BRL',
    name: 'Dólar Americano/Real Brasileiro',
    bid: '5.7004',
    ask: '5.7009',
    timestamp: '1796594477',
    create_date: '2026-12-06 19:01:17',
  },
  EURBRL: {
    code: 'EUR',
    codein: 'BRL',
    name: 'Euro/Real Brasileiro',
    bid: '6.1753',
    ask: '6.1773',
    timestamp: '1796614994',
    create_date: '2026-12-07 00:43:14',
  },
};

export const LAST_USD = { USDBRL: LAST_USD_EUR.USDBRL };

/** Do mais recente para o mais antigo, como a API manda. */
export const DAILY_USD = [
  { code: 'USD', codein: 'BRL', bid: '5.7004', timestamp: '1796594477' },
  { bid: '5.7034', timestamp: '1796422029' },
  { bid: '5.6601', timestamp: '1796337006' },
];

export const DAILY_EUR = [
  { code: 'EUR', codein: 'BRL', bid: '6.1753', timestamp: '1796614994' },
  { bid: '6.1600', timestamp: '1796422029' },
  { bid: '6.1000', timestamp: '1796337006' },
];
