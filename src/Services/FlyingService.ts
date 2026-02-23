import { CombatEntity } from '../Types/Combat';

class FlyingService {
  // Set entity flying height (data only — visuals handled by R3F EntityMesh)
  public setEntityFlying(entity: CombatEntity, height: number): void {
    entity.isFlying = true;
    entity.flyingHeight = height;
    entity.position.y = (height / 5) * 1.5;
  }

  // Land entity
  public landEntity(entity: CombatEntity): void {
    entity.isFlying = false;
    entity.flyingHeight = 0;
    entity.position.y = 0;
  }

  // Clean up when entity is removed
  public removeEntity(entity: CombatEntity): void {
    entity.heightIndicatorId = undefined;
  }

  // Get all flying entities
  public getFlyingEntities(entities: Map<string, CombatEntity>): CombatEntity[] {
    return Array.from(entities.values()).filter(entity => entity.isFlying);
  }

  // Stubs for compatibility
  public initialize(): void {}
  public updateHeightIndicator(): void {}
  public dispose(): void {}
}

export default new FlyingService();
