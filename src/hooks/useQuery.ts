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
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // One key per request (deps are primitives: ids, filters, search text).
  // The result is "pending" until a response for this exact key is stored.
  const request = JSON.stringify([storeVersion, nonce, ...deps]);
  const [state, setState] = useState<{ data?: T; error?: Error; for?: string }>({});

  useEffect(() => {
    let cancelled = false;
    fetcherRef
      .current()
      .then((data) => {
        if (!cancelled) setState({ data, for: request });
      })
      .catch((error: Error) => {
        if (!cancelled) setState((s) => ({ data: s.data, error, for: request }));
      });
    return () => {
      cancelled = true;
    };
  }, [request]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  const pending = state.for !== request;
  return {
    data: state.data,
    error: pending ? undefined : state.error,
    loading: pending && state.data === undefined,
    refreshing: pending && state.data !== undefined,
    refetch,
  };
}

/** Runs a write. Resolves to the result, or undefined on failure (an error toast is shown). */
export function useMutation<A extends unknown[], R>(fn: (...args: A) => Promise<R>, { silent = false } = {}) {
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Error | undefined>();
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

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
