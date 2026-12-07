import executarJornada, { setup } from './jornadaCompra.js';

export { setup };

export const options = {
    scenarios: {
        compra_modelo_aberto: {
            executor: 'constant-arrival-rate',
            rate: 1,
            timeUnit: '1s',
            duration: '30s',
            preAllocatedVUs: 4,
            maxVUs: 6,
        },
    },
    thresholds: {
        http_req_duration: ['p(95)<500'],
        http_req_failed: ['rate<0.05'],
        pedidos_concluidos: ['rate>=0.95'],
        dropped_iterations: ['count==0'],
    },
};

export default executarJornada;
