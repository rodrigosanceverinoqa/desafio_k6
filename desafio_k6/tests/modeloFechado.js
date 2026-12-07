import executarJornada, { setup } from './jornadaCompra.js';

export { setup };

export const options = {
    scenarios: {
        compra_modelo_fechado: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '5s', target: 2 },
                { duration: '20s', target: 2 },
                { duration: '5s', target: 0 },
            ],
        },
    },
    thresholds: {
        http_req_duration: ['p(95)<500'],
        http_req_failed: ['rate<0.05'],
        pedidos_concluidos: ['rate>=0.95'],
    },
};

export default executarJornada;
