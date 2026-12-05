"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { NEEDS_ACTION_COUNT_URL } from "@/lib/admin/contracts/urls";
import { fetchJson, isAbortError } from "@/lib/admin/fetch-json";
import { parseSpringPage } from "@/lib/admin/spring-page";

/** Abaixo disso, `ensureFresh` não pede de novo. */
const FRESH_FOR_MS = 15_000;

export type ContractActionCount =
  | { status: "loading" }
  /** Sem permissão ou fora do ar: o menu fica sem número, e a lista abre sem o atalho. */
  | { status: "unavailable" }
  | { status: "ready"; count: number };

type CountState = {
  count: ContractActionCount;
  /** Lê de novo agora. Para depois de uma ação na página do contrato. */
  refresh: () => void;
  /** Lê de novo só se a última leitura é mais velha que alguns segundos. */
  ensureFresh: () => void;
};

const CountContext = createContext<CountState>({
  count: { status: "unavailable" },
  refresh: () => {},
  ensureFresh: () => {},
});

/**
 * Quantos contratos estão em "Precisam de ação" (design D7), uma leitura para o
 * painel todo: o menu, a abertura da lista e a opção do painel de filtros usam a mesma.
 */
export function ContractActionCountProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState<ContractActionCount>({ status: "loading" });
  const inFlight = useRef<AbortController | null>(null);
  const requestedAt = useRef(0);

  const refresh = useCallback(() => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    requestedAt.current = Date.now();
    fetchJson<unknown>(NEEDS_ACTION_COUNT_URL, { signal: controller.signal })
      .then((data) => setCount({ status: "ready", count: parseSpringPage(data).totalElements }))
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setCount({ status: "unavailable" });
      });
  }, []);

  const ensureFresh = useCallback(() => {
    if (Date.now() - requestedAt.current >= FRESH_FOR_MS) refresh();
  }, [refresh]);

  useEffect(() => {
    ensureFresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") ensureFresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      inFlight.current?.abort();
    };
  }, [ensureFresh]);

  const value = useMemo(() => ({ count, refresh, ensureFresh }), [count, refresh, ensureFresh]);
  return <CountContext.Provider value={value}>{children}</CountContext.Provider>;
}

export function useContractActionCount(): CountState {
  return useContext(CountContext);
}
