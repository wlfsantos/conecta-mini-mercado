import { sequelize } from '../src/database/connection';
import { up as trocarSenhasVazadas } from '../src/database/seeders/20261210-03-update-sample-passwords';
import { groceries, up as trocarCatalogo } from '../src/database/seeders/20261225-04-grocery-catalog';
import { env } from '../src/config/env';
import { hashPassword, verifyPassword } from '../src/utils/password';
import { closeDatabase, Order, OrderItem, Product, resetDatabase, setupTestDatabase, User } from './helpers';

beforeAll(setupTestDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

const rodarSeed = () =>
  trocarSenhasVazadas({ name: '03', path: '', context: sequelize.getQueryInterface() });

describe('seed que troca as senhas de exemplo vazadas', () => {
  it('troca "cliente123" e "admin123" pelas senhas novas', async () => {
    await User.bulkCreate([
      { name: 'Cliente Exemplo', email: 'cliente@conecta.dev', passwordHash: await hashPassword('cliente123') },
      { name: 'Administrador', email: 'admin@conecta.dev', role: 'admin', passwordHash: await hashPassword('admin123') },
    ]);

    await rodarSeed();

    const cliente = await User.findOne({ where: { email: 'cliente@conecta.dev' } });
    const admin = await User.findOne({ where: { email: 'admin@conecta.dev' } });
    expect(await verifyPassword(env.customerPassword, cliente!.passwordHash)).toBe(true);
    expect(await verifyPassword('cliente123', cliente!.passwordHash)).toBe(false);
    expect(await verifyPassword(env.adminPassword, admin!.passwordHash)).toBe(true);
  });

  it('não mexe em quem já tinha outra senha', async () => {
    await User.create({
      name: 'Administrador',
      email: 'admin@conecta.dev',
      role: 'admin',
      passwordHash: await hashPassword('senha-propria-do-admin'),
    });

    await rodarSeed();

    const admin = await User.findOne({ where: { email: 'admin@conecta.dev' } });
    expect(await verifyPassword('senha-propria-do-admin', admin!.passwordHash)).toBe(true);
  });
});

describe('seed do catálogo de supermercado', () => {
  const rodarCatalogo = () => trocarCatalogo({ name: '04', path: '', context: sequelize.getQueryInterface() });

  it('apaga os produtos de tecnologia nunca comprados, desativa os comprados e cria os alimentos', async () => {
    await sequelize.query('TRUNCATE order_items, orders, products RESTART IDENTITY CASCADE');
    const [roteador, chip] = await Product.bulkCreate([
      { name: 'Roteador Wi-Fi 6 Dual Band', priceCents: 34990, stock: 8 },
      { name: 'Chip 5G pré-pago', priceCents: 1000, stock: 50 },
    ]);
    // Uma compra antiga com o roteador: ele precisa continuar existindo para o histórico.
    const ana = await User.findOne({ where: { email: 'ana@teste.dev' } });
    const order = await Order.create({ userId: ana!.id, totalCents: 34990 });
    await OrderItem.create({
      orderId: order.id,
      productId: roteador.id,
      productName: roteador.name,
      quantity: 1,
      unitPriceCents: 34990,
    });

    await rodarCatalogo();

    expect((await Product.findByPk(roteador.id))!.active).toBe(false);
    expect(await Product.findByPk(chip.id)).toBeNull();
    const ativos = await Product.findAll({ where: { active: true } });
    expect(ativos).toHaveLength(groceries.length);
    expect(ativos.some((p) => p.stock === 0)).toBe(true);

    // 2 produtos em cada subcategoria.
    const porSub = new Map<string, number>();
    for (const p of ativos) porSub.set(`${p.category}/${p.subcategory}`, (porSub.get(`${p.category}/${p.subcategory}`) ?? 0) + 1);
    expect([...porSub.values()].every((n) => n === 2)).toBe(true);
  });
});

describe('senha do admin segue ADMIN_PASSWORD', () => {
  it('atualiza a senha quando a variável muda, e não mexe quando já é a mesma', async () => {
    const { syncAdminPassword } = await import('../src/database/syncAdminPassword');
    await User.create({
      name: 'Administrador',
      email: 'admin@conecta.dev',
      role: 'admin',
      passwordHash: await hashPassword('senha-antiga-123'),
    });

    expect(await syncAdminPassword('senha-nova-456')).toBe(true);
    const admin = await User.findOne({ where: { email: 'admin@conecta.dev' } });
    expect(await verifyPassword('senha-nova-456', admin!.passwordHash)).toBe(true);
    expect(await verifyPassword('senha-antiga-123', admin!.passwordHash)).toBe(false);

    expect(await syncAdminPassword('senha-nova-456')).toBe(false); // já está igual
    expect(await syncAdminPassword(undefined)).toBe(false); // sem a variável, nada muda
  });

});
