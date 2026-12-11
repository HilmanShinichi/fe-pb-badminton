import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useI18n } from "../../../i18n";
import { api } from "../../../store/services";
import { failuresCleared, selectActiveRequests, selectFailedRequests } from "../../../store/loadingSlice";
import type { AppDispatch, RootState } from "../../../store/store";
import { Btn } from "../../atoms/Button";

// A brief request should not flash a scrim, but once the scrim is up it stays
// long enough to read instead of blinking out.
const SHOW_DELAY_MS = 180;
const MIN_VISIBLE_MS = 450;

function useDelayedFlag(on: boolean): boolean {
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (on) {
      if (visible) return;
      const timer = window.setTimeout(() => {
        shownAt.current = Date.now();
        setVisible(true);
      }, SHOW_DELAY_MS);
      return () => window.clearTimeout(timer);
    }
    if (!visible) return;
    const remaining = Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAt.current));
    const timer = window.setTimeout(() => setVisible(false), remaining);
    return () => window.clearTimeout(timer);
  }, [on, visible]);

  return visible;
}

// Inline SVG instead of the webm asset: it paints on the first frame even on a
// slow connection, stays crisp at any size, and the arc + color cycle match
// the original loading.webm. CSS (index.css) drives the spin and hue.
function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" className="global-loader h-28 w-28 shrink-0">
      <circle
        cx="50"
        cy="50"
        r="42"
        stroke="#71e0dd"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray="72 192"
        transform="rotate(-90 50 50)"
      />
    </svg>
  );
}

type InitiateFn = (
  arg: unknown,
  options?: { forceRefetch?: boolean; subscribe?: boolean },
) => Parameters<AppDispatch>[0];

export function GlobalLoading() {
  const { t } = useI18n();
  const dispatch = useDispatch<AppDispatch>();
  const active = useSelector((state: RootState) => selectActiveRequests(state));
  const failures = useSelector((state: RootState) => selectFailedRequests(state));
  const loaderVisible = useDelayedFlag(active > 0) && failures.length === 0;

  useEffect(() => {
    if (failures.length === 0) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") dispatch(failuresCleared());
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [failures.length, dispatch]);

  function retry() {
    const endpoints = api.endpoints as unknown as Record<string, { initiate: InitiateFn }>;
    for (const failure of failures) {
      // forceRefetch makes RTK Query re-run a query that still holds an error,
      // rather than reusing the failed cache entry.
      dispatch(endpoints[failure.endpointName].initiate(failure.originalArgs, { forceRefetch: true, subscribe: false }));
    }
    dispatch(failuresCleared());
  }

  return (
    <>
      {loaderVisible && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white/60 backdrop-blur-sm p-4"
        >
          <div className="isolate flex w-80 max-w-[85vw] flex-col items-center gap-5 rounded-2xl border border-line bg-white px-6 py-9 shadow-card">
            <Spinner />
            <p className="text-base font-semibold text-ink">
              {t("common.globalLoading")}
              <span className="loading-dots" aria-hidden="true">
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </p>
          </div>
        </div>
      )}

      {failures.length > 0 && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="global-retry-title"
          aria-describedby="global-retry-body"
          className="fixed inset-0 z-[110] flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label={t("common.close")}
            className="absolute inset-0 bg-ink/55"
            onClick={() => dispatch(failuresCleared())}
          />
          <div className="relative w-full max-w-sm rounded-xl border border-line bg-white p-5 shadow-card">
            <h2 id="global-retry-title" className="text-base font-bold text-ink">
              {t("common.retryTitle")}
            </h2>
            <p id="global-retry-body" className="mt-2 text-sm text-ink-soft">
              {t("common.retryBody")}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Btn variant="plain" onClick={() => dispatch(failuresCleared())}>
                {t("common.close")}
              </Btn>
              <Btn variant="primary" autoFocus onClick={retry}>
                {t("common.retry")}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </>
  );
}