import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// A request the global retry popup can re-issue. Queries keep the RTK Query
// cache key; mutations have no cache key, so they fall back to their request id.
export interface FailedRequest {
  key: string;
  endpointName: string;
  originalArgs: unknown;
}

export interface LoadingState {
  // In-flight requests that count as blocking. Background polling refetches are
  // excluded in the middleware, so a poll never removes content from the page.
  active: number;
  failures: FailedRequest[];
}

const initialState: LoadingState = { active: 0, failures: [] };

const loadingSlice = createSlice({
  name: "loading",
  initialState,
  reducers: {
    requestStarted(state) {
      state.active += 1;
    },
    requestFinished(state) {
      state.active = Math.max(0, state.active - 1);
    },
    requestFailed(state, action: PayloadAction<FailedRequest>) {
      if (!state.failures.some((f) => f.key === action.payload.key)) {
        state.failures.push(action.payload);
      }
    },
    failuresCleared(state) {
      state.failures = [];
    },
  },
});

export const { requestStarted, requestFinished, requestFailed, failuresCleared } = loadingSlice.actions;
export default loadingSlice.reducer;

export const selectActiveRequests = (state: { loading: LoadingState }) => state.loading.active;
export const selectFailedRequests = (state: { loading: LoadingState }) => state.loading.failures;
