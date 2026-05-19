import EventEmitter from 'eventemitter3';
import { CombatEntity, CombatState, SpellArea } from '../Types/Combat';

export interface DrawingSettings {
  currentTool: string;
  currentColor: string;
  currentThickness: number;
  currentOpacity: number;
  currentLayer: string;
  fontSize: number;
  gridSnap: boolean;
}

export interface SpellAreaResizeValues {
  radius?: number;
  width?: number;
  length?: number;
  angle?: number;
  color?: string;
}

export interface SpellAreaControlsData {
  area: SpellArea;
  onResize: (values: SpellAreaResizeValues) => void;
  onRotate: (rotation: number) => void;
  onDelete: () => void;
}

interface AppEventMap {
  // Combat (6 events)
  combatStarted: [CombatState];
  combatEnded: [];
  turnChanged: [{ entity: CombatEntity; round: number }];
  turnOrderChanged: [CombatState];
  newRound: [number];
  entitySelected: [CombatEntity];

  // Entity lifecycle (4 events)
  entityAdded: [CombatEntity];
  entityRemoved: [string];
  entityUpdated: [CombatEntity];
  entityDamaged: [{ entityId: string; damage: number; newHP: number; position?: { x: number; y: number; z: number } }];
  entityHealed: [{ entityId: string; healing: number; newHP: number; position?: { x: number; y: number; z: number } }];

  // Measurement (4 events)
  measurementModeChanged: [boolean];
  distanceCalculated: [number];
  liveDistanceUpdate: [number];
  measurementCreated: [];

  // Spell area (1 event)
  showSpellAreaControls: [SpellAreaControlsData];

  // Drawing (1 consolidated event)
  drawingSettingsChanged: [DrawingSettings];

  // Scene
  resetCamera: [];

  // Internal (callback-based entity lookup, to be removed in Step 1.3)
  getEntity: [string, (entity: CombatEntity | undefined) => void];
}

class TypedEventEmitter {
  private _emitter = new EventEmitter();

  emit<K extends keyof AppEventMap>(event: K, ...args: AppEventMap[K]): void {
    this._emitter.emit(event, ...args);
  }

  on<K extends keyof AppEventMap>(event: K, fn: (...args: AppEventMap[K]) => void): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this._emitter.on(event, fn as (...args: any[]) => void);
  }

  off<K extends keyof AppEventMap>(event: K, fn: (...args: AppEventMap[K]) => void): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this._emitter.off(event, fn as (...args: any[]) => void);
  }

  listenerCount<K extends keyof AppEventMap>(event: K): number {
    return this._emitter.listenerCount(event);
  }
}

const eventBus = new TypedEventEmitter();
export default eventBus;
