import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RootState } from '@/store';
import { setShowWelcomeModal } from '@/store/slices/uiSlice';
import { resumeTimer, resetInterview } from '@/store/slices/interviewSlice';
import { Clock, User } from 'lucide-react';

export const WelcomeBackModal: React.FC = () => {
  const dispatch = useDispatch();
  const { showWelcomeModal } = useSelector((state: RootState) => state.ui);
  const { candidateInfo, currentQuestionIndex, questions } = useSelector((state: RootState) => state.interview);

  const handleResume = () => {
    dispatch(resumeTimer());
    dispatch(setShowWelcomeModal(false));
  };

  const handleStartOver = () => {
    dispatch(resetInterview());
    dispatch(setShowWelcomeModal(false));
  };

  return (
    <Dialog open={showWelcomeModal} onOpenChange={(open) => dispatch(setShowWelcomeModal(open))}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Welcome Back!
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-muted-foreground">
            You have an unfinished interview session for <strong>{candidateInfo.name}</strong>.
          </p>
          <div className="bg-muted p-3 rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              Progress: Question {currentQuestionIndex + 1} of {questions.length}
            </div>
            <p className="text-sm text-muted-foreground">
              Would you like to continue where you left off or start a new interview?
            </p>
          </div>
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={handleStartOver}>
            Start New Interview
          </Button>
          <Button onClick={handleResume}>
            Resume Interview
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};