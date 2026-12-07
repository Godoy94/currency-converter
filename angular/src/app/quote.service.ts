import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import {
  dailyUrl,
  DailyQuote,
  errorMessage,
  lastUrl,
  NETWORK_ERROR,
  parseDaily,
  parseLast,
  Quote,
  QuoteError,
} from './core/awesome-api';

function toQuoteError(error: unknown): Observable<never> {
  if (error instanceof QuoteError) return throwError(() => error);
  if (error instanceof HttpErrorResponse) {
    return throwError(() => new QuoteError(error.status === 0 ? NETWORK_ERROR : errorMessage(error.status)));
  }
  return throwError(() => new QuoteError('Algo deu errado ao buscar a cotação.'));
}

@Injectable({ providedIn: 'root' })
export class QuoteService {
  private readonly http = inject(HttpClient);

  getQuotes(codes: string[]): Observable<Record<string, Quote>> {
    if (codes.length === 0) return of({});
    return this.http.get<unknown>(lastUrl(codes)).pipe(
      map((json) => parseLast(json, codes)),
      catchError(toQuoteError),
    );
  }

  getHistory(code: string): Observable<DailyQuote[] | null> {
    if (code === 'BRL') return of(null);
    return this.http.get<unknown>(dailyUrl(code)).pipe(map(parseDaily), catchError(toQuoteError));
  }
}
