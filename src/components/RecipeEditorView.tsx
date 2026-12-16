import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Difficulty,
  Ingredient,
  IngredientCategory,
  Recipe,
  RecipeCategory,
  RecipeStep,
} from '../types';
import {
  compressImageFile,
  COVER_PRESETS,
  generateId,
  INGREDIENT_CATEGORIES,
  RECIPE_CATEGORIES,
} from '../utils';

interface RecipeEditorViewProps {
  initialRecipe?: Recipe | null;
  onSave: (recipe: Recipe) => void;
  onCancel?: () => void;
  onNotify: (message: string) => void;
}

interface IngredientDraft {
  id: string;
  name: string;
  amountText: string;
  unit: string;
  category: IngredientCategory;
  note: string;
}

interface StepDraft {
  id: string;
  title: string;
  instruction: string;
  durationMinutesText: string;
  tip: string;
}

const DIFFICULTIES: Difficulty[] = ['新手友好', '家常熟练', '进阶大厨'];
const QUICK_TAGS = ['快手', '下饭', '新手友好', '一人食', '减脂', '聚餐', '微辣'];

function makeEmptyIngredient(): IngredientDraft {
  return {
    id: generateId('ing'),
    name: '',
    amountText: '',
    unit: 'g',
    category: '蔬菜菌菇',
    note: '',
  };
}

function makeEmptyStep(): StepDraft {
  return {
    id: generateId('stp'),
    title: '',
    instruction: '',
    durationMinutesText: '',
    tip: '',
  };
}

