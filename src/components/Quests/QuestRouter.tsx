import React from 'react';
import { ALL_QUESTS, getQuestById } from '../../data/realms';
import { useGameStore } from '../../state/useGameStore';
import { BugHunterStage } from './BugHunterStage';
import { CodeArenaStage } from './CodeArenaStage';
import { LessonStage } from './LessonStage';
import { ParsonsStage } from './ParsonsStage';
import { TraceLabStage } from './TraceLabStage';

export const QuestRouter: React.FC<{ questId: string }> = ({ questId }) => {
  const { closeQuest, openQuest } = useGameStore();
  const quest = getQuestById(questId);

  if (!quest) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm">Quest not found.</p>
        <button onClick={closeQuest} className="mt-3 text-xs underline cursor-pointer">
          Return to Campaign Map
        </button>
      </div>
    );
  }

  const idx = ALL_QUESTS.findIndex((q) => q.id === quest.id);
  const nextQuest = idx >= 0 && idx < ALL_QUESTS.length - 1 ? ALL_QUESTS[idx + 1] : undefined;
  const handleNext = nextQuest ? () => openQuest(nextQuest.id) : undefined;

  switch (quest.type) {
    case 'lesson':
      return <LessonStage key={quest.id} quest={quest} onBack={closeQuest} onNextQuest={handleNext} />;
    case 'parsons':
      return <ParsonsStage key={quest.id} quest={quest} onBack={closeQuest} onNextQuest={handleNext} />;
    case 'bughunt':
      return <BugHunterStage key={quest.id} quest={quest} onBack={closeQuest} onNextQuest={handleNext} />;
    case 'trace':
      return <TraceLabStage key={quest.id} quest={quest} onBack={closeQuest} onNextQuest={handleNext} />;
    case 'code':
      return <CodeArenaStage key={quest.id} quest={quest} onBack={closeQuest} onNextQuest={handleNext} />;
  }
};
