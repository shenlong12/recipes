import { useMemo, useState } from 'react';
import {
  ChefHat,
  Clock,
  Dices,
  Flame,
  Heart,
  RefreshCw,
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
  if (h < 10) return '早安 · 烟火元气早餐';
  if (h < 14) return '午安 · 好好吃顿午饭';
  if (h < 18) return '下午好 · 构思今晚菜单';
  if (h < 22) return '晚安 · 暖灶家常烟火';
  return '深夜食堂 · 治愈胃与心';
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
  const [heroIndex, setHeroIndex] = useState(0);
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
    Boolean(query.trim()) ||
    category !== '全部' ||
    quickOnly ||
    favOnly ||
    customOnly;

  const featuredRecipe =
    recipes.length > 0 ? recipes[heroIndex % recipes.length] : null;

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
    <div>
      {/* Sticky Frosted Header + Search */}
      <header className="home-sticky-top">
        <div className="home-top-row">
          <div className="brand-cluster">
            <div className="brand-mark">
              <ChefHat size={19} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="brand-title">暖灶食谱</h1>
              <div className="brand-greeting">{getTimeGreeting()}</div>
            </div>
          </div>

          <button
            type="button"
            className="dice-btn"
            onClick={handleRandomPick}
            aria-label="随机推荐一道菜"
          >
            <Dices size={15} />
            今天吃啥
          </button>
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            className="search-input"
            placeholder="搜菜名、冰箱食材（如 鸡蛋、番茄、排骨）"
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
              <X size={13} />
            </button>
          )}
        </div>
      </header>

      <div className="home-body">
        {/* Editorial Hero Spotlight (hidden while searching/filtering) */}
        {!hasActiveFilter && featuredRecipe && (
          <div
            role="button"
            tabIndex={0}
            className="hero-banner"
            onClick={() => onSelectRecipe(featuredRecipe)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectRecipe(featuredRecipe);
              }
            }}
          >
            <RecipeCover recipe={featuredRecipe} eager />
            <div className="hero-scrim">
              <div className="hero-top-badges">
                <span className="hero-kicker">
                  <Sparkles size={12} />
                  今日精选 · {featuredRecipe.cookTimeMinutes}分钟
                </span>
                {recipes.length > 1 && (
                  <button
                    type="button"
                    className="hero-switch-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHeroIndex((i) => (i + 1) % recipes.length);
                    }}
                    aria-label="切换推荐菜谱"
                  >
                    <RefreshCw size={11} />
                    换一道
                  </button>
                )}
              </div>

              <div className="hero-bottom">
                <div style={{ minWidth: 0 }}>
                  <h2 className="hero-title">{featuredRecipe.title}</h2>
                  <p className="hero-desc">{featuredRecipe.subtitle}</p>
                </div>
                <span className="hero-cta-pill">看做法</span>
              </div>
            </div>
          </div>
        )}

        {/* Category Rail */}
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

        {/* Quick Filter Pills + Count */}
        <div className="quick-filters-bar">
          <div className="quick-filters">
            <button
              type="button"
              className={`filter-pill ${quickOnly ? 'active' : ''}`}
              onClick={() => setQuickOnly((v) => !v)}
            >
              <Flame size={12} />
              15分钟快手
            </button>
            <button
              type="button"
              className={`filter-pill ${favOnly ? 'active' : ''}`}
              onClick={() => setFavOnly((v) => !v)}
            >
              <Heart size={12} fill={favOnly ? 'currentColor' : 'none'} />
              收藏
            </button>
            <button
              type="button"
              className={`filter-pill ${customOnly ? 'active' : ''}`}
              onClick={() => setCustomOnly((v) => !v)}
            >
              <Sparkles size={12} />
              私房菜
            </button>
          </div>

          {hasActiveFilter ? (
            <button
              type="button"
              className="text-link-btn"
              onClick={resetFilters}
            >
              重置({filtered.length})
            </button>
          ) : (
            <span className="count-label">{filtered.length} 道</span>
          )}
        </div>

        {/* 2-Column Editorial Food Cards */}
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Utensils size={24} />
            </div>
            <h3>没有找到匹配的菜谱</h3>
            <p>
              换个食材关键词试试，或者亲自记录一道属于自己的拿手私房菜。
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={resetFilters}
                >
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
                    <div className="card-media-vignette" />
                    {recipe.isCustom && (
                      <span className="custom-badge">私房菜</span>
                    )}
                    <span className="time-badge">
                      <Clock size={10.5} />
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
                        size={15}
                        fill={recipe.favorite ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                  <div className="card-body">
                    <h2 className="card-title">{recipe.title}</h2>
                    <div className="card-meta-line">
                      <span className="card-pill-soft">{recipe.difficulty}</span>
                      {inCart ? (
                        <span className="in-cart-pill">已加清单</span>
                      ) : (
                        <span>
                          {recipe.category} · {recipe.defaultServings}人份
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Random Dish Picker Modal */}
      {pickedRecipe && (
        <div
          className="modal-backdrop"
          onClick={() => setPickedRecipe(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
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
                ✨ 今日菜单抽签
              </span>
              <button
                type="button"
                className="icon-clear-btn"
                onClick={() => setPickedRecipe(null)}
                aria-label="关闭弹窗"
              >
                <X size={14} />
              </button>
            </div>
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                aspectRatio: '4 / 3',
                marginBottom: 13,
              }}
            >
              <RecipeCover recipe={pickedRecipe} eager />
            </div>
            <h3 style={{ margin: '0 0 5px', fontSize: 20, fontWeight: 800 }}>
              {pickedRecipe.title}
            </h3>
            <p
              style={{
                margin: '0 0 16px',
                fontSize: 13.5,
                color: 'var(--ink-secondary)',
                lineHeight: 1.5,
              }}
            >
              {pickedRecipe.subtitle} · 约 {pickedRecipe.cookTimeMinutes} 分钟
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={handleRandomPick}
              >
                <Dices size={15} />
                再抽一道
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
                就吃这道
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
