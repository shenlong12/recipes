import { useMemo, useState } from 'react';
import {
  Clock,
  Dices,
  Flame,
  Heart,
  Search,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { Recipe, RecipeCategory } from '../types';
import { RECIPE_CATEGORIES } from '../utils';
import { RecipeCover } from './RecipeCover';

interface HomeViewProps {
  recipes: Recipe[];
  plannedRecipeIds: Set<string>;
  onSelectRecipe: (recipe: Recipe) => void;
  onToggleFavorite: (id: string) => void;
  onGoCreate: () => void;
}

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h < 10) return '早安 · 元气厨房';
  if (h < 14) return '午安 · 好好吃顿饭';
  if (h < 18) return '下午好 · 准备今晚菜单';
  if (h < 22) return '晚安 · 暖灶烟火气';
  return '深夜食堂 · 慰藉胃袋';
}

export function HomeView({
  recipes,
  plannedRecipeIds,
  onSelectRecipe,
  onToggleFavorite,
  onGoCreate,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'全部' | RecipeCategory>('全部');
  const [quickOnly, setQuickOnly] = useState(false);
  const [favOnly, setFavOnly] = useState(false);
  const [customOnly, setCustomOnly] = useState(false);
  const [pickedRecipe, setPickedRecipe] = useState<Recipe | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter((r) => {
      if (category !== '全部' && r.category !== category) return false;
      if (quickOnly && r.cookTimeMinutes > 15) return false;
      if (favOnly && !r.favorite) return false;
      if (customOnly && !r.isCustom) return false;
      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inSub = r.subtitle.toLowerCase().includes(q);
      const inTag = r.tags.some((t) => t.toLowerCase().includes(q));
      const inIng = r.ingredients.some((i) => i.name.toLowerCase().includes(q));
      return inTitle || inSub || inTag || inIng;
    });
  }, [recipes, query, category, quickOnly, favOnly, customOnly]);

  const hasActiveFilter =
    Boolean(query.trim()) || category !== '全部' || quickOnly || favOnly || customOnly;

  const resetFilters = () => {
    setQuery('');
    setCategory('全部');
    setQuickOnly(false);
    setFavOnly(false);
    setCustomOnly(false);
  };

  const handleRandomPick = () => {
    const pool = filtered.length > 0 ? filtered : recipes;
    if (pool.length === 0) return;
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pickedRecipe && next.id === pickedRecipe.id) {
      const others = pool.filter((r) => r.id !== pickedRecipe.id);
      next = others[Math.floor(Math.random() * others.length)];
    }
    setPickedRecipe(next);
  };

  return (
    <div className="page-pad">
      <header className="home-header">
        <div>
          <div className="brand-greeting">{getTimeGreeting()}</div>
          <h1 className="brand-title">暖灶食谱</h1>
        </div>
        <button
          type="button"
          className="dice-btn"
          onClick={handleRandomPick}
          aria-label="随机推荐一道菜"
        >
          <Dices size={17} />
          今天吃啥
        </button>
      </header>

      <div className="search-box">
        <Search size={18} />
        <input
          type="search"
          className="search-input"
          placeholder="搜菜名、食材（如 鸡蛋、番茄、鸡翅）"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="icon-clear-btn"
            onClick={() => setQuery('')}
            aria-label="清空搜索"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="chip-rail" role="tablist" aria-label="菜谱分类">
        <button
          type="button"
          className={`cat-chip ${category === '全部' ? 'active' : ''}`}
          onClick={() => setCategory('全部')}
        >
          全部
        </button>
        {RECIPE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`cat-chip ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="quick-filters">
        <button
          type="button"
          className={`filter-pill ${quickOnly ? 'active' : ''}`}
          onClick={() => setQuickOnly((v) => !v)}
        >
          <Flame size={13} />
          15分钟快手
        </button>
        <button
          type="button"
          className={`filter-pill ${favOnly ? 'active' : ''}`}
          onClick={() => setFavOnly((v) => !v)}
        >
          <Heart size={13} fill={favOnly ? 'currentColor' : 'none'} />
          已收藏
        </button>
        <button
          type="button"
          className={`filter-pill ${customOnly ? 'active' : ''}`}
          onClick={() => setCustomOnly((v) => !v)}
        >
          <Sparkles size={13} />
          我的私房菜
        </button>
      </div>

      <div className="results-meta">
        <span>共 {filtered.length} 道菜谱</span>
        {hasActiveFilter && (
          <button type="button" className="text-link-btn" onClick={resetFilters}>
            重置筛选
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Utensils size={24} />
          </div>
          <h3>没有找到匹配的菜谱</h3>
          <p>
            换个食材关键词试试，或者亲自记录一道属于自己的私房拿手菜。
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            {hasActiveFilter && (
              <button type="button" className="btn-secondary" onClick={resetFilters}>
                查看全部
              </button>
            )}
            <button type="button" className="btn-primary" onClick={onGoCreate}>
              记一道私房菜
            </button>
          </div>
        </div>
      ) : (
        <div className="recipe-grid">
          {filtered.map((recipe) => {
            const inCart = plannedRecipeIds.has(recipe.id);
            return (
              <div
                key={recipe.id}
                role="button"
                tabIndex={0}
                className="recipe-card"
                onClick={() => onSelectRecipe(recipe)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRecipe(recipe);
                  }
                }}
              >
                <div className="card-media">
                  <RecipeCover recipe={recipe} />
                  {recipe.isCustom && <span className="custom-badge">私房菜</span>}
                  <span className="time-badge">
                    <Clock size={11} />
                    {recipe.cookTimeMinutes}分钟
                  </span>
                  <button
                    type="button"
                    className={`fav-fab ${recipe.favorite ? 'active' : ''}`}
                    aria-label={recipe.favorite ? '取消收藏' : '收藏菜谱'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(recipe.id);
                    }}
                  >
                    <Heart
                      size={16}
                      fill={recipe.favorite ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
                <div className="card-body">
                  <h2 className="card-title">{recipe.title}</h2>
                  <p className="card-sub">{recipe.subtitle}</p>
                  <div className="card-footer-row">
                    <span className="tag-mini">{recipe.difficulty}</span>
                    {inCart ? (
                      <span className="in-cart-dot">已加清单</span>
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        {recipe.defaultServings}人份
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pickedRecipe && (
        <div
          className="modal-backdrop"
          onClick={() => setPickedRecipe(null)}
        >
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: 'var(--accent)',
                }}
              >
                ✨ 今日灵感推荐
              </span>
              <button
                type="button"
                className="icon-clear-btn"
                onClick={() => setPickedRecipe(null)}
                aria-label="关闭弹窗"
              >
                <X size={15} />
              </button>
            </div>
            <div
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                aspectRatio: '4 / 3',
                marginBottom: 12,
              }}
            >
              <RecipeCover recipe={pickedRecipe} />
            </div>
            <h3 style={{ margin: '0 0 4px', fontSize: 20 }}>
              {pickedRecipe.title}
            </h3>
            <p
              style={{
                margin: '0 0 14px',
                fontSize: 13.5,
                color: 'var(--ink-secondary)',
                lineHeight: 1.5,
              }}
            >
              {pickedRecipe.subtitle} · 约 {pickedRecipe.cookTimeMinutes} 分钟 ·{' '}
              {pickedRecipe.difficulty}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={handleRandomPick}
              >
                <Dices size={16} />
                换一道
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1.4 }}
                onClick={() => {
                  const chosen = pickedRecipe;
                  setPickedRecipe(null);
                  onSelectRecipe(chosen);
                }}
              >
                就做这道
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
