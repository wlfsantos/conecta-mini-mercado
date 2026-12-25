import BakeryDiningIcon from '@mui/icons-material/BakeryDining';
import EmojiFoodBeverageIcon from '@mui/icons-material/EmojiFoodBeverage';
import GrainIcon from '@mui/icons-material/Grain';
import GrassIcon from '@mui/icons-material/Grass';
import IcecreamIcon from '@mui/icons-material/Icecream';
import LocalCafeIcon from '@mui/icons-material/LocalCafe';
import LocalDrinkIcon from '@mui/icons-material/LocalDrink';
import LocalGroceryStoreIcon from '@mui/icons-material/LocalGroceryStore';
import RamenDiningIcon from '@mui/icons-material/RamenDining';
import RiceBowlIcon from '@mui/icons-material/RiceBowl';
import SpaIcon from '@mui/icons-material/Spa';
import type { SvgIconProps } from '@mui/material';

// Só visual: escolhe um ícone pela subcategoria (ou, se não achar, pela categoria) do produto.
const bySubcategory: Record<string, React.ComponentType<SvgIconProps>> = {
  'Básicos': RiceBowlIcon,
  'Grãos': GrainIcon,
  'Massas e molhos': RamenDiningIcon,
  'Frutas': SpaIcon,
  'Legumes': GrassIcon,
  'Leites': LocalDrinkIcon,
  'Queijos e iogurtes': IcecreamIcon,
  'Cafés': LocalCafeIcon,
  'Sucos': EmojiFoodBeverageIcon,
  'Pães': BakeryDiningIcon,
};

const byCategory: Record<string, React.ComponentType<SvgIconProps>> = {
  'Padaria': BakeryDiningIcon,
  'Bebidas': EmojiFoodBeverageIcon,
  'Hortifrúti': SpaIcon,
};

export function ProductIcon({
  category,
  subcategory,
  ...props
}: { category: string; subcategory: string } & SvgIconProps) {
  const Icon = bySubcategory[subcategory] ?? byCategory[category] ?? LocalGroceryStoreIcon;
  return <Icon {...props} />;
}
