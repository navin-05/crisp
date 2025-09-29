import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { InterviewState } from './interviewSlice';

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  resumeText: string;
  finalScore: number;
  summary: string;
  questions: InterviewState['questions'];
  completedAt: string;
  startedAt: string;
}

interface CandidateState {
  candidates: Candidate[];
  searchTerm: string;
  sortBy: 'score' | 'name' | 'date';
  sortOrder: 'asc' | 'desc';
}

const initialState: CandidateState = {
  candidates: [],
  searchTerm: '',
  sortBy: 'score',
  sortOrder: 'desc',
};

const candidateSlice = createSlice({
  name: 'candidates',
  initialState,
  reducers: {
    addCandidate: (state, action: PayloadAction<Candidate>) => {
      state.candidates.push(action.payload);
    },
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload;
    },
    setSortBy: (state, action: PayloadAction<CandidateState['sortBy']>) => {
      state.sortBy = action.payload;
    },
    setSortOrder: (state, action: PayloadAction<CandidateState['sortOrder']>) => {
      state.sortOrder = action.payload;
    },
  },
});

export const {
  addCandidate,
  setSearchTerm,
  setSortBy,
  setSortOrder,
} = candidateSlice.actions;

export default candidateSlice.reducer;