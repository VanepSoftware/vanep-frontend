import { describe, expect, it } from "vitest";

import {
  addressLines,
  ageOn,
  clientSubtitle,
  driverOrigin,
  driverStatus,
  formatBirthDate,
  genderLabel,
  isClientMissing,
  isDependentMissing,
  missingNotice,
  schoolAddress,
  schoolWeek,
} from "@/lib/admin/clients/details";

import { ADDRESS, clientDetails, dependent } from "./fixtures/client-details";

const HINT = "Só a própria pessoa preenche esses dados, pelo app.";

describe("formats", () => {
  it("says since when and where", () => {
    expect(clientSubtitle(clientDetails())).toBe("Cliente desde 14/03/2026 · Brasília, DF");
    expect(clientSubtitle(clientDetails({ address: null }))).toBe("Cliente desde 14/03/2026");
  });

  it("counts the age by the birthday", () => {
    expect(ageOn("1988-08-22", "2026-08-21")).toBe(37);
    expect(ageOn("1988-08-22", "2026-08-22")).toBe(38);
    expect(formatBirthDate("1988-08-22", "2026-12-31")).toBe("22/08/1988 · 38 anos");
    expect(formatBirthDate("2025-12-31", "2026-12-31")).toBe("31/12/2025 · 1 ano");
    expect(formatBirthDate("2026-05-01", "2026-12-31")).toBe("01/05/2026 · menos de 1 ano");
  });

  it("writes the address in two lines, without what is missing", () => {
    expect(addressLines(ADDRESS)).toEqual([
      "Rua das Acácias, 120, Bloco B, ap. 304",
      "Águas Claras, Brasília, DF · 71900-000",
    ]);
    const bare = { ...ADDRESS, number: null, complement: null, neighborhood: null, zipCode: null };
    expect(addressLines(bare)).toEqual(["Rua das Acácias", "Brasília, DF"]);
    expect(addressLines({ ...bare, zipCode: "719" })[1]).toBe("Brasília, DF · 719");
  });

  it("writes the school address in one line", () => {
    expect(schoolAddress(ADDRESS)).toBe("Rua das Acácias, 120 · Águas Claras, DF");
    expect(schoolAddress({ ...ADDRESS, neighborhood: null })).toBe("Rua das Acácias, 120 · Brasília, DF");
    expect(schoolAddress(null)).toBeNull();
  });

  it("labels gender and the school week", () => {
    expect(genderLabel("OTHER")).toBe("Outro");
    expect(genderLabel(null)).toBeNull();
    expect(schoolWeek(dependent().schoolDays).map(({ weekday, shift }) => `${weekday} ${shift}`)).toEqual([
      "Seg Manhã",
      "Ter null",
      "Qua null",
      "Qui null",
      "Sex Integral",
      "Sáb null",
      "Dom null",
    ]);
  });
});

describe("missingNotice", () => {
  it("is absent when nothing is missing", () => {
    expect(missingNotice(clientDetails())).toBeNull();
  });

  it("names each person and what they still have to fill in", () => {
    const client = clientDetails({
      name: "Bianca Moura",
      dependents: [dependent({ token: "d1", name: "Lucas Moura" }), dependent({ token: "d2", name: "Ana Moura" })],
      missing: [
        { subject: "CLIENT", field: "PHONE" },
        { subject: "DEPENDENT", dependentToken: "d1", field: "SCHOOL" },
        { subject: "DEPENDENT", dependentToken: "d1", field: "SCHOOL_DAYS" },
      ],
    });
    expect(missingNotice(client)).toEqual({
      title: "Faltam 3 dados para fechar um contrato",
      body: `Bianca: telefone. Lucas: escola, dias e turnos. ${HINT}`,
    });
    expect(isClientMissing(client, "PHONE")).toBe(true);
    expect(isClientMissing(client, "SCHOOL")).toBe(false);
    expect(isDependentMissing(client, "d1", "SCHOOL")).toBe(true);
    expect(isDependentMissing(client, "d2", "SCHOOL")).toBe(false);
  });

  it("asks for a dependent when there is none", () => {
    const client = clientDetails({
      dependents: [],
      missing: [
        { subject: "CLIENT", field: "PHONE" },
        { subject: "CLIENT", field: "ADDRESS" },
      ],
    });
    expect(missingNotice(client)).toEqual({
      title: "Faltam 3 dados para fechar um contrato",
      body: `Telefone, endereço e pelo menos um dependente. ${HINT}`,
    });
    expect(missingNotice(clientDetails({ dependents: [] }))).toEqual({
      title: "Falta 1 dado para fechar um contrato",
      body: `Pelo menos um dependente. ${HINT}`,
    });
  });
});

describe("drivers", () => {
  it("tells where the link came from and how it is", () => {
    const createdAt = "2026-03-30T12:00:00Z";
    expect(driverOrigin({ origin: "DRIVER_INVITE", createdAt })).toBe("Convite do motorista · desde 30/03/2026");
    expect(driverStatus({ status: "INACTIVE", blockedAt: null })).toEqual({ label: "Vínculo encerrado", tone: "neutral" });
    expect(driverStatus({ status: "BLOCKED", blockedAt: "2026-12-03T12:00:00Z" })).toEqual({
      label: "Bloqueado em 03/12/2026",
      tone: "danger",
    });
    expect(driverStatus({ status: "BLOCKED", blockedAt: null }).label).toBe("Bloqueado");
  });
});
