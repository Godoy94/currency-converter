import {
  codesToFetch,
  dailyUrl,
  errorMessage,
  lastUrl,
  parseDaily,
  parseLast,
  QuoteError,
} from './awesome-api';
import { DAILY_USD, LAST_USD_EUR } from './fixtures';

describe('AwesomeAPI', () => {
  it('decide quais moedas buscar, sem o real e sem repetir', () => {
    expect(codesToFetch('USD', 'EUR')).toEqual(['USD', 'EUR']);
    expect(codesToFetch('BRL', 'USD')).toEqual(['USD']);
    expect(codesToFetch('USD', 'USD')).toEqual(['USD']);
    expect(codesToFetch('BRL', 'BRL')).toEqual([]);
  });

  it('monta as URLs', () => {
    expect(lastUrl(['USD', 'EUR'])).toBe('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL');
    expect(dailyUrl('USD')).toBe('https://economia.awesomeapi.com.br/json/daily/USD-BRL/7');
    expect(dailyUrl('EUR', 15)).toBe('https://economia.awesomeapi.com.br/json/daily/EUR-BRL/15');
  });

  it('lê a última cotação convertendo texto em número e segundos em milissegundos', () => {
    const quotes = parseLast(LAST_USD_EUR, ['USD', 'EUR']);
    expect(quotes['USD']).toEqual({ code: 'USD', bid: 5.7004, timestamp: 1796594477000 });
    expect(quotes['EUR'].bid).toBe(6.1753);
  });

  it('avisa quando falta uma moeda ou a cotação é inválida', () => {
    expect(() => parseLast(LAST_USD_EUR, ['GBP'])).toThrow('Não encontrei a cotação de GBP.');
    expect(() => parseLast({ USDBRL: { bid: 'abc', timestamp: '1' } }, ['USD'])).toThrow(QuoteError);
    expect(() => parseLast(null, ['USD'])).toThrow('Resposta inesperada da API.');
  });

  it('lê o histórico em ordem cronológica, um valor por dia', () => {
    const daily = parseDaily([...DAILY_USD, { bid: '5.6000', timestamp: '1796337000' }]);
    expect(daily.map((d) => d.bid)).toEqual([5.6601, 5.7034, 5.7004]);
    expect(daily).toHaveLength(3);
    expect(daily[0].date < daily[2].date).toBe(true);
  });

  it('recusa histórico que não é lista', () => {
    expect(() => parseDaily({})).toThrow(QuoteError);
  });

  it('traduz os erros HTTP', () => {
    expect(errorMessage(404)).toContain('não está disponível');
    expect(errorMessage(429)).toContain('Muitas consultas');
    expect(errorMessage(503)).toContain('fora do ar');
    expect(errorMessage(400)).toBe('Não foi possível buscar a cotação.');
  });
});
