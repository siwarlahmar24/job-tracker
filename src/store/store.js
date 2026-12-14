import { configureStore } from '@reduxjs/toolkit';
import candidaturesReducer from './candidaturesSlice';
import profileReducer from './profileSlice';

export const store = configureStore({
  reducer: {
    candidatures: candidaturesReducer,
    profile: profileReducer,
  },
});
