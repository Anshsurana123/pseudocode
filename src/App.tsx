import React from 'react';
import { CampaignMap } from './components/Campaign/CampaignMap';
import { AppShell } from './components/Layout/AppShell';
import { CodexReference } from './components/Modes/CodexReference';
import { ExamSimulator } from './components/Modes/ExamSimulator';
import { FlashcardVault } from './components/Modes/FlashcardVault';
import { SandboxLab } from './components/Modes/SandboxLab';
import { SpeedBlitz } from './components/Modes/SpeedBlitz';
import { QuestRouter } from './components/Quests/QuestRouter';
import { GameProvider, useGameStore } from './state/useGameStore';

const MainContent: React.FC = () => {
  const { activeTab, activeQuestId } = useGameStore();

  if (activeTab === 'map' && activeQuestId) {
    return <QuestRouter questId={activeQuestId} />;
  }

  switch (activeTab) {
    case 'map':
      return <CampaignMap />;
    case 'blitz':
      return <SpeedBlitz />;
    case 'flashcards':
      return <FlashcardVault />;
    case 'exam':
      return <ExamSimulator />;
    case 'codex':
      return <CodexReference />;
    case 'lab':
      return <SandboxLab />;
  }
};

export const App: React.FC = () => {
  return (
    <GameProvider>
      <AppShell>
        <MainContent />
      </AppShell>
    </GameProvider>
  );
};

export default App;
