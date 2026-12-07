import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { formatDateTime } from './lib/convert'
import { DAILY_EUR, DAILY_USD, LAST_USD, LAST_USD_EUR } from './lib/fixtures'

const normalize = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ')

type Route = { status?: number; body?: unknown; fail?: boolean }

/** Simula a AwesomeAPI respondendo conforme a URL. */
function mockApi(routes: Record<string, Route>) {
  const fetch = vi.fn((url: string) => {
    const path = url.replace('https://economia.awesomeapi.com.br/json/', '')
    const route = routes[path]
    if (!route) return Promise.reject(new Error(`URL não mockada: ${path}`))
    if (route.fail) return Promise.reject(new TypeError('Failed to fetch'))
    const status = route.status ?? 200
    return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(route.body) } as Response)
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

const defaultRoutes: Record<string, Route> = {
  'last/USD-BRL': { body: LAST_USD },
  'daily/USD-BRL/7': { body: DAILY_USD },
  'last/EUR-BRL': { body: { EURBRL: LAST_USD_EUR.EURBRL } },
  'daily/EUR-BRL/7': { body: DAILY_EUR },
  'last/USD-BRL,EUR-BRL': { body: LAST_USD_EUR },
  'last/EUR-BRL,USD-BRL': { body: LAST_USD_EUR },
}

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mostra o carregamento e depois converte 100 dólares para reais', async () => {
    mockApi(defaultRoutes)
    render(<App />)

    expect(screen.getByRole('status')).toHaveTextContent('Buscando cotação…')
    expect(normalize((await screen.findByTestId('converted')).textContent)).toBe('R$ 570,04')
    expect(screen.getByTestId('rate')).toHaveTextContent('1 USD = 5,7004 BRL')
    expect(screen.getByTestId('updated')).toHaveTextContent(`Cotação atualizada em ${formatDateTime(1796594477000)}`)
  })

  it('recalcula ao digitar sem chamar a API de novo', async () => {
    const fetch = mockApi(defaultRoutes)
    const user = userEvent.setup()
    render(<App />)
    await screen.findByTestId('converted')
    const calls = fetch.mock.calls.length

    await user.clear(screen.getByLabelText('Valor'))
    await user.type(screen.getByLabelText('Valor'), '1.000,50')
    expect(normalize(screen.getByTestId('converted').textContent)).toBe('R$ 5.703,25')
    expect(fetch).toHaveBeenCalledTimes(calls)
  })

  it('valida o valor digitado', async () => {
    mockApi(defaultRoutes)
    const user = userEvent.setup()
    render(<App />)
    await screen.findByTestId('converted')

    await user.clear(screen.getByLabelText('Valor'))
    expect(screen.getByTestId('result')).toHaveTextContent('Digite um valor para ver a conversão.')

    await user.type(screen.getByLabelText('Valor'), '-3')
    expect(screen.getByText('O valor não pode ser negativo.')).toBeInTheDocument()
    expect(screen.getByLabelText('Valor')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByTestId('converted')).not.toBeInTheDocument()
  })

  it('inverte as moedas', async () => {
    mockApi(defaultRoutes)
    const user = userEvent.setup()
    render(<App />)
    await screen.findByTestId('converted')

    await user.click(screen.getByRole('button', { name: 'Inverter moedas' }))
    expect(screen.getByLabelText('De')).toHaveValue('BRL')
    expect(screen.getByLabelText('Para')).toHaveValue('USD')
    await waitFor(() => expect(normalize(screen.getByTestId('converted').textContent)).toBe('US$ 17,54'))
    expect(screen.getByTestId('rate')).toHaveTextContent('1 BRL = 0,1754 USD')
  })

  it('converte entre duas moedas estrangeiras usando o real como ponte', async () => {
    const fetch = mockApi(defaultRoutes)
    const user = userEvent.setup()
    render(<App />)
    await screen.findByTestId('converted')

    await user.selectOptions(screen.getByLabelText('Para'), 'EUR')
    await waitFor(() => expect(screen.getByTestId('rate')).toHaveTextContent('1 USD = 0,9231 EUR'))
    expect(normalize(screen.getByTestId('converted').textContent)).toBe('€ 92,31')
    expect(fetch).toHaveBeenCalledWith('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL', expect.anything())
  })

  it('mostra o histórico dos últimos dias com a variação', async () => {
    mockApi(defaultRoutes)
    render(<App />)

    const chart = await screen.findByRole('img', { name: /Cotação de USD para BRL/ })
    expect(chart).toHaveAccessibleName('Cotação de USD para BRL de 03/12 a 06/12: foi de 5,6601 para 5,7004 (+0,71%)')
    expect(within(screen.getByRole('list', { name: 'Cotação por dia' })).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByTestId('variation')).toHaveTextContent('▲ +0,71%')
  })

  it('mostra erro com opção de tentar de novo', async () => {
    const fetch = mockApi({ ...defaultRoutes, 'last/USD-BRL': { status: 503 } })
    const user = userEvent.setup()
    render(<App />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('O serviço de cotações está fora do ar agora.')

    fetch.mockImplementation((url: string) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(url.includes('daily') ? DAILY_USD : LAST_USD),
      } as Response),
    )
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(normalize((await screen.findByTestId('converted')).textContent)).toBe('R$ 570,04')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('avisa quando está sem internet', async () => {
    mockApi({ 'last/USD-BRL': { fail: true }, 'daily/USD-BRL/7': { fail: true } })
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com o serviço de cotações.')
    expect(await screen.findByTestId('history-error')).toBeInTheDocument()
  })

  it('não chama a API quando as duas moedas são iguais', async () => {
    const fetch = mockApi(defaultRoutes)
    const user = userEvent.setup()
    render(<App />)
    await screen.findByTestId('converted')

    await user.selectOptions(screen.getByLabelText('De'), 'BRL')
    const calls = fetch.mock.calls.length
    expect(normalize((await screen.findByTestId('converted')).textContent)).toBe('R$ 100,00')
    expect(screen.getByTestId('updated')).toHaveTextContent('Mesma moeda')
    expect(screen.queryByRole('heading', { name: /Últimos dias/ })).not.toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(calls)
  })
})
