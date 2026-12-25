import request from 'supertest';
import {
  app,
  authHeader,
  closeDatabase,
  Product,
  productFixtures,
  resetDatabase,
  setupTestDatabase,
  users,
} from './helpers';

beforeAll(setupTestDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('GET /products', () => {
  it('lista os produtos com nome, preço e estoque, paginados', async () => {
    const res = await request(app).get('/products');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 12, total: productFixtures.length, totalPages: 1 });
    expect(res.body.items).toHaveLength(productFixtures.length);
    expect(res.body.items).toContainEqual({
      id: 5,
      name: 'Modem esgotado',
      priceCents: 27990,
      stock: 0,
      category: 'Testes',
      subcategory: 'Diversos',
    });
  });

  it('devolve a página pedida', async () => {
    // Ordem alfabética: Adesivo 10, Adesivo 20, Fone, Modem, Roteador
    const res = await request(app).get('/products').query({ page: 2, pageSize: 2 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    expect(res.body.items.map((p: { name: string }) => p.name)).toEqual(['Fone Bluetooth', 'Modem esgotado']);
  });

  it('responde 400 para paginação inválida', async () => {
    expect((await request(app).get('/products').query({ page: 0 })).status).toBe(400);
    expect((await request(app).get('/products').query({ pageSize: 500 })).status).toBe(400);
    expect((await request(app).get('/products').query({ page: 'abc' })).status).toBe(400);
  });

  it('filtra por nome sem diferenciar maiúsculas', async () => {
    const res = await request(app).get('/products').query({ search: 'adesivo' });

    expect(res.body.items.map((p: { name: string }) => p.name)).toEqual([
      'Adesivo 10 centavos',
      'Adesivo 20 centavos',
    ]);
  });
});

describe('administração de produtos', () => {
  const novo = { name: 'Arroz integral (1 kg)', priceCents: 899, stock: 7, category: 'Mercearia', subcategory: 'Básicos' };

  it('admin cadastra produto (201)', async () => {
    const res = await request(app).post('/products').set(authHeader(users.admin)).send(novo);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(novo);
    expect(await Product.count()).toBe(productFixtures.length + 1);
  });

  it('admin edita nome, preço e estoque (200)', async () => {
    const res = await request(app)
      .put('/products/5')
      .set(authHeader(users.admin))
      .send({ name: 'Lentilha (500 g)', priceCents: 1190, stock: 3, category: 'Mercearia', subcategory: 'Grãos' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: 5,
      name: 'Lentilha (500 g)',
      priceCents: 1190,
      stock: 3,
      category: 'Mercearia',
      subcategory: 'Grãos',
    });
  });

  it('exige login (401) e papel de admin (403)', async () => {
    expect((await request(app).post('/products').send(novo)).status).toBe(401);
    expect((await request(app).post('/products').set(authHeader(users.ana)).send(novo)).status).toBe(403);
    expect((await request(app).put('/products/1').set(authHeader(users.ana)).send(novo)).status).toBe(403);
    expect(await Product.count()).toBe(productFixtures.length);
  });

  it.each([
    ['nome vazio', { ...novo, name: '' }],
    ['preço negativo', { ...novo, priceCents: -1 }],
    ['preço com centavos quebrados', { ...novo, priceCents: 10.5 }],
    ['estoque negativo', { ...novo, stock: -3 }],
    ['estoque como texto', { ...novo, stock: 'dez' }],
    ['sem categoria', { ...novo, category: undefined }],
    ['subcategoria vazia', { ...novo, subcategory: ' ' }],
  ])('recusa %s (400)', async (_case, body) => {
    const res = await request(app).post('/products').set(authHeader(users.admin)).send(body);
    expect(res.status).toBe(400);
  });

  it('responde 404 ao editar produto inexistente', async () => {
    const res = await request(app).put('/products/999').set(authHeader(users.admin)).send(novo);
    expect(res.status).toBe(404);
  });
});

describe('categorias e produtos desativados', () => {
  beforeEach(async () => {
    await Product.bulkCreate([
      { name: 'Arroz branco (5 kg)', priceCents: 2890, stock: 20, category: 'Mercearia', subcategory: 'Básicos' },
      { name: 'Açúcar refinado (1 kg)', priceCents: 549, stock: 35, category: 'Mercearia', subcategory: 'Básicos' },
      { name: 'Banana prata (1 kg)', priceCents: 699, stock: 18, category: 'Hortifrúti', subcategory: 'Frutas' },
      { name: 'Produto antigo', priceCents: 100, stock: 5, active: false }, // id 9: fora da loja
    ]);
  });

  it('filtra a loja por categoria', async () => {
    const res = await request(app).get('/products').query({ category: 'Mercearia' });

    expect(res.status).toBe(200);
    expect(res.body.items.map((p: { name: string }) => p.name)).toEqual([
      'Açúcar refinado (1 kg)',
      'Arroz branco (5 kg)',
    ]);
  });

  it('lista as categorias com suas subcategorias', async () => {
    const res = await request(app).get('/products/categories');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { name: 'Hortifrúti', subcategories: ['Frutas'] },
      { name: 'Mercearia', subcategories: ['Básicos'] },
      { name: 'Testes', subcategories: ['Diversos'] },
    ]);
  });

  it('produto desativado não aparece na loja, não pode ser comprado nem editado', async () => {
    const lista = await request(app).get('/products').query({ pageSize: 100 });
    expect(lista.body.items.map((p: { name: string }) => p.name)).not.toContain('Produto antigo');

    const compra = await request(app)
      .post('/orders')
      .set(authHeader(users.ana))
      .send({ items: [{ productId: 9, quantity: 1 }] });
    expect(compra.status).toBe(404);
    expect(await Product.findByPk(9).then((p) => p!.stock)).toBe(5);

    const edicao = await request(app)
      .put('/products/9')
      .set(authHeader(users.admin))
      .send({ name: 'Volta', priceCents: 100, stock: 1, category: 'Mercearia', subcategory: 'Básicos' });
    expect(edicao.status).toBe(404);
  });
});
