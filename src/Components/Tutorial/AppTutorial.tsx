import React, { useState } from 'react';
import Joyride, { CallBackProps, STATUS, Step } from 'react-joyride';

interface AppTutorialProps {
  runTutorial: boolean;
  onTutorialComplete: () => void;
}

const AppTutorial: React.FC<AppTutorialProps> = ({ runTutorial, onTutorialComplete }) => {
  const [stepIndex, setStepIndex] = useState(0);

  const steps: Step[] = [
    {
      target: 'body',
      content: (
        <div>
          <h2>🎲 Welcome to the RPG Combat Simulator!</h2>
          <p>This tutorial will guide you through the main features of the application.</p>
          <p>You can skip the tutorial at any time by clicking "Skip" or pressing ESC.</p>
        </div>
      ),
      placement: 'center',
      disableBeacon: true,
    },
    {
      target: 'canvas',
      content: (
        <div>
          <h3>🗺️ 3D Combat Grid</h3>
          <p>This is the main combat grid (40x40 squares = 200x200 feet).</p>
          <p><strong>Controls:</strong></p>
          <ul>
            <li>🖱️ <strong>Mouse:</strong> Rotate and zoom the view</li>
            <li>⌨️ <strong>WASD/Arrows:</strong> Move the camera</li>
            <li>⌨️ <strong>Q/E:</strong> Zoom in/out</li>
            <li>⌨️ <strong>R:</strong> Reset camera</li>
          </ul>
        </div>
      ),
      placement: 'top',
    },
    {
      target: '.combat-ui',
      content: (
        <div>
          <h3>⚔️ Combat Manager</h3>
          <p>From here you can manage all combat:</p>
          <ul>
            <li>➕ <strong>Add entities</strong> (players, enemies, NPCs)</li>
            <li>🎲 <strong>Start combat</strong> and roll initiative</li>
            <li>📊 <strong>Track turn order</strong></li>
            <li>❤️ <strong>Monitor HP and stats</strong></li>
          </ul>
        </div>
      ),
      placement: 'left',
    },
    {
      target: '.entity-management .btn-primary',
      content: (
        <div>
          <h3>➕ Add Entities</h3>
          <p>Click here to add new characters to combat.</p>
          <p>You can enter:</p>
          <ul>
            <li>📝 Character name</li>
            <li>👥 Type (Player/Enemy/NPC)</li>
            <li>📏 Size (from Tiny to Gargantuan)</li>
            <li>❤️ Hit Points, Armor Class, Speed</li>
          </ul>
        </div>
      ),
      placement: 'right',
    },
    {
      target: '.spell-controls',
      content: (
        <div>
          <h3>🔮 Spell Areas</h3>
          <p>Create areas of effect for spells and abilities:</p>
          <ul>
            <li>⭕ <strong>Circle:</strong> For circular area spells</li>
            <li>🔺 <strong>Cone:</strong> For dragon breath, cone spells</li>
            <li>⬜ <strong>Square:</strong> For square areas</li>
            <li>📏 <strong>Line:</strong> For lightning bolts and rays</li>
          </ul>
          <p><small>💡 Drag to move, right-click to resize!</small></p>
        </div>
      ),
      placement: 'left',
    },
    {
      target: '.floating-menu',
      content: (
        <div>
          <h3>🛠️ Tools Menu</h3>
          <p>Click the tools icon to access:</p>
          <ul>
            <li>🎲 <strong>Dice:</strong> Roll d20, d6, d8, d10</li>
            <li>📏 <strong>Measurement:</strong> Measure distances on the grid</li>
            <li>📷 <strong>Camera:</strong> Reset view</li>
            <li>⚙️ <strong>Settings:</strong> App info</li>
          </ul>
        </div>
      ),
      placement: 'left',
    },
    {
      target: '.camera-controls-info',
      content: (
        <div>
          <h3>📷 Camera Controls</h3>
          <p>This bar always shows the available camera controls.</p>
          <p><strong>Remember:</strong></p>
          <ul>
            <li>⌨️ <strong>M:</strong> Measurement mode</li>
            <li>🖱️ <strong>Drag entities:</strong> To move them on the grid</li>
            <li>📐 <strong>Grid snap:</strong> Automatic positioning</li>
          </ul>
        </div>
      ),
      placement: 'top',
    },
    {
      target: 'body',
      content: (
        <div>
          <h2>🎉 Tutorial Complete!</h2>
          <p>You are now ready to manage epic turn-based RPG combats!</p>
          <p><strong>Final tips:</strong></p>
          <ul>
            <li>🆚 Start by adding some characters</li>
            <li>⚔️ Click "Start Combat" to begin</li>
            <li>📏 Use the measurement tools for precise tactics</li>
            <li>🔮 Experiment with spell areas</li>
          </ul>
          <p><em>You can re-enable this tutorial from the settings!</em></p>
        </div>
      ),
      placement: 'center',
    },
  ];

  const handleJoyrideCallback = (data: CallBackProps) => {
    const { status, type, index } = data;
    const finishedStatuses: string[] = [STATUS.FINISHED, STATUS.SKIPPED];

    if (finishedStatuses.includes(status)) {
      onTutorialComplete();
    }

    if (type === 'step:after') {
      setStepIndex(index + 1);
    }
  };

  return (
    <Joyride
      steps={steps}
      run={runTutorial}
      continuous={true}
      showProgress={true}
      showSkipButton={true}
      stepIndex={stepIndex}
      callback={handleJoyrideCallback}
      styles={{
        options: {
          primaryColor: '#4facfe',
          backgroundColor: '#fff',
          textColor: '#333',
          overlayColor: 'rgba(0, 0, 0, 0.6)',
          spotlightShadow: '0 0 15px rgba(0, 0, 0, 0.5)',
          width: 400,
          zIndex: 10000,
        },
        tooltip: {
          fontSize: '14px',
          fontFamily: 'Arial, sans-serif',
        },
        tooltipTitle: {
          fontSize: '18px',
          fontWeight: 'bold',
          color: '#2a5298',
        },
        tooltipContent: {
          padding: '20px',
        },
        buttonNext: {
          backgroundColor: '#28a745',
        },
        buttonBack: {
          backgroundColor: '#6c757d',
        },
        buttonSkip: {
          backgroundColor: '#dc3545',
        },
        spotlight: {
          borderRadius: '8px',
        },
      }}
      locale={{
        back: 'Back',
        close: 'Close',
        last: 'Finish',
        next: 'Next',
        skip: 'Skip',
        open: 'Open dialog',
      }}
      floaterProps={{
        disableAnimation: true,
      }}
    />
  );
};

export default AppTutorial;