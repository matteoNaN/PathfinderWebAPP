import eventBus from '../Events/eventBus';

class MeasurementService {
  private _isActive: boolean = false;

  public startMeasurement(): void {
    this._isActive = true;
    eventBus.emit('measurementModeChanged', true);
  }

  public stopMeasurement(): void {
    this._isActive = false;
    eventBus.emit('measurementModeChanged', false);
  }

  public toggleMeasurement(): void {
    if (this._isActive) {
      this.stopMeasurement();
    } else {
      this.startMeasurement();
    }
  }

  public isActive(): boolean {
    return this._isActive;
  }

  public dispose(): void {
    this._isActive = false;
  }
}

export default new MeasurementService();
