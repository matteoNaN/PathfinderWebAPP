import React from 'react';
import { useToast } from '../UI/Toast';
import { STORAGE_KEYS, readBoolean, writeBoolean } from '../../utils/persistence';

interface TutorialSettingsProps {
  onStartTutorial: () => void;
  onClose: () => void;
}

const TutorialSettings: React.FC<TutorialSettingsProps> = ({ onStartTutorial, onClose }) => {
  const { showToast } = useToast();

  const handleDisableTutorial = () => {
    writeBoolean(STORAGE_KEYS.tutorialDisabled, true);
    showToast('Tutorial disabled. You can re-enable it from the settings.', 'success');
    onClose();
  };

  const handleEnableTutorial = () => {
    writeBoolean(STORAGE_KEYS.tutorialDisabled, false);
    showToast('Tutorial re-enabled. It will be shown on the next launch.', 'success');
    onClose();
  };

  const isTutorialDisabled = readBoolean(STORAGE_KEYS.tutorialDisabled, false);

  return (
    <div className="tutorial-settings-overlay">
      <div className="tutorial-settings-modal">
        <div className="tutorial-settings-header">
          <h3>📚 Tutorial Settings</h3>
          <button onClick={onClose} className="btn btn-tiny">✕</button>
        </div>

        <div className="tutorial-settings-content">
          <div className="tutorial-option">
            <h4>🎯 Start Tutorial</h4>
            <p>Replay the interactive application tutorial</p>
            <button onClick={onStartTutorial} className="btn btn-primary">
              🚀 Start Tutorial
            </button>
          </div>

          <div className="tutorial-option">
            <h4>⚙️ Automatic Settings</h4>
            <p>Control whether the tutorial should appear automatically</p>

            {isTutorialDisabled ? (
              <div>
                <p className="status-disabled">❌ Automatic tutorial disabled</p>
                <button onClick={handleEnableTutorial} className="btn btn-success">
                  ✅ Enable Automatic Tutorial
                </button>
              </div>
            ) : (
              <div>
                <p className="status-enabled">✅ Automatic tutorial enabled</p>
                <button onClick={handleDisableTutorial} className="btn btn-warning">
                  ❌ Disable Automatic Tutorial
                </button>
              </div>
            )}
          </div>

          <div className="tutorial-info">
            <h4>ℹ️ Information</h4>
            <p>The tutorial guides you through:</p>
            <ul>
              <li>🗺️ 3D grid controls</li>
              <li>⚔️ Combat management</li>
              <li>➕ Adding entities</li>
              <li>🔮 Creating spell areas</li>
              <li>🛠️ Using the tools</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TutorialSettings;
