import eventBus, { DrawingSettings } from '../Events/eventBus';
import { useDrawingStore } from '../stores/drawingStore';

export interface DrawingSettingsInternal {
  currentTool: 'pen' | 'marker' | 'eraser';
  currentColor: string;
  currentThickness: number;
  currentOpacity: number;
  currentLayer: 'background' | 'foreground';
  fontSize: number;
  gridSnap: boolean;
}

class DrawingService {
  private _settings: DrawingSettingsInternal = {
    currentTool: 'pen',
    currentColor: '#ff0000',
    currentThickness: 2,
    currentOpacity: 0.8,
    currentLayer: 'foreground',
    fontSize: 16,
    gridSnap: true,
  };
  private _isDrawingModeActive = false;

  private emitChange(): void {
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public setTool(tool: DrawingSettingsInternal['currentTool']): void {
    this._settings.currentTool = tool;
    this.emitChange();
  }

  public setDrawingModeActive(active: boolean): void {
    this._isDrawingModeActive = active;
    this.emitChange();
  }

  public isDrawingModeActive(): boolean {
    return this._isDrawingModeActive;
  }

  public setColor(color: string): void {
    this._settings.currentColor = color;
    this.emitChange();
  }

  public setThickness(thickness: number): void {
    this._settings.currentThickness = Math.max(1, Math.min(10, thickness));
    this.emitChange();
  }

  public toggleGridSnap(): void {
    this._settings.gridSnap = !this._settings.gridSnap;
    this.emitChange();
  }

  public getSettings(): DrawingSettingsInternal {
    return { ...this._settings };
  }

  public clearAllAnnotations(): void {
    useDrawingStore.getState().clearAnnotations();
  }
}

export default new DrawingService();
