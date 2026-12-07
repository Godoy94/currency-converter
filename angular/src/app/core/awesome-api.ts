/** Montagem de URLs e leitura das respostas da AwesomeAPI (https://docs.awesomeapi.com.br). */

export const API_BASE = 'https://economia.awesomeapi.com.br/json';
export const HISTORY_DAYS = 7;

export interface Quote {
  code: string;
  /** Quanto 1 unidade da moeda vale em reais. */
  bid: number;
  /** Momento da cotação em milissegundos. */
  timestamp: number;
}

export interface DailyQuote {
  /** AAAA-MM-DD no horário local. */
  date: string;
  bid: number;
}

export class QuoteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QuoteError';
  }
}

/** Moedas que precisam ser buscadas (o real não tem cotação contra ele mesmo). */
export function codesToFetch(from: string, to: string): string[] {
  return [...new Set([from, to])].filter((code) => code !== 'BRL');
}

export function lastUrl(codes: string[]): string {
  return `${API_BASE}/last/${codes.map((code) => `${code}-BRL`).join(',')}`;
}

export function dailyUrl(code: string, days = HISTORY_DAYS): string {
  return `${API_BASE}/daily/${code}-BRL/${days}`;
}

function toNumber(value: unknown): number {
  const n = typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(n) || n <= 0) throw new QuoteError('A API devolveu uma cotação inválida.');
  return n;
}

export function parseLast(json: unknown, codes: string[]): Record<string, Quote> {
  if (typeof json !== 'object' || json === null) throw new QuoteError('Resposta inesperada da API.');
  const data = json as Record<string, Record<string, unknown> | undefined>;
  const quotes: Record<string, Quote> = {};
  for (const code of codes) {
    const item = data[`${code}BRL`];
    if (!item) throw new QuoteError(`Não encontrei a cotação de ${code}.`);
    quotes[code] = { code, bid: toNumber(item['bid']), timestamp: Number(item['timestamp']) * 1000 };
  }
  return quotes;
}

function localDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** A API manda do mais recente para o mais antigo; aqui devolvo em ordem cronológica, um por dia. */
export function parseDaily(json: unknown): DailyQuote[] {
  if (!Array.isArray(json)) throw new QuoteError('Resposta inesperada da API.');
  const byDate = new Map<string, number>();
  for (const item of json as Record<string, unknown>[]) {
    const date = localDate(Number(item['timestamp']) * 1000);
    if (!byDate.has(date)) byDate.set(date, toNumber(item['bid']));
  }
  return [...byDate.entries()]
    .map(([date, bid]) => ({ date, bid }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function errorMessage(status: number): string {
  if (status === 404) return 'Essa moeda não está disponível na API.';
  if (status === 429) return 'Muitas consultas seguidas. Espere um pouco e tente de novo.';
  if (status >= 500) return 'O serviço de cotações está fora do ar agora. Tente de novo em instantes.';
  return 'Não foi possível buscar a cotação.';
}

export const NETWORK_ERROR = 'Sem conexão com o serviço de cotações. Verifique sua internet.';
