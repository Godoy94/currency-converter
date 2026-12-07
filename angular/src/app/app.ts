import { Component, computed, effect, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { HistoryChart } from './components/history-chart';
import { codesToFetch, Quote, QuoteError } from './core/awesome-api';
import {
  amountError,
  formatDateTime,
  formatMoney,
  formatRate,
  lastUpdate,
  pairHistory,
  parseAmount,
  rateBetween,
} from './core/convert';
import { CURRENCIES, findCurrency } from './core/currencies';
import { QuoteService } from './quote.service';

/** `key` guarda para qual consulta o dado veio, para não mostrar cotação velha ao trocar de moeda. */
type Result<T> = { key: string; status: 'error'; message: string } | { key: string; status: 'ready'; data: T };
type Load<T> = { status: 'loading' } | Result<T>;
type History = { date: string; rate: number }[];

const messageOf = (error: unknown) =>
  error instanceof QuoteError ? error.message : 'Algo deu errado ao buscar a cotação.';

@Component({
  selector: 'app-root',
  imports: [HistoryChart],
  templateUrl: './app.html',
})
export class App {
  private readonly api = inject(QuoteService);

  protected readonly currencies = CURRENCIES;
  protected readonly amount = signal('100');
  protected readonly from = signal('USD');
  protected readonly to = signal('BRL');
  private readonly reload = signal(0);
  private readonly key = computed(() => `${this.from()}-${this.to()}-${this.reload()}`);

  private readonly quotes = signal<Result<Record<string, Quote>> | null>(null);
  private readonly history = signal<Result<History> | null>(null);

  protected readonly quotesState = computed<Load<Record<string, Quote>>>(() => {
    const quotes = this.quotes();
    return quotes?.key === this.key() ? quotes : { status: 'loading' };
  });
  protected readonly historyState = computed<Load<History>>(() => {
    const history = this.history();
    return history?.key === this.key() ? history : { status: 'loading' };
  });

  protected readonly quotesError = computed(() => {
    const state = this.quotesState();
    return state.status === 'error' ? state.message : '';
  });
  protected readonly historyError = computed(() => {
    const state = this.historyState();
    return state.status === 'error' ? state.message : '';
  });
  protected readonly historyData = computed(() => {
    const state = this.historyState();
    return state.status === 'ready' ? state.data : [];
  });

  protected readonly error = computed(() => amountError(this.amount()));
  protected readonly value = computed(() => parseAmount(this.amount()));
  protected readonly fromCurrency = computed(() => findCurrency(this.from()));
  protected readonly toCurrency = computed(() => findCurrency(this.to()));
  protected readonly sameCurrency = computed(() => this.from() === this.to());

  protected readonly conversion = computed(() => {
    const state = this.quotesState();
    if (state.status !== 'ready') return null;
    const from = this.from();
    const to = this.to();
    const rate = rateBetween(from, to, state.data);
    const updated = lastUpdate(state.data);
    const value = this.value();
    return {
      converted: value === null || this.error() ? null : formatMoney(value * rate, to),
      original: value === null ? '' : formatMoney(value, from),
      rate: `1 ${from} = ${formatRate(rate)} ${to}`,
      inverse: `1 ${to} = ${formatRate(1 / rate)} ${from}`,
      updated: updated ? `Cotação atualizada em ${formatDateTime(updated)}` : 'Mesma moeda, sem cotação para buscar.',
    };
  });

  constructor() {
    effect((onCleanup) => {
      const key = this.key();
      const from = this.from();
      const to = this.to();

      const quotesSub = this.api.getQuotes(codesToFetch(from, to)).subscribe({
        next: (data) => this.quotes.set({ key, status: 'ready', data }),
        error: (error) => this.quotes.set({ key, status: 'error', message: messageOf(error) }),
      });
      const historySub =
        from === to
          ? null
          : forkJoin([this.api.getHistory(from), this.api.getHistory(to)]).subscribe({
              next: ([fromDaily, toDaily]) =>
                this.history.set({ key, status: 'ready', data: pairHistory(fromDaily, toDaily) }),
              error: (error) => this.history.set({ key, status: 'error', message: messageOf(error) }),
            });

      onCleanup(() => {
        quotesSub.unsubscribe();
        historySub?.unsubscribe();
      });
    });
  }

  protected onAmount(event: Event): void {
    this.amount.set((event.target as HTMLInputElement).value);
  }

  protected select(target: 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    (target === 'from' ? this.from : this.to).set(value);
  }

  protected swap(): void {
    const from = this.from();
    this.from.set(this.to());
    this.to.set(from);
  }

  protected retry(): void {
    this.reload.update((n) => n + 1);
  }
}
