import { CombatEntity, CombatState, Position, SpellArea } from '../Types/Combat';
import eventBus from '../Events/eventBus';
import CombatActionsService from './CombatActionsService';
import { HealthStatusService as HealthStatusServiceClass } from './HealthStatusService';
import SaveLoadService from './SaveLoadService';
import { ICombatStateProvider } from './ICombatStateProvider';
import { useCombatStore } from '../stores/combatStore';

class CombatService implements ICombatStateProvider {
  private _combatState: CombatState;

  constructor() {
    this._combatState = {
      entities: new Map(),
      turnOrder: [],
      currentTurnIndex: 0,
      round: 1,
      isActive: false,
      spellAreas: new Map()
    };
  }

  /** Initialize combat service (R3F mode — no 3D engine dependency) */
  public initializeHeadless(): void {
    CombatActionsService.initialize(this);

    eventBus.on('getEntity', (entityId: string, callback: (entity: CombatEntity | undefined) => void) => {
      callback(this._combatState.entities.get(entityId));
    });

    this._syncStore();
  }

  // Entity Management
  public async addEntity(entity: Omit<CombatEntity, 'id'>): Promise<string> {
    const id = this._generateId();
    const newEntity: CombatEntity = {
      ...entity,
      id,
      isSelected: false,
      hasMoved: false,
      hasActed: false,
      conditions: []
    };

    this._combatState.entities.set(id, newEntity);

    // Update turn order if combat is active
    if (this._combatState.isActive) {
      this._updateTurnOrder();
    }

    this._syncStore();
    eventBus.emit('entityAdded', newEntity);
    return id;
  }

  public removeEntity(entityId: string): void {
    const entity = this._combatState.entities.get(entityId);
    if (!entity) return;

    // Remove from selected entity if it's currently selected
    if (this._combatState.selectedEntityId === entityId) {
      this._combatState.selectedEntityId = undefined;
    }

    // Remove from combat state
    this._combatState.entities.delete(entityId);
    this._combatState.turnOrder = this._combatState.turnOrder.filter(t => t.entityId !== entityId);

    // Adjust current turn index if needed
    if (this._combatState.currentTurnIndex >= this._combatState.turnOrder.length) {
      this._combatState.currentTurnIndex = 0;
    }

    this._syncStore();
    eventBus.emit('entityRemoved', entityId);
  }

  public moveEntity(entityId: string, newPosition: Position): boolean {
    const entity = this._combatState.entities.get(entityId);
    if (!entity) return false;

    // Check if movement is valid (within movement speed, etc.)
    if (this._combatState.isActive && !this._canMove(entity, newPosition)) {
      return false;
    }

    entity.position = newPosition;

    if (this._combatState.isActive) {
      entity.hasMoved = true;
    }

    this._syncStore();
    return true;
  }

  // Combat Management
  public startCombat(): void {
    if (this._combatState.entities.size === 0) return;

    this._combatState.isActive = true;
    this._combatState.round = 1;
    this._combatState.currentTurnIndex = 0;

    // Roll initiative for all entities
    this._rollInitiative();
    this._updateTurnOrder();

    this._syncStore();
    eventBus.emit('combatStarted', this._combatState);
  }

  public endCombat(): void {
    this._combatState.isActive = false;
    this._resetEntityStates();
    this._syncStore();
    eventBus.emit('combatEnded');
  }

  public nextTurn(): void {
    if (!this._combatState.isActive) return;

    const currentEntity = this._getCurrentEntity();
    if (currentEntity) {
      currentEntity.hasMoved = false;
      currentEntity.hasActed = false;
    }

    this._combatState.currentTurnIndex++;

    if (this._combatState.currentTurnIndex >= this._combatState.turnOrder.length) {
      this._combatState.currentTurnIndex = 0;
      this._combatState.round++;
      eventBus.emit('newRound', this._combatState.round);
    }

    const nextEntity = this._getCurrentEntity();
    if (nextEntity) {
      this._combatState.selectedEntityId = nextEntity.id;
      this._syncStore();
      eventBus.emit('turnChanged', { entity: nextEntity, round: this._combatState.round });
    }
  }

