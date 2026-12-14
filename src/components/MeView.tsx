import { ChangeEvent, useRef } from 'react';
import {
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
    onNotify('已导出 JSON 备份文件，可存到微信或网盘');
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
      <div className="page-title-row">
        <h1 className="page-title">我的厨房</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-tile">
          <div className="stat-val">{recipes.length}</div>
          <div className="stat-lbl">菜谱总数</div>
        </div>
        <div className="stat-tile">
          <div className="stat-val">{customCount}</div>
          <div className="stat-lbl">我的私房菜</div>
        </div>
        <div className="stat-tile">
          <div className="stat-val">{favCount}</div>
          <div className="stat-lbl">收藏菜谱</div>
        </div>
        <div className="stat-tile">
          <div className="stat-val">{pendingShopCount}</div>
          <div className="stat-lbl">待买食材</div>
        </div>
      </div>

      <section className="section-card">
        <div className="section-header-row">
          <h2 className="section-title">
            <Smartphone size={18} color="var(--accent)" />
            添加到手机桌面（像小程序一样用）
          </h2>
        </div>

        {isStandalone ? (
          <p
            style={{
              margin: 0,
              fontSize: 13.5,
              color: 'var(--sage)',
              fontWeight: 600,
              lineHeight: 1.55,
            }}
          >
            ✅ 你当前正以全屏 App 模式运行，已支持离线打开！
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
                <strong>iPhone (Safari)：</strong>点击底部中间「分享」图标 →
                下滑选择「添加到主屏幕」→ 点击添加。
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>安卓手机 (Chrome / Edge / 自带浏览器)：</strong>
                点击右上角菜单「⋮」→ 选择「添加到主屏幕」或「安装应用」。
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>微信里打开时：</strong>点右上角「···」→
                「在默认浏览器中打开」，再添加到主屏幕，之后桌面一点即开。
              </div>
            </div>
          </>
        )}
      </section>

      <section className="section-card">
        <div className="section-header-row">
          <h2 className="section-title">数据备份与换机同步</h2>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={handleImportFile}
        />

        <button
          type="button"
          className="settings-row"
          onClick={handleExport}
        >
          <div>
            <div className="settings-row-title">导出菜谱备份 (.json)</div>
            <div className="settings-row-desc">
              把所有私房菜、心得和买菜清单打包保存，发微信即可传到另一台设备
            </div>
          </div>
          <Download size={20} color="var(--accent)" />
        </button>

        <button
          type="button"
          className="settings-row"
          onClick={() => fileInputRef.current?.click()}
        >
          <div>
            <div className="settings-row-title">从备份文件导入</div>
            <div className="settings-row-desc">
              自动合并导入的菜谱，不会覆盖你手机里已有的其他私房菜
            </div>
          </div>
          <Upload size={20} color="var(--accent)" />
        </button>

        <button
          type="button"
          className="settings-row"
          onClick={() => {
            if (
              window.confirm(
                '确定恢复内置的 8 道经典示例菜谱吗？（你新建的私房菜会保留）',
              )
            ) {
              onResetSeeds();
            }
          }}
        >
          <div>
            <div className="settings-row-title">恢复内置经典菜谱</div>
            <div className="settings-row-desc">
              重新补齐或还原初始的 8 道示例菜谱，保留你自己录入的私房菜
            </div>
          </div>
          <RotateCcw size={19} color="var(--ink-secondary)" />
        </button>
      </section>

      <div
        style={{
          textAlign: 'center',
          fontSize: 12,
          color: 'var(--ink-muted)',
          padding: '8px 0 12px',
          lineHeight: 1.6,
        }}
      >
        暖灶食谱 · 纯本地隐私存储 · 支持离线浏览
      </div>
    </div>
  );
}
