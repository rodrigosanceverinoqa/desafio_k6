# Desafio de Testes de Performance com k6

O teste simula uma compra na API de e-commerce. Cada iteração cadastra um cliente, faz login, consulta o catálogo, adiciona um produto ao carrinho e cria um pedido. A mesma jornada roda em dois perfis de carga.

## Como executar

Instale o Node.js 18 ou superior com npm e o k6. O projeto foi validado no Windows com Node.js 24.14.0 e k6 2.4.0. A API usa dados em memória e o teste usa módulos do próprio k6.

**Terminal 1 — iniciar a API a partir da raiz do repositório**

```sh
cd ecommerce_performance_lab_api
npm ci
npm start
```

Mantenha a API rodando em `http://localhost:3000`. Ela oferece `GET /status` para verificar a disponibilidade e `/api-docs` para consultar o Swagger.

**Terminal 2 — executar o modelo fechado a partir da raiz do repositório**

```sh
k6 run desafio_k6/tests/modeloFechado.js
```

Para executar o modelo aberto com o mesmo estoque inicial, pare a API com **Ctrl+C** no terminal 1 e rode `npm start` novamente nessa pasta. No terminal 2, rode o comando abaixo a partir da raiz do repositório.

```sh
k6 run desafio_k6/tests/modeloAberto.js
```

Se a API já estiver disponível em outro endereço, informe `BASE_URL` ao k6. O comando abaixo usa uma instância na porta 3106.

```sh
k6 run -e BASE_URL=http://localhost:3106 desafio_k6/tests/modeloAberto.js
```

## Perfis e critérios de aprovação

| Perfil | Carga |
| --- | --- |
| Modelo fechado | Parte de 0 VUs, sobe para 2 em 5 s, mantém 2 por 20 s e volta a 0 em 5 s. |
| Modelo aberto | Inicia 1 jornada por segundo durante 30 s. O k6 pré-aloca 4 VUs e pode usar até 6. |

Uma jornada completa faz cinco requisições HTTP, além da consulta de disponibilidade feita uma vez em `setup()`. A taxa configurada no modelo aberto conta inícios de jornadas.

Os dois perfis exigem p95 de duração HTTP abaixo de 500 ms, taxa de falhas HTTP abaixo de 5% e pelo menos 95% de jornadas com pedido concluído. O modelo aberto também exige zero iterações descartadas. O k6 mostra o resultado de cada critério em **THRESHOLDS** no terminal. Os limites se aplicam aos volumes definidos para esta API local.

## Onde cada conceito foi aplicado

