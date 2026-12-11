import { isFulfilled, isPending, isRejected, type Middleware } from "@reduxjs/toolkit";
import { baseApi } from "./baseApi";
import { requestFailed, requestFinished, requestStarted } from "./loadingSlice";

interface RequestArg {
  endpointName: string;
  originalArgs: unknown;
  queryCacheKey?: string;
  type: "query" | "mutation";
}

interface RequestMeta {
  arg?: RequestArg;
  requestId?: string;
  condition?: boolean;
}

// Requests whose start has been counted and whose finish must decrement once.
// Keyed by RTK Query's request id so a condition-rejected (never-run) request
// can never unbalance the counter.
const trackedRequests = new Set<string>();

const metaOf = (action: unknown): RequestMeta | undefined => (action as { meta?: RequestMeta }).meta;
const payloadOf = (action: unknown): { status?: number } | undefined =>
  (action as { payload?: { status?: number } }).payload;
const typeOf = (action: unknown): string => {
  const type = (action as { type?: unknown }).type;
  return typeof type === "string" ? type : "";
};

// Mutations that already show their own loading UI. Counting them here too
// stacked the global spinner on top of the Match Maker generation progress
// modal, so the user saw two loading modals for one draw.
const SELF_LOADING_MUTATIONS = new Set(["generateMatches"]);

// Only first loads and user-initiated mutations are blocking. A query that
// already holds data is a background refetch (polling, tag invalidation, or a
// manual refresh) and must not blank the screen underneath the user.
function isBlocking(arg: RequestArg, state: unknown): boolean {
  if (arg.type === "mutation") return !SELF_LOADING_MUTATIONS.has(arg.endpointName);
  if (!arg.queryCacheKey) return true;
  const apiState = (state as { [key: string]: unknown } | undefined)?.[baseApi.reducerPath] as
    | { queries?: Record<string, { data?: unknown } | undefined> }
    | undefined;
  const entry = apiState?.queries?.[arg.queryCacheKey];
  return !entry || entry.data === undefined;
}

export const loadingMiddleware: Middleware = (middlewareApi) => (next) => (action) => {
  if (!isPending(action) && !isFulfilled(action) && !isRejected(action)) return next(action);
  if (!typeOf(action).startsWith(`${baseApi.reducerPath}/`)) return next(action);

  const meta = metaOf(action);
  const arg = meta?.arg;
  const requestId = meta?.requestId;

  if (isPending(action)) {
    if (arg && requestId && isBlocking(arg, middlewareApi.getState())) {
      trackedRequests.add(requestId);
      middlewareApi.dispatch(requestStarted());
    }
    return next(action);
  }

  if (requestId && trackedRequests.delete(requestId)) {
    middlewareApi.dispatch(requestFinished());
  }

  if (isRejected(action) && arg && !meta?.condition) {
    if (payloadOf(action)?.status === 500) {
      middlewareApi.dispatch(
        requestFailed({
          key: arg.queryCacheKey ?? `${arg.endpointName}:${requestId}`,
          endpointName: arg.endpointName,
          originalArgs: arg.originalArgs,
        }),
      );
    }
  }

  return next(action);
};
