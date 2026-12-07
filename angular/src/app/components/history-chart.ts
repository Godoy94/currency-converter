import { Component, computed, input } from '@angular/core';
import { formatRate, formatShortDate, variation } from '../core/convert';

const WIDTH = 300;
const HEIGHT = 100;

@Component({
  selector: 'app-history-chart',
  host: { class: 'block' },
  template: `
    @if (history().length < 2) {
      <p class="text-sm text-slate-500">Ainda não há dados suficientes para o gráfico.</p>
    } @else {
      <div class="flex items-baseline justify-between">
        <p class="text-sm text-slate-500">1 {{ from() }} em {{ to() }}</p>
        <p class="text-sm font-semibold" [class]="up() ? 'text-emerald-600' : 'text-rose-600'" data-testid="variation">
          {{ up() ? '▲' : '▼' }} {{ changeText() }}
        </p>
      </div>
      <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" preserveAspectRatio="none" class="mt-2 h-28 w-full overflow-visible" role="img" [attr.aria-label]="label()">
        <polyline
          [attr.points]="points()"
          fill="none"
          [attr.stroke]="up() ? '#059669' : '#e11d48'"
          stroke-width="3"
          stroke-linejoin="round"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <ul class="mt-3 grid grid-cols-3 gap-2 text-xs sm:grid-cols-7" aria-label="Cotação por dia">
        @for (h of history(); track h.date) {
          <li class="rounded-lg bg-slate-50 p-2 text-center">
            <span class="block text-slate-500">{{ shortDate(h.date) }}</span>
            <span class="font-semibold tabular-nums text-slate-800">{{ rate(h.rate) }}</span>
          </li>
        }
      </ul>
      <p class="mt-2 text-xs text-slate-500">Mínima {{ rate(min()) }} · Máxima {{ rate(max()) }}</p>
    }
  `,
})
export class HistoryChart {
  readonly from = input.required<string>();
  readonly to = input.required<string>();
  readonly history = input.required<{ date: string; rate: number }[]>();

  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  protected readonly rate = formatRate;
  protected readonly shortDate = formatShortDate;

  private readonly rates = computed(() => this.history().map((h) => h.rate));
  protected readonly min = computed(() => Math.min(...this.rates()));
  protected readonly max = computed(() => Math.max(...this.rates()));
  private readonly change = computed(() => variation(this.history()) ?? 0);
  protected readonly up = computed(() => this.change() >= 0);
  protected readonly changeText = computed(() => {
    const value = this.change().toLocaleString('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
    return `${this.up() ? '+' : ''}${value}%`;
  });

  protected readonly points = computed(() => {
    const history = this.history();
    const range = this.max() - this.min() || 1;
    return history
      .map((h, i) => {
        const x = (i / (history.length - 1)) * WIDTH;
        const y = HEIGHT - 8 - ((h.rate - this.min()) / range) * (HEIGHT - 16);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  protected readonly label = computed(() => {
    const history = this.history();
    const rates = this.rates();
    return `Cotação de ${this.from()} para ${this.to()} de ${formatShortDate(history[0].date)} a ${formatShortDate(
      history[history.length - 1].date,
    )}: foi de ${formatRate(rates[0])} para ${formatRate(rates[rates.length - 1])} (${this.changeText()})`;
  });
}
