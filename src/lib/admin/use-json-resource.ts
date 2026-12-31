"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchJson, isAbortError } from "@/lib/admin/fetch-json";

export type ResourceState<T> =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "ready"; data: T };

type Settled<T> = { request: string; nonce: number; state: ResourceState<T> };

export type JsonResource<T> = {
  /** O estado da leitura atual: carregando enquanto a URL ou o `reload` não respondeu. */
  state: ResourceState<T>;
  /**
   * O último dado bom desta mesma URL, para a tela não piscar num `reload`
   * (depois de uma decisão). Nunca é o dado de outra URL.
   */
  latest: T | null;
  reload: () => void;
};

/**
 * Lê um JSON do admin, por `GET` ou, com um corpo, por `POST`. O carregamento é derivado da URL pedida, não de um
 * `setState` no efeito, e uma resposta atrasada de outra URL é descartada.
 */
export function useJsonResource<T>(url: string | null, body?: string): JsonResource<T> {
  const request = url == null ? null : JSON.stringify([url, body ?? null]);
  const [nonce, setNonce] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [latest, setLatest] = useState<{ request: string; data: T } | null>(null);

  useEffect(() => {
    if (request == null) return;
    const [target, payload] = JSON.parse(request) as [string, string | null];
    const controller = new AbortController();
    const send = payload == null ? {} : { method: "POST", body: payload };
    fetchJson<T>(target, { ...send, signal: controller.signal })
      .then((data) => {
        setSettled({ request, nonce, state: { status: "ready", data } });
        setLatest({ request, data });
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setSettled({ request, nonce, state: { status: "error", error } });
      });
    return () => controller.abort();
  }, [request, nonce]);

  const reload = useCallback(() => setNonce((current) => current + 1), []);

  const current = settled && settled.request === request && settled.nonce === nonce;
  return {
    state: current ? settled.state : { status: "loading" },
    latest: latest && latest.request === request ? latest.data : null,
    reload,
  };
}
