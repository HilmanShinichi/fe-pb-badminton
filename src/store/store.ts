import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import loadingReducer from "./loadingSlice";
import { loadingMiddleware } from "./loadingMiddleware";
import { baseApi } from "./baseApi";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    loading: loadingReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefault) =>
    getDefault({
      // The global retry queue carries endpoint args, which can include a
      // FormData upload. Those args must not trip the serializable check.
      serializableCheck: { ignoredActions: ["loading/requestFailed"] },
    }).concat(baseApi.middleware, loadingMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
