import { DataTypes, InferAttributes, InferCreationAttributes, CreationOptional, Model } from 'sequelize';
import { sequelize } from '../database/connection';

/**
 * Produto da loja.
 * O preço fica em centavos (inteiro) para não ter erro de arredondamento:
 * R$ 0,10 + R$ 0,20 vira 10 + 20 = 30 centavos, sem casas decimais de ponto flutuante.
 */
export class Product extends Model<InferAttributes<Product>, InferCreationAttributes<Product>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare priceCents: number;
  declare stock: number;
  // Categoria (ex.: Mercearia) e subcategoria (ex.: Básicos). Nulas só em produtos antigos desativados.
  declare category: CreationOptional<string | null>;
  declare subcategory: CreationOptional<string | null>;
  // false = fora da loja (não aparece nem pode ser comprado), mas guardado para o histórico.
  declare active: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Product.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    priceCents: { type: DataTypes.INTEGER, allowNull: false },
    stock: { type: DataTypes.INTEGER, allowNull: false },
    category: { type: DataTypes.STRING(60), allowNull: true },
    subcategory: { type: DataTypes.STRING(60), allowNull: true },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'products', underscored: true },
);
