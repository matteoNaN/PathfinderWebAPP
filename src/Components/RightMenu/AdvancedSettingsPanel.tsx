import React from 'react';
import { useSceneStore } from '../../stores/sceneStore';
import { useToast } from '../UI/Toast';
import { useConfirm } from '../UI/ConfirmDialog';
import { STORAGE_KEYS, removeKey, clearAllKnownKeys } from '../../utils/persistence';

interface AdvancedSettingsPanelProps {
  onClose: () => void;
  onStartTutorial: () => void;
}

const AdvancedSettingsPanel: React.FC<AdvancedSettingsPanelProps> = ({ onClose, onStartTutorial }) => {
  const settings = useSceneStore((s) => s.settings);
  const updateSetting = useSceneStore((s) => s.updateSetting);
  const resetSettings = useSceneStore((s) => s.resetSettings);
  const { showToast } = useToast();
  const { confirm } = useConfirm();

  const resetAllSettings = async () => {
    if (await confirm({ message: 'Reset all settings to default values?', danger: true })) {
      resetSettings();
      showToast('Settings reset!', 'success');
    }
  };

  return (
    <div className="advanced-settings-overlay" onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <div className="advanced-settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Advanced Settings</h3>
          <button onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }} className="btn btn-tiny">✕</button>
        </div>

        <div className="modal-content">
          <div className="adv-settings-section">
            <h4>Performance & Graphics</h4>
            <div className="adv-setting-item">
              <label className="adv-setting-row">
                <input
                  type="checkbox"
                  checked={settings.showFPS}
                  onChange={(e) => updateSetting('showFPS', e.target.checked)}
                />
                <span className="adv-setting-text">
                  <span className="adv-setting-label">Show FPS</span>
                  <span className="adv-setting-desc">Display frames per second in the screen corner</span>
                </span>
              </label>
            </div>
            <div className="adv-setting-item">
              <label className="adv-setting-row">
                <input
                  type="checkbox"
                  checked={settings.enableShadows}
                  onChange={(e) => updateSetting('enableShadows', e.target.checked)}
                />
                <span className="adv-setting-text">
                  <span className="adv-setting-label">Enable Shadows</span>
                  <span className="adv-setting-desc">Realistic shadows for entities and objects (performance impact)</span>
                </span>
              </label>
            </div>
            <div className="adv-setting-item">
              <label className="adv-setting-row">
                <input
                  type="checkbox"
                  checked={settings.highQuality}
                  onChange={(e) => updateSetting('highQuality', e.target.checked)}
                />
                <span className="adv-setting-text">
                  <span className="adv-setting-label">High Quality</span>
                  <span className="adv-setting-desc">Better visual quality (higher GPU usage)</span>
                </span>
              </label>
            </div>
          </div>

          <div className="adv-settings-section">
            <h4>Audio & Interface</h4>
            <div className="adv-setting-item">
              <label className="adv-setting-row">
                <input
                  type="checkbox"
                  checked={settings.enableAudio}
                  onChange={(e) => updateSetting('enableAudio', e.target.checked)}
                />
                <span className="adv-setting-text">
                  <span className="adv-setting-label">Audio Effects</span>
                  <span className="adv-setting-desc">Sounds for actions and notifications</span>
                </span>
              </label>
            </div>
            <div className="adv-setting-item">
              <label className="adv-setting-row">
                <input
                  type="checkbox"
                  checked={settings.showGridNumbers}
                  onChange={(e) => updateSetting('showGridNumbers', e.target.checked)}
                />
                <span className="adv-setting-text">
                  <span className="adv-setting-label">Grid Numbers</span>
                  <span className="adv-setting-desc">Show numerical coordinates on the grid</span>
                </span>
              </label>
            </div>
          </div>

          <div className="adv-settings-section">
            <h4>Saving</h4>
            <div className="adv-setting-item">
              <label className="adv-setting-row">
                <input
                  type="checkbox"
                  checked={settings.autoSave}
                  onChange={(e) => updateSetting('autoSave', e.target.checked)}
                />
                <span className="adv-setting-text">
                  <span className="adv-setting-label">Auto Save</span>
                  <span className="adv-setting-desc">Automatically save state every 5 minutes</span>
                </span>
              </label>
            </div>
          </div>

          <div className="adv-settings-section">
            <h4>Tutorial & Help</h4>
            <div className="adv-setting-buttons">
              <button className="btn btn-primary" onClick={onStartTutorial}>
                Start Tutorial
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  removeKey(STORAGE_KEYS.tutorialDisabled);
                  removeKey(STORAGE_KEYS.tutorialSeen);
                  showToast('Tutorial reset! Will appear on next load.', 'success');
                }}
              >
                Reset Tutorial
              </button>
            </div>
          </div>

          <div className="adv-settings-section adv-danger-section">
            <h4>Danger Zone</h4>
            <div className="adv-setting-buttons">
              <button className="btn btn-warning" onClick={resetAllSettings}>
                Reset Settings
              </button>
              <button
                className="btn btn-danger"
                onClick={async () => {
                  if (await confirm({
                    message: 'Delete ALL saved data? This action is irreversible!',
                    danger: true,
                    confirmLabel: 'Delete All'
                  })) {
                    clearAllKnownKeys();
                    showToast('All data deleted! Reload the page.', 'error');
                  }
                }}
              >
                Delete All Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedSettingsPanel;
