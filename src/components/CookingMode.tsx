import { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Moon,
  Pause,
  Play,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { ActiveTimer, Recipe } from '../types';
import {
  formatDuration,
  formatMinutesLabel,
  formatQuantity,
  generateId,
  playKitchenChime,
  scaleAmount,
} from '../utils';

interface CookingModeProps {
  recipe: Recipe;
  servings: number;
  onExit: () => void;
  onSaveNote: (recipeId: string, note: string) => void;
  onNotify: (message: string) => void;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

export function CookingMode({
  recipe,
  servings,
  onExit,
  onSaveNote,
  onNotify,
}: CookingModeProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [darkTheme, setDarkTheme] = useState(false);
  const [keepAwake, setKeepAwake] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [showIngredients, setShowIngredients] = useState(false);
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [noteDraft, setNoteDraft] = useState(recipe.personalNotes ?? '');

  const touchStartX = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  const totalSteps = recipe.steps.length;
  const currentStep = recipe.steps[stepIndex];

  // Screen Wake Lock management
  useEffect(() => {
    let cancelled = false;

    const acquire = async () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (!keepAwake || !nav.wakeLock) {
        setWakeLockActive(false);
        return;
      }
      try {
        const sentinel = await nav.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release();
          return;
        }
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
      } catch {
        setWakeLockActive(false);
      }
    };

    const release = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // ignore
        }
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
    };

    if (keepAwake) {
      acquire();
    } else {
      release();
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && keepAwake) {
        acquire();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      release();
    };
  }, [keepAwake]);

  // Countdown tick loop
  useEffect(() => {
    const hasRunning = timers.some((t) => t.running && !t.finished);
    if (!hasRunning) return;

    const id = window.setInterval(() => {
      let justFinishedLabel: string | null = null;
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.finished) return t;
          if (t.remainingSeconds <= 1) {
            justFinishedLabel = t.label;
            return {
              ...t,
              remainingSeconds: 0,
              running: false,
              finished: true,
            };
          }
          return { ...t, remainingSeconds: t.remainingSeconds - 1 };
        }),
      );
      if (justFinishedLabel) {
        playKitchenChime();
        onNotify(`⏰ 计时结束：${justFinishedLabel}`);
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [timers, onNotify]);

  const startTimer = (seconds: number, label: string) => {
    setTimers((prev) => [
      ...prev,
      {
        id: generateId('tmr'),
        label,
        totalSeconds: seconds,
        remainingSeconds: seconds,
        running: true,
        finished: false,
      },
    ]);
    onNotify(`已开启计时器：${label} (${formatMinutesLabel(seconds)})`);
  };

  const toggleTimerRunning = (id: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.id === id && !t.finished ? { ...t, running: !t.running } : t,
      ),
    );
  };

  const removeTimer = (id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || completed) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 55) return;
    if (dx < 0 && stepIndex < totalSteps - 1) {
      setStepIndex((i) => i + 1);
    } else if (dx > 0 && stepIndex > 0) {
      setStepIndex((i) => i - 1);
    }
  };

  const handleFinishWithNote = () => {
    if (noteDraft.trim() !== (recipe.personalNotes ?? '').trim()) {
      onSaveNote(recipe.id, noteDraft.trim());
    }
    onExit();
  };

  const progressPct = completed
    ? 100
    : Math.round(((stepIndex + 1) / Math.max(1, totalSteps)) * 100);

  return (
    <div className={`cook-overlay ${darkTheme ? 'dark' : ''}`}>
      <header className="cook-header">
        <button
          type="button"
          className="cook-pill-btn"
          onClick={onExit}
          aria-label="退出做菜模式"
        >
          <X size={16} />
          退出
        </button>

        <div className="cook-header-title">{recipe.title}</div>

        <div className="cook-header-actions">
          <button
            type="button"
            className={`cook-pill-btn ${wakeLockActive ? 'active' : ''}`}
            onClick={() => {
              const next = !keepAwake;
              setKeepAwake(next);
              onNotify(next ? '已开启厨房屏幕常亮' : '已关闭屏幕常亮');
            }}
            title="做菜时保持屏幕不息屏"
          >
            {wakeLockActive ? '常亮中' : '防息屏'}
          </button>
          <button
            type="button"
            className="cook-pill-btn"
            onClick={() => setDarkTheme((d) => !d)}
            aria-label="切换深浅色"
          >
            {darkTheme ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            className="cook-pill-btn"
            onClick={() => setShowIngredients(true)}
          >
            <ListChecks size={15} />
            食材
          </button>
        </div>
      </header>

      <div className="cook-progress-track">
        <div
          className="cook-progress-fill"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {timers.length > 0 && (
        <div className="timers-dock">
          {timers.map((t) => (
            <div key={t.id} className={`timer-chip ${t.finished ? 'done' : ''}`}>
              {t.finished ? <BellRing size={15} /> : <Timer size={15} />}
              <span>{t.label}</span>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                {t.finished ? '时间到!' : formatDuration(t.remainingSeconds)}
              </span>
              {!t.finished && (
                <button
                  type="button"
                  onClick={() => toggleTimerRunning(t.id)}
                  aria-label={t.running ? '暂停计时' : '继续计时'}
                  style={{ color: 'inherit', display: 'inline-flex' }}
                >
                  {t.running ? <Pause size={14} /> : <Play size={14} />}
                </button>
              )}
              <button
                type="button"
                onClick={() => removeTimer(t.id)}
                aria-label="关闭计时器"
                style={{ color: 'inherit', display: 'inline-flex' }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <main
        className="cook-main"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {completed ? (
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: 'rgba(61, 122, 84, 0.16)',
                color: 'var(--sage)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <CheckCircle2 size={36} />
            </div>
            <h2 className="cook-step-heading">大功告成，准备开饭！</h2>
            <p
              style={{
                fontSize: 15,
                opacity: 0.78,
                marginBottom: 20,
                lineHeight: 1.6,
              }}
            >
              「{recipe.title}」({servings}人份) 已全部完成。
              <br />
              要不要随手记一句本次的火候或咸淡心得？
            </p>
            <textarea
              className="text-input"
              rows={3}
              placeholder="例如：今天少放了半勺盐味道刚刚好，下次多加一把蒜苗！"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              style={{
                marginBottom: 16,
                color: 'var(--ink-primary)',
                textAlign: 'left',
              }}
            />
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={handleFinishWithNote}
            >
              保存心得并返回菜谱
            </button>
          </div>
        ) : (
          <div>
            <div className="cook-step-kicker">
              步骤 {stepIndex + 1} / {totalSteps} · 左右滑动可切步
            </div>
            {currentStep.title && (
              <h2 className="cook-step-heading">{currentStep.title}</h2>
            )}
            <p className="cook-step-body">{currentStep.instruction}</p>

            {currentStep.tip && (
              <div className="cook-step-tip">
                <strong>厨房小贴士：</strong>
                {currentStep.tip}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {currentStep.durationSeconds &&
                currentStep.durationSeconds > 0 && (
                  <button
                    type="button"
                    className="cook-timer-trigger"
                    onClick={() =>
                      startTimer(
                        currentStep.durationSeconds!,
                        currentStep.title || `第${stepIndex + 1}步`,
                      )
                    }
                  >
                    <Timer size={20} />
                    启动本步计时 · {formatMinutesLabel(currentStep.durationSeconds)}
                  </button>
                )}
              <button
                type="button"
                className="cook-pill-btn"
                style={{ padding: '12px 14px', fontSize: 13.5 }}
                onClick={() => startTimer(180, '快捷 3 分钟')}
              >
                + 3分钟
              </button>
              <button
                type="button"
                className="cook-pill-btn"
                style={{ padding: '12px 14px', fontSize: 13.5 }}
                onClick={() => startTimer(300, '快捷 5 分钟')}
              >
                + 5分钟
              </button>
            </div>
          </div>
        )}
      </main>

      {!completed && (
        <footer className="cook-footer">
          <button
            type="button"
            className="cook-nav-btn prev"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            <ChevronLeft size={20} />
            上一步
          </button>
          {stepIndex < totalSteps - 1 ? (
            <button
              type="button"
              className="cook-nav-btn next"
              onClick={() => setStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
            >
              下一步
              <ChevronRight size={20} />
            </button>
          ) : (
            <button
              type="button"
              className="cook-nav-btn next"
              onClick={() => setCompleted(true)}
            >
              完成出锅
              <CheckCircle2 size={20} />
            </button>
          )}
        </footer>
      )}

      {showIngredients && (
        <div
          className="cook-drawer-backdrop"
          onClick={() => setShowIngredients(false)}
        >
          <div className="cook-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="section-header-row">
              <h3 className="section-title">
                本菜食材清单（{servings}人份）
              </h3>
              <button
                type="button"
                className="icon-clear-btn"
                onClick={() => setShowIngredients(false)}
                aria-label="关闭食材抽屉"
              >
                <X size={16} />
              </button>
            </div>
            <div className="ingredient-list">
              {recipe.ingredients.map((ing) => (
                <div key={ing.id} className="ingredient-row">
                  <div>
                    <div className="ing-name">{ing.name}</div>
                    {ing.note && <div className="ing-note">{ing.note}</div>}
                  </div>
                  <span className="ing-qty">
                    {formatQuantity(
                      scaleAmount(ing.amount, recipe.defaultServings, servings),
                      ing.unit,
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
