import React, { useState } from 'react';
import { type SpellAreaControlsData } from '../../Events/eventBus';

const SpellAreaControlsModal: React.FC<{
  controls: SpellAreaControlsData;
  onClose: () => void;
}> = ({ controls, onClose }) => {
  const [values, setValues] = useState(() => {
    const area = controls.area;
    return {
      radius: area.radius || 15,
      width: area.width || 10,
      length: area.length || 10,
      angle: area.angle || 60,
      rotation: 0
    };
  });

  const handleApply = () => {
    controls.onResize(values);
    onClose();
  };

  const handleRotate = (direction: number) => {
    const newRotation = values.rotation + (direction * 30 * Math.PI / 180);
    setValues(prev => ({ ...prev, rotation: newRotation }));
    controls.onRotate(newRotation);
  };

  const handleQuickSize = (multiplier: number) => {
    const area = controls.area;
    const newValues = { ...values };

    if (area.type === 'circle' || area.type === 'cone') {
      newValues.radius = Math.max(5, Math.min(50, values.radius * multiplier));
    } else {
      newValues.width = Math.max(5, Math.min(50, values.width * multiplier));
      if (area.type === 'square') {
        newValues.length = Math.max(5, Math.min(50, values.length * multiplier));
      }
    }

    setValues(newValues);
  };

  const area = controls.area;

  return (
    <div className="spell-area-controls-modal">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content">
        <div className="modal-header">
          <h3>🔮 Spell Area Controls</h3>
          <button onClick={onClose} className="btn btn-tiny">✕</button>
        </div>

        <div className="modal-body">
          <div className="area-info">
            <span className="area-type">{area.type.toUpperCase()}</span>
            <span className="area-color" style={{ backgroundColor: area.color }}></span>
          </div>

          {/* Size Controls */}
          <div className="size-controls">
            <h4>Size</h4>
            <div className="quick-size-buttons">
              <button onClick={() => handleQuickSize(0.5)} className="btn btn-small">½</button>
              <button onClick={() => handleQuickSize(0.75)} className="btn btn-small">¾</button>
              <button onClick={() => handleQuickSize(1.25)} className="btn btn-small">1.25×</button>
              <button onClick={() => handleQuickSize(1.5)} className="btn btn-small">1.5×</button>
              <button onClick={() => handleQuickSize(2)} className="btn btn-small">2×</button>
            </div>

            {area.type === 'circle' && (
              <div className="control-row">
                <label>Radius: {values.radius} feet</label>
                <input
                  type="range"
                  min="5"
                  max="50"
                  value={values.radius}
                  onChange={(e) => setValues(prev => ({ ...prev, radius: Number(e.target.value) }))}
                />
              </div>
            )}

            {area.type === 'cone' && (
              <>
                <div className="control-row">
                  <label>Radius: {values.radius} feet</label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={values.radius}
                    onChange={(e) => setValues(prev => ({ ...prev, radius: Number(e.target.value) }))}
                  />
                </div>
                <div className="control-row">
                  <label>Angle: {values.angle}°</label>
                  <input
                    type="range"
                    min="15"
                    max="180"
                    value={values.angle}
                    onChange={(e) => setValues(prev => ({ ...prev, angle: Number(e.target.value) }))}
                  />
                </div>
              </>
            )}

            {area.type === 'square' && (
              <>
                <div className="control-row">
                  <label>Width: {values.width} feet</label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={values.width}
                    onChange={(e) => setValues(prev => ({ ...prev, width: Number(e.target.value) }))}
                  />
                </div>
                <div className="control-row">
                  <label>Length: {values.length} feet</label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={values.length}
                    onChange={(e) => setValues(prev => ({ ...prev, length: Number(e.target.value) }))}
                  />
                </div>
              </>
            )}

            {area.type === 'line' && (
              <>
                <div className="control-row">
                  <label>Width: {values.width} feet</label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={values.width}
                    onChange={(e) => setValues(prev => ({ ...prev, width: Number(e.target.value) }))}
                  />
                </div>
                <div className="control-row">
                  <label>Length: {values.length} feet</label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={values.length}
                    onChange={(e) => setValues(prev => ({ ...prev, length: Number(e.target.value) }))}
                  />
                </div>
              </>
            )}
          </div>

          {/* Rotation Controls */}
          {(area.type === 'cone' || area.type === 'line') && (
            <div className="rotation-controls">
              <h4>Rotation</h4>
              <div className="rotation-buttons">
                <button onClick={() => handleRotate(-1)} className="btn btn-small">↶ -30°</button>
                <button onClick={() => handleRotate(1)} className="btn btn-small">↷ +30°</button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={handleApply} className="btn btn-primary">Apply</button>
          <button onClick={controls.onDelete} className="btn btn-danger">Delete</button>
          <button onClick={onClose} className="btn btn-secondary">Close</button>
        </div>
      </div>
    </div>
  );
};

export default SpellAreaControlsModal;
