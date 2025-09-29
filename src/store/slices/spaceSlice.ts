import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface SpaceState {
  spaceId: string | null;
  role: 'candidate' | 'interviewer' | null;
  isConnected: boolean;
  connectionError: string | null;
}

const initialState: SpaceState = {
  spaceId: null,
  role: null,
  isConnected: false,
  connectionError: null,
};

const spaceSlice = createSlice({
  name: 'space',
  initialState,
  reducers: {
    setSpace: (state, action: PayloadAction<{ spaceId: string; role: 'candidate' | 'interviewer' }>) => {
      state.spaceId = action.payload.spaceId;
      state.role = action.payload.role;
    },
    setConnected: (state, action: PayloadAction<boolean>) => {
      state.isConnected = action.payload;
    },
    setConnectionError: (state, action: PayloadAction<string | null>) => {
      state.connectionError = action.payload;
    },
    clearSpace: (state) => {
      state.spaceId = null;
      state.role = null;
      state.isConnected = false;
      state.connectionError = null;
    },
  },
});

export const {
  setSpace,
  setConnected,
  setConnectionError,
  clearSpace,
} = spaceSlice.actions;

export default spaceSlice.reducer;