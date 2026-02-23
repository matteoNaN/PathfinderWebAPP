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
    gridSnap: true
  };
  private _isDrawingModeActive: boolean = false;

  // Drawing Tools
  public setTool(tool: DrawingSettingsInternal['currentTool']): void {
    this._settings.currentTool = tool;
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public setDrawingModeActive(active: boolean): void {
    this._isDrawingModeActive = active;
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public isDrawingModeActive(): boolean {
    return this._isDrawingModeActive;
  }

  public setColor(color: string): void {
    this._settings.currentColor = color;
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public setThickness(thickness: number): void {
    this._settings.currentThickness = Math.max(1, Math.min(10, thickness));
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public setOpacity(opacity: number): void {
    this._settings.currentOpacity = Math.max(0.1, Math.min(1, opacity));
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public setLayer(layer: 'background' | 'foreground'): void {
    this._settings.currentLayer = layer;
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public setFontSize(fontSize: number): void {
    this._settings.fontSize = Math.max(8, Math.min(48, fontSize));
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  public toggleGridSnap(): void {
    this._settings.gridSnap = !this._settings.gridSnap;
    eventBus.emit('drawingSettingsChanged', this.getSettings() as DrawingSettings);
  }

  // Getters
  public getSettings(): DrawingSettingsInternal {
    return { ...this._settings };
  }

  public getAnnotations(): any[] {
    // Annotations are managed by the drawingStore in R3F mode
    return [];
  }

  public getAnnotation(_id: string): undefined {
    return undefined;
  }

  // Debug methods
  public getDebugInfo(): any {
    return {
      isDrawingModeActive: this._isDrawingModeActive,
      currentTool: this._settings.currentTool,
      settings: this._settings
    };
  }

  // Export/Import — handled via drawingStore in R3F mode
  public exportAnnotations(): string {
    return JSON.stringify({ annotations: [], settings: this._settings, version: '1.0.0', timestamp: Date.now() }, null, 2);
  }

  public importAnnotations(_jsonData: string): boolean {
    return false;
  }

  public clearAllAnnotations(): void {
    useDrawingStore.getState().clearAnnotations();
  }
  public clearLayer(_layer: 'background' | 'foreground'): void {}
  public toggleAnnotationVisibility(_id: string): void {}
  public toggleLayerVisibility(_layer: 'background' | 'foreground'): void {}
  public removeAnnotation(_id: string): void {}
  public createAnnotation(_type: string, _points: any[], _text?: string): string { return ''; }
  public testCreateMarker(): string { return ''; }
}

export default new DrawingService();
