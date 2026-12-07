import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { formatDateTime } from './core/convert';
import { DAILY_EUR, DAILY_USD, LAST_USD, LAST_USD_EUR } from './core/fixtures';

const API = 'https://economia.awesomeapi.com.br/json/';
const normalize = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => el.querySelector<T>(selector);
  const text = (testId: string) => normalize($(`[data-testid=${testId}]`)?.textContent);

  async function stable() {
    await fixture.whenStable();
  }

  async function respond(path: string, body: object) {
    http.expectOne(API + path).flush(body);
    await stable();
  }

  /** Responde a cotação e o histórico da abertura (USD → BRL). */
  async function loadDefault() {
    await respond('last/USD-BRL', LAST_USD);
    await respond('daily/USD-BRL/7', DAILY_USD);
  }

  async function type(value: string) {
    const input = $<HTMLInputElement>('#amount')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await stable();
  }

  async function choose(id: 'from' | 'to', value: string) {
    const select = $<HTMLSelectElement>(`#${id}`)!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await stable();
  }

  async function click(label: string) {
    const button = Array.from(el.querySelectorAll('button')).find(
      (b) => b.getAttribute('aria-label') === label || normalize(b.textContent) === label,
    )!;
    button.click();
    await stable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    el = fixture.nativeElement;
    await stable();
  });

  afterEach(() => http.verify());

  it('mostra o carregamento e depois converte 100 dólares para reais', async () => {
    expect(normalize($('[role=status]')?.textContent)).toBe('Buscando cotação…');
    await loadDefault();

    expect(text('converted')).toBe('R$ 570,04');
    expect(text('rate')).toBe('1 USD = 5,7004 BRL');
    expect(text('updated')).toBe(`Cotação atualizada em ${formatDateTime(1796594477000)}`);
  });

  it('recalcula ao digitar sem chamar a API de novo', async () => {
    await loadDefault();
    await type('1.000,50');
    expect(text('converted')).toBe('R$ 5.703,25');
    http.expectNone(() => true);
  });

  it('valida o valor digitado', async () => {
    await loadDefault();
    await type('');
    expect(text('result')).toContain('Digite um valor para ver a conversão.');

    await type('-3');
    expect(el.textContent).toContain('O valor não pode ser negativo.');
    expect($('#amount')!.getAttribute('aria-invalid')).toBe('true');
    expect($('[data-testid=converted]')).toBeNull();
  });

  it('inverte as moedas', async () => {
    await loadDefault();
    await click('Inverter moedas');

    expect($<HTMLSelectElement>('#from')!.value).toBe('BRL');
    expect($<HTMLSelectElement>('#to')!.value).toBe('USD');
    await respond('last/USD-BRL', LAST_USD);
    await respond('daily/USD-BRL/7', DAILY_USD);
    expect(text('converted')).toBe('US$ 17,54');
    expect(text('rate')).toBe('1 BRL = 0,1754 USD');
  });

  it('converte entre duas moedas estrangeiras usando o real como ponte', async () => {
    await loadDefault();
    await choose('to', 'EUR');

    expect(normalize($('[role=status]')?.textContent)).toBe('Buscando cotação…');
    await respond('last/USD-BRL,EUR-BRL', LAST_USD_EUR);
    http.expectOne(API + 'daily/USD-BRL/7').flush(DAILY_USD);
    await respond('daily/EUR-BRL/7', DAILY_EUR);

    expect(text('rate')).toBe('1 USD = 0,9231 EUR');
    expect(text('converted')).toBe('€ 92,31');
  });

  it('mostra o histórico dos últimos dias com a variação', async () => {
    await loadDefault();
    const chart = $('svg[role=img]')!;
    expect(chart.getAttribute('aria-label')).toBe(
      'Cotação de USD para BRL de 03/12 a 06/12: foi de 5,6601 para 5,7004 (+0,71%)',
    );
    expect(el.querySelectorAll('ul[aria-label="Cotação por dia"] li')).toHaveLength(3);
    expect(text('variation')).toBe('▲ +0,71%');
  });

  it('mostra erro com opção de tentar de novo', async () => {
    http.expectOne(API + 'last/USD-BRL').flush(null, { status: 503, statusText: 'Service Unavailable' });
    await respond('daily/USD-BRL/7', DAILY_USD);
    expect(normalize($('[role=alert]')?.textContent)).toContain('O serviço de cotações está fora do ar agora.');

    await click('Tentar de novo');
    await loadDefault();
    expect(text('converted')).toBe('R$ 570,04');
    expect($('[role=alert]')).toBeNull();
  });

  it('avisa quando está sem internet', async () => {
    http.expectOne(API + 'last/USD-BRL').error(new ProgressEvent('error'));
    http.expectOne(API + 'daily/USD-BRL/7').error(new ProgressEvent('error'));
    await stable();
    expect(normalize($('[role=alert]')?.textContent)).toContain('Sem conexão com o serviço de cotações.');
    expect($('[data-testid=history-error]')).toBeTruthy();
  });

  it('não chama a API quando as duas moedas são iguais', async () => {
    await loadDefault();
    await choose('from', 'BRL');
    await stable();

    http.expectNone(() => true);
    expect(text('converted')).toBe('R$ 100,00');
    expect(text('updated')).toContain('Mesma moeda');
    expect($('#historico-titulo')).toBeNull();
  });
});
