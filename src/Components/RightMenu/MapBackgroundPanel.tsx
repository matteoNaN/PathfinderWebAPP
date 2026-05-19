import React, { useRef, useState } from 'react';
import { useSceneStore, type MapBackgroundSettings } from '../../stores/sceneStore';
import { useToast } from '../UI/Toast';
import { useConfirm } from '../UI/ConfirmDialog';
import { compressImage, MAP_PROFILE } from '../../utils/imageCompression';
import { GRID_SIZE } from '../../utils/gridUtils';
import SaveLoadService from '../../Services/SaveLoadService';
import { STORAGE_QUOTA_BYTES } from '../../constants/scene';

interface MapBackgroundPanelProps {
  onClose: () => void;
}

const MapBackgroundPanel: React.FC<MapBackgroundPanelProps> = ({ onClose }) => {
  const mapBg = useSceneStore((s) => s.mapBackground);
  const setMapBackgroundImage = useSceneStore((s) => s.setMapBackgroundImage);
  const updateMapBackground = useSceneStore((s) => s.updateMapBackground);
  const resetMapBackground = useSceneStore((s) => s.resetMapBackground);
  const { showToast } = useToast();
  const { confirm } = useConfirm();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [cellCount, setCellCount] = useState<number>(GRID_SIZE);

  const storage = SaveLoadService.getStorageInfo();
  const usedMB = (storage.used / 1024 / 1024).toFixed(2);
  const quotaMB = (STORAGE_QUOTA_BYTES / 1024 / 1024).toFixed(0);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const dataUrl = await compressImage(file, MAP_PROFILE);
      const result = setMapBackgroundImage(dataUrl);
      if (!result.ok) {
        if (result.error === 'quota') {
          showToast('Storage full — riduci la risoluzione o rimuovi un encounter salvato', 'error');
        } else {
          showToast('Impossibile salvare la mappa', 'error');
        }
      } else {
        showToast('Mappa caricata!', 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Errore caricamento immagine';
      showToast(msg, 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    if (await confirm({ message: 'Rimuovere la mappa di sfondo?', danger: true })) {
      resetMapBackground();
      showToast('Mappa rimossa', 'info');
    }
  };

  const handleAutoFit = () => {
    if (cellCount <= 0) return;
    const newScale = GRID_SIZE / cellCount;
    updateMapBackground('scale', newScale);
    showToast(`Scala impostata a ${newScale.toFixed(2)}x`, 'info');
  };

  // Helper per slider che restituiscono un WriteResult — mostra toast su errore quota.
  const handleSliderChange = <K extends keyof MapBackgroundSettings>(
    key: K,
    value: MapBackgroundSettings[K],
  ) => {
    const result = updateMapBackground(key, value);
    if (!result.ok && result.error === 'quota') {
      showToast('Storage full — impossibile salvare la modifica', 'error');
    }
  };

  return (
    <div
      className="advanced-settings-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="advanced-settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🗺️ Mappa di sfondo</h3>
          <button onClick={onClose} className="btn btn-tiny">
            ✕
          </button>
        </div>

        <div className="modal-content">
          {/* ─── Upload ─── */}
          <div className="adv-settings-section">
            <h4>Immagine</h4>
            <div className="adv-setting-item">
              <label className="adv-setting-label">Carica una battlemap</label>
            </div>
            <p className="adv-setting-desc">
              PNG / JPG / WebP. Massimo {MAP_PROFILE.maxDimension}px (compressione automatica).
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <div className="adv-setting-buttons">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn btn-primary"
                disabled={uploading}
              >
                {uploading ? 'Caricamento...' : mapBg.imageUrl ? '🔄 Sostituisci' : '📤 Carica'}
              </button>
              {mapBg.imageUrl && (
                <button onClick={handleRemove} className="btn btn-danger">
                  🗑️ Rimuovi
                </button>
              )}
            </div>
            {mapBg.imageUrl && (
              <div style={{ marginTop: '12px' }}>
                <img
                  src={mapBg.imageUrl}
                  alt="Map preview"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '120px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                    display: 'block',
                  }}
                />
              </div>
            )}
          </div>

          {/* ─── Display ─── */}
          {mapBg.imageUrl && (
            <>
              <div className="adv-settings-section">
                <h4>Display</h4>
                <div className="adv-setting-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={mapBg.enabled}
                      onChange={(e) => handleSliderChange('enabled', e.target.checked)}
                    />
                    <span className="adv-setting-label">Mostra mappa</span>
                  </label>
                </div>
                <SliderRow
                  label="Opacità mappa"
                  value={mapBg.opacity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(v) => handleSliderChange('opacity', v)}
                  format={(v) => `${Math.round(v * 100)}%`}
                />
                <SliderRow
                  label="Opacità griglia"
                  value={mapBg.gridOpacity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(v) => handleSliderChange('gridOpacity', v)}
                  format={(v) => `${Math.round(v * 100)}%`}
                />
              </div>

              {/* ─── Scala ─── */}
              <div className="adv-settings-section">
                <h4>Scala e calibrazione</h4>
                <SliderRow
                  label="Scala"
                  value={mapBg.scale}
                  min={0.1}
                  max={5}
                  step={0.05}
                  onChange={(v) => handleSliderChange('scale', v)}
                  format={(v) => `${v.toFixed(2)}x`}
                />
                <div className="adv-setting-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  <label className="adv-setting-label" style={{ marginBottom: 'var(--space-1)' }}>
                    Auto-fit alla griglia D&D
                  </label>
                  <p className="adv-setting-desc" style={{ margin: '0 0 var(--space-2)' }}>
                    Quante celle ha la battlemap originale sul lato lungo?
                  </p>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      value={cellCount}
                      onChange={(e) => setCellCount(Number(e.target.value))}
                      style={{
                        width: '80px',
                        padding: '6px 10px',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--text-primary)',
                        fontSize: 'var(--text-sm)',
                      }}
                    />
                    <button onClick={handleAutoFit} className="btn btn-secondary">
                      Auto-fit
                    </button>
                  </div>
                </div>
              </div>

              {/* ─── Posizione ─── */}
              <div className="adv-settings-section">
                <h4>Posizione</h4>
                <SliderRow
                  label="Offset X"
                  value={mapBg.offsetX}
                  min={-30}
                  max={30}
                  step={0.5}
                  onChange={(v) => handleSliderChange('offsetX', v)}
                  format={(v) => v.toFixed(1)}
                />
                <SliderRow
                  label="Offset Z"
                  value={mapBg.offsetZ}
                  min={-30}
                  max={30}
                  step={0.5}
                  onChange={(v) => handleSliderChange('offsetZ', v)}
                  format={(v) => v.toFixed(1)}
                />
                <SliderRow
                  label="Rotazione"
                  value={mapBg.rotation}
                  min={-Math.PI}
                  max={Math.PI}
                  step={Math.PI / 36}
                  onChange={(v) => handleSliderChange('rotation', v)}
                  format={(v) => `${((v * 180) / Math.PI).toFixed(0)}°`}
                />
              </div>
            </>
          )}

          {/* ─── Storage info ─── */}
          <div className="adv-settings-section">
            <h4>Storage</h4>
            <div className="adv-setting-item">
              <label className="adv-setting-label">
                {usedMB} MB / {quotaMB} MB
              </label>
            </div>
            <div
              style={{
                height: '6px',
                background: 'var(--surface-3)',
                borderRadius: 'var(--radius-pill)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, storage.percentage)}%`,
                  background:
                    storage.percentage > 80
                      ? 'var(--danger-color)'
                      : storage.percentage > 50
                        ? 'var(--warning-color)'
                        : 'var(--success-color)',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
            <p className="adv-setting-desc" style={{ marginTop: 'var(--space-2)' }}>
              Encounters, mappa e settings sono salvati in localStorage del browser.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
}

const SliderRow: React.FC<SliderRowProps> = ({ label, value, min, max, step, onChange, format }) => (
  <div
    className="adv-setting-item"
    style={{ flexDirection: 'column', alignItems: 'stretch', gap: 'var(--space-1)' }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <label className="adv-setting-label">{label}</label>
      <span
        style={{
          fontSize: 'var(--text-xs)',
          color: 'var(--text-tertiary)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {format ? format(value) : value.toFixed(2)}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ width: '100%' }}
    />
  </div>
);

export default MapBackgroundPanel;
