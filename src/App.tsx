import { useState, useEffect } from 'react';
import './App.css'
import Canvas from './Components/Canvas/Canvas'
import Distance from './Components/Distance/Distance'
import FloatingRightMenu from './Components/RightMenu/RightMenu'
import CombatUI from './Components/Combat/CombatUI'
import AppTutorial from './Components/Tutorial/AppTutorial'
import NotesPanel from './Components/Notes/NotesPanel'
import UIProvider from './Components/UI/UIProvider'
import ErrorBoundary from './Components/ErrorBoundary'
import { STORAGE_KEYS, readBoolean, writeBoolean } from './utils/persistence';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Loading application...');
  const [error, setError] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        setLoadingMessage('Initializing 3D engine...');

        setLoadingMessage('Loading complete!');
        setIsLoading(false);

        const tutorialDisabled = readBoolean(STORAGE_KEYS.tutorialDisabled, false);
        const hasSeenTutorial = readBoolean(STORAGE_KEYS.tutorialSeen, false);

        if (!tutorialDisabled && !hasSeenTutorial) {
          setTimeout(() => {
            setShowTutorial(true);
          }, 1000);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error during initialization');
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  const handleTutorialComplete = () => {
    setShowTutorial(false);
    writeBoolean(STORAGE_KEYS.tutorialSeen, true);
  };

  const startTutorial = () => {
    setShowTutorial(true);
  };

  if (error) {
    return (
      <div className="App error-state">
        <div className="error-container">
          <h2>Loading Error</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Reload Application
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="App loading-state">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <h2>RPG Combat Simulator</h2>
          <p>{loadingMessage}</p>
          <div className="loading-bar">
            <div className="loading-progress"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <UIProvider>
      <div className="App">
        {/* Main 3D Canvas — wrapped in ErrorBoundary perché estensioni browser
            (Dark Reader, Google Translate) possono rompere il render WebGL */}
        <ErrorBoundary>
          <Canvas />
        </ErrorBoundary>

        {/* Combat Management UI */}
        <CombatUI />

        {/* Floating Tools Menu */}
        <FloatingRightMenu onStartTutorial={startTutorial} />

        {/* Distance Measurement Display */}
        <Distance />

        {/* Notes Panel */}
        <NotesPanel />

        {/* Camera Controls Info */}
        <div className="camera-controls-info">
          <small>Camera Controls: WASD/Arrows - Move | Q/E - Zoom | R - Reset</small>
        </div>

        {/* Tutorial Component */}
        <AppTutorial
          runTutorial={showTutorial}
          onTutorialComplete={handleTutorialComplete}
        />
      </div>
    </UIProvider>
  )
}

export default App
