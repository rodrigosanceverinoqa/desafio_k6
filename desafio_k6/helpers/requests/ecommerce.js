import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

function enviarJson(rota, dados, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    return http.post(`${baseUrl}${rota}`, JSON.stringify(dados), { headers });
}

export function consultarStatus() {
    return http.get(`${baseUrl}/status`);
}

export function cadastrarCliente(cliente) {
    return enviarJson('/auth/register', cliente);
}

export function realizarLogin(email, password) {
    return enviarJson('/auth/login', { email, password });
}

export function consultarCatalogo(categoria, pagina) {
    return http.get(`${baseUrl}/products?category=${encodeURIComponent(categoria)}&page=${pagina}`);
}

export function adicionarAoCarrinho(token, productId) {
    return enviarJson('/cart/items', { productId, quantity: 1 }, token);
}

export function criarPedido(token) {
    return http.post(`${baseUrl}/orders`, null, {
        headers: { Authorization: `Bearer ${token}` },
    });
}
