import { createApp } from '../src/app';
import { sequelize } from '../src/database/connection';
import { migrator } from '../src/database/migrator';
import { Order, OrderItem, Product, User } from '../src/models';
import { signToken } from '../src/services/authService';
import { hashPassword } from '../src/utils/password';

export const app = createApp();

// Produtos fixos para cada teste (ids 1 a 5, porque reiniciamos a sequência).
// Todos na mesma categoria/subcategoria, então a loja os lista em ordem alfabética.
const cat = { category: 'Testes', subcategory: 'Diversos' };
export const productFixtures = [
  { name: 'Roteador Wi-Fi', priceCents: 34990, stock: 5, ...cat }, // id 1
  { name: 'Fone Bluetooth', priceCents: 18990, stock: 2, ...cat }, // id 2
  { name: 'Adesivo 10 centavos', priceCents: 10, stock: 10, ...cat }, // id 3
  { name: 'Adesivo 20 centavos', priceCents: 20, stock: 10, ...cat }, // id 4
  { name: 'Modem esgotado', priceCents: 27990, stock: 0, ...cat }, // id 5
];

// Usuários fixos (ids 1, 2 e 3). Senha de todos: "senha123".
export const users = {
  ana: { id: 1, name: 'Ana', email: 'ana@teste.dev', role: 'customer' as const },
  bruno: { id: 2, name: 'Bruno', email: 'bruno@teste.dev', role: 'customer' as const },
  admin: { id: 3, name: 'Admin', email: 'admin@teste.dev', role: 'admin' as const },
};
export const PASSWORD = 'senha123';

/** Cabeçalho de autenticação para fazer requisições "logado" como esse usuário. */
export function authHeader(user: { id: number; role: 'customer' | 'admin' }) {
  return { Authorization: `Bearer ${signToken(user)}` };
}

let passwordHash: string;

export async function setupTestDatabase() {
  await migrator.up();
  passwordHash = await hashPassword(PASSWORD);
}

/** Apaga tudo e recria os dados fixos, para cada teste começar do mesmo estado. */
export async function resetDatabase() {
  await sequelize.query('TRUNCATE order_items, orders, products, users RESTART IDENTITY CASCADE');
  await Product.bulkCreate(productFixtures);
  await User.bulkCreate(
    Object.values(users).map(({ name, email, role }) => ({ name, email, role, passwordHash })),
  );
}

export async function closeDatabase() {
  await sequelize.close();
}

export async function stockOf(id: number) {
  return (await Product.findByPk(id))!.stock;
}

export async function allStocks() {
  const products = await Product.findAll({ order: [['id', 'ASC']] });
  return products.map((p) => p.stock);
}

export { Order, OrderItem, Product, User };
