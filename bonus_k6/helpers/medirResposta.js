import { check } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const duracao = new Trend('endpoint_duracao', true);
const errosAplicacao = new Rate('endpoint_erros_aplicacao');
const respostasValidas = new Counter('endpoint_respostas_validas');
const respostas5xx = new Counter('endpoint_respostas_5xx');
const respostasInesperadas = new Counter('endpoint_respostas_inesperadas');
const falhasTransporte = new Counter('endpoint_falhas_transporte');

export default function medirResposta(resposta, rota) {
    const erroAplicacao = resposta.status >= 500 && resposta.status < 600;
    const valida = resposta.status === 200 || erroAplicacao;

    check(resposta, {
        [`${rota}: HTTP 200 com lista de itens`]: (r) =>
            r.status === 200 && Array.isArray(r.json('items')),
    });

    respostasInesperadas.add(!valida && resposta.status !== 0 ? 1 : 0);
    falhasTransporte.add(resposta.status === 0 ? 1 : 0);

    if (valida) {
        duracao.add(resposta.timings.duration);
        errosAplicacao.add(erroAplicacao);
        respostasValidas.add(1);
        respostas5xx.add(erroAplicacao ? 1 : 0);
    }
}