| Conceito | Aplicação no código |
| --- | --- |
| 1. Ramp-up e ramp-down | Os `stages` aumentam a quantidade de VUs de 0 para 2 e reduzem de 2 para 0 no final. [modeloFechado.js](desafio_k6/tests/modeloFechado.js#L9-L14) |
| 2. Think time | `sleep(1)` simula um segundo de pausa após o login e após a consulta ao catálogo. [jornadaCompra.js](desafio_k6/tests/jornadaCompra.js#L51-L65) |
| 3. Checks | `check()` valida status e conteúdo das respostas. No pedido, verifica HTTP 201 e se o produto escolhido aparece com quantidade 1. [jornadaCompra.js](desafio_k6/tests/jornadaCompra.js#L75-L80) |
| 4. Thresholds | Ambos os perfis definem critérios de latência, falhas HTTP e pedidos concluídos. O aberto também verifica iterações descartadas. [Fechado](desafio_k6/tests/modeloFechado.js#L17-L21) · [Aberto](desafio_k6/tests/modeloAberto.js#L17-L22) |
| 5. Geração dinâmica de dados únicos | O e-mail combina o identificador do VU, o número da iteração e o timestamp antes do cadastro. [jornadaCompra.js](desafio_k6/tests/jornadaCompra.js#L34-L40) |
| 6. Reaproveitamento de dados de outra requisição | O token do login autentica o carrinho e o pedido. O ID do produto retornado pelo catálogo é enviado ao carrinho. [jornadaCompra.js](desafio_k6/tests/jornadaCompra.js#L45-L79) |
| 7. Variáveis de ambiente | O helper lê `__ENV.BASE_URL` e usa `http://localhost:3000` por padrão. [ecommerce.js](desafio_k6/helpers/requests/ecommerce.js#L3) |
| 8. Massa externa com SharedArray | `SharedArray` carrega o JSON com categorias e páginas. Cada iteração escolhe uma entrada para consultar o catálogo. [Leitura](desafio_k6/tests/jornadaCompra.js#L14-L16) · [Seleção](desafio_k6/tests/jornadaCompra.js#L54-L55) · [Massa JSON](desafio_k6/fixtures/massaDeDados.json) |
| 9. Função setup | `setup()` chama `GET /status` antes da carga e interrompe a execução se a API estiver indisponível. [jornadaCompra.js](desafio_k6/tests/jornadaCompra.js#L21-L28) |
| 10. Métricas customizadas | A métrica `pedidos_concluidos` usa `Rate` e recebe o resultado de cada jornada. A métrica `checkout_duration` usa `Trend` e registra a soma das durações das requisições de carrinho e criação do pedido quando o fluxo chega ao pedido. [Declarações](desafio_k6/tests/jornadaCompra.js#L18-L19) · [Rate](desafio_k6/tests/jornadaCompra.js#L30-L32) · [Trend](desafio_k6/tests/jornadaCompra.js#L75-L76) |
| 11. Modelo fechado | O executor `ramping-vus` controla quantos usuários virtuais repetem a jornada ao longo do teste. [modeloFechado.js](desafio_k6/tests/modeloFechado.js#L7-L15) |
| 12. Modelo aberto | O executor `constant-arrival-rate` agenda uma nova jornada por segundo, independentemente de quando as anteriores terminam. [modeloAberto.js](desafio_k6/tests/modeloAberto.js#L7-L15) |
| 13. Modularização | Os dois perfis importam a jornada compartilhada de `tests/`. A jornada usa as funções HTTP de `helpers/requests/` e a massa de `fixtures/`. [Jornada](desafio_k6/tests/jornadaCompra.js#L5-L16) · [Requisições](desafio_k6/helpers/requests/ecommerce.js) |

## Dashboard HTML

O [dashboard do modelo aberto](dashboard-modelo-aberto.html) foi exportado de uma execução local. Baixe o arquivo e abra-o no navegador para consultar os gráficos.

Para gerar outro dashboard, reinicie a API e execute a partir da raiz no PowerShell:

```powershell
$env:K6_WEB_DASHBOARD = 'true'
$env:K6_WEB_DASHBOARD_PERIOD = '1s'
$env:K6_WEB_DASHBOARD_PORT = '-1'
$env:K6_WEB_DASHBOARD_EXPORT = 'dashboard-nova-execucao.html'
k6 run desafio_k6/tests/modeloAberto.js
```

O período de 1 segundo permite incluir gráficos na execução de 30 segundos. [Documentação do web dashboard do k6](https://grafana.com/docs/k6/latest/results-output/web-dashboard/)

## Bônus — endpoints acima dos SLOs

O [relatório do bônus em PDF](bonus_k6/relatorio-bonus-k6.pdf) reúne as requisições, os trechos dos scripts e os resultados do k6. Os limites do enunciado são **até 400 ms de duração média** e **até 1% de erros da aplicação**.

Os testes usaram o modelo aberto, com uma requisição por iteração e uma rota por execução de 30 segundos. A carga de referência foi de 5 requisições por segundo para cada rota.

| Requisição | Métrica e limite | Referência | Carga de investigação | Repetição |
| --- | --- | --- | --- | --- |
| [`GET /products?page=1&limit=10`](bonus_k6/tests/produtos.js) | Duração média de até 400 ms | [61,23 ms](bonus_k6/evidencias/produtos-referencia.txt) | [**784,25 ms** a 75 req/s](bonus_k6/evidencias/produtos-carga.txt) | [**785,83 ms**](bonus_k6/evidencias/produtos-repeticao.txt) |
| [`GET /orders`](bonus_k6/tests/pedidos.js) | Até 1% de erros da aplicação | [0%](bonus_k6/evidencias/pedidos-referencia.txt) | [**15,33%** a 45 req/s (207 de 1.350)](bonus_k6/evidencias/pedidos-carga.txt) | [**15,09%** (204 de 1.351)](bonus_k6/evidencias/pedidos-repeticao.txt) |

As taxas de carga na tabela foram configuradas no k6. Nas execuções de investigação, o k6 registrou cerca de 73,08 respostas/s para produtos e 44,94 respostas/s para pedidos. Em pedidos, o login em `setup()` fornece o token de autenticação e fica fora das métricas da rota. A [medição compartilhada](bonus_k6/helpers/medirResposta.js) calcula a taxa de erros dividindo as respostas HTTP 5xx pelo total de respostas HTTP 200 e 5xx do endpoint. Nas seis execuções, houve zero respostas inesperadas, falhas de transporte e iterações descartadas.

### Como reproduzir o bônus

Inicie a API conforme a seção [Como executar](#como-executar). Com a API na porta padrão 3000, rode os comandos abaixo, um por vez, a partir da raiz do repositório.

```sh
k6 run bonus_k6/tests/produtos.js
k6 run bonus_k6/tests/pedidos.js
k6 run -e TAXA=75 -e VUS=85 bonus_k6/tests/produtos.js
k6 run -e TAXA=45 -e VUS=15 bonus_k6/tests/pedidos.js
```

Os dois primeiros comandos usam a carga de referência. Para repetir a medição sob carga, rode os dois últimos novamente. Nas execuções registradas, o código de saída `99` indica que o k6 detectou uma violação de `threshold`.

## Estrutura do projeto

- `desafio_k6/` contém os cenários, as funções de requisição e os dados de teste da entrega.
- `ecommerce_performance_lab_api/` contém a API alvo do desafio.
- `bonus_k6/` contém os scripts, os relatórios das execuções e o PDF do bônus.
