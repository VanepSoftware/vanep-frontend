// @vitest-environment happy-dom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { usePolling } from "@/lib/admin/use-polling";

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("usePolling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility("visible");
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("ticks on the interval only while active", () => {
    const onTick = vi.fn();
    const { rerender } = renderHook(({ active }) => usePolling(active, onTick, 5_000), {
      initialProps: { active: true },
    });
    vi.advanceTimersByTime(10_000);
    expect(onTick).toHaveBeenCalledTimes(2);

    rerender({ active: false });
    vi.advanceTimersByTime(10_000);
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it("stops with the tab hidden and reads at once when it comes back", () => {
    const onTick = vi.fn();
    renderHook(() => usePolling(true, onTick, 5_000));
    setVisibility("hidden");
    vi.advanceTimersByTime(20_000);
    expect(onTick).not.toHaveBeenCalled();

    setVisibility("visible");
    expect(onTick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5_000);
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it("does not start while the tab is hidden", () => {
    setVisibility("hidden");
    const onTick = vi.fn();
    renderHook(() => usePolling(true, onTick, 5_000));
    vi.advanceTimersByTime(10_000);
    expect(onTick).not.toHaveBeenCalled();
  });

  it("always calls the latest callback", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onTick }) => usePolling(true, onTick, 5_000), {
      initialProps: { onTick: first },
    });
    rerender({ onTick: second });
    vi.advanceTimersByTime(5_000);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
