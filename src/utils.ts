import {
  Ingredient,
  IngredientCategory,
  PlannedDish,
  Recipe,
} from './types';

export const RECIPE_CATEGORIES = [
  '快手家常',
  '硬菜下饭',
  '汤羹炖品',
  '主食面饭',
  '清淡减脂',
  '甜品饮品',
] as const;

export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  '蔬菜菌菇',
  '肉蛋海鲜',
  '主食干货',
  '调味香料',
];

export const COVER_PRESETS = [
  {
    id: 'terracotta',
    label: '暖陶红',
    gradient: 'linear-gradient(135deg, #E8825E 0%, #C84B31 100%)',
  },
  {
    id: 'amber',
    label: '焦糖琥珀',
    gradient: 'linear-gradient(135deg, #F0B65E 0%, #C67322 100%)',
  },
  {
    id: 'sage',
    label: '鲜蔬青',
    gradient: 'linear-gradient(135deg, #7BAE7F 0%, #3E6B4B 100%)',
  },
  {
    id: 'oat',
    label: '暖麦米',
    gradient: 'linear-gradient(135deg, #DFC3A1 0%, #A9815A 100%)',
  },
  {
    id: 'plum',
    label: '酱香紫褐',
    gradient: 'linear-gradient(135deg, #9C6B78 0%, #5B3844 100%)',
  },
  {
    id: 'ocean',
    label: '清汤黛青',
    gradient: 'linear-gradient(135deg, #6EA3B0 0%, #396272 100%)',
  },
];

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Scale an ingredient amount nicely for mobile reading.
 */
export function scaleAmount(
  amount: number | null,
  defaultServings: number,
  targetServings: number,
): number | null {
  if (amount === null || !Number.isFinite(amount)) return null;
  const safeBase = Math.max(1, defaultServings);
  const scaled = (amount * targetServings) / safeBase;
  if (scaled >= 100) return Math.round(scaled / 5) * 5;
  if (scaled >= 20) return Math.round(scaled);
  if (scaled >= 5) return Math.round(scaled * 2) / 2;
  return Math.max(0.25, Math.round(scaled * 4) / 4);
}

export function formatQuantity(
  amount: number | null,
  unit: string,
): string {
  if (amount === null) return unit || '适量';
  const rounded = Number(amount.toFixed(2));
  const text =
    rounded === 0.5
      ? '半'
      : rounded === 0.25
        ? '1/4 '
        : Number.isInteger(rounded)
          ? String(rounded)
          : String(rounded);
  return `${text}${unit}`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutesLabel(seconds?: number): string {
  if (!seconds || seconds <= 0) return '';
  if (seconds < 60) return `${seconds}秒`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins}分${rem}秒` : `${mins}分钟`;
}

export interface MergedShoppingItem {
  key: string;
  name: string;
  category: IngredientCategory;
  quantityDisplay: string;
  sources: string[];
}

export function buildMergedShoppingList(
  plannedDishes: PlannedDish[],
  recipes: Recipe[],
): MergedShoppingItem[] {
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));
  const map = new Map<
    string,
    {
      name: string;
      category: IngredientCategory;
      unit: string;
      totalAmount: number | null;
      hasQualitative: boolean;
      sources: Set<string>;
    }
  >();

  for (const plan of plannedDishes) {
    const recipe = recipeMap.get(plan.recipeId);
    if (!recipe) continue;
    const excluded = new Set(plan.excludedIngredientIds);

    for (const ing of recipe.ingredients) {
      if (excluded.has(ing.id)) continue;
      const normName = ing.name.trim();
      const normUnit = ing.unit.trim();
      const key = `${ing.category}::${normName}::${ing.amount === null ? 'qual' : normUnit}`;
      const scaled = scaleAmount(ing.amount, recipe.defaultServings, plan.servings);

      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: normName,
          category: ing.category,
          unit: normUnit,
          totalAmount: scaled,
          hasQualitative: scaled === null,
          sources: new Set([recipe.title]),
        });
      } else {
        if (scaled !== null && existing.totalAmount !== null) {
          existing.totalAmount = Number((existing.totalAmount + scaled).toFixed(2));
        } else if (scaled === null) {
          existing.hasQualitative = true;
        }
        existing.sources.add(recipe.title);
      }
    }
  }

  return Array.from(map.entries()).map(([key, item]) => ({
    key,
    name: item.name,
    category: item.category,
    quantityDisplay:
      item.totalAmount !== null
        ? formatQuantity(item.totalAmount, item.unit)
        : item.unit || '适量',
    sources: Array.from(item.sources),
  }));
}

export function formatRecipeAsShareText(recipe: Recipe, servings: number): string {
  const lines: string[] = [
    `【${recipe.title}】(${servings}人份 · 约${recipe.cookTimeMinutes}分钟)`,
    recipe.subtitle ? `${recipe.subtitle}` : '',
    '',
    '📋 准备食材：',
    ...recipe.ingredients.map((ing) => {
      const scaled = scaleAmount(ing.amount, recipe.defaultServings, servings);
      const note = ing.note ? `（${ing.note}）` : '';
      return `- ${ing.name}：${formatQuantity(scaled, ing.unit)}${note}`;
    }),
    '',
    '🍳 制作步骤：',
    ...recipe.steps.map((step, i) => {
      const time = step.durationSeconds
        ? ` [${formatMinutesLabel(step.durationSeconds)}]`
        : '';
      const tip = step.tip ? `\n   小贴士：${step.tip}` : '';
      return `${i + 1}. ${step.instruction}${time}${tip}`;
    }),
  ];
  return lines.filter((l, idx) => l !== '' || (idx > 0 && lines[idx - 1] !== '')).join('\n');
}

/**
 * Compress an uploaded image File into a compact JPEG data URL for localStorage.
 */
export function compressImageFile(
  file: File,
  maxWidth = 800,
  quality = 0.78,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片格式不支持'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('无法创建画布'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Play a gentle three-note kitchen chime using Web Audio API.
 */
export function playKitchenChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
    if (navigator.vibrate) {
      navigator.vibrate([180, 90, 180, 90, 260]);
    }
  } catch {
    // Ignore audio restrictions if user hasn't interacted
  }
}

export function isBasicPantrySeasoning(ing: Ingredient): boolean {
  const basics = ['盐', '食用油', '清水', '水', '白糖', '冰糖', '生抽', '老抽', '料酒'];
  return (
    ing.category === '调味香料' &&
    basics.some((b) => ing.name === b || ing.name.includes('食用油'))
  );
}
