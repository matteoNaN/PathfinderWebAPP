import React, { useState, useEffect } from 'react';
import DrawingService, { type DrawingSettingsInternal } from '../../Services/DrawingService';
import { useToast } from '../UI/Toast';
import { useConfirm } from '../UI/ConfirmDialog';

type DrawingTool = DrawingSettingsInternal['currentTool'];

interface FloatingDrawingToolbarProps {
  onClose: () => void;
  drawingSettings: DrawingSettingsInternal;
}

const FloatingDrawingToolbar: React.FC<FloatingDrawingToolbarProps> = ({ onClose, drawingSettings }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { showToast } = useToast();
  const { confirm } = useConfirm();

  useEffect(() => {
    DrawingService.setDrawingModeActive(true);

    if (!drawingSettings.currentTool) {
      DrawingService.setTool('pen');
    }

    return () => {
      DrawingService.setDrawingModeActive(false);
    };
  }, [drawingSettings]);

  const handleToolChange = (tool: DrawingTool) => {
    DrawingService.setTool(tool);
  };

  const handleColorChange = (color: string) => {
    DrawingService.setColor(color);
  };

  const clearAll = async () => {
    if (await confirm('Clear all annotations?')) {
      DrawingService.clearAllAnnotations();
      showToast('Annotations cleared!', 'success');
    }
  };

  const tools: { tool: DrawingTool; icon: string; name: string }[] = [
    { tool: 'pen', icon: 'Pen', name: 'Pen' },
    { tool: 'marker', icon: 'Pin', name: 'Pin' },
  ];

  return (
    <div className="floating-drawing-toolbar">
      <div className="toolbar-header">
        <div className="current-tool-display">
          <span className="tool-icon">
            {tools.find(t => t.tool === drawingSettings.currentTool)?.icon || 'Pen'}
          </span>
          <span className="tool-name">{drawingSettings.currentTool.toUpperCase()}</span>
        </div>
        <div className="toolbar-controls">
          <button
            className="expand-btn"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Close options' : 'Open options'}
          >
            {isExpanded ? '<' : '>'}
          </button>
          <button
            className="close-btn"
            onClick={onClose}
            title="Close drawing tools"
          >
            {'✕'}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="toolbar-content">
          <div className="quick-tools">
            {tools.map(({ tool, icon, name }) => (
              <button
                key={tool}
                className={`quick-tool ${drawingSettings.currentTool === tool ? 'active' : ''}`}
                onClick={() => handleToolChange(tool)}
                title={name}
              >
                {icon}
              </button>
            ))}
          </div>

          <div className="quick-settings">
            <div className="setting-item">
              <input
                type="color"
                value={drawingSettings.currentColor}
                onChange={(e) => handleColorChange(e.target.value)}
                title="Color"
              />
            </div>
            <div className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={drawingSettings.gridSnap}
                  onChange={() => DrawingService.toggleGridSnap()}
                />
                Snap
              </label>
            </div>
            <button
              className="clear-btn"
              onClick={clearAll}
              title="Clear all"
            >
              Clear
            </button>
          </div>

          <div className="drawing-hint">
            Click and drag on the map to draw
            <br />
            Use PIN to place markers
            <br />
            <small style={{ color: 'var(--warning-color)' }}>Camera locked during drawing</small>
          </div>
        </div>
      )}
    </div>
  );
};

export default FloatingDrawingToolbar;
