import { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { supabase, updateSpace, subscribeToSpace } from '@/lib/supabase';
import { 
  setCandidateInfo, 
  startInterview, 
  setCurrentAnswer, 
  updateTimer,
  setQuestionScore,
  completeInterview,
  pauseTimer,
  resumeTimer
} from '@/store/slices/interviewSlice';
import { setConnected, setConnectionError } from '@/store/slices/spaceSlice';
import { setError } from '@/store/slices/uiSlice';

export const useSupabaseSync = () => {
  const dispatch = useDispatch();
  const { spaceId, role, isConnected } = useSelector((state: RootState) => state.space);
  const interviewState = useSelector((state: RootState) => state.interview);

  const syncToSupabase = useCallback(async (data: any) => {
    if (!spaceId || !isConnected) return;

    try {
      await updateSpace(spaceId, data);
    } catch (error) {
      console.error('Failed to sync to Supabase:', error);
      dispatch(setError('Failed to sync data. Please check your connection.'));
    }
  }, [spaceId, isConnected, dispatch]);

  const handleSupabaseUpdate = useCallback((payload: any) => {
    if (!payload.new?.data) return;

    const newData = payload.new.data;
    
    // Update local state based on remote changes
    if (newData.candidateInfo && role === 'interviewer') {
      dispatch(setCandidateInfo(newData.candidateInfo));
    }

    if (newData.questions && newData.questions.length > 0) {
      if (role === 'interviewer' || (role === 'candidate' && !interviewState.isActive)) {
        dispatch(startInterview(newData.questions));
      }
    }

    if (newData.currentQuestionIndex !== undefined) {
      // Handle question progression
    }

    if (newData.timeRemaining !== undefined && role === 'interviewer') {
      // Update timer display for interviewer
    }

    if (newData.finalScore !== undefined && newData.summary) {
      dispatch(completeInterview({
        finalScore: newData.finalScore,
        summary: newData.summary
      }));
    }
  }, [dispatch, role, interviewState.isActive]);

  useEffect(() => {
    if (!spaceId) return;

    const channel = subscribeToSpace(spaceId, handleSupabaseUpdate);
    dispatch(setConnected(true));

    return () => {
      supabase.removeChannel(channel);
      dispatch(setConnected(false));
    };
  }, [spaceId, handleSupabaseUpdate, dispatch]);

  // Sync interview state changes to Supabase
  useEffect(() => {
    if (spaceId && isConnected && role === 'candidate') {
      const dataToSync = {
        candidateInfo: interviewState.candidateInfo,
        questions: interviewState.questions,
        currentQuestionIndex: interviewState.currentQuestionIndex,
        timeRemaining: interviewState.timeRemaining,
        isTimerRunning: interviewState.isTimerRunning,
        currentAnswer: interviewState.currentAnswer,
        finalScore: interviewState.finalScore,
        summary: interviewState.summary,
        completedAt: interviewState.completedAt,
        startedAt: interviewState.startedAt,
        isActive: interviewState.isActive,
      };

      syncToSupabase(dataToSync);
    }
  }, [
    interviewState,
    spaceId,
    isConnected,
    role,
    syncToSupabase
  ]);

  return { syncToSupabase };
};