import { literal, Op } from 'sequelize';
import { AppError } from '../errors/AppError';
import { Product } from '../models';
import type { ProductInput } from '../validation/productSchemas';

export type ProductDTO = {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
  category: string;
  subcategory: string;
};

// Ordem alfabética do português ("Açúcar" antes de "Arroz"). A ordem padrão do banco compara bytes
// e jogaria as letras acentuadas para o fim; a collation ICU "und-x-icu" ordena como num dicionário.
const byText = (column: string) => literal(`"${column}" COLLATE "und-x-icu"`);

export type CategoryDTO = { name: string; subcategories: string[] };

export type ProductPage = {
  items: ProductDTO[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function toProductDTO(product: Product): ProductDTO {
  return {
    id: product.id,
    name: product.name,
    priceCents: product.priceCents,
    stock: product.stock,
    category: product.category ?? '',
    subcategory: product.subcategory ?? '',
  };
}

/**
 * Lista os produtos ativos agrupados por categoria e subcategoria (e por nome dentro delas),
 * com busca opcional por parte do nome, filtro por categoria e paginação (LIMIT/OFFSET no banco).
 */
export async function listProducts(params: {
  search?: string;
  category?: string;
  page: number;
  pageSize: number;
}): Promise<ProductPage> {
  const term = params.search?.trim();
  const category = params.category?.trim();
  const { rows, count } = await Product.findAndCountAll({
    where: {
      active: true,
      ...(term ? { name: { [Op.iLike]: `%${term}%` } } : {}),
      ...(category ? { category } : {}),
    },
    order: [
      [byText('category'), 'ASC'],
      [byText('subcategory'), 'ASC'],
      [byText('name'), 'ASC'],
      ['id', 'ASC'],
    ],
    limit: params.pageSize,
    offset: (params.page - 1) * params.pageSize,
  });

  return {
    items: rows.map(toProductDTO),
    page: params.page,
    pageSize: params.pageSize,
    total: count,
    totalPages: Math.max(1, Math.ceil(count / params.pageSize)),
  };
}

/** Categorias com suas subcategorias, tiradas dos produtos ativos (para os filtros da loja). */
export async function listCategories(): Promise<CategoryDTO[]> {
  const rows = await Product.findAll({
    attributes: ['category', 'subcategory'],
    where: { active: true, category: { [Op.ne]: null } },
    group: ['category', 'subcategory'],
    order: [
      [byText('category'), 'ASC'],
      [byText('subcategory'), 'ASC'],
    ],
  });
  const categories: CategoryDTO[] = [];
  for (const row of rows) {
    const last = categories.at(-1);
    if (last?.name === row.category) last.subcategories.push(row.subcategory!);
    else categories.push({ name: row.category!, subcategories: [row.subcategory!] });
  }
  return categories;
}

export async function createProduct(input: ProductInput): Promise<ProductDTO> {
  return toProductDTO(await Product.create(input));
}

export async function updateProduct(id: number, input: ProductInput): Promise<ProductDTO> {
  // Produto desativado (fora da loja) também responde 404.
  const product = await Product.findOne({ where: { id, active: true } });
  if (!product) throw new AppError(404, `Produto não encontrado (id: ${id}).`);
  // Compras em andamento travam a linha do produto (FOR UPDATE); este UPDATE espera elas terminarem.
  await product.update(input);
  return toProductDTO(product);
}
