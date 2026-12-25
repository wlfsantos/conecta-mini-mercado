'use client';

import SearchIcon from '@mui/icons-material/Search';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Grid,
  InputAdornment,
  Pagination,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { CartPanel } from '@/components/CartPanel';
import { OrderConfirmationDialog } from '@/components/OrderConfirmationDialog';
import { ProductCard } from '@/components/ProductCard';
import { api, Category } from '@/lib/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchProducts } from '@/store/productsSlice';

export default function StorePage() {
  const dispatch = useAppDispatch();
  const { items: products, status, error, query, totalPages } = useAppSelector((s) => s.products);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);

  // Categorias para os filtros (Mercearia, Hortifrúti...). Se falhar, a loja funciona sem eles.
  useEffect(() => {
    api.listCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const selectCategory = (category: string) => dispatch(fetchProducts({ category, page: 1 }));

  // Busca os produtos ao abrir a página e quando a busca muda
  // (espera 300 ms depois da última tecla para não chamar a API a cada letra).
  useEffect(() => {
    // Busca nova sempre volta para a página 1.
    const timer = setTimeout(() => dispatch(fetchProducts({ search, page: 1 })), 300);
    return () => clearTimeout(timer);
  }, [dispatch, search]);

  return (
    <>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" color="primary" gutterBottom>
          Seu mercado do dia a dia
        </Typography>
        <Typography color="text.secondary">
          Mercearia, hortifrúti, laticínios, bebidas e padaria, com o estoque sempre atualizado.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <TextField
            fullWidth
            placeholder="Buscar produto pelo nome"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ mb: 3, bgcolor: 'background.paper' }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
          />

          {categories.length > 0 && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }} aria-label="Categorias">
              <Chip
                label="Todas"
                color={!query.category ? 'primary' : 'default'}
                onClick={() => selectCategory('')}
              />
              {categories.map((c) => (
                <Chip
                  key={c.name}
                  label={c.name}
                  title={c.subcategories.join(', ')}
                  color={query.category === c.name ? 'primary' : 'default'}
                  onClick={() => selectCategory(c.name)}
                />
              ))}
            </Stack>
          )}

          {error && <Alert severity="error">{error}</Alert>}

          {status === 'loading' && products.length === 0 ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={2}>
              {products.map((product) => (
                <Grid key={product.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <ProductCard product={product} />
                </Grid>
              ))}
              {status === 'succeeded' && products.length === 0 && (
                <Grid size={12}>
                  <Typography color="text.secondary">Nenhum produto encontrado.</Typography>
                </Grid>
              )}
            </Grid>
          )}

          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Pagination
                color="primary"
                count={totalPages}
                page={query.page}
                onChange={(_, page) => dispatch(fetchProducts({ page }))}
              />
            </Box>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <CartPanel />
        </Grid>
      </Grid>

      <OrderConfirmationDialog />
    </>
  );
}
