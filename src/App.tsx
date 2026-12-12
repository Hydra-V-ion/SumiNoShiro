import React from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { SumiAtmosphere } from './components/Art/SumiAtmosphere';
import { HeaderBar } from './components/HeaderBar';
import { SanctuaryView } from './components/Sanctuary/SanctuaryView';
import { ExpeditionView } from './components/Expedition/ExpeditionView';
import { TutorialOverlay } from './components/TutorialOverlay';
import { GuideModal } from './components/GuideModal';

const GameShell: React.FC = () => {
  const { mode, uiScale } = useGame();

  return (
    <div
      className="h-screen w-screen overflow-hidden washi-bg text-[#161616] flex flex-col"
      style={
        uiScale === 115
          ? { zoom: 1.15, width: '86.9565vw', height: '86.9565vh' }
          : undefined
      }
    >
      <SumiAtmosphere />
      <HeaderBar />
      <main className="flex-1 min-h-0 w-full px-3 sm:px-5 py-2 relative z-10 overflow-hidden">
        {mode === 'sanctuary' ? <SanctuaryView /> : <ExpeditionView />}
      </main>
    </div>
  );
};

export function App() {
  return (
    <GameProvider>
      <GameShell />
      <TutorialOverlay />
      <GuideModal />
    </GameProvider>
  );
}

export default App;
