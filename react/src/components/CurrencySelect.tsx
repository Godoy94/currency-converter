import { CURRENCIES } from '../lib/currencies'

interface Props {
  id: string
  label: string
  value: string
  onChange: (code: string) => void
}

export function CurrencySelect({ id, label, value, onChange }: Props) {
  return (
    <div className="flex-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-600">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-medium text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
      >
        {CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.flag} {c.code} · {c.name}
          </option>
        ))}
      </select>
    </div>
  )
}
