"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getVersion, subscribe } from "@/lib/api/store";
import { useToast } from "@/components/shared/Toast";

export interface QueryState<T> {
  data: T | undefined;
  error: Error | undefined;
  /** True only on the first load, so refreshes don't flash skeletons. */
  loading: boolean;
  refreshing: boolean;
  refetch: () => void;
}

/**
 * Minimal data hook. Re-runs when deps change or when any mutation is
 * committed to the demo store, so all portals stay in sync.
 * Swap for TanStack Query or SWR when a real API exists.
 */
export function useQuery<T>(fetcher: () => Promise<T>, deps: readonly unknown[] = []): QueryState<T> {
  const storeVersion = useSyncExternalStore(subscribe, getVersion, () => 0);
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<{ data?: T; error?: Error; pending: boolean }>({ pending: true });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, pending: true }));
    fetcherRef
      .current()
      .then((data) => {
        if (!cancelled) setState({ data, pending: false });
      })
      .catch((error: Error) => {
        if (!cancelled) setState((s) => ({ data: s.data, error, pending: false }));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeVersion, nonce, ...deps]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  return {
    data: state.data,
    error: state.error,
    loading: state.pending && state.data === undefined,
    refreshing: state.pending && state.data !== undefined,
    refetch,
  };
}

/** Runs a write. Resolves to the result, or undefined on failure (an error toast is shown). */
export function useMutation<A extends unknown[], R>(fn: (...args: A) => Promise<R>, { silent = false } = {}) {
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Error | undefined>();
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async (...args: A): Promise<R | undefined> => {
    setPending(true);
    setError(undefined);
    try {
      return await fnRef.current(...args);
    } catch (e) {
      setError(e as Error);
      if (!silent) toast.show({ title: "That didn't save", body: (e as Error).message, tone: "error" });
      return undefined;
    } finally {
      setPending(false);
    }
  }, [silent, toast]);

  return { run, pending, error, reset: () => setError(undefined) };
}
