import type { ContractSituation } from "@/lib/admin/contracts/types";

export const CLIENT_CONTRACT_STATES = ["CONTRACTED", "SIGNING", "ENDED", "NONE"] as const;

export type ClientContractState = (typeof CLIENT_CONTRACT_STATES)[number];

export type ClientListItem = {
  token: string;
  name: string;
  email: string;
  dependents: { name: string; isSelf: boolean }[];
  cityName: string | null;
  stateUf: string | null;
  contractState: ClientContractState;
  createdAt: string;
};

export type Gender = "MALE" | "FEMALE" | "OTHER";

export type ClientAddress = {
  token: string;
  zipCode: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  cityName: string | null;
  stateUf: string | null;
};

export const WEEKDAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export type SchoolShift = "MORNING" | "AFTERNOON" | "NIGHT" | "FULLTIME";

export type MissingField = "DOCUMENT" | "PHONE" | "ADDRESS" | "BIRTH_DATE" | "SCHOOL" | "SCHOOL_DAYS";

export type MissingItem = {
  subject: "CLIENT" | "DEPENDENT";
  dependentToken: string | null;
  field: MissingField;
};

export type ClientDependent = {
  token: string;
  name: string;
  isSelf: boolean;
  birthDate: string | null;
  gender: Gender | null;
  document: string | null;
  phone: string | null;
  email: string | null;
  school: { token: string; name: string; address: ClientAddress | null } | null;
  address: ClientAddress | null;
  schoolDays: { weekday: Weekday; schoolShift: SchoolShift }[];
  contractState: ClientContractState;
};

export type ClientContract = {
  token: string;
  dependentNames: string[];
  driverToken: string;
  driverName: string;
  startsOn: string;
  endsOn: string;
  situation: ContractSituation;
};

export type ClientDriver = {
  driverToken: string;
  driverName: string;
  status: "PENDING" | "ACTIVE" | "INACTIVE" | "BLOCKED";
  origin: "CLIENT_SEARCH" | "DRIVER_INVITE";
  blockedAt: string | null;
  createdAt: string;
};

export type ClientDetails = {
  token: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  document: string | null;
  birthDate: string | null;
  gender: Gender | null;
  address: ClientAddress | null;
  lastLoginAt: string | null;
  termsAcceptedAt: string | null;
  createdAt: string;
  missing: MissingItem[];
  dependents: ClientDependent[];
  contracts: ClientContract[];
  drivers: ClientDriver[];
};
