export type RecipeCategory =
  | '快手家常'
  | '硬菜下饭'
  | '汤羹炖品'
  | '主食面饭'
  | '清淡减脂'
  | '甜品饮品';

export type Difficulty = '新手友好' | '家常熟练' | '进阶大厨';

export type IngredientCategory =
  | '肉蛋海鲜'
  | '蔬菜菌菇'
  | '主食干货'
  | '调味香料';

export interface Ingredient {
  id: string;
  name: string;
  /** Numeric quantity for scaling; null means qualitative like "适量" / "少许" */
  amount: number | null;
  unit: string;
  category: IngredientCategory;
  note?: string;
}

export interface RecipeStep {
  id: string;
  title?: string;
  instruction: string;
  /** Optional suggested timer in seconds for Cooking Mode */
  durationSeconds?: number;
  tip?: string;
}

export interface Recipe {
  id: string;
  title: string;
  subtitle: string;
  coverImage: string;
  coverGradient?: string;
  category: RecipeCategory;
  difficulty: Difficulty;
  cookTimeMinutes: number;
  defaultServings: number;
  caloriesPerServing?: number;
  tags: string[];
  ingredients: Ingredient[];
  steps: RecipeStep[];
  favorite: boolean;
  isCustom?: boolean;
  personalNotes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PlannedDish {
  recipeId: string;
  servings: number;
  /** Ingredient IDs the user already has at home (excluded from shopping list) */
  excludedIngredientIds: string[];
}

export interface CustomShoppingItem {
  id: string;
  name: string;
  quantityText: string;
  category: IngredientCategory;
  checked: boolean;
}

export interface ShoppingState {
  plannedDishes: PlannedDish[];
  /** Keys of merged recipe ingredients marked as purchased */
  checkedMergedKeys: string[];
  customItems: CustomShoppingItem[];
}

export interface ActiveTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
}

export type AppTab = 'home' | 'shopping' | 'create' | 'me';

export interface ExportPayload {
  version: number;
  exportedAt: string;
  app: 'nuanzao-recipes';
  recipes: Recipe[];
  shopping: ShoppingState;
}
