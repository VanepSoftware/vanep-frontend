"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { problemMessage } from "@/lib/admin/api-problem";
import { ApiProblemError, fetchJson, isAbortError } from "@/lib/admin/fetch-json";

type Snapshot<T> = {
  key: string;
  data: T | null;
  error: string | null;
};

export function useAdminQuery<T>(url: string, errorMessage: string) {
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot<T> | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const key = JSON.stringify([url, revision]);

  const reload = useCallback(() => {
    // Invalidate an in-flight response immediately, including repeated clicks.
    controllerRef.current?.abort();
    setRevision((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    void fetchJson<T>(url, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setSnapshot({ key, data, error: null });
      },
      (error: unknown) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          const message =
            error instanceof ApiProblemError
              ? problemMessage(error.problem, undefined, errorMessage)
              : errorMessage;
          setSnapshot({ key, data: null, error: message });
        }
      },
    );
    return () => controller.abort();
  }, [url, key, errorMessage]);

  const current = snapshot?.key === key ? snapshot : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: current === null,
    reload,
  };
}
