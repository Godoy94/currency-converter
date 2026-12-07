import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { DAILY_USD, LAST_USD_EUR } from './core/fixtures';
import { QuoteService } from './quote.service';

describe('QuoteService', () => {
  let service: QuoteService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(QuoteService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('busca as últimas cotações na URL certa', async () => {
    const result = firstValueFrom(service.getQuotes(['USD', 'EUR']));
    http.expectOne('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL').flush(LAST_USD_EUR);
    expect((await result)['EUR'].bid).toBe(6.1753);
  });

  it('não chama a API quando só tem real', async () => {
    expect(await firstValueFrom(service.getQuotes([]))).toEqual({});
    expect(await firstValueFrom(service.getHistory('BRL'))).toBeNull();
  });

  it('busca o histórico dos últimos dias', async () => {
    const result = firstValueFrom(service.getHistory('USD'));
    http.expectOne('https://economia.awesomeapi.com.br/json/daily/USD-BRL/7').flush(DAILY_USD);
    expect(await result).toHaveLength(3);
  });

  it('traduz erro HTTP e falha de rede', async () => {
    const notFound = firstValueFrom(service.getQuotes(['USD']));
    http.expectOne(() => true).flush(null, { status: 404, statusText: 'Not Found' });
    await expect(notFound).rejects.toThrow('Essa moeda não está disponível na API.');

    const offline = firstValueFrom(service.getQuotes(['USD']));
    http.expectOne(() => true).error(new ProgressEvent('error'));
    await expect(offline).rejects.toThrow('Sem conexão com o serviço de cotações.');
  });
});
