import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import { IngredientCategory, Recipe, ShoppingState } from '../types';
import { buildMergedShoppingList, INGREDIENT_CATEGORIES } from '../utils';

interface ShoppingViewProps {
  recipes: Recipe[];
  shopping: ShoppingState;
  onUpdateDishServings: (recipeId: string, servings: number) => void;
  onRemoveDish: (recipeId: string) => void;
  onToggleMergedKey: (key: string) => void;
  onAddCustomItem: (name: string, quantityText: string, category: IngredientCategory) => void;
  onToggleCustomItem: (id: string) => void;
  onDeleteCustomItem: (id: string) => void;
  onClearChecked: () => void;
  onClearAll: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onNotify: (message: string) => void;
}

export function ShoppingView({
  recipes,
  shopping,
  onUpdateDishServings,
  onRemoveDish,
  onToggleMergedKey,
  onAddCustomItem,
  onToggleCustomItem,
  onDeleteCustomItem,
  onClearChecked,
  onClearAll,
  onOpenRecipe,
  onNotify,
}: ShoppingViewProps) {
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('');

  const recipeMap = useMemo(
    () => new Map(recipes.map((r) => [r.id, r])),
    [recipes],
  );

  const mergedItems = useMemo(
    () => buildMergedShoppingList(shopping.plannedDishes, recipes),
    [shopping.plannedDishes, recipes],
  );

  const checkedSet = useMemo(
    () => new Set(shopping.checkedMergedKeys),
    [shopping.checkedMergedKeys],
  );

  const groupedByCategory = useMemo(() => {
    return INGREDIENT_CATEGORIES.map((category) => {
      const merged = mergedItems.filter((item) => item.category === category);
      const custom = shopping.customItems.filter(
        (item) => item.category === category,
      );
      return { category, merged, custom };
    }).filter((g) => g.merged.length > 0 || g.custom.length > 0);
  }, [mergedItems, shopping.customItems]);

  const totalCount = mergedItems.length + shopping.customItems.length;
  const checkedCount =
    mergedItems.filter((m) => checkedSet.has(m.key)).length +
    shopping.customItems.filter((c) => c.checked).length;

  const handleAddCustom = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onAddCustomItem(trimmed, customQty.trim() || '1份', '蔬菜菌菇');
    setCustomName('');
    setCustomQty('');
  };

  const handleCopyChecklist = async () => {
    if (totalCount === 0) return;
    const lines: string[] = ['🛒 本次买菜清单：'];
    for (const group of groupedByCategory) {
      lines.push(`\n【${group.category}】`);
      for (const item of group.merged) {
        const mark = checkedSet.has(item.key) ? '✅' : '⬜';
        lines.push(`${mark} ${item.name} ${item.quantityDisplay}`);
      }
      for (const item of group.custom) {
        const mark = item.checked ? '✅' : '⬜';
        lines.push(`${mark} ${item.name} ${item.quantityText}`);
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('买菜清单已复制，可直接发微信');
    } catch {
      onNotify('复制失败，请手动查看勾选');
    }
  };

  return (
    <div className="page-pad">
      <div className="page-title-row">
        <div>
          <h1 className="page-title">买菜清单</h1>
          {totalCount > 0 && (
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
              已购 {checkedCount} / {totalCount} 项
            </div>
          )}
        </div>
        {totalCount > 0 && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '8px 12px', fontSize: 12.5 }}
              onClick={handleCopyChecklist}
            >
              <Copy size={14} />
              复制发微信
            </button>
          </div>
        )}
      </div>

      {/* Planned Dishes */}
      {shopping.plannedDishes.length > 0 && (
        <section className="section-card">
          <div className="section-header-row">
            <h2 className="section-title">
              计划要做的菜 ({shopping.plannedDishes.length})
            </h2>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => {
                if (window.confirm('确定清空全部计划菜品与买菜清单吗？')) {
                  onClearAll();
                }
              }}
            >
              全部清空
            </button>
          </div>
          {shopping.plannedDishes.map((plan) => {
            const recipe = recipeMap.get(plan.recipeId);
            if (!recipe) return null;
            return (
              <div key={plan.recipeId} className="planned-dish-card">
                <button
                  type="button"
                  className="planned-dish-name"
                  onClick={() => onOpenRecipe(recipe)}
                >
                  {recipe.title}
                </button>
                <div className="planned-dish-controls">
                  <div className="stepper">
                    <button
                      type="button"
                      className="stepper-btn"
                      disabled={plan.servings <= 1}
                      onClick={() =>
                        onUpdateDishServings(plan.recipeId, plan.servings - 1)
                      }
                      aria-label="减少份数"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="stepper-val">{plan.servings}份</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      disabled={plan.servings >= 12}
                      onClick={() =>
                        onUpdateDishServings(plan.recipeId, plan.servings + 1)
                      }
                      aria-label="增加份数"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="icon-clear-btn"
                    onClick={() => onRemoveDish(plan.recipeId)}
                    aria-label="移除该菜"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Quick Add Custom Item */}
      <form className="add-custom-form" onSubmit={handleAddCustom}>
        <input
          type="text"
          className="text-input"
          placeholder="顺手加购（如 牛奶、香菜）"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          style={{ flex: 1.6 }}
        />
        <input
          type="text"
          className="text-input"
          placeholder="数量"
          value={customQty}
          onChange={(e) => setCustomQty(e.target.value)}
          style={{ flex: 0.8 }}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '0 16px', borderRadius: 10, boxShadow: 'none' }}
          aria-label="添加加购项"
        >
          <Plus size={18} />
        </button>
      </form>

      {totalCount === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <ShoppingBasket size={26} />
          </div>
          <h3>买菜清单还是空的</h3>
          <p>
            点开任意菜谱，调整好人数后点击「加入买菜清单」，相同食材会自动合并汇总。
          </p>
        </div>
      ) : (
        <>
          {groupedByCategory.map((group) => (
            <div key={group.category} className="aisle-group">
              <div className="aisle-title">
                <span>{group.category}</span>
                <span>{group.merged.length + group.custom.length} 项</span>
              </div>

              {group.merged.map((item) => {
                const isChecked = checkedSet.has(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`shop-item-row ${isChecked ? 'checked' : ''}`}
                    onClick={() => onToggleMergedKey(item.key)}
                  >
                    <div className="ingredient-left">
                      <span
                        className={`check-circle ${isChecked ? 'checked' : ''}`}
                      >
                        {isChecked && <Check size={13} strokeWidth={3} />}
                      </span>
                      <div>
                        <div className="shop-item-name">{item.name}</div>
                        <div className="shop-item-sources">
                          用于：{item.sources.join('、')}
                        </div>
                      </div>
                    </div>
                    <span className="shop-item-qty">{item.quantityDisplay}</span>
                  </button>
                );
              })}

              {group.custom.map((item) => (
                <div
                  key={item.id}
                  className={`shop-item-row ${item.checked ? 'checked' : ''}`}
                >
                  <button
                    type="button"
                    className="ingredient-left"
                    style={{ flex: 1, textAlign: 'left' }}
                    onClick={() => onToggleCustomItem(item.id)}
                  >
                    <span
                      className={`check-circle ${item.checked ? 'checked' : ''}`}
                    >
                      {item.checked && <Check size={13} strokeWidth={3} />}
                    </span>
                    <div>
                      <div className="shop-item-name">{item.name}</div>
                      <div className="shop-item-sources">手动加购</div>
                    </div>
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="shop-item-qty">{item.quantityText}</span>
                    <button
                      type="button"
                      className="icon-clear-btn"
                      onClick={() => onDeleteCustomItem(item.id)}
                      aria-label="删除加购项"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}

          {checkedCount > 0 && (
            <div style={{ textAlign: 'center', marginTop: 12 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={onClearChecked}
              >
                <Trash2 size={15} />
                清除已勾选的临时加购 / 重置勾选
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
