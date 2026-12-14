// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DriverReviewCountsProvider, useDriverReviewCounts } from "@/components/admin/driver-review-counts";

function Badge() {
  const { counts } = useDriverReviewCounts();
  return <p>{counts ? `badge ${counts.badge}` : "no counts"}</p>;
}

const fetchStub = vi.fn(
  (_url: string, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      setTimeout(() =>
        resolve(new Response(JSON.stringify({ badge: 2 }), { headers: { "Content-Type": "application/json" } })),
      );
    }),
);

describe("DriverReviewCountsProvider", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("still loads the counts when React mounts the effects twice", async () => {
    vi.stubGlobal("fetch", fetchStub);
    render(
      <StrictMode>
        <DriverReviewCountsProvider>
          <Badge />
        </DriverReviewCountsProvider>
      </StrictMode>,
    );
    expect(await screen.findByText("badge 2")).toBeTruthy();
  });
});
