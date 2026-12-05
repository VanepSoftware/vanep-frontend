/**
 * Contrato das rotas de contratos da API (VAN-31, VAN-32 e VAN-125). Os nomes
 * seguem o `ContractResponseDTO` do back um a um, para a tela nunca traduzir campo.
 *
 * Os campos marcados "VAN-125 (back)" ainda não saem da API: são opcionais até
 * a change do back entrar, e a tela funciona sem eles.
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
  /** VAN-125 (back), só para `show_contract`. */
  failedAt?: IsoDateTime | null;
  /** VAN-125 (back), só para `show_contract`. */
  failureCode?: ContractDocumentFailureCode | null;
};

export type ContractSignature = {
  status: SignatureStatus;
  sentAt: IsoDateTime | null;
  clientSignedAt: IsoDateTime | null;
  driverSignedAt: IsoDateTime | null;
  /** O prazo de quem está na vez; `null` fora de `AWAITING_CLIENT` e `AWAITING_DRIVER`. */
  deadlineAt: IsoDateTime | null;
  signedPdfSha256: string | null;
  sendFailureCode: SignatureSendFailureCode | null;
  cancelReason: ContractCancelReason | null;
  refusalReason: ContractRefusalReason | null;
  /** O texto do "Outro" na recusa; só a equipe recebe. */
  refusalNote: string | null;
  /** VAN-125 (back): há envio na fila ou documento na Autentique. */
  sendRequested?: boolean | null;
  /** VAN-125 (back), só para `show_contract`. */
  deliveryFailedAt?: IsoDateTime | null;
  /** VAN-125 (back), só para `show_contract`. */
  documentMissingAt?: IsoDateTime | null;
  /** VAN-125 (back), só para `show_contract`. */
  cancelledAt?: IsoDateTime | null;
  /** VAN-125 (back): quando o PDF assinado foi guardado e a vaga conferida. */
  finishedAt?: IsoDateTime | null;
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
  /** VAN-125 (back): o status da lista, pela mesma regra do filtro. */
  situation?: ContractSituation | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};

/** Uma página da lista, já normalizada (`parseSpringPage`). */
export type ContractPage = SpringPage<Contract>;

/** O status que a equipe pode pôr pelo `PATCH` (`ContractTransitionPolicy`). */
export type ContractStatusChange = Exclude<ContractStatus, "AWAITING_SIGNATURES" | "SUPERSEDED">;
