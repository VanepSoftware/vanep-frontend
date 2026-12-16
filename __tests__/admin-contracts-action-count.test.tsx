// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContractActionCountProvider, useContractActionCount } from "@/components/admin/contract-action-count";

function Count() {
  const { count } = useContractActionCount();
  return <p>{count.status === "ready" ? `count ${count.count}` : count.status}</p>;
}

function fetchStub(totalElements: number) {
  return vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        setTimeout(() => {
          const body = { content: [], number: 0, totalPages: totalElements, totalElements };
          resolve(new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } }));
        });
      }),
  );
}

describe("ContractActionCountProvider", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("still loads the count when React mounts the effects twice", async () => {
    vi.stubGlobal("fetch", fetchStub(3));
    render(
      <StrictMode>
        <ContractActionCountProvider>
          <Count />
        </ContractActionCountProvider>
      </StrictMode>,
    );
    expect(await screen.findByText("count 3")).toBeTruthy();
  });
});
