import type { DailyQuote, Quote } from './awesome-api';

/** Quanto 1 unidade de `from` vale em `to`, usando o real como ponte. */
export function rateBetween(from: string, to: string, quotes: Record<string, Quote>): number {
  if (from === to) return 1;
  const inBrl = (code: string) => {
    if (code === 'BRL') return 1;
    const quote = quotes[code];
    if (!quote) throw new Error(`Cotação de ${code} não carregada`);
    return quote.bid;
  };
  return inBrl(from) / inBrl(to);
}

/** Cotação mais recente entre as usadas na conversão. */
export function lastUpdate(quotes: Record<string, Quote>): number | null {
  const times = Object.values(quotes).map((q) => q.timestamp);
  return times.length ? Math.max(...times) : null;
}

/**
 * Junta os históricos das duas moedas contra o real para ter o histórico do par.
 * Se uma das moedas é o próprio real, o histórico dela é null (vale sempre 1).
 */
export function pairHistory(from: DailyQuote[] | null, to: DailyQuote[] | null): { date: string; rate: number }[] {
  if (!from && !to) return [];
  const base = from ?? to!;
  const toByDate = new Map((to ?? []).map((d) => [d.date, d.bid]));
  const fromByDate = new Map((from ?? []).map((d) => [d.date, d.bid]));
  return base
    .filter((d) => (!from || fromByDate.has(d.date)) && (!to || toByDate.has(d.date)))
    .map((d) => ({
      date: d.date,
      rate: (from ? fromByDate.get(d.date)! : 1) / (to ? toByDate.get(d.date)! : 1),
    }));
}

export function variation(history: { rate: number }[]): number | null {
  if (history.length < 2) return null;
  const first = history[0].rate;
  const last = history[history.length - 1].rate;
  return ((last - first) / first) * 100;
}

/** Lê "1.234,56", "10,5", "10.5" ou "R$ 30". Devolve null se não for número. */
export function parseAmount(input: string): number | null {
  let text = input.replace(/R\$/gi, '').replace(/\s/g, '');
  if (text === '') return null;
  const negative = text.startsWith('-');
  if (negative) text = text.slice(1);
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  return negative ? -value : value;
}

export function amountError(input: string): string | null {
  if (input.trim() === '') return null;
  const value = parseAmount(input);
  if (value === null) return 'Digite um número válido, por exemplo 150,00.';
  if (value < 0) return 'O valor não pode ser negativo.';
  return null;
}

export function formatMoney(value: number, code: string): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: code }).format(value);
}

/** Taxas pequenas (peso, iene) precisam de mais casas decimais. */
export function formatRate(rate: number): string {
  const digits = rate < 0.01 ? 6 : 4;
  return rate.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

export function formatShortDate(iso: string): string {
  const [, month, day] = iso.split('-');
  return `${day}/${month}`;
}
