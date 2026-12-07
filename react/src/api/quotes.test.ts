import { DAILY_USD, LAST_USD_EUR } from '../lib/fixtures'
import { fetchHistory, fetchQuotes } from './quotes'

function mockFetch(response: Partial<Response> | Error) {
  const fn = vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response as Response)))
  vi.stubGlobal('fetch', fn)
  return fn
}

const ok = (body: unknown): Partial<Response> => ({ ok: true, status: 200, json: () => Promise.resolve(body) })

describe('api de cotações', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('busca as últimas cotações na URL certa', async () => {
    const fetch = mockFetch(ok(LAST_USD_EUR))
    const quotes = await fetchQuotes(['USD', 'EUR'])
    expect(fetch).toHaveBeenCalledWith('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL', expect.anything())
    expect(quotes['EUR'].bid).toBe(6.1753)
  })

  it('não chama a API quando só tem real', async () => {
    const fetch = mockFetch(ok({}))
    expect(await fetchQuotes([])).toEqual({})
    expect(await fetchHistory('BRL')).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('busca o histórico dos últimos dias', async () => {
    const fetch = mockFetch(ok(DAILY_USD))
    const history = await fetchHistory('USD')
    expect(fetch).toHaveBeenCalledWith('https://economia.awesomeapi.com.br/json/daily/USD-BRL/7', expect.anything())
    expect(history).toHaveLength(3)
  })

  it('traduz erro HTTP e falha de rede', async () => {
    mockFetch({ ok: false, status: 404 })
    await expect(fetchQuotes(['USD'])).rejects.toThrow('Essa moeda não está disponível na API.')
    mockFetch(new TypeError('Failed to fetch'))
    await expect(fetchQuotes(['USD'])).rejects.toThrow('Sem conexão com o serviço de cotações.')
  })
})
