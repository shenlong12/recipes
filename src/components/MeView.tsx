import { ChangeEvent, useRef } from 'react';
import {
  ChefHat,
  ChevronRight,
  Download,
  RotateCcw,
  Smartphone,
  Upload,
} from 'lucide-react';
import { Recipe, ShoppingState } from '../types';
import { createExportPayload, parseImportPayload } from '../storage';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface MeViewProps {
  recipes: Recipe[];
  shopping: ShoppingState;
  pendingShopCount: number;
  installPrompt: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
  onTriggerInstall: () => void;
  onImportData: (
    recipes: Recipe[],
    mode: 'merge' | 'replace',
    shopping?: ShoppingState,
  ) => void;
  onResetSeeds: () => void;
  onNotify: (message: string) => void;
}

export function MeView({
  recipes,
  shopping,
  pendingShopCount,
  installPrompt,
  isStandalone,
  onTriggerInstall,
  onImportData,
  onResetSeeds,
  onNotify,
}: MeViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const customCount = recipes.filter((r) => r.isCustom).length;
  const favCount = recipes.filter((r) => r.favorite).length;

  const handleExport = () => {
    const payload = createExportPayload(recipes, shopping);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `暖灶食谱备份_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('已导出 JSON 备份文件，可发微信保存');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportPayload(text);
      const ok = window.confirm(
        `读取到 ${parsed.recipes.length} 道菜谱。\n点「确定」合并到现有菜谱库（保留已有菜谱）；\n点「取消」则不执行导入。`,
      );
      if (ok) {
        onImportData(parsed.recipes, 'merge', parsed.shopping);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导入失败，请检查文件');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="page-pad">
      {/* Culinary Profile Banner */}
      <div className="profile-banner">
        <div className="profile-banner-head">
          <div className="profile-avatar">
            <ChefHat size={27} strokeWidth={2.1} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>
              我的私房灶台
            </h1>
            <div
              style={{
                fontSize: 12.5,
                color: 'rgba(255,255,255,0.78)',
                marginTop: 3,
              }}
            >
              纯本地隐私保存 · 手机断网也能随时翻阅
            </div>
          </div>
        </div>

        <div className="profile-stats-row">
          <div className="profile-stat-item">
            <div className="profile-stat-val">{recipes.length}</div>
            <div className="profile-stat-lbl">总菜谱</div>
          </div>
          <div className="profile-stat-item">
            <div className="profile-stat-val">{customCount}</div>
            <div className="profile-stat-lbl">私房菜</div>
          </div>
          <div className="profile-stat-item">
            <div className="profile-stat-val">{favCount}</div>
            <div className="profile-stat-lbl">已收藏</div>
          </div>
          <div className="profile-stat-item">
            <div className="profile-stat-val">{pendingShopCount}</div>
            <div className="profile-stat-lbl">待买项</div>
          </div>
        </div>
      </div>

      {/* Add to Phone Home Screen Card */}
      <section className="section-card">
        <div className="section-header-row">
          <h2 className="section-title">
            <Smartphone size={17} color="var(--accent)" />
            添加到手机桌面（像小程序一样用）
          </h2>
        </div>

        {isStandalone ? (
          <p
            style={{
              margin: 0,
              fontSize: 13.5,
              color: 'var(--sage)',
              fontWeight: 700,
              lineHeight: 1.6,
            }}
          >
            ✅ 当前正以全屏桌面 App 模式运行，已开启离线缓存！
          </p>
        ) : (
          <>
            {installPrompt && (
              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', marginBottom: 12 }}
                onClick={onTriggerInstall}
              >
                一键安装到手机桌面
              </button>
            )}
            <div
              style={{
                fontSize: 13,
                color: 'var(--ink-secondary)',
                lineHeight: 1.7,
              }}
            >
              <div>
                <strong>iPhone (Safari)：</strong>点底部中间「分享」图标 →
                下滑选择「添加到主屏幕」→ 点右上角「添加」。
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>安卓手机：</strong>
                点浏览器右上角「⋮」→ 选择「添加到主屏幕」或「安装应用」。
              </div>
            </div>
          </>
        )}
      </section>

      {/* iOS / WeChat style grouped settings list */}
      <section className="ios-group-card">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={handleImportFile}
        />

        <button type="button" className="settings-row" onClick={handleExport}>
          <div className="settings-row-left">
            <span
              className="settings-icon-box"
              style={{ background: 'var(--bg-accent-soft)', color: 'var(--accent)' }}
            >
              <Download size={18} />
            </span>
            <div>
              <div className="settings-row-title">导出菜谱备份 (.json)</div>
              <div className="settings-row-desc">
                发一份到微信文件传输助手，换手机随时恢复
              </div>
            </div>
          </div>
          <ChevronRight size={17} color="var(--ink-muted)" />
        </button>

        <button
          type="button"
          className="settings-row"
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="settings-row-left">
            <span
              className="settings-icon-box"
              style={{ background: 'var(--bg-sage-soft)', color: 'var(--sage)' }}
            >
              <Upload size={18} />
            </span>
            <div>
              <div className="settings-row-title">从备份文件导入</div>
              <div className="settings-row-desc">
                合并导入菜谱，不会覆盖你手机里已有的私房菜
              </div>
            </div>
          </div>
          <ChevronRight size={17} color="var(--ink-muted)" />
        </button>

        <button
          type="button"
          className="settings-row"
          onClick={() => {
            if (
              window.confirm(
                '确定恢复/刷新内置的 8 道经典示例菜谱吗？（你新建的私房菜会保留）',
              )
            ) {
              onResetSeeds();
            }
          }}
        >
          <div className="settings-row-left">
            <span
              className="settings-icon-box"
              style={{ background: 'var(--bg-amber-soft)', color: 'var(--amber)' }}
            >
              <RotateCcw size={17} />
            </span>
            <div>
              <div className="settings-row-title">刷新内置 8 道经典菜谱</div>
              <div className="settings-row-desc">
                更新内置菜谱实拍封面与内容，保留你的私房菜
              </div>
            </div>
          </div>
          <ChevronRight size={17} color="var(--ink-muted)" />
        </button>
      </section>

      <div
        style={{
          textAlign: 'center',
          fontSize: 11.5,
          color: 'var(--ink-muted)',
          padding: '6px 0 12px',
        }}
      >
        暖灶食谱 v2.0 · 随身家庭美食小本本
      </div>
    </div>
  );
}
