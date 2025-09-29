import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Question {
  id: string;
  text: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  timeLimit: number;
  answer?: string;
  score?: number;
  feedback?: string;
}

export interface InterviewState {
  isActive: boolean;
  candidateInfo: {
    name: string;
    email: string;
    phone: string;
    resumeText: string;
  };
  questions: Question[];
  currentQuestionIndex: number;
  timeRemaining: number;
  isTimerRunning: boolean;
  currentAnswer: string;
  finalScore?: number;
  summary?: string;
  completedAt?: string;
  startedAt?: string;
}

const initialState: InterviewState = {
  isActive: false,
  candidateInfo: {
    name: '',
    email: '',
    phone: '',
    resumeText: '',
  },
  questions: [],
  currentQuestionIndex: 0,
  timeRemaining: 0,
  isTimerRunning: false,
  currentAnswer: '',
};

const interviewSlice = createSlice({
  name: 'interview',
  initialState,
  reducers: {
    setCandidateInfo: (state, action: PayloadAction<Partial<InterviewState['candidateInfo']>>) => {
      state.candidateInfo = { ...state.candidateInfo, ...action.payload };
    },
    startInterview: (state, action: PayloadAction<Question[]>) => {
      state.isActive = true;
      state.questions = action.payload;
      state.currentQuestionIndex = 0;
      state.timeRemaining = action.payload[0]?.timeLimit || 20;
      state.isTimerRunning = true;
      state.startedAt = new Date().toISOString();
    },
    setCurrentAnswer: (state, action: PayloadAction<string>) => {
      state.currentAnswer = action.payload;
    },
    submitAnswer: (state) => {
      if (state.currentQuestionIndex < state.questions.length) {
        state.questions[state.currentQuestionIndex].answer = state.currentAnswer;
        state.currentAnswer = '';
        
        if (state.currentQuestionIndex < state.questions.length - 1) {
          state.currentQuestionIndex += 1;
          state.timeRemaining = state.questions[state.currentQuestionIndex].timeLimit;
          state.isTimerRunning = true;
        } else {
          state.isTimerRunning = false;
        }
      }
    },
    updateTimer: (state) => {
      if (state.timeRemaining > 0) {
        state.timeRemaining -= 1;
      } else if (state.isTimerRunning) {
        // Auto-submit when time runs out
        if (state.currentQuestionIndex < state.questions.length) {
          state.questions[state.currentQuestionIndex].answer = state.currentAnswer;
          state.currentAnswer = '';
          
          if (state.currentQuestionIndex < state.questions.length - 1) {
            state.currentQuestionIndex += 1;
            state.timeRemaining = state.questions[state.currentQuestionIndex].timeLimit;
          } else {
            state.isTimerRunning = false;
          }
        }
      }
    },
    setQuestionScore: (state, action: PayloadAction<{ index: number; score: number; feedback: string }>) => {
      const { index, score, feedback } = action.payload;
      if (state.questions[index]) {
        state.questions[index].score = score;
        state.questions[index].feedback = feedback;
      }
    },
    completeInterview: (state, action: PayloadAction<{ finalScore: number; summary: string }>) => {
      state.finalScore = action.payload.finalScore;
      state.summary = action.payload.summary;
      state.completedAt = new Date().toISOString();
      state.isActive = false;
      state.isTimerRunning = false;
    },
    resetInterview: (state) => {
      return initialState;
    },
    pauseTimer: (state) => {
      state.isTimerRunning = false;
    },
    resumeTimer: (state) => {
      state.isTimerRunning = true;
    },
  },
});

export const {
  setCandidateInfo,
  startInterview,
  setCurrentAnswer,
  submitAnswer,
  updateTimer,
  setQuestionScore,
  completeInterview,
  resetInterview,
  pauseTimer,
  resumeTimer,
} = interviewSlice.actions;

export default interviewSlice.reducer;