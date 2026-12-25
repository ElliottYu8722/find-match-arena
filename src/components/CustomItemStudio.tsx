import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Scissors, Sparkles, Trash2, Upload, X } from 'lucide-react';
import type { CustomItemPayload } from '../types/game';
import { BUILT_IN_ITEMS } from '../data/builtInItems';
import { loadImageFromFile, processStickerCutout } from '../utils/cutout';
import { ItemVisual } from './ItemVisual';

interface CustomItemStudioProps {
  customItems: CustomItemPayload[];
  onAddCustomItem: (item: CustomItemPayload) => void;
  onDeleteCustomItem: (id: string) => void;
  onClose: () => void;
}

export const CustomItemStudio: React.FC<CustomItemStudioProps> = ({
  customItems,
  onAddCustomItem,
  onDeleteCustomItem,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [removeBg, setRemoveBg] = useState(true);
  const [tolerance, setTolerance] = useState(28);
  const [feather, setFeather] = useState(12);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'create' | 'custom' | 'builtin'>('create');

  useEffect(() => {
    if (!loadedImg) return;
    try {
      const result = processStickerCutout(loadedImg, {
        removeBackground: removeBg,
        tolerance,
        feather,
        maxSize: 180,
      });
      setPreviewUrl(result.dataUrl);
      setError(null);
    } catch {
      setError('圖片處理失敗，請換一張圖片重試');
    }
  }, [loadedImg, removeBg, tolerance, feather]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('請選擇圖片檔案（PNG / JPG / WebP）');
      return;
    }
    try {
      const img = await loadImageFromFile(file);
      setLoadedImg(img);
      const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 12);
      if (!itemName) setItemName(baseName || '自訂貼圖');
      // If user uploads a PNG, still allow toggling auto-bg removal
      setRemoveBg(file.type !== 'image/png');
    } catch {
      setError('無法讀取此圖片');
    }
  };

  const handleSave = () => {
    if (!previewUrl) return;
    const cleanName = itemName.trim() || `自訂貼圖 ${customItems.length + 1}`;
    const payload: CustomItemPayload = {
      id: `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      imageDataUrl: previewUrl,
      createdAt: Date.now(),
    };
    onAddCustomItem(payload);
    setLoadedImg(null);
    setPreviewUrl(null);
    setItemName('');
    setActiveTab('custom');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet modal-sheet-tall" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <Sparkles size={20} className="text-amber" />
            <h2>物品圖鑑 &amp; 自訂去背貼圖</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉">
            <X size={20} />
          </button>
        </div>

        <div className="studio-tabs">
          <button
            type="button"
            className={`studio-tab ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            <ImagePlus size={15} /> 新增貼圖
          </button>
          <button
            type="button"
            className={`studio-tab ${activeTab === 'custom' ? 'active' : ''}`}
            onClick={() => setActiveTab('custom')}
          >
            我的貼圖 ({customItems.length})
          </button>
          <button
            type="button"
            className={`studio-tab ${activeTab === 'builtin' ? 'active' : ''}`}
            onClick={() => setActiveTab('builtin')}
          >
            內建 30 物件
          </button>
        </div>

        <div className="modal-body">
          {activeTab === 'create' && (
            <div className="studio-create">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/webp,image/jpeg,image/gif"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />

              {!previewUrl ? (
                <button
                  type="button"
                  className="upload-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={34} />
                  <strong>選擇圖片或去背 PNG 貼圖</strong>
                  <span>
                    會自動加入原有的 30 個內建物件一起玩，只需加 1 張就能立刻開自訂對戰！
                  </span>
                </button>
              ) : (
                <div className="cutout-editor">
                  <div className="cutout-preview-box">
                    <img src={previewUrl} alt="去背預覽" />
                  </div>

                  <div className="cutout-controls">
                    <label className="field-label">
                      物品名稱
                      <input
                        type="text"
                        className="text-input"
                        maxLength={14}
                        value={itemName}
                        onChange={(e) => setItemName(e.target.value)}
                        placeholder="例如：我的狗狗"
                      />
                    </label>

                    <label className="toggle-row">
                      <span>
                        <Scissors size={15} /> 自動去除背景（去背）
                      </span>
                      <input
                        type="checkbox"
                        checked={removeBg}
                        onChange={(e) => setRemoveBg(e.target.checked)}
                      />
                    </label>

                    {removeBg && (
                      <>
                        <label className="slider-row">
                          <span>去背強度：{tolerance}</span>
                          <input
                            type="range"
                            min={5}
                            max={85}
                            value={tolerance}
                            onChange={(e) => setTolerance(Number(e.target.value))}
                          />
                        </label>
                        <label className="slider-row">
                          <span>邊緣柔化：{feather}</span>
                          <input
                            type="range"
                            min={0}
                            max={30}
                            value={feather}
                            onChange={(e) => setFeather(Number(e.target.value))}
                          />
                        </label>
                      </>
                    )}

                    <div className="cutout-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        重選圖片
                      </button>
                      <button type="button" className="btn-primary" onClick={handleSave}>
                        加入自訂物件
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {error && <p className="error-text">{error}</p>}
            </div>
          )}

          {activeTab === 'custom' && (
            <div>
              {customItems.length === 0 ? (
                <div className="empty-state">
                  <p>還沒有自訂去背貼圖，快新增一個加入自訂遊戲吧！</p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setActiveTab('create')}
                  >
                    立即新增貼圖
                  </button>
                </div>
              ) : (
                <>
                  <p className="hint-text">
                    目前自訂模式物件庫：<strong>內建 30 種 + 自訂 {customItems.length} 種 = 共 {30 + customItems.length} 種</strong>，開房時會優先出現你的貼圖並同步給對手！
                  </p>
                  <div className="items-grid">
                    {customItems.map((ci) => (
                      <div key={ci.id} className="item-tile">
                        <div className="item-tile-img">
                          <img src={ci.imageDataUrl} alt={ci.name} />
                        </div>
                        <span className="item-tile-name">{ci.name}</span>
                        <button
                          type="button"
                          className="item-tile-del"
                          onClick={() => onDeleteCustomItem(ci.id)}
                          aria-label={`刪除 ${ci.name}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'builtin' && (
            <div className="items-grid">
              {BUILT_IN_ITEMS.map((item) => (
                <div key={item.id} className="item-tile">
                  <div className="item-tile-img">
                    <ItemVisual item={item} />
                  </div>
                  <span className="item-tile-name">{item.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
