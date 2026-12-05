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

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return reduced;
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
  const reducedMotion = usePrefersReducedMotion();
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/55 p-4"
        >
          <div className="isolate flex flex-col items-center gap-3 rounded-2xl bg-ink px-7 py-6 shadow-card">
            <video
              aria-hidden="true"
              className="h-20 w-20 mix-blend-screen"
              src="/loading.webm"
              width={150}
              height={150}
              autoPlay={!reducedMotion}
              loop
              muted
              playsInline
            />
            <p className="text-sm font-semibold text-white">{t("common.globalLoading")}</p>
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
