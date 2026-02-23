// Replaced by R3F components (R3FCanvas, SceneLighting, CombatGrid, KeyboardControls)
class MainRenderService {
  public getCameraControlsInfo(): string {
    return 'Camera Controls: WASD/Arrows - Move | Q/E - Zoom | R - Reset';
  }

  // Stubs for compatibility
  public dispose(): void {}
}

export default new MainRenderService();
