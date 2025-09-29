import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  activeTab: 'interviewee' | 'interviewer';
  showWelcomeModal: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: UIState = {
  activeTab: 'interviewee',
  showWelcomeModal: false,
  isLoading: false,
  error: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActiveTab: (state, action: PayloadAction<UIState['activeTab']>) => {
      state.activeTab = action.payload;
    },
    setShowWelcomeModal: (state, action: PayloadAction<boolean>) => {
      state.showWelcomeModal = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const {
  setActiveTab,
  setShowWelcomeModal,
  setLoading,
  setError,
} = uiSlice.actions;

export default uiSlice.reducer;