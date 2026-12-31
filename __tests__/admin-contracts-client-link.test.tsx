// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { ContractBanner } from "@/app/(routes)/admin/contracts/[token]/_components/contract-banner";
import { PartiesSection } from "@/app/(routes)/admin/contracts/[token]/_components/contract-sections";

import { contract } from "./fixtures/contracts";

afterEach(cleanup);

const href = () => screen.getByRole("link", { name: "Ver cliente" }).getAttribute("href");

it("opens the client of the contract from the parties", () => {
  render(<PartiesSection contract={contract({ clientToken: "c 1" })} />);
  expect(href()).toBe("/admin/clients/c%201");
});

it("opens the client of the contract from the banner", () => {
  render(
    <ContractBanner
      contract={contract({ clientToken: "c1" })}
      banner={{ kind: "sendFailed", tone: "danger", role: "alert", title: "Título", body: "Texto", actions: [{ action: "viewClient" }] }}
    />,
  );
  expect(href()).toBe("/admin/clients/c1");
});
