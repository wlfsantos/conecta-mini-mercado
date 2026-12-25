import { DataTypes, QueryInterface } from 'sequelize';
import type { MigrationFn } from 'umzug';

// Catálogo de supermercado: cada produto ganha categoria (ex.: Mercearia) e subcategoria (ex.: Básicos).
// "active" permite tirar um produto da loja sem apagá-lo: compras antigas continuam apontando para ele.
export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  // Ficam opcionais no banco porque os produtos antigos (sem categoria) podem continuar guardados,
  // desativados. A API exige os dois campos ao cadastrar ou editar.
  await queryInterface.addColumn('products', 'category', { type: DataTypes.STRING(60), allowNull: true });
  await queryInterface.addColumn('products', 'subcategory', { type: DataTypes.STRING(60), allowNull: true });
  await queryInterface.addColumn('products', 'active', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  });
  await queryInterface.addIndex('products', ['category', 'subcategory'], { name: 'products_category_idx' });
};

export const down: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.removeIndex('products', 'products_category_idx');
  await queryInterface.removeColumn('products', 'active');
  await queryInterface.removeColumn('products', 'subcategory');
  await queryInterface.removeColumn('products', 'category');
};
