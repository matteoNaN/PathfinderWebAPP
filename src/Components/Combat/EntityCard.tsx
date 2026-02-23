import React, { useState, useEffect } from 'react';
import { CombatEntity } from '../../Types/Combat';
import CombatService from '../../Services/CombatService';
import eventBus from '../../Events/eventBus';
import { usePrompt } from '../UI/PromptDialog';

const EntityCard: React.FC<{ entity: CombatEntity; isSelected: boolean }> = ({ entity, isSelected }) => {
  const [showDebuffForm, setShowDebuffForm] = useState(false);
  const [newDebuff, setNewDebuff] = useState('');
  const [showEditTools, setShowEditTools] = useState(false);
  const [showFlyingControls, setShowFlyingControls] = useState(false);
  const [flyingHeight, setFlyingHeight] = useState(entity.flyingHeight || 10);
  const [, setEntityVersion] = useState(0);
  const { prompt } = usePrompt();

  useEffect(() => {
    const handleEntityUpdated = (updatedEntity: CombatEntity) => {
      if (updatedEntity.id === entity.id) {
        setEntityVersion(v => v + 1);
      }
    };
    eventBus.on('entityUpdated', handleEntityUpdated);
    return () => { eventBus.off('entityUpdated', handleEntityUpdated); };
  }, [entity.id]);

  const handleRemove = () => {
    CombatService.removeEntity(entity.id);
  };

  const handleAddDebuff = () => {
    if (newDebuff.trim()) {
      const debuffName = newDebuff.trim();
      const existingCount = entity.conditions.filter(condition =>
        condition.startsWith(debuffName)
      ).length;

      const finalDebuffName = existingCount > 0 ?
        `${debuffName} (${existingCount + 1})` :
        debuffName;

      CombatService.addCondition(entity.id, finalDebuffName);
      setNewDebuff('');
      setShowDebuffForm(false);
    }
  };

  const handleRemoveDebuff = (debuffToRemove: string) => {
    CombatService.removeCondition(entity.id, debuffToRemove);
  };

  const handleSetFlying = () => {
    CombatService.setEntityFlying(entity.id, flyingHeight);
    setShowFlyingControls(false);
  };

  const handleLand = () => {
    CombatService.landEntity(entity.id);
  };

  const handleEditHP = async () => {
    const newHP = await prompt({
      message: `Edit HP (max: ${entity.stats.maxHP}):`,
      defaultValue: entity.stats.currentHP.toString(),
      type: 'number'
    });
    if (newHP && !isNaN(Number(newHP))) {
      const hp = Math.max(0, Math.min(entity.stats.maxHP, Number(newHP)));
      CombatService.updateEntityStats(entity.id, { currentHP: hp });
    }
  };

  const handleEditAC = async () => {
    const newAC = await prompt({
      message: 'Edit AC:',
      defaultValue: entity.stats.armorClass.toString(),
      type: 'number'
    });
    if (newAC && !isNaN(Number(newAC))) {
      CombatService.updateEntityStats(entity.id, { armorClass: Math.max(1, Number(newAC)) });
    }
  };

  const handleEditSpeed = async () => {
    const newSpeed = await prompt({
      message: 'Edit Speed (feet):',
      defaultValue: entity.stats.speed.toString(),
      type: 'number'
    });
    if (newSpeed && !isNaN(Number(newSpeed))) {
      CombatService.updateEntityStats(entity.id, { speed: Math.max(0, Number(newSpeed)) });
    }
  };

  const handleEditName = async () => {
    const newName = await prompt({
      message: 'Edit Name:',
      defaultValue: entity.name
    });
    if (newName && newName.trim()) {
      CombatService.renameEntity(entity.id, newName.trim());
    }
  };

  return (
    <div className={`entity-card ${entity.type} ${isSelected ? 'selected' : ''} ${entity.isFlying ? 'flying' : ''}`}>
      <div className="entity-card-header">
        <div className="entity-name" onClick={handleEditName} title="Click to edit name">
          {entity.name}
          {entity.isFlying && <span className="flying-indicator">✈️ {entity.flyingHeight}ft</span>}
        </div>
        <div className="entity-actions">
          <button
            onClick={() => setShowEditTools(!showEditTools)}
            className="btn btn-tiny btn-secondary"
            title="Edit tools"
          >
            ⚙️
          </button>
          <button
            onClick={() => setShowDebuffForm(!showDebuffForm)}
            className="btn btn-tiny btn-warning"
            title="Add Debuff"
          >
            🎯
          </button>
          <button onClick={handleRemove} className="btn btn-tiny btn-danger">×</button>
        </div>
      </div>

      <div className="entity-stats">
        <div className="stat-line">
          <span onClick={handleEditHP} title="Click to edit" className="editable-stat">
            HP: {entity.stats.currentHP}/{entity.stats.maxHP}
          </span> |
          <span onClick={handleEditAC} title="Click to edit" className="editable-stat">
            AC: {entity.stats.armorClass}
          </span> |
          <span onClick={handleEditSpeed} title="Click to edit" className="editable-stat">
            Speed: {entity.stats.speed}ft
          </span>
        </div>
      </div>

      {/* Edit Tools Panel */}
      {showEditTools && (
        <div className="edit-tools-panel">
          <div className="edit-tools-header">
            <h4>🛠️ Edit Tools</h4>
          </div>
          <div className="edit-tools-grid">
            <button onClick={handleEditHP} className="btn btn-small">📊 Edit HP</button>
            <button onClick={handleEditAC} className="btn btn-small">🛡️ Edit AC</button>
            <button onClick={handleEditSpeed} className="btn btn-small">🏃 Edit Speed</button>
            <button onClick={handleEditName} className="btn btn-small">📝 Edit Name</button>

            {/* Flying Controls */}
            {entity.isFlying ? (
              <button onClick={handleLand} className="btn btn-small btn-warning">
                ⬇️ Land
              </button>
            ) : (
              <button
                onClick={() => setShowFlyingControls(!showFlyingControls)}
                className="btn btn-small btn-magic"
              >
                ✈️ Fly
              </button>
            )}
          </div>

          {/* Flying Height Controls */}
          {showFlyingControls && !entity.isFlying && (
            <div className="flying-controls">
              <h5>Flight Controls</h5>
              <div className="height-control">
                <label>Height (feet):</label>
                <input
                  type="number"
                  min="5"
                  max="200"
                  step="5"
                  value={flyingHeight}
                  onChange={(e) => setFlyingHeight(Number(e.target.value))}
                />
                <button onClick={handleSetFlying} className="btn btn-small btn-primary">
                  Take Off
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Debuffs */}
      {entity.conditions.length > 0 && (
        <div className="conditions">
          <div className="condition-list">
            {entity.conditions.map((condition, index) => (
              <span key={index} className="condition-tag">
                {condition}
                <button
                  onClick={() => handleRemoveDebuff(condition)}
                  className="condition-remove"
                >×</button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Add Debuff Form */}
      {showDebuffForm && (
        <div className="debuff-form">
          <input
            type="text"
            placeholder="Enter debuff name"
            value={newDebuff}
            onChange={(e) => setNewDebuff(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddDebuff()}
            autoFocus
          />
          <div className="debuff-actions">
            <button onClick={handleAddDebuff} className="btn btn-tiny btn-primary">Add</button>
            <button onClick={() => setShowDebuffForm(false)} className="btn btn-tiny btn-secondary">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EntityCard;