export function RecipeEditorView({
  initialRecipe,
  onSave,
  onCancel,
  onNotify,
}: RecipeEditorViewProps) {
  const isEditing = Boolean(initialRecipe);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(initialRecipe?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialRecipe?.subtitle ?? '');
  const [coverImage, setCoverImage] = useState(initialRecipe?.coverImage ?? '');
  const [coverGradient, setCoverGradient] = useState(
    initialRecipe?.coverGradient ?? COVER_PRESETS[0].gradient,
  );
  const [category, setCategory] = useState<RecipeCategory>(
    initialRecipe?.category ?? '快手家常',
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    initialRecipe?.difficulty ?? '新手友好',
  );
  const [cookTime, setCookTime] = useState(
    String(initialRecipe?.cookTimeMinutes ?? 20),
  );
  const [defaultServings, setDefaultServings] = useState(
    String(initialRecipe?.defaultServings ?? 2),
  );
  const [tagsText, setTagsText] = useState(
    initialRecipe?.tags.join(' ') ?? '家常',
  );
  const [personalNotes, setPersonalNotes] = useState(
    initialRecipe?.personalNotes ?? '',
  );
  const [uploading, setUploading] = useState(false);

  const [ingredients, setIngredients] = useState<IngredientDraft[]>(() =>
    initialRecipe
      ? initialRecipe.ingredients.map((i) => ({
          id: i.id,
          name: i.name,
          amountText: i.amount === null ? '' : String(i.amount),
          unit: i.unit,
          category: i.category,
          note: i.note ?? '',
        }))
      : [makeEmptyIngredient(), makeEmptyIngredient()],
  );

  const [steps, setSteps] = useState<StepDraft[]>(() =>
    initialRecipe
      ? initialRecipe.steps.map((s) => ({
          id: s.id,
          title: s.title ?? '',
          instruction: s.instruction,
          durationMinutesText: s.durationSeconds
            ? String(Number((s.durationSeconds / 60).toFixed(1)))
            : '',
          tip: s.tip ?? '',
        }))
      : [makeEmptyStep(), makeEmptyStep()],
  );

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressImageFile(file, 800, 0.78);
      setCoverImage(compressed);
      onNotify('封面图已自动压缩并加载');
    } catch {
      onNotify('读取图片失败，请换一张照片试试');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const appendQuickTag = (tag: string) => {
    const current = tagsText
      .split(/[\s,，#]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (!current.includes(tag)) {
      setTagsText([...current, tag].join(' '));
    }
  };

  const updateIngredient = (
    idx: number,
    patch: Partial<IngredientDraft>,
  ) => {
    setIngredients((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const updateStep = (idx: number, patch: Partial<StepDraft>) => {
    setSteps((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      onNotify('请先输入菜谱名称');
      return;
    }

    const parsedIngredients: Ingredient[] = ingredients
      .filter((i) => i.name.trim())
      .map((i) => {
        const trimmedAmt = i.amountText.trim();
        const num = trimmedAmt === '' ? null : Number(trimmedAmt);
        return {
          id: i.id,
          name: i.name.trim(),
          amount: num !== null && Number.isFinite(num) && num > 0 ? num : null,
          unit: i.unit.trim() || (trimmedAmt === '' ? '适量' : '份'),
          category: i.category,
          note: i.note.trim() || undefined,
        };
      });

    if (parsedIngredients.length === 0) {
      onNotify('请至少填写 1 项食材');
      return;
    }

    const parsedSteps: RecipeStep[] = steps
      .filter((s) => s.instruction.trim())
      .map((s) => {
        const mins = Number(s.durationMinutesText.trim());
        return {
          id: s.id,
          title: s.title.trim() || undefined,
          instruction: s.instruction.trim(),
          durationSeconds:
            Number.isFinite(mins) && mins > 0 ? Math.round(mins * 60) : undefined,
          tip: s.tip.trim() || undefined,
        };
      });

    if (parsedSteps.length === 0) {
      onNotify('请至少填写 1 个做法步骤');
      return;
    }

    const now = Date.now();
    const parsedTime = Math.max(1, Math.round(Number(cookTime) || 20));
    const parsedServings = Math.max(
      1,
      Math.min(12, Math.round(Number(defaultServings) || 2)),
    );
    const parsedTags = tagsText
      .split(/[\s,，#]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const recipe: Recipe = {
      id: initialRecipe?.id ?? generateId('rcp'),
      title: cleanTitle,
      subtitle: subtitle.trim() || `${category} · ${parsedTime}分钟美味`,
      coverImage: coverImage.trim(),
      coverGradient,
      category,
      difficulty,
      cookTimeMinutes: parsedTime,
      defaultServings: parsedServings,
      caloriesPerServing: initialRecipe?.caloriesPerServing,
      tags: parsedTags.length > 0 ? parsedTags : [category],
      ingredients: parsedIngredients,
      steps: parsedSteps,
      favorite: initialRecipe?.favorite ?? false,
      isCustom: initialRecipe ? (initialRecipe.isCustom ?? true) : true,
      personalNotes: personalNotes.trim() || undefined,
      createdAt: initialRecipe?.createdAt ?? now,
      updatedAt: now,
    };

    onSave(recipe);
  };

  return (
    <div className="page-pad">
      <div className="page-title-row">
        <h1 className="page-title">
          {isEditing ? '编辑菜谱' : '记一道私房菜'}
        </h1>
        {onCancel && (
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '7px 14px', fontSize: 13 }}
            onClick={onCancel}
          >
            取消
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <section className="form-section">
          <label className="form-label">菜品封面照片</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleImagePick}
          />
          <button
            type="button"
            className="cover-upload-box"
            onClick={() => fileInputRef.current?.click()}
            style={
              !coverImage
                ? { background: coverGradient, color: '#FFFFFF', border: 'none' }
                : undefined
            }
          >
            {coverImage ? (
              <img src={coverImage} alt="封面预览" />
            ) : (
              <>
                <Camera size={28} />
                <span style={{ fontSize: 14, fontWeight: 700 }}>
                  {uploading ? '正在压缩照片...' : '拍照或从手机相册选一张美图'}
                </span>
              </>
            )}
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div className="preset-swatches">
              {COVER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.label}
                  className={`swatch-btn ${
                    !coverImage && coverGradient === preset.gradient
                      ? 'active'
                      : ''
                  }`}
                  style={{ background: preset.gradient }}
                  onClick={() => {
                    setCoverImage('');
                    setCoverGradient(preset.gradient);
                  }}
                />
              ))}
            </div>
            {coverImage && (
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setCoverImage('')}
              >
                移除照片
              </button>
            )}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="rcp-title">
              菜名 *
            </label>
            <input
              id="rcp-title"
              type="text"
              className="text-input"
              placeholder="例如：外婆红烧茄子"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="rcp-sub">
              一句话风味描述
            </label>
            <input
              id="rcp-sub"
              type="text"
              className="text-input"
              placeholder="例如：软糯入味不吸油，拌米饭绝配"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>

          <div className="form-row-2 form-field">
            <div>
              <label className="form-label" htmlFor="rcp-cat">
                菜谱分类
              </label>
              <select
                id="rcp-cat"
                className="text-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipeCategory)}
              >
                {RECIPE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="rcp-diff">
                上手难度
              </label>
              <select
                id="rcp-diff"
                className="text-input"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row-2 form-field">
            <div>
              <label className="form-label" htmlFor="rcp-time">
                预计耗时（分钟）
              </label>
              <input
                id="rcp-time"
                type="number"
                min={1}
                max={480}
                className="text-input"
                value={cookTime}
                onChange={(e) => setCookTime(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="rcp-serv">
                默认份量（人份）
              </label>
              <input
                id="rcp-serv"
                type="number"
                min={1}
                max={12}
                className="text-input"
                value={defaultServings}
                onChange={(e) => setDefaultServings(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="rcp-tags">
              标签（空格分隔，或点击下方快选）
            </label>
            <input
              id="rcp-tags"
              type="text"
              className="text-input"
              placeholder="下饭 快手 微辣"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
            <div className="tag-suggest-row">
              {QUICK_TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="tag-suggest-chip"
                  onClick={() => appendQuickTag(t)}
                >
                  +{t}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="form-section">
          <div className="section-header-row">
            <h2 className="section-title">用料明细 *</h2>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              数量留空则为「适量」
            </span>
          </div>

          {ingredients.map((ing, idx) => (
            <div key={ing.id} className="editor-item-card">
              <div className="editor-item-head">
                <span>食材 {idx + 1}</span>
                {ingredients.length > 1 && (
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() =>
                      setIngredients((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="删除食材"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <div className="form-field">
                <input
                  type="text"
                  className="text-input"
                  placeholder="食材名（如 紫皮长茄子）"
                  value={ing.name}
                  onChange={(e) => updateIngredient(idx, { name: e.target.value })}
                />
              </div>
              <div className="form-row-3 form-field">
                <input
                  type="number"
                  step="any"
                  min={0}
                  className="text-input"
                  placeholder="数量"
                  value={ing.amountText}
                  onChange={(e) =>
                    updateIngredient(idx, { amountText: e.target.value })
                  }
                />
                <input
                  type="text"
                  className="text-input"
                  placeholder="单位(g/个/勺)"
                  value={ing.unit}
                  onChange={(e) => updateIngredient(idx, { unit: e.target.value })}
                />
                <select
                  className="text-input"
                  value={ing.category}
                  onChange={(e) =>
                    updateIngredient(idx, {
                      category: e.target.value as IngredientCategory,
                    })
                  }
                >
                  {INGREDIENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                className="text-input"
                placeholder="备注（可选，如 切滚刀块）"
                value={ing.note}
                onChange={(e) => updateIngredient(idx, { note: e.target.value })}
              />
            </div>
          ))}

          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%' }}
            onClick={() =>
              setIngredients((prev) => [...prev, makeEmptyIngredient()])
            }
          >
            <Plus size={16} />
            添加一项食材
          </button>
        </section>

        <section className="form-section">
          <div className="section-header-row">
            <h2 className="section-title">做法步骤 *</h2>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              填分钟数支持一键倒计时
            </span>
          </div>

          {steps.map((step, idx) => (
            <div key={step.id} className="editor-item-card">
              <div className="editor-item-head">
                <span>第 {idx + 1} 步</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    disabled={idx === 0}
                    onClick={() => moveStep(idx, -1)}
                    aria-label="上移步骤"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    disabled={idx === steps.length - 1}
                    onClick={() => moveStep(idx, 1)}
                    aria-label="下移步骤"
                  >
                    <ArrowDown size={14} />
                  </button>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={() =>
                        setSteps((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="删除步骤"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="form-row-2 form-field">
                <input
                  type="text"
                  className="text-input"
                  placeholder="步骤小标题（可选）"
                  value={step.title}
                  onChange={(e) => updateStep(idx, { title: e.target.value })}
                />
                <input
                  type="number"
                  step="any"
                  min={0}
                  className="text-input"
                  placeholder="计时分钟（可选）"
                  value={step.durationMinutesText}
                  onChange={(e) =>
                    updateStep(idx, { durationMinutesText: e.target.value })
                  }
                />
              </div>

              <div className="form-field">
                <textarea
                  rows={3}
                  className="text-input"
                  placeholder="详细说明火候、动作与状态判断..."
                  value={step.instruction}
                  onChange={(e) =>
                    updateStep(idx, { instruction: e.target.value })
                  }
                />
              </div>

              <input
                type="text"
                className="text-input"
                placeholder="厨房小贴士（可选）"
                value={step.tip}
                onChange={(e) => updateStep(idx, { tip: e.target.value })}
              />
            </div>
          ))}

          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%' }}
            onClick={() => setSteps((prev) => [...prev, makeEmptyStep()])}
          >
            <Plus size={16} />
            添加一个步骤
          </button>
        </section>

        <section className="form-section">
          <label className="form-label" htmlFor="rcp-note">
            私房心得（可选）
          </label>
          <textarea
            id="rcp-note"
            rows={2}
            className="text-input"
            placeholder="记下家人偏爱的口味或避坑提醒..."
            value={personalNotes}
            onChange={(e) => setPersonalNotes(e.target.value)}
          />
        </section>

        <button
          type="submit"
          className="btn-primary"
          style={{ width: '100%', height: 50, fontSize: 16 }}
        >
          <Check size={19} />
          {isEditing ? '保存修改' : '保存到我的菜谱'}
        </button>
      </form>
    </div>
  );
}
