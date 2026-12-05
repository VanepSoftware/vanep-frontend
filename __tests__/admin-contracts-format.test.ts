import { describe, expect, it } from "vitest";

import {
  formatDueDay,
  formatEventDateTime,
  formatInstallments,
  formatMoney,
  formatPeriod,
  formatPickupAddress,
  formatRelativeUpdate,
  formatSchedule,
  formatSchoolAndShifts,
  formatShortInstallments,
  formatShortMoney,
  formatTimeLeft,
  formatWeekdays,
  joinList,
  shortContractNumber,
} from "@/lib/admin/contracts/format";

import { NOW, contractItem, slot } from "./fixtures/contracts";

/** O `Intl` separa "R$" do número com um espaço que não quebra. */
const brl = (text: string) => text.replace("R$ ", "R$\u00a0");

describe("money and terms", () => {
  it("always shows cents on the contract page", () => {
    expect(formatMoney(3600)).toBe(brl("R$ 3.600,00"));
    expect(formatMoney(3612.5)).toBe(brl("R$ 3.612,50"));
  });

  it("drops the cents of whole values in the list", () => {
    expect(formatShortMoney(3360)).toBe(brl("R$ 3.360"));
    expect(formatShortMoney(3612.5)).toBe(brl("R$ 3.612,50"));
  });

  it("shows a different last installment", () => {
    expect(formatInstallments({ installments: 12, installmentAmount: 300, lastInstallmentAmount: 300 })).toBe(
      brl("12x de R$ 300,00"),
    );
    expect(formatInstallments({ installments: 12, installmentAmount: 300, lastInstallmentAmount: 290 })).toBe(
      `11x de ${brl("R$ 300,00")} + 1x de ${brl("R$ 290,00")}`,
    );
    expect(formatInstallments({ installments: 1, installmentAmount: 300, lastInstallmentAmount: 300 })).toBe(
      brl("1x de R$ 300,00"),
    );
  });

  it("keeps only the regular installment in the list", () => {
    expect(formatShortInstallments({ installments: 12, installmentAmount: 280, lastInstallmentAmount: 270 })).toBe(
      brl("12x de R$ 280"),
    );
  });

  it("formats the due day, the period and the short number", () => {
    expect(formatDueDay(10)).toBe("todo dia 10");
    expect(formatPeriod({ startsOn: "2027-02-01", endsOn: "2027-12-18" })).toBe("01/02/2027 a 18/12/2027");
    expect(shortContractNumber("2f9c7a10-aaaa-bbbb")).toBe("2f9c7a10");
  });
});

describe("times", () => {
  it.each([
    ["2026-12-04T17:19:31Z", "agora"],
    ["2026-12-04T17:08:00Z", "há 12 min"],
    ["2026-12-04T12:15:00Z", "há 5 h"],
    ["2026-12-03T17:00:00Z", "ontem"],
    ["2026-11-30T13:00:00Z", "há 4 dias"],
    ["2026-12-04T18:00:00Z", "agora"],
  ])("says %s was updated %s", (instant, expected) => {
    expect(formatRelativeUpdate(instant, NOW)).toBe(expected);
  });

  it("adds the year only to events of another year", () => {
    expect(formatEventDateTime("2026-12-02T17:31:00Z", NOW)).toBe("02/12 às 14:31");
    expect(formatEventDateTime("2025-12-02T17:31:00Z", NOW)).toBe("02/12/2025 às 14:31");
  });

  it.each([
    ["2026-12-05T16:30:00Z", "faltam 23 h"],
    ["2026-12-04T18:50:00Z", "falta 1 h"],
    ["2026-12-04T17:50:00Z", "falta menos de 1 h"],
    ["2026-12-04T17:20:00Z", "prazo vencido"],
  ])("says the deadline %s is %s away", (deadline, expected) => {
    expect(formatTimeLeft(deadline, NOW)).toBe(expected);
  });
});

describe("items", () => {
  it("joins lists in Portuguese", () => {
    expect(joinList([])).toBe("");
    expect(joinList(["a"])).toBe("a");
    expect(joinList(["a", "b", "c"])).toBe("a, b e c");
  });

  it("builds the pickup address without empty parts", () => {
    expect(formatPickupAddress(contractItem())).toBe(
      "Rua das Acácias, 120, apto 42 · Jardim Paulista, São Paulo",
    );
    expect(
      formatPickupAddress(contractItem({ pickupNumber: null, pickupComplement: null, pickupNeighborhood: null })),
    ).toBe("Rua das Acácias · São Paulo");
  });

  it("turns 3 or more days in a row into a range", () => {
    expect(formatWeekdays(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"])).toBe("Seg a sex");
    expect(formatWeekdays(["FRIDAY", "MONDAY", "WEDNESDAY"])).toBe("Seg, qua e sex");
    expect(formatWeekdays(["MONDAY", "TUESDAY", "WEDNESDAY", "FRIDAY", "SATURDAY"])).toBe("Seg a qua, sex e sáb");
  });

  it("shows the days and the hours of each leg", () => {
    expect(formatSchedule(contractItem().slots)).toBe("Seg a sex · ida 06:40 · volta 12:30");
    expect(
      formatSchedule([
        slot({ weekday: "MONDAY", leg: "OUTBOUND", pickupTime: "07:00:00" }),
        slot({ weekday: "TUESDAY", leg: "OUTBOUND", pickupTime: "06:40" }),
      ]),
    ).toBe("Seg e ter · ida 06:40 / 07:00");
    expect(formatSchedule([])).toBe("");
  });

  it("shows the school and the shifts in order", () => {
    expect(formatSchoolAndShifts(contractItem())).toBe("Colégio Delta · manhã");
    const twoShifts = contractItem({
      slots: [slot({ shift: "AFTERNOON" }), slot({ shift: "MORNING", leg: "RETURN" })],
    });
    expect(formatSchoolAndShifts(twoShifts)).toBe("Colégio Delta · manhã e tarde");
    expect(formatSchoolAndShifts(contractItem({ slots: [] }))).toBe("Colégio Delta");
  });
});
