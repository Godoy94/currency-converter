import {
  dailyUrl,
  errorMessage,
  lastUrl,
  NETWORK_ERROR,
  parseDaily,
  parseLast,
  QuoteError,
  type DailyQuote,
  type Quote,
} from '../lib/awesome-api'

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new QuoteError(NETWORK_ERROR)
  }
  if (!response.ok) throw new QuoteError(errorMessage(response.status))
  return response.json()
}

export async function fetchQuotes(codes: string[], signal?: AbortSignal): Promise<Record<string, Quote>> {
  if (codes.length === 0) return {}
  return parseLast(await getJson(lastUrl(codes), signal), codes)
}

export async function fetchHistory(code: string, signal?: AbortSignal): Promise<DailyQuote[] | null> {
  if (code === 'BRL') return null
  return parseDaily(await getJson(dailyUrl(code), signal))
}
