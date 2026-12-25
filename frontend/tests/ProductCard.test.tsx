import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ProductCard } from '@/components/ProductCard';
import { renderWithStore } from './renderWithStore';

describe('<ProductCard />', () => {
  it('produto esgotado aparece como "Esgotado" e não pode ser adicionado', () => {
    renderWithStore(<ProductCard product={{ id: 9, name: 'Modem 4G', priceCents: 27990, stock: 0, category: 'Mercearia', subcategory: 'Básicos' }} />);

    expect(screen.getAllByText('Esgotado').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /esgotado/i })).toBeDisabled();
  });

  it('adiciona a quantidade escolhida ao carrinho', async () => {
    const { store } = renderWithStore(
      <ProductCard product={{ id: 7, name: 'Fone', priceCents: 18990, stock: 3, category: 'Mercearia', subcategory: 'Básicos' }} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Aumentar quantidade de Fone' }));
    await userEvent.click(screen.getByRole('button', { name: /adicionar/i }));

    expect(store.getState().cart.items).toEqual([
      { productId: 7, name: 'Fone', priceCents: 18990, stock: 3, quantity: 2 },
    ]);
  });

  it('mostra a categoria e a subcategoria do produto', () => {
    renderWithStore(
      <ProductCard
        product={{ id: 1, name: 'Arroz branco (5 kg)', priceCents: 2890, stock: 20, category: 'Mercearia', subcategory: 'Básicos' }}
      />,
    );

    expect(screen.getByText('Mercearia · Básicos')).toBeInTheDocument();
  });
});