  // Spell Areas
  public createSpellArea(area: Omit<SpellArea, 'id' | 'meshId'>): string {
    const id = this._generateId();
    const spellArea: SpellArea = { ...area, id };
    this._combatState.spellAreas.set(id, spellArea);
    this._syncStore();
    return id;
  }

  public removeSpellArea(areaId: string): void {
    this._combatState.spellAreas.delete(areaId);
    this._syncStore();
  }

  public clearAllSpellAreas(): void {
    this._combatState.spellAreas.clear();
    this._syncStore();
  }

  // Utility Methods
  public getEntity(entityId: string): CombatEntity | undefined {
    return this._combatState.entities.get(entityId);
  }

  public getAllEntities(): CombatEntity[] {
    return Array.from(this._combatState.entities.values());
  }

  public updateEntityStats(entityId: string, updates: Partial<{ currentHP: number; maxHP: number; armorClass: number; speed: number; initiative: number }>): void {
    const entity = this._combatState.entities.get(entityId);
    if (!entity) return;
    Object.assign(entity.stats, updates);
    this._syncStore();
    eventBus.emit('entityUpdated', entity);
  }

  public renameEntity(entityId: string, newName: string): void {
    const entity = this._combatState.entities.get(entityId);
    if (!entity) return;
    entity.name = newName;
    this._syncStore();
    eventBus.emit('entityUpdated', entity);
  }

  public addCondition(entityId: string, condition: string): void {
    const entity = this._combatState.entities.get(entityId);
    if (!entity) return;
    entity.conditions = [...entity.conditions, condition];
    this._syncStore();
    eventBus.emit('entityUpdated', entity);
  }

  public removeCondition(entityId: string, condition: string): void {
    const entity = this._combatState.entities.get(entityId);
    if (!entity) return;
    entity.conditions = entity.conditions.filter(c => c !== condition);
    this._syncStore();
    eventBus.emit('entityUpdated', entity);
  }

  public getCurrentEntity(): CombatEntity | null {
    return this._getCurrentEntity();
  }

  public getCombatState(): CombatState {
    return this._combatState;
  }

  public setEntityInitiative(entityId: string, initiative: number): void {
    const entity = this._combatState.entities.get(entityId);
    if (entity) {
      entity.stats.initiative = initiative;
      this._updateTurnOrder();
      this._syncStore();
      eventBus.emit('turnOrderChanged', this._combatState);
    }
  }

  public swapInitiativeOrder(fromIndex: number, toIndex: number): void {
    if (fromIndex >= 0 && toIndex >= 0 &&
        fromIndex < this._combatState.turnOrder.length &&
        toIndex < this._combatState.turnOrder.length) {
      const temp = this._combatState.turnOrder[fromIndex];
      this._combatState.turnOrder[fromIndex] = this._combatState.turnOrder[toIndex];
      this._combatState.turnOrder[toIndex] = temp;

      if (this._combatState.currentTurnIndex === fromIndex) {
        this._combatState.currentTurnIndex = toIndex;
      } else if (this._combatState.currentTurnIndex === toIndex) {
        this._combatState.currentTurnIndex = fromIndex;
      }

      this._syncStore();
      eventBus.emit('turnOrderChanged', this._combatState);
    }
  }

  public calculateDistance(entity1Id: string, entity2Id: string): number {
    const entity1 = this._combatState.entities.get(entity1Id);
    const entity2 = this._combatState.entities.get(entity2Id);
    if (!entity1 || !entity2) return 0;

    return Math.sqrt(
      (entity2.position.x - entity1.position.x) ** 2 +
      (entity2.position.z - entity1.position.z) ** 2
    );
  }

  // Flying Management
  public setEntityFlying(entityId: string, height: number): void {
    const entity = this._combatState.entities.get(entityId);
    if (entity) {
      entity.isFlying = true;
      entity.flyingHeight = height;
      entity.position.y = (height / 5) * 1.5;
      this._syncStore();
      eventBus.emit('entityUpdated', entity);
    }
  }

