import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import interviewSlice from './slices/interviewSlice';
import candidateSlice from './slices/candidateSlice';
import uiSlice from './slices/uiSlice';
import spaceSlice from './slices/spaceSlice';

const persistConfig = {
  key: 'crisp-interview-app',
  storage,
  whitelist: ['interview', 'candidates', 'space']
};

const rootReducer = combineReducers({
  interview: interviewSlice,
  candidates: candidateSlice,
  ui: uiSlice,
  space: spaceSlice,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;