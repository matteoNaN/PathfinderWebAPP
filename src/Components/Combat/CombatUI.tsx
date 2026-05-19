import React, { useState, useEffect } from 'react';
import CombatService from '../../Services/CombatService';
import eventBus, { type SpellAreaControlsData } from '../../Events/eventBus';
import { useCombatStore, getCurrentEntity } from '../../stores/combatStore';
import { useEntitySelection } from '../../Hooks/useEntitySelection';
import { usePrompt } from '../UI/PromptDialog';
import SaveLoadPanel from './SaveLoadPanel';
import AddEntityForm from './AddEntityForm';
import EntityCard from './EntityCard';
import SpellAreaControlsModal from './SpellAreaControlsModal';
import './CombatUI.css';

const CombatUI: React.FC = () => {
  // Selettori granulari: ognuno restituisce un singolo campo del store
  // (referential equality preservata, no infinite loop).
  const entities = useCombatStore((s) => s.entities);
  const turnOrder = useCombatStore((s) => s.turnOrder);
  const currentTurnIndex = useCombatStore((s) => s.currentTurnIndex);
  const round = useCombatStore((s) => s.round);
  const isActive = useCombatStore((s) => s.isActive);
  const spellAreas = useCombatStore((s) => s.spellAreas);
  const combatState = { entities, turnOrder, currentTurnIndex, round, isActive, spellAreas };
  const { selectedEntity } = useEntitySelection();
  const { prompt } = usePrompt();
  const [showAddEntity, setShowAddEntity] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showQuickStart, setShowQuickStart] = useState(true);
  const [spellAreaControls, setSpellAreaControls] = useState<SpellAreaControlsData | null>(null);
  const [showSaveLoadMenu, setShowSaveLoadMenu] = useState(false);

  // Handle initial mobile detection and window resize
  useEffect(() => {
    const checkMobile = () => {
      const isMobile = window.innerWidth <= 768;
      setIsCollapsed(isMobile);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const handleShowSpellAreaControls = (data: SpellAreaControlsData) => {
      setSpellAreaControls(data);
    };

    eventBus.on('showSpellAreaControls', handleShowSpellAreaControls);

    return () => {
      eventBus.off('showSpellAreaControls', handleShowSpellAreaControls);
    };
  }, []);

  const handleStartCombat = () => {
    CombatService.startCombat();
  };

  const handleEndCombat = () => {
    CombatService.endCombat();
  };

  const handleNextTurn = () => {
    CombatService.nextTurn();
  };

  const handleClearSpellAreas = () => {
    CombatService.clearAllSpellAreas();
  };

  const adjustInitiative = async (entityId: string, currentInitiative: number) => {
    const newInitiativeStr = await prompt({
      message: `Edit initiative (current: ${currentInitiative}):`,
      defaultValue: currentInitiative.toString(),
      type: 'number'
    });
    if (newInitiativeStr && !isNaN(Number(newInitiativeStr))) {
      const newInitiative = Number(newInitiativeStr);
      CombatService.setEntityInitiative(entityId, newInitiative);
    }
  };

  const moveInitiativeUp = (index: number) => {
    if (index > 0) {
      CombatService.swapInitiativeOrder(index, index - 1);
    }
  };

  const moveInitiativeDown = (index: number) => {
    if (index < combatState.turnOrder.length - 1) {
      CombatService.swapInitiativeOrder(index, index + 1);
    }
  };

  const currentEntity = getCurrentEntity();

  const hasEntities = combatState.entities.size > 0;

  return (
    <>
      {/* Floating Action Button - Always visible when UI is collapsed */}
      {isCollapsed && (
        <button
          className="combat-fab"
          onClick={() => setIsCollapsed(false)}
          aria-label="Open Combat UI"
          title="Open Combat Manager"
        >
          ⚔️
        </button>
      )}

      <div className={`combat-ui ${hasEntities ? 'has-entities' : 'no-entities'} ${isCollapsed ? 'collapsed' : ''}`}>
        {/* Mobile Toggle Button */}
        <button
          className="mobile-toggle"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label={isCollapsed ? "Expand menu" : "Collapse menu"}
        >
          {isCollapsed ? '☰' : '✕'}
        </button>

      <div className="combat-ui-content">
        {/* Combat Status Panel */}
        <div className="combat-status">
        <div className="combat-header">
          <h2>⚔️ Combat Manager</h2>
          <div className="combat-controls">
            {!combatState.isActive ? (
              <button
                onClick={handleStartCombat}
                className="btn btn-primary"
                disabled={combatState.entities.size === 0}
                title={combatState.entities.size === 0 ? "Add entities first" : "Roll initiative and start combat"}
              >
                Start Combat
              </button>
            ) : (
              <>
                <button onClick={handleEndCombat} className="btn btn-danger">
                  End Combat
                </button>
                <div className="round-info">Round {combatState.round}</div>
              </>
            )}
            <button
              onClick={() => setShowSaveLoadMenu(!showSaveLoadMenu)}
              className="btn btn-secondary"
              title="Save/Load game"
            >
              💾 Game
            </button>
          </div>
        </div>
      </div>

      {/* Initiative Tracker */}
      {combatState.isActive && (
        <div className="initiative-tracker">
          <h3>⚔️ Initiative Order</h3>
          <div className="initiative-help">
            <small>Click numbers to edit • Use ↑↓ to reorder</small>
          </div>
          <div className="initiative-list">
            {combatState.turnOrder.map((turn, index) => {
              const entity = combatState.entities.get(turn.entityId);
              if (!entity) return null;

              return (
                <div
                  key={turn.entityId}
                  className={`initiative-item ${index === combatState.currentTurnIndex ? 'current' : ''} ${entity.type}`}
                >
                  <div
                    className="initiative-number clickable"
                    onClick={() => adjustInitiative(turn.entityId, turn.initiative)}
                    title="Click to edit initiative"
                  >
                    {turn.initiative}
                  </div>
                  <div className="entity-info">
                    <div className="entity-name">{entity.name}</div>
                    <div className="entity-type">{entity.type}</div>
                  </div>
                  <div className="entity-hp">
                    {entity.stats.currentHP} / {entity.stats.maxHP}
                  </div>
                  <div className="initiative-controls">
                    <button
                      onClick={() => moveInitiativeUp(index)}
                      className="btn btn-tiny"
                      disabled={index === 0}
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => moveInitiativeDown(index)}
                      className="btn btn-tiny"
                      disabled={index === combatState.turnOrder.length - 1}
                      title="Move down"
                    >
                      ↓
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Entity Management */}
      <div className="entity-management">
        <div className="section-header">
          <h3>Entities</h3>
          <button
            onClick={() => setShowAddEntity(!showAddEntity)}
            className="btn btn-small btn-primary"
          >
            ➕ Add Entity
          </button>
        </div>

        {showAddEntity && (
          <AddEntityForm onClose={() => setShowAddEntity(false)} />
        )}

        <div className="entity-list">
          {Array.from(combatState.entities.values()).map(entity => (
            <EntityCard
              key={entity.id}
              entity={entity}
              isSelected={entity.id === selectedEntity?.id}
            />
          ))}
        </div>
      </div>

      {/* Selected Entity Details */}
      {selectedEntity && (
        <div className="selected-entity">
          <h3>Selected: {selectedEntity.name}</h3>
          <div className="entity-details">
            <div className="stat-row">
              <span>HP:</span>
              <span>{selectedEntity.stats.currentHP} / {selectedEntity.stats.maxHP}</span>
            </div>
            <div className="stat-row">
              <span>AC:</span>
              <span>{selectedEntity.stats.armorClass}</span>
            </div>
            <div className="stat-row">
              <span>Speed:</span>
              <span>{selectedEntity.stats.speed} ft</span>
            </div>
            <div className="stat-row">
              <span>Size:</span>
              <span>{selectedEntity.size}</span>
            </div>
            {selectedEntity.conditions.length > 0 && (
              <div className="conditions">
                <span>Conditions:</span>
                <div className="condition-list">
                  {selectedEntity.conditions.map(condition => (
                    <span key={condition} className="condition-tag">{condition}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Spell Area Controls */}
      <div className="spell-controls">
        <h3>🔮 Spell Areas</h3>
        <div className="spell-buttons">
          <button
            onClick={() => createSpellArea('circle')}
            className="btn btn-small btn-magic"
            title="Create circular area (drag to move, right-click for controls)"
          >
            ⭕ Circle
          </button>
          <button
            onClick={() => createSpellArea('cone')}
            className="btn btn-small btn-magic"
            title="Create cone area (left-click to rotate, right-click for controls)"
          >
            🔺 Cone
          </button>
          <button
            onClick={() => createSpellArea('square')}
            className="btn btn-small btn-magic"
            title="Create square area (drag to move, right-click for controls)"
          >
            ⬜ Square
          </button>
          <button
            onClick={() => createSpellArea('line')}
            className="btn btn-small btn-magic"
            title="Create line area (left-click to rotate, right-click for controls)"
          >
            📏 Line
          </button>
          <button
            onClick={handleClearSpellAreas}
            className="btn btn-small btn-warning"
          >
            🗑️ Clear All
          </button>
        </div>
      </div>

      {/* Quick Tips */}
      {!hasEntities && showQuickStart && (
        <div className="quick-start-tips">
          <div className="quick-start-header">
            <h3>🚀 Quick Start</h3>
            <button
              onClick={() => setShowQuickStart(false)}
              className="btn btn-tiny btn-secondary"
              title="Hide quick start panel"
            >
              ✕
            </button>
          </div>
          <ol>
            <li>Click "➕ Add Entity" to create characters</li>
            <li>Enter name, type and initiative</li>
            <li>Click "Start Combat" to roll initiative</li>
            <li>Use ↑↓ arrows to reorder initiative</li>
            <li>Click "End Turn" to advance turns</li>
          </ol>
          <p><strong>💡 Tips:</strong> Press 'M' to measure distances • Drag entities to move them</p>
        </div>
      )}

      {/* Show Quick Start Button if hidden */}
      {!hasEntities && !showQuickStart && (
        <div className="quick-start-toggle">
          <button
            onClick={() => setShowQuickStart(true)}
            className="btn btn-small btn-secondary"
          >
            📖 Show Quick Guide
          </button>
        </div>
      )}

      {/* Simple Combat Info */}
      {combatState.isActive && currentEntity && (
        <div className="simple-combat-info">
          <h4>Current Turn</h4>
          <div className="current-entity-display">
            <span className="entity-name">{currentEntity.name}</span>
            <span className="entity-type">({currentEntity.type})</span>
          </div>
          <div className="turn-actions">
            <button onClick={handleNextTurn} className="btn btn-primary">
              End Turn
            </button>
          </div>
        </div>
      )}

      </div>
    </div>

    {/* Spell Area Controls Modal */}
    {spellAreaControls && (
      <SpellAreaControlsModal
        controls={spellAreaControls}
        onClose={() => setSpellAreaControls(null)}
      />
    )}

    {/* Save/Load Panel */}
    <SaveLoadPanel
      isOpen={showSaveLoadMenu}
      onClose={() => setShowSaveLoadMenu(false)}
    />
    </>
  );

  function createSpellArea(type: 'circle' | 'cone' | 'square' | 'line') {
    // Default values for different spell types
    const defaults = {
      circle: { radius: 10, color: '#ff6b6b' },
      cone: { radius: 15, angle: 60, color: '#4ecdc4' },
      square: { width: 10, length: 10, color: '#45b7d1' },
      line: { width: 5, length: 30, color: '#96ceb4' }
    };

    const config = defaults[type];

    CombatService.createSpellArea({
      type,
      origin: { x: 0, y: 0.01, z: 0 },
      ...config
    });
  }
};

export default CombatUI;
