import type { ClientAddress, ClientDependent, ClientDetails } from "@/lib/admin/clients/types";

export const ADDRESS: ClientAddress = {
  token: "a1",
  zipCode: "71900000",
  street: "Rua das Acácias",
  number: "120",
  complement: "Bloco B, ap. 304",
  neighborhood: "Águas Claras",
  cityName: "Brasília",
  stateUf: "DF",
};

export function dependent(overrides: Partial<ClientDependent> = {}): ClientDependent {
  return {
    token: "d1",
    name: "Pedro Costa",
    isSelf: false,
    birthDate: "2017-05-12",
    gender: "MALE",
    document: "11144477735",
    phone: null,
    email: null,
    school: { token: "s1", name: "Colégio Delta", address: { ...ADDRESS, token: "a2", street: "Av. das Araucárias", number: "800" } },
    address: ADDRESS,
    schoolDays: [
      { weekday: "MONDAY", schoolShift: "MORNING" },
      { weekday: "FRIDAY", schoolShift: "FULLTIME" },
    ],
    contractState: "CONTRACTED",
    ...overrides,
  };
}

export function clientDetails(overrides: Partial<ClientDetails> = {}): ClientDetails {
  return {
    token: "c1",
    name: "Helena Costa",
    email: "helena@example.test",
    emailVerified: true,
    phone: "61900004821",
    document: "52998224725",
    birthDate: "1988-08-22",
    gender: "FEMALE",
    address: ADDRESS,
    lastLoginAt: "2026-12-04T22:12:00Z",
    termsAcceptedAt: "2026-03-14T13:26:00Z",
    createdAt: "2026-03-14T13:26:00Z",
    missing: [],
    dependents: [dependent()],
    contracts: [
      {
        token: "ee6f02c5-1111-2222-3333-444455556666",
        dependentNames: ["Pedro Costa"],
        driverToken: "m1",
        driverName: "Fernanda Dias",
        startsOn: "2027-02-01",
        endsOn: "2027-12-17",
        situation: "ACTIVE",
      },
    ],
    drivers: [
      {
        driverToken: "m1",
        driverName: "Fernanda Dias",
        status: "ACTIVE",
        origin: "CLIENT_SEARCH",
        blockedAt: null,
        createdAt: "2026-11-28T12:00:00Z",
      },
    ],
    ...overrides,
  };
}
