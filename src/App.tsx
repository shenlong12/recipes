import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Plus,
  ShoppingBasket,
  User,
} from 'lucide-react';
import { SEED_RECIPES } from './data/seedRecipes';
import {
  loadRecipes,
  loadShoppingState,
  saveRecipes,
  saveShoppingState,
} from './storage';
import {
  AppTab,
  IngredientCategory,
  Recipe,
  ShoppingState,
} from './types';
import { buildMergedShoppingList, generateId } from './utils';
import { HomeView } from './components/HomeView';
import { RecipeDetailView } from './components/RecipeDetailView';
import { CookingMode } from './components/CookingMode';
import { ShoppingView } from './components/ShoppingView';
import { RecipeEditorView } from './components/RecipeEditorView';
import { BeforeInstallPromptEvent, MeView } from './components/MeView';

export function App() {
  const [recipes, setRecipes] = useState<Recipe[]>(() => loadRecipes());
  const [shopping, setShopping] = useState<ShoppingState>(() =>
    loadShoppingState(),
  );
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [cookingSession, setCookingSession] = useState<{
    recipeId: string;
    servings: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    const res = saveRecipes(recipes);
    if (!res.ok && res.error) {
      notify(res.error);
    }
  }, [recipes, notify]);

  useEffect(() => {
    saveShoppingState(shopping);
  }, [shopping]);

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      setIsStandalone(standalone);
    };
    checkStandalone();

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      notify('已安装到桌面，随时点开看菜谱！');
    });
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, [notify]);

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? null,
    [recipes, selectedRecipeId],
  );

  const cookingRecipe = useMemo(
    () =>
      cookingSession
        ? recipes.find((r) => r.id === cookingSession.recipeId) ?? null
        : null,
    [recipes, cookingSession],
  );

  const plannedRecipeIds = useMemo(
    () => new Set(shopping.plannedDishes.map((d) => d.recipeId)),
    [shopping.plannedDishes],
  );

  const pendingShopCount = useMemo(() => {
    const merged = buildMergedShoppingList(shopping.plannedDishes, recipes);
    const checked = new Set(shopping.checkedMergedKeys);
    const unboughtMerged = merged.filter((m) => !checked.has(m.key)).length;
    const unboughtCustom = shopping.customItems.filter((c) => !c.checked).length;
    return unboughtMerged + unboughtCustom;
  }, [shopping, recipes]);

  const handleToggleFavorite = useCallback((id: string) => {
    setRecipes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, favorite: !r.favorite } : r)),
    );
  }, []);

  const handleSaveRecipe = useCallback(
    (saved: Recipe) => {
      setRecipes((prev) => {
        const exists = prev.some((r) => r.id === saved.id);
        return exists
          ? prev.map((r) => (r.id === saved.id ? saved : r))
          : [saved, ...prev];
      });
      setEditingRecipe(null);
      setActiveTab('home');
      setSelectedRecipeId(saved.id);
      notify(`已保存「${saved.title}」`);
    },
    [notify],
  );

  const handleDeleteRecipe = useCallback(
    (id: string) => {
      setRecipes((prev) => prev.filter((r) => r.id !== id));
      setShopping((prev) => ({
        ...prev,
        plannedDishes: prev.plannedDishes.filter((d) => d.recipeId !== id),
      }));
      setSelectedRecipeId(null);
      notify('已删除该菜谱');
    },
    [notify],
  );

  const handleSavePersonalNote = useCallback(
    (recipeId: string, note: string) => {
      setRecipes((prev) =>
        prev.map((r) =>
          r.id === recipeId
            ? { ...r, personalNotes: note || undefined, updatedAt: Date.now() }
            : r,
        ),
      );
      notify('已保存本次做菜心得');
    },
    [notify],
  );

  const handleAddToShopping = useCallback(
    (recipeId: string, servings: number, excludedIngredientIds: string[]) => {
      setShopping((prev) => {
        const exists = prev.plannedDishes.some((d) => d.recipeId === recipeId);
        const plannedDishes = exists
          ? prev.plannedDishes.map((d) =>
              d.recipeId === recipeId
                ? { recipeId, servings, excludedIngredientIds }
                : d,
            )
          : [...prev.plannedDishes, { recipeId, servings, excludedIngredientIds }];
        return { ...prev, plannedDishes };
      });
    },
    [],
  );

  const handleUpdateDishServings = useCallback(
    (recipeId: string, servings: number) => {
      const clamped = Math.max(1, Math.min(12, servings));
      setShopping((prev) => ({
        ...prev,
        plannedDishes: prev.plannedDishes.map((d) =>
          d.recipeId === recipeId ? { ...d, servings: clamped } : d,
        ),
      }));
    },
    [],
  );

  const handleRemoveDish = useCallback((recipeId: string) => {
    setShopping((prev) => ({
      ...prev,
      plannedDishes: prev.plannedDishes.filter((d) => d.recipeId !== recipeId),
    }));
  }, []);

  const handleToggleMergedKey = useCallback((key: string) => {
    setShopping((prev) => {
      const set = new Set(prev.checkedMergedKeys);
      if (set.has(key)) set.delete(key);
      else set.add(key);
      return { ...prev, checkedMergedKeys: Array.from(set) };
    });
  }, []);

  const handleAddCustomItem = useCallback(
    (name: string, quantityText: string, category: IngredientCategory) => {
      setShopping((prev) => ({
        ...prev,
        customItems: [
          {
            id: generateId('shop'),
            name,
            quantityText,
            category,
            checked: false,
          },
          ...prev.customItems,
        ],
      }));
    },
    [],
  );

  const handleToggleCustomItem = useCallback((id: string) => {
    setShopping((prev) => ({
      ...prev,
      customItems: prev.customItems.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    }));
  }, []);

  const handleDeleteCustomItem = useCallback((id: string) => {
    setShopping((prev) => ({
      ...prev,
      customItems: prev.customItems.filter((item) => item.id !== id),
    }));
  }, []);

  const handleClearChecked = useCallback(() => {
    setShopping((prev) => ({
      ...prev,
      checkedMergedKeys: [],
      customItems: prev.customItems.filter((c) => !c.checked),
    }));
    notify('已清理已购项目');
  }, [notify]);

  const handleClearAllShopping = useCallback(() => {
    setShopping({
      plannedDishes: [],
      checkedMergedKeys: [],
      customItems: [],
    });
    notify('买菜清单已清空');
  }, [notify]);

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const handleImportData = useCallback(
    (
      importedRecipes: Recipe[],
      mode: 'merge' | 'replace',
      importedShopping?: ShoppingState,
    ) => {
      setRecipes((prev) => {
        if (mode === 'replace') return importedRecipes;
        const map = new Map(prev.map((r) => [r.id, r]));
        for (const r of importedRecipes) {
          map.set(r.id, r);
        }
        return Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
      });
      if (importedShopping && mode === 'replace') {
        setShopping(importedShopping);
      }
      notify(`成功导入 ${importedRecipes.length} 道菜谱`);
    },
    [notify],
  );

  const handleResetSeeds = useCallback(() => {
    setRecipes((prev) => {
      const customOnly = prev.filter(
        (r) => !SEED_RECIPES.some((s) => s.id === r.id),
      );
      return [...customOnly, ...SEED_RECIPES];
    });
    notify('已刷新内置 8 道经典菜谱与实拍封面');
  }, [notify]);

  const switchTab = (tab: AppTab) => {
    if (tab !== 'create') {
      setEditingRecipe(null);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div className="app-shell">
      {activeTab === 'home' && (
        <HomeView
          recipes={recipes}
          plannedRecipeIds={plannedRecipeIds}
          onSelectRecipe={(r) => setSelectedRecipeId(r.id)}
          onToggleFavorite={handleToggleFavorite}
          onGoCreate={() => {
            setEditingRecipe(null);
            setActiveTab('create');
          }}
        />
      )}

      {activeTab === 'shopping' && (
        <ShoppingView
          recipes={recipes}
          shopping={shopping}
          onUpdateDishServings={handleUpdateDishServings}
          onRemoveDish={handleRemoveDish}
          onToggleMergedKey={handleToggleMergedKey}
          onAddCustomItem={handleAddCustomItem}
          onToggleCustomItem={handleToggleCustomItem}
          onDeleteCustomItem={handleDeleteCustomItem}
          onClearChecked={handleClearChecked}
          onClearAll={handleClearAllShopping}
          onOpenRecipe={(r) => setSelectedRecipeId(r.id)}
          onNotify={notify}
        />
      )}

      {activeTab === 'create' && (
        <RecipeEditorView
          key={editingRecipe?.id ?? 'new'}
          initialRecipe={editingRecipe}
          onSave={handleSaveRecipe}
          onCancel={
            editingRecipe
              ? () => {
                  const id = editingRecipe.id;
                  setEditingRecipe(null);
                  setActiveTab('home');
                  setSelectedRecipeId(id);
                }
              : undefined
          }
          onNotify={notify}
        />
      )}

      {activeTab === 'me' && (
        <MeView
          recipes={recipes}
          shopping={shopping}
          pendingShopCount={pendingShopCount}
          installPrompt={installPrompt}
          isStandalone={isStandalone}
          onTriggerInstall={handleTriggerInstall}
          onImportData={handleImportData}
          onResetSeeds={handleResetSeeds}
          onNotify={notify}
        />
      )}

      {selectedRecipe && !cookingRecipe && (
        <RecipeDetailView
          recipe={selectedRecipe}
          existingPlan={shopping.plannedDishes.find(
            (d) => d.recipeId === selectedRecipe.id,
          )}
          onClose={() => setSelectedRecipeId(null)}
          onToggleFavorite={handleToggleFavorite}
          onStartCooking={(r, servings) =>
            setCookingSession({ recipeId: r.id, servings })
          }
          onAddToShopping={handleAddToShopping}
          onEditRecipe={(r) => {
            setSelectedRecipeId(null);
            setEditingRecipe(r);
            setActiveTab('create');
          }}
          onDeleteRecipe={handleDeleteRecipe}
          onNotify={notify}
        />
      )}

      {cookingRecipe && cookingSession && (
        <CookingMode
          recipe={cookingRecipe}
          servings={cookingSession.servings}
          onExit={() => setCookingSession(null)}
          onSaveNote={handleSavePersonalNote}
          onNotify={notify}
        />
      )}

      {/* Mini-Program Elevated Bottom Tab Bar */}
      <nav className="bottom-nav" aria-label="主导航">
        <button
          type="button"
          className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => switchTab('home')}
        >
          <BookOpen size={20} strokeWidth={activeTab === 'home' ? 2.4 : 1.9} />
          <span>食谱</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'shopping' ? 'active' : ''}`}
          onClick={() => switchTab('shopping')}
        >
          <ShoppingBasket
            size={20}
            strokeWidth={activeTab === 'shopping' ? 2.4 : 1.9}
          />
          {pendingShopCount > 0 && (
            <span className="nav-badge">
              {pendingShopCount > 99 ? '99+' : pendingShopCount}
            </span>
          )}
          <span>买菜</span>
        </button>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="nav-create-pill"
            onClick={() => {
              setEditingRecipe(null);
              switchTab('create');
            }}
            aria-label="记一道私房菜"
          >
            <Plus size={16} strokeWidth={2.8} />
            <span>记一道</span>
          </button>
        </div>

        <button
          type="button"
          className={`nav-item ${activeTab === 'me' ? 'active' : ''}`}
          onClick={() => switchTab('me')}
        >
          <User size={20} strokeWidth={activeTab === 'me' ? 2.4 : 1.9} />
          <span>我的</span>
        </button>
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
