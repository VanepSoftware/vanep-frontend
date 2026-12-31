// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useJsonResource } from "@/lib/admin/use-json-resource";

const json = (value: unknown) => new Response(JSON.stringify(value), { status: 200 });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useJsonResource", () => {
  it("reads with GET when there is no body", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    const view = renderHook(() => useJsonResource("/api/thing"));

    await waitFor(() => expect(view.result.current.state).toEqual({ status: "ready", data: { ok: true } }));
    expect(fetchMock.mock.calls[0][1]?.method).toBeUndefined();
    expect(fetchMock.mock.calls[0][1]?.body).toBeUndefined();
  });

  it("posts the body and reads again only when it changes", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => json(JSON.parse(String(init?.body))));
    vi.stubGlobal("fetch", fetchMock);

    const view = renderHook(({ q }) => useJsonResource("/api/search", JSON.stringify({ q })), {
      initialProps: { q: "ana" },
    });
    await waitFor(() => expect(view.result.current.latest).toEqual({ q: "ana" }));

    view.rerender({ q: "ana" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    view.rerender({ q: "bia" });
    expect(view.result.current.state.status).toBe("loading");
    expect(view.result.current.latest).toBeNull();
    await waitFor(() => expect(view.result.current.latest).toEqual({ q: "bia" }));
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "POST", body: '{"q":"bia"}' });
  });

  it("keeps the last data while it reloads and does nothing without a url", async () => {
    const fetchMock = vi.fn(async () => json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    const idle = renderHook(() => useJsonResource(null));
    expect(idle.result.current.state.status).toBe("loading");
    expect(fetchMock).not.toHaveBeenCalled();

    const view = renderHook(() => useJsonResource("/api/thing"));
    await waitFor(() => expect(view.result.current.state.status).toBe("ready"));
    act(() => view.result.current.reload());
    expect(view.result.current.state.status).toBe("loading");
    expect(view.result.current.latest).toEqual({ ok: true });
    await waitFor(() => expect(view.result.current.state.status).toBe("ready"));
  });
});
