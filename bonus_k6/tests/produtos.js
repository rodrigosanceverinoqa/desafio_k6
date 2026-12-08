import http from 'k6/http';
import medirResposta from '../helpers/medirResposta.js';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
    scenarios: {
        produtos: {
            executor: 'constant-arrival-rate',
            rate: Number(__ENV.TAXA || '5'),
            timeUnit: '1s',
            duration: __ENV.DURACAO || '30s',
            preAllocatedVUs: Number(__ENV.VUS || '5'),
        },
    },
    thresholds: {
        endpoint_duracao: ['avg<=400'],
        endpoint_erros_aplicacao: ['rate<=0.01'],
        endpoint_respostas_inesperadas: ['count==0'],
        endpoint_falhas_transporte: ['count==0'],
        dropped_iterations: ['count==0'],
    },
};

export default function () {
    const resposta = http.get(`${baseUrl}/products?page=1&limit=10`);
    medirResposta(resposta, 'GET /products');
}
