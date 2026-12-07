import type { Quote } from './awesome-api';
import {
  amountError,
  formatDateTime,
  formatMoney,
  formatRate,
  formatShortDate,
  lastUpdate,
  pairHistory,
  parseAmount,
  rateBetween,
  variation,
} from './convert';
import { findCurrency } from './currencies';

const quotes: Record<string, Quote> = {
  USD: { code: 'USD', bid: 5, timestamp: 1000 },
  EUR: { code: 'EUR', bid: 6, timestamp: 3000 },
};

const normalize = (text: string) => text.replace(/\s/g, ' ');

describe('rateBetween', () => {
  it('converte de e para o real', () => {
    expect(rateBetween('USD', 'BRL', quotes)).toBe(5);
    expect(rateBetween('BRL', 'USD', quotes)).toBe(0.2);
  });

  it('usa o real como ponte entre duas moedas estrangeiras', () => {
    expect(rateBetween('EUR', 'USD', quotes)).toBeCloseTo(1.2);
    expect(rateBetween('USD', 'EUR', quotes)).toBeCloseTo(0.8333, 4);
  });

  it('retorna 1 para a mesma moeda', () => {
    expect(rateBetween('USD', 'USD', {})).toBe(1);
  });

  it('falha se a cotação não foi carregada', () => {
    expect(() => rateBetween('GBP', 'BRL', quotes)).toThrow();
  });

  it('pega a cotação mais recente para mostrar a hora', () => {
    expect(lastUpdate(quotes)).toBe(3000);
    expect(lastUpdate({})).toBeNull();
  });
});

describe('pairHistory', () => {
  const usd = [
    { date: '2026-12-03', bid: 5 },
    { date: '2026-12-04', bid: 5.5 },
  ];
  const eur = [
    { date: '2026-12-03', bid: 6 },
    { date: '2026-12-04', bid: 5.5 },
  ];

  it('usa o histórico direto quando uma das moedas é o real', () => {
    expect(pairHistory(usd, null)).toEqual([
      { date: '2026-12-03', rate: 5 },
      { date: '2026-12-04', rate: 5.5 },
    ]);
    expect(pairHistory(null, usd)[0].rate).toBe(0.2);
  });

  it('cruza as duas moedas pelo dia e ignora dias que só uma tem', () => {
    const result = pairHistory([...usd, { date: '2026-12-05', bid: 5.6 }], eur);
    expect(result.map((r) => r.date)).toEqual(['2026-12-03', '2026-12-04']);
    expect(result[0].rate).toBeCloseTo(0.8333, 4);
    expect(result[1].rate).toBe(1);
  });

  it('calcula a variação do período', () => {
    expect(variation([{ rate: 5 }, { rate: 5.5 }])).toBeCloseTo(10);
    expect(variation([{ rate: 5 }])).toBeNull();
    expect(pairHistory(null, null)).toEqual([]);
  });
});

describe('valor digitado', () => {
  it.each([
    ['100', 100],
    ['1.234,56', 1234.56],
    ['10,5', 10.5],
    ['10.5', 10.5],
    ['R$ 30', 30],
  ])('lê "%s"', (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it('valida o valor', () => {
    expect(amountError('')).toBeNull();
    expect(amountError('abc')).toContain('número válido');
    expect(amountError('-5')).toBe('O valor não pode ser negativo.');
    expect(amountError('12,50')).toBeNull();
  });
});

describe('formatação', () => {
  it('formata dinheiro de cada moeda em pt-BR', () => {
    expect(normalize(formatMoney(1234.5, 'BRL'))).toBe('R$ 1.234,50');
    expect(normalize(formatMoney(10, 'USD'))).toBe('US$ 10,00');
    expect(normalize(formatMoney(10, 'EUR'))).toBe('€ 10,00');
  });

  it('usa mais casas decimais para taxas pequenas', () => {
    expect(formatRate(5.70041)).toBe('5,7004');
    expect(formatRate(0.003518)).toBe('0,003518');
  });

  it('formata data e hora', () => {
    expect(formatDateTime(new Date(2026, 11, 7, 0, 43).getTime())).toBe('07/12/2026 às 00:43');
    expect(formatShortDate('2026-12-04')).toBe('04/12');
  });

  it('encontra o nome da moeda', () => {
    expect(findCurrency('USD').name).toBe('Dólar americano');
    expect(findCurrency('XYZ').name).toBe('XYZ');
  });
});