  public landEntity(entityId: string): void {
    const entity = this._combatState.entities.get(entityId);
    if (entity) {
      entity.isFlying = false;
      entity.flyingHeight = 0;
      entity.position.y = 0;
      this._syncStore();
      eventBus.emit('entityUpdated', entity);
    }
  }

  public getFlyingEntities(): CombatEntity[] {
    return Array.from(this._combatState.entities.values()).filter(e => e.isFlying);
  }

  // Entity selection
  public selectEntity(entityId: string): void {
    // Deselect all entities first
    this._combatState.entities.forEach(entity => {
      entity.isSelected = false;
    });

    const entity = this._combatState.entities.get(entityId);
    if (entity) {
      entity.isSelected = true;
      this._combatState.selectedEntityId = entityId;
      this._syncStore();
      eventBus.emit('entitySelected', entity);
    }
  }

  // Service access methods
  public getCombatActionsService(): typeof CombatActionsService { return CombatActionsService; }
  public getSaveLoadService(): typeof SaveLoadService { return SaveLoadService; }

  // Range indicators (no-op — handled reactively by R3F MeasurementLayer)
  public showEntityRanges(_entityId: string, _types: ('movement' | 'weapon' | 'spell')[] = ['movement']): void {}
  public clearEntityRanges(_entityId: string): void {}

  // Status effects
  public addStatusEffect(entityId: string, effectName: string, _duration: number = 3): void {
    const presetEffects = HealthStatusServiceClass.getPresetStatusEffects();
    const effectTemplate = presetEffects[effectName];

    if (effectTemplate) {
      // Status effects are tracked as conditions for now
      this.addCondition(entityId, effectTemplate.name);
    }
  }

  // Save/Load
  public saveEncounter(name: string, description: string): string {
    return SaveLoadService.saveEncounter(
      name,
      description,
      this._combatState,
      CombatActionsService.getActionHistory()
    );
  }

  public loadEncounter(encounterId: string): boolean {
    const savedEncounter = SaveLoadService.loadEncounter(encounterId);
    if (!savedEncounter) return false;

    this.endCombat();
    this._combatState.entities.clear();
    this._combatState.spellAreas.clear();

    this._combatState = savedEncounter.combatState;
    this._syncStore();
    return true;
  }

  // Sync state to Zustand store for R3F reactivity
  private _syncStore(): void {
    useCombatStore.getState().syncFromService(this._combatState);
  }

  // Private Methods
  private _generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private _getCurrentEntity(): CombatEntity | null {
    if (this._combatState.turnOrder.length === 0) return null;
    const currentTurn = this._combatState.turnOrder[this._combatState.currentTurnIndex];
    return this._combatState.entities.get(currentTurn.entityId) || null;
  }

  private _rollInitiative(): void {
    this._combatState.entities.forEach(entity => {
      const roll = Math.floor(Math.random() * 20) + 1;
      const dexModifier = 2;
      entity.stats.initiative = roll + dexModifier;
    });
  }

  private _updateTurnOrder(): void {
    const entities = Array.from(this._combatState.entities.values());
    this._combatState.turnOrder = entities
      .map(entity => ({
        entityId: entity.id,
        initiative: entity.stats.initiative,
        hasGone: false
      }))
      .sort((a, b) => b.initiative - a.initiative);
  }

  private _resetEntityStates(): void {
    this._combatState.entities.forEach(entity => {
      entity.hasMoved = false;
      entity.hasActed = false;
      entity.isSelected = false;
    });
  }

  private _canMove(entity: CombatEntity, newPosition: Position): boolean {
    const distance = Math.sqrt(
      (newPosition.x - entity.position.x) ** 2 +
      (newPosition.z - entity.position.z) ** 2
    );
    const distanceInFeet = distance * 5;
    return distanceInFeet <= entity.stats.speed;
  }
}

export default new CombatService();
