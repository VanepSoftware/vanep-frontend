// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NextRequest, NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/clients" }));
vi.mock("@/lib/server/api", () => ({ proxyApiRequest: vi.fn(async () => NextResponse.json({ ok: true })) }));

import { ContractMenu } from "@/app/(routes)/admin/contracts/[token]/_components/contract-menu";
import { DriverDecision } from "@/app/(routes)/admin/drivers/[token]/_components/driver-decision";
import { ReviewAllLink } from "@/app/(routes)/admin/drivers/[token]/_components/requirement-actions";
import { ReviewPanel } from "@/app/(routes)/admin/drivers/[token]/review/_components/review-panel";
import Clients from "@/app/(routes)/admin/clients/page";
import FeatureFlagsPage from "@/app/(routes)/admin/feature-flags/page";
import { GET as getMe } from "@/app/api/admin/me/route";
import { AdminNav, AdminNavCompact } from "@/components/admin-nav";
import { AdminPermissionsProvider, useCan } from "@/components/admin/admin-permissions";
import { findSubmission } from "@/lib/admin/driver-compliance/review";
import { ADMIN_ME_URL, isAllowed, parsePermissions } from "@/lib/admin/permissions";
import { proxyApiRequest } from "@/lib/server/api";

import { contract } from "./fixtures/contracts";
import { cnhSubmission, detail, requirement } from "./fixtures/driver-compliance";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const CLIENT = { token: "c1", name: "Ana Souza", email: "ana@exemplo.com", photo: null, rating: null, active: true, createdAt: null };
const FLAG = { name: "DRIVER_CHAT", enabled: true, percentage: null, userTokens: [] };

/** A resposta de `/api/admin/me`; as outras rotas devolvem um registro. */
function stubMe(me: () => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === ADMIN_ME_URL) return me();
      if (url === "/api/admin/feature-flags") return json([FLAG]);
      return json({ content: [CLIENT], number: 0, totalPages: 1, totalElements: 1 });
    }),
  );
}

function Loaded() {
  return useCan()("list_clients") ? null : <p>permissions loaded</p>;
}

/** Renderiza com só estas permissões e espera a leitura terminar. */
async function renderWith(permissions: string[], ui: React.ReactNode) {
  stubMe(() => json({ permissions }));
  render(
    <AdminPermissionsProvider>
      <Loaded />
      {ui}
    </AdminPermissionsProvider>,
  );
  await screen.findByText("permissions loaded");
}

const links = () => screen.queryAllByRole("link").map((link) => link.textContent);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("permissions", () => {
  it("reads the list and treats an answer without it as unknown", () => {
    expect(parsePermissions({ permissions: ["list_clients"] })).toEqual(new Set(["list_clients"]));
    expect(parsePermissions({ name: "Ana" })).toBeNull();
    expect(parsePermissions(null)).toBeNull();
  });

  it("allows everything while unknown, and only the listed ones after that", () => {
    expect(isAllowed(null, "delete_client")).toBe(true);
    expect(isAllowed(new Set(["list_clients"]), "list_clients")).toBe(true);
    expect(isAllowed(new Set(["list_clients"]), "delete_client")).toBe(false);
  });

  it("proxies the signed-in person", async () => {
    const req = new NextRequest("http://localhost:3000/api/admin/me");
    await getMe(req);
    expect(vi.mocked(proxyApiRequest)).toHaveBeenCalledWith(req, "/api/user/me");
  });
});

describe("AdminNav", () => {
  it("shows only what the person can open, without empty groups", async () => {
    await renderWith(["approve_driver"], <AdminNav />);
    expect(links()).toEqual(["Motoristas"]);
    expect(screen.queryByText("Sistema")).toBeNull();
  });

  it("filters the compact version too", async () => {
    await renderWith(["list_contracts", "list_feature_flags"], <AdminNavCompact />);
    expect(links()).toEqual(["Contratos", "Feature flags"]);
  });

  it("no longer links to roles and permissions, and shows the rest when the read fails", async () => {
    stubMe(() => json({ code: "internal" }, 500));
    render(
      <AdminPermissionsProvider>
        <AdminNav />
      </AdminPermissionsProvider>,
    );
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(links()).toEqual(["Clientes", "Motoristas", "Contratos", "Feature flags"]);
  });
});

describe("actions without the permission", () => {
  it("leaves only the reading of a client", async () => {
    await renderWith([], <Clients />);
    await screen.findByText("Ana Souza");
    expect(screen.getByRole("button", { name: "Ver" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
  });

  it("makes the feature flags read-only", async () => {
    await renderWith([], <FeatureFlagsPage />);
    const table = within(await screen.findByRole("table"));
    expect((table.getByRole("switch") as HTMLButtonElement).disabled).toBe(true);
    expect(table.queryByRole("button", { name: "Editar DRIVER_CHAT" })).toBeNull();
  });

  it("filters the contract menu by the permission of each action", async () => {
    await renderWith(["update_contract"], <ContractMenu contract={contract()} onAction={vi.fn()} onCopy={vi.fn()} />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Mais ações" }), { key: "ArrowDown" });
    const items = await screen.findAllByRole("menuitem");
    expect(items).toHaveLength(2);
    expect(items[1].textContent).toContain("Cancelar contrato");
  });

  it("hides the decision on the registration and on the documents", async () => {
    const submission = cnhSubmission({ status: "PENDING" });
    const data = detail({
      driverRequirements: [requirement("DRIVER_LICENSE", { state: "PENDING", current: submission })],
      vehicles: [],
      reviewQueue: [{ kind: "DRIVER_CNH", token: submission.token, requirement: "DRIVER_LICENSE", vehicleToken: null }],
    });
    const underReview = { ...data, driver: { ...data.driver, approvalStatus: "UNDER_REVIEW" as const } };
    const found = findSubmission(data, "DRIVER_CNH", submission.token)!;
    const screens = (
      <>
        <DriverDecision detail={underReview} onOutcome={vi.fn()} />
        <ReviewAllLink driverToken="d1" pending={1} />
        <ReviewPanel detail={data} found={found} onOutcome={vi.fn()} />
      </>
    );

    render(screens);
    expect(screen.getAllByRole("button", { name: /^(Aprovar|Reprovar)/ })).toHaveLength(4);
    expect(links()).toHaveLength(1);
    cleanup();

    await renderWith([], screens);
    expect(screen.queryAllByRole("button", { name: /^(Aprovar|Reprovar)/ })).toHaveLength(0);
    expect(links()).toHaveLength(0);
  });
});
