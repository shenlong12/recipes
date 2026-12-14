import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Flame,
  Heart,
  Minus,
  Pencil,
  Plus,
  Share2,
  ShoppingBasket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PlannedDish, Recipe } from '../types';
import {
  formatMinutesLabel,
  formatQuantity,
  formatRecipeAsShareText,
  isBasicPantrySeasoning,
  scaleAmount,
} from '../utils';
import { RecipeCover } from './RecipeCover';

interface RecipeDetailViewProps {
  recipe: Recipe;
  existingPlan?: PlannedDish;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onStartCooking: (recipe: Recipe, servings: number) => void;
  onAddToShopping: (
    recipeId: string,
    servings: number,
    excludedIngredientIds: string[],
  ) => void;
  onEditRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (id: string) => void;
  onNotify: (message: string) => void;
}

export function RecipeDetailView({
  recipe,
  existingPlan,
  onClose,
  onToggleFavorite,
  onStartCooking,
  onAddToShopping,
  onEditRecipe,
  onDeleteRecipe,
  onNotify,
}: RecipeDetailViewProps) {
  const [servings, setServings] = useState(
    existingPlan?.servings ?? recipe.defaultServings,
  );
  const [ownedIds, setOwnedIds] = useState<Set<string>>(
    () => new Set(existingPlan?.excludedIngredientIds ?? []),
  );

  const neededCount = useMemo(
    () => recipe.ingredients.filter((i) => !ownedIds.has(i.id)).length,
    [recipe.ingredients, ownedIds],
  );

  const toggleOwned = (id: string) => {
    setOwnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const excludeBasicPantry = () => {
    setOwnedIds((prev) => {
      const next = new Set(prev);
      recipe.ingredients.forEach((ing) => {
        if (isBasicPantrySeasoning(ing)) {
          next.add(ing.id);
        }
      });
      return next;
    });
    onNotify('已勾选家里常见基础调料，买菜时自动跳过');
  };

  const handleShare = async () => {
    const text = formatRecipeAsShareText(recipe, servings);
    try {
      if (navigator.share) {
        await navigator.share({
          title: recipe.title,
          text,
        });
        return;
      }
      await navigator.clipboard.writeText(text);
      onNotify('菜谱已复制，可直接粘贴发给家人或微信');
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        onNotify('菜谱已复制到剪贴板');
      } catch {
        onNotify('复制失败，请手动截屏分享');
      }
    }
  };

  const handleAddShopping = () => {
    onAddToShopping(recipe.id, servings, Array.from(ownedIds));
    onNotify(
      existingPlan
        ? `已更新买菜清单中的「${recipe.title}」(${servings}人份)`
        : `已将 ${neededCount} 项所需食材加入买菜清单`,
    );
  };

  const handleDelete = () => {
    if (window.confirm(`确定要删除「${recipe.title}」吗？此操作无法撤销。`)) {
      onDeleteRecipe(recipe.id);
    }
  };

  return (
    <div className="detail-overlay" role="dialog" aria-label={recipe.title}>
      <div className="detail-container">
        <div className="detail-hero">
          <RecipeCover recipe={recipe} eager />
          <div className="detail-topbar">
            <button
              type="button"
              className="glass-circle-btn"
              onClick={onClose}
              aria-label="返回"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="detail-topbar-actions">
              <button
                type="button"
                className="glass-circle-btn"
                onClick={handleShare}
                aria-label="分享菜谱"
              >
                <Share2 size={18} />
              </button>
              <button
                type="button"
                className="glass-circle-btn"
                onClick={() => onEditRecipe(recipe)}
                aria-label="编辑菜谱"
              >
                <Pencil size={18} />
              </button>
              <button
                type="button"
                className={`glass-circle-btn ${recipe.favorite ? 'fav-active' : ''}`}
                onClick={() => onToggleFavorite(recipe.id)}
                aria-label={recipe.favorite ? '取消收藏' : '收藏'}
              >
                <Heart
                  size={19}
                  fill={recipe.favorite ? 'currentColor' : 'none'}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="detail-sheet">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 8,
              flexWrap: 'wrap',
            }}
          >
            <span className="tag-mini">{recipe.category}</span>
            {recipe.isCustom && (
              <span
                className="tag-mini"
                style={{
                  background: 'var(--bg-accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                我的私房菜
              </span>
            )}
            {recipe.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="tag-mini">
                #{tag}
              </span>
            ))}
          </div>

          <h1 className="detail-title">{recipe.title}</h1>
          {recipe.subtitle && (
            <p className="detail-subtitle">{recipe.subtitle}</p>
          )}

          <div className="meta-strip">
            <div className="meta-box">
              <div className="meta-box-val">{recipe.cookTimeMinutes} 分钟</div>
              <div className="meta-box-lbl">预计耗时</div>
            </div>
            <div className="meta-box">
              <div className="meta-box-val">{recipe.difficulty}</div>
              <div className="meta-box-lbl">上手难度</div>
            </div>
            <div className="meta-box">
              <div className="meta-box-val">
                {recipe.caloriesPerServing
                  ? `${recipe.caloriesPerServing} kcal`
                  : `${recipe.steps.length} 步`}
              </div>
              <div className="meta-box-lbl">
                {recipe.caloriesPerServing ? '单份热量参考' : '做法步骤'}
              </div>
            </div>
          </div>

          {/* Ingredients Card */}
          <section className="section-card">
            <div className="section-header-row">
              <h2 className="section-title">食材清单</h2>
              <div className="stepper" aria-label="调整用餐人数">
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={servings <= 1}
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  aria-label="减少一人份"
                >
                  <Minus size={15} />
                </button>
                <span className="stepper-val">{servings} 人份</span>
                <button
                  type="button"
                  className="stepper-btn"
                  disabled={servings >= 12}
                  onClick={() => setServings((s) => Math.min(12, s + 1))}
                  aria-label="增加一人份"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
            <p className="ingredient-hint">
              点选家里已有的食材（加入买菜清单时将自动跳过）
              {servings !== recipe.defaultServings &&
                ` · 已按 ${servings} 人份自动换算`}
            </p>

            <div className="ingredient-list">
              {recipe.ingredients.map((ing) => {
                const owned = ownedIds.has(ing.id);
                const scaled = scaleAmount(
                  ing.amount,
                  recipe.defaultServings,
                  servings,
                );
                return (
                  <button
                    key={ing.id}
                    type="button"
                    className={`ingredient-row ${owned ? 'owned' : ''}`}
                    onClick={() => toggleOwned(ing.id)}
                  >
                    <div className="ingredient-left">
                      <span
                        className={`check-circle ${owned ? 'checked' : ''}`}
                      >
                        {owned && <Check size={13} strokeWidth={3} />}
                      </span>
                      <div>
                        <div className="ing-name">{ing.name}</div>
                        {ing.note && <div className="ing-note">{ing.note}</div>}
                      </div>
                    </div>
                    <span className="ing-qty">
                      {formatQuantity(scaled, ing.unit)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="cart-inline-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={excludeBasicPantry}
              >
                <Sparkles size={15} />
                排除基础调料
              </button>
              {ownedIds.size > 0 && (
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setOwnedIds(new Set())}
                >
                  重置勾选
                </button>
              )}
            </div>
          </section>

          {/* Steps Preview Card */}
          <section className="section-card">
            <div className="section-header-row">
              <h2 className="section-title">
                做法步骤
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--ink-muted)',
                  }}
                >
                  ({recipe.steps.length}步)
                </span>
              </h2>
            </div>

            <div className="step-preview-list">
              {recipe.steps.map((step, index) => (
                <div key={step.id} className="step-preview-item">
                  <span className="step-num-badge">{index + 1}</span>
                  <div className="step-preview-content">
                    {(step.title || step.durationSeconds) && (
                      <div className="step-preview-title">
                        {step.title && <span>{step.title}</span>}
                        {step.durationSeconds && step.durationSeconds > 0 && (
                          <span className="step-duration-chip">
                            <Clock size={11} />
                            {formatMinutesLabel(step.durationSeconds)}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="step-preview-text">{step.instruction}</p>
                    {step.tip && (
                      <div className="step-tip-box">💡 {step.tip}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {recipe.personalNotes && (
            <section className="section-card">
              <div className="section-header-row">
                <h2 className="section-title">我的厨房心得</h2>
              </div>
              <div className="note-box">{recipe.personalNotes}</div>
            </section>
          )}

          {recipe.isCustom && (
            <div style={{ textAlign: 'center', marginTop: 8 }}>
              <button
                type="button"
                className="btn-danger-ghost"
                onClick={handleDelete}
              >
                <Trash2 size={15} />
                删除这道私房菜
              </button>
            </div>
          )}
        </div>

        <div className="detail-sticky-footer">
          <button
            type="button"
            className="btn-outline"
            onClick={handleAddShopping}
          >
            <ShoppingBasket size={17} />
            {existingPlan ? '更新买菜' : `加买菜(${neededCount})`}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onStartCooking(recipe, servings)}
          >
            <Flame size={18} />
            开始做菜
          </button>
        </div>
      </div>
    </div>
  );
}
