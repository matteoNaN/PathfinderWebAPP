import { CombatEntity, CombatState, Position, SpellArea } from '../Types/Combat';
import eventBus from '../Events/eventBus';
import CombatActionsService from './CombatActionsService';
import { PRESET_STATUS_EFFECTS } from './HealthStatusService';
import SaveLoadService from './SaveLoadService';
import { ICombatStateProvider } from './ICombatStateProvider';
import {
  useCombatStore,
  getCurrentEntity as storeGetCurrentEntity,
  getCombatStateSnapshot,
} from '../stores/combatStore';

/**
 * `CombatService` è un FACADE su `useCombatStore`. Lo store è la single
 * source of truth dello stato di combattimento; il service espone una
 * API procedurale per componenti non-React (es. attack/spell handlers).
 *
 * Le operazioni di mutation delegano direttamente al store. Le emit di
 * eventBus per side-effects animati (entityDamaged, entityHealed) restano
 * dove servono (CombatActionsService).
 */
class CombatService implements ICombatStateProvider {
  // Tenuto per `_combatState` exposed back-compat ai test (cast unsafe).
  // Le operazioni reali leggono/scrivono lo store.
  private get _store() {
    return useCombatStore.getState();
  }

  /** Mantiene retrocompat con i test che fanno `(CombatService as any)._combatState = ...` */
  set _combatState(state: CombatState) {
    useCombatStore.getState().replaceState(state);
  }
  get _combatState(): CombatState {
    return getCombatStateSnapshot();
  }

  /** Inizializzazione headless (R3F mode) — wire-up CombatActionsService */
  public initializeHeadless(): void {
    CombatActionsService.initialize(this);

    eventBus.on('getEntity', (entityId: string, callback: (entity: CombatEntity | undefined) => void) => {
      callback(useCombatStore.getState().entities.get(entityId));
    });
  }

  // Entity Management
  public async addEntity(entity: Omit<CombatEntity, 'id'>): Promise<string> {
    return this._store.addEntity(entity);
  }

  public removeEntity(entityId: string): void {
    this._store.removeEntity(entityId);
  }

  public moveEntity(entityId: string, newPosition: Position): boolean {
    return this._store.moveEntity(entityId, newPosition);
  }

  // Combat Management
  public startCombat(): void {
    this._store.startCombat();
  }

  public endCombat(): void {
    this._store.endCombat();
  }

  public nextTurn(): void {
    this._store.nextTurn();
  }

  // Spell Areas
  public createSpellArea(area: Omit<SpellArea, 'id' | 'meshId'>): string {
    return this._store.createSpellArea(area);
  }

  public removeSpellArea(areaId: string): void {
    this._store.removeSpellArea(areaId);
  }

  public clearAllSpellAreas(): void {
    this._store.clearAllSpellAreas();
  }

  // Utility
  public getEntity(entityId: string): CombatEntity | undefined {
    return useCombatStore.getState().entities.get(entityId);
  }

  public getAllEntities(): CombatEntity[] {
    return Array.from(useCombatStore.getState().entities.values());
  }

  public updateEntityStats(
    entityId: string,
    updates: Partial<{ currentHP: number; maxHP: number; armorClass: number; speed: number; initiative: number }>,
  ): void {
    this._store.updateEntityStats(entityId, updates);
  }

  public renameEntity(entityId: string, newName: string): void {
    this._store.renameEntity(entityId, newName);
  }

  public addCondition(entityId: string, condition: string): void {
    this._store.addCondition(entityId, condition);
  }

  public removeCondition(entityId: string, condition: string): void {
    this._store.removeCondition(entityId, condition);
  }

  public getCurrentEntity(): CombatEntity | null {
    return storeGetCurrentEntity();
  }

  public getCombatState(): CombatState {
    return getCombatStateSnapshot();
  }

  public setEntityInitiative(entityId: string, initiative: number): void {
    this._store.setEntityInitiative(entityId, initiative);
  }

  public swapInitiativeOrder(fromIndex: number, toIndex: number): void {
    this._store.swapInitiativeOrder(fromIndex, toIndex);
  }

  public calculateDistance(entity1Id: string, entity2Id: string): number {
    const state = useCombatStore.getState();
    const entity1 = state.entities.get(entity1Id);
    const entity2 = state.entities.get(entity2Id);
    if (!entity1 || !entity2) return 0;
    return Math.sqrt(
      (entity2.position.x - entity1.position.x) ** 2 +
      (entity2.position.z - entity1.position.z) ** 2,
    );
  }

  // Flying
  public setEntityFlying(entityId: string, height: number): void {
    this._store.setEntityFlying(entityId, height);
  }

  public landEntity(entityId: string): void {
    this._store.landEntity(entityId);
  }

  public getFlyingEntities(): CombatEntity[] {
    return Array.from(useCombatStore.getState().entities.values()).filter((e) => e.isFlying);
  }

  // Selection
  public selectEntity(entityId: string): void {
    this._store.selectEntity(entityId);
  }

  // Service access (legacy compat)
  public getCombatActionsService(): typeof CombatActionsService { return CombatActionsService; }
  public getSaveLoadService(): typeof SaveLoadService { return SaveLoadService; }

  // Range indicators (no-op — gestiti da R3F MeasurementLayer)
  public showEntityRanges(): void {}
  public clearEntityRanges(): void {}

  // Status effects (preset → condition)
  public addStatusEffect(entityId: string, effectName: string): void {
    const effectTemplate = PRESET_STATUS_EFFECTS[effectName];
    if (effectTemplate) {
      this.addCondition(entityId, effectTemplate.name);
    }
  }

  // Save/Load
  public saveEncounter(name: string, description: string): string {
    return SaveLoadService.saveEncounter(
      name,
      description,
      getCombatStateSnapshot(),
      CombatActionsService.getActionHistory(),
    );
  }

  public loadEncounter(encounterId: string): boolean {
    const savedEncounter = SaveLoadService.loadEncounter(encounterId);
    if (!savedEncounter) return false;
    this.endCombat();
    this._store.replaceState(savedEncounter.combatState);
    return true;
  }
}

export default new CombatService();
