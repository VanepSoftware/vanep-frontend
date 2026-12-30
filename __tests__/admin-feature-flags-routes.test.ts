import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/api", () => ({
  proxyApiRequest: vi.fn(async () => NextResponse.json({ ok: true })),
}));

import { GET as listFlags } from "@/app/api/admin/feature-flags/route";
import { PUT as updateFlag } from "@/app/api/admin/feature-flags/[name]/route";
import { GET as getUser } from "@/app/api/admin/users/[token]/route";
import { POST as searchUsers } from "@/app/api/admin/users/search/route";
import { proxyApiRequest } from "@/lib/server/api";

const proxyMock = vi.mocked(proxyApiRequest);
const BASE = "http://localhost:3000/api/admin";

describe("admin feature flags routes", () => {
  beforeEach(() => proxyMock.mockClear());

  it("proxies the settings listing", async () => {
    const req = new NextRequest(`${BASE}/feature-flags`);
    await listFlags(req);
    expect(proxyMock).toHaveBeenCalledWith(req, "/api/feature-flags/settings");
  });

  it("proxies an update, with the name encoded and the body untouched", async () => {
    const body = JSON.stringify({ enabled: true, percentage: 25 });
    const req = new NextRequest(`${BASE}/feature-flags/A%2FB`, { method: "PUT", body });
    await updateFlag(req, { params: Promise.resolve({ name: "A/B" }) });
    expect(proxyMock).toHaveBeenCalledWith(req, "/api/feature-flags/settings/A%2FB", { method: "PUT", body });
  });

  it("searches users by POST, so a CPF never reaches the URL", async () => {
    const body = JSON.stringify({ page: 0, size: 8, q: "ana" });
    const req = new NextRequest(`${BASE}/users/search`, { method: "POST", body });
    await searchUsers(req);
    expect(proxyMock).toHaveBeenCalledWith(req, "/api/users/search", { method: "POST", body });
  });

  it("proxies one user", async () => {
    const req = new NextRequest(`${BASE}/users/abc`);
    await getUser(req, { params: Promise.resolve({ token: "abc" }) });
    expect(proxyMock).toHaveBeenCalledWith(req, "/api/users/abc");
  });
});
