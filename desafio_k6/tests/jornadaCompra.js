import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import { Rate, Trend } from 'k6/metrics';
import {
    adicionarAoCarrinho,
    cadastrarCliente,
    consultarCatalogo,
    consultarStatus,
    criarPedido,
    realizarLogin,
} from '../helpers/requests/ecommerce.js';

const massaDeDados = new SharedArray('consultas ao catalogo', function () {
    return JSON.parse(open('../fixtures/massaDeDados.json'));
});

const pedidosConcluidos = new Rate('pedidos_concluidos');
const checkoutDuration = new Trend('checkout_duration', true);

export function setup() {
    const resposta = consultarStatus();
    if (!check(resposta, {
        'status: API disponivel': (r) => r.status === 200 && r.json('status') === 'ok',
    })) {
        throw new Error('API indisponivel. Inicie o e-commerce e confira BASE_URL.');
    }
}

export default function () {
    pedidosConcluidos.add(executarCompra());
}

function executarCompra() {
    const identificador = `${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}`;
    const email = `cliente_${identificador}@ecommerce.local`;
    const password = '123456';
    const cadastro = cadastrarCliente({ name: 'Cliente de teste', email, password });
    if (!check(cadastro, {
        'cadastro: cliente criado': (r) => r.status === 201 && r.json('user.email') === email,
    })) {
        return false;
    }

    const login = realizarLogin(email, password);
    if (!check(login, {
        'login: token recebido': (r) => r.status === 200 && Boolean(r.json('token')),
    })) {
        return false;
    }
    const token = login.json('token');
    sleep(1);

    const consulta = massaDeDados[Math.floor(Math.random() * massaDeDados.length)];
    const catalogo = consultarCatalogo(consulta.categoria, consulta.pagina);
    if (!check(catalogo, {
        'catalogo: lista recebida': (r) => r.status === 200 && Array.isArray(r.json('items')),
    })) {
        return false;
    }
    const produto = catalogo.json('items').find((item) => item.stock > 0);
    if (!check(produto, { 'catalogo: produto em estoque': (item) => Boolean(item) })) {
        return false;
    }
    sleep(1);

    const carrinho = adicionarAoCarrinho(token, produto.id);
    if (!check(carrinho, {
        'carrinho: produto adicionado': (r) => r.status === 201 &&
            r.json('items').some((item) => item.productId === produto.id && item.quantity === 1),
    })) {
        return false;
    }

    const pedido = criarPedido(token);
    checkoutDuration.add(carrinho.timings.duration + pedido.timings.duration);
    return check(pedido, {
        'pedido: criado com o produto escolhido': (r) => r.status === 201 &&
            r.json('items').some((item) => item.productId === produto.id && item.quantity === 1),
    });
}
