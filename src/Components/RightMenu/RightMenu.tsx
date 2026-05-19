import { useState } from 'react';
import MeasurementControls from '../Combat/MeasurementControls';
import TutorialSettings from '../Tutorial/TutorialSettings';
import FloatingDrawingToolbar from './FloatingDrawingToolbar';
import AdvancedSettingsPanel from './AdvancedSettingsPanel';
import MapBackgroundPanel from './MapBackgroundPanel';
import eventBus from '../../Events/eventBus';
import DrawingService from '../../Services/DrawingService';
import { useDrawingSettings } from '../../Hooks/useDrawingSettings';
import { useToast } from '../UI/Toast';
import { useConfirm } from '../UI/ConfirmDialog';
import './RightMenu.css';
import '../Tutorial/TutorialSettings.css';

interface FloatingRightMenuProps {
  onStartTutorial: () => void;
}

function FloatingRightMenu({ onStartTutorial }: FloatingRightMenuProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showTutorialSettings, setShowTutorialSettings] = useState(false);
  const [showDrawingTools, setShowDrawingTools] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [showMapPanel, setShowMapPanel] = useState(false);
  const drawingSettings = useDrawingSettings();
  const { showToast } = useToast();
  const { confirm } = useConfirm();

  const toggleMenu = () => {
    setIsExpanded(!isExpanded);
  };

  const rollDice = (sides: number) => {
    const result = Math.floor(Math.random() * sides) + 1;
    showToast(`d${sides}: ${result}`, 'info');
  };

  return (
    <>
      <div className={`floating-menu ${isExpanded ? 'expanded' : ''}`}>
        <button
          className="menu-toggle"
          onClick={toggleMenu}
          title={isExpanded ? 'Close Tools' : 'Open Tools'}
        >
          {isExpanded ? '✕' : 'Tools'}
        </button>

        {isExpanded && (
          <div className="menu-content">
            <div className="menu-header">
              <h3>RPG Tools</h3>
            </div>

            <MeasurementControls />

            <div className="menu-section">
              <h4>Quick Actions</h4>
              <div className="quick-actions">
                <button className="action-btn" title="Roll d20" onClick={() => rollDice(20)}>d20</button>
                <button className="action-btn" title="Roll d6" onClick={() => rollDice(6)}>d6</button>
                <button className="action-btn" title="Roll d8" onClick={() => rollDice(8)}>d8</button>
                <button className="action-btn" title="Roll d10" onClick={() => rollDice(10)}>d10</button>
              </div>
            </div>

            <div className="menu-section">
              <h4>Drawing Tools</h4>
              <div className="utility-buttons">
                <button
                  className={`utility-btn ${showDrawingTools ? 'active' : ''}`}
                  title="Drawing tools for DM annotations"
                  onClick={() => setShowDrawingTools(!showDrawingTools)}
                >
                  Drawing
                </button>
                <button
                  className="utility-btn"
                  title="Clear all annotations"
                  onClick={async () => {
                    if (await confirm('Are you sure you want to clear all annotations?')) {
                      DrawingService.clearAllAnnotations();
                      showToast('All annotations have been cleared!', 'success');
                    }
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="menu-section">
              <h4>Utilities</h4>
              <div className="utility-buttons">
                <button
                  className="utility-btn"
                  title="Camera Controls"
                  onClick={() => {
                    eventBus.emit('resetCamera');
                    showToast('Camera reset to default position!', 'success');
                  }}
                >
                  Camera
                </button>
                <button
                  className={`utility-btn ${showMapPanel ? 'active' : ''}`}
                  title="Battlemap di sfondo"
                  onClick={() => setShowMapPanel(!showMapPanel)}
                >
                  Map
                </button>
                <button
                  className="utility-btn"
                  title="Grid Settings"
                  onClick={() => showToast('Grid: Each square = 1.5 meters (5 feet D&D)', 'info')}
                >
                  Grid
                </button>
                <button
                  className="utility-btn"
                  title="Lighting"
                  onClick={() => showToast('Ambient light + Directional light with shadows + Fill light', 'info')}
                >
                  Lights
                </button>
                <button
                  className={`utility-btn ${showAdvancedSettings ? 'active' : ''}`}
                  title="Advanced Settings"
                  onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                >
                  Settings
                </button>
              </div>
            </div>

            <div className="menu-section">
              <h4>Tutorial</h4>
              <div className="utility-buttons">
                <button
                  className="utility-btn tutorial-btn"
                  title="Start Tutorial"
                  onClick={() => {
                    onStartTutorial();
                    setIsExpanded(false);
                  }}
                >
                  Tutorial
                </button>
              </div>
            </div>

            <div className="menu-footer">
              <small>Press M to measure - Drag entities to move them</small>
            </div>
          </div>
        )}

        {/* Tutorial Settings Modal */}
        {showTutorialSettings && (
          <TutorialSettings
            onStartTutorial={() => {
              setShowTutorialSettings(false);
              onStartTutorial();
            }}
            onClose={() => setShowTutorialSettings(false)}
          />
        )}
      </div>

      {/* Drawing Tools Toolbar */}
      {showDrawingTools && (
        <FloatingDrawingToolbar
          onClose={() => {
            setShowDrawingTools(false);
            DrawingService.setDrawingModeActive(false);
          }}
          drawingSettings={drawingSettings}
        />
      )}

      {/* Advanced Settings Panel */}
      {showAdvancedSettings && (
        <AdvancedSettingsPanel
          onClose={() => setShowAdvancedSettings(false)}
          onStartTutorial={() => {
            setShowAdvancedSettings(false);
            onStartTutorial();
          }}
        />
      )}

      {/* Map Background Panel */}
      {showMapPanel && (
        <MapBackgroundPanel onClose={() => setShowMapPanel(false)} />
      )}
    </>
  );
}

export default FloatingRightMenu;
