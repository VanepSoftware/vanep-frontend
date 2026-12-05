import type {
  Contract,
  ContractDocument,
  ContractItem,
  ContractSignature,
  ScheduleSlot,
} from "@/lib/admin/contracts/types";

/** O "agora" das telas do canvas: 04/12/2026 às 14:20 em São Paulo. */
export const NOW = new Date("2026-12-04T17:20:00Z");

export function slot(overrides: Partial<ScheduleSlot> = {}): ScheduleSlot {
  return { weekday: "MONDAY", leg: "OUTBOUND", shift: "MORNING", pickupTime: "06:40:00", ...overrides };
}

/** Seg a sex, ida 06:40 e volta 12:30, de manhã. */
export function weekdaySlots(): ScheduleSlot[] {
  return (["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"] as const).flatMap((weekday) => [
    slot({ weekday, leg: "OUTBOUND", pickupTime: "06:40:00" }),
    slot({ weekday, leg: "RETURN", pickupTime: "12:30:00" }),
  ]);
}

export function contractItem(overrides: Partial<ContractItem> = {}): ContractItem {
  return {
    token: "item1",
    dependentToken: "dep1",
    dependentName: "Lucas Costa",
    schoolToken: "sch1",
    schoolName: "Colégio Delta",
    pickupZipCode: "01310-100",
    pickupStreet: "Rua das Acácias",
    pickupNumber: "120",
    pickupComplement: "apto 42",
    pickupNeighborhood: "Jardim Paulista",
    pickupCityToken: "city1",
    pickupCityName: "São Paulo",
    slots: weekdaySlots(),
    ...overrides,
  };
}

export function contractDocument(overrides: Partial<ContractDocument> = {}): ContractDocument {
  return {
    status: "READY",
    templateType: "CONTRACT",
    templateVersion: 3,
    pdfSha256: "pdf-sha",
    generatedAt: "2026-12-03T17:31:00Z",
    ...overrides,
  };
}

/** Enviado e aguardando o responsável, com o prazo de 48 h. */
export function contractSignature(overrides: Partial<ContractSignature> = {}): ContractSignature {
  return {
    status: "AWAITING_CLIENT",
    sentAt: "2026-12-03T17:32:00Z",
    clientSignedAt: null,
    driverSignedAt: null,
    deadlineAt: "2026-12-05T17:32:00Z",
    signedPdfSha256: null,
    sendFailureCode: null,
    cancelReason: null,
    refusalReason: null,
    refusalNote: null,
    ...overrides,
  };
}

/** Um contrato aguardando o responsável; cada tela troca o que precisa. */
export function contract(overrides: Partial<Contract> = {}): Contract {
  return {
    token: "6937879e-2b1f-4c5a-9d3e-7f8a1b2c3d4e",
    clientDriverToken: "link1",
    clientToken: "cli1",
    clientName: "Camila Duarte",
    driverToken: "drv1",
    driverName: "Fernanda Dias",
    vehicleToken: "veh1",
    status: "AWAITING_SIGNATURES",
    startsOn: "2027-02-01",
    endsOn: "2027-12-18",
    totalAmount: 3600,
    installments: 12,
    installmentAmount: 300,
    lastInstallmentAmount: 300,
    dueDay: 10,
    items: [contractItem()],
    document: contractDocument(),
    signature: contractSignature(),
    createdAt: "2026-12-03T17:31:00Z",
    updatedAt: "2026-12-03T19:40:00Z",
    ...overrides,
  };
}

/** O status do contrato depois da assinatura, com a assinatura `SIGNED`. */
export function signedContract(overrides: Partial<Contract> = {}): Contract {
  return contract({
    status: "SIGNED",
    signature: contractSignature({
      status: "SIGNED",
      clientSignedAt: "2026-12-03T18:00:00Z",
      driverSignedAt: "2026-12-03T20:00:00Z",
      deadlineAt: null,
      signedPdfSha256: "signed-sha",
    }),
    ...overrides,
  });
}
