/**
 * Contrato das rotas de contratos da API (VAN-31, VAN-32 e VAN-125, change
 * `contract-listings` do back). Os nomes seguem o `ContractResponseDTO` do back
 * um a um, para a tela nunca traduzir campo.
 */
import type { IsoDate, IsoDateTime } from "@/lib/admin/driver-compliance/types";
import type { SpringPage } from "@/lib/admin/spring-page";

export type { IsoDate, IsoDateTime };

export type ContractStatus =
  | "AWAITING_SIGNATURES"
  | "SIGNED"
  | "ACTIVE"
  | "SUSPENDED"
  | "ENDED"
  | "TERMINATED"
  | "CANCELLED"
  | "SUPERSEDED";

export type ContractDocumentStatus = "PENDING" | "READY" | "FAILED";

export type ContractDocumentFailureCode = "TEMPLATE_CHANGED" | "RENDER_FAILED" | "STORAGE_FAILED" | "UNKNOWN";

export type ContractTemplateType = "CONTRACT" | "AMENDMENT" | "RENEWAL";

export type SignatureStatus =
  | "NOT_SENT"
  | "SEND_FAILED"
  | "AWAITING_CLIENT"
  | "AWAITING_DRIVER"
  | "FINISHING"
  | "SIGNED"
  | "CANCELLED";

export type SignatureSendFailureCode =
  /** Só o e-mail do responsável foi recusado. */
  | "INVALID_CLIENT_EMAIL"
  /** Só o e-mail do motorista foi recusado. */
  | "INVALID_DRIVER_EMAIL"
  /** Os dois foram recusados, ou o serviço não disse qual. */
  | "INVALID_SIGNER_EMAIL"
  | "DUPLICATE_DOCUMENT"
  | "PROVIDER_AUTH_FAILED"
  | "PROVIDER_REJECTED"
  | "PROVIDER_UNAVAILABLE"
  | "UNKNOWN";

export type ContractCancelReason =
  | "CLIENT_REFUSED"
  | "DRIVER_REFUSED"
  | "SIGNATURE_EXPIRED"
  | "SLOT_TAKEN"
  | "ADMIN_CANCELLED";

export type ContractRefusalReason =
  | "FOUND_ANOTHER_TRANSPORT"
  | "NO_LONGER_NEEDED"
  | "DISAGREE_WITH_TERMS"
  | "WRONG_CONTRACT_DATA"
  | "NO_SEATS"
  | "CANNOT_SERVE_ROUTE"
  | "OTHER";

/**
 * O status de uma linha da lista, o mesmo valor do filtro `situation`
 * (VAN-125). A regra está em `situation.ts`.
 */
export type ContractSituation =
  | "GENERATING_DOCUMENT"
  | "DOCUMENT_FAILED"
  | "AWAITING_SEND"
  | "SEND_FAILED"
  | "AWAITING_CLIENT"
  | "AWAITING_DRIVER"
  | "FINISHING"
  | "AWAITING_SIGNATURES"
  | "SIGNED"
  | "ACTIVE"
  | "SUSPENDED"
  | "ENDED"
  | "TERMINATED"
  | "CANCELLED"
  | "SUPERSEDED";

export type Weekday = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

export type RouteLeg = "OUTBOUND" | "RETURN";

export type OperationShift = "MORNING" | "AFTERNOON" | "NIGHT";

/** Um horário do aluno: dia, trecho, turno e hora de embarque (`06:40:00`). */
export type ScheduleSlot = {
  weekday: Weekday;
  leg: RouteLeg;
  shift: OperationShift;
  pickupTime: string;
};

/** Um aluno do contrato, com a foto dos dados do aceite. */
export type ContractItem = {
  token: string;
  dependentToken: string | null;
  dependentName: string;
  schoolToken: string | null;
  schoolName: string;
  pickupZipCode: string | null;
  pickupStreet: string;
  pickupNumber: string | null;
  pickupComplement: string | null;
  pickupNeighborhood: string | null;
  pickupCityToken: string | null;
  pickupCityName: string;
  slots: ScheduleSlot[];
};

export type ContractDocument = {
  status: ContractDocumentStatus;
  templateType: ContractTemplateType;
  templateVersion: number;
  /** Só com o documento `READY`. */
  pdfSha256: string | null;
  /** O momento do aceite da proposta. */
  generatedAt: IsoDateTime;
  /** Só para `show_contract`; senão `null`. */
  failedAt: IsoDateTime | null;
  /** Só para `show_contract`; senão `null`. */
  failureCode: ContractDocumentFailureCode | null;
};

export type ContractSignature = {
  status: SignatureStatus;
  /** Há job de envio ou documento na Autentique; continua `true` depois de `SEND_FAILED`. */
  sendRequested: boolean;
  sentAt: IsoDateTime | null;
  clientSignedAt: IsoDateTime | null;
  driverSignedAt: IsoDateTime | null;
  /** Quando o PDF assinado foi guardado e a vaga conferida. */
  finishedAt: IsoDateTime | null;
  /** O prazo de quem está na vez; `null` fora de `AWAITING_CLIENT` e `AWAITING_DRIVER`. */
  deadlineAt: IsoDateTime | null;
  signedPdfSha256: string | null;
  sendFailureCode: SignatureSendFailureCode | null;
  /** Só para `show_contract`; senão `null`. */
  deliveryFailedAt: IsoDateTime | null;
  /** Só para `show_contract`; senão `null`. */
  documentMissingAt: IsoDateTime | null;
  cancelReason: ContractCancelReason | null;
  /** Só para `show_contract`; senão `null`. */
  cancelledAt: IsoDateTime | null;
  refusalReason: ContractRefusalReason | null;
  /** O texto do "Outro" na recusa; só para `show_contract`. */
  refusalNote: string | null;
};

export type Contract = {
  token: string;
  clientDriverToken: string;
  clientToken: string;
  clientName: string;
  driverToken: string;
  driverName: string;
  vehicleToken: string | null;
  status: ContractStatus;
  /** O status da lista, pela mesma regra do filtro `situation`. */
  situation: ContractSituation;
  startsOn: IsoDate;
  endsOn: IsoDate;
  /** Valores em reais, como o `BigDecimal` do back serializa (número). */
  totalAmount: number;
  installments: number;
  installmentAmount: number;
  lastInstallmentAmount: number;
  dueDay: number;
  items: ContractItem[];
  /** `null` no contrato criado pela equipe, sem documento. */
  document: ContractDocument | null;
  /** `null` no contrato criado pela equipe, sem documento. */
  signature: ContractSignature | null;
  createdAt: IsoDateTime;
  /** A última atividade: o maior entre o contrato e o documento. */
  updatedAt: IsoDateTime;
};

/** Uma página da lista, já normalizada (`parseSpringPage`). */
export type ContractPage = SpringPage<Contract>;

/** O status que a equipe pode pôr pelo `PATCH` (`ContractTransitionPolicy`). */
export type ContractStatusChange = Exclude<ContractStatus, "AWAITING_SIGNATURES" | "SIGNED" | "SUPERSEDED">;
