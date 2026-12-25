import { QueryInterface, QueryTypes } from 'sequelize';
import type { MigrationFn } from 'umzug';
import { products as oldTechProducts } from './20261210-01-products';

// O Conecta Mini Mercado virou um supermercado de alimentos.
// 5 categorias, 9 subcategorias, 2 produtos em cada. Preços em centavos (ex.: 2890 = R$ 28,90).
// Dois produtos começam esgotados (estoque 0).
export const groceries = [
  { category: 'Mercearia', subcategory: 'Básicos', name: 'Arroz branco tipo 1 (5 kg)', price_cents: 2890, stock: 20 },
  { category: 'Mercearia', subcategory: 'Básicos', name: 'Açúcar refinado (1 kg)', price_cents: 549, stock: 35 },
  { category: 'Mercearia', subcategory: 'Grãos', name: 'Feijão carioca (1 kg)', price_cents: 879, stock: 25 },
  { category: 'Mercearia', subcategory: 'Grãos', name: 'Lentilha (500 g)', price_cents: 1190, stock: 0 },
  { category: 'Mercearia', subcategory: 'Massas e molhos', name: 'Macarrão espaguete (500 g)', price_cents: 489, stock: 40 },
  { category: 'Mercearia', subcategory: 'Massas e molhos', name: 'Molho de tomate (340 g)', price_cents: 359, stock: 30 },
  { category: 'Hortifrúti', subcategory: 'Frutas', name: 'Banana prata (1 kg)', price_cents: 699, stock: 18 },
  { category: 'Hortifrúti', subcategory: 'Frutas', name: 'Maçã gala (1 kg)', price_cents: 1099, stock: 12 },
  { category: 'Hortifrúti', subcategory: 'Legumes', name: 'Tomate (1 kg)', price_cents: 899, stock: 15 },
  { category: 'Hortifrúti', subcategory: 'Legumes', name: 'Batata (1 kg)', price_cents: 599, stock: 22 },
  { category: 'Laticínios', subcategory: 'Leites', name: 'Leite integral (1 L)', price_cents: 549, stock: 48 },
  { category: 'Laticínios', subcategory: 'Leites', name: 'Leite desnatado (1 L)', price_cents: 579, stock: 9 },
  { category: 'Laticínios', subcategory: 'Queijos e iogurtes', name: 'Queijo muçarela fatiado (150 g)', price_cents: 1290, stock: 7 },
  { category: 'Laticínios', subcategory: 'Queijos e iogurtes', name: 'Iogurte natural (170 g)', price_cents: 349, stock: 0 },
  { category: 'Bebidas', subcategory: 'Cafés', name: 'Café torrado e moído (500 g)', price_cents: 2490, stock: 14 },
  { category: 'Bebidas', subcategory: 'Cafés', name: 'Café solúvel (100 g)', price_cents: 1590, stock: 8 },
  { category: 'Bebidas', subcategory: 'Sucos', name: 'Suco de laranja integral (1 L)', price_cents: 1190, stock: 10 },
  { category: 'Bebidas', subcategory: 'Sucos', name: 'Suco de uva integral (1 L)', price_cents: 1490, stock: 6 },
  { category: 'Padaria', subcategory: 'Pães', name: 'Pão de forma tradicional (500 g)', price_cents: 899, stock: 16 },
  { category: 'Padaria', subcategory: 'Pães', name: 'Pão francês (6 unidades)', price_cents: 690, stock: 24 },
];

export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  const sequelize = queryInterface.sequelize;
  const oldNames = oldTechProducts.map((p) => p.name);

  // Produtos de tecnologia antigos: quem já apareceu numa compra fica guardado, mas desativado
  // (o histórico continua apontando para ele); quem nunca foi comprado é apagado.
  await sequelize.query(
    'UPDATE products SET active = false, updated_at = NOW() WHERE name IN (:oldNames) ' +
      'AND id IN (SELECT DISTINCT product_id FROM order_items)',
    { replacements: { oldNames } },
  );
  await sequelize.query(
    'DELETE FROM products WHERE name IN (:oldNames) AND id NOT IN (SELECT DISTINCT product_id FROM order_items)',
    { replacements: { oldNames } },
  );

  const now = new Date();
  await queryInterface.bulkInsert(
    'products',
    groceries.map((p) => ({ ...p, active: true, created_at: now, updated_at: now })),
  );
};

export const down: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  const [row] = await queryInterface.sequelize.query<{ count: string }>(
    'SELECT COUNT(*) AS count FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE p.name IN (:names)',
    { replacements: { names: groceries.map((p) => p.name) }, type: QueryTypes.SELECT },
  );
  if (Number(row?.count ?? 0) > 0) throw new Error('Há compras com produtos do supermercado; não dá para desfazer.');
  await queryInterface.bulkDelete('products', { name: groceries.map((p) => p.name) });
  await queryInterface.sequelize.query('UPDATE products SET active = true WHERE category IS NULL');
};
