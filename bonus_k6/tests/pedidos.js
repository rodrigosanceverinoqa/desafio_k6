import http from 'k6/http';
import { check } from 'k6';
import medirResposta from '../helpers/medirResposta.js';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
    scenarios: {
        pedidos: {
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

export function setup() {
    const resposta = http.post(`${baseUrl}/auth/login`, JSON.stringify({
        email: 'admin@ecommerce.local',
        password: '123456',
    }), {
        headers: { 'Content-Type': 'application/json' },
    });
    if (!check(resposta, {
        'login: token recebido': (r) => r.status === 200 && Boolean(r.json('token')),
    })) {
        throw new Error('Falha ao autenticar o usuario de demonstracao.');
    }
    return resposta.json('token');
}

export default function (token) {
    const resposta = http.get(`${baseUrl}/orders`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    medirResposta(resposta, 'GET /orders');
}
