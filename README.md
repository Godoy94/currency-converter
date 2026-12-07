# Conversor de Moedas 💱

[![CI](https://github.com/Godoy94/currency-converter/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/currency-converter/actions/workflows/ci.yml)

Um conversor de moedas com cotação de verdade, puxada da [AwesomeAPI](https://docs.awesomeapi.com.br/api-de-moedas), e um gráfico com os últimos dias. Fiz o mesmo app **duas vezes**, uma em **Angular** e outra em **React**, com as mesmas funcionalidades e o mesmo visual.

## O que dá para fazer

- Converter entre 10 moedas: real, dólar, euro, libra, peso argentino, iene, dólar canadense, dólar australiano, franco suíço e yuan.
- Digitar o valor do jeito brasileiro (`1.000,50`) ou com ponto (`1000.50`). O resultado muda na hora, sem chamar a API de novo.
- **Inverter** as moedas com um botão.
- Ver a cotação nos dois sentidos ("1 USD = 5,7004 BRL" e "1 BRL = 0,1754 USD") e a hora da última atualização.
- **Gráfico dos últimos 7 dias** com a variação no período (▲ verde ou ▼ vermelho), mínima e máxima.
- Botão para atualizar a cotação.
- Mensagens claras quando algo dá errado (sem internet, serviço fora do ar, moeda não encontrada), com botão de "Tentar de novo".

### Como a conversão funciona

A AwesomeAPI tem cotação de todas essas moedas em relação ao real, mas não de todos os pares entre si. Então o app usa o **real como ponte**: para converter dólar em euro, ele busca `USD-BRL` e `EUR-BRL` numa única chamada e divide uma pela outra. Se as duas moedas são iguais, nem chama a API.

Os valores são de referência (cotação comercial de compra), não é o que o banco ou a casa de câmbio vai cobrar.

## Acessibilidade

- Todos os campos têm `label` e o valor inválido é anunciado com `aria-invalid` e `aria-describedby`.
- O resultado fica numa região `aria-live`, então o leitor de tela fala o novo valor quando você digita.
- O gráfico é um SVG com `role="img"` e uma descrição em texto ("Cotação de USD para BRL de 30/11 a 06/12: foi de 5,5685 para 5,7004…"), e a lista de valores por dia aparece logo abaixo.

## Tecnologias

| Pasta | Stack |
| --- | --- |
| [`angular/`](angular) | Angular 22 (standalone components, signals, `HttpClient`, zoneless), Tailwind CSS 4, testes com Vitest e `HttpTestingController` |
| [`react/`](react) | React 19, Vite, TypeScript, Tailwind CSS 4, `fetch`, testes com Vitest e React Testing Library, lint com oxlint |

## Como rodar

Pré-requisito: [Node.js](https://nodejs.org/) 22.22+ ou 24 (o CI usa a versão 24). Não precisa de chave de API.

### Angular

```bash
cd angular
npm install
npm start          # abre em http://localhost:4200
npm test           # roda os testes uma vez
npm run build      # gera a versão de produção em dist/angular/browser
```

### React

```bash
cd react
npm install
npm run dev        # abre em http://localhost:5173
npm test           # roda os testes uma vez
npm run lint
npm run build      # gera a versão de produção em dist
```

## Estrutura

```
currency-converter/
├── angular/src/app/
│   ├── core/              # currencies.ts, awesome-api.ts (URLs e parse), convert.ts (cálculo e formatação)
│   ├── quote.service.ts   # chamadas com HttpClient
│   ├── components/        # history-chart
│   └── app.ts / app.html
├── react/src/
│   ├── lib/               # as mesmas regras do Angular
│   ├── api/quotes.ts      # chamadas com fetch
│   ├── components/        # CurrencySelect, HistoryChart
│   └── App.tsx
└── .github/workflows/ci.yml
```

## Testes

Nenhum teste acessa a internet: as respostas da API são simuladas com dados reais salvos em `fixtures.ts`.

- **Regras**: montagem das URLs, leitura da resposta da API, conversão usando o real como ponte, leitura do valor digitado, validação, formatação de moeda e de data, variação do período e mensagens de erro.
- **Chamadas**: sucesso, erro HTTP e falta de conexão (no React com `fetch` simulado, no Angular com `HttpTestingController`).
- **Tela**: carregamento, conversão, digitação sem nova chamada, validação, inverter moedas, par entre duas moedas estrangeiras, gráfico, erro com "Tentar de novo", sem internet e moedas iguais.

## Licença

[MIT](LICENSE) © Gustavo Godoy Domingues
