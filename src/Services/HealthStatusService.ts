interface StatusEffect {
  id: string;
  name: string;
  description: string;
  duration: number; // rounds remaining, -1 for permanent
  color: string;
  icon?: string;
}

class HealthStatusService {
  private _statusEffects: Map<string, StatusEffect[]> = new Map();

  // Status effects management
  public addStatusEffect(entityId: string, effect: StatusEffect): void {
    if (!this._statusEffects.has(entityId)) {
      this._statusEffects.set(entityId, []);
    }

    const effects = this._statusEffects.get(entityId)!;
    const existingIndex = effects.findIndex(e => e.name === effect.name);
    if (existingIndex >= 0) {
      effects.splice(existingIndex, 1);
    }
    effects.push(effect);
  }

  public removeStatusEffect(entityId: string, effectName: string): void {
    const effects = this._statusEffects.get(entityId);
    if (!effects) return;
    const index = effects.findIndex(e => e.name === effectName);
    if (index >= 0) {
      effects.splice(index, 1);
    }
  }

  public getStatusEffects(entityId: string): StatusEffect[] {
    return this._statusEffects.get(entityId) || [];
  }

  public processTurnEnd(entityId: string): void {
    const effects = this._statusEffects.get(entityId);
    if (!effects) return;

    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      if (effect.duration > 0) {
        effect.duration--;
        if (effect.duration === 0) {
          effects.splice(i, 1);
        }
      }
    }
  }

  // Stubs for compatibility (name labels handled by R3F EntityMesh)
  public createNameLabel(): void {}
  public updateNameLabel(): void {}
  public removeNameLabel(): void {}
  public updateAllPositions(): void {}
  public updateEntityPosition(): void {}
  public initialize(): void {}
  public dispose(): void { this._statusEffects.clear(); }

  // Preset status effects
  public static getPresetStatusEffects(): { [key: string]: Omit<StatusEffect, 'id'> } {
    return {
      poisoned: { name: 'Poisoned', description: 'Disadvantage on attack rolls and ability checks', duration: 10, color: '#8BC34A' },
      paralyzed: { name: 'Paralyzed', description: 'Incapacitated and cannot move or speak', duration: 5, color: '#9C27B0' },
      stunned: { name: 'Stunned', description: 'Incapacitated and cannot move', duration: 1, color: '#FF9800' },
      unconscious: { name: 'Unconscious', description: 'Incapacitated and unaware of surroundings', duration: -1, color: '#607D8B' },
      bleeding: { name: 'Bleeding', description: 'Takes 1d4 damage at start of turn', duration: 5, color: '#F44336' },
      blessed: { name: 'Blessed', description: '+1d4 to attack rolls and saving throws', duration: 10, color: '#FFD700' },
      hasted: { name: 'Hasted', description: 'Additional action and movement', duration: 10, color: '#00BCD4' },
      frightened: { name: 'Frightened', description: 'Disadvantage on ability checks and attacks', duration: 3, color: '#795548' }
    };
  }
}

export { HealthStatusService };
export default new HealthStatusService();
