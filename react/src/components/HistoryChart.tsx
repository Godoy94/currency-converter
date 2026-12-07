import { formatRate, formatShortDate, variation } from '../lib/convert'

interface Props {
  from: string
  to: string
  history: { date: string; rate: number }[]
}

const WIDTH = 300
const HEIGHT = 100

export function HistoryChart({ from, to, history }: Props) {
  if (history.length < 2) {
    return <p className="text-sm text-slate-500">Ainda não há dados suficientes para o gráfico.</p>
  }

  const rates = history.map((h) => h.rate)
  const min = Math.min(...rates)
  const max = Math.max(...rates)
  const range = max - min || 1
  const points = history
    .map((h, i) => {
      const x = (i / (history.length - 1)) * WIDTH
      const y = HEIGHT - 8 - ((h.rate - min) / range) * (HEIGHT - 16)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const change = variation(history) ?? 0
  const up = change >= 0
  const changeText = `${up ? '+' : ''}${change.toLocaleString('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}%`

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-sm text-slate-500">
          1 {from} em {to}
        </p>
        <p className={`text-sm font-semibold ${up ? 'text-emerald-600' : 'text-rose-600'}`} data-testid="variation">
          {up ? '▲' : '▼'} {changeText}
        </p>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="mt-2 h-28 w-full overflow-visible"
        role="img"
        aria-label={`Cotação de ${from} para ${to} de ${formatShortDate(history[0].date)} a ${formatShortDate(history[history.length - 1].date)}: foi de ${formatRate(rates[0])} para ${formatRate(rates[rates.length - 1])} (${changeText})`}
      >
        <polyline points={points} fill="none" stroke={up ? '#059669' : '#e11d48'} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-xs sm:grid-cols-7" aria-label="Cotação por dia">
        {history.map((h) => (
          <li key={h.date} className="rounded-lg bg-slate-50 p-2 text-center">
            <span className="block text-slate-500">{formatShortDate(h.date)}</span>
            <span className="font-semibold tabular-nums text-slate-800">{formatRate(h.rate)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">
        Mínima {formatRate(min)} · Máxima {formatRate(max)}
      </p>
    </div>
  )
}
