import { useEffect, useState } from 'react'
import { fetchHistory, fetchQuotes } from './api/quotes'
import { CurrencySelect } from './components/CurrencySelect'
import { HistoryChart } from './components/HistoryChart'
import { codesToFetch, QuoteError, type Quote } from './lib/awesome-api'
import {
  amountError,
  formatDateTime,
  formatMoney,
  formatRate,
  lastUpdate,
  pairHistory,
  parseAmount,
  rateBetween,
} from './lib/convert'
import { findCurrency } from './lib/currencies'

/** `key` guarda para qual consulta o dado veio, para não mostrar cotação velha ao trocar de moeda. */
type Result<T> = { key: string; status: 'error'; message: string } | { key: string; status: 'ready'; data: T }
type Load<T> = { status: 'loading' } | Result<T>

type History = { date: string; rate: number }[]

const messageOf = (error: unknown) => (error instanceof QuoteError ? error.message : 'Algo deu errado ao buscar a cotação.')

export default function App() {
  const [amount, setAmount] = useState('100')
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('BRL')
  const [reload, setReload] = useState(0)
  const [quotes, setQuotes] = useState<Result<Record<string, Quote>> | null>(null)
  const [history, setHistory] = useState<Result<History> | null>(null)
  const key = `${from}-${to}-${reload}`

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    fetchQuotes(codesToFetch(from, to), signal)
      .then((data) => setQuotes({ key, status: 'ready', data }))
      .catch((error) => !signal.aborted && setQuotes({ key, status: 'error', message: messageOf(error) }))

    if (from !== to) {
      Promise.all([fetchHistory(from, signal), fetchHistory(to, signal)])
        .then(([fromDaily, toDaily]) => setHistory({ key, status: 'ready', data: pairHistory(fromDaily, toDaily) }))
        .catch((error) => !signal.aborted && setHistory({ key, status: 'error', message: messageOf(error) }))
    }

    return () => controller.abort()
  }, [from, to, key])

  const quotesState: Load<Record<string, Quote>> = quotes?.key === key ? quotes : { status: 'loading' }
  const historyState: Load<History> = history?.key === key ? history : { status: 'loading' }
  const error = amountError(amount)
  const value = parseAmount(amount)
  const fromCurrency = findCurrency(from)
  const toCurrency = findCurrency(to)

  function swap() {
    setFrom(to)
    setTo(from)
  }

  let result = null
  if (quotesState.status === 'ready') {
    const rate = rateBetween(from, to, quotesState.data)
    const updated = lastUpdate(quotesState.data)
    result = (
      <div data-testid="result">
        {value === null || error ? (
          <p className="text-slate-500">Digite um valor para ver a conversão.</p>
        ) : (
          <>
            <p className="text-sm text-slate-500">
              {formatMoney(value, from)} {fromCurrency.name.toLowerCase()} =
            </p>
            <p className="mt-1 text-4xl font-black tracking-tight text-slate-900 tabular-nums" data-testid="converted">
              {formatMoney(value * rate, to)}
            </p>
          </>
        )}
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
          <p data-testid="rate">
            1 {from} = {formatRate(rate)} {to}
          </p>
          <p>
            1 {to} = {formatRate(1 / rate)} {from}
          </p>
        </div>
        <p className="mt-2 text-xs text-slate-400" data-testid="updated">
          {updated ? `Cotação atualizada em ${formatDateTime(updated)}` : 'Mesma moeda, sem cotação para buscar.'}
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-sky-600">Câmbio</p>
          <h1 className="text-4xl font-black tracking-tight text-slate-900">Conversor de Moedas</h1>
          <p className="mt-2 text-slate-600">Cotações comerciais atualizadas pela AwesomeAPI.</p>
        </header>

        <main className="space-y-6">
          <section aria-labelledby="conversor-titulo" className="rounded-3xl bg-white p-6 shadow-lg shadow-sky-100 ring-1 ring-slate-200">
            <h2 id="conversor-titulo" className="sr-only">
              Converter valor
            </h2>
            <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-4">
              <div>
                <label htmlFor="amount" className="text-sm font-medium text-slate-600">
                  Valor
                </label>
                <div className="relative mt-1">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-xl">
                    {fromCurrency.flag}
                  </span>
                  <input
                    id="amount"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? 'amount-erro' : undefined}
                    className="w-full rounded-xl border border-slate-300 py-3 pl-12 pr-4 text-2xl font-bold text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100 aria-[invalid=true]:border-rose-400"
                  />
                </div>
                {error && (
                  <p id="amount-erro" className="mt-1 text-sm text-rose-600">
                    {error}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
                <CurrencySelect id="from" label="De" value={from} onChange={setFrom} />
                <button
                  type="button"
                  onClick={swap}
                  aria-label="Inverter moedas"
                  title="Inverter moedas"
                  className="grid size-12 shrink-0 place-items-center self-center rounded-full border border-slate-300 bg-white text-xl text-sky-700 shadow-sm transition hover:rotate-180 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                >
                  ⇄
                </button>
                <CurrencySelect id="to" label="Para" value={to} onChange={setTo} />
              </div>
            </form>

            <div className="mt-6 min-h-36 rounded-2xl bg-slate-50 p-5" aria-live="polite" aria-busy={quotesState.status === 'loading'}>
              {quotesState.status === 'loading' && (
                <p role="status" className="flex items-center gap-3 text-slate-500">
                  <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-sky-200 border-t-sky-600" />
                  Buscando cotação…
                </p>
              )}
              {quotesState.status === 'error' && (
                <div role="alert" className="text-rose-700">
                  <p className="font-semibold">Não consegui buscar a cotação.</p>
                  <p className="text-sm">{quotesState.message}</p>
                  <button
                    type="button"
                    onClick={() => setReload((n) => n + 1)}
                    className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                  >
                    Tentar de novo
                  </button>
                </div>
              )}
              {result}
            </div>

            {quotesState.status === 'ready' && from !== to && (
              <button
                type="button"
                onClick={() => setReload((n) => n + 1)}
                className="mt-3 text-sm font-medium text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500"
              >
                ↻ Atualizar cotação
              </button>
            )}
          </section>

          {from !== to && (
            <section aria-labelledby="historico-titulo" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h2 id="historico-titulo" className="font-bold text-slate-900">
                Últimos dias · {fromCurrency.flag} {from} → {toCurrency.flag} {to}
              </h2>
              <div className="mt-4">
                {historyState.status === 'loading' && <p className="text-sm text-slate-500">Carregando histórico…</p>}
                {historyState.status === 'error' && (
                  <p className="text-sm text-rose-600" data-testid="history-error">
                    Não foi possível carregar o histórico. {historyState.message}
                  </p>
                )}
                {historyState.status === 'ready' && <HistoryChart from={from} to={to} history={historyState.data} />}
              </div>
            </section>
          )}
        </main>

        <footer className="mt-8 text-center text-xs text-slate-400">
          Valores de referência (cotação comercial de compra). Fonte:{' '}
          <a href="https://docs.awesomeapi.com.br/api-de-moedas" className="underline hover:text-slate-600">
            AwesomeAPI
          </a>
          .
        </footer>
      </div>
    </div>
  )
}
