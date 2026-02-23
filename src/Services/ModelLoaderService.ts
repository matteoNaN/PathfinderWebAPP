import { CreatureSize } from '../Types/Combat';

interface ModelConfig {
  path: string;
  scale?: number;
  yOffset?: number;
  animations?: string[];
}

class ModelLoaderService {
  // Get size multiplier for creature sizes
  public getSizeMultiplier(size: CreatureSize): number {
    switch (size) {
      case CreatureSize.TINY: return 0.4;
      case CreatureSize.SMALL: return 0.7;
      case CreatureSize.MEDIUM: return 1.0;
      case CreatureSize.LARGE: return 1.5;
      case CreatureSize.HUGE: return 2.0;
      case CreatureSize.GARGANTUAN: return 3.0;
      default: return 1.0;
    }
  }

  // Get predefined model configurations
  public getPresetModels(): { [key: string]: ModelConfig } {
    return {
      'human_fighter': { path: '/models/characters/human_fighter.glb', scale: 1.0, yOffset: 0, animations: ['idle', 'walk', 'attack', 'death'] },
      'elf_wizard': { path: '/models/characters/elf_wizard.glb', scale: 0.9, yOffset: 0, animations: ['idle', 'walk', 'cast_spell', 'death'] },
      'dwarf_cleric': { path: '/models/characters/dwarf_cleric.glb', scale: 0.8, yOffset: 0, animations: ['idle', 'walk', 'heal', 'attack'] },
      'orc_warrior': { path: '/models/enemies/orc_warrior.glb', scale: 1.1, yOffset: 0, animations: ['idle', 'walk', 'attack', 'roar'] },
      'goblin': { path: '/models/enemies/goblin.glb', scale: 0.7, yOffset: 0, animations: ['idle', 'walk', 'attack', 'death'] },
      'dragon': { path: '/models/enemies/dragon.glb', scale: 2.5, yOffset: 0.5, animations: ['idle', 'fly', 'breath_weapon', 'attack'] }
    };
  }

  // Stubs for compatibility
  public initialize(): void {}
  public removeModel(): void {}
  public dispose(): void {}
}

export default new ModelLoaderService();
