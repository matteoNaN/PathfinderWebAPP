import React, { useRef, useState } from 'react';
import { CombatEntity } from '../../Types/Combat';
import CombatService from '../../Services/CombatService';
import { usePrompt } from '../UI/PromptDialog';
import { useToast } from '../UI/Toast';
import { MAX_FLYING_HEIGHT_FT, FEET_PER_CELL } from '../../constants/scene';
import { compressImage, TOKEN_PROFILE } from '../../utils/imageCompression';

const EntityCard: React.FC<{ entity: CombatEntity; isSelected: boolean }> = ({ entity, isSelected }) => {
  const [showDebuffForm, setShowDebuffForm] = useState(false);
  const [newDebuff, setNewDebuff] = useState('');
  const [showEditTools, setShowEditTools] = useState(false);
  const [showFlyingControls, setShowFlyingControls] = useState(false);
  const [flyingHeight, setFlyingHeight] = useState(entity.flyingHeight || 10);
  const [uploadingToken, setUploadingToken] = useState(false);
  const tokenInputRef = useRef<HTMLInputElement>(null);
  const { prompt } = usePrompt();
  const { showToast } = useToast();

  const handleTokenUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingToken(true);
    try {
      const dataUrl = await compressImage(file, TOKEN_PROFILE);
      CombatService.setEntityTokenImage(entity.id, dataUrl);
      showToast('Token caricato!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Errore caricamento token';
      showToast(msg, 'error');
    } finally {
      setUploadingToken(false);
      if (tokenInputRef.current) tokenInputRef.current.value = '';
    }
  };

  const handleRemoveToken = () => {
    CombatService.setEntityTokenImage(entity.id, null);
    showToast('Token rimosso', 'info');
  };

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
        {entity.tokenImageUrl && (
          <div
            className="entity-avatar"
            style={{
              backgroundImage: `url(${entity.tokenImageUrl})`,
            }}
            aria-hidden="true"
          />
        )}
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

            {/* Token image upload */}
            <input
              ref={tokenInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleTokenUpload}
              style={{ display: 'none' }}
            />
            <button
              onClick={() => tokenInputRef.current?.click()}
              className="btn btn-small"
              disabled={uploadingToken}
              title={entity.tokenImageUrl ? 'Sostituisci immagine token' : 'Carica immagine token'}
            >
              {uploadingToken ? '⌛ ...' : entity.tokenImageUrl ? '🔄 Token' : '🖼️ Token'}
            </button>
            {entity.tokenImageUrl && (
              <button
                onClick={handleRemoveToken}
                className="btn btn-small btn-warning"
                title="Rimuovi immagine token"
              >
                🗑️ Token
              </button>
            )}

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
                  min={FEET_PER_CELL}
                  max={MAX_FLYING_HEIGHT_FT}
                  step={FEET_PER_CELL}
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
