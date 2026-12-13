import React from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { SumiAtmosphere } from './components/Art/SumiAtmosphere';
import { HeaderBar } from './components/HeaderBar';
import { SanctuaryView } from './components/Sanctuary/SanctuaryView';
import { ExpeditionView } from './components/Expedition/ExpeditionView';
import { TutorialOverlay } from './components/TutorialOverlay';
import { GuideModal } from './components/GuideModal';
import { HeroesModal } from './components/Heroes/HeroesModal';
import { EndgameModal } from './components/Endgame/EndgameModal';

const GameShell: React.FC = () => {
  const { mode, uiScale } = useGame();

  return (
    <div
      className="h-dvh w-screen overflow-hidden washi-bg text-[#161616] flex flex-col"
      style={
        uiScale === 115
          ? { zoom: 1.15, width: '86.9565vw', height: '86.9565dvh' }
          : undefined
      }
    >
      <SumiAtmosphere />
      <HeaderBar />
      <main className="flex-1 min-h-0 w-full px-2 sm:px-5 py-1.5 sm:py-2 relative z-10 overflow-hidden">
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
      <HeroesModal />
      <EndgameModal />
    </GameProvider>
  );
}

export default App;
