import { SEED_RECIPES } from './data/seedRecipes';
import { ExportPayload, Recipe, ShoppingState } from './types';

const RECIPES_KEY = 'nuanzao_recipes_v1';
const SHOPPING_KEY = 'nuanzao_shopping_v1';

export const DEFAULT_SHOPPING_STATE: ShoppingState = {
  plannedDishes: [],
  checkedMergedKeys: [],
  customItems: [],
};

const SEED_BY_ID = new Map(SEED_RECIPES.map((r) => [r.id, r]));

function migrateSeedCovers(recipes: Recipe[]): Recipe[] {
  return recipes.map((r) => {
    const seed = SEED_BY_ID.get(r.id);
    if (!seed || r.isCustom) return r;
    const isOldSvg =
      !r.coverImage ||
      r.coverImage.endsWith('.svg') ||
      r.coverImage.startsWith('data:image/svg+xml');
    if (isOldSvg) {
      return { ...r, coverImage: seed.coverImage };
    }
    return r;
  });
}

export function loadRecipes(): Recipe[] {
  try {
    const raw = localStorage.getItem(RECIPES_KEY);
    if (!raw) return SEED_RECIPES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_RECIPES;
    return migrateSeedCovers(parsed as Recipe[]);
  } catch {
    return SEED_RECIPES;
  }
}

export function saveRecipes(recipes: Recipe[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(RECIPES_KEY, JSON.stringify(recipes));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof DOMException && err.name === 'QuotaExceededError'
          ? '本地存储空间不足，建议导出备份后删除部分带大图的菜谱。'
          : '保存菜谱失败，请检查浏览器隐私模式设置。',
    };
  }
}

export function loadShoppingState(): ShoppingState {
  try {
    const raw = localStorage.getItem(SHOPPING_KEY);
    if (!raw) return DEFAULT_SHOPPING_STATE;
    const parsed = JSON.parse(raw) as Partial<ShoppingState>;
    return {
      plannedDishes: Array.isArray(parsed.plannedDishes)
        ? parsed.plannedDishes
        : [],
      checkedMergedKeys: Array.isArray(parsed.checkedMergedKeys)
        ? parsed.checkedMergedKeys
        : [],
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
    };
  } catch {
    return DEFAULT_SHOPPING_STATE;
  }
}

export function saveShoppingState(state: ShoppingState): void {
  try {
    localStorage.setItem(SHOPPING_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage error for shopping list
  }
}

export function createExportPayload(
  recipes: Recipe[],
  shopping: ShoppingState,
): ExportPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'nuanzao-recipes',
    recipes,
    shopping,
  };
}

export function parseImportPayload(jsonText: string): {
  recipes: Recipe[];
  shopping?: ShoppingState;
} {
  const data = JSON.parse(jsonText) as Partial<ExportPayload> | Recipe[];
  if (Array.isArray(data)) {
    validateRecipes(data);
    return { recipes: data };
  }
  if (!data || !Array.isArray(data.recipes)) {
    throw new Error('文件格式不正确，请选择暖灶食谱导出的 JSON 备份文件。');
  }
  validateRecipes(data.recipes);
  return {
    recipes: data.recipes,
    shopping: data.shopping,
  };
}

function validateRecipes(items: unknown[]): void {
  if (items.length === 0) {
    throw new Error('备份文件中没有菜谱数据。');
  }
  for (const item of items) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof (item as Recipe).id !== 'string' ||
      typeof (item as Recipe).title !== 'string' ||
      !Array.isArray((item as Recipe).ingredients) ||
      !Array.isArray((item as Recipe).steps)
    ) {
      throw new Error('备份文件中存在格式损坏的菜谱记录。');
    }
  }
}
