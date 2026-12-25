'use client';

import {
  Alert,
  Autocomplete,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  Stack,
  TextField,
} from '@mui/material';
import { FormEvent, useState } from 'react';
import type { Product, ProductInput } from '@/lib/api';
import { centsToInput, parseReaisToCents } from '@/lib/money';

type Props = {
  product: Product | null; // null = cadastrar novo
  /** Produtos já cadastrados: dão as sugestões de categoria e subcategoria. */
  products?: Product[];
  onClose: () => void;
  onSave: (input: ProductInput) => Promise<void>;
};

/** Formulário de cadastro/edição de produto. Monte de novo (com key) para cada produto. */
export function ProductFormDialog({ product, products = [], onClose, onSave }: Props) {
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? centsToInput(product.priceCents) : '');
  const [stock, setStock] = useState(product ? String(product.stock) : '0');
  const [category, setCategory] = useState(product?.category ?? '');
  const [subcategory, setSubcategory] = useState(product?.subcategory ?? '');

  // Sugestões tiradas dos produtos existentes; dá para digitar uma categoria nova também.
  const categoryOptions = [...new Set(products.map((p) => p.category).filter(Boolean))].sort();
  const subcategoryOptions = [
    ...new Set(products.filter((p) => p.category === category.trim()).map((p) => p.subcategory)),
  ].sort();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const priceCents = parseReaisToCents(price);
    const stockNumber = Number(stock);

    // Validação rápida na tela; o backend valida de novo (é ele quem manda).
    if (name.trim().length < 2) return setError('O nome deve ter pelo menos 2 caracteres.');
    if (category.trim().length < 2) return setError('Informe a categoria (ex.: Mercearia).');
    if (subcategory.trim().length < 2) return setError('Informe a subcategoria (ex.: Básicos).');
    if (priceCents === null) return setError('Preço inválido. Use o formato 189,90.');
    if (!Number.isInteger(stockNumber) || stockNumber < 0) return setError('O estoque deve ser um número inteiro ≥ 0.');

    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        priceCents,
        stock: stockNumber,
        category: category.trim(),
        subcategory: subcategory.trim(),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar.');
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{product ? `Editar produto nº ${product.id}` : 'Novo produto'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Nome" value={name} onChange={(e) => setName(e.target.value)} autoFocus required />
            <Autocomplete
              freeSolo
              options={categoryOptions}
              inputValue={category}
              onInputChange={(_, value) => setCategory(value)}
              renderInput={(params) => <TextField {...params} label="Categoria" placeholder="Mercearia" required />}
            />
            <Autocomplete
              freeSolo
              options={subcategoryOptions}
              inputValue={subcategory}
              onInputChange={(_, value) => setSubcategory(value)}
              renderInput={(params) => <TextField {...params} label="Subcategoria" placeholder="Básicos" required />}
            />
            <TextField
              label="Preço"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="189,90"
              required
              slotProps={{
                input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
                htmlInput: { inputMode: 'decimal' },
              }}
            />
            <TextField
              label="Estoque"
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
              slotProps={{ htmlInput: { min: 0, step: 1 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
